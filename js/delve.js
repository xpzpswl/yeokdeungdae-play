// 위에서 보며 걷는 던전: 방을 잇고, 밧줄 던전(rope.js)이 정한 내용물을 그 방들에 나눠 놓는다. DOM을 모릅니다.
// 사건·싸움·보상은 rope.js와 run.js가 하던 그대로다. 여기서는 어디에 있는지, 걷는 동안 무슨 일이 생기는지만 맡는다.
//   run.delve = { at: 지금 방, pos: [x, y], from: 들어온 문, dim: 어둠 속에서 걸은 거리, rooms: [방] }
//   방 = { k: 그림, flip: 좌우 뒤집기, ex: [문마다 { to, ex } 또는 null], spots: [자리], seen, trod: [걸은 점] }
//   자리 = { r, c: run.map.rooms[r].cells[c] (c가 -1이면 방 자체), at: 물건, go: 다가서는 곳, look: 그림, kind }
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, P = YD.rope, W = 1536, H = 1024, CELL = 16, GW = W / CELL, GH = H / CELL;
  const RATE = 0.0105, CALM = 26, DIM = 260, BLACK = 8, LURK = 420, AMBUSH = 22, WOKE = 5, SWELL = 1700; // 1px 걸을 때 드는 등불, 이 밑이면 지친다, 지치는 간격, 이 밑이면 습격당할 수 있다, 습격을 따지는 간격, 확률 %, 들켰을 때의 스트레스, 물이 한 칸 차는 거리
  // 방 그림마다의 바닥과 자리. ex: [종류 L 왼쪽 문 | R 오른쪽 문 | down 내려가는 구멍 | up 사다리, 그림 속 자리, 다가서는 곳, 막을 때 놓을 곳]
  // fix: 그림에 이미 있는 물건, free: 물건을 놓을 수 있는 곳, den: 괴물이 자리 잡는 곳(둘이면 그 사이를 오간다), big: 사람을 가리는 물건 [밑선, 오려 낼 모양]
  const GLASS = [[214, 378], [1322, 378], [1370, 868], [166, 868]], HALL = [[217, 345], [1319, 345], [1370, 868], [166, 868]], DOORS = [['L', [172, 575], [226, 618]], ['R', [1364, 575], [1310, 618]]]; // 서고의 큰 방들
  const ROOMS = {
    A: { floor: [[185, 470], [250, 392], [375, 385], [430, 455], [490, 460], [650, 368], [760, 352], [880, 335], [985, 355], [1110, 430], [1200, 530], [1290, 575], [1330, 640], [1275, 690], [1300, 760], [1180, 850], [1040, 915], [910, 895], [860, 840], [760, 815], [690, 830], [640, 780], [500, 780], [440, 880], [330, 950], [110, 970], [100, 850], [170, 750], [240, 710], [335, 680], [345, 590], [280, 530], [200, 520]], no: [[[1012, 700], [1125, 690], [1168, 630], [1255, 730], [1205, 825], [1055, 845]]],
      start: [1035, 400], ex: [['R', [1310, 520], [1268, 585]], ['down', [1120, 760], [985, 765]]], fix: [{ at: [225, 620], go: [365, 640], look: 'crate' }, { at: [520, 360], go: [560, 470], look: 'gap' }], free: [[290, 850], [640, 690], [760, 420]], den: [] },
    B: { floor: [[300, 362], [1225, 362], [1250, 450], [1245, 520], [1295, 590], [1200, 640], [1125, 680], [1105, 755], [1000, 770], [320, 780], [235, 755], [205, 690], [240, 610], [285, 535], [285, 430]], no: [[[500, 530], [545, 500], [590, 530], [590, 570], [500, 570]], [[930, 545], [975, 515], [1020, 545], [1020, 585], [930, 585]]],
      water: [[370, 455], [560, 432], [720, 440], [980, 430], [1130, 450], [1220, 520], [1180, 600], [1040, 640], [640, 650], [350, 635], [305, 575], [335, 490]],
      ex: [['L', [240, 500], [275, 565]], ['R', [1300, 500], [1262, 570]]], fix: [{ at: [1215, 670], go: [1115, 715], look: 'crate' }, { at: [905, 612], go: [890, 600], look: 'glint' }], free: [[330, 405], [640, 735], [860, 395]], den: [[760, 560]],
      big: [[[506, 548], [581, 548], [[515, 462], [545, 442], [571, 446], [572, 522], [581, 530], [581, 545], [562, 557], [526, 557], [506, 545], [506, 530], [515, 522]]], [[936, 563], [1014, 563], [[946, 500], [995, 480], [1005, 486], [1004, 538], [1014, 548], [1014, 560], [994, 572], [954, 572], [936, 560], [936, 548], [946, 538]]]] },
    C: { floor: [[150, 565], [240, 485], [310, 415], [430, 355], [640, 312], [900, 312], [1110, 365], [1270, 415], [1040, 545], [1030, 650], [1095, 690], [1195, 815], [1190, 870], [1010, 910], [900, 862], [640, 845], [500, 872], [430, 920], [310, 915], [200, 875], [120, 780], [110, 640]], no: [[[585, 350], [610, 325], [800, 300], [842, 345], [842, 452], [668, 494], [585, 448]], [[140, 725], [315, 680], [425, 815], [230, 880]], [[630, 840], [700, 800], [800, 800], [870, 860], [870, 960], [630, 960]]],
      ex: [['L', [170, 420], [215, 530]], ['R', [1200, 620], [1050, 655], 'stair'], ['down', [275, 780], [455, 780]]], fix: [{ at: [710, 385], go: [745, 505], look: 'chest' }, { at: [750, 860], go: [750, 785], look: 'sacks' }], free: [[1090, 430], [430, 400], [1060, 830]], den: [[880, 660], [480, 620]],
      big: [[[662, 472], [812, 440], [[610, 345], [640, 325], [765, 306], [796, 320], [814, 352], [814, 442], [664, 475], [610, 436]]]] },
    D: { floor: [[130, 238], [230, 228], [330, 232], [405, 300], [445, 350], [560, 400], [700, 412], [900, 435], [955, 490], [900, 570], [830, 608], [690, 648], [645, 700], [655, 748], [760, 800], [960, 850], [1150, 842], [1280, 842], [1385, 890], [1330, 915], [1190, 898], [1030, 922], [850, 902], [700, 868], [590, 828], [500, 785], [482, 730], [505, 665], [600, 605], [760, 550], [790, 490], [750, 452], [570, 437], [420, 425], [345, 388], [300, 320], [240, 292], [150, 262]], no: [],
      ex: [['up', [160, 140], [190, 245]], ['up', [1355, 780], [1335, 888]]], fix: [{ at: [855, 370], go: [845, 445], look: 'oil' }], free: [], den: [], trap: [[722, 612, 1]] },
    E: { floor: [[285, 545], [300, 465], [380, 395], [520, 335], [700, 310], [770, 330], [960, 350], [1110, 380], [1200, 440], [1235, 505], [1320, 620], [1310, 690], [1240, 750], [1170, 810], [1000, 855], [860, 880], [680, 885], [520, 850], [380, 800], [270, 715], [215, 650]], no: [[[640, 500], [700, 440], [830, 430], [890, 470], [935, 590], [880, 625], [700, 620], [645, 570]], [[1015, 745], [1085, 645], [1225, 685], [1165, 800]]],
      ex: [['L', [240, 490], [262, 592]], ['R', [1300, 490], [1268, 585]], ['down', [1120, 715], [985, 720]]], fix: [{ at: [765, 520], go: [765, 655], look: 'well' }, { at: [875, 265], go: [880, 378], look: 'gap' }], free: [[470, 440], [430, 740], [760, 825], [1120, 440]], den: [[470, 600], [640, 770]], trap: [[590, 385], [930, 790]],
      big: [[[655, 575], [880, 590], [[655, 480], [690, 450], [820, 442], [850, 438], [882, 450], [882, 510], [925, 565], [925, 600], [855, 612], [760, 608], [690, 592], [655, 560]]]] },
    F: { floor: [[395, 480], [1040, 480], [1050, 600], [1160, 615], [1190, 680], [1160, 735], [350, 735], [335, 670], [375, 590], [400, 545]], no: [[[680, 600], [720, 560], [785, 560], [825, 600], [785, 655], [720, 655]]],
      ex: [['L', [360, 505], [400, 592]]], fix: [{ at: [750, 605], go: [750, 700], look: 'fire' }, { at: [1115, 510], go: [1000, 640], look: 'bowl' }, { at: [585, 430], go: [585, 520], look: 'bed' }], free: [[480, 700]], den: [] },
    G: { floor: [[185, 325], [1330, 325], [1365, 388], [855, 372], [855, 772], [1430, 772], [1375, 885], [180, 890], [115, 770], [105, 690], [150, 590], [170, 430]], no: [],
      ex: [['L', [95, 450], [165, 575]]], fix: [], free: [[330, 400], [1180, 840], [1000, 352], [330, 830]], den: [[770, 590], [620, 400]], trap: [[430, 640]] },
    H: { floor: [[262, 530], [285, 512], [1250, 512], [1300, 578], [240, 578]], no: [],
      ex: [['L', [240, 485], [268, 555]], ['R', [1300, 485], [1268, 555]]], fix: [], free: [], den: [[700, 548], [860, 548]], trap: [] },
    // 가라앉은 서고. maze가 있는 방은 책장을 세워 미로를 만든다 (아래 shelve)
    LA: { floor: [[262, 412], [275, 388], [1222, 388], [1308, 460], [1352, 640], [1316, 820], [1146, 878], [326, 878], [194, 752], [194, 568]], no: [[[1030, 680], [1210, 680], [1210, 842], [1030, 842]], [[180, 610], [350, 610], [350, 728], [180, 728]], [[275, 380], [440, 380], [492, 470], [482, 528], [285, 484]], [[718, 380], [970, 380], [970, 420], [718, 420]]],
      start: [580, 560], ex: [['R', [1362, 565], [1296, 630]], ['down', [1120, 760], [985, 765]]], fix: [{ at: [825, 335], go: [840, 458], look: 'drawer' }, { at: [262, 690], go: [390, 715], look: 'books' }], free: [[640, 700], [1010, 480], [760, 800]], den: [] },
    LB: { floor: HALL, ex: DOORS, fix: [], free: [], den: [], maze: 1 },
    LC: { floor: HALL, no: [[[1130, 694], [1322, 694], [1322, 852], [1130, 852]]], ex: DOORS.concat([['down', [1220, 772], [1078, 785]]]), fix: [], free: [], den: [], maze: 1 },
    LE: { floor: HALL, water: [[430, 560], [700, 520], [1000, 540], [1120, 620], [1090, 740], [900, 800], [640, 790], [430, 720]], ex: DOORS, fix: [], free: [], den: [], maze: 1 },
    LD: { floor: [[180, 345], [888, 345], [888, 692], [1370, 692], [1370, 818], [752, 818], [752, 470], [180, 470]], ex: [['up', [215, 250], [240, 405]], ['up', [1330, 600], [1316, 755]]], fix: [{ at: [560, 318], go: [560, 395], look: 'oil' }, { at: [1040, 668], go: [1040, 742], look: 'crate' }], free: [], den: [], trap: [[820, 590, 1]] },
    LF: { floor: [[352, 515], [1085, 515], [1138, 604], [1176, 690], [1140, 758], [350, 758], [312, 680]], no: [[[675, 624], [710, 570], [766, 556], [825, 570], [860, 624], [825, 678], [766, 694], [710, 678]], [[505, 480], [692, 480], [692, 538], [505, 538]], [[920, 480], [1140, 480], [1140, 582], [1066, 582], [1060, 606], [985, 606], [980, 582], [920, 582]]],
      ex: [['L', [322, 590], [380, 640]]], fix: [{ at: [766, 618], go: [766, 730], look: 'fire' }, { at: [1020, 490], go: [1010, 645], look: 'desk' }, { at: [597, 465], go: [597, 568], look: 'bed' }], free: [[480, 710]], den: [] },
    LG: { floor: HALL, ex: DOORS.slice(0, 1), fix: [], free: [[330, 430], [420, 820], [1200, 840], [1180, 420]], den: [[930, 625], [640, 430]], trap: [[430, 670]] },
    // 소금 갱도. rail: 광차가 서 있는 곳(at)에서 굴(out)로, 나온 굴(from)에서 멈추는 곳(stop)까지. 광차가 지나가기 전에는 막혀 있다
    SA: { floor: [[245, 440], [430, 372], [760, 352], [1110, 365], [1275, 445], [1332, 605], [1312, 790], [1172, 866], [800, 886], [430, 866], [246, 790], [188, 620]], no: [[[990, 670], [1170, 670], [1170, 832], [990, 832]], [[170, 620], [352, 620], [352, 776], [170, 776]], [[230, 340], [505, 340], [505, 472], [230, 472]], [[735, 340], [965, 340], [965, 372], [735, 372]]],
      start: [590, 540], ex: [['R', [1362, 565], [1288, 625]], ['down', [1080, 750], [945, 765]]], fix: [{ at: [850, 290], go: [850, 425], look: 'crate' }, { at: [262, 690], go: [400, 715], look: 'sacks' }], free: [[640, 720], [1060, 470], [760, 800]], den: [] },
    SB: { floor: HALL, no: [[[310, 670], [490, 670], [490, 832], [310, 832]], [[280, 450], [325, 450], [325, 570], [280, 570]]], ex: [DOORS[0], ['R', [1380, 765], [1318, 805]], ['down', [400, 750], [550, 770]], ['rail', [1346, 480], [1285, 560]]], rail: { at: [470, 505], go: [470, 585], out: [1352, 505] },
      fix: [], free: [[760, 790], [1080, 740], [690, 410], [1120, 405]], den: [[900, 655]], trap: [[640, 645]] },
    SC: { floor: HALL, no: [[[1080, 340], [1270, 340], [1270, 372], [1080, 372]], [[992, 450], [1085, 450], [1085, 580], [992, 580]]], ex: [['L', [156, 765], [218, 805]], DOORS[1], ['rail', [190, 480], [251, 560]]], rail: { from: [184, 505], stop: [840, 505], go: [840, 592] },
      fix: [{ at: [1175, 300], go: [1175, 405], look: 'crate' }], free: [[420, 740], [620, 790], [1130, 800], [400, 400]], den: [[590, 528], [830, 740]] },
    SD: { floor: [[185, 660], [625, 660], [625, 410], [1365, 410], [1365, 525], [755, 525], [755, 785], [185, 785]], ex: [['up', [215, 560], [240, 715]], ['up', [1330, 300], [1316, 470]]], fix: [{ at: [430, 610], go: [430, 700], look: 'oil' }, { at: [1060, 360], go: [1060, 450], look: 'crate' }], free: [], den: [], trap: [[690, 600, 1]] },
    SE: { floor: HALL, no: [[[1110, 680], [1290, 680], [1290, 842], [1110, 842]]], water: [[400, 560], [640, 520], [900, 540], [1010, 620], [980, 740], [800, 800], [560, 790], [390, 710]], ex: DOORS.concat([['down', [1200, 760], [1065, 790]]]), fix: [], free: [[330, 420], [1130, 425], [960, 850]], den: [[690, 430], [300, 800]], trap: [[1090, 560]] },
    SF: { floor: [[352, 515], [1085, 515], [1138, 604], [1176, 690], [1140, 758], [350, 758], [312, 680]], no: [[[675, 624], [710, 570], [766, 556], [825, 570], [860, 624], [825, 678], [766, 694], [710, 678]], [[505, 480], [692, 480], [692, 538], [505, 538]], [[920, 480], [1140, 480], [1140, 582], [1066, 582], [1060, 606], [985, 606], [980, 582], [920, 582]]],
      ex: [['L', [322, 590], [380, 640]]], fix: [{ at: [766, 618], go: [766, 730], look: 'fire' }, { at: [1020, 490], go: [1010, 645], look: 'desk' }, { at: [597, 465], go: [597, 568], look: 'bed' }], free: [[480, 710]], den: [] },
    SG: { floor: HALL, ex: DOORS.slice(0, 1), fix: [], free: [[330, 430], [420, 820], [1200, 840], [1180, 420]], den: [[930, 625], [640, 430]], trap: [[430, 670]] },
    SH: { floor: [[262, 520], [1274, 520], [1296, 580], [240, 580]], ex: [['L', [240, 485], [268, 555]], ['R', [1296, 485], [1268, 555]]], fix: [], free: [], den: [[700, 548], [860, 548]], trap: [] },
    // 유리 온실. bud: 잠든 유리꽃(at)과 불을 나눠 주는 곳(go), vine: 꽃이 피기 전까지 길을 막는 덩굴, cross: 가시를 헤치고 지나갈 때 서는 양쪽 자리
    GB: { floor: GLASS, no: [[[310, 670], [490, 670], [490, 832], [310, 832]], [[566, 470], [600, 430], [680, 415], [760, 430], [800, 470], [796, 515], [750, 545], [690, 556], [620, 545], [572, 515]]], bud: { at: [690, 440], go: [690, 590] }, vine: [[[970, 300], [1075, 300], [1100, 890], [995, 890]]], cross: [[925, 610], [1152, 610]],
      ex: [DOORS[0], DOORS[1], ['down', [400, 750], [550, 770]]], fix: [], free: [[340, 425], [660, 800], [1215, 425], [860, 420]], den: [[820, 740], [1195, 735]], trap: [[840, 560]],
      big: [[[566, 490], [800, 490], [[690, 306], [718, 345], [733, 390], [727, 425], [762, 428], [796, 468], [796, 505], [750, 540], [690, 552], [620, 540], [572, 505], [572, 468], [610, 428], [652, 425], [646, 385], [664, 340]]]], bigb: [[[566, 490], [800, 490], [[674, 282], [712, 310], [800, 318], [778, 360], [818, 402], [760, 428], [795, 468], [795, 510], [750, 540], [690, 552], [620, 545], [575, 510], [565, 468], [590, 440], [540, 416], [590, 375], [560, 331], [640, 315]]]] },
    GC: { floor: GLASS, no: [[[1110, 700], [1290, 700], [1290, 862], [1110, 862]], [[462, 465], [492, 428], [560, 415], [628, 428], [658, 465], [656, 500], [620, 524], [560, 536], [500, 524], [462, 500]]], bud: { at: [560, 440], go: [560, 590] }, vine: [[[790, 635], [1400, 635], [1400, 700], [870, 700], [870, 890], [790, 890]]], cross: [[735, 790], [935, 790]],
      ex: [DOORS[0], ['R', [1346, 490], [1290, 560]], ['down', [1200, 780], [1050, 790]]], fix: [], free: [[330, 425], [800, 425], [1080, 420], [660, 830]], den: [[410, 770]], trap: [[860, 565]],
      big: [[[464, 480], [656, 480], [[560, 303], [587, 340], [600, 390], [594, 425], [628, 428], [656, 465], [654, 500], [620, 522], [560, 532], [500, 522], [466, 500], [464, 465], [492, 428], [528, 425], [522, 385], [536, 340]]]], bigb: [[[464, 480], [656, 480], [[556, 297], [600, 318], [659, 349], [632, 395], [612, 418], [654, 462], [654, 500], [620, 522], [560, 532], [500, 522], [466, 500], [464, 462], [500, 418], [478, 395], [450, 350], [512, 318]]]] },
    GE: { floor: GLASS, no: [[[538, 455], [575, 418], [640, 405], [705, 418], [744, 455], [742, 495], [700, 524], [640, 536], [578, 524], [538, 495]]], water: [[380, 640], [600, 600], [820, 620], [900, 700], [860, 800], [680, 850], [480, 840], [370, 760]], bud: { at: [640, 420], go: [640, 568] }, vine: [[[900, 300], [980, 300], [980, 505], [1400, 505], [1400, 575], [900, 575]]], cross: [[1215, 628], [1215, 450]],
      nook: [1110, 425, 1215, 440], ex: [DOORS[0], ['R', [1380, 765], [1318, 805]]], fix: [], free: [[330, 425], [838, 430], [300, 800], [1000, 845]], den: [[1045, 735]], trap: [[820, 560]],
      big: [[[538, 478], [742, 478], [[642, 293], [670, 330], [684, 380], [676, 415], [715, 420], [742, 455], [740, 495], [700, 522], [640, 532], [578, 522], [540, 495], [538, 455], [570, 420], [606, 415], [600, 380], [614, 330]]]], bigb: [[[538, 478], [742, 478], [[625, 296], [665, 325], [705, 322], [715, 348], [755, 356], [728, 382], [762, 404], [705, 420], [742, 455], [740, 495], [700, 522], [640, 532], [578, 522], [540, 495], [538, 455], [570, 425], [505, 404], [530, 382], [500, 358], [540, 348], [551, 320], [600, 325]]]] },
  };
  // 숨골 양수장. pit: 물이 들고 나는 수로(차 있으면 못 건넌다), side: 수로 이쪽, tap: 밸브와 그 앞, sunk: 물길 바닥에 누운 괴물 자리, nook: 바닥에 가라앉은 물건
  Object.assign(ROOMS, {
    PB: { floor: HALL, no: [[[310, 670], [490, 670], [490, 832], [310, 832]]], pit: [[[885, 300], [1060, 300], [1085, 890], [905, 890]]], side: [640, 600], cross: [[840, 600], [1140, 600]], tap: [640, 400, 640, 505], sunk: [985, 640],
      ex: [DOORS[0], DOORS[1], ['down', [400, 750], [550, 770]]], fix: [], free: [[340, 425], [800, 425], [1215, 425], [660, 830]], den: [[735, 745], [1225, 745]], trap: [[760, 585]] },
    PC: { floor: HALL, no: [[[1110, 715], [1290, 715], [1290, 862], [1110, 862]]], pit: [[[760, 600], [1400, 600], [1400, 700], [890, 700], [890, 890], [760, 890]]], side: [560, 560], cross: [[700, 800], [950, 800]], tap: [560, 400, 560, 505], sunk: [1060, 652],
      ex: [DOORS[0], ['R', [1346, 490], [1290, 560]], ['down', [1200, 785], [1050, 795]]], fix: [], free: [[330, 425], [800, 425], [1080, 420], [600, 830]], den: [[410, 770]], trap: [[900, 520]] },
    PE: { floor: HALL, no: [[[1110, 680], [1290, 680], [1290, 842], [1110, 842]]], pit: [[[400, 560], [640, 520], [900, 540], [1010, 620], [980, 740], [800, 800], [560, 790], [390, 710]]], side: [760, 450], tap: [700, 395, 700, 470], nook: [770, 650, 700, 690], sunk: [520, 655],
      ex: DOORS.concat([['down', [1200, 760], [1065, 790]]]), fix: [], free: [[330, 420], [1130, 425], [960, 850]], den: [[330, 800]], trap: [[1090, 560]] },
  });
  for (const [a, b] of [['PD', 'SD'], ['PG', 'SG'], ['PH', 'SH'], ['GA', 'SA'], ['GD', 'SD'], ['GG', 'SG'], ['GH', 'SH']]) ROOMS[a] = ROOMS[b]; // 밑그림이 같은 방
  ROOMS.GF = Object.assign({}, ROOMS.SF, { no: [[[640, 625], [665, 585], [735, 564], [805, 585], [830, 625], [805, 668], [735, 686], [665, 668]], [[515, 480], [680, 480], [680, 548], [515, 548]], [[898, 480], [1160, 480], [1160, 640], [1118, 650], [1036, 650], [1030, 602], [898, 596]]],
    fix: [{ at: [735, 618], go: [735, 732], look: 'fire' }, { at: [1000, 490], go: [965, 645], look: 'desk' }, { at: [597, 465], go: [597, 582], look: 'bed' }] });
  ROOMS.PF = Object.assign({}, ROOMS.SF, { no: [[[675, 624], [710, 570], [766, 556], [825, 570], [860, 624], [825, 678], [766, 694], [710, 678]], [[505, 480], [724, 480], [724, 546], [505, 546]], [[912, 480], [1160, 480], [1160, 592], [1062, 592], [1062, 632], [984, 632], [980, 592], [912, 592]]] });
  ROOMS.PA = Object.assign({}, ROOMS.SA, { no: ROOMS.SA.no.slice(0, 3).concat([[[735, 340], [980, 340], [980, 396], [735, 396]]]) });
  // 종 없는 예배당. rug: 발소리가 죽는 융단, creak: 크게 울리는 낡은 마루, beat: 듣는 괴물이 오가는 길, chair: 빈 의자와 그 앞, bell: 풍금과 그 앞
  Object.assign(ROOMS, {
    HB: { floor: HALL, no: [[[310, 670], [490, 670], [490, 832], [310, 832]], [[330, 440], [660, 440], [660, 520], [330, 520]], [[880, 440], [1210, 440], [1210, 520], [880, 520]], [[560, 690], [690, 690], [690, 770], [560, 770]], [[880, 690], [1210, 690], [1210, 770], [880, 770]]],
      rug: [[[230, 556], [670, 556], [670, 654], [220, 654]], [[890, 556], [1305, 556], [1315, 654], [890, 654]]], creak: [[[690, 536], [860, 536], [860, 674], [690, 674]]], beat: [[775, 430], [775, 810]], chair: [1190, 826, 1100, 826], bell: [1050, 378, 1050, 422],
      ex: [DOORS[0], DOORS[1], ['down', [400, 750], [550, 790]]], fix: [], free: [[300, 395], [560, 392], [1280, 420], [930, 838]], den: [], trap: [[1080, 605]] },
    HC: { floor: HALL, no: [[[1110, 715], [1290, 715], [1290, 862], [1110, 862]], [[440, 450], [900, 450], [900, 520], [440, 520]], [[440, 605], [900, 605], [900, 675], [440, 675]], [[440, 745], [900, 745], [900, 800], [440, 800]]],
      rug: [[[300, 352], [1290, 352], [1306, 432], [286, 432]], [[1170, 432], [1306, 432], [1346, 596], [1190, 596]]], creak: [[[760, 345], [900, 345], [900, 440], [760, 440]]], beat: [[520, 562], [1010, 562]], chair: [250, 826, 335, 826], bell: [560, 378, 560, 418],
      ex: [DOORS[0], ['R', [1346, 490], [1290, 560]], ['down', [1200, 785], [1050, 795]]], fix: [], free: [[240, 440], [1120, 392], [1200, 660], [400, 850]], den: [], trap: [[985, 720]] },
    HE: { floor: HALL, no: [[[1110, 680], [1290, 680], [1290, 842], [1110, 842]], [[610, 610], [650, 566], [740, 548], [830, 566], [870, 610], [830, 654], [740, 672], [650, 654]]],
      rug: [[[440, 610], [480, 525], [600, 462], [740, 440], [880, 462], [1000, 525], [1040, 610], [1000, 695], [880, 758], [740, 780], [600, 758], [480, 695]]], creak: [[[280, 690], [460, 690], [480, 810], [260, 810]], [[1050, 560], [1190, 560], [1190, 668], [1050, 668]]], beat: [[500, 500], [980, 500]], chair: [620, 385, 620, 428], bell: [1170, 378, 1170, 425],
      ex: DOORS.concat([['down', [1200, 760], [1065, 790]]]), fix: [], free: [[330, 420], [900, 845], [590, 850], [1300, 470]], den: [], trap: [[760, 812]] },
    HA: Object.assign({}, ROOMS.SA, { rug: [[[620, 560], [1290, 570], [1300, 670], [620, 660]]] }),
    HG: Object.assign({}, ROOMS.SG, { rug: [[[225, 560], [880, 560], [880, 665], [215, 665]]], creak: [[[560, 690], [760, 690], [760, 800], [560, 800]]] }),
    HH: { floor: [[262, 506], [1274, 506], [1304, 606], [232, 606]], ex: [['L', [240, 490], [268, 570]], ['R', [1296, 490], [1268, 570]]], fix: [], free: [], den: [[690, 520], [880, 520]], trap: [], rug: [[[250, 556], [960, 556], [960, 606], [236, 606]]], creak: [[[985, 506], [1130, 506], [1130, 606], [985, 606]]] },
    HD: ROOMS.SD, HF: ROOMS.SF,
  });
  for (const k of ['HB', 'HC', 'HE']) ROOMS[k].den = [ROOMS[k].beat[0]];
  const RANK = { HB: -1, HC: -1, HE: -1, HH: 0,  H: 0, SH: 0, GH: 0, PH: 0, SC: 2, SB: 3 }; // 괴물이 자리를 잡는 차례. 선로 위(SC)에는 늘 잠든 무리가 눕는다
  // 던전마다 쓰는 방: 들머리, 좁은 길(함정), 쉼터, 길목, 그 사이의 방들
  const PLANS = { shallow: { start: 'A', low: 'D', rest: 'F', end: 'G', mid: ['B', 'C', 'E', 'H'] }, archive: { start: 'LA', low: 'LD', rest: 'LF', end: 'LG', mid: ['LB', 'LC', 'LE'], again: ['LB', 'LC'] }, salt: { start: 'SA', low: 'SD', rest: 'SF', end: 'SG', mid: ['SB', 'SC', 'SE', 'SH'], cart: ['SB', 'SC'] }, garden: { start: 'GA', low: 'GD', rest: 'GF', end: 'GG', mid: ['GB', 'GC', 'GE', 'GH'], bloom: ['GB', 'GC', 'GE'] }, pump: { start: 'PA', low: 'PD', rest: 'PF', end: 'PG', mid: ['PB', 'PC', 'PE', 'PH'], tide: ['PB', 'PC', 'PE'] }, chapel: { start: 'HA', low: 'HD', rest: 'HF', end: 'HG', mid: ['HB', 'HC', 'HE', 'HH'], hush: ['HB', 'HC', 'HE'] } };

  // ---------- 바닥 ----------
  const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
  const turn = (flip, p) => (flip ? [W - p[0]].concat(p.slice(1)) : p), turnAll = (flip, l) => (l || []).map((p) => turn(flip, p)), SIDE = { L: 'R', R: 'L' };
  const made = {}, two = (flip, p) => (flip ? [W - p[0], p[1], W - p[2], p[3]] : p);
  // 좌우를 뒤집은 것까지 셈한 방 하나
  function geo(k, flip) {
    const id = k + (flip ? 1 : 0); if (made[id]) return made[id];
    const cover = (l) => (l || []).map(([a, b, cut]) => (flip ? [turn(1, b), turn(1, a), turnAll(1, cut)] : [a, b, cut]));
    const o = ROOMS[k], g = { k, flip, floor: turnAll(flip, o.floor), no: (o.no || []).map((p) => turnAll(flip, p)), water: o.water && turnAll(flip, o.water), start: o.start && turn(flip, o.start), ex: o.ex.map(([t, at, go, as]) => ({ t: (flip && SIDE[t]) || t, at: turn(flip, at), go: turn(flip, go), as: as || t })), fix: o.fix.map((f) => ({ at: turn(flip, f.at), go: turn(flip, f.go), look: f.look })), free: turnAll(flip, o.free), den: turnAll(flip, o.den), trap: turnAll(flip, o.trap || []), big: cover(o.big), bigb: cover(o.bigb || o.big), maze: o.maze, rail: o.rail && Object.fromEntries(Object.entries(o.rail).map(([n, p]) => [n, turn(flip, p)])), bud: o.bud && { at: turn(flip, o.bud.at), go: turn(flip, o.bud.go) }, vine: (o.vine || o.pit || []).map((p) => turnAll(flip, p)), side: o.bud ? turn(flip, o.bud.go) : o.side && turn(flip, o.side), pit: !!o.pit, tap: o.tap && two(flip, o.tap), sunk: o.sunk && turn(flip, o.sunk), cross: turnAll(flip, o.cross), nook: o.nook && two(flip, o.nook), rug: (o.rug || []).map((p) => turnAll(flip, p)), creak: (o.creak || []).map((p) => turnAll(flip, p)), beat: o.beat && turnAll(flip, o.beat), chair: o.chair && two(flip, o.chair), bell: o.bell && two(flip, o.bell) };
    g.ok = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const X = (x + 0.5) * CELL, Y = (y + 0.5) * CELL; g.ok[y * GW + x] = inside(g.floor, X, Y) && !g.no.some((p) => inside(p, X, Y)) ? 1 : 0; }
    if (g.side) { // 막혔을 때의 바닥(shut)과 그 이쪽(near)·저쪽(far). beyond: 덩굴이나 물 너머에 있는 문
      g.shut = g.ok.slice(); for (let n = 0; n < g.ok.length; n++) { const X = ((n % GW) + 0.5) * CELL, Y = (((n / GW) | 0) + 0.5) * CELL; if (g.vine.some((p) => inside(p, X, Y))) g.shut[n] = 0; }
      g.near = inBox(g.shut, cellAt(near(g.shut, ...g.side))); const over = g.cross.find((p) => !g.near[cellAt(p)]); g.far = over ? inBox(g.shut, cellAt(near(g.shut, ...over))) : new Uint8Array(g.ok.length);
      for (let n = 0; n < g.ok.length; n++) if (!g.near[n] && !g.far[n]) g.shut[n] = 0;
      g.beyond = g.ex.map((e) => (g.near[cellAt(near(g.shut, ...e.go))] ? 0 : 1));
    }
    return (made[id] = g);
  }
  const cellAt = (p) => ((p[1] / CELL) | 0) * GW + ((p[0] / CELL) | 0);
  const okAt = (ok, x, y) => x >= 0 && y >= 0 && x < W && y < H && ok[((y / CELL) | 0) * GW + ((x / CELL) | 0)];
  // ---------- 책장 미로 ----------
  // 큰 방을 가로 다섯, 세로 셋으로 나누고 칸 사이에 책장을 세운다. 방.sh = [[가로면 1, 칸 x, 칸 y, 그림 번호]]: 세로 책장은 그 칸의 오른쪽, 가로 책장은 그 칸의 아래쪽
  const MZ = { c: 5, r: 3, x: 205, y: 330, w: 225, h: 183, v: 30, d: 24 }, kept = new WeakMap();
  function rects(m) {
    if (!m.sh) return []; let l = kept.get(m.sh);
    if (!l) kept.set(m.sh, (l = m.sh.map(([h, c, r]) => (h ? [MZ.x + c * MZ.w - (c ? 0 : 34), MZ.y + (r + 1) * MZ.h - MZ.d, MZ.x + (c + 1) * MZ.w + (c < MZ.c - 1 ? 0 : 34), MZ.y + (r + 1) * MZ.h + MZ.d] : [MZ.x + (c + 1) * MZ.w - MZ.v, MZ.y + r * MZ.h - (r ? 0 : 20), MZ.x + (c + 1) * MZ.w + MZ.v, MZ.y + (r + 1) * MZ.h]))));
    return l;
  }
  // a에서 b가 보이는가: 책장이 사이에 없어야 한다
  function sees(m, a, b) {
    return !rects(m).some(([x0, y0, x1, y1]) => { let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[a[0], b[0] - a[0], x0, x1], [a[1], b[1] - a[1], y0, y1]]) { if (Math.abs(d) < 1e-6) { if (p <= lo || p >= hi) return false; } else { let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false; } } return true; });
  }
  const cellOf = (p) => Math.max(0, Math.min(MZ.c - 1, ((p[0] - MZ.x) / MZ.w) | 0)) + MZ.c * Math.max(0, Math.min(MZ.r - 1, ((p[1] - MZ.y) / MZ.h) | 0)), mid = (i) => [Math.round(MZ.x + ((i % MZ.c) + 0.5) * MZ.w), Math.round(MZ.y + (((i / MZ.c) | 0) + 0.5) * MZ.h + 6)];
  const inBox = (ok, a) => { const see = new Uint8Array(ok.length), q = [a]; see[a] = 1; while (q.length) { const n = q.pop(), x = n % GW; for (const d of [x ? -1 : 0, x < GW - 1 ? 1 : 0, -GW, GW]) { const k = n + d; if (d && k >= 0 && k < ok.length && ok[k] && !see[k]) { see[k] = 1; q.push(k); } } } return see; };
  // 책장을 세우고, 기록이 숨을 막다른 곳, 순찰이 오갈 곧은 길, 잠들 구석, 물건 자리를 고른다
  function shelve(rng, m) {
    const g = geo(m.k, m.flip), N = MZ.c * MZ.r, all = [...Array(N).keys()], hole = g.ex.findIndex((e) => e.as === 'down'), gone = hole < 0 ? -1 : cellOf(g.ex[hole].at), ways = g.ex.filter((_, j) => m.ex[j]), doors = ways.map((e) => cellOf(e.go));
    for (let n = 0; n < 300; n++) {
      const edges = all.flatMap((i) => [[i, i + 1, 0], [i, i + MZ.c, 1]]).filter(([a, b, h]) => b < N && (h || b % MZ.c) && a !== gone && b !== gone), net = all.map((i) => i), root0 = (i) => (net[i] === i ? i : root0(net[i])), open = all.map(() => []), sh = [];
      mix(rng, edges).forEach(([a, b, h]) => { const x = root0(a), y = root0(b); if (x !== y) net[x] = y; else if (!rng.chance(h ? 45 : 22)) { sh.push([h, a % MZ.c, (a / MZ.c) | 0, rng.int(0, 3)]); return; } open[a].push(b); open[b].push(a); }); // 모든 칸이 이어지게 하고, 나머지 사이에만 책장을 세운다
      if (sh.length < 6) continue;
      const walk = (from, no) => { const far = all.map(() => 99), via = all.map(() => -1), q = [from]; far[from] = 0; while (q.length) { const i = q.shift(); open[i].forEach((b) => { if (b !== no && far[b] === 99) { far[b] = far[i] + 1; via[b] = i; q.push(b); } }); } return { far, via }; }, far = doors.map((d) => walk(d).far).reduce((a, b) => a.map((x, i) => Math.min(x, b[i])));
      const box = { sh }, used = new Set(doors.concat(gone)), calm = (p, d) => ways.every((e) => Math.hypot(e.go[0] - p[0], e.go[1] - p[1]) > d || !sees(box, e.go, p));
      // 순찰: 곧게 트인 길. 문에서 바로 보이지 않아야 한다
      const runs = []; for (const d of [1, MZ.c]) all.forEach((i) => { const l = [i]; while (open[l[l.length - 1]].includes(l[l.length - 1] + d)) { l.push(l[l.length - 1] + d); if (l.length > 1 && l.length < 5 && !l.some((c) => used.has(c)) && l.every((c, k) => calm(mid(c), 330) && (!k || calm([(mid(c)[0] + mid(l[k - 1])[0]) / 2, (mid(c)[1] + mid(l[k - 1])[1]) / 2], 330)))) runs.push(l.slice()); } });
      const beat = mix(rng, runs).sort((a, b) => Math.min(3, b.length) - Math.min(3, a.length))[0]; if (!beat) continue;
      beat.forEach((c) => used.add(c));
      const ends = mix(rng, all.filter((i) => !used.has(i) && open[i].length === 1 && far[i] > 1)).sort((a, b) => far[b] - far[a]); if (!ends.length) continue;
      const page = ends[0]; used.add(page);
      // 잠들 구석: 거기를 지나지 않아도 다른 곳에 갈 수 있어야 한다
      const naps = mix(rng, all.filter((i) => !used.has(i) && calm(mid(i), 250) && !walk(doors[0], i).far.some((f, k) => f === 99 && k !== i && k !== gone))).sort((a, b) => (open[b].includes(page) ? 1 : 0) - (open[a].includes(page) ? 1 : 0)).slice(0, 2); if (!naps.length) continue;
      naps.forEach((c) => used.add(c));
      const wall = (c, r, h) => sh.some((e) => e[0] === h && e[1] === c && e[2] === r), seat = (i) => { const c = i % MZ.c, r = (i / MZ.c) | 0, x = MZ.x + c * MZ.w, y = MZ.y + r * MZ.h, [X, Y] = mid(i); if (!r || wall(c, r - 1, 1)) return [X, y + 66, X, y + 122]; if (c && wall(c - 1, r, 0)) return [x + 88, Y, x + 168, Y + 10]; if (wall(c, r, 0)) return [x + MZ.w - 88, Y, x + MZ.w - 168, Y + 10]; return [X, Y - 8, X, Y + 52]; }; // 물건은 책장이나 벽에 기대 놓는다
      const free = mix(rng, all.filter((i) => !used.has(i))).map(seat).sort((a, b) => (a[0] === a[2] ? 1 : 0) - (b[0] === b[2] ? 1 : 0)).slice(-5), at = seat(page);
      // 물건을 다 놓고 잠든 것이 누워도 모두 닿아야 한다
      const ok = g.ok.slice(), cut = (x, y, rx, ry) => { for (let k = 0; k < ok.length; k++) if (((((k % GW) + 0.5) * CELL - x) / rx) ** 2 + ((((k / GW) | 0) + 0.5) * CELL - y) ** 2 / ry ** 2 < 1) ok[k] = 0; };
      rects(box).forEach(([a, b, c, e]) => { for (let k = 0; k < ok.length; k++) { const x = ((k % GW) + 0.5) * CELL, y = (((k / GW) | 0) + 0.5) * CELL; if (x > a - 12 && x < c + 12 && y > b - 12 && y < e + 12) ok[k] = 0; } });
      free.concat([at]).forEach((p) => cut(p[0], p[1] - 10, 60, 26)); naps.forEach((c) => cut(mid(c)[0], mid(c)[1] - 18, DENS[0], DENS[1]));
      const k0 = (p) => ((p[1] / CELL) | 0) * GW + ((p[0] / CELL) | 0), must = ways.map((e) => e.go).concat(free.concat([at]).map((p) => [p[2], p[3]]), beat.map(mid)); if (!must.every((p) => ok[k0(p)])) continue;
      const seen = inBox(ok, k0(must[0])); if (!must.every((p) => seen[k0(p)])) continue;
      // 종잇조각이 기록까지 이어진다
      const from = doors.map((d) => walk(d)).sort((a, b) => a.far[page] - b.far[page])[0].via, path = [[at[2], at[3]]]; for (let i = from[page]; i >= 0; i = from[i]) path.push(mid(i)); const bits = []; let left = 74; for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += rng.int(62, 96)) bits.push([Math.round(a[0] + ((b[0] - a[0]) * left) / l + rng.int(-22, 22)), Math.round(a[1] + ((b[1] - a[1]) * left) / l + rng.int(-14, 14)), rng.int(0, 62) / 10, rng.int(0, 1)]); left -= l; }
      m.sh = sh; return { page: at, bits: bits.slice(0, 9), beat: [mid(beat[0]), mid(beat[beat.length - 1])], naps: naps.map(mid), free };
    }
    return null;
  }
  // 물건이 놓인 방의 바닥. dry면 물도 피한다
  const FOOT = { chest: [52, 26], barrel: [34, 18], jar: [40, 20], sacks: [58, 26], pack: [36, 18], armour: [54, 24], table: [60, 30], cupboard: [72, 32], boat: [66, 30], cage: [40, 20], pot: [44, 24], oil: [44, 24], camp: [72, 36], prop: [44, 22], toppled: [76, 34], booth: [46, 24], board: [50, 18], drawer: [54, 24], lectern: [36, 18], books: [48, 22], winch: [50, 26], ox: [72, 30], tipcart: [66, 28], tags: [50, 18], saltpile: [58, 26], picks: [52, 20], lunch: [52, 24], coats: [42, 18], pear: [44, 22], smile: [52, 24], sewvine: [50, 24], season: [56, 24], seeds: [56, 26], bench: [54, 24], barrow: [64, 28], basin: [46, 24], valves: [50, 22], wetcoat: [54, 24], cistern: [52, 28], roster: [40, 16], breath: [56, 26], toolsack: [50, 26], locker: [38, 22], cogs: [46, 24], cushion: [44, 22], belltie: [54, 20], kneeler: [56, 26], seven: [60, 22], almsbox: [32, 16], robes: [64, 26], hymnals: [44, 22], drape: [60, 26] }, CART = [146, 34];
  const DENS = [92, 44], solid = (run, s) => (s.fix || s.walk ? null : s.kind === 'battle' || s.kind === 'goal' ? (done(run, s) ? null : DENS) : s.kind === 'trap' ? null : FOOT[s.look]);
  const wet = (run, m) => m.pool !== undefined && m.pool === run.delve.tide, shut = (run, m) => m.bud === 1 || wet(run, m); // 물이 찬 방 | 덩굴이나 물에 막힌 방
  function ground(run, i, dry) {
    const m = run.delve.rooms[i], g = geo(m.k, m.flip), ok = (shut(run, m) ? g.shut : g.ok).slice(), cut = (x, y, rx, ry) => { for (let Y = Math.max(0, ((y - ry) / CELL) | 0); Y <= Math.min(GH - 1, (y + ry) / CELL); Y++) for (let X = Math.max(0, ((x - rx) / CELL) | 0); X <= Math.min(GW - 1, (x + rx) / CELL); X++) if ((((X + 0.5) * CELL - x) / rx) ** 2 + (((Y + 0.5) * CELL - y) / ry) ** 2 < 1) ok[Y * GW + X] = 0; };
    rects(m).forEach(([a, b, c, e]) => { for (let Y = Math.max(0, ((b - 12) / CELL) | 0); Y <= Math.min(GH - 1, (e + 12) / CELL); Y++) for (let X = Math.max(0, ((a - 12) / CELL) | 0); X <= Math.min(GW - 1, (c + 12) / CELL); X++) { const x = (X + 0.5) * CELL, y = (Y + 0.5) * CELL; if (x > a - 12 && x < c + 12 && y > b - 12 && y < e + 12) ok[Y * GW + X] = 0; } }); // 책장
    m.spots.forEach((s) => { const f = solid(run, s); if (f) cut(s.at[0], s.at[1] - f[1] * 0.4, f[0], f[1]); });
    if (m.tap) cut(g.tap[0], g.tap[1] - 8, 46, 22);
    if (m.chair) cut(g.chair[0], g.chair[1] - 8, 38, 20); if (m.bell !== undefined) cut(g.bell[0], g.bell[1] - 10, 84, 24);
    if (m.cart) { const c = m.cart === 1 ? g.rail.at : g.rail.stop; cut(c[0], c[1], CART[0], CART[1]); }
    if (dry) { if (g.water) for (let n = 0; n < ok.length; n++) if (ok[n] && inside(g.water, ((n % GW) + 0.5) * CELL, (((n / GW) | 0) + 0.5) * CELL)) ok[n] = 0; m.spots.forEach((s) => { if (s.kind === 'trap' && !done(run, s) && s.told) cut(s.at[0], s.at[1], 60, 38); if (s.kind === 'battle' && !done(run, s) && !(s.walk && g.beat)) cut(s.at[0], s.at[1], 150, 92); }); } // 알아챈 함정과 잠든 것 곁은 되도록 피한다
    return ok;
  }
  function near(ok, x, y, fit) { if (okAt(ok, x, y)) return [x, y]; let b = null, m = 1e9; for (let i = 0; i < GW * GH; i++) if (ok[i]) { const X = ((i % GW) + 0.5) * CELL, Y = (((i / GW) | 0) + 0.5) * CELL, d = (X - x) ** 2 + (Y - y) ** 2; if (d < m && (!fit || fit([X, Y]))) { m = d; b = [X, Y]; } } return b; }
  const clear = (ok, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let i = 1; i < n; i++) if (!okAt(ok, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };
  function search(ok, a, b) {
    if (clear(ok, a, b)) return [b];
    const s = ((a[1] / CELL) | 0) * GW + ((a[0] / CELL) | 0), t = ((b[1] / CELL) | 0) * GW + ((b[0] / CELL) | 0), far = new Float32Array(GW * GH).fill(1e9), via = new Int32Array(GW * GH).fill(-1), open = new Set([s]), h = (i) => Math.hypot((i % GW) - (t % GW), ((i / GW) | 0) - ((t / GW) | 0));
    far[s] = 0;
    while (open.size) {
      let c = -1, m = 1e9; for (const i of open) { const f = far[i] + h(i); if (f < m) { m = f; c = i; } }
      if (c === t) break; open.delete(c); const x = c % GW, y = (c / GW) | 0;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy, n = Y * GW + X; if (X < 0 || Y < 0 || X >= GW || Y >= GH || !ok[n] || !ok[y * GW + X] || !ok[n - dx]) continue; const d = far[c] + Math.hypot(dx, dy); if (d < far[n]) { far[n] = d; via[n] = c; open.add(n); } }
    }
    if (via[t] < 0) return [];
    const w = [b], out = []; for (let c = via[t]; c !== s && c >= 0; c = via[c]) w.unshift([((c % GW) + 0.5) * CELL, (((c / GW) | 0) + 0.5) * CELL]);
    let p = a; for (let i = 0; i < w.length; i++) if (i === w.length - 1 || !clear(ok, p, w[i + 1])) { out.push(w[i]); p = w[i]; }
    return out;
  }
  // 걸을 길. 물과 함정과 잠든 것을 피할 수 있으면 피하고, 목적지가 거기면 질러간다
  function route(run, a, b) {
    const i = run.delve.at, wet = ground(run, i), dry = ground(run, i, true), from = near(wet, ...a), m = run.delve.rooms[i]; if (!from) return [];
    if (m.sh || shut(run, m)) { const box = inBox(wet, cellAt(from)); for (let n = 0; n < wet.length; n++) if (!box[n]) wet[n] = dry[n] = 0; } // 책장이나 덩굴 너머 닿지 않는 틈은 뺀다
    const to = (m.sh && near(wet, ...b, (p) => sees(m, p, b))) || near(wet, ...b); if (!to) return [];
    if (okAt(dry, ...to)) { const s = okAt(dry, ...from) ? from : near(dry, ...from), w = s ? search(dry, s, to) : []; if (w.length) return s === from ? w : [s].concat(w); }
    return search(wet, from, to);
  }

  // ---------- 방 잇기 ----------
  const mix = (rng, a) => { a = a.slice(); for (let i = a.length; i-- > 1;) { const j = rng.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fits = (a, b) => (a === 'down' && b === 'up') || (a === 'up' && b === 'down') || SIDE[a] === b;
  function steps(rooms, from) { const far = rooms.map(() => 99), q = [from]; far[from] = 0; while (q.length) { const i = q.shift(); rooms[i].ex.forEach((e) => { if (e && far[e.to] === 99) { far[e.to] = far[i] + 1; q.push(e.to); } }); } return far; }
  // 방마다 가시를 적어도 몇 번 헤쳐야 닿는가 (꽃을 하나도 안 피웠을 때). [덩굴 이쪽, 저쪽]
  function thorns(rooms) {
    const far = rooms.map(() => [99, 99]), G = rooms.map((r) => geo(r.k, r.flip)), side = (i, j) => (G[i].beyond ? G[i].beyond[j] : 0), q = [[0, 0]]; far[0][0] = 0;
    while (q.length) { const [i, s] = q.shift(), n = far[i][s], put = (a, b, c) => { if (c < far[a][b]) { far[a][b] = c; q.push([a, b]); } }; rooms[i].ex.forEach((e, j) => { if (e && side(i, j) === s) put(e.to, side(e.to, e.ex), n); }); if (G[i].beyond) put(i, 1 - s, n + 1); }
    return far;
  }
  // 물길: [방, 수로 이쪽 0 | 저쪽 1, 물때 0 | 1]마다 밸브를 적어도 몇 번 돌려야 닿는가. 마른 방에서는 이쪽저쪽이 하나다. from이 있으면 거기서 떠나고, 첫걸음(door | tap)도 함께 돌려준다
  function tides(rooms, tide, from) {
    const G = rooms.map((r) => geo(r.k, r.flip)), full = (i, t) => rooms[i].pool === t, id = (i, s, t) => i * 4 + (full(i, t) ? s : 0) * 2 + t, cost = new Map(), first = new Map(), q = [from || [0, 0, tide]]; cost.set(id(...q[0]), 0);
    while (q.length) {
      const [i, s, t] = q.shift(), me = id(i, s, t), n = cost.get(me), put = (a, b, c, d, how) => { const k = id(a, b, c); if (d < (cost.has(k) ? cost.get(k) : 1e9)) { cost.set(k, d); first.set(k, first.get(me) || how); q.push([a, b, c]); } };
      rooms[i].ex.forEach((e, j) => { if (e && (!full(i, t) || G[i].beyond[j] === s)) put(e.to, G[e.to].beyond ? G[e.to].beyond[e.ex] : 0, t, n + 0.01, { door: j }); }); if (rooms[i].tap && (!full(i, t) || !s)) put(i, 0, 1 - t, n + 1, { tap: 1 });
    }
    const pick = (i, s) => (s === 2 ? [id(i, 0, 1 - rooms[i].pool)] : [id(i, s, 0), id(i, s, 1)]).filter((k) => cost.has(k)).sort((a, b) => cost.get(a) - cost.get(b))[0]; // s가 2면 물 빠진 바닥
    return { need: (i, s) => { const k = pick(i, s); return k === undefined ? 99 : Math.floor(cost.get(k)); }, step: (i, s) => first.get(pick(i, s)) || null };
  }
  function weave(rng, P0) {
    const Z = P0 || PLANS.shallow;
    for (let n = 0; n < 4000; n++) {
      const mid = mix(rng, Z.mid.concat(Z.again ? rng.pick(Z.again) : [])), ring = n % 3 === 0 && rng.chance(60), keys = ring ? [Z.start, Z.low].concat(mid, Z.end) : [Z.start, Z.low, Z.rest].concat(mid.slice(0, rng.chance(25) ? 4 : 3), Z.end); // 한 바퀴 도는 길이면 쉼터 방이 없고, 모닥불이 다른 방에 놓인다
      const rooms = keys.map((k) => ({ k, flip: rng.int(0, 1), ex: ROOMS[k].ex.map(() => null), spots: [], seen: false, trod: [] })); if (Z.cart) { const [a, b] = Z.cart.map((k) => rooms[keys.indexOf(k)]); if (!a || !b) continue; b.flip = a.flip; } // 굴을 지나도 같은 쪽으로 달린다
      const t = rooms.map((r) => geo(r.k, r.flip).ex.map((e) => e.t));
      const open = mix(rng, rooms.flatMap((r, i) => r.ex.map((_, j) => [i, j])));
      while (open.length) { const [i, j] = open.pop(), m = open.findIndex(([a, b]) => a !== i && fits(t[i][j], t[a][b]) && !rooms[i].ex.some((e) => e && e.to === a)); if (m < 0) continue; const [a, b] = open.splice(m, 1)[0]; rooms[i].ex[j] = { to: a, ex: b }; rooms[a].ex[b] = { to: i, ex: j }; }
      const far = steps(rooms, 0), last = rooms.length - 1; if (far.includes(99) || far[last] < 3 || rooms[1].ex.some((e) => !e)) continue;
      if (Z.cart) { // 광차는 앞쪽 방에서 떠나, 걸어서는 두 번 넘게 돌아가야 하는 방에 닿는다
        const [a, b] = Z.cart.map((k) => keys.indexOf(k)); if (a < 0 || b < 0 || far[a] > 3 || far[b] <= far[a] || steps(rooms, a)[b] < 2) continue;
        rooms[a].cart = 1; rooms[a].rail = b; rooms[b].rail = a;
      }
      if (Z.tide) { // 이쪽이 마르면 저쪽이 찬다. 밸브는 둘이고, 길목까지 한두 번은 돌려야 한다
        const [b, c, e] = Z.tide.map((k) => keys.indexOf(k)); if (b < 0 || c < 0 || e < 0) continue; const k = rng.int(0, 1), t = rng.int(0, 1); rooms[b].pool = k; rooms[c].pool = 1 - k; rooms[e].pool = t; rooms[e].tap = 1; rooms[rng.chance(50) ? b : c].tap = 1; // 웅덩이(PE)는 처음에 차 있다
        const w = tides(rooms, t), G = rooms.map((r) => geo(r.k, r.flip)), goal = w.need(last, 0); if (goal < 1 || goal > 2 || rooms.some((r, i) => w.need(i, 0) > 9 || (G[i].beyond && G[i].beyond.includes(1) && w.need(i, 1) > 9) || (r.pool !== undefined && w.need(i, 2) > 9))) continue;
        rooms.tide = t;
      }
      if (Z.hush) { // 듣는 괴물이 도는 방이 늘 셋이고, 방마다 빈 의자가 있다. 소리 나는 풍금은 그중 둘에만 있다
        if (Z.hush.some((k) => !keys.includes(k))) continue; const mute = rng.pick(Z.hush); rooms.forEach((r) => { if (ROOMS[r.k].beat) { r.chair = 1; if (r.k !== mute) r.bell = 1; } });
      }
      if (Z.bloom) { // 꽃 셋이 늘 있고, 길목까지 막힌 덩굴은 많아야 하나다. 덩굴 너머로 난 문이 적어도 하나는 이어져 있다
        if (Z.bloom.some((k) => !keys.includes(k)) || Math.min(...thorns(rooms)[last]) > 1 || !rooms.some((r) => { const b = geo(r.k, r.flip).beyond; return b && r.ex.some((e, j) => e && b[j]); })) continue;
        rooms.forEach((r) => { if (ROOMS[r.k].bud) r.bud = 1; });
      }
      return rooms;
    }
    return null;
  }

  // ---------- 내용물 놓기 ----------
  const GOOD = { coin: 'jar', herb: 'sacks', oil: 'oil', cloth: 'pack', tea: 'cupboard', loot: 'chest', bag: 'pack', page: 'table' }, EVENT = { spring: 'well', cellar: 'barrel', coat: 'armour', letter: 'table', confess: 'cage', g_pile: 'pack' };
  const ref = (run, s) => { const r = run.map.rooms[s.r]; return s.c >= 0 ? (r.cells || [])[s.c] : r; };
  const done = (run, s) => { const x = ref(run, s); return !x || !!x.done; };
  const LIB = { tea: 'drawer', shelf: 'toppled', confess: 'booth', ledger: 'board', bag: 'books' }; // 서고에서는 다르게 생겼다
  const LOOK = { archive: LIB, chapel: { chapel1: 'cushion', chapel2: 'belltie', chapel3: 'kneeler', chapel4: 'seven', coin: 'almsbox', cloth: 'robes', tea: 'hymnals', bag: 'drape' }, pump: { valve: 'valves', coat: 'wetcoat', cistern: 'cistern', spring: 'cistern', ledger: 'roster', breath: 'breath', locker: 'toolsack', tea: 'locker', coin: 'cogs' }, garden: { garden1: 'pear', garden2: 'smile', garden3: 'sewvine', garden4: 'season', herb: 'seeds', tea: 'bench', bag: 'barrow', spring: 'basin' }, salt: { salt2: 'winch', salt3: 'ox', salt4: 'tipcart', coin: 'tags', herb: 'saltpile', tea: 'lunch', bag: 'picks', cloth: 'coats' } };
  function lay(run) {
    if (!run.rope || !PLANS[run.expedition] || api.off || api.hold[run.expedition]) return false;
    const rng = run.rng, Z = PLANS[run.expedition], own = LOOK[run.expedition] || {}, rooms = weave(rng, Z); if (!rooms) return false;
    const nook = rooms.map((m) => (ROOMS[m.k].maze ? shelve(rng, m) : null)); if (rooms.some((m, i) => ROOMS[m.k].maze && !nook[i])) return false;
    const map = run.map.rooms, last = map.length - 1, end = rooms.length - 1, all = [], pool = Object.keys(P.GOODS).filter((k) => k !== 'page'), rest = rooms.findIndex((r) => r.k === Z.rest), snare = [];
    map.forEach((r, i) => { if (!i || r.secret) return; if (r.cells) r.cells.forEach((c, k) => { if (c.kind === 'rope') Object.assign(c, { kind: 'goods', id: rng.pick(pool) }); delete c.rope; if (c.kind === 'trap') snare.push([i, k]); else all.push({ r: i, c: k, kind: c.kind, id: c.id }); }); else all.push({ r: i, c: -1, kind: i === last ? 'goal' : r.kind, id: r.id }); });
    // 함정은 바닥에 있다: 좁은 굴에 하나, 가끔 다른 방에 하나 더
    const plates = Object.keys(D.EVENTS).filter((k) => /^trap\d/.test(k) && D.EVENTS[k].prop === 'plate'), host = map.findIndex((r) => r.cells), places = rooms.map((m, i) => ({ i, g: geo(m.k, m.flip) }));
    const set = (i, at, baked) => { const c = map[host].cells.push({ kind: 'trap', id: rng.pick(plates), lit: false, done: false, known: false }) - 1; rooms[i].spots.push({ r: host, c, kind: 'trap', id: map[host].cells[c].id, at: at.slice(0, 2), go: at.slice(0, 2), look: baked ? 'none' : 'plate', fix: baked ? 1 : 0 }); };
    set(1, places[1].g.trap[0], true);
    const more = mix(rng, places.filter((p) => p.i > 1 && p.g.trap.length)); if (more.length && (snare.length || rng.chance(50))) { set(more[0].i, rng.pick(more[0].g.trap), false); if (snare.length) map[host].cells.pop(), rooms[more[0].i].spots.pop(); }
    snare.forEach(([r, c], n) => { const C = map[r].cells[c], at = n || !more.length ? null : rng.pick(more[0].g.trap), h = at ? more[0].i : nook.findIndex((k, i) => k && k.free.length > 2 && !rooms[i].spots.length); C.id = rng.pick(plates); if (!at && h < 0) { C.done = true; return; } const p = at || nook[h].free.shift().slice(2); rooms[h].spots.push({ r, c, kind: 'trap', id: C.id, at: p.slice(0, 2), go: p.slice(0, 2), look: 'plate', fix: 0 }); }); // 정해진 함정은 바닥에 깐다
    // 놓을 곳: 그림에 있는 물건과 빈 바닥
    const spare = places.map(({ g }, i) => (nook[i] ? { fix: [], free: nook[i].free.slice(), den: [] } : { fix: mix(rng, g.fix), free: mix(rng, g.free), den: (rooms[i].pool !== undefined && rooms[i].pool !== rooms.tide ? [g.sunk] : []).concat(g.den) })), foes = (i) => rooms[i].spots.filter((s) => s.kind === 'battle').length;
    const put = (s, i, look) => {
      const o = spare[i]; let n = o.fix.findIndex((f) => f.look === look || (look === 'chest' && f.look === 'glint')); if (n < 0 && look !== 'any') { const b = o.free.pop(); if (b) { const w = s.kind === 'event' && !FOOT[look] ? 'prop' : look, g = places[i].g, mid = [W / 2, 560]; s.at = b.slice(0, 2); s.look = w; const R = w === 'camp' ? [112, 76] : [88, 60]; s.go = b.length > 2 ? b.slice(2) : [[1, 0.1], [-1, 0.1], [0.75, 0.75], [-0.75, 0.75], [0, 1]].map(([x, y]) => [b[0] + x * R[0], b[1] + y * R[1]]).filter((p) => okAt(g.ok, ...p)).sort((p, q) => Math.hypot(p[0] - mid[0], p[1] - mid[1]) - Math.hypot(q[0] - mid[0], q[1] - mid[1]))[0] || near(g.ok, b[0], b[1] + R[1]); /* 물건 옆이나 앞에 선다 */ rooms[i].spots.push(s); return true; } }
      if (n < 0) n = o.fix.findIndex((f) => !['fire', 'well', 'glint'].includes(f.look)); if (n < 0) return false;
      const f = o.fix.splice(n, 1)[0]; Object.assign(s, { at: f.at, go: f.go, look: f.look, fix: 1 }); rooms[i].spots.push(s); return true;
    };
    const settle = (s, l, look) => l.some((i) => put(s, i, look)), count = (i) => rooms[i].spots.length + (i ? 0 : 1), least = (l) => mix(rng, l).sort((a, b) => count(a) - count(b)), body = places.map((p) => p.i).filter((i) => i > 1 && i < end && i !== rest);
    const far = steps(rooms, 0);
    // 괴물: 한 방에 한 무리. 깨어 있는 무리는 다리를 먼저 차지한다
    const rank = (i) => (rooms[i].pool !== undefined && rooms[i].pool !== rooms.tide ? 0.5 : RANK[rooms[i].k] === undefined ? 1 : RANK[rooms[i].k]), packs = all.filter((s) => s.kind === 'battle' || s.kind === 'elite'), dens = body.filter((i) => spare[i].den.length).sort((a, b) => rank(a) - rank(b)); if (!dens.length && !nook.some(Boolean)) return false;
    // 미로에서는 둘이 책장 사이를 돌아다니고, 나머지는 구석에서 잔다
    const wild = body.filter((i) => nook[i]).sort((a, b) => far[b] - far[a]), beats = wild.slice(); if (wild.length) mix(rng, packs).sort((a, b) => a.c - b.c).forEach((s, n) => { const w = n < 2 && beats.length ? beats.shift() : -1, i = w >= 0 ? w : wild.filter((x) => nook[x].naps.length).sort((a, b) => foes(a) - foes(b))[0]; if (i === undefined) { s.lost = true; return; } const at = w >= 0 ? nook[i].beat[0] : nook[i].naps.shift(); Object.assign(s, { kind: 'battle', at: at.slice(), go: at.slice(), look: 'foe', up: s.c < 0 ? 1 : 0, walk: w >= 0 ? nook[i].beat[1].slice() : null }); rooms[i].spots.push(s); });
    else mix(rng, packs).sort((a, b) => a.c - b.c).forEach((s, n) => { const i = dens.find((x) => !foes(x)) || dens.slice().reverse().find((x) => spare[x].den.length > foes(x) && rooms[x].k !== 'H') || (spare[end].den.length > 1 && foes(end) < 1 ? end : -1); if (i < 0) { s.lost = true; return; } const d = spare[i].den, k = foes(i) || i === end ? 1 : 0, at = d[k]; Object.assign(s, { kind: 'battle', at: at.slice(), go: at.slice(), look: 'foe', up: s.c < 0 ? 1 : 0, walk: places[i].g.beat ? places[i].g.beat[1].slice() : s.c < 0 && d.length > 1 && !k && !places[i].g.side ? d[1].slice() : null }); rooms[i].spots.push(s); });
    const goal = all.find((s) => s.kind === 'goal'), gd = places[end].g; Object.assign(goal, { at: gd.den[0].slice(), go: [gd.den[0][0], gd.den[0][1]], look: 'foe', up: 1 }); rooms[end].spots.push(goal);
    // 모닥불: 쉼터가 있으면 거기, 없으면 먼 방의 빈 곳
    all.filter((s) => s.kind === 'rest').forEach((s) => { if (rest >= 0) put(s, rest, 'fire'); else settle(s, body.slice().sort((a, b) => far[b] - far[a]), 'camp'); });
    // 기록은 막다른 곳에, 그 앞에는 종잇조각이 떨어져 있다
    { const den = mix(rng, wild); all.filter((s) => s.id === 'page' && s.kind === 'goods').forEach((s) => { const i = den.pop(); if (i === undefined) { s.lost = true; return; } const p = nook[i].page; Object.assign(s, { at: p.slice(0, 2), go: p.slice(2), look: 'lectern' }); rooms[i].spots.push(s); rooms[i].bits = nook[i].bits; }); den.forEach((i) => spare[i].free.push(nook[i].page)); }
    // 온실과 양수장: 가장 귀한 것이 덩굴 안쪽이나 물 밑에 있다
    places.forEach(({ i, g }) => { if (!g.nook) return; const s = all.filter((s) => s.kind === 'goods' && !s.at).sort((a, b) => (a.id === 'loot' ? 0 : a.id === 'oil' ? 2 : 1) - (b.id === 'loot' ? 0 : b.id === 'oil' ? 2 : 1))[0]; if (s) { Object.assign(s, { at: g.nook.slice(0, 2), go: g.nook.slice(2), look: own[s.id] || GOOD[s.id] }); rooms[i].spots.push(s); } });
    // 사건과 물건을 고루 나눈다. 샘은 우물에, 기름은 기름통에
    const order = (s) => (s.id === 'spring' ? 0 : s.kind === 'event' ? 1 : s.id === 'loot' ? 2 : s.id === 'oil' ? 3 : 4), home = [0].concat(body, rest >= 0 ? rest : [], 1, end);
    all.filter((s) => (s.kind === 'event' || s.kind === 'goods') && !s.at && !s.lost).sort((a, b) => order(a) - order(b)).forEach((s) => {
      const look = own[s.id] || (s.kind === 'goods' ? GOOD[s.id] || 'sacks' : EVENT[s.id] || 'prop'); let l = least(home);
      if (look === 'well') { const w = rooms.findIndex((r) => r.k === 'E'); if (w >= 0) l = [w].concat(l); } else if (s.kind === 'event') l = least(body.concat(0)).concat(l); else if (look === 'chest') l = body.filter((i) => foes(i)).concat(l); // 귀한 것은 괴물 곁에
      if (look === 'oil') l = [1].concat(l);
      if (!settle(s, l, look === 'well' && rooms[l[0]].k !== 'E' ? 'pot' : look) && !settle(s, l, 'any')) s.lost = true;
    });
    const g0 = geo(Z.start, rooms[0].flip);
    run.delve = { v: 1, at: 0, pos: g0.start.slice(), from: -1, dim: 0, lurk: 0, rooms, lost: all.filter((s) => s.lost).length }; if (rooms.tide !== undefined) Object.assign(run.delve, { tide: rooms.tide, flow: 0 });
    rooms[0].seen = true; rooms.forEach((m) => m.spots.forEach((s) => { delete s.lost; }));
    run.rope.room = run.rope.cell = -1; run.rope.deep = run.rope.at = P.bottom(run);
    return true;
  }

  // ---------- 걷기 ----------
  const here = (run) => run.delve.rooms[run.delve.at], form = (run) => geo(here(run).k, here(run).flip), name = (run, s) => { const c = ref(run, s); return s.kind === 'goods' ? P.GOODS[c.id].name : s.kind === 'battle' || s.kind === 'goal' ? (c.thief ? '유품을 가진 괴물' : '') : D.EVENTS[c.id] ? D.EVENTS[c.id].title : ''; };
  // 걸은 만큼 등불이 줄고, 어두우면 지친다. 캄캄한데도 계속 걸으면 습격당한다: 'ambush'를 돌려준다
  function step(run, px) {
    const d = run.delve; if (run.phase === 'room' && d.tide !== undefined) { d.flow += px; while (d.flow >= SWELL) { d.flow -= SWELL; P.tally(run, 1); } } // 걷는 동안 물이 조금씩 차오른다
    if (run.phase !== 'room' || here(run).bud === 2) return null; // 꽃이 핀 방에서는 등불이 줄지 않는다. 책장 사이에서는 헤매기 쉬워 천천히 닳는다
    run.light = Math.max(0, run.light - px * RATE * (here(run).sh ? 0.75 : 1) * Lab.lightRate(run) * Math.max(0.1, 1 + YD.battle.relicMod(run, 'lightCost')));
    if (run.light < CALM) { d.dim += px; while (d.dim >= DIM) { d.dim -= DIM; YD.run.applyEffects(run, { stressAll: 1 }); } }
    if (run.light < BLACK) { d.lurk += px; if (d.lurk >= LURK) { d.lurk = 0; if (run.rng.chance(AMBUSH)) return 'ambush'; } }
    return null;
  }
  function enter(run, e) {
    const d = run.delve, m = d.rooms[e.to], fresh = !m.seen; d.at = e.to; d.from = e.ex; d.pos = geo(m.k, m.flip).ex[e.ex].go.slice(); m.seen = true;
    m.spots.forEach((s) => { const r = run.map.rooms[s.r]; r.seen = true; if (s.c < 0) r.known = true; }); return fresh;
  }
  // 광차를 탄다: 막힌 굴을 뚫고 먼 방까지 간다. 소란이 하나 쌓인다. 선로에 누워 있던 것을 돌려준다 (없으면 null)
  const onRail = (run, m) => m.spots.find((s) => s.kind === 'battle' && !s.walk && !done(run, s) && Math.abs(s.at[1] - geo(m.k, m.flip).rail.stop[1]) < 60) || null;
  function ride(run) {
    const d = run.delve, a = d.at, m = here(run); if (run.phase !== 'room' || m.cart !== 1) return null;
    const b = m.rail, n = d.rooms[b], hole = (k) => ROOMS[k].ex.findIndex((e) => e[0] === 'rail'), i = hole(m.k), j = hole(n.k);
    m.cart = 0; n.cart = 2; m.ex[i] = { to: b, ex: j }; n.ex[j] = { to: a, ex: i }; P.tally(run, 1);
    const fresh = enter(run, m.ex[i]); d.pos = geo(n.k, n.flip).rail.go.slice(); if (fresh) { run.at = run.prev = 0; YD.explore.arrived(run); }
    return { fresh, hit: onRail(run, n) };
  }
  // 꽃에 등불을 나눠 준다: 덩굴이 물러나고, 그 방은 내내 환하다
  const LIGHT = P.DUTY.garden.light, SCRATCH = -4;
  function bloom(run) { const m = here(run); if (run.phase !== 'room' || m.bud !== 1 || run.light < LIGHT) return false; run.light -= LIGHT; m.bud = 2; run.delve.dim = run.delve.lurk = 0; P.tally(run, 1); return true; }
  // 선 자리에서 덩굴 너머로 가장 가까운 바닥과 그 거리
  function over(run, pos) { const m = here(run), g = form(run); if (m.bud !== 1) return null; const ok = ground(run, run.delve.at), side = g.far[cellAt(near(g.shut, ...pos))] ? g.near : g.far, fit = ok.map((v, n) => (v && side[n] ? 1 : 0)), p = near(fit, ...pos); return p && { to: p, d: Math.hypot(p[0] - pos[0], p[1] - pos[1]) }; }
  // 가시를 헤치고 건너편에 선다. 모두 조금씩 긁힌다
  function cross(run) { const o = run.phase === 'room' && over(run, run.delve.pos); if (!o) return null; run.delve.pos = o.to.map(Math.round); return YD.run.applyEffects(run, { hpAll: SCRATCH }).notes; }
  // 지금 선 쪽에서 덩굴에 막히지 않고 갈 수 있는 바닥
  function open(run, p) { const m = here(run), ok = ground(run, run.delve.at); if (!shut(run, m)) return ok; const q = near(ok, ...(p || run.delve.pos)), box = inBox(ok, cellAt(q)); for (let n = 0; n < ok.length; n++) if (!box[n]) ok[n] = 0; return ok; }
  // 밸브를 돌린다: 찬 수로는 마르고 마른 수로는 찬다. 바닥에서 자던 것은 쓸려 간다(유품을 가진 것은 기어 나온다). 쓸려 간 것들을 돌려준다
  function valve(run) {
    const m = here(run), d = run.delve, gone = []; if (run.phase !== 'room' || !m.tap) return null; d.tide = 1 - d.tide; P.tally(run, 1);
    d.rooms.forEach((n, i) => { if (!wet(run, n)) return; const g = geo(n.k, n.flip); n.spots.forEach((s) => { if (s.kind !== 'battle' || done(run, s) || !g.vine.some((p) => inside(p, ...s.at))) return; const c = ref(run, s); if (c.thief) { s.at = near(g.near, s.at[0], s.at[1]).map(Math.round); s.go = s.at.slice(); } else { c.done = true; gone.push([i, s]); } }); });
    d.pos = near(ground(run, d.at), ...d.pos).map(Math.round); return gone;
  }
  const under = (run, m, s) => wet(run, m) && geo(m.k, m.flip).vine.some((p) => inside(p, ...s.at)); // 물 밑에 있는 것
  // 어디로 가야 거기에 닿는가: { door } | { tap } | null(걸어서 닿는다)
  function lead(run, i, p) { const d = run.delve, g0 = form(run), m = d.rooms[i], g = geo(m.k, m.flip), side = (g, p) => (g.far && g.far[cellAt(near(g.shut, ...p))] ? 1 : 0), to = p && g.pit && g.vine.some((q) => inside(q, ...p)) ? 2 : p ? side(g, p) : null, w = tides(d.rooms, d.tide, [d.at, g0.pit ? side(g0, d.pos) : 0, d.tide]); return to === null ? [0, 1].map((s) => [w.need(i, s), w.step(i, s)]).sort((a, b) => a[0] - b[0])[0][1] : w.step(i, to); }
  // 발소리가 퍼지는 거리. pace: 살금살금 0.4, 걷기 1, 뛰기 1.75. 융단은 소리를 죽이고 낡은 마루는 크게 울린다
  const ground0 = (run, pos) => { const g = form(run), on = (l) => l.some((p) => inside(p, ...pos)); return on(g.creak) ? 'creak' : on(g.rug) ? 'rug' : ''; }, SOFT = { rug: 0.5, creak: 1.7, '': 1 };
  const loud = (run, pos, pace) => (pace <= 1 ? 70 + 120 * pace : 190 + 200 * (pace - 1)) * SOFT[ground0(run, pos)];
  // 빈 의자에 한 명을 앉힌다: 그 사람만 지치고 나머지는 편해진다
  function sit(run, uid) { const m = here(run), d = P.DUTY.chapel, h = run.party.find((x) => x.uid === uid); if (run.phase !== 'room' || m.chair !== 1 || !h) return null; run.party.slice().forEach((x) => YD.run.stressOut(x, x === h ? d.sit : d.ease)); m.chair = 2; P.tally(run, 1); return [h.name]; }
  // 풍금을 울린다. 한 번 울리면 바람이 다 빠진다
  function toll(run) { const m = here(run); if (run.phase !== 'room' || m.bell !== 1) return false; m.bell = 0; return true; }
  // 들이받았다: 다친 채로 기습당한다
  const CRASH = 0.6;
  function crash(run, s) { if (!fight(run, s, 'foe')) return false; run.battle.foes.forEach((f) => { f.hp = Math.max(1, Math.round(f.hp * CRASH)); }); return true; }
  // 문으로 들어간다. 처음 가는 방이면 둘러본 것으로 치고, 떠돌이 보스를 만날 수 있다 ('fight')
  function go(run, j) {
    const d = run.delve, e = here(run).ex[j]; if (run.phase !== 'room' || !e) return null;
    const fresh = enter(run, e);
    if (!fresh) return 'back';
    run.at = run.prev = 0; YD.explore.arrived(run); if (Lab.prowl(run)) { run.rope.room = 0; return 'fight'; }
    return 'new';
  }
  const mark = (run, s) => { const o = run.rope; o.room = run.at = s.r; o.cell = s.c; run.prev = 0; };
  // 잠든 것이 깼거나(first null, 어두우면 기습당한다) 우리가 먼저 친다(first 'foe'). 책장 사이의 순찰에게 들키면 늘 기습당한다(first 'hero')
  function fight(run, s, first) {
    const c = ref(run, s); if (run.phase !== 'room' || done(run, s)) return false;
    if (first !== 'foe') { YD.run.applyEffects(run, { stressAll: WOKE }); if (run.duty && run.duty.k === 'salt') P.tally(run, 1); } // 들키면 소란이 쌓인다
    mark(run, s); c.lit = c.known = true; if (s.c < 0) run.map.rooms[s.r].known = true;
    YD.run.enter(run, c); if (run.battle && !run.battle.enc.boss) run.battle.surprise = first || (run.light < BLACK ? 'hero' : null);
    return true;
  }
  // 어둠 속에서 덮쳐 온다
  function ambush(run) {
    const i = run.map.rooms.findIndex((r) => r.cells), r = run.map.rooms[i], c = { kind: 'battle', id: run.rng.pick(D.EXPEDITIONS[run.expedition].pools.hallBattle), roam: true, lit: true, done: false };
    mark(run, { r: i, c: r.cells.push(c) - 1 }); YD.run.applyEffects(run, { stressAll: WOKE }); YD.run.enter(run, c); run.battle.surprise = 'hero';
  }
  // 함정을 알아채는지는 가까이 갔을 때 한 번만 따진다. 등불이 밝거나 도적이 있으면 잘 알아챈다
  function spy(run, s) {
    if (s.kind !== 'trap' || s.told !== undefined || done(run, s)) return !!s.told;
    return (s.told = run.rng.chance(Math.min(95, 25 + YD.battle.lightOf(run.light).scout + (run.party.some((h) => h.key === 'rogue') ? 35 : 0))));
  }
  // 알아챈 함정은 손이 가장 빠른 사람이 푼다 (hands.js와 같은 확률과 보상)
  function disarm(run, c) {
    const ev = D.EVENTS[c.id], who = Lab.trapHand(run), good = run.rng.chance(Lab.chanceOf(who)), r = YD.run.applyEffects(run, good ? { silver: Lab.isThief(who) ? 12 : 8 } : ev.fx);
    if (good) run.stats.traps = (run.stats.traps || 0) + 1;
    c.known = true; run.phase = 'event'; run.event = { id: c.id, result: { text: good ? ev.disarm : YD.run.named(ev.fail, r.who), notes: r.notes, good, sprung: !good } };
    return [];
  }
  // 누른 것을 한다. goods면 주운 것을 돌려주고, 나머지는 사건이나 싸움이 열린다. foot: 함정을 모르고 밟았다
  function touch(run, s, foot) {
    const c = ref(run, s); if (run.phase !== 'room' || done(run, s)) return null;
    if (s.kind === 'goods') { c.lit = c.known = c.done = true; const n = c.id === 'page' ? (P.tally(run, 1), ['찢긴 기록', '우두머리가 약해진다']) : YD.run.applyEffects(run, P.GOODS[c.id].fx).notes, r = run.map.rooms[s.r]; if (!P.left(r)) r.done = true; return n; }
    if (s.kind === 'battle') return fight(run, s, 'foe') ? [] : null;
    mark(run, s); c.lit = true; if (s.kind === 'trap') { if (!foot) return disarm(run, c); c.known = false; }
    YD.run.enter(run, c); if (s.kind === 'goal') P.face(run); return [];
  }
  // 겪던 것이 끝났다: 다시 걷는 상태로. 달아났으면 들어온 문 앞으로 물러난다
  function back(run, fled) {
    const o = run.rope, d = run.delve; if (d.tide !== undefined && run.map.rooms[o.room] && (run.map.rooms[o.room].cells || [])[o.cell] && run.map.rooms[o.room].cells[o.cell].id === 'valve') P.tally(run, -P.DUTY.pump.drain); // 밸브를 만지고 나면 물이 빠진다
    if (fled) { const r = run.map.rooms[run.at]; if (r.cells) r.cells = r.cells.filter((c) => !c.roam); const g = form(run); d.pos = (d.from >= 0 ? g.ex[d.from].go : g.start || g.ex[0].go).slice(); }
    o.room = o.cell = -1; run.at = run.prev = 0;
  }

  const api = { hold: { chapel: 1 }, /* 아직 덜 만든 곳은 여기 적어 두면 예전 방식(밧줄)으로 간다 */ ROOMS, W, H, CELL, RATE, CALM, BLACK, off: false, geo, ground, near, route, okAt, clear, inside, weave, steps, lay, rects, sees, shelve, PLANS, MZ, here, form, ref, done, name, step, go, ride, crash, bloom, cross, over, open, wet, shut, under, tides, valve, lead, thorns, LIGHT, loud, tread: ground0, sit, toll, fight, ambush, spy, touch, back };
  YD.delve = api;
})(typeof window !== 'undefined' ? window : globalThis);
