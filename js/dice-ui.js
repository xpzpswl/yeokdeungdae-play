// 주사위 2개를 손에 쥐고 흔들다가, 화면을 누르면 던진다. 나온 눈이 그대로 결과다(눈은 규칙이 이미 정했고 여기서는 보여 주기만 한다).
// 본 게임의 전투(fight-ui.js)와 첫 장(trial1-ui.js)이 함께 쓴다.
(function (root) {
  const A = 'assets/', IMG = (n) => `${A}fx/dice_${n}.webp`;
  // ---------- 입체 주사위 ----------
  // 3×3 행렬(가로줄 순). 화면 좌표: x 오른쪽, y 아래, z 보는 사람 쪽
  const SZ = 108, mul = (a, b) => a.map((r) => [0, 1, 2].map((c) => r[0] * b[0][c] + r[1] * b[1][c] + r[2] * b[2][c]));
  function turn(ax, deg) { const l = Math.hypot(...ax), [x, y, z] = ax.map((v) => v / l), t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; }
  const SIDE = { 1: [0, 0, 1], 6: [0, 0, -1], 2: [0, 1, 0], 5: [0, -1, 0], 3: [1, 0, 0], 4: [-1, 0, 0] }; // 마주 보는 두 면의 합은 7
  const TO = { 1: [[1, 0, 0], 0], 6: [[1, 0, 0], 180], 2: [[1, 0, 0], 90], 5: [[1, 0, 0], -90], 3: [[0, 1, 0], -90], 4: [[0, 1, 0], 90] }; // 이 눈이 위로 오게 돌리기
  const CUBE = Object.keys(SIDE).map((n) => `<b data-n="${n}" style="transform:${{ 1: '', 6: 'rotateX(180deg) ', 2: 'rotateX(-90deg) ', 5: 'rotateX(90deg) ', 3: 'rotateY(90deg) ', 4: 'rotateY(-90deg) ' }[n]}translateZ(${SZ / 2}px)"><img src="${IMG(n)}" alt=""><i></i></b>`).join('');
  // 던져진 길: 날아가 바닥에 튀고(hop), 벽에 부딪혀 돌아선 뒤, 바닥 모서리를 딛고 한 면씩 넘어간다(tips). 끝에서부터 거꾸로 돌려 두어 마지막에 반드시 나온 눈이 위로 온다
  const WAY = [
    { from: [-62, 548, 70], hops: [[-128, 440, 105, 300, [1, 0.5, 0.35], 330], [-226, 336, 36, 210, [0.6, -1, 0.2], 200]], dir: [1, -0.1], tips: [300], settle: 150 },
    { from: [62, 548, 70], hops: [[132, 380, 125, 330, [1, -0.6, -0.3], 350], [190, 204, 40, 220, [1, 0.5, -0.2], 210]], dir: [-0.42, 0.9], tips: [270, 800], settle: 190 },
  ];
  function plan(n, face, q, mir) {
    const f = mir ? -1 : 1, w = WAY[n], W = { ...w, from: [w.from[0] * f, w.from[1], w.from[2]], dir: [w.dir[0] * f, w.dir[1]], hops: w.hops.map((h) => [h[0] * f, h[1], h[2], h[3], [h[4][0], h[4][1] * f, h[4][2] * f], h[5]]) }; // mir: 좌우를 뒤집은 길
    const l = Math.hypot(...W.dir), d = W.dir.map((v) => v / l), ax = [-d[1], d[0], 0], end = mul(turn([0, 0, 1], (Math.atan2(d[1], d[0]) * 180) / Math.PI), turn(...TO[face])), T = W.tips.length, H = W.hops.length;
    const at = (k) => mul(turn(ax, (k - T) * 90), end), start = [at(0)]; for (let i = H - 1; i >= 0; i--) start.unshift(mul(turn(W.hops[i][4], -W.hops[i][5]), start[0])); // start[i]: i번째 튀기를 시작할 때의 자세
    const time = W.hops.map((h) => h[3] * (q < 1 ? 0.85 : 1)).concat(W.tips.map((t, i) => (i === T - 1 && T > 1 ? t * q : t))), roll = time.reduce((a, b) => a + b, 0), total = roll + W.settle, base = W.hops[H - 1];
    return { total, roll, time, H, pose(ms) {
      let i = 0, t = Math.min(ms, roll); while (i < time.length - 1 && t > time[i]) t -= time[i++]; const p = Math.min(1, t / time[i]);
      if (i < H) { const h = W.hops[i], a = i ? W.hops[i - 1] : W.from, z0 = i ? 0 : W.from[2]; return { i, x: a[0] + (h[0] - a[0]) * p, y: a[1] + (h[1] - a[1]) * p, z: SZ / 2 + z0 * (1 - p) + 4 * h[2] * p * (1 - p), m: mul(turn(h[4], h[5] * p), start[i]) }; }
      // 넘어가기: 모서리까지 느려지며 올라섰다가, 넘어서면 빨라지며 떨어진다. 마지막 것은 모서리에서 잠깐 버틴다
      const k = i - H, last = k === T - 1, up = last && T > 1 ? 0.4 : 0.5, hold = last && T > 1 ? 0.3 : 0, u = p < up ? 45 * (1 - (1 - p / up) ** 2) : p < up + hold ? 45 + 1.6 * Math.sin(((p - up) / hold) * Math.PI * 2) : 45 + 45 * ((p - up - hold) / (1 - up - hold)) ** 2 - (last && ms > roll && ms < total ? 7 * Math.sin(((ms - roll) / W.settle) * Math.PI) : 0); // 떨어진 뒤 한 번 살짝 들썩인다
      const r = SZ / Math.SQRT2, a = ((45 + u) * Math.PI) / 180, go = k * SZ + SZ / 2 - r * Math.cos(a);
      return { i, x: base[0] + d[0] * go, y: base[1] + d[1] * go, z: r * Math.sin(a), m: at(k + u / 90) };
    } };
  }
  function draw(x, sh, o, cx) {
    const m = o.m; x.style.transform = `matrix3d(${m[0][0]},${m[1][0]},${m[2][0]},0,${m[0][1]},${m[1][1]},${m[2][1]},0,${m[0][2]},${m[1][2]},${m[2][2]},0,${cx + o.x},${o.y},${o.z},1)`;
    for (const b of x.children) { const v = SIDE[b.dataset.n], n = m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]); b.lastChild.style.opacity = Math.max(0, Math.min(0.72, 0.8 * (1 - (n[0] * -0.4 + n[1] * -0.5 + n[2] * 0.95)))); }
    const up = o.z - SZ / 2; sh.style.transform = `translate(${cx + o.x + 8 + up * 0.35}px, ${o.y + 12 + up * 0.5}px) scale(${1.02 + up / 260})`; sh.style.opacity = Math.max(0.25, 0.95 - up / 150);
  }
  const CSS = `#dice { position: absolute; inset: 0; z-index: 998; cursor: pointer; overflow: hidden; background: radial-gradient(ellipse at 50% 46%, #0000 20%, #050302c9 78%), #05030288; animation: dcin .16s; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
    @keyframes dcin { from { opacity: 0; } }
    #dice .dc-t { position: absolute; left: 50%; top: 104px; width: 760px; height: 436px; margin-left: -380px; background: url(${IMG('tray')}) center / 100% 100% no-repeat; }
    #dice h2 { position: absolute; left: 0; right: 0; top: 40px; margin: 0; text-align: center; font: 900 38px var(--b, var(--brush)); color: #f3e4c3; text-shadow: 0 0 5px #000, 0 2px 3px #000; } #dice h2 b { color: #ffd25e; font-size: 50px; }
    #dice .dc-p { position: absolute; left: 0; right: 0; top: 164px; margin: 0; text-align: center; font: 700 24px "Malgun Gothic", sans-serif; color: #e9dcbf; text-shadow: 0 0 4px #000, 0 1px 2px #000; } #dice .dc-p b { color: #9be38a; } #dice .dc-p b.bad { color: #ff8a6a; }
    #dice .dc-s { position: absolute; left: 0; right: 0; bottom: 66px; margin: 0; text-align: center; font: 900 46px var(--b, var(--brush)); color: #f3e4c3; text-shadow: 0 0 6px #000, 0 2px 3px #000; } #dice .dc-s b { color: #ffd25e; font-size: 58px; }
    #dice .dc-h { position: absolute; left: 50%; bottom: -26px; width: 330px; height: 338px; margin-left: -165px; } #dice .dc-h img { position: absolute; inset: 0; width: 100%; height: 100%; visibility: hidden; } #dice .dc-h img.on { visibility: visible; }
    #dice .dc-go { position: absolute; left: 50%; top: 318px; width: 240px; margin-left: -120px; text-align: center; font: 900 40px var(--b, var(--brush)); color: #ffd25e; text-shadow: 0 0 6px #000, 0 2px 3px #000; animation: dcgo .7s infinite alternate ease-in-out; } @keyframes dcgo { to { opacity: .45; } }
    #dice .dc-3 { position: absolute; inset: 0; perspective: 1100px; perspective-origin: 50% 322px; pointer-events: none; } #dice .dc-sh { position: absolute; left: -70px; top: -70px; width: 140px; height: 140px; background: radial-gradient(closest-side, #000c 45%, #0000); } #dice .dc-d { position: absolute; left: 0; top: 0; width: 0; height: 0; transform-style: preserve-3d; }
    #dice .dc-d b { position: absolute; left: -${SZ / 2}px; top: -${SZ / 2}px; width: ${SZ}px; height: ${SZ}px; border-radius: 10%; background: #17110b; backface-visibility: hidden; } #dice .dc-d b img { position: absolute; inset: 0; width: 100%; height: 100%; } #dice .dc-d b i { position: absolute; inset: 0; border-radius: 12%; background: #1c0f05; opacity: 0; }`;
  let go = null;
  // e: { d: [눈, 눈], plus, need, sum }, o: { box, title, why, speed, long, live: 아직 이 전투인가, snd(이름), still }
  async function toss(e, o) {
    const w = (ms) => new Promise((r) => setTimeout(r, ms / (o.speed || 1))), el = document.createElement('div'), goal = e.need - e.plus, q = o.long ? 1 : 0.62;
    el.id = 'dice'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', '주사위 던지기');
    el.innerHTML = `<style>${CSS}</style><div class="dc-t"></div><h2>${o.title.replace('{N}', `<b>${e.need}</b>`)}</h2><p class="dc-p">${e.plus ? `<b class="${e.plus < 0 ? 'bad' : ''}">${e.plus > 0 ? '+' : '−'}${Math.abs(e.plus)}</b> ${o.why || ''}` : ''}</p><div class="dc-h">${[1, 2, 3].map((n) => `<img src="${IMG('h' + n)}" alt="">`).join('')}</div><div class="dc-3" hidden><i class="dc-sh"></i><i class="dc-sh"></i><div class="dc-d">${CUBE}</div><div class="dc-d">${CUBE}</div></div><span class="dc-go">던지기</span><p class="dc-s" aria-live="polite"></p>`;
    o.box.append(el); const $ = (s) => el.querySelector(s), hand = [...el.querySelectorAll('.dc-h img')], show = (l, i) => l.forEach((x, n) => x.classList.toggle('on', n === i)), W = el.clientWidth;
    // 흔든다: 누를 때까지
    let f = 0; show(hand, 0); const shake = setInterval(() => { if (!o.still) show(hand, ++f % 2); if (f % 4 === 1) o.snd('shake'); }, 150);
    const key = (v) => { if (/^(Enter| )$/.test(v.key)) { v.preventDefault(); v.stopImmediatePropagation(); if (!v.repeat) go(); } };
    const hit = await new Promise((ok) => { const born = Date.now(); go = () => { if (Date.now() - born > 250) ok(true); }; el.onclick = (v) => { v.stopPropagation(); go(); }; root.addEventListener('keydown', key, true); const t = setInterval(() => { if (o.live()) return; clearInterval(t); ok(false); }, 200); el.stop = () => clearInterval(t); });
    clearInterval(shake); el.stop(); go = null; root.removeEventListener('keydown', key, true); el.onclick = (v) => v.stopPropagation(); if (!hit) return el.remove();
    // 던진다: 하나가 먼저 멈추고, 다른 하나는 조금 더 구른다
    el.style.cursor = 'default'; $('.dc-go').remove(); show(hand, 2); o.snd('throw'); w(420).then(() => { { const h = $('.dc-h'); if (h) h.remove(); }; });
    const dice = [...el.querySelectorAll('.dc-d')], sh = [...el.querySelectorAll('.dc-sh')], t0 = performance.now(), mir = !o.still && Math.random() < 0.5; $('.dc-3').hidden = false;
    const roll = (n) => new Promise((ok) => {
      const P = plan(n, e.d[n], q, mir); let down = false;
      const tick = () => {
        const t = o.still ? P.total : (performance.now() - t0) * (o.speed || 1), s = P.pose(t); draw(dice[n], sh[n], s, W / 2); if (!down && t >= P.roll) { down = true; o.snd('land'); }
        if (t < P.total && el.isConnected) return requestAnimationFrame(tick); ok();
      }; tick();
    });
    const one = roll(0), two = roll(1); await one;
    const left = goal - e.d[0]; $('.dc-s').innerHTML = left > 6 ? '…' : left > 1 ? `<b>${left}</b> 이상 필요!` : ''; await two;
    $('.dc-s').innerHTML = `${e.d[0]} + ${e.d[1]}${e.plus ? ` ${e.plus > 0 ? '+' : '−'} ${Math.abs(e.plus)}` : ''} = <b>${e.sum}</b>`; await w(o.long ? 1000 : 700); el.remove();
  }
  root.DICE = { toss, get wait() { return !!go; }, go() { if (go) go(); } };
})(typeof window !== 'undefined' ? window : globalThis);
