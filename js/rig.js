// 무기를 든 모습: 빈손으로 그린 몸 위에 무기 그림을 얹는다. 체험판(trial1-ui.js)과 본 전투(fight-ui.js)가 함께 쓴다
(function () {
  const A = 'assets/', OWN = { w_bar: 'knight', w_hinge: 'knight', w_great: 'knight', w_lance: 'knight', w_twin: 'rogue', w_venom: 'rogue', w_sickle: 'rogue', w_long: 'archer', w_cross: 'archer', w_fan: 'archer', w_bell: 'priest', w_iron: 'priest', w_censer: 'priest' };
  // 나이트는 무기를 따로 그린다: 빈손 몸 위에 무기를 얹고, 맨 위에 주먹을 다시 얹는다(640칸 그림 기준). dir 0 = 위, 90 = 앞
  const BODY = {
    down: { hand: [154, 290], dir: 182, cut: 1 }, low: { hand: [154, 290], dir: 182, cut: 1 }, back: { hand: [154, 290], dir: 182, cut: 1 }, torn: { hand: [154, 290], dir: 182, cut: 1 }, /* 지친 모습, 사경을 넘긴 모습, 나았지만 옷이 망가진 모습 */ tall: { hand: [79, 220], dir: 0 }, hurt: { hand: [92, 408], dir: 229, cut: 1 }, hurtup: { body: 'hurt', hand: [90, 404], dir: 338, back: 1 },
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
  // 주먹 무기를 끼면 팔뚝이 뻗은 쪽을 따른다 [가까운 손, 먼 손]
  const FIST = { idle: [195, 172], raise: [196, 75], attack: [90, 244], hurt: [212, 110], kneel: [194, 173], after: [248, 264], aim: [15], beckon: [10], coin: [190], cross: [125, 50], fling: [0, 185], fold: [65, 255], hide: [235, 12], leap: [126, 340], rest: [180, 135], slide: [78, 172], smear: [0, 85], snatch: [262], throw: [0, 200] };
  FIST.low = FIST.back = FIST.torn = FIST.idle;
  Object.assign(HOLD, { w_twin: { belly: 1, /* 배가 부른 바깥쪽이 날이라 낫과 반대로 쥔다 */ far: 0.58, grip: [255, 372], size: 0.5, raise: 1 }, w_venom: { far: 0.57, grip: [256, 372], size: 0.5, raise: 1 }, w_sickle: { far: 0.6, lie: 72, grip: [263, 408], size: 0.5, raise: 1 } });
  // 실비: bow = 활을 쥔 손 [x, y, 각도], s = 시위를 건 손가락 자리(없으면 시위가 곧다), bend = 활이 휜 정도
  const ARCH = {
    idle: { bow: [480, 282, 0], slim: 0.75 }, raise: { bow: [512, 200, 0], s: [433, 185], ar: 1 }, draw: { bow: [539, 198, 0], s: [277, 174], ar: 1, bend: 1 }, attack: { bow: [549, 201, 0] }, hurt: { bow: [525, 346, 37.7] }, kneel: { bow: [529, 496, 0], low: 38, k: 0.8 },
  };
  // 아네사: hand = 지팡이를 쥔 자리, dir = 각도, floor = 끝이 땅에 닿게 쥔다, at = 지팡이의 어디를 쥐는가(0 머리, 1 끝)
  const PRIE = {
    idle: { hand: [506, 352], dir: 1.5, floor: 1 }, raise: { hand: [210, 91], dir: 289.5, at: 0.8, turn: 1 }, attack: { dx: 75, hand: [426, 376], dir: 95.8, at: 0.8 }, heal: { hand: [570, 193], dir: 0, floor: 1 }, hurt: { hand: [548, 293], dir: 9.5, floor: 1 }, kneel: { hand: [521, 313], dir: 0, floor: 1 },
  };
  Object.assign(HOLD, { w_long: { far: 0.36, grip: [313, 254], tip: [[186, 26], [189, 480]], size: 0.85, raise: 1 }, w_cross: { far: 0.36, grip: [124, 341], size: 0.5, raise: 1 }, w_fan: { arrow: 325, far: 0.36, grip: [279, 254], tip: [[165, 29], [164, 479]], size: 0.85, raise: 1 }, w_bell: { far: 0.88, x: 255, top: 15, end: 495, size: 1.2, raise: 1 }, w_iron: { far: 0.88, x: 255, top: 12, end: 498, size: 1.2, raise: 1 }, w_censer: { far: 0.88, hang: [283, 50], x: 250, top: 13, end: 495, size: 1.2, raise: 1 } });
  for (const l of [TWO, ARCH, PRIE]) l.low = l.back = l.torn = l.idle; // 지친 모습과 사경을 넘긴 모습은 서 있는 자세와 손의 자리가 같다
  // 기술마다 새로 그린 자세의 손자리. acts/mkacts.mjs가 색 막대를 재서 적는다. 언제 쓰는지는 rig2.js의 ACT
  const ACTS = /*ACTS*/{"knight":{"bang":{"hand":[441.3,208.8],"dir":9.8,"back":1},"coil":{"hand":[211,540.2],"dir":261,"back":1},"crash":{"hand":[480.2,521.7],"dir":104,"back":1},"dash":{"hand":[510,311],"dir":89.9,"back":1},"heave":{"hand":[181,78.6],"dir":343.3,"back":1},"oath":{"hand":[492.3,175.5],"dir":359.2,"back":1},"pommel":{"hand":[532.7,148.8],"dir":313.8,"back":1},"shove":{"hand":[187.1,395.1],"dir":237.7,"back":1},"sweep":{"hand":[470.4,348.6],"dir":76.4,"back":1},"wall":{"hand":[117.9,294.7],"dir":232.9,"back":1},"ward":{"hand":[157,110.5],"dir":294.6,"back":1},"wind":{"hand":[147.3,356.2],"dir":258,"back":1}},"rogue":{"after":{"h":[[238,434,248.5,1],[195,330.7,285.2,2]]},"aim":{"h":[[120.9,137.4,317.5,1],null]},"beckon":{"h":[[130.6,173.6,325.1,1],null]},"coin":{"h":[[186.6,395.9,224.9,1],null]},"cross":{"h":[[427.8,424.9,123.6],[469.2,178,44.8]]},"fling":{"h":[null,[170.8,399,262.4,2]]},"fold":{"h":[[432.8,274.5,19.9],[236,389,226.2,2]]},"hide":{"h":[[161.5,547.4,260.3,1],[509.2,394.3,20.2]]},"leap":{"h":[[446.7,495.8,126.4],[176.7,129.1,311.5,2]]},"rest":{"h":[[227.8,616.1,270,1],[510.8,452.7,136.8]]},"slide":{"h":[[459.2,463.6,56.3],[111,614.7,270,2]]},"smear":{"h":[null,[377.9,247.3,78.7]]},"snatch":{"h":[[160.8,410.1,258.7,1],null]},"throw":{"h":[null,[136.5,371.8,225.1,2]]}},"archer":{"reach":{"bow":[535.7,413.4,26]},"kneedraw":{"bow":[527.9,337.5,0],"s":[262,313],"ar":1,"bend":1},"knee":{"bow":[529.8,337.5,0]},"skydraw":{"bow":[458.9,101.8,-53],"s":[196,229],"ar":1,"bend":1},"sky":{"bow":[458.7,100.1,-54]},"hopdraw":{"bow":[553,277.4,15.7],"s":[194,172],"ar":1,"bend":1},"hop":{"bow":[549.2,318.2,15.2]},"land":{"bow":[515,416.8,0]},"spy":{"bow":[526.9,320.4,18.8]}},"priest":{"pull":{"hand":[357.9,375.1],"dir":95.1,"at":0.38},"thrust":{"hand":[500.6,388.6],"dir":90,"at":0.8},"pray":{"hand":[510.2,204.8],"dir":0,"floor":1},"give":{"hand":[585.7,200.7],"dir":0,"floor":1},"lift":{"hand":[505.4,88.5],"dir":0,"at":0.35},"sing":{"hand":[569.2,184],"dir":0,"floor":1},"plant":{"hand":[518.8,284.8],"dir":0,"floor":1},"listen":{"hand":[555.7,330.5],"dir":0,"floor":1}}}/*END*/;
  Object.assign(BODY, ACTS.knight); Object.assign(TWO, ACTS.rogue); Object.assign(ARCH, ACTS.archer); Object.assign(PRIE, ACTS.priest);
  const SETS = { rogue: TWO, archer: ARCH, priest: PRIE };
  const GRADE = [['일반', '#f1ece0'], ['고급', '#6fe05a'], ['희귀', '#4fa8ff'], ['영웅', '#b45cff'], ['전설', '#ff9a1f']];
  const GLOW = `<svg width="0" height="0" style="position:absolute"><filter id="ol" x="-60%" y="-40%" width="220%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="2" result="m"/><feGaussianBlur in="m" stdDeviation="2" result="n"/><feFlood flood-color="#efe0bd"/><feComposite in2="n" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></svg>`;
  // 등급마다 무늬가 새겨진 무기 그림(무기_등급.webp).
  const art = (wp, gr) => `${A}arms/${wp}${gr && OWN[wp] ? '_' + gr : ''}.webp`;
  const marks = (who, p) => (window.WEAR ? window.WEAR.marks(who, p) : ''); // 다친 자국
  function layer(who, p, back, front, dx, of) { // 뒤에서부터: 무기, 몸, (시위와 화살)
    return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g${dx ? ` transform="translate(${dx} 0)"` : ''}><g filter="url(#ol)">${back}<image href="${A}rig/${who}_${of || p}.webp" width="640" height="640"/>${marks(who, of || p)}${front || ''}</g></g></svg>`;
  }
  function rigBow(wp, p, gr) {
    const B = ARCH[p], a = B.low ? Object.assign({}, HOLD[wp], { grip: [HOLD[wp].grip[0], HOLD[wp].grip[1] + B.low], size: HOLD[wp].size * B.k }) : HOLD[wp], // low: 손잡이 아래쪽을 쥐고 활 끝을 땅에 짚는다
      [hx, hy, d] = B.bow, t = (d * Math.PI) / 180, kx = a.size * (B.bend ? 1.16 : B.slim || 1), ky = a.size * (B.bend ? 0.95 : 1);
    const P = ([x, y]) => { const u = (x - a.grip[0]) * kx, v = (y - a.grip[1]) * ky; return [hx + u * Math.cos(t) - v * Math.sin(t), hy + u * Math.sin(t) + v * Math.cos(t)]; }, [A1, B1] = a.tip.map(P), m = B.s || [(A1[0] + B1[0]) / 2, (A1[1] + B1[1]) / 2];
    const line = [A1, m, B1].map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' '), str = `<polyline class="bs" points="${line}" fill="none" stroke="#14100d" stroke-width="5.5"/><polyline class="bs" points="${line}" fill="none" stroke="#a8967a" stroke-width="2.4"/>`;
    const an = B.ar && (Math.atan2(hy - 18 * Math.cos(t) - m[1], hx + 18 * Math.sin(t) - m[0]) * 180) / Math.PI, L = a.arrow || 300, arrow = B.ar ? `<g transform="translate(${m}) rotate(${an})"><path d="M-6 0H${L}" stroke="#14100d" stroke-width="11"/><path d="M-4 0H${L}" stroke="#7a5a3a" stroke-width="4.5"/><path d="M${L - 6} -11L${L + 26} 0L${L - 6} 11L${L + 2} 0Z" fill="#c3bda9" stroke="#14100d" stroke-width="5" stroke-linejoin="round"/><path d="M2 0L-9 -11H3L8 -6L11 -11H20L31 0L20 11H11L8 6L3 11H-9Z" fill="#a89777" stroke="#14100d" stroke-width="4.5" stroke-linejoin="round"/></g>` : '';
    const put = (x) => `<g transform="translate(${hx} ${hy}) rotate(${d}) scale(${kx} ${ky}) translate(${-a.grip[0]} ${-a.grip[1]})">${x}</g>`, img = `<image href="${art(wp, gr)}" width="512" height="512"/>`, bow = put(img);
    const up = a.grip[1] - 48, dn = a.grip[1] + 48, limbs = put(`<svg width="512" height="${up}">${img}</svg><svg y="${dn}" width="512" height="${512 - dn}" viewBox="0 ${dn} 512 ${512 - dn}">${img}</svg>`); // 손에 쥔 가운데만 손가락이 덮고, 위아래 활대는 몸 앞에 온다
    return layer('archer', p, bow, limbs + str + arrow, B.dx, B.of); // 가슴이 우리 쪽을 보고 먼 팔로 활을 드니, 시위는 늘 팔 앞(안쪽)에 보인다
  }
  // 석궁은 한 손으로 든다. 화살이 나간 자세에서는 빈 석궁 그림(_off)을 쓴다
  const LOOSED = /^(attack|knee|sky|hop|land)$/;
  function rigSilbi(wp, p, gr) {
    if (wp !== 'w_cross') return rigBow(wp, p, gr);
    const B = ARCH[p] || ARCH.idle, a = HOLD[wp], [x, y, d] = B.bow, src = window.RIG.art(wp, gr), im = LOOSED.test(p) ? src.replace('.webp', '_off.webp') : src;
    return layer('archer', p, `<g transform="translate(${x} ${y}) rotate(${d}) scale(${a.size}) translate(${-a.grip[0]} ${-a.grip[1]})"><image href="${im}" width="512" height="512"/></g>`, '', B.dx, B.of);
  }
  function rigPole(wp, p, gr) {
    const a = HOLD[wp], B = PRIE[p], z = B.floor ? a.size : a.size * 0.9, gy = B.floor ? a.end - (629 - B.hand[1]) / Math.cos((B.dir * Math.PI) / 180) / z : a.top + (a.end - a.top) * B.at;
    // 향로는 갈고리에 매달려 늘 아래로 늘어진다. 내려치면 앞으로 흔들렸다 돌아온다(css .pot)
    const t = (B.dir * Math.PI) / 180, u = a.hang && (a.hang[0] - a.x) * z * (B.turn ? -1 : 1), v = a.hang && (a.hang[1] - gy) * z, pot = a.hang ? `<g transform="translate(${B.hand[0] + u * Math.cos(t) - v * Math.sin(t)} ${B.hand[1] + u * Math.sin(t) + v * Math.cos(t)})"><g class="pot"><image href="${A}arms/${wp}_pot.webp" width="512" height="512" transform="scale(${z}) translate(${-a.hang[0]} ${-a.hang[1]})"/></g></g>` : '';
    return layer('priest', p, `<g transform="translate(${B.hand}) rotate(${B.dir}) scale(${z}) translate(${-a.x} ${-gy})${a.hang && B.turn ? ` translate(${a.x * 2} 0) scale(-1 1)` : ''}"><image href="${art(wp, gr)}" width="512" height="512"/></g>` + pot, '', B.dx);
  }
  function rig(wp, p, gr = 0, who) {
    if (OWN[wp] === 'archer') return rigBow(wp, p, gr); if (OWN[wp] === 'priest') return rigPole(wp, p, gr);
    if (who === 'rogue' && OWN[wp] !== 'rogue') { // 핀이 드는 주먹 무기는 두 손에 씌우고(FIST: 팔이 뻗은 쪽), 갈고리는 가까운 손에만 든다
      const a = HOLD[wp], B = TWO[p], F = FIST[p] || [], src = window.RIG.art(wp, gr), one = ([x, y, d], img, f) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${a.size}) translate(${-a.grip[0]} ${-a.grip[1]})${f ? ` translate(${a.grip[0] * 2} 0) scale(-1 1)` : ''}"><image href="${img}" width="512" height="512"/></g>`;
      const worn = a.glove ? B.h.map((q, i) => (q && F[i] !== null ? one([q[0], q[1], F[i] === undefined ? q[2] : F[i]], src.replace('.webp', '_on.webp'), i) : '')).join('') : '', held = a.glove || !B.h[0] ? '' : one(B.h[0], src, 0);
      return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g${B.dx ? ` transform="translate(${B.dx} 0)"` : ''}><g filter="url(#ol)">${held}<image href="${A}rig/rogue_${p}.webp" width="640" height="640"/>${marks('rogue', p)}${worn}</g></g></svg>`;
    }
    if (OWN[wp] === 'rogue') {
      const a = HOLD[wp], B = TWO[p], one = ([x, y, d, f]) => `<g transform="translate(${x} ${y}) rotate(${d === 84 && a.lie || d}) scale(${a.size}) translate(${-a.grip[0]} ${-a.grip[1]})${(a.belly ? !f || f === 3 : f === 1 || f === 3) ? ` translate(${a.grip[0] * 2} 0) scale(-1 1)` : ''}"><image href="${art(wp, gr)}" width="512" height="512"/></g>`, arms = B.h.slice().reverse().map((q) => (q ? one(q) : '')).join('');
      return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g${B.dx ? ` transform="translate(${B.dx} 0)"` : ''}><g filter="url(#ol)">${arms}<image href="${A}rig/rogue_${p}.webp" width="640" height="640"/>${marks('rogue', p)}</g></g></svg>`;
    }
    const a = HOLD[wp], name = a[p] || p, B = Object.assign({}, BODY[name], /low|back|torn/.test(p) && a.idle === 'tall' ? { dir: 0, cut: 0 } : {}), gy = B.floor ? 16 + (634 - B.hand[1]) / a.size : a.grip[1] + (p === 'raise' && a.up || 0), im = (s) => `<image href="${A}rig/knight_${B.body || name}${s}.webp" width="640" height="640"/>`;
    // 한쪽만 날인 칼은 치켜들고 벨 때 뒤집어 날이 앞과 아래를 보게 한다
    const flip = a.edge && /^(attack|raise|sweep|dash|pommel|oath|heave|crash|ward)$/.test(p) ? ` translate(${a.grip[0] * 2} 0) scale(-1 1)` : '';
    const at0 = `transform="translate(${B.hand}) rotate(${B.dir}) scale(${a.size}) translate(${-a.grip[0]} ${-gy})${flip}"`, blade = `<svg width="512" height="${B.cut ? a.grip[1] + 12 : 512}"><image href="${art(wp, gr)}" width="512" height="512"/></svg>`;
    const arm = `<g ${at0}>${blade}</g>`; // 밝은 테두리는 사람과 무기에만
    return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g${B.dx ? ` transform="translate(${B.dx} 0)"` : ''}><g filter="url(#ol)">${B.back ? arm + im('') + marks('knight', B.body || name) : im('') + marks('knight', B.body || name) + arm + im('_f')}</g></g></svg>`;
  }
  // 그 사람이 가진 자세들
  const poses = (who, wp) => (who === 'knight' ? ['idle', 'raise', 'attack', 'hurt', 'guard', 'kneel', 'low', 'back', 'torn'].filter((p) => p !== 'raise' || HOLD[wp].raise).concat(Object.keys(ACTS.knight)) : Object.keys(SETS[who]));
  window.RIG = { FIST, silbi: rigSilbi, OWN, HOLD, BODY, TWO, ARCH, PRIE, SETS, GRADE, GLOW, rig, poses };
})();
