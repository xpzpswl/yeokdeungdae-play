// 무기를 든 모습(2): 나머지 여덟 직업. rig.js의 넷과 같은 방식이고, 무기는 늘 손 뒤로 지나간다. 값은 rig8/mkrig.mjs가 막대를 재어 넣는다
(function () {
  const R = window.RIG, A = 'assets/', { HOLD, OWN } = R;
  // 자세마다 손의 자리 [x, y, 각도]. 0 = 위, 90 = 앞. 두 번째는 다른 손
  const HANDS = /*HANDS*/{
    gate: {"attack":{"h":[[482.6,260.4,103]]},"guard":{"h":[[65.8,370.9,347.7]]},"hurt":{"h":[[57.2,361.3,338]]},"idle":{"h":[[43.2,370,352]]},"kneel":{"h":[[592.5,369.5,180]]},"raise":{"h":[[130.5,82.7,304.6]]},"low":{"h":[[43.2,370,352]]},"back":{"h":[[43.2,370,352]]},"torn":{"h":[[43.2,370,352]]}},
    hook: {"attack":{"h":[[530.3,269.7,94.8],[110.8,435.9,235]],"g":[92,225]},"hurt":{"h":[[135.2,429.1,227.8],[518.5,124,135.1]],"g":[200,72]},"idle":{"h":[[159.1,402.5,232.3],[509,401.4,127.6]],"g":[215,145]},"kneel":{"h":[[129.8,492.2,234.4],[518.8,607.3,90]],"g":[222,170]},"raise":{"h":[[92.8,280.2,227.8],[581.5,236.6,19.4]],"g":[205,50]},"low":{"h":[[159.1,402.5,232.3],[509,401.4,127.6]],"g":[215,145]},"back":{"h":[[159.1,402.5,232.3],[509,401.4,127.6]],"g":[215,145]},"torn":{"h":[[159.1,402.5,232.3],[509,401.4,127.6]],"g":[215,145]}},
    brawler: {"attack":{"h":[[519.9,306.1,92.5],[108.7,441.8,224.8]],"g":[92,214]},"hurt":{"h":[[105,408.7,215.1],[533.5,197.8,145.8]],"g":[196,84]},"idle":{"h":[[129.8,395.9,220.1],[491.7,399.5,136.7]],"g":[207,151]},"kneel":{"h":[[129.2,526.2,226],[448.3,611.3,89.9]],"g":[197,176]},"raise":{"h":[[124.2,299.5,212.3],[560.8,272.4,13.3]],"g":[180,46]},"low":{"h":[[129.8,395.9,220.1],[491.7,399.5,136.7]],"g":[207,151]},"back":{"h":[[129.8,395.9,220.1],[491.7,399.5,136.7]],"g":[207,151]},"torn":{"h":[[129.8,395.9,220.1],[491.7,399.5,136.7]],"g":[207,151]}},
    h_hound: {"attack":{"h":[[495.8,284.7,92.2],[106.9,410.6,220.9]]},"hurt":{"h":[[168.3,361.3,219.9],[484.5,111.7,142.5]]},"idle":{"h":[[187.7,359.2,221.3],[453.4,360.9,138.8]]},"kneel":{"h":[[157.2,487.9,227.4],[447,609.5,89.9]]},"raise":{"h":[[132.7,387.4,221.7],[541,349.5,20.8]]},"low":{"h":[[187.7,359.2,221.3],[453.4,360.9,138.8]]},"back":{"h":[[187.7,359.2,221.3],[453.4,360.9,138.8]]},"torn":{"h":[[187.7,359.2,221.3],[453.4,360.9,138.8]]}},
    sew: {"attack":{"h":[[389.8,340.4,92.7]]},"heal":{"h":[[506,128.8,0]]},"hurt":{"h":[[546.3,271.5,11.4]]},"idle":{"h":[[497.7,261.5,0]]},"kneel":{"h":[[508.5,354.9,360]]},"raise":{"h":[[161.2,106.4,305.4]]},"low":{"h":[[497.7,261.5,0]]},"back":{"h":[[497.7,261.5,0]]},"torn":{"h":[[497.7,261.5,0]]}},
    lamp: {"attack":{"h":[[483.7,221.9,52.1]]},"hurt":{"h":[[568.2,198.4,13.8]]},"idle":{"h":[[541,206,0]]},"kneel":{"h":[[541.8,313,0]]},"raise":{"h":[[502.7,56.2,0]]},"low":{"h":[[541,206,0]]},"back":{"h":[[541,206,0]]},"torn":{"h":[[541,206,0]]}},
    tuner: {"attack":{"h":[[489.4,239.3,52.1]]},"hurt":{"h":[[517.4,193.7,14.3]]},"idle":{"h":[[540,214,0]]},"kneel":{"h":[[539,327.5,0]]},"raise":{"h":[[532,54.2,0]]},"low":{"h":[[540,214,0]]},"back":{"h":[[540,214,0]]},"torn":{"h":[[540,214,0]]}},
    h_mask: {"attack":{"h":[[413.7,251,58.1]]},"hurt":{"h":[[543.7,192.4,13.7]]},"idle":{"h":[[537.5,192.5,0.1]]},"kneel":{"h":[[535.9,322.5,0.2]]},"raise":{"h":[[536.3,60.3,0]]},"low":{"h":[[537.5,192.5,0.1]]},"back":{"h":[[537.5,192.5,0.1]]},"torn":{"h":[[537.5,192.5,0.1]]}},
  }/*END*/;
  // 처음부터 드는 무기(낡은 무기)와 들 수 있는 무기
  const KIT = {
    gate: ['w_bar', 'w_hinge', 'w_great', 'w_lance'], hook: ['w_chain', 'w_sickle', 'w_twin', 'w_venom', 'w_fist', 'w_spin'], brawler: ['w_fist', 'w_spin', 'w_sickle', 'w_twin', 'w_venom', 'w_chain'],
    h_hound: ['w_club', 'w_horn'], sew: ['w_needle', 'w_shears', 'w_bell', 'w_iron', 'w_censer'], lamp: ['w_lamp', 'w_flash', 'w_fork', 'w_glass', 'w_folding'], tuner: ['w_fork', 'w_flash', 'w_glass', 'w_lamp', 'w_folding'], h_mask: ['w_folding', 'w_fork', 'w_flash', 'w_glass', 'w_lamp'],
  };
  // grip: 쥐는 자리, size: 크기, both: 두 손에 하나씩, pole: 긴 자루(x, 위 끝, 아래 끝), glove: 주먹에 씌운다
  const NEW = /*NEW*/{
    w_chain: {"grip":[252,417],"size":0.62},
    w_club: {"grip":[254,370],"size":0.62},
    w_fist: {"grip":[255,95],"size":0.34,"glove":1,"far":0.45},
    w_spin: {"grip":[262,103],"size":0.38,"glove":1,"far":0.45},
    w_flash: {"grip":[255,358],"size":0.52},
    w_folding: {"grip":[256,452],"size":0.6},
    w_fork: {"grip":[256,411],"size":0.62},
    w_horn: {"grip":[251,395],"size":0.62},
    w_lamp: {"pole":[255,22,488],"size":1.2,"far":0.88},
    w_needle: {"pole":[264,16,498],"size":1.15,"far":0.88},
    w_shears: {"pole":[255,21,492],"size":1.2,"far":0.88},
    w_glass: {"grip":[257,392],"size":0.6},
  }/*END*/;
  for (const k in NEW) if (!HOLD[k]) HOLD[k] = Object.assign({ far: 0.6, raise: 1 }, NEW[k]);
  const PAIR = ['w_twin', 'w_venom', 'w_sickle'], ART = new Set(Object.keys(OWN).concat(/*ART*/["w_cross","w_bar","w_bell","w_censer","w_chain","w_club","w_fan","w_fist","w_flash","w_folding","w_fork","w_glass","w_great","w_hinge","w_horn","w_iron","w_lamp","w_lance","w_long","w_needle","w_shears","w_sickle","w_spin","w_twin","w_venom"]/*END*/)); // ART: 등급 무늬까지 그려 둔 무기
  const art = (wp, gr) => `${A}arms/${wp}${gr && ART.has(wp) ? '_' + gr : ''}.webp`;
  // 휘어진 날은 손마다 뒤집어 날이 바깥을 본다
  const turned = (a, wp, p, i) => { const f = p === 'attack' ? (i ? 2 : 0) : p === 'hurt' || p === 'kneel' ? (i ? 3 : 1) : i ? 0 : 1; return a.belly ? !f || f === 3 : f === 1 || f === 3; };
  const place = (x, y, d, z, gx, gy, img, flip) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${z}) translate(${-gx} ${-gy})${flip ? ` translate(${gx * 2} 0) scale(-1 1)` : ''}"><image href="${img}" width="512" height="512"/></g>`;
  function draw(who, wp, p, gr = 0) {
    const q = HANDS[who][p] ? p : 'idle', B = HANDS[who][q], a = HOLD[wp], src = art(wp, gr), n = NEW[wp] || {}, x0 = n.pole ? n.pole[0] : a.x;
    let back = '', front = '';
    if (x0) { // 긴 자루. 곧게 서면 끝이 땅에 닿고, 휘두를 때는 아래쪽을 쥔다
      const [x, y, d] = B.h[0], top = n.pole ? n.pole[1] : a.top, end = n.pole ? n.pole[2] : a.end, up = Math.abs(((d + 180) % 360) - 180) < 25, z = (a.size || 1.2) * (up ? 1 : 0.9), gy = up ? Math.max(end - (629 - y) / Math.cos((d * Math.PI) / 180) / z, top + (end - top) * 0.22) : top + (end - top) * 0.8;
      back = place(x, y, d, z, x0, gy, src, d > 180 && !up);
      if (a.hang) { const t = (d * Math.PI) / 180, s = d > 180 && !up ? -1 : 1, u = (a.hang[0] - x0) * z * s, v = (a.hang[1] - gy) * z; back += `<g transform="translate(${x + u * Math.cos(t) - v * Math.sin(t)} ${y + u * Math.sin(t) + v * Math.cos(t)})"><g class="pot"><image href="${A}arms/${wp}_pot.webp" width="512" height="512" transform="scale(${z}) translate(${-a.hang[0]} ${-a.hang[1]})"/></g></g>`; }
    } else if (n.glove) front = B.h.map((h, i) => { const [x, y, d] = h; return place(x, y, B.g ? B.g[i] : d, a.size, a.grip[0], a.grip[1], src.replace('.webp', '_on.webp'), i); }).join(''); // _on: 팔 끼우는 구멍을 비운 그림
    else if (PAIR.includes(wp)) back = B.h.map(([x, y, d], i) => place(x, y, d, a.size, a.grip[0], a.grip[1], src, turned(a, wp, q, i))).reverse().join('');
    else {
      const [x, y, d] = B.h[0], gy = who === 'gate' && q === 'kneel' ? 16 + (634 - y) / a.size : a.grip[1]; // 무릎을 꿇으면 날 끝을 땅에 짚는다
      back = place(x, y, d, a.size, a.grip[0], gy, src, a.edge && (q === 'attack' || q === 'raise'));
    }
    const marks = window.WEAR ? window.WEAR.marks(who, q) : '';
    return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g${B.dx ? ` transform="translate(${B.dx} 0)"` : ''}><g filter="url(#ol)">${back}<image href="${A}rig/${who}_${q}.webp" width="640" height="640"/>${marks}${front}</g></g></svg>`;
  }
  // 서린은 칼을 바꾸지 않아 칼까지 함께 그려 둔 그림을 쓴다. [그림, 배율, 가로 옮김]
  const MUSA = /*MUSA*/{ idle: ['idle', 0.96, -1], raise: ['raise', 1.02, 37], attack: ['attack', 1.1475, 73], dodge: ['dodge', 0.951, -10], counter: ['counter', 1.1, 25], slip: ['slip', 1.3275, 96], dash: ['dash', 1.1475, -10], draw: ['draw', 0.93, -30], grip: ['grip', 0.93, -31], sheathe: ['sheathe', 0.957, -10], shut: ['shut', 0.957, -10], breathe: ['breathe', 0.98, -43], exhale: ['exhale', 0.98, -44], dare: ['dare', 1.04, 9], flick: ['flick', 1.04, 1], hide: ['hide', 0.9, 10], snatch: ['snatch', 1.84, 51], loot: ['loot', 1.006, -12], hurt: ['hurt', 1.1, -10], guard: ['guard', 0.963, -8], kneel: ['kneel', 1.02, 63], low: ['low', 1.02, -2], back: ['back', 1, -10], torn: ['torn', 1, -8], through: ['through', 0.94, -32] }/*END*/;
  const whole = (p) => { const q = MUSA[p] ? p : 'idle', [f, z, dx] = MUSA[q] || ['idle', 1, 0], s = 640 * z; return `<svg class="pic" data-p="${p}" viewBox="0 0 640 640"><g filter="url(#ol)"><image href="${A}rig/musa_${f}.webp" x="${320 - s / 2 + dx}" y="${631 - 631 * z}" width="${s}" height="${s}"/></g></svg>`; };
  // 기술마다 다른 자세. [치켜드는 자세, 닿는 자세, 움직임]. 그 그림이 없으면 예전처럼 raise와 attack을 쓴다
  const ACT = {
    knight: { cleave: ['wind', 'sweep', 'slash'], e_dark_n: ['wind', 'sweep', 'slash'], sunder: ['raise', 'attack', 'chop'], latch: ['raise', 'attack', 'chop'], e_demon_n: ['raise', 'attack', 'chop'], e_holy_n: ['raise', 'attack', 'chop'], e_divine_n: ['wind', 'sweep', 'triple'], slam: ['coil', 'shove', 'ram'], bash: ['coil', 'shove', 'ram'], pommel: ['ward', 'pommel', 'hilt'], charge: ['coil', 'dash', 'rush'], u_knight: ['heave', 'crash', 'mountain'], door: ['coil', 'wall', 'wall'], brace: ['coil', 'wall', 'lock'], oath: ['oath', 'oath', 'vow'], knock: ['ward', 'bang', 'knock'], riposte: ['coil', 'ward', 'stance'] }, // 로제트: 셋째 칸은 fight-ui.js의 ROSETTE에 있는 움직임 이름
    rogue: { stab: ['raise', 'attack', 'stab'], backstab: ['hide', 'attack', 'behind'], slash: ['fold', 'cross', 'slash'], reap: ['raise', 'cross', 'rip'], hook: ['fold', 'cross', 'slash'], sweep: ['fold', 'cross', 'slash'], combo: ['fold', 'cross', 'slash'], whirl: ['fold', 'cross', 'slash'], upper: ['fold', 'cross', 'slash'], gut: ['raise', 'cross', 'rip'], toss: ['raise', 'cross', 'rip'], venom: ['smear', 'slide', 'venom'], pilfer: ['raise', 'snatch', 'pick'], knife: ['aim', 'fling', 'knife'], anchor: ['aim', 'fling', 'knife'], vanish: ['hide', 'hide', 'vanish'], breathe: ['rest', 'rest', 'rest'], taunt: ['raise', 'beckon', 'dare'], e_demon_n: ['raise', 'cross', 'rip'], e_dark_n: ['hide', 'attack', 'behind'], e_holy_n: ['fold', 'cross', 'slash'], e_divine_n: ['fold', 'cross', 'triple'], u_rogue: ['hide', 'after', 'three'] }, // 핀: 셋째 칸은 fight-ui.js의 PIN에 있는 움직임 이름
    // 실비: 셋째 칸은 fight-ui.js의 SILBI에 있는 움직임 이름
    archer: { shot: ['raise', 'attack', 'shot'], e_demon_f: ['raise', 'attack', 'shot'], e_divine_f: ['raise', 'attack', 'shot'], e_holy_f: ['raise', 'attack', 'shot'], e_dark_f: ['skydraw', 'sky', 'rain'], aim: ['kneedraw', 'knee', 'mark'], pin: ['kneedraw', 'knee', 'pin'], finisher: ['kneedraw', 'knee', 'last'], volley: ['skydraw', 'sky', 'rain'], u_archer: ['skydraw', 'sky', 'storm'], skirmish: ['hopdraw', 'hop', 'hop'], cover: ['kneedraw', 'knee', 'cover'], falcon: ['spy'] },
    // 아네사: 셋째 칸은 fight-ui.js의 ANESA에 있는 움직임 이름. 내려치기는 원래 자세를 쓴다
    priest: { brand: ['pull', 'thrust', 'brand'], acid: ['raise', 'attack', 'smoke'], mend: ['pray', 'give', 'give'], suture: ['pray', 'give', 'give'], patch: ['pray', 'give', 'give'], e_demon_h: ['pray', 'give', 'give'], e_dark_h: ['pray', 'give', 'give'], e_divine_h: ['pray', 'give', 'give'], hymn: ['lift', 'sing', 'sing'], incense: ['lift', 'sing', 'sing'], e_holy_h: ['lift', 'sing', 'sing'], ward: ['lift', 'plant', 'plant'], u_priest: ['lift', 'plant', 'candles'], absolve: ['listen', 'listen', 'listen'] },
    musa: { m_cut: ['raise', 'attack', 'cut'], m_slip: ['dash', 'slip', 'pass'], m_high: ['raise'], u_musa: ['draw', 'sheathe', 'flash'], breathe: ['breathe'], vanish: ['hide'], taunt: ['dare'], pilfer: ['dash', 'snatch', 'filch'] },
  };
  const { rig, poses } = R;
  // 이 사람이 이 무기를 든 그림이 있는가
  R.ACT = ACT;
  const BOWS = ['w_long', 'w_fan', 'w_cross'];
  R.can = (who, wp) => (who === 'archer' ? BOWS.includes(wp) : who === 'musa' ? wp === 'w_musa' : who === 'rogue' && ['w_fist', 'w_spin', 'w_chain'].includes(wp) || OWN[wp] === who || !!(HANDS[who] && KIT[who].includes(wp) && HOLD[wp]));
  R.first = (who) => (KIT[who] || [])[0]; HOLD.w_musa = { grip: [256, 420], size: 0.8, far: 0.58, raise: 1 }; R.KIT = KIT; R.HANDS = HANDS; R.art = art; R.ART = ART;
  R.rig = (wp, p, gr, who) => (who === 'archer' ? R.silbi(wp, p, gr) : who === 'musa' ? whole(p) : who && who !== 'rogue' && OWN[wp] !== who ? draw(who, wp, p, gr) : rig(wp, p, gr, who));
  R.poses = (who, wp) => (who === 'musa' ? Object.keys(MUSA) : HANDS[who] ? Object.keys(HANDS[who]) : poses(who, wp));
})();
