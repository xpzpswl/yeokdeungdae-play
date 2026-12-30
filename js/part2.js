// 2부 「돌려주는 사람들」: 뽑아 오던 던전에 다시 내려가 봉인의 못을 박는다. 1부의 대화 아홉 편을 모두 보면 열린다.
// 저장: c.p2 = 끝낸 수(0~8). 탐험에는 run.nail = { k: 장소, i: 몇째, in: 목표 방의 적을 물리쳤나 }. DOM을 모릅니다. (대화의 글은 docs/worldbook.md의 「확정」)
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, CH = YD.chapter, josa = (...a) => YD.util.josa(...a);
  const ORDER = ['shallow', 'salt', 'archive', 'garden', 'pump', 'chapel', 'ship', 'deep'];
  const hide = (o, k, value) => Object.defineProperty(o, k, { enumerable: false, configurable: true, value });

  // ---------- 악몽에 취한 병사들 ----------
  const ALL = [1, 2, 3, 4], res = (stun, bleed, blight, move) => ({ stun, bleed, blight, move });
  const SKILLS = {
    p_thrust: { name: '긴 칼 찌르기', from: [1, 2, 3], ranks: [1, 2, 3], acc: 88, crit: 6, dmg: [4, 7], w: 3 },
    p_reach: { name: '방패 너머로', from: [1, 2], ranks: [3, 4], acc: 86, dmg: [3, 5], push: -1, move: 90, w: 1.4 },
    p_step: { name: '줄을 맞춘다', from: [3, 4], ranks: [1, 2, 3, 4], acc: 84, dmg: [2, 4], selfMove: -2, w: 2 },
    p_glare: { name: '눈 뜬 꿈', from: ALL, ranks: ALL, pick: 'stressed', acc: 92, dmg: [1, 2], stress: 13, debuff: [['acc', -8, 2]], w: 3 },
    p_hymn: { name: '군가 한 소절', from: ALL, ranks: [], pick: 'none', healAll: 5, w: 1.3 },
    p_cut: { name: '굽은 칼', from: [1, 2, 3], ranks: [1, 2], acc: 88, crit: 8, dmg: [5, 8], bleed: [2, 3, 90], w: 3 },
    p_rush: { name: '줄을 뚫고 나온다', from: [2, 3, 4], ranks: [1, 2, 3], pick: 'weak', acc: 84, dmg: [3, 5], selfMove: -2, w: 1.6 },
    p_beat: { name: '종채를 든다', from: ALL, ranks: [], pick: 'none', charge: 'p_signal', breakAt: 11, w: 2.4 },
    p_signal: { name: '돌격 신호', from: ALL, ranks: ALL, pick: 'all', acc: 92, dmg: [3, 5], stress: 9, w: 0 },
    p_stick: { name: '종채 휘두르기', from: ALL, ranks: [1, 2, 3], acc: 86, dmg: [3, 5], stun: 60, w: 1.4 },
    p_sweep: { name: '전열을 쓸어 낸다', from: [1, 2, 3], ranks: [1, 2], pick: 'all', acc: 87, crit: 5, dmg: [5, 8], w: 2.4 },
    p_point: { name: '손끝으로 가리킨다', from: ALL, ranks: ALL, pick: 'weak', acc: 94, dmg: [2, 4], stress: 10, mark: 2, w: 2 },
    p_muster: { name: '전열을 부른다', from: ALL, ranks: [], pick: 'none', charge: 'p_fall', breakAt: 16, w: 2 },
    p_fall: { name: '칠천 년 묵은 명령', from: ALL, ranks: ALL, pick: 'all', acc: 93, dmg: [5, 8], stress: 12, w: 0 },
  };
  const RULE = '쓰러뜨리면 다시 잠든다. 턴가 지날수록 악몽이 깊어져 더 세게 때린다. 등불이 60 이상이면 깊어지지 않는다.';
  const foe = (name, blow, hp, speed, dodge, prot, skills, r, tip, big) => ({ name, blow, hp, speed, dodge, prot, skills, res: r, tip: `${tip} ${RULE}`, sleep: true, big: !!big });
  const FOES = {
    p_lance: foe('천족 검병', 'slash', 25, 4, 4, 0.15, ['p_thrust', 'p_reach', 'p_step'], res(35, 30, 35, 40), '날개가 꺾인 병사. 긴 칼로 후열까지 찌른다.'),
    p_lamp: foe('천족 촛불지기', 'fire', 18, 6, 10, 0, ['p_glare', 'p_hymn'], res(25, 20, 30, 20), '뒤에서 스트레스를 주고 군가를 불러 제 무리를 낫게 한다. 먼저 재워라.'),
    p_blade: foe('악마족 칼병', 'slash', 26, 5, 6, 0.1, ['p_cut', 'p_rush'], res(35, 35, 25, 35), '굽은 칼로 전열을 베어 피를 흘리게 한다.'),
    p_drum: foe('악마족 종잡이', 'blunt', 21, 4, 4, 0.05, ['p_beat', 'p_stick'], res(25, 25, 30, 25), '종채를 들면 다음 차례에 모두를 친다. 그 전에 피해 11을 주거나 기절, 이동으로 끊어라.'),
    p_chief: foe('꿈꾸는 백인장', 'slash', 68, 4, 4, 0.15, ['p_sweep', 'p_point', 'p_muster'], res(60, 45, 40, 70), '전열을 부르면 다음 차례에 모두를 친다. 그 전에 피해 16을 주거나 기절, 이동으로 끊어라.', true),
  };
  for (const k in SKILLS) hide(D.FOE_SKILLS, k, SKILLS[k]);
  for (const k in FOES) hide(D.FOES, k, FOES[k]);
  hide(Lab.KINDS, 'soldier', '병사');

  // 천족은 처음부터, 악마족은 양수장부터 나온다
  const S = 'p_lance', L = 'p_lamp', B = 'p_blade', U = 'p_drum', X = 'p_chief';
  const enc = (name, silver, foes, extra) => Object.assign({ name, silver, foes, sleep: true }, extra), elite = { relics: true, picks: 2 };
  const ENC = {
    p2_sky1: enc('꿈속의 초소', 30, [S, S, L]), p2_sky2: enc('꺾인 날개들', 30, [S, L, L]), p2_sky3: enc('끝나지 않은 행군', 34, [S, S, S, L]), p2_sky4: enc('칼을 세운 줄', 34, [S, S, L, L]),
    p2_dem1: enc('물을 찾는 칼병들', 32, [B, B, U]), p2_dem2: enc('종소리를 따르는 줄', 34, [B, B, U, U]), p2_dem3: enc('잠결의 돌격', 34, [B, B, B, U]),
    p2_mix1: enc('서로를 못 알아보는 이들', 36, [S, B, L]), p2_mix2: enc('칠천 년째 같은 싸움', 38, [B, S, U, L]),
    p2_hsky: enc('길 잃은 검병', 18, [S, L]), p2_hdem: enc('길 잃은 칼병', 18, [B, U]),
    p2_esky: enc('천족의 백인장', 50, [S, X, L], elite), p2_edem: enc('악마족의 백인장', 50, [B, X, U], elite),
    p2_g1: enc('성문을 지키는 꿈', 60, [S, S, L, L], elite), p2_g2: enc('갱도 끝의 초소', 60, [S, X, L], elite), p2_g3: enc('책장 사이의 매복', 62, [S, S, X], elite), p2_g4: enc('꽃밭의 보초', 62, [S, X, L, L], elite),
    p2_g5: enc('멎은 기계를 두드리는 자들', 64, [B, X, U], elite), p2_g6: enc('약속의 방 앞', 66, [B, B, X], elite), p2_g7: enc('같은 배를 탄 둘', 68, [S, B, X], elite), p2_g8: enc('마지막 전열', 74, [S, B, X, U], elite),
  };
  for (const k in ENC) hide(D.ENCOUNTERS, k, ENC[k]);
  const SKY = ['p2_sky1', 'p2_sky2', 'p2_sky3', 'p2_sky4'], DEM = ['p2_dem1', 'p2_dem2', 'p2_dem3'], MIX = ['p2_mix1', 'p2_mix2'];
  const POOL = [SKY.slice(0, 2), SKY.slice(0, 3), SKY, SKY, DEM, DEM.concat('p2_mix1'), DEM.concat(MIX, SKY.slice(2)), MIX.concat(SKY.slice(2), DEM.slice(1))];

  // ---------- 길을 비켜 서는 것들 ----------
  const calm = (label, text, n) => ({ label, hint: `전원 스트레스 −${n || 6}`, fx: { stressAll: -(n || 6) }, result: text });
  const ASIDE = {
    shallow: ['shell', '벽에 붙어 선 파수', '껍데기 파수가 앞을 막아섰다. 그런데 우리 허리에 찬 못 주머니를 보더니, 슬그머니 벽에 붙어 길을 내준다.', [
      { label: '갈라진 껍데기를 감아 준다', hint: '붕대 −1 · 이 던전의 지도를 모두 알게 된다', need: 'bandage', fx: { item: { bandage: -1 }, map: 1 }, result: '파수가 앞발로 바닥에 길을 그려 주었다. 우리가 가진 지도보다 정확했다.' }, calm('고개를 숙이고 지나간다', '뒤에서 파수가 다시 길을 막아서는 소리가 났다. 이번에는 우리 뒤를 지켜 주려는 것 같다.')]],
    salt: ['miner', '곡괭이를 내려놓은 광부들', '광부들이 곡괭이를 내려놓고 양쪽으로 물러섰다. 못을 든 사람이 딱 지나갈 만큼만 비켜 준다.', [
      { label: '등불을 함께 쬔다', hint: '등불 −15 · 전원 체력 +7', fx: { light: -15, hpAll: 7 }, result: '광부들이 불을 쬐자 손에 엉긴 소금이 녹아내렸다. 한 사람은 우리 어깨에 앉은 소금까지 털어 주었다.' }, calm('번호를 부르지 않고 지나간다', '이번에는 아무도 번호를 대지 않았다. 그뿐인데도 다들 한결 홀가분해 보였다.')]],
    archive: ['bell', '울리지 않는 종', '종치기가 종을 들어 올리다가, 우리를 보고는 얼른 소매로 감쌌다. 잠든 것들을 깨우지 않겠다는 뜻 같다.', [
      { label: '종을 함께 받쳐 든다', hint: '한 사람 스트레스 +7 · 등불 +25', fx: { one: { stress: 7 }, light: 25 }, result: '{name}의 팔이 저려 올 때쯤, 종치기가 제 등잔에서 불을 옮겨 주었다.' }, calm('발소리를 죽이고 지나간다', '종은 끝까지 한 번도 울리지 않았다.')]],
    garden: ['bloom', '고개를 돌린 꽃', '유리꽃이 우리 쪽으로 벌어지다 말고 천천히 고개를 돌렸다. 그러고 보니 잎 몇 장이 검게 변했다.', [
      { label: '검은 잎을 솎아 준다', hint: '한 사람 체력 −4 · 전원 체력 +8', fx: { hpAll: 8, one: { hp: -4 } }, result: '{name}의 손끝이 유리 잎에 베였다. 그래도 꽃은 물지 않고, 도리어 단 이슬을 흘려 주었다.' }, calm('꽃이 닿지 않게 비켜 간다', '우리가 비켜서자 꽃도 몸을 틀었다. 덕분에 좁은 길이 넓어졌다.')]],
    pump: ['weight', '멈춰 선 왕복추', '길을 오가던 쇳덩이가 우리 앞에서 딱 멈췄다. 줄이 팽팽한 걸 보니, 누가 붙들고 기다려 주는 것 같다.', [
      { label: '늘어진 줄을 감아 준다', hint: '등불 −10 · 은화 +24', fx: { light: -10, silver: 24 }, result: '줄 틈에서 오래된 품삯 주머니가 나왔다. 고맙다는 건지, 왕복추가 한 번 까딱했다.' }, calm('멈춰 있는 동안 지나간다', '쇳덩이는 우리가 다 지나온 뒤에야 다시 움직였다.')]],
    chapel: ['novice', '손가락을 입에 댄 수도자들', '수도자들이 입에 손가락을 댄 채 양쪽 벽으로 물러섰다. 이번에는 우리 쪽을 쳐다보지도 않는다.', [
      { label: '함께 무릎을 꿇는다', hint: '등불 −15 · 전원 스트레스 −12', fx: { light: -15, stressAll: -12 }, result: '기도하는 줄 알았는데 아무 말도 하지 않는다. 다들 숨소리를 세고 있었다. 아래에서 올라오는 숨소리를.' }, calm('조용히 지나간다', '뒤에서 누가 문을 닫아 주었다. 소리도 나지 않게.')]],
    ship: ['sailor', '노를 세운 선원들', '선원들이 노를 세워 들고 갑판 양쪽에 늘어섰다. 귀한 손님이 오면 이렇게 맞이한다고 한다.', [
      { label: '검은 차를 따라 준다', hint: '검은 차 −1 · 전원 체력 +9', need: 'tea', fx: { item: { tea: -1 }, hpAll: 9 }, result: '젖은 손에서 손으로 찻잔이 돌았다. 마지막에 마신 선원이 마른 담요를 꺼내 주었다.' }, calm('인사를 받고 지나간다', '우리가 다 지나가자, 그제야 선원들이 하나씩 노를 내렸다.')]],
    deep: ['hound', '줄지어 앉은 것들', '사냥개들이 길 양쪽에 줄지어 앉아 모두 한곳만 바라본다. 늘 누가 서 있던 자리 같은데, 이제는 비어 있다.', [
      { label: '빈자리에 등불을 비춘다', hint: '등불 −15 · 이 던전의 지도를 모두 알게 된다', fx: { light: -15, map: 1 }, result: '맨 앞에 있던 개가 일어나 앞장섰다. 나머지도 그 뒤를 따라왔다.' }, calm('줄 사이로 지나간다', '지나가는 동안 한 마리도 으르렁거리지 않았다.', 8)]],
  };
  for (const k in ASIDE) hide(D.EVENTS, 'p2_a_' + k, { title: ASIDE[k][1], prop: 'p2_' + ASIDE[k][0], own: true, text: ASIDE[k][2], choices: ASIDE[k][3] });
  hide(D.EVENTS, 'p2_hall', { title: '비켜 준 자리', prop: 'p2_hound', own: true, text: '좁은 통로 한가운데를 막고 있던 것이 못 부딪치는 소리를 듣더니 옆으로 비켰다. 겨우 한 사람 지나갈 틈이다.', choices: [calm('한 사람씩 지나간다', '마지막 사람이 지나자 그것이 다시 길을 막아섰다. 뒤에서 오는 것들을 막아 주려는 모양이다.', 4), { label: '떨어진 것을 살펴본다', hint: '은화 +12 · 등불 −6', fx: { silver: 12, light: -6 }, result: '비켜 준 자리에 주인 잃은 은화가 흩어져 있다.' }] });

  // ---------- 못 박기 ----------
  const NAIL = {
    shallow: ['성문의 금', '무너진 성문에 손가락 하나 들어갈 만한 금이 갔다. 금 너머에서 여럿이 뒤척이는 소리가 난다. 대장장이가 벼려 준 못은 하나뿐이다.', '숨소리가 잦아들었다. 그때 성문 밑에서 깨진 돌판 하나가 굴러 나왔다.'],
    salt: ['캐내다 만 구멍', '쇠를 뽑아 간 구멍 가운데 하나가 아직도 벌어지고 있다. 광부들이 멀찍이 서서 우리가 뭘 하나 지켜본다.', '구멍이 닫혔다. 광부 하나가 고개 숙여 인사했다. 다른 누군가는 우리에게 이름이 뭐냐고 물었다.'],
    archive: ['책장 뒤의 틈', '쓰러진 책장 뒤에서 찬 바람이 샌다. 흩어진 종이에는 줄을 그어 지운 이름뿐이다.', '바람이 멎었다. 그런데 손에 남은 느낌이 이상하다. 못이 벽을 붙든 게 아니라, 벽이 못을 붙들고 있는 것 같다.'],
    garden: ['뿌리 밑의 숨', '가장 큰 화분 밑이 갈라졌는데, 뿌리가 벌어진 틈을 꿰매듯 붙들고 있다. 꽃이 다치지 않게 박아야겠다.', '뿌리가 못을 꼭 감쌌다. 옆에서 칼을 겨누고 있던 병사도 천천히 칼을 내렸다.'],
    pump: ['멎은 기계 뒤', '숨을 재우던 기계가 멎고 나서 벽이 부풀어 올랐다. 기계 뒤에 뭔가 끼어 있다.', '부풀었던 벽이 가라앉았다. 기계 뒤에서는 깨진 돌판이 나왔다. 쓰러져 있던 병사 하나가 눈을 비비며 깨어난다.'],
    chapel: ['약속의 방', '종지기가 지키던 문 안쪽에 작은 방이 있다. 탁자가 하나 있고 의자가 놓여 있다. 금은 탁자 밑에 나 있다.', '금이 닫혔다. 빈 의자들뿐인데, 어째 누가 앉아서 우리를 보고 있는 것 같다.'],
    ship: ['떨어진 배의 바닥', '하늘색 닻이 박힌 바닥이 숨 쉬듯 오르내린다. 그 옆에 두 사람이 서로 기댄 채 잠들어 있다.', '바닥이 잠잠해졌다. 기대어 자던 둘 가운데 하나가 눈을 떴다. 이번에는 악몽에 취한 눈이 아니다.'],
  };
  for (const k in NAIL) hide(D.EVENTS, 'p2_n_' + k, { title: NAIL[k][0], prop: 'x_shard', own: true, text: NAIL[k][1], choices: [
    { label: '숨소리에 맞춰 천천히 박는다', hint: '등불 −15', fx: { light: -15 }, result: NAIL[k][2] }, { label: '한 번에 내려친다', hint: '전원 스트레스 +8', fx: { stressAll: 8 }, result: NAIL[k][2] }] });
  hide(D.EVENTS, 'p2_n_deep', { title: '서로 기댄 두 자루', prop: 'x_shard', own: true, scene: true, text: '마지막 못을 꺼내려던 손이 모두 멈췄다. 방 한가운데에 무기 두 자루가 서로 기댄 채 꽂혀 있다. 뒤늦게 따라 내려온 대장장이와 노인의 발소리가 들린다.', choices: [{ label: '두 자루 앞으로 간다', hint: '되돌아갈 수 없다', fx: {}, result: '' }] });

  // ---------- 순서 ----------
  const done = (c) => c.p2 || 0, open = (c) => done(c) < ORDER.length && CH.order.every((k) => CH.seen(c, k));
  const place = (c) => (open(c) ? ORDER[done(c)] : null);
  const goal = (k) => (k === 'deep' ? '봉인의 무기 앞까지 내려간다' : '맨 안쪽 방에 봉인의 못을 박는다');
  const POWER = [2.4, 2.08, 2.26, 2.32, 2.04, 2.12, 2.36, 2.46]; // 봇으로 재어 맞춘 값 (성공률 95% → 75%쯤)
  const tier = (i) => (i < 3 ? 4 : 5), bonus = (i) => 110 + 10 * i;
  // 지도를 고친다: 전투 방 셋 가운데 하나쯤은 비켜 서고, 나머지는 병사가 지킨다. 강적과 목표는 모두 병사다
  function lay(run, k, i) {
    const rng = run.rng, { rooms, halls } = run.map, pool = POOL[i], fights = rooms.filter((r) => r.kind === 'battle').sort((a, b) => a.x - b.x);
    run.nail = { k, i, in: false };
    const soft = fights.length > 1 ? (i === 0 ? fights[0] : rng.pick(fights)) : null;
    fights.forEach((r, n) => { if (r === soft) Object.assign(r, { kind: 'event', id: 'p2_a_' + k }); else if (n % 3 !== 2) r.id = rng.pick(pool); });
    if (run.rope) { // 밧줄로 내려가는 던전: 잠든 무리와, 불빛이 있는 방
      YD.rope.sleepers(run).forEach((c, n) => { if (n % 3 !== 2) c.id = c.rope ? rng.pick(pool) : i < 4 ? 'p2_hsky' : 'p2_hdem'; });
      const e = rooms.find((r) => r.kind === 'event'); if (e) e.id = 'p2_a_' + k;
    }
    halls.forEach((h) => { if (h.kind === 'battle') { if (rng.chance(45)) Object.assign(h, { kind: 'event', id: 'p2_hall' }); else h.id = i < 4 ? 'p2_hsky' : i > 5 && rng.chance(50) ? 'p2_hsky' : 'p2_hdem'; } });
    rooms.forEach((r) => { if (r.kind === 'elite') r.id = i < 4 || (i > 5 && rng.chance(50)) ? 'p2_esky' : 'p2_edem'; if (r.kind === 'goal') r.id = 'p2_g' + (i + 1); });
  }
  // 목표 방의 적을 물리쳤다: 못을 박을 차례 (run.js의 leaveSpot). 참이면 사건이 열렸다
  function arrive(run) {
    if (!run.nail || run.nail.in) return false;
    run.nail.in = true; run.phase = 'event'; run.event = { id: 'p2_n_' + run.nail.k, result: null };
    return true;
  }
  // 돌아왔다: 못을 박았으면 다음으로 넘어간다
  function home(c, run, back, dead) {
    if (!run.nail || !run.goal || run.nail.i !== done(c)) return false;
    c.p2 = run.nail.i + 1;
    if (run.nail.k !== 'deep') CH.add(c, 'n_' + run.nail.k, back, dead); // 문턱의 이야기는 던전 안에서 이미 보았다
    return true;
  }
  // 문턱의 이야기: 던전 안에서 나온다. 끝까지 보거나 건너뛰면 finish
  const scene = (c, run) => { const p = run.party, lead = p.find((h) => h.uid === c.cap) || p[0]; return { k: 'n_deep', back: p.filter((h) => h !== lead).map((h) => h.uid), lead: lead.uid, capt: lead.uid === c.cap, lost: false, made: made(c) }; };
  function finish(c, run) {
    if (!CH.seen(c, 'n_deep')) { const e = scene(c, run); e.cast = CH.cast(c, e); delete e.back; CH.ready(c).log.push(e); c.ch.wait = CH.GAP; } // 문턱만 남으면(rush) 밀린 이야기를 기다리지 않고 이어서 본다. 여덟째 편이 앞 편보다 먼저 나오지 않게
    run.event = null; run.goal = true; run.phase = 'end'; run.end = 'clear';
    run.party.forEach((h) => { h.stress = Math.round(h.stress); });
  }
  // 전설을 한 번이라도 만들었나
  const made = (c) => !!(c.legendMade || YD.camp.every(c).some((it) => it.r === 4) || Object.values(c.dex || {}).some((d) => d.r === 4));

  // ---------- 전투 ----------
  const base = { mutate: Lab.mutate, foeKind: Lab.foeKind, foeStat: Lab.foeStat, signs: Lab.signs };
  const deep = (b, u) => (u.side === 'foe' && FOES[u.key] && b.round > 1 ? b.nightmare || 0 : 0);
  Lab.mutate = (b) => { if (!b.enc.sleep) base.mutate(b); }; // 병사에게는 별난 적이 섞이지 않는다
  Lab.foeKind = (key) => (FOES[key] ? 'soldier' : base.foeKind(key));
  Lab.foeStat = (b, u, key) => base.foeStat(b, u, key) + (key === 'dmg' ? deep(b, u) : 0);
  Lab.signs = (b, u) => { const t = base.signs(b, u), n = b && !u.corpse ? deep(b, u) : 0; return n ? t.concat([[`악몽 +${Math.round(n * 100)}%`, 'bad']]) : t; };
  const round = Lab.round;
  Lab.round = (b) => {
    round(b);
    if (b.round < 2 || b.run.light >= 60 || !b.foes.some((f) => FOES[f.key] && !f.corpse) || (b.nightmare || 0) >= 0.25) return;
    b.nightmare = Math.min(0.25, (b.nightmare || 0) + 0.05);
    if (b.nightmare < 0.06) YD.battle.core.log(b, '등불이 어두워 병사들의 악몽이 깊어진다.', 'bad');
  };

  // ---------- 대화 ----------
  CH.extend({ name: '2부 「돌려주는 사람들」', open: (c) => open(c) || done(c) > 0, made, rush: (c) => done(c) === ORDER.length - 1 }, {
    n_shallow: ['길을 비켜 준 몬스터', [['mem', '있잖아요, 몬스터가 길을 비켜 줬어요! 우리가 못을 들고 있으니까, 그냥 벽에 딱 붙어 서던데요?'], ['dock', '어? 그럼 다친 데는 왜 다친 건데?'], ['cap', '다른 녀석이 있었거든. 날개가 꺾인 병사였는데… 눈을 뜬 채로 꿈을 꾸는 것 같더군.'], ['mem', '우리 방패를 보더니 막 소리를 질렀어요. "그건 하르문의 문이다!"라고요.'], ['smith', '그래서, 못은 잘 박혔고?'], ['cap', '박히긴 잘 박혔다. 그런데 성문 밑에서 깨진 돌판이 하나 나오더군. "이 땅을 지키며." …그 뒤는 없고.']]],
    n_salt: ['번호 대신 이름', [['cap', '이번엔 갱도 사람들한테 번호 말고 이름을 물어봤다.'], ['dock', '오, 그랬더니?'], ['mem', '처음엔 다들 가만히 있더라고요. 그러다 한 사람이 아주 천천히 자기 이름을 말했는데… 그다음엔 다들 따라 했어요!'], ['dock', '잠깐, 잠깐만. 천천히 불러 줘 봐. 내 장부 맨 앞에 비워 둔 장이 있거든. 거기다 적을게.'], ['mem', '어? 거긴 왜 비워 뒀는데요?'], ['dock', '우리 할머니가 그러라고 하셨어. 먼저 내려간 사람들 이름이 언젠가 돌아올지도 모른다고…']]],
    n_archive: ['빠지는 못', [['smith', '안 좋은 소식이 있다. 층계에 박은 못 말이다… 그게 벌써 빠졌어.'], ['cap', '벌써? 네가 벼린 게 빠졌다고?'], ['smith', '쇠는 멀쩡해. 내 생각엔… 그 못이 아무것도 기억하지 못해서 그런 것 같다.'], ['old', '서고의 책에도 비슷한 말이 있었지. "봉인을 붙드는 것은 쇠가 아니라, 쇠를 쥐었던 손들이다."'], ['mem', '그럼 오래 쓴 장비여야 한다는 거예요? 누가 쓰고, 그다음 사람이 또 쓰고… 그런 거요?'], ['cap', '…그 이야기는 나중에 하자. 정말 필요할 때…', '자기 무기를 내려다본다']]],
    n_garden: ['악몽을 솎는 사람', [['mem', '꽃을 하나 살렸어요! 온실지기가 하던 대로 검게 변한 잎만 잘라 줬거든요. 그랬더니 옆에서 덤비던 병사가 딱 멈추는 거 있죠?'], ['sky', '저기… 전쟁은, 끝난 건가?', '멀찍이 앉아 있다'], ['cap', '그래, 끝났다. 그것도 아주 오래전에.'], ['sky', '그럼… 우리가 이겼나?'], ['cap', '아무도 못 이겼다. 다들 그냥 잠들었다더군.'], ['sky', '이상하군… 나는 잠들겠다고 한 적이 없는데.']]],
    n_pump: ['다른 반쪽', [['dem', '물… 물 좀 다오. 하, 이제 살 것 같군. …그런데 너희, 우리 말을 하는데?'], ['mem', '네? 이건 그냥 우리 말인데요?'], ['dem', '저기 앉은 천족도 똑같은 말을 하잖아. 칠천 년이나 싸웠는데, 왜 말이 같은지 물어본 녀석이 하나도 없었다니…'], ['cap', '혹시 이 돌판을 본 적 있나? 기계 뒤에 끼워져 있더군. "함께 살아라."라고 적혀 있는데…'], ['dem', '어? 그거 우리 군가 첫 줄이잖아. 어릴 때부터 질리도록 불렀지.'], ['sky', '뭐? 우리 군가 첫 줄은… "이 땅을 지키며"인데.']]],
    n_chapel: ['의자 셋', [['old', '두 돌판을 이어서 읽으면… "이 땅을 지키며 함께 살아라." 글씨를 보니 한 사람이 쓴 것 같군.'], ['mem', '그럼 처음부터 한 줄이었던 거예요? 둘 다 맞는 말을 반쪽씩 들고 싸운 거네요…'], ['cap', '두 수장이 약속을 나눴다는 방에도 가 봤다. 탁자가 하나 있고, 의자가 있었는데…'], ['shop', '둘이 마주 앉았을 테니까, 두 개겠지 뭐.'], ['cap', '아니, 세 개였다. 하나는 아주 작았는데… 먼지 하나 없이 닦여 있더군.'], ['old', '세 개라고…? 그건 나도 처음 듣는 이야기인데.']]],
    n_ship: ['단추의 주인', [['shop', '거 봐, 나도 데려가 달라고 하길 잘했지? 주인을 찾았어! 그 단추 말이야.'], ['mem', '배 안에 천족이랑 악마족이 같이 있었어요. 둘 다 봉인되기 싫어서, 한 배를 타고 도망친 거래요.'], ['shop', '그래서 단추를 줬더니, 한참 들여다보다가 자기 게 아니래. 같이 타고 있던 악마족 친구가 달아 준 거라나.'], ['cap', '그 친구는 어떻게 됐지?'], ['shop', '아직 자고 있대. 깨면 전해 달라면서 나한테 도로 맡기더라고. …돈도 안 받고 물건을 맡아 보긴 처음이네.']]],
    n_deep: ['깨어나지 않는 두 사람', [
      ['mem', '저거 맞죠? 우리가 처음부터 찾던 거… 두 자루가 서로 기댄 채로 꽂혀 있어요.'],
      ['smith', '잠깐, 가까이 가지 마라! …금이 갔어. 둘 다.'],
      ['cap', '얼마나 버틸 것 같나?'],
      ['smith', '글쎄… 오늘 밤을 못 넘길 것 같은데.'],
      ['mem', '저게 부러지면 어떻게 되는데요?'],
      ['old', '다들 악몽 속에서 깨어나겠지. 우리가 만난 그 병사들처럼…'],
      ['mem', '그럼… 부러지기 전에 손으로 뽑으면요?'],
      ['old', '그러면 제정신으로 깨어날 걸세. 두 수장도 같이.'],
      ['cap', '두 수장이 깨어나면… 병사들을 말려 주겠소?'],
      ['old', '한 번 전쟁을 끝낸 사람들이잖나. 한 번 더 해 줄 거라고… 나는 그렇게 믿고 싶네.'],
      ['cap', '처음엔 이걸 가지려고 내려왔는데 말이야… 다들, 내 옆에 꼭 붙어 있어라.'],
      ['', '두 자루를 뽑았다. 여기저기서 숨소리가 바뀌더니, 병사들이 하나둘 몸을 일으킨다.', '', true],
      ['mem', '어, 일어나요! 다들 일어나고 있어요!'],
      ['cap', '두 수장은? 어떻게 됐지?'],
      ['mem', '아직이요… 원래 좀 늦게 깨는 걸까요?'],
      ['old', '…….'],
      ['mem', '어르신? 왜 그러세요?'],
      ['old', '이상하군… 숨은 쉬는데, 소리가 안 나.'],
      ['cap', '소리? 무슨 소리 말이오?'],
      ['old', '심장 소리 말일세. …비어 있어. 두 사람 다.'],
      ['mem', '심장이요…? 심장이 왜 비어 있어요?'],
      ['old', '나도 모르겠네… 봉인될 때는 분명히 뛰고 있었을 텐데.'],
      ['mem', '그럼 누가 가져갔다는 거잖아요. 근데 여기까지 내려온 사람이 우리 말고 또…'],
      ['', '아무도 입을 열지 않는다.'],
      ['mem', '…우리 말고, 또 있어요?'],
      ['cap', '대장장이… 아까부터 왜 아무 말이 없나?', '', true],
      ['smith', '…레이드에서 가져온 재료 말이다. 그거, 이름이 뭐였지?'],
      ['mem', '어… 봉인의 사슬이랑, 감긴 하늘 눈이랑… 수장의…'],
      ['mem', '…….'],
      ['cap', '왜 그래? 끝까지 말해 봐라.'],
      ['mem', '수장의… 심장 조각이요.'],
      ['smith', '나는 그냥 붙인 이름인 줄 알았다… 화로에 넣을 때마다 따뜻하길래, 좋은 쇠인가 보다 했지.'],
      ['smith', '그걸… 내가 두드렸다. 너희 무기에 넣으려고.', '', false, 1],
      ['smith', '그거… 지금도 우리 창고에 있다. 아직도 따뜻할 거다.', '', false, 0],
      ['mem', '도, 돌려주면 되잖아요! 지금이라도 돌려주면 깨어나는 거죠? …그렇죠?'],
      ['old', '그건…'],
      ['', '땅 밑에서 나팔 소리가 울린다. 잠시 뒤, 반대쪽에서도 나팔 소리가 들려온다.'],
      ['cap', '늦은 것 같군… 다들 내 뒤로 와! 한 명도 떨어지지 마라!'],
      ['ark', '수장께서 일어나지 않으신다. …누가 그분의 심장을 가져갔지?'],
      ['bar', '하! 드디어 그 문이 열렸나 했더니, 반겨 주는 게 고작 도둑이라고?']]],
  });

  YD.part2 = { ORDER, FOES, SKILLS, ENC, ASIDE, NAIL, POWER, power: (i) => POWER[i], tier, bonus, open, place, done, goal, lay, arrive, home, scene, finish, made };
})(typeof window === 'undefined' ? globalThis : window);
