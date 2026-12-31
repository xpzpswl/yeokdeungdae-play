// 장면 바꾸기: 굵은 먹붓이 화면을 쓸어 덮었다가 걷힌다. 지도와 전투를 잇는다. 누르면 바로 넘어간다
// 장면 전환은 배속을 켜도 늘 같은 빠르기다. 급하면 눌러서 넘긴다
(function (root) {
  const YD = root.YD, FX = { speed: 1 };
  const box = document.createElement('div'); box.id = 'cut'; box.hidden = true; document.body.insertBefore(box, document.getElementById('toast'));
  const INKS = { ink: ['cut_edge', '#080706'], red: ['cut_edge_r', '#4a0e0a'] };
  let slab = null, playing = null, dir = 1;
  // --- 건너뛰기: 연출 하나가 도는 동안 누르면 남은 기다림과 움직임을 끝낸다 ---
  function scene() {
    let go; const s = { t0: performance.now(), skip: false, anims: new Set(), end: new Promise((r) => { go = r; }) };
    s.w = (ms) => (s.skip ? Promise.resolve() : Promise.race([new Promise((r) => setTimeout(r, ms / FX.speed)), s.end]));
    s.run = (el, frames, ms, o) => { // 움직임 하나. 넘기면 끝 모습으로 간다
      const a = el.animate(frames, Object.assign({ duration: ms / FX.speed, easing: 'ease-out', fill: 'both' }, o, o && o.delay ? { delay: o.delay / FX.speed } : {}));
      s.anims.add(a); if (s.skip) a.finish(); return a.finished.catch(() => {});
    };
    s.jump = () => { if (s.skip) return; s.skip = true; s.anims.forEach((a) => { try { a.finish(); } catch (e) { /* 이미 끝났다 */ } }); go(); };
    s.close = () => { if (playing === s) playing = null; };
    playing = s; return s;
  }
  // lock: 눌러도 넘어가지 않는 장면(전투 승리와 닦기). 누름은 삼키기만 한다
  const EARLY = 500; // 걷거나 때리려고 누르던 손가락에 연출이 넘어가지 않게, 처음 잠깐은 누름을 흘려보낸다
  const eat = (e) => { if (!playing || !document.getElementById('modal').hidden || (e.type === 'keydown' && !/^(Enter| |Escape|Spacebar)$/.test(e.key))) return; e.stopPropagation(); e.preventDefault(); if (!playing.lock && e.type !== 'click' && performance.now() - playing.t0 > EARLY) playing.jump(); };
  ['pointerdown', 'click', 'keydown'].forEach((t) => document.addEventListener(t, eat, true));

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 덮기: 비스듬한 붓질 세 번이 엇갈려 지나간다. from 1 = 오른쪽부터, -1 = 왼쪽부터. brush: 붓이 지나갈 때마다 부른다(소리)
  const LAG = [0, 90, 190], STROKE = 330;
  async function cover(s, tone, from, ms, brush) {
    const [pic, color] = INKS[tone] || INKS.ink, k = (ms || 520) / 520; dir = from || 1;
    box.innerHTML = `<div class="fan">${LAG.map((_, i) => `<div class="slab n${i}" style="--c:${color}"><img src="assets/fx/${pic}.webp" alt=""><i></i><img class="r" src="assets/fx/${pic}.webp" alt=""></div>`).join('')}</div>`; box.hidden = false; slab = box.firstChild;
    if (still()) return s.run(slab, [{ opacity: 0 }, { opacity: 1 }], 250);
    await Promise.all([...slab.children].map((e, i) => { if (brush) s.w(LAG[i] * k + 30).then(() => { if (!s.skip) brush(i); }); return s.run(e, [{ transform: `translateX(${way(i) * 100}%)` }, { transform: 'none' }], STROKE * k, { delay: LAG[i] * k, easing: 'cubic-bezier(.45,0,.2,1)' }); }));
  }
  const way = (i) => (i === 1 ? -dir : dir); // 가운데 붓은 거꾸로 지나간다
  async function lift(s, ms) {
    if (!slab) return; const me = slab, k = (ms || 760) / 760;
    if (still()) await s.run(me, [{ opacity: 1 }, { opacity: 0 }], 250);
    else await Promise.all([...me.children].map((e, i) => s.run(e, [{ transform: 'none' }, { transform: `translateX(${-way(i) * 100}%)` }], 560 * k, { delay: [100, 0, 200][i] * k, easing: 'cubic-bezier(.6,0,.35,1)' })));
    if (slab === me) clear();
  }
  // 누를 때까지 기다린다
  async function hold() { const was = playing, s = scene(); s.t0 = 0; await s.end; s.close(); playing = was; }
  const clear = () => { slab = null; box.hidden = true; box.innerHTML = ''; };
  function stop() { if (playing) { playing.jump(); playing = null; } clear(); }
  YD.cut = { scene, cover, lift, hold, stop, get on() { return !!playing; } };
})(window);
