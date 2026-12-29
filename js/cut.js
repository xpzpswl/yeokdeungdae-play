// 장면 바꾸기: 굵은 먹붓이 화면을 쓸어 덮었다가 걷힌다. 지도와 전투를 잇는다. 누르면 바로 넘어간다
(function (root) {
  const YD = root.YD, FX = YD.fx;
  const box = document.createElement('div'); box.id = 'cut'; box.hidden = true; document.body.insertBefore(box, document.getElementById('toast'));
  const INKS = { ink: ['cut_edge', '#080706'], red: ['cut_edge_r', '#4a0e0a'] };
  let slab = null, playing = null, dir = 1;
  // --- 건너뛰기: 연출 하나가 도는 동안 누르면 남은 기다림과 움직임을 끝낸다 ---
  function scene() {
    let go; const s = { skip: false, anims: new Set(), end: new Promise((r) => { go = r; }) };
    s.w = (ms) => (s.skip ? Promise.resolve() : Promise.race([new Promise((r) => setTimeout(r, ms / FX.speed)), s.end]));
    s.run = (el, frames, ms, o) => { // 움직임 하나. 넘기면 끝 모습으로 간다
      const a = el.animate(frames, Object.assign({ duration: ms / FX.speed, easing: 'ease-out', fill: 'both' }, o, o && o.delay ? { delay: o.delay / FX.speed } : {}));
      s.anims.add(a); if (s.skip) a.finish(); return a.finished.catch(() => {});
    };
    s.jump = () => { if (s.skip) return; s.skip = true; s.anims.forEach((a) => { try { a.finish(); } catch (e) { /* 이미 끝났다 */ } }); go(); };
    s.close = () => { if (playing === s) playing = null; };
    playing = s; return s;
  }
  const eat = (e) => { if (!playing || !document.getElementById('modal').hidden || (e.type === 'keydown' && !/^(Enter| |Escape|Spacebar)$/.test(e.key))) return; e.stopPropagation(); e.preventDefault(); if (e.type !== 'click') playing.jump(); };
  ['pointerdown', 'click', 'keydown'].forEach((t) => document.addEventListener(t, eat, true));

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 덮기: from 1 = 오른쪽에서 왼쪽으로, -1 = 왼쪽에서 오른쪽으로
  async function cover(s, tone, from, ms) {
    const [pic, color] = INKS[tone] || INKS.ink; dir = from || 1;
    box.innerHTML = `<div class="slab" style="--c:${color}"><img src="assets/fx/${pic}.webp" alt=""><i></i><img class="r" src="assets/fx/${pic}.webp" alt=""></div>`; box.hidden = false; slab = box.firstChild;
    if (still()) return s.run(slab, [{ opacity: 0 }, { opacity: 1 }], 250);
    await s.run(slab, [{ transform: `translateX(${dir * 100}%)` }, { transform: 'none' }], ms || 420, { easing: 'cubic-bezier(.5,0,.3,1)' });
  }
  async function lift(s, ms) {
    if (!slab) return; const me = slab;
    if (still()) await s.run(me, [{ opacity: 1 }, { opacity: 0 }], 250);
    else await s.run(me, [{ transform: 'none' }, { transform: `translateX(${-dir * 100}%)` }], ms || 480, { easing: 'cubic-bezier(.6,0,.4,1)' });
    if (slab === me) clear();
  }
  // 누를 때까지 기다린다
  async function hold() { const was = playing, s = scene(); await s.end; s.close(); playing = was; }
  const clear = () => { slab = null; box.hidden = true; box.innerHTML = ''; };
  function stop() { if (playing) { playing.jump(); playing = null; } clear(); }
  YD.cut = { scene, cover, lift, hold, stop, get on() { return !!playing; } };
})(window);
