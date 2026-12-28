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

  // 타격 그림은 assets/fx (코덱스가 그림). hit_*: 맞은 몸 앞, crit_*: 치명타 때 맞은 몸 뒤
  const art = (id) => `<img src="assets/fx/${id}.webp" alt="" draggable="false">`;
  const KINDS = ['blunt', 'slash', 'fire'];
  const ready = KINDS.map((k) => 'hit_' + k).concat('crit_gold', 'crit_red', 'band_gold', 'band_red').map((id) => { const i = new Image(); i.src = `assets/fx/${id}.webp`; if (i.decode) i.decode().catch(() => {}); return i; }); // 처음 때릴 때 비지 않게 미리 읽는다

  // dir: 때린 방향(오른쪽 1, 왼쪽 −1)
  function mark(el, kind, dir, crit) {
    const f = fig(el), size = f.offsetWidth * (el.classList.contains('boss') ? 0.7 : 1.05) * (crit ? 1.35 : 1);
    const box = document.createElement('div');
    box.className = 'blow';
    box.style.cssText = `left:${el.style.left};width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2 - dir * f.offsetWidth * 0.12}px;top:calc(var(--floor) - ${f.offsetHeight * 0.62}px)`;
    box.innerHTML = `<span style="transform:scaleX(${dir}) rotate(${rnd(-10, 10)}deg)">${art('hit_' + (KINDS.includes(kind) ? kind : 'blunt'))}</span>`;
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
  function camera(stage, near, ms, crit) {
    if (calm) return;
    const layers = ['bg', 'units'].map((id) => stage.querySelector('#' + id));
    const me = ++shot, from = zoom, to = near ? (crit ? ZOOM * 2 : ZOOM) : 0, t0 = performance.now(), len = (ms || 180) / YD.fx.speed;
    (function step() {
      if (me !== shot) return;
      const p = Math.min(1, (performance.now() - t0) / len);
      zoom = from + (to - from) * Math.sin((p * Math.PI) / 2);
      layers.forEach((l) => (l.style.scale = zoom ? (1 + zoom).toFixed(4) : ''));
      if (p < 1) requestAnimationFrame(step);
    })();
  }
  // 치명타: 하얗게 번쩍인 뒤 맞은 쪽에서 빛살이 퍼지고 불티가 튄다
  function crit(stage, el, good) {
    const box = document.createElement('div'), f = fig(el), size = f.offsetWidth * (el.classList.contains('boss') ? 2 : YD.phone && YD.phone.phone ? 2.25 : 2.6);
    box.className = `critfx ${good ? '' : 'bad'}`;
    box.innerHTML = `<span class="rays" style="left:${el.style.left};width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;top:calc(var(--floor) - ${f.offsetHeight * 0.55}px)">${art(good ? 'crit_gold' : 'crit_red')}</span>`;
    stage.insertBefore(box, stage.querySelector('#units'));
    const top = document.createElement('i');
    top.className = 'critflash'; stage.appendChild(top);
    run(top, [{ opacity: calm ? 0.25 : 0.85 }, { opacity: 0 }], 170, { fill: 'forwards' });
    run(box.firstChild, [{ scale: 0.45, opacity: 1 }, { scale: 1, opacity: 0.95, offset: 0.18 }, { scale: 1.08, opacity: 0.8, offset: 0.75 }, { scale: 1.35, opacity: 0 }], HOLD + 350, { fill: 'forwards' });
    if (!calm) for (let i = 0; i < 16; i++) {
      const c = document.createElement('i'), s = rnd(4, 10);
      c.className = 'spark'; c.style.cssText = `left:${el.style.left};top:calc(var(--floor) - ${f.offsetHeight * 0.5}px);width:${s}px;height:${s}px`;
      box.appendChild(c);
      const a = rnd(0, Math.PI * 2), r = rnd(120, 330);
      run(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * 0.6}px)`, opacity: 1, offset: 0.35 }, { transform: `translate(${Math.cos(a) * r * 1.25}px,${Math.sin(a) * r * 0.6 + 60}px)`, opacity: 0 }], rnd(700, 1300), { easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
    }
    setTimeout(() => { box.remove(); top.remove(); }, (HOLD + 400) / YD.fx.speed);
  }
  // 부푼 시체가 터진다
  function burst(el) {
    const f = fig(el), size = f.offsetWidth * 1.65, box = document.createElement('div');
    box.className = 'burstfx';
    box.style.cssText = `left:${el.style.left};width:${size}px;height:${size}px;margin-left:${-size / 2}px;top:calc(var(--floor) - ${size * 0.62}px)`;
    box.innerHTML = '<img src="assets/fx/burst.webp" alt="" draggable="false">';
    el.parentElement.appendChild(box);
    f.style.visibility = 'hidden'; f.querySelectorAll('img').forEach((i) => i.style.setProperty('visibility', 'hidden', 'important'));
    run(box, [{ scale: 0.3, opacity: 1 }, { scale: 1.08, opacity: 1, offset: 0.2 }, { scale: 1.12, opacity: 0.95, offset: 0.6 }, { scale: 1.25, opacity: 0 }], calm ? 400 : 900, { fill: 'forwards' });
    if (!calm) quake(el.closest('#stage') || document.getElementById('stage'), false);
    setTimeout(() => box.remove(), 950 / YD.fx.speed);
  }
  // 장면이 끝나면 밀려난 자리와 자세를 되돌린다
  function settle(el) {
    el.classList.remove('reeling');
    const f = fig(el);
    f.moving = null;
    f.style.translate = f.style.rotate = f.style.opacity = '';
  }
  // 손에 든 무기를 크게 휘두른다. 그림은 손잡이가 왼쪽 아래, 날이 오른쪽 위다
  const THRUST = ['w_lance', 'w_twin', 'w_venom', 'w_fist', 'w_spin', 'w_needle'], RAISE = ['w_long', 'w_cross', 'w_fan', 'w_horn', 'w_bell', 'w_censer', 'w_lamp', 'w_flash', 'w_fork', 'w_glass'];
  function weapon(el, icon, b, cls) {
    if (!el) return;
    const f = fig(el), size = f.offsetWidth * 0.95, way = THRUST.includes(b) ? 'thrust' : RAISE.includes(b) ? 'raise' : 'arc';
    const FR = {
      arc: [{ transform: 'rotate(-105deg) scale(.8)', opacity: 0 }, { transform: 'rotate(-80deg) scale(1)', opacity: 1, offset: 0.08 }, { transform: 'rotate(62deg) scale(1.15)', opacity: 1, offset: 0.24 }, { transform: 'rotate(70deg) scale(1.15)', opacity: 1, offset: 0.7 }, { transform: 'rotate(76deg) scale(1.1)', opacity: 0 }],
      thrust: [{ transform: 'translateX(-55%) rotate(45deg)', opacity: 0 }, { transform: 'translateX(-40%) rotate(45deg)', opacity: 1, offset: 0.08 }, { transform: 'translateX(42%) rotate(45deg) scale(1.12)', opacity: 1, offset: 0.2 }, { transform: 'translateX(34%) rotate(45deg) scale(1.12)', opacity: 1, offset: 0.7 }, { transform: 'translateX(20%) rotate(45deg)', opacity: 0 }],
      raise: [{ transform: 'translateY(25%) scale(.7)', opacity: 0 }, { transform: 'translateY(-12%) scale(1.2)', opacity: 1, offset: 0.16 }, { transform: 'translateY(-8%) scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-14%) scale(1)', opacity: 0 }],
    }[way];
    for (let i = calm || way === 'raise' ? 0 : 2; i >= 0; i--) { // 뒤따르는 잔상 둘
      const w = document.createElement('div');
      w.className = `g-swing ${cls}`;
      w.style.cssText = `left:${el.style.left};width:${size}px;height:${size}px;margin-left:${f.offsetWidth * (way === 'raise' ? 0.3 : 0.08)}px;top:calc(var(--floor) - ${f.offsetHeight * (way === 'raise' ? 1 : 0.92)}px);opacity:0`;
      w.innerHTML = `<img src="assets/icons/${icon}.webp" alt="" draggable="false">`;
      el.parentElement.appendChild(w);
      const fr = i ? FR.slice(0, 3).map((k) => Object.assign({}, k, { opacity: k.opacity * (i === 1 ? 0.45 : 0.22), offset: undefined })).concat({ transform: FR[2].transform, opacity: 0 }) : calm ? [{ transform: FR[3].transform, opacity: 1 }, { transform: FR[3].transform, opacity: 0 }] : FR;
      run(w, fr, i ? 330 : 950, { delay: (i * 28) / YD.fx.speed, fill: 'forwards' });
      setTimeout(() => w.remove(), 1100 / YD.fx.speed);
    }
  }
  YD.fx = { speed: 1, weapon, mark, reel, dodge, fall, mend, quake, camera, crit, burst, settle, HOLD };
})(window);
