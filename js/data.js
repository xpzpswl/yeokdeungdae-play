// 콘텐츠 정의: 수치·문장은 여기만 고치면 됩니다. 규칙은 battle.js / run.js 참고.
(function (root) {
  const YD = (root.YD = root.YD || {});

  // 게임 전체 규칙 상수
  const RULES = {
    startLight: 80,
    lightPerUnit: 0.1, // 이동 거리 1당 등불 소모
    dark: 26, // 미만이면 어둠: 걸을 때도 스트레스를 받는다
    foeDamage: 1.12, // 난이도: 적 피해 배율
    foeStress: 1.2, // 난이도: 적이 주는 스트레스 배율
    hitStress: 2, bigHit: 0.2, bigStress: 5, // 적에게 맞으면 오르는 스트레스. 한 번에 체력의 bigHit 이상을 잃으면 bigStress
    breakStress: 100, // 넘으면 붕괴 또는 각성
    maxStress: 200, // 닿으면 심장마비
    virtueChance: 25, // 각성 확률(%)
    crackActs: 33, // 붕괴한 사람이 차례마다 제멋대로 굴 확률(%)
    deathResist: [67, 50, 33], // 사경에서 버티는 힘의 바탕: 한 전투에서 첫 번째, 두 번째, 세 번째부터의 사경. 장비와 단장 덕은 여기에 더한다
    doorNeed: [6, 7, 9], // 사경의 주사위 2개: 합이 이만큼은 나와야 버틴다. 위의 힘이 바탕보다 10 높을 때마다 주사위에 +1, 낮으면 −1
    doorMod: { dmg: -0.25, acc: -10, speed: -2 }, // 사경에 든 동안
    corpseRounds: 3, // 시체가 남는 라운드. 셋: 길만 막는다, 둘: 악취, 하나: 부풀었다, 그다음: 터진다
    rot: { reach: 2, stress: 3, max: 6, hero: [120, 2, 3], foe: [140, 3, 3] }, // 악취와 부식이 닿는 아군의 앞 열 수, 악취 스트레스와 한 라운드의 한도, 터질 때의 부식 [확률, 피해, 차례]
    fleeChance: 70, // 퇴각 성공 확률(%)
    fatigueRound: 10, // 이 라운드부터 매 라운드 추가 스트레스 (무한 지연 방지)
    fatigueStress: 10,
    // 함께 움직이는 차례: 행동력 = 움직일 수 있는 사람 수 + powMore (적어도 powMin). 우리가 더 빠르면 +1 (powQuick 2 = 턴마다, 1 = 첫 턴만, 0 = 없음), 기습하면 첫 차례에 +powSneak
    // ward: 붉은 테두리의 강한 공격을 막아 내면 다음 턴 행동력 +pow(한 턴에 한 번), 그 적은 비틀거려 다음 한 대를 reel만큼 더 아프게 맞는다
    ward: { pow: 1, reel: 0.5 },
    fierce: 0.3, // 평균 최대 체력의 이만큼을 넘게 때리면 강한 공격(붉은 테두리)
    squad: true, powMore: 1, powMin: 2, powQuick: 2, powSneak: 2, taunt: 80, raidShare: 0.5, sneakStun: 0.5, // taunt: 도발이 노림수를 돌릴 확률(%), raidShare: 기습당했을 때 먼저 덤비는 적의 비율, sneakStun: 우리가 기습했을 때 기절한 채 시작하는 적의 비율
    passSilver: 10, // 전리품을 고르지 않을 때 받는 은화
    startItems: { oil: 2, bandage: 1, tea: 1 },
  };

  /* 등불 5단계. min 이상이면 해당 단계.
     foeAcc/foeDmg/foeCrit = 적 보정, crit = 아군 치명타, stress = 받는 스트레스 배율,
     ambush = 우리가 기습할 확률, ambushed = 기습당할 확률(%), scout = 방에 들어섰을 때 이웃을 미리 알아볼 확률(%) */
  const LIGHT = [
    { min: 76, id: 'radiant', tone: 'bright', name: '환함', foeAcc: -5, foeDmg: 0, foeCrit: 0, crit: 0, stress: 0.85, ambush: 25, ambushed: 3, scout: 60, info: '적 명중 −5 · 스트레스 −15%' },
    { min: 51, id: 'bright', tone: 'bright', name: '밝음', foeAcc: 0, foeDmg: 0, foeCrit: 0, crit: 0, stress: 1, ambush: 15, ambushed: 8, scout: 45, info: '보정 없음' },
    { min: 26, id: 'dim', tone: 'dim', name: '어둑함', foeAcc: 3, foeDmg: 0.1, foeCrit: 2, crit: 2, stress: 1.1, ambush: 10, ambushed: 14, scout: 30, info: '적 피해 +10% · 치명타 +2' },
    { min: 1, id: 'dark', tone: 'dark', name: '어둠', foeAcc: 6, foeDmg: 0.2, foeCrit: 4, crit: 5, stress: 1.25, ambush: 5, ambushed: 20, scout: 15, info: '적 피해 +20% · 치명타 +5 · 보상 +1' },
    { min: 0, id: 'black', tone: 'dark', name: '칠흑', foeAcc: 10, foeDmg: 0.3, foeCrit: 7, crit: 8, stress: 1.4, ambush: 0, ambushed: 28, scout: 0, info: '적 피해 +30% · 치명타 +8 · 보상 +1' },
  ];

  /* 기술 필드
     from: 사용 가능한 자신의 열 / side: foe|ally|self / ranks: 대상 열 / aoe: 대상 전부
     mod: 무기 피해 보정(−0.5 = 절반) / acc: 명중 / crit: 치명타 보정
     bleed, blight: [턴당 피해, 턴, 확률] / stun, push(뒤 +, 앞 −)+move: 확률(%) − 대상 저항
     mark: 표식 턴 / vsMark: 표식 대상 피해 배율 / buff·debuff: [능력치, 값, 턴] 목록
     heal, stress, light, cure, guard(턴), uses(전투당 횟수) */
  const SKILLS = {
    // 문지기
    latch: { name: '빗장 내려치기', from: [1, 2], side: 'foe', ranks: [1, 2], mod: 0, acc: 90, crit: 3,
      desc: '세게 내려친다.' },
    bash: { name: '문짝 밀치기', from: [1, 2], side: 'foe', ranks: [1, 2], mod: -0.5, acc: 90, stun: 110, push: 1, move: 100,
      desc: '기절. 한 열 뒤로 민다.' },
    door: { name: '문이 되다', from: [1, 2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], notSelf: true, guard: 2, selfBuff: [['prot', 0.15, 2]],
      desc: '2턴간 동료 보호, 방어 +15%.' },
    knock: { name: '문고리 울리기', from: [1, 2, 3], side: 'self', ranks: [1, 2, 3, 4], mark: 2, buff: [['prot', 0.25, 2], ['dodge', 5, 2]], stress: -4,
      desc: '2턴간 도발, 방어 +25%, 회피 +5.' },
    // 갈고리꾼
    slash: { name: '소금날', from: [1, 2, 3], side: 'foe', ranks: [1, 2], mod: -0.15, acc: 95, crit: 4, bleed: [2, 3, 120],
      desc: '출혈. 방어를 무시하고 쌓인다.' },
    reap: { name: '상처 찢기', from: [1, 2], side: 'foe', ranks: [1, 2, 3], mod: 0, acc: 90, crit: 6, vsMark: 1.6,
      desc: '표식이 있는 적에게 피해 +60%.' },
    hook: { name: '갈고리 당기기', from: [2, 3, 4], side: 'foe', ranks: [3, 4], mod: -0.35, acc: 95, push: -2, move: 125,
      desc: '뒤쪽 적을 두 열 앞으로 끌어온다.' },
    sweep: { name: '사슬 휩쓸기', from: [1, 2, 3], side: 'foe', ranks: [1, 2], aoe: true, mod: -0.4, acc: 85, crit: 0,
      desc: '앞의 두 열을 때린다.' },
    // 등지기
    wick: { name: '심지 태우기', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: 0.2, acc: 92, crit: 5, light: -5,
      desc: '등불 −5. 어느 열이든 맞힌다.' },
    shine: { name: '비추기', from: [1, 2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.6, acc: 100, mark: 3, debuff: [['dodge', -12, 3], ['prot', -0.15, 3]],
      desc: '표식. 3턴간 회피 −12, 방어 −15%.' },
    flare: { name: '눈부신 섬광', from: [2, 3, 4], side: 'foe', ranks: [3, 4], aoe: true, mod: -0.8, acc: 95, stun: 100, light: -8, uses: 3,
      desc: '등불 −8. 뒤쪽 두 열 기절.' },
    ember: { name: '잔불 나누기', from: [1, 2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], stress: -12,
      desc: '동료 스트레스 −12.' },
    // 봉합사
    suture: { name: '봉합', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], heal: [5, 8], cure: true,
      desc: '체력 회복. 출혈·부식 제거. 사경에서 살린다.' },
    incense: { name: '약향', from: [3, 4], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, heal: [2, 4],
      desc: '모두 체력 회복.' },
    acid: { name: '부식 바늘', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.8, acc: 95, blight: [3, 3, 115],
      desc: '부식. 방어를 무시하고 쌓인다.' },
    jab: { name: '바늘 찌르기', from: [1, 2, 3, 4], side: 'foe', ranks: [1, 2, 3], mod: 0, acc: 92, crit: 8,
      desc: '어느 자리에서든 쓴다.' },
    // 조율공
    resonate: { name: '울림쇠', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.1, acc: 95, crit: 4, debuff: [['speed', -3, 2]],
      desc: '2턴간 적 속도 −3.' },
    tempo: { name: '발맞춤', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, buff: [['acc', 8, 2], ['speed', 2, 2]], uses: 2,
      desc: '2턴간 모두 명중 +8, 속도 +2.' },
    rekindle: { name: '불씨 되감기', from: [2, 3, 4], side: 'self', ranks: [1, 2, 3, 4], light: 15, stress: 7, uses: 2,
      desc: '등불 +15. 내 스트레스 +7.' },
    discord: { name: '어긋난 박자', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.55, acc: 100, crit: 0, debuff: [['dmg', -0.25, 2], ['acc', -8, 2]], uses: 2,
      desc: '2턴간 적 피해 −25%, 명중 −8.' },
    // 공용
    move: { name: '자리 교체', from: [1, 2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], swap: true, common: true,
      desc: '옆 동료와 자리 교체.' },
    pass: { name: '넘기기', from: [1, 2, 3, 4], side: 'self', ranks: [1, 2, 3, 4], common: true,
      desc: '턴을 넘긴다.' },
  };
  const COMMON = ['move', 'pass'];

  // blow: 때릴 때 남는 자국 모양 (blunt·slash·fire, js/fx.js)
  // res: 저항(%) / dmg: 무기 피해 / prot: 방어(받는 피해 감소 비율)
  const HEROES = {
    gate: { name: '오르한', blow: 'blunt', role: '문지기', tip: '문짝을 방패 삼아 든 듬직한 문지기. 앞에 서서 적을 기절시키고, 동료가 맞을 매를 대신 맞는다.', hp: 34, dmg: [6, 11], speed: 2, dodge: 5, prot: 0.1, crit: 4, skills: ['latch', 'bash', 'door', 'knock'], res: { stun: 40, bleed: 35, blight: 35, move: 60 } },
    hook: { name: '베카', blow: 'slash', role: '갈고리꾼', tip: '능청맞은 부두 싸움꾼. 출혈과 표식으로 괴롭히고, 뒤에 숨은 적을 끌어낸다.', hp: 25, dmg: [5, 10], speed: 6, dodge: 12, prot: 0, crit: 6, skills: ['slash', 'reap', 'hook', 'sweep'], res: { stun: 30, bleed: 30, blight: 30, move: 40 } },
    lamp: { name: '이스마', blow: 'fire', role: '등지기', tip: '며칠째 한숨도 못 잔 등지기. 표식과 기절을 걸고, 등불을 태워 멀리서 때린다. 동료의 스트레스도 줄인다.', hp: 22, dmg: [4, 8], speed: 4, dodge: 10, prot: 0, crit: 5, skills: ['wick', 'shine', 'flare', 'ember'], res: { stun: 30, bleed: 30, blight: 40, move: 30 } },
    sew: { name: '노엘', blow: 'slash', role: '봉합사', tip: '겁은 많아도 물러서지는 않는 봉합사. 치료와 부식을 맡고, 사경에 빠진 동료를 살려 낸다.', hp: 23, dmg: [4, 8], speed: 5, dodge: 10, prot: 0, crit: 5, skills: ['suture', 'incense', 'acid', 'jab'], res: { stun: 25, bleed: 40, blight: 50, move: 30 } },
    tuner: { name: '미라엔', blow: 'blunt', role: '조율공', tip: '기계 소리만 듣고도 박자를 안다. 동료를 북돋고 적을 약하게 만들며, 꺼져 가는 등불을 되살린다.', hp: 24, dmg: [4, 7], speed: 6, dodge: 9, prot: 0.05, crit: 4, skills: ['resonate', 'tempo', 'rekindle', 'discord'], res: { stun: 35, bleed: 25, blight: 35, move: 40 } },
  };
  const PARTY = ['gate', 'hook', 'lamp', 'sew']; // 처음부터 함께하는 넷
  const RANK = { gate: 1, hook: 2, tuner: 2.5, lamp: 3, sew: 4 }; // 출발조에 넣을 때 서는 순서. 여기 있는 직업은 모두 부두에 찾아온다

  // 부두에서 맞은 동료의 버릇: 얻는 것과 잃는 것이 하나씩
  const TRAITS = {
    light: { name: '얕은 잠', desc: '속도 +2, 받는 스트레스 +10%', mod: { speed: 2, stressTaken: 0.1 } },
    thick: { name: '굳은살', desc: '방어 +6%, 회피 −4', mod: { prot: 0.06, dodge: -4 } },
    night: { name: '밤눈', desc: '명중 +6, 치명타 −2', mod: { acc: 6, crit: -2 } },
    rash: { name: '급한 손', desc: '피해 +8%, 명중 −4', mod: { dmg: 0.08, acc: -4 } },
    calm: { name: '느린 숨', desc: '받는 스트레스 −15%, 속도 −1', mod: { stressTaken: -0.15, speed: -1 } },
    lucky: { name: '동전 던지기', desc: '치명타 +4, 방어 −4%', mod: { crit: 4, prot: -0.04 } },
    wary: { name: '문가에 앉는 버릇', desc: '회피 +5, 피해 −5%', mod: { dodge: 5, dmg: -0.05 } },
  };

  /* 적 기술: dmg = 피해, w = 고를 확률 비중, pick = weak|stressed|all|none (없으면 무작위)
     charge = 다음 행동으로 이어지는 준비 동작 */
  const FOE_SKILLS = {
    punch: { name: '녹는 주먹', from: [1, 2], ranks: [1, 2], acc: 88, crit: 6, dmg: [4, 8], w: 3 },
    spew: { name: '밀랍 토하기', from: [1, 2, 3, 4], ranks: [1, 2, 3], acc: 85, dmg: [2, 4], stress: 9, blight: [1, 3, 80], w: 1 },
    dust: { name: '재 날갯짓', from: [2, 3, 4], ranks: [1, 2, 3, 4], pick: 'stressed', acc: 90, crit: 5, dmg: [1, 2], stress: 16, w: 3 },
    lick: { name: '불빛 핥기', from: [1, 2, 3, 4], ranks: [], pick: 'none', light: -8, w: 1.2 },
    bite: { name: '물어뜯기', from: [1, 2, 3], ranks: [1, 2, 3], pick: 'weak', acc: 88, crit: 8, dmg: [3, 6], bleed: [2, 3, 95], w: 3 },
    leap: { name: '뛰어들기', from: [4], ranks: [1, 2, 3, 4], acc: 85, dmg: [2, 5], selfMove: -2, w: 3 },
    raise: { name: '종 들어올리기', from: [2, 3, 4], ranks: [], pick: 'none', charge: 'toll', w: 3 },
    toll: { name: '무덤 종소리', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 95, dmg: [1, 2], stress: 14, w: 0 },
    cane: { name: '종채 휘두르기', from: [1, 2, 3, 4], ranks: [1, 2, 3], acc: 85, dmg: [3, 6], stun: 60, w: 1 },
    ram: { name: '들이받기', from: [1, 2], ranks: [1, 2], acc: 85, crit: 5, dmg: [5, 9], push: 2, move: 100, w: 3 },
    shellup: { name: '껍데기 두르기', from: [1, 2, 3, 4], ranks: [], pick: 'none', protAll: 0.2, w: 1 },
    claw: { name: '갈퀴손', from: [1, 2, 3, 4], ranks: [1, 2], pick: 'all', acc: 88, crit: 6, dmg: [5, 9], bleed: [1, 3, 70], w: 1 },
    gaze: { name: '깊은 응시', from: [1, 2, 3, 4], ranks: [3, 4], acc: 92, dmg: [3, 6], stress: 18, mark: 2, w: 1 },
    swallow: { name: '빛 삼키기', from: [1, 2, 3, 4], ranks: [], pick: 'none', light: -10, selfHeal: 6, w: 1 },
    gather: { name: '어둠 들이마시기', from: [1, 2, 3, 4], ranks: [], pick: 'none', charge: 'blackout', breakAt: 18, w: 0 },
    jet: { name: '역류 물살', from: [3, 4], ranks: [3, 4], acc: 90, dmg: [2, 4], push: -2, move: 105, w: 3 },
    skitter: { name: '관 틈새로', from: [1, 2, 3, 4], ranks: [1, 2], acc: 84, dmg: [2, 3], selfMove: 2, w: 1 },
    reject: { name: '불합격 낙인', from: [2, 3, 4], ranks: [1, 2, 3, 4], acc: 94, dmg: [1, 3], stress: 6, debuff: [['acc', -12, 2], ['dmg', -0.2, 2]], w: 3 },
    measure: { name: '쇠자로 재기', from: [1, 2, 3, 4], ranks: [1, 2], acc: 88, dmg: [3, 5], debuff: [['dodge', -8, 2]], w: 1 },
    swingIn: { name: '줄 감아 들이기', from: [3, 4], ranks: [1, 2, 3, 4], acc: 86, dmg: [2, 4], selfMove: -2, w: 1 },
    swingOut: { name: '되튕기는 쇳덩이', from: [1, 2], ranks: [1, 2], acc: 88, crit: 5, dmg: [6, 9], selfMove: 2, w: 1 },
    intake: { name: '빈 폐 부풀리기', from: [1, 2, 3, 4], ranks: [], pick: 'none', charge: 'vent', breakAt: 12, w: 3 },
    vent: { name: '압력 방출', from: [1, 2, 3, 4], ranks: [3, 4], pick: 'all', acc: 94, dmg: [5, 8], stress: 10, w: 0 },
    pipeHit: { name: '배관 후려치기', from: [1, 2, 3, 4], ranks: [1, 2], acc: 87, dmg: [4, 7], push: 1, move: 95, w: 2 },
    blackout: { name: '검은 섬광', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 95, crit: 5, dmg: [6, 10], stress: 14, w: 0 },
  };

  const FOES = {
    wax: { name: '밀랍 망자', blow: 'blunt', hp: 17, speed: 2, dodge: 0, prot: 0.1, skills: ['punch', 'spew'], res: { stun: 25, bleed: 60, blight: 10, move: 25 }, tip: '전열 공격' },
    moth: { name: '심지 나방', blow: 'fire', hp: 10, speed: 8, dodge: 16, prot: 0, skills: ['dust', 'lick'], res: { stun: 20, bleed: 20, blight: 20, move: 10 }, tip: '스트레스 공격 · 등불 감소\n우선 대상: 스트레스가 가장 높은 동료\n공략: 1열로 당기면 「재 날갯짓」 사용 불가' },
    hound: { name: '소금 사냥개', blow: 'slash', hp: 14, speed: 6, dodge: 10, prot: 0, skills: ['bite', 'leap'], res: { stun: 25, bleed: 10, blight: 40, move: 30 }, tip: '출혈 공격\n우선 대상: 체력이 가장 낮은 동료' },
    bell: { name: '종치기', blow: 'blunt', hp: 17, speed: 4, dodge: 4, prot: 0, skills: ['raise', 'cane'], res: { stun: 30, bleed: 25, blight: 30, move: 30 }, tip: '전체 스트레스 공격 준비\n저지: 기절 · 이동' },
    shell: { name: '껍데기 파수', blow: 'blunt', hp: 24, speed: 1, dodge: 0, prot: 0.4, skills: ['ram', 'shellup'], res: { stun: 45, bleed: 50, blight: 10, move: 60 }, tip: '높은 방어 · 대열 교란' },
    scale: { name: '물비늘', blow: 'slash', hp: 15, speed: 7, dodge: 14, prot: 0, skills: ['jet', 'skitter'], res: { stun: 20, bleed: 25, blight: 45, move: 15 }, tip: '후열을 앞으로 당김\n공략: 1·2열로 당기면 「역류 물살」 사용 불가' },
    inspector: { name: '녹눈 검사관', blow: 'blunt', hp: 20, speed: 4, dodge: 6, prot: 0.1, skills: ['reject', 'measure'], res: { stun: 35, bleed: 15, blight: 35, move: 35 }, tip: '명중 · 피해 약화\n공략: 1열로 당기면 「불합격 낙인」 사용 불가' },
    weight: { name: '왕복추', blow: 'blunt', hp: 25, speed: 3, dodge: 2, prot: 0.2, skills: ['swingIn', 'swingOut'], res: { stun: 40, bleed: 65, blight: 15, move: 25 }, tip: '앞뒤로 이동 · 전열에서 강한 공격\n공략: 기절시키거나 뒤로 밀기' },
    lungkeeper: { name: '숨통지기', blow: 'blunt', hp: 62, speed: 4, dodge: 4, prot: 0.1, big: true, skills: ['intake', 'vent', 'pipeHit'], res: { stun: 65, bleed: 35, blight: 40, move: 65 }, tip: '다음 턴 후열 전체 공격 준비\n저지: 피해 12 · 기절 · 이동' },
    boss: { name: '등을 삼킨 자', blow: 'slash', hp: 105, speed: 5, dodge: 5, prot: 0.15, boss: true, skills: ['claw', 'gaze', 'swallow'], res: { stun: 200, bleed: 45, blight: 45, move: 200 },
      // 라운드마다 [첫 행동, 마지막 행동]
      pattern: [['claw', 'gaze'], ['gather', 'blackout'], ['swallow', 'claw']],
      tip: '한 턴에 2회 행동\n저지: 피해 18' },
  };

  // silver = 이겼을 때 줍는 은화
  const ENCOUNTERS = {
    drip: { name: '물 새는 층계', silver: 12, foes: ['wax', 'moth'] },
    fang: { name: '소금 묻은 이빨', silver: 12, foes: ['hound', 'wax'] },
    husk: { name: '껍데기 문지방', silver: 14, foes: ['shell', 'moth'] },
    pack: { name: '껍데기와 사냥개', silver: 20, foes: ['shell', 'hound', 'moth'] },
    choir: { name: '서가의 조문객', silver: 22, foes: ['wax', 'bell', 'moth'] },
    vigil: { name: '두 겹의 밀랍', silver: 22, foes: ['wax', 'wax', 'bell'] },
    wall: { name: '서고를 막은 무리', silver: 38, foes: ['shell', 'hound', 'hound', 'bell'], relics: true, picks: 2 },
    first: { name: '젖은 계단의 무리', silver: 18, foes: ['wax', 'hound', 'moth'] },
    hard: { name: '무너진 층의 장례 행렬', silver: 38, foes: ['shell', 'wax', 'bell', 'moth'], relics: true, picks: 2 },
    easy: { name: '회랑의 사냥개', silver: 30, foes: ['hound', 'hound', 'bell'] },
    filter: { name: '여과망 아래', silver: 25, foes: ['wax', 'scale'] },
    gauge: { name: '눈금판의 감시자', silver: 28, foes: ['hound', 'inspector'] },
    chainworks: { name: '왕복하는 작업대', silver: 26, foes: ['wax', 'scale', 'weight'] },
    drain: { name: '배수구 근무조', silver: 28, foes: ['wax', 'inspector', 'weight'] },
    brood: { name: '관 속의 둥지', silver: 24, foes: ['hound', 'scale', 'scale'] },
    pressure: { name: '멈추지 않는 교대조', silver: 52, foes: ['wax', 'inspector', 'weight', 'scale'], relics: true, picks: 2 },
    lung: { name: '마지막 양수 작업', silver: 55, foes: ['wax', 'lungkeeper', 'scale'], relics: true, picks: 2 },
    vault: { name: '거꾸로 걸린 사무실', silver: 38, foes: ['shell', 'inspector', 'moth'] },
    brine: { name: '소금길의 사냥', silver: 18, foes: ['hound', 'hound', 'moth'] },
    steps: { name: '불어난 밀랍', silver: 18, foes: ['shell', 'wax', 'moth'] },
    tide: { name: '층계를 삼킨 밀물', silver: 30, foes: ['shell', 'wax', 'hound', 'moth'], relics: true },
    knell: { name: '젖은 종소리', silver: 30, foes: ['wax', 'hound', 'bell', 'moth'], relics: true },
    kennel: { name: '서가 사이의 사냥', silver: 24, foes: ['hound', 'hound', 'bell', 'moth'] },
    mourners: { name: '늘어선 조문객', silver: 24, foes: ['wax', 'wax', 'bell', 'moth'] },
    stacks: { name: '무너진 책 더미', silver: 24, foes: ['shell', 'hound', 'hound', 'moth'] },
    curator: { name: '서고의 마지막 검열', silver: 40, foes: ['shell', 'hound', 'inspector', 'bell'], relics: true, picks: 2 },
    nightshift: { name: '교대 없는 야간조', silver: 28, foes: ['wax', 'weight', 'inspector', 'moth'] },
    boss: { name: '등을 삼킨 자', silver: 100, foes: ['wax', 'boss', 'moth'], boss: true },
  };

  const ITEMS = {
    oil: { name: '등유', desc: '등불 +30' },
    bandage: { name: '붕대', desc: '최다 부상자 체력 +12' },
    tea: { name: '검은 차', desc: '최고 스트레스 −35' },
  };

  // mod 키: dmg, prot, acc, dodge, crit, speed, stressTaken, lightCost, heal
  const RELICS = {
    glass: { name: '벼린 유리', desc: '모두의 피해 +15%', mod: { dmg: 0.15 } },
    lead: { name: '납 안감', desc: '모두의 방어 +10%', mod: { prot: 0.1 } },
    plug: { name: '밀랍 귀마개', desc: '받는 스트레스 −20%', mod: { stressTaken: -0.2 } },
    wickr: { name: '느린 심지', desc: '걸을 때 닳는 등불 −40%', mod: { lightCost: -0.4 } },
    spring: { name: '태엽 심장', desc: '모두의 속도 +3', mod: { speed: 3 } },
    thread: { name: '은실 타래', desc: '전투 중 치료량 +30%', mod: { heal: 0.3 } },
    // 아래는 얻는 만큼 잃는다
    eyelid: { name: '황동 눈꺼풀', desc: '모두의 명중 +12, 회피 −6', mod: { acc: 12, dodge: -6 } },
    cog: { name: '물먹은 톱니', desc: '모두의 방어 +15%, 속도 −2', mod: { prot: 0.15, speed: -2 } },
    needle: { name: '붉은 눈금바늘', desc: '모두의 치명타 +8, 받는 스트레스 +15%', mod: { crit: 8, stressTaken: 0.15 } },
    wisp: { name: '실오라기 불꽃', desc: '걸을 때 닳는 등불 −50%, 모두의 피해 −8%', mod: { lightCost: -0.5, dmg: -0.08 } },
    bellows: { name: '숨을 나누는 관', desc: '전투 중 치료량 +45%, 모두의 피해 −10%', mod: { heal: 0.45, dmg: -0.1 } },
    wheel: { name: '헛도는 물레', desc: '모두의 속도 +4, 명중 −7', mod: { speed: 4, acc: -7 } },
  };

  // 붕괴. act: hide=차례를 버리고 뒤로 / turn=차례를 버림 / scare=동료 스트레스 / rage=멋대로 공격
  const CRACKS = {
    cower: { name: '웅크림', desc: '회피 +5, 피해 −20%. 가끔 뒤로 숨는다', act: 'hide', line: '못 해, 난 못 봤어. 아무것도 못 봤다고.', mod: { dodge: 5, dmg: -0.2 } },
    turned: { name: '등돌림', desc: '명중 −8. 가끔 차례를 버린다', act: 'turn', line: '너희 목숨은 너희가 알아서 챙겨.', mod: { acc: -8 } },
    echo: { name: '메아리', desc: '받는 스트레스 +20%. 가끔 동료를 불안하게 한다', act: 'scare', line: '들리지? 저 아래서 우리 이름 부르잖아.', mod: { stressTaken: 0.2 } },
    frenzy: { name: '날뜀', desc: '피해 +10%, 회피 −8. 가끔 멋대로 공격한다', act: 'rage', line: '다 때려 부수면 조용해지겠지!', mod: { dmg: 0.1, dodge: -8 } },
  };
  const VIRTUES = {
    clear: { name: '맑은 눈', desc: '명중 +10, 치명타 +5', line: '이제 보여. 저것도 결국 살아 있는 것일 뿐이야.', mod: { acc: 10, crit: 5 } },
    firm: { name: '굳은 손', desc: '피해 +20%, 방어 +10%', line: '여기까지 왔는데, 끝까지 가야지.', mod: { dmg: 0.2, prot: 0.1 } },
  };

  /* 사건 선택지: need = 필요한 아이템, chance = 성공 확률(%), 효과는 run.js의 applyEffects 참고 */
  const EVENTS = {
    confess: {
      title: '유리 고해소', prop: 'booth',
      text: '금 간 유리 너머를 들여다봤지만 아무도 없다. 그런데 의자에 온기가 남아 있다. 유리 안쪽에는 누가 손으로 문지른 자국도 있다.',
      choices: [
        { label: '등불을 놓고 속을 털어놓는다', hint: '등불 −8 · 전원 스트레스 −12', fx: { light: -8, stressAll: -12 }, result: '말할 때마다 유리에 김이 서렸다 사라졌다. 속이 조금 후련해졌다.' },
        { label: '유리를 깨고 안을 뒤진다', hint: '60%: 유물 1개 · 40%: 전원 스트레스 +10, 체력 −3', chance: 60, fx: { relic: 1 }, bad: { stressAll: 10, hpAll: -3 },
          result: '유리 조각을 헤치니 쓸 만한 물건이 나왔다.', badResult: '깨진 조각마다 다른 얼굴이 비쳤다. 그런데 우리 얼굴은 하나도 없었다.' },
        { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '뒤에서 의자가 삐걱거렸다. 다들 들었지만 돌아보지 않았다.' },
      ],
    },
    cellar: {
      title: '소금 창고', prop: 'sacks',
      text: '터진 자루에서 소금이 모래시계처럼 줄줄 흘러내린다. 그런데 자루 몇 개는 숨이라도 쉬는 것처럼 부풀었다 꺼졌다 한다.',
      choices: [
        { label: '자루를 가른다', hint: '70%: 은화 +35 · 30%: 전원 체력 −4', chance: 70, fx: { silver: 35 }, bad: { hpAll: -4 }, result: '소금을 헤치니 누가 묻어 둔 은화 주머니가 나왔다.', badResult: '자루가 터지면서 소금 알갱이가 칼날처럼 튀었다.' },
        { label: '선반에서 붕대만 챙긴다', hint: '붕대 +1 · 등불 −5', fx: { item: { bandage: 1 }, light: -5 }, result: '짠내가 배긴 했지만 아직 쓸 만한 붕대다.' },
        { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '돌아서자마자 뒤에서 자루들이 한꺼번에 숨을 내쉬었다.' },
      ],
    },
    letter: {
      title: '벽 속의 편지', prop: 'wall',
      text: '벽돌 틈마다 편지가 꽂혀 있다. 받는 사람은 모두 소금목 주민인데, 보낸 사람 이름은 물에 번져 읽을 수가 없다.',
      choices: [
        { label: '모아서 마을에 전해 주기로 한다', hint: '은화 +20 · 전원 스트레스 +5', fx: { silver: 20, stressAll: 5 }, result: '편지 뭉치가 보기보다 묵직하다. 마을에 가져가면 값을 쳐줄 사람이 있을 것이다.' },
        { label: '한 통을 소리 내어 읽는다', hint: '전원 스트레스 −10 · 등불 −6', fx: { stressAll: -10, light: -6 }, result: '별일 없이 잘 지낸다는 편지였다. 그 말에 다들 조금 웃었다.' },
        { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '한참을 걸었는데도 종이 스치는 소리가 따라왔다.' },
      ],
    },
    spring: {
      title: '거꾸로 떨어지는 샘', prop: 'spring',
      text: '물방울이 바닥에서 천장으로 떨어진다. 고인 물은 맑은데, 밑바닥에서 뭔가 반짝인다.',
      choices: [
        { label: '그 물로 상처를 씻는다', hint: '전원 체력 +7 · 스트레스 +4', fx: { hpAll: 7, stressAll: 4 }, result: '상처는 아물었는데 입안에 물맛이 남았다. 어디선가 먹어 본 맛인데, 도무지 떠오르지 않는다.' },
        { label: '등유를 부어 물을 가른다', hint: '등유 −1 · 유물 1개', need: 'oil', fx: { item: { oil: -1 }, relic: 1 }, result: '기름을 피해 물이 양쪽으로 갈라졌다. 얼른 바닥의 물건을 건졌다.' },
        { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '한참을 가도록 머리 위에서 물소리가 따라왔다.' },
      ],
    },
    valve: {
      title: '마지막 황동 손잡이', prop: 'valve',
      text: '벽을 따라 밸브가 죽 늘어서 있는데, 그중 하나만 반짝인다. 잡아 보니 손잡이가 따뜻하다. 방금까지 누가 쥐고 있었나?',
      choices: [
        { label: '끝까지 돌린다', hint: '등불 +25 · 전원 스트레스 +7', fx: { light: 25, stressAll: 7 }, result: '관 안쪽에서 가늘고 긴 비명이 새어 나왔다. 그러더니 등불이 다시 살아났다.' },
        { label: '손잡이를 떼어 낸다', hint: '은화 +32 · 전원 체력 −3', fx: { silver: 32, hpAll: -3 }, result: '손바닥에 쇳가루가 박혔다. 그래도 이만한 황동이면 제값은 받겠다.' },
        { label: '그대로 둔다', hint: '아무 일도 없다', fx: {}, result: '손도 안 댔는데 손잡이가 아주 조금 돌아갔다.' },
      ],
    },
    coat: {
      title: '주인 없는 작업복', prop: 'sacks',
      text: '젖은 작업복 네 벌이 자루 위에 곱게 개켜져 있다. 언제 벗어 둔 건지, 소매 끝에서 아직도 물이 똑똑 떨어진다.',
      choices: [
        { label: '안감을 뜯어 챙긴다', hint: '붕대 +2 · 전원 스트레스 +6', fx: { item: { bandage: 2 }, stressAll: 6 }, result: '안감마다 이름이 수놓여 있었다. 되도록 읽지 않으려고 했다.' },
        { label: '온기가 남은 옷에 몸을 기댄다', hint: '전원 체력 +5 · 등불 −10', fx: { hpAll: 5, light: -10 }, result: '옷이 사람 품보다 따뜻했다. 그런데 등불이 조금 줄어들었다.' },
        { label: '옷깃을 여며 준다', hint: '아무 일도 없다', fx: {}, result: '물방울 떨어지던 소리가 잠깐 그쳤다.' },
      ],
    },
    cistern: {
      title: '맑은 침전조', prop: 'spring',
      text: '바닥이 훤히 보일 만큼 맑은 물이다. 거울 같은 물 위에 우리가 비치는데, 물속의 우리만 눈을 감고 있다.',
      choices: [
        { label: '얼굴을 씻는다', hint: '전원 스트레스 −18 · 체력 −2', fx: { stressAll: -18, hpAll: -2 }, result: '정신이 번쩍 들었다. 그런데 뺨에 실금 같은 상처가 생겼다.' },
        { label: '등유를 흘려 바닥을 살핀다', hint: '등유 −1 · 은화 +38', need: 'oil', fx: { item: { oil: -1 }, silver: 38 }, result: '기름이 퍼지자 바닥에 박혀 있던 은화가 보였다.' },
        { label: '물에서 물러난다', hint: '아무 일도 없다', fx: {}, result: '우리가 돌아서자, 물속의 우리도 한발 늦게 돌아섰다.' },
      ],
    },
    ledger: {
      title: '끝나지 않은 근무표', prop: 'wall',
      text: '마지막 줄에 오늘 날짜가 적혀 있다. 그 옆의 서명란 네 칸은 비어 있다.',
      choices: [
        { label: '이름을 적고 품삯을 받는다', hint: '은화 +45 · 전원 스트레스 +12', fx: { silver: 45, stressAll: 12 }, result: '벽 너머에서 도장 찍는 소리가 쾅쾅, 딱 네 번 났다.' },
        { label: '근무표를 태워 버린다', hint: '전원 스트레스 −16 · 등불 −12', fx: { stressAll: -16, light: -12 }, result: '종이가 다 타자 복도 끝에서 들리던 발소리도 뚝 그쳤다.' },
        { label: '못 본 척한다', hint: '아무 일도 없다', fx: {}, result: '돌아서는데 빈칸 하나에 잉크가 번지기 시작했다.' },
      ],
    },
    breath: {
      title: '숨 쉬는 관', prop: 'valve',
      text: '작은 구멍으로 공기가 빨려 들어간다. 귀를 대 보니 누가 깊이 잠든 것처럼 고르게 숨을 쉰다.',
      choices: [
        { label: '붕대로 구멍을 막는다', hint: '붕대 −1 · 전원 스트레스 −20', need: 'bandage', fx: { item: { bandage: -1 }, stressAll: -20 }, result: '막아 둔 천이 천천히 부풀어 올랐다. 그러고는 아무 소리도 나지 않았다.' },
        { label: '박자를 맞춰 숨을 쉰다', hint: '65%: 등불 +20, 전원 스트레스 −10 · 35%: 전원 체력 −4, 스트레스 +8', chance: 65, fx: { light: 20, stressAll: -10 }, bad: { hpAll: -4, stressAll: 8 }, result: '숨을 맞춰 쉬자 등불도 따라서 살아났다.', badResult: '넷이 한꺼번에 검은 물을 토했다.' },
        { label: '걸음을 서두른다', hint: '아무 일도 없다', fx: {}, result: '뒤에서 숨을 한 번 더 깊이 들이마시는 소리가 났다.' },
      ],
    },
    locker: {
      title: '꽁꽁 묶인 공구 자루', prop: 'sacks',
      text: '꼬리표에 경고문이 있는데 거의 다 지워졌다. 읽을 수 있는 건 마지막 두 글자뿐이다. ‘반납’.',
      choices: [
        { label: '녹슨 잠금쇠를 비튼다', hint: '60%: 유물 1개 · 40%: 전원 체력 −5, 등불 −8', chance: 60, fx: { relic: 1 }, bad: { hpAll: -5, light: -8 }, result: '안에 아직 쓸 수 있는 물건이 있었다.', badResult: '잠금쇠가 깨지면서 조각이 사방으로 튀었다.' },
        { label: '뜨거운 차로 자물쇠를 녹인다', hint: '검은 차 −1 · 등유 +1 · 은화 +12', need: 'tea', fx: { item: { tea: -1, oil: 1 }, silver: 12 }, result: '차 향기가 날아가고 나니 기름 냄새가 진동한다.' },
        { label: '묶인 채로 둔다', hint: '아무 일도 없다', fx: {}, result: '돌아서는데 자루 안에서 누가 똑똑 두드렸다.' },
      ],
    },
    shelf: {
      title: '받아 적는 책', prop: 'wall',
      text: '벽 틈에 꽂힌 책을 만져 보니 책등이 따뜻하다. 펼쳤더니 방금 우리가 한 말이 그대로 적혀 있다.',
      choices: [
        { label: '다음 장을 읽는다', hint: '50%: 전원 스트레스 −22 · 50%: 전원 스트레스 +10', chance: 50, fx: { stressAll: -22 }, bad: { stressAll: 10 }, result: '다음 장에는 우리가 무사히 돌아간 이야기가 적혀 있었다.', badResult: '다음 장에는 이름이 셋밖에 없었다. 우리는 넷인데.' },
        { label: '책장을 뜯어 불쏘시개로 쓴다', hint: '등불 +18 · 전원 스트레스 +5', fx: { light: 18, stressAll: 5 }, result: '이상하게도 글자가 먼저 타고 종이는 나중에 탔다.' },
        { label: '덮어 둔다', hint: '아무 일도 없다', fx: {}, result: '덮어 둔 책 안에서 펜 긁는 소리가 계속 났다.' },
      ],
    },
    lens: {
      title: '금 간 등렌즈', prop: 'booth',
      text: '사람 키만 한 렌즈가 어둠을 한 점에 모으고 있다. 불을 아무리 갖다 대도 그 점만은 밝아지지 않는다.',
      choices: [
        { label: '렌즈를 등불 쪽으로 돌린다', hint: '등불 +30 · 전원 체력 −4', fx: { light: 30, hpAll: -4 }, result: '빛이 한꺼번에 쏟아져 살갗이 그슬렸다. 그래도 앞은 훤해졌다.' },
        { label: '등불을 내주고 조각을 떼어 낸다', hint: '등불 −20 · 유물 1개', fx: { light: -20, relic: 1 }, result: '불꽃이 유리 속으로 빨려 들어갔다. 대신 조각 하나가 손에 남았다.' },
        { label: '눈을 돌린다', hint: '아무 일도 없다', fx: {}, result: '눈을 감아도 그 점이 한동안 어른거렸다.' },
      ],
    },
    rest: {
      title: '마지막 층계참', prop: 'camp',
      text: '아래쪽에서 빛은커녕 어둠이 새어 나온다. 내려가기 전에 숨 돌릴 틈은 이번 한 번뿐이다.',
      choices: [
        { label: '상처를 돌본다', hint: '전원 최대 체력의 45% 회복', fx: { hpPct: 0.45 }, result: '실로 꿰매고, 술 붓고, 욕도 했다. 그거면 됐다.' },
        { label: '서로 이름을 불러 본다', hint: '전원 스트레스 −45', fx: { stressAll: -45 }, result: '이름을 부르면 대답이 돌아왔다. 아직은 넷 다.' },
        { label: '등불을 손질한다', hint: '등불 +35 · 유물 「벼린 유리」가 없으면 얻는다', fx: { light: 35, relicId: 'glass' }, result: '그을음을 닦고 렌즈를 갈아 끼웠다. 남은 유리는 날을 세워 두었다.' },
      ],
    },
  };

  /* 탐험지. power = 적 체력·피해 배율, bonus = 돌파 보수, need = 먼저 돌파해야 하는 곳
     maps: 지도 후보(출발할 때 하나를 고르고 위아래로 뒤집기도 한다)
       rooms: '이름 x y 종류'  — y는 0~2. 종류: start, goal, empty, battle, elite, event, rest
              또는 '종류=id'로 전투·사건을 못 박는다
       halls: '방-방' 목록. 통로 내용은 hall 확률(%)로 정해진다
     pools: 종류별로 뽑을 전투·사건. 다 쓸 때까지 겹치지 않는다 */
  const HALL = { dist: 42 }; // 통로 길이
  // 봉인의 틈에서 얼마나 깊은 곳인가. 던전 이름 앞에 붙는다
  const FLOOR = { shallow: '입구', salt: '지하 1층', archive: '지하 1층', garden: '지하 2층', pump: '지하 2층', chapel: '지하 3층', ship: '지하 3층', deep: '가장 깊은 곳' };
  const EXPEDITIONS = {
    shallow: { name: '젖은 층계', depth: '얕은 층', power: 1, bonus: 40, need: null, info: '갈 때마다 바뀌는 길 · 쉼터 · 길목', goal: '맨 아래 길목을 막은 무리를 쓰러뜨린다',
      desc: '물이 차오르다 만 위쪽 계단. 얕다고 얕보고 내려간 사람들의 신발이 층계참마다 놓여 있다.',
      hall: { battle: 12, event: 15 },
      pools: { battle: ['first', 'pack', 'brine', 'steps'], goal: ['tide', 'knell'], hallBattle: ['drip', 'fang', 'husk'], event: ['confess', 'cellar', 'letter', 'spring', 'coat'] },
      maps: [ // 어느 길로 가도 목표까지 전투 셋을 지난다
        { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 battle', 'D 3 0 empty', 'E 1 2 event', 'F 2 2 battle', 'H 3 2 event', 'I 3 1 battle', 'J 4 1 rest', 'G 5 1 goal'],
          halls: 'S-A A-B A-E B-C C-D D-I E-F F-H H-I I-J J-G' },
        { rooms: ['S 0 0 start', 'A 1 0 event', 'B 1 1 battle', 'C 0 1 empty', 'D 2 1 event', 'E 2 0 battle', 'F 3 0 rest', 'H 1 2 event', 'I 2 2 battle', 'K 3 2 event', 'L 3 1 battle', 'G 4 1 goal'],
          halls: 'S-A S-C A-B C-B B-D B-H D-E E-F F-L D-I H-I I-K K-L L-G' },
      ] },
    archive: { name: '가라앉은 서고', depth: '중간 층', power: 1.15, bonus: 70, need: 'shallow', info: '책장 미로 · 숨은 기록 · 순찰', goal: '붉은 방의 무리를 쓰러뜨린다',
      desc: '칠천 년 전쟁의 기록이 물에 잠긴 곳. 더 아래로 내려가는 승강기가 여기 있다.',
      hall: { battle: 12, event: 14 },
      pools: { battle: ['kennel', 'mourners', 'stacks', 'choir', 'vigil'], goal: ['curator'], hallBattle: ['drip', 'fang', 'husk'], event: ['confess', 'letter', 'ledger', 'locker', 'shelf', 'spring'] },
      maps: [ // 가운데를 강적이 막고 있고, 그 뒤에 쉼터가 있다
        { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 battle', 'D 3 0 event', 'F 1 2 empty', 'H 2 2 battle', 'I 3 2 event', 'K 3 1 elite=wall', 'L 4 1 rest', 'M 4 0 event', 'O 5 0 empty', 'N 5 1 battle', 'G 6 1 goal'],
          halls: 'S-A A-B B-C C-D D-K A-F F-H H-I I-K K-L L-M M-O O-N L-N N-G' },
        { rooms: ['S 0 0 start', 'A 1 0 battle', 'B 1 1 event', 'C 2 0 event', 'I 3 0 battle', 'D 2 1 battle', 'F 1 2 event', 'E 2 2 empty', 'H 3 1 elite=hard', 'K 4 1 rest', 'L 4 2 event', 'M 5 2 event', 'N 5 1 battle', 'G 6 1 goal'],
          halls: 'S-A A-B A-C C-I I-H B-D D-H B-F F-E E-D H-K K-L L-M M-N K-N N-G' },
      ] },
    pump: { name: '숨골 양수장', depth: '기계 층', power: 1.35, bonus: 85, need: 'archive', info: '밧줄로 세 층 · 쉼터 · 강적 · 중간 보스', goal: '「숨통지기」를 쓰러뜨린다',
      desc: '아래층에 고인 물을 퍼 올리던 기계들이 아직도 돌아간다. 물이 빠진 관에서는 숨소리가 난다. 심부로 가는 문은 숨통지기가 막고 있다.',
      hall: { battle: 14, event: 20 },
      pools: { battle: ['nightshift', 'chainworks', 'drain', 'brood'], hallBattle: ['filter', 'gauge'], event: ['valve', 'coat', 'cistern', 'ledger', 'breath', 'locker'] },
      maps: [ // 가운데는 강적이 지키는 지름길, 위는 쉼터가 있는 돌아가는 길, 아래는 얻을 것이 있는 곁길
        { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 event', 'D 3 0 battle', 'E 4 0 rest', 'F 2 1 elite=pressure', 'H 3 1 empty', 'I 4 1 battle', 'J 2 2 event', 'K 3 2 battle', 'G 5 1 goal=lung'],
          halls: 'S-A A-B B-C C-D D-E E-I A-F F-H H-I F-J J-K K-H I-G' },
        { rooms: ['S 0 1 start', 'A 1 1 event', 'B 1 0 battle', 'C 2 0 empty', 'D 3 0 rest', 'E 4 0 battle', 'F 2 1 elite=pressure', 'H 3 1 event', 'I 4 1 battle', 'J 1 2 event', 'K 2 2 battle', 'G 5 1 goal=lung'],
          halls: 'S-A A-B B-C C-D D-E E-I A-F F-H H-I A-J J-K K-F I-G' },
      ] },
    deep: { name: '봉인의 문턱', depth: '심부', power: 1.4, bonus: 0, need: 'pump', info: '밧줄로 세 층 · 쉼터 · 강적 · 보스', goal: '「등을 삼킨 자」를 쓰러뜨린다',
      desc: '봉인에서 새어 나온 빛을 받아먹고 자란 「등을 삼킨 자」가 지키고 있다. 그 뒤로 금이 간 문이 하나 보인다.',
      hall: { battle: 8, event: 14 },
      pools: { battle: ['kennel', 'stacks', 'easy', 'vault', 'chainworks'], hallBattle: ['drip', 'husk', 'filter', 'gauge'], event: ['confess', 'letter', 'spring', 'breath', 'cistern', 'shelf', 'lens'] },
      maps: [
        { rooms: ['S 0 1 start', 'A 1 1 battle=first', 'B 1 2 event', 'C 2 1 event=confess', 'D 2 0 elite=hard', 'E 3 0 event', 'F 2 2 event=spring', 'H 3 2 battle=easy', 'I 4 2 empty', 'J 4 0 empty', 'K 4 1 rest', 'L 5 1 empty', 'G 6 1 goal=boss'],
          halls: 'S-A A-B A-C C-D D-E E-J J-K C-F B-F F-H H-I I-K K-L L-G' },
        { rooms: ['S 0 0 start', 'A 1 0 event', 'B 1 1 battle=vault', 'C 2 0 battle=easy', 'D 2 1 event=lens', 'E 3 0 event', 'F 2 2 elite=hard', 'H 3 2 event', 'I 3 1 empty', 'J 4 1 battle', 'K 4 2 empty', 'M 5 1 rest', 'G 6 1 goal=boss'],
          halls: 'S-A A-B A-C B-D C-E E-I D-I D-F F-H H-K K-J I-J J-M M-G' },
      ] },
  };

  // 마을 '소금목'
  const TOWN = {
    nights: 8, startSilver: 60, partySize: 4, rosterMax: 10, recruits: 2, itemMax: 4, relicPrice: 12, weaponDmg: 0.12, mailHp: 4,
    cost: { rest: 14, heal: 10, crack: 30, hire: 25, cure: 22, gear: [35, 55, 80, 110], items: { oil: 14, bandage: 12, tea: 12 } },
    names: ['마렌', '도겐', '실비오', '우르', '페트라', '한스크', '일로', '카린', '토마르', '베스나', '루카', '오딜', '겔다', '니콜로', '아스트', '므네', '로웬', '타샤', '빌모스', '요나'],
    buildings: {
      gate: { name: '봉인의 틈', desc: '땅에 쩍 벌어진 구멍. 함께 갈 넷과 갈 곳을 정해 내려간다.' },
      inn: { name: '마른 이불 여관', desc: '창문이 죄다 육지 쪽으로 난 여관. 푹 쉬면서 스트레스를 푼다.', cost: 60, up: '한 번에 풀리는 스트레스 50 → 85' },
      clinic: { name: '치료소', desc: '몸이든 마음이든 터진 곳을 꿰맨다. 체력을 채우고 무너진 마음을 고친다.', cost: 60, up: '치료비가 모두 절반' },
      forge: { name: '대장간', desc: '소금에 삭은 쇠를 다시 벼린다. 한 번 강화한 장비는 그 영웅에게 계속 남는다.', cost: 70, up: '장비를 3단계까지 강화' },
      shop: { name: '난파 잡화점', desc: '바다에서 떠밀려 온 물건을 판다. 소모품은 한 종류에 4개까지 들 수 있다.', cost: 45, up: '물건값이 모두 −4' },
      board: { name: '이름 없는 부두', desc: '갈 곳 없는 떠돌이들이 배를 기다린다. 여기서 새 동료를 들인다. 우리가 네 명이 안 되면 품삯도 안 받고 따라나선다.', cost: 50, up: '찾아오는 떠돌이 +1, 1단계 무기를 들고 온다' },
    },
  };

  YD.data = { EXPEDITIONS, FLOOR, TOWN, LIGHT, VIRTUES, RULES, SKILLS, COMMON, HEROES, PARTY, FOE_SKILLS, FOES, RANK, TRAITS, ENCOUNTERS, ITEMS, RELICS, CRACKS, EVENTS, HALL };
})(typeof window !== 'undefined' ? window : globalThis);
