// 내용 묶음 2: 직업 5개와 기술, 적 9종, 탐험지 4곳, 사람마다 다르게 태어나는 규칙. 형식은 data.js와 같습니다.
(function (root) {
  const D = root.YD.data;

  /* 기술에 새로 쓰는 필드
     hits: 연달아 때리는 횟수 / selfMove: 쓴 뒤 자신이 움직이는 칸(앞 −, 뒤 +) / riposte: 반격 자세(턴)
     loot: 맞히면 챙기는 은화 / selfStress: 쓴 사람의 스트레스 */
  Object.assign(D.SKILLS, {
    // 나이트
    cleave: { name: '대검 베기', from: [1, 2], side: 'foe', ranks: [1, 2], mod: 0.1, acc: 88, crit: 5, desc: '크게 벤다.' },
    charge: { name: '돌격', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3], mod: 0.15, acc: 88, crit: 6, selfMove: -1, desc: '한 열 앞으로 나가며 찌른다.' },
    riposte: { name: '반격 자세', from: [1, 2], side: 'self', ranks: [1, 2, 3, 4], riposte: 2, mark: 2, buff: [['prot', 0.1, 2]], desc: '2턴간 적의 공격을 끌어온다. 방어 +10%. 한 번 반격.' },
    oath: { name: '맹세', from: [1, 2, 3], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, stress: -3, buff: [['prot', 0.1, 2]], uses: 2, desc: '2턴간 모두 방어 +10%. 스트레스 −3.' },
    pommel: { name: '칼자루 치기', from: [1, 2], side: 'foe', ranks: [1, 2], mod: -0.55, acc: 92, crit: 0, stun: 110, desc: '기절.' },
    sunder: { name: '갑옷 부수기', from: [1, 2], side: 'foe', ranks: [1, 2], mod: -0.2, acc: 92, crit: 3, debuff: [['prot', -0.25, 3]], desc: '3턴간 적 방어 −25%.' },
    // 도적
    stab: { name: '급소 찌르기', from: [1, 2, 3], side: 'foe', ranks: [1, 2], mod: 0, acc: 92, crit: 14, desc: '치명타가 잘 터진다.' },
    knife: { name: '단검 던지기', from: [2, 3, 4], side: 'foe', ranks: [2, 3, 4], mod: -0.15, acc: 92, crit: 8, desc: '뒤쪽 적을 맞힌다.' },
    venom: { name: '독 바른 날', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.55, acc: 95, crit: 2, blight: [3, 3, 115], desc: '부식. 방어를 무시하고 쌓인다.' },
    vanish: { name: '그림자 숨기', from: [1, 2, 3], side: 'self', ranks: [1, 2, 3, 4], selfMove: 1, buff: [['dodge', 18, 2], ['crit', 15, 2]], desc: '한 열 뒤로 물러난다. 2턴간 회피 +18, 치명타 +15.' },
    backstab: { name: '뒤통수 치기', from: [3, 4], side: 'foe', ranks: [2, 3, 4], mod: 0.35, acc: 90, crit: 12, selfMove: -2, desc: '두 열 앞으로 나가 세게 찌른다.' },
    pilfer: { name: '소매치기', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.35, acc: 95, crit: 5, loot: 5, uses: 2, desc: '맞히면 은화 +5.' },
    // 격투가
    combo: { name: '연타', from: [1, 2], side: 'foe', ranks: [1, 2], mod: -0.45, acc: 90, crit: 4, hits: 2, desc: '두 번 때린다. 치명타도 따로 터진다.' },
    upper: { name: '올려치기', from: [1, 2], side: 'foe', ranks: [1], mod: 0.35, acc: 85, crit: 8, desc: '맨 앞의 적을 세게 올려친다.' },
    toss: { name: '메치기', from: [1, 2], side: 'foe', ranks: [1, 2], mod: -0.25, acc: 90, crit: 3, push: 2, move: 115, desc: '두 열 뒤로 내던진다.' },
    breathe: { name: '숨 고르기', from: [1, 2, 3, 4], side: 'self', ranks: [1, 2, 3, 4], heal: [5, 8], stress: -6, uses: 2, desc: '내 체력 회복. 스트레스 −6.' },
    whirl: { name: '돌려차기', from: [1, 2], side: 'foe', ranks: [1, 2], aoe: true, mod: -0.45, acc: 88, crit: 2, stun: 70, desc: '앞의 두 열을 찬다. 가끔 기절.' },
    taunt: { name: '덤벼!', from: [1, 2, 3], side: 'self', ranks: [1, 2, 3, 4], mark: 2, buff: [['dodge', 12, 2], ['dmg', 0.2, 2]], desc: '2턴간 적의 공격을 끌어온다. 회피 +12, 피해 +20%.' },
    // 사제
    mend: { name: '치유의 기도', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], heal: [5, 9], desc: '한 명 체력 회복. 사경에서 살린다.' },
    hymn: { name: '찬송', from: [3, 4], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, stress: -7, uses: 2, desc: '모두 스트레스 −7.' },
    smite: { name: '촛불 내리침', from: [1, 2, 3, 4], side: 'foe', ranks: [1, 2, 3], mod: 0, acc: 90, crit: 5, desc: '불붙은 지팡이로 친다.' },
    absolve: { name: '고해', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], notSelf: true, stress: -20, selfStress: 5, uses: 2, desc: '동료 스트레스 −20. 내 스트레스 +5.' },
    ward: { name: '성역', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, buff: [['prot', 0.12, 2], ['dodge', 5, 2]], uses: 1, desc: '2턴간 모두 방어 +12%, 회피 +5.' },
    brand: { name: '낙인', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.5, acc: 98, crit: 0, mark: 3, debuff: [['dmg', -0.15, 3]], desc: '표식. 3턴간 적 피해 −15%.' },
    // 궁수
    shot: { name: '조준 사격', from: [3, 4], side: 'foe', ranks: [2, 3, 4], mod: 0.15, acc: 94, crit: 9, desc: '뒤쪽 세 열 중 하나를 정확히 맞힌다.' },
    volley: { name: '화살비', from: [3, 4], side: 'foe', ranks: [1, 2, 3, 4], aoe: true, mod: -0.6, acc: 85, crit: 2, uses: 3, desc: '모든 적을 맞힌다.' },
    pin: { name: '발 묶기', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.4, acc: 95, crit: 2, debuff: [['speed', -4, 3], ['dodge', -12, 3]], desc: '3턴간 적 속도 −4, 회피 −12.' },
    aim: { name: '표적 찍기', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.45, acc: 98, crit: 0, mark: 3, desc: '표식.' },
    skirmish: { name: '물러서며 쏘기', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.1, acc: 92, crit: 5, selfMove: 1, desc: '쏘고 한 열 뒤로 물러난다.' },
    finisher: { name: '마무리 화살', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.1, acc: 92, crit: 7, vsMark: 1.6, desc: '표식이 있는 적에게 피해 +60%.' },
    falcon: { name: '매의 눈', from: [1, 2, 3, 4], side: 'self', ranks: [1, 2, 3, 4], buff: [['acc', 10, 2], ['crit', 12, 2]], desc: '2턴간 명중 +10, 치명타 +12.' },
    cover: { name: '엄호 사격', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.35, acc: 94, crit: 3, debuff: [['dmg', -0.2, 2]], desc: '2턴간 적 피해 −20%.' },
    // 처음 다섯 직업이 더 배울 수 있는 기술
    brace: { name: '빗장 잠그기', from: [1, 2, 3], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, buff: [['prot', 0.12, 2]], uses: 1, desc: '2턴간 모두 방어 +12%.' },
    slam: { name: '문짝 덮치기', from: [1], side: 'foe', ranks: [1], mod: 0.35, acc: 82, crit: 4, desc: '맨 앞의 적을 덮친다.' },
    gut: { name: '깊은 상처', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.65, acc: 92, crit: 2, bleed: [4, 3, 110], desc: '깊은 출혈.' },
    anchor: { name: '닻 던지기', from: [2, 3, 4], side: 'foe', ranks: [2, 3, 4], mod: -0.2, acc: 90, crit: 4, debuff: [['speed', -3, 2]], desc: '뒤쪽 적을 맞힌다. 속도 −3.' },
    beacon: { name: '등불 신호', from: [2, 3, 4], side: 'self', ranks: [1, 2, 3, 4], light: 10, stress: -5, uses: 1, desc: '등불 +10. 내 스트레스 −5.' },
    scorch: { name: '태워 버리기', from: [2, 3, 4], side: 'foe', ranks: [1, 2], aoe: true, mod: -0.3, acc: 90, crit: 3, light: -6, desc: '등불 −6. 앞의 두 열을 불태운다.' },
    patch: { name: '덧꿰매기', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], heal: [2, 4], buff: [['prot', 0.15, 3]], desc: '체력 조금 회복. 3턴간 방어 +15%.' },
    snip: { name: '실 끊기', from: [1, 2, 3], side: 'foe', ranks: [1, 2], mod: -0.35, acc: 94, crit: 4, bleed: [2, 3, 110], debuff: [['dmg', -0.15, 2]], desc: '출혈. 2턴간 적 피해 −15%.' },
    hum: { name: '낮은 콧노래', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, stress: -5, uses: 2, desc: '모두 스트레스 −5.' },
    shatter: { name: '유리 깨기', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3, 4], mod: 0, acc: 92, crit: 5, debuff: [['prot', -0.15, 2]], desc: '2턴간 적 방어 −15%.' },
  });

  Object.assign(D.HEROES, {
    knight: { name: '로제트', blow: 'slash', role: '나이트', tip: '앞에 서서 베고, 맞으면 되받아친다. 튼튼하고 우직하다.', hp: 31, dmg: [6, 11], speed: 3, dodge: 4, prot: 0.12, crit: 5, res: { stun: 40, bleed: 30, blight: 30, move: 50 } },
    rogue: { name: '핀', blow: 'slash', role: '도적', tip: '치명타가 잘 터지는 칼잡이. 함정을 잘 알아채고, 푸는 솜씨도 확실하다.', hp: 22, dmg: [4, 9], speed: 8, dodge: 15, prot: 0, crit: 7, res: { stun: 25, bleed: 25, blight: 40, move: 30 } },
    brawler: { name: '단야', blow: 'blunt', role: '격투가', tip: '맨주먹으로 연달아 때리고 집어 던진다. 제 몸은 제가 추스른다.', hp: 30, dmg: [5, 10], speed: 6, dodge: 9, prot: 0, crit: 6, res: { stun: 45, bleed: 30, blight: 25, move: 45 } },
    priest: { name: '아네사', blow: 'fire', role: '사제', tip: '몸도 마음도 함께 돌본다. 동료의 스트레스를 많이 줄여 준다.', hp: 24, dmg: [4, 7], speed: 4, dodge: 8, prot: 0, crit: 3, res: { stun: 30, bleed: 30, blight: 35, move: 30 } },
    archer: { name: '실비', blow: 'slash', role: '궁수', tip: '뒤에 서서 적의 뒤쪽을 노린다. 표식을 찍어 놓고 마무리한다.', hp: 22, dmg: [5, 9], speed: 6, dodge: 12, prot: 0, crit: 6, res: { stun: 25, bleed: 30, blight: 30, move: 30 } },
  });
  // pool: 그 직업이 배울 수 있는 기술 여섯. 앞의 넷이 기본. core: 누구나 갖고 시작하는 공격 기술
  const POOL = {
    gate: ['latch', 'bash', 'door', 'knock', 'brace', 'slam'], hook: ['slash', 'reap', 'hook', 'sweep', 'gut', 'anchor'], lamp: ['wick', 'shine', 'flare', 'ember', 'beacon', 'scorch'],
    sew: ['suture', 'incense', 'acid', 'jab', 'patch', 'snip'], tuner: ['resonate', 'tempo', 'rekindle', 'discord', 'hum', 'shatter'],
    knight: ['cleave', 'charge', 'riposte', 'pommel', 'oath', 'sunder'], rogue: ['stab', 'knife', 'venom', 'vanish', 'backstab', 'pilfer'], brawler: ['combo', 'upper', 'toss', 'breathe', 'whirl', 'taunt'],
    priest: ['mend', 'smite', 'absolve', 'hymn', 'ward', 'brand'], archer: ['shot', 'aim', 'finisher', 'pin', 'volley', 'skirmish'],
  };
  const CORE = { gate: ['latch'], hook: ['slash'], lamp: ['wick'], sew: ['suture', 'jab'], tuner: ['resonate'], knight: ['cleave'], rogue: ['stab'], brawler: ['combo'], priest: ['mend', 'smite'], archer: ['shot'] };
  for (const k in POOL) Object.assign(D.HEROES[k], { pool: POOL[k], core: CORE[k], skills: POOL[k].slice(0, 4) });
  Object.assign(D.RANK, { knight: 1.2, brawler: 1.5, rogue: 2.2, archer: 3.2, priest: 3.8 });

  // ---------- 적 ----------
  Object.assign(D.FOE_SKILLS, {
    pickaxe: { name: '곡괭이질', from: [1, 2], ranks: [1, 2], acc: 86, crit: 6, dmg: [5, 8], w: 3 },
    saltdust: { name: '소금 가루', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], acc: 90, dmg: [1, 3], stress: 6, debuff: [['acc', -8, 2]], w: 1.4 },
    prick: { name: '결정 찌르기', from: [1, 2, 3, 4], ranks: [1, 2, 3], pick: 'weak', acc: 90, crit: 6, dmg: [2, 5], bleed: [2, 3, 95], w: 2 },
    web: { name: '굳는 실', from: [2, 3, 4], ranks: [2, 3, 4], acc: 92, dmg: [1, 2], debuff: [['speed', -4, 2], ['dodge', -8, 2]], w: 1.5 },
    pollen: { name: '유리 꽃가루', from: [2, 3, 4], ranks: [2, 3, 4], acc: 88, dmg: [1, 3], stress: 4, blight: [2, 3, 90], w: 2 },
    nectar: { name: '끈끈한 꿀', from: [2, 3, 4], ranks: [], pick: 'none', healAll: 4, w: 1.2 },
    snap: { name: '꽃잎 물기', from: [1, 2], ranks: [1, 2], acc: 86, crit: 5, dmg: [5, 8], w: 3 },
    hush: { name: '입 다문 눈빛', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'stressed', acc: 92, dmg: [1, 2], stress: 13, w: 2.4 },
    mute: { name: '소리 없는 종', from: [2, 3, 4], ranks: [1, 2, 3, 4], acc: 90, dmg: [1, 3], stress: 5, debuff: [['dmg', -0.2, 2]], w: 1.4 },
    oar: { name: '부러진 노', from: [1, 2], ranks: [1, 2], acc: 85, crit: 5, dmg: [5, 9], push: 1, move: 85, w: 3 },
    bilge: { name: '뱃물 토하기', from: [1, 2, 3, 4], ranks: [1, 2, 3], acc: 85, dmg: [2, 3], stress: 7, blight: [1, 3, 85], w: 1.4 },
    bucket: { name: '광차 휘두르기', from: [1, 2, 3, 4], ranks: [1, 2], pick: 'all', acc: 84, dmg: [4, 6], push: 1, move: 70, w: 3 },
    rollcall: { name: '번호 부르기', from: [1, 2, 3, 4], ranks: [], pick: 'none', protAll: 0.15, charge: 'cavein', breakAt: 14, w: 2.2 },
    cavein: { name: '갱도 무너뜨리기', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 90, dmg: [5, 8], stress: 8, w: 0 },
    shears: { name: '녹슨 가위', from: [1, 2, 3, 4], ranks: [1, 2, 3], acc: 87, crit: 5, dmg: [5, 8], bleed: [3, 3, 100], w: 3 },
    sow: { name: '거름 주기', from: [1, 2, 3, 4], ranks: [], pick: 'none', healAll: 6, charge: 'prune', breakAt: 13, w: 2 },
    prune: { name: '가지치기', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'weak', acc: 95, crit: 10, dmg: [11, 15], w: 0 },
    baton: { name: '뼈 지휘봉', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'stressed', acc: 92, dmg: [3, 5], stress: 13, w: 3 },
    crescendo: { name: '숨죽인 박자', from: [1, 2, 3, 4], ranks: [], pick: 'none', light: -5, charge: 'fortissimo', breakAt: 12, w: 2 },
    fortissimo: { name: '들리지 않는 합창', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 95, dmg: [2, 4], stress: 15, w: 0 },
    anchorhit: { name: '닻 내려치기', from: [1, 2, 3, 4], ranks: [1, 2], acc: 84, crit: 6, dmg: [7, 11], stun: 80, w: 3 },
    haul: { name: '밧줄 끌기', from: [1, 2, 3, 4], ranks: [3, 4], acc: 90, dmg: [3, 5], push: -2, move: 110, w: 1.6 },
    ebb: { name: '물 빠지는 소리', from: [1, 2, 3, 4], ranks: [], pick: 'none', charge: 'surge', breakAt: 15, w: 2 },
    surge: { name: '배를 삼킨 파도', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 92, dmg: [5, 8], stress: 7, w: 0 },
  });
  const foe = (name, blow, hp, speed, dodge, prot, skills, stun, bleed, blight, move, tip, big) => ({ name, blow, hp, speed, dodge, prot, skills, res: { stun, bleed, blight, move }, tip, big: !!big });
  Object.assign(D.FOES, {
    miner: foe('소금 광부', 'blunt', 20, 3, 3, 0.15, ['pickaxe', 'saltdust'], 35, 55, 20, 35, '전열에서 곡괭이를 휘두른다. 바싹 말라서 출혈은 잘 안 듣고, 부식에 약하다.'),
    spider: foe('결정 거미', 'slash', 13, 8, 15, 0, ['prick', 'web'], 25, 45, 30, 15, '약한 동료를 골라 찌른다. 몸이 가벼워서 잘 밀리고 잘 끌려온다.'),
    bloom: foe('유리꽃', 'slash', 19, 2, 0, 0, ['pollen', 'nectar', 'snap'], 20, 15, 60, 25, '뒤에서 제 무리를 치료한다. 앞으로 끌어내면 물기만 한다. 출혈에 약하고 부식에 강하다.'),
    novice: foe('침묵 수도자', 'blunt', 16, 5, 7, 0, ['hush', 'mute'], 25, 25, 30, 30, '지친 동료를 노려봐 스트레스를 크게 올린다. 먼저 쓰러뜨리는 게 좋다.'),
    sailor: foe('젖은 선원', 'blunt', 24, 3, 2, 0.05, ['oar', 'bilge'], 35, 25, 55, 45, '노로 때려 우리 대열을 민다. 물에 불어서 부식에 강하고 출혈에 약하다.'),
    foreman: foe('갱도장', 'blunt', 70, 3, 2, 0.15, ['bucket', 'rollcall'], 70, 55, 30, 90, '번호를 부르면 다음 차례에 굴을 무너뜨려 모두를 때린다. 그 전에 피해 14를 주거나 기절시켜라.', true),
    gardener: foe('온실지기', 'slash', 64, 5, 6, 0.05, ['shears', 'sow'], 60, 30, 55, 70, '거름을 주면 다음 차례에 가장 약한 동료를 가위로 자른다. 피해 13을 주거나, 기절시키거나, 자리를 옮겨서 끊어라.', true),
    conductor: foe('무언 지휘자', 'slash', 60, 6, 9, 0, ['baton', 'crescendo'], 60, 35, 35, 60, '스트레스로 무너뜨린다. 숨을 죽이면 다음 차례가 합창이다. 피해 12를 주거나, 기절시키거나, 자리를 옮겨서 끊어라.', true),
    captain: foe('가라앉은 선장', 'blunt', 78, 3, 2, 0.15, ['anchorhit', 'haul', 'ebb'], 70, 40, 50, 90, '닻으로 기절시키고 후열을 끌어낸다. 물이 빠지면 다음은 파도다. 그 전에 피해 15를 줘서 끊어라.', true),
  });
  const enc = (name, silver, foes, extra) => Object.assign({ name, silver, foes }, extra);
  const elite = { relics: true, picks: 2 };
  Object.assign(D.ENCOUNTERS, {
    dig: enc('쉬지 않는 곡괭이', 14, ['miner', 'spider']), nest: enc('반짝이는 둥지', 14, ['spider', 'spider', 'wax']),
    shift: enc('소금 교대조', 24, ['miner', 'miner', 'spider']), cart: enc('광차를 미는 무리', 26, ['miner', 'hound', 'spider', 'moth']), vein: enc('굳은 광맥', 26, ['shell', 'miner', 'spider']),
    overseer: enc('밤을 새운 채굴단', 40, ['miner', 'shell', 'spider', 'bell'], elite), foreman: enc('번호를 부르는 자', 48, ['miner', 'foreman', 'spider'], elite),
    sprout: enc('깨진 화분', 14, ['bloom', 'wax']), thorn: enc('가시덩굴 사이', 16, ['hound', 'bloom']),
    bed: enc('유리 꽃밭', 26, ['wax', 'bloom', 'bloom']), prowl: enc('꿀 냄새를 맡은 것들', 28, ['hound', 'spider', 'bloom', 'moth']), hedge: enc('움직이는 울타리', 28, ['weight', 'bloom', 'scale']),
    orchard: enc('열매를 지키는 무리', 42, ['shell', 'hound', 'bloom', 'bloom'], elite), gardener: enc('온실의 주인', 52, ['bloom', 'gardener', 'bloom'], elite),
    whisper: enc('기둥 뒤의 두 사람', 16, ['novice', 'novice']), alms: enc('동냥하는 손', 16, ['wax', 'novice']),
    vesper: enc('저녁 기도', 30, ['wax', 'novice', 'novice']), choirloft: enc('성가대석', 32, ['shell', 'novice', 'bell', 'moth']), penance: enc('줄지은 참회', 32, ['wax', 'inspector', 'novice', 'novice']),
    vigilkeep: enc('밤샘 미사', 46, ['shell', 'inspector', 'novice', 'bell'], elite), conductor: enc('입 없는 합창', 60, ['novice', 'conductor', 'novice'], elite),
    bilgeway: enc('물 찬 선창', 16, ['sailor', 'scale']), rats: enc('갑판 아래', 16, ['sailor', 'moth']),
    crew: enc('남은 선원들', 32, ['sailor', 'sailor', 'scale']), mutiny: enc('끝나지 않은 반란', 34, ['sailor', 'hound', 'inspector', 'moth']), cargo: enc('묶인 화물', 34, ['weight', 'sailor', 'spider', 'scale']),
    watch: enc('마지막 당직', 48, ['sailor', 'shell', 'scale', 'bell'], elite), captain: enc('배와 함께 남은 자', 64, ['sailor', 'captain', 'scale'], elite),
  });

  // ---------- 탐험지 ----------
  // 여러 탐험지가 함께 쓰는 지도 모양. 입구에서 목표까지 어느 길로 가도 전투 셋 이상을 지난다
  const MAPS = {
    fork: { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 event', 'D 3 0 battle', 'E 4 0 rest', 'F 2 1 elite', 'H 3 1 event', 'I 4 1 battle', 'J 2 2 event', 'K 3 2 battle', 'G 5 1 goal'], halls: 'S-A A-B B-C C-D D-E E-I A-F F-H H-I F-J J-K K-H I-G' },
    waist: { rooms: ['S 0 1 start', 'A 1 1 event', 'B 1 0 battle', 'C 2 0 event', 'D 1 2 event', 'E 2 2 battle', 'F 3 0 battle', 'H 3 2 empty', 'I 3 1 rest', 'J 4 1 elite', 'K 4 0 event', 'L 5 0 event', 'M 5 1 battle', 'G 6 1 goal'], halls: 'S-A A-B A-D B-C D-E C-F E-H F-I H-I I-J J-M F-K K-L L-M M-G' },
    stair: { rooms: ['S 0 0 start', 'A 1 0 battle', 'B 2 0 event', 'C 1 1 event', 'D 2 1 battle', 'E 1 2 event', 'F 2 2 event', 'H 3 1 rest', 'I 3 2 battle', 'J 4 1 battle', 'K 4 2 event', 'L 5 1 empty', 'M 5 2 elite', 'G 5 0 goal'], halls: 'S-A A-B A-C B-D C-D C-E E-F F-I D-H H-I H-J I-K J-L K-M M-L L-G' },
    ring: { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 battle', 'D 3 0 rest', 'E 4 0 event', 'F 1 2 event', 'H 2 2 battle', 'I 3 2 event', 'J 4 2 elite', 'K 4 1 battle', 'G 5 1 goal'], halls: 'S-A A-B B-C C-D D-E E-K A-F F-H H-I I-J J-K K-G' },
  };
  const EX = D.EXPEDITIONS;
  const place = (name, depth, power, bonus, need, info, goal, desc, hall, pools, maps) => ({ name, depth, power, bonus, need, info, goal, desc, hall, pools, maps });
  const salt = place('소금 갱도', '얕은 층', 1.25, 60, 'shallow', '밧줄로 세 층 · 쉼터 · 강적 · 중간 보스', '「갱도장」을 쓰러뜨린다', '소금을 캐던 사람들이 아직도 퇴근을 못 했다. 이름을 부르면 모른 척하고, 번호로 불러야 대답한다.',
    { battle: 12, event: 12, trap: 14 }, { battle: ['shift', 'cart', 'vein', 'pack'], elite: ['overseer'], goal: ['foreman'], hallBattle: ['dig', 'nest'], event: [] }, [MAPS.ring, MAPS.fork, MAPS.stair]);
  const garden = place('유리 온실', '기계 층', 1.52, 85, ['salt', 'archive'], '밧줄로 세 층 · 쉼터 · 강적 · 중간 보스', '「온실지기」를 쓰러뜨린다', '햇빛 대신 등불을 먹고 자란 꽃들이 있다. 물 주는 사람은 안 보이는데 흙은 늘 젖어 있다.',
    { battle: 12, event: 14, trap: 12 }, { battle: ['bed', 'prowl', 'hedge', 'brood'], elite: ['orchard'], goal: ['gardener'], hallBattle: ['sprout', 'thorn'], event: [] }, [MAPS.waist, MAPS.stair, MAPS.fork]);
  const chapel = place('종 없는 예배당', '깊은 층', 1.68, 100, ['pump', 'garden'], '밧줄로 세 층 · 쉼터 · 강적 · 중간 보스', '「무언 지휘자」를 쓰러뜨린다', '노래는 끝났는데 아무도 앉지 않는다. 여기서는 숨도 줄을 맞춰 쉰다.',
    { battle: 11, event: 15, trap: 13 }, { battle: ['vesper', 'choirloft', 'penance', 'mourners'], elite: ['vigilkeep'], goal: ['conductor'], hallBattle: ['whisper', 'alms'], event: [] }, [MAPS.ring, MAPS.waist, MAPS.stair]);
  const ship = place('난파선 묘지', '깊은 층', 1.45, 105, ['pump', 'garden'], '밧줄로 세 층 · 쉼터 · 강적 · 중간 보스', '「가라앉은 선장」을 쓰러뜨린다', '칠천 년 전 하늘에서 떨어진 배와 어제 가라앉은 배가 한데 쌓여 있다. 갑판의 발자국은 모두 안쪽으로 나 있다.',
    { battle: 13, event: 12, trap: 13 }, { battle: ['crew', 'mutiny', 'cargo', 'nightshift'], elite: ['watch'], goal: ['captain'], hallBattle: ['bilgeway', 'rats'], event: [] }, [MAPS.fork, MAPS.stair, MAPS.waist]);
  D.EXPEDITIONS = { shallow: EX.shallow, salt, archive: EX.archive, garden, pump: EX.pump, chapel, ship, deep: EX.deep };
  EX.deep.need = ['chapel', 'ship'];
  EX.archive.power = 1.2; EX.pump.power = 1.5; EX.deep.power = 1.75; // 봇으로 재어 맞춘 값 (tests/test.js campaign)
  for (const [k, n] of [['shallow', 8], ['archive', 12], ['pump', 12], ['deep', 10]]) EX[k].hall.trap = n;

  // ---------- 유물 ----------
  Object.assign(D.RELICS, {
    die: { name: '납 주사위', desc: '모두의 치명타 +5', mod: { crit: 5 } },
    chime: { name: '금 간 방울', desc: '받는 스트레스 −30%, 회피 −4', mod: { stressTaken: -0.3, dodge: -4 } },
    feather: { name: '검은 깃털', desc: '모두의 회피 +8', mod: { dodge: 8 } },
    comb: { name: '뼈 빗', desc: '모두의 피해 +22%, 받는 스트레스 +10%', mod: { dmg: 0.22, stressTaken: 0.1 } },
  });

  // ---------- 마을 ----------
  Object.assign(D.TOWN, { nights: 12, recruits: 3, learn: 24, retrait: 30, drink: 8, feast: 32, betMax: 3, taleChance: 55 });
  D.TOWN.names.push('세라', '밀로', '에이다', '브리타', '코넬', '프리다', '이졸데', '마르타', '헬가', '노라', '요안', '피아', '릴리트', '베아트', '잉그리드', '카밀라');
  D.TOWN.buildings.board.up = '찾아오는 떠돌이 +1, 1단계 무기를 들고 온다';
  Object.assign(D.TOWN.buildings, {
    tavern: { name: '선술집', desc: '비린내 나는 술집. 한잔하면서 주사위도 굴리고, 소문과 의뢰도 듣는다.', cost: 45, up: '술값 절반, 의뢰 하나 더' },
    yard: { name: '허수아비 마당', desc: '짚으로 만든 적은 아무리 때려도 군소리가 없다. 기술을 배우고, 들고 갈 넷을 고른다.', cost: 55, up: '배우는 값 절반' },
  });
  // 의뢰: 하나를 맡고 탐험에서 이루면 삯을 받는다. count(run) ≥ n 이면 완수
  D.JOBS = {
    trap: { name: '덫 치우기', text: '탐험 한 번에 함정 2개를 푼다', n: 2, pay: 30, count: (run) => run.stats.traps },
    kill: { name: '머릿수 세기', text: '탐험 한 번에 적 12마리를 쓰러뜨린다', n: 12, pay: 32, count: (run) => run.stats.kills },
    crit: { name: '구경거리', text: '탐험 한 번에 치명타를 6번 터뜨린다', n: 6, pay: 28, count: (run) => run.stats.crits },
    elite: { name: '이름난 놈', text: '강적을 쓰러뜨리고 돌아온다', n: 1, pay: 34, count: (run) => run.stats.elites },
    clean: { name: '온전히 돌아오기', text: '한 명도 잃지 않고 던전을 돌파한다', n: 1, pay: 30, count: (run) => +(run.end !== 'retreat' && run.end !== 'lose' && !run.fallen.length) },
    dark: { name: '불 아끼기', text: '등불 40 이하로 던전을 돌파한다', n: 1, pay: 28, count: (run) => +(run.end !== 'retreat' && run.end !== 'lose' && run.light <= 40) },
    look: { name: '지도 채우기', text: '탐험 한 번에 사건 5가지를 겪는다', n: 5, pay: 28, count: (run) => run.stats.events },
  };
})(typeof window !== 'undefined' ? window : globalThis);
