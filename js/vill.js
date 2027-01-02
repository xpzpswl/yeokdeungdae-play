// 걸어 다니는 마을: 단장을 움직여 구역을 걷고, 집 앞에 서면 그 집이 열린다. 자리와 말은 town-map.js, 간판 글은 hill-ui.js, 집 안은 home-ui.js
(function (root) {
  const YD = root.YD, K = YD.camp, { SIZE, AREA, RELIC, SAY } = YD.townMap, hyp = Math.hypot;
  const T = 70, CELL = 10, VIEW = 500, WALK = 105, RUN = 205; // 사람 키, 길 찾는 칸, 화면 높이에 담는 땅, 걷기와 뛰기 빠르기
  const rnd = Math.random, span = (a, b) => a + rnd() * (b - a), pick = (l) => l[Math.floor(rnd() * l.length)], keys = Object.keys;
  const el = (tag, cls, up) => { const e = document.createElement(tag); e.className = cls; if (up) up.append(e); return e; };
  const box = el('div', 'vill'), cv = el('canvas', 'vt-cv', box), padBox = el('div', 'vt-pad', box), signs = el('div', 'vt-signs', box), map = el('canvas', 'vt-map', box), name = el('p', 'vt-name', box), veil = el('i', 'vt-veil', box), g = cv.getContext('2d');
  map.width = 380; map.height = 244; map.setAttribute('aria-label', '지도'); map.dataset.vt = 'map';
  let c = null, at = 'plaza', D = AREA.plaza, t = 0, last = 0, raf = 0, cost = 0, lay = 1, S = 1, W = 0, H = 0, X = 0, Y = 0, cam = null; // lay: 땅 한 칸이 화면 글자 단위로 몇 칸인가, S: 실제 점으로 몇 점인가
  let fade = 0, then = null, busy = false, trip = null, hold = null, said = null, bits = [], drop = null, trips = -1, mapT = 0;
  const me = { me: 1, x: 850, y: 1112, dir: 1, up: 1, d: 0, still: true, path: [], ph: 0, ease: 0 }, folk = new Map();
  const open = (id) => K.isOpen(c, id), tired = (h) => h.stress >= 50, hurt = (h) => h.hp < h.maxHp * 0.6;
  // ---------- 그림 ----------
  const pics = new Map();
  function pic(src) { let m = pics.get(src); if (!m) { m = new Image(); m.onload = () => { m.ok = 1; }; m.onerror = () => { m.bad = 1; }; m.src = src; pics.set(src, m); } return m.ok ? m : null; }
  const art = (k) => pic(`assets/vill/${k}.webp`), night = {}; // night: 아직 안 연 집은 어둡게
  function closed(k) { const m = art(k); if (!m || night[k]) return night[k] || null; const e = (night[k] = document.createElement('canvas')), z = e.getContext('2d'); e.width = m.width; e.height = m.height; z.drawImage(m, 0, 0); z.globalCompositeOperation = 'source-atop'; z.fillStyle = 'rgba(5,8,12,.66)'; z.fillRect(0, 0, e.width, e.height); return e; }
  // 사람 그림은 쓰는 크기로 줄여 두고 본래 것은 버린다(폰 그림 메모리). 옷을 갈아입은 그림이 없으면 본래 옷
  const bank = new Map(); let sized = 0;
  function sheet(src, tall) {
    let s = bank.get(src); if (s) return s.c ? s : s.to ? sheet(s.to, tall) : null; s = {}; bank.set(src, s); const m = new Image();
    m.onload = () => { const k = Math.min(1, (tall(m.height) * S) / m.height), e = document.createElement('canvas'), z = e.getContext('2d'); e.width = Math.round(m.width * k); e.height = Math.round(m.height * k); z.imageSmoothingQuality = 'high'; z.drawImage(m, 0, 0, e.width, e.height); s.h = m.height; s.r = m.width / m.height; s.c = e; };
    m.onerror = () => { const b = src.replace(/_\d\.webp$/, '.webp'); if (b !== src) s.to = b; }; m.src = src; return null;
  }
  // ---------- 집과 길 ----------
  const house = {}; // 집 → { id, k: 구역, x, y, door, pic, lit, smoke, top: 간판 높이 }
  for (const k of keys(AREA)) {
    const Q = AREA[k]; for (const id of keys(Q.houses)) { const [p, x, y, dx, lit, smoke] = Q.houses[id], s = SIZE[p]; house[id] = { id, k, x, y, door: [x + dx, y + 17], pic: p, lit, smoke, top: y - s[1] + 6, w: s[0], h: s[1] }; }
    if (Q.rift) house.gate = { id: 'gate', k, x: Q.rift[0], y: Q.rift[1], door: [Q.rift[0] - 40, Q.rift[1] + 16], pic: 'rift', lit: [], top: Q.rift[1] - SIZE.rift[1] + 4, w: SIZE.rift[0], h: SIZE.rift[1] };
    if (Q.pier) house.board = { id: 'board', k, x: Q.pier.at[0], y: Q.pier.at[1], door: Q.pier.door, lit: [], top: Q.pier.at[1] - 84, hit: Q.pier.box };
  }
  const inside = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
  const oval = ([x, y, a, b], n) => Array.from({ length: n + 1 }, (_, i) => [x + a * Math.cos((i / n) * 6.2832), y + b * Math.sin((i / n) * 6.2832)]);
  const grids = {};
  function grid(k) { // 디딜 수 있는 칸과 값(길 위가 싸다)
    if (grids[k]) return grids[k]; const Q = AREA[k], w = Math.ceil(Q.w / CELL), h = Math.ceil(Q.h / CELL), ok = new Uint8Array(w * h), price = new Float32Array(w * h).fill(1.7), B = [];
    const solid = (p, x, y) => { const s = SIZE[p]; B.push([x - s[0] * 0.43, y - s[1] * 0.4, x + s[0] * 0.43, y - 5]); }; for (const id of keys(Q.houses)) solid(Q.houses[id][0], Q.houses[id][1], Q.houses[id][2]); Q.ruins.forEach((r) => solid(...r));
    Q.stuff.forEach(([p, x, y]) => { const s = SIZE[p]; B.push([x - s[0] * 0.5 - 6, y - s[1] * 0.45, x + s[0] * 0.5 + 6, y + 6]); }); Q.lamps.forEach(([x, y]) => B.push([x - 9, y - 9, x + 9, y + 6])); if (Q.rift) B.push([Q.rift[0] - 165, Q.rift[1] - 215, Q.rift[0] + 165, Q.rift[1] - 8]);
    const seg = (x, y, [a, b], [u, v]) => { const L = (u - a) ** 2 + (v - b) ** 2 || 1, q = Math.max(0, Math.min(1, ((x - a) * (u - a) + (y - b) * (v - b)) / L)); return hyp(x - a - q * (u - a), y - b - q * (v - b)); }, roads = Q.ring ? Q.roads.concat([oval(Q.ring, 32)]) : Q.roads;
    for (let i = 0; i < ok.length; i++) {
      const x = ((i % w) + 0.5) * CELL, y = (((i / w) | 0) + 0.5) * CELL, deck = Q.deck && x > Q.deck[0] && x < Q.deck[2] && y > Q.deck[1] - 30 && y < Q.deck[3];
      ok[i] = (deck || [[0, 0], [22, 0], [-22, 0], [0, Q.sea ? 8 : 26], [0, -12]].every(([a, b]) => inside(Q.land, x + a, y + b) || x + a < 0 || x + a > Q.w || y + b > Q.h || y + b < 0)) && !B.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]) ? 1 : 0;
      if (deck || roads.some((l) => l.some((p, j) => j && seg(x, y, l[j - 1], p) < 44))) price[i] = 1;
    }
    return (grids[k] = { w, h, ok, price });
  }
  const cell = (G, x, y) => Math.max(0, Math.min(G.h - 1, (y / CELL) | 0)) * G.w + Math.max(0, Math.min(G.w - 1, (x / CELL) | 0)), mid = (G, i) => [((i % G.w) + 0.5) * CELL, (((i / G.w) | 0) + 0.5) * CELL];
  function near(G, x, y) { const b = cell(G, x, y); if (G.ok[b]) return b; let d = 1e9, r = b; for (let i = 0; i < G.ok.length; i++) if (G.ok[i]) { const p = mid(G, i), q = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (q < d) { d = q; r = i; } } return r; }
  const snap = (k, p) => mid(grid(k), near(grid(k), ...p));
  const clear = (G, a, b) => { const n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 6); for (let i = 0; i <= n; i++) if (!G.ok[cell(G, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)]) return false; return true; };
  function route(k, a, b) { // 길을 따라가되 너무 꺾이지 않게 편다
    const G = grid(k), s = near(G, ...a), e = near(G, ...b); if (s === e) return [mid(G, e)]; const dist = new Float64Array(G.ok.length).fill(1e9), done = new Uint8Array(G.ok.length), from = new Int32Array(G.ok.length).fill(-1), heap = [[0, s]], E = mid(G, e); dist[s] = 0;
    const push = (v) => { heap.push(v); let i = heap.length - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const p = (i - 1) >> 1; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let m = i * 2 + 1; if (m >= heap.length) break; if (m + 1 < heap.length && heap[m + 1][0] < heap[m][0]) m++; if (heap[m][0] >= heap[i][0]) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
    while (heap.length) { const i = pop()[1]; if (i === e) break; if (done[i]) continue; done[i] = 1; const x = i % G.w, y = (i / G.w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x1 = x + dx, y1 = y + dy, j = y1 * G.w + x1; if ((!dx && !dy) || x1 < 0 || y1 < 0 || x1 >= G.w || y1 >= G.h || !G.ok[j] || (dx && dy && (!G.ok[y * G.w + x1] || !G.ok[y1 * G.w + x]))) continue; const d = dist[i] + (dx && dy ? 1.414 : 1) * G.price[j]; if (d < dist[j]) { dist[j] = d; from[j] = i; const p = mid(G, j); push([d + hyp(p[0] - E[0], p[1] - E[1]) / CELL, j]); } } }
    if (from[e] < 0) return []; const l = [], out = []; for (let i = e; i >= 0; i = from[i]) l.push(mid(G, i)); l.reverse(); for (let i = 0; i < l.length - 1;) { let j = Math.min(l.length - 1, i + 14); while (j > i + 1 && !clear(G, l[i], l[j])) j--; out.push(l[j]); i = j; } return out;
  }
  const way = (a, b) => { const q = [[a, []]], seen = { [a]: 1 }; while (q.length) { const [k, l] = q.shift(); if (k === b) return l; for (const e of keys(AREA[k].exits)) { const to = AREA[k].exits[e].to; if (!seen[to]) { seen[to] = 1; q.push([to, l.concat([e])]); } } } return null; };
  const INTO = { e: [-1, 0], w: [1, 0], n: [0, 1], s: [0, -1] }, land = (k, e) => { const E = AREA[k].exits[e]; return snap(k, [E.at[0] + INTO[e][0] * 70, E.at[1] + INTO[e][1] * 70]); }; // 길목으로 들어섰을 때 서는 자리
  // ---------- 가기 ----------
  const dim = (f) => { busy = true; then = f; }; // 화면을 덮은 사이에 f를 한다
  function go(id) { // 집까지 알아서 간다. 가는 중에 같은 곳을 또 누르면 바로 도착
    const h = house[id]; if (!h || busy) return; hush(); hold = null;
    if (trip && trip.id === id) { dim(() => { trip = null; seat(id); enter(id); }); return; }
    trip = { id, k: h.k }; leg();
  }
  function leg() { // 다른 구역이면 조금 걷다가 장면을 넘기고, 그 구역에 들어서서는 문에서 멀지 않은 데부터 걷는다
    const l = way(at, trip.k); trip.exit = l[0] || null; trip.cut = t + 1.4; me.path = route(at, [me.x, me.y], trip.exit ? D.exits[trip.exit].at : house[trip.id].door); if (!me.path.length) return arrive();
    if (trip.far && !trip.exit) { const L = me.path.reduce((a, p, i) => a + hyp(p[0] - (i ? me.path[i - 1][0] : me.x), p[1] - (i ? me.path[i - 1][1] : me.y)), 0); if (L > RUN * 2) step(me, 1, L - RUN * 2); }
  }
  function arrive() { if (trip.exit) return cross(trip.exit); const id = trip.id; trip = null; dim(() => enter(id)); }
  function cross(e) { if (busy) return; let E = D.exits[e]; if (trip) { let k = at; way(at, trip.k).forEach((q) => { E = AREA[k].exits[q]; k = E.to; }); trip.far = 1; } dim(() => { area(E.to); const p = land(at, E.back), v = INTO[E.back]; Object.assign(me, { x: p[0], y: p[1], dir: v[0] || me.dir, up: v[1] < 0 ? -1 : 1, path: [], cool: 1, out: 0 }); cam = null; if (trip) leg(); }); }
  function area(k) { at = k; D = AREA[k]; bits = []; hush(); for (const q of keys(AREA)) if (q !== k) pics.delete(`assets/vill/g_${q}.webp`); name.textContent = D.name; name.classList.remove('on'); void name.offsetWidth; name.classList.add('on'); label(); }
  const seat = (id) => { const h = house[id], p = snap(h.k, h.door); if (at !== h.k) area(h.k); Object.assign(me, { x: p[0], y: p[1], path: [], up: 1, still: true, cool: 1, shut: id }); cam = null; }; // 그 집 문 앞에 세운다
  function enter(id) { YD.sound.play('down'); me.shut = id; YD.townUI.enter(id); }
  const stuck = () => { const m = document.getElementById('modal'), q = YD.tutor; return (m && !m.hidden) || YD.chatUI.on || YD.chapterUI.on || (q && q.talking); }; // 창이나 이야기가 떠 있으면 멈춰 있는다
  // ---------- 사람 ----------
  const keyOf = (h) => { const n = YD.lab.skinOf(c, h); return h.key + (n ? '_' + n : ''); };
  // 누가 어디에 있나: 출발조는 틈 앞, 다친 사람은 치료소 앞, 지친 사람은 여관 앞, 나머지는 돌아다닌다. 부두에는 새 용병
  function cast() {
    const want = new Map(), used = { clinic: 0, inn: 0 }, cap = YD.guild.cap(c) || K.hero(c, c.party[0]) || c.roster[0], all = keys(AREA); let n = 0;
    if (cap) Object.assign(me, { h: cap, k: keyOf(cap), name: cap.name });
    c.roster.forEach((h) => {
      if (h === cap || h.away) return; const sick = hurt(h) ? 'clinic' : tired(h) ? 'inn' : '', line = c.party.includes(h.uid), s = sick && open(sick) && !line && AREA.street.seats[sick][used[sick]++];
      if (line) { const p = AREA.plaza.line[n++ % 4]; want.set(h.uid, { h, k: 'plaza', p, sit: !!sick, stay: 1 }); } else if (s) want.set(h.uid, { h, k: 'street', p: s, sit: true, stay: 1 }); else want.set(h.uid, { h, sit: false });
    });
    c.recruits.slice(0, 4).forEach((h, i) => want.set(h.uid, { h, k: 'dock', p: AREA.dock.hire[i], hire: 1, stay: 1 }));
    for (const id of folk.keys()) if (!want.has(id)) folk.delete(id);
    want.forEach((w, id) => {
      let f = folk.get(id); const k = w.k || (f ? f.at : pick(all)), moved = f && w.stay && (f.at !== k || hyp(f.x - w.p[0], f.y - w.p[1]) > 90);
      if (!f || moved) { const p = w.p || pick(AREA[k].homes), q = w.stay ? p : snap(k, [p[0] + span(-30, 30), p[1] + span(-16, 16)]); f = Object.assign(f || { d: rnd() * 60, ph: rnd() * 9, ease: pick([0, 1, 2]), turns: 0 }, { at: k, x: q[0], y: q[1], path: [], still: true, up: 1, wait: span(1, 7), dir: w.p && w.p[2] ? w.p[2] : rnd() < 0.5 ? 1 : -1 }); folk.set(id, f); }
      if (f.hire && !w.hire && !w.stay && f.at === 'dock') { f.leave = 'n'; f.path = route('dock', [f.x, f.y], AREA.dock.exits.n.at); }
      Object.assign(f, { h: w.h, k: keyOf(w.h), name: w.h.name, sit: w.sit, hire: w.hire, stay: w.stay });
    });
  }
  function step(f, dt, v) {
    f.still = true; let left = v * dt;
    while (f.path.length && left > 0) { const p = f.path[0], dx = p[0] - f.x, dy = p[1] - f.y, L = hyp(dx, dy), m = Math.min(L, left); if (L < 0.5) { f.path.shift(); continue; } f.x += (dx / L) * m; f.y += (dy / L) * m; f.d += m; left -= m; f.still = false; if (Math.abs(dx) > 3) f.dir = dx < 0 ? -1 : 1; f.up = Math.abs(dy) > Math.abs(dx) * 0.35 && dy < -2 ? -1 : 1; if (m >= L - 0.01) f.path.shift(); }
  }
  function live(f, dt) { // 단장 말고 다른 사람
    if (f.sit || (said && said.f === f)) { f.still = true; return; }
    if (f.path.length) { step(f, dt, 62); if (!f.path.length) { f.wait = span(3, 9); f.ease = pick([0, 1, 1, 2]); if (f.leave) { const E = AREA[f.at].exits[f.leave], p = land(E.to, E.back); f.at = E.to; f.x = p[0]; f.y = p[1]; f.leave = 0; f.wait = 0.1; } } return; }
    f.still = true; f.wait -= dt; if (f.wait > 0) return; if (f.stay) { f.wait = span(4, 10); f.ease = pick([0, 1, 2]); return; }
    f.wait = span(1, 3); if (rnd() < 0.14) { f.leave = pick(keys(AREA[f.at].exits)); f.path = route(f.at, [f.x, f.y], AREA[f.at].exits[f.leave].at); return; }
    const p = pick(AREA[f.at].homes); if ([...folk.values()].some((o) => o !== f && o.at === f.at && hyp(o.x - p[0], o.y - p[1]) < 60)) return; f.path = route(f.at, [f.x, f.y], [p[0] + span(-24, 24), p[1] + span(-14, 14)]);
  }
  const puff = (x, y, a, b) => { g.fillStyle = 'rgba(2,5,7,.5)'; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  function person(f) {
    g.save(); g.translate(f.x, f.y); puff(0, -1, f.sit ? 21 : 13, f.sit ? 6 : 5); if (f.me) { g.strokeStyle = `rgba(255,217,143,${0.5 + 0.2 * Math.sin(t * 3)})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -1, 17, 7, 0, 0, 7); g.stroke(); }
    const rest = f.sit && sheet(`assets/rest/${f.h.key}.webp`, () => T * 0.8), br = f.still ? 1 + 0.014 * Math.sin(t * 2 + f.ph) : 1; if (rest) { const h = T * 0.8, w = h * rest.r; g.scale(f.dir, br); g.drawImage(rest.c, -w / 2, -h + 3, w, h); g.restore(); return; }
    const m = sheet(`assets/walk/${f.k}.webp`, () => T * 2.3), wide = m && m.r > 3, run = wide && !f.still && f.run && sheet(`assets/run/${f.k}.webp`, () => T * 2.3); g.scale(f.dir, 1); // wide: 걷기 여덟 장, 뛰기 여섯 장인 그림
    if (f.still && f.ease && f.up > 0) { const e = sheet(`assets/${f.ease === 1 ? 'ease' : 'fidget'}/${f.k}.webp`, (h) => (h / 330) * T * 1.122); if (e) { const q = (T * 1.122) / 330, h = e.h * q, w = h * e.r; g.drawImage(e.c, -w / 2, -(h - 29.1 * q) * br, w, h * br); g.restore(); return; } }
    if (m) { const im = run || m, C = im.c.height / 2, s = T * (wide ? 1.122 : 1.02), n = f.still ? (wide ? 8 : 3) : run ? Math.floor((f.d / 112) * 6) % 6 : wide ? Math.floor((f.d / 64) * 8) % 8 : [0, 1, 2, 1][Math.floor(f.d / 15) % 4], hop = f.still || wide ? 0 : 1.3 * Math.abs(Math.sin((f.d / 15) * Math.PI)); g.drawImage(im.c, n * C, f.up < 0 ? C : 0, C, C, -s / 2, -s * (wide ? 0.888 : 0.966) * br - hop, s, s * br); }
    g.restore();
  }
  function hound(f, dt) { // 이르마를 따라다니는 개
    const d = sheet('assets/walk/dog.webp', () => T * 1.4), p = f.dog || (f.dog = [f.x - 26, f.y + 3, 1, 0]), to = [f.x - f.dir * 27, f.y + 3], dx = to[0] - p[0], dy = to[1] - p[1], L = hyp(dx, dy), walk = L > 3; if (L > 200) { p[0] = to[0]; p[1] = to[1]; } else { const q = Math.min(1, dt * 2.2); p[0] += dx * q; p[1] += dy * q; } p[3] += L * Math.min(1, dt * 2.2); if (walk) p[2] = dx < 0 ? -1 : 1; else p[2] = f.dir; if (!d) return;
    const C = d.c.height / 2, s = T * 0.66, n = walk ? [0, 1, 2, 1][Math.floor(p[3] / 9) % 4] : 3; g.save(); g.translate(p[0], p[1]); puff(0, -1, 11, 3.6); g.scale(p[2], 1); g.drawImage(d.c, n * C, 0, C, C, -s / 2, -s * 0.95, s, s); g.restore();
  }
  // ---------- 유품의 언덕: 떠난 이들이 쓰던 무기가 틈 둘레에 꽂힌다 ----------
  const SLOT = []; { const [a, b, rx, ry] = AREA.plaza.isle, l = []; [[0.82, 0], [0.64, 0.16]].forEach(([q, o]) => { for (let i = 0; i < 16; i++) { const r = (i / 16) * 6.283 + o, x = a + rx * q * Math.cos(r), y = b + ry * q * Math.sin(r) + 14; if (Math.abs(Math.sin(r * 2 + 0.78)) >= 0.2 && !(x > 660 && x < 1040 && y > 680 && y < 925)) l.push([x, y]); } }); for (let i = 0; i < l.length; i++) SLOT.push(l[(i * 7) % l.length]); }
  const gone = () => c.annals.filter((a) => a.fate === 'dead'), graves = () => { const l = gone(), n = Math.max(0, l.length - SLOT.length); return l.slice(n).map((a, i) => ({ a, p: SLOT[(n + i) % SLOT.length], i: n + i })); };
  function relic(r) {
    const [k, up] = RELIC[r.a.key] || RELIC.knight, m = art('w_' + k); if (!m) return; const s = 84 / Math.max(m.width, m.height), h = m.height * s, w = m.width * s, q = drop && r.i >= drop.i ? Math.max(0, Math.min(1, (t - drop.t - (r.i - drop.i) * 0.5) / 0.45)) : 1; if (!q) return;
    if (drop && r.i >= drop.i && q === 1 && !drop.hit[r.i]) { drop.hit[r.i] = 1; YD.sound.play('shovel'); for (let i = 0; i < 12; i++) bits.push({ k: 'dust', x: r.p[0] + span(-8, 8), y: r.p[1], vx: span(-24, 24), vy: span(-20, -4), a: 0, l: span(0.4, 0.9), r: span(3, 8) }); }
    g.save(); g.translate(r.p[0], r.p[1] - (1 - q * q) * 150); puff(0, 0, 9, 3.4); g.rotate(((r.i * 37) % 17) / 60 - 0.13); g.beginPath(); g.rect(-60, -130, 120, 130); g.clip(); if (up < 0) { g.scale(1, -1); g.drawImage(m, -w / 2, -h * 0.17, w, h); } else g.drawImage(m, -w / 2, -h * 0.86, w, h); g.restore();
  }
  // ---------- 빛과 날씨. 하늘은 다녀올 때마다 바뀐다: 해질녘, 밤, 비, 새벽 ----------
  const SKY = [['9,14,28', 0.44, 1], ['4,8,26', 0.58, 1.15], ['12,20,30', 0.5, 1, 'rain'], ['44,40,48', 0.3, 0.75]], sky = () => SKY[(api.sky >= 0 ? api.sky : c.trips) % SKY.length];
  const dark = document.createElement('canvas'), dz = dark.getContext('2d'), lit = document.createElement('canvas'), lz = lit.getContext('2d'), dot = {}; // 어스름·안개와 불빛은 4분의 1 크기 판에 모아 한 번에 얹는다(폰 속도)
  function glow(z, x, y, r, col, a) { let d = dot[col]; if (!d) { d = dot[col] = document.createElement('canvas'); d.width = d.height = 128; const e = d.getContext('2d'), q = e.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, `rgba(${col},1)`); q.addColorStop(1, `rgba(${col},0)`); e.fillStyle = q; e.fillRect(0, 0, 128, 128); } z.globalAlpha = Math.max(0, Math.min(1, a)); z.drawImage(d, x - r, y - r, r * 2, r * 2); z.globalAlpha = 1; }
  const wave = (s) => 0.5 + 0.25 * Math.sin(t * 7.3 + s) + 0.15 * Math.sin(t * 13.1 + s * 2) + 0.1 * Math.sin(t * 2.3 + s * 3);
  // ---------- 그리기 ----------
  function draw(dt) {
    const L = [], lamps = [], on = (x, y, r) => x > X - r && x < X + W + r && y > Y - r && y < Y + H + r, pan = art('g_' + at), [tone, deep, warm, rain] = sky(), lamp = (x, y, r, col, a) => { if (on(x, y, r)) lamps.push([x, y, r, col, a * warm]); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c1014'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(S, 0, 0, S, -X * S, -Y * S); if (pan) g.drawImage(pan, 0, 0, D.w, D.h);
    if (D.sea) { g.fillStyle = '#b2d6d6'; for (let i = 0; i < 26; i++) { const q = (t * 0.2 + i * 0.618) % 1, x = (i * 389) % D.w, y = D.sea + 120 + ((i * 97) % 150); if (!on(x, y, 20) || (x > 940 && x < 1480 && y < D.sea + 135)) continue; g.globalAlpha = 0.26 * Math.sin(q * Math.PI); g.fillRect(x + q * 9, y, 14 + (i % 4) * 9, 1.8); } g.globalAlpha = 1; }
    const goal = trip ? (trip.exit ? D.exits[trip.exit].at : house[trip.id].door) : me.path.length && !hold && !me.pad ? me.path[me.path.length - 1] : null; if (goal) { g.strokeStyle = trip ? `rgba(255,217,143,${0.6 + 0.3 * Math.sin(t * 6)})` : 'rgba(255,236,190,.55)'; g.lineWidth = trip ? 3 : 2; g.beginPath(); g.ellipse(goal[0], goal[1], trip ? 22 + 3 * Math.sin(t * 6) : 12, trip ? 9 : 5, 0, 0, 7); g.stroke(); }
    const thing = (p, x, y, h) => { const m = h && h.id && !open(h.id) ? closed(p) : art(p), s = SIZE[p]; if (!m || !on(x, y - s[1] / 2, Math.max(...s))) return; const cover = s[1] > 120 && Math.abs(me.x - x) < s[0] * 0.42 && me.y < y - 8 && me.y > y - s[1] * 0.85; puff(x, y - (h ? 12 : 2), s[0] * (h ? 0.37 : 0.5), h ? 15 : s[1] * 0.16); if (cover) g.globalAlpha = 0.5; g.drawImage(m, x - s[0] / 2, y - s[1] + (h ? 0 : 2), s[0], s[1]); g.globalAlpha = 1; };
    for (const id of keys(house)) {
      const b = house[id]; if (b.k !== at) continue; if (id === 'gate') { L.push([b.y - 120, () => { const m = art('rift'); if (m) g.drawImage(m, b.x - b.w / 2, b.y - b.h, b.w, b.h); }]); lamp(b.x + 10, b.y - 130, 330, '96,226,204', 0.2 + 0.06 * Math.sin(t * 1.3)); if (rnd() < dt * 7) bits.push({ k: 'mote', x: b.x + span(-30, 50), y: b.y - span(40, 190), vx: span(-5, 5), vy: span(-26, -12), a: 0, l: span(2, 4) }); continue; }
      if (b.pic) L.push([b.y - 6, () => thing(b.pic, b.x, b.y, b)]); if (!open(id)) continue; b.lit.forEach(([dx, dy, r], i) => lamp(b.x + dx, b.y - dy, r * 3.4, '255,168,78', 0.2 + 0.16 * wave(b.x + i))); lamp(b.door[0], b.y - 10, 115, '255,170,90', 0.1);
      if (b.smoke && rnd() < dt * 2) bits.push({ k: 'smoke', x: b.x + b.smoke[0], y: b.y - b.smoke[1], vx: span(6, 14), vy: span(-20, -13), a: 0, l: span(3.5, 6), r: span(5, 9) }); if (id === 'forge' && rnd() < dt * 6) bits.push({ k: 'spark', x: b.x + span(50, 92), y: b.y - 70, vx: span(-22, 22), vy: span(-50, -18), a: 0, l: span(0.5, 1.2) });
    }
    if (D.isle) graves().forEach((r) => L.push([r.p[1], () => relic(r)])); D.ruins.forEach(([p, x, y]) => L.push([y - 6, () => thing(p, x, y, {})])); D.stuff.forEach(([p, x, y]) => L.push([y, () => thing(p, x, y)]));
    D.lamps.forEach(([x, y], i) => { if (on(x, y - 50, 90)) L.push([y, () => { puff(x, y, 10, 4); const o = art('post'), m = art('lan'); if (o) g.drawImage(o, x - 16, y + 4 - SIZE.post[1], ...SIZE.post); if (m) { g.save(); g.translate(x + 31, y - 83); g.rotate(Math.sin(t * 1.1 + i * 2) * 0.05); g.drawImage(m, -SIZE.lan[0] / 2, 0, ...SIZE.lan); g.restore(); } }]); lamp(x + 31, y - 62, 74, '255,178,88', 0.2 + 0.1 * wave(i * 3 + 1)); lamp(x + 20, y - 6, 130, '255,160,80', 0.06); });
    if (at === 'dock' && YD.seorin.here(c)) L.push([584, () => { const m = pic('assets/scene/crowd.webp'); if (m) { puff(1462, 582, 84, 9); g.drawImage(m, 1375, 584 - (174 * m.height) / m.width, 174, (174 * m.height) / m.width); } }]); // 서린이 온 날의 구경꾼
    folk.forEach((f) => { if (f.at === at && on(f.x, f.y, 90)) L.push([f.y, () => { person(f); if (f.h.key === 'h_hound' && !f.sit) hound(f, dt); }]); }); if (me.h) L.push([me.y, () => { person(me); if (me.h.key === 'h_hound') hound(me, dt); }]); L.sort((a, b) => a[0] - b[0]).forEach((l) => l[1]());
    bits = bits.filter((b) => { b.a += dt; if (b.a > b.l) return false; const q = b.a / b.l; b.x += b.vx * dt; b.y += b.vy * dt; if (!on(b.x, b.y, 60)) return true; if (b.k === 'smoke') glow(g, b.x, b.y, b.r + q * 26, '158,172,174', 0.3 * Math.sin(Math.min(1, q * 1.15 + 0.1) * Math.PI)); else if (b.k === 'dust') glow(g, b.x, b.y, b.r * (1 + q), '140,124,98', 0.5 * (1 - q)); else { g.globalCompositeOperation = 'lighter'; g.fillStyle = b.k === 'mote' ? `rgba(150,244,222,${0.8 * Math.sin(q * Math.PI)})` : `rgba(255,${(190 - q * 90) | 0},80,${1 - q})`; g.fillRect(b.x, b.y, 2.2, 2.2); g.globalCompositeOperation = 'source-over'; } return true; });
    // 어스름: 불빛 둘레만 밝다
    const dw = Math.ceil(cv.width / 4), dh = Math.ceil(cv.height / 4); if (dark.width !== dw || dark.height !== dh) { dark.width = lit.width = dw; dark.height = lit.height = dh; } dz.setTransform(1, 0, 0, 1, 0, 0); dz.globalCompositeOperation = 'source-over'; dz.clearRect(0, 0, dw, dh); dz.fillStyle = `rgba(${tone},${deep})`; dz.fillRect(0, 0, dw, dh); dz.setTransform(S / 4, 0, 0, S / 4, (-X * S) / 4, (-Y * S) / 4); dz.globalCompositeOperation = 'destination-out'; glow(dz, me.x, me.y - 24, 210, '0,0,0', 0.85); lamps.forEach((l) => glow(dz, l[0], l[1], l[2] * 1.5, '0,0,0', l[3][0] === '9' ? 0.8 : 0.7));
    dz.globalCompositeOperation = 'source-over'; for (let i = 0; i < 4; i++) { const w = 900, x = ((t * (9 + i * 4) + i * 700) % (D.w + w * 2)) - w, y = D.h * [0.14, 0.9, 0.52, 0.72][i]; if (!on(x, y, w / 2)) continue; dz.save(); dz.translate(x, y); dz.scale(1, 0.2); glow(dz, 0, 0, w / 2, '150,178,182', 0.09); dz.restore(); }
    lz.setTransform(1, 0, 0, 1, 0, 0); lz.clearRect(0, 0, dw, dh); lz.setTransform(S / 4, 0, 0, S / 4, (-X * S) / 4, (-Y * S) / 4); lz.globalCompositeOperation = 'lighter'; lamps.forEach((l) => glow(lz, ...l));
    g.drawImage(dark, X, Y, (dw * 4) / S, (dh * 4) / S); g.globalCompositeOperation = 'lighter'; g.drawImage(lit, X, Y, (dw * 4) / S, (dh * 4) / S); g.globalCompositeOperation = 'source-over';
    if (rain) { g.strokeStyle = 'rgba(176,206,214,.3)'; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 80; i++) { const y = ((t * (560 + (i % 5) * 50) + i * 131) % (H + 60)) - 30, x = ((i * 173 + 40) % (W + 90)) - y * 0.16; g.moveTo(X + x, Y + y); g.lineTo(X + x - 3, Y + y + 18); } g.stroke(); }
  }
  // ---------- 간판: 화면에 보이는 집마다 하나. 첫걸음 안내가 가리키는 집은 화면 밖이어도 가장자리에 띄운다 ----------
  let plates = {}, ends = {}, was = '';
  function label() { // 간판 글이 바뀌었을 때만 다시 만든다
    const h = keys(house).map((id) => YD.hillUI.sign(c, id)).join('') + keys(D.exits).map((e) => `<button type="button" class="vt-exit" data-vt="exit" data-e="${e}">${e === 'e' ? '' : { w: '◀ ', n: '▲ ', s: '▼ ' }[e]}${AREA[D.exits[e].to].name}${e === 'e' ? ' ▶' : ''}</button>`).join('');
    if (h !== was) { was = h; signs.innerHTML = h; plates = {}; ends = {}; signs.querySelectorAll('.h-sign').forEach((e) => { plates[e.dataset.v] = e; }); signs.querySelectorAll('.vt-exit').forEach((e) => { ends[e.dataset.e] = e; }); } mapT = 0;
  }
  function put(e, x, y, show) { if (e.hidden === show) e.hidden = !show; if (!show) return; const k = `translate(${(x * lay).toFixed(1)}px,${(y * lay).toFixed(1)}px) translate(-50%,-100%)`; if (e.at !== k) { e.at = k; e.style.transform = k; } }
  function hang() {
    const aim = (YD.tutor && YD.tutor.house) || (trip && trip.id), low = 92 / lay / (lay > 0.95 ? 1 : 1.15), side = (e, x) => { const w = (e.offsetWidth / 2 + 14) / lay; return Math.max(w, Math.min(W - w, x)); };
    const lids = [map, box.parentNode.querySelector('.h-pride')]; let cover = null; for (const id of keys(house)) {
      const b = house[id], e = plates[id]; if (!e) continue; let x = b.x - X, y = b.top - Y, show = b.k === at && b.y - Y > 110 && y < H - 4 && x > -60 && x < W + 60; if (id === aim && !show) { const l = b.k === at ? null : way(at, b.k), p = l ? D.exits[l[0]].at : [b.x, b.y]; if (l) cover = l[0]; x = p[0] - X; y = p[1] - Y - 40; show = true; } e.classList.toggle('to', !!trip && id === trip.id);
      if (!show) { put(e, 0, 0, false); continue; } y = Math.max(low, Math.min(H - 10, y)); if (!e.hidden) x = side(e, x);
      for (const p of lids) if (p && y * lay > p.offsetTop - 2 && y * lay - e.offsetHeight < p.offsetTop + p.offsetHeight && x * lay + e.offsetWidth / 2 > p.offsetLeft - 4 && x * lay - e.offsetWidth / 2 < p.offsetLeft + p.offsetWidth + 4) y = (p.offsetTop + p.offsetHeight + e.offsetHeight + 8) / lay; // 작은 지도와 대표 장비에 가리면 그 아래로 내려온다
      put(e, x, y, true);
    }
    for (const k of keys(ends)) { const E = D.exits[k], x = E.at[0] - X, y = E.at[1] - Y; put(ends[k], side(ends[k], x), Math.max(low, Math.min(H - 8, y - (k === 's' ? 46 : k === 'n' ? -60 : 72))), k !== cover && x > -40 && x < W + 40 && y > -60 && y < H + 60); }
    if (said) { const f = said.f, e = said.e; e.style.left = Math.max(125, Math.min(W * lay - 125, (f.x - X) * lay)) + 'px'; e.style.top = Math.max(110, (f.y - T * (f.sit ? 0.85 : 1.02) - Y) * lay) + 'px'; }
  }
  // ---------- 말 ----------
  function hush() { if (said) { said.e.remove(); said = null; } }
  function speak(f) {
    const L = SAY[f.h.key]; if (!L) return; hush(); const s = f.hire ? L.hire : hurt(f.h) ? L.hurt : tired(f.h) ? L.tired : L.idle[(f.turns = (f.turns || 0) + 1) % L.idle.length], e = el('div', 'h-say', box); el('b', '', e).textContent = f.name; el('span', '', e).textContent = s;
    said = { f, e, t: 3.6 + s.length * 0.06 }; if (!f.sit) { f.dir = me.x < f.x ? -1 : 1; f.up = 1; } if (!f.stay) { f.path = []; f.leave = 0; } f.wait = Math.max(f.wait, 3); YD.sound.play('click');
  }
  // ---------- 지도: 작은 지도를 누르면 양피지가 펼쳐지고, 가고 싶은 집을 누르면 걸어간다 ----------
  const SPAN = [-90, -30, 3760, 2420];
  function chart() {
    const z = map.getContext('2d'), s = Math.min(map.width / SPAN[2], map.height / SPAN[3]), ox = (map.width - SPAN[2] * s) / 2 - SPAN[0] * s, oy = (map.height - SPAN[3] * s) / 2 - SPAN[1] * s, path = (l) => { z.beginPath(); l.forEach((p, i) => z[i ? 'lineTo' : 'moveTo'](...p)); }, round = (x, y, r) => { z.beginPath(); z.arc(x, y, r, 0, 7); }; z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, map.width, map.height); z.setTransform(s, 0, 0, s, ox, oy);
    for (const k of keys(AREA)) { const Q = AREA[k]; z.save(); z.translate(...Q.map); path(Q.land); z.closePath(); z.fillStyle = k === at ? '#a59a5a' : '#c09d66'; z.fill(); z.strokeStyle = '#3c2411'; z.lineWidth = 22; z.stroke(); z.strokeStyle = '#ecd6a4'; z.lineWidth = 74; z.lineCap = z.lineJoin = 'round'; if (Q.ring) { z.beginPath(); z.ellipse(...Q.ring, 0, 0, 7); z.stroke(); } Q.roads.forEach((l) => { path(l); z.stroke(); }); if (Q.deck) { z.fillStyle = '#7d5f3e'; z.fillRect(Q.deck[0], Q.deck[1] - 10, Q.deck[2] - Q.deck[0], 90); } z.restore(); }
    const R = 104; for (const id of keys(house)) { const h = house[id], Q = AREA[h.k].map, x = Q[0] + h.x, y = Q[1] + h.y - 80, o = open(id), call = o && YD.hillUI.urgent(c, id); round(x, y, R); z.fillStyle = id === 'gate' ? '#1d5b52' : o ? '#2a1a0e' : '#6b5030'; z.fill(); z.strokeStyle = trip && trip.id === id ? '#fff2c8' : call ? '#d8341f' : '#3c2411'; z.lineWidth = call ? 26 : 12; z.stroke(); const m = pic(YD.hillUI.face(id)); if (m) { z.globalAlpha = o ? 1 : 0.35; z.drawImage(m, x - R * 0.75, y - R * 0.75, R * 1.5, R * 1.5); z.globalAlpha = 1; } }
    z.fillStyle = '#ffd050'; z.strokeStyle = '#1a0f05'; z.lineWidth = 16; round(D.map[0] + me.x, D.map[1] + me.y, 78); z.fill(); z.stroke();
  }
  // 양피지(assets/scene/townmap.webp) 위의 자리: 집마다 [가운데, 밑, 폭], 구역마다 [땅의 x, 그림의 x, 땅의 x, 그림의 x, 땅의 y, …]. 그림의 자리는 모두 %
  const SPOT = { hall: [27, 32, 11], forge: [12, 50, 12], gate: [27, 52, 11], inn: [60, 43, 15], clinic: [81, 43, 10], tavern: [60, 72, 14], yard: [81, 72, 9], shop: [13, 79, 10], board: [39, 85, 9] };
  const ZONE = { plaza: [410, 15, 1290, 39, 442, 30, 1078, 60], street: [165, 49, 1725, 91, 592, 45, 1005, 74], dock: [250, 9, 1540, 44, 0, 62, 552, 78] };
  function atlas() {
    const q = ZONE[at], put = (v, a, b, e, f) => b + ((v - a) / (e - a)) * (f - b), px = put(me.x, ...q.slice(0, 4)), py = put(me.y, ...q.slice(4)), x = (v) => `--x:${(v / 100).toFixed(4)}`, y = (v) => `--y:${(v / 100).toFixed(4)}`;
    const cell = (id) => { const [a, b, w0] = SPOT[id]; return `<button type="button" class="sc-pick vm-h ${open(id) ? '' : 'shut'} at-${id}" data-vm="${id}" style="${x(a)};${y(b)};--w:${w0 / 100}" aria-label="${K.HOUSE[id][0]}">${house[id].pic ? `<img src="assets/vill/${house[id].pic}.webp" alt="" draggable="false">` : ''}<span>${YD.hillUI.label(c, id)}</span></button>`; };
    YD.ui.modal(`<div class="sc tb in vm"><div class="sc-bg" style="background-image:url(assets/scene/townmap.webp)"></div>${keys(SPOT).map(cell).join('')}<i class="vm-me" style="${x(px)};${y(py)}">${me.h ? YD.art.head(me.h) : ''}</i><button type="button" class="sc-btn sc-x" data-vm="">닫기</button></div>`, 'full');
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('#modal [data-vm]'); if (!b) return; const id = b.dataset.vm; YD.sound.play('click'); if (id && !open(id)) return YD.ui.toast(`${K.HOUSE[id][0]}: ${YD.hillUI.todo(c, id)} 열린다`); YD.ui.closeModal(); if (id) go(id); });
  // ---------- 누르기와 조이패드 ----------
  function local(e) { const p = YD.phone.point, r = cv.getBoundingClientRect(), o = YD.phone.phone && root.innerHeight > root.innerWidth ? p(r.right, r.top) : p(r.left, r.top), q = p(e.clientX, e.clientY); return [q[0] - o[0], q[1] - o[1]]; }
  const world = (q) => [q[0] / lay + X, q[1] / lay + Y], zoom = () => (cv.clientHeight + 70) / 720, pp = (e) => local(e).map((v) => v / zoom()); // 조이패드 판은 던전에서와 같은 크기로 보인다
  function tap(q) {
    const [x, y] = world(q), f = [...folk.values()].filter((o) => o.at === at && Math.abs(o.x - x) < 21 && y < o.y + 6 && y > o.y - T * (o.sit ? 0.8 : 1)).sort((a, b) => b.y - a.y)[0]; trip = null;
    if (f && !(YD.tutor && YD.tutor.on)) { if (hyp(f.x - me.x, f.y - me.y) > 130) me.path = route(at, [me.x, me.y], [f.x + (me.x < f.x ? -46 : 46), f.y + 4]); return speak(f); } hush();
    if (D.isle) { const r = graves().find(({ p }) => Math.abs(p[0] - x) < 17 && y < p[1] + 6 && y > p[1] - 80); if (r) return YD.ui.toast(`${r.a.name} · ${r.a.role}. 「${r.a.at}」에서 돌아오지 못했다`); }
    const b = keys(house).map((id) => house[id]).filter((h) => h.k === at && (h.hit ? x > h.hit[0] && x < h.hit[2] && y > h.hit[1] && y < h.hit[3] : Math.abs(x - h.x) < h.w * 0.44 && y < h.y + 6 && y > h.y - h.h * 0.96)).sort((a, h) => h.y - a.y)[0]; if (b) { const e = plates[b.id]; if (e) e.click(); return; }
    const k = keys(D.exits).find((e) => hyp(x - D.exits[e].at[0], y - D.exits[e].at[1]) < 80); me.path = route(at, [me.x, me.y], k ? D.exits[k].at : [x, y]);
  }
  cv.addEventListener('pointerdown', (e) => { if (busy || stuck()) return; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 마우스가 없는 시험 */ } if (YD.pad.on) { padBox.style.transform = `scale(${zoom()})`; YD.pad.down(e.pointerId, pp(e), padBox); return; } hold = { q: local(e), t, n: 0 }; });
  cv.addEventListener('pointermove', (e) => { if (YD.pad.held) YD.pad.move(e.pointerId, pp(e), padBox); if (hold) hold.q = local(e); });
  cv.addEventListener('pointerup', (e) => { if (YD.pad.held) { if (YD.pad.up(e.pointerId) && !busy) tap(local(e)); return; } if (!hold) return; const h = hold; hold = null; if (t - h.t < 0.28) tap(h.q); else me.path = []; });
  cv.addEventListener('pointercancel', () => { if (YD.pad.held) YD.pad.drop(); if (hold) me.path = []; hold = null; }); cv.addEventListener('contextmenu', (e) => e.preventDefault()); root.addEventListener('blur', () => { hold = null; held.clear(); arrows(); });
  // 키보드: 방향키나 WASD로 뛰고, Shift를 같이 누르면 걷는다. Enter나 Space는 앞에 있는 집으로 들어간다
  const KEY = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }, held = new Set(); let slow = false;
  function arrows() { let x = 0, y = 0; held.forEach((k) => { x += KEY[k][0]; y += KEY[k][1]; }); const l = hyp(x, y); YD.pad.key(l && raf ? [x / l, y / l, slow ? 0.5 : 1] : null); }
  const typing = (e) => e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey;
  document.addEventListener('keydown', (e) => {
    if (!raf || !cv.isConnected || busy || stuck() || typing(e)) return; if (KEY[e.code]) { e.preventDefault(); slow = e.shiftKey; if (!held.has(e.code)) { held.add(e.code); hush(); } return arrows(); } if (e.key === 'Shift') { slow = true; return arrows(); }
    if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { const b = doorway(); if (b && open(b.id) && (!YD.tutor.on || YD.tutor.house === b.id)) { e.preventDefault(); dim(() => enter(b.id)); } }
  });
  document.addEventListener('keyup', (e) => { if (e.key === 'Shift') { slow = false; arrows(); } if (held.delete(e.code)) arrows(); });
  box.addEventListener('click', (e) => { const d = e.target.closest('[data-vt]'); if (d && d.dataset.vt === 'map') { YD.sound.play('click'); hush(); atlas(); } else if (d && d.dataset.vt === 'exit') { YD.sound.play('click'); trip = null; me.path = route(at, [me.x, me.y], D.exits[d.dataset.e].at); } });
  // ---------- 돌리기 ----------
  const doorway = () => keys(house).map((id) => house[id]).find((h) => h.k === at && Math.abs(me.x - h.door[0]) < 36 && Math.abs(me.y - h.door[1]) < 30);
  function move(dt) {
    const P = YD.pad, far = me.path.reduce((a, p, i) => a + hyp(p[0] - (i ? me.path[i - 1][0] : me.x), p[1] - (i ? me.path[i - 1][1] : me.y)), 0); if (me.still) me.run = false; if (trip || far > 230) me.run = true; else if (!hold && far < 46) me.run = false; me.cool = Math.max(0, (me.cool || 0) - dt); let v = me.run ? RUN : WALK;
    if (P.push) { const G = grid(at), o = P.step([me.x, me.y], (x, y) => G.ok[cell(G, x, y)], 14); trip = null; me.path = o ? [o.to] : []; me.run = P.run; me.pad = 1; v = me.run ? RUN : 60 + 70 * P.push[2]; } else if (me.pad) { me.pad = 0; me.path = []; } else if (hold && t - hold.t > 0.28 && (hold.n -= dt) < 0) { hold.n = 0.18; trip = null; me.path = route(at, [me.x, me.y], world(hold.q)); }
    const had = me.path.length; step(me, dt, v); if (had && !me.path.length && trip) return arrive(); if (trip) { if (trip.exit && t > trip.cut) cross(trip.exit); return; }
    for (const e of keys(D.exits)) { const E = D.exits[e].at, v1 = INTO[e], d = hyp((me.x - E[0]) * (v1[0] ? 1 : 0.6), (me.y - E[1]) * (v1[0] ? 0.6 : 1)); if (d < 34 && !me.cool && !me.still) { P.drop(); return cross(e); } }
    // 문으로 걸어 들어가기: 문 앞에서 집 쪽으로 밀면 들어간다. 방금 나온 집은 한 번 떨어졌다가 와야 한다
    const b = doorway(); if (me.shut && (!b || b.id !== me.shut)) me.shut = null; const aim = YD.tutor && YD.tutor.house;
    if (b && !me.shut && P.push && open(b.id) && (b.id === 'board' ? P.push[0] > 0.5 : P.push[1] < -0.5) && (!YD.tutor.on || aim === b.id)) { P.drop(); dim(() => enter(b.id)); }
  }
  function fit() { const h = cv.clientHeight, w = cv.clientWidth; if (!h) return false; const r = cv.getBoundingClientRect(), k = Math.max(r.width, r.height) / Math.max(w, h), q = Math.min(2, root.devicePixelRatio || 1) * k, cw = Math.round(w * q), ch = Math.round(h * q); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } lay = h / VIEW; S = ch / VIEW; W = cw / S; H = VIEW; if (Math.abs(S - sized) > sized * 0.08) { sized = S; bank.clear(); } return true; }
  function frame(now) {
    if (!cv.isConnected || !c) { raf = 0; held.clear(); arrows(); hush(); hold = null; if (YD.pad.held) YD.pad.drop(); return; } raf = requestAnimationFrame(frame); const idle = me.still && !busy && !fade && !hold && !YD.pad.held; if (document.hidden || (YD.fight && YD.fight.on) || now - last < (idle ? 30 : 12)) return; // 싸우는 동안은 뒤에서 돌지 않는다
    const dt = Math.min(0.06, (now - last) / 1000), t0 = performance.now(); last = now; t += dt; if (!fit()) return;
    if (then) { fade = Math.min(1, fade + dt * 5.5); if (fade >= 1) { const f = then; then = null; busy = false; f(); if (!cv.isConnected) { veil.style.opacity = 1; return; } } } else if (fade) fade = art('g_' + at) ? Math.max(0, fade - dt * 4) : 1;
    const o = String(Math.round(fade * 50) / 50); if (veil.style.opacity !== o) veil.style.opacity = o;
    if (!stuck()) { if (!busy) move(dt); folk.forEach((f) => live(f, dt)); } else { hold = null; if (drop && t < drop.t) drop.t = t + 0.7; if (held.size) { held.clear(); arrows(); } if (YD.pad.held) YD.pad.drop(); me.still = true; }
    const top = 40, want = [W > D.w ? D.w / 2 : Math.max(W / 2, Math.min(D.w - W / 2, me.x)), Math.max(H / 2 - top, Math.min(D.h - H / 2, me.y - H * 0.12))]; if (!cam) cam = want.slice(); const e = 1 - Math.exp(-dt * 5); cam[0] += (want[0] - cam[0]) * e; cam[1] += (want[1] - cam[1]) * e; X = cam[0] - W / 2; Y = cam[1] - H / 2;
    draw(dt); hang(); if (said && ((said.t -= dt) < 0 || !folk.has(said.f.h.uid) || said.f.at !== at)) hush(); if ((mapT -= dt) < 0) { mapT = 0.25; chart(); } cost = cost * 0.95 + (performance.now() - t0) * 0.05;
  }
  // 마을을 그릴 때마다 home-ui가 부른다. from: 방금 나온 집
  function wake(camp, slot, from) {
    const other = !c || c !== camp; if (!c || c.seed !== camp.seed) { folk.clear(); trips = -1; me.h = null; } c = camp; slot.replaceWith(box); hush(); trip = busy ? trip : null; if (other) { then = null; busy = false; trip = null; }
    cast(); const back = trips >= 0 && c.trips > trips, n = gone().length; if (from || other || back) { seat(from || 'gate'); fade = 1; if (!from && !back) { const p = snap('plaza', [850, 1112]); me.x = p[0]; me.y = p[1]; me.shut = null; } } label();
    if (c.hill === undefined || c.hill > n) c.hill = n; if (n > c.hill) { drop = { i: c.hill, t: t + 1.1, hit: {} }; c.hill = n; } trips = c.trips;
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  const api = (YD.vill = { wake, go, tap, speak, house, route, grid, snap, sky: -1, get going() { return !!trip || busy || !me.still; }, get cost() { return cost; }, get walking() { return !me.still && cv.isConnected; }, get fast() { return !!me.run; },
    screen(x, y) { const r = cv.getBoundingClientRect(), k = r.width / W; return [r.left + (x - X) * k, r.top + (y - Y) * k]; }, // 시험 도구: 눕히지 않은 화면에서만 맞다
    get state() { return { at, x: Math.round(me.x), y: Math.round(me.y), trip: trip && trip.id, busy, fade, path: me.path.length, run: me.run, k: me.k }; }, get folk() { return [...folk.values()].map((f) => ({ k: f.k, name: f.name, at: f.at, x: Math.round(f.x), y: Math.round(f.y), sit: !!f.sit, hire: !!f.hire })); } });
})(window);
