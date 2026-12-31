// 싸움이 끝나는 장면의 유리: 멎은 먹 화면을 한 겹 떠서 맨 위에 덮고, 「전투 승리」를 한 글자씩 찍고,
// 유리창을 닦듯 8시와 2시 사이를 네 번 오가며 닦아 내면 아래에 준비해 둔 화면이 드러난다
(function (root) {
  const YD = root.YD, A = 'assets/fx/', V = (((document.currentScript || {}).src || '').match(/\?v=\d+/) || [''])[0];
  const host = document.createElement('div'); host.id = 'glass'; host.hidden = true; document.body.insertBefore(host, document.getElementById('toast'));
  const sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = ['style-trial1', 'style-fight', 'style-fight2'].map((f) => `<link rel="stylesheet" href="${f}.css${V}">`).join('') + `<style>
    :host { z-index: 21; background: none; } #pane { position: absolute; inset: 0; overflow: hidden; } #sheet { position: absolute; inset: 0; background: #000; will-change: transform; } /* 한 장으로 떠 두어야 닦는 동안 그림을 다시 그리지 않는다 */
    #pane #app *, #pane #app *::before, #pane #app *::after { animation: none !important; transition: none !important; }
    #veil { position: absolute; inset: 0; background: #060403; opacity: 0; } #word { position: absolute; left: 0; right: 0; top: 0; bottom: 0; }
    #word div { position: absolute; top: 50%; } #word .let, #word .blot { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: contain; max-width: none; } #word .blot { left: -32%; top: -32%; width: 164%; height: 164%; }
  </style><div id="pane"></div>`;
  const pane = sh.getElementById('pane'), R = (a, b) => a + Math.random() * (b - a);
  const LET = [['전', -4, -10], ['투', 3, 12], ['승', -2, -8], ['리', 4, 8]]; // 글자, 기울기, 위아래로 어긋난 만큼
  const held = ['win1.webp', 'win2.webp', 'win3.webp', 'win4.webp', 'win_blot.webp'].map((n) => { const m = new Image(); m.src = A + n; return m; });

  // 지금 보이는 전투 화면을 그대로 떠서 덮는다. 움직이던 것은 그 자리에서 멎는다
  async function take(app) {
    const c = app.cloneNode(true), from = [app, ...app.querySelectorAll('*')], to = [c, ...c.querySelectorAll('*')];
    from.forEach((e, i) => { if (e.tagName === 'CANVAS' && e.width) to[i].getContext('2d').drawImage(e, 0, 0); });
    new Set(app.getAnimations({ subtree: true }).map((a) => a.effect && !a.effect.pseudoElement && a.effect.target)).forEach((e) => { const i = from.indexOf(e); if (i < 0) return; const s = getComputedStyle(e); Object.assign(to[i].style, { transform: s.transform, opacity: s.opacity }); });
    c.querySelectorAll('#top, #pow, #end, #hand, #pick, #ban, #sign, #cap, #plates, #roll, #log').forEach((e) => e.remove());
    pane.style.clipPath = ''; pane.innerHTML = '<div id="sheet"></div>'; pane.firstChild.append(c); c.insertAdjacentHTML('afterend', '<div id="veil"></div><div id="word"></div>'); host.style.visibility = 'hidden'; host.hidden = false;
    await Promise.race([Promise.all([...c.querySelectorAll('img')].map((m) => m.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 250))]); // 그림이 다 풀린 다음에 덮어야 깜빡이지 않는다
    host.style.visibility = '';
  }

  // 전, 투, 승, 리: 한 글자씩 내리찍는다
  async function slam(s) {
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
        s.run(pane.firstChild.querySelector('#cam'), [0, -13, 9, -5, 2, 0].map((x) => ({ translate: `${x * hit}px ${-x * hit * 0.8}px` })), 190, { fill: 'none' }), s.run(word, [0, 7, -5, 2, 0].map((y) => ({ transform: `translateY(${y * hit * k}px)` })), 170, { fill: 'none' }));
      veil.style.opacity = 0.1 * (i + 1); await s.w(last ? 780 : 95);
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
    return (l) => `path("${l.map((p, i) => {
      if (p >= 1) return ''; const dir = i % 2 ? -1 : 1, [a, z] = span[i], f = dir > 0 ? a + (z + LONG - a) * p : z - (z - a + LONG) * p, up = rough[i].map(([t, v]) => [t, v - (i ? 1 : 0)]), lo = rough[i + 1], edge = (m) => m.reduce((n, o) => (Math.abs(o[0] - f) < Math.abs(n[0] - f) ? o : n))[1], y0 = edge(up), y1 = edge(lo);
      const pts = up.filter((o) => (dir > 0 ? o[0] > f : o[0] < f)).sort((g, h) => dir * (h[0] - g[0]));
      hair[i].forEach((len, n) => pts.push([f - dir * len, y0 + ((y1 - y0) * n) / 52]));
      lo.filter((o) => (dir > 0 ? o[0] > f : o[0] < f)).sort((g, h) => dir * (g[0] - h[0])).forEach((o) => pts.push(o));
      if (dir < 0) pts.reverse();
      return 'M' + pts.map(([t, v]) => `${(U[0] * t + N[0] * v).toFixed(1)} ${(U[1] * t + N[1] * v).toFixed(1)}`).join('L') + 'Z';
    }).join('') || 'M0 0'}")`;
  }
  // 앞 붓질이 화면을 다 빠져나가기 전에 다음 붓질이 되돌아온다. 멈추는 틈이 있으면 닦는 게 아니라 깜빡이는 것처럼 보인다
  async function wipe() {
    if (host.hidden) return; const s = YD.cut.scene(); s.lock = true; const cut = paths(host.clientWidth, host.clientHeight), ease = (t) => 0.7 * t + 0.3 * t * t * (3 - 2 * t);
    let t = 0, last = performance.now(), n = 0; const under = YD.fight.root && YD.fight.root.querySelector('#app'); if (under) under.classList.add('hushed'); // 닦는 동안 아래 사람들은 숨을 멈춘다
    try {
      await new Promise((done) => { const step = () => {
        if (host.hidden) return done(); const now = performance.now(); t += Math.min(60, now - last); last = now; // 화면이 잠깐 밀려도 건너뛰지 않고 이어 닦는다. 배속과 누름은 듣지 않는다
        while (n < 4 && t >= n * NEXT) YD.sound.play(n++ % 2 ? 'wipe2' : 'wipe');
        const l = [0, 1, 2, 3].map((i) => ease(Math.max(0, Math.min(1, (t - i * NEXT) / STROKE)))); if (l[3] >= 1) return done();
        pane.style.clipPath = cut(l); requestAnimationFrame(step);
      }; step(); });
    } finally { off(); await new Promise((r) => setTimeout(r, 220)); s.close(); /* 연달아 누르던 손가락이 드러난 보상을 고르지 않게 */ if (under) under.classList.remove('hushed'); }
  }
  function off() { host.hidden = true; pane.innerHTML = ''; pane.style.clipPath = ''; }
  YD.glass = { take, slam, wipe, off, get on() { return !host.hidden; } };
})(window);
