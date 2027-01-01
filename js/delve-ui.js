// 위에서 보며 걷는 던전의 화면: 바닥을 누르면 걷고, 등불이 닿는 곳만 보인다. 규칙은 delve.js에 맡긴다.
// 그림은 세로 600짜리 화면으로 그리고, 단추와 말풍선은 rope-ui.js의 1280×720 무대(#rp) 위에 얹는다.
(function (root) {
  const YD = root.YD, D = YD.data, V = YD.delve, R = YD.run, UI = YD.ui, S = YD.sound, Lab = YD.lab;
  const box = document.getElementById('rope'), st = document.getElementById('rp'), cv = document.createElement('canvas'), g = cv.getContext('2d'), ink = document.createElement('canvas'), ix = ink.getContext('2d');
  cv.id = 'dv'; cv.hidden = true; box.insertBefore(cv, box.firstChild);
  const TALL = 146, GAP = 64, SPEED = 185, Q = 5, ORDER = [0, 1, 2, 1], REACH = 92, SENSE = 165, HEAR = 150, SEE = 235, UP = 1.2; // UP: 그림 1이 무대에서 차지하는 크기
  let run = null, on = false, VW = 1066, VH = 600, X0 = 0, Y0 = 0, k0 = 1, scale = 1, trail = [], path = [], face = {}, seen = {}, cam = [0, 0], fade = 0, next = null, held = null, prey = null, moving = false, born = null, brave = false, goal = null, rip = [], eyes = [], noise = {}, beat = {}, hurt = 0, busy = false, last = 0, told = {}, sayT = 0, talker = null, near = [], orbKey = '', orbAt = {}, shown = 100, lit = -1, raf = 0, pos = [0, 0], tok = 0, since = 0;
  const pics = new Map();
  function pic(src) { let m = pics.get(src); if (!m) { m = new Image(); m.onload = () => { m.ok = true; }; m.src = src; pics.set(src, m); } return m.ok ? m : null; }
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; st.append(e); return e; }, $ = (s) => st.querySelector(s);
  const wait = (n) => new Promise((r) => setTimeout(r, n)), rnd = Math.random;
  function fit() {
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
    k0 = Math.min(W / 1280, H / 720); X0 = (W / k0 - 1280) / 2; Y0 = (H / k0 - 720) / 2; VW = W / k0 / UP; VH = H / k0 / UP;
    const d = Math.min(2, root.devicePixelRatio || 1) * ((YD.phone && YD.phone.phone && Math.min(innerWidth, innerHeight) / H) || 1); scale = (H * Math.max(0.6, d)) / VH; cv.width = Math.round(VW * scale); cv.height = Math.round(VH * scale); ink.width = Math.ceil(VW / Q); ink.height = Math.ceil(VH / Q);
  }
  new ResizeObserver(() => { if (on) fit(); }).observe(box);
  const sx = (x) => (x - cam[0] + VW / 2) * UP - X0, sy = (y) => (y - cam[1] + VH / 2) * UP - Y0; // 그림 속 자리 → 무대 자리
  const room = () => V.here(run), form = () => V.form(run), dead = (s) => V.done(run, s), radius = () => 160 + 2.2 * run.light;

  // ---------- 사람 ----------
  const crew = () => run.party.flatMap((h) => { const n = Lab.skinOf(run, h), l = [{ id: h.uid, k: h.key + (n ? '_' + n : ''), h }]; if (h.key === 'h_hound') l.push({ id: h.uid + 'dog', k: 'dog', dog: 1, h }); return l; }).map((w, i) => { w.i = i; return w; });
  const look = (id) => (face[id] = face[id] || { x: 1, y: 1, p: null, d: 0, still: 9, ax: 0, ay: 0, off: 0 }); let pace = 0;
  // 앞사람 발자취에서 n만큼 뒤
  function at(n) { let q = pos, l = 0; for (let i = trail.length - 1; i >= 0; i--) { const p = trail[i], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l + d >= n) { const k = (n - l) / (d || 1); return [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k]; } l += d; q = p; } return q; }
  // 지금 자리에 일행을 세운다. 뒷사람은 들어온 쪽에 모여 있다가 따라온다
  function place() {
    const f = form(), ok = V.ground(run, run.delve.at), m = f.floor.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]).map((v) => v / f.floor.length), c = V.near(ok, ...m); pos = V.near(ok, ...run.delve.pos);
    const d = Math.hypot(pos[0] - c[0], pos[1] - c[1]) || 1, ux = (pos[0] - c[0]) / d, uy = (pos[1] - c[1]) / d; trail = [];
    for (let i = 70; i > 0; i--) { const q = [pos[0] + ux * i * 3.1, pos[1] + uy * i * 3.1]; trail.push(V.okAt(ok, ...q) ? q : V.near(ok, ...q)); } trail.push(pos.slice());
    face = {}; crew().forEach((w) => Object.assign(look(w.id), { x: ux > 0 ? -1 : 1, y: uy > 0 ? -1 : 1 }));
    cam = [pos[0], pos[1] - 50]; path = []; goal = null; held = null; rip = []; eyes = []; noise = {}; brave = false; born = pos.slice(); near = []; orbKey = ''; const o = $('#dvorbs'); if (o) o.innerHTML = ''; hush();
    room().ex.forEach((e) => { if (e) pic(`assets/topv/${run.delve.rooms[e.to].k}.webp`); }); // 옆방 그림을 미리 받아 둔다
  }
  // 밝힌 자리의 기억. 발자국을 따라 다시 만들 수 있다
  function memory(i) {
    if (seen[i]) return seen[i]; const c = (seen[i] = document.createElement('canvas')); c.width = 192; c.height = 128; run.delve.rooms[i].trod.forEach((p) => stamp(c, p[0], p[1] - 46, 250)); return c;
  }
  function stamp(c, x, y, r) { const z = c.getContext('2d'), q = z.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, '#fff'); q.addColorStop(0.7, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); z.save(); z.scale(1 / 8, 1 / 8); z.translate(x, y); z.scale(r, r * 0.78); z.fillStyle = q; z.fillRect(-1, -1, 2, 2); z.restore(); }

  // ---------- 동료의 말 ----------
  const SAY = {
    two: { rogue: '길이 갈리네? 난 아무 데나 좋아~', knight: '길이 갈라지는군. 흩어지지 말고 한쪽씩 본다.', priest: '길이 여럿이네요… 초가 남아 있을 때 둘러봐요.', brawler: '길이 많네! 아무 데나 가 보자.', lamp: '길이 갈려요… 어느 쪽부터 비출까요?', musa: '길이 갈렸다. 바람이 부는 쪽부터 보지.', '': '길이 갈리네. 어느 쪽부터 볼까?' },
    water: { archer: '저, 저기… 물속에 뭐가 있는 것 같은데. 첨벙대지 말자, 응?', gate: '물가로 돌아가자. 첨벙대면 다 깨우겠어.', sew: '물은 되도록 피해요. 소리가 크게 나요.', '': '물이네. 첨벙거리면 누가 깰지도 몰라.' },
    trap: { rogue: '잠깐, 저 돌만 튀어나왔네? 밟지 마~', knight: '멈춰. 저 돌은 밟지 마라.', priest: '잠깐만요, 저 돌… 이상해요.', hook: '잠깐! 저 돌 밑에 뭐 있어.', musa: '…멈춰. 저 돌, 소리가 비어 있어.', '': '잠깐, 저 돌 조심해. 혼자만 튀어나와 있어.' },
    low: { priest: '초가 얼마 안 남았어요… 서둘러요.', lamp: '불이… 불이 자꾸 작아져요.', archer: '어, 어두워지는데? 우리 나갈 수 있는 거 맞지?', knight: '초가 짧아졌다. 기름을 아끼지 마.', '': '초가 얼마 안 남았어. 서두르자.' },
    foe: { priest: '쉿… 자고 있어요.', lamp: '자, 자고 있어요… 조용히….', sew: '쉿. 깨우지 마요.', brawler: '자고 있네. …지금 칠까?', knight: '자고 있군. 먼저 치려면 지금이야.', '': '쉿. …자고 있어.' },
    guard: { rogue: '누가 왔다 갔다 하네. 등 돌릴 때 가자~', knight: '지키는 놈들이 있다. 등을 보일 때 친다.', archer: '저, 저쪽 안 보고 있을 때 지나가면 안 될까…?', '': '누가 서성거려. 등 돌릴 때를 노리자.' },
    gate: { priest: '길을 막고 있어요… 비켜 갈 틈이 없네요.', lamp: '저, 저길 지나가야 해요…?', sew: '비켜 줄 생각은 없어 보이네요.', brawler: '드디어 제대로 된 상대네!', '': '…길을 막고 있네. 비켜 갈 틈도 없어 보여.' },
    rest: { sew: '불 자리가 남아 있네요. 좀 쉬었다 가요.', brawler: '오, 모닥불! 앉자, 앉자.', '': '불 피우던 자리야. 좀 쉬었다 갈까?' },
  };
  const hush = () => { const o = document.getElementById('rptalk'); if (o) o.remove(); sayT = 0; talker = null; };
  function say(k, once) {
    const id = once || k; if (told[id]) return; told[id] = 1; const t = SAY[k], own = run.party.filter((h) => t[h.key]), h = own.length ? own[Math.floor(rnd() * own.length)] : run.party[Math.floor(rnd() * run.party.length)]; if (!h) return;
    hush(); el(`<div id="rptalk"><span>${YD.art.head(h)}</span><p>${t[h.key] || t['']}</p></div>`); talker = h.uid; sayT = 3.8;
  }

  // ---------- 누를 수 있는 것 ----------
  const WAY = { L: 'door', R: 'door', stair: 'down', down: 'down', up: 'up' }, WORD = { door: '들어간다', down: '내려간다', up: '올라간다' };
  const icon = (s) => (s.kind === 'trap' ? 'icons/jaw.webp' : s.kind === 'battle' || s.kind === 'goal' ? 'icons/slash.webp' : s.kind === 'rest' ? 'icons/campfire.webp' : s.kind === 'event' ? 'icons/go_look.webp' : s.look === 'chest' ? 'icons/go_chest.webp' : s.look === 'glint' ? 'icons/go_glint.webp' : V.ref(run, s).id === 'oil' ? 'icons/oil.webp' : 'icons/go_crate.webp');
  const verb = (s) => ({ trap: '함정을 푼다', battle: '먼저 친다', goal: '맞서 싸운다', rest: '쉬어 간다', event: '살펴본다' }[s.kind] || '뒤져 본다');
  const where = (s) => (beat[s.r + '/' + s.c] && beat[s.r + '/' + s.c].p) || s.at;
  function things() {
    const m = room(), f = form(), l = [];
    m.ex.forEach((e, j) => { if (e) l.push({ id: 'x' + j, door: j, at: f.ex[j].at, go: f.ex[j].go, ic: `icons/go_${WAY[f.ex[j].as]}.webp`, word: WORD[WAY[f.ex[j].as]], r: REACH }); });
    m.spots.forEach((s) => { if (dead(s) || (s.kind === 'trap' && !s.told)) return; const foe = s.kind === 'battle' || s.kind === 'goal', p = foe ? where(s) : s.at; l.push({ id: s.r + '/' + s.c, s, at: p, go: foe ? p : s.go, ic: icon(s), word: verb(s), r: s.kind === 'goal' ? 210 : foe || s.kind === 'trap' ? 150 : REACH, bad: foe || s.kind === 'trap', who: s.kind === 'trap' ? Lab.trapHand(run) : null }); });
    return l;
  }
  function close() {
    if (!free()) return []; if (born) { if (Math.hypot(pos[0] - born[0], pos[1] - born[1]) < 70) return things().filter((t) => t.s && t.s.kind !== 'battle' && gap(t) < t.r).slice(0, 4); born = null; }
    return things().map((t) => [gap(t), t]).filter((q) => q[0] < q[1].r).sort((a, b) => a[0] - b[0]).slice(0, 4).map((q) => q[1]);
  }
  const gap = (t) => Math.hypot(pos[0] - t.go[0], (pos[1] - t.go[1]) * 1.2);
  const modal = () => !document.getElementById('modal').hidden, free = () => on && run && run.phase === 'room' && !busy && !next && fade >= 0.5 && !modal();
  const stop = () => { path = []; held = null; goal = null; run.delve.pos = pos.map(Math.round); };
  function use(t) {
    if (!free()) return; stop();
    if (t.door !== undefined) { next = t.door; S.play('door'); return; }
    const s = t.s, c = V.ref(run, s);
    if (s.kind === 'battle') { const n = noise[t.id] || 0; if (!s.walk && run.rng.chance(n * 100)) return wake(s); V.fight(run, s, 'foe'); return open(); } // 뒤척일수록 먼저 치기 어렵다
    const notes = V.touch(run, s); if (!notes) return;
    if (run.phase !== 'room') return open();
    S.play(c.id === 'oil' ? 'light' : 'loot'); UI.keep(); UI.refresh(); UI.toast(notes.join(' · '));
  }
  function open() { UI.keep(); UI.enter(); UI.refresh(); }
  // 들켰다. 놀란 다음 싸움이 열린다
  async function startle(begin) {
    const my = ++tok; busy = true; stop(); hush(); hurt = 1; S.play('light_lost'); await wait(260); S.play('ambush'); await wait(480); if (my !== tok || !on) { busy = false; return; } busy = false; begin(); open();
  }
  const wake = (s) => startle(() => V.fight(run, s, null));

  // ---------- 누르기 ----------
  function world(e) { const r = YD.phone && YD.phone.point ? YD.phone.point(e.clientX, e.clientY) : [e.clientX, e.clientY], a = cv.getBoundingClientRect(), o = YD.phone && YD.phone.point ? YD.phone.point(a.left, a.top) : [a.left, a.top], turned = YD.phone && YD.phone.phone && innerHeight > innerWidth, y = turned ? 0 : o[1], x = turned ? 0 : o[0]; return [(r[0] - x) / k0 / UP + cam[0] - VW / 2, (r[1] - y) / k0 / UP + cam[1] - VH / 2]; }
  function aim(w, tap) {
    let to = w; if (tap) { brave = false; let b = null; things().forEach((t) => { const d = Math.min(Math.hypot(w[0] - t.at[0], w[1] - t.at[1] + (t.bad ? 40 : 0)) / 95, Math.hypot(w[0] - t.go[0], w[1] - t.go[1]) / 46); if (d < 1 && (!b || d < b[0])) b = [d, t]; }); if (b) { to = b[1].go; born = null; if (b[1].s && b[1].s.kind === 'trap') { const q = V.near(V.ground(run, run.delve.at, true), ...to); if (q) to = q; if (gap(b[1]) < 80) { brave = true; to = b[1].go; } } } }
    prey = null; if (tap) { const t = things().find((x) => x.go === to && x.s && (x.s.kind === 'battle' || x.s.kind === 'goal')); prey = t ? t.id : null; }
    path = V.route(run, pos, to); goal = path.length ? path[path.length - 1].slice() : null;
  }
  cv.addEventListener('pointerdown', (e) => { if (!free()) return; YD.ropeUI.calm(); held = { e, t: 0 }; aim(world(e), true); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 마우스가 없는 시험 */ } });
  cv.addEventListener('pointermove', (e) => { if (held) held.e = e; });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, () => { held = null; });
  root.addEventListener('blur', () => { held = null; }); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => { if (on && (e.key === ' ' || e.key === 'Enter') && !e.target.closest('button, input') && free() && close()[0]) { e.preventDefault(); use(close()[0]); } });
  st.addEventListener('click', (e) => { const t = e.target.closest('[data-dv]'); if (!t || !on) return; if (t.dataset.dv === 'map') return map(); const o = near.find((x) => x.id === t.dataset.dv); if (o) use(o); });
  document.addEventListener('click', (e) => { if (on && e.target.closest('[data-dvshut]')) UI.closeModal(); });

  // ---------- 지도: 다녀온 방을 그림 그대로 이어 놓는다 ----------
  function map() {
    if (!free()) return; S.play('click'); stop(); const d = run.delve, far = V.steps(d.rooms, 0), cols = [], spot = {};
    const know = d.rooms.map((m, i) => m.seen || m.ex.some((e) => e && d.rooms[e.to].seen)); d.rooms.forEach((m, i) => { if (know[i]) (cols[far[i]] = cols[far[i]] || []).push(i); });
    const n = cols.length, W = 176, H = 117, high = Math.max(...cols.map((c) => c.length)), TW = n * (W + 34) - 34, TH = high * (H + 26) - 26; cols.forEach((c, x) => c.forEach((i, y) => { spot[i] = [x * (W + 34), (TH - c.length * (H + 26) + 26) / 2 + y * (H + 26)]; }));
    const lines = d.rooms.flatMap((m, i) => (know[i] && m.seen ? m.ex.filter((e) => e && know[e.to] && (e.to > i || !d.rooms[e.to].seen)).map((e) => `<line x1="${spot[i][0] + W / 2}" y1="${spot[i][1] + H / 2}" x2="${spot[e.to][0] + W / 2}" y2="${spot[e.to][1] + H / 2}"/>`) : [])).join('');
    const lead = run.party[0], cells = d.rooms.map((m, i) => { if (!know[i]) return ''; const more = m.seen ? m.spots.filter((s) => s.saw && !dead(s)).length : 0; return `<div class="${i === d.at ? 'now' : ''} ${m.seen ? '' : 'dark'}" style="left:${spot[i][0]}px;top:${spot[i][1]}px">${m.seen ? `<i style="background-image:url(assets/topv/${m.k}.webp);${m.flip ? 'transform:scaleX(-1)' : ''}"></i>` : '<b>?</b>'}${more ? `<u>${'◆'.repeat(Math.min(5, more))}</u>` : ''}${i === d.at ? `<span>${YD.art.head(lead)}</span>` : ''}</div>`; }).join('');
    UI.modal(`<div class="dv-map"><h2>지도</h2><div style="width:${TW}px;height:${TH}px"><svg width="${TW}" height="${TH}">${lines}</svg>${cells}</div><p><em>◆</em> 아직 손대지 않은 것</p><div class="row"><button type="button" class="main" data-dvshut>닫기</button></div></div>`, 'wide');
  }

  // ---------- 움직임 ----------
  function tick(dt) {
    since += dt; if (sayT > 0 && (sayT -= dt) <= 0) hush(); hurt = Math.max(0, hurt - dt * 1.5);
    const m0 = room(), ready = pic(`assets/topv/${m0.k}.webp`) && (since > 5 || crew().every((w) => pic(`assets/walk/${w.k}.webp`)));
    if (next !== null) { fade -= dt * 2.6; if (fade <= 0) { const j = next; next = null; fade = 0; arrive(j); if (!on) return; } } else if (fade < 1 && ready) fade = Math.min(1, fade + dt * 1.7);
    const was = moving; moving = false; const m = room(), f = form(), d = run.delve;
    if (free()) {
      if (held && (held.t += dt) > 0.22) { held.t = 0.12; aim(world(held.e), false); }
      let far = 0; for (let i = 0, a = pos; i < path.length && far < 70; a = path[i++]) far += Math.hypot(path[i][0] - a[0], path[i][1] - a[1]);
      pace = path.length ? Math.min(pace + dt * 4, 1, 0.45 + far / 110) : 0; // 천천히 떼고 천천히 선다
      let go = SPEED * Math.max(0.3, pace) * dt; const b = pos.slice();
      while (go > 0 && path.length) { const t = path[0], dx = t[0] - pos[0], dy = t[1] - pos[1], l = Math.hypot(dx, dy * 1.18); if (l <= go) { pos = t.slice(); path.shift(); go -= l; } else { pos = [pos[0] + (dx * go) / l, pos[1] + (dy * go) / l]; go = 0; } moving = true; }
      const gone = Math.hypot(pos[0] - b[0], (pos[1] - b[1]) * 1.18);
      if (gone > 0) {
        const e = trail[trail.length - 1]; if (Math.hypot(e[0] - pos[0], e[1] - pos[1]) > 5) trail.push(pos.slice()); if (trail.length > 300) trail.shift();
        const T = m.trod, z = T[T.length - 1]; if (!z || Math.hypot(z[0] - pos[0], z[1] - pos[1]) > 25) { const a = Math.atan2(pos[1] - b[1], pos[0] - b[0]), s = T.length % 2 ? 1 : -1, wet = f.water && V.inside(f.water, ...pos) ? 1 : 0; T.push([Math.round(pos[0] - Math.sin(a) * 8 * s), Math.round(pos[1] + Math.cos(a) * 6 * s), Math.round(a * 100) / 100, wet]); if (wet) rip.push([pos[0], pos[1], 0]); if (T.length > 200) T.shift(); }
        const s0 = run.party.reduce((n, h) => n + h.stress, 0), a = V.step(run, gone); if (run.party.reduce((n, h) => n + h.stress, 0) !== s0) { YD.ropeUI.crewBar(); S.play('stress'); }
        if (Math.round(run.light) !== lit) { lit = Math.round(run.light); UI.light(); }
        if (a === 'ambush') return startle(() => V.ambush(run));
      }
      if (prey && path.length) { const t = things().find((x) => x.id === prey); if (!t || gap(t) < 128) { stop(); prey = null; } } // 괴물 앞에서는 한 걸음 남기고 선다
      if (was && !moving) { d.pos = pos.map(Math.round); UI.keep(); }
      m.spots.forEach((s) => sense(s, dt, f)); if (!on || busy) return;
      if (d.rooms.length && since > 2.2) { if (d.at === 0 && m.ex.filter(Boolean).length > 1) say('two'); if (run.light < 26) say('low'); else told.low = 0; if (f.water && !told.foe) say('water'); }
    }
    shown += (radius() - shown) * Math.min(1, dt * 3); rip = rip.filter((q) => (q[2] += dt) < 1.3);
    crew().forEach((w, i) => { const c = look(w.id), lag = (moving ? i * 5 + 5 * Math.sin(c.d / 70 + i * 2.1) * Math.min(1, i) : 0) - c.off; c.off += Math.max(-46 * dt, Math.min(46 * dt, lag)); const p = at(i * GAP + c.off); if (c.p) { /* 뒷사람은 조금 늦게 떼고 간격도 저마다 달라진다 */ const dx = p[0] - c.p[0], dy = p[1] - c.p[1], l = Math.hypot(dx, dy); c.d += l; c.still = l > 0.25 ? 0 : c.still + dt; c.ax = c.ax * 0.8 + dx * 0.2; c.ay = c.ay * 0.8 + dy * 0.2; if (Math.abs(c.ax) > 0.25) c.x = c.ax < 0 ? -1 : 1; if (Math.abs(c.ay) > 0.22) c.y = c.ay < 0 ? -1 : 1; } c.p = p; });
    const k = Math.min(1, dt * 3.2); cam[0] += (pos[0] - cam[0]) * k; cam[1] += (pos[1] - 50 - cam[1]) * k;
    if (moving || fade < 1) { const L = light(); stamp(memory(d.at), L[0], L[1], shown); }
    if (run.light < 26 && eyes.length < (28 - run.light) / 6 && rnd() < dt * 0.9) eyes.push({ a: rnd() * 6.28, t: 0, l: 2 + rnd() * 2 }); eyes = eyes.filter((e) => (e.t += dt) < e.l);
    if (moving !== was) S.sync && S.sync(); orbs();
  }
  // 함정을 알아채고, 잠든 것이 뒤척이고, 서성이는 것이 우리를 본다
  function sense(s, dt, f) {
    if (busy || !on || dead(s)) return; const id = s.r + '/' + s.c, p = where(s), d = Math.hypot(pos[0] - p[0], (pos[1] - p[1]) * 1.25);
    if (!s.saw && Math.hypot(s.at[0] - light()[0], (s.at[1] - light()[1]) * 1.28) < shown * 0.9 && (s.kind !== 'trap' || s.told)) s.saw = 1;
    if (s.kind === 'trap') {
      if (d < 175 && s.told === undefined && V.spy(run, s)) { stop(); S.play('cue'); say('trap', 'trap' + id); }
      if (d < (s.told ? 54 : 46) && !(s.told && !brave)) { stop(); hurt = 1; S.play('trap'); V.touch(run, s, true); return open(); }
      if (s.told && !brave && d < 62 && path.length && Math.hypot(path[0][0] - p[0], path[0][1] - p[1]) < d) stop();
    } else if (s.kind === 'battle') {
      if (s.walk) { // 두 자리 사이를 오가며 지킨다. 보는 쪽으로 멀리 본다
        const b = (beat[id] = beat[id] || { p: s.at.slice(), to: 1, x: 1, rest: 0.6, d: 0 }), t = b.to ? s.walk : s.at, dx = t[0] - b.p[0], dy = t[1] - b.p[1], l = Math.hypot(dx, dy);
        if (b.rest > 0) b.rest -= dt; else if (l < 3) { b.to = b.to ? 0 : 1; b.rest = 1.1; } else { b.x = dx < 0 ? -1 : 1; b.p = [b.p[0] + (dx / l) * 46 * dt, b.p[1] + (dy / l) * 46 * dt]; b.d += 46 * dt; }
        if (d < 430) say('guard'); const front = (pos[0] - b.p[0]) * b.x > 0; if (since > 1.2 && d < (front ? SEE : 74)) return wake(s);
      } else {
        const wet = f.water && V.inside(f.water, ...pos), up = moving ? (d < 78 ? 9 : d < HEAR ? 0.55 : wet ? 0.5 * Math.max(0, 1 - d / 700) : 0) : -0.16; if (d < 380) say('foe'); noise[id] = Math.max(0, (noise[id] || 0) + up * dt); if (noise[id] >= 1) return wake(s);
      }
    } else if (d < 360) { if (s.kind === 'goal') say('gate'); if (s.kind === 'rest') say('rest'); }
  }
  function arrive(j) {
    const r = V.go(run, j); since = 0; S.play('enter'); place(); UI.keep(); if (r === 'fight') return open(); UI.refresh(); if (r === 'new') YD.exploreUI.news(run);
  }
  const light = () => { const w = crew()[1], p = (w && face[w.id] && face[w.id].p) || pos; return [(p[0] + pos[0]) / 2, (p[1] + pos[1]) / 2 - 46]; };
  // 몸 옆의 동그란 아이콘. 동료가 서 있는 자리는 비켜서 놓는다
  function orbs() {
    const o = $('#dvorbs') || el('<div id="dvorbs"></div>'); near = fade >= 1 ? close() : []; const key = run.delve.at + near.map((t) => t.id).join();
    if (key !== orbKey) { const had = orbKey; orbKey = key; o.innerHTML = near.map((t) => `<button type="button" class="dv-orb ${t.bad ? 'bad' : ''} ${had.includes(t.id) ? 'old' : ''}" data-dv="${t.id}" aria-label="${t.word}"><img src="assets/${t.ic}" alt="">${t.who ? `<span>${YD.art.head(t.who)}</span>` : ''}</button>`).join(''); if (near.length && !had.endsWith(near[near.length - 1].id)) S.play('click'); }
    const cx = sx(pos[0]), cy = sy(pos[1] - 62), used = [], folk = crew().map((w, i) => (face[w.id] && face[w.id].p) || (i ? null : pos)).filter(Boolean), r = 54, x0 = -X0 + r + 6, x1 = 1280 + X0 - r - 6, y0 = -Y0 + 130, y1 = 720 + Y0 - r - 6;
    near.forEach((t, i) => {
      const b = o.children[i], want = Math.atan2(sy(t.at[1]) - cy, sx(t.at[0]) - cx); let best = null;
      for (let n = 0; n < 16; n++) {
        const a = (n * Math.PI) / 8, x = cx + Math.cos(a) * 122, y = cy + Math.sin(a) * 132; if (x < x0 || x > x1 || y < y0 || y > y1 || (y > y1 - 70 && (x < 300 - X0 || x > 980 + X0))) continue;
        let c = Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want))) * 40 + Math.abs(Math.sin(a)) * 34 - (orbAt[t.id] === n ? 26 : 0);
        for (const q of folk) { const ox = Math.min(x + r, sx(q[0] + 30)) - Math.max(x - r, sx(q[0] - 30)), oy = Math.min(y + r, sy(q[1])) - Math.max(y - r, sy(q[1] - TALL)); if (ox > 0 && oy > 0) c += 60 + (300 * ox * oy) / (4 * r * r); }
        near.forEach((q) => { if (q.bad && q.s.kind !== 'trap' && Math.abs(sx(q.at[0]) - x) < 130 && y > sy(q.at[1] - 130) - 30 && y < sy(q.at[1]) + 40) c += 70; }); // 괴물도 되도록 안 가린다
        for (const q of used) if (Math.hypot(q[0] - x, q[1] - y) < r * 2.1) c += 900;
        if (!best || c < best[0]) best = [c, x, y, n];
      }
      if (!best) best = [0, Math.max(x0, Math.min(x1, cx)), Math.max(y0, Math.min(y1, cy - 130)), 12];
      orbAt[t.id] = best[3]; used.push([best[1], best[2]]); b.style.left = best[1] + 'px'; b.style.top = best[2] + 'px'; b.style.setProperty('--dx', cx - best[1] + 'px');
    });
    const t = document.getElementById('rptalk'); if (t && talker) { const p = (face[talker] && face[talker].p) || pos, y = sy(Math.min(...folk.map((q) => q[1])) - TALL - 12), w = t.offsetWidth / 2 + 8; t.style.left = Math.max(w - X0, Math.min(1280 + X0 - w, sx(p[0]))) + 'px'; t.style.top = Math.max(84 - Y0, y - t.offsetHeight) + 'px'; }
  }

  // ---------- 그리기 ----------
  const flip = (m, f) => { if (!m) return f(); g.save(); g.translate(V.W, 0); g.scale(-1, 1); f(); g.restore(); };
  function person(w) {
    const c = look(w.id), p = c.p || pos, m = pic(`assets/walk/${w.k}.webp`), f = form(), wet = f.water && V.inside(f.water, ...p), step = (w.dog ? 25 : 31) * (0.94 + (w.i % 4) * 0.045), q = c.d / step + w.i * 1.37, rest = c.still > 0.08, n = rest ? 3 : ORDER[Math.floor(q) % 4], up = rest ? 0 : (w.dog ? 1.2 : 2.8) * (0.5 - 0.5 * Math.cos(Math.PI * (q - 0.5))), s = TALL * (w.dog ? 0.66 : 1.02); if (!m) return;
    g.save(); g.translate(p[0], p[1]); g.fillStyle = 'rgba(2,5,5,.5)'; g.beginPath(); g.ellipse(0, -1, 27, 11, 0, 0, 7); g.fill(); g.scale(c.x, 1); if (wet) { g.beginPath(); g.rect(-120, -260, 240, 250); g.clip(); g.translate(0, 10); } g.drawImage(m, n * 300, c.y < 0 ? 300 : 0, 300, 300, -s / 2, -s * 0.966 - up, s, s); g.restore();
    if (wet) { g.strokeStyle = 'rgba(150,205,190,.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(p[0], p[1] - 10, 26, 8, 0, 0, 7); g.stroke(); }
  }
  // 괴물: 전투 그림을 작게. 잠든 것은 어둡게 물들여 둔다
  const dim = new Map(), PACK = [[0, 0], [-64, 20], [60, 26], [-8, -34]];
  function shade(src, dark, w) { const id = src + dark; if (dim.has(id)) return dim.get(id); const m = pic(src); if (!m) return null; const c = document.createElement('canvas'); c.width = w || m.width; c.height = w || m.height; const z = c.getContext('2d'); z.drawImage(m, 0, 0, c.width, c.height); if (dark) { z.globalCompositeOperation = 'source-atop'; z.fillStyle = `rgba(8,14,18,${dark})`; z.fillRect(0, 0, c.width, c.height); } dim.set(id, c); return c; }
  const foe = (k, dark) => shade(`assets/foes/${k}.webp`, dark ? 0.42 : 0, 300);
  const troops = new Map(), troop = (s) => { const id = s.r + '/' + s.c; if (!troops.has(id)) { const e = D.ENCOUNTERS[V.ref(run, s).id]; troops.set(id, e ? Lab.troop(run, e).filter((k) => D.FOES[k]).slice(0, 4) : []); } return troops.get(id); };
  function pack(s, t, list) {
    const id = s.r + '/' + s.c, b = beat[id], at0 = where(s), f = form(), n = Math.min(1, noise[id] || 0), sleep = s.kind === 'battle' && !s.walk, thin = !!s.walk;
    troop(s).forEach((k, i) => {
      const x = at0[0] + PACK[i][0] * (thin ? 0.8 : 1), y = at0[1] + PACK[i][1] * (thin ? 0.35 : 1), big = D.FOES[k].big || D.FOES[k].boss, h = (big ? 250 : 158), m = foe(k, sleep ? 1 : 0), wet = f.water && V.inside(f.water, x, y), to = b ? b.x : pos[0] < x ? -1 : 1, hop = sleep ? Math.sin(t * (1.5 + n * 6) + i) * (1 + n * 2.5) : 0; if (!m) return;
      list.push([y, () => { g.save(); g.translate(x, y); if (!wet) { g.fillStyle = 'rgba(2,5,5,.5)'; g.beginPath(); g.ellipse(0, -2, h * 0.24, h * 0.085, 0, 0, 7); g.fill(); } else { g.beginPath(); g.rect(-200, -320, 400, 312); g.clip(); g.translate(0, 16); } g.scale(to > 0 ? -1 : 1, 1); g.drawImage(m, -h / 2, -h * 0.94 + hop, h, h); g.restore(); if (wet) for (const q0 of [0, 0.5]) { const q = (t * 0.45 + q0 + i * 0.2) % 1; g.strokeStyle = `rgba(150,205,190,${0.4 * (1 - q)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 9, 40 + q * 44, 14 + q * 17, 0, 0, 7); g.stroke(); } }]);
    });
  }
  const sprite = (src, x, y, k, low, dark) => { const m = dark ? shade(src, dark) : pic(src); if (m) g.drawImage(m, x - (m.width * k) / 2, y - m.height * k + (low || 0), m.width * k, m.height * k); };
  function draw(t) {
    const d = run.delve, m = room(), f = form(), img = pic(`assets/topv/${m.k}.webp`), sh = hurt > 0 ? Math.sin(hurt * 40) * 7 * hurt : 0;
    g.setTransform(scale, 0, 0, scale, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH); if (!img) return;
    g.translate(VW / 2 - cam[0] + sh, VH / 2 - cam[1]); flip(m.flip, () => g.drawImage(img, 0, 0, V.W, V.H));
    for (const [x, y, a, wet] of m.trod) { if (wet) continue; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(5,10,10,.45)'; g.beginPath(); g.ellipse(0, 0, 8, 4, 0, 0, 7); g.ellipse(-9, 0, 3.5, 3, 0, 0, 7); g.fill(); g.restore(); }
    const list = [], folk = crew(), L = light(), Z = shown * (1 + Math.sin(t * 9) * 0.008 + Math.sin(t * 3.7) * 0.012);
    m.ex.forEach((e, j) => { if (e) return; const x = f.ex[j]; if (x.as === 'down') { const b = pic('assets/topv/boards.webp'); if (b) g.drawImage(b, x.at[0] - 130, x.at[1] - 122, 260, 226); } else list.push([x.at[1] + 40, () => sprite('assets/topv/rubble.webp', x.at[0] + (x.at[0] < V.W / 2 ? 14 : -14), x.at[1] + 92, 0.92)]); }); // 안 쓰는 문은 막혀 있다
    m.spots.forEach((s) => {
      const off = dead(s);
      if (s.kind === 'battle' || s.kind === 'goal') { if (!off) pack(s, t, list); return; }
      if (s.fix || s.look === 'none') return;
      if (s.look === 'plate') { const p = pic('assets/topv/plate.webp'); if (p) { g.save(); if (off) g.globalAlpha = 0.5; g.drawImage(p, s.at[0] - 52, s.at[1] - 46, 104, 91); g.restore(); } return; }
      const ev = s.look === 'prop' && D.EVENTS[V.ref(run, s).id], src = s.look === 'prop' ? `assets/scene/prop_${(ev && ev.prop) || 'sacks'}.webp` : `assets/topv/${s.look}.webp`; list.push([s.at[1], () => { g.save(); g.fillStyle = 'rgba(2,5,5,.45)'; g.beginPath(); g.ellipse(s.at[0], s.at[1] - 3, 42, 14, 0, 0, 7); g.fill(); const p = pic(src); if (p) { const k = s.look === 'prop' ? 104 / p.height : 1; sprite(src, s.at[0], s.at[1], k, 6, off && s.look !== 'camp' ? 0.5 : 0); } /* 이미 뒤진 것은 어둡게 */ g.restore(); }]);
    });
    for (const [x, y, q] of rip) { g.strokeStyle = `rgba(150,205,190,${0.55 * (1 - q / 1.3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 14 + q * 75, (14 + q * 75) * 0.42, 0, 0, 7); g.stroke(); }
    m.spots.forEach((s) => { if (s.kind !== 'trap' || dead(s) || !s.told) return; g.save(); g.globalAlpha = 0.35 + 0.25 * Math.sin(t * 5); g.strokeStyle = '#ff8a5a'; g.lineWidth = 3; g.beginPath(); g.ellipse(s.at[0], s.at[1], 70, 34, 0, 0, 7); g.stroke(); g.restore(); });
    if (goal && path.length) { g.strokeStyle = 'rgba(255,214,140,.55)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(goal[0], goal[1], 15 + Math.sin(t * 6) * 2, 7, 0, 0, 7); g.stroke(); }
    // 큰 물건은 비스듬하다: 물건 밑선보다 위에 선 사람만 뒤에 있는 것으로 치고, 가려진 사람도 비쳐 보인다
    const hid = (p) => f.big.some(([a, b]) => { if (p[0] < a[0] - 34 || p[0] > b[0] + 34) return false; const k = Math.max(0, Math.min(1, (p[0] - a[0]) / (b[0] - a[0]))); return p[1] < a[1] + (b[1] - a[1]) * k; }), men = folk.map((w) => { const p = look(w.id).p || pos; return [p[1], () => person(w), hid(p)]; }), back = men.filter((l) => l[2]), go = (q) => q.sort((a, b) => a[0] - b[0]).forEach((l) => l[1]());
    go(back); for (const o of f.big) { g.save(); g.beginPath(); o[2].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.clip(); flip(m.flip, () => g.drawImage(img, 0, 0, V.W, V.H)); g.restore(); }
    g.save(); g.globalAlpha = 0.42; go(back); g.restore(); go(list.concat(men.filter((l) => !l[2])));
    // 누를 수 있는 것: 빛이 닿으면 옅게 숨쉰다
    if (run.phase === 'room') things().forEach((o) => { if (o.bad || near.some((n) => n.id === o.id)) return; const l = Math.hypot(o.at[0] - L[0], o.at[1] - L[1]); if (l > Z * 1.05) return; const y = o.at[1] - (o.s && !o.s.fix ? 52 : 0); if (folk.some((w) => { const p = look(w.id).p || pos; return Math.abs(o.at[0] - p[0]) < 46 && y > p[1] - TALL && y < p[1] + 8; })) return; /* 사람 위에는 안 그린다 */ g.save(); g.globalAlpha = (0.55 + 0.3 * Math.sin(t * 3)) * Math.min(1, (Z * 1.05 - l) / 60); g.translate(o.at[0], y); g.rotate(0.785); g.fillStyle = '#ffc65c'; g.strokeStyle = '#140c04'; g.lineWidth = 3; g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14); g.restore(); });
    const warm = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,170,80,${a})`); q.addColorStop(0.5, `rgba(255,150,70,${a * 0.53})`); q.addColorStop(1, 'rgba(255,140,50,0)'); g.globalCompositeOperation = 'overlay'; g.fillStyle = q; g.fillRect(cam[0] - VW / 2 - 20, cam[1] - VH / 2 - 20, VW + 40, VH + 40); g.globalCompositeOperation = 'source-over'; };
    warm(L[0], L[1] + 30, Z * 0.95, 0.3); const fires = m.spots.filter((s) => s.look === 'camp'); fires.forEach((s) => warm(s.at[0], s.at[1] - 30, 190, 0.4));
    // 먹 같은 어둠
    ix.setTransform(1, 0, 0, 1, 0, 0); ix.globalCompositeOperation = 'source-over'; ix.globalAlpha = 1; ix.clearRect(0, 0, ink.width, ink.height); ix.fillStyle = '#010303'; ix.fillRect(0, 0, ink.width, ink.height); ix.setTransform(1 / Q, 0, 0, 1 / Q, (VW / 2 - cam[0]) / Q, (VH / 2 - cam[1]) / Q); ix.globalCompositeOperation = 'destination-out'; ix.globalAlpha = 0.36; ix.drawImage(memory(d.at), 0, 0, V.W, V.H); ix.globalAlpha = 1;
    const blob = (x, y, r, a) => { const z = ix.createRadialGradient(0, 0, r * 0.45, 0, 0, r); z.addColorStop(0, `rgba(0,0,0,${a})`); z.addColorStop(0.72, `rgba(0,0,0,${a * 0.75})`); z.addColorStop(1, 'rgba(0,0,0,0)'); ix.save(); ix.translate(x, y); ix.scale(1, 0.78); ix.fillStyle = z; ix.fillRect(-r, -r, r * 2, r * 2); ix.restore(); };
    blob(L[0], L[1] + 30, Z, 1); for (let i = 0; i < 11; i++) { const a = i * 0.571, w = 0.1 * Math.sin(t * 0.9 + i * 2.1); blob(L[0] + Math.cos(a) * Z * (0.72 + w), L[1] + 30 + Math.sin(a) * Z * (0.56 + w * 0.8), Z * (0.26 + 0.05 * Math.sin(i * 5)), 0.6); } fires.forEach((s) => blob(s.at[0], s.at[1] - 20, 150 + Math.sin(t * 7) * 3, 0.8));
    g.imageSmoothingEnabled = true; g.drawImage(ink, cam[0] - VW / 2, cam[1] - VH / 2, VW, VH);
    const pair = (x, y, a, s, c) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 12; for (const q of [-9, 9]) { g.beginPath(); g.ellipse(x + q * s, y, 4.4 * s, 2.8 * s, 0, 0, 7); g.fill(); } g.restore(); };
    for (const e of eyes) { const x = L[0] + Math.cos(e.a) * Z * 1.12, y = L[1] + 30 + Math.sin(e.a) * Z * 0.9; if (folk.some((w) => { const p = look(w.id).p || pos; return Math.abs(x - p[0]) < 70 && y > p[1] - TALL - 40 && y < p[1] + 30; })) continue; /* 사람 위에는 안 뜬다 */ pair(x, y, Math.min(1, e.t * 2, (e.l - e.t) * 2) * 0.9 * (Math.sin(e.t * 4) > -0.96 ? 1 : 0), 1, '#ffb35a'); }
    m.spots.forEach((s) => { if (s.kind !== 'battle' || dead(s)) return; const n = noise[s.r + '/' + s.c] || 0, p = where(s); if (s.walk) { if (Math.hypot(p[0] - L[0], (p[1] - L[1]) * 1.28) > Z * 0.95) pair(p[0], p[1] - 78, 0.8, 1, '#ff6a3c'); } else if (n > 0.25) { g.save(); g.globalAlpha = Math.min(1, (n - 0.25) * 2.6); g.font = `${34 + n * 16}px "Gungsuh", "궁서", serif`; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#140604'; g.fillStyle = n > 0.62 ? '#ff6a3c' : '#ffc65c'; const q = n > 0.62 ? '!' : '…'; g.strokeText(q, p[0], p[1] - 142); g.fillText(q, p[0], p[1] - 142); g.restore(); } /* 뒤척이다 곧 깬다 */ });
    g.setTransform(scale, 0, 0, scale, 0, 0); if (hurt > 0) { g.fillStyle = `rgba(150,20,10,${hurt * 0.35})`; g.fillRect(0, 0, VW, VH); } if (fade < 1) { g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, fade)})`; g.fillRect(0, 0, VW, VH); }
  }
  function frame(ms) { if (!on) return; if (YD.fight.on) { YD.ropeUI.sync(); if (!on) return; } /* 싸움이 화면을 덮었으면 쉰다 */ raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; for (let n = YD.delveUI.rush; n-- > 0 && on;) tick(dt); if (on) draw(ms / 1000); }

  // ---------- 열고 닫기 (rope-ui.js의 sync가 부른다) ----------
  function show(r) {
    const same = run === r && on; if (same) { if (r.phase === 'room' && Math.hypot(r.delve.pos[0] - pos[0], r.delve.pos[1] - pos[1]) > 400 && next === null && !moving && !path.length) { fade = 0; place(); } return; }
    if (run !== r) { seen = {}; told = {}; beat = {}; troops.clear(); orbAt = {}; if (r.stats.wins || r.delve.rooms.filter((m) => m.seen).length > 1) told.two = 1; }
    run = r; on = true; cv.hidden = false; st.classList.add('dving'); st.innerHTML = ''; fit(); busy = false; next = null; fade = 0; since = 0; shown = radius(); lit = -1; place(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    const c = YD.townUI && YD.townUI.campaign; if (c && !c.delved) { c.delved = 1; setTimeout(() => { if (on && run === r && !moving) UI.toast('가고 싶은 바닥을 누르면 걸어간다'); }, 2600); } // 처음 한 번만
  }
  function hide() { if (!on) return; on = false; tok++; busy = false; moving = false; cancelAnimationFrame(raf); cv.hidden = true; cv.width = cv.height = 1; st.classList.remove('dving'); hush(); pics.clear(); dim.clear(); near = []; orbKey = ''; } // 싸우는 동안 그림 메모리를 비운다
  YD.delveUI = { show, hide, rush: 1, /* 시험에서 시간을 몇 배로 돌린다 */ things: () => things(), get walking() { return on && moving; }, get state() { return { on, pos, room: run && run.delve.at, k: on && room().k, fade, moving, busy, near: near.map((t) => t.id), noise, path: path.length, phase: run && run.phase }; }, screen: (x, y) => { const a = cv.getBoundingClientRect(); return [a.left + ((x - cam[0] + VW / 2) / VW) * a.width, a.top + ((y - cam[1] + VH / 2) / VH) * a.height]; } };
})(window);
