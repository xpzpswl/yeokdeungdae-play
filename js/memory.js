// 전 주인의 마지막 기억: 용병이 죽으면 가장 아끼던 장비 한 점에 기억이 남고, 둘 가운데 하나를 새긴다. (화면은 gear-ui.js)
// 기억은 이력의 그 사람에게 붙는다: it.log.who[i].mem = { key: 직업, opts: [어떻게 죽었나, 어떻게 살았나], got: 새긴 것, skip: 새기지 않음, faded: 새 기억에 밀려 흐려짐 }
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, Lab = YD.lab;
  const MAX = 3; // 장비 하나가 또렷이 지니는 기억. 넘치면 가장 오래된 것이 흐려진다
  const rank = (b, h) => b.heroes.indexOf(h) + 1, big = (run) => { const r = !run.hall && run.map && run.map.rooms[run.at]; return run.expedition === 'raid' || !!r && (r.kind === 'goal' || r.kind === 'elite'); };
  const foes = (kind) => (b) => b.foes.some((f) => !f.corpse && Lab.foeKind(f.key) === kind);
  // mod: 능력치, when: 걸리는 때(없으면 늘), grit: 사경에서 버틸 확률, calm: 전투를 시작할 때 덜어 주는 스트레스, say: 죽은 이의 말
  const MEM = {
    // 어떻게 죽었나
    beast: { name: '이빨 자국', mod: { vs_beast: 0.1 }, sees: foes('beast'), say: '왼쪽에서 물어. 왼쪽부터 막아.' },
    human: { name: '낯익은 얼굴', mod: { vs_human: 0.1 }, sees: foes('human'), say: '아는 얼굴이라도 멈추지 마. 나는 멈췄어.' },
    sea: { name: '밀물 소리', mod: { vs_sea: 0.1 }, sees: foes('sea'), say: '물소리가 끊기면 뛰어. 바로 뒤에 있어.' },
    machine: { name: '멈추지 않던 톱니', mod: { vs_machine: 0.1 }, sees: foes('machine'), say: '세 번 돌고 한 번 쉬어. 그때 찔러.' },
    boss: { name: '닿지 못한 한 걸음', desc: '강적이나 던전의 주인과 싸울 때 피해 +10%', mod: { dmg: 0.1 }, when: (b) => big(b.run), say: '거의 다 왔었는데. 한 걸음만 더 가 줘.' },
    dark: { name: '꺼진 등불', desc: `등불이 ${G.DARK}보다 어두우면 명중 +8, 회피 +8`, mod: { acc: 8, dodge: 8 }, when: (b) => b.run.light < G.DARK, say: '불이 꺼져도 숨소리는 들려. 네 귀를 믿어.' },
    wound: { name: '멎지 않던 피', mod: { res_bleed: 20, res_blight: 20 }, say: '상처부터 묶어. 괜찮은 척하지 말고.' },
    mind: { name: '끝내 삼킨 말', mod: { stressTaken: -0.12 }, say: '무서우면 무섭다고 해. 나는 못 했어.' },
    alone: { name: '홀로 남은 밤', desc: '함께 싸우는 동료가 셋 이하면 피해와 방어 +8%', mod: { dmg: 0.08, prot: 0.08 }, when: (b) => b.heroes.length < 4, say: '혼자가 아니야. 내가 여기 있잖아.' },
    hold: { name: '마지막 버팀', desc: '사경에서 버틸 확률 +6%', grit: 6, say: '손을 놓지 마. 아직 버틸 수 있어.' },
    // 어떻게 살았나
    guard: { name: '등 뒤의 사람들', desc: '앞의 두 열에 서면 방어 +7%', mod: { prot: 0.07 }, when: (b, h) => rank(b, h) <= 2, say: '뒤는 돌아보지 마. 다들 거기 있어.' },
    blade: { name: '먼저 뻗은 손', desc: '전투의 첫 턴에 피해 +18%', mod: { dmg: 0.18 }, when: (b) => b.round <= 1, say: '망설이면 늦어. 먼저 가.' },
    bow: { name: '숨을 멈추는 법', desc: '뒤의 두 열에 서면 명중 +6, 치명타 +3', mod: { acc: 6, crit: 3 }, when: (b, h) => rank(b, h) >= 3, say: '숨을 멈추고 셋까지 세. 그다음에 놔.' },
    heal: { name: '따뜻한 손', mod: { heal: 0.12 }, say: '어디가 아픈지 먼저 물어봐 줘.' },
    arcane: { name: '지켜 낸 불씨', desc: '등불이 50 이상이면 피해 +8%', mod: { dmg: 0.08 }, when: (b) => b.run.light >= 50, say: '불만 꺼뜨리지 마. 나머지는 불이 다 해 줘.' },
    kills: { name: '손에 밴 무게', mod: { dmg: 0.05 }, say: '무거울수록 깊이 박혀. 겁내지 마.' },
    trips: { name: '돌아오던 길', mod: { hp: 4 }, say: '나가는 길은 늘 외워 둬. 꼭 돌아가야 해.' },
    capt: { name: '단장의 목소리', desc: '전투를 시작할 때 일행 모두의 스트레스 −3', calm: 3, say: '다들 내 목소리 들리지? 같이 가자.' },
    shade: { name: '그림자를 본 눈', mod: { dodge: 6 }, say: '그건 천천히 다가와. 보이면 바로 비켜.' },
    first: { name: '못다 한 첫걸음', mod: { speed: 2 }, say: '나는 한 걸음밖에 못 갔어. 네가 대신 멀리 가 줘.' },
  };
  const DEATH = ['beast', 'human', 'sea', 'machine', 'boss', 'dark', 'wound', 'mind', 'alone', 'hold'];
  for (const k in MEM) { MEM[k].desc = MEM[k].desc || G.sumText(MEM[k].mod); (D.ICON = D.ICON || {})['mem_' + k] = 'mem_' + k; }

  // ---------- 장비에 새긴 기억 ----------
  const held = (it) => it.log.who.filter((e) => e.mem && e.mem.got && !e.mem.faded);
  const wait = (it) => it.log.who.filter((e) => e.mem && !e.mem.got && !e.mem.skip);
  const still = (it) => { const out = {}; held(it).forEach((e) => { const m = MEM[e.mem.got]; if (m.mod && !m.when) for (const k in m.mod) out[k] = (out[k] || 0) + m.mod[k]; }); return out; }; // 늘 걸리는 것: gear.js의 statsOf가 더한다
  const hash = (s) => [...s].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 11);
  const jobOf = (e) => e.key || (e.mem && e.mem.key) || Object.keys(D.HEROES).find((k) => D.HEROES[k].role === e.role) || 'gate';
  // 두 기억을 정한다. 이미 새긴 것은 되도록 피한다
  function pair(it, e, dead, life) {
    const have = held(it).map((x) => x.mem.got), one = (l, s) => { const f = l.filter((k) => !have.includes(k)), p = f.length ? f : l; return p[hash(e.uid + it.id + s) % p.length]; };
    return [one(dead, 'd'), one(life, 'l')];
  }
  function lived(e, x) {
    const l = [G.lineOf(x.key)];
    if (e.kills >= 8) l.push('kills'); if (x.trips >= 4) l.push('trips'); if (x.capt) l.push('capt'); if (x.shade >= 4) l.push('shade'); if (!x.trips) l.push('first');
    return l;
  }
  // 전투에서 쓰러지는 순간의 모습을 적어 둔다 (battle.js의 die가 부른다)
  Lab.fell = (b, h) => {
    if (!b.run.g) return;
    const l = ['hold'], kind = h.g_kin;
    if (kind && MEM[kind]) l.push(kind); if (big(b.run)) l.push('boss'); if (b.run.light < G.DARK) l.push('dark'); if (h.st && h.st.dots && h.st.dots.length) l.push('wound'); if (h.stress >= 60 || h.cracks && h.cracks.length) l.push('mind'); if (b.heroes.length < 2) l.push('alone');
    h.g_end = l;
  };
  const bond = (it, uid) => { const e = it.log.who.find((x) => x.uid === uid); return (e.clears || 0) * 6 + e.kills * 2 + it.r + { w: 1, a: 0.5, c: 0 }[G.BASES[it.b].slot]; };
  const dearest = (l, uid) => l.slice().sort((x, y) => bond(y, uid) - bond(x, uid))[0];
  // 귀환: 죽은 이마다 한 점. 가져온 장비가 있으면 그 가운데서, 없으면 두고 온 장비에 남는다
  function leave(c, run, dead, home, field) {
    const out = [];
    dead.forEach((h) => {
      const mine = (l) => l.filter((it) => it.log.who.some((e) => e.uid === h.uid && e.end && !e.mem)), a = mine(home), it = dearest(a.length ? a : mine(field), h.uid);
      if (!it) return;
      const e = it.log.who.find((x) => x.uid === h.uid);
      e.mem = { key: h.key, opts: pair(it, e, h.g_end || ['hold'], lived(e, { key: h.key, trips: h.trips || 0, capt: c.cap === h.uid, shade: h.gloom || 0 })) };
      out.push({ it, e, home: a.length > 0 });
    });
    return out;
  }
  // 기억이 없던 때의 저장: 이미 죽은 주인마다 한 점씩 기억을 남겨 준다
  function recall(c, l) {
    const who = {};
    l.forEach((it) => it.log.who.forEach((e) => { if (e.end) (who[e.uid] = who[e.uid] || []).push(it); }));
    for (const uid in who) {
      if (who[uid].some((it) => it.log.who.some((e) => e.uid === uid && e.mem))) continue;
      const it = dearest(who[uid], uid), e = it.log.who.find((x) => x.uid === uid), key = jobOf(e), foe = Object.keys(D.FOES).find((k) => D.FOES[k].name === e.cause), kind = foe && Lab.foeKind(foe);
      e.mem = { key, opts: pair(it, e, kind && MEM[kind] ? [kind, 'hold'] : ['hold'], lived(e, { key, trips: e.trips || 1 })) };
    }
  }
  // 새긴다. k가 비면 새기지 않고 보내 준다
  function engrave(it, uid, k) {
    const e = it && wait(it).find((x) => x.uid === uid);
    if (!e || k && !e.mem.opts.includes(k)) return null;
    if (!k) { e.mem.skip = 1; return { it, e }; }
    const l = held(it), old = l.length >= MAX ? l[0] : null;
    if (old) old.mem.faded = 1;
    e.mem.got = k;
    return { it, e, old };
  }

  // ---------- 전투 ----------
  const each = (h, f) => { if (h.gear) G.items(h).forEach((it) => { if (!it.broken) held(it).forEach((e) => f(MEM[e.mem.got], e, it)); }); };
  const mod0 = Lab.heroMod;
  Lab.heroMod = (b, h, key) => {
    let v = mod0(b, h, key);
    if (b.run && b.run.g && b.heroes) each(h, (m) => { if (m.when && m.mod[key] && m.when(b, h)) v += m.mod[key]; });
    return v;
  };
  const grit = (h) => { let v = 0; each(h, (m) => { v += m.grit || 0; }); return v; };
  const round0 = Lab.round;
  Lab.round = (b) => {
    round0(b);
    if (!b.run.g || b.round !== 1) return;
    let calm = 0, voice = null;
    const heard = (b.run.heard = b.run.heard || []);
    b.heroes.forEach((h) => each(h, (m, e, it) => {
      calm += m.calm || 0;
      const id = it.id + e.uid;
      if (!voice && !heard.includes(id) && (m.sees ? m.sees(b) : !m.when || m.when(b, h))) voice = { id, h, m, e, it };
    }));
    if (calm) { calm = Math.min(9, calm); b.heroes.forEach((h) => { h.stress = Math.max(0, h.stress - calm); }); YD.battle.core.log(b, `단장의 목소리가 들린다. 일행 모두 스트레스 −${calm}`, 'good'); }
    if (voice) { // 싸움마다 하나, 탐험마다 한 번씩만 들린다
      heard.push(voice.id);
      YD.battle.core.emit(b, 'shine', voice.h, { ico: 'mem_' + voice.e.mem.got, r: voice.it.r, mem: 1, name: `${voice.e.name}의 기억`, text: `“${voice.m.say}”` });
      YD.battle.core.log(b, `${voice.e.name}의 기억: “${voice.m.say}” ${voice.m.desc}`, 'good');
    }
  };

  YD.memory = { big, MAX, MEM, DEATH, held, wait, still, jobOf, leave, recall, engrave, grit };
})(typeof window !== 'undefined' ? window : globalThis);
