// 콘텐츠 정의: 수치·문장은 여기만 고치면 됩니다. 규칙은 battle.js / run.js 참고.
(function (root) {
  const YD = (root.YD = root.YD || {});

  // 게임 전체 규칙 상수
  const RULES = {
    startLight: 80,
    lightPerUnit: 0.1, // 이동 거리 1당 등불 소모
    dark: 26, // 미만이면 어둠: 걸을 때도 스트레스를 받는다
    foeDamage: 1.2, // 난이도: 적 피해 배율
    foeStress: 1.2, // 난이도: 적이 주는 스트레스 배율
    breakStress: 100, // 넘으면 붕괴 또는 각성
    maxStress: 200, // 닿으면 심장마비
    virtueChance: 25, // 각성 확률(%)
    crackActs: 33, // 붕괴한 사람이 차례마다 제멋대로 굴 확률(%)
    deathResist: 67, // 사경에서 피해를 받고도 버틸 확률(%)
    corpseRounds: 3, // 시체가 남는 라운드
    fleeChance: 70, // 퇴각 성공 확률(%)
    fatigueRound: 10, // 이 라운드부터 매 라운드 추가 스트레스 (무한 지연 방지)
    fatigueStress: 10,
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
    // 공용
    move: { name: '자리 이동', from: [1, 2, 3, 4], side: 'ally', ranks: [1, 2, 3, 4], swap: true, common: true,
      desc: '바로 옆 동료와 자리를 바꾼다. 차례를 쓴다.' },
    pass: { name: '넘기기', from: [1, 2, 3, 4], side: 'self', ranks: [1, 2, 3, 4], common: true,
      desc: '아무것도 하지 않고 차례를 넘긴다.' },
  };
  const COMMON = ['move', 'pass'];

  // blow: 때릴 때 남는 자국 모양 (blunt·slash·fire, js/fx.js)
  // res: 저항(%) / dmg: 무기 피해 / prot: 방어(받는 피해 감소 비율)
  const HEROES = {
    gate: { name: '오르한', blow: 'blunt', role: '문지기', tip: '문짝을 방패로 든 듬직한 문지기. 앞열을 지킨다. 적을 기절시키고 동료를 대신해 맞는다.', hp: 34, dmg: [6, 11], speed: 2, dodge: 5, prot: 0.1, crit: 4, skills: ['latch', 'bash', 'door', 'knock'], res: { stun: 40, bleed: 35, blight: 35, move: 60 } },
    hook: { name: '베카', blow: 'slash', role: '갈고리꾼', tip: '능청스러운 부두 싸움꾼. 출혈과 표식 공격. 뒷열의 적을 끌어낸다.', hp: 25, dmg: [5, 10], speed: 6, dodge: 12, prot: 0, crit: 6, skills: ['slash', 'reap', 'hook', 'sweep'], res: { stun: 30, bleed: 30, blight: 30, move: 40 } },
    lamp: { name: '이스마', blow: 'fire', role: '등지기', tip: '며칠째 잠들지 못한 등지기. 표식과 기절, 등불을 태우는 원거리 공격, 스트레스 회복.', hp: 22, dmg: [4, 8], speed: 4, dodge: 10, prot: 0, crit: 5, skills: ['wick', 'shine', 'flare', 'ember'], res: { stun: 30, bleed: 30, blight: 40, move: 30 } },
    sew: { name: '노엘', blow: 'slash', role: '봉합사', tip: '겁이 많아도 물러서지 않는 봉합사. 치료와 부식. 사경에 빠진 동료를 건져 낸다.', hp: 23, dmg: [4, 8], speed: 5, dodge: 10, prot: 0, crit: 5, skills: ['suture', 'incense', 'acid', 'jab'], res: { stun: 25, bleed: 40, blight: 50, move: 30 } },
  };
  const PARTY = ['gate', 'hook', 'lamp', 'sew'];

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
    blackout: { name: '검은 섬광', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 95, crit: 5, dmg: [6, 10], stress: 14, w: 0 },
  };

  const FOES = {
    wax: { name: '밀랍 망자', blow: 'blunt', hp: 17, speed: 2, dodge: 0, prot: 0.1, skills: ['punch', 'spew'], res: { stun: 25, bleed: 60, blight: 10, move: 25 }, tip: '앞의 두 열을 때린다. 피가 적어 출혈에 강하고 부식에 약하다.' },
    moth: { name: '심지 나방', blow: 'fire', hp: 10, speed: 8, dodge: 16, prot: 0, skills: ['dust', 'lick'], res: { stun: 20, bleed: 20, blight: 20, move: 10 }, tip: '뒤에서 스트레스를 올리고 등불을 핥는다. 1열로 끌어내면 날갯짓을 못 한다.' },
    hound: { name: '소금 사냥개', blow: 'slash', hp: 14, speed: 6, dodge: 10, prot: 0, skills: ['bite', 'leap'], res: { stun: 25, bleed: 10, blight: 40, move: 30 }, tip: '1~3열의 약한 동료를 물어 출혈시킨다.' },
    bell: { name: '종치기', blow: 'blunt', hp: 17, speed: 4, dodge: 4, prot: 0, skills: ['raise', 'cane'], res: { stun: 30, bleed: 25, blight: 30, move: 30 }, tip: '종을 든 다음 차례에 전원의 스트레스를 올린다. 기절이나 이동으로 끊어라.' },
    shell: { name: '껍데기 파수', blow: 'blunt', hp: 24, speed: 1, dodge: 0, prot: 0.4, skills: ['ram', 'shellup'], res: { stun: 45, bleed: 50, blight: 10, move: 60 }, tip: '방어가 높다. 방어를 무시하는 부식이 잘 통한다. 대열을 흩뜨린다.' },
    boss: { name: '등을 삼킨 자', blow: 'slash', hp: 105, speed: 5, dodge: 5, prot: 0.15, boss: true, skills: ['claw', 'gaze', 'swallow'], res: { stun: 200, bleed: 45, blight: 45, move: 200 },
      // 라운드마다 [첫 행동, 마지막 행동]
      pattern: [['claw', 'gaze'], ['gather', 'blackout'], ['swallow', 'claw']],
      tip: '한 라운드에 두 번 행동한다. 밀리거나 기절하지 않는다. 어둠을 들이마실 때 그 라운드 안에 피해 18을 주면 끊긴다.' },
  };

  // silver = 이겼을 때 줍는 은화
  const ENCOUNTERS = {
    drip: { name: '물 새는 층계', silver: 18, foes: ['wax', 'moth'] },
    fang: { name: '소금 묻은 이빨', silver: 20, foes: ['hound', 'wax'] },
    husk: { name: '껍데기 문지방', silver: 22, foes: ['shell', 'moth'] },
    pack: { name: '껍데기와 사냥개', silver: 28, foes: ['shell', 'hound', 'moth'] },
    choir: { name: '서가의 조문객', silver: 30, foes: ['wax', 'bell', 'moth'] },
    vigil: { name: '두 겹의 밀랍', silver: 28, foes: ['wax', 'wax', 'bell'] },
    wall: { name: '서고를 막은 무리', silver: 45, foes: ['shell', 'hound', 'hound', 'bell'], relics: true, picks: 2 },
    first: { name: '젖은 계단의 무리', silver: 25, foes: ['wax', 'hound', 'moth'] },
    hard: { name: '무너진 층의 장례 행렬', silver: 45, foes: ['shell', 'wax', 'bell', 'moth'], relics: true, picks: 2 },
    easy: { name: '회랑의 사냥개', silver: 30, foes: ['hound', 'hound', 'bell'] },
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
  const EXPEDITIONS = {
    shallow: { name: '젖은 층계', depth: '얕은 층', power: 0.9, bonus: 40, need: null, info: '방 7개 안팎', goal: '붉은 방의 무리를 쓰러뜨린다',
      desc: '물이 차오르다 만 위쪽 계단. 몸을 풀고 은화를 모으기에 알맞다.',
      hall: { battle: 15, event: 15 },
      pools: { battle: ['drip', 'fang', 'husk'], goal: ['first', 'pack'], hallBattle: ['drip', 'fang'], event: ['confess', 'cellar', 'letter', 'spring'] },
      maps: [
        { rooms: ['S 0 1 start', 'A 1 1 event', 'B 2 1 battle', 'C 1 0 empty', 'D 2 0 event', 'E 3 0 battle', 'F 2 2 event', 'G 3 1 goal'],
          halls: 'S-A A-B A-C C-D D-E B-F B-G E-G' },
        { rooms: ['S 0 0 start', 'A 1 0 battle', 'B 1 1 empty', 'C 0 1 event', 'D 2 1 event', 'E 1 2 battle', 'F 2 2 event', 'G 3 1 goal'],
          halls: 'S-A S-C A-B C-B B-D B-E E-F D-F D-G' },
      ] },
    archive: { name: '가라앉은 서고', depth: '중간 층', power: 1.05, bonus: 70, need: 'shallow', info: '방 11개 안팎 · 쉼터', goal: '붉은 방의 무리를 쓰러뜨린다',
      desc: '등대지기들의 기록이 잠긴 곳. 심부로 가는 문이 이 안에 있다.',
      hall: { battle: 14, event: 14 },
      pools: { battle: ['pack', 'choir', 'vigil', 'first'], goal: ['wall'], hallBattle: ['drip', 'fang', 'husk'], event: ['confess', 'cellar', 'letter', 'spring'] },
      maps: [
        { rooms: ['S 0 1 start', 'A 1 1 battle', 'B 1 0 event', 'C 2 0 empty', 'D 2 1 event', 'E 3 1 battle', 'F 3 0 event', 'H 2 2 battle', 'I 3 2 rest', 'J 4 1 empty', 'K 4 0 event', 'G 5 1 goal'],
          halls: 'S-A A-B B-C C-F C-D A-D D-E F-E D-H H-I I-E E-J F-K K-J J-G' },
        { rooms: ['S 0 2 start', 'A 1 2 event', 'B 1 1 battle', 'C 2 2 battle', 'D 2 1 empty', 'E 2 0 event', 'F 3 2 rest', 'H 3 1 battle', 'I 3 0 empty', 'J 4 0 event', 'K 4 1 event', 'G 5 1 goal'],
          halls: 'S-A A-B A-C B-D C-D D-E C-F F-H D-H E-I I-J J-K H-K K-G' },
      ] },
    deep: { name: '뒤집힌 등실', depth: '심부', power: 1.3, bonus: 0, need: 'archive', info: '방 12개 안팎 · 쉼터 · 보스', goal: '「등을 삼킨 자」를 쓰러뜨린다',
      desc: '「등을 삼킨 자」가 있는 맨 아래. 쓰러뜨리면 모든 것이 끝난다.',
      hall: { battle: 8, event: 14 },
      pools: { battle: ['first', 'pack', 'easy'], hallBattle: ['drip', 'fang', 'husk'], event: ['confess', 'cellar', 'letter', 'spring'] },
      maps: [
        { rooms: ['S 0 1 start', 'A 1 1 battle=first', 'B 1 2 event', 'C 2 1 event=confess', 'D 2 0 elite=hard', 'E 3 0 event', 'F 2 2 event=spring', 'H 3 2 battle=easy', 'I 4 2 empty', 'J 4 0 empty', 'K 4 1 rest', 'L 5 1 empty', 'G 6 1 goal=boss'],
          halls: 'S-A A-B A-C C-D D-E E-J J-K C-F B-F F-H H-I I-K K-L L-G' },
      ] },
  };

  // 마을 '소금목'
  const TOWN = {
    nights: 8, startSilver: 60, partySize: 4, rosterMax: 10, recruits: 2, itemMax: 4, relicPrice: 12, weaponDmg: 0.12, mailHp: 4,
    cost: { rest: 14, heal: 10, crack: 30, hire: 25, gear: [35, 55, 80], items: { oil: 14, bandage: 12, tea: 12 } },
    names: ['마렌', '도겐', '실비오', '우르', '페트라', '한스크', '일로', '카린', '토마르', '베스나', '루카', '오딜', '겔다', '니콜로', '아스트', '므네', '로웬', '타샤', '빌모스', '요나'],
    buildings: {
      gate: { name: '등대 입구', desc: '땅에 뚫린 아가리. 함께 갈 넷과 갈 곳을 정해 내려간다.' },
      inn: { name: '마른 이불 여관', desc: '창문이 전부 육지 쪽으로 나 있는 여관. 스트레스를 덜어 낸다.', cost: 60, up: '한 번에 줄이는 스트레스 50 → 85' },
      clinic: { name: '봉합소', desc: '몸과 마음의 터진 곳을 꿰맨다. 체력과 붕괴한 마음을 치료한다.', cost: 60, up: '모든 치료비 절반' },
      forge: { name: '숫돌집', desc: '소금에 삭은 쇠를 다시 벼린다. 장비 강화는 그 영웅에게 영구히 남는다.', cost: 70, up: '장비를 3단계까지 강화' },
      shop: { name: '난파 잡화점', desc: '바다가 돌려준 물건을 판다. 소모품은 한 종류에 4개까지 들 수 있다.', cost: 45, up: '모든 물건값 −4' },
      board: { name: '이름 없는 부두', desc: '갈 곳 없는 떠돌이들이 배를 기다린다. 새 동료를 맞는다. 네 명이 안 되면 품삯을 받지 않는다.', cost: 50, up: '찾아오는 떠돌이 +1, 무기 1단계를 지닌 채 온다' },
    },
  };

  YD.data = { EXPEDITIONS, TOWN, LIGHT, VIRTUES, RULES, SKILLS, COMMON, HEROES, PARTY, FOE_SKILLS, FOES, ENCOUNTERS, ITEMS, RELICS, CRACKS, EVENTS, HALL };
})(typeof window !== 'undefined' ? window : globalThis);
