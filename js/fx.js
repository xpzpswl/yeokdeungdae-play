// 타격 연출: 맞는 순간의 번쩍임, 밀려남, 타격 자국, 파편, 화면 흔들림. 규칙은 모른다.
// 인물의 크기와 자리는 CSS의 transform이 맡으므로 여기서는 translate·rotate만 건드린다.
(function (root) {
  const YD = (root.YD = root.YD || {});
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const fig = (el) => el.querySelector('.fig');
  const run = (el, frames, ms, opt) => el && el.animate && el.animate(frames, Object.assign({ duration: ms / YD.fx.speed }, opt));

  // 인물을 직접 옮긴다. animate()로 옮기면 화면 전체가 함께 움직일 때 그동안 그림이 멎는다.
  // frames: [때(0~1), 가로 px, 기울기, 투명도]
  function move(f, frames, ms) {
    const t0 = performance.now(), me = (f.moving = {});
    (function step() {
      if (f.moving !== me) return;
      const p = Math.min(1, ((performance.now() - t0) * YD.fx.speed) / ms);
      let i = 1;
      while (i < frames.length - 1 && frames[i][0] < p) i++;
      const a = frames[i - 1], b = frames[i], q = Math.min(1, (p - a[0]) / (b[0] - a[0]));
      const mix = (n) => a[n] + (b[n] - a[n]) * q;
      f.style.translate = `${mix(1).toFixed(1)}px 0`;
      f.style.rotate = `${mix(2).toFixed(2)}deg`;
      if (a.length > 3) f.style.opacity = mix(3).toFixed(2);
      if (p < 1) requestAnimationFrame(step);
    })();
  }

  // 손으로 찍은 듯 삐죽빼죽한 별 모양
  function burst(n, r1, r2) {
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 + rnd(-0.09, 0.09), r = i % 2 ? rnd(r2 * 0.8, r2 * 1.2) : rnd(r1 * 0.65, r1);
      p.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
    }
    return p.join(' ');
  }
  // 타격 자국: data.js의 blow 값마다 하나. 새 모양은 여기에 더한다
  const cut = (y, k) => `<path d="M${-92 * k} ${y - 46 * k}Q${14 * k} ${y - 34 * k} ${92 * k} ${y + 52 * k}Q${-6 * k} ${y + 4 * k} ${-92 * k} ${y - 46 * k}Z"/>`;
  const MARKS = {
    blunt: () => `<polygon class="o" points="${burst(9, 98, 40)}"/><polygon class="i" points="${burst(8, 50, 24)}"/>`,
    slash: () => `<g class="o">${cut(-34, 0.72)}${cut(2, 1)}${cut(40, 0.66)}</g>`,
    fire: () => `<polygon class="o hot" points="${burst(12, 96, 52)}"/><polygon class="i" points="${burst(9, 58, 30)}"/>`,
  };

  // dir: 때린 방향(오른쪽 1, 왼쪽 −1)
  function mark(el, kind, dir, crit) {
    const f = fig(el), size = f.offsetWidth * (el.classList.contains('boss') ? 0.62 : 0.95) * (crit ? 1.4 : 1);
    const box = document.createElement('div');
    box.className = 'blow';
    box.style.cssText = `left:${el.style.left};width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2 - dir * f.offsetWidth * 0.12}px;top:calc(var(--floor) - ${f.offsetHeight * 0.62}px)`;
    box.innerHTML = `<svg viewBox="-105 -105 210 210" style="transform:scaleX(${dir}) rotate(${rnd(-14, 14)}deg)">${(MARKS[kind] || MARKS.blunt)()}</svg>`;
    if (!calm) for (let i = 0; i < (crit ? 13 : 8); i++) {
      const c = document.createElement('i');
      const s = rnd(5, crit ? 15 : 11);
      c.style.cssText = `width:${s}px;height:${s * rnd(0.5, 1)}px`;
      box.appendChild(c);
      const x = dir * rnd(30, crit ? 230 : 160), y = rnd(-130, 10);
      run(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${x * 0.7}px,${y}px) rotate(${rnd(90, 260)}deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x}px,${y + rnd(90, 170)}px) rotate(${rnd(260, 540)}deg)`, opacity: 0 }], rnd(420, 640), { easing: 'ease-out', fill: 'forwards' });
    }
    el.parentElement.appendChild(box);
    run(box.firstChild, [{ scale: 0.8, opacity: 1 }, { scale: 1.12, opacity: 1, offset: 0.2 }, { scale: 1, opacity: 1, offset: 0.55 }, { scale: 1.22, opacity: 0 }], crit ? 560 : 440, { fill: 'forwards' });
    setTimeout(() => box.remove(), 800 / YD.fx.speed);
  }

  // 맞은 자세로 바꾸고, 번쩍인 채 잠깐 멎었다가 밀려난다. small: 출혈·부식처럼 때린 이가 없는 피해
  function reel(el, dir, o) {
    const corpse = el.classList.contains('corpse');
    if (!corpse) el.classList.add('reeling');
    const f = fig(el), k = o.small ? 0.35 : (o.crit ? 1.5 : 1) * (el.classList.contains('boss') ? 0.6 : 1);
    // 필터를 프레임마다 바꾸면 화면이 끊긴다: 켰다가 끄기만 한다
    if (!calm) { f.classList.add('flash'); setTimeout(() => f.classList.remove('flash'), (o.crit ? 120 : 80) / YD.fx.speed); }
    // 부르르 떨고 → 밀려나 → 그 자세로 굳는다. 카메라가 다가가는 동안(HOLD) 움직이지 않는다
    const shove = [[0, 10, 3], [0.15, 20, 5], [0.3, 8, 3], [0.42, 16, 5], [0.7, 42, 7], [1, 46, 7]].map(([t, x, r]) => [t * (o.small ? 0.6 : 1), dir * x * k, dir * r * k]);
    if (!calm) move(f, o.small ? shove.concat([[1, 0, 0]]) : shove, o.small ? 420 : o.crit ? 330 : 250);
    if (o.small) setTimeout(() => el.classList.remove('reeling'), 420 / YD.fx.speed);
  }
  const dodge = (el, dir) => move(fig(el), [[0, 0, 0], [0.12, dir * 40, dir * 5], [0.3, dir * 62, dir * 7], [1, 0, 0]], 460);
  const fall = (el, dir) => { const f = fig(el), x = parseFloat(f.style.translate) || 0; move(f, [[0, x, 0, 1], [0.3, x + dir * 6, dir * 6, 1], [1, x + dir * 40, dir * 28, 0]], 520); };
  const mend = (el) => { const f = fig(el); f.classList.add('mend'); setTimeout(() => f.classList.remove('mend'), 420 / YD.fx.speed); };

  // 배경과 인물 층을 통째로 흔든다. 층 전체에 animate()를 걸면 그동안 화면이 멎어 보여 직접 옮긴다
  let shaking = 0;
  function quake(stage, crit) {
    if (calm) return;
    const layers = ['bg', 'units'].map((id) => stage.querySelector('#' + id));
    const me = ++shaking, amp = crit ? 16 : 8, ms = (crit ? 380 : 250) / YD.fx.speed, t0 = performance.now();
    (function step() {
      if (me !== shaking) return;
      const p = Math.min(1, (performance.now() - t0) / ms), v = amp * (1 - p) * (1 - p);
      const at = p < 1 ? `${(Math.cos(p * 26) * v).toFixed(1)}px ${(Math.sin(p * 33) * v * 0.6).toFixed(1)}px` : '';
      layers.forEach((l) => (l.style.translate = at));
      if (p < 1) requestAnimationFrame(step);
    })();
  }
  // 카메라: 맞은 장면을 붙잡고 있는 동안 아주 조금(ZOOM) 천천히 다가갔다가, 끝나면 빠르게 물러난다
  const HOLD = 1000, ZOOM = 0.05;
  let shot = 0, zoom = 0;
  function camera(stage, near, ms) {
    if (calm) return;
    const layers = ['bg', 'units'].map((id) => stage.querySelector('#' + id));
    const me = ++shot, from = zoom, to = near ? ZOOM : 0, t0 = performance.now(), len = (ms || 180) / YD.fx.speed;
    (function step() {
      if (me !== shot) return;
      const p = Math.min(1, (performance.now() - t0) / len);
      zoom = from + (to - from) * Math.sin((p * Math.PI) / 2);
      layers.forEach((l) => (l.style.scale = zoom ? (1 + zoom).toFixed(4) : ''));
      if (p < 1) requestAnimationFrame(step);
    })();
  }
  // 장면이 끝나면 밀려난 자리와 자세를 되돌린다
  function settle(el) {
    el.classList.remove('reeling');
    const f = fig(el);
    f.moving = null;
    f.style.translate = f.style.rotate = f.style.opacity = '';
  }
  YD.fx = { speed: 1, mark, reel, dodge, fall, mend, quake, camera, settle, HOLD };
})(window);
