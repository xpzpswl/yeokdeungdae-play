// 체험판 1 화면과 조작: 장비를 누르고 → (기술) → 대상을 누른다
(function () {
  const T = window.TRIAL1, { GEAR, HERO, FOE } = T, app = document.getElementById('app'), A = 'assets/', $ = (id) => document.getElementById(id);
  const w = (ms) => new Promise((r) => setTimeout(r, ms / speed)), speed = +(new URLSearchParams(location.search).get('speed') || 1);
  const ga = (n) => n + ((n.charCodeAt(n.length - 1) - 44032) % 28 ? '이' : '가');
  const josa = (n) => n + ((n.charCodeAt(n.length - 1) - 44032) % 28 ? '을' : '를');
  const icon = (id) => `<img src="${A}icons/${id}.webp" alt="" draggable="false">`, dia = (n) => '<i class="d"></i>'.repeat(n);
  let S, sel = null, busy = false, els = {}, rolled = 0, tip = 0, W = 1280, muted = false, token = 0, up = {}, wear = { knight: 'w_great', rogue: 'w_twin', archer: 'w_long', priest: 'w_bell' }, who1 = 'knight', grade = 3, tint = 3;
  // 이야기(trial1-story.js)가 쓰는 것: grades 사람마다 다른 등급, guide 지금 눌러야 할 것, waiter 행동이 끝나기를 기다린다
  let grades = null, guide = null, waiter = null, tale = false; const gOf = (id) => (grades ? grades[id] : grade), done = () => { const f = waiter; waiter = null; if (f) f(); };

  // ---------- 화면 맞춤: 세로로 들면 옆으로 돌려 그린다 ----------
  function fit() {
    const iw = innerWidth, ih = innerHeight, turn = ih > iw, a = turn ? ih : iw, b = turn ? iw : ih;
    W = Math.round(Math.max(1280, Math.min(1560, (a / b) * 720)));
    const k = Math.min(a / W, b / 720), x = (a - W * k) / 2, y = (b - 720 * k) / 2;
    app.style.setProperty('--w', W + 'px');
    app.style.transform = turn ? `translate(${iw - y}px, ${x}px) rotate(90deg) scale(${k})` : `translate(${x}px, ${y}px) scale(${k})`;
    if (S) { place(); zone(); }
  }
  // ---------- 소리 ----------
  const bank = {};
  function snd(n, v) { if (muted) return; try { const a = (bank[n] = bank[n] || new Audio(`${A}audio/${n}.mp3`)); a.currentTime = 0; a.volume = v || 0.7; const p = a.play(); if (p) p.catch(() => {}); } catch (e) { /* 소리가 없어도 된다 */ } }
  let bgm;
  const music = () => { if (!bgm) { bgm = new Audio(`${A}audio/bgm_battle.mp3`); bgm.loop = true; bgm.volume = 0.3; } if (muted) bgm.pause(); else bgm.play().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (bgm) { if (document.hidden) bgm.pause(); else if (!muted) bgm.play().catch(() => {}); } });

  // ---------- 그리기 ----------
  const SPOT = { f: [[], [[440, 470]], [[512, 402], [388, 545]], [[525, 385], [455, 465], [385, 548]], [[505, 380], [440, 432], [475, 490], [380, 548]]], b: [[], [[180, 470]], [[240, 402], [112, 545]], [[250, 385], [178, 465], [105, 548]], [[245, 380], [165, 432], [215, 490], [95, 548]]] };
  const FOES = { giant: [945, 402, 300], hound: [800, 545, 215], bell: [1108, 535, 235] };
  function build() {
    app.innerHTML = `${GLOW}<div id="cam"><div class="wall"></div><div class="floor"><div></div></div><svg id="zone" viewBox="0 0 1280 720"></svg><div id="dim"></div><div id="stage"></div></div>
      <div id="top"><span id="rd"></span><button id="snd">소리 켬</button><a href="index.html">나가기</a></div><div id="pow"></div><button id="end">차례 넘기기</button>
      <div id="hand"></div><div id="pick"></div><div id="ban"></div><div id="cap"></div><div id="roll"><h2>버틸 확률 <b id="pc"></b></h2><div id="lns"></div><div id="bar"></div></div><div id="log"></div>`;
    els = {};
    app.onclick = (v) => { if (open && !v.composedPath().some((x) => x.classList && x.classList.contains('foe'))) { open = null; if (!busy) draw(); } };
    S.heroes.concat(S.foes).forEach((u) => {
      const e = document.createElement('div');
      e.className = 'un' + (u.foe ? ' foe' : wear[u.id] ? ' rigged' : ''); e.dataset.id = u.id;
      e.innerHTML = `<i class="sh"></i><div class="b">${pics(u)}</div><div class="foot"><div class="hp"><u></u></div><div class="nm"></div></div><div class="tg"></div>${u.foe ? '<div class="it"></div>' : ''}<div class="hitbox"></div>`;
      e.onclick = (v) => (sel ? aim(near(v) || u.id) : tell(u.id));
      $('stage').append(e); els[u.id] = e; pose(u.id, 'idle');
    });
    $('hand').innerHTML = S.heroes.map((h) => `<div class="own" data-own="${h.id}"><img src="${A}chars/${h.id}_face.webp" alt="">${HERO[h.id].gear.map((g) => `<button class="ic" data-g="${g}" aria-label="${GEAR[g].name}">${icon(g)}</button>`).join('')}</div>`).join('');
    $('hand').onclick = (e) => { const b = e.target.closest('.ic'); if (b) choose(b.dataset.g); };
    $('end').onclick = finish;
    $('snd').onclick = () => { muted = !muted; $('snd').textContent = muted ? '소리 끔' : '소리 켬'; music(); };
    $('snd').textContent = muted ? '소리 끔' : '소리 켬';
    place(); draw();
  }
  // 나이트는 무기를 따로 그린다: 빈손 몸 위에 무기를 얹고, 맨 위에 주먹을 다시 얹는다(640칸 그림 기준). dir 0 = 위, 90 = 앞
  const BODY = {
    down: { hand: [154, 290], dir: 182, cut: 1 }, tall: { hand: [79, 220], dir: 0 }, hurt: { hand: [92, 408], dir: 229, cut: 1 }, hurtup: { body: 'hurt', hand: [90, 404], dir: 338, back: 1 },
    guard: { hand: [127, 453], dir: 298, back: 1 }, kneel: { hand: [589, 295], dir: 180, floor: 1 }, // floor: 끝이 땅에 박히게 쥐는 자리를 맞춘다
    // 색 막대를 쥔 그림에서 재어 얻은 값(rod.mjs). 무기는 손 뒤로 지나간다
    raise: { hand: [133, 102], dir: 306, back: 1, dx: -67 }, strike: { hand: [494, 361], dir: 103.3, back: 1 }, lunge: { hand: [505, 352], dir: 89.6, back: 1 }, // dx: 앞발이 같은 자리에 남게 옮긴다
  };
  const HOLD = { w_bar: { far: 0.69, grip: [254, 402], size: 0.8, idle: 'down', attack: 'strike', raise: 'raise' }, w_hinge: { far: 0.71, grip: [256, 420], size: 0.8, idle: 'down', attack: 'strike', raise: 'raise' }, w_great: { up: 13, far: 0.82, grip: [254, 392], size: 0.92, idle: 'down', attack: 'strike', raise: 'raise', edge: 1 }, w_lance: { far: 0.91, grip: [256, 440], size: 0.93, idle: 'tall', attack: 'lunge', hurt: 'hurtup' } };
  // 핀은 두 손에 하나씩 든다: h = [가까운 손(오른손), 먼 손(왼손)], 손마다 [x, y, 각도, 뒤집기(1: 낫만, 없음: 배부른 칼만, 2: 안 뒤집음, 3: 둘 다)]
  const TWO = {
    idle: { h: [[189, 406, 225, 1], [453, 408, 135]] }, raise: { h: [[128, 367, 221, 1], [507, 324, 22]] }, attack: { dx: 4, h: [[512, 379, 95], [135, 460, 224, 2]] }, hurt: { h: [[103, 365, 216, 1], [536, 156, 154, 3]] },
    kneel: { h: [[131, 436, 219, 1], [548, 612, 84, 3]] }, // 주먹으로 땅을 짚고 무기는 옆으로 쥔다
  };
  Object.assign(HOLD, { w_twin: { belly: 1, /* 배가 부른 바깥쪽이 날이라 낫과 반대로 쥔다 */ far: 0.58, grip: [255, 372], size: 0.5, raise: 1 }, w_venom: { far: 0.57, grip: [256, 372], size: 0.5, raise: 1 }, w_sickle: { far: 0.6, lie: 72, grip: [263, 408], size: 0.5, raise: 1 } });
  // 실비: bow = 활을 쥔 손 [x, y, 각도], s = 시위를 건 손가락 자리(없으면 시위가 곧다), bend = 활이 휜 정도
  const ARCH = {
    idle: { bow: [480, 282, 0], slim: 0.75 }, raise: { bow: [512, 200, 0], s: [433, 185], ar: 1 }, draw: { bow: [539, 198, 0], s: [277, 174], ar: 1, bend: 1 }, attack: { bow: [549, 201, 0] }, hurt: { bow: [525, 346, 37.7] }, kneel: { bow: [529, 496, 0], low: 38, k: 0.8 },
  };
  // 아네사: hand = 지팡이를 쥔 자리, dir = 각도, floor = 끝이 땅에 닿게 쥔다, at = 지팡이의 어디를 쥐는가(0 머리, 1 끝)
  const PRIE = {
    idle: { hand: [506, 352], dir: 1.5, floor: 1 }, raise: { hand: [210, 91], dir: 289.5, at: 0.8, turn: 1 }, attack: { dx: 75, hand: [426, 376], dir: 95.8, at: 0.8 }, heal: { hand: [570, 193], dir: 0, floor: 1 }, hurt: { hand: [548, 293], dir: 9.5, floor: 1 }, kneel: { hand: [521, 313], dir: 0, floor: 1 },
  };
  Object.assign(HOLD, { w_long: { far: 0.36, grip: [313, 254], tip: [[186, 26], [189, 480]], size: 0.85, raise: 1 }, w_fan: { arrow: 325, far: 0.36, grip: [279, 254], tip: [[165, 29], [164, 479]], size: 0.85, raise: 1 }, w_bell: { far: 0.88, x: 255, top: 15, end: 495, size: 1.2, raise: 1 }, w_iron: { far: 0.88, x: 255, top: 12, end: 498, size: 1.2, raise: 1 }, w_censer: { far: 0.88, hang: [283, 50], x: 250, top: 13, end: 495, size: 1.2, raise: 1 } });
  const SETS = { rogue: TWO, archer: ARCH, priest: PRIE };
  // 등급의 빛: 무기 그림을 흐리게 번진 한 장을 무기 뒤에 깐다. 일반은 빛이 없다
  const GRADE = [['일반', '#f1ece0'], ['고급', '#6fe05a'], ['희귀', '#4fa8ff'], ['영웅', '#b45cff'], ['전설', '#ff9a1f']];
  const GLOW = `<svg width="0" height="0" style="position:absolute">${GRADE.slice(1).map(([, c], i) => `<filter id="gr${i + 1}" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="2" result="m"/><feGaussianBlur in="m" stdDeviation="9" result="n"/><feGaussianBlur in="m" stdDeviation="26" result="w"/><feFlood flood-color="${c}"/><feComposite in2="n" operator="in" result="a"/><feFlood flood-color="${c}"/><feComposite in2="w" operator="in" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="a"/></feMerge></filter>`).join('')}<filter id="ol" x="-60%" y="-40%" width="220%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="2" result="m"/><feGaussianBlur in="m" stdDeviation="2" result="n"/><feFlood flood-color="#efe0bd"/><feComposite in2="n" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></svg>`;
  function layer(who, p, gr, back, front, dx) { // 뒤에서부터: 빛, 무기, 몸, (시위와 화살)
    return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g${dx ? ` transform="translate(${dx} 0)"` : ''}>${gr ? `<g class="glow" style="--g:${0.6 + gr * 0.1}"><g filter="url(#gr${gr})">${back}</g></g>` : ''}<g filter="url(#ol)">${back}<image href="${A}rig/${who}_${p}.webp" width="640" height="640"/>${front || ''}</g></g></svg>`;
  }
  function rigBow(wp, p, gr) {
    const B = ARCH[p], a = B.low ? Object.assign({}, HOLD[wp], { grip: [HOLD[wp].grip[0], HOLD[wp].grip[1] + B.low], size: HOLD[wp].size * B.k }) : HOLD[wp], // low: 손잡이 아래쪽을 쥐고 활 끝을 땅에 짚는다
      [hx, hy, d] = B.bow, t = (d * Math.PI) / 180, kx = a.size * (B.bend ? 1.16 : B.slim || 1), ky = a.size * (B.bend ? 0.95 : 1);
    const P = ([x, y]) => { const u = (x - a.grip[0]) * kx, v = (y - a.grip[1]) * ky; return [hx + u * Math.cos(t) - v * Math.sin(t), hy + u * Math.sin(t) + v * Math.cos(t)]; }, [A1, B1] = a.tip.map(P), m = B.s || [(A1[0] + B1[0]) / 2, (A1[1] + B1[1]) / 2];
    const line = [A1, m, B1].map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' '), str = `<polyline class="bs" points="${line}" fill="none" stroke="#14100d" stroke-width="5.5"/><polyline class="bs" points="${line}" fill="none" stroke="#a8967a" stroke-width="2.4"/>`;
    const an = B.ar && (Math.atan2(hy - 18 - m[1], hx - m[0]) * 180) / Math.PI, L = a.arrow || 300, arrow = B.ar ? `<g transform="translate(${m}) rotate(${an})"><path d="M-6 0H${L}" stroke="#14100d" stroke-width="11"/><path d="M-4 0H${L}" stroke="#7a5a3a" stroke-width="4.5"/><path d="M${L - 6} -11L${L + 26} 0L${L - 6} 11L${L + 2} 0Z" fill="#c3bda9" stroke="#14100d" stroke-width="5" stroke-linejoin="round"/><path d="M2 0L-9 -11H3L8 -6L11 -11H20L31 0L20 11H11L8 6L3 11H-9Z" fill="#a89777" stroke="#14100d" stroke-width="4.5" stroke-linejoin="round"/></g>` : '';
    const put = (x) => `<g transform="translate(${hx} ${hy}) rotate(${d}) scale(${kx} ${ky}) translate(${-a.grip[0]} ${-a.grip[1]})">${x}</g>`, img = `<image href="${A}arms/${wp}.webp" width="512" height="512"/>`, bow = put(img);
    const up = a.grip[1] - 48, dn = a.grip[1] + 48, limbs = put(`<svg width="512" height="${up}">${img}</svg><svg y="${dn}" width="512" height="${512 - dn}" viewBox="0 ${dn} 512 ${512 - dn}">${img}</svg>`); // 손에 쥔 가운데만 손가락이 덮고, 위아래 활대는 몸 앞에 온다
    return layer('archer', p, gr, bow, limbs + str + arrow, B.dx); // 가슴이 우리 쪽을 보고 먼 팔로 활을 드니, 시위는 늘 팔 앞(안쪽)에 보인다
  }
  function rigPole(wp, p, gr) {
    const a = HOLD[wp], B = PRIE[p], z = B.floor ? a.size : a.size * 0.9, gy = B.floor ? a.end - (629 - B.hand[1]) / Math.cos((B.dir * Math.PI) / 180) / z : a.top + (a.end - a.top) * B.at;
    // 향로는 갈고리에 매달려 늘 아래로 늘어진다. 내려치면 앞으로 흔들렸다 돌아온다(css .pot)
    const t = (B.dir * Math.PI) / 180, u = a.hang && (a.hang[0] - a.x) * z * (B.turn ? -1 : 1), v = a.hang && (a.hang[1] - gy) * z, pot = a.hang ? `<g transform="translate(${B.hand[0] + u * Math.cos(t) - v * Math.sin(t)} ${B.hand[1] + u * Math.sin(t) + v * Math.cos(t)})"><g class="pot"><image href="${A}arms/${wp}_pot.webp" width="512" height="512" transform="scale(${z}) translate(${-a.hang[0]} ${-a.hang[1]})"/></g></g>` : '';
    return layer('priest', p, gr, `<g transform="translate(${B.hand}) rotate(${B.dir}) scale(${z}) translate(${-a.x} ${-gy})${a.hang && B.turn ? ` translate(${a.x * 2} 0) scale(-1 1)` : ''}"><image href="${A}arms/${wp}.webp" width="512" height="512"/></g>` + pot, '', B.dx);
  }
  function rig(wp, p, gr = gOf(GEAR[wp].own)) {
    if (GEAR[wp].own === 'archer') return rigBow(wp, p, gr); if (GEAR[wp].own === 'priest') return rigPole(wp, p, gr);
    if ((GEAR[wp] || {}).own === 'rogue') {
      const a = HOLD[wp], B = TWO[p], one = ([x, y, d, f]) => `<g transform="translate(${x} ${y}) rotate(${d === 84 && a.lie || d}) scale(${a.size}) translate(${-a.grip[0]} ${-a.grip[1]})${(a.belly ? !f || f === 3 : f === 1 || f === 3) ? ` translate(${a.grip[0] * 2} 0) scale(-1 1)` : ''}"><image href="${A}arms/${wp}.webp" width="512" height="512"/></g>`, arms = one(B.h[1]) + one(B.h[0]);
      return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g${B.dx ? ` transform="translate(${B.dx} 0)"` : ''}>${gr ? `<g class="glow" style="--g:${0.6 + gr * 0.1}"><g filter="url(#gr${gr})">${arms}</g></g>` : ''}<g filter="url(#ol)">${arms}<image href="${A}rig/rogue_${p}.webp" width="640" height="640"/></g></g></svg>`;
    }
    const a = HOLD[wp], name = a[p] || p, B = BODY[name], gy = B.floor ? 16 + (634 - B.hand[1]) / a.size : a.grip[1] + (p === 'raise' && a.up || 0), im = (s) => `<image href="${A}rig/knight_${B.body || name}${s}.webp" width="640" height="640"/>`;
    // 한쪽만 날인 칼은 치켜들고 벨 때 뒤집어 날이 앞과 아래를 보게 한다
    const flip = a.edge && (p === 'attack' || p === 'raise') ? ` translate(${a.grip[0] * 2} 0) scale(-1 1)` : '';
    const at0 = `transform="translate(${B.hand}) rotate(${B.dir}) scale(${a.size}) translate(${-a.grip[0]} ${-gy})${flip}"`, blade = `<svg width="512" height="${B.cut ? a.grip[1] + 12 : 512}"><image href="${A}arms/${wp}.webp" width="512" height="512"/></svg>`;
    const glow = gr ? `<g class="glow" style="--g:${0.6 + gr * 0.1}" ${at0}><g filter="url(#gr${gr})">${blade}</g></g>` : '', arm = `<g ${at0}>${blade}</g>`; // 빛은 맨 뒤에, 밝은 테두리는 사람과 무기에만
    return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g${B.dx ? ` transform="translate(${B.dx} 0)"` : ''}>${glow}<g filter="url(#ol)">${B.back ? arm + im('') : im('') + arm + im('_f')}</g></g></svg>`;
  }
  const pics = (u) => {
    if (u.id === 'knight') return ['idle', 'raise', 'attack', 'hurt', 'guard', 'kneel'].filter((p) => p !== 'raise' || HOLD[HERO.knight.gear[0]].raise).map((p) => rig(HERO.knight.gear[0], p)).join('');
    if (SETS[u.id]) return Object.keys(SETS[u.id]).map((p) => rig(HERO[u.id].gear[0], p)).join('');
    const l = u.foe ? { idle: '', attack: '_attack', hurt: '_hurt' } : { idle: 'idle', attack: 'attack', hurt: 'hurt', kneel: 'kneel' }; if (u.id === 'giant') Object.assign(l, { windup: '_windup', slam: '_slam' });
    return Object.keys(l).map((p) => `<img class="pic" data-p="${p}" alt="" src="${u.foe ? `${A}foes/${FOE[u.id].pic}` : `${A}chars/${u.id}_`}${l[p]}.webp">`).join('');
  };
  // 치명타 잔상: 움직인 자리에 먹그림자가 남았다가 스르륵 사라진다
  let echo = null;
  function ghost(id, dx, op, ms) { // dx: 몸보다 이만큼 뒤에서 따라붙는다
    const el = els[id], pic = el.querySelector('.b .pic.on'); if (!pic) return;
    const t = getComputedStyle(el.querySelector('.b')).transform, base = t === 'none' ? '' : t, e = document.createElement('div'), c = pic.cloneNode(true); c.querySelectorAll('.glow').forEach((g) => g.remove());
    e.className = 'ghost'; e.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;z-index:${(+el.style.zIndex || 0) - 1};--c:${gOf(id) ? GRADE[gOf(id)][1] : '#efe0bd'}`; e.append(c); el.parentNode.append(e);
    e.animate([{ transform: `translateX(${dx}px) ${base}`, opacity: op }, { transform: `translateX(${dx * 0.8}px) ${base}`, opacity: op * 0.85, offset: 0.35 }, { transform: `translateX(${dx * 0.25}px) ${base}`, opacity: 0 }], { duration: ms / speed, easing: 'ease-in-out' }).onfinish = () => e.remove();
  }
  function haunt(id) { // 움직이는 동안 일정한 거리마다 하나씩 남긴다
    echo = id; let last = null, t0 = 0;
    (function step(t) {
      if (echo !== id || !els[id]) return; requestAnimationFrame(step); if (!t || t - t0 < 30 / speed) return;
      const x = els[id].offsetLeft, y = els[id].offsetTop; if (last && Math.hypot(x - last[0], y - last[1]) > 44) { ghost(id, 0, 0.55, 560); t0 = t; last = [x, y]; } else if (!last) last = [x, y];
    })();
  }
  function pose(id, p) { if (echo === id && p === 'attack') { ghost(id, -14, 0.6, 480); setTimeout(() => { if (echo === id) (id === 'archer' ? [0.35] : [1, 2, 3]).forEach((i) => ghost(id, -62 * i, 0.72 - i * 0.16, 400 + i * 90)); }, 20 / speed); } const l = [...els[id].querySelectorAll('.b .pic')]; if (!l.some((i) => i.dataset.p === p)) p = 'idle'; l.forEach((i) => i.classList.toggle('on', i.dataset.p === p)); }
  function home(id) {
    if (FOES[id]) { const [x, y, h] = FOES[id]; return [x + (W - 1280) * 0.75, y, h]; }
    const u = T.find(S, id), l = T.living(S.heroes).filter((h) => h.row === u.row), s = SPOT[u.row][l.length] || [[300, 470]], p = s[Math.max(0, l.indexOf(u))] || s[0];
    return [p[0] + (W - 1280) * 0.2, p[1], 150 + p[1] * 0.155];
  }
  function put(id, x, y, h, z) { const e = els[id]; e.style.cssText = `left:${x - h / 2}px;top:${y - h * 0.965}px;width:${h}px;height:${h}px;z-index:${z || y}`; e.pos = [x, y, h]; }
  function place() { S.heroes.concat(S.foes).forEach((u) => { if (!u.dead && els[u.id]) put(u.id, ...home(u.id)); }); }
  function zone() {
    const dx = (W - 1280) * 0.2;
    const poly = (pts, name, tx) => `<polygon points="${pts.map(([x, y]) => `${x + dx},${y}`).join(' ')}"/><text x="${tx + dx}" y="608">${name}</text>`;
    $('zone').innerHTML = poly([[100, 362], [305, 362], [288, 585], [30, 585]], '뒷줄', 34) + poly([[330, 362], [580, 362], [580, 585], [312, 585]], '앞줄', 316);
  }
  const who = (id) => HERO[id].name;
  // 적 머리 위: 노리는 사람의 얼굴, 기술 이름, 피해만. 자세한 것은 적을 누르면 나온다
  const rate = (f) => (f.slow ? 0.5 : 1) * (T.rallied(S) ? 1.3 : 1) * T.fury(S), hurts = (f) => f.act.dmg.map((n) => Math.round(n * rate(f))).join('~');
  function marks(f) { // 정면으로 맞는 사람들
    const a = f.act, l = T.living(S.heroes), r = l.filter((h) => h.row === a.to), m = a.who && T.find(S, a.who);
    if (T.dark(S, f)) return [];
    if (a.to === 'one') return m && !m.dead ? [m] : []; if (a.to === 'all') return l;
    return a.run ? r : [m && !m.dead && m.row === a.to ? m : r[0]].filter(Boolean);
  }
  function intent(f) {
    const a = f.act; if (!a || a.to === 'none') return ''; if (a.to === 'charge') return '힘을 모은다'; if (a.to === 'rally') return '종을 울린다';
    const m = a.to === 'all' ? [] : marks(f);
    return `${m.map((h) => `<img src="${A}chars/${h.id}_face.webp" alt="${h.name}">`).join('') || (!T.dark(S, f) ? '' : a.hide ? '<i>?</i>' : `<s>${(a.row || a.to) === 'f' ? '앞줄' : '뒷줄'}</s>`)}${a.n} <b>${hurts(f)}</b>`;
  }
  // 센 공격: 힘을 모으거나, 모두를 치거나, 피해가 큰 것.
  const mad = (f) => !f.dead && !!f.act && (f.act.to === 'charge' || f.act.to === 'all' || (!!f.act.dmg && f.act.dmg[1] * rate(f) >= 23));
  // 적이나 예고 칸을 누르면 그 자리에서 펼쳐진다. 다시 누르거나 다른 곳을 누르면 접힌다
  let open = null; const last = (g) => GEAR[g].name.split(' ').pop();
  function more(f) {
    const a = f.act, row = (k, t) => (t ? `<p>${k ? `<em>${k}</em>` : ''}${t}</p>` : '');
    if (a.to === 'charge') return row('', '다음 차례에 모두를 친다') + row('막는 법', '비틀거리게 하면 끊긴다');
    if (a.to === 'rally') return row('', '이번에 다른 적이 더 세게 때린다');
    const m = marks(f), g = Object.keys(GEAR).find((x) => GEAR[x].strong === a.way), wide = !a.run && a.to !== 'one' && a.to !== 'all' && T.living(S.heroes).filter((h) => h.row === a.to).length > 1;
    return row('', a.to === 'all' ? '앞줄을 치고 뒷줄로 번진다' : T.dark(S, f) ? (a.hide ? '누구를 노리는지 모른다' : `${(a.row || a.to) === 'f' ? '앞줄' : '뒷줄'}의 한 사람을 노린다${wide ? '. 옆 사람도 다친다' : ''}`) : m.length > 1 ? `${m.map((h) => h.name).join(', ')} 모두 맞는다` : m[0] ? `${josa(m[0].name)} 노린다${wide ? '. 옆 사람도 다친다' : ''}` : '')
      + row('버릇', T.dark(S, f) && T.HABIT[T.FOE[f.id].habit])
      + row('막으면', !T.dark(S, f) && g && `${HERO[GEAR[g].own].name}의 ${last(g)}${/갑주|외투/.test(last(g)) ? '' : '으'}로 받아친다`)
      + row('못 막으면', { pin: '물려서 장비를 못 쓴다', reel: '다음 차례 힘이 준다', deaf: '공격이 잘 빗나간다' }[a.bad]);
  }
  function tell(id) { const f = T.find(S, id); if (busy || S.over || !f.foe || f.dead || !f.act || f.act.to === 'none') return; open = open === id ? null : id; snd('sfx_click', 0.3); draw(); }
  const power = () => { $('pow').innerHTML = '힘 ' + Array.from({ length: Math.max(T.POWER, S.pow) }, (_, i) => `<i class="d ${i < S.pow ? '' : 'o'}"></i>`).join(''); };
  function draw() {
    S.heroes.concat(S.foes).forEach((u) => {
      const e = els[u.id]; e.classList.toggle('door', !!u.door); if (!busy && !u.dead) { up[u.id] = !!u.act && u.act.to === 'all'; pose(u.id, rest(u.id)); }
      e.querySelector('.hp u').style.width = (u.hp / u.max) * 100 + '%';
      e.querySelector('.nm').innerHTML = `${u.name} <small>${u.door ? '사경' : u.hp}</small>`;
      const tg = u.foe ? [u.stagger && '비틀거림', u.weak && '약점', u.slow && '묶임', u.bleed && `${u.tox ? '독' : '출혈'} ${u.bleed}`] : [u.stance && '막기', u.pinned && T.held(S, u) && '물림', u.deaf && '귀울림', u.edge && '치명타 준비', u.block && `막기 ${u.block}`, u.guard && !T.find(S, u.guard).dead && '지킴 받음', u.watch && '버팀 +10%'];
      e.querySelector('.tg').innerHTML = tg.filter(Boolean).map((x) => `<i>${x}</i>`).join('');
      if (u.foe) { const it = e.querySelector('.it'); const show = open === u.id && !busy && !u.dead; it.innerHTML = busy || u.dead ? '' : `<div>${intent(u)}</div>${show ? more(u) : ''}`; it.classList.toggle('open', show); e.classList.toggle('top', show); if (!busy || u.dead) { e.classList.toggle('mad', mad(u)); e.classList.toggle('max', !u.dead && !!u.act && /charge|all/.test(u.act.to)); } }
    });
    $('rd').textContent = `체험판 · 차례 ${S.round}`;
    power();
    let any = false;
    document.querySelectorAll('.ic').forEach((b) => { const g = b.dataset.g, ok = !T.why(S, g) && GEAR[g].skills.some((s, i) => !T.why(S, g, i)); if (ok) any = true; b.classList.toggle('off', !ok || (!!guide && guide.g !== g)); b.classList.toggle('now', !!guide && guide.g === g && !busy); b.classList.toggle('ans', ok && !busy && !guide && GEAR[g].skills.some((s, i) => !T.why(S, g, i) && T.answer(S, g, i))); b.classList.toggle('tip', ok && tip === 1 && !busy && GEAR[g].skills[0].dmg !== undefined); });
    document.querySelectorAll('.own').forEach((o) => { const h = T.find(S, o.dataset.own); o.classList.toggle('dr', h.door); o.classList.toggle('dd', h.dead); });
    $('end').classList.toggle('glow', guide ? !!guide.end : !any && !busy); $('end').classList.toggle('now', !!guide && !!guide.end && !busy);
    zone();
  }
  // ---------- 고르기 ----------
  function hint(t) { $('cap').textContent = t || ''; $('cap').style.opacity = t ? 1 : 0; }
  let hintT; const brief = (t, ms) => { hint(t); clearTimeout(hintT); hintT = setTimeout(() => hint(''), ms || 1600); };
  function choose(g) {
    if (busy || S.over) return; if (guide && guide.g !== g) return nudge();
    const no = T.why(S, g); if (no) return brief(no);
    const can = (k) => !T.why(S, g, k), q = GEAR[g].skills.findIndex((s, k) => can(k) && T.answer(S, g, k)), i = guide ? guide.i : q >= 0 ? q : GEAR[g].skills.findIndex((s, k) => can(k)); if (i < 0) return brief('힘이 모자란다');
    clearTimeout(hintT); snd('sfx_click', 0.4); sel = { g, i }; if (open) { open = null; draw(); } app.classList.add('picking'); pick();
  }
  function nudge() { snd('sfx_deny', 0.4); brief(guide.say, 2600); }
  function drop() { sel = null; app.classList.remove('picking'); document.querySelectorAll('.un').forEach((e) => { e.classList.remove('can'); const s = e.querySelector('.gs'); if (s) s.remove(); }); hint(guide ? guide.say : ''); }
  function pick() {
    const { g, i } = sel, G = GEAR[g], s = G.skills[i], list = T.targets(S, g, i).filter((u) => !guide || !guide.to || u.id === guide.to), need = list.length > 0;
    $('pick').innerHTML = `<button class="back">← 뒤로</button><div class="gi">${icon(g)}<span>${G.name}</span></div>` + G.skills.map((x, k) => `<button class="sk ${k === i ? 'on' : ''}" data-k="${k}" ${T.why(S, g, k) || (guide && guide.i !== k) ? 'disabled' : ''}><span class="co">${dia(x.cost)}</span>${k === i && !need ? '<span class="go">눌러서 쓰기</span>' : ''}<b>${x.name}</b>${T.answer(S, g, k) ? '<em class="an">받아치기!</em>' : ''}<small>${x.desc}</small></button>`).join('');
    $('pick').querySelector('.back').onclick = () => { drop(); };
    $('pick').querySelectorAll('.sk').forEach((b) => (b.onclick = () => { const k = +b.dataset.k, nt = !T.targets(S, g, k).length; if (nt && (k === sel.i || G.skills[k].to !== 'foes')) return act(g, k); sel.i = k; pick(); }));
    document.querySelectorAll('.un').forEach((e) => {
      const u = T.find(S, e.dataset.id), on = list.includes(u), old = e.querySelector('.gs'); if (old) old.remove();
      e.classList.toggle('can', on || (s.to === 'foes' && u.foe && !u.dead));
      const q = u.foe && !u.dead && (on || s.to === 'foes') && T.guess(S, g, i, u);
      if (q) e.insertAdjacentHTML('beforeend', `<div class="gs">${q.lo}~${q.hi}<small>${q.link ? '<em>연계</em> ' : ''}명중 ${q.acc}%</small></div>`);
      else if (on && s.fx === 'guard' && T.answer(S, g, i, u.id)) e.insertAdjacentHTML('beforeend', '<div class="gs">받아치기!</div>');
      else if (on && s.fx === 'watch') e.insertAdjacentHTML('beforeend', `<div class="gs">버팀 ${T.odds(S, u).sum}%<small>→ ${Math.min(95, T.odds(S, u).sum + 10)}%</small></div>`);
    });
    const own = T.find(S, G.own);
    const back = T.answer(S, g, i); hint(back && s.fx === 'stance' ? `${back.name}의 ${josa(back.act.n)} 받아친다` : s.melee && own.row === 'b' ? `${ga(own.name)} 뒷줄이라 피해가 줄어든다` : need ? (list[0].foe ? '때릴 적을 누르세요' : '동료를 누르세요') : s.to === 'foes' ? '적이나 기술을 누르면 모두 공격한다' : '기술을 누르면 쓴다');
  }
  // 그림이 겹쳐 있어도 누른 곳에서 가장 가까운 대상을 고른다
  function near(v) {
    let best = null, d = 1e9;
    document.querySelectorAll('.un.can').forEach((e) => { const r = e.querySelector('.hitbox').getBoundingClientRect(), n = Math.hypot(v.clientX - r.x - r.width / 2, v.clientY - r.y - r.height / 2); if (n < d) { d = n; best = e.dataset.id; } });
    return best;
  }
  function aim(id) { if (busy || !sel) return; const s = T.skillOf(sel.g, sel.i), l = T.targets(S, sel.g, sel.i).filter((u) => !guide || !guide.to || u.id === guide.to); if (s.to === 'foes' ? T.find(S, id).foe : l.some((u) => u.id === id)) act(sel.g, sel.i, id); }
  async function act(g, i, to) {
    drop(); hint(''); lock(true); // 먼저 그려 두고 셈한다: 맞기 전에 결과가 보이지 않게
    const ev = T.use(S, g, i, to); if (!ev) return lock(false);
    power(); await play(ev); if (await over()) return; lock(false); done();
    if (tip === 1) { tip = 2; brief('힘이 남으면 다른 장비도 이어서 쓸 수 있다', 3600); }
  }
  async function finish() {
    if (busy || S.over) return; if (guide && !guide.end) return nudge(); drop(); hint(''); lock(true); snd('sfx_click', 0.4);
    const ev = T.endTurn(S); await play(ev); if (await over()) return; lock(false); done(); if (tale) return;
    const pin = S.heroes.find((h) => !h.dead && T.held(S, h));
    brief(S.round === T.K.rage && !S.safe ? '싸움이 길어져 적이 거칠어진다' : pin ? `${ga(pin.name)} 물렸다. 사냥개를 잡거나 비틀거리게 하면 풀린다` : `${S.round}번째 차례`, pin ? 2800 : 1500);
  }
  function lock(b) { busy = b; if (b) open = null; app.classList.toggle('busy', b); draw(); }
  // ---------- 연출 ----------
  const at = (id) => els[id].pos;
  const life = (e) => { els[e.to].querySelector('.hp u').style.width = e.hp * 100 + '%'; const s = els[e.to].querySelector('.nm small'); if (s) s.textContent = e.v; };
  function num(id, t, c, up) { const [x, y, h] = at(id), e = document.createElement('div'), n = document.querySelectorAll(`.no[data-id=${id}]`).length; e.className = 'no ' + (c || ''); e.dataset.id = id; e.textContent = t; $('cam').append(e); e.style.left = Math.max(12, x - e.offsetWidth / 2) + 'px'; e.style.top = y - h * (up || 0.72) - n * 42 + 'px'; e.animate([{ transform: 'scale(.5)' }, { transform: 'scale(1.15)', offset: 0.15 }, { transform: 'translateY(-10px)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-40px)', opacity: 0 }], { duration: 1250 / speed, fill: 'forwards' }).onfinish = () => e.remove(); }
  const shake = (k) => $('stage').animate([0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translate(${x * (k || 1)}px, ${(x * (k || 1)) / 2}px)` })), 260 / speed);
  function fx(id, kind, p) { const [x, y] = p || [at(id)[0], at(id)[1] - at(id)[2] * 0.55], e = new Image(); e.className = 'slash' + (kind === 'pierce' ? ' big' : ''); e.src = `${A}fx/hit_${kind || 'slash'}.webp`; e.style.left = x - 110 + 'px'; e.style.top = y - 110 + 'px'; $('cam').append(e); e.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 480 / speed, fill: 'forwards' }).onfinish = () => e.remove(); }
  // 물기: 위아래 이빨이 벌어졌다가 맞부딪치고, 문 채로 잠깐 버티다 사라진다
  function bite(id) {
    const [x, y, h] = at(id), e = document.createElement('div'); e.className = 'bite'; e.style.left = x - 48 + 'px'; e.style.top = y - h * 0.56 - 75 + 'px'; $('cam').append(e);
    [-1, 1].forEach((d) => { const m = document.createElement('i'), at2 = (k) => `translateY(${d * k}px)`; e.append(m); m.animate([{ transform: at2(46), opacity: 0.7 }, { transform: at2(-26), opacity: 1, offset: 0.2 }, { transform: at2(-18), offset: 0.32 }, { transform: at2(-21), opacity: 1, offset: 0.62 }, { transform: at2(-12), opacity: 0 }], { duration: 480 / speed, fill: 'forwards' }); });
    setTimeout(() => e.remove(), 500 / speed);
  }
  function flash(id) { els[id].querySelector('.b').animate([{ filter: 'brightness(3)' }, { filter: 'brightness(1.1)' }], 240 / speed); }
  function go(a, b) { const [, , h] = at(a), [bx, by, bh] = at(b), d = T.find(S, a).foe ? 1 : -1; const far = wear[a] ? HOLD[HERO[a].gear[0]].far : 0; put(a, bx + d * (far ? bh * 0.04 + h * far : bh * 0.3 + h * 0.36), by + 4, h, by + 6); } // far: 무기 끝이 적의 몸 가운데에 닿는 거리
  const cam = (id, on) => { if (on) { const [x, y, h] = at(id); app.style.setProperty('--dx', x + 'px'); app.style.setProperty('--dy', y - h * 0.45 + 'px'); $('dim').style.opacity = on; $('cam').style.transform = `translateX(${Math.min(60, 330 - x)}px) scale(1.1)`; } else { $('dim').style.opacity = 0; $('cam').style.transform = ''; } };
  async function banner(t, c, ms) { const b = $('ban'); b.textContent = t; b.style.color = c; b.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: 0.16 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: ms / speed }); await w(ms * 0.8); }
  const say = async (t, ms) => { hint(t); await w(ms); hint(''); };

  // 움직임 하나. 그림 상자(.b)만 흔들어 자리(left/top)와 섞이지 않게 한다
  const body = (id) => els[id].querySelector('.b');
  const move = (id, frames, ms, keep) => body(id).animate(frames.map((t) => (typeof t === 'string' ? { transform: t } : t)), { duration: ms / speed, easing: 'ease-out', fill: keep ? 'forwards' : 'none' }).finished.catch(() => {});
  const still = (id) => body(id).getAnimations().forEach((a) => a instanceof CSSAnimation || a.cancel());
  const knock = (id, k) => { const d = T.find(S, id).foe ? 1 : -1; move(id, ['none', `translateX(${d * 34 * k}px) rotate(${d * 4 * k}deg)`, `translateX(${d * 22 * k}px)`, 'none'], 460); };
  // 쉬는 자세: 사경이면 무릎을 꿇고, 큰 공격을 준비하는 적은 팔을 치켜들고 있다
  const rest = (id) => { const u = T.find(S, id); return up[id] ? 'windup' : els[id].classList.contains('door') ? 'kneel' : !u.foe && !busy && (u.block || u.stance) ? 'guard' : 'idle'; };
  function shock(x, y, wd) { const e = new Image(); e.className = 'shock'; e.src = `${A}fx/shock.webp`; e.style.cssText = `left:${x - wd / 2}px;top:${y - wd * 0.56}px;width:${wd}px;height:${wd}px`; $('cam').append(e); e.animate([{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.08)', opacity: 0.9, offset: 0.6 }, { transform: 'scale(1.12)', opacity: 0 }], { duration: 900 / speed, fill: 'forwards' }).onfinish = () => e.remove(); }
  function fly(html, from, to, ms) { const e = document.createElement('div'); e.className = 'fly'; e.innerHTML = html; $('cam').append(e); const an = Math.atan2(to[1] - from[1], to[0] - from[0]); return e.animate([{ transform: `translate(${from[0]}px,${from[1]}px) rotate(${an}rad)` }, { transform: `translate(${to[0]}px,${to[1]}px) rotate(${an}rad)` }], { duration: ms / speed }).finished.then(() => e.remove()); }
  const chest = (id) => { const [x, y, h] = at(id); return [x, y - h * 0.45]; };
  const rowMid = (r) => [(r === 'f' ? 446 : 175) + (W - 1280) * 0.2, 478];
  const near2 = (id, foe) => { const [bx, by, bh] = at(id), [, , h] = at(foe); return [bx + bh * 0.3 + h * 0.36, by + 4, h, by + 6]; };

  // 적의 공격: 예고 → 준비 → 때리는 순간. 맞는 반응은 뒤따르는 사건들이 그린다
  async function strike(e) {
    const id = e.who, f = FOE[id], row = /^(f|b|all)$/.test(e.row) ? e.row : null;
    hint(`${f.name}: ${e.n}`);
    e.to.forEach((h) => { els[h].classList.add('brace'); if (!els[h].classList.contains('door')) pose(h, 'guard'); });
    if (row && !e.to.length) await w(250);
    if (e.fx === 'slam' || e.fx === 'quake') {
      const [mx, my] = rowMid(row === 'b' ? 'b' : 'f'), h = at(id)[2], x = mx + (e.fx === 'quake' ? 250 : 205);
      put(id, x, my + 34, h, my + 40); $('cam').style.transform = 'scale(1.05)'; await w(330);
      up[id] = false; pose(id, 'windup'); snd('sfx_charge', 0.5); await move(id, ['none', 'translate(16px, 0) rotate(3deg)', 'translate(22px, 3px) rotate(4deg)'], 560, true);
      await move(id, ['translate(22px, 3px) rotate(4deg)', 'translate(-14px, -58px) rotate(-3deg)'], 150, true);
      still(id); pose(id, 'slam'); snd('sfx_hit_blunt', 1); snd('sfx_cavein', 0.5); shock(mx + 30, my + 62, e.fx === 'quake' ? 900 : 560); shake(e.fx === 'quake' ? 3 : 2.2); hint(''); await w(90);
    } else if (e.fx === 'punch') {
      put(id, ...near2(e.to[0], id)); await w(330); pose(id, 'idle'); await move(id, ['none', 'translate(26px, 0) rotate(5deg)'], 380, true); still(id); pose(id, 'attack'); snd('sfx_swing', 0.7); move(id, ['translateX(20px)', 'translateX(-22px)', 'none'], 200); hint(''); await w(80);
    } else if (e.fx === 'bite' || e.fx === 'run') { // 몸을 낮췄다가 뛰어든다
      snd('foe_beast', 0.5); await move(id, ['none', 'translate(16px, 4px) scaleY(.93)'], 330, true); still(id); hint('');
    } else if (e.fx === 'ring') {
      await move(id, ['none', 'rotate(7deg)', 'rotate(-4deg)'], 380); pose(id, 'attack'); snd('foe_bell', 0.9); const m = row && !e.to.length ? rowMid('b') : chest(e.to[0]);
      for (const k of [0, 1, 2]) { fly('<i class="wave"></i>', chest(id), m, 420); await w(80); } await w(270); hint('');
    }
  }
  async function pounce(id, to) { const s = at(id); put(id, ...near2(to, id)); pose(id, 'attack'); snd('sfx_swing', 0.6); await move(id, ['none', `translateY(${-Math.min(70, Math.abs(s[0] - at(id)[0]) * 0.16)}px) rotate(-5deg)`, 'none'], 280); }

  // 우리 편의 공격: 몸을 당겼다가 나간다
  // 휘두른 자리: 마른 붓으로 그은 자국. 휘두르는 쪽으로 그어지고, 꼬리부터 말라 사라진다
  // round: 둥근 자국은 가운데를 축으로 시계 방향(0 = 위)으로, 아니면 왼쪽에서 오른쪽으로 드러난다
  function brush(pic, box, z, round, from, to) {
    const e = document.createElement('div'), m = document.createElement('i'); e.className = 'trail'; e.style.cssText = `left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px;z-index:${Math.round(z)};--c:${tint ? GRADE[tint][1] : '#0000'}`;
    m.style.backgroundImage = `url(${A}fx/trail_${pic}.webp)`; e.append(m); $('cam').append(e);
    const mask = (a, b) => { const soft = round ? 26 : 16, u = round ? 'deg' : '%', o = round ? -90 : 0, g = `${round ? 'conic-gradient(from -90deg,' : 'linear-gradient(90deg,'} #0000 ${a - o - soft}${u}, #000 ${a - o}${u}, #000 ${b - o}${u}, #0000 ${b - o + 5}${u})`; m.style.webkitMaskImage = g; m.style.maskImage = g; };
    const t0 = performance.now(), IN = 85, HOLDS = 70, OUT = 230; mask(from, from + (to - from) * 0.35);
    (function step() {
      const t = (performance.now() - t0) * speed; if (t > IN + HOLDS + OUT) return e.remove();
      const p = Math.min(1, t / IN), q = Math.max(0, (t - IN - HOLDS) / OUT);
      mask(from + (to - from) * 0.8 * q * q, from + (to - from) * (0.35 + 0.65 * p)); e.style.opacity = 1 - 0.75 * q * q; requestAnimationFrame(step);
    })();
  }
  ['slash', 'heavy', 'thrust'].forEach((n) => { new Image().src = `${A}fx/trail_${n}.webp`; }); // 첫 타격에 늦지 않게 미리 불러 둔다
  const trail = (id) => (GEAR[HERO[id].gear[0]].kind === 'blunt' ? 'heavy' : 'slash');
  // 둥글게 휘두르기. 붓 자국 끝이 무기 끝과 만난다. 긴 무기는 위아래로 눌러 머리 위로 너무 솟지 않게 한다
  async function arc(id, hook, hit) { // hook: 낫은 위에서 앞으로 짧게 걸어 당긴다
    tint = gOf(id);
    const [x, y, h] = at(id), R = h * (HOLD[HERO[id].gear[0]].far + 0.05), ry = Math.min(R, h * 0.68), cy = y - h * (hook ? 0.42 : 0.46);
    if (hit) { await w(30); hit(); }
    brush(trail(id), [x - R / 0.96, cy - ry / 0.96, (2 * R) / 0.96, (2 * ry) / 0.96], y + 7, 1, hook ? 0 : -75, 125); await w(hook ? 0 : 60);
  }
  const streak = (id, lift) => { tint = gOf(id); const [x, y, h] = at(id), R = h * HOLD[HERO[id].gear[0]].far, L = R * 1.75 + 30; brush('thrust', [x + R + 30 - L, y - h * lift - L * 0.32, L, L * 0.64], y + 7, 0, 0, 100); };
  // 핀: 낮게 다가가 숨을 멈추고(준비 자세), 용수철처럼 튀어 나간다
  async function stalk(id) {
    pose(id, 'raise'); await move(id, ['translate(-60px, 0)', 'translate(-60px, 5px)', 'translate(-60px, 0)'], 290, true);
    await move(id, ['translate(-60px, 0) scale(1, 1)', 'translate(-74px, 5px) scale(1.03, .94)'], 190, true); await w(60); still(id); stab(id, 70);
    await w(80);
  }
  function stab(id, d) {
    pose(id, 'attack'); snd('sfx_swing', 0.6); move(id, [`translateX(${-d}px)`, `translateX(${d < 50 ? 34 : 24}px)`, 'none'], 210);
    if (HERO[id].gear[0] === 'w_sickle') arc(id, 1); else streak(id, THRUST.rogue);
  }
  // 실비: 화살을 메기고 → 끝까지 당겨 숨을 멈추고 → 놓는다. again: 이어 쏠 때는 짧게
  let calm = 0; // 때린 자세를 너무 오래 붙들지 않게 풀어 준다
  const settle = (id, ms) => { const n = ++calm; setTimeout(() => { if (n === calm && els[id] && els[id].querySelector('.pic.on').dataset.p === 'attack') pose(id, 'idle'); }, ms / speed); };
  // 화살은 맞으면 몸에 꽂혀 떨다가 남고, 빗나가면 뒤로 날아가 버린다
  const mark = {}, THRUST = { rogue: 0.385, knight: 0.41 };
  const spot = (who, to) => { const [x, y, h] = at(to), a = at(who); return [x - h * 0.08, THRUST[who] ? a[1] - a[2] * THRUST[who] : y - h * 0.45]; }; // 찌른 자리
  function stick(id) {
    const a = mark[id], b = body(id), [x, y, h] = at(id), e = document.createElement('i'), old = b.querySelectorAll('.shaft'); if (!a) return; if (old.length > 2) old[0].remove();
    e.className = 'shaft'; e.style.left = a.p[0] - x + h / 2 + 'px'; e.style.top = a.p[1] - y + h * 0.965 + 'px'; b.append(e);
    e.animate([0, 7, -5, 3, -2, 0].map((d) => ({ transform: `rotate(${a.an + d}deg)` })), { duration: 420 / speed, fill: 'forwards' });
  }
  const pluck = () => document.querySelectorAll('.shaft').forEach((e) => { e.classList.add('off'); setTimeout(() => e.remove(), 400 / speed); });
  async function shoot(id, goals, again, miss) { // miss: 빗나갈 적들
    calm++;
    pose(id, 'raise'); await w(again ? 110 : 300);
    pose(id, 'draw'); snd('sfx_charge', 0.25); await move(id, ['translateX(6px)', 'translateX(-5px)', 'translateX(-6px)'], again ? 150 : 230, true);
    if (!again) await move(id, ['translateX(-6px)', 'translate(-7px, 1px)', 'translate(-6px, 0)', 'translate(-7px, 1px)'], 240, true);
    still(id); pose(id, 'attack'); settle(id, 560); snd('sfx_swing', 0.75); move(id, ['translateX(-6px)', 'translateX(-16px) rotate(-1.5deg)', 'none'], 260);
    els[id].querySelectorAll('.pic.on .bs').forEach((l) => l.animate([-9, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 240 / speed));
    const [x, y, h] = at(id), B = ARCH.attack.bow, from = [x + (B[0] / 640 - 0.5) * h + 40, y - h * 0.965 + (B[1] / 640) * h];
    await Promise.all(goals.map((g, i) => {
      const h = at(g)[2], c = chest(g), n = body(g).querySelectorAll('.shaft').length, off = miss && miss.includes(g), p = off ? [c[0] + 620, c[1] - h * 0.5] : [c[0] + h * (g === 'hound' ? 0.17 : -0.05) + [0, -13, 11][n % 3], c[1] - (g === 'hound' ? h * 0.07 : 0) + [0, -h * 0.09, h * 0.08][n % 3]];
      mark[g] = { p, an: (Math.atan2(p[1] - from[1], p[0] - from[0]) * 180) / Math.PI + (g === 'hound' && !off ? 30 : 0) }; return w(i * 45).then(() => { const f = fly('<i class="arrow"></i>', from, p, off ? 300 : 170); if (echo) [1, 2, 3, 4].forEach((k) => w(k * 26).then(() => fly(`<i class="arrow ghost" style="opacity:${0.75 - k * 0.14};--c:${gOf(id) ? GRADE[gOf(id)][1] : '#efe0bd'}"></i>`, from, p, 210))); return off ? w(170) : f; });
    }));
  }
  async function lunge(e, miss) {
    const id = e.who, l = T.living(S.foes).concat(S.foes);
    const goal = e.to || (l.find((f) => f.id === 'hound') || l[0]).id;
    pose(id, 'idle'); await move(id, ['none', 'translate(-14px, 2px) rotate(-4deg)'], 130, true); still(id);
    if (e.melee) { go(id, goal); if (e.all) { const p = at(id); put(id, p[0] + 40, 470, p[2], 640); } if (id === 'rogue') return stalk(id); if (HOLD[HERO[id].gear[0]].raise) pose(id, 'raise'); await move(id, ['none', 'translateY(-16px)', 'none'], 290); if (els[id].querySelector('.pic.on').dataset.p === 'raise') { await move(id, ['none', 'translate(-6px, 2px) rotate(-3deg)'], 110); snd('sfx_swing', 0.6); await arc(id, 0, () => { pose(id, 'attack'); move(id, ['translateX(-12px)', 'translateX(16px)', 'none'], 220); }); } else { snd('sfx_swing', 0.6); pose(id, 'attack'); streak(id, THRUST.knight); move(id, ['translateX(-34px)', 'translateX(22px)', 'none'], 220); } await w(70); if (id === 'priest') settle(id, 480); }
    else await shoot(id, e.all ? T.living(S.foes).concat(S.foes.filter((f) => f.dead && els[f.id] && !els[f.id].classList.contains('gone'))).map((f) => f.id) : [goal], 0, miss);
  }

  async function play(ev) {
    const my = token; let actor = null, foe = null, wave = 0;
    const back = async () => {
      echo = null; if (!actor) return; $('cam').style.transform = '';
      S.heroes.concat(S.foes).forEach((u) => { if (!u.dead) { els[u.id].classList.remove('brace'); pose(u.id, rest(u.id)); } });
      if (!T.find(S, actor).dead) put(actor, ...home(actor)); actor = null; foe = null; cam(); await w(300);
    };
    // 이어지는 두 번째 공격도 몸을 당겼다 나간다
    const again = async (e, b) => {
      if (!b || !/^(hit|miss)$/.test(b.t) || b.to !== e.to) return;
      if (actor === 'rogue') { pose(actor, 'raise'); await w(110); stab(actor, 34); await w(70); }
      if (actor === 'archer') await shoot(actor, [e.to], 1, e.t === 'miss' ? [e.to] : null);
    };
    for (let k = 0; k < ev.length; k++) {
      if (my !== token) return;
      const e = ev[k], n = ev[k + 1], last = !n || !/hit|miss|hurt|fall|blocked|cover|tag|next/.test(n.t);
      const q = foe && !/run|bite|punch/.test(foe.fx) && n && n.t === 'next'; // 충격이 번지는 동안은 짧게
      if (e.t === 'use') {
        const b = document.querySelector(`.ic[data-g=${e.gear}]`); b.classList.add('off');
        if (e.atk) { actor = e.who; const cut = ev.findIndex((o, i) => i > k && /^(use|foe|round)$/.test(o.t)); if (ev.slice(k + 1, cut < 0 ? ev.length : cut).some((o) => o.t === 'hit' && o.crit)) haunt(actor); await lunge(e, T.living(S.foes).concat(S.foes).map((f) => f.id).filter((g) => (ev.slice(k + 1).find((o) => o.to === g && /^(hit|miss)$/.test(o.t)) || {}).t === 'miss')); } else { snd('sfx_buff', 0.5); const s = GEAR[e.gear].skills[e.i], pray = SETS[e.who] && SETS[e.who].heal && /^(heal|choir|watch)/.test(s.fx); if (pray) pose(e.who, 'heal'); move(e.who, ['none', 'translateY(-10px)', 'none'], 240); await w(pray ? 420 : 120); }
      } else if (e.t === 'hit') {
        if (!e.dot) await again(e, ev[k - 1]);
        if (e.dot) { num(e.to, `${e.dot} −${e.n}`, 's'); snd('sfx_bleed', 0.5); } else { const arrow = e.kind === 'arrow'; fx(e.to, arrow ? 'arrow' : e.kind, arrow && mark[e.to] ? mark[e.to].p : e.kind === 'pierce' ? spot(actor, e.to) : null); if (arrow) stick(e.to); if (!up[e.to]) pose(e.to, 'hurt'); flash(e.to); if (actor === 'rogue' && HERO.rogue.gear[0] === 'w_sickle') { move(e.to, ['none', 'translateX(10px)', 'translateX(-34px) rotate(-3deg)', 'translateX(-20px)', 'none'], 520); if (T.living(S.foes).length) setTimeout(() => { if (actor === 'rogue') pose('rogue', 'raise'); }, 210 / speed); } else knock(e.to, e.crit ? 1.3 : 0.7); shake(e.crit ? 1.6 : 0.8); num(e.to, `−${e.n}${e.crit ? '!' : ''}`, e.crit ? 'crit' : ''); if (e.crit) snd('sfx_crit', 0.85); else if (e.kind === 'arrow') { snd('sfx_hit_blunt', 0.55); snd('sfx_hit_slash', 0.35); } else snd(`sfx_hit_${e.kind === 'blunt' ? 'blunt' : 'slash'}`, 0.85); if (e.link) num(e.to, '연계!', 's'); }
        life(e); await w(last ? 620 : 230);
      } else if (e.t === 'miss') { await again(e, ev[k - 1]); num(e.to, '빗나감', 's'); snd('sfx_miss', 0.6); move(e.to, ['none', 'translateX(22px)', 'none'], 320); await w(last ? 560 : 240); }
      else if (e.t === 'tag') { num(e.to, e.text, 's' + (e.good ? ' good' : '')); if (/끊었다/.test(e.text)) { up[e.to] = false; pose(e.to, 'hurt'); shake(2); snd('sfx_interrupt', 0.8); } else if (/막/.test(e.text)) { if (HERO[e.to]) pose(e.to, 'guard'); snd('sfx_guard', 0.6); } await w(last ? 520 : 160); }
      else if (e.t === 'coin') { snd('sfx_dice', 0.7); await say('동전이 돈다…', 750); num(e.to, e.win ? '앞면! 힘 +3' : '뒷면', e.win ? 'good' : 's'); snd(e.win ? 'sfx_loot' : 'sfx_deny', 0.6); await w(650); }
      else if (e.t === 'move') { snd('sfx_move', 0.6); place(); await move(e.to, ['none', 'translateY(-18px)', 'none'], 320); }
      else if (e.t === 'heal') { els[e.to].classList.remove('door'); life(e); if (e.to !== 'priest') pose(e.to, 'idle'); num(e.to, `+${e.n}`, 'good'); snd('sfx_heal', 0.7); if (e.up) num(e.to, '사경에서 벗어났다', 's good'); await w(n && /heal|tag/.test(n.t) ? 200 : 650); }
      else if (e.t === 'fall') { snd('sfx_foe_die', 0.8); pose(e.to, 'hurt'); move(e.to, ['none', 'translateY(12px) rotate(9deg)'], 420, true); els[e.to].classList.add('gone'); await w(420); }
      else if (e.t === 'foe') {
        await back(); if (!foe) pluck(); actor = e.who; foe = e; wave = 0;
        if (e.idle) { num(e.who, e.n, 's'); if (e.idle === 'rally') { snd('foe_bell', 0.6); pose(e.who, 'attack'); await move(e.who, ['none', 'rotate(6deg)', 'rotate(-5deg)', 'none'], 420); } if (e.idle === 'charge') { up[e.who] = true; pose(e.who, 'windup'); snd('sfx_charge', 0.7); shake(0.8); } await w(620); continue; }
        await strike(e);
      } else if (e.t === 'next') { if (/run|bite/.test(foe.fx)) await pounce(foe.who, e.to); else if (wave) await w(110); wave++; }
      else if (e.t === 'whiff') { num(e.who, '아무도 없다!', 's'); snd('sfx_miss', 0.6); await w(800); }
      else if (e.t === 'cover') { if (!n || n.t !== 'parry') num(e.who, '막아섰다!', 's good'); snd('sfx_guard', 0.7); const [x, y] = at(e.to), [, , h] = at(e.who); put(e.who, x + 46, y + 3, h, y + 4); pose(e.who, 'guard'); await w(240); }
      else if (e.t === 'parry') await parry(e);
      else if (e.t === 'dodge') { num(e.to, '피했다', 's good', 0.25); await w(420); }
      else if (e.t === 'bad') { num(e.to, e.text, 's bad'); if (e.bad === 'deaf') snd('foe_bell', 0.4); else snd('sfx_deny', 0.6); if (e.bad === 'pin') move(e.to, ['none', 'translateX(16px) rotate(3deg)', 'translateX(-6px)', 'translateX(10px) rotate(2deg)', 'none'], 420); await w(520); }
      else if (e.t === 'blocked') { pose(e.to, 'guard'); num(e.to, '막았다', 's good'); snd('sfx_guard', 0.7); knock(e.to, 0.5); await w(q ? 60 : 480); }
      else if (e.t === 'hurt') { els[e.to].classList.remove('brace'); if (foe && foe.fx === 'bite') bite(e.to); else fx(e.to, e.kind); pose(e.to, e.wall ? 'guard' : 'hurt'); if (!e.wall) flash(e.to); knock(e.to, e.wall ? 0.4 : wave > 1 ? 0.7 : 1.3); shake(e.wall ? 0.5 : wave > 1 ? 0.7 : 1.4); num(e.to, `−${e.n}`, '', foe && foe.fx === 'bite' ? 1.06 : 0); snd('sfx_hurt', wave > 1 ? 0.5 : 0.85); life(e); await w(q ? 40 : last ? 700 : 260); }
      else if (e.t === 'door') { els[e.to].classList.add('door'); els[e.to].querySelector('.nm small').textContent = '사경'; if (foe && !T.find(S, foe.who).dead) { put(foe.who, ...home(foe.who)); pose(foe.who, rest(foe.who)); } await w(260); /* 때린 적은 물러나 쓰러진 사람이 보이게 한다 */ pose(e.to, 'kneel'); cam(e.to, 1); snd('sfx_heart_attack', 0.8); await banner('사경', '#ff5a3c', 1500); if (!tip || tip < 3) { tip = 3; await say('맞을 때마다 죽을 수 있다. 치료하면 벗어난다', 2400); } cam(); await w(200); }
      else if (e.t === 'roll') { knock(e.to, 0.6); shake(1); await roll(e); }
      else if (e.t === 'die') await die(e.to);
      if (e.t === 'round') await back();
    }
    await back(); if (my === token) place();
  }
  // 받아치기: 맞는 순간 멈췄다가 갈래마다 다르게 되돌려준다
  async function parry(e) {
    const id = e.to, foe = e.foe, [x, y, h] = at(id); pose(id, 'guard'); snd('sfx_guard', 1); snd('sfx_crit', 0.5);
    const g = document.querySelector(`.ic[data-g=${e.gear}]`); if (g) { g.classList.add('save'); setTimeout(() => g.classList.remove('save'), 1100 / speed); }
    $('cam').style.transform = `translateX(${Math.min(60, 330 - x)}px) scale(1.06)`; num(id, '받아치기!', 'crit', 0.98);
    if (e.way === 'bite') { // 물리는 자리에 그림자만 남기고 빠진다
      ghost(id, 0, 0.9, 620); snd('sfx_move', 0.7); await move(id, ['none', 'translate(-86px, -26px) rotate(-6deg)', 'translate(-70px, 0)'], 260, true); bite(id); await w(200); pose(id, 'raise'); await w(170); still(id); return;
    }
    fx(id, 'blunt', [x + h * 0.3, y - h * 0.5]); flash(id); shake(2); await w(260);
    if (e.way === 'sweep') { const c = chest(foe), from = [x + h * 0.2, y - h * 0.62]; pose(id, 'raise'); await w(150); pose(id, 'draw'); await w(130); pose(id, 'attack'); snd('sfx_swing', 0.8); mark[foe] = { p: c, an: (Math.atan2(c[1] - from[1], c[0] - from[0]) * 180) / Math.PI }; await fly('<i class="arrow"></i>', from, c, 130); }
    else if (e.way === 'sound') { pose(id, 'heal'); for (const k of [0, 1]) { fly('<i class="wave"></i>', chest(id), chest(foe), 360); await w(90); } knock(foe, 1); await w(380); }
    else { await move(id, ['none', 'translateX(-10px)', 'translateX(34px) rotate(3deg)', 'none'], 240); }
  }
  // 버티는 순간. 처음 한 번은 까닭을 하나씩 보여 주고, 다음부터는 짧게
  async function roll(e) {
    const long = rolled++ === 0, q = long ? 1 : 0.42; cam(e.to, 1); snd('sfx_breath_in', 0.7);
    document.querySelectorAll('.own').forEach((o) => (o.style.opacity = o.dataset.own === e.to ? 1 : 0.15));
    $('roll').style.display = 'block'; $('lns').innerHTML = $('bar').innerHTML = ''; let sum = 0;
    const neg = e.parts.filter((p) => p.n < 0).reduce((a, p) => a + p.n, 0);
    for (const [i, p] of e.parts.entries()) {
      const l = document.createElement('div'); l.className = 'ln'; l.innerHTML = `${p.img ? icon(p.img) : `<s>${i ? '▼' : '☠'}</s>`}<span>${p.t}<small>${p.d}</small></span><b style="color:${p.n < 0 ? '#ff7a5e' : '#fff'}">${p.n > 0 ? (i ? '+' : '') : '−'}${Math.abs(p.n)}%</b>`;
      $('lns').append(l); await w(20); l.classList.add('in'); sum += p.n; $('pc').textContent = sum + '%'; await w((i ? 400 : 480) * q);
    }
    e.parts.forEach((p, i) => { if (p.n > 0) { const b = document.createElement('i'); b.className = 'c' + p.c; $('bar').append(b); b.offsetWidth; b.style.width = p.n + (i ? 0 : neg) + '%'; } });
    $('pc').textContent = e.sum + '%'; await w(260);
    const n = document.createElement('p'), L = $('bar').clientWidth / 100; $('bar').append(n); snd('sfx_dice', 0.6);
    const stops = long ? [0, 97, 8, 86, 20, e.at] : [0, 92, 12, e.at], off = long ? [0, 0.2, 0.4, 0.6, 0.78, 1] : [0, 0.3, 0.6, 1];
    await n.animate(stops.map((x, i) => ({ left: x * L + 'px', offset: off[i], easing: 'ease-in-out' })), { duration: (long ? 2600 : 1250) / speed, fill: 'forwards' }).finished; await w(long ? 480 : 300);
    $('roll').style.display = 'none'; shake(1.2);
    if (e.live) {
      const g = e.why && e.why.img && document.querySelector(`.ic[data-g=${e.why.img}]`); if (g) g.classList.add('save');
      snd('sfx_virtue', 0.8); hint(e.why ? e.why.say : `${ga(who(e.to))} 이를 악물고 버텼다`); await banner('버텼다', '#ffd25e', long ? 1900 : 1300); hint(''); if (g) g.classList.remove('save');
      cam();
    }
    document.querySelectorAll('.own').forEach((o) => (o.style.opacity = ''));
  }
  async function die(id) {
    const H = HERO[id], G = GEAR[H.gear[0]], [x, y, h] = at(id), el = els[id], u = T.find(S, id); snd('sfx_dead', 0.9); pose(id, 'hurt');
    el.querySelector('.b').animate([{ transform: 'none' }, { transform: 'translate(-30px, 10px) rotate(-74deg)' }], { duration: 700 / speed, fill: 'forwards' }); await w(500); el.classList.add('gone'); await w(350);
    const s = document.createElement('div'); s.className = 'stuck'; s.style.cssText = `left:${x - 75}px;top:${y - 155}px;z-index:${y - 1}`; s.innerHTML = icon(H.gear[0]); s.firstChild.style.transform = 'rotate(155deg)'; $('stage').append(s);
    s.animate([{ transform: 'translateY(-240px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240 / speed, easing: 'ease-in' }); await w(240); shake(); snd('sfx_hit_blunt', 0.8);
    u.end = u.held ? `${['', '한', '두', '세', '네', '다섯'][Math.min(5, u.held)]} 번의 고비를 버티고, 다음 고비에 쓰러졌다` : '첫 고비를 넘기지 못했다';
    $('log').innerHTML = `${icon(H.gear[0])}<h3>${G.name}</h3>${H.past ? H.past + '<br>' : ''}<b>${H.nth}대 ${H.name}</b> · 탐험 ${H.trips}<br><em>${u.end}</em>`; $('log').style.display = 'block'; hint('사람은 떠나고, 장비는 남았다'); await w(2600); $('log').style.display = 'none'; hint(''); cam(); await w(200);
  }
  // ---------- 처음과 끝 ----------
  function box(html) { const b = document.createElement('div'); b.id = 'box'; b.innerHTML = `<div>${html}</div>`; app.append(b); return b; }
  async function over() {
    if (!S.over) return false; lock(true); await w(500); if (tale) { done(); return true; } snd(S.over === 'win' ? 'sfx_goal' : 'sfx_heart_attack', 0.8);
    const b = box(`<h1>${S.over === 'win' ? '이겼다' : '모두 쓰러졌다'}</h1><div>${S.round}번째 차례 · 사경의 고비 ${S.rolls}번 가운데 ${S.saved}번 버팀</div><table>${S.heroes.map((h) => `<tr><td>${icon(HERO[h.id].gear[0])}</td><td><b>${GEAR[HERO[h.id].gear[0]].name}</b><br>${HERO[h.id].nth}대 ${h.name}</td><td>${h.dead ? h.end : h.door ? '사경인 채로 업혀 돌아왔다' : h.held ? `고비를 ${h.held}번 버티고 살아 돌아왔다` : '무사히 돌아왔다'}</td></tr>`).join('')}</table><button id="re">다시 하기</button><button id="wp">무기 바꾸기</button><a href="index.html">본 게임으로</a>`);
    b.querySelector('#re').onclick = () => start(); b.querySelector('#wp').onclick = () => { b.remove(); pickArm(); }; return true;
  }
  function start(amb) { token++; sel = null; busy = false; app.classList.remove('picking', 'busy'); const q = new URLSearchParams(location.search).get('seed'); S = T.create(q ? +q : (Date.now() ^ (Math.random() * 1e9)) >>> 0, ...Object.values(wear)); up = {}; build(); if (tip < 1) tip = 1; draw(); if (amb === true || (!q && Math.random() < 0.2)) surprise(); else brief('빛나는 무기 가운데 하나를 누르세요', 5000); }
  // 기습: 사냥개가 먼저 달려든다
  async function surprise() { const my = token; lock(true); snd('sfx_heart_attack', 0.6); await w(350); await banner('기습', '#ff8a4a', 1300); if (my !== token) return; const ev = T.ambush(S); await play(ev); if (my !== token) return; lock(false); brief('기습당했다! 이제 우리 차례다', 3200); }
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));
  // 처음: 네 사람의 무기를 고른다. 고르면 모습도 바뀐다
  function pickArm(first) {
    const b = box(`<h1>${first ? '전투 체험판' : '무기 고르기'}</h1><div class="arms"><div class="ml"><div class="tab">${Object.keys(wear).map((h) => `<button data-h="${h}">${HERO[h].name}</button>`).join('')}</div><div class="me"></div></div><div class="wl"></div></div>
      <ul><li><b>1.</b> <b>장비</b> → 기술 → <b>대상</b> 순서로 누른다. 한 차례에 <b>힘 4</b>를 나눠 쓴다.</li><li><b>2.</b> 적은 <b>어느 줄</b>을 노리는지만 보인다. 적을 눌러 <b>버릇</b>을 읽고, 노리는 사람을 짐작해 막는다.</li><li><b>3.</b> 체력이 0이 되면 <b>사경</b>. 힘이 하나 줄고, 맞을 때마다 죽거나 버틴다.</li></ul><button id="st">시작</button><button id="am">기습당한 채 시작</button>`);
    let t; const m = b.querySelector('.me'), tap = (l, f) => b.querySelectorAll(l).forEach((x) => (x.onclick = () => { f(x.dataset); snd('sfx_click', 0.4); show(); }));
    const show = () => {
      const now = wear[who1], steps = [['idle', 350], ...(HOLD[now].raise ? [['raise', 480]] : []), ...(who1 === 'archer' ? [['draw', 520]] : []), ['attack', 700], ['idle', 0]];
      b.querySelector('.wl').innerHTML = Object.keys(T.ARMS).filter((id) => GEAR[id].own === who1).map((id) => `<button data-w="${id}" class="${id === now ? 'on' : ''}">${icon(id)}<span><b>${GEAR[id].name}</b><small>${T.ARMS[id].note}</small></span></button>`).join('') + `<div class="gr">${GRADE.map(([n, c], i) => `<button data-r="${i}" class="${i === grade ? 'on' : ''}" style="--c:${c}">${n}</button>`).join('')}</div>`;
      b.querySelectorAll('[data-h]').forEach((x) => x.classList.toggle('on', x.dataset.h === who1));
      tap('[data-w]', (d) => { wear[who1] = d.w; }); tap('[data-r]', (d) => { grade = +d.r; });
      m.innerHTML = [...new Set(steps.map((x) => x[0]))].map((p) => rig(now, p)).join(''); clearTimeout(t);
      const go1 = (i) => { [...m.children].forEach((x) => x.classList.toggle('on', x.dataset.p === steps[i][0])); if (steps[i + 1]) t = setTimeout(() => go1(i + 1), steps[i][1]); }; go1(0);
    };
    tap('[data-h]', (d) => { who1 = d.h; }); show();
    b.querySelector('#st').onclick = () => { music(); start(); }; b.querySelector('#am').onclick = () => { music(); start(true); };
  }
  // ---------- 이야기가 쓰는 손잡이 (trial1-story.js) ----------
  const kit = {
    T, GEAR, HERO, A, app, $, w, snd, icon, rig, pose, put, home, place, move, shake, banner, hint, brief, num, lock, draw, build, music, box, pickArm, GRADE,
    get S() { return S; }, get els() { return els; }, get width() { return W; }, get speed() { return speed; },
    // 새 판을 차린다. foes: 나올 적, set: 판을 고치는 함수
    stage(o) { token++; sel = null; tale = true; tip = 3; app.classList.remove('picking', 'busy'); S = T.create(o.seed || 1, ...o.arms); S.safe = true; S.foes = S.foes.filter((f) => o.foes.includes(f.id)); if (o.set) o.set(S); up = {}; build(); lock(true); },
    // 정해 준 한 가지만 누르게 하고 끝나기를 기다린다. 아무것도 없으면 마음대로
    must(x) { drop(); guide = x || null; if (guide) hint(guide.say); else hint(''); lock(false); return new Promise((r) => { waiter = r; }).then(() => { guide = null; hint(''); draw(); }); },
    grades(g) { grades = g; }, leave() { tale = false; grades = null; guide = null; waiter = null; tip = 0; },
  };
  S = T.create(1); build(); fit(); busy = true;
  window.addEventListener('load', () => (window.TRIAL1_STORY && !new URLSearchParams(location.search).get('seed') ? window.TRIAL1_STORY.menu() : pickArm(true)));
  window.TRIAL1_UI = { kit, get S() { return S; }, get busy() { return busy; }, set state(f) { f(S); place(); draw(); } };
})();
