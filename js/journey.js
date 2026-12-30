// 긴 여정 묶음(실험실 38~40번): 난이도, 24밤 이야기와 탐험지 깊이, 두 번째 보스, 두 겹의 등실, 결말 셋. DOM을 모릅니다.
// 이야기마다의 선택은 c.j = { mode, long }. 없으면 보통 난이도에 12밤이다.
(function (root) {
  const YD = root.YD, D = YD.data, T = D.TOWN, Lab = YD.lab, E = YD.explore, on = Lab.on;
  const josa = (...a) => YD.util.josa(...a); // util은 battle.js에서 뒤늦게 생긴다

  Object.assign(Lab.LIST, {
    j_deep: { no: 38, name: '깊은 단계의 보스', icon: 'reap', desc: '24밤 이야기에만 나온다. 깊은 단계의 보스는 새 기술을 하나 더 쓰고, 세 곳에서는 두 번째 보스도 나온다.', where: '탐험지의 「깊게」' },
    j_twofold: { no: 39, name: '두 겹의 등실', icon: 'door', desc: '24밤 이야기에만 나온다. 「뒤집힌 등실」이 바깥과 심장부로 나뉜다. 바깥을 돌파한 사람은 심장부에 못 가니 두 조를 키워야 한다.', where: '뒤집힌 등실' },
    j_end: { no: 40, name: '세 가지 결말', icon: 'shine', desc: '남은 밤, 살아남은 사람, 묘비 수에 따라 결말이 달라진다.', where: '이야기의 끝' },
  });
  Object.assign(Lab.WEIGHT, { j_deep: 0, j_twofold: 0, j_end: 0 });

  // ---------- 난이도와 길이 ----------
  // dmg: 적 피해 배율 / power: 적 체력과 피해 / resist: 사경에서 버틸 확률의 증감 / nights: [짧은, 긴]
  const MODES = {
    walk: { name: '산책', dmg: 0.8, power: 1, resist: 5, nights: [14, 28], desc: '적의 피해 −20%. 밤이 더 많고 사경에서도 더 잘 버틴다. 이야기를 느긋하게 즐기고 싶다면.' },
    norm: { name: '보통', dmg: 1, power: 1, resist: 0, nights: [12, 24], desc: '만든 사람이 생각한 어려움이다. 처음이라면 한 번쯤은 진다.' },
    dread: { name: '악몽', dmg: 1.15, power: 1, resist: -10, nights: [12, 24], desc: '적의 피해 +15%. 사경에서 죽을 확률이 33%에서 43%로 오른다.' },
  };
  const modeOf = (c) => (c.j && MODES[c.j.mode] ? c.j.mode : 'norm');
  const isLong = (c) => !!(c.j && c.j.long);
  const nights = (c) => (c.j ? MODES[modeOf(c)].nights[+isLong(c)] : T.nights);
  const setup = (opt) => (opt && (opt.long || (opt.mode && opt.mode !== 'norm')) ? { mode: MODES[opt.mode] ? opt.mode : 'norm', long: !!opt.long } : null);
  const harsh = (run) => (run.j && MODES[run.j.mode] ? MODES[run.j.mode].dmg : 1); // battle.js: 적 피해 배율
  const grip = (run) => (run.j && MODES[run.j.mode] ? MODES[run.j.mode].resist : 0); // battle.js: 사경 확률

  // ---------- 깊이 (24밤) ----------
  const DEPTHS = [
    { name: '얕게', power: 0.96, pay: 0.8, desc: '적이 약하다. 보수 −20%' },
    { name: '보통', power: 1.12, pay: 1.1, desc: '보수 +10%' },
    { name: '깊게', power: 1.32, pay: 1.6, desc: '적이 훨씬 세다. 보수 +60%, 장신구 하나 더' },
  ];
  const hasDepth = (c, id) => isLong(c) && !E.fixedPlace(id);
  const reached = (c, id) => c.jDone[id] || 0; // 돌파한 가장 깊은 단계 + 1
  const depthWhy = (c, id, d) => (d > reached(c, id) ? `「${DEPTHS[d - 1].name}」를 먼저 돌파해야 한다` : '');
  const depthMax = (c, id) => Math.min(2, reached(c, id));

  // ---------- 두 번째 보스 셋 ----------
  Object.assign(D.FOE_SKILLS, {
    // 소금 기둥
    j_slam: { name: '기둥 팔 내리찍기', from: [1, 2, 3, 4], ranks: [1, 2], pick: 'all', acc: 85, crit: 4, dmg: [5, 8], w: 3 },
    j_crust: { name: '소금 껍질', from: [1, 2, 3, 4], ranks: [], pick: 'none', protAll: 0.15, selfHeal: 5, w: 1.3 },
    j_crackle: { name: '금 가는 소리', from: [1, 2, 3, 4], ranks: [], pick: 'none', charge: 'j_collapse', breakAt: 16, w: 2 },
    j_collapse: { name: '쏟아지는 천장', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 92, dmg: [6, 9], stun: 60, w: 0 },
    // 마개를 쥔 자
    j_plugswing: { name: '쇠마개 휘두르기', from: [1, 2, 3, 4], ranks: [1, 2, 3], acc: 86, crit: 6, dmg: [7, 11], push: 1, move: 90, w: 3 },
    j_backwash: { name: '거꾸로 솟는 물', from: [1, 2, 3, 4], ranks: [2, 3, 4], pick: 'all', acc: 88, dmg: [2, 4], blight: [2, 3, 90], w: 2 },
    j_unplug: { name: '마개 뽑기', from: [1, 2, 3, 4], ranks: [], pick: 'none', charge: 'j_drain', breakAt: 15, w: 2 },
    j_drain: { name: '모두 빨려 든다', from: [1, 2, 3, 4], ranks: [3, 4], pick: 'all', acc: 95, dmg: [6, 9], push: -2, move: 130, stress: 8, w: 0 },
    // 종 치는 자
    j_lash: { name: '줄 후려치기', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], acc: 90, crit: 6, dmg: [5, 8], bleed: [2, 3, 95], w: 3 },
    j_toll: { name: '금 간 종소리', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 92, dmg: [1, 3], stress: 9, w: 2 },
    j_wind: { name: '줄 감기', from: [1, 2, 3, 4], ranks: [], pick: 'none', charge: 'j_peal', breakAt: 14, w: 2 },
    j_peal: { name: '한꺼번에 울린다', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 95, dmg: [3, 5], stress: 14, w: 0 },
    // 깊은 단계에서 하나 더 쓰는 기술
    j_x_blast: { name: '발파', from: [1, 2, 3, 4], ranks: [2, 3, 4], pick: 'all', acc: 86, dmg: [4, 7], stress: 4, w: 1.6 },
    j_x_thorn: { name: '가시 울타리', from: [1, 2, 3, 4], ranks: [1, 2], pick: 'all', acc: 90, dmg: [3, 5], bleed: [3, 3, 100], w: 1.6 },
    j_x_rest: { name: '긴 쉼표', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 95, dmg: [1, 2], stress: 6, debuff: [['speed', -3, 2]], w: 1.6 },
    j_x_fog: { name: '뱃고동', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 90, dmg: [2, 4], stress: 5, debuff: [['acc', -8, 2]], w: 1.6 },
    j_x_steam: { name: '끓는 증기', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 90, dmg: [2, 4], blight: [2, 3, 95], w: 1.6 },
    j_x_strike: { name: '붉은 줄 긋기', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'weak', acc: 92, crit: 8, dmg: [6, 9], w: 1.6 },
    j_x_knell: { name: '겹종', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 92, dmg: [2, 3], stress: 7, w: 1.4 },
  });
  const boss = (name, blow, hp, speed, dodge, prot, size, skills, res, tip) => ({ name, blow, hp, speed, dodge, prot, big: true, size, skills, res: { stun: res[0], bleed: res[1], blight: res[2], move: res[3] }, tip });
  const NEW = {
    j_pillar: boss('소금 기둥', 'blunt', 82, 2, 0, 0.2, 2, ['j_slam', 'j_crust', 'j_crackle'], [70, 90, 15, 130], '두 열을 차지한다. 「금 가는 소리」를 내면 다음 차례에 천장이 무너진다. 그 전에 피해 16을 주거나 기절시켜 끊어라. 피가 없어 출혈은 듣지 않고, 부식에는 녹는다.'),
    j_plug: boss('마개를 쥔 자', 'blunt', 72, 4, 4, 0.1, 1, ['j_plugswing', 'j_backwash', 'j_unplug'], [60, 35, 60, 90], '마개를 뽑으면 다음 차례에 후열이 앞으로 빨려 든다. 피해 15를 주거나 기절시켜 끊고, 끌려왔으면 자리를 되돌려라. 출혈에 약하다.'),
    j_ringer: boss('종 치는 자', 'slash', 64, 6, 9, 0, 1, ['j_lash', 'j_toll', 'j_wind'], [55, 30, 40, 55], '스트레스로 무너뜨리는 적이다. 줄을 감으면 다음 차례에 종이 한꺼번에 울린다. 피해 14를 주거나 기절시키거나 자리를 옮겨 끊어라.'),
  };
  // 짧은 이야기의 도감에는 나오지 않게 목록에서 숨긴다
  for (const k in NEW) Object.defineProperty(D.FOES, k, { enumerable: false, value: NEW[k] });
  const enc = (name, silver, foes, extra) => Object.assign({ name, silver, foes }, extra);
  Object.assign(D.ENCOUNTERS, {
    j_pillar: enc('캐다 만 사람', 62, ['j_pillar', 'spider'], { relics: true, picks: 2 }),
    j_plug: enc('빠지지 않는 물', 66, ['wax', 'j_plug', 'scale'], { relics: true, picks: 2 }),
    j_ringer: enc('아무도 듣지 않는 종', 70, ['shell', 'j_ringer', 'novice'], { relics: true, picks: 2 }),
    j_gate: enc('거꾸로 선 문지기들', 75, ['shell', 'f_giant', 'bell'], { relics: true, picks: 2 }),
  });
  const SECOND = { salt: 'j_pillar', pump: 'j_plug', chapel: 'j_ringer' };
  const EXTRA = { foreman: 'j_x_blast', gardener: 'j_x_thorn', conductor: 'j_x_rest', captain: 'j_x_fog', lungkeeper: 'j_x_steam', inspector: 'j_x_strike', bell: 'j_x_knell' };
  const kindOf = Lab.foeKind, KIND = { j_pillar: 'sea', j_plug: 'machine', j_ringer: 'human' };
  if (kindOf) Lab.foeKind = (key) => KIND[key] || kindOf(key);

  // 목표 방의 보스가 깊은 단계에서 하나 더 쓴다: 두 번째 라운드에 한 번은 꼭
  const extraOf = (b, f) => (b.run.jBoss && b.id === b.run.jBoss ? EXTRA[f.key] : null);
  const firstOf = (b, f) => b.foes.find((o) => !o.corpse && EXTRA[o.key]) === f; // 한 무리에 하나만
  const basePlan = Lab.foePlan, baseSkills = Lab.foeSkills;
  const due = (b, f, k) => { if (b.round >= 2 && !f.jShown) { f.jShown = true; return k; } return null; };
  Lab.foePlan = (b, f) => {
    const k = extraOf(b, f), plan = basePlan(b, f);
    if (!k || plan === undefined || !firstOf(b, f)) return plan;
    return due(b, f, k) || (b.round % 4 === 0 ? k : plan);
  };
  Lab.foeSkills = (b, f, list) => {
    const own = baseSkills(b, f, list), k = extraOf(b, f);
    if (!k || !firstOf(b, f)) return own;
    return due(b, f, k) ? [k] : own.concat(k);
  };

  // ---------- 두 겹의 등실 ----------
  const CORE_MAPS = [
    { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 2 0 event', 'C 2 2 event', 'D 3 0 battle=vault', 'E 3 2 elite=hard', 'F 4 1 rest', 'G 5 1 goal=boss'], halls: 'S-A A-B A-C B-D C-E D-F E-F F-G' },
    { rooms: ['S 0 1 start', 'A 1 0 battle=easy', 'B 1 2 event', 'C 2 0 event', 'D 2 2 battle', 'E 3 1 event=lens', 'F 4 1 rest', 'G 5 1 goal=boss'], halls: 'S-A S-B A-C B-D C-E D-E E-F F-G' },
  ];
  const deep = D.EXPEDITIONS.deep;
  Object.defineProperty(D.EXPEDITIONS, 'j_core', { enumerable: false, value: Object.assign({}, deep, { name: '등실 심장부', depth: '맨 아래', power: 1.75, need: null, info: '방 8개 · 쉼터 · 보스', maps: CORE_MAPS, desc: '바깥을 다녀온 사람은 여기서 더 못 간다. 「등을 삼킨 자」는 처음 보는 얼굴만 들여보낸다.' }) });
  const twofold = (c) => isLong(c) && on(c, 'j_twofold');
  const coreOpen = (c) => twofold(c) && !!c.cleared.deep;
  const wornOut = (c) => (twofold(c) ? c.party.map((u) => c.roster.find((h) => h.uid === u)).filter((h) => h && h.jOut) : []);
  // town.js가 묻는다: 이 이야기에서 이곳에 떠날 수 없는 이유
  function gateWhy(c, id, depth) {
    if (id === 'j_core') {
      if (!coreOpen(c)) return '「뒤집힌 등실」의 바깥을 먼저 돌파해야 한다';
      const w = wornOut(c);
      return w.length ? `바깥 다녀온 사람 ${w.length}명` : '';
    }
    if (id === 'deep' && isLong(c)) {
      const need = [].concat(deep.need);
      if (!need.some((k) => reached(c, k) >= 2)) return `${need.map((k) => `「${D.EXPEDITIONS[k].name}」`).join(' 또는 ')}를 보통 깊이로 돌파해야 한다`;
    }
    return hasDepth(c, id) && depth ? depthWhy(c, id, depth) : '';
  }
  const LONG_CORE = 1.26, LONG_ONE = 1.5; // 스물네 밤을 자란 사람들에게 맞춘 값: 두 겹일 때, 한 겹일 때 (봇으로 재었다)

  // ---------- 결말 ----------
  const ENDS = {
    dawn: { name: '동틀 녘', title: '등이 바다를 비춘다', pic: 'j_end_dawn', why: '밤을 두 번 넘게 남기고, 여섯 명 넘게 살아남고, 묘비가 적을 때',
      text: '거꾸로 선 등대가 백 년 만에 위를 비췄다. 동이 트자 배들이 하나둘 돌아왔고, 소금목 사람들은 처음으로 바다 쪽 창문을 열었다. 넷이 내려갔던 그 계단에는 이제 아이들이 앉아 있다.' },
    lamp: { name: '등이 다시 켜졌다', title: '등이 다시 켜졌다', pic: 'j_end_lamp', why: '그 밖의 승리',
      text: '아래에서 켜진 등은 이제 아무도 부르지 않는다. 그날 밤, 여관에 처음으로 바다가 보이는 창문이 하나 생겼다.' },
    alone: { name: '남은 사람', title: '혼자 든 등불', pic: 'j_end_alone', why: '세 명도 남지 않았거나 묘비가 너무 많을 때',
      text: '이겼다고 말해 줄 사람도 몇 남지 않았다. 살아남은 사람들이 묘비마다 등불을 하나씩 걸고 이름을 불렀다. 마지막 이름을 부를 때쯤 날이 밝았다. 대답 대신 바람만 불었다.' },
  };
  function ending(c) {
    if (c.over !== 'win') return null;
    if (!on(c, 'j_end')) return 'lamp';
    const left = nights(c) - c.night, long = +isLong(c), dead = c.lost.length;
    if (c.roster.length <= 3 || dead >= (long ? 12 : 8)) return 'alone';
    return left >= 2 && c.roster.length >= 6 && dead <= (long ? 5 : 3) ? 'dawn' : 'lamp';
  }

  // ---------- 흐름에 얹기 ----------
  const base = { ready: Lab.ready, pack: Lab.pack, settle: Lab.settle }, baseRate = E.rate, baseFixed = E.fixedPlace;
  E.fixedPlace = (id) => id === 'j_core' || baseFixed(id);
  E.rate = (run) => baseRate(run) * (run.jDepth === undefined ? 1 : DEPTHS[run.jDepth].pay);
  Lab.ready = (c) => { base.ready(c); if (!c.jDone) c.jDone = {}; if (!c.jSeen) c.jSeen = {}; return c; };
  // town.depart가 run.jDepth를 적은 뒤에 부른다
  Lab.pack = (c, run) => {
    if (c.j) run.j = { mode: modeOf(c), long: isLong(c) };
    base.pack(c, run);
    run.power *= MODES[modeOf(c)].power;
    if (run.jDepth !== undefined) {
      run.power *= DEPTHS[run.jDepth].power;
      const goal = run.map.rooms.find((r) => r.kind === 'goal');
      if (run.jDepth === 2 && on(c, 'j_deep') && goal) {
        const two = SECOND[run.expedition], seen = c.jSeen[run.expedition] || 0;
        if (two && seen % 2 === 0) goal.id = two; else run.jBoss = goal.id; // 두 번째 보스가 먼저, 다음에는 새 기술을 익힌 원래 보스
      }
    }
    if (run.expedition === 'deep' && twofold(c)) { const g = run.map.rooms.find((r) => r.kind === 'goal'); g.id = 'j_gate'; run.jOuter = true; }
    if (run.expedition === 'j_core' || (run.expedition === 'deep' && isLong(c) && !twofold(c))) run.power *= twofold(c) ? LONG_CORE : LONG_ONE;
  };
  Lab.settle = (c, run, back, dead, rng) => {
    const won = run.end === 'clear' && !run.well, more = [];
    if (won && run.jDepth === 2) Lab.drop(run, 'goal'); // 깊은 단계의 덤: 장신구 줄에 함께 적힌다
    if (won && run.jDepth !== undefined && run.jDepth + 1 > reached(c, run.expedition)) {
      c.jDone[run.expedition] = run.jDepth + 1;
      if (run.jDepth < 2) more.push({ text: `「${D.EXPEDITIONS[run.expedition].name}」에서 「${DEPTHS[run.jDepth + 1].name}」를 고를 수 있게 됐다.` });
    }
    if (won && run.jDepth === 2) c.jSeen[run.expedition] = (c.jSeen[run.expedition] || 0) + 1;
    if (won && run.jOuter) {
      back.forEach((h) => { h.jOut = true; });
      more.push({ text: `「${D.EXPEDITIONS.j_core.name}」로 가는 길이 열렸다. 바깥을 다녀온 ${back.map((h) => h.name).join(', ')} 말고 다른 넷이 가야 한다.` });
    }
    return base.settle(c, run, back, dead, rng).concat(more);
  };

  Object.assign(Lab, { MODES, modeOf, isLong, nights, setup, harsh, grip, DEPTHS, hasDepth, reached, depthWhy, depthMax, SECOND, EXTRA, twofold, coreOpen, wornOut, gateWhy, ENDS, ending });
})(typeof window !== 'undefined' ? window : globalThis);
