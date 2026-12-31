// 체험판 1 (?testType1): 장비를 골라 싸우는 전투의 규칙. 화면은 trial1-ui.js. 본 게임과 저장을 건드리지 않는다.
(function (root) {
  const POWER = 4, DOOR = [67, 50, 33], NEED = [6, 7, 9], CAP = 15, CRIT = 10;
  // 조절값(ai.cjs로 재어 정했다). wall 막았을 때 남는 피해, back 받아치면 돌려받는 힘, gain 소리를 받아쳤을 때 더 얻는 힘, tired 휘청일 때 잃는 힘,
  // arrow 되쏘는 화살, smash 한 방을 되받는 피해, floor 아무리 쓰러져도 남는 힘, rage 이 차례부터 적이 점점 거칠어진다
  const K = { wall: 0.3, back: 1, gain: 1, tired: 1, arrow: [14, 18], smash: [12, 16], floor: 2, rage: 8, fury: 0.15, habit: 0.75, amb: 0.6, grip: false, keep: true }; // habit 버릇대로 노릴 확률, amb 기습 피해, grip 기습에도 물고 늘어지는가, keep 기습한 뒤 적의 순서를 처음부터
  const sk = (name, cost, to, desc, o) => Object.assign({ name, cost, to, desc }, o);
  // to: foe 적 하나, foes 적 전체, ally 동료 하나, other 자신을 뺀 동료, me·all 고를 대상 없음
  const GEAR = {
    w_great: { own: 'knight', name: '성스러운 브로드 소드', short: '브로드 소드', kind: 'slash', skills: [
      sk('대검 베기', 2, 'foe', '큰 피해', { dmg: [10, 14], acc: 92, melee: 1 }), sk('크게 휘두르기', 3, 'foes', '적 전체 공격', { dmg: [6, 9], acc: 90, melee: 1 })] },
    w_bar: { own: 'knight', name: '이름난 우드 메이스', short: '우드 메이스', kind: 'blunt', skills: [
      sk('빗장 후리기', 1, 'foe', '비틀거림', { dmg: [3, 5], acc: 94, melee: 1, stagger: 1 }), sk('내려찍기', 2, 'foe', '묵직한 한 방', { dmg: [9, 13], acc: 90, melee: 1 })] },
    w_hinge: { own: 'knight', name: '신령한 문짝 망치', short: '문짝 망치', kind: 'blunt', skills: [
      sk('문짝 내려치기', 2, 'foe', '큰 피해, 비틀거림', { dmg: [8, 12], acc: 88, melee: 1, stagger: 1 }), sk('쾅 닫기', 3, 'foes', '적 전체 공격 · 비틀거림', { dmg: [4, 7], acc: 90, melee: 1, stagger: 1 })] },
    w_lance: { own: 'knight', name: '요사스러운 랜스', short: '랜스', kind: 'pierce', mul: 1.2, skills: [
      sk('꿰기', 1, 'foe', '후열에서도 피해 감소 없음', { dmg: [5, 7], acc: 92, walk: 1 }), sk('돌격', 2, 'foe', '아주 큰 피해 · 낮은 명중', { dmg: [12, 17], acc: 84, walk: 1 })] },
    a_plate: { own: 'knight', name: '스파이크 아머', strong: 'heavy', skills: [sk('막기', 1, 'me', '묵직한 공격 받아치기', { fx: 'stance' }), sk('막아서기', 1, 'other', '동료 보호 · 묵직한 공격 받아치기', { fx: 'guard' })] },
    c_coin: { own: 'knight', name: '럭키 코인', skills: [sk('동전 던지기', 1, 'all', '앞면이면 행동력 +3, 뒷면이면 꽝', { fx: 'coin' })] },
    w_twin: { own: 'rogue', name: '요사스러운 트윈 대거', short: '트윈 대거', kind: 'pierce', mul: 1.2, skills: [
      sk('연속 찌르기', 1, 'foe', '2회 공격', { dmg: [3, 5], hits: 2, acc: 95, melee: 1 }), sk('급소', 2, 'foe', '비틀거리는 적에게 반드시 치명타', { dmg: [8, 11], acc: 95, melee: 1, sure: 1 })] },
    w_venom: { own: 'rogue', name: '이름난 베놈 대거', short: '베놈 대거', kind: 'pierce', skills: [
      sk('독 바른 칼끝', 1, 'foe', '3턴간 독 3', { dmg: [3, 5], acc: 95, melee: 1, bleed: 3, tox: 1 }), sk('상처 헤집기', 2, 'foe', '독·출혈 대상 피해 +50%', { dmg: [9, 12], acc: 92, melee: 1, rot: 1 })] },
    w_sickle: { own: 'rogue', name: '신령한 시클', short: '시클', kind: 'slash', skills: [
      sk('낚아채기', 1, 'foe', '당겨 벤다', { dmg: [6, 9], acc: 92, melee: 1 }), sk('거두기', 2, 'foes', '적 전체 공격', { dmg: [5, 8], acc: 90, melee: 1 })] },
    a_shade: { own: 'rogue', name: '섀도 코트', strong: 'bite', skills: [sk('막기', 1, 'me', '무는 공격 받아치기', { fx: 'stance' }), sk('자리 교체', 1, 'ally', '', { fx: 'shift' })] },
    c_key: { own: 'rogue', name: '올드 키', skills: [sk('발 묶기', 1, 'foe', '이번 공격 피해를 절반으로', { fx: 'slow' })] },
    w_long: { own: 'archer', name: '이름난 롱 보우', short: '롱 보우', kind: 'arrow', skills: [
      sk('조준 사격', 1, 'foe', '한 발을 쏜다', { dmg: [6, 9], acc: 92 }), sk('꿰뚫는 화살', 2, 'foe', '3턴간 출혈 3', { dmg: [8, 12], acc: 90, bleed: 3 })] },
    w_fan: { own: 'archer', name: '신령한 윙 보우', short: '윙 보우', kind: 'arrow', skills: [
      sk('잇달아 쏘기', 1, 'foe', '2회 공격', { dmg: [3, 5], acc: 90, hits: 2 }), sk('화살비', 2, 'foes', '적 전체 공격', { dmg: [5, 8], acc: 88 })] },
    a_coat: { own: 'archer', name: '레인저 코트', strong: 'sweep', skills: [sk('막기', 1, 'me', '훑는 공격 받아치기', { fx: 'stance' }), sk('숨 고르기', 1, 'all', '다음 공격 피해 +50%', { fx: 'focus' })] },
    c_lens: { own: 'archer', name: '글라스 렌즈', skills: [sk('들여다보기', 1, 'foe', '노리는 대상 확인 · 받는 피해 +30%', { fx: 'weak' })] },
    w_bell: { own: 'priest', name: '캔들 스태프', kind: 'blunt', skills: [
      sk('촛대 내려치기', 1, 'foe', '비틀거림', { dmg: [2, 4], acc: 95, stagger: 1, walk: 1 }), sk('상처 여미기', 2, 'ally', '체력 회복 9~13', { fx: 'heal', heal: [9, 13] })] },
    w_iron: { own: 'priest', name: '이름난 아이언 로드', short: '아이언 로드', kind: 'blunt', skills: [
      sk('낙인', 1, 'foe', '맞으면 받는 피해 +30%', { dmg: [2, 4], acc: 95, brand: 1, walk: 1 }), sk('지져 막기', 2, 'ally', '체력 회복 9~12 · 막기 4', { fx: 'heal', heal: [9, 12], n: 4 })] },
    w_censer: { own: 'priest', name: '성스러운 향로', short: '향로', kind: 'blunt', skills: [
      sk('매운 연기', 1, 'foe', '2턴간 독 3', { dmg: [1, 2], acc: 95, bleed: 2, tox: 1, walk: 1 }), sk('향 피우기', 2, 'all', '동료 전체 체력 회복 2~4', { fx: 'healall', heal: [2, 4] })] },
    a_choir: { own: 'priest', name: '프리스트 로브', strong: 'sound', skills: [sk('막기', 1, 'me', '소리 공격 받아치기', { fx: 'stance' }), sk('합창', 2, 'all', '동료 전체 막기 4', { fx: 'choir', n: 4 })] },
    c_bell: { own: 'priest', name: '사일런트 벨', skills: [sk('곁을 지킨다', 1, 'ally', '사경에서 버틸 확률 +10%', { fx: 'watch' })] },
  };
  const g = (t, d, n, c, img, say) => ({ t, d, n, c, img, say });
  const HERO = {
    knight: { name: '로제트', role: '나이트', row: 'f', hp: 32, gear: ['w_great', 'a_plate', 'c_coin'], past: '1대 오르한 · 2대 힐다', nth: 3, trips: '아홉 번', grit: [
      g('스파이크 아머', '장비 능력', 4, 2, 'a_plate', '갑주가 마지막 한 방을 막아 줬다'), g('죽음의 그림자 1', '지난 탐험의 흔적', -5)] },
    rogue: { name: '핀', role: '도적', row: 'f', hp: 24, gear: ['w_twin', 'a_shade', 'c_key'], past: '1대 테오', nth: 2, trips: '네 번', grit: [
      g('올드 키', '장비 능력', 4, 2, 'c_key', '열쇠가 닫히던 문을 붙잡아 줬다'), g('핀과 트윈 대거의 유대', '함께한 탐험 네 번', 3, 3, 'w_twin', '탐험 네 번을 함께한 정이 핀을 살렸다'), g('「요사스러운」 트윈 대거', '접두사: 피해 +20%의 대가', -8, 0, 'w_twin')] },
    archer: { name: '실비', role: '궁수', row: 'b', hp: 24, gear: ['w_long', 'a_coat', 'c_lens'], past: '1대 마레 · 2대 요나', nth: 3, trips: '여섯 번', grit: [
      g('「이름난」 롱 보우', '접두사', 3, 1, 'w_long', '이름난 활이 이름값을 하며 실비를 살렸다'), g('실비와 롱 보우의 유대', '함께한 탐험 여섯 번', 5, 3, 'w_long', '탐험 여섯 번을 함께한 정이 실비를 살렸다'), g('죽음의 그림자 2', '지난 탐험의 흔적', -10)] },
    priest: { name: '아네사', role: '사제', row: 'b', hp: 26, gear: ['w_bell', 'a_choir', 'c_bell'], past: '1대 그레타', nth: 2, trips: '열두 번', grit: [
      g('그레타의 기억', '전 주인이 남긴 「마지막 버팀」', 6, 1, 'w_bell', '손 놓지 마. 그레타의 목소리였다'), g('아네사와 촛대의 유대', '함께한 탐험 열두 번', 7, 3, 'w_bell', '탐험 열두 번을 함께한 정이 아네사를 살렸다')] },
  };
  // 로제트의 무기 넷. 무기마다 기술, 접두사, 함께한 시간이 다르다
  const ARMS = {
    w_great: { trips: '아홉 번', past: '1대 오르한 · 2대 힐다', nth: 3, note: '큰 피해, 여럿 베기', grit: [g('「성스러운」 브로드 소드', '접두사', 5, 1, 'w_great', '성스러운 빛이 로제트를 살렸다'), g('로제트와 대검의 유대', '함께한 탐험 아홉 번', 6, 3, 'w_great', '탐험 아홉 번을 함께한 정이 로제트를 살렸다')] },
    w_bar: { trips: '세 번', past: '1대 힐다', nth: 2, note: '힘 덜 들이고 비틀거리게', grit: [g('「이름난」 우드 메이스', '접두사', 3, 1, 'w_bar', '이름난 무기가 이름값을 하며 로제트를 살렸다'), g('로제트와 방망이의 유대', '함께한 탐험 세 번', 2, 3, 'w_bar', '탐험 세 번을 함께한 정이 로제트를 살렸다')] },
    w_hinge: { trips: '두 번', past: '1대 보른', nth: 2, note: '적 전체 공격 · 비틀거림', grit: [g('「신령한」 문짝 망치', '접두사', 4, 1, 'w_hinge', '신령한 문짝이 닫히며 죽음을 막아 줬다'), g('로제트와 망치의 유대', '함께한 탐험 두 번', 1, 3, 'w_hinge', '탐험 두 번을 함께한 정이 로제트를 살렸다')] },
    w_lance: { trips: '한 번', past: '', nth: 1, note: '후열에서도 찌른다. 세지만 잘 죽는다', grit: [g('로제트와 랜스의 유대', '함께한 탐험 한 번', 1, 3, 'w_lance', '탐험 한 번을 함께한 정이 로제트를 살렸다'), g('「요사스러운」 랜스', '접두사: 피해 +20%의 대가', -8, 0, 'w_lance')] },
    // 핀의 무기 셋
    w_twin: { trips: '네 번', past: '1대 테오', nth: 2, note: '한 번에 두 번 찌른다. 세지만 잘 죽는다', grit: HERO.rogue.grit.slice(1) },
    w_venom: { trips: '여섯 번', past: '1대 테오', nth: 2, note: '독이 세 차례 갉아먹는다', grit: [g('핀과 베놈 대거의 유대', '함께한 탐험 여섯 번', 4, 3, 'w_venom', '탐험 여섯 번을 함께한 정이 핀을 살렸다'), g('「이름난」 베놈 대거', '접두사', 3, 1, 'w_venom', '이름난 무기가 이름값을 하며 핀을 살렸다')] },
    w_sickle: { trips: '두 번', past: '', nth: 1, note: '적 전체 공격', grit: [g('「신령한」 시클', '접두사', 4, 1, 'w_sickle', '신령한 낫이 핀 대신 어둠을 베었다'), g('핀과 시클의 유대', '함께한 탐험 두 번', 1, 3, 'w_sickle', '탐험 두 번을 함께한 정이 핀을 살렸다')] },
    // 실비의 활 둘, 아네사의 지팡이 셋
    w_long: { trips: '여섯 번', past: '1대 마레 · 2대 요나', nth: 3, note: '한 발이 묵직하다', grit: HERO.archer.grit.slice(0, 2) },
    w_fan: { trips: '두 번', past: '1대 마레', nth: 2, note: '두 발씩, 또는 모두에게', grit: [g('「신령한」 윙 보우', '접두사', 4, 1, 'w_fan', '신령한 활살이 실비를 감싸 줬다'), g('실비와 윙 보우의 유대', '함께한 탐험 두 번', 1, 3, 'w_fan', '탐험 두 번을 함께한 정이 실비를 살렸다')] },
    w_bell: { trips: '열두 번', past: '1대 그레타', nth: 2, note: '비틀거리게 하고 체력을 많이 채운다', grit: HERO.priest.grit },
    w_iron: { trips: '네 번', past: '1대 그레타', nth: 2, note: '약점을 찍고, 체력을 채우며 막는다', grit: [g('「이름난」 아이언 로드', '접두사', 3, 1, 'w_iron', '이름난 쇠가 이름값을 하며 아네사를 살렸다'), g('아네사와 인두의 유대', '함께한 탐험 네 번', 3, 3, 'w_iron', '탐험 네 번을 함께한 정이 아네사를 살렸다')] },
    w_censer: { trips: '한 번', past: '', nth: 1, note: '중독시키고, 모두의 체력을 채운다', grit: [g('「성스러운」 향로', '접두사', 5, 1, 'w_censer', '성스러운 향이 아네사를 살렸다'), g('아네사와 향로의 유대', '함께한 탐험 한 번', 1, 3, 'w_censer', '탐험 한 번을 함께한 정이 아네사를 살렸다')] },
  };
  const BASE = { knight: HERO.knight.grit, rogue: HERO.rogue.grit.slice(0, 1), archer: HERO.archer.grit.slice(2), priest: [] };
  function arm(id) { const a = ARMS[id], o = GEAR[id].own, H = HERO[o]; Object.assign(H, { gear: [id].concat(H.gear.slice(1)), past: a.past, nth: a.nth, trips: a.trips, grit: a.grit.concat(BASE[o]) }); }
  // 적의 차례표. f·b: 그 줄의 한 사람을 치고 옆으로 절반이 번진다, row: 앞뒤 가운데 한 줄, run: 줄을 훑으며 한 사람씩, one: 한 사람(hide면 누구인지 숨김), charge: 다음에 크게 친다, all: 전열을 치고 후열로 번진다, rally: 이번 피해 +30%
  // way: 공격의 갈래. 같은 갈래에 강한(strong) 갑옷으로 정면을 막으면 받아친다
  // bad: 막지 못하고 정면으로 맞으면 다음 차례에 겪는 일. pin 물려서 못 움직임, reel 힘 -1, deaf 명중 -30
  const FOE = {
    giant: { name: '물먹은 거인', pic: 'f_giant', hp: 48, kind: 'blunt', habit: 'grudge', plan: [{ n: '내려치기', to: 'f', dmg: [19, 23], way: 'heavy', bad: 'reel', fx: 'slam' }, { n: '주먹질', to: 'one', hide: 1, dmg: [21, 26], way: 'heavy', bad: 'reel', fx: 'punch' }, { n: '팔을 치켜든다', to: 'charge' }, { n: '땅 울리기', to: 'all', dmg: [23, 29], way: 'heavy', bad: 'reel', fx: 'quake' }] },
    hound: { name: '소금 사냥개', pic: 'hound', hp: 20, kind: 'slash', habit: 'weak', plan: [{ n: '물기', to: 'one', dmg: [15, 20], way: 'bite', bad: 'pin', fx: 'bite' }, { n: '훑기', to: 'row', run: 1, dmg: [11, 14], way: 'sweep', fx: 'run' }] },
    bell: { name: '종치기', pic: 'bell', hp: 20, kind: 'blunt', habit: 'fresh', plan: [{ n: '찢는 종소리', to: 'b', dmg: [14, 19], way: 'sound', bad: 'deaf', fx: 'ring' }, { n: '북돋는 종소리', to: 'rally' }] },
  };
  function rngOf(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function create(seed, ...ws) {
    ['w_great', 'w_twin', 'w_long', 'w_bell'].concat(ws).forEach((w) => ARMS[w] && arm(w));
    const S = { rnd: rngOf(seed), round: 0, pow: 0, used: {}, focus: false, over: null, rolls: 0, saved: 0, tired: 0, gain: 0, parried: false, parries: 0, fog: true }; // fog: 노리는 줄만 보인다(첫 장에서는 끈다)
    S.heroes = Object.keys(HERO).map((id) => ({ id, name: HERO[id].name, row: HERO[id].row, hp: HERO[id].hp, max: HERO[id].hp, door: false, held: 0, block: 0, guard: null, watch: 0, stance: false, still: false, pin: null, pinned: null, ring: false, deaf: false, edge: false, dead: false }));
    S.foes = Object.keys(FOE).map((id) => ({ id, name: FOE[id].name, hp: FOE[id].hp, max: FOE[id].hp, step: 0, foe: true, by: {}, grudge: null, bleed: 0, reel: false, dead: false }));
    begin(S); return S;
  }
  const rallied = (S) => living(S.foes).some((f) => f.act && f.act.to === 'rally');
  const living = (l) => l.filter((x) => !x.dead), find = (S, id) => S.heroes.concat(S.foes).find((x) => x.id === id);
  const int = (S, [a, b]) => a + Math.floor(S.rnd() * (b - a + 1));
  // 적의 버릇. pool: 노릴 수 있는 사람들, 돌려주는 것은 버릇이 가리키는 사람
  const HABIT = { grudge: '지난 턴 피해를 가장 많이 준 동료', weak: '체력이 가장 낮은 동료', fresh: '체력 비율이 가장 높은 동료' };
  const fav = (S, f, pool) => { const h = FOE[f.id].habit, top = (k) => pool.reduce((a, x) => (!a || k(x) > k(a) ? x : a), null); return !pool.length ? null : h === 'grudge' ? pool.find((x) => x.id === f.grudge) || null : h === 'weak' ? top((x) => -x.hp) : top((x) => x.hp / x.max); };
  const choose = (S, f, pool, rnd) => { const v = fav(S, f, pool); return !pool.length ? null : v && rnd() < K.habit ? v.id : pool[Math.floor(rnd() * pool.length)].id; };
  // 한 사람을 노리는데 아직 누구인지 모른다
  const dark = (S, f) => { const a = f.act; return !!a && !!a.dmg && !a.run && a.to !== 'all' && !f.seen && !!(a.hide || S.fog); };
  function begin(S) {
    S.round++; S.pow = Math.max(K.floor, POWER - S.heroes.filter((h) => h.dead || h.door).length - Math.min(K.tired, S.tired)) + S.gain; S.tired = S.gain = 0; S.parried = false; S.used = {}; S.focus = false;
    S.heroes.forEach((h) => { h.block = 0; h.guard = null; h.watch = 0; h.stance = h.still = false; h.pinned = h.pin; h.deaf = h.ring; h.pin = null; h.ring = false; });
    living(S.foes).forEach((f) => {
      const hot = Object.keys(f.by).sort((x, y) => f.by[y] - f.by[x])[0]; if (hot) f.grudge = hot; f.by = {};
      const p = FOE[f.id].plan[f.step % FOE[f.id].plan.length], l = living(S.heroes);
      f.act = Object.assign({}, p); f.stagger = f.reel; f.reel = f.weak = f.slow = f.seen = false;
      if (p.to === 'row') f.act.to = S.rnd() < 0.5 && l.some((h) => h.row === 'b') || !l.some((h) => h.row === 'f') ? 'b' : 'f'; // 사람이 있는 줄만 훑는다
      if (f.act.to === 'f' || f.act.to === 'b') { f.act.who = choose(S, f, l.filter((h) => h.row === p.to), S.rnd); }
      if (p.to === 'one') { f.act.who = choose(S, f, l, S.rnd); f.act.row = find(S, f.act.who).row; }
    });
    if (S.script) S.script(S); // 이야기에서 적의 수를 정해 둔다
  }
  const skillOf = (id, i) => GEAR[id].skills[i];
  // 물고 있는 적이 죽거나 비틀거리면 풀려난다
  const held = (S, h) => { const f = h.pinned && find(S, h.pinned); return !!f && !f.dead && !f.stagger; };
  function why(S, id, i) {
    const h = find(S, GEAR[id].own);
    return S.over ? '끝났다' : !HERO[h.id].gear.includes(id) ? '들고 있지 않다' : h.dead ? `${h.name}의 장비는 땅에 꽂혀 있다` : held(S, h) ? `${h.name}${(h.name.charCodeAt(h.name.length - 1) - 44032) % 28 ? '이' : '가'} 물려서 움직일 수 없다` : h.still ? `${h.name}${(h.name.charCodeAt(h.name.length - 1) - 44032) % 28 ? '은' : '는'} 막는 중이다` : S.used[id] ? '이번 차례에는 이미 썼다' : i !== undefined && skillOf(id, i).cost > S.pow ? '행동력이 부족해요' : '';
  }
  function targets(S, id, i) {
    const s = skillOf(id, i), own = GEAR[id].own;
    if (s.to === 'foe') return living(S.foes);
    if (s.to === 'ally') return living(S.heroes);
    return s.to === 'other' ? living(S.heroes).filter((h) => h.id !== own) : [];
  }
  // 이 공격을 정면으로 맞는 사람들(숨긴 노림수는 모른다)
  const front = (S, f) => { const a = f.act, l = living(S.heroes); return !a || !a.dmg || f.dead ? [] : a.to === 'all' ? l.filter((h) => h.row === 'f') : a.run ? l.filter((h) => h.row === a.to) : dark(S, f) ? [] : l.filter((h) => h.id === a.who); };
  // 이 갑옷 기술을 지금 쓰면 받아칠 수 있는 적
  function answer(S, id, i, to) {
    const s = skillOf(id, i), way = GEAR[id].strong, own = GEAR[id].own; if (!way || !/stance|guard/.test(s.fx)) return null;
    return living(S.foes).find((f) => f.act.way === way && front(S, f).some((h) => (s.fx === 'stance' ? h.id === own : h.id !== own && (!to || h.id === to)))) || null;
  }
  // 이 적을 때리면 얼마나 다치는가 (굴리기 전의 배율)
  function power(S, id, s, f) {
    const h = find(S, GEAR[id].own);
    return (GEAR[id].mul || 1) * (h.door ? 0.75 : 1) * (s.melee && h.row === 'b' ? 0.6 : 1) * (S.focus ? 1.5 : 1) * (f.stagger && !s.stagger ? 1.5 : 1) * (s.rot && f.bleed ? 1.5 : 1) * (f.weak ? 1.3 : 1);
  }
  const aim = (S, id, s) => s.acc - (find(S, GEAR[id].own).deaf ? 30 : 0);
  const guess = (S, id, i, f) => { const s = skillOf(id, i); if (!s.dmg) return null; const m = power(S, id, s, f) * ((s.sure && f.stagger) || find(S, GEAR[id].own).edge ? 1.5 : 1); return { lo: Math.round(s.dmg[0] * m) * (s.hits || 1), hi: Math.round(s.dmg[1] * m) * (s.hits || 1), acc: aim(S, id, s), link: !!f.stagger && !s.stagger }; };
  function hurtFoe(S, ev, f, n, o) {
    f.hp = Math.max(0, f.hp - n); ev.push(Object.assign({ t: 'hit', to: f.id, n, v: f.hp, hp: f.hp / f.max }, o));
    if (!f.hp) { f.dead = true; ev.push({ t: 'fall', to: f.id }); if (!living(S.foes).length) S.over = 'win'; }
  }
  function use(S, id, i, to) {
    if (why(S, id, i)) return null;
    const s = skillOf(id, i), h = find(S, GEAR[id].own), ok = targets(S, id, i), t = to && ok.find((x) => x.id === to);
    if (/foe$|ally|other/.test(s.to) && !t) return null;
    S.pow -= s.cost; S.used[id] = true;
    const ev = [{ t: 'use', gear: id, i, who: h.id, to: t ? t.id : null, melee: s.melee || s.walk, all: s.to === 'foes', atk: !!s.dmg }];
    if (s.dmg) {
      for (const f of s.to === 'foes' ? living(S.foes) : [t]) {
        const m = power(S, id, s, f), link = f.stagger && !s.stagger; let land = false;
        for (let k = 0; k < (s.hits || 1) && !f.dead; k++) {
          if (S.rnd() * 100 >= aim(S, id, s)) { ev.push({ t: 'miss', to: f.id }); continue; }
          land = true;
          const crit = h.edge || (s.sure && link) || S.rnd() * 100 < CRIT;
          const was = f.hp; hurtFoe(S, ev, f, Math.max(1, Math.round(int(S, s.dmg) * m * (crit ? 1.5 : 1))), { crit, link, kind: GEAR[id].kind }); f.by[h.id] = (f.by[h.id] || 0) + was - f.hp;
        }
        if (land && link) f.stagger = false;
        if (land && !f.dead && s.bleed) { f.bleed = s.bleed; f.tox = !!s.tox; ev.push({ t: 'tag', to: f.id, text: s.tox ? '중독' : '출혈' }); }
        if (land && !f.dead && s.brand) { f.weak = true; f.seen = true; ev.push({ t: 'tag', to: f.id, text: '약점' }); }
        if (land && !f.dead && s.stagger) {
          f.stagger = true; ev.push({ t: 'tag', to: f.id, text: '비틀거림' });
          if (f.act && f.act.to === 'charge') { f.act = { n: '주저앉았다', to: 'none' }; f.broke = true; ev.push({ t: 'tag', to: f.id, text: '끊었다!' }); }
        }
      }
      S.focus = h.edge = false;
    } else if (s.fx === 'stance') { h.stance = true; ev.push({ t: 'tag', to: h.id, text: '막기', good: 1 }); }
    else if (s.fx === 'guard') { t.guard = h.id; ev.push({ t: 'tag', to: t.id, text: `${h.name}가 막아선다`, good: 1 }); }
    else if (s.fx === 'choir') living(S.heroes).forEach((o) => { o.block += s.n; ev.push({ t: 'tag', to: o.id, text: `막기 +${s.n}`, good: 1 }); });
    else if (s.fx === 'coin') { const win = S.rnd() < 0.5; if (win) S.pow += 3; ev.push({ t: 'coin', to: h.id, win }); }
    else if (s.fx === 'shift') { t.row = t.row === 'f' ? 'b' : 'f'; ev.push({ t: 'move', to: t.id }); }
    else if (s.fx === 'slow') { t.slow = true; ev.push({ t: 'tag', to: t.id, text: '묶임' }); }
    else if (s.fx === 'focus') { S.focus = true; ev.push({ t: 'tag', to: h.id, text: '다음 공격 +50%', good: 1 }); }
    else if (s.fx === 'weak') { t.weak = true; t.seen = true; ev.push({ t: 'tag', to: t.id, text: '약점' }); }
    else if (s.fx === 'watch') { t.watch = 10; ev.push({ t: 'tag', to: t.id, text: '버팀 +10%', good: 1 }); }
    else if (/^heal/.test(s.fx)) (s.fx === 'healall' ? living(S.heroes) : [t]).forEach((o) => {
      const n = int(S, s.heal), was = o.door; o.hp = Math.min(o.max, o.hp + n); o.door = false; ev.push({ t: 'heal', to: o.id, n, v: o.hp, up: was, hp: o.hp / o.max });
      if (s.n) { o.block += s.n; ev.push({ t: 'tag', to: o.id, text: `막기 +${s.n}`, good: 1 }); }
    });
    if (/stance|guard|choir/.test(s.fx)) h.still = true; // 몸을 지키면 그 사람의 차례는 끝난다. 때린 뒤에 막는 것은 된다
    return ev;
  }
  // 주사위 2개의 합이 얼마 이상이면 버티는지와 그 까닭. 장비 덕은 다 합쳐 CAP까지만, 10마다 주사위에 +1
  function odds(S, h) {
    const k = Math.min(h.held, 2), parts = [{ t: ['첫 고비', '두 번째 고비', '세 번째 고비'][k], d: '고비를 넘길수록 낮아진다', n: DOOR[k], c: 0 }];
    let left = CAP;
    HERO[h.id].grit.forEach((x) => { const n = x.n > 0 ? Math.min(left, x.n) : x.n; if (x.n > 0) left -= n; if (n) parts.push(Object.assign({}, x, { n })); });
    if (h.stance) parts.push({ t: '갑옷으로 막는다', d: GEAR[HERO[h.id].gear[1]].name, n: 10, c: 2, img: HERO[h.id].gear[1], say: `${GEAR[HERO[h.id].gear[1]].name}${(GEAR[HERO[h.id].gear[1]].name.slice(-1).charCodeAt(0) - 44032) % 28 ? '이' : '가'} 마지막 한 방을 막아 줬다` });
    if (h.watch) parts.push({ t: '아네사가 곁을 지킨다', d: '사일런트 벨', n: h.watch, c: 4, img: 'c_bell', say: `아네사가 ${h.id === 'priest' ? '마음을 다잡았다' : `${h.name}의 손을 놓지 않았다`}` });
    const x = parts.slice(1).reduce((a, p) => a + p.n, 0), need = NEED[k], plus = need - Math.max(3, Math.min(12, need - Math.sign(x) * Math.round(Math.abs(x) / 10)));
    return { parts, need, plus };
  }
  function hurtHero(S, ev, h, n, f, main) { // main: 정면으로 맞는다
    let hit = h, d = n; const a = f.act;
    const by = h.guard && find(S, h.guard);
    const cover = !!by && !by.dead;
    if (cover) { hit = by; ev.push({ t: 'cover', who: by.id, to: h.id }); }
    const wall = cover || hit.stance, own = HERO[hit.id].gear[1]; if (wall) d = Math.ceil(n * K.wall);
    // 받아치기: 갈래가 맞는 갑옷으로 정면을 막으면, 한 차례에 한 번
    if (wall && main && !S.parried && GEAR[own].strong === a.way) {
      S.parried = true; S.parries++; S.gain += K.back; ev.push({ t: 'parry', to: hit.id, foe: f.id, gear: own, way: a.way });
      if (a.way === 'heavy') { f.reel = true; hurtFoe(S, ev, f, int(S, K.smash), { kind: 'blunt', back: 1 }); }
      if (a.way === 'bite') { hit.edge = true; ev.push({ t: 'dodge', to: hit.id }); return; }
      if (a.way === 'sound') S.gain += K.gain;
      if (a.way === 'sweep') hurtFoe(S, ev, f, int(S, K.arrow), { kind: 'arrow', back: 1 });
    }
    const b = Math.min(hit.block, d); hit.block -= b; d -= b;
    if (!d) { ev.push({ t: 'blocked', to: hit.id }); return; }
    const bad = main && !wall && a.bad;
    if (hit.door) {
      const o = odds(S, hit), one = () => 1 + Math.floor(S.rnd() * 6); let d2 = [one(), one()]; while (S.safe && d2[0] + d2[1] + o.plus < o.need) d2 = [one(), one()]; // safe: 배우는 전투에서는 아무도 죽지 않는다
      const sum = d2[0] + d2[1] + o.plus, live = sum >= o.need; S.rolls++;
      const why2 = (live && sum - o.plus < o.need && o.parts.slice(1).filter((p) => p.n > 0).sort((a, p) => p.n - a.n)[0]) || null; // 보너스가 없었으면 쓰러졌다
      ev.push({ t: 'roll', to: hit.id, parts: o.parts, d: d2, plus: o.plus, need: o.need, sum, live, why: why2, n: d });
      if (live) { hit.held++; S.saved++; if (bad) suffer(S, ev, hit, f, bad); } else { hit.dead = true; hit.door = false; ev.push({ t: 'die', to: hit.id }); if (!living(S.heroes).length) S.over = 'lose'; }
      return;
    }
    hit.hp = Math.max(0, hit.hp - d); ev.push({ t: 'hurt', to: hit.id, n: d, v: hit.hp, hp: hit.hp / hit.max, kind: FOE[f.id].kind, wall });
    if (bad) suffer(S, ev, hit, f, bad);
    if (!hit.hp) { hit.door = true; ev.push({ t: 'door', to: hit.id }); }
  }
  function suffer(S, ev, h, f, bad) {
    if (bad === 'pin' && !S.round && !K.grip) return; if (bad === 'pin') h.pin = f.id; if (bad === 'reel') S.tired++; if (bad === 'deaf') h.ring = true;
    ev.push({ t: 'bad', to: h.id, bad, text: { pin: '물렸다!', reel: '휘청! 다음 행동력 −1', deaf: '귀울림! 명중 −30' }[bad] });
  }
  const fury = (S) => S.safe ? Math.max(0.4, 1 - Math.max(0, S.round - 3) * 0.15) // 배우는 전투는 반대로, 끌수록 적이 지친다
    : 1 + Math.max(0, S.round - K.rage + 1) * K.fury; // 오래 끌수록 적이 거칠어진다
  function endTurn(S, only) {
    if (S.over) return [];
    const ev = [];
    for (const f of S.foes) if (!f.dead && f.bleed) { f.bleed--; hurtFoe(S, ev, f, 3, { dot: f.tox ? '독' : '출혈' }); }
    const rally = rallied(S);
    for (const f of S.foes) {
      if (f.dead || S.over || (only && f.id !== only)) continue;
      const a = f.act, l = living(S.heroes);
      f.step += f.broke ? 2 : 1; f.broke = false; // 끊기면 큰 공격까지 건너뛴다
      if (!a.dmg) { ev.push({ t: 'foe', who: f.id, n: a.n, to: [], idle: a.to }); continue; }
      let to = a.to === 'all' ? l : a.to === 'one' ? [l.find((h) => h.id === a.who) || l[Math.floor(S.rnd() * l.length)]] : l.filter((h) => h.row === a.to);
      // 정면으로 맞는 사람이 먼저, 그다음 옆으로 번진다
      to = to.slice().sort((x, y) => (a.to === 'all' ? (x.row === 'b') - (y.row === 'b') : (y.id === a.who) - (x.id === a.who)));
      const soft = (h, i) => (a.to === 'all' ? (h.row === 'b' ? 0.6 : 1) : !a.run && i ? 0.5 : 1);
      ev.push({ t: 'foe', who: f.id, n: a.n, to: to.map((h) => h.id), row: a.to, fx: a.fx });
      if (!to.length) { ev.push({ t: 'whiff', who: f.id }); continue; }
      const m = (f.slow ? 0.5 : 1) * (rally ? 1.3 : 1) * fury(S) * (only ? K.amb : 1);
      to.forEach((h, i) => { if (!h.dead && !S.over && !f.dead) { ev.push({ t: 'next', to: h.id, i }); hurtHero(S, ev, h, Math.max(1, Math.round(int(S, a.dmg) * m * soft(h, i))), f, a.to === 'all' ? h.row === 'f' : a.run || !i); } });
    }
    if (!S.over) { begin(S); ev.push({ t: 'round', n: S.round }); }
    return ev;
  }
  // 기습: 가장 날랜 적 하나가 먼저 달려들고, 그다음 첫 차례가 열린다
  function ambush(S) { S.round = 0; if (K.keep) find(S, 'hound').step = -1; return endTurn(S, 'hound'); }
  root.TRIAL1 = { K, HABIT, fav, dark, fury, front, answer, ambush, held, POWER, ARMS, GEAR, HERO, FOE, create, use, endTurn, why, targets, guess, odds, find, living, skillOf, rallied };
})(typeof window === 'undefined' ? globalThis : window);
