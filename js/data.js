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
    breakStress: 100, // 넘으면 붕괴 또는 각성
    maxStress: 200, // 닿으면 심장마비
    virtueChance: 25, // 각성 확률(%)
    crackActs: 33, // 붕괴한 사람이 차례마다 제멋대로 굴 확률(%)
    deathResist: [67, 50, 33], // 사경에서 피해를 받고도 버틸 확률(%): 한 전투에서 첫 번째, 두 번째, 세 번째부터의 사경
    doorMod: { dmg: -0.25, acc: -10, speed: -2 }, // 사경에 든 동안
    corpseRounds: 3, // 시체가 남는 라운드. 셋: 길만 막는다, 둘: 악취, 하나: 부풀었다, 그다음: 터진다
    rot: { reach: 2, stress: 3, max: 6, hero: [120, 2, 3], foe: [140, 3, 3] }, // 악취와 부식이 닿는 아군의 앞 열 수, 악취 스트레스와 한 라운드의 한도, 터질 때의 부식 [확률, 피해, 차례]
    fleeChance: 70, // 퇴각 성공 확률(%)
    fatigueRound: 10, // 이 라운드부터 매 라운드 추가 스트레스 (무한 지연 방지)
    fatigueStress: 10,
    // 함께 움직이는 차례: 행동력 = 움직일 수 있는 사람 수 + powMore (적어도 powMin). 우리가 더 빠르면 +1 (powQuick 2 = 턴마다, 1 = 첫 턴만, 0 = 없음), 기습하면 첫 차례에 +powSneak
    squad: true, powMore: 1, powMin: 2, powQuick: 2, powSneak: 2, taunt: 80, raidShare: 0.5, // taunt: 도발이 노림수를 돌릴 확률(%), raidShare: 기습당했을 때 먼저 덤비는 적의 비율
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
      desc: '묵직한 빗장으로 내려친다.' },
    bash: { name: '문짝 밀치기', from: [1, 2], side: 'foe', ranks: [1, 2], mod: -0.5, acc: 90, stun: 110, push: 1, move: 100,
      desc: '기절시키고 한 열 뒤로 민다.' },
    door: { name: '문이 되다', from: [1, 2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], notSelf: true, guard: 2, selfBuff: [['prot', 0.15, 2]],
      desc: '2라운드 동안 동료 하나를 노린 공격을 대신 맞는다. 자신의 방어 +15%.' },
    knock: { name: '문고리 울리기', from: [1, 2, 3], side: 'self', ranks: [1, 2, 3, 4], mark: 2, buff: [['prot', 0.25, 2], ['dodge', 5, 2]], stress: -4,
      desc: '자신에게 표식을 남겨 적을 끌어들인다. 2라운드 동안 방어 +25%, 회피 +5.' },
    // 갈고리꾼
    slash: { name: '소금날', from: [1, 2, 3], side: 'foe', ranks: [1, 2], mod: -0.15, acc: 95, crit: 4, bleed: [2, 3, 120],
      desc: '베어서 출혈을 남긴다. 출혈은 방어를 무시하고 겹쳐 쌓인다.' },
    reap: { name: '상처 찢기', from: [1, 2], side: 'foe', ranks: [1, 2, 3], mod: 0, acc: 90, crit: 6, vsMark: 1.6,
      desc: '표식이 있는 적에게 60% 더 큰 피해를 준다.' },
    hook: { name: '갈고리 당기기', from: [2, 3, 4], side: 'foe', ranks: [3, 4], mod: -0.35, acc: 95, push: -2, move: 125,
      desc: '뒤에 숨은 적을 두 열 앞으로 끌어낸다.' },
    sweep: { name: '사슬 휩쓸기', from: [1, 2, 3], side: 'foe', ranks: [1, 2], aoe: true, mod: -0.4, acc: 85, crit: 0,
      desc: '앞의 두 열을 한꺼번에 휩쓴다.' },
    // 등지기
    wick: { name: '심지 태우기', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: 0.2, acc: 92, crit: 5, light: -5,
      desc: '등불을 5 태워 어느 열이든 불길로 꿰뚫는다.' },
    shine: { name: '비추기', from: [1, 2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.6, acc: 100, mark: 3, debuff: [['dodge', -12, 3], ['prot', -0.15, 3]],
      desc: '적에게 표식을 남긴다. 3라운드 동안 회피 −12, 방어 −15%.' },
    flare: { name: '눈부신 섬광', from: [2, 3, 4], side: 'foe', ranks: [3, 4], aoe: true, mod: -0.8, acc: 95, stun: 100, light: -8, uses: 3,
      desc: '등불을 8 태워 뒤쪽 두 열을 기절시킨다.' },
    ember: { name: '잔불 나누기', from: [1, 2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], stress: -12,
      desc: '아군 한 명의 스트레스를 12 덜어 준다.' },
    // 봉합사
    suture: { name: '봉합', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], heal: [5, 8], cure: true,
      desc: '체력을 회복하고 출혈과 부식을 없앤다. 사경을 벗어나게 한다.' },
    incense: { name: '약향', from: [3, 4], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, heal: [2, 4],
      desc: '아군 모두의 체력을 조금 회복한다.' },
    acid: { name: '부식 바늘', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.8, acc: 95, blight: [3, 3, 115],
      desc: '부식을 남긴다. 단단한 적에게 특히 좋다.' },
    jab: { name: '바늘 찌르기', from: [1, 2, 3, 4], side: 'foe', ranks: [1, 2, 3], mod: 0, acc: 92, crit: 8,
      desc: '급소를 노려 찌른다. 어느 자리에서든 쓸 수 있다.' },
    // 조율공
    resonate: { name: '울림쇠', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.1, acc: 95, crit: 4, debuff: [['speed', -3, 2]],
      desc: '쇠막대로 관절을 울린다. 2차례 동안 적의 속도 −3.' },
    tempo: { name: '발맞춤', from: [2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], aoe: true, buff: [['acc', 8, 2], ['speed', 2, 2]], uses: 2,
      desc: '2차례 동안 전원의 명중 +8, 속도 +2.' },
    rekindle: { name: '불씨 되감기', from: [2, 3, 4], side: 'self', ranks: [1, 2, 3, 4], light: 15, stress: 7, uses: 2,
      desc: '꺼져 가는 불씨를 되감아 등불을 15 살린다. 자신의 스트레스 +7.' },
    discord: { name: '어긋난 박자', from: [2, 3, 4], side: 'foe', ranks: [1, 2, 3, 4], mod: -0.55, acc: 100, crit: 0, debuff: [['dmg', -0.25, 2], ['acc', -8, 2]], uses: 2,
      desc: '적의 박자를 흐린다. 2차례 동안 적의 피해 −25%, 명중 −8.' },
    // 공용
    move: { name: '자리 교체', from: [1, 2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], swap: true, common: true,
      desc: '바로 옆 동료와 자리를 바꾼다. 차례를 쓴다.' },
    pass: { name: '넘기기', from: [1, 2, 3, 4], side: 'self', ranks: [1, 2, 3, 4], common: true,
      desc: '아무것도 하지 않고 차례를 넘긴다.' },
  };
  const COMMON = ['move', 'pass'];

  // blow: 때릴 때 남는 자국 모양 (blunt·slash·fire, js/fx.js)
  // res: 저항(%) / dmg: 무기 피해 / prot: 방어(받는 피해 감소 비율)
  const HEROES = {
    gate: { name: '오르한', blow: 'blunt', role: '문지기', tip: '문짝을 방패로 든 듬직한 문지기. 전열을 지킨다. 적을 기절시키고 동료를 대신해 맞는다.', hp: 34, dmg: [6, 11], speed: 2, dodge: 5, prot: 0.1, crit: 4, skills: ['latch', 'bash', 'door', 'knock'], res: { stun: 40, bleed: 35, blight: 35, move: 60 } },
    hook: { name: '베카', blow: 'slash', role: '갈고리꾼', tip: '능청스러운 부두 싸움꾼. 출혈과 표식 공격. 후열의 적을 끌어낸다.', hp: 25, dmg: [5, 10], speed: 6, dodge: 12, prot: 0, crit: 6, skills: ['slash', 'reap', 'hook', 'sweep'], res: { stun: 30, bleed: 30, blight: 30, move: 40 } },
    lamp: { name: '이스마', blow: 'fire', role: '등지기', tip: '며칠째 잠들지 못한 등지기. 표식과 기절, 등불을 태우는 원거리 공격, 스트레스 회복.', hp: 22, dmg: [4, 8], speed: 4, dodge: 10, prot: 0, crit: 5, skills: ['wick', 'shine', 'flare', 'ember'], res: { stun: 30, bleed: 30, blight: 40, move: 30 } },
    sew: { name: '노엘', blow: 'slash', role: '봉합사', tip: '겁이 많아도 물러서지 않는 봉합사. 치료와 부식. 사경에 빠진 동료를 건져 낸다.', hp: 23, dmg: [4, 8], speed: 5, dodge: 10, prot: 0, crit: 5, skills: ['suture', 'incense', 'acid', 'jab'], res: { stun: 25, bleed: 40, blight: 50, move: 30 } },
    tuner: { name: '미라엔', blow: 'blunt', role: '조율공', tip: '기계의 박자를 듣는다. 동료를 북돋고, 적을 약하게 하고, 등불을 되살린다.', hp: 24, dmg: [4, 7], speed: 6, dodge: 9, prot: 0.05, crit: 4, skills: ['resonate', 'tempo', 'rekindle', 'discord'], res: { stun: 35, bleed: 25, blight: 35, move: 40 } },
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
    wax: { name: '밀랍 망자', blow: 'blunt', hp: 17, speed: 2, dodge: 0, prot: 0.1, skills: ['punch', 'spew'], res: { stun: 25, bleed: 60, blight: 10, move: 25 }, tip: '앞의 두 열을 때린다. 피가 적어 출혈에 강하고 부식에 약하다.' },
    moth: { name: '심지 나방', blow: 'fire', hp: 10, speed: 8, dodge: 16, prot: 0, skills: ['dust', 'lick'], res: { stun: 20, bleed: 20, blight: 20, move: 10 }, tip: '뒤에서 스트레스를 올리고 등불을 핥는다. 1열로 끌어내면 날갯짓을 못 한다.' },
    hound: { name: '소금 사냥개', blow: 'slash', hp: 14, speed: 6, dodge: 10, prot: 0, skills: ['bite', 'leap'], res: { stun: 25, bleed: 10, blight: 40, move: 30 }, tip: '1~3열의 약한 동료를 물어 출혈시킨다.' },
    bell: { name: '종치기', blow: 'blunt', hp: 17, speed: 4, dodge: 4, prot: 0, skills: ['raise', 'cane'], res: { stun: 30, bleed: 25, blight: 30, move: 30 }, tip: '종을 든 다음 차례에 전원의 스트레스를 올린다. 기절이나 이동으로 끊어라.' },
    shell: { name: '껍데기 파수', blow: 'blunt', hp: 24, speed: 1, dodge: 0, prot: 0.4, skills: ['ram', 'shellup'], res: { stun: 45, bleed: 50, blight: 10, move: 60 }, tip: '방어가 높다. 방어를 무시하는 부식이 잘 통한다. 대열을 흩뜨린다.' },
    scale: { name: '물비늘', blow: 'slash', hp: 15, speed: 7, dodge: 14, prot: 0, skills: ['jet', 'skitter'], res: { stun: 20, bleed: 25, blight: 45, move: 15 }, tip: '뒤쪽 3·4열에서 우리 후열을 앞으로 끌어낸다. 앞으로 당겨 놓으면 물살을 쓰지 못하고 뒤로 달아난다.' },
    inspector: { name: '녹눈 검사관', blow: 'blunt', hp: 20, speed: 4, dodge: 6, prot: 0.1, skills: ['reject', 'measure'], res: { stun: 35, bleed: 15, blight: 35, move: 35 }, tip: '낙인을 찍어 명중과 피해를 떨어뜨린다. 1열로 끌어내면 낙인을 찍지 못한다. 출혈에 약하다.' },
    weight: { name: '왕복추', blow: 'blunt', hp: 25, speed: 3, dodge: 2, prot: 0.2, skills: ['swingIn', 'swingOut'], res: { stun: 40, bleed: 65, blight: 15, move: 25 }, tip: '앞뒤를 오간다. 전열에 들어왔을 때 내려찍는 힘이 세다. 그 전에 기절시키거나 뒤로 밀어라. 부식에 약하다.' },
    lungkeeper: { name: '숨통지기', blow: 'blunt', hp: 62, speed: 4, dodge: 4, prot: 0.1, big: true, skills: ['intake', 'vent', 'pipeHit'], res: { stun: 65, bleed: 35, blight: 40, move: 65 }, tip: '숨을 모은 다음 차례에 우리 후열로 압력을 내뿜는다. 그 전에 피해 12를 주거나 기절시키거나 자리를 옮기면 끊긴다.' },
    boss: { name: '등을 삼킨 자', blow: 'slash', hp: 105, speed: 5, dodge: 5, prot: 0.15, boss: true, skills: ['claw', 'gaze', 'swallow'], res: { stun: 200, bleed: 45, blight: 45, move: 200 },
      // 라운드마다 [첫 행동, 마지막 행동]
      pattern: [['claw', 'gaze'], ['gather', 'blackout'], ['swallow', 'claw']],
      tip: '한 라운드에 두 번 행동한다. 밀리거나 기절하지 않는다. 어둠을 들이마실 때 그 라운드 안에 피해 18을 주면 끊긴다.' },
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
    glass: { name: '벼린 유리', desc: '아군이 주는 피해 +15%', mod: { dmg: 0.15 } },
    lead: { name: '납 안감', desc: '아군 방어 +10%', mod: { prot: 0.1 } },
    plug: { name: '밀랍 귀마개', desc: '받는 스트레스 −20%', mod: { stressTaken: -0.2 } },
    wickr: { name: '느린 심지', desc: '이동으로 닳는 등불 −40%', mod: { lightCost: -0.4 } },
    spring: { name: '태엽 심장', desc: '아군 속도 +3', mod: { speed: 3 } },
    thread: { name: '은실 타래', desc: '전투 중 치유량 +30%', mod: { heal: 0.3 } },
    // 아래는 얻는 만큼 잃는다
    eyelid: { name: '황동 눈꺼풀', desc: '아군 명중 +12, 회피 −6', mod: { acc: 12, dodge: -6 } },
    cog: { name: '물먹은 톱니', desc: '아군 방어 +15%, 속도 −2', mod: { prot: 0.15, speed: -2 } },
    needle: { name: '붉은 눈금바늘', desc: '아군 치명타 +8, 받는 스트레스 +15%', mod: { crit: 8, stressTaken: 0.15 } },
    wisp: { name: '실오라기 불꽃', desc: '이동으로 닳는 등불 −50%, 아군 피해 −8%', mod: { lightCost: -0.5, dmg: -0.08 } },
    bellows: { name: '숨을 나누는 관', desc: '전투 중 치유량 +45%, 아군 피해 −10%', mod: { heal: 0.45, dmg: -0.1 } },
    wheel: { name: '헛도는 물레', desc: '아군 속도 +4, 명중 −7', mod: { speed: 4, acc: -7 } },
  };

  // 붕괴. act: hide=차례를 버리고 뒤로 / turn=차례를 버림 / scare=동료 스트레스 / rage=멋대로 공격
  const CRACKS = {
    cower: { name: '웅크림', desc: '회피 +5, 피해 −20%. 가끔 뒤로 숨는다', act: 'hide', line: '못 해, 나는 안 봤어, 아무것도 안 봤어.', mod: { dodge: 5, dmg: -0.2 } },
    turned: { name: '등돌림', desc: '명중 −8. 가끔 차례를 버린다', act: 'turn', line: '너희 목숨은 너희가 챙겨.', mod: { acc: -8 } },
    echo: { name: '메아리', desc: '받는 스트레스 +20%. 가끔 동료를 불안하게 한다', act: 'scare', line: '들리지? 아래에서 우리 이름을 부르고 있잖아.', mod: { stressTaken: 0.2 } },
    frenzy: { name: '날뜀', desc: '피해 +10%, 회피 −8. 가끔 멋대로 공격한다', act: 'rage', line: '다 부숴 버리면 조용해지겠지!', mod: { dmg: 0.1, dodge: -8 } },
  };
  const VIRTUES = {
    clear: { name: '맑은 눈', desc: '명중 +10, 치명타 +5', line: '보여. 저것도 결국 살아 있는 것뿐이야.', mod: { acc: 10, crit: 5 } },
    firm: { name: '굳은 손', desc: '피해 +20%, 방어 +10%', line: '여기까지 왔으면, 끝까지 간다.', mod: { dmg: 0.2, prot: 0.1 } },
  };

  /* 사건 선택지: need = 필요한 아이템, chance = 성공 확률(%), 효과는 run.js의 applyEffects 참고 */
  const EVENTS = {
    confess: {
      title: '유리 고해소', prop: 'booth',
      text: '금 간 유리 칸막이 너머에 아무도 없다. 그런데도 의자는 따뜻하고, 유리에는 안쪽에서 닦아 낸 손자국이 있다.',
      choices: [
        { label: '등불을 놓고 털어놓는다', hint: '등불 −8 · 전원 스트레스 −12', fx: { light: -8, stressAll: -12 }, result: '말은 유리에 김으로 맺혔다가 사라졌다. 조금 가벼워졌다.' },
        { label: '유리를 깨고 안을 뒤진다', hint: '60%: 유물 1개 · 40%: 전원 스트레스 +10, 체력 −3', chance: 60, fx: { relic: 1 }, bad: { stressAll: 10, hpAll: -3 },
          result: '파편 밑에서 쓸 만한 것을 찾았다.', badResult: '깨진 유리마다 다른 얼굴이 비쳤다. 우리 얼굴은 아니었다.' },
        { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '뒤에서 의자가 삐걱였다. 아무도 돌아보지 않았다.' },
      ],
    },
    cellar: {
      title: '소금 창고', prop: 'sacks',
      text: '터진 자루에서 소금이 모래시계처럼 흘러내린다. 자루 몇 개는 안에서 숨을 쉬는 것처럼 부풀었다 꺼진다.',
      choices: [
        { label: '자루를 가른다', hint: '70%: 은화 +35 · 30%: 전원 체력 −4', chance: 70, fx: { silver: 35 }, bad: { hpAll: -4 }, result: '소금 속에 묻어 둔 은화 주머니가 나왔다.', badResult: '자루가 터지며 소금 결정이 칼날처럼 튀었다.' },
        { label: '선반의 붕대만 챙긴다', hint: '붕대 +1 · 등불 −5', fx: { item: { bandage: 1 }, light: -5 }, result: '짠내가 밴 붕대였지만 쓸 만했다.' },
        { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '등 뒤에서 자루들이 일제히 숨을 내쉬었다.' },
      ],
    },
    letter: {
      title: '벽 속의 편지', prop: 'wall',
      text: '벽돌 틈마다 편지가 꽂혀 있다. 받는 이는 모두 소금목 주민이고, 보낸 이의 이름은 물에 번져 읽을 수 없다.',
      choices: [
        { label: '모아서 마을에 전하기로 한다', hint: '은화 +20 · 전원 스트레스 +5', fx: { silver: 20, stressAll: 5 }, result: '편지 뭉치는 보기보다 무거웠다. 누군가는 값을 치를 것이다.' },
        { label: '한 통을 소리 내어 읽는다', hint: '전원 스트레스 −10 · 등불 −6', fx: { stressAll: -10, light: -6 }, result: '별일 없는 안부였다. 그래서 다들 조금 웃었다.' },
        { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '종이 스치는 소리가 오래 따라왔다.' },
      ],
    },
    spring: {
      title: '거꾸로 떨어지는 샘', prop: 'spring',
      text: '물방울이 바닥에서 천장으로 떨어진다. 고인 물은 맑고, 밑바닥에 무언가 반짝인다.',
      choices: [
        { label: '물로 상처를 씻는다', hint: '전원 체력 +7 · 스트레스 +4', fx: { hpAll: 7, stressAll: 4 }, result: '상처는 닫혔지만 물맛이 오래 남았다. 누군가의 기억 같은 맛이었다.' },
        { label: '등유를 부어 물을 가른다', hint: '등유 −1 · 유물 1개', need: 'oil', fx: { item: { oil: -1 }, relic: 1 }, result: '기름을 피해 물이 갈라졌다. 바닥의 것을 건져 올렸다.' },
        { label: '지나친다', hint: '아무 일도 없다', fx: {}, result: '물소리가 한참 동안 머리 위를 따라왔다.' },
      ],
    },
    valve: {
      title: '마지막 황동 손잡이', prop: 'valve',
      text: '벽을 따라 늘어선 밸브 가운데 하나만 반짝인다. 손잡이에는 아직 누군가의 체온이 남아 있다.',
      choices: [
        { label: '끝까지 돌린다', hint: '등불 +25 · 전원 스트레스 +7', fx: { light: 25, stressAll: 7 }, result: '관 안쪽에서 길고 가느다란 비명이 새어 나왔다. 불꽃은 곧게 섰다.' },
        { label: '손잡이를 떼어 낸다', hint: '은화 +32 · 전원 체력 −3', fx: { silver: 32, hpAll: -3 }, result: '손바닥에 쇳가루가 박혔다. 이 정도 황동이면 제값을 받을 것이다.' },
        { label: '그대로 둔다', hint: '아무 일도 없다', fx: {}, result: '손잡이가 아주 조금, 저절로 돌아갔다.' },
      ],
    },
    coat: {
      title: '주인 없는 작업복', prop: 'sacks',
      text: '젖은 작업복 네 벌이 자루 위에 개켜져 있다. 소매 끝에서는 아직도 물이 똑똑 떨어진다.',
      choices: [
        { label: '안감을 뜯어 챙긴다', hint: '붕대 +2 · 전원 스트레스 +6', fx: { item: { bandage: 2 }, stressAll: 6 }, result: '안감마다 이름이 수놓여 있었다. 읽지 않으려고 애썼다.' },
        { label: '남은 온기에 몸을 기댄다', hint: '전원 체력 +5 · 등불 −10', fx: { hpAll: 5, light: -10 }, result: '옷은 사람보다 따뜻했다. 등불이 움츠러들었다.' },
        { label: '옷깃을 여며 준다', hint: '아무 일도 없다', fx: {}, result: '물방울 떨어지는 소리가 잠시 멎었다.' },
      ],
    },
    cistern: {
      title: '맑은 침전조', prop: 'spring',
      text: '바닥이 훤히 보이는 물이다. 거울처럼 깨끗한 수면에 비친 우리만 눈을 감고 있다.',
      choices: [
        { label: '얼굴을 씻는다', hint: '전원 스트레스 −18 · 체력 −2', fx: { stressAll: -18, hpAll: -2 }, result: '정신이 맑아졌다. 뺨에는 가는 금 같은 상처가 남았다.' },
        { label: '등유를 흘려 바닥을 살핀다', hint: '등유 −1 · 은화 +38', need: 'oil', fx: { item: { oil: -1 }, silver: 38 }, result: '기름막이 퍼지자 바닥에 박힌 은화가 모습을 드러냈다.' },
        { label: '물에서 멀어진다', hint: '아무 일도 없다', fx: {}, result: '물속의 우리가 한발 늦게 돌아섰다.' },
      ],
    },
    ledger: {
      title: '끝나지 않은 근무표', prop: 'wall',
      text: '마지막 줄에 오늘 날짜가 적혀 있다. 서명란 네 칸은 비어 있다.',
      choices: [
        { label: '이름을 적고 품삯을 받는다', hint: '은화 +45 · 전원 스트레스 +12', fx: { silver: 45, stressAll: 12 }, result: '벽 너머에서 도장 찍는 소리가 네 번 났다.' },
        { label: '근무표를 태운다', hint: '전원 스트레스 −16 · 등불 −12', fx: { stressAll: -16, light: -12 }, result: '종이가 재가 되자 복도 끝의 발소리도 사라졌다.' },
        { label: '읽지 않은 척한다', hint: '아무 일도 없다', fx: {}, result: '빈칸 하나에 잉크가 번지기 시작했다.' },
      ],
    },
    breath: {
      title: '관 속의 들숨', prop: 'valve',
      text: '작은 구멍으로 공기가 빨려 들어간다. 귀를 대면 잠든 사람처럼 고르게 숨 쉬는 소리가 난다.',
      choices: [
        { label: '붕대로 구멍을 막는다', hint: '붕대 −1 · 전원 스트레스 −20', need: 'bandage', fx: { item: { bandage: -1 }, stressAll: -20 }, result: '천이 천천히 부풀어 올랐다. 이제는 아무 소리도 들리지 않는다.' },
        { label: '같은 박자로 숨을 쉰다', hint: '65%: 등불 +20, 전원 스트레스 −10 · 35%: 전원 체력 −4, 스트레스 +8', chance: 65, fx: { light: 20, stressAll: -10 }, bad: { hpAll: -4, stressAll: 8 }, result: '불빛이 호흡에 맞춰 살아났다.', badResult: '네 사람이 동시에 검은 물을 토했다.' },
        { label: '발걸음을 재촉한다', hint: '아무 일도 없다', fx: {}, result: '뒤에서 한 번 더 깊은 숨을 들이마셨다.' },
      ],
    },
    locker: {
      title: '밀봉된 공구 자루', prop: 'sacks',
      text: '꼬리표의 경고문은 거의 지워졌다. 마지막 두 글자만 남아 있다. ‘반납’.',
      choices: [
        { label: '녹슨 잠금쇠를 비튼다', hint: '60%: 유물 1개 · 40%: 전원 체력 −5, 등불 −8', chance: 60, fx: { relic: 1 }, bad: { hpAll: -5, light: -8 }, result: '안에는 아직 작동하는 물건이 있었다.', badResult: '잠금쇠가 산산이 부서지며 튀었다.' },
        { label: '뜨거운 차로 자물쇠를 녹인다', hint: '검은 차 −1 · 등유 +1 · 은화 +12', need: 'tea', fx: { item: { tea: -1, oil: 1 }, silver: 12 }, result: '차 향이 빠져나간 자리에 기름 냄새가 들어찼다.' },
        { label: '그대로 묶어 둔다', hint: '아무 일도 없다', fx: {}, result: '안쪽에서 두 번 두드리는 소리가 났다.' },
      ],
    },
    shelf: {
      title: '대답하는 책장', prop: 'wall',
      text: '벽 틈에 꽂힌 책 한 권의 등이 따뜻하다. 펼치면 방금 우리가 나눈 말이 적혀 있다.',
      choices: [
        { label: '다음 장을 읽는다', hint: '50%: 전원 스트레스 −22 · 50%: 전원 스트레스 +10', chance: 50, fx: { stressAll: -22 }, bad: { stressAll: 10 }, result: '다음 장에는 무사히 돌아간 이야기가 적혀 있었다.', badResult: '다음 장에는 세 사람의 이름만 있었다.' },
        { label: '책장을 뜯어 불쏘시개로 쓴다', hint: '등불 +18 · 전원 스트레스 +5', fx: { light: 18, stressAll: 5 }, result: '글자들이 먼저 타고 종이는 나중에 탔다.' },
        { label: '덮어 둔다', hint: '아무 일도 없다', fx: {}, result: '책장 안쪽에서 펜 긁는 소리가 이어졌다.' },
      ],
    },
    lens: {
      title: '금 간 등렌즈', prop: 'booth',
      text: '사람 키만 한 렌즈가 어둠을 한 점에 모으고 있다. 그 점만은 아무리 비춰도 밝아지지 않는다.',
      choices: [
        { label: '렌즈를 등불 쪽으로 돌린다', hint: '등불 +30 · 전원 체력 −4', fx: { light: 30, hpAll: -4 }, result: '빛이 돌아왔다. 살갗이 그슬릴 만큼 한꺼번에.' },
        { label: '등불을 바치고 조각을 떼어 낸다', hint: '등불 −20 · 유물 1개', fx: { light: -20, relic: 1 }, result: '불꽃이 유리 속으로 빨려 들어가고, 조각 하나가 손에 남았다.' },
        { label: '눈을 돌린다', hint: '아무 일도 없다', fx: {}, result: '눈을 감아도 그 점은 한동안 보였다.' },
      ],
    },
    rest: {
      title: '마지막 층계참', prop: 'camp',
      text: '아래에서 빛이 아니라 어둠이 새어 나온다. 숨을 고를 시간은 한 번뿐이다.',
      choices: [
        { label: '상처를 돌본다', hint: '전원 최대 체력의 45% 회복', fx: { hpPct: 0.45 }, result: '실과 술과 욕설. 그것으로 충분했다.' },
        { label: '서로의 이름을 부른다', hint: '전원 스트레스 −45', fx: { stressAll: -45 }, result: '이름을 부르면 대답이 돌아왔다. 넷 다, 아직은.' },
        { label: '등불을 손질한다', hint: '등불 +35 · 유물 「벼린 유리」가 없으면 획득', fx: { light: 35, relicId: 'glass' }, result: '그을음을 닦고 렌즈를 갈았다. 남은 유리로는 날을 세웠다.' },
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
    shallow: { name: '젖은 층계', depth: '얕은 층', power: 1, bonus: 40, need: null, info: '방 10개 안팎 · 쉼터', goal: '붉은 방의 무리를 쓰러뜨린다',
      desc: '물이 차오르다 만 위쪽 계단. 얕다고 얕보고 내려간 이들의 신발이 층계참마다 놓여 있다.',
      hall: { battle: 12, event: 15 },
      pools: { battle: ['first', 'pack', 'brine', 'steps'], goal: ['tide', 'knell'], hallBattle: ['drip', 'fang', 'husk'], event: ['confess', 'cellar', 'letter', 'spring', 'coat'] },
      maps: [ // 어느 길로 가도 목표까지 전투 셋을 지난다
        { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 battle', 'D 3 0 empty', 'E 1 2 event', 'F 2 2 battle', 'H 3 2 event', 'I 3 1 battle', 'J 4 1 rest', 'G 5 1 goal'],
          halls: 'S-A A-B A-E B-C C-D D-I E-F F-H H-I I-J J-G' },
        { rooms: ['S 0 0 start', 'A 1 0 event', 'B 1 1 battle', 'C 0 1 empty', 'D 2 1 event', 'E 2 0 battle', 'F 3 0 rest', 'H 1 2 event', 'I 2 2 battle', 'K 3 2 event', 'L 3 1 battle', 'G 4 1 goal'],
          halls: 'S-A S-C A-B C-B B-D B-H D-E E-F F-L D-I H-I I-K K-L L-G' },
      ] },
    archive: { name: '가라앉은 서고', depth: '중간 층', power: 1.15, bonus: 70, need: 'shallow', info: '방 14개 안팎 · 쉼터 · 강적', goal: '붉은 방의 무리를 쓰러뜨린다',
      desc: '칠천 년 전쟁의 기록이 물에 잠긴 곳. 더 아래로 가는 승강기가 이 안에 있다.',
      hall: { battle: 12, event: 14 },
      pools: { battle: ['kennel', 'mourners', 'stacks', 'choir', 'vigil'], goal: ['curator'], hallBattle: ['drip', 'fang', 'husk'], event: ['confess', 'letter', 'ledger', 'locker', 'shelf', 'spring'] },
      maps: [ // 가운데를 강적이 막고 있고, 그 뒤에 쉼터가 있다
        { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 battle', 'D 3 0 event', 'F 1 2 empty', 'H 2 2 battle', 'I 3 2 event', 'K 3 1 elite=wall', 'L 4 1 rest', 'M 4 0 event', 'O 5 0 empty', 'N 5 1 battle', 'G 6 1 goal'],
          halls: 'S-A A-B B-C C-D D-K A-F F-H H-I I-K K-L L-M M-O O-N L-N N-G' },
        { rooms: ['S 0 0 start', 'A 1 0 battle', 'B 1 1 event', 'C 2 0 event', 'I 3 0 battle', 'D 2 1 battle', 'F 1 2 event', 'E 2 2 empty', 'H 3 1 elite=hard', 'K 4 1 rest', 'L 4 2 event', 'M 5 2 event', 'N 5 1 battle', 'G 6 1 goal'],
          halls: 'S-A A-B A-C C-I I-H B-D D-H B-F F-E E-D H-K K-L L-M M-N K-N N-G' },
      ] },
    pump: { name: '숨골 양수장', depth: '기계 층', power: 1.35, bonus: 85, need: 'archive', info: '방 12개 안팎 · 쉼터 · 중간 보스', goal: '「숨통지기」를 쓰러뜨린다',
      desc: '아래층에 고인 물을 퍼 올리던 기계들이 아직 움직인다. 물이 빠진 관마다 숨소리가 남았다. 심부로 가는 문을 숨통지기가 막고 있다.',
      hall: { battle: 14, event: 20 },
      pools: { battle: ['nightshift', 'chainworks', 'drain', 'brood'], hallBattle: ['filter', 'gauge'], event: ['valve', 'coat', 'cistern', 'ledger', 'breath', 'locker'] },
      maps: [ // 가운데는 강적이 지키는 지름길, 위는 쉼터가 있는 돌아가는 길, 아래는 얻을 것이 있는 곁길
        { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 event', 'D 3 0 battle', 'E 4 0 rest', 'F 2 1 elite=pressure', 'H 3 1 empty', 'I 4 1 battle', 'J 2 2 event', 'K 3 2 battle', 'G 5 1 goal=lung'],
          halls: 'S-A A-B B-C C-D D-E E-I A-F F-H H-I F-J J-K K-H I-G' },
        { rooms: ['S 0 1 start', 'A 1 1 event', 'B 1 0 battle', 'C 2 0 empty', 'D 3 0 rest', 'E 4 0 battle', 'F 2 1 elite=pressure', 'H 3 1 event', 'I 4 1 battle', 'J 1 2 event', 'K 2 2 battle', 'G 5 1 goal=lung'],
          halls: 'S-A A-B B-C C-D D-E E-I A-F F-H H-I A-J J-K K-F I-G' },
      ] },
    deep: { name: '봉인의 문턱', depth: '심부', power: 1.4, bonus: 0, need: 'pump', info: '방 12개 안팎 · 쉼터 · 보스', goal: '「등을 삼킨 자」를 쓰러뜨린다',
      desc: '봉인에서 새는 빛을 받아먹고 자란 「등을 삼킨 자」가 지킨다. 그 뒤로 금이 간 문이 하나 보인다.',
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
      gate: { name: '봉인의 틈', desc: '땅에 뚫린 아가리. 함께 갈 넷과 갈 곳을 정해 내려간다.' },
      inn: { name: '마른 이불 여관', desc: '창문이 전부 육지 쪽으로 나 있는 여관. 스트레스를 덜어 낸다.', cost: 60, up: '한 번에 줄이는 스트레스 50 → 85' },
      clinic: { name: '치료소', desc: '몸과 마음의 터진 곳을 꿰맨다. 체력과 붕괴한 마음을 치료한다.', cost: 60, up: '모든 치료비 절반' },
      forge: { name: '대장간', desc: '소금에 삭은 쇠를 다시 벼린다. 장비 강화는 그 영웅에게 영구히 남는다.', cost: 70, up: '장비를 3단계까지 강화' },
      shop: { name: '난파 잡화점', desc: '바다가 돌려준 물건을 판다. 소모품은 한 종류에 4개까지 들 수 있다.', cost: 45, up: '모든 물건값 −4' },
      board: { name: '이름 없는 부두', desc: '갈 곳 없는 떠돌이들이 배를 기다린다. 새 동료를 맞는다. 네 명이 안 되면 품삯을 받지 않는다.', cost: 50, up: '찾아오는 떠돌이 +1, 무기 1단계를 지닌 채 온다' },
    },
  };

  YD.data = { EXPEDITIONS, FLOOR, TOWN, LIGHT, VIRTUES, RULES, SKILLS, COMMON, HEROES, PARTY, FOE_SKILLS, FOES, RANK, TRAITS, ENCOUNTERS, ITEMS, RELICS, CRACKS, EVENTS, HALL };
})(typeof window !== 'undefined' ? window : globalThis);
