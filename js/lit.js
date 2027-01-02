/* 장소의 빛: 던전마다 빛이 어디서 무슨 색으로 오는지 적어 두고, 배경·인물·몬스터·그림자가 같은 빛을 받게 한다.
   인물 그림은 그대로 두고 테두리 빛, 그늘, 공기 색만 얹는다 (모양은 style-lit.css) */
(function (root) {
  const YD = (root.YD = root.YD || {});
  // lamp: 우리 편 쪽 등불 [색, 가로 %, 세로 %], sky: 적 쪽 빛 [색, 가로 %, 세로 %], mist: 먼 곳의 공기 색, dim: 그늘 색, line: 벽과 바닥이 만나는 높이(그림의 %)
  // edge: 적의 테두리 빛이 sky와 다를 때(붉은 빛은 「강한 공격」 표시와 헷갈린다), side: 등불이 오른쪽에 있으면 -1, up: 더 밝게
  const PLACES = {
    shallow: { lamp: ['#ffab5e', 12.2, 41.5], sky: ['#7fe3d2', 58, 24], mist: '#3f7f78', dim: '#0a1f20', line: 56.6 },
    archive: { lamp: ['#ffab5e', 12.6, 36.5], sky: ['#74d8c6', 58, 30], mist: '#2f6f68', dim: '#0a1b1b', line: 57.5 },
    pump: { lamp: ['#ff9d4c', 9.8, 45], sky: ['#8bd3d8', 65, 22], mist: '#47787c', dim: '#0c191c', line: 58 },
    salt: { lamp: ['#ffac62', 14, 40], sky: ['#a8d9ea', 56, 44], mist: '#45677a', dim: '#0c141c', line: 58 },
    garden: { lamp: ['#ffae60', 17, 36], sky: ['#93e0ac', 60, 28], mist: '#3b7757', dim: '#0a1b13', line: 57.2 },
    chapel: { lamp: ['#ffb872', 24.4, 50], sky: ['#c2a2e4', 58, 22], mist: '#574570', dim: '#140f1d', line: 58.8 },
    ship: { lamp: ['#ffab5e', 12.9, 34.7], sky: ['#80d8de', 71, 28], mist: '#2e686e', dim: '#0a191d', line: 57.2 },
    deep: { lamp: ['#ff9f50', 15.8, 54], sky: ['#d8593a', 62.8, 38], edge: '#8ea9c6', mist: '#2c3c4c', dim: '#080d15', line: 57.7 },
    ruin: { file: 'bt_ruin', lamp: ['#ffab5e', 14, 40], sky: ['#cfd3c0', 80, 32], mist: '#5d645c', dim: '#12130f', line: 56.6 }, // 튜토리얼의 첫 장소
    raid: { lamp: ['#ff9a5c'], sky: ['#7fd8c8'], mist: '#24504c', dim: '#0a1514', side: -1, up: 1.1 }, // 배경은 raid의 것을 쓰고 인물만 빛을 받는다
  };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), n = (v) => +v.toFixed(3);
  // 가림판(알파)을 한 가지 색으로 칠한다
  const ink = (c, o) => `<feColorMatrix type="matrix" values="0 0 0 0 ${rgb(c).map(n).join(' 0 0 0 0 ')} 0 0 0 ${n(o)} 0"`;
  // key: 빛을 받는 쪽, back: 반대쪽에서 살짝 비치는 빛. dx·dy: 빛의 반대 방향(빛이 왼쪽 위면 +, +). far: 뒷줄이면 공기 색이 섞이는 정도, wide: 몸 밖으로 나간 무기까지 담는다
  function filter(id, key, back, dx, dy, P, tone, far, wide) {
    const k = rgb(key), m = rgb(P.mist), lift = 1.19 * tone, row = [0, 1, 2].map((i) => { const a = lift * (0.93 + 0.1 * k[i]) * (1 - far); return [0, 1, 2].map((j) => (i === j ? n(a) : 0)).join(' ') + ` 0 ${n(m[i] * far * tone)}`; });
    const box = wide ? 'x="-55%" y="-40%" width="210%" height="150%"' : 'x="-4%" y="-4%" width="108%" height="108%"';
    return `<filter id="${id}" ${box} color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="${row.join(' ')} 0 0 0 1 0" result="c"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="s"/><feOffset in="s" dx="${n(-dx * 5)}" dy="${n(-dy * 4)}" result="a"/><feComposite in="SourceAlpha" in2="a" operator="out" result="b"/>${ink(P.dim, 0.7)} in="b" result="shade"/>
      <feOffset in="s" dx="${n(dx * 5)}" dy="${n(dy * 4)}" result="d"/><feComposite in="SourceAlpha" in2="d" operator="out" result="e"/>${ink(key, 0.2 * tone)} in="e" result="glow"/>
      <feOffset in="SourceAlpha" dx="${dx}" dy="${dy}" result="f"/><feComposite in="SourceAlpha" in2="f" operator="out" result="g"/>${ink(key, 0.86 * tone)} in="g" result="rim"/>
      <feOffset in="SourceAlpha" dx="${n(-dx * 0.7)}" dy="${n(dy * 0.3)}" result="h"/><feComposite in="SourceAlpha" in2="h" operator="out" result="i"/>${ink(back, 0.5 * tone)} in="i" result="rim2"/>
      <feMerge><feMergeNode in="c"/><feMergeNode in="shade"/><feMergeNode in="glow"/><feMergeNode in="rim2"/><feMergeNode in="rim"/></feMerge></filter>`;
  }
  const TONE = { dim: 0.93, dark: 0.8 };
  function svg(place, light) {
    const P = PLACES[place]; if (!P) return ''; const t = (TONE[light] || 1) * (P.up || 1), L = P.lamp[0], S = P.edge || P.sky[0], d = P.side || 1;
    return filter('lit-a', L, S, 2.5 * d, 1.7, P, t, 0, true) + filter('lit-ar', L, S, 2.3 * d, 1.6, P, t, 0.05, true) + filter('lit-f', S, L, 2.4, 2.2, P, t, 0) + filter('lit-fr', S, L, 2.2, 2, P, t, 0.07);
  }
  // 배경 한 벌: 그림, 흐린 그림(확대할 때), 등불과 빛줄기, 앞뒤 사이의 안개
  function room(place, A) {
    const P = PLACES[place]; if (!P || !P.line) return ''; const pic = A + 'scene/' + (P.file || 'bg_' + place), at = (q) => `left:${q[1]}%;top:${q[2]}%;--c:${q[0]}`;
    return `<div class="room" style="--ln:${-P.line}%"><b style="background-image:url(${pic}.jpg)"></b><i class="glow" style="${at(P.lamp)}"></i><i class="beam" style="${at(P.sky)}"></i><b class="soft" style="background-image:url(${pic}_s.jpg)"></b></div>`;
  }
  // 무대 안에 깐다: 뒷줄과 앞줄 사이에 옅은 안개 한 겹
  const mist = (place) => { const P = PLACES[place]; return P ? `<i class="mist" style="--c:${P.mist}"></i>` : ''; };
  // 사파리는 그림자 뿌리 안의 SVG 필터를 못 그리는 판이 있다. 그때는 색 있는 얇은 테두리로 대신한다(flat)
  const nav = root.navigator || {}, FLAT = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(nav.userAgent || '') || /iPhone|iPad/.test(nav.userAgent || '') || /[?&]flat/.test((root.location || {}).search || '');
  // 화면을 덮는 어두운 막은 작은 그림 한 장으로 구워 늘려 쓴다. CSS 그러데이션으로 두면 화면만 한 층이 겹겹이 쌓여, 그림 메모리가 적은 폰에서 한 장씩 빠지며 깜빡인다
  const baked = {}, keep = [], veil = (name, rx, ry, cx, cy, a, from, z) => {
    if (baked[name]) return baked[name]; const c = document.createElement('canvas'), W = c.width = 128, H = c.height = 64, g = c.getContext('2d'); g.translate(cx * W, cy * H); g.scale(rx * W, ry * H);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(from, a); q.addColorStop(1, z); g.fillStyle = q; g.fillRect(-9, -9, 18, 18);
    const src = c.toDataURL(), pic = new Image(); pic.src = src; keep.push(pic); return (baked[name] = `url(${src})`);
  };
  const veils = (app) => { for (const v of [['--v-act', 0.6, 0.62, 0.5, 0.58, '#06040233', 0, '#0604029e'], ['--v-lit', 0.8, 0.9, 0.46, 0.56, '#04020200', 0.55, '#04020288'], ['--v-dim', 0.66, 0.76, 0.42, 0.6, '#04020222', 0.4, '#040200c0'], ['--v-dark', 0.54, 0.62, 0.38, 0.64, '#04020070', 0.35, '#040200e4']]) app.style.setProperty(v[0], veil(...v)); };
  // 전투판에 빛을 켠다. 등불이 어두워지면 다시 부른다
  function on(app, place, light) {
    const P = PLACES[place]; app.classList.toggle('lit', !!P); app.classList.toggle('flat', !!P && FLAT); if (!P) return; if (!app.style.getPropertyValue('--v-act')) veils(app);
    if (FLAT) { app.style.setProperty('--lk', P.lamp[0]); app.style.setProperty('--lb', P.edge || P.sky[0]); return; }
    let d = app.querySelector('#lits'); if (!d) { d = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); d.id = 'lits'; d.setAttribute('width', 0); d.setAttribute('height', 0); d.style.position = 'absolute'; app.prepend(d); }
    const k = place + (light || ''); if (d.dataset.k === k) return; d.dataset.k = k; d.innerHTML = svg(place, light);
  }
  // 전투판 밖(출발 화면)에서 인물에게 같은 빛을 입힐 때 그 칸 안에 넣는 조각
  const tag = (place) => (FLAT || !PLACES[place] ? '' : `<svg class="lits" width="0" height="0" style="position:absolute">${svg(place)}</svg>`);
  YD.lit = { PLACES, room, mist, on, tag, has: (p) => !!PLACES[p] };
})(typeof window !== 'undefined' ? window : globalThis);
