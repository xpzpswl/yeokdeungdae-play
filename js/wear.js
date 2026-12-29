// 다친 모습: 체력이 줄수록 몸에 상처 그림이 붙는다. 아군은 70·50·30%, 적은 50·20%에서 달라진다. rig.js가 몸 그림 위에 얹고, 단계는 fight-ui.js가 정한다
(function () {
  const DRAWN = ['low', 'back', 'torn'], SKIN = ['scratch', 'slash', 'cut', 'trickle'], BLOOD = ['stain', 'splat'];
  // 자세마다 상처가 붙는 자리(640칸 그림 기준): [뺨, 어깨, 가슴, 앞쪽 옷자락, 뒤쪽 옷자락]
  const AT = {
    knight: { down: [[352, 83], [211, 171], [349, 200], [413, 413], [240, 440]], raise: [[337, 211], [160, 287], [307, 307], [347, 440], [173, 493]], strike: [[448, 247], [327, 273], [300, 327], [307, 440], [133, 480]], lunge: [[413, 287], [293, 300], [253, 360], [307, 467], [133, 507]], hurt: [[227, 91], [173, 180], [307, 187], [467, 387], [253, 387]], guard: [[424, 229], [240, 280], [287, 353], [413, 467], [200, 473]], kneel: [[433, 260], [287, 293], [267, 360], [267, 493], [187, 533]] },
    rogue: { idle: [[400, 117], [260, 240], [387, 287], [400, 453], [260, 440]], raise: [[407, 273], [160, 287], [293, 380], [360, 467], [147, 520]], attack: [[431, 333], [213, 400], [307, 413], [413, 487], [187, 553]], hurt: [[247, 113], [200, 253], [347, 227], [467, 320], [293, 440]], kneel: [[460, 327], [213, 320], [280, 413], [433, 467], [233, 547]] },
    archer: { idle: [[333, 127], [200, 287], [300, 267], [367, 440], [227, 440]], raise: [[340, 127], [227, 240], [300, 267], [373, 440], [173, 440]], draw: [[333, 133], [120, 200], [307, 267], [373, 433], [173, 440]], attack: [[340, 133], [120, 200], [280, 267], [387, 440], [173, 447]], hurt: [[267, 104], [147, 287], [340, 227], [373, 427], [227, 433]], kneel: [[420, 309], [173, 373], [267, 367], [373, 460], [233, 547]] },
    priest: { idle: [[377, 113], [260, 213], [320, 320], [373, 507], [213, 507]], raise: [[393, 193], [240, 173], [367, 313], [400, 507], [213, 480]], attack: [[377, 220], [213, 253], [260, 327], [320, 493], [107, 467]], heal: [[353, 123], [227, 220], [313, 313], [380, 507], [200, 500]], hurt: [[213, 113], [187, 247], [300, 300], [333, 467], [173, 513]], kneel: [[473, 280], [307, 293], [360, 400], [387, 533], [200, 567]] },
  };
  AT.knight.tall = AT.knight.down;
  // 새로 그린 세 모습(지침, 붕대, 옷만 망가짐)은 서 있는 자세와 자리가 거의 같다. 찢어진 자국은 이미 그려져 있어 피만 얹는다
  for (const k in AT) { const s = AT[k].idle || AT[k].down; DRAWN.forEach((p) => { AT[k][p] = s; }); }
  // 단계마다 더해지는 상처: [그림, 자리, 크기, 각도, 옆으로, 아래로, 진하기]
  const IRON = [[['scratch', 0, 46, 0], ['scrape', 2, 92, 0], ['rip', 3, 84, 14]], [['cut', 1, 96, 0], ['rip', 4, 130, 6], ['stain', 3, 105, 0, -40, -40, 0.85], ['dust', 4, 120, 0, 40, 30, 0.7]], [['crack', 2, 150, 0], ['trickle', 0, 62, 0, -8, -26], ['stain', 1, 90, 40, 10, 40, 0.9], ['rip', 3, 140, -8, 20, 0], ['soot', 2, 130, 0, 20, 90, 0.6]]];
  const CLOTH = [[['scratch', 0, 42, 0], ['rip', 3, 78, 12], ['dust', 2, 100, 0, 0, 0, 0.6]], [['slash', 1, 84, 0], ['rip', 4, 120, 8], ['stain', 2, 92, 0, 10, 20, 0.85], ['splat', 3, 70, 0, -24, -24]], [['trickle', 0, 58, 0, -6, -26], ['stain', 1, 84, 60, 10, 30, 0.9], ['rip', 3, 125, -10, 0, 10], ['soot', 4, 140, 0, 30, 20, 0.6], ['cut', 2, 84, 20, 0, -20]]];
  // 몸 그림 위에 얹을 상처들. 몸 밖으로는 나가지 않게 몸 그림으로 가린다
  function marks(who, p) {
    const a = AT[who] && AT[who][p]; if (!a) return '';
    const id = `wr_${who}_${p}`, one = ([k, n, z, r, dx = 0, dy = 0, o = 1]) => { const x = a[n][0] + dx, y = a[n][1] + dy; return `<image href="assets/fx/wear_${k}.webp" x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}" transform="rotate(${r} ${x} ${y})" opacity="${o}"/>`; };
    // w: 몸의 상처. 지금 체력을 따라 나타나고 낫는다. c: 옷과 갑옷의 피와 찢어진 자국. 그 전투에서 가장 심했던 때 그대로 남는다
    const drawn = DRAWN.includes(p), set = (l, i, k, ok) => { const t = l.filter(ok).map(one).join(''); return t ? `<g class="${k}${i + 1}">${t}</g>` : ''; };
    return `<mask id="${id}" style="mask-type:alpha"><image style="visibility:visible" href="assets/rig/${who}_${p}.webp" width="640" height="640"/></mask><g class="wr" mask="url(#${id})">${(who === 'knight' ? IRON : CLOTH).map((l, i) => set(l, i, 'c', ([k]) => (drawn ? BLOOD.includes(k) : !SKIN.includes(k))) + (drawn ? '' : set(l, i, 'w', ([k]) => SKIN.includes(k)))).join('')}</g>`;
  }
  const FOES = ['bell', 'bloom', 'boss', 'captain', 'conductor', 'f_cart', 'f_chain', 'f_collector', 'f_crab', 'f_giant', 'f_guest', 'f_hand', 'f_lamp', 'f_pot', 'foreman', 'g_arm', 'g_eye', 'g_titan', 'gardener', 'hound', 'inspector', 'j_pillar', 'j_plug', 'j_ringer', 'lungkeeper', 'miner', 'moth', 'novice', 'p_blade', 'p_chief', 'p_drum', 'p_lamp', 'p_lance', 'sailor', 'scale', 'shell', 'spider', 't_beast', 't_human', 't_machine', 't_sea', 'wax', 'weight']; // 망가진 그림이 있는 적: assets/foes/worn/<이름>_<단계>_<자세>.webp
  // 0 멀쩡함부터. 아군은 3단계, 적은 2단계
  const stage = (hero, hp, max) => { const r = hp / max; return hero ? (r > 0.7 ? 0 : r > 0.5 ? 1 : r > 0.3 ? 2 : 3) : r > 0.5 ? 0 : r > 0.2 ? 1 : 2; };
  window.WEAR = { AT, marks, stage, FOES };
})();
