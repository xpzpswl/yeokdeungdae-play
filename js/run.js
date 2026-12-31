// 한 번의 탐험(런): 지도, 이동, 사건, 보상, 승패. DOM을 모릅니다.
// phase: room(갈 방 고르기) → walk(통로) → (event | battle → reward) → room … → end
// end: win(보스 처치) | clear(목표를 이루고 귀환) | retreat(도중 귀환) | lose(전멸)
(function (root) {
  const YD = (root.YD = root.YD || {});
  const D = YD.data, B = YD.battle, Lab = YD.lab, E = YD.explore, R = D.RULES;
  const { makeRng, clamp, josa } = YD.util;

  function makeHero(key, opt) {
    const h = D.HEROES[key];
    return Object.assign({ uid: key, side: 'hero', key, name: h.name, role: h.role, hp: h.hp, maxHp: h.hp, stress: 15, speed: h.speed,
          dodge: h.dodge, prot: h.prot, res: h.res, door: false, cracks: [], virtue: null, st: {}, used: {}, skills: h.skills.slice(), known: h.skills.slice(), weapon: 0, mail: 0, trips: 0 }, opt);
  }

  // 같은 직업이라도 사람마다 다르다: 능력치, 기술, 버릇, 성격, 무너지는 방식을 뽑는다
  function rollHero(rng, key, opt) {
    const d = D.HEROES[key], h = makeHero(key, opt);
    h.hp = h.maxHp = d.hp + rng.int(-3, 3);
    h.speed = d.speed + rng.int(-1, 1);
    h.dodge = d.dodge + rng.int(-3, 3);
    h.born = { dmg: rng.int(-2, 2) * 0.04, crit: rng.int(-2, 2), acc: rng.int(-2, 2) };
    h.res = Object.assign({}, d.res);
    for (const k in h.res) h.res[k] += rng.int(-2, 2) * 5;
    const rest = d.pool.filter((k) => !d.core.includes(k)), picked = d.core.slice();
    while (picked.length < 4) picked.push(rest.splice(rng.int(0, rest.length - 1), 1)[0]);
    h.skills = d.pool.filter((k) => picked.includes(k));
    h.known = h.skills.slice();
    h.trait = rng.pick(Object.keys(D.TRAITS));
    return giveMind(rng, h);
  }
  function giveMind(rng, h) {
    h.temper = rng.pick(Object.keys(D.TEMPERS));
    h.fate = rng.pick(Object.keys(D.CRACKS));
    return h;
  }

  // opt: { party, items, expedition } — 생략하면 기본 파티로 심부에 들어간다
  function newRun(seed, opt) {
    opt = opt || {};
    const expedition = opt.expedition || 'deep';
    const ex = D.EXPEDITIONS[expedition];
    const rng = makeRng(seed);
    const run = {
      seed, rng, phase: 'room', expedition, power: opt.expedition ? ex.power : 1, silver: 0,
      party: opt.party || D.PARTY.map((key) => makeHero(key)),
      fallen: [], light: R.startLight, items: opt.items || Object.assign({}, R.startItems), relics: [],
      map: ex.maps.length ? buildMap(rng, ex) : null, at: 0, prev: 0, // at: 지금 있는 방, prev: 직전에 있던 방
      hall: null, pos: 0, // 통로를 걷는 중이면 { i, from, to }와 걸은 거리
      goal: false, scouted: 0, // goal: 목표를 이뤘다
      walked: 0, battle: null, event: null, reward: null, end: null, stats: { rounds: 0, wins: 0, kills: 0, crits: 0, traps: 0, elites: 0, events: 0 },
    };
    if (!run.map) Lab.startWell(run);
    return run;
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
      const kind = quiet ? 'empty' : dice < ex.hall.battle ? 'battle' : dice < ex.hall.battle + ex.hall.event ? 'event' : dice < ex.hall.battle + ex.hall.event + (ex.hall.trap || 0) ? 'trap' : 'empty';
      return { a, b, kind, id: kind === 'empty' ? null : draw(kind === 'battle' ? 'hallBattle' : kind), done: kind === 'empty', known: false, trod: false };
    });
    return { rooms, halls };
  }

  const fights = (kind) => kind === 'battle' || kind === 'elite' || kind === 'goal';
  const room = (run) => run.map.rooms[run.at];
  // 지금 서 있는 곳의 내용: 통로면 통로, 아니면 방
  const spot = (run) => (run.hall ? run.map.halls[run.hall.i] : run.rope ? YD.rope.spot(run) : room(run));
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
    E.trim(run); // 넘친 배낭으로는 걷지 못한다
    run.hall = { i: e.hall, from: run.at, to };
    run.pos = 0;
    run.phase = 'walk';
    return true;
  }

  // 통로를 dist만큼 걷는다. 무언가를 만나거나 방에 닿으면 true.
  function walk(run, dist) {
    if (run.phase !== 'walk') return false;
    if (dist < 0) return back(run, -dist);
    const h = spot(run), end = h.done ? D.HALL.dist : D.HALL.dist / 2, stop = Lab.stopAt(run, h, end, spotChance);
    const step = Math.min(dist, stop - run.pos);
    run.pos += step;
    run.walked += step;
    const rate = R.lightPerUnit * (h.trod ? 0.5 : 1) * Math.max(0.1, 1 + B.relicMod(run, 'lightCost')) * Lab.lightRate(run); // 아는 길은 덜 닳는다
    const lit = rate ? clamp((run.light - R.dark) / rate, 0, step) : run.light > R.dark ? step : 0; // 어둠에 들기 전까지 걸은 거리: 몇 번에 나눠 걸어도 결과가 같다
    run.light = clamp(run.light - step * rate, 0, 100);
    if (step > lit) run.party.forEach((o) => stressOut(o, (step - lit) * 0.08));
    if (run.pos < stop) return false;
    if (stop < end) return Lab.halted(run, h, spotChance); // 알아챈 함정이나 쓸 만한 물건 앞에서 멈춘다
    if (h.done) arrive(run);
    else enter(run, h);
    return true;
  }
  // 온 길로 되돌아 걷는다. 떠나온 방에 닿으면 true
  function back(run, dist) {
    const step = Math.min(dist, run.pos), rate = R.lightPerUnit * 0.5 * Math.max(0.1, 1 + B.relicMod(run, 'lightCost')) * Lab.lightRate(run);
    run.pos -= step;
    run.walked -= step;
    run.light = clamp(run.light - step * rate, 0, 100);
    if (run.light <= R.dark) run.party.forEach((o) => stressOut(o, step * 0.08));
    if (run.pos > 0) return false;
    run.hall = null;
    run.pos = 0;
    run.phase = 'room';
    run.scouted = 0;
    run.party.forEach((h) => { h.stress = Math.round(h.stress); });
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
    E.arrived(run);
    if (Lab.prowl(run)) return; // 떠돌이 보스
    if (!r.done) return enter(run, r);
    r.known = true;
    scout(run);
    E.idle(run);
  }
  // 등불이 밝을수록 이웃한 방과 통로에 무엇이 있는지 미리 안다
  function scout(run) {
    const p = B.lightOf(run.light).scout + Lab.scoutMore(run);
    exits(run).forEach((e) => [run.map.rooms[e.to], run.map.halls[e.hall]].forEach((s) => {
      if (!s.known && run.rng.chance(p)) { s.known = true; if (!s.done) run.scouted++; }
    }));
  }
  const has = (run, role) => run.party.find((h) => h.key === role);
  // 함정을 미리 알아챌 확률: 등불이 밝을수록, 도적이 있으면 더
  const spotChance = (run) => Math.min(95, 25 + B.lightOf(run.light).scout + (has(run, 'rogue') ? 35 : 0));
  function enter(run, s) {
    const seen = s.known;
    s.known = true;
    if (s.kind === 'trap') {
      const ev = D.EVENTS[s.id];
      run.phase = 'event';
      run.event = { id: s.id, result: null };
      if (Lab.trapLive(run, s) || (!seen && !run.rng.chance(spotChance(run)))) { const r = applyEffects(run, ...Lab.shield(run, ev.fx)); run.event.result = { text: named(ev.sprung, r.who), notes: r.notes, good: false, sprung: true }; }
      return;
    }
    if (fights(s.kind)) { run.phase = 'battle'; run.battle = B.createBattle(run, s.id, s); }
    else { run.phase = 'event'; run.event = { id: s.id, result: null }; Lab.itch(run, chooseEvent, choiceBlocked); }
  }

  // 붕괴와 심장마비는 전투에서만 일어난다: 밖에서는 그 직전에서 멈춘다
  function stressOut(h, n) {
    const cap = h.stress >= R.breakStress || h.cracks.length || h.virtue ? R.maxStress - 1 : R.breakStress - 1;
    h.stress = clamp(h.stress + n, 0, cap);
    if (h.stress === 0) h.cracks = [];
  }

  // 만난 것을 끝내고 가던 길로 돌아온다
  function leaveSpot(run) { leaveIt(run); if (run.rope) YD.rope.leave(run); }
  function leaveIt(run) {
    if (run.event && run.event.id === 'x_meal') { run.event = null; run.phase = 'room'; return; } // 식사는 이미 볼일이 끝난 방에서 한다
    const s = spot(run);
    if (run.rover) { // 떠돌이 보스는 방의 것이 아니다: 물리치면 그 방에 막 들어선 때로 돌아간다
      run.party.forEach((h) => { h.stress = Math.round(h.stress); });
      run.rover = run.event = run.reward = run.battle = null;
      run.phase = 'room';
      return s.done ? scout(run) : enter(run, s);
    }
    s.done = true;
    run.party.forEach((h) => { h.stress = Math.round(h.stress); });
    run.event = run.reward = run.battle = null;
    run.scouted = 0;
    if (run.hall) { run.phase = 'walk'; return; }
    run.phase = 'room';
    if (run.well) Lab.wellDown(run);
    if (s.kind === 'goal') { if (YD.part2 && YD.part2.arrive(run)) return; run.goal = true; } // 못을 박으러 왔으면 이제 박을 차례다
    scout(run);
    Lab.raid(run); // 야영 습격
    E.idle(run);
  }

  function choiceBlocked(run, c) {
    if (c.why) return c.why;
    if (c.dig && Lab.digOver(run)) return '더 팔 곳이 없다';
    if (c.need && !(run.items[c.need] >= (c.count || 1))) return `${D.ITEMS[c.need].name}${c.count ? ` ${c.count}개` : ''} 필요`;
    if (c.role && !has(run, c.role)) return `${D.HEROES[c.role].role} 필요`;
    if (c.fx.silver < 0 && run.silver < -c.fx.silver) return `주운 은화 ${-c.fx.silver} 필요`;
    if (c.fx.light < 0 && run.light < -c.fx.light) return `등불 ${-c.fx.light} 필요`;
    return '';
  }
  function campTalk(run, notes) { // 쉬는 동안 오가는 말
    const h = run.rng.pick(run.party), t = D.VOICE[h.key];
    if (t) notes.push(`${h.name}: "${run.rng.pick(t.camp)}"`);
  }
  function chooseEvent(run, i) {
    if (run.phase !== 'event' || run.event.result) return false;
    const c = Lab.view(run).choices[i];
    if (!c || choiceBlocked(run, c)) return false;
    if (Lab.loops(run)) { // 멈출 때까지 되풀이하는 사건: 갱도, 야영
      const r = Lab.step(run, i, c, (fx, role) => applyEffects(run, fx, role && has(run, role)));
      if (!r) return true;
      if (r.rested) campTalk(run, r.notes); else run.stats.events = (run.stats.events || 0) + 1;
      run.event.result = r;
      return true;
    }
    const good = c.chance === undefined || run.rng.chance(c.chance), was = run.silver;
    const r = applyEffects(run, good ? c.fx : c.bad, c.role && has(run, c.role));
    Lab.sticky(run, was, r);
    const kind = run.event.id === 'x_meal' ? 'meal' : spot(run).kind;
    if (kind === 'trap') { if (good && c.disarm) run.stats.traps = (run.stats.traps || 0) + 1; }
    else if (kind === 'event') run.stats.events = (run.stats.events || 0) + 1;
    if (kind === 'rest') campTalk(run, r.notes);
    run.event.result = { text: named(good ? c.result : c.badResult, r.who), notes: r.notes, good };
    return true;
  }
  function continueEvent(run) {
    if (run.phase !== 'event' || !run.event.result) return false;
    leaveSpot(run);
    return true;
  }

  const named = (text, h) => String(text || '').replace(/\{name\}(은|는|이|가|을|를|과|와)?/g, (_, p) => { const n = h ? h.name : '한 사람'; if (!p) return n; const pair = { 은: ['은', '는'], 는: ['은', '는'], 이: ['이', '가'], 가: ['이', '가'], 을: ['을', '를'], 를: ['을', '를'], 과: ['과', '와'], 와: ['과', '와'] }[p]; return josa(n, pair[0], pair[1]); });
  // 효과를 적용하고 { notes, who: 글에 나올 사람 }을 돌려준다. role: 직업 선택지를 맡은 사람
  function applyEffects(run, fx, role) {
    const notes = [];
    fx = Lab.soothe(run, fx);
    let who = role || null;
    const touch = (h, e) => {
      who = h;
      if (e.hp) { const was = h.hp; h.hp = clamp(h.hp + e.hp, 1, h.maxHp); notes.push(`${h.name} 체력 ${sign(h.hp - was || e.hp)}`); }
      if (e.stress) { stressOut(h, e.stress); notes.push(`${h.name} 스트레스 ${sign(e.stress)}`); }
    };
    const sign = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
    if (fx.light) { const was = Math.round(run.light); run.light = clamp(run.light + fx.light, 0, 100); const n = Math.round(run.light) - was; notes.push(n ? `등불 ${sign(n)}` : '등불은 그대로다'); }
    if (fx.silver) { run.silver += fx.silver; notes.push(`은화 ${sign(fx.silver)}`); }
    if (fx.stressAll) { const low = run.party.some((h) => h.stress + fx.stressAll < 0); run.party.forEach((h) => stressOut(h, fx.stressAll)); notes.push(`전원 스트레스 ${sign(fx.stressAll)}${low ? ' (0까지)' : ''}`); }
    if (fx.hpAll) { const full = run.party.some((h) => h.hp + fx.hpAll > h.maxHp); run.party.forEach((h) => { h.hp = clamp(h.hp + fx.hpAll, 1, h.maxHp); }); notes.push(`전원 체력 ${sign(fx.hpAll)}${full ? ' (최대치까지)' : ''}`); }
    if (fx.hpPct) { run.party.forEach((h) => { h.hp = clamp(h.hp + Math.round(h.maxHp * fx.hpPct), 1, h.maxHp); }); notes.push(`전원 체력 +${fx.hpPct * 100}%`); }
    if (fx.item) for (const k in fx.item) { run.items[k] = Math.max(0, run.items[k] + fx.item[k]); notes.push(`${D.ITEMS[k].name} ${sign(fx.item[k])}`); }
    if (fx.relicId && !run.relics.includes(fx.relicId)) { run.relics.push(fx.relicId); notes.push(relicNote(fx.relicId)); }
    if (fx.relic) {
      const left = unowned(run);
      if (left.length) { const id = run.rng.pick(left); run.relics.push(id); notes.push(relicNote(id)); }
      else { run.items.oil++; notes.push('등유 +1'); }
    }
    if (fx.curse) { const id = run.rng.pick(Object.keys(D.RELICS).filter((k) => D.RELICS[k].cursed)); run.relics.push(id); notes.push(relicNote(id)); }
    if (fx.pet) { const id = Lab.adopt(run); notes.push(id ? `${Lab.PETS[id].name} 「${Lab.PETS[id].nick}」: ${Lab.PETS[id].desc}. 마을까지 데려가면 여관에서 고를 수 있다` : '짐승은 제 갈 길을 갔다'); }
    if (fx.low) touch(run.party.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0], fx.low);
    if (fx.tired) touch(run.party.slice().sort((a, b) => b.stress - a.stress)[0], fx.tired);
    if (fx.map) { run.map.rooms.concat(run.map.halls).forEach((s) => { s.known = true; }); notes.push('앞길을 모두 알아냈다'); E.reveal(run); }
    if (fx.camp) { Lab.warm(run, fx.camp); notes.push(`다음 두 전투: ${Object.keys(fx.camp).map((k) => `${{ prot: '방어', dmg: '피해', dodge: '회피', crit: '치명타', speed: '속도', acc: '명중' }[k]} +${fx.camp[k] < 1 ? Math.round(fx.camp[k] * 100) + '%' : fx.camp[k]}`).join(', ')}`); }
    if (fx.h) notes.push(...Lab.extra(run, fx.h));
    if (fx.one) touch(run.rng.pick(run.party), fx.one);
    if (fx.who) touch(role || run.rng.pick(run.party), fx.who);
    if (fx.x) E.apply(run, fx.x, notes);
    return { notes, who };
  }
  const relicNote = (id) => `유물 「${D.RELICS[id].name}」: ${D.RELICS[id].desc}`;
  const unowned = (run) => Object.keys(D.RELICS).filter((id) => !D.RELICS[id].cursed && !run.relics.includes(id));

  // 전투가 끝난 뒤 한 번 호출
  function finishBattle(run) {
    const b = run.battle;
    if (run.phase !== 'battle' || !b || !b.over) return false;
    run.stats.rounds += b.round;
    run.party.sort((x, y) => b.order.indexOf(x.uid) - b.order.indexOf(y.uid)); // 기습·밀치기로 섞인 대열을 되돌린다
    const slipped = Lab.slip(run, b);
    Lab.afterFight(run, b.over);
    Lab.cool(run);
    if (run.rope && b.over !== 'lose') YD.rope.fought(run, b.over);
    if (b.over === 'fled') { // 앞 방으로 물러나고, 다시 가면 전투를 처음부터 치른다
      run.party.forEach((h) => { settle(h); stressOut(h, Lab.fleeStress(run)); });
      if (run.hall) run.hall = null; // 통로에서는 떠나온 방으로, 방에서는 직전 방으로 물러난다
      else run.at = run.prev;
      run.pos = 0;
      run.battle = null;
      run.phase = 'room';
      if (run.direct) retreat(run); // 레이드는 물러날 앞 방이 없다. 그대로 마을로 돌아간다
      return true;
    }
    if (b.over === 'lose') { run.phase = 'end'; run.end = 'lose'; return true; }
    run.stats.wins++;
    if (spot(run).kind === 'elite') run.stats.elites = (run.stats.elites || 0) + 1;
    const coin = Math.round((b.enc.silver || 0) * (run.well ? 0.5 : 1)); // 우물은 돈벌이가 되지 않게
    run.silver += coin;
    const mats = Lab.salvage(run, spot(run).kind);
    run.party.forEach(settle);
    if (b.enc.boss) { Lab.gearDrop(run, spot(run).kind); Lab.pageDrop(run, spot(run).kind); run.phase = 'end'; run.end = 'win'; return true; }
    const dark = B.lightTier(run.light) === 'dark';
    const sewn = Lab.stitched(run);
    run.reward = { sewn, options: rollRewards(run, b.enc.relics), picks: (b.enc.picks || 1) + (dark ? 1 : 0), dark, silver: coin, trinket: Lab.drop(run, spot(run).kind), gear: Lab.gearDrop(run, spot(run).kind), page: Lab.pageDrop(run, spot(run).kind), slipped: slipped && Lab.foeName(slipped), mats: mats && Lab.matText(mats), loot: E.spoils(run, spot(run).kind) };
    run.phase = 'reward';
    return true;
  }

  // 전투의 흔적을 지운다. 사경에서 끝났다면 체력 1로 버틴다.
  function settle(h) {
    h.st = {}; h.used = {}; delete h.salted; delete h.whet;
    if (h.door || h.hp <= 0) { h.door = false; h.hp = 1; }
  }

  function rollRewards(run, relicsOnly) {
    const relics = unowned(run).map((id) => ({ kind: 'relic', id }));
    if (!relicsOnly && R.squad) return YD.items.rewards(run, relics);
    const out = [];
    const take = (arr) => { if (arr.length) out.push(arr.splice(Math.floor(run.rng.next() * arr.length), 1)[0]); };
    if (relicsOnly) while (out.length < 3 && relics.length) take(relics);
    else take(relics);
    // 남은 칸은 소모품으로 채운다: 유물을 거의 다 모았어도 고를 것이 셋이다
    const supplies = [{ kind: 'item', id: 'oil', n: 1 }, { kind: 'item', id: 'bandage', n: 2 }, { kind: 'item', id: 'tea', n: 2 }];
    while (out.length < 3) take(supplies);
    return out;
  }
  // i = 'silver': 남은 것을 고르지 않고 은화로 받는다
  function pickReward(run, i) {
    if (run.phase === 'reward' && i === 'silver') { run.silver += R.passSilver; leaveSpot(run); return true; }
    if (run.phase !== 'reward' || !run.reward.options[i]) return false;
    const o = run.reward.options.splice(i, 1)[0];
    if (o.kind === 'relic') run.relics.push(o.id);
    else run.items[o.id] = (run.items[o.id] || 0) + o.n;
    if (--run.reward.picks <= 0 || !run.reward.options.length) leaveSpot(run);
    return true;
  }

  const free = (run) => run.phase === 'room' || run.phase === 'walk'; // 전투·사건 밖
  // 소모품은 이동 중에만. 효과가 없을 상황이면 막아서 낭비를 방지한다.
  function itemBlocked(run, id) {
    const own = E.itemBlocked(run, id);
    if (own !== null) return own;
    if (!free(run)) return '이동 중에만 쓸 수 있다';
    if (!(run.items[id] > 0)) return '남은 것이 없다';
    if (id === 'oil' && run.light >= 95) return '등불이 이미 가득하다';
    if (id === 'bandage' && run.party.every((h) => h.hp >= h.maxHp)) return '다친 동료가 없다';
    if (id === 'tea' && run.party.every((h) => h.stress < 1)) return '지친 동료가 없다';
    return '';
  }
  function useItem(run, id, who) {
    const why = itemBlocked(run, id);
    if (why) return { ok: false, text: why };
    const own = E.useItem(run, id, who);
    if (own) return own;
    run.items[id]--;
    if (id === 'oil') { run.light = clamp(run.light + 30, 0, 100); return { ok: true, text: '등불이 다시 타오른다. 등불 +30' }; }
    if (id === 'bandage') {
      const h = run.party.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      h.hp = Math.min(h.maxHp, h.hp + 12);
      return { ok: true, text: `${h.name}의 상처에 붕대를 감았다. 체력 +12` };
    }
    const h = run.party.slice().sort((a, b) => b.stress - a.stress)[0];
    stressOut(h, -35);
    return { ok: true, text: `${josa(h.name, '이', '가')} 차를 마셨다. 스트레스 −35` };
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
    E.trim(run);
    run.phase = 'end'; run.end = run.goal ? 'clear' : 'retreat';
    return true;
  }

  YD.run = { enter, stressOut, named, makeHero, rollHero, giveMind, spotChance, retreat, newRun, exits, go, walk, spot, room, free, fights, chooseEvent, continueEvent, choiceBlocked, finishBattle, pickReward, itemBlocked, useItem, swapParty, applyEffects };
})(typeof window !== 'undefined' ? window : globalThis);
