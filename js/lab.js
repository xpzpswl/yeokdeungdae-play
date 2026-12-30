// 실험실: 켜고 끌 수 있는 콘텐츠 1~8번. 자료와 규칙이 여기 모여 있어, 빼기로 한 것은 이 파일에서 지우면 된다.
// 켜짐 여부는 캠페인의 c.lab에 있고, 탐험을 떠날 때 run.lab으로 옮겨 적는다. DOM을 모릅니다.
(function (root) {
  const YD = (root.YD = root.YD || {}), D = YD.data;

  const LIST = {
    bond: { name: '인연', icon: 'mend', desc: '함께 두 번 살아 돌아온 두 사람은 단짝이나 앙숙이 된다. 단짝은 서로 공격을 거들고, 앙숙은 경쟁하느라 더 세게 때리지만 더 지친다.', where: '전투, 여관' },
    rank: { name: '승급', icon: 'oath', desc: '탐험을 2번, 5번, 9번 마치면 두 가지 가운데 하나를 골라 익힌다.', where: '마을로 돌아왔을 때' },
    trinket: { name: '장신구', icon: 'key', desc: '강적과 보스가 떨어뜨린다. 한 사람이 하나씩 차고, 탐험이 끝나도 사라지지 않는다.', where: '대장간' },
    mutant: { name: '별난 적', icon: 'sunder', desc: '가끔 색이 다른 적이 섞여 나온다. 까다롭지만 쓰러뜨리면 은화 10을 더 준다.', where: '전투' },
    omen: { name: '오늘의 조짐', icon: 'night', desc: '밤마다 날씨와 별이 바뀌어 그날 탐험이 달라진다.', where: '봉인의 틈' },
    dealer: { name: '지하 상인과 저주 상자', icon: 'pilfer', desc: '던전에서 주운 은화로 물건을 산다. 강하지만 탈도 나는 유물을 집을지 말지도 고른다.', where: '던전의 사건' },
    well: { name: '밑 빠진 우물', icon: 'anchor', desc: '갈수록 거세지는 싸움을 어디까지 버티는지 겨룬다. 쉬는 곳에서는 언제든 올라올 수 있다.', where: '봉인의 틈' },
    grave: { name: '묘비에 한 잔', icon: 'beer', desc: '잃은 동료의 묘비에 술을 올리면 다음 탐험 한 번을 지켜 준다.', where: '이름 없는 부두' },
  };
  // 켠 만큼 적도 강해진다: 얕은 층과 우물을 뺀 탐험지의 적 체력과 피해에 더한다
  const WEIGHT = { trinket: 0.04, rank: 0.04, bond: 0.02, grave: 0.016, omen: 0.012, dealer: 0.008 };
  const allOn = () => Object.keys(LIST).reduce((o, k) => ((o[k] = true), o), {});
  const on = (x, k) => !!(x && x.lab && x.lab[k]);

  // --- 자료 ---
  const TRINKETS = {
    t_coin: { name: '럭키 코인', icon: 'silver', desc: '치명타 +5', mod: { crit: 5 } },
    t_buckle: { name: '아이언 버클', icon: 'latch', desc: '방어 +8%', mod: { prot: 0.08 } },
    t_quill: { name: '페더 펜', icon: 'feather', desc: '회피 +8', mod: { dodge: 8 } },
    t_bell: { name: '사일런트 벨', icon: 'chime', desc: '받는 스트레스 −20%', mod: { stressTaken: -0.2 } },
    t_tooth: { name: '비스트 팽', icon: 'gut', desc: '피해 +14%, 방어 −4%', mod: { dmg: 0.14, prot: -0.04 } },
    t_lens: { name: '글라스 렌즈', icon: 'aim', desc: '명중 +10', mod: { acc: 10 } },
    t_boot: { name: '스피드 부츠', icon: 'pin', desc: '속도 +3', mod: { speed: 3 } },
    t_dice: { name: '속임수 주사위', icon: 'die', desc: '치명타 +9, 명중 −6', mod: { crit: 9, acc: -6 } },
    t_key: { name: '올드 키', icon: 'key', desc: '방어 +5%, 회피 +5', mod: { prot: 0.05, dodge: 5 } },
    t_mug: { name: '아이언 머그', icon: 'beer', desc: '피해 +8%, 받는 스트레스 −8%', mod: { dmg: 0.08, stressTaken: -0.08 } },
  };
  const PERKS = {
    p_eye: { name: '매서운 눈', desc: '명중 +7', mod: { acc: 7 } },
    p_arm: { name: '굳은살', desc: '피해 +9%', mod: { dmg: 0.09 } },
    p_vital: { name: '급소 읽기', desc: '치명타 +4', mod: { crit: 4 } },
    p_step: { name: '잔걸음', desc: '회피 +6', mod: { dodge: 6 } },
    p_scar: { name: '흉터 갑옷', desc: '방어 +6%', mod: { prot: 0.06 } },
    p_early: { name: '먼저 움직이기', desc: '속도 +2', mod: { speed: 2 } },
    p_calm: { name: '깊은 숨', desc: '받는 스트레스 −14%', mod: { stressTaken: -0.14 } },
    p_wild: { name: '물불 안 가리기', desc: '피해 +16%, 회피 −5', mod: { dmg: 0.16, dodge: -5 } },
    p_wall: { name: '버티는 발', desc: '방어 +10%, 속도 −1', mod: { prot: 0.1, speed: -1 } },
    p_gambler: { name: '한 방 노리기', desc: '치명타 +8, 명중 −5', mod: { crit: 8, acc: -5 } },
  };
  const RANKS = [2, 5, 9]; // 승급하는 탐험 횟수
  // 별난 적: hp 배수, 능력치, burst 죽을 때 이웃한 적이 받는 피해, stress 때릴 때 더하는 스트레스
  const MUTANTS = {
    stone: { name: '돌가죽', desc: '단단하지만 느리다. 출혈과 부식은 그대로 통한다.', hp: 1.15, prot: 0.15, speed: -2 },
    hungry: { name: '굶주린', desc: '세게 때리지만 비쩍 말랐다. 먼저 쓰러뜨려라.', hp: 0.85, dmg: 0.25 },
    quick: { name: '잽싼', desc: '빠르고 잘 피한다. 기절시키거나 표식을 찍어라.', hp: 1, speed: 4, dodge: 9 },
    blaze: { name: '불붙은', desc: '쓰러지면 터져서 옆에 있는 적까지 다친다.', hp: 1, dmg: 0.1, burst: 9 },
    weeping: { name: '흐느끼는', desc: '때릴 때마다 스트레스를 더 준다.', hp: 1, stress: 5 },
  };
  // 조짐: hero 아군 전체, foe 적 전체, pay 가져온 은화 배율
  const OMENS = {
    clear: { name: '맑은 밤', icon: 'night', desc: '아무 일도 없다', hero: {}, foe: {} },
    fog: { name: '짙은 안개', icon: 'breathe', desc: '모두의 명중 −8', hero: { acc: -8 }, foe: { acc: -8 } },
    red: { name: '붉은 달', icon: 'slash', desc: '모두의 피해 +15%', hero: { dmg: 0.15 }, foe: { dmg: 0.15 } },
    star: { name: '푸른 별', icon: 'shine', desc: '아군 치명타 +6', hero: { crit: 6 }, foe: {} },
    drum: { name: '먼 북소리', icon: 'knock', desc: '적 속도 +2, 가져온 은화 +30%', hero: {}, foe: { speed: 2 }, pay: 0.3 },
    wind: { name: '젖은 바람', icon: 'wisp', desc: '이동할 때 닳는 등불 +40%, 가져온 은화 +25%', hero: { lightCost: 0.4 }, foe: {}, pay: 0.25 },
    hush: { name: '깊은 고요', icon: 'plug', desc: '받는 스트레스 −20%, 가져온 은화 −15%', hero: { stressTaken: -0.2 }, foe: {}, pay: -0.15 },
    tide: { name: '검은 밀물', icon: 'acid', desc: '적 방어 +8%, 가져온 은화 +35%', hero: {}, foe: { prot: 0.08 }, pay: 0.35 },
  };
  // 저주받은 유물: 보상에는 나오지 않고 상자에서만 나온다
  const CURSED = {
    c_crown: { name: '녹슨 왕관', icon: 'glass', desc: '아군 피해 +35%, 받는 스트레스 +35%', mod: { dmg: 0.35, stressTaken: 0.35 } },
    c_eye: { name: '감기지 않는 눈', icon: 'eyelid', desc: '아군 치명타 +14, 회피 −10', mod: { crit: 14, dodge: -10 } },
    c_skin: { name: '남의 살가죽', icon: 'patch', desc: '아군 방어 +22%, 속도 −3', mod: { prot: 0.22, speed: -3 } },
    c_heart: { name: '서두르는 심장', icon: 'spring', desc: '아군 속도 +6, 받는 스트레스 +25%', mod: { speed: 6, stressTaken: 0.25 } },
    c_wax: { name: '울지 않는 밀랍', icon: 'candle', desc: '받는 스트레스 −50%, 아군 피해 −15%', mod: { stressTaken: -0.5, dmg: -0.15 } },
  };
  CURSED.c_wax.icon = 'wick';
  for (const k in CURSED) D.RELICS[k] = Object.assign({ cursed: true }, CURSED[k]);
  D.EVENTS.lab_dealer = { title: '반쯤 묻힌 가게', prop: 'booth', lab: true,
    text: '상인이 흙더미에서 윗몸만 내놓고 좌판을 폈다. 다리는 언제 나오느냐고 물었더니 다음 장날이란다.',
    choices: [
      { label: '보자기 속 유물을 산다', hint: '주운 은화 −30 · 유물 1개', fx: { silver: -30, relic: 1 }, result: '상인이 덤이라며 흙을 한 줌 얹어 줬다.' },
      { label: '소모품 꾸러미를 산다', hint: '주운 은화 −20 · 등유, 붕대, 검은 차 +1', fx: { silver: -20, item: { oil: 1, bandage: 1, tea: 1 } }, result: '매듭이 야무지다. 상인이 손 하나는 멀쩡한 모양이다.' },
      { label: '흙을 털어 주고 간다', hint: '전원 스트레스 −3', fx: { stressAll: -3 }, result: '상인이 어깨를 으쓱했다. 그 바람에 흙이 도로 쌓였다.' },
    ] };
  D.EVENTS.lab_curse = { title: '웃는 자물쇠', prop: 'chest', lab: true,
    text: '상자에 달린 자물쇠가 입꼬리를 씩 올리고 있다. 열쇠도 꽂혀 있다. 누가 봐도 열라는 건데, 누가 봐도 함정이다.',
    choices: [
      { label: '열쇠를 돌린다', hint: '저주받은 유물 1개: 아주 강하지만 탈도 난다. 이번 탐험 동안 버릴 수 없다', fx: { curse: 1 }, result: '자물쇠가 껄껄 웃더니 툭 떨어졌다.' },
      { label: '자물쇠만 떼어다 판다', hint: '은화 +12 · 한 사람 스트레스 +8', fx: { silver: 12, one: { stress: 8 } }, result: '{name}의 주머니에서 한동안 킥킥 웃는 소리가 났다.' },
      { label: '같이 웃어 주고 간다', hint: '아무 일도 없다', fx: {}, result: '자물쇠가 조금 서운한 표정을 지었다.' },
    ] };

  // 우물은 목록(Object.keys)에 나오지 않는 탐험지다. 층마다 이어 붙이며 끝없이 내려간다
  const WELL = {
    small: ['drip', 'fang', 'rats', 'dig', 'gauge', 'alms'],
    mid: ['pack', 'shift', 'bed', 'crew', 'vesper', 'drain', 'brood'],
    big: ['mourners', 'cargo', 'hedge', 'penance', 'mutiny', 'cart', 'kennel', 'pressure'],
    boss: ['foreman', 'lung', 'gardener', 'conductor', 'captain'],
    step: ['battle', 'battle', 'rest', 'battle', 'elite'], // 다섯 칸마다 되풀이
  };
  Object.defineProperty(D.EXPEDITIONS, 'well', { enumerable: false, value: { name: '밑 빠진 우물', depth: '끝없음', power: 1, bonus: 0, need: null, goal: '버틸 수 있는 데까지 내려간다', info: '다섯 칸마다 쉼터 하나 · 갈수록 거세진다 · 은화는 절반 · 언제든 귀환', desc: '두레박줄을 잇고 또 이어도 바닥에 닿지 않는다.', hall: { battle: 0, event: 0, trap: 0 }, pools: {}, maps: [] } });
  // 지금 칸부터 세 칸 앞까지 보여 주는 지도
  function wellMap(run) {
    const rng = run.rng, w = run.well, turn = (n) => Math.floor(n / WELL.step.length);
    while (w.ahead.length < 3) {
      const n = w.step + w.ahead.length, kind = WELL.step[n % WELL.step.length], t = turn(n);
      w.ahead.push({ kind, id: kind === 'rest' ? 'rest' : kind === 'elite' ? WELL.boss[t % WELL.boss.length] : rng.pick(t < 1 ? WELL.small : t < 2 ? WELL.mid : WELL.big) });
    }
    run.power = 1 + w.step * (on(run, 'rush') ? 0.105 : 0.09); // 비장의 한 수를 켜면 조금 더 가파르다
    const rooms = [{ name: 'S', x: 0, y: 1, kind: 'start', id: null, done: true, known: true }].concat(w.ahead.map((a, i) => ({ name: 'W' + i, x: i + 1, y: 1, kind: a.kind, id: a.id, done: false, known: true })));
    return { rooms, halls: [0, 1, 2].map((i) => ({ a: i, b: i + 1, kind: 'empty', id: null, done: true, known: true, trod: false })) };
  }
  function startWell(run) {
    run.well = { step: 0, fights: 0, ahead: [] };
    run.goal = true; // 언제 올라와도 도망이 아니다
    run.map = wellMap(run);
  }
  function wellDown(run) { // 한 칸을 끝냈다
    const w = run.well, was = w.ahead.shift();
    w.step++;
    if (was.kind !== 'rest') w.fights++;
    run.map = wellMap(run);
    run.at = run.prev = 0;
  }

  // --- 탐험 ---
  // 떠날 때 마을의 형편을 적어 간다
  function pack(c, run) {
    run.lab = Object.assign({}, c.lab);
    if (!run.well && run.expedition !== 'shallow') run.power *= 1 + Object.keys(WEIGHT).reduce((s, k) => s + (on(c, k) ? WEIGHT[k] : 0), 0);
    run.found = [];
    run.owned = c.trinkets.concat(c.roster.map((h) => h.trinket).filter(Boolean));
    run.bonds = {};
    for (const k in c.bonds) if (c.bonds[k].kind) run.bonds[k] = c.bonds[k].kind;
    if (on(c, 'omen')) run.omen = c.omen;
    if (on(c, 'grave') && c.bless) { run.bless = c.bless; c.bless = null; }
    if (on(c, 'dealer') && !run.well) {
      const spots = run.rope ? YD.rope.spare(run) : run.map.rooms.concat(run.map.halls).filter((s) => s.kind === 'event');
      for (const id of ['lab_dealer', 'lab_curse']) if (spots.length) spots.splice(run.rng.int(0, spots.length - 1), 1).forEach((s) => Object.assign(s, { kind: 'event', id }));
    }
  }
  const pairKey = (a, b) => [a.uid, b.uid].sort().join('|');
  const bondOf = (x, a, b) => (on(x, 'bond') && x.bonds && x.bonds[pairKey(a, b)]) || null;
  // 탐험 전체에 걸리는 효과 (유물처럼 모두에게)
  const runMod = (run, key) => (on(run, 'omen') && run.omen ? OMENS[run.omen].hero[key] || 0 : 0) + (run.bless ? run.bless.mod[key] || 0 : 0);
  // 한 사람에게 걸리는 효과
  function heroMod(b, h, key) {
    let v = 0;
    if (on(b.run, 'trinket') && h.trinket && TRINKETS[h.trinket]) v += TRINKETS[h.trinket].mod[key] || 0;
    if (on(b.run, 'rank')) (h.perks || []).forEach((p) => { v += PERKS[p].mod[key] || 0; });
    if ((key === 'dmg' || key === 'stressTaken') && b.heroes.some((o) => o !== h && bondOf(b.run, h, o) === 'rival')) v += 0.1;
    return v;
  }
  const foeMod = (run, key) => (on(run, 'omen') && run.omen ? OMENS[run.omen].foe[key] || 0 : 0);

  // 전투가 시작될 때 가끔 한 마리가 별나다
  function mutate(b) {
    if (!on(b.run, 'mutant') || b.enc.boss || !b.run.rng.chance(28)) return;
    const can = b.foes.filter((f) => !D.FOES[f.key].big);
    if (!can.length) return;
    const f = b.run.rng.pick(can), id = b.run.rng.pick(Object.keys(MUTANTS)), m = MUTANTS[id];
    f.mutant = id;
    f.hp = f.maxHp = Math.round(f.maxHp * m.hp);
    f.speed += m.speed || 0; f.dodge += m.dodge || 0; f.prot += m.prot || 0;
    if (m.dmg) f.st.mods.push({ k: 'dmg', v: m.dmg, t: 999 });
  }
  // 공격을 거드는 단짝. 라운드마다 한 사람이 한 번
  const JOIN = { name: '협공', mod: -0.45, acc: 92, crit: 4 };
  function partner(b, u) {
    if (!on(b.run, 'bond')) return null;
    const p = b.heroes.find((o) => o !== u && !o.door && !o.st.stun && bondOf(b.run, u, o) === 'friend' && (b.joined || {})[o.uid] !== b.round);
    if (!p || !b.run.rng.chance(30)) return null;
    (b.joined = b.joined || {})[p.uid] = b.round;
    return p;
  }
  // 강적과 보스는 장신구를 떨어뜨린다
  function drop(run, kind) {
    if (!on(run, 'trinket') || !(kind === 'goal' || (kind === 'elite' && run.rng.chance(70)))) return null;
    const left = Object.keys(TRINKETS).filter((k) => !run.owned.includes(k) && !run.found.includes(k));
    if (!left.length) return null;
    const id = run.rng.pick(left);
    run.found.push(id);
    return id;
  }

  // --- 마을 ---
  // 새 캠페인과 예전 저장에 빈자리를 채운다
  function ready(c) {
    const base = { lab: allOn(), bonds: {}, trinkets: [], omen: 'clear', graves: [], bless: null, wellBest: 0 };
    for (const k in base) if (c[k] === undefined) c[k] = base[k];
    return c;
  }
  const rollOmen = (c, rng) => { c.omen = rng.chance(25) ? 'clear' : rng.pick(Object.keys(OMENS).slice(1)); };
  const pay = (run, n) => (on(run, 'omen') && run.omen ? Math.round(n * (OMENS[run.omen].pay || 0)) : 0);
  const byUid = (c, id) => c.roster.find((h) => h.uid === id);
  // 돌아온 뒤: back 살아 돌아온 사람, dead 잃은 사람
  function settle(c, run, back, dead, rng) {
    const lines = [], { josa } = YD.util;
    if (run.well && run.end !== 'lose') {
      lines.push({ text: `우물에서 ${run.well.fights}번 이겼다.${run.well.fights > c.wellBest ? ' 새 기록이다!' : ` 지금까지 최고 기록은 ${c.wellBest}번.`}` });
      c.wellBest = Math.max(c.wellBest, run.well.fights);
    }
    if (run.found && run.found.length && back.length) {
      c.trinkets.push(...run.found);
      lines.push({ text: `장신구를 얻었다: ${run.found.map((k) => `「${TRINKETS[k].name}」 ${TRINKETS[k].desc}`).join(', ')}` });
    }
    if (on(c, 'bond')) {
      dead.forEach((d) => back.forEach((h) => { if (run.bonds && run.bonds[pairKey(d, h)] === 'friend') { h.stress = Math.min(99, h.stress + 20); lines.push({ bad: true, text: `${josa(h.name, '은', '는')} 단짝 ${josa(d.name, '을', '를')} 잃었다. 스트레스 +20` }); } }));
      if (run.end !== 'retreat' && run.stats.wins) back.forEach((a, i) => back.slice(i + 1).forEach((b) => {
        const k = pairKey(a, b), o = (c.bonds[k] = c.bonds[k] || { n: 0, kind: null });
        const taken = (h) => Object.keys(c.bonds).some((x) => c.bonds[x].kind && x.split('|').includes(h.uid));
        if (++o.n >= 2 && !o.kind && !taken(a) && !taken(b)) {
          o.kind = rng.chance(68) ? 'friend' : 'rival';
          lines.push({ text: `${josa(a.name, '과', '와')} ${josa(b.name, '은', '는')} ${o.kind === 'friend' ? '단짝이 되었다. 가끔 서로 공격을 거든다.' : '앙숙이 되었다. 함께 가면 피해 +10%, 받는 스트레스 +10%.'}` });
        }
      }));
    }
    if (on(c, 'rank')) back.forEach((h) => { if (offer(h, rng)) lines.push({ text: `${josa(h.name, '이', '가')} 한 단계 올라섰다. 마을에서 무엇을 익힐지 고르자.` }); });
    for (const k in c.bonds) if (k.split('|').some((id) => !byUid(c, id))) delete c.bonds[k];
    dead.forEach((h) => c.graves.unshift({ name: h.name, key: h.key, trips: h.trips }));
    c.graves = c.graves.slice(0, 6);
    return lines;
  }
  // 승급할 때가 됐으면 고를 것 둘을 마련한다
  function offer(h, rng) {
    h.perks = h.perks || [];
    if (h.perkPick || h.perks.length >= RANKS.length || h.trips < RANKS[h.perks.length]) return false;
    const left = Object.keys(PERKS).filter((k) => !h.perks.includes(k));
    h.perkPick = [0, 1].map(() => left.splice(rng.int(0, left.length - 1), 1)[0]);
    return true;
  }
  const waiting = (c) => (on(c, 'rank') ? c.roster.find((h) => h.perkPick) : null);
  function choosePerk(c, i) {
    const h = waiting(c);
    if (!h || !h.perkPick[i]) return null;
    h.perks.push(h.perkPick[i]);
    h.perkPick = null;
    return h;
  }
  // 장신구 채우기. id가 없으면 뺀다
  function wear(c, uid, id) {
    const h = byUid(c, uid);
    if (!h || (id && !c.trinkets.includes(id))) return false;
    if (h.trinket) c.trinkets.push(h.trinket);
    h.trinket = null;
    if (id) { c.trinkets.splice(c.trinkets.indexOf(id), 1); h.trinket = id; }
    return true;
  }
  // 묘비: 직업마다 남기는 것이 다르다
  const BLESS = { gate: ['방어 +8%', { prot: 0.08 }], knight: ['방어 +8%', { prot: 0.08 }], brawler: ['피해 +8%', { dmg: 0.08 }], hook: ['피해 +8%', { dmg: 0.08 }], rogue: ['회피 +7', { dodge: 7 }], archer: ['명중 +8', { acc: 8 }], lamp: ['이동할 때 닳는 등불 −30%', { lightCost: -0.3 }], tuner: ['속도 +2', { speed: 2 }], sew: ['전투 중 치유량 +25%', { heal: 0.25 }], priest: ['받는 스트레스 −15%', { stressTaken: -0.15 }] };
  const TOAST = 12;
  const blessing = (g) => BLESS[g.key] || BLESS.gate;
  function toastGrave(c, i) {
    const g = c.graves[i];
    if (!on(c, 'grave') || !g) return '그런 묘비는 없다';
    if (c.bless) return `이미 ${YD.util.josa(c.bless.name, '이', '가')} 지켜보고 있다`;
    if (c.silver < TOAST) return '은화가 모자라다';
    c.silver -= TOAST;
    c.bless = { name: g.name, text: blessing(g)[0], mod: blessing(g)[1] };
    return '';
  }

  // 이 사람이 찬 것, 익힌 것, 가까운 사람: [이름, 설명]. x는 마을이나 탐험
  function about(x, h) {
    const out = [];
    if (on(x, 'trinket') && h.trinket) out.push([TRINKETS[h.trinket].name, `장신구: ${TRINKETS[h.trinket].desc}`]);
    if (on(x, 'rank')) (h.perks || []).forEach((p) => out.push([PERKS[p].name, `승급: ${PERKS[p].desc}`]));
    if (on(x, 'bond')) (x.roster || x.party).forEach((o) => {
      const v = o !== h && (x.bonds || {})[pairKey(o, h)], kind = v && (v.kind || v);
      if (kind === 'friend') out.push([`단짝 ${o.name}`, '함께 가면 가끔 서로 공격을 거든다']);
      if (kind === 'rival') out.push([`앙숙 ${o.name}`, '함께 가면 피해 +10%, 받는 스트레스 +10%']);
    });
    return out;
  }

  D.ICON = {};
  for (const set of [TRINKETS, CURSED, OMENS]) for (const k in set) D.ICON[k] = set[k].icon;
  YD.lab = { LIST, WEIGHT, TRINKETS, PERKS, RANKS, MUTANTS, OMENS, WELL, JOIN, TOAST, allOn, on, pack, startWell, wellDown, runMod, heroMod, foeMod, mutate, partner, drop, ready, rollOmen, pay, settle, offer, waiting, choosePerk, wear, blessing, toastGrave, bondOf, pairKey, about };
})(typeof window !== 'undefined' ? window : globalThis);
