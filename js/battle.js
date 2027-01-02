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

  const STAND = { 234: '맨 앞에서는 못 써요', 123: '맨 뒤에서는 못 써요', 12: '전열에서만 써요', 34: '후열에서만 써요', 23: '가운데 두 자리에서만 써요', 1: '맨 앞에서만 써요', 4: '맨 뒤에서만 써요' };
  // 기술을 지금 쓸 수 있는지, 못 쓴다면 왜인지, 누구를 노릴 수 있는지
  function options(b, u, id) {
    const s = D.SKILLS[id];
    const rank = rankOf(b, u);
    const no = (reason) => ({ ok: false, reason, targets: [], aoe: !!s.aoe });
    const busy = b.sq && b.sq.on && u.side === 'hero' && squadNo(b, u, id);
    if (busy) return no(busy);
    if (s.ult && !((b.run.rush || 0) >= Lab.FULL)) return no(`기세가 부족해요 (${b.run.rush || 0} / ${Lab.FULL}). 치명타를 내거나 적을 처치하면 쌓여요`);
    if (!s.from.includes(rank)) return Object.assign(no(STAND[s.from.join('')] || `${s.from.join('·')}번 자리에서만 써요`), { from: s.from });
    if (s.free && u.slot === 2) return no('한 턴에 한 번만 바꿀 수 있어요');
    if (s.uses && (u.used[id] || 0) >= s.uses) return no('이번 전투에서는 더 쓸 수 없어요');
    if (s.light && b.run.light < -s.light) return no(`등불이 ${-s.light} 필요해요`);
    if (s.high && u.st.high) return no('이미 칼을 들고 있어요');
    let targets;
    if (s.side === 'self') targets = [u];
    else if (s.side === 'foe') {
      targets = b.foes.filter((f) => reaches(b, f, s.ranks));
      const seen = s.aoe ? targets : targets.filter((f) => !Lab.hidden(b, f)); // 숨은 적은 여럿을 치는 기술만 맞는다
      if (targets.length && !seen.length) return no('은신한 적은 직접 노릴 수 없어요');
      targets = seen;
    }
    else {
      targets = b.heroes.filter((h) => s.ranks.includes(rankOf(b, h)));
      if (s.notSelf) targets = targets.filter((h) => h !== u);
      if (s.swap) targets = targets.filter((h) => Math.abs(rankOf(b, h) - rank) === 1);
    }
    if (!targets.length) return no(s.side === 'foe' ? '사거리에 적이 없어요' : '대상이 될 동료가 없어요');
    return { ok: true, reason: '', targets: targets.map((t) => t.uid), aoe: !!s.aoe };
  }

  // --- 확률과 피해 ---
  function hitChance(b, src, dst, s) {
    if (dst.corpse) return 100;
    const c = s.acc + stat(b, src, 'acc') - stat(b, dst, 'dodge') + (src.side === 'foe' ? lightOf(b.run.light).foeAcc : (src.weapon || 0) * 3);
    return clamp(Lab.aimed ? Lab.aimed(b, src, dst, c) : c, 5, 95);
  }
  function critChance(b, src, s, dst) {
    const L = lightOf(b.run.light);
    const c = (s.crit === undefined && src.side === 'foe' ? 2 : s.crit || 0) + stat(b, src, 'crit');
    return clamp(src.side === 'hero' ? c + D.HEROES[src.key].crit + L.crit + (Lab.keen ? Lab.keen(b, src, dst) : 0) : c + L.foeCrit, 0, 60);
  }
  function damageRange(b, src, dst, s) {
    let m = 1 + stat(b, src, 'dmg');
    let base;
    if (src.side === 'hero') { base = Lab.armDmg(src) || D.HEROES[src.key].dmg; m += s.mod + (src.weapon || 0) * D.TOWN.weaponDmg + (dst.side === 'foe' ? Lab.study(b.run, dst.key) + Lab.versus(b, src, dst) : 0); }
    else { base = s.dmg; m = (m + lightOf(b.run.light).foeDmg) * R.foeDamage * (b.run.power || 1) * Lab.harsh(b.run); }
    if (s.vsMark && dst.st.mark) m *= s.vsMark;
    if (dst.st.reel && src.side === 'hero' && !dst.corpse) m *= 1 + R.ward.reel;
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
      p.crit = Math.round(critChance(b, src, s, dst));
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
      log(b, `${josa(h.name, '이', '가')} 다시 고개를 들었다. 각성: ${v.name} (${v.desc})`, 'good');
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
  const grit = (b, h) => clamp(R.deathResist[Math.min(R.deathResist.length, Math.max(1, (h.doors || 0) + (h.door ? 0 : 1))) - 1] + Lab.grip(b.run) + (YD.guild ? YD.guild.grip(h) + YD.guild.lead(b, 'grit') : 0) + (h.gear && h.gear.w && h.gear.w.first ? 8 : 0) + (YD.memory ? YD.memory.grit(h) + YD.tie.grit(h) + YD.legacy.grit(b) : 0), YD.guild && YD.guild.doomed(h) ? 0 : 5, YD.guild && YD.guild.doomed(h) ? 0 : 95);
  // 사경의 주사위: 합 + plus가 need 이상이면 버틴다. 두 개 다 1이면 언제나 쓰러지고 두 개 다 6이면 언제나 버틴다(저주로 이미 정해진 사람은 빼고)
  function save(b, h) {
    const n = Math.min(R.deathResist.length, Math.max(1, (h.doors || 0) + (h.door ? 0 : 1))) - 1, need = R.doorNeed[n], x = gritParts(b, h).slice(1).reduce((a, p) => a + p.n, 0);
    if (YD.guild && YD.guild.doomed(h)) return { need: 13, plus: 0, pct: 0 };
    const plus = need - clamp(need - Math.sign(x) * Math.round(Math.abs(x) / 10), 3, 12);
    return { need, plus, pct: twoDice(need - plus) };
  }
  const twoDice = (t) => { let k = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (x + y >= t) k++; return Math.round((k / 36) * 100); };
  // 그 힘의 까닭들: 화면이 보여 준다
  function gritParts(b, h) {
    const l = [], n = Math.min(R.deathResist.length, Math.max(1, (h.doors || 0) + (h.door ? 0 : 1))), add = (t, d, v, c, img) => { if (v) l.push({ t, d, n: v, c, img }); }, U = YD.guild, M = YD.memory;
    add(['첫 번째 사경', '두 번째 사경', '거듭된 사경'][n - 1], '한 전투에서 여러 번 빠질수록 낮아진다', R.deathResist[n - 1], 0);
    add('이번 싸움의 기운', '던전과 지닌 물건', Lab.grip(b.run), 2);
    if (U) { add('죽음의 그림자', '지난 사경의 흔적', U.grip(h), 2); add('단장이 지켜본다', '함께 간 단장', U.lead(b, 'grit'), 4); }
    if (h.gear && h.gear.w && h.gear.w.first) add('최초의 브로드 소드', '첫 장에서 뽑은 검', 8, 1, YD.gear.iconOf(h.gear.w));
    if (M) { const it = h.gear && (h.gear.w || h.gear.a || h.gear.c), img = it && YD.gear.iconOf(it); add('장비에 남은 기억', '떠난 주인의 목소리', M.grit(h), 1, img); add('장비끼리의 인연', '같은 주인을 잃은 사이', YD.tie.grit(h), 3, img); add('공동 유산', '본부에 모신 장비', YD.legacy.grit(b), 4); }
    return l;
  }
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
    log(b, `${josa(h.name, '이', '가')} ${h.doors > 1 ? `${h.doors}번째 ` : ''}사경에 빠졌다! 앞으로 다칠 때마다 주사위 합이 ${((v) => `${v.need} 이상${v.plus ? `(보너스 ${v.plus > 0 ? '+' : '−'}${Math.abs(v.plus)})` : ''}`)(save(b, h))}이어야 버틴다.`, 'bad');
    { const l = b.heroes.filter((o) => o !== h && !o.door && D.VOICE[o.key]); if (l.length) speak(b, b.run.rng.pick(l), 'door', 35, h); }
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
    log(b, `${josa(h.name, '이', '가')} ${b.run.dream ? '쓰러졌다' : '죽었다'}.`, 'bad');
    checkOver(b);
    if (!b.over) partyStress(b, 15);
  }

  // 이번 탐험에서 누가 얼마나 했는지: 피해, 회복, 막은 피해. 결과 화면(end-ui.js)이 본다. b.hand: 지금 손을 쓰는 사람
  function credit(b, uid, k, n, pt) {
    if (!uid || !(n > 0)) return;
    const h = b.heroes.find((x) => x.uid === uid) || (b.run.fallen || []).find((x) => x.uid === uid); if (!h) return;
    const all = b.run.stats.by = b.run.stats.by || {}, r = all[uid] = all[uid] || { key: h.key, name: h.name, dmg: 0, heal: 0, block: 0, kills: 0, pt: 0 }, w = h.gear && h.gear.w;
    r[k] += n; r.pt += pt === undefined ? n : pt; if (w) r.w = { b: w.b, r: w.r, x: w.x };
  }
  function hurt(b, u, n, opt) {
    opt = opt || {};
    if (u.side === 'foe' && !u.corpse) credit(b, opt.by || b.hand, 'dmg', Math.min(n, u.hp));
    const atDoor = u.side === 'hero' && u.door;
    u.hp = Math.max(0, u.hp - n);
    emit(b, 'hit', u, { n, crit: opt.crit, kind: opt.kind });
    if (u.side === 'foe') {
      if (u.hp <= 0) return killFoe(b, u, opt);
      if (u.charging && u.charging.breakAt) {
        u.charging.taken += n;
        if (u.charging.taken >= u.charging.breakAt) interrupt(b, u, '때려서');
      }
      if (Lab.ache) Lab.ache(b, u, n);
    } else if (atDoor) {
      const v = save(b, u), cast = () => { const d = [b.run.rng.int(1, 6), b.run.rng.int(1, 6)], sum = d[0] + d[1] + v.plus; return { d, sum, live: sum >= v.need }; };
      let t = cast(); while (!t.live && Lab.again && Lab.again(b, u)) t = cast();
      const { d, sum, live } = t;
      emit(b, 'roll', u, { d, plus: v.plus, need: v.need, sum, live, parts: gritParts(b, u) });
      if (live) { emit(b, 'status', u, { text: '버텨 냈다!' }); log(b, `${josa(u.name, '이', '가')} 죽을 고비를 넘겼다.`, 'good'); }
      else die(b, u);
    } else if (u.hp <= 0) enterDoor(b, u);
  }
  // 적이 죽으면 시체가 남아 열을 막는다. 치명타나 지속 피해로 죽으면 남지 않는다.
  function killFoe(b, f, opt) {
    b.queue = b.queue.filter((q) => q.uid !== f.uid);
    if (f.corpse) { b.foes.splice(b.foes.indexOf(f), 1); emit(b, 'die', f); return; }
    if (D.FOES[f.key].still) { Lab.shatter(b, f); checkOver(b); return; } // 화분, 닻줄, 보스의 부위
    f.dr_bled = b.run.dream ? dotOf(f, 'bleed').n : 0; // 번외 던전: 쓰러질 때 흘리던 피
    const sleep = D.FOES[f.key].sleep; // 악몽에 취한 병사: 죽지 않고 다시 잠든다. 시체가 남지 않는다
    log(b, sleep ? `${josa(f.name, '이', '가')} 칼을 떨어뜨리고 다시 잠들었다.` : `${josa(f.name, '을', '를')} 쓰러뜨렸다.`, 'good');
    b.run.stats.kills = (b.run.stats.kills || 0) + 1; credit(b, opt.by || b.hand, 'kills', 1, f.boss ? 40 : f.nem || D.FOES[f.key].big ? 15 : 0);
    { const u = b.w_who && find(b, b.w_who); if (u) { u.w_kills = (u.w_kills || 0) + 1; Lab.slew(b, u, f); } } // 묘비록에 적는다
    f.charging = null;
    if (b.run.slain) b.run.slain[f.key] = (b.run.slain[f.key] || 0) + 1;
    rush(b, b.heroes[0], 'kill');
    if (f.nem) {
      const pay = Lab.bounty(f.nem);
      b.run.nemDead = true; b.run.silver += pay; f.nem = 0;
      emit(b, 'status', f, { text: `현상금 +${pay}` });
      log(b, `숙적 「${f.name}」, 이번에는 다시 일어나지 못한다. 은화 +${pay}`, 'good');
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
    if (Lab.toppled) Lab.toppled(b, f);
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
    const was = b.hand; b.hand = src.side === 'hero' ? src.uid : null;
    try { blow(b, src, dst, s); } finally { b.hand = was; }
  }
  function blow(b, src, dst, s) {
    const rng = b.run.rng;
    let stood = false; // 남을 대신해 맞는가
    if (dst.side === 'hero' && dst.st.guard) {
      const g = find(b, dst.st.guard.by);
      if (g) { log(b, `${josa(g.name, '이', '가')} ${josa(dst.name, '을', '를')} 감싸고 나섰다.`, 'good'); emit(b, 'status', g, { text: '대신 막음' }); dst = g; stood = true; }
    }
    if (!rng.chance(hitChance(b, src, dst, s))) {
      emit(b, 'miss', dst); if (src.side === 'foe' && dst.side === 'hero') dst.st.slid = 1; // 피했다: 되받아칠 수 있는 사람이면 counter에서 쓴다
      log(b, `${josa(dst.name, '이', '가')} ${josa(s.name, '을', '를')} 피했다.`);
      return;
    }
    const range = damageRange(b, src, dst, s);
    const crit = !dst.corpse && rng.chance(critChance(b, src, s, dst));
    const n = crit ? Math.round(range[1] * 1.5) : rng.int(range[0], range[1]);
    const wasCorpse = dst.corpse;
    if (src.side === 'hero') delete dst.st.reel; // 비틀거림은 한 대에 풀린다
    Lab.reveal(b, dst);
    log(b, `${src.name}의 ${s.name}: ${dst.name}${wasCorpse ? '의 시체' : ''}에게 피해 ${n}${crit ? ' (치명타!)' : ''}`);
    if (dst.side === 'hero') { const p = Math.max(0, Math.min(0.9, stat(b, dst, 'prot'))); credit(b, dst.uid, 'block', Math.round((n * p) / (1 - p)) + (stood ? n : 0)); dst.g_by = src.name; dst.g_key = src.thief ? '' : src.key; dst.g_kin = Lab.foeKind(src.key); } // 쓰러지면 사망 원인이 된다
    hurt(b, dst, n, { crit });
    if (!wasCorpse) Lab.struck(b, src, dst, n, crit);
    if (s.loot && !wasCorpse) { b.run.silver += s.loot; emit(b, 'status', src, { text: `은화 +${s.loot}` }); }
    if (crit && src.side === 'hero') { b.run.stats.crits = (b.run.stats.crits || 0) + 1; speak(b, src, 'crit', 32); rush(b, src, 'crit'); }
    if (crit && dst.side === 'hero') rush(b, dst, 'hurt');
    if (!crit && dst.side === 'hero' && b.heroes.includes(dst) && dst.hp > 0 && dst.hp < dst.maxHp * 0.35) speak(b, dst, 'hurt', 28);
    if (crit) { // 치명타는 사기를 흔든다
      if (src.side === 'hero') b.heroes.slice().forEach((h) => addStress(b, h, h === src ? -5 : -3));
      else if (!b.over) { addStress(b, dst, 8); partyStress(b, 3, dst); }
    }
    if (!crit && !wasCorpse && src.side === 'hero' && dst.side === 'foe' && (dst.corpse || !find(b, dst.uid))) speak(b, src, 'kill', 8);
    if (b.over || wasCorpse || dst.corpse || !find(b, dst.uid)) return;
    const more = src.mutant ? Lab.MUTANTS[src.mutant].stress || 0 : 0;
    const pain = src.side === 'foe' && dst.side === 'hero' && n > 0 ? (n >= dst.maxHp * R.bigHit ? R.bigStress : R.hitStress) : 0; // 맞는 것만으로도 지친다
    if (s.stress || more || pain) addStress(b, dst, src.side === 'foe' ? ((s.stress || 0) + more) * R.foeStress + pain : s.stress);
    if (!find(b, dst.uid)) return;
    const lands = (kind, base) => {
      if (rng.chance(effectChance(b, dst, kind, base))) return true;
      emit(b, 'status', dst, { text: '저항' });
      return false;
    };
    for (const [kind, label] of [['bleed', '출혈'], ['blight', '부식']]) {
      if (s[kind] && lands(kind, s[kind][2])) { dst.st.dots.push({ kind, n: s[kind][0], t: s[kind][1], by: b.hand || undefined }); emit(b, 'status', dst, { text: label }); }
    }
    if (s.mark) { dst.st.mark = Math.max(dst.st.mark, s.mark); emit(b, 'status', dst, { text: '표식' }); }
    if (s.debuff) addMods(dst, s.debuff);
    if (s.stun && !dst.st.stun && lands('stun', s.stun)) {
      dst.st.stun = true;
      emit(b, 'status', dst, { text: '기절' });
      Lab.stunned(b, dst);
      interrupt(b, dst, '기절시켜');
    }
    if (s.push && lands('move', s.move) && shift(b, dst, s.push)) {
      emit(b, 'status', dst, { text: s.push > 0 ? '밀려남' : '끌려옴' });
      interrupt(b, dst, '자리를 흩뜨려');
    }
  }

  // 가끔 던지는 한마디(voice.js). 한 라운드에 두 번까지, 같은 전투에서 같은 말은 하지 않는다. 동료가 사경에 빠졌을 때는 세지 않는다
  function speak(b, h, when, pct, o) {
    const v = b.vo = b.vo && b.vo.r === b.round ? b.vo : { r: b.round, n: 0, said: b.vo ? b.vo.said : [] }, l = ((D.VOICE[h.key] || {})[when] || []).map((t, i) => [t, h.key + when + i]).filter((x) => !v.said.includes(x[1]));
    if (!l.length || b.over || (!o && v.n >= 2) || !b.run.rng.chance(pct)) return;
    const [text, id] = b.run.rng.pick(l);
    v.said.push(id); if (!o) v.n++;
    emit(b, 'line', h, { text: o ? text.replace('{name}', o.name) : text, when });
  }
  // 반격 자세는 한 번 되받아치면 풀린다
  const COUNTER = { name: '되받아치기', mod: 0, acc: 92, crit: 4 };
  function counter(b, h, f) {
    const slid = h.st.slid; h.st.slid = 0;
    if (b.over || !(h.st.riposte || (slid && Lab.dodged(b, h))) || !b.heroes.includes(h) || !living(b).includes(f)) return;
    log(b, `${josa(h.name, '이', '가')} 되받아친다!`, 'good');
    if (!slid || !Lab.dodged(b, h)) h.st.riposte = 0;
    emit(b, 'status', h, { text: '반격!' });
    strike(b, h, f, slid && Lab.dodged(b, h) || COUNTER);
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
    if (stink) { log(b, '시체 썩는 냄새에 앞 열이 괴로워한다.', 'bad'); front().forEach((h) => addStress(b, h, Math.min(Q.max, stink))); checkOver(b); }
  }
  // 대열을 뒤섞는다. 섞어도 그대로면 한 칸씩 민다
  function tangle(l, rng) {
    const was = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = rng.int(0, i); [l[i], l[j]] = [l[j], l[i]]; }
    if (l.length > 1 && l.every((u, i) => u === was[i])) l.push(l.shift());
  }
  function newRound(b) {
    b.round++;
    const rng = b.run.rng; let raid = null;
    if (b.round > 1) {
      rot(b);
      if (b.over) return;
      const tire = b.enc.fatigue || R.fatigueRound;
      if (b.round >= tire) {
        log(b, '싸움이 길어져 모두 지쳐 간다.', 'bad');
        partyStress(b, R.fatigueStress + (b.round - tire) * 3); // 갈수록 심해진다: 끝나지 않는 싸움은 없다
        checkOver(b);
        if (b.over) return;
      }
    } else if (b.surprise === 'hero') {
      log(b, '기습당했다! 대열이 뒤엉켰다.', 'bad'); tangle(b.heroes, rng); raid = { side: 'hero', out: [] };
    } else if (b.surprise === 'foe') { // 우리가 기습했다: 적의 대열이 뒤엉키고, 날랜 절반은 기절한 채로 첫 턴을 맞는다
      tangle(b.foes, rng); const l = living(b).filter((f) => !f.boss && !(D.FOES[f.key] || {}).still).sort((x, y) => stat(b, y, 'speed') - stat(b, x, 'speed')), out = l.slice(0, Math.ceil(l.length * R.sneakStun));
      out.forEach((f) => { f.st.stun = true; }); raid = { side: 'foe', out: out.map((f) => f.uid) };
      log(b, `기습! 적의 대열이 뒤엉키고 ${out.length}마리가 기절했다.`, 'good');
    }
    emit(b, 'round', null, { n: b.round, surprise: b.round === 1 ? b.surprise : null });
    if (raid) emit(b, 'raid', null, raid);
    petActs(b);
    if (b.over) return;
    Lab.round(b);
    if (b.over) return;
    if (R.squad) return openSquad(b);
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

  // 차례의 첫머리: 막아 주기가 닳고, 출혈과 부식이 아프다. 쓰러지면 false
  function bleedOut(b, u) {
    b.heroes.forEach((h) => { const g = h.st.guard; if (g && g.by === u.uid && --g.t <= 0) h.st.guard = null; });
    for (const [kind, label] of [['bleed', '피를 흘린다'], ['blight', '부식으로 타들어 간다']]) {
      const d = dotOf(u, kind), by = (u.st.dots.find((x) => x.kind === kind && x.by) || {}).by;
      if (!d.n) continue;
      u.st.dots.forEach((x) => { if (x.kind === kind) x.t--; });
      u.st.dots = u.st.dots.filter((x) => x.t > 0);
      log(b, `${josa(u.name, '이', '가')} ${label}. 피해 ${d.n}`);
      hurt(b, u, d.n, { kind, by });
      if (b.over || !find(b, u.uid) || u.corpse) return false;
    }
    return true;
  }
  // 기절해 있었으면 차례를 잃고 true
  function dazed(b, u) {
    if (!u.st.stun) return false;
    u.st.stun = false;
    if (u.charging && u.charging.broken) u.charging = null; // 끊긴 벌로 잃는 차례는 한 번뿐
    addMods(u, [['res_stun', 50, 2]]); // 연속 기절 방지
    emit(b, 'status', u, { text: '기절: 차례 잃음' });
    log(b, `${josa(u.name, '은', '는')} 기절해서 꼼짝도 못 한다.`);
    endTurn(b, u);
    return true;
  }

  // --- 함께 움직이는 차례 (RULES.squad) ---
  // 한 라운드: 적의 노림수가 먼저 보이고 → 우리 넷이 힘을 나눠 쓰고 → 적이 노린 대로 움직인다. 보스의 첫 행동과 기습은 우리보다 앞선다.
  // b.sq = { on, pow 남은 힘, max, left 아직 움직일 수 있는 사람, late 묶이거나 지목된 사람, wear 차례가 끝나면 효과가 닳는 사람, used { uid: { w, a, m, u } }, quick }
  function openSquad(b) {
    const rng = b.run.rng, early = [], late = [], v = (f) => stat(b, f, 'speed') + rng.int(1, 8) + rng.next() * 0.5;
    living(b).forEach((f) => {
      if (f.boss) { early.push({ uid: f.uid, slot: 0, v: 99 }); late.push({ uid: f.uid, slot: 1, v: -99 }); }
      else late.push({ uid: f.uid, slot: 0, v: v(f) });
    });
    late.sort((x, y) => y.v - x.v);
    // 기습당했다: 날랜 적 몇이 먼저 달려든다
    if (b.round === 1 && b.surprise === 'hero') { const l = late.filter((q) => !(D.FOES[find(b, q.uid).key] || {}).still); l.slice(0, Math.ceil(l.length * R.raidShare)).forEach((q) => early.push(Object.assign({}, q))); }
    b.sq = null;
    b.queue = early.concat({ squad: 1 }, late);
  }
  const mean = (l) => l.reduce((s, x) => s + x, 0) / Math.max(1, l.length);
  const bound = (b, h) => !!(h.st.held || (h.st.puppet && b.round > h.st.puppet.r)); // 닻줄에 묶였거나 지휘봉에 끌려간다
  function startSquad(b) {
    const S = (b.sq = { on: true, pow: 0, max: 0, left: [], late: [], wear: [], used: {}, quick: false });
    for (const h of b.heroes.slice()) {
      if (b.over) break;
      if (!b.heroes.includes(h)) continue;
      h.slot = 0;
      if (!bleedOut(b, h) || dazed(b, h)) continue;
      if (bound(b, h)) { S.late.push(h.uid); continue; }
      if (Lab.turn(b, h)) { endTurn(b, h); continue; }
      if (b.over || !b.heroes.includes(h)) continue;
      if (h.st.mask) { partyStress(b, Lab.MASK_STRESS, h); if (b.over) break; }
      if (h.st.riposte) h.st.riposte--;
      b.active = h.uid;
      mindActs(b, h);
      if (b.active === h.uid && b.heroes.includes(h)) enlist(b, h);
      b.active = null;
    }
    S.left = S.left.filter((id) => find(b, id)); // 뒤에 선 사람의 차례 첫머리에 앞사람이 쓰러졌을 수도 있다
    if (b.over || !living(b).length) { S.on = false; checkOver(b); return; }
    const foes = living(b).filter((f) => !(D.FOES[f.key] || {}).still);
    S.quick = S.left.length > 0 && foes.length > 0 && mean(S.left.map((id) => stat(b, find(b, id), 'speed'))) > mean(foes.map((f) => stat(b, f, 'speed')));
    S.pow = S.max = Math.max(R.powMin, S.left.length + S.late.length + R.powMore) + (S.quick && (R.powQuick === 2 || b.round === 1 && R.powQuick) ? 1 : 0) + (b.round === 1 && b.surprise === 'foe' ? R.powSneak : 0) + (Lab.burst ? Lab.burst(b) : 0) + (b.ward || 0);
    if (b.ward) S.plus = b.ward; delete b.ward;
    b.queue.forEach((q) => { const f = q.uid && find(b, q.uid); if (f && f.side === 'foe') { aimAt(b, f, q.slot); soonAt(b, f); } });
    b.active = S.left[0] || null;
  }
  function enlist(b, h) {
    const S = b.sq;
    S.left.push(h.uid); S.wear.push(h.uid);
    if (h.st.mark) h.st.mark--;
    h.st.mods.forEach((m) => { m.o = 1; }); // 지금 걸려 있는 것만 차례가 끝날 때 닳는다
  }
  // 기술이 나오는 곳: w 무기, a 방어구, m 자리 교체, p 넘기기, f 탈 바꾸기, u 비장의 한 수. 한 곳은 한 차례에 한 번만 쓴다
  function partOf(h, id) {
    const s = D.SKILLS[id], base = s.of || id;
    if (s.ult) return 'u';
    if (s.free) return 'f';
    if (id === 'move') return 'm';
    if (id === 'pass') return 'p';
    if (h.gear && YD.gear) { const [w, a] = YD.gear.halves(h); return a.includes(base) && !w.includes(base) ? 'a' : 'w'; }
    return attacks(s) ? 'w' : 'a';
  }
  // 몸을 지키는 자세: 쓰고 나면 그 사람은 이번 차례에 더 움직이지 못한다
  const defends = (s) => s.side !== 'foe' && !attacks(s) && !s.heal && !!(s.guard || s.riposte || s.mark || s.hide || (s.buff || []).concat(s.selfBuff || []).some(([k, v]) => k === 'prot' && v > 0));
  // 드는 힘. 자료에 cost가 있으면 그대로, 없으면 센 기술과 여럿에게 닿는 기술은 2
  function costOf(id) {
    const s = D.SKILLS[id];
    if (s.cost !== undefined) return s.cost;
    if (id === 'pass' || s.free || s.ult) return 0;
    if (s.swap || defends(s)) return 1;
    if (attacks(s)) return s.aoe || (s.hits || 1) > 1 || s.mod >= 0.15 ? 2 : 1;
    return s.aoe && s.heal || (s.heal && s.heal[1] >= 8) ? 2 : 1;
  }
  function squadNo(b, u, id) {
    const S = b.sq, name = u.name;
    if (S.late.includes(u.uid)) return u.st.held ? (Lab.grasped && Lab.grasped(b, u)) || `${josa(name, '이', '가')} 묶여 있다. 닻줄을 끊어야 풀린다` : `${josa(name, '이', '가')} 지휘봉에 끌려다닌다. 치유하거나 달래면 풀린다`;
    if (!S.left.includes(u.uid)) return (S.still || {})[u.uid] ? `${josa(name, '은', '는')} 방어 중이에요` : `${josa(name, '은', '는')} 이번 턴에 더 움직일 수 없어요`;
    const p = partOf(u, id);
    if (p !== 'p' && p !== 'f' && (S.used[u.uid] || {})[p]) return p === 'm' ? '이번 턴에 이미 움직였어요' : '이번 턴에 이미 썼어요';
    return costOf(id) > S.pow ? '행동력이 부족해요' : '';
  }
  const everySkill = (b, u) => skillsOf(u).concat(D.COMMON, Lab.extras(u), Lab.ultOf(b.run, u) || []);
  const able = (b, u) => everySkill(b, u).some((id) => id !== 'pass' && !D.SKILLS[id].free && options(b, u, id).ok);
  function squadNext(b) {
    const S = b.sq;
    S.left = S.left.filter((id) => b.heroes.some((h) => h.uid === id));
    const can = S.left.filter((id) => able(b, find(b, id)));
    if (!can.length) { closeSquad(b); return flush(b); }
    if (!can.includes(b.active)) b.active = can[0];
    return flush(b);
  }
  // 우리 차례를 끝낸다
  function closeSquad(b) {
    const S = b.sq;
    if (!S || !S.on) return;
    b.foes.forEach((f) => { delete f.st.reel; if (f.aim) f.aim.hard = fierce(b, f); }); // 지금 붉은 테두리가 보이는 공격만 막은 보람이 있다
    S.on = false; b.active = null;
    b.heroes.forEach((h) => { if (S.wear.includes(h.uid)) { h.st.mods.forEach((m) => { if (m.o) { m.t--; delete m.o; } }); h.st.mods = h.st.mods.filter((m) => m.t > 0); } });
    for (const id of S.late) { const h = b.heroes.find((x) => x.uid === id); if (h && !b.over) { Lab.turn(b, h); endTurn(b, h); } }
    S.late = [];
    checkOver(b);
  }
  function endSquad(b) {
    if (b.over || !b.sq || !b.sq.on) return { error: '지금은 넘길 수 없다' };
    closeSquad(b);
    return { events: flush(b) };
  }
  // 움직일 사람을 고른다
  function pick(b, uid) { if (!b.sq || !b.sq.on || !b.heroes.some((h) => h.uid === uid)) return false; b.active = uid; return true; }
  // 한 사람이 움직인 뒤: 힘과 쓴 자리를 적고, 적의 노림수를 다시 본다
  function spend(b, u, id) {
    const S = b.sq, s = D.SKILLS[id], out = () => { S.left = S.left.filter((x) => x !== u.uid); };
    S.pow = Math.max(0, S.pow - costOf(id));
    (S.used[u.uid] = S.used[u.uid] || {})[partOf(u, id)] = 1;
    if (id === 'pass') out();
    if (defends(s)) { out(); (S.still = S.still || {})[u.uid] = 1; }
  }
  function regroup(b) {
    const S = b.sq;
    b.queue = b.queue.filter((q) => { // 적을 베고 한 번 더 움직인다 (밤손님의 단검)
      const h = q.uid && b.heroes.find((x) => x.uid === q.uid);
      if (h) { S.used[h.uid] = {}; S.pow++; if (!S.left.includes(h.uid)) S.left.push(h.uid); }
      return !h;
    });
    S.late.slice().forEach((id) => { const h = b.heroes.find((x) => x.uid === id); if (h && bound(b, h)) return; S.late = S.late.filter((x) => x !== id); if (h) enlist(b, h); }); // 풀려났다
    S.left = S.left.filter((id) => b.heroes.some((h) => h.uid === id));
    replan(b);
    const u = b.over ? null : S.left.map((id) => find(b, id)).filter((h) => able(b, h));
    b.active = null;
    return u;
  }
  // 적의 노림수: 무엇을 누구에게. 정해진 대로 움직이는 적과 준비 동작은 형편이 바뀌면 다시 셈한다
  function aimAt(b, f, slot) {
    const was = f.slot, step = f.g_step;
    f.slot = slot;
    const id = chooseFoeSkill(b, f), s = id && D.FOE_SKILLS[id];
    f.slot = was;
    f.aim = { r: b.round, slot, id, step, to: s && attacks(s) ? foeTargets(b, s).map((h) => h.uid) : [] };
  }
  // 보스는 우리 턴에 앞서서도 한 번 움직인다. 그 행동을 한 턴 앞서 정해 두고 알려 준다 (f.soon). 레이드 보스는 js/raid.js가 따로 셈한다
  function soonAt(b, f) {
    const a = f.aim, c = f.charging, slot = f.slot, s = a && a.id && !a.bell && !f.st.stun ? D.FOE_SKILLS[a.id] : null, old = f.soon; delete f.soon;
    if (!f.boss || f.corpse || f.key === 'g_titan' || !a) return;
    // 이번 턴의 두 번째 행동까지 마친 뒤의 모습으로 바꿔 놓고 고른다
    f.charging = s && s.charge ? { next: s.charge, breakAt: s.breakAt || 0, taken: 0 } : f.st.stun || a.bell || (c && c.wait && !c.broken && a.id !== c.next) ? c : null; if (s && s.charge && s.wait) f.charging.wait = s.wait;
    const key = (f.charging && f.charging.next) || '', keep = old && old.key === key && !D.FOES[f.key].pattern && old.id && fits(b, f, old.id);
    b.round++; f.slot = 0; if (old && old.due && !keep) f.jShown = false; const seen = f.jShown;
    f.soon = keep ? old : { r: b.round, key, id: chooseFoeSkill(b, f) }; if (!seen && f.jShown) f.soon.due = true;
    b.round--; f.slot = slot; f.charging = c;
  }
  const fits = (b, f, id) => { const s = D.FOE_SKILLS[id]; return reaches(b, f, s.from) && (!attacks(s) || s.ranks.some((r) => b.heroes[r - 1])); };
  // 미리 알려 준 첫 행동을 꺼낸다. 그사이 형편이 바뀌었으면 undefined
  function soonOf(b, f) {
    const n = f.soon, c = f.charging; delete f.soon;
    return !n || n.r !== b.round || !n.id || (c && (c.broken || !c.wait)) || (D.FOES[f.key].pattern && !n.due) || !fits(b, f, n.id) ? undefined : n.id;
  }
  // 화면에 보일 다음 턴의 첫 행동
  function soon(b, f) {
    const n = f.soon, s = n && n.id && D.FOE_SKILLS[n.id]; if (!s || n.r !== b.round + 1 || f.corpse) return null;
    const aim = f.aim, stun = f.st.stun; f.st.stun = false; f.aim = { r: b.round, slot: 0, id: n.id, to: attacks(s) ? s.ranks.map((r) => b.heroes[r - 1]).filter(Boolean).map((h) => h.uid) : [] };
    const I = intent(b, f, true); f.aim = aim; f.st.stun = stun; return I;
  }
  const fixed = (f) => !!(f.charging || D.FOES[f.key].pattern || f.key === 'g_titan' || f.size === 2 && f.key === 'lungkeeper');
  const drawn = (b, f) => { const h = f.aim.to.length === 1 && b.heroes.find((x) => x.uid === f.aim.to[0]); return h && h.st.mark ? h : null; };
  function replan(b) {
    if (b.over) return;
    for (const q of b.queue) {
      const f = q.uid && find(b, q.uid), a = f && f.aim;
      if (!f || f.side !== 'foe' || f.corpse || !a || a.r !== b.round || a.slot !== q.slot || a.bell) continue; // 종소리에 멈칫한 적은 다시 노리지 않는다
      const s = a.id && D.FOE_SKILLS[a.id];
      if (fixed(f)) {
        const was = f.g_step, to = a.to; f.g_step = a.step;
        aimAt(b, f, q.slot);
        if (f.aim.id === a.id && to.length === 1 && good(b, s, to)) { f.aim.to = to; if (a.lure) f.aim.lure = true; } // 노리던 사람은 그대로
        if (was === undefined && f.g_step === undefined) delete f.g_step;
      } else if (s && !reaches(b, f, s.from)) aimAt(b, f, q.slot);
      else if (s && attacks(s)) { if (s.pick === 'all') a.to = foeTargets(b, s).map((h) => h.uid); else if (!good(b, s, a.to)) a.to = foeTargets(b, s).map((h) => h.uid); }
      const n = f.aim, t = n.id && D.FOE_SKILLS[n.id];
      if (!n.lure && t && attacks(t) && t.pick !== 'all' && !drawn(b, f)) { // 도발: 표식을 단 사람에게 눈이 간다
        const bait = b.heroes.find((h) => h.st.mark && (h.st.bait || 0) !== b.round && good(b, t, [h.uid]));
        if (bait && b.run.rng.chance(R.taunt)) n.to = [bait.uid];
      }
      if (f.soon) soonAt(b, f);
    }
    b.heroes.forEach((h) => { if (h.st.mark) h.st.bait = b.round; else delete h.st.bait; }); // 한 번 본 도발은 이번 라운드에 다시 굴리지 않는다
  }
  const good = (b, s, to) => { const h = b.heroes.find((x) => x.uid === to[0]); return !!h && !Lab.hidden(b, h) && (s.ranks.includes(rankOf(b, h)) || !s.ranks.some((r) => b.heroes[r - 1])); };
  // 화면에 보일 노림수. sure: 누구를 노리는지 안다 (표식을 단 적, 도발에 걸린 적)
  function intent(b, f, plain) { // plain: 아직 누구를 노릴지 정하지 않은 다음 행동
    const a = f.aim;
    if (f.corpse || (D.FOES[f.key] || {}).still || !b.queue.some((q) => q.uid === f.uid)) return null;
    if (f.st.stun) return { name: '기절', idle: true, to: [] };
    if (!a || a.r !== b.round) return null;
    if (a.bell) return { name: '멈칫한다', idle: true, to: [] };
    if (!a.id) return { name: f.charging && f.charging.broken ? '비틀거린다' : '다가온다', idle: true, to: [] };
    const s = D.FOE_SKILLS[a.id], to = a.to.map((id) => b.heroes.find((h) => h.uid === id)).filter(Boolean), out = { id: a.id, name: s.name, s, to, all: s.pick === 'all', charge: !!s.charge, idle: !attacks(s) };
    if (out.idle || !to.length) return out;
    const can = b.heroes.filter((h) => s.ranks.includes(rankOf(b, h))), l = (can.length ? can : to).map((h) => damageRange(b, f, h, s));
    out.sure = !out.all && (can.length === 1 || (!plain && (!!a.lure || f.st.mark > 0 || to[0].st.mark > 0)));
    const d = out.sure ? [damageRange(b, f, to[0], s)] : l;
    out.dmg = [Math.min(...d.map((x) => x[0])) * (s.hits || 1), Math.max(...d.map((x) => x[1])) * (s.hits || 1)];
    out.rows = [...new Set((out.all || out.sure ? to : to).map((h) => (rankOf(b, h) <= 2 ? 'f' : 'b')))];
    return out;
  }

  // 강력한 공격인가: 화면의 붉은 테두리와 녹슨 종이 함께 쓴다
  const fierce = (b, f) => { const I = intent(b, f); return !!I && !!I.dmg && ((I.all && I.dmg[1] >= 6) || I.dmg[1] >= R.fierce * (b.heroes.reduce((n, h) => n + h.maxHp, 0) / b.heroes.length)); };
  // 사람이 움직이지 않는 행동 (소모품): 누구의 차례도 쓰지 않는다
  function aside(b, f) { b.w_who = null; f(); checkOver(b); if (b.over) b.sq.on = false; else regroup(b); return { events: flush(b) }; }

  // 다음 차례를 시작한다. b.active가 null이면 (기절 등으로) 차례가 지나간 것이니 다시 부르면 된다.
  function next(b) {
    if (b.sq && b.sq.on && !b.over) return squadNext(b);
    b.active = null;
    if (b.over) return flush(b);
    if (!b.queue.length) { newRound(b); return flush(b); }
    const q = b.queue.shift();
    if (q.squad) { startSquad(b); return flush(b); }
    const u = find(b, q.uid);
    if (!u || u.corpse) return flush(b);
    u.slot = q.slot;
    if (q.slot === 0) {
      if (!bleedOut(b, u)) return flush(b);
    }
    if (dazed(b, u)) return flush(b);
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
    if (!o.targets.includes(targetUid)) return { error: '노릴 수 없는 대상이에요' };
    if (D.SKILLS[skillId].free) { // 차례를 쓰지 않는 행동: 대기열 맨 앞에 다시 선다
      b.active = null;
      emit(b, 'act', u, { name: D.SKILLS[skillId].name, targets: [u.uid] });
      emit(b, 'line', u, { text: Lab.flip(b.run, u), when: 'mask' }); u.st.flip = b.round;
      if (b.sq && b.sq.on) { u.slot = 2; b.active = u.uid; return { events: flush(b) }; }
      b.queue.unshift({ uid: u.uid, slot: 2, v: 99 });
      return { events: flush(b) };
    }
    if (b.sq && b.sq.on) {
      b.active = null;
      spend(b, u, skillId);
      heroUse(b, u, skillId, targetUid, o); // 행동력을 쓴 뒤에 다시 물으면 '못 쓴다'가 되어 대상을 잃는다
      checkOver(b);
      const more = b.over ? null : regroup(b);
      if (more && more.includes(u)) b.active = u.uid;
      if (b.over) b.sq.on = false;
      return { events: flush(b) };
    }
    const wear = wearOff(u);
    b.active = null;
    heroUse(b, u, skillId, targetUid);
    wear();
    checkOver(b);
    return { events: flush(b) };
  }
  function heroUse(b, u, skillId, targetUid, was) {
    const s = Lab.tuned(b.run, u, skillId);
    const o = was || options(b, u, skillId);
    const targets = (o.aoe ? o.targets : [targetUid]).map((id) => find(b, id));
    emit(b, 'act', u, { id: skillId, name: s.name, ult: !!s.ult, attack: s.side === 'foe', targets: targets.map((t) => t.uid) });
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
      if (s.heal) { const r = healRange(b, s, u); b.hand = u.uid; heal(b, t, b.run.rng.int(r[0], r[1])); b.hand = null; Lab.mended(b, u, t); if (u !== t) speak(b, u, 'heal', 9); }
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
    emit(b, 'heal', t, { n: t.hp - before }); credit(b, b.hand, 'heal', t.hp - before);
    log(b, `${josa(t.name, '이', '가')} 체력을 ${t.hp - before} 채웠다.`, 'good');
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
    if (b.sq && b.sq.on) {
      if (b.sq.fled) return { error: '이번 차례에는 이미 퇴로를 찾아봤다' };
      if (!b.sq.left.includes(u.uid)) return { error: '아직 움직일 수 있는 사람만 퇴로를 찾을 수 있다' };
      b.sq.fled = true; b.sq.left = b.sq.left.filter((x) => x !== u.uid); b.sq.pow = Math.max(0, b.sq.pow - 1); b.active = null;
    } else endTurn(b, u);
    emit(b, 'act', u, { name: '도망' });
    const dice = Lab.fleeDice(b);
    if (dice) { emit(b, 'dice', u, dice); log(b, `도망 주사위 ${dice.d.join(' + ')}${dice.plus ? ` + ${dice.plus}` : ''} = ${dice.sum}`); }
    if (dice ? dice.ok : b.run.rng.chance(b.enc.flee || R.fleeChance)) { log(b, '뒤도 안 돌아보고 달아났다.'); b.over = 'fled'; }
    else { log(b, '퇴로가 막혔다! 도망에 실패했다.', 'bad'); emit(b, 'status', u, { text: '도망 실패' }); addStress(b, u, 6); }
    return { events: flush(b) };
  }

  // --- 적의 판단: 쓸 수 있는 기술 중 비중대로, 대상은 표식과 성향에 끌린다 ---
  function chooseFoeSkill(b, f) {
    if (f.charging && (f.charging.broken || !f.charging.wait)) return f.charging.broken ? null : f.charging.next; // wait: 여러 턴에 걸쳐 모으는 기술. 그동안은 하던 대로 움직인다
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
    const broken = f.charging && f.charging.broken, a = R.squad && f.aim && f.aim.r === b.round && f.aim.slot === f.slot && !b.queue.some((q) => q.squad) ? f.aim : null;
    if (a && a.id && attacks(D.FOE_SKILLS[a.id]) && !good(b, D.FOE_SKILLS[a.id], a.to)) a.to = null; // 노리던 사람이 먼저 쓰러졌다
    if (a && a.bell && !broken) { // 녹슨 종: 이번에는 멈칫하고, 다음 턴에 그대로 온다
      const wear = wearOff(f); b.active = null;
      emit(b, 'act', f, { name: '멈칫거림' }); log(b, `${josa(f.name, '이', '가')} 종소리에 멈칫한다.`, 'good');
      wear(); checkOver(b); return flush(b);
    }
    const told = R.squad && b.queue.some((q) => q.squad) ? soonOf(b, f) : undefined, id = a ? a.id : told !== undefined ? told : chooseFoeSkill(b, f);
    if (!(f.charging && f.charging.wait && !broken && id !== f.charging.next)) f.charging = null;
    const wear = wearOff(f);
    b.active = null;
    foeUse(b, f, id, broken, a && a.to, !!(a && a.hard));
    wear();
    checkOver(b);
    return flush(b);
  }
  // 강한 공격을 막아 냈다: h는 막는 자세로 그 공격을 받아 낸 사람
  function warded(b, h, f) {
    if (!b.ward) { b.ward = R.ward.pow; emit(b, 'status', h, { text: `행동력 +${b.ward}` }); }
    log(b, `${josa(h.name, '이', '가')} 강한 공격을 막아 냈다!`, 'good');
    if (living(b).includes(f)) { f.st.reel = 1; emit(b, 'status', f, { text: '비틀거림' }); }
  }
  function foeUse(b, f, id, broken, to, hard) {
    if (!id) {
      emit(b, 'act', f, { name: broken ? '비틀거림' : '다가옴' });
      if (broken || f.boss) log(b, `${josa(f.name, '은', '는')} 비틀거리느라 아무것도 못 한다.`, 'good');
      else { log(b, `${josa(f.name, '이', '가')} 자리를 옮긴다.`); shift(b, f, -1); }
      return;
    }
    const s = D.FOE_SKILLS[id];
    const targets = !attacks(s) ? [] : to && s.pick !== 'all' ? to.map((x) => b.heroes.find((h) => h.uid === x)) : foeTargets(b, s);
    emit(b, 'act', f, { name: s.name, attack: attacks(s), targets: targets.map((h) => h.uid) });
    if (s.charge) {
      f.charging = { next: s.charge, breakAt: s.breakAt || 0, taken: 0 }; if (s.wait) f.charging.wait = s.wait;
      log(b, `${josa(f.name, '이', '가')} 「${s.name}」… 다음에 큰 게 온다!`, 'bad');
    }
    if (s.light) { changeLight(b, s.light); log(b, `${josa(f.name, '이', '가')} 등불을 ${-s.light} 빼앗았다.`, 'bad'); }
    if (s.selfHeal) { const n = Math.min(s.selfHeal, f.maxHp - f.hp); f.hp += n; if (n) emit(b, 'heal', f, { n }); }
    if (s.healAll) living(b).forEach((o) => { const n = Math.min(s.healAll, o.maxHp - o.hp); if (n) { o.hp += n; emit(b, 'heal', o, { n }); } });
    if (s.protAll) { living(b).forEach((o) => { addMods(o, [['prot', s.protAll, 2]]); emit(b, 'status', o, { text: '껍데기' }); }); log(b, '적들이 껍데기를 둘러 방어가 올랐다.'); }
    let held = null; const still = (b.sq && b.sq.still) || {};
    for (const h of targets) if (b.heroes.includes(h) && !b.over) { const to = h.st.guard ? find(b, h.st.guard.by) || h : h; strike(b, f, h, s); if (still[to.uid] && b.heroes.includes(to) && !to.door) held = held || to; counter(b, to, f); }
    if (hard && held && !b.over && R.ward) warded(b, held, f);
    if (!b.over && b.foes.includes(f) && !f.corpse) Lab.foeExtra(b, f, s, targets);
    if (s.selfMove && b.foes.includes(f)) shift(b, f, s.selfMove);
  }

  YD.util = { makeRng, clamp, josa };
  // 보스 규칙(js/bosses.js)이 쓰는 안쪽 함수
  YD.battle = { fierce, aside, grit, save, core: { emit, log, hurt, addStress, partyStress, changeLight, makeFoe, checkOver, interrupt, heal, addMods }, sizeOf, ranksOf, createBattle, options, preview, damageRange, next, skillsOf, heroAct, foeAct, flee, activeUnit, endSquad, pick, costOf, partOf, defends, intent, soon, able, rankOf, find, living, stat, dotOf, resist, attacks, lightOf, lightTier, relicMod };
})(typeof window !== 'undefined' ? window : globalThis);
