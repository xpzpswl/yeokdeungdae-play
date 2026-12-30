// 탐험 묶음(실험실 18~22번): 임무 6종, 배낭, 보급품과 도구, 길 위의 변수, 식사. DOM을 모릅니다.
// 탐험마다의 상태는 run.x(가방 속 귀중품, 비밀 방, 식사 때…)와 run.quest(맡은 임무)에 있다. 없으면 이전 규칙 그대로다.
(function (root) {
  const YD = root.YD, D = YD.data, T = D.TOWN, Lab = YD.lab, on = Lab.on;
  const josa = (...a) => YD.util.josa(...a), clamp = (...a) => YD.util.clamp(...a); // util은 battle.js에서 뒤늦게 생긴다
  const PACK = 12, OLD = ['oil', 'bandage', 'tea'];

  Object.assign(Lab.LIST, {
    mission: { name: '여러 임무', icon: 'x_map', desc: '한번 돌파한 곳에는 밤마다 다른 임무가 둘 더 걸린다: 답사, 소탕, 수거, 점등, 구조.', where: '봉인의 틈' },
    pack: { name: '배낭', icon: 'x_bag', desc: '소모품, 자재, 귀중품을 배낭 12칸에 나눠 담는다. 넘치면 버릴 것을 고른다.', where: '봉인의 틈, 던전의 「배낭」' },
    tools: { name: '도구', icon: 'x_key', desc: '열쇠, 삽, 약초, 소금, 해독제, 빵. 던전에서 물건에 맞는 도구를 쓰면 탈 없이 더 얻는다. 전투에서는 나쁜 상태를 지운다.', where: '난파 잡화점, 던전의 사건, 전투' },
    road: { name: '길 위의 변수', icon: 'x_block', desc: '막힌 통로와 비밀 방이 나온다. 싸움에서 이기면 가끔 마을에 내다 팔 귀중품도 떨어진다.', where: '던전' },
    meal: { name: '식사', icon: 'x_meal', desc: '탐험할 때마다 한두 번 배가 고파진다. 마른 빵 4개를 나눠 먹거나 그냥 굶는다. 「도구」가 켜져 있어야 한다.', where: '던전' },
  });
  Object.assign(Lab.WEIGHT, { mission: -0.015, tools: -0.005, road: 0.02, meal: -0.04 }); // 봇으로 재어 맞춘 값: 식사와 임무는 우리를 지치게 하고, 귀중품은 넉넉하게 한다

  // --- 보급품 ---
  Object.assign(D.ITEMS, {
    x_key: { name: '열쇠', desc: '잠긴 상자와 비밀 방을 연다' },
    x_shovel: { name: '삽', desc: '막힌 통로를 치우고 벽을 파낸다' },
    x_herb: { name: '말린 약초', desc: '물건에 묻은 독을 막는다', fight: '한 명에게 걸린 약화를 모두 지운다' },
    x_salt: { name: '굵은소금', desc: '다음 전투 동안 한 명의 저항 +25', fight: '이 전투 동안 한 명의 저항 +25' },
    x_anti: { name: '해독제', desc: '전투에서 부식을 없앤다', fight: '한 명의 부식을 없앤다' },
    x_bread: { name: '마른 빵', desc: '한 끼에 4개 · 가장 많이 다친 사람 체력 +3' },
  });
  D.ITEMS.bandage.fight = '한 명의 출혈을 멎게 한다';
  Object.assign(T.cost.items, { x_key: 9, x_shovel: 9, x_herb: 7, x_salt: 7, x_anti: 6, x_bread: 3 });
  const SUPPLY = Object.keys(D.ITEMS).filter((k) => !OLD.includes(k));
  Object.assign(D.RULES.startItems, { x_key: 1, x_shovel: 1, x_herb: 1, x_salt: 0, x_anti: 0, x_bread: 4 }); // 첫 탐험에 쥐여 주는 한 벌
  T.buildings.shop.desc = '바다에서 건져 올린 물건을 판다. 산 물건은 배낭에 들어간다.';
  // 파는 물건, 화면에 나오는 물건
  const wares = (x) => (on(x, 'tools') ? OLD.concat(SUPPLY) : OLD);
  const itemMax = (c, id) => (id === 'x_bread' ? 12 : on(c, 'pack') || Lab.lv(c, 'shop') >= 2 ? 6 : T.itemMax);

  // --- 귀중품: 마을에 돌아오면 저절로 팔린다 ---
  const LOOT = {
    x_button: { name: '진주 단추', price: 8, w: 5, desc: '단춧구멍 네 개가 저마다 다른 데를 쳐다본다' },
    x_spoon: { name: '은수저', price: 11, w: 5, desc: '국 말고 말을 떠먹던 수저라고 한다' },
    x_eye: { name: '유리 눈알', price: 15, w: 4, desc: '밤에는 천으로 덮어 두는 게 좋다' },
    x_watch: { name: '멈춘 회중시계', price: 19, w: 3, desc: '하루에 두 번은 맞는데, 그게 언제인지는 모른다' },
    x_horse: { name: '고래뼈 말', price: 24, w: 2, desc: '체스판은 바다가 가져가 버렸다' },
    x_ring: { name: '선장의 반지', price: 30, w: 1, desc: '안쪽에 배 이름 세 개가 새겨져 있다' },
  };
  function find(run, n) {
    const got = [], all = Object.keys(LOOT).reduce((a, k) => a.concat(Array(LOOT[k].w).fill(k)), []), x = state(run);
    for (let i = 0; i < n; i++) { const k = run.rng.pick(all); x.loot[k] = (x.loot[k] || 0) + 1; got.push(k); }
    return got;
  }

  // --- 탐험 상태 ---
  const state = (run) => (run.x = run.x || { loot: {} });
  const fill = (items) => { SUPPLY.forEach((k) => { if (!(items[k] >= 0)) items[k] = 0; }); return items; };
  const wake = (run) => { fill(run.items); return run; }; // 예전 저장의 탐험

  // --- 배낭 ---
  const STACK = { item: 3, mat: 6, loot: 2, shard: 1, ember: 3 };
  const nameOf = (s) => (s.kind === 'item' ? D.ITEMS[s.id] : s.kind === 'mat' ? Lab.MATS[s.id] : s.kind === 'loot' ? LOOT[s.id] : s.kind === 'shard' ? { name: '봉인석 조각' } : { name: '불씨' }).name;
  const iconOf = (s) => (s.kind === 'shard' ? 'x_shard' : s.kind === 'ember' ? 'x_ember' : s.id);
  // 칸마다 { kind, id, n }
  function split(list) {
    const out = [];
    list.forEach(([kind, id, n]) => { for (let left = Math.floor(n || 0); left > 0; left -= STACK[kind]) out.push({ kind, id, n: Math.min(left, STACK[kind]) }); });
    return out;
  }
  const things = (items, x) => wares(x).map((k) => ['item', k, items[k]]);
  function slots(run) {
    const q = run.quest, m = run.mats || {}, l = (run.x && run.x.loot) || {};
    return split(things(run.items, run).concat(Object.keys(m).map((k) => ['mat', k, m[k]]), Object.keys(l).map((k) => ['loot', k, l[k]]),
      q && q.kind === 'collect' ? [['shard', 'shard', q.n]] : [], q && q.kind === 'light' ? [['ember', 'ember', q.need - q.n]] : []));
  }
  const townSlots = (c) => split(things(c.items, c));
  const packUsed = (run) => slots(run).length;
  const packSize = (run) => (on(run, 'pack') ? run.packSize || PACK : 99); // 배낭을 끄면 끝이 없다
  const townSize = (c) => (on(c, 'pack') ? PACK + (Lab.lv(c, 'shop') >= 2 ? 2 : 0) : 99);
  const over = (run) => packUsed(run) > packSize(run);
  // 칸 하나를 비운다. 임무 물건은 버릴 수 없다
  function drop(run, i) {
    const s = slots(run)[i];
    if (!s || s.kind === 'shard' || s.kind === 'ember') return null;
    const bag = s.kind === 'item' ? run.items : s.kind === 'mat' ? run.mats : run.x.loot;
    bag[s.id] -= s.n;
    return s;
  }
  // 고르지 않고 길을 나서면 가장 값싼 칸부터 두고 간다
  const worth = (s) => s.n * (s.kind === 'item' ? T.cost.items[s.id] : s.kind === 'loot' ? LOOT[s.id].price : s.id === 'plan' ? 15 : 4);
  function trim(run) {
    const gone = [];
    while (over(run)) {
      const all = slots(run).map((s, i) => ({ s, i })).filter(({ s }) => s.kind !== 'shard' && s.kind !== 'ember').sort((a, b) => worth(a.s) - worth(b.s));
      if (!all.length) break;
      gone.push(drop(run, all[0].i));
    }
    return gone;
  }
  // 마을에서 덜어 두기: 두고 간 것은 c.xStash에 남는다
  function stash(c, id, back) {
    const [from, to] = back ? [c.xStash, c.items] : [c.items, c.xStash];
    if (!(from[id] > 0) || (back && (to[id] >= itemMax(c, id) || !fits(c, id)))) return false;
    from[id]--; to[id] = (to[id] || 0) + 1;
    return true;
  }
  const fits = (c, id) => split(things(Object.assign({}, c.items, { [id]: (c.items[id] || 0) + 1 }), c)).length <= townSize(c);
  const buyBlocked = (c, id) => (!wares(c).includes(id) ? '파는 물건이 아니다' : (c.items[id] || 0) >= itemMax(c, id) ? `${itemMax(c, id)}개까지만 들 수 있다` : fits(c, id) ? '' : `배낭 ${townSize(c)}칸이 꽉 찼다`);

  // --- 임무 ---
  const MISSIONS = {
    hunt: { name: '토벌', icon: 'x_hunt', rate: 1, goal: '', extra: '' }, // 글은 탐험지의 목표를 쓴다
    scout: { name: '답사', icon: 'x_map', rate: 0.9, goal: '방의 90%를 둘러본다. 싸우다 물러나도 된다', extra: '도면 1' },
    sweep: { name: '소탕', icon: 'x_sweep', rate: 1.1, goal: '전투 방과 강적 방을 싹 비운다', extra: '쇠붙이 6' },
    collect: { name: '수거', icon: 'x_collect', rate: 1, goal: '흩어진 봉인석 조각 3개를 모은다. 조각마다 배낭 한 칸을 차지한다', extra: '장신구 1' },
    light: { name: '점등', icon: 'x_lantern', rate: 1, goal: '꺼진 등잔 3곳에 불을 붙인다. 하나 켤 때마다 등불 +10', extra: '도면 2' },
    rescue: { name: '구조', icon: 'x_rescue', rate: 0.7, goal: '길 잃은 사람을 찾아 입구로 데려온다', extra: '새 동료 1명' },
  };
  const OTHERS = Object.keys(MISSIONS).slice(1);
  const fixedPlace = (id) => id === 'deep' || id === 'well';
  // 지금 고를 수 있는 임무. 처음 가는 곳은 토벌뿐이다
  function missions(c, id) {
    if (!on(c, 'mission') || fixedPlace(id) || !c.cleared[id]) return ['hunt'];
    const i = (c.night + Object.keys(D.EXPEDITIONS).indexOf(id)) % OTHERS.length;
    return ['hunt'].concat((c.xMissions || {})[id] || [OTHERS[i], OTHERS[(i + 2) % OTHERS.length]]); // 예전 저장: 다음 밤까지는 밤 수로 정한다
  }
  function post(c, rng) {
    c.xMissions = {};
    if (!on(c, 'mission')) return;
    for (const id in D.EXPEDITIONS) if (c.cleared[id] && !fixedPlace(id)) {
      const left = OTHERS.slice();
      c.xMissions[id] = [0, 1].map(() => left.splice(rng.int(0, left.length - 1), 1)[0]);
    }
  }
  const rate = (run) => (run.quest ? MISSIONS[run.quest.kind].rate : 1);
  const fights = (r) => r.kind === 'battle' || r.kind === 'elite' || r.kind === 'goal';
  // 방 사이의 걸음 수와 바로 앞 방
  function paths(map, from) {
    const far = map.rooms.map(() => Infinity), via = [], queue = [from];
    far[from] = 0;
    while (queue.length) {
      const i = queue.shift();
      map.halls.forEach((h, k) => { const n = h.a === i ? h.b : h.b === i ? h.a : -1; if (n >= 0 && far[n] === Infinity) { far[n] = far[i] + 1; via[n] = { from: i, hall: k }; queue.push(n); } });
    }
    return { far, via };
  }
  // 떠날 때: 있는 지도의 방 내용만 임무에 맞게 바꾼다
  function assign(c, run, kind) {
    const { rooms } = run.map, rng = run.rng, ex = D.EXPEDITIONS[run.expedition], q = (run.quest = { kind, n: 0, need: 1 });
    rooms[0].seen = true;
    const goal = rooms.find((r) => r.kind === 'goal');
    Object.assign(goal, { kind: 'battle', id: rng.pick(ex.pools.battle), known: false }); // 이번에는 목표의 적이 자리를 비웠다
    if (kind === 'scout') q.need = Math.ceil(rooms.length * 0.9);
    if (kind === 'sweep') q.need = rooms.filter(fights).length;
    if (kind === 'collect' || kind === 'light' || kind === 'rescue') {
      const { far } = paths(run.map, 0), id = { collect: 'x_shard', light: 'x_lamp', rescue: 'x_lost' }[kind];
      const can = rooms.map((r, i) => i).filter((i) => ['event', 'empty'].includes(rooms[i].kind) && far[i] > 1);
      const put = (i) => { Object.assign(rooms[i], { kind: 'event', id, done: false, quest: true }); };
      if (kind === 'rescue') { // 가장 먼 쪽 셋 가운데 하나
        put(rng.pick(can.sort((a, b) => far[b] - far[a]).slice(0, 3)));
        q.who = stranger(c, rng);
      } else { q.need = 3; for (let i = 0; i < 3; i++) put(can.splice(rng.int(0, can.length - 1), 1)[0]); }
    }
  }
  function stranger(c, rng) {
    const used = new Set(c.roster.concat(c.recruits).map((h) => h.name).concat(c.lost)), names = T.names.filter((x) => !used.has(x));
    return YD.run.rollHero(rng, rng.pick(Object.keys(D.RANK)), { uid: 'h' + c.nextId++, name: names.length ? rng.pick(names) : `이름 없는 이 ${c.nextId}` });
  }
  function progress(run) {
    const q = run.quest;
    if (q.kind === 'scout') q.n = run.map.rooms.filter((r) => r.seen && !r.secret).length;
    if (q.kind === 'sweep') q.n = run.map.rooms.filter((r) => fights(r) && r.done).length;
    if (q.kind === 'rescue') q.n = +(!!q.found && run.at === 0 && !run.hall);
    return q.n >= q.need;
  }
  function check(run) {
    if (!run.quest || run.goal || !progress(run)) return;
    run.goal = true;
    state(run).news = `임무 ${josa(`「${MISSIONS[run.quest.kind].name}`, '」을', '」를')} 이뤘다! 「귀환」하면 보수를 받는다. 더 둘러보고 가도 된다.`;
  }
  // 지도 아래에 적을 글: [이름, 진행]
  function goalText(run) {
    const q = run.quest;
    if (run.nail) return YD.part2.goal(run.nail.k);
    if (!q) return D.EXPEDITIONS[run.expedition].goal;
    const m = MISSIONS[q.kind].name;
    if (q.kind === 'scout') return `${m}: 들른 방 ${Math.min(q.n || 1, q.need)} / ${q.need}`;
    if (q.kind === 'sweep') return `${m}: 비운 전투 방 ${q.n} / ${q.need}`;
    if (q.kind === 'collect') return `${m}: 봉인석 조각 ${q.n} / ${q.need}`;
    if (q.kind === 'light') return `${m}: 켠 등잔 ${q.n} / ${q.need}`;
    return q.found ? `${m}: ${josa(q.who.name, '을', '를')} 입구로 데려간다` : `${m}: 길 잃은 사람을 찾는다`;
  }

  // --- 새 사건 ---
  const skip = { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '언젠가 다시 오겠다고 했다. 다들 말은 그렇게 한다.' };
  Object.assign(D.EVENTS, {
    x_shard: { title: '깨진 봉인석', prop: 'x_shard', own: true,
      text: '돌무더기에 두꺼운 유리 조각이 박혀 있다. 등불을 가까이 댔더니 조각 속 불꽃이 반대쪽으로 기운다.',
      choices: [
        { label: '천으로 감싸서 꺼낸다', hint: '봉인석 조각 +1 (배낭 1칸) · 전원 스트레스 +3', fx: { stressAll: 3, x: 'shard' }, result: '천으로 감쌌는데도 따뜻하다. 방금까지 누가 쥐고 있었나?' },
        { label: '맨손으로 주변까지 뒤진다', hint: '봉인석 조각 +1 (배낭 1칸) · 은화 +10 · 한 사람 체력 −4', fx: { silver: 10, one: { hp: -4 }, x: 'shard' }, result: '{name}의 손바닥에 실금 같은 상처가 났다. 피는 한참 뒤에야 배어 나왔다.' },
      ] },
    x_lamp: { title: '꺼진 등잔', prop: 'x_lamp', own: true,
      text: '통로를 밝히던 등잔이다. 심지에는 거미가 살고, 기름받이에는 누가 동전 대신 단추를 넣어 놨다.',
      choices: [
        { label: '불씨를 옮겨붙인다', hint: '불씨 −1 · 등불 +10', fx: { light: 10, x: 'lamp' }, result: '거미가 짐을 싸서 나갔다. 불을 켜니 벽이 무슨 색이었는지 이제야 보인다.' },
        { label: '등유를 부어 활활 켠다', hint: '불씨 −1 · 등유 −1 · 등불 +25 · 전원 스트레스 −6', need: 'oil', fx: { item: { oil: -1 }, light: 25, stressAll: -6, x: 'lamp' }, result: '등잔 가득 불길이 올랐다. 어둠이 투덜거리면서 한 걸음 물러났다.' },
      ] },
    x_lost: { title: '담요를 쓴 사람', prop: 'x_lost', own: true,
      text: '꺼진 등을 든 사람이 담요를 뒤집어쓰고 앉아 있다. 우리를 보고도 본체만체한다. 헛것한테 인사한 게 벌써 몇 번째라나.',
      choices: [
        { label: '손을 잡아 일으킨다', hint: '함께 입구로 돌아간다 · 가는 길에 뭔가 따라붙을지도 모른다', fx: { x: 'lost' }, result: '손이 닿고 나서야 고개를 들었다. 우리가 진짜 사람인 걸 믿기까지 시간이 좀 걸렸다.' },
        { label: '빵부터 나눠 준다', hint: '마른 빵 −1 · 함께 돌아간다 · 전원 스트레스 −6', need: 'x_bread', fx: { item: { x_bread: -1 }, stressAll: -6, x: 'lost' }, result: '빵이 두 입 만에 사라졌다. 이름은 다 먹고 나서야 알려 줬다.' },
      ] },
    x_block: { title: '막힌 통로', prop: 'x_block', own: true,
      text: '천장이 내려앉아 길이 막혔다. 돌 틈으로 저쪽 공기가 새어 나오는데, 저쪽도 썩 반가운 냄새는 아니다.',
      choices: [
        { label: '삽으로 치운다', hint: '삽 −1', need: 'x_shovel', fx: { item: { x_shovel: -1 } }, result: '길이 뚫리자마자 삽자루가 부러졌다. 딱 제 몫만 하고 간 삽이다.' },
        { label: '손으로 파헤친다', hint: '전원 체력 −10% · 등불 −15', fx: { x: 'claw' }, result: '손톱도 깨지고 시간도 꽤 걸렸다. 그동안에도 등불은 계속 닳았다.' },
      ] },
    x_secret: { title: '벽 뒤의 방', prop: 'x_secret', own: true,
      text: '벽돌 하나가 숨 쉬듯 들락날락한다. 밀어 보니 문이다. 그런데 자물쇠가 안쪽이 아니라 이쪽에 달려 있다.',
      choices: [
        { label: '열쇠로 연다', hint: '열쇠 −1 · 귀중품 2개 · 장신구 1개 · 비전서 한 쪽', need: 'x_key', fx: { item: { x_key: -1 }, x: 'vault' }, result: '안에는 아무도 없었다. 그런데 찻잔 하나가 아직 따뜻하다.' },
        { label: '자물쇠를 돌로 내려친다', hint: '40% 귀중품 1개와 비전서 한 쪽 · 실패하면 전원 체력 −4', chance: 40, fx: { x: 'loot' }, result: '자물쇠가 먼저 항복했다. 선반에 남아 있던 것을 하나 집어 왔다.', bad: { hpAll: -4 }, badResult: '벽이 먼저 화를 냈다. 돌이 쏟아져 내리더니 문이 사라져 버렸다.' },
        skip,
      ] },
    x_meal: { title: '배고픔', prop: 'camp', own: true,
      text: '배에서 차례로 꼬르륵 소리가 난다. 그런데 마지막 소리는 우리 넷 중 누구도 아니다. 일단 앉아서 쉬기로 했다.',
      choices: [
        { label: '마른 빵을 나눠 먹는다', hint: '마른 빵 −4 · 전원 체력 +5%', need: 'x_bread', count: 4, fx: { item: { x_bread: -4 }, x: 'eat' }, result: '빵이 돌처럼 딱딱했다. 그래도 다들 돌이라도 고맙다며 먹었다.' },
        { label: '허리띠를 졸라맨다', hint: '전원 체력 −8% · 전원 스트레스 +8', fx: { stressAll: 8, x: 'starve' }, result: '배고프다고 말한 사람은 없었다. 배에서 나는 소리로 다 알았다.' },
      ] },
  });
  const pct = (run, n, notes) => { run.party.forEach((h) => { h.hp = clamp(h.hp + Math.round(h.maxHp * n), 1, h.maxHp); }); notes.push(`전원 체력 ${n > 0 ? '+' : '−'}${Math.round(Math.abs(n) * 100)}%`); };
  // run.js의 applyEffects가 fx.x를 만나면 부른다. 글에 나올 사람을 돌려줄 수 있다
  function apply(run, id, notes) {
    const q = run.quest, rng = run.rng, found = (n) => find(run, n).forEach((k) => notes.push(`귀중품 「${LOOT[k].name}」 (은화 ${LOOT[k].price})`));
    if (id === 'shard') { q.n++; notes.push(`봉인석 조각 ${q.n} / ${q.need}`); }
    if (id === 'lamp') { q.n++; notes.push(`켠 등잔 ${q.n} / ${q.need}`); }
    if (id === 'lost') {
      q.found = true;
      notes.push(`${q.who.name} (${D.HEROES[q.who.key].role})`);
      const { via } = paths(run.map, 0), way = [], pool = D.EXPEDITIONS[run.expedition].pools.hallBattle;
      for (let i = run.at; via[i]; i = via[i].from) if (via[i].from !== 0) way.push(run.map.halls[via[i].hall]);
      const calm = way.filter((h) => h.done);
      if (calm.length) { Object.assign(rng.pick(calm), { kind: 'battle', id: rng.pick(pool), done: false, known: true }); notes.push('돌아가는 길 쪽에서 발소리가 난다'); }
    }
    if (id === 'claw') { const w = Lab.clawRate(run); if (w.hp) pct(run, w.hp, notes); const was = Math.round(run.light); run.light = Math.max(0, run.light - w.light); notes.push(`등불 −${was - Math.round(run.light)}`); }
    if (id === 'eat') pct(run, 0.05, notes);
    if (id === 'starve') pct(run, -0.08, notes);
    if (id === 'loot') { found(1); if (run.gm && rng.chance(3)) { run.gm.m_scroll = (run.gm.m_scroll || 0) + 1; notes.push('저주 해제 주문서 +1'); } }
    if (id === 'vault') { const t = Lab.drop(run, 'goal'); if (t) notes.push(`장신구 「${Lab.TRINKETS[t].name}」: ${Lab.TRINKETS[t].desc}`); found(t ? 2 : 3); }
    if (id === 'supply') for (let i = 0; i < 2; i++) { const k = rng.pick(i && D.RULES.squad && !on(run, 'tools') ? YD.items.NEW : wares(run)); run.items[k] = (run.items[k] || 0) + 1; notes.push(`${D.ITEMS[k].name} +1`); }
    if (id === 'mats' && run.mats) { const got = { wood: 0, iron: 0, plan: 0 }; for (let i = 0; i < 3; i++) got[rng.chance(55) ? 'wood' : 'iron']++; for (const k in got) run.mats[k] += got[k]; notes.push(Lab.matText(got)); }
    if (id === 'peek') {
      const { far } = paths(run.map, run.hall ? run.hall.to : run.at), h = run.hall && run.map.halls[run.hall.i];
      const near = run.map.rooms.map((r, i) => i).filter((i) => !run.map.rooms[i].known).sort((a, b) => far[a] - far[b]).slice(0, 2);
      near.forEach((i) => { run.map.rooms[i].known = true; });
      if (h) h.trod = true; // 지름길: 남은 통로는 등불이 절반만 닳는다
      notes.push(near.length ? `가까운 방 ${near.length}곳에 무엇이 있는지 알아냈다` : '가까운 방은 이미 다 알고 있다');
    }
  }

  // --- 물건에 도구 쓰기 ---
  const TOOLS = {
    chest: { name: '상자', tool: 'x_key', gain: '함정 없이 열고 은화 15와 귀중품 1개', fx: { silver: 15, x: 'loot' }, text: '열쇠가 한 번에 맞았다. 상자가 조금 실망한 듯 끼익 소리를 냈다.' },
    sacks: { name: '자루', tool: 'x_herb', gain: '썩은 것은 빼고 소모품 2개', fx: { x: 'supply' }, text: '약초 연기를 쐬자 썩은 것들이 알아서 기어 나갔다. 남은 것은 쓸 만하다.' },
    wall: { name: '벽', tool: 'x_shovel', gain: '벽 뒤에서 자재 3개', fx: { x: 'mats' }, text: '벽 뒤에 벽이 또 있었다. 누가 그 사이에 자재를 숨겨 놨다.' },
    spring: { name: '샘', tool: 'x_herb', gain: '전원 체력 +25%', fx: { hpPct: 0.25 }, text: '약초를 띄우자 물이 맑아졌다. 바닥에 비치던 얼굴도 그제야 눈을 감았다.' },
    altar: { name: '제단', tool: 'x_salt', gain: '저주 없이 전원 스트레스 −15', fx: { stressAll: -15 }, text: '소금으로 금을 그었더니 안쪽이 조용해졌다. 금 밖에서는 뭔가가 예의 바르게 기다리고 있다.' },
    valve: { name: '밸브', tool: 'oil', gain: '부드럽게 돌아가 등불 +25', fx: { light: 25 }, text: '기름칠을 해 주니 밸브가 고분고분 돌아갔다. 관 끝에서 불꽃이 올라왔다.' },
    fork: { name: '갈림길', tool: 'x_shovel', gain: '지름길. 가까운 방 둘에 무엇이 있는지 안다', fx: { x: 'peek' }, text: '흙을 걷어 내자 오래된 발자국이 나왔다. 들어간 발자국도 있고 돌아 나온 발자국도 있다.' },
    booth: { name: '고해실', tool: 'tea', gain: '한 명의 스트레스 −40', fx: { tired: { stress: -40 } }, text: '{name}이 차 두 잔을 놓고 들어갔다. 나올 때 보니 두 잔 다 비어 있었다.' },
  };
  const USABLE = ['x_key', 'x_shovel', 'x_herb', 'x_salt', 'oil', 'tea', 'bandage', 'x_anti'];
  // 지금 사건의 물건. 도구를 쓸 수 없는 사건이면 null
  function target(run) {
    if (!on(run, 'tools') || run.phase !== 'event' || !run.event || run.event.result) return null;
    const ev = D.EVENTS[run.event.id];
    return !ev || ev.own || ev.lab || !TOOLS[ev.prop] ? null : ev.prop;
  }
  // 가진 도구들: [{ id, n, note: ''|'ok'|'no' }]
  function kit(run) {
    const p = target(run), know = p && ((state(run).know || {})[p] || {});
    return p ? USABLE.filter((k) => run.items[k] > 0).map((id) => ({ id, n: run.items[id], note: know.ok === id ? 'ok' : (know.no || []).includes(id) ? 'no' : '' })) : [];
  }
  function useTool(run, id) {
    const p = target(run);
    if (!p || !USABLE.includes(id) || !(run.items[id] > 0)) return { ok: false, text: '쓸 수 없다' };
    const t = TOOLS[p], x = state(run), know = (x.know = x.know || {}), k = (know[p] = know[p] || { ok: null, no: [] });
    run.items[id]--;
    if (id !== t.tool) {
      if (!k.no.includes(id)) k.no.push(id);
      return { ok: true, hit: false, text: `${josa(D.ITEMS[id].name, '은', '는')} ${t.name}에 듣지 않았다. 도구만 날렸다.` };
    }
    k.ok = id;
    const r = YD.run.applyEffects(run, t.fx);
    if (D.EVENTS[run.event.id].trap) run.stats.traps = (run.stats.traps || 0) + 1;
    else run.stats.events = (run.stats.events || 0) + 1;
    run.event.result = { text: YD.run.named(t.text, r.who), notes: [`${D.ITEMS[id].name} −1`].concat(r.notes), good: true, tool: id };
    return { ok: true, hit: true, text: '' };
  }

  // --- 소모품: 옛것은 run.js가, 새것과 전투에서 쓰는 것은 여기서 ---
  const hurtBy = (h, kind) => (h.st.dots || []).filter((d) => d.kind === kind).reduce((s, d) => s + d.n * d.t, 0);
  const weakMods = (h) => (h.st.mods || []).filter((m) => (m.k === 'stressTaken' ? m.v > 0 : m.v < 0));
  const HARM = { bandage: (h) => hurtBy(h, 'bleed'), x_anti: (h) => hurtBy(h, 'blight'), x_herb: (h) => weakMods(h).length };
  const worst = (list, f) => list.slice().sort((a, b) => f(b) - f(a))[0];
  const turnKey = (b) => `${b.round}:${b.active}`;
  // run.js의 규칙을 그대로 쓸 때는 null
  function itemBlocked(run, id) {
    const b = run.phase === 'battle' ? run.battle : null;
    if (b && on(run, 'tools')) {
      const u = YD.battle.activeUnit(b);
      if (!D.ITEMS[id] || !D.ITEMS[id].fight) return '전투에서는 쓸 수 없다';
      if (!u || u.side !== 'hero' || b.over) return '우리 차례에만 쓸 수 있다';
      if (!(run.items[id] > 0)) return '남은 것이 없다';
      if (b.xUsed === turnKey(b)) return '한 차례에 하나만 쓸 수 있다';
      if (id === 'x_salt') return b.heroes.every((h) => h.salted) ? '이미 모두 소금을 쥐었다' : '';
      return b.heroes.some((h) => HARM[id](h)) ? '' : { bandage: '피 흘리는 동료가 없다', x_anti: '부식된 동료가 없다', x_herb: '약해진 동료가 없다' }[id];
    }
    if (!SUPPLY.includes(id)) return null;
    if (b || !on(run, 'tools') || !YD.run.free(run)) return '이동할 때만 쓸 수 있다';
    if (!(run.items[id] > 0)) return '남은 것이 없다';
    if (id === 'x_bread') return run.party.every((h) => h.hp >= h.maxHp) ? '다친 동료가 없다' : '';
    if (id === 'x_salt') return run.party.every((h) => h.salted) ? '이미 모두 소금을 쥐었다' : '';
    return { x_key: '잠긴 것 앞에서 쓴다', x_shovel: '막힌 길이나 벽 앞에서 쓴다', x_herb: '물건 앞이나 전투에서 쓴다', x_anti: '전투에서 쓴다' }[id];
  }
  const RES = ['stun', 'bleed', 'blight', 'move'];
  const salt = (h) => { RES.forEach((k) => h.st.mods.push({ k: 'res_' + k, v: 25, t: 99 })); };
  // who: 소금을 줄 사람. 막히지 않은 것을 확인한 뒤에 부른다
  function useItem(run, id, who) {
    const b = run.phase === 'battle' ? run.battle : null;
    if (!b && !SUPPLY.includes(id)) return null;
    run.items[id]--;
    if (b) b.xUsed = turnKey(b);
    if (id === 'x_bread') { const h = worst(run.party, (o) => 1 - o.hp / o.maxHp); h.hp = Math.min(h.maxHp, h.hp + 3); return { ok: true, text: `${josa(h.name, '이', '가')} 빵을 뜯어 먹었다. 체력 +3` }; }
    if (id === 'x_salt') {
      const can = run.party.filter((h) => !h.salted), h = can.find((o) => o.uid === who) || worst(can, (o) => -RES.reduce((s, k) => s + (o.res[k] || 0), 0));
      h.salted = true;
      if (b) salt(h);
      return { ok: true, uid: h.uid, text: `${josa(h.name, '이', '가')} 소금을 쥐었다. ${b ? '이 전투' : '다음 전투'} 동안 저항 +25` };
    }
    const h = worst(b.heroes, HARM[id]);
    if (id === 'x_herb') { const bad = weakMods(h); h.st.mods = h.st.mods.filter((m) => !bad.includes(m)); }
    else h.st.dots = h.st.dots.filter((d) => d.kind !== (id === 'bandage' ? 'bleed' : 'blight'));
    return { ok: true, uid: h.uid, text: `${h.name}의 ${{ bandage: '피가 멎었다', x_anti: '부식이 가셨다', x_herb: '약해졌던 몸이 풀렸다' }[id]}` };
  }
  const baseMutate = Lab.mutate;
  Lab.mutate = (b) => { baseMutate(b); b.heroes.forEach((h) => { if (h.salted) salt(h); }); }; // 전투가 만들어질 때 불린다

  // --- 길 위의 변수와 식사 ---
  const BLOCK = 6, SECRET = 25, BRIGHT = 51; // 막힌 통로 %, 비밀 방 %, 비밀 방이 보이는 등불(「밝음」부터)
  function lay(run) {
    if (run.rope) return; // 밧줄로 내려가는 곳에는 통로가 없다
    const { rooms, halls } = run.map, rng = run.rng, x = state(run);
    if (on(run, 'tools')) halls.forEach((h) => { if (h.a && h.b && !h.nem && rng.chance(BLOCK)) Object.assign(h, { kind: 'event', id: 'x_block', done: false }); });
    if (!rng.chance(SECRET)) return;
    const wide = Math.max(...rooms.map((r) => r.x)), taken = (a, b) => rooms.some((r) => r.x === a && r.y === b), spots = [];
    rooms.forEach((r, i) => { if (i) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = r.x + dx, b = r.y + dy; if (a >= 0 && a <= wide && b >= 0 && b <= 2 && !taken(a, b)) spots.push({ at: i, x: a, y: b }); }); });
    if (spots.length) x.secret = rng.pick(spots);
  }
  function reveal(run) {
    const s = run.x && run.x.secret;
    if (!s) return;
    run.map.rooms.push({ name: 'X', x: s.x, y: s.y, kind: 'event', id: 'x_secret', done: false, known: true, secret: true });
    run.map.halls.push({ a: s.at, b: run.map.rooms.length - 1, kind: 'empty', id: null, done: true, known: true, trod: false });
    run.x.secret = null;
    run.x.news = '벽 뒤에서 바람이 새어 나온다. 비밀 방을 찾았다!';
    run.x.cue = 'secret';
  }
  // 방에 들어섰을 때 (만난 것을 겪기 전)
  function arrived(run) {
    const x = run.x;
    if (!x) return;
    run.map.rooms[run.at].seen = true;
    x.steps = (x.steps || 0) + 1;
    if (x.secret && x.secret.at === run.at && (run.light >= BRIGHT || Lab.jobBy(run, 'tuner'))) reveal(run);
    check(run);
  }
  // 방에서 볼일이 끝나 다시 길을 고를 때. 배가 고프면 사건을 연다
  function idle(run) {
    check(run);
    const x = run.x;
    if (!x || run.goal || run.phase !== 'room' || !x.meals || !x.meals.length || x.steps < x.meals[0]) return;
    x.meals.shift();
    run.phase = 'event';
    run.event = { id: 'x_meal', result: null };
  }
  function spoils(run, kind) { // 이긴 싸움의 귀중품
    if (!on(run, 'road') || run.well || !(kind === 'elite' || kind === 'goal' || run.rng.chance(kind === 'battle' ? 20 : 0))) return [];
    return find(run, 1);
  }

  // --- lab.js의 흐름에 얹기 ---
  const base = { ready: Lab.ready, pack: Lab.pack, settle: Lab.settle, dawn: Lab.dawn, nextUp: Lab.nextUp };
  const [shopCost, OLD_SHOP] = [Lab.BUILD.shop[1].slice(0, 4), Lab.BUILD.shop[1][4]];
  Lab.BUILD.shop[1][4] = '배낭 12 → 14칸';
  Lab.nextUp = (c, id) => { const n = base.nextUp(c, id); return n && id === 'shop' && Lab.lv(c, id) === 1 && !on(c, 'pack') ? shopCost.concat(OLD_SHOP) : n; };
  Lab.ready = (c) => {
    base.ready(c);
    for (const k in Lab.LIST) if (c.lab[k] === undefined) c.lab[k] = true;
    fill(c.items);
    if (!c.xStash) c.xStash = {};
    if (!c.xKnow) c.xKnow = {}; // 도감: 물건마다 { ok: 맞는 도구, no: [맞지 않던 도구] }
    if (!c.xMissions) c.xMissions = {};
    return c;
  };
  Lab.pack = (c, run) => {
    base.pack(c, run);
    fill(run.items);
    if (!['mission', 'pack', 'tools', 'road', 'meal'].some((k) => on(c, k))) return;
    run.x = { loot: {}, steps: 0, know: JSON.parse(JSON.stringify(c.xKnow)) };
    run.packSize = townSize(c);
    if (run.well) return;
    if (run.mission && run.mission !== 'hunt') assign(c, run, run.mission);
    if (on(c, 'road')) lay(run);
    if (on(c, 'meal') && on(c, 'tools')) run.x.meals = [run.rng.int(4, 6)].concat(run.rng.chance(50) ? run.rng.int(10, 13) : []);
  };
  Lab.settle = (c, run, back, dead, rng) => {
    if (run.quest && run.quest.kind === 'collect' && run.end === 'clear') Lab.drop(run, 'goal'); // 조각을 넘기고 받는 장신구: 아래에서 함께 적힌다
    const lines = base.settle(c, run, back, dead, rng), x = run.x || {}, q = run.quest;
    fill(c.items);
    c.roster.forEach((h) => { delete h.salted; });
    if (!back.length) return lines;
    const loot = Object.keys(x.loot || {}).filter((k) => x.loot[k] > 0), sum = loot.reduce((s, k) => s + LOOT[k].price * x.loot[k], 0);
    if (sum) { c.silver += sum; lines.push({ text: `귀중품을 팔았다: ${loot.map((k) => LOOT[k].name + (x.loot[k] > 1 ? ` ${x.loot[k]}` : '')).join(', ')}. 은화 +${sum}` }); }
    for (const p in x.know || {}) {
      const was = c.xKnow[p] || {}, now = x.know[p];
      if (now.ok && !was.ok) lines.push({ text: `도감: ${TOOLS[p].name}에는 ${josa(D.ITEMS[now.ok].name, '이', '가')} 듣는다. ${TOOLS[p].gain}.` });
      c.xKnow[p] = now;
    }
    if (q && run.end === 'clear') {
      if (q.kind === 'scout') { c.mats.plan++; lines.push({ text: '답사하며 적은 것으로 도면 1장을 그렸다.' }); }
      if (q.kind === 'light') { c.mats.plan += 2; lines.push({ text: '불을 켠 등잔 밑에서 도면 2장을 찾았다.' }); }
      if (q.kind === 'sweep') { c.mats.iron += 6; lines.push({ text: '싹 비운 방에서 쇠붙이 6개를 거두었다.' }); }
      if (q.kind === 'rescue') {
        if (c.roster.length < YD.town.rosterMax(c)) { c.roster.push(q.who); lines.push({ text: `${josa(q.who.name, '이', '가')} (${D.HEROES[q.who.key].role}) 품삯도 안 받고 명단에 이름을 올렸다.` }); }
        else { c.silver += T.cost.hire; lines.push({ text: `명단이 꽉 차서 ${josa(q.who.name, '은', '는')} 사례금 은화 ${T.cost.hire}을 두고 떠났다.` }); }
      }
    }
    return lines;
  };
  Lab.dawn = (c, away, rng) => { const lines = base.dawn(c, away, rng); post(c, rng); return lines; };

  YD.explore = { PACK, STACK, LOOT, MISSIONS, TOOLS, SUPPLY, OLD, wares, itemMax, state, wake, find, slots, townSlots, packUsed, packSize, townSize, over, drop, trim, stash, fits, buyBlocked, nameOf, iconOf,
    missions, fixedPlace, rate, paths, progress, check, goalText, apply, target, kit, useTool, stranger, itemBlocked, useItem, arrived, idle, reveal, spoils, fights };
})(typeof window !== 'undefined' ? window : globalThis);
