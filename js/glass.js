// 싸움이 끝나는 장면의 유리: 멎은 먹 화면을 한 겹 떠서 맨 위에 덮고, 「전투 승리」를 한 글자씩 찍고,
// 유리창을 닦듯 8시와 2시 사이를 네 번 오가며 닦아 내면 아래에 준비해 둔 화면이 드러난다
(function (root) {
  const YD = root.YD, A = 'assets/fx/';
  const host = document.createElement('div'); host.id = 'glass'; host.hidden = true; document.body.insertBefore(host, document.getElementById('toast'));
  const sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = `<style>
    :host { position: fixed; inset: 0; z-index: 21; } :host([hidden]) { display: none; } #pane { position: absolute; inset: 0; overflow: hidden; } #sheet { position: absolute; left: -24px; top: -24px; }
    #veil { position: absolute; inset: 0; background: #060403; opacity: 0; } #word { position: absolute; left: 0; right: 0; top: 0; bottom: 0; }
    #word div { position: absolute; top: 50%; } #word .let, #word .blot { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: contain; max-width: none; } #word .blot { left: -32%; top: -32%; width: 164%; height: 164%; }
  </style><div id="pane"></div>`;
  const pane = sh.getElementById('pane'), R = (a, b) => a + Math.random() * (b - a);
  const LET = [['전', -4, -10], ['투', 3, 12], ['승', -2, -8], ['리', 4, 8]]; // 글자, 기울기, 위아래로 어긋난 만큼
  const held = ['win1.webp', 'win2.webp', 'win3.webp', 'win4.webp', 'win_blot.webp'].map((n) => { const m = new Image(); m.src = A + n; return m; });

  // ---- 뜨기: 멎은 장면을 캔버스 한 장에 직접 그린다. 겹겹의 화면을 그대로 덮어 두면 닦는 동안 폰이 조각조각 다시 그리느라 깜빡인다 ----
  const BLEED = 24, OFF = () => { const c = document.createElement('canvas'); c.width = 1; return c; };
  let sheet = null, pen = null, face = null, res = 1; // sheet: 떠 놓은 그림, face: 눈에 보이는 판
  // res: 화면 1px을 몇 점으로 그리나
  const num = (v, all) => (/%$/.test(v) ? (parseFloat(v) / 100) * all : parseFloat(v) || 0);
  // 요소가 놓인 자리: 부모의 자리에 제 위치와 변형을 얹는다
  function own(e, cs, m, x, y) {
    m = m.translate(x, y); const [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat), list = [];
    if (cs.translate !== 'none') { const t = cs.translate.split(' ').map(parseFloat); list.push(new DOMMatrix([1, 0, 0, 1, t[0], t[1] || 0])); }
    if (cs.rotate !== 'none') list.push(new DOMMatrix().rotate(parseFloat(cs.rotate)));
    if (cs.scale !== 'none') { const t = cs.scale.split(' ').map(parseFloat); list.push(new DOMMatrix([t[0], 0, 0, t[1] === undefined ? t[0] : t[1], 0, 0])); }
    if (cs.transform !== 'none') list.push(new DOMMatrix(cs.transform));
    return list.length ? list.reduce((a, b) => a.multiply(b), m.translate(ox, oy)).translate(-ox, -oy) : m;
  }
  const fitTo = (w, h, W, H, mode) => { if (mode === 'fill') return [0, 0, W, H]; const k = mode === 'cover' ? Math.max(W / w, H / h) : Math.min(W / w, H / h); return [(W - w * k) / 2, (H - h * k) / 2, w * k, h * k]; };
  const len = (v) => (v ? v.baseVal.value : 0);
  function svg(g, e, m, a) { // 인물 그림. 상처 자국(wr)은 그림자에 묻히므로 건너뛴다
    const cs = getComputedStyle(e), tag = e.tagName.toLowerCase(); if (/^(mask|defs|filter|clippath)$/.test(tag) || e.classList.contains('wr') || cs.display === 'none') return;
    a *= +cs.opacity; if (a < 0.01) return; g.save();
    if (tag === 'svg') {
      const v = e.viewBox.baseVal, W = len(e.width), H = len(e.height), inner = e.ownerSVGElement; if (inner) m = m.translate(len(e.x), len(e.y));
      if (inner) { g.setTransform(m); g.beginPath(); g.rect(0, 0, W, H); g.clip(); }
      if (v && v.width) { const k = Math.min(W / v.width, H / v.height); m = m.translate((W - v.width * k) / 2, (H - v.height * k) / 2).scale(k).translate(-v.x, -v.y); }
    } else m = own(e, cs, m, 0, 0);
    if (tag === 'image') { const i = pics.get(e.href.baseVal); if (i && i.naturalWidth) { const W = len(e.width) || i.naturalWidth, H = len(e.height) || i.naturalHeight, [x, y, w, h] = fitTo(i.naturalWidth, i.naturalHeight, W, H, e.getAttribute('preserveAspectRatio') === 'none' ? 'fill' : 'contain'); g.globalAlpha = a; if (cs.visibility !== 'hidden') { g.setTransform(m); g.drawImage(i, len(e.x) + x, len(e.y) + y, w, h); } } }
    else if (tag === 'polyline' || tag === 'path') { g.setTransform(m); g.globalAlpha = a; g.strokeStyle = cs.stroke; g.lineWidth = parseFloat(cs.strokeWidth) || 1; if (cs.stroke !== 'none' && cs.visibility !== 'hidden') { if (tag === 'path') g.stroke(new Path2D(e.getAttribute('d'))); else { g.beginPath(); [...e.points].forEach((p) => g.lineTo(p.x, p.y)); g.stroke(); } } }
    else [...e.children].forEach((c) => svg(g, c, m, a)); g.restore();
  }
  function back(g, e, cs, m) { // 배경 그림 하나
    const u = /^url\("?([^"]+?)"?\)/.exec(cs.backgroundImage), i = u && pics.get(u[1]); if (!i || !i.naturalWidth) return; const W = e.offsetWidth, H = e.offsetHeight, s = cs.backgroundSize.split(' '), p = cs.backgroundPosition.split(' ');
    let w = s[0] === 'auto' || /[a-z]{4}/.test(s[0]) ? 0 : num(s[0], W), h = !s[1] || s[1] === 'auto' ? 0 : num(s[1], H); if (/contain|cover/.test(s[0])) [, , w, h] = fitTo(i.naturalWidth, i.naturalHeight, W, H, s[0]); if (!w && !h) { w = i.naturalWidth; h = i.naturalHeight; } w = w || (h * i.naturalWidth) / i.naturalHeight; h = h || (w * i.naturalHeight) / i.naturalWidth;
    g.save(); g.setTransform(m); g.beginPath(); const q = /^inset\(([^)]+)\)/.exec(cs.clipPath), t = q ? q[1].split(' ') : ['0'], v = [t[0], t[1] || t[0], t[2] || t[0], t[3] || t[1] || t[0]]; const T = num(v[0], H), R_ = num(v[1], W), B = num(v[2], H), L = num(v[3], W); g.rect(L, T, W - L - R_, H - T - B); g.clip(); g.drawImage(i, num(p[0], W - w), num(p[1], H - h), w, h); g.restore();
  }
  function html(g, e, m, a, bare) { // bare: 거르개는 부른 쪽이 따로 입힌다
    if (e instanceof SVGElement) { const cs = getComputedStyle(e), box = e.parentNode, r = [parseFloat(cs.left) || 0, parseFloat(cs.top) || 0]; if (cs.visibility === 'hidden' || !box) return; return svg(g, e, own(e, cs, m, r[0], r[1]), a); }
    const cs = getComputedStyle(e); if (cs.display === 'none') return; a *= +cs.opacity; if (a < 0.01) return; m = own(e, cs, m, e.offsetLeft, e.offsetTop); g.save(); g.globalAlpha = a; if (cs.filter !== 'none' && !bare) g.filter = cs.filter;
    if (cs.visibility !== 'hidden') { if (cs.backgroundImage !== 'none') back(g, e, cs, m); const w = e.naturalWidth || e.width; if ((e.tagName === 'IMG' || e.tagName === 'CANVAS') && w) { const h = e.naturalHeight || e.height; g.setTransform(m); g.drawImage((e.tagName === 'IMG' && pics.get(e.src)) || e, ...fitTo(w, h, e.offsetWidth, e.offsetHeight, cs.objectFit)); } }
    [...e.children].forEach((c) => html(g, c, m, a)); g.restore();
  }
  const pics = new Map(); // 장면에 쓰인 그림들: 주소 → 펼쳐 둔 그림
  const next = () => new Promise((r) => requestAnimationFrame(r));
  function wanted(app) { // 지금 눈에 보이는 그림의 주소만. 감춰 둔 자세와 상처는 뺀다
    const s = new Set(), hid = '.pic:not(.on), .wr, mask, .ail, .foot, .tg, .it, .no';
    app.querySelectorAll('#cam image, #cam img').forEach((e) => { if (!e.closest(hid)) s.add(e.tagName === 'IMG' ? e.src : e.href.baseVal); });
    app.querySelectorAll('#bg b, #cam > i, #stage > i, .un .b > i').forEach((e) => { const cs = getComputedStyle(e), u = cs.display !== 'none' && /^url\("?([^"]+?)"?\)/.exec(cs.backgroundImage); if (u) s.add(u[1]); }); return s;
  }
  // 그림 하나를 캔버스에 펼쳐 둔다. 뜨는 순간에 압축을 푸느라 멈추지 않는다
  async function spread(k) {
    const i = new Image(); i.src = k; await i.decode().catch(() => {}); if (!i.naturalWidth) return;
    const c = document.createElement('canvas'); c.width = c.naturalWidth = i.naturalWidth; c.height = c.naturalHeight = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); pics.set(k, c);
  }
  const fold = () => { pics.forEach((c) => { if (c.getContext) c.width = 0; }); pics.clear(); };
  let turn = 0;
  // 멎은 장면이 흐르는 동안 한 장에 하나씩 나눠 펼친다
  async function ready(app) { const my = ++turn; fold(); for (const k of wanted(app)) { await spread(k); await next(); if (my !== turn) return; } }
  async function gather(app) {
    turn++; const l = [...wanted(app)].filter((k) => !pics.has(k)); if (!l.length) return;
    await Promise.race([Promise.all(l.map((k) => { const i = new Image(); i.src = k; pics.set(k, i); return i.decode().catch(() => {}); })), new Promise((r) => setTimeout(r, 250))]);
  }
  function shoot(app, tiny) { // tiny: 첫 싸움 전에 길만 내 보는 작은 판
    const cam = app.querySelector('#cam'), bg = app.querySelector('#bg'), light = app.querySelector('#klight'), stage = app.querySelector('#stage'), iw = host.clientWidth, ih = host.clientHeight; res = tiny || Math.min(devicePixelRatio || 1, 1920 / iw);
    const W = Math.round((iw + BLEED * 2) * res), H = Math.round((ih + BLEED * 2) * res), c = document.createElement('canvas'); c.width = W; c.height = H; 
    const g = c.getContext('2d'), tmp = OFF(); tmp.width = W; tmp.height = H; const t = tmp.getContext('2d'), clear = () => { t.setTransform(1, 0, 0, 1, 0, 0); t.globalAlpha = 1; t.filter = 'none'; t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H); }, lay = (filter, blend) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = filter || 'none'; g.globalCompositeOperation = blend || 'source-over'; g.drawImage(tmp, 0, 0); g.filter = 'none'; g.globalCompositeOperation = 'source-over'; };
    const base = own(app, getComputedStyle(app), new DOMMatrix().scale(res).translate(BLEED, BLEED), app.offsetLeft, app.offsetTop), m = own(cam, getComputedStyle(cam), base, cam.offsetLeft, cam.offsetTop), zoom = m.a;
    g.fillStyle = '#0c0b0a'; g.fillRect(0, 0, W, H);
    { const cs = getComputedStyle(bg), n = own(bg, cs, m, bg.offsetLeft, bg.offsetTop); t.fillStyle = cs.backgroundColor; t.setTransform(n); t.fillRect(0, 0, bg.offsetWidth, bg.offsetHeight); const put = (l, p) => [...l].forEach((e) => { const s = getComputedStyle(e); if (s.display === 'none' || +s.opacity < 0.01) return; const q = own(e, s, p, e.offsetLeft, e.offsetTop); back(t, e, s, q); put(e.children, q); }); put(bg.children, n); /* 벽과 바닥은 .room 안에 한 겹 더 들어가 있다 */ lay(cs.filter); }
    if (light) { // 종이 한 조각과 맞은 자리의 빛
      clear(); t.fillStyle = '#000'; t.fillRect(0, 0, W, H); const n = m.translate(light.offsetLeft, light.offsetTop), i = light.querySelector('img'), u = light.querySelector('u'); html(t, i, n, 1);
      t.setTransform(n.translate(u.offsetLeft + 310, u.offsetTop + 260).scale(1, 260 / 310)); t.globalCompositeOperation = 'screen'; t.globalAlpha = 0.55; const r = t.createRadialGradient(0, 0, 0, 0, 0, 310); r.addColorStop(0, '#fff0cc'); r.addColorStop(0.4, '#ffe2ad99'); r.addColorStop(1, '#ffd99a00'); t.fillStyle = r; t.fillRect(-310, -310, 620, 620); lay('', 'multiply');
    }
    const sm = own(stage, getComputedStyle(stage), m, stage.offsetLeft, stage.offsetTop), top = [];
    for (const u of stage.querySelectorAll('.un')) { const cs = getComputedStyle(u), n = own(u, cs, sm, u.offsetLeft, u.offsetTop), sh_ = u.querySelector('.sh'), b = u.querySelector('.b'); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (sh_ && sh_.offsetWidth) { const w = sh_.offsetWidth / 2, h = sh_.offsetHeight / 2; g.setTransform(n.translate(sh_.offsetLeft + w, sh_.offsetTop + h).scale(1, h / w)); const r = g.createRadialGradient(0, 0, 0, 0, 0, w); r.addColorStop(0.3, '#000d'); r.addColorStop(0.62, '#0008'); r.addColorStop(1, '#0000'); g.globalAlpha = +getComputedStyle(sh_).opacity; g.fillStyle = r; g.fillRect(-w, -w, w * 2, w * 2); g.globalAlpha = 1; }
      if (b) top.push([+getComputedStyle(b).zIndex || 0, () => { // 먹 그림자: 번짐 필터는 느려서, 같은 모양을 사방으로 조금씩 밀어 찍어 테두리를 만든다
        const p0 = n.transformPoint(new DOMPoint(0, 0)), uw = u.offsetWidth * n.a, uh = u.offsetHeight * n.a, X = Math.max(0, Math.floor(p0.x - uw * 1.1)), Y = Math.max(0, Math.floor(p0.y - uh)), w = Math.min(W, Math.ceil(p0.x + uw * 2.1)) - X, h = Math.min(H, Math.ceil(p0.y + uh * 1.7)) - Y; if (w < 1 || h < 1) return;
        const one = OFF(), two = OFF(); one.width = two.width = w; one.height = two.height = h; const a = one.getContext('2d'), c2 = two.getContext('2d'), k = zoom, dye = (color) => { a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1; a.globalCompositeOperation = 'source-in'; a.fillStyle = color; a.fillRect(0, 0, w, h); }, ring = (q, r) => { for (let i = 0; i < 12; i++) q.drawImage(one, Math.cos(i * Math.PI / 6) * r, Math.sin(i * Math.PI / 6) * r); };
        html(a, b, new DOMMatrix().translate(-X, -Y).multiply(n), 1, true); dye('#000'); ring(c2, 1.7 * k); c2.drawImage(one, 0, 0); // 검은 몸
        a.clearRect(0, 0, w, h); a.globalCompositeOperation = 'source-over'; a.drawImage(two, 0, 0); dye('#c6a679'); g.setTransform(1, 0, 0, 1, X, Y); g.filter = 'none'; g.globalAlpha = 0.07; ring(g, 2.6 * k); g.globalAlpha = 0.17; ring(g, 1.2 * k); g.globalAlpha = 1; g.drawImage(two, 0, 0); one.width = two.width = 0; }]); }
    for (const [root_, n] of [[stage, sm], [cam, m]]) for (const e of root_.children) if (![bg, light, stage].includes(e) && !e.matches('.un, #dim, #veil, #sign, .no, .lk, .pet, .sayb, #cap, #plates')) top.push([+getComputedStyle(e).zIndex || 0, () => { g.filter = 'none'; if (!e.matches('.ghost:not(.baked)')) return html(g, e, n, 1);
      const cs = getComputedStyle(e), pic = e.querySelector('.pic'), al = +cs.opacity; if (al < 0.01 || !pic) return; clear(); svg(t, pic, own(pic, getComputedStyle(pic), own(e, cs, n, e.offsetLeft, e.offsetTop), 0, 0), 1); // 잔상: 여러 조각을 한 몸으로 모은 다음 한 번에 흐리게 얹는다
      const o = OFF(), q = o.getContext('2d'); o.width = W; o.height = H; q.filter = cs.filter.replace(/([\d.]+)px/g, (_, v) => `${v * zoom}px`); q.drawImage(tmp, 0, 0); // 거르개를 먼저 입히고 흐리게 한다. 거꾸로 하면 빛이 몸을 뚫고 비친다
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = al; g.drawImage(o, 0, 0); g.globalAlpha = 1; o.width = 0; }]);
    top.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]()); return [c, g];
  }
  // 보여 주는 판은 WebGL이다. 보통 화면과 캔버스는 폰의 그림 메모리가 모자라면 조각이 빠지는데, 이것은 제 자리를 따로 갖는다
  let gl = null, spot = null, dead = false;
  function lens() {
    if (gl && !gl.isContextLost()) return gl; if (dead) return null;
    const c = document.createElement('canvas'), x = c.getContext('webgl', { alpha: true, antialias: true, depth: false, premultipliedAlpha: true }); if (!x) { dead = true; return null; }
    const p = x.createProgram(); [[x.VERTEX_SHADER, 'attribute vec2 a;uniform vec2 z;varying vec2 v;void main(){v=a/z;gl_Position=vec4(v.x*2.-1.,1.-v.y*2.,0.,1.);}'], [x.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D t;varying highp vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}']].forEach(([k, src]) => { const h = x.createShader(k); x.shaderSource(h, src); x.compileShader(h); x.attachShader(p, h); });
    x.linkProgram(p); if (!x.getProgramParameter(p, x.LINK_STATUS)) { dead = true; return null; } x.useProgram(p); spot = x.getUniformLocation(p, 'z'); x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer()); x.enableVertexAttribArray(0); x.bindAttribLocation(p, 0, 'a'); x.linkProgram(p); x.useProgram(p); spot = x.getUniformLocation(p, 'z'); x.vertexAttribPointer(0, 2, x.FLOAT, false, 0, 0);
    x.bindTexture(x.TEXTURE_2D, x.createTexture()); [[x.TEXTURE_MIN_FILTER, x.LINEAR], [x.TEXTURE_MAG_FILTER, x.LINEAR], [x.TEXTURE_WRAP_S, x.CLAMP_TO_EDGE], [x.TEXTURE_WRAP_T, x.CLAMP_TO_EDGE]].forEach(([k, v]) => x.texParameteri(x.TEXTURE_2D, k, v)); return (gl = x);
  }
  const paint = (tri) => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferData(gl.ARRAY_BUFFER, tri, gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, tri.length / 2); };
  const whole = () => { const w = sheet.width / res, h = sheet.height / res; paint(new Float32Array([0, 0, w, 0, 0, h, 0, h, w, 0, w, h])); };
  function load() { // 떠 놓은 그림을 판에 옮긴다. 파일로 연 게임에서는 브라우저가 막으므로 그림을 그대로 보인다
    const x = lens(); if (!x) return false; const c = x.canvas; if (c.width !== sheet.width || c.height !== sheet.height) { c.width = sheet.width; c.height = sheet.height; }
    try { x.viewport(0, 0, c.width, c.height); x.uniform2f(spot, sheet.width / res, sheet.height / res); x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, x.RGBA, x.UNSIGNED_BYTE, sheet); return true; } catch (e) { dead = true; gl = null; return false; }
  }
  async function take(app) {
    pane.innerHTML = ''; host.style.visibility = 'hidden'; host.hidden = false; // 숨어 있으면 크기를 잴 수 없다
    await gather(app); [sheet, pen] = shoot(app); fold(); const ok = load(); face = ok ? gl.canvas : sheet;
    face.id = 'sheet'; face.style.cssText = `width:${sheet.width / res}px;height:${sheet.height / res}px`; pane.innerHTML = '<div id="veil"></div><div id="word"></div>'; pane.prepend(face); if (ok) whole(); host.style.visibility = '';
    app.classList.add('hushed'); // 덮인 동안 아래 사람들은 숨을 멈춘다. 움직이는 사람마다 화면이 한 겹씩 더 든다
  }

  // 전, 투, 승, 리: 한 글자씩 내리찍는다
  async function slam(s, bare) { // bare: 마지막 글자가 멎은 뒤 아래 화면을 준비하는 일
    await Promise.race([Promise.all(held.map((m) => m.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 400))]);
    const iw = host.clientWidth, ih = host.clientHeight, size = Math.min(iw * 0.235, ih * 0.5), gap = size * 0.98, word = sh.getElementById('word'), veil = sh.getElementById('veil'), all = [];
    for (let i = 0; i < 4; i++) {
      const [ch, tilt, off] = LET[i], e = document.createElement('div'), last = i === 3, k = ih / 720;
      e.style.cssText = `width:${size}px;height:${size}px;left:${iw / 2 + (i - 2) * gap + (gap - size) / 2}px;margin-top:${-size / 2 + off * k}px`; e.innerHTML = `<img class="blot" src="${A}win_blot.webp" alt="" style="opacity:0"><img class="let" src="${A}win${i + 1}.webp" alt="${ch}" style="opacity:0">`; word.append(e);
      const [blot, let_] = e.children, at = (z, a) => `rotate(${a}deg) scale(${z})`;
      await s.run(let_, [{ opacity: 0, transform: at(3.1, tilt * 3) }, { opacity: 1, transform: at(2.2, tilt * 2), offset: 0.35 }, { opacity: 1, transform: at(0.94, tilt) }], 125, { easing: 'cubic-bezier(.6,0,.9,.5)' });
      if (host.hidden) return;
      if (!s.skip) YD.sound.play(last ? 'slam2' : 'slam');
      const turn = R(0, 360), hit = last ? 1.5 : 1;
      all.push(s.run(let_, [{ opacity: 1, transform: at(0.94, tilt) }, { opacity: 1, transform: at(1.05, tilt) }, { opacity: 1, transform: at(1, tilt) }], 130), s.run(blot, [{ opacity: 1, transform: `rotate(${turn}deg) scale(.55)` }, { opacity: 1, transform: `rotate(${turn}deg) scale(1.06)`, offset: 0.4 }, { opacity: 1, transform: `rotate(${turn}deg) scale(1)` }], 190),
        s.run(face, [0, -13, 9, -5, 2, 0].map((x) => ({ translate: `${x * hit * k}px ${-x * hit * k * 0.8}px` })), 190, { fill: 'none' }), s.run(word, [0, 7, -5, 2, 0].map((y) => ({ transform: `translateY(${y * hit * k}px)` })), 170, { fill: 'none' }));
      veil.style.opacity = 0.1 * (i + 1); if (!last) { await s.w(95); continue; } // 마지막 글자의 뜸은 닦기가 이어서 들인다
      await s.w(210); if (host.hidden) return; if (bare) bare(); await s.w(270);
    }
    await Promise.all(all);
  }

  // 닦기. u는 8시에서 2시로 가는 쪽, n은 그 옆(오른쪽 아래). 화면을 비스듬한 네 줄로 나누어 한 줄씩 지운다
  const UP = Math.PI / 6, U = [Math.cos(UP), -Math.sin(UP)], N = [Math.sin(UP), Math.cos(UP)], STROKE = 720, NEXT = 390;
  function paths(iw, ih) {
    const k = ih / 720, q = N[0] * iw + N[1] * ih, far = iw + ih, STEP = 26 * k, ROW = [0, 0.31, 0.53, 0.72, 1].map((x) => x * q) /* 구석은 넓게 잡아야 첫 붓질과 끝 붓질도 눈에 띈다 */, rough = [0, 1, 2, 3, 4].map((i) => {
      const l = []; let v = 0; for (let t = -far; t <= far; t += STEP) { v = v * 0.7 + R(-9, 9) * k; l.push([t, i === 0 ? -99 * k : i === 4 ? q + 99 * k : ROW[i] + v + (Math.random() < 0.12 ? R(-22, 22) * k : 0)]); } return l; });
    const span = [0, 1, 2, 3].map((i) => { // 이 줄이 화면 안에서 차지하는 앞뒤
      let a = far, z = -far; for (let j = 0; j <= 12; j++) { const v = ROW[i] + ((ROW[i + 1] - ROW[i]) * j) / 12; [[0, v / N[1]], [iw, (v - N[0] * iw) / N[1]], [v / N[0], 0], [(v - N[1] * ih) / N[0], ih]].forEach(([x, y]) => { if (x < -1 || x > iw + 1 || y < -1 || y > ih + 1) return; const t = U[0] * x + U[1] * y; a = Math.min(a, t); z = Math.max(z, t); }); } return [a - 40 * k, z + 40 * k]; });
    const hair = [0, 1, 2, 3].map(() => Array.from({ length: 53 }, (_, j) => (j % 2 ? R(20, Math.random() < 0.3 ? 330 : 130) : R(-26, 6)) * k)), LONG = 340 * k; // 붓 자국: 덜 닦인 가는 줄이 뒤에 끌린다
    // l[i]: 그 줄이 닦인 정도(0~1). 남은 곳만 줄마다 따로 그려 합친다. 도는 방향을 맞춰야 겹친 틈이 뚫리지 않는다
    const cut = (l) => l.map((p, i) => {
      if (p >= 1) return ''; const dir = i % 2 ? -1 : 1, [a, z] = span[i], f = dir > 0 ? a + (z + LONG - a) * p : z - (z - a + LONG) * p, up = rough[i].map(([t, v]) => [t, v - (i ? 1 : 0)]), lo = rough[i + 1], edge = (m) => m.reduce((n, o) => (Math.abs(o[0] - f) < Math.abs(n[0] - f) ? o : n))[1], y0 = edge(up), y1 = edge(lo);
      const pts = up.filter((o) => (dir > 0 ? o[0] > f : o[0] < f)).sort((g, h) => dir * (h[0] - g[0]));
      hair[i].forEach((len, n) => pts.push([f - dir * len, y0 + ((y1 - y0) * n) / 52]));
      lo.filter((o) => (dir > 0 ? o[0] > f : o[0] < f)).sort((g, h) => dir * (g[0] - h[0])).forEach((o) => pts.push(o));
      if (dir < 0) pts.reverse();
      return 'M' + pts.map(([t, v]) => `${(U[0] * t + N[0] * v).toFixed(1)} ${(U[1] * t + N[1] * v).toFixed(1)}`).join('L') + 'Z';
    }).join('') || 'M0 0';
    const tris = (l) => { const o = [], P = (t, v) => o.push(U[0] * t + N[0] * v + BLEED, U[1] * t + N[1] * v + BLEED), quad = (t0, a0, b0, t1, a1, b1) => { P(t0, a0); P(t0, b0); P(t1, a1); P(t1, a1); P(t0, b0); P(t1, b1); };
      l.forEach((p, i) => { if (p >= 1) return; const dir = i % 2 ? -1 : 1, [a, z] = span[i], f = dir > 0 ? a + (z + LONG - a) * p : z - (z - a + LONG) * p, A = rough[i], B = rough[i + 1], x = (f + far) / STEP, j = Math.max(0, Math.min(A.length - 2, Math.floor(x))), e = x - j, y0 = A[j][1] + (A[j + 1][1] - A[j][1]) * e, y1 = B[j][1] + (B[j + 1][1] - B[j][1]) * e, lap = i ? 1 : 0;
        for (let n = 0; n < A.length - 1; n++) { let g = A[n], h = A[n + 1], q = B[n], w = B[n + 1]; if (dir > 0 ? h[0] <= f : g[0] >= f) continue; if (n === j) { if (dir > 0) { g = [f, y0]; q = [f, y1]; } else { h = [f, y0]; w = [f, y1]; } } quad(g[0], g[1] - lap, q[1], h[0], h[1] - lap, w[1]); }
        for (let n = 0; n < 52; n++) { const c = y0 + ((y1 - y0) * n) / 52, d = y0 + ((y1 - y0) * (n + 1)) / 52; P(f, c); P(f, d); P(f - dir * hair[i][n], c); P(f - dir * hair[i][n], c); P(f, d); P(f - dir * hair[i][n + 1], d); } });
      return new Float32Array(o); };
    return [cut, tris];
  }
  // 글자와 핏자국도 같은 한 장에 그려 넣고, 따로 떠 있던 것은 치운다
  function press() {
    const veil = sh.getElementById('veil'), word = sh.getElementById('word'), g = pen; g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = +veil.style.opacity || 0; g.fillStyle = '#060403'; g.fillRect(0, 0, sheet.width, sheet.height); g.globalAlpha = 1;
    const m = new DOMMatrix().scale(res).translate(BLEED, BLEED); [...word.children].forEach((e) => html(g, e, m, 1)); if (face !== sheet && load()) whole();
    veil.remove(); /* 어둠은 이미 그려 넣었다. 겹치면 한 순간 더 어두워진다 */ requestAnimationFrame(() => requestAnimationFrame(() => word.remove()));
  }
  // 앞 붓질이 화면을 다 빠져나가기 전에 다음 붓질이 되돌아온다. 멈추는 틈이 있으면 닦는 게 아니라 깜빡이는 것처럼 보인다
  async function wipe() {
    if (host.hidden) return; const s = YD.cut.scene(); s.lock = true; const [cut, tris] = paths(host.clientWidth, host.clientHeight), ease = (t) => 0.7 * t + 0.3 * t * t * (3 - 2 * t);
    const under = YD.fight.root && YD.fight.root.querySelector('#app');
    try {
      press(); const imgs = [...document.querySelectorAll('#modal img'), ...(under ? under.querySelectorAll('img') : [])]; // 아래 화면이 다 그려질 틈을 준다. 덜 그려진 채 드러나면 사람들이 늦게 나타난다
      await Promise.all([new Promise((r) => setTimeout(r, 300)), Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 500))])]);
      for (let i = 0, ok = 0, l = performance.now(); i < 30 && ok < 3; i++) { await next(); const q = performance.now(); ok = q - l < 34 ? ok + 1 : 0; l = q; } // 아래를 그리느라 밀리는 동안은 붓을 대지 않는다
      const g = pen; let t = 0, last = performance.now(), n = 0; g.setTransform(res, 0, 0, res, BLEED * res, BLEED * res); g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.fillStyle = '#000';
      await new Promise((done) => { const step = () => {
        if (host.hidden) return done(); const now = performance.now(); t += Math.min(60, now - last); last = now; // 화면이 잠깐 밀려도 건너뛰지 않고 이어 닦는다. 배속과 누름은 듣지 않는다
        while (n < 4 && t >= n * NEXT) YD.sound.play(n++ % 2 ? 'wipe2' : 'wipe');
        const l = [0, 1, 2, 3].map((i) => ease(Math.max(0, Math.min(1, (t - i * NEXT) / STROKE)))); if (l[3] >= 1) return done();
        if (face === sheet) g.fill(new Path2D(cut(l))); else paint(tris(l)); requestAnimationFrame(step); // 남은 곳만 남긴다
      }; step(); });
    } finally { off(); await new Promise((r) => setTimeout(r, 220)); s.close(); /* 연달아 누르던 손가락이 드러난 보상을 고르지 않게 */ }
  }
  function off() { const a = YD.fight.root && YD.fight.root.querySelector('#app'); if (a) a.classList.remove('hushed', 'blind'); turn++; fold(); host.hidden = true; pane.innerHTML = ''; if (sheet) sheet.width = 0; sheet = pen = face = null; }
  // 잔상: 지금 자세를 까맣게 떠서 둘레에 빛깔을 두른 그림 한 장. 흐림 거르개를 달고 움직이면 그때마다 화면이 멈칫한다
  const shades = new WeakMap(), TALL = 384, EDGE = 110;
  function shade(pic, color, soft) { // soft: 먹으로 칠하지 않고 제 그림이 옅게 따라온다. 빛깔이 없으면 두르지 않는다
    let one = shades.get(pic); const S = TALL + EDGE * 2, sheetOf = () => { const c = OFF(); c.width = c.height = S; return c; };
    if (!one || one.k !== color + !!soft) {
      const raw = sheetOf(), a = raw.getContext('2d'), m = new DOMMatrix().translate(EDGE, EDGE), had = [];
      const l = pic.tagName === 'IMG' ? [pic.src] : [...pic.querySelectorAll('image')].filter((e) => !e.closest('.wr, mask, .glow')).map((e) => e.href.baseVal);
      for (const k of l) if (!pics.has(k)) { const i = new Image(); i.src = k; if (!i.complete || !i.naturalWidth) return null; pics.set(k, i); had.push(k); }
      if (pic.tagName === 'IMG') { const i = pics.get(pic.src); a.setTransform(m); a.drawImage(i, ...fitTo(i.naturalWidth, i.naturalHeight, TALL, TALL, 'contain')); }
      else { const v = pic.viewBox.baseVal, k = TALL / (v.width || 640); [...pic.children].forEach((e) => svg(a, e, m.scale(k).translate(-v.x, -v.y), 1)); }
      had.forEach((k) => pics.delete(k));
      const dye = (c) => { a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1; a.globalCompositeOperation = 'source-in'; a.fillStyle = c; a.fillRect(0, 0, S, S); };
      const c = sheetOf(), g = c.getContext('2d'), ring = (r, al) => { g.globalAlpha = al; for (let i = 0; i < 12; i++) g.drawImage(raw, Math.cos((i * Math.PI) / 6) * r, Math.sin((i * Math.PI) / 6) * r); };
      const own_ = soft && sheetOf(); if (soft) own_.getContext('2d').drawImage(raw, 0, 0); const thin = soft ? 0.5 : 1;
      if (color) { dye(color); ring(9, 0.035 * thin); ring(5.5, 0.06 * thin); ring(2.4, 0.3 * thin); } dye('#000'); g.globalAlpha = 1;
      if (soft) { g.globalCompositeOperation = 'destination-out'; g.drawImage(raw, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.62; g.drawImage(own_, 0, 0); own_.width = 0; } else g.drawImage(raw, 0, 0);
      raw.width = 0; one = { c, k: color + !!soft }; shades.set(pic, one);
    }
    const o = sheetOf(); o.getContext('2d').drawImage(one.c, 0, 0); o.style.cssText = `position:absolute;left:${(-EDGE / TALL) * 100}%;top:${(-EDGE / TALL) * 100}%;width:${(S / TALL) * 100}%;height:${(S / TALL) * 100}%`; return o;
  }
  // 첫 싸움 전에 까만 화면 뒤에서 작게 한 번 떠 본다. 판을 만들고 거르개를 준비하는 시간이 마지막 일격에 끼어들지 않는다
  async function warm(app) { await gather(app); if (!host.hidden) return fold(); host.style.visibility = 'hidden'; host.hidden = false; try { [sheet, pen] = shoot(app, 0.3); if (load()) whole(); } finally { if (sheet) sheet.width = 0; sheet = pen = null; fold(); host.hidden = true; host.style.visibility = ''; } }
  YD.glass = { take, ready, warm, shade, slam, wipe, off, get soft() { return dead; }, get on() { return !host.hidden; } };
})(window);
