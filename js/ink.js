// 전투의 작은 효과: 회복 십자, 막는 불꽃, 피와 독. 체험판(trial1-ui.js)과 본 전투(fight-ui.js)가 함께 쓴다. (모양은 style-trial1.css의 .ink)
(function () {
  // 그림은 우리 화풍으로 받은 것이다: assets/fx/ink_*.webp
  const pic = (n) => `<img src="assets/fx/ink_${n}.webp" alt="">`, CROSS = pic('cross'), DROP = pic('drop'), BUB = pic('bubble'), POP = pic('pop'), GASH = pic('gash'), STAR = pic('star'), SWIRL = pic('swirl'), FUME = pic('fume'), SPARK = pic('spark'), EMBER = pic('ember'), SPLAT = pic('splat'), GLINT = pic('glint');
  const rnd = (i, n) => ((i * 61 + 17) % n) / n; // 늘 같은 흩어짐이라 화면마다 들쭉날쭉하지 않다
  function bit(cam, html, x, y, z, f, ms, o) { const e = document.createElement('i'); e.className = 'ink'; e.style.cssText = `left:${x - z / 2}px;top:${y - z / 2}px;width:${z}px;height:${z}px`; e.innerHTML = html; cam.append(e); e.animate(f, Object.assign({ duration: ms, fill: 'both', easing: 'ease-out' }, o)).onfinish = () => e.remove(); }
  // x, y는 발, h는 키, s는 게임 속도
  function heal(cam, x, y, h, s) {
    const e = document.createElement('i'); e.className = 'ink halo'; e.style.cssText = `left:${x - h * 0.42}px;top:${y - h * 0.95}px;width:${h * 0.84}px;height:${h}px`; cam.append(e); e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 1000 / s, fill: 'both' }).onfinish = () => e.remove();
    [[0, 0.5, 50], [-0.27, 0.34, 34], [0.27, 0.42, 38], [-0.17, 0.72, 26], [0.2, 0.75, 28], [0.02, 0.2, 24]].forEach(([a, b, z], i) => bit(cam, i > 2 ? GLINT : CROSS, x + a * h, y - b * h, z, [{ transform: 'translateY(18px) scale(.3)', opacity: 0 }, { transform: 'translateY(0) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-22px) scale(1)', opacity: 1, offset: 0.65 }, { transform: 'translateY(-52px) scale(.8)', opacity: 0 }], 950 / s, { delay: (i * 70) / s }));
  }
  // 내쉬는 입김. x, y는 입, z는 길이
  function breath(cam, x, y, z, s) {
    const e = document.createElement('i'); e.className = 'ink'; e.style.cssText = `left:${x - z * 0.05}px;top:${y - z * 0.58}px;width:${z}px;height:${z}px;transform-origin:5% 58%`; e.innerHTML = pic('breath'); cam.append(e);
    e.animate([{ transform: 'scale(.12, .3)', opacity: 0 }, { transform: 'scale(.6, .75)', opacity: 0.95, offset: 0.22 }, { transform: 'scale(1)', opacity: 0.9, offset: 0.55 }, { transform: `translate(${z * 0.16}px, ${-z * 0.06}px) scale(1.12, 1.05)`, opacity: 0 }], { duration: 1250 / s, fill: 'both', easing: 'ease-out' }).onfinish = () => e.remove();
  }
  // 무기가 방패에 튕기는 불꽃
  function spark(cam, x, y, z, s) {
    bit(cam, SPARK, x, y, z, [{ transform: 'scale(.3) rotate(-12deg)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.22 }, { transform: 'scale(1)', opacity: 1, offset: 0.6 }, { transform: 'scale(1.25) rotate(8deg)', opacity: 0 }], 420 / s);
    for (let i = 0; i < 5; i++) { const a = -2.7 + rnd(i, 5) * 2.4, d = z * (0.5 + rnd(i, 7) * 0.6); bit(cam, EMBER, x, y, z * (0.16 + (i % 3) * 0.05), [{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px)`, opacity: 1, offset: 0.5, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * d * 1.25}px, ${Math.sin(a) * d + z * 0.6}px)`, opacity: 0 }], 620 / s); }
  }
  // 피나 독이 몸을 깎는 순간
  function ooze(cam, x, y, h, kind, s) {
    if (kind !== 'blight') bit(cam, SPLAT, x, y, h * 0.3, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.05)', opacity: 0 }], 620 / s);
    for (let i = 0; i < 7; i++) { const z = 15 + (i % 3) * 7, dx = (rnd(i, 7) - 0.5) * h * 0.5, up = kind === 'blight'; bit(cam, up ? (i % 3 ? BUB : POP) : DROP, x + dx * 0.5, y + (up ? h * 0.12 : 0), z, up ? [{ transform: 'scale(.3)', opacity: 0 }, { transform: `translate(${dx * 0.5}px, ${-h * 0.2}px) scale(1.1)`, opacity: 1, offset: 0.4 }, { transform: `translate(${dx}px, ${-h * 0.45}px) scale(.7)`, opacity: 0 }] : [{ transform: 'scale(.4)', opacity: 1 }, { transform: `translate(${dx * 0.7}px, ${-h * 0.1}px)`, opacity: 1, offset: 0.3, easing: 'ease-in' }, { transform: `translate(${dx}px, ${h * 0.42}px)`, opacity: 0 }], 760 / s, { delay: (i * 35) / s }); }
  }
  // 걸려 있는 동안 몸에 붙는 표시
  const wound = `<span class="wd">${GASH}${[0, 1].map((i) => `<i style="animation-delay:${-i * 0.8}s">${DROP}</i>`).join('')}</span>`;
  const fume = `<span class="fu">${[0, 1, 2, 3].map((i) => `<i style="left:${[8, 62, 34, 84][i]}%;--z:${[34, 20, 16, 30][i]}px;animation-delay:${-i * 0.65}s">${i % 3 ? BUB : FUME}</i>`).join('')}</span>`;
  const dizzy = `<span class="dz"><b>${SWIRL}</b>${[0, 1, 2].map((i) => `<i style="animation-delay:${-i * 0.5}s">${STAR}</i>`).join('')}</span>`;
  for (const n of ['cross', 'glint', 'spark', 'ember', 'splat', 'drop', 'bubble', 'pop', 'breath']) new Image().src = `assets/fx/ink_${n}.webp`; // 처음 쓸 때 늦지 않게 미리 받는다
  window.INK = { heal, breath, spark, ooze, wound, fume, dizzy };
})();
