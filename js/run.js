// 한 번의 탐험(런): 지도, 이동, 사건, 보상, 승패. DOM을 모릅니다.
// phase: room(갈 방 고르기) → walk(통로) → (event | battle → reward) → room … → end
// end: win(보스 처치) | clear(목표를 이루고 귀환) | retreat(도중 귀환) | lose(전멸)
(function (root) {
  const YD = (root.YD = root.YD || {});
  const D = YD.data, B = YD.battle, R = D.RULES;
  const { makeRng, clamp, josa } = YD.util;

  function makeHero(key, opt) {
    const h = D.HEROES[key];
    return Object.assign({ uid: key, side: 'hero', key, name: h.name, role: h.role, hp: h.hp, maxHp: h.hp, stress: 15, speed: h.speed,
          dodge: h.dodge, prot: h.prot, res: h.res, door: false, cracks: [], virtue: null, st: {}, used: {}, weapon: 0, mail: 0, trips: 0 }, opt);
  }

  // opt: { party, items, expedition } — 생략하면 기본 파티로 심부에 들어간다
  function newRun(seed, opt) {
    opt = opt || {};
    const expedition = opt.expedition || 'deep';
    const ex = D.EXPEDITIONS[expedition];
    const rng = makeRng(seed);
    return {
      seed, rng, phase: 'room', expedition, power: opt.expedition ? ex.power : 1, silver: 0,
      party: opt.party || D.PARTY.map((key) => makeHero(key)),
      fallen: [], light: R.startLight, items: opt.items || Object.assign({}, R.startItems), relics: [],
      map: buildMap(rng, ex), at: 0, prev: 0, // at: 지금 있는 방, prev: 직전에 있던 방
      hall: null, pos: 0, // 통로를 걷는 중이면 { i, from, to }와 걸은 거리
      goal: false, scouted: 0, // goal: 목표를 이뤘다
      walked: 0, battle: null, event: null, reward: null, end: null, stats: { rounds: 0, wins: 0 },
    };
  }

  // 방과 통로: { kind, id, done, known }. known이면 무엇이 있는지 안다
  function buildMap(rng, ex) {
    const plan = rng.pick(ex.maps), flip = rng.chance(50), decks = {};
    const draw = (kind) => {
      const pool = ex.pools[kind];
      if (!decks[kind] || !decks[kind].length) decks[kind] = pool.slice();
      return decks[kind].splice(rng.int(0, decks[kind].length - 1), 1)[0];
    };
    // 못 박은 사건은 뽑기에서 뺀다
    const fixed = plan.rooms.map((r) => r.split('=')[1]).filter(Boolean);
    for (const k in ex.pools) { const left = ex.pools[k].filter((id) => !fixed.includes(id)); if (left.length) decks[k] = left; }
    const rooms = plan.rooms.map((text) => {
      const [name, x, y, what] = text.split(' '), [kind, id] = what.split('=');
      const blank = kind === 'start' || kind === 'empty';
      return { name, x: +x, y: flip ? 2 - y : +y, kind, id: blank ? null : id || (kind === 'rest' ? 'rest' : draw(kind)), done: blank, known: kind === 'start' || kind === 'goal' };
    });
    const at = (n) => rooms.findIndex((r) => r.name === n);
    const halls = plan.halls.split(' ').map((h) => {
      const [a, b] = h.split('-').map(at), dice = rng.next() * 100;
      const quiet = a === 0 || b === 0; // 입구에 붙은 통로는 비워 둔다
      const kind = quiet ? 'empty' : dice < ex.hall.battle ? 'battle' : dice < ex.hall.battle + ex.hall.event ? 'event' : 'empty';
      return { a, b, kind, id: kind === 'empty' ? null : draw(kind === 'battle' ? 'hallBattle' : 'event'), done: kind === 'empty', known: false, trod: false };
    });
    return { rooms, halls };
  }

  const fights = (kind) => kind === 'battle' || kind === 'elite' || kind === 'goal';
  const room = (run) => run.map.rooms[run.at];
  // 지금 서 있는 곳의 내용: 통로면 통로, 아니면 방
  const spot = (run) => (run.hall ? run.map.halls[run.hall.i] : room(run));
  // 지금 방에서 나갈 수 있는 곳들
  function exits(run) {
    return run.map.halls.map((h, i) => ({ i, h })).filter(({ h }) => h.a === run.at || h.b === run.at).map(({ i, h }) => {
      const to = h.a === run.at ? h.b : h.a, r = run.map.rooms[to], me = room(run);
      return { hall: i, to, dir: r.x > me.x ? 'right' : r.x < me.x ? 'left' : r.y < me.y ? 'up' : 'down' };
    });
  }
  function go(run, to) {
    if (run.phase !== 'room') return false;
    const e = exits(run).find((x) => x.to === to);
    if (!e) return false;
    run.hall = { i: e.hall, from: run.at, to };
    run.pos = 0;
    run.phase = 'walk';
    return true;
  }

  // 통로를 dist만큼 걷는다. 무언가를 만나거나 방에 닿으면 true.
  function walk(run, dist) {
    if (run.phase !== 'walk') return false;
    const h = spot(run), stop = h.done ? D.HALL.dist : D.HALL.dist / 2;
    const step = Math.min(dist, stop - run.pos);
    run.pos += step;
    run.walked += step;
    run.light = clamp(run.light - step * R.lightPerUnit * (h.trod ? 0.5 : 1) * (1 + B.relicMod(run, 'lightCost')), 0, 100); // 아는 길은 덜 닳는다
    if (B.lightTier(run.light) === 'dark') run.party.forEach((o) => stressOut(o, step * 0.08));
    if (run.pos < stop) return false;
    if (h.done) arrive(run);
    else enter(run, h);
    return true;
  }
  function arrive(run) {
    spot(run).trod = spot(run).known = true;
    run.prev = run.hall.from;
    run.at = run.hall.to;
    run.hall = null;
    run.pos = 0;
    run.phase = 'room';
    run.party.forEach((h) => { h.stress = Math.round(h.stress); });
    const r = room(run);
    run.scouted = 0;
    if (!r.done) return enter(run, r);
    r.known = true;
    scout(run);
  }
  // 등불이 밝을수록 이웃한 방과 통로에 무엇이 있는지 미리 안다
  function scout(run) {
    const p = B.lightOf(run.light).scout;
    exits(run).forEach((e) => [run.map.rooms[e.to], run.map.halls[e.hall]].forEach((s) => {
      if (!s.known && run.rng.chance(p)) { s.known = true; if (!s.done) run.scouted++; }
    }));
  }
  function enter(run, s) {
    s.known = true;
    if (fights(s.kind)) { run.phase = 'battle'; run.battle = B.createBattle(run, s.id); }
    else { run.phase = 'event'; run.event = { id: s.id, result: null }; }
  }

  // 붕괴와 심장마비는 전투에서만 일어난다: 밖에서는 그 직전에서 멈춘다
  function stressOut(h, n) {
    const cap = h.stress >= R.breakStress || h.cracks.length || h.virtue ? R.maxStress - 1 : R.breakStress - 1;
    h.stress = clamp(h.stress + n, 0, cap);
    if (h.stress === 0) h.cracks = [];
  }

  // 만난 것을 끝내고 가던 길로 돌아온다
  function leaveSpot(run) {
    const s = spot(run);
    s.done = true;
    run.party.forEach((h) => { h.stress = Math.round(h.stress); });
    run.event = run.reward = run.battle = null;
    run.scouted = 0;
    if (run.hall) { run.phase = 'walk'; return; }
    run.phase = 'room';
    if (s.kind === 'goal') run.goal = true;
    scout(run);
  }

  function choiceBlocked(run, c) {
    if (c.need && !(run.items[c.need] > 0)) return `${D.ITEMS[c.need].name} 필요`;
    return '';
  }
  function chooseEvent(run, i) {
    if (run.phase !== 'event' || run.event.result) return false;
    const c = D.EVENTS[run.event.id].choices[i];
    if (!c || choiceBlocked(run, c)) return false;
    const good = c.chance === undefined || run.rng.chance(c.chance);
    const notes = applyEffects(run, good ? c.fx : c.bad);
    run.event.result = { text: good ? c.result : c.badResult, notes, good };
    return true;
  }
  function continueEvent(run) {
    if (run.phase !== 'event' || !run.event.result) return false;
    leaveSpot(run);
    return true;
  }

  function applyEffects(run, fx) {
    const notes = [];
    const sign = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
    if (fx.light) { run.light = clamp(run.light + fx.light, 0, 100); notes.push(`등불 ${sign(fx.light)}`); }
    if (fx.silver) { run.silver += fx.silver; notes.push(`은화 ${sign(fx.silver)}`); }
    if (fx.stressAll) { run.party.forEach((h) => stressOut(h, fx.stressAll)); notes.push(`전원 스트레스 ${sign(fx.stressAll)}`); }
    if (fx.hpAll) { run.party.forEach((h) => { h.hp = clamp(h.hp + fx.hpAll, 1, h.maxHp); }); notes.push(`전원 체력 ${sign(fx.hpAll)}`); }
    if (fx.hpPct) { run.party.forEach((h) => { h.hp = clamp(h.hp + Math.round(h.maxHp * fx.hpPct), 1, h.maxHp); }); notes.push(`전원 체력 +${fx.hpPct * 100}%`); }
    if (fx.item) for (const k in fx.item) { run.items[k] = Math.max(0, run.items[k] + fx.item[k]); notes.push(`${D.ITEMS[k].name} ${sign(fx.item[k])}`); }
    if (fx.relicId && !run.relics.includes(fx.relicId)) { run.relics.push(fx.relicId); notes.push(relicNote(fx.relicId)); }
    if (fx.relic) {
      const left = unowned(run);
      if (left.length) { const id = run.rng.pick(left); run.relics.push(id); notes.push(relicNote(id)); }
      else { run.items.oil++; notes.push('등유 +1'); }
    }
    return notes;
  }
  const relicNote = (id) => `유물 「${D.RELICS[id].name}」: ${D.RELICS[id].desc}`;
  const unowned = (run) => Object.keys(D.RELICS).filter((id) => !run.relics.includes(id));

  // 전투가 끝난 뒤 한 번 호출
  function finishBattle(run) {
    const b = run.battle;
    if (run.phase !== 'battle' || !b || !b.over) return false;
    run.stats.rounds += b.round;
    run.party.sort((x, y) => b.order.indexOf(x.uid) - b.order.indexOf(y.uid)); // 기습·밀치기로 섞인 대열을 되돌린다
    if (b.over === 'fled') { // 앞 방으로 물러나고, 다시 가면 전투를 처음부터 치른다
      run.party.forEach((h) => { settle(h); stressOut(h, 10); });
      if (run.hall) run.hall = null; // 통로에서는 떠나온 방으로, 방에서는 직전 방으로 물러난다
      else run.at = run.prev;
      run.pos = 0;
      run.battle = null;
      run.phase = 'room';
      return true;
    }
    if (b.over === 'lose') { run.phase = 'end'; run.end = 'lose'; return true; }
    run.stats.wins++;
    run.silver += b.enc.silver || 0;
    run.party.forEach(settle);
    if (b.enc.boss) { run.phase = 'end'; run.end = 'win'; return true; }
    const dark = B.lightTier(run.light) === 'dark';
    run.reward = { options: rollRewards(run, b.enc.relics), picks: (b.enc.picks || 1) + (dark ? 1 : 0), dark, silver: b.enc.silver || 0 };
    run.phase = 'reward';
    return true;
  }

  // 전투의 흔적을 지운다. 사경에서 끝났다면 체력 1로 버틴다.
  function settle(h) {
    h.st = {}; h.used = {};
    if (h.door || h.hp <= 0) { h.door = false; h.hp = 1; }
  }

  function rollRewards(run, relicsOnly) {
    const relics = unowned(run).map((id) => ({ kind: 'relic', id }));
    const out = [];
    const take = (arr) => { if (arr.length) out.push(arr.splice(Math.floor(run.rng.next() * arr.length), 1)[0]); };
    if (relicsOnly) while (out.length < 3 && relics.length) take(relics);
    else {
      take(relics);
      const supplies = [{ kind: 'item', id: 'oil', n: 1 }, { kind: 'item', id: 'bandage', n: 2 }, { kind: 'item', id: 'tea', n: 2 }];
      while (out.length < 3 && supplies.length) take(supplies);
    }
    if (!out.length) out.push({ kind: 'item', id: 'oil', n: 1 });
    return out;
  }
  function pickReward(run, i) {
    if (run.phase !== 'reward' || !run.reward.options[i]) return false;
    const o = run.reward.options.splice(i, 1)[0];
    if (o.kind === 'relic') run.relics.push(o.id);
    else run.items[o.id] += o.n;
    if (--run.reward.picks <= 0 || !run.reward.options.length) leaveSpot(run);
    return true;
  }

  const free = (run) => run.phase === 'room' || run.phase === 'walk'; // 전투·사건 밖
  // 소모품은 이동 중에만. 효과가 없을 상황이면 막아서 낭비를 방지한다.
  function itemBlocked(run, id) {
    if (!free(run)) return '이동 중에만 쓸 수 있다';
    if (!(run.items[id] > 0)) return '남은 것이 없다';
    if (id === 'oil' && run.light >= 95) return '등불이 이미 가득하다';
    if (id === 'bandage' && run.party.every((h) => h.hp >= h.maxHp)) return '다친 동료가 없다';
    if (id === 'tea' && run.party.every((h) => h.stress < 1)) return '지친 동료가 없다';
    return '';
  }
  function useItem(run, id) {
    const why = itemBlocked(run, id);
    if (why) return { ok: false, text: why };
    run.items[id]--;
    if (id === 'oil') { run.light = clamp(run.light + 30, 0, 100); return { ok: true, text: '등불이 다시 타오른다. 등불 +30' }; }
    if (id === 'bandage') {
      const h = run.party.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      h.hp = Math.min(h.maxHp, h.hp + 12);
      return { ok: true, text: `${h.name}의 상처를 감았다. 체력 +12` };
    }
    const h = run.party.slice().sort((a, b) => b.stress - a.stress)[0];
    stressOut(h, -35);
    return { ok: true, text: `${josa(h.name, '이', '가')} 차를 비웠다. 스트레스 −35` };
  }

  // 이동 중 대열 변경: i번과 i+1번을 바꾼다
  function swapParty(run, i) {
    if (!free(run) || i < 0 || i + 1 >= run.party.length) return false;
    const p = run.party;
    [p[i], p[i + 1]] = [p[i + 1], p[i]];
    return true;
  }

  // 귀환: 목표를 이뤘으면 돌파, 아니면 모은 것만 지키고 보수는 없다
  function retreat(run) {
    if (!free(run)) return false;
    run.party.forEach((h) => { h.stress = Math.round(h.stress); });
    run.phase = 'end'; run.end = run.goal ? 'clear' : 'retreat';
    return true;
  }

  YD.run = { makeHero, retreat, newRun, exits, go, walk, spot, room, free, fights, chooseEvent, continueEvent, choiceBlocked, finishBattle, pickReward, itemBlocked, useItem, swapParty };
})(typeof window !== 'undefined' ? window : globalThis);
