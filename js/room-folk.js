// 건물 안의 사람들: 마을에서 걷는 그림 그대로. 본부에서는 쉬고 돌아다니고, 대장간에서는 고른 한 사람이 선다
(function (root) {
  const YD = root.YD, rnd = Math.random, span = (a, b) => a + rnd() * (b - a), hyp = Math.hypot;
  const PW = 1536, CELL = 200; // 방 그림의 폭, 사람 그림 한 칸이 방 그림에서 차지하는 크기
  // 본부에서 서는 자리(방 그림의 점). 앞의 둘은 난롯가
  const SEAT = [[408, 532, 1], [292, 606, 1]];
  const HOME = [[760, 612], [1150, 560], [560, 585], [950, 610], [1220, 650], [590, 690], [1060, 670], [890, 700], [1035, 545], [455, 660], [1170, 725], [740, 725], [645, 545], [1000, 750], [480, 750], [850, 545]];
  const st = new Map(); let c = null, cv = null, g = null, raf = 0, last = 0, t = 0, S = 1, k = 1, W = 0, H = 0, el = new Map(), solo = null;
  const keyOf = (h) => { const n = YD.lab.skinOf(c, h); return h.key + (n ? '_' + n : ''); };
  // 쓰는 크기로 줄이고 밝은 테두리를 입혀 둔다(폰 그림 메모리)
  const bank = new Map();
  function sheet(src, tall, lit = 1.16) {
    const id = src + '|' + Math.round(tall(1000) * S * k); let s = bank.get(id); if (s) return s.c ? s : s.to ? sheet(s.to, tall, lit) : null;
    s = {}; bank.set(id, s); const m = new Image();
    m.onload = () => { const q = Math.min(1, (tall(m.height) * S * k) / m.height), e = document.createElement('canvas'), z = e.getContext('2d'); e.width = Math.round(m.width * q); e.height = Math.round(m.height * q); z.imageSmoothingQuality = 'high'; z.filter = `brightness(${lit}) drop-shadow(0 0 ${Math.max(0.6, 0.7 * S)}px #f3dcae)`; z.drawImage(m, 0, 0, e.width, e.height); s.h = m.height; s.r = m.width / m.height; s.c = e; };
    m.onerror = () => { const b = src.replace(/_\d\.webp$/, '.webp'); if (b !== src) s.to = b; }; m.src = src; return null;
  }
  function person(f) {
    const T = CELL / 1.122 * (f.big || 1), br = f.still ? 1 + 0.012 * Math.sin(t * 2 + f.ph) : 1, puff = (a, b) => { g.fillStyle = 'rgba(4,3,2,.5)'; g.beginPath(); g.ellipse(0, -2, a, b, 0, 0, 7); g.fill(); };
    g.save(); g.translate(f.x, f.y); puff(f.sit ? T * 0.34 : T * 0.2, f.sit ? T * 0.1 : T * 0.07);
    if (f.sit) { const m = sheet(`assets/rest/${f.h.key}.webp`, () => T * 0.76, 1.42); if (m) { const h = T * 0.76, w = h * m.r; g.scale(f.dir, br); g.drawImage(m.c, -w / 2, -h + 7, w, h); g.restore(); return; } }
    g.scale(f.dir, 1);
    if (f.still && f.ease) { const e = sheet(`assets/${f.ease === 1 ? 'ease' : 'fidget'}/${f.k}.webp`, (h) => (h / 330) * T * 1.122); if (e) { const q = (T * 1.122) / 330, h = e.h * q, w = h * e.r; g.drawImage(e.c, -w / 2, -(h - 29.1 * q) * br, w, h * br); g.restore(); return; } }
    const m = sheet(`assets/walk/${f.k}.webp`, () => T * 2.244);
    if (m) { const wide = m.r > 3, C = m.c.height / 2, s = T * (wide ? 1.122 : 1.02), q = (64 * T) / 70, n = f.still ? (wide ? 8 : 3) : wide ? Math.floor((f.d / q) * 8) % 8 : [0, 1, 2, 1][Math.floor(f.d / (q * 0.235)) % 4]; g.drawImage(m.c, n * C, f.up < 0 ? C : 0, C, C, -s / 2, -s * (wide ? 0.888 : 0.966) * br, s, s * br); }
    g.restore();
  }
  // ---------- 본부 ----------
  const low = () => Math.min(800, H / k - 46); // 화면 아래로 잘리지 않는 끝
  const spots = () => HOME.map(([x, y]) => [x, y > 640 ? Math.min(y + Math.max(0, low() - 700) * 0.7, low()) : y]);
  const free = (p, f) => [...st.values()].every((o) => { if (o === f) return true; const q = o.path || [o.x, o.y]; return hyp(q[0] - p[0], (q[1] - p[1]) * 1.5) > 92; });
  function seat(list) {
    const ids = new Set(list.map((h) => h.uid)), cap = YD.guild.cap(c), L = spots(); for (const id of st.keys()) if (!ids.has(id)) st.delete(id);
    // 지친 사람부터 난롯가에 앉는다
    const sit = list.filter((h) => h !== cap).sort((a, b) => b.stress - a.stress || a.hp / a.maxHp - b.hp / b.maxHp).slice(0, Math.min(2, Math.max(0, list.length - 2)));
    list.forEach((h) => {
      let f = st.get(h.uid); const s = sit.indexOf(h);
      if (!f) { f = { ph: rnd() * 9, d: 0, still: true, up: 1, ease: [0, 1, 2][Math.floor(rnd() * 3)], wait: span(3, 12), dir: 1 }; st.set(h.uid, f); const p = s >= 0 ? SEAT[s] : h === cap ? L[0] : L.find((q) => free(q, f)) || L[Math.floor(rnd() * L.length)]; f.x = p[0]; f.y = p[1]; f.dir = s >= 0 ? -1 : p[0] > 768 ? -1 : 1; f.sit = s >= 0; }
      f.h = h; f.k = keyOf(h); f.y = Math.min(f.y, low());
    });
  }
  function live(f, dt) {
    if (f.sit) return;
    if (f.path) { const dx = f.path[0] - f.x, dy = f.path[1] - f.y, L = hyp(dx, dy), m = Math.min(L, 150 * dt); if (L < 1) { f.path = null; f.still = true; f.up = 1; f.wait = span(5, 15); f.ease = [0, 1, 1, 2][Math.floor(rnd() * 4)]; return; } f.still = false; f.x += (dx / L) * m; f.y += (dy / L) * m; f.d += m; if (Math.abs(dx) > 3) f.dir = dx < 0 ? -1 : 1; f.up = -dy > Math.abs(dx) * 0.6 ? -1 : 1; return; }
    f.wait -= dt; if (f.wait > 0) return; f.wait = span(4, 12); f.ease = [0, 1, 2][Math.floor(rnd() * 3)];
    if (rnd() < 0.55) { const L = spots().filter((p) => free(p, f)); if (L.length) f.path = L[Math.floor(rnd() * L.length)]; }
  }
  const place = (f) => { const b = el.get(f.h.uid); if (!b) return; const x = Math.round(W / 2 + (f.x - PW / 2) * k), y = Math.round(f.y * k), at = x + ',' + y; if (b.at !== at) { b.at = at; b.e.style.transform = `translate(${x}px, ${y}px)`; b.e.style.zIndex = Math.round(f.y); } };
  function frame(now) {
    raf = 0; if (!cv || !cv.isConnected) { cv = null; return; } raf = requestAnimationFrame(frame); if (!cv.clientWidth) return; // 마을이 가려져 있는 동안은 쉰다
    const dt = Math.min(0.06, (now - last) / 1000); if (dt < 0.028) return; last = now; t += dt; if (cv.clientWidth !== W || cv.clientHeight !== H) size();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    if (solo) { const f = solo; if ((f.wait -= dt) < 0) { f.wait = span(4, 9); f.ease = [0, 1, 1, 2][Math.floor(rnd() * 4)]; } g.setTransform(S * k, 0, 0, S * k, cv.width / 2, cv.height - 26 * k * S); person(f); return; }
    g.setTransform(S * k, 0, 0, S * k, (W / 2 - (PW / 2) * k) * S, 0); const l = [...st.values()].sort((a, b) => a.y - b.y); for (const f of l) { live(f, dt); person(f); place(f); }
  }
  function size() { W = cv.clientWidth; H = cv.clientHeight; S = Math.min(2, root.devicePixelRatio || 1); cv.width = Math.round(W * S); cv.height = Math.round(H * S); g = cv.getContext('2d'); const q = solo ? H / 228 : Math.max(W, (H * 16) / 9) / PW; if (q !== k) bank.clear(); k = q; }
  // 화면을 다시 그릴 때마다 부른다
  function wake(camp) {
    c = camp; cv = document.querySelector('#town .rf-all, #town .rf-one'); el = new Map(); if (!cv) { bank.clear(); return; }
    const id = cv.dataset.uid, was = solo; solo = null; if (id) { const h = c.roster.find((x) => x.uid === id); solo = was && was.h === h ? was : { h, x: 0, y: 0, dir: 1, still: true, up: 1, d: 0, ph: 0, ease: 1, wait: 5 }; solo.k = keyOf(h); }
    size(); if (!solo) { seat(c.roster.filter((h) => !h.away)); document.querySelectorAll('#town .hl-p').forEach((e) => el.set(e.dataset.v, { e })); st.forEach(place); }
    last = 0; if (!raf) raf = requestAnimationFrame(frame);
  }
  YD.roomFolk = { wake, st };
})(window);
