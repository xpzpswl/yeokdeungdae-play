// 위에서 보며 걷는 던전: 방을 잇고, 밧줄 던전(rope.js)이 정한 내용물을 그 방들에 나눠 놓는다. DOM을 모릅니다.
// 사건·싸움·보상은 rope.js와 run.js가 하던 그대로다. 여기서는 어디에 있는지, 걷는 동안 무슨 일이 생기는지만 맡는다.
//   run.delve = { at: 지금 방, pos: [x, y], from: 들어온 문, dim: 어둠 속에서 걸은 거리, rooms: [방] }
//   방 = { k: 그림, flip: 좌우 뒤집기, ex: [문마다 { to, ex } 또는 null], spots: [자리], seen, trod: [걸은 점] }
//   자리 = { r, c: run.map.rooms[r].cells[c] (c가 -1이면 방 자체), at: 물건, go: 다가서는 곳, look: 그림, kind }
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, P = YD.rope, W = 1536, H = 1024, CELL = 16, GW = W / CELL, GH = H / CELL;
  const RATE = 0.0105, CALM = 26, DIM = 260, BLACK = 8, LURK = 420, AMBUSH = 22, WOKE = 5; // 1px 걸을 때 드는 등불, 이 밑이면 지친다, 지치는 간격, 이 밑이면 습격당할 수 있다, 습격을 따지는 간격, 확률 %, 들켰을 때의 스트레스
  // 방 그림마다의 바닥과 자리. ex: [종류 L 왼쪽 문 | R 오른쪽 문 | down 내려가는 구멍 | up 사다리, 그림 속 자리, 다가서는 곳, 막을 때 놓을 곳]
  // fix: 그림에 이미 있는 물건, free: 물건을 놓을 수 있는 곳, den: 괴물이 자리 잡는 곳(둘이면 그 사이를 오간다), big: 사람을 가리는 물건 [밑선, 오려 낼 모양]
  const ROOMS = {
    A: { floor: [[185, 470], [250, 392], [375, 385], [430, 455], [490, 460], [650, 368], [760, 352], [880, 335], [985, 355], [1110, 430], [1200, 530], [1290, 575], [1330, 640], [1275, 690], [1300, 760], [1180, 850], [1040, 915], [910, 895], [860, 840], [760, 815], [690, 830], [640, 780], [500, 780], [440, 880], [330, 950], [110, 970], [100, 850], [170, 750], [240, 710], [335, 680], [345, 590], [280, 530], [200, 520]], no: [[[1012, 700], [1125, 690], [1168, 630], [1255, 730], [1205, 825], [1055, 845]]],
      start: [1035, 400], ex: [['R', [1310, 520], [1268, 585]], ['down', [1120, 760], [985, 765]]], fix: [{ at: [225, 620], go: [365, 640], look: 'crate' }, { at: [520, 360], go: [560, 470], look: 'gap' }], free: [[290, 850], [640, 690], [760, 420]], den: [] },
    B: { floor: [[300, 362], [1225, 362], [1250, 450], [1245, 520], [1295, 590], [1200, 640], [1125, 680], [1105, 755], [1000, 770], [320, 780], [235, 755], [205, 690], [240, 610], [285, 535], [285, 430]], no: [[[500, 530], [545, 500], [590, 530], [590, 570], [500, 570]], [[930, 545], [975, 515], [1020, 545], [1020, 585], [930, 585]]],
      water: [[370, 455], [560, 432], [720, 440], [980, 430], [1130, 450], [1220, 520], [1180, 600], [1040, 640], [640, 650], [350, 635], [305, 575], [335, 490]],
      ex: [['L', [240, 500], [275, 565]], ['R', [1300, 500], [1262, 570]]], fix: [{ at: [1215, 670], go: [1115, 715], look: 'crate' }, { at: [905, 612], go: [890, 600], look: 'glint' }], free: [[330, 405], [640, 735], [860, 395]], den: [[760, 560]],
      big: [[[506, 548], [581, 548], [[515, 462], [545, 442], [571, 446], [572, 522], [581, 530], [581, 545], [562, 557], [526, 557], [506, 545], [506, 530], [515, 522]]], [[936, 563], [1014, 563], [[946, 500], [995, 480], [1005, 486], [1004, 538], [1014, 548], [1014, 560], [994, 572], [954, 572], [936, 560], [936, 548], [946, 538]]]] },
    C: { floor: [[150, 565], [240, 485], [310, 415], [430, 355], [640, 312], [900, 312], [1110, 365], [1270, 415], [1040, 545], [1030, 650], [1095, 690], [1195, 815], [1190, 870], [1010, 910], [900, 862], [640, 845], [500, 872], [430, 920], [310, 915], [200, 875], [120, 780], [110, 640]], no: [[[585, 350], [610, 325], [800, 300], [842, 345], [842, 452], [668, 494], [585, 448]], [[140, 725], [315, 680], [425, 815], [230, 880]], [[630, 840], [700, 800], [800, 800], [870, 860], [870, 960], [630, 960]]],
      ex: [['L', [170, 420], [215, 530]], ['R', [1200, 620], [1050, 655], 'stair'], ['down', [275, 780], [455, 780]]], fix: [{ at: [710, 385], go: [745, 505], look: 'chest' }, { at: [750, 860], go: [750, 785], look: 'sacks' }], free: [[1090, 430], [430, 400], [1060, 830]], den: [[880, 660], [480, 620]],
      big: [[[662, 472], [812, 440], [[610, 345], [640, 325], [765, 306], [796, 320], [814, 352], [814, 442], [664, 475], [610, 436]]]] },
    D: { floor: [[130, 238], [230, 228], [330, 232], [405, 300], [445, 350], [560, 400], [700, 412], [900, 435], [955, 490], [900, 570], [830, 608], [690, 648], [645, 700], [655, 748], [760, 800], [960, 850], [1150, 842], [1280, 842], [1385, 890], [1330, 915], [1190, 898], [1030, 922], [850, 902], [700, 868], [590, 828], [500, 785], [482, 730], [505, 665], [600, 605], [760, 550], [790, 490], [750, 452], [570, 437], [420, 425], [345, 388], [300, 320], [240, 292], [150, 262]], no: [],
      ex: [['up', [160, 140], [190, 245]], ['up', [1355, 780], [1335, 888]]], fix: [{ at: [855, 370], go: [845, 445], look: 'oil' }], free: [], den: [], trap: [[722, 612, 1]] },
    E: { floor: [[285, 545], [300, 465], [380, 395], [520, 335], [700, 310], [770, 330], [960, 350], [1110, 380], [1200, 440], [1235, 505], [1320, 620], [1310, 690], [1240, 750], [1170, 810], [1000, 855], [860, 880], [680, 885], [520, 850], [380, 800], [270, 715], [215, 650]], no: [[[640, 500], [700, 440], [830, 430], [890, 470], [935, 590], [880, 625], [700, 620], [645, 570]], [[1015, 745], [1085, 645], [1225, 685], [1165, 800]]],
      ex: [['L', [240, 490], [262, 592]], ['R', [1300, 490], [1268, 585]], ['down', [1120, 715], [985, 720]]], fix: [{ at: [765, 520], go: [765, 655], look: 'well' }, { at: [875, 265], go: [880, 378], look: 'gap' }], free: [[470, 440], [430, 740], [760, 825], [1120, 440]], den: [[470, 600], [640, 770]], trap: [[590, 385], [930, 790]],
      big: [[[655, 575], [880, 590], [[655, 480], [690, 450], [820, 442], [850, 438], [882, 450], [882, 510], [925, 565], [925, 600], [855, 612], [760, 608], [690, 592], [655, 560]]]] },
    F: { floor: [[395, 480], [1040, 480], [1050, 600], [1160, 615], [1190, 680], [1160, 735], [350, 735], [335, 670], [375, 590], [400, 545]], no: [[[680, 600], [720, 560], [785, 560], [825, 600], [785, 655], [720, 655]]],
      ex: [['L', [360, 505], [400, 592]]], fix: [{ at: [750, 605], go: [750, 700], look: 'fire' }, { at: [1115, 510], go: [1000, 640], look: 'bowl' }, { at: [585, 430], go: [585, 520], look: 'bed' }], free: [[480, 700]], den: [] },
    G: { floor: [[185, 325], [1330, 325], [1365, 388], [855, 372], [855, 772], [1430, 772], [1375, 885], [180, 890], [115, 770], [105, 690], [150, 590], [170, 430]], no: [],
      ex: [['L', [95, 450], [165, 575]]], fix: [], free: [[330, 400], [1180, 840], [1000, 352], [330, 830]], den: [[770, 590], [620, 400]], trap: [[430, 640]] },
    H: { floor: [[262, 530], [285, 512], [1250, 512], [1300, 578], [240, 578]], no: [],
      ex: [['L', [240, 485], [268, 555]], ['R', [1300, 485], [1268, 555]]], fix: [], free: [], den: [[700, 548], [860, 548]], trap: [] },
  };

  // ---------- 바닥 ----------
  const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
  const turn = (flip, p) => (flip ? [W - p[0]].concat(p.slice(1)) : p), turnAll = (flip, l) => (l || []).map((p) => turn(flip, p)), SIDE = { L: 'R', R: 'L' };
  const made = {};
  // 좌우를 뒤집은 것까지 셈한 방 하나
  function geo(k, flip) {
    const id = k + (flip ? 1 : 0); if (made[id]) return made[id];
    const o = ROOMS[k], g = { k, flip, floor: turnAll(flip, o.floor), no: (o.no || []).map((p) => turnAll(flip, p)), water: o.water && turnAll(flip, o.water), start: o.start && turn(flip, o.start), ex: o.ex.map(([t, at, go, as]) => ({ t: (flip && SIDE[t]) || t, at: turn(flip, at), go: turn(flip, go), as: as || t })), fix: o.fix.map((f) => ({ at: turn(flip, f.at), go: turn(flip, f.go), look: f.look })), free: turnAll(flip, o.free), den: turnAll(flip, o.den), trap: turnAll(flip, o.trap), big: (o.big || []).map(([a, b, cut]) => (flip ? [turn(1, b), turn(1, a), turnAll(1, cut)] : [a, b, cut])) };
    g.ok = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const X = (x + 0.5) * CELL, Y = (y + 0.5) * CELL; g.ok[y * GW + x] = inside(g.floor, X, Y) && !g.no.some((p) => inside(p, X, Y)) ? 1 : 0; }
    return (made[id] = g);
  }
  const okAt = (ok, x, y) => x >= 0 && y >= 0 && x < W && y < H && ok[((y / CELL) | 0) * GW + ((x / CELL) | 0)];
  // 물건이 놓인 방의 바닥. dry면 물도 피한다
  const FOOT = { chest: [52, 26], barrel: [34, 18], jar: [40, 20], sacks: [58, 26], pack: [36, 18], armour: [54, 24], table: [60, 30], cupboard: [72, 32], boat: [66, 30], cage: [40, 20], pot: [44, 24], oil: [44, 24], camp: [72, 36], prop: [44, 22] };
  const DENS = [92, 44], solid = (run, s) => (s.fix || s.walk ? null : s.kind === 'battle' || s.kind === 'goal' ? (done(run, s) ? null : DENS) : s.kind === 'trap' ? null : FOOT[s.look]);
  function ground(run, i, dry) {
    const m = run.delve.rooms[i], g = geo(m.k, m.flip), ok = g.ok.slice(), cut = (x, y, rx, ry) => { for (let Y = Math.max(0, ((y - ry) / CELL) | 0); Y <= Math.min(GH - 1, (y + ry) / CELL); Y++) for (let X = Math.max(0, ((x - rx) / CELL) | 0); X <= Math.min(GW - 1, (x + rx) / CELL); X++) if ((((X + 0.5) * CELL - x) / rx) ** 2 + (((Y + 0.5) * CELL - y) / ry) ** 2 < 1) ok[Y * GW + X] = 0; };
    m.spots.forEach((s) => { const f = solid(run, s); if (f) cut(s.at[0], s.at[1] - f[1] * 0.4, f[0], f[1]); });
    if (dry) { if (g.water) for (let n = 0; n < ok.length; n++) if (ok[n] && inside(g.water, ((n % GW) + 0.5) * CELL, (((n / GW) | 0) + 0.5) * CELL)) ok[n] = 0; m.spots.forEach((s) => { if (s.kind === 'trap' && !done(run, s) && s.told) cut(s.at[0], s.at[1], 60, 38); if (s.kind === 'battle' && !done(run, s)) cut(s.at[0], s.at[1], 150, 92); }); } // 알아챈 함정과 잠든 것 곁은 되도록 피한다
    return ok;
  }
  function near(ok, x, y) { if (okAt(ok, x, y)) return [x, y]; let b = null, m = 1e9; for (let i = 0; i < GW * GH; i++) if (ok[i]) { const X = ((i % GW) + 0.5) * CELL, Y = (((i / GW) | 0) + 0.5) * CELL, d = (X - x) ** 2 + (Y - y) ** 2; if (d < m) { m = d; b = [X, Y]; } } return b; }
  const clear = (ok, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let i = 1; i < n; i++) if (!okAt(ok, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };
  function search(ok, a, b) {
    if (clear(ok, a, b)) return [b];
    const s = ((a[1] / CELL) | 0) * GW + ((a[0] / CELL) | 0), t = ((b[1] / CELL) | 0) * GW + ((b[0] / CELL) | 0), far = new Float32Array(GW * GH).fill(1e9), via = new Int32Array(GW * GH).fill(-1), open = new Set([s]), h = (i) => Math.hypot((i % GW) - (t % GW), ((i / GW) | 0) - ((t / GW) | 0));
    far[s] = 0;
    while (open.size) {
      let c = -1, m = 1e9; for (const i of open) { const f = far[i] + h(i); if (f < m) { m = f; c = i; } }
      if (c === t) break; open.delete(c); const x = c % GW, y = (c / GW) | 0;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy, n = Y * GW + X; if (X < 0 || Y < 0 || X >= GW || Y >= GH || !ok[n] || !ok[y * GW + X] || !ok[n - dx]) continue; const d = far[c] + Math.hypot(dx, dy); if (d < far[n]) { far[n] = d; via[n] = c; open.add(n); } }
    }
    if (via[t] < 0) return [];
    const w = [b], out = []; for (let c = via[t]; c !== s && c >= 0; c = via[c]) w.unshift([((c % GW) + 0.5) * CELL, (((c / GW) | 0) + 0.5) * CELL]);
    let p = a; for (let i = 0; i < w.length; i++) if (i === w.length - 1 || !clear(ok, p, w[i + 1])) { out.push(w[i]); p = w[i]; }
    return out;
  }
  // 걸을 길. 물과 함정과 잠든 것을 피할 수 있으면 피하고, 목적지가 거기면 질러간다
  function route(run, a, b) {
    const i = run.delve.at, wet = ground(run, i), dry = ground(run, i, true), to = near(wet, ...b), from = near(wet, ...a); if (!to || !from) return [];
    if (okAt(dry, ...to)) { const s = okAt(dry, ...from) ? from : near(dry, ...from), w = s ? search(dry, s, to) : []; if (w.length) return s === from ? w : [s].concat(w); }
    return search(wet, from, to);
  }

  // ---------- 방 잇기 ----------
  const mix = (rng, a) => { a = a.slice(); for (let i = a.length; i-- > 1;) { const j = rng.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fits = (a, b) => (a === 'down' && b === 'up') || (a === 'up' && b === 'down') || SIDE[a] === b;
  function steps(rooms, from) { const far = rooms.map(() => 99), q = [from]; far[from] = 0; while (q.length) { const i = q.shift(); rooms[i].ex.forEach((e) => { if (e && far[e.to] === 99) { far[e.to] = far[i] + 1; q.push(e.to); } }); } return far; }
  function weave(rng) {
    for (let n = 0; n < 4000; n++) {
      const mid = mix(rng, ['B', 'C', 'E', 'H']), ring = n % 3 === 0 && rng.chance(60), keys = ring ? ['A', 'D'].concat(mid, 'G') : ['A', 'D', 'F'].concat(mid.slice(0, rng.chance(25) ? 4 : 3), 'G'); // 한 바퀴 도는 길이면 쉼터 방이 없고, 모닥불이 다른 방에 놓인다
      const rooms = keys.map((k) => ({ k, flip: rng.int(0, 1), ex: ROOMS[k].ex.map(() => null), spots: [], seen: false, trod: [] })), t = rooms.map((r) => geo(r.k, r.flip).ex.map((e) => e.t));
      const open = mix(rng, rooms.flatMap((r, i) => r.ex.map((_, j) => [i, j])));
      while (open.length) { const [i, j] = open.pop(), m = open.findIndex(([a, b]) => a !== i && fits(t[i][j], t[a][b]) && !rooms[i].ex.some((e) => e && e.to === a)); if (m < 0) continue; const [a, b] = open.splice(m, 1)[0]; rooms[i].ex[j] = { to: a, ex: b }; rooms[a].ex[b] = { to: i, ex: j }; }
      const far = steps(rooms, 0), last = rooms.length - 1; if (far.includes(99) || far[last] < 3 || rooms[1].ex.some((e) => !e)) continue;
      return rooms;
    }
    return null;
  }

  // ---------- 내용물 놓기 ----------
  const GOOD = { coin: 'jar', herb: 'sacks', oil: 'oil', cloth: 'pack', tea: 'cupboard', loot: 'chest', bag: 'pack', page: 'table' }, EVENT = { spring: 'well', cellar: 'barrel', coat: 'armour', letter: 'table', confess: 'cage', g_pile: 'pack' };
  const ref = (run, s) => { const r = run.map.rooms[s.r]; return s.c >= 0 ? (r.cells || [])[s.c] : r; };
  const done = (run, s) => { const x = ref(run, s); return !x || !!x.done; };
  const PLANS = { shallow: 1 };
  function lay(run) {
    if (!run.rope || !PLANS[run.expedition] || api.off) return false;
    const rng = run.rng, rooms = weave(rng); if (!rooms) return false;
    const map = run.map.rooms, last = map.length - 1, end = rooms.length - 1, all = [], pool = Object.keys(P.GOODS).filter((k) => k !== 'page'), rest = rooms.findIndex((r) => r.k === 'F');
    map.forEach((r, i) => { if (!i || r.secret) return; if (r.cells) r.cells.forEach((c, k) => { if (c.kind === 'rope') Object.assign(c, { kind: 'goods', id: rng.pick(pool) }); delete c.rope; all.push({ r: i, c: k, kind: c.kind, id: c.id }); }); else all.push({ r: i, c: -1, kind: i === last ? 'goal' : r.kind, id: r.id }); });
    // 함정은 바닥에 있다: 좁은 굴에 하나, 가끔 다른 방에 하나 더
    const plates = Object.keys(D.EVENTS).filter((k) => /^trap\d/.test(k) && D.EVENTS[k].prop === 'plate'), host = map.findIndex((r) => r.cells), places = rooms.map((m, i) => ({ i, g: geo(m.k, m.flip) }));
    const set = (i, at, baked) => { const c = map[host].cells.push({ kind: 'trap', id: rng.pick(plates), lit: false, done: false, known: false }) - 1; rooms[i].spots.push({ r: host, c, kind: 'trap', id: map[host].cells[c].id, at: at.slice(0, 2), go: at.slice(0, 2), look: baked ? 'none' : 'plate', fix: baked ? 1 : 0 }); };
    set(1, places[1].g.trap[0], true);
    const more = mix(rng, places.filter((p) => p.i > 1 && p.g.trap.length)); if (more.length && rng.chance(50)) set(more[0].i, rng.pick(more[0].g.trap), false);
    // 놓을 곳: 그림에 있는 물건과 빈 바닥
    const spare = places.map(({ g }) => ({ fix: mix(rng, g.fix), free: mix(rng, g.free), den: g.den.slice() })), foes = (i) => rooms[i].spots.filter((s) => s.kind === 'battle').length;
    const put = (s, i, look) => {
      const o = spare[i]; let n = o.fix.findIndex((f) => f.look === look || (look === 'chest' && f.look === 'glint')); if (n < 0 && look !== 'any') { const b = o.free.pop(); if (b) { const w = s.kind === 'event' && !FOOT[look] ? 'prop' : look, g = places[i].g, mid = [W / 2, 560]; s.at = b; s.look = w; const R = w === 'camp' ? [112, 76] : [88, 60]; s.go = [[1, 0.1], [-1, 0.1], [0.75, 0.75], [-0.75, 0.75], [0, 1]].map(([x, y]) => [b[0] + x * R[0], b[1] + y * R[1]]).filter((p) => okAt(g.ok, ...p)).sort((p, q) => Math.hypot(p[0] - mid[0], p[1] - mid[1]) - Math.hypot(q[0] - mid[0], q[1] - mid[1]))[0] || near(g.ok, b[0], b[1] + R[1]); /* 물건 옆이나 앞에 선다 */ rooms[i].spots.push(s); return true; } }
      if (n < 0) n = o.fix.findIndex((f) => !['fire', 'well', 'glint'].includes(f.look)); if (n < 0) return false;
      const f = o.fix.splice(n, 1)[0]; Object.assign(s, { at: f.at, go: f.go, look: f.look, fix: 1 }); rooms[i].spots.push(s); return true;
    };
    const settle = (s, l, look) => l.some((i) => put(s, i, look)), count = (i) => rooms[i].spots.length + (i ? 0 : 1), least = (l) => mix(rng, l).sort((a, b) => count(a) - count(b)), body = places.map((p) => p.i).filter((i) => i > 1 && i < end && i !== rest);
    const far = steps(rooms, 0);
    // 괴물: 한 방에 한 무리. 깨어 있는 무리는 다리를 먼저 차지한다
    const packs = all.filter((s) => s.kind === 'battle' || s.kind === 'elite'), dens = body.filter((i) => spare[i].den.length).sort((a, b) => (rooms[b].k === 'H') - (rooms[a].k === 'H')); if (!dens.length) return false;
    mix(rng, packs).sort((a, b) => a.c - b.c).forEach((s, n) => { const i = dens.find((x) => !foes(x)) || dens.slice().reverse().find((x) => spare[x].den.length > foes(x) && rooms[x].k !== 'H') || (spare[end].den.length > 1 && foes(end) < 1 ? end : -1); if (i < 0) { s.lost = true; return; } const d = spare[i].den, k = foes(i) ? 1 : 0, at = d[k]; Object.assign(s, { kind: 'battle', at: at.slice(), go: at.slice(), look: 'foe', up: s.c < 0 ? 1 : 0, walk: s.c < 0 && d.length > 1 && !k ? d[1].slice() : null }); rooms[i].spots.push(s); });
    const goal = all.find((s) => s.kind === 'goal'), gd = places[end].g; Object.assign(goal, { at: gd.den[0].slice(), go: [gd.den[0][0], gd.den[0][1]], look: 'foe', up: 1 }); rooms[end].spots.push(goal);
    // 모닥불: 쉼터가 있으면 거기, 없으면 먼 방의 빈 곳
    all.filter((s) => s.kind === 'rest').forEach((s) => { if (rest >= 0) put(s, rest, 'fire'); else settle(s, body.slice().sort((a, b) => far[b] - far[a]), 'camp'); });
    // 사건과 물건을 고루 나눈다. 샘은 우물에, 기름은 기름통에
    const order = (s) => (s.id === 'spring' ? 0 : s.kind === 'event' ? 1 : s.id === 'loot' ? 2 : s.id === 'oil' ? 3 : 4), home = [0].concat(body, rest >= 0 ? rest : [], 1, end);
    all.filter((s) => s.kind === 'event' || s.kind === 'goods').sort((a, b) => order(a) - order(b)).forEach((s) => {
      const look = s.kind === 'goods' ? GOOD[s.id] || 'sacks' : EVENT[s.id] || 'prop'; let l = least(home);
      if (look === 'well') { const w = rooms.findIndex((r) => r.k === 'E'); if (w >= 0) l = [w].concat(l); } else if (s.kind === 'event') l = least(body.concat(0)).concat(l); else if (look === 'chest') l = body.filter((i) => foes(i)).concat(l); // 귀한 것은 괴물 곁에
      if (look === 'oil') l = [1].concat(l);
      if (!settle(s, l, look === 'well' && rooms[l[0]].k !== 'E' ? 'pot' : look) && !settle(s, l, 'any')) s.lost = true;
    });
    const g0 = geo('A', rooms[0].flip);
    run.delve = { v: 1, at: 0, pos: g0.start.slice(), from: -1, dim: 0, lurk: 0, rooms, lost: all.filter((s) => s.lost).length };
    rooms[0].seen = true; rooms.forEach((m) => m.spots.forEach((s) => { delete s.lost; }));
    run.rope.room = run.rope.cell = -1; run.rope.deep = run.rope.at = P.bottom(run);
    return true;
  }

  // ---------- 걷기 ----------
  const here = (run) => run.delve.rooms[run.delve.at], form = (run) => geo(here(run).k, here(run).flip), name = (run, s) => { const c = ref(run, s); return s.kind === 'goods' ? P.GOODS[c.id].name : s.kind === 'battle' || s.kind === 'goal' ? (c.thief ? '유품을 가진 괴물' : '') : D.EVENTS[c.id] ? D.EVENTS[c.id].title : ''; };
  // 걸은 만큼 등불이 줄고, 어두우면 지친다. 캄캄한데도 계속 걸으면 습격당한다: 'ambush'를 돌려준다
  function step(run, px) {
    const d = run.delve; if (run.phase !== 'room') return null;
    run.light = Math.max(0, run.light - px * RATE * Lab.lightRate(run) * Math.max(0.1, 1 + YD.battle.relicMod(run, 'lightCost')));
    if (run.light < CALM) { d.dim += px; while (d.dim >= DIM) { d.dim -= DIM; YD.run.applyEffects(run, { stressAll: 1 }); } }
    if (run.light < BLACK) { d.lurk += px; if (d.lurk >= LURK) { d.lurk = 0; if (run.rng.chance(AMBUSH)) return 'ambush'; } }
    return null;
  }
  // 문으로 들어간다. 처음 가는 방이면 둘러본 것으로 치고, 떠돌이 보스를 만날 수 있다 ('fight')
  function go(run, j) {
    const d = run.delve, e = here(run).ex[j]; if (run.phase !== 'room' || !e) return null;
    const m = d.rooms[e.to], fresh = !m.seen; d.at = e.to; d.from = e.ex; d.pos = geo(m.k, m.flip).ex[e.ex].go.slice(); m.seen = true;
    m.spots.forEach((s) => { const r = run.map.rooms[s.r]; r.seen = true; if (s.c < 0) r.known = true; });
    if (!fresh) return 'back';
    run.at = run.prev = 0; YD.explore.arrived(run); if (Lab.prowl(run)) { run.rope.room = 0; return 'fight'; }
    return 'new';
  }
  const mark = (run, s) => { const o = run.rope; o.room = run.at = s.r; o.cell = s.c; run.prev = 0; };
  // 잠든 것이 깼거나(first null, 어두우면 기습당한다) 우리가 먼저 친다(first 'foe')
  function fight(run, s, first) {
    const c = ref(run, s); if (run.phase !== 'room' || done(run, s)) return false;
    if (!first) YD.run.applyEffects(run, { stressAll: WOKE });
    mark(run, s); c.lit = c.known = true; if (s.c < 0) run.map.rooms[s.r].known = true;
    YD.run.enter(run, c); if (run.battle && !run.battle.enc.boss) run.battle.surprise = first || (run.light < BLACK ? 'hero' : null);
    return true;
  }
  // 어둠 속에서 덮쳐 온다
  function ambush(run) {
    const i = run.map.rooms.findIndex((r) => r.cells), r = run.map.rooms[i], c = { kind: 'battle', id: run.rng.pick(D.EXPEDITIONS[run.expedition].pools.hallBattle), roam: true, lit: true, done: false };
    mark(run, { r: i, c: r.cells.push(c) - 1 }); YD.run.applyEffects(run, { stressAll: WOKE }); YD.run.enter(run, c); run.battle.surprise = 'hero';
  }
  // 함정을 알아채는지는 가까이 갔을 때 한 번만 따진다. 등불이 밝거나 도적이 있으면 잘 알아챈다
  function spy(run, s) {
    if (s.kind !== 'trap' || s.told !== undefined || done(run, s)) return !!s.told;
    return (s.told = run.rng.chance(Math.min(95, 25 + YD.battle.lightOf(run.light).scout + (run.party.some((h) => h.key === 'rogue') ? 35 : 0))));
  }
  // 알아챈 함정은 손이 가장 빠른 사람이 푼다 (hands.js와 같은 확률과 보상)
  function disarm(run, c) {
    const ev = D.EVENTS[c.id], who = Lab.trapHand(run), good = run.rng.chance(Lab.chanceOf(who)), r = YD.run.applyEffects(run, good ? { silver: Lab.isThief(who) ? 12 : 8 } : ev.fx);
    if (good) run.stats.traps = (run.stats.traps || 0) + 1;
    c.known = true; run.phase = 'event'; run.event = { id: c.id, result: { text: good ? ev.disarm : YD.run.named(ev.fail, r.who), notes: r.notes, good, sprung: !good } };
    return [];
  }
  // 누른 것을 한다. goods면 주운 것을 돌려주고, 나머지는 사건이나 싸움이 열린다. foot: 함정을 모르고 밟았다
  function touch(run, s, foot) {
    const c = ref(run, s); if (run.phase !== 'room' || done(run, s)) return null;
    if (s.kind === 'goods') { c.lit = c.known = c.done = true; const n = YD.run.applyEffects(run, P.GOODS[c.id].fx).notes, r = run.map.rooms[s.r]; if (!P.left(r)) r.done = true; return n; }
    if (s.kind === 'battle') return fight(run, s, 'foe') ? [] : null;
    mark(run, s); c.lit = true; if (s.kind === 'trap') { if (!foot) return disarm(run, c); c.known = false; }
    YD.run.enter(run, c); return [];
  }
  // 겪던 것이 끝났다: 다시 걷는 상태로. 달아났으면 들어온 문 앞으로 물러난다
  function back(run, fled) {
    const o = run.rope, d = run.delve; if (fled) { const r = run.map.rooms[run.at]; if (r.cells) r.cells = r.cells.filter((c) => !c.roam); const g = form(run); d.pos = (d.from >= 0 ? g.ex[d.from].go : g.start || g.ex[0].go).slice(); }
    o.room = o.cell = -1; run.at = run.prev = 0;
  }

  const api = { ROOMS, W, H, CELL, RATE, CALM, BLACK, off: false, geo, ground, near, route, okAt, inside, weave, steps, lay, here, form, ref, done, name, step, go, fight, ambush, spy, touch, back };
  YD.delve = api;
})(typeof window !== 'undefined' ? window : globalThis);
