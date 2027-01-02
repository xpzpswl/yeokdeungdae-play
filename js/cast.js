// 제자리에서 하는 공격이 날아가고 터지는 모습. 본 전투(fight-ui.js)와 체험판(trial1-ui.js)이 함께 쓴다.
// 그림: assets/fx/w_<종류>_1(날아감) _2(터짐) _3(흩어짐).webp, 사슬과 밧줄은 w_<종류>.webp 한 장. 모두 왼쪽으로 날아가게 그렸다
(function () {
  const LIST = {
    water: 'jet bilge f_gush surge j_backwash j_drain', wax: 'spew', steam: 'vent j_x_steam', salt: 'saltdust f_spill', ash: 'dust', glass: 'pollen',
    sound: 'cane toll mute fortissimo p_signal p_fall t_lure j_toll j_peal j_x_rest j_x_fog j_x_knell', gaze: 'gaze hush f_seat p_glare p_point', web: 'web',
    rock: 'cavein j_collapse', thorn: 'j_x_thorn', stamp: 'reject', blast: 'j_x_blast', chain: 'haul f_cast', rope: 'swingIn',
  }, BY = {}, LINE = /^(chain|rope)$/, FOOT = /^(rock|thorn)$/, kept = {};
  for (const k in LIST) LIST[k].split(' ').forEach((id) => { BY[id] = k; });
  const SIZE = { sound: 1.12, web: 1.2 }; // 칸 안에 작게 그려진 것
  const url = (k, n) => `assets/fx/w_${k}${n ? '_' + n : ''}.webp`, of = (id) => BY[id] || null;
  // 싸움이 시작될 때, 나온 적이 쓸 그림만 미리 불러 둔다
  function warm(ids) { new Set(ids.map(of).filter(Boolean)).forEach((k) => (LINE.test(k) ? [0] : [1, 2, 3]).forEach((n) => { const u = url(k, n); if (!kept[u]) { kept[u] = new Image(); kept[u].src = u; } })); }
  const img = (cam, k, n, x, y, z, flip) => { const e = document.createElement('img'); e.className = 'cast'; e.alt = ''; e.src = url(k, n); e.style.cssText = `left:${x - z / 2}px;top:${y - z / 2}px;width:${z}px;height:${z}px${flip ? ';scale:-1 1' : ''}`; cam.append(e); return e; };
  const play = (e, f, t, o) => e.animate(f, Object.assign({ duration: t, fill: 'both' }, o)).finished.catch(() => {}), off = (e) => () => e.remove();
  // from: 쏘는 자리 [x, y], to: 맞는 사람의 발 [x, y]와 키 h, s: 빠르기. 닿는 순간에 끝난다
  function shot(cam, k, from, to, s, many) {
    const [x, y, h] = to, z = (many && k === 'sound' ? 1.75 : 1) * Math.max(190, h * 1.02) * (k === 'gaze' ? 1.35 : SIZE[k] || 1), cy = y - h * 0.48, flip = x > from[0];
    if (LINE.test(k)) return line(cam, k, from, [x + (flip ? -1 : 1) * h * 0.08, cy], h, s);
    if (k === 'rock') { const e = img(cam, k, 1, x, y - z * 0.36, z); return play(e, [{ transform: `translateY(${-h * 1.5}px)`, opacity: 0 }, { transform: `translateY(${-h}px)`, opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], 330 / s, { easing: 'cubic-bezier(.5, 0, .9, .5)' }).then(off(e)); }
    if (k === 'thorn') { // 싹이 트고, 덩굴이 발밑에서 감고 올라온다
      const q = Math.max(200, h * 1.12), e = img(cam, k, 1, x, y - q * 0.4, q * 1.25), v = img(cam, k, 2, x, y - q * 0.36, q); e.style.transformOrigin = '50% 76%'; v.style.transformOrigin = '50% 82%'; v.style.opacity = 0;
      return play(e, [{ transform: 'scale(.9, .1)' }, { transform: 'scale(1.1, 1.3)' }], 170 / s, { easing: 'ease-out' }).then(() => { e.remove(); return play(v, [{ clipPath: 'inset(66% 0 0 0)', transform: 'scaleY(.8)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', transform: 'none', opacity: 1 }], 260 / s, { easing: 'cubic-bezier(.3, .6, .6, 1)' }); }).then(off(v));
    }
    if (k === 'stamp') { const e = img(cam, k, 1, x, cy, z * 0.9); return play(e, [{ transform: `translate(${z * 0.3}px, ${-h * 0.75}px)`, opacity: 0 }, { transform: `translate(${z * 0.24}px, ${-h * 0.62}px)`, opacity: 1, offset: 0.4 }, { transform: 'translate(0, -10px)', opacity: 1 }], 380 / s, { easing: 'cubic-bezier(.5, 0, .9, .5)' }).then(off(e)); }
    const far = many > 1 ? many : Math.hypot(from[0] - x, from[1] - cy), t = Math.min(380, 190 + far * 0.24) / s, an = Math.atan2(from[1] - cy, from[0] - x), dx = from[0] - x, dy = from[1] - cy, tilt = flip ? an - Math.PI : an;
    if (k === 'blast') { const e = img(cam, k, 1, x, cy, z * 0.6); return play(e, [{ transform: `translate(${dx}px, ${dy}px) rotate(0)` }, { transform: `translate(${dx / 2}px, ${dy / 2 - 90}px) rotate(-170deg)`, offset: 0.5 }, { transform: 'rotate(-330deg)' }], t * 1.25, { easing: 'linear' }).then(off(e)); }
    const one = (delay, a, b) => { const e = img(cam, k, 1, x, cy, z, flip), T = (p, c) => `translate(${(flip ? -1 : 1) * dx * p}px, ${dy * p}px) rotate(${flip ? -tilt : tilt}rad) scale(${c})`; return play(e, [{ transform: T(1, a), opacity: 0 }, { transform: T(0.86, a + (b - a) * 0.3), opacity: 1, offset: 0.16 }, { transform: T(0.14, b), opacity: 1 }], t, { delay: delay / s, easing: 'cubic-bezier(.3, .1, .8, .9)' }).then(off(e)); };
    if (k === 'sound') { one(0, 0.45, 1.1); return one(many ? 170 : 120, 0.45, 1.1); }
    if ((k === 'water' || k === 'steam') && !many) { one(90, 0.6, 1); return one(0, 0.6, 1.05); }
    return one(0, 0.6, 1);
  }
  // 여럿을 한꺼번에: 소리는 큰 물결 하나가 모두를 쓸고 지나가고, 나머지는 저마다에게 하나씩 간다
  function shots(cam, k, from, tos, s) {
    if (k !== 'sound' || tos.length < 2) { const most = Math.max(...tos.map((t) => Math.hypot(from[0] - t[0], from[1] - t[1] + t[2] * 0.48))); return Promise.all(tos.map((t) => shot(cam, k, from, t, s, tos.length > 1 && most))); } // 가장 먼 사람에게 맞춰 모두 같은 순간에 닿는다
    const mid = (i) => tos.reduce((a, t) => a + t[i], 0) / tos.length; return shot(cam, k, from, [mid(0) - (from[0] > mid(0) ? 60 : -60), mid(1), mid(2)], s, true);
  }
  // 사슬과 밧줄: 팽팽하게 뻗어 나가 걸고, 잠깐 버틴 뒤 도로 감긴다
  function line(cam, k, from, to, h, s) {
    const dx = from[0] - to[0], dy = from[1] - to[1], len = Math.hypot(dx, dy), flip = dx < 0, an = flip ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx), H = h * (k === 'rope' ? 0.42 : 0.6), e = document.createElement('div'), i = document.createElement('img');
    e.className = 'cast'; e.style.cssText = `left:${to[0]}px;top:${to[1] - H / 2}px;width:${len}px;height:${H}px;overflow:hidden;transform-origin:0 50%;transform:${flip ? 'scaleX(-1) ' : ''}rotate(${an}rad)`; i.alt = ''; i.src = url(k, 0); i.style.cssText = `position:absolute;left:0;top:0;height:${H}px;width:auto;max-width:none`; e.append(i); cam.append(e);
    return play(i, [{ transform: `translateX(${len}px)` }, { transform: 'none' }], 210 / s, { easing: 'cubic-bezier(.3, .1, .7, .9)' }).then(() => { play(i, [{ transform: 'none' }, { transform: 'none', offset: 0.35 }, { transform: `translateX(${len}px)` }], 620 / s, { easing: 'ease-in' }).then(off(e)); });
  }
  // 맞는 순간: 크게 터지고, 같은 자리에서 흩어진다
  function hit(cam, k, to, s) {
    if (LINE.test(k)) return false; const [x, y, h] = to, z = Math.max(200, h * 1.12) * (SIZE[k] || 1), cy = FOOT.test(k) ? y - z * 0.36 : y - h * 0.5, a = img(cam, k, 2, x, cy, z), b = img(cam, k, 3, x, cy, z);
    b.style.opacity = 0; play(a, [{ transform: `scale(${k === 'thorn' ? 0.96 : 0.55})`, opacity: 1 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.4 }, { transform: 'scale(1)', opacity: 1 }], 230 / s, { easing: 'ease-out' }).then(() => { a.remove(); play(b, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(4px)', opacity: 1, offset: 0.35 }, { transform: 'translateY(16px)', opacity: 0 }], 420 / s, { easing: 'ease-in' }).then(off(b)); });
    return true;
  }
  window.CAST = { of, warm, shot, shots, hit, LIST, LINE };
})();
