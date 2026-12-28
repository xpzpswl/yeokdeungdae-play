// 전투 규칙. DOM을 전혀 모르며, 모든 함수는 화면이 재생할 이벤트 배열을 돌려줍니다.
(function (root) {
  const YD = (root.YD = root.YD || {});
  const D = YD.data, Lab = YD.lab;
  const R = D.RULES;

  // --- 공용 도구 ---
  function makeRng(seed) {
    let a = seed | 0;
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      state: () => a, // 저장용: makeRng(state())로 이어진다
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      chance: (pct) => next() * 100 < pct,
      pick: (arr) => arr[Math.floor(next() * arr.length)],
    };
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // 받침에 맞는 조사: josa('문지기','이','가')
  function josa(word, withFinal, without) {
    const c = word.charCodeAt(word.length - 1) - 0xac00;
    return word + (c >= 0 && c < 11172 && c % 28 ? withFinal : without);
  }

  // --- 전투 생성 ---
  // run: { party, light, relics, rng } 를 공유하며 전투 결과가 그대로 남습니다.
  function createBattle(run, encounterId, spot) {
    const enc = D.ENCOUNTERS[encounterId];
    const b = { run, id: encounterId, enc, heroes: run.party, foes: [], round: 0, queue: [], active: null, over: null, surprise: null, ev: [],
      order: run.party.map((h) => h.uid) }; // order: 전투가 끝나면 되돌릴 대열
    Lab.troop(run, enc).forEach((key, i) => b.foes.push(makeFoe(run, key, 'f' + i)));
    b.heroes.forEach((h) => { h.st = newStatus(); h.used = {}; h.door = false; h.doors = 0; });
    Lab.mutate(b);
    if (Lab.haunt(b, spot)) { const n = b.foes.find((o) => o.nem), text = run.rng.pick(Lab.GRUDGE); emit(b, 'say', n, { text }); log(b, `숙적 「${n.name}」: "${text}"`, 'bad'); }
    // 기습: 등불이 밝을수록 우리가, 어두울수록 적이 유리하다
    const L = lightOf(run.light), roll = run.rng.next() * 100;
    const open = enc.boss ? null : Lab.opening(run);
    if (open === 'foe') b.surprise = 'foe';
    else if (!enc.boss) b.surprise = roll < L.ambushed * Lab.ambush(run) ? (open === 'safe' ? null : 'hero') : roll >= L.ambushed && roll < L.ambushed + L.ambush ? 'foe' : null;
    return b;
  }
  function makeFoe(run, key, uid) {
    const f = D.FOES[key], hp = Math.round(f.hp * (run.power || 1) * Lab.girth(run, key));
    return Object.assign({ uid, side: 'foe', key, name: f.name, hp, maxHp: hp, speed: f.speed, dodge: f.dodge,
      prot: f.prot, res: f.res, boss: !!f.boss, st: newStatus(), charging: null, corpse: 0 }, Lab.span(run, key) > 1 ? { size: Lab.span(run, key) } : {});
  }
  // mods: [{k: 능력치, v, t: 남은 턴}], dots: [{kind, n, t}]
  const newStatus = () => ({ mods: [], dots: [], stun: false, mark: 0, guard: null, riposte: 0 });

  // --- 조회 ---
  const all = (b) => b.heroes.concat(b.foes);
  const find = (b, uid) => all(b).find((u) => u.uid === uid);
  const living = (b) => b.foes.filter((f) => !f.corpse);
  // 큰 적은 여러 열을 차지한다. rankOf는 맨 앞 열, ranksOf는 차지한 열 전부
  const sizeOf = (u) => u.size || 1;
  const rankOf = (b, u) => { const row = u.side === 'hero' ? b.heroes : b.foes, i = row.indexOf(u); return i < 0 ? 0 : row.slice(0, i).reduce((s, o) => s + sizeOf(o), 1); };
  const ranksOf = (b, u) => { const r = rankOf(b, u); return r ? Array.from({ length: sizeOf(u) }, (_, i) => r + i) : []; };
  const reaches = (b, u, ranks) => ranksOf(b, u).some((r) => ranks.includes(r)); // 한 열만 닿아도 닿는다
  const activeUnit = (b) => (b.active ? find(b, b.active) : null);
  const relicMod = (run, key) => run.relics.reduce((s, id) => s + (D.RELICS[id].mod[key] || 0), 0) + Lab.runMod(run, key);
  const mindMod = (h, key) => (h.cracks || []).reduce((s, id) => s + (D.CRACKS[id].mod[key] || 0), 0) + (h.virtue ? D.VIRTUES[h.virtue].mod[key] || 0 : 0) + (h.trait && D.TRAITS[h.trait] ? D.TRAITS[h.trait].mod[key] || 0 : 0) + ((h.born && h.born[key]) || 0);
  const skillsOf = (h) => Lab.face(h, h.skills || D.HEROES[h.key].skills); // 사람마다 들고 있는 기술이 다르다
  const tempMod = (u, key) => u.st.mods.reduce((s, m) => s + (m.k === key ? m.v : 0), 0);
  const lightOf = (light) => D.LIGHT.find((l) => light >= l.min);
  const lightTier = (light) => lightOf(light).tone;

  // 최종 능력치: 기본 + 유물 + 마음 상태 + 일시 효과
  function stat(b, u, key) {
    let v = tempMod(u, key);
    if (u.side === 'hero') v += relicMod(b.run, key) + mindMod(u, key) + Lab.heroMod(b, u, key) + ((u.door && R.doorMod[key]) || 0);
    else v += Lab.foeMod(b.run, key) + Lab.foeStat(b, u, key);
    if (key === 'dodge' || key === 'speed' || key === 'prot') v += u[key];
    return key === 'prot' ? clamp(v, 0, 0.8) : v;
  }
  const resist = (b, u, kind) => u.res[kind] + tempMod(u, 'res_' + kind) + (u.side === 'hero' ? Lab.heroMod(b, u, 'res_' + kind) : 0);
  const dotOf = (u, kind) => u.st.dots.filter((d) => d.kind === kind).reduce((a, d) => ({ n: a.n + d.n, t: Math.max(a.t, d.t) }), { n: 0, t: 0 });

  // 기술을 지금 쓸 수 있는지, 못 쓴다면 왜인지, 누구를 노릴 수 있는지
  function options(b, u, id) {
    const s = D.SKILLS[id];
    const rank = rankOf(b, u);
    const no = (reason) => ({ ok: false, reason, targets: [], aoe: !!s.aoe });
    if (s.ult && !((b.run.rush || 0) >= Lab.FULL)) return no(`기세가 모자라다 (${b.run.rush || 0} / ${Lab.FULL}). 치명타와 처치로 모은다`);
    if (!s.from.includes(rank)) return no(`${s.from.join('·')}열에서만 사용 가능 (현재 ${rank}열)`);
    if (s.free && u.slot === 2) return no('한 차례에 한 번만 바꾼다');
    if (s.uses && (u.used[id] || 0) >= s.uses) return no('이번 전투의 사용 횟수를 모두 썼다');
    if (s.light && b.run.light < -s.light) return no(`등불이 ${-s.light} 필요하다`);
    let targets;
    if (s.side === 'self') targets = [u];
    else if (s.side === 'foe') {
      targets = b.foes.filter((f) => reaches(b, f, s.ranks));
      const seen = s.aoe ? targets : targets.filter((f) => !Lab.hidden(b, f)); // 숨은 적은 여럿을 치는 기술만 맞는다
      if (targets.length && !seen.length) return no('숨은 적은 직접 노릴 수 없다');
      targets = seen;
    }
    else {
      targets = b.heroes.filter((h) => s.ranks.includes(rankOf(b, h)));
      if (s.notSelf) targets = targets.filter((h) => h !== u);
      if (s.swap) targets = targets.filter((h) => Math.abs(rankOf(b, h) - rank) === 1);
    }
    if (!targets.length) return no(s.side === 'foe' ? '닿는 적이 없다' : '대상이 될 동료가 없다');
    return { ok: true, reason: '', targets: targets.map((t) => t.uid), aoe: !!s.aoe };
  }

  // --- 확률과 피해 ---
  function hitChance(b, src, dst, s) {
    if (dst.corpse) return 100;
    const c = s.acc + stat(b, src, 'acc') - stat(b, dst, 'dodge') + (src.side === 'foe' ? lightOf(b.run.light).foeAcc : (src.weapon || 0) * 3);
    return clamp(c, 5, 95);
  }
  function critChance(b, src, s) {
    const L = lightOf(b.run.light);
    const c = (s.crit === undefined && src.side === 'foe' ? 2 : s.crit || 0) + stat(b, src, 'crit');
    return clamp(src.side === 'hero' ? c + D.HEROES[src.key].crit + L.crit : c + L.foeCrit, 0, 60);
  }
  function damageRange(b, src, dst, s) {
    let m = 1 + stat(b, src, 'dmg');
    let base;
    if (src.side === 'hero') { base = Lab.armDmg(src) || D.HEROES[src.key].dmg; m += s.mod + (src.weapon || 0) * D.TOWN.weaponDmg + (dst.side === 'foe' ? Lab.study(b.run, dst.key) + Lab.versus(b, src, dst) : 0); }
    else { base = s.dmg; m = (m + lightOf(b.run.light).foeDmg) * R.foeDamage * (b.run.power || 1) * Lab.harsh(b.run); }
    if (s.vsMark && dst.st.mark) m *= s.vsMark;
    m *= (1 - stat(b, dst, 'prot')) * Lab.taken(b, dst);
    return base.map((v) => Math.max(1, Math.round(v * Math.max(0.05, m))));
  }
  const healRange = (b, s, u) => s.heal.map((v) => Math.round(v * (1 + relicMod(b.run, 'heal') + Lab.heroMod(b, u, 'heal'))));
  const effectChance = (b, dst, kind, base) => clamp(base - resist(b, dst, kind), 0, 100);
  const attacks = (s) => s.mod !== undefined || !!s.dmg;

  // 확정 전 표시용 예상치
  function preview(b, src, dst, id) {
    const s = Lab.tuned(b.run, src, id);
    const p = {};
    if (attacks(s)) {
      p.hit = Math.round(hitChance(b, src, dst, s));
      p.crit = Math.round(critChance(b, src, s));
      p.dmg = damageRange(b, src, dst, s);
      p.hits = s.hits || 1;
      p.kill = p.dmg[0] * p.hits >= dst.hp;
      if (!dst.corpse) {
        p.effects = [];
        if (s.stun) p.effects.push(['기절', effectChance(b, dst, 'stun', s.stun)]);
        if (s.bleed) p.effects.push(['출혈', effectChance(b, dst, 'bleed', s.bleed[2])]);
        if (s.blight) p.effects.push(['부식', effectChance(b, dst, 'blight', s.blight[2])]);
        if (s.push) p.effects.push([s.push > 0 ? '밀기' : '당기기', effectChance(b, dst, 'move', s.move)]);
      }
    }
    if (s.heal) p.heal = healRange(b, s, src);
    if (s.stress) p.stress = s.stress;
    return p;
  }

  // --- 상태 변화 ---
  const emit = (b, t, u, extra) => b.ev.push(Object.assign({ t, uid: u && u.uid }, extra));
  const log = (b, text, tone) => b.ev.push({ t: 'log', text, tone });
  function flush(b) { const e = b.ev; b.ev = []; return e; }

  function changeLight(b, d) {
    const before = b.run.light;
    b.run.light = clamp(before + d, 0, 100);
    if (b.run.light !== before) emit(b, 'light', null, { n: Math.round(b.run.light - before) });
  }

  // 기세: 막 가득 차면 알린다
  function rush(b, u, why) { if (Lab.gain(b.run, why)) { emit(b, 'rush', u); log(b, '기세가 가득 찼다! 비장의 한 수를 쓸 수 있다.', 'good'); } }

  function addStress(b, h, n) {
    if (h.side !== 'hero' || !n || !b.heroes.includes(h)) return;
    if (n > 0) n = Math.max(1, Math.round(n * Math.max(0.2, 1 + relicMod(b.run, 'stressTaken') + mindMod(h, 'stressTaken') + Lab.heroMod(b, h, 'stressTaken')) * lightOf(b.run.light).stress));
    const before = h.stress;
    h.stress = clamp(h.stress + n, 0, R.maxStress);
    if (h.stress !== before) emit(b, 'stress', h, { n: h.stress - before });
    if (h.stress === 0 && h.cracks.length) { // 마음이 다 가라앉으면 붕괴도 풀린다 (탐험·마을과 같은 규칙)
      h.cracks = [];
      emit(b, 'status', h, { text: '정신을 차림' });
      log(b, `${josa(h.name, '이', '가')} 제정신을 되찾았다.`, 'good');
    }
    if (n > 0 && h.stress >= R.breakStress && !h.cracks.length && !h.virtue) breakpoint(b, h); // 이미 100을 넘긴 채 들어왔어도 판정한다
    else if (h.stress >= R.maxStress) heartAttack(b, h);
  }
  const partyStress = (b, n, except) => b.heroes.slice().forEach((h) => { if (h !== except) addStress(b, h, n); });

  // 스트레스 100: 무너지거나, 드물게 깨어난다
  function breakpoint(b, h) {
    const rng = b.run.rng;
    if (rng.chance(R.virtueChance)) {
      h.virtue = rng.pick(Object.keys(D.VIRTUES));
      h.stress = 45;
      const v = D.VIRTUES[h.virtue];
      emit(b, 'mind', h, { good: true, name: v.name });
      log(b, `${josa(h.name, '이', '가')} 고개를 들었다. 각성: ${v.name} (${v.desc})`, 'good');
      partyStress(b, -8, h);
    } else {
      const id = h.fate && D.CRACKS[h.fate] && rng.chance(70) ? h.fate : rng.pick(Object.keys(D.CRACKS)); // 사람마다 무너지는 버릇이 있다
      h.cracks = [id];
      emit(b, 'mind', h, { good: false, name: D.CRACKS[id].name });
      log(b, `${josa(h.name, '이', '가')} 무너졌다. 붕괴: ${D.CRACKS[id].name} (${D.CRACKS[id].desc})`, 'bad');
      partyStress(b, 6, h);
    }
  }
  function heartAttack(b, h) {
    h.stress = 170;
    log(b, `${h.name}의 심장이 멎을 듯 조여 온다!`, 'bad');
    emit(b, 'status', h, { text: '심장마비', bad: true });
    if (h.door) die(b, h);
    else enterDoor(b, h);
  }

  // 사경에서 피해를 받고도 버틸 확률. 한 전투에서 사경을 거듭할수록 낮아진다. 멀쩡하면 다음에 들 사경의 확률
  const grit = (b, h) => clamp(R.deathResist[Math.min(R.deathResist.length, Math.max(1, (h.doors || 0) + (h.door ? 0 : 1))) - 1] + Lab.grip(b.run) + (YD.guild ? YD.guild.grip(h) + YD.guild.lead(b, 'grit') : 0) + (YD.memory ? YD.memory.grit(h) + YD.tie.grit(h) + YD.legacy.grit(b) : 0), YD.guild && YD.guild.doomed(h) ? 0 : 5, YD.guild && YD.guild.doomed(h) ? 0 : 95);
  // 체력 0: 쓰러지지 않고 사경에서 버틴다. 이후 피해를 받을 때마다 죽음 판정.
  function enterDoor(b, h) {
    if (Lab.holdOn(b, h)) return;
    h.hp = 0;
    h.door = true;
    h.doors = (h.doors || 0) + 1; // 치료로 벗어나도 이 전투 동안 남는다
    h.falls = (h.falls || 0) + 1; // 이 탐험에서: 돌아가면 죽음의 그림자로 쌓인다(guild.js)
    rush(b, h, 'door');
    emit(b, 'door', h);
    if (YD.guild && YD.guild.doomed(h)) { log(b, `죽음의 그림자가 ${josa(h.name, '을', '를')} 놓아주지 않았다.`, 'bad'); die(b, h); return; }
    log(b, `${josa(h.name, '이', '가')} ${h.doors > 1 ? `${h.doors}번째 ` : ''}사경에 들었다! 피해를 받을 때마다 버틸 확률은 ${grit(b, h)}%다.`, 'bad');
    addStress(b, h, 10);
    partyStress(b, 6, h);
  }
  function die(b, h) {
    if (!b.heroes.includes(h) || Lab.cheat(b, h)) return;
    b.heroes.splice(b.heroes.indexOf(h), 1);
    b.queue = b.queue.filter((q) => q.uid !== h.uid);
    h.dead = true;
    h.w_by = b.enc.name;
    if (Lab.fell) Lab.fell(b, h); // 장비에 남을 마지막 기억
    b.run.fallen.push(h);
    b.heroes.forEach((o) => { if (o.st.guard && o.st.guard.by === h.uid) o.st.guard = null; });
    emit(b, 'dead', h);
    log(b, `${josa(h.name, '이', '가')} 죽었다.`, 'bad');
    checkOver(b);
    if (!b.over) partyStress(b, 15);
  }

  function hurt(b, u, n, opt) {
    opt = opt || {};
    const atDoor = u.side === 'hero' && u.door;
    u.hp = Math.max(0, u.hp - n);
    emit(b, 'hit', u, { n, crit: opt.crit, kind: opt.kind });
    if (u.side === 'foe') {
      if (u.hp <= 0) return killFoe(b, u, opt);
      if (u.charging && u.charging.breakAt) {
        u.charging.taken += n;
        if (u.charging.taken >= u.charging.breakAt) interrupt(b, u, '피해로');
      }
    } else if (atDoor) {
      if (b.run.rng.chance(grit(b, u))) { emit(b, 'status', u, { text: '버텨 냈다!' }); log(b, `${josa(u.name, '이', '가')} 죽음 앞에서 버텼다.`, 'good'); }
      else die(b, u);
    } else if (u.hp <= 0) enterDoor(b, u);
  }
  // 적이 죽으면 시체가 남아 열을 막는다. 치명타나 지속 피해로 죽으면 남지 않는다.
  function killFoe(b, f, opt) {
    b.queue = b.queue.filter((q) => q.uid !== f.uid);
    if (f.corpse) { b.foes.splice(b.foes.indexOf(f), 1); emit(b, 'die', f); return; }
    if (D.FOES[f.key].still) { Lab.shatter(b, f); checkOver(b); return; } // 화분, 닻줄, 보스의 부위
    const sleep = D.FOES[f.key].sleep; // 악몽에 취한 병사: 죽지 않고 다시 잠든다. 시체가 남지 않는다
    log(b, sleep ? `${josa(f.name, '이', '가')} 칼을 떨어뜨리고 다시 잠들었다.` : `${josa(f.name, '을', '를')} 쓰러뜨렸다.`, 'good');
    b.run.stats.kills = (b.run.stats.kills || 0) + 1;
    { const u = b.w_who && find(b, b.w_who); if (u) { u.w_kills = (u.w_kills || 0) + 1; Lab.slew(b, u, f); } } // 묘비록에 적는다
    f.charging = null;
    if (b.run.slain) b.run.slain[f.key] = (b.run.slain[f.key] || 0) + 1;
    rush(b, b.heroes[0], 'kill');
    if (f.nem) {
      const pay = Lab.bounty(f.nem);
      b.run.nemDead = true; b.run.silver += pay; f.nem = 0;
      emit(b, 'status', f, { text: `현상금 +${pay}` });
      log(b, `숙적 「${f.name}」, 이번에는 일어나지 않는다. 은화 +${pay}`, 'good');
      partyStress(b, -10);
    }
    const odd = f.mutant && Lab.MUTANTS[f.mutant], near = b.foes.filter((o) => Math.abs(b.foes.indexOf(o) - b.foes.indexOf(f)) === 1 && !o.corpse);
    if (odd) { b.run.silver += 10; emit(b, 'status', f, { text: '은화 +10' }); f.mutant = null; }
    if (sleep || opt.crit || opt.kind || f.boss || D.FOES[f.key].big) { b.foes.splice(b.foes.indexOf(f), 1); emit(b, 'die', f); }
    else {
      f.corpse = R.corpseRounds;
      f.maxHp = f.hp = Math.max(4, Math.round(f.maxHp * (f.size ? 0.25 : 0.4)));
      f.st = newStatus();
      f.prot = 0;
      emit(b, 'corpse', f);
    }
    Lab.fallen(b, f);
    if (odd && odd.burst && near.length) { log(b, `${josa(f.name, '이', '가')} 터졌다!`, 'good'); near.forEach((o) => { if (b.foes.includes(o) && !o.corpse) hurt(b, o, odd.burst, {}); }); }
    checkOver(b);
  }
  function checkOver(b) {
    if (b.over) return;
    if (!b.heroes.length) b.over = 'lose';
    else if (!living(b).length) b.over = 'win';
  }

  function interrupt(b, f, why) {
    if (!f.charging || f.charging.broken) return;
    f.charging = { broken: true };
    emit(b, 'status', f, { text: '끊음!' });
    log(b, `${why} ${f.name}의 준비 동작을 끊었다!`, 'good');
  }

  function shift(b, u, n) {
    const row = u.side === 'hero' ? b.heroes : b.foes;
    if (u.side === 'foe') return shiftFoe(b, u, n);
    const i = row.indexOf(u);
    const j = clamp(i + n, 0, row.length - 1);
    if (i < 0 || i === j) return false;
    row.splice(i, 1);
    row.splice(j, 0, u);
    return true;
  }
  // 적의 자리: 이웃과 통째로 바꾸며 n열만큼 간다. 한 몸인 부위는 함께 움직인다
  function shiftFoe(b, u, n) {
    const units = [];
    for (const f of b.foes) { const last = units[units.length - 1]; if (f.body && last && last[0].body === f.body) last.push(f); else units.push([f]); }
    let i = units.findIndex((g) => g.includes(u)), left = Math.abs(n);
    const step = n > 0 ? 1 : -1, from = i;
    if (i < 0) return false;
    while (left > 0 && units[i + step]) {
      const other = units[i + step];
      units[i + step] = units[i]; units[i] = other; i += step;
      left -= other.reduce((s, o) => s + sizeOf(o), 0);
    }
    if (i === from) return false;
    b.foes.splice(0, b.foes.length, ...units.flat());
    return true;
  }
  function addMods(u, list) {
    for (const [k, v, t] of list) u.st.mods.push({ k, v, t });
  }

  // 공격 한 번을 대상 하나에게 적용 (아군/적 공용)
  function strike(b, src, dst, s) {
    for (let i = 0; i < (s.hits || 1); i++) if (!i || (!b.over && find(b, dst.uid) && !dst.corpse)) strikeOnce(b, src, dst, s);
  }
  function strikeOnce(b, src, dst, s) {
    const rng = b.run.rng;
    if (dst.side === 'hero' && dst.st.guard) {
      const g = find(b, dst.st.guard.by);
      if (g) { log(b, `${josa(g.name, '이', '가')} ${josa(dst.name, '을', '를')} 막아섰다.`, 'good'); emit(b, 'status', g, { text: '대신 막음' }); dst = g; }
    }
    if (!rng.chance(hitChance(b, src, dst, s))) {
      emit(b, 'miss', dst);
      log(b, `${josa(dst.name, '이', '가')} ${josa(s.name, '을', '를')} 피했다.`);
      return;
    }
    const range = damageRange(b, src, dst, s);
    const crit = !dst.corpse && rng.chance(critChance(b, src, s));
    const n = crit ? Math.round(range[1] * 1.5) : rng.int(range[0], range[1]);
    const wasCorpse = dst.corpse;
    Lab.reveal(b, dst);
    log(b, `${src.name}의 ${s.name}: ${dst.name}${wasCorpse ? '의 시체' : ''}에게 피해 ${n}${crit ? ' (치명타!)' : ''}`);
    if (dst.side === 'hero') { dst.g_by = src.name; dst.g_kin = Lab.foeKind(src.key); } // 쓰러지면 사망 원인이 된다
    hurt(b, dst, n, { crit });
    if (!wasCorpse) Lab.struck(b, src, dst, n, crit);
    if (s.loot && !wasCorpse) { b.run.silver += s.loot; emit(b, 'status', src, { text: `은화 +${s.loot}` }); }
    if (crit && src.side === 'hero') { b.run.stats.crits = (b.run.stats.crits || 0) + 1; mutter(b, src, 'crit', 45); rush(b, src, 'crit'); }
    if (crit && dst.side === 'hero') rush(b, dst, 'hurt');
    if (!crit && dst.side === 'hero' && b.heroes.includes(dst) && dst.hp > 0 && dst.hp < dst.maxHp * 0.35) mutter(b, dst, 'hurt', 40);
    if (crit) { // 치명타는 사기를 흔든다
      if (src.side === 'hero') b.heroes.slice().forEach((h) => addStress(b, h, h === src ? -5 : -3));
      else if (!b.over) { addStress(b, dst, 8); partyStress(b, 3, dst); }
    }
    if (b.over || wasCorpse || dst.corpse || !find(b, dst.uid)) return;
    const more = src.mutant ? Lab.MUTANTS[src.mutant].stress || 0 : 0;
    if (s.stress || more) addStress(b, dst, src.side === 'foe' ? ((s.stress || 0) + more) * R.foeStress : s.stress);
    if (!find(b, dst.uid)) return;
    const lands = (kind, base) => {
      if (rng.chance(effectChance(b, dst, kind, base))) return true;
      emit(b, 'status', dst, { text: '저항' });
      return false;
    };
    for (const [kind, label] of [['bleed', '출혈'], ['blight', '부식']]) {
      if (s[kind] && lands(kind, s[kind][2])) { dst.st.dots.push({ kind, n: s[kind][0], t: s[kind][1] }); emit(b, 'status', dst, { text: label }); }
    }
    if (s.mark) { dst.st.mark = Math.max(dst.st.mark, s.mark); emit(b, 'status', dst, { text: '표식' }); }
    if (s.debuff) addMods(dst, s.debuff);
    if (s.stun && !dst.st.stun && lands('stun', s.stun)) {
      dst.st.stun = true;
      emit(b, 'status', dst, { text: '기절' });
      Lab.stunned(b, dst);
      interrupt(b, dst, '기절로');
    }
    if (s.push && lands('move', s.move) && shift(b, dst, s.push)) {
      emit(b, 'status', dst, { text: s.push > 0 ? '밀려남' : '끌려옴' });
      interrupt(b, dst, '위치 이동으로');
    }
  }

  // 성격에 맞는 혼잣말
  function mutter(b, h, when, pct) {
    const t = h.temper && D.TEMPERS[h.temper];
    if (t && b.run.rng.chance(pct)) emit(b, 'line', h, { text: b.run.rng.pick(t[when]), when });
  }
  const COUNTER = { name: '되받아치기', mod: -0.35, acc: 92, crit: 4 };
  function counter(b, h, f) {
    if (b.over || !h.st.riposte || !b.heroes.includes(h) || !living(b).includes(f)) return;
    log(b, `${josa(h.name, '이', '가')} 되받아친다!`, 'good');
    emit(b, 'status', h, { text: '반격!' });
    strike(b, h, f, COUNTER);
  }

  // --- 차례 진행 ---
  // 시체는 썩을수록 위험하다: 하루째는 길만 막고, 다음에는 악취를 풍기고, 끝내 터져 옆의 적과 아군 앞 열에 부식을 남긴다
  function rot(b) {
    const Q = R.rot, front = () => b.heroes.slice(0, Q.reach);
    let stink = 0;
    for (const f of b.foes.filter((x) => x.corpse)) {
      if (--f.corpse > 0) { stink += Q.stress; emit(b, 'status', f, { text: f.corpse > 1 ? '악취' : '부풀었다!' }); continue; }
      const i = b.foes.indexOf(f), near = [b.foes[i - 1], b.foes[i + 1]].filter((o) => o && !o.corpse);
      log(b, `${f.name}의 시체가 터졌다!`, 'bad');
      emit(b, 'burst', f);
      near.map((o) => [o, Q.foe]).concat(front().map((h) => [h, Q.hero])).forEach(([o, [p, n, t]]) => {
        if (b.run.rng.chance(effectChance(b, o, 'blight', p))) { o.st.dots.push({ kind: 'blight', n, t }); emit(b, 'status', o, { text: '부식' }); }
      });
      b.foes.splice(i, 1); emit(b, 'die', f);
    }
    if (stink) { log(b, '시체에서 악취가 난다. 앞 열이 괴로워한다.', 'bad'); front().forEach((h) => addStress(b, h, Math.min(Q.max, stink))); checkOver(b); }
  }
  function newRound(b) {
    b.round++;
    const rng = b.run.rng;
    if (b.round > 1) {
      rot(b);
      if (b.over) return;
      const tire = b.enc.fatigue || R.fatigueRound;
      if (b.round >= tire) {
        log(b, '싸움이 길어진다. 모두가 지쳐 간다.', 'bad');
        partyStress(b, R.fatigueStress + (b.round - tire) * 3); // 갈수록 심해진다: 끝나지 않는 싸움은 없다
        checkOver(b);
        if (b.over) return;
      }
    } else if (b.surprise === 'hero') {
      log(b, '기습당했다! 대열이 뒤엉켰다.', 'bad');
      for (let i = b.heroes.length - 1; i > 0; i--) { const j = rng.int(0, i); [b.heroes[i], b.heroes[j]] = [b.heroes[j], b.heroes[i]]; }
    } else if (b.surprise === 'foe') log(b, '적이 아직 눈치채지 못했다! 먼저 움직인다.', 'good');
    emit(b, 'round', null, { n: b.round, surprise: b.round === 1 ? b.surprise : null });
    petActs(b);
    if (b.over) return;
    Lab.round(b);
    if (b.over) return;
    const first = (side) => (b.round === 1 && b.surprise ? (b.surprise === side ? -50 : 0) : 0); // 기습당한 쪽은 뒤로
    const q = [];
    b.heroes.forEach((h) => q.push({ uid: h.uid, slot: 0, v: stat(b, h, 'speed') + rng.int(1, 8) + rng.next() * 0.5 + first('hero') + Lab.lag(h) }));
    living(b).forEach((f) => {
      if (f.boss) q.push({ uid: f.uid, slot: 0, v: 99 }, { uid: f.uid, slot: 1, v: -99 });
      else q.push({ uid: f.uid, slot: 0, v: stat(b, f, 'speed') + rng.int(1, 8) + rng.next() * 0.5 + first('foe') });
    });
    b.queue = q.sort((x, y) => y.v - x.v);
  }

  // 따라온 짐승이 라운드마다 가끔 거든다
  function petActs(b) {
    const p = b.run.pet && Lab.on(b.run, 'pet') && Lab.PETS[b.run.pet], rng = b.run.rng;
    if (!p || !rng.chance(p.pct)) return;
    const a = p.act, tired = b.heroes.slice().sort((x, y) => y.stress - x.stress)[0], ill = b.heroes.slice().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    if ((a.stress && tired.stress < 1) || (a.heal && ill.hp >= ill.maxHp)) return;
    emit(b, 'pet', null, { name: p.nick });
    log(b, `${p.name} 「${p.nick}」: ${p.does}.`, 'good');
    if (a.stress) addStress(b, tired, a.stress);
    if (a.heal) heal(b, ill, a.heal);
    if (a.mark) { const f = living(b).sort((x, y) => y.hp - x.hp)[0]; f.st.mark = Math.max(f.st.mark, a.mark); emit(b, 'status', f, { text: '표식' }); }
    if (a.bite) { const f = living(b)[0]; hurt(b, f, Math.max(1, Math.round(rng.int(a.bite[0], a.bite[1]) * (b.run.power || 1) * (1 - stat(b, f, 'prot')))), {}); }
    if (a.silver) { b.run.silver += a.silver; emit(b, 'status', b.heroes[b.heroes.length - 1], { text: `은화 +${a.silver}` }); }
  }

  // 다음 차례를 시작한다. b.active가 null이면 (기절 등으로) 차례가 지나간 것이니 다시 부르면 된다.
  function next(b) {
    b.active = null;
    if (b.over) return flush(b);
    if (!b.queue.length) { newRound(b); return flush(b); }
    const q = b.queue.shift();
    const u = find(b, q.uid);
    if (!u || u.corpse) return flush(b);
    u.slot = q.slot;
    if (q.slot === 0) {
      b.heroes.forEach((h) => { const g = h.st.guard; if (g && g.by === u.uid && --g.t <= 0) h.st.guard = null; });
      for (const [kind, label] of [['bleed', '피를 흘린다'], ['blight', '부식으로 타들어 간다']]) {
        const d = dotOf(u, kind);
        if (!d.n) continue;
        u.st.dots.forEach((x) => { if (x.kind === kind) x.t--; });
        u.st.dots = u.st.dots.filter((x) => x.t > 0);
        log(b, `${josa(u.name, '이', '가')} ${label}. 피해 ${d.n}`);
        hurt(b, u, d.n, { kind });
        if (b.over || !find(b, u.uid) || u.corpse) return flush(b);
      }
    }
    if (u.st.stun) {
      u.st.stun = false;
      if (u.charging && u.charging.broken) u.charging = null; // 끊긴 벌로 잃는 차례는 한 번뿐
      addMods(u, [['res_stun', 50, 2]]); // 연속 기절 방지
      emit(b, 'status', u, { text: '기절: 차례 잃음' });
      log(b, `${josa(u.name, '은', '는')} 기절해 움직이지 못한다.`);
      endTurn(b, u);
      return flush(b);
    }
    if (Lab.turn(b, u)) { endTurn(b, u); return flush(b); } // 묶였거나, 조종당했거나, 움직이지 않는 것
    b.active = u.uid;
    if (u.side === 'hero' && q.slot !== 2) { // slot 2: 탈을 바꾼 뒤 이어지는 같은 차례
      if (u.st.mask) { partyStress(b, Lab.MASK_STRESS, u); if (b.over) return flush(b); }
      if (u.st.riposte) u.st.riposte--;
      mindActs(b, u);
    }
    return flush(b);
  }

  // 붕괴한 사람은 제멋대로 굴고, 각성한 사람은 동료를 북돋운다
  function mindActs(b, h) {
    const rng = b.run.rng;
    if (h.virtue && rng.chance(35)) { log(b, `${h.name}: "${D.VIRTUES[h.virtue].line}"`, 'good'); emit(b, 'say', h, { text: D.VIRTUES[h.virtue].line }); partyStress(b, -4); return; }
    if (!h.cracks.length || !rng.chance(R.crackActs)) return;
    const c = D.CRACKS[h.cracks[0]];
    const line = c.lines ? rng.pick(c.lines) : c.line;
    log(b, `${h.name}: "${line}"`, 'bad');
    emit(b, 'say', h, { text: line });
    if (c.act === 'scare') { partyStress(b, 5, h); if (!b.heroes.includes(h)) b.active = null; return; } // 말만 하고 차례는 남는다
    if (c.act === 'doubt') return; // 돕는 손을 뿌리칠 뿐, 제 차례는 지킨다 (heroUse)
    if (c.act === 'greed') { const n = Math.min(4, b.run.silver); b.run.silver -= n; if (n) emit(b, 'status', h, { text: `은화 −${n}`, bad: true }); return; }
    if (c.act === 'ritual') { changeLight(b, -4); return; }
    if (c.act === 'weep') partyStress(b, 4, h);
    if (c.act === 'cling') { // 가장 아끼는 동료 옆으로 비집고 들어간다
      const others = b.heroes.filter((o) => o !== h);
      const love = others.find((o) => o.uid === h.love) || rng.pick(others);
      if (love) {
        h.love = love.uid;
        const i = b.heroes.indexOf(h), j = b.heroes.indexOf(love);
        if (Math.abs(i - j) > 1) shift(b, h, i < j ? j - i - 1 : j - i + 1);
        addStress(b, love, 6);
      }
      if (!b.heroes.includes(h)) { b.active = null; return; }
    }
    if (c.act === 'hide') shift(b, h, 1);
    if (c.act === 'rage') {
      const id = skillsOf(h).find((k) => attacks(D.SKILLS[k]) && options(b, h, k).ok);
      if (id) { heroUse(b, h, id, rng.pick(options(b, h, id).targets)); }
    }
    endTurn(b, h);
  }

  function endTurn(b, u) {
    wearOff(u)();
    b.active = null;
    checkOver(b);
  }
  // 지금 걸려 있는 효과를 기억해 두고, 돌려준 함수를 부르면 그것만 한 차례 닳는다.
  // 행동하는 동안에는 효과가 살아 있고(예상치와 실제가 같다), 이번에 새로 건 효과는 닳지 않는다.
  function wearOff(u) {
    if (u.slot === 1) return () => {};
    const old = u.st.mods.slice();
    if (u.st.mark) u.st.mark--;
    return () => {
      old.forEach((m) => m.t--);
      u.st.mods = u.st.mods.filter((m) => m.t > 0);
    };
  }

  // 아군 행동. 잘못된 입력은 상태를 바꾸지 않고 { error }를 돌려준다.
  function heroAct(b, skillId, targetUid) {
    const u = activeUnit(b);
    b.w_who = u && u.uid; // 쓰러뜨린 사람을 묘비록에 적으려고
    if (b.over || !u || u.side !== 'hero') return { error: '지금은 행동할 수 없다' };
    if (!skillsOf(u).includes(skillId) && !D.COMMON.includes(skillId) && Lab.ultOf(b.run, u) !== skillId && !Lab.extras(u).includes(skillId)) return { error: '모르는 기술이다' };
    const o = options(b, u, skillId);
    if (!o.ok) return { error: o.reason };
    if (!o.targets.includes(targetUid)) return { error: '그 대상은 노릴 수 없다' };
    if (D.SKILLS[skillId].free) { // 차례를 쓰지 않는 행동: 대기열 맨 앞에 다시 선다
      b.active = null;
      emit(b, 'act', u, { name: D.SKILLS[skillId].name, targets: [u.uid] });
      emit(b, 'line', u, { text: Lab.flip(b.run, u), when: 'mask' });
      b.queue.unshift({ uid: u.uid, slot: 2, v: 99 });
      return { events: flush(b) };
    }
    const wear = wearOff(u);
    b.active = null;
    heroUse(b, u, skillId, targetUid);
    wear();
    checkOver(b);
    return { events: flush(b) };
  }
  function heroUse(b, u, skillId, targetUid) {
    const s = Lab.tuned(b.run, u, skillId);
    const o = options(b, u, skillId);
    const targets = (o.aoe ? o.targets : [targetUid]).map((id) => find(b, id));
    emit(b, 'act', u, { name: s.name, ult: !!s.ult, attack: s.side === 'foe', targets: targets.map((t) => t.uid) });
    if (s.ult) b.run.rush = 0;
    if (s.uses) u.used[skillId] = (u.used[skillId] || 0) + 1;
    Lab.acted(b, u, s);
    if (s.selfBuff) addMods(u, s.selfBuff);
    if (s.riposte) { u.st.riposte = s.riposte; emit(b, 'status', u, { text: '반격 자세' }); }
    const marked = s.side === 'foe' && !o.aoe && !!targets[0].st.mark;
    if (s.side === 'foe') for (const t of targets) if (b.foes.includes(t) && !b.over) strike(b, u, t, s);
    const more = s.side === 'foe' && Lab.follow(b, u, targets[0], marked); // 사냥개가 한 번 더 문다
    if (more) { if (b.run.rng.chance(30)) emit(b, 'line', u, { text: b.run.rng.pick(Lab.DOG_SAY), when: 'dog' }); else emit(b, 'status', u, { text: '보리!' }); strike(b, u, targets[0], more); }
    if (s.side === 'foe' && !o.aoe && !b.over && b.foes.includes(targets[0]) && !targets[0].corpse) { // 단짝의 협공
      const p = Lab.partner(b, u);
      if (p) { emit(b, 'join', p); emit(b, 'status', p, { text: '협공!' }); strike(b, p, targets[0], Lab.JOIN); }
    }
    if (s.light) changeLight(b, s.light); // 등불은 맞힌 뒤에 닳는다: 예상치가 본 밝기로 판정한다
    if (s.selfMove && b.heroes.includes(u) && !b.over) shift(b, u, s.selfMove);
    if (s.selfStress) addStress(b, u, s.selfStress);
    if (s.side === 'foe') return;
    for (const t of targets) {
      if (t !== u && !t.door && !s.swap && t.cracks.some((k) => D.CRACKS[k].act === 'doubt') && b.run.rng.chance(35)) {
        emit(b, 'status', t, { text: '뿌리침' }); log(b, `${josa(t.name, '이', '가')} 도움을 뿌리쳤다.`, 'bad'); continue;
      }
      if (s.heal || s.cure || s.stress < 0) Lab.soothed(b, t);
      if (s.heal) { const r = healRange(b, s, u); heal(b, t, b.run.rng.int(r[0], r[1])); Lab.mended(b, u, t); }
      if (s.cure && t.st.dots.length) { t.st.dots = []; emit(b, 'status', t, { text: '지혈' }); }
      if (s.stress) addStress(b, t, s.stress);
      if (s.mark) { t.st.mark = s.mark; emit(b, 'status', t, { text: '표식' }); }
      if (s.buff) { addMods(t, s.buff); emit(b, 'status', t, { text: '강화' }); }
      if (s.guard) {
        b.heroes.forEach((h) => { if (h.st.guard && h.st.guard.by === u.uid) h.st.guard = null; });
        t.st.guard = { by: u.uid, t: s.guard };
        emit(b, 'status', t, { text: '보호받음' });
        log(b, `${josa(u.name, '이', '가')} ${t.name} 앞을 막아선다.`, 'good');
      }
      if (s.swap) {
        const i = b.heroes.indexOf(u), j = b.heroes.indexOf(t);
        b.heroes[i] = t; b.heroes[j] = u;
        log(b, `${josa(u.name, '이', '가')} ${josa(t.name, '과', '와')} 자리를 바꿨다.`);
      }
    }
    if (skillId === 'pass') log(b, `${josa(u.name, '이', '가')} 차례를 넘겼다.`);
  }

  function heal(b, t, n) {
    const before = t.hp;
    t.hp = Math.min(t.maxHp, t.hp + n);
    emit(b, 'heal', t, { n: t.hp - before });
    log(b, `${josa(t.name, '이', '가')} 체력을 ${t.hp - before} 회복했다.`, 'good');
    if (t.door && t.hp > 0) {
      t.door = false;
      addMods(t, [['acc', -5, 3], ['speed', -2, 3]]); // 사경의 후유증
      Lab.scar(b.run, t, b);
      emit(b, 'status', t, { text: '사경에서 벗어남' });
    }
  }

  // 퇴각 시도: 실패하면 차례를 잃는다
  function flee(b) {
    const u = activeUnit(b);
    if (b.over || !u || u.side !== 'hero') return { error: '지금은 물러날 수 없다' };
    endTurn(b, u);
    emit(b, 'act', u, { name: '퇴각' });
    const dice = Lab.fleeDice(b);
    if (dice) { emit(b, 'dice', u, dice); log(b, `퇴각 주사위 ${dice.d.join(' + ')}${dice.plus ? ` + ${dice.plus}` : ''} = ${dice.sum}`); }
    if (dice ? dice.ok : b.run.rng.chance(b.enc.flee || R.fleeChance)) { log(b, '등을 돌려 달아났다.'); b.over = 'fled'; }
    else { log(b, '퇴로가 막혔다! 퇴각에 실패했다.', 'bad'); emit(b, 'status', u, { text: '퇴각 실패' }); addStress(b, u, 6); }
    return { events: flush(b) };
  }

  // --- 적의 판단: 쓸 수 있는 기술 중 비중대로, 대상은 표식과 성향에 끌린다 ---
  function chooseFoeSkill(b, f) {
    if (f.charging) return f.charging.broken ? null : f.charging.next;
    const def = D.FOES[f.key], plan = Lab.foePlan(b, f);
    if (plan !== undefined) return plan;
    if (def.pattern) {
      const id = def.pattern[(b.round - 1) % def.pattern.length][f.slot];
      return id === 'blackout' ? null : id;
    }
    const pool = Lab.foeSkills(b, f, def.skills).map((id) => [id, D.FOE_SKILLS[id]]).filter(([, s]) => s.w > 0 && reaches(b, f, s.from) && (!attacks(s) || s.ranks.some((r) => b.heroes[r - 1])));
    if (!pool.length) return null;
    let roll = b.run.rng.next() * pool.reduce((t, [, s]) => t + s.w, 0);
    for (const [k, s] of pool) { roll -= s.w; if (roll < 0) return k; }
    return pool[pool.length - 1][0];
  }
  function foeTargets(b, s) {
    let can = s.ranks.map((r) => b.heroes[r - 1]).filter(Boolean);
    if (!can.length) can = b.heroes.slice(-1); // 보스가 빈 열을 노릴 때
    if (s.pick === 'all') return can;
    if (can.some((h) => Lab.hidden(b, h))) { can = can.filter((h) => !Lab.hidden(b, h)); if (!can.length) can = b.heroes.filter((h) => !Lab.hidden(b, h)).slice(-1); }
    const best = s.pick === 'weak' ? can.slice().sort((x, y) => x.hp - y.hp)[0] : s.pick === 'stressed' ? can.slice().sort((x, y) => y.stress - x.stress)[0] : null;
    const weight = (h) => 1 + (h.st.mark ? 3 : 0) + (h === best ? 1.2 : 0);
    let roll = b.run.rng.next() * can.reduce((t, h) => t + weight(h), 0);
    for (const h of can) { roll -= weight(h); if (roll < 0) return [h]; }
    return [can[0]];
  }
  function foeAct(b) {
    const f = activeUnit(b);
    b.w_who = null;
    if (b.over || !f || f.side !== 'foe') return flush(b);
    const broken = f.charging && f.charging.broken;
    const id = chooseFoeSkill(b, f);
    f.charging = null;
    const wear = wearOff(f);
    b.active = null;
    foeUse(b, f, id, broken);
    wear();
    checkOver(b);
    return flush(b);
  }
  function foeUse(b, f, id, broken) {
    if (!id) {
      emit(b, 'act', f, { name: broken ? '비틀거림' : '다가옴' });
      if (broken || f.boss) log(b, `${josa(f.name, '은', '는')} 흐트러져 아무것도 하지 못한다.`, 'good');
      else { log(b, `${josa(f.name, '이', '가')} 자리를 옮긴다.`); shift(b, f, -1); }
      return;
    }
    const s = D.FOE_SKILLS[id];
    const targets = attacks(s) ? foeTargets(b, s) : [];
    emit(b, 'act', f, { name: s.name, attack: attacks(s), targets: targets.map((h) => h.uid) });
    if (s.charge) {
      f.charging = { next: s.charge, breakAt: s.breakAt || 0, taken: 0 };
      log(b, `${josa(f.name, '이', '가')} 「${s.name}」… 다음 행동이 위험하다!`, 'bad');
    }
    if (s.light) { changeLight(b, s.light); log(b, `${josa(f.name, '이', '가')} 등불을 ${-s.light} 빼앗았다.`, 'bad'); }
    if (s.selfHeal) { const n = Math.min(s.selfHeal, f.maxHp - f.hp); f.hp += n; if (n) emit(b, 'heal', f, { n }); }
    if (s.healAll) living(b).forEach((o) => { const n = Math.min(s.healAll, o.maxHp - o.hp); if (n) { o.hp += n; emit(b, 'heal', o, { n }); } });
    if (s.protAll) { living(b).forEach((o) => { addMods(o, [['prot', s.protAll, 2]]); emit(b, 'status', o, { text: '껍데기' }); }); log(b, '적 무리가 껍데기를 둘렀다. 방어가 오른다.'); }
    for (const h of targets) if (b.heroes.includes(h) && !b.over) { const to = h.st.guard ? find(b, h.st.guard.by) || h : h; strike(b, f, h, s); counter(b, to, f); }
    if (!b.over && b.foes.includes(f) && !f.corpse) Lab.foeExtra(b, f, s, targets);
    if (s.selfMove && b.foes.includes(f)) shift(b, f, s.selfMove);
  }

  YD.util = { makeRng, clamp, josa };
  // 보스 규칙(js/bosses.js)이 쓰는 안쪽 함수
  YD.battle = { grit, core: { emit, log, hurt, addStress, partyStress, changeLight, makeFoe, checkOver, interrupt, heal, addMods }, sizeOf, ranksOf, createBattle, options, preview, damageRange, next, skillsOf, heroAct, foeAct, flee, activeUnit, rankOf, find, living, stat, dotOf, resist, attacks, lightOf, lightTier, relicMod };
})(typeof window !== 'undefined' ? window : globalThis);
