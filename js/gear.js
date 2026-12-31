// 장비: 이 게임의 주인공. 계열, 등급, 무작위 옵션, 네임드 효과, 재료, 제작, 떨어뜨린 유품. DOM을 모릅니다.
// 용병이 쓰는 기술은 장비에서 나온다. h.gear = { w: 무기, a: 방어구, c: 장신구 }. 빈칸이면 낡은 기본 장비를 쓴다.
// run.g가 있는 탐험에서만 움직인다. 없으면 battle.js와 run.js는 예전과 똑같이 돈다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab;
  const josa = (...a) => YD.util.josa(...a), C = () => YD.battle.core;

  // ---------- 계열과 직업 패시브 ----------
  const LINES = {
    guard: { name: '방어', jobs: ['gate', 'knight'] }, blade: { name: '근접 딜러', jobs: ['rogue', 'hook', 'brawler'] }, bow: { name: '원거리 딜러', jobs: ['archer', 'h_hound'] },
    heal: { name: '치유', jobs: ['priest', 'sew'] }, arcane: { name: '술사', jobs: ['lamp', 'tuner', 'h_mask'] },
  };
  const lineOf = (key) => (key === 'musa' ? 'blade' : Object.keys(LINES).find((k) => LINES[k].jobs.includes(key))); // 서린(seorin.js)은 뽑기에 섞이지 않게 jobs에 넣지 않는다
  const rank = (b, h) => (b.heroes.indexOf(h) + 1) || 1, dot = (u, kind) => !!(u.st && u.st.dots && u.st.dots.some((d) => d.kind === kind));
  // mod(b, h): 늘 걸리는 것과 조건이 맞을 때 걸리는 것. vs(b, h, 적): 그 적에게 더하는 피해
  const PASSIVE = {
    gate: { name: '문은 하나뿐', desc: '맨 앞에 서면 방어 +12%', mod: (b, h) => (rank(b, h) === 1 ? { prot: 0.12 } : {}) },
    knight: { name: '맹세한 자세', desc: '앞의 두 열에 서면 피해 +12%, 받는 스트레스 −10%', mod: (b, h) => (rank(b, h) <= 2 ? { dmg: 0.12, stressTaken: -0.1 } : {}) },
    rogue: { name: '빈틈 읽기', desc: '치명타 +8. 함정을 잘 알아채고 잘 푼다', mod: () => ({ crit: 8 }) },
    hook: { name: '피 냄새', desc: '출혈 중인 적에게 피해 +22%', vs: (b, h, f) => (dot(f, 'bleed') ? 0.22 : 0) },
    brawler: { name: '맞을수록 세진다', desc: '체력이 절반 아래면 피해 +25%, 방어 +8%', mod: (b, h) => (h.hp <= h.maxHp / 2 ? { dmg: 0.25, prot: 0.08 } : {}) },
    archer: { name: '먼 눈', desc: '뒤의 두 열에 서면 명중 +8, 치명타 +5', mod: (b, h) => (rank(b, h) >= 3 ? { acc: 8, crit: 5 } : {}) },
    h_hound: { name: '보리와 함께', desc: '표식이 찍힌 적에게 피해 +18%, 가끔 개가 한 번 더 문다', vs: (b, h, f) => (f.st && f.st.mark ? 0.18 : 0) },
    priest: { name: '낮은 기도', desc: '치유량 +22%', mod: () => ({ heal: 0.22 }) },
    sew: { name: '두 겹 바느질', desc: '치유량 +10%, 치유한 동료의 방어 +8% (2턴)', mod: () => ({ heal: 0.1 }) },
    lamp: { name: '불을 지키는 사람', desc: '등불이 50 이상이면 피해 +14%', mod: (b) => (b.run.light >= 50 ? { dmg: 0.14 } : {}) },
    tuner: { name: '앞선 박자', desc: '속도 +3, 명중 +4', mod: () => ({ speed: 3, acc: 4 }) },
    h_mask: { name: '웃는 얼굴', desc: '스트레스가 40 이상이면 피해 +20%. 탈을 썼다 벗었다 한다', mod: (b, h) => (h.stress >= 40 ? { dmg: 0.2 } : {}) },
  };
  // 오래 살아남은 용병이 하나 더 얻는 것 (살아 돌아온 탐험 4번)
  const VETERAN = 4, SECOND = {
    v_eye: { name: '산전수전', desc: '명중 +6, 치명타 +3', mod: { acc: 6, crit: 3 } }, v_skin: { name: '굳은 흉터', desc: '방어 +7%', mod: { prot: 0.07 } }, v_calm: { name: '무뎌진 마음', desc: '받는 스트레스 −18%', mod: { stressTaken: -0.18 } },
    v_step: { name: '살아남는 발', desc: '회피 +7, 속도 +1', mod: { dodge: 7, speed: 1 } }, v_arm: { name: '익은 손', desc: '피해 +9%', mod: { dmg: 0.09 } },
  };

  // ---------- 등급과 옵션 ----------
  const RARE = [
    { name: '일반', cls: 'r0', dmg: 1, hp: 2, prot: 0.01, aff: 0, q: 1 }, { name: '고급', cls: 'r1', dmg: 1.12, hp: 4, prot: 0.02, aff: 1, q: 1 }, { name: '희귀', cls: 'r2', dmg: 1.26, hp: 6, prot: 0.04, aff: 2, q: 1.25 },
    { name: '영웅', cls: 'r3', dmg: 1.42, hp: 9, prot: 0.06, aff: 3, q: 1.5 }, { name: '전설', cls: 'r4', dmg: 1.62, hp: 13, prot: 0.08, aff: 3, q: 1.9 },
  ];
  const STAT = { dmg: '피해', crit: '치명타', acc: '명중', dodge: '회피', prot: '방어', speed: '속도', hp: '체력', stressTaken: '받는 스트레스', heal: '치유량', res_stun: '기절 저항', res_bleed: '출혈 저항', res_blight: '부식 저항', res_move: '이동 저항', vs_human: '사람이던 것에게 피해', vs_beast: '짐승에게 피해', vs_sea: '바다 것에게 피해', vs_machine: '장치에게 피해' };
  const PCT = (k) => ['dmg', 'prot', 'stressTaken', 'heal'].includes(k) || k.startsWith('vs_');
  const statText = (k, v) => `${STAT[k]} ${v < 0 ? '−' : '+'}${PCT(k) ? Math.abs(Math.round(v * 100)) + '%' : Math.abs(Math.round(v))}`;
  // 옵션: [가장 낮은 값, 가장 높은 값]
  const AFF = {
    w: { dmg: [0.05, 0.1], crit: [3, 6], acc: [4, 8], vs_human: [0.1, 0.18], vs_beast: [0.1, 0.18], vs_sea: [0.1, 0.18], vs_machine: [0.1, 0.18] },
    a: { hp: [2, 5], prot: [0.03, 0.06], dodge: [3, 7], stressTaken: [-0.12, -0.06], res_stun: [15, 25], res_bleed: [15, 25], res_blight: [15, 25] },
    c: { dmg: [0.04, 0.08], crit: [2, 5], acc: [3, 7], dodge: [3, 6], speed: [1, 2], stressTaken: [-0.1, -0.05] },
  };
  const UP_MAX = 5;

  // ---------- 기본 장비: 이름, 계열, 기술, 피해, 고향(재료가 나는 던전) ----------
  const w = (name, line, sk, dmg, from) => ({ slot: 'w', name, line, sk, dmg, from }), a = (name, line, sk, from) => ({ slot: 'a', name, line, sk: [sk], from }), only = (job, o) => Object.assign(o, { only: job }), t = (name, ico, mod, from) => ({ slot: 'c', name, ico, mod, sk: [], from });
  const BASES = {
    w_bar: w('우드 메이스', 'guard', ['latch', 'slam'], [6, 11], 'shallow'), w_hinge: w('문짝 망치', 'guard', ['bash', 'knock'], [7, 11], 'salt'), w_great: w('브로드 소드', 'guard', ['cleave', 'sunder'], [6, 12], 'archive'), w_lance: w('랜스', 'guard', ['charge', 'pommel'], [6, 11], 'pump'),
    w_sickle: w('시클', 'blade', ['slash', 'reap'], [5, 10], 'shallow'), w_chain: w('체인 후크', 'blade', ['hook', 'sweep'], [6, 10], 'salt'), w_twin: w('트윈 대거', 'blade', ['stab', 'backstab'], [4, 10], 'archive'), w_venom: w('베놈 대거', 'blade', ['venom', 'knife'], [5, 9], 'garden'), w_fist: w('건틀릿', 'blade', ['combo', 'upper'], [5, 10], 'pump'), w_spin: w('아이언 너클', 'blade', ['whirl', 'toss'], [6, 10], 'ship'),
    w_long: only('archer', w('롱 보우', 'bow', ['shot', 'aim'], [5, 9], 'shallow')), w_cross: only('archer', w('본 크로스보우', 'bow', ['finisher', 'pin'], [6, 9], 'archive')), w_fan: only('archer', w('윙 보우', 'bow', ['volley', 'shot'], [5, 9], 'garden')), w_horn: only('h_hound', w('헌터 혼', 'bow', ['h_scent', 'h_hunt'], [5, 10], 'ship')), w_club: only('h_hound', w('스파이크 클럽', 'bow', ['h_club', 'h_sic'], [6, 10], 'salt')),
    w_bell: only('priest', w('캔들 스태프', 'heal', ['mend', 'smite'], [4, 8], 'shallow')), w_needle: only('sew', w('니들', 'heal', ['suture', 'jab'], [4, 8], 'salt')), w_censer: w('향로', 'heal', ['incense', 'acid'], [5, 8], 'garden'), w_shears: only('sew', w('실버 시저', 'heal', ['patch', 'snip'], [5, 9], 'chapel')), w_iron: only('priest', w('아이언 로드', 'heal', ['suture', 'brand'], [4, 9], 'archive')),
    w_lamp: w('랜턴 스태프', 'arcane', ['wick', 'shine'], [4, 8], 'shallow'), w_flash: w('플래시 랜턴', 'arcane', ['flare', 'scorch'], [5, 8], 'pump'), w_fork: w('튜닝 포크', 'arcane', ['resonate', 'discord'], [5, 8], 'archive'), w_glass: w('글라스 벨', 'arcane', ['shatter', 'hum'], [5, 9], 'garden'), w_folding: only('h_mask', w('블레이드 팬', 'arcane', ['h_fan', 'h_beat'], [5, 9], 'chapel')),
    a_door: a('우드 실드', 'guard', 'door', 'shallow'), a_plate: a('스파이크 아머', 'guard', 'riposte', 'salt'), a_cape: a('나이트 케이프', 'guard', 'oath', 'chapel'), a_brace: a('플레이트 아머', 'guard', 'brace', 'pump'),
    a_shade: a('섀도 코트', 'blade', 'vanish', 'archive'), a_sash: a('파이터 벨트', 'blade', 'breathe', 'shallow'), a_vest: a('레드 베스트', 'blade', 'taunt', 'salt'), a_glove: a('시프 글러브', 'blade', 'pilfer', 'ship'),
    a_coat: only('archer', a('레인저 코트', 'bow', 'skirmish', 'shallow')), a_hood: only('archer', a('스카우트 후드', 'bow', 'falcon', 'chapel')), a_moss: only('archer', a('모스 케이프', 'bow', 'cover', 'garden')), a_hide: only('h_hound', a('퍼 아머', 'bow', 'h_heel', 'garden')), a_collar: only('h_hound', a('벨 코트', 'bow', 'h_lick', 'salt')),
    a_ward: a('가디언 로브', 'heal', 'ward', 'archive'), a_choir: a('프리스트 로브', 'heal', 'hymn', 'chapel'), a_apron: a('힐러 에이프런', 'heal', 'absolve', 'shallow'),
    a_ember: a('엠버 케이프', 'arcane', 'ember', 'shallow'), a_beat: a('리듬 벨트', 'arcane', 'tempo', 'archive'), a_wickc: a('캔들 코트', 'arcane', 'rekindle', 'pump'), a_jest: only('h_mask', a('조커 슈트', 'arcane', 'h_jest', 'ship')),
    c_coin: t('럭키 코인', 't_coin', { crit: 4 }, 'shallow'), c_buckle: t('아이언 버클', 't_buckle', { prot: 0.06 }, 'shallow'), c_quill: t('페더 펜', 't_quill', { dodge: 6 }, 'archive'), c_bell: t('사일런트 벨', 't_bell', { stressTaken: -0.14 }, 'chapel'), c_tooth: t('비스트 팽', 't_tooth', { dmg: 0.08 }, 'archive'),
    c_lens: t('글라스 렌즈', 't_lens', { acc: 8 }, 'garden'), c_boot: t('스피드 부츠', 't_boot', { speed: 2 }, 'ship'), c_key: t('올드 키', 't_key', { prot: 0.03, dodge: 4 }, 'pump'), c_mug: t('아이언 머그', 't_mug', { dmg: 0.05, stressTaken: -0.06 }, 'salt'), c_thimble: t('뼈 골무', 'h_t_thimble', { heal: 0.16, dodge: 2 }, 'garden'),
  };
  // 전용 스킬이 달린 장비(only)는 그 직업만 쓴다. 나머지는 같은 계열이면 쓴다
  const usable = (key, b) => { const o = BASES[b]; return o.slot === 'c' || (o.only ? o.only === key : o.line === lineOf(key)); };
  // 네임드가 한 직업의 것이면(전설 무기) 본이 함께 쓰는 종류여도 그 직업만 쓴다
  const baseOf = (it) => { const n = it.x && NAMED[it.x]; return n && n.only ? Object.assign({}, BASES[it.b], { only: n.only }) : BASES[it.b]; };
  const wears = (key, it) => usable(key, it.b) && (!it.x || !NAMED[it.x] || !NAMED[it.x].only || NAMED[it.x].only === key);
  const jobsOf = (o) => (o.only ? [o.only] : o.line ? LINES[o.line].jobs : []);
  const ofWho = (o, plain) => (o.only ? `${D.HEROES[o.only].role} 전용 ` : !o.line || (plain && o.line === 'guard' && o.slot === 'a') ? '' : `${LINES[o.line].name} `); // 장비 종류 앞에 붙는 말
  // 영웅과 전설 무기가 하나 더 품을 수 있는 기술
  const spare = (b) => { const o = BASES[b]; return [...new Set(Object.values(BASES).filter((x) => x.line === o.line && (!x.only || x.only === o.only)).flatMap((x) => x.sk))].filter((k) => !o.sk.includes(k)); };
  const PIC = new Set('n_bark n_bolt n_crack n_empty n_fang n_home n_moth n_night n_oath n_shut n_soot n_stain n_third n_twice n_warm n_watch n_wet n_wind'.split(' ')); // 제 그림이 있는 네임드
  const iconOf = (it) => (it.x && (it.x[0] === 'l' || PIC.has(it.x)) ? it.x : it.b); // 그림 이름은 장비 id와 같다
  // 낡은 기본 장비가 주는 기술 셋 (앞의 둘은 무기, 뒤의 하나는 방어구)
  const WORN = { gate: ['latch', 'bash', 'door'], knight: ['cleave', 'pommel', 'riposte'], hook: ['slash', 'hook', 'taunt'], rogue: ['stab', 'knife', 'vanish'], brawler: ['combo', 'upper', 'breathe'], archer: ['shot', 'aim', 'skirmish'], h_hound: ['h_scent', 'h_hunt', 'h_lick'], priest: ['mend', 'smite', 'hymn'], sew: ['suture', 'jab', 'incense'], lamp: ['wick', 'shine', 'ember'], tuner: ['resonate', 'discord', 'tempo'], h_mask: ['h_fan', 'h_bow', 'h_jest'] };

  // 낡은 기본 장비의 그림: 같은 기술을 주는 장비를 빌린다
  const wornIcon = (key, s) => { const k = WORN[key][s === 'w' ? 0 : 2], l = Object.keys(BASES).filter((b) => BASES[b].slot === s && usable(key, b)); return l.find((b) => BASES[b].sk.includes(k)) || l[0]; };

  // ---------- 네임드: 이름과 고유 효과가 정해져 있다 (무작위 옵션은 따로 붙는다) ----------
  const NAMED = {
    // 희귀
    n_wet: { b: 'w_sickle', r: 2, name: '사르넬', aka: '덜 마른 낫', desc: '출혈 중인 적에게 피해 +15%', vs: (b, h, f) => (dot(f, 'bleed') ? 0.15 : 0) },
    n_bolt: { b: 'w_bar', r: 2, name: '바르돈', aka: '집 잃은 빗장', desc: '맨 앞에 서면 방어 +8%', mod: (b, h) => (rank(b, h) === 1 ? { prot: 0.08 } : {}) },
    n_twice: { b: 'w_needle', r: 2, name: '루네트', aka: '두 번 꿴 바늘', desc: '치유한 동료의 스트레스 −4', mend: (b, h, o) => C().addStress(b, o, -4) },
    n_wind: { b: 'w_long', r: 2, name: '실바렌', aka: '바람 재는 활', desc: '맨 뒤에 서면 명중 +10, 치명타 +5', mod: (b, h) => (rank(b, h) === b.heroes.length ? { acc: 10, crit: 5 } : {}) },
    n_soot: { b: 'w_lamp', r: 2, name: '오르벨', aka: '그을린 등피', desc: '등불이 60 이상이면 피해 +12%', mod: (b) => (b.run.light >= 60 ? { dmg: 0.12 } : {}) },
    n_bark: { b: 'w_horn', r: 2, name: '하르그', aka: '짖는 호각', desc: '표식이 찍힌 적에게 피해 +15%', vs: (b, h, f) => (f.st && f.st.mark ? 0.15 : 0) },
    n_stain: { b: 'a_apron', r: 2, name: '마르테', aka: '얼룩 많은 앞치마', desc: '전투를 시작할 때 체력 +5', start: (b, h) => { if (h.hp < h.maxHp && !h.door) C().heal(b, h, 5); } },
    n_moth: { b: 'c_quill', r: 2, name: '피네아', aka: '나방이 앉은 깃펜', desc: '등불이 40 아래면 회피 +10', mod: (b) => (b.run.light < 40 ? { dodge: 10 } : {}) },
    // 영웅
    n_night: { b: 'w_twin', r: 3, name: '네브리스', aka: '밤손님의 단검', desc: '적을 쓰러뜨리면 한 번 더 움직인다. 전투마다 한 번', slew: (b, h) => { if (once(b, h, 'night') && !b.over) { b.queue.unshift({ uid: h.uid, slot: 2, v: 99 }); say(b, h, '한 번 더!', 'n_night'); } } },
    n_shut: { b: 'a_door', r: 3, name: '아르돌', aka: '닫히지 않는 문', desc: '전투마다 한 번, 사경에 빠질 순간에 체력 6으로 버틴다', hold: (b, h) => { if (!once(b, h, 'shut')) return false; h.hp = Math.min(6, h.maxHp); say(b, h, '문이 버텼다!', 'n_shut'); return true; } },
    n_fang: { b: 'w_great', r: 3, name: '살라크', aka: '소금송곳니', desc: '때린 적의 방어 −8% (2턴)', hit: (b, h, f) => { C().addMods(f, [['prot', -0.08, 2]]); first(b, h, '방어를 깎아 먹는다', 'n_fang'); } },
    n_home: { b: 'w_cross', r: 3, name: '레브란', aka: '돌아오는 화살', desc: '치명타가 터지면 모두의 스트레스 −4', hit: (b, h, f, n, crit) => { if (crit) { C().partyStress(b, -4); say(b, h, '모두 한숨 돌린다', 'n_home'); } } },
    n_warm: { b: 'w_censer', r: 3, name: '에스타', aka: '식지 않는 향로', desc: '전투를 시작할 때 모두의 체력 +4', start: (b) => b.heroes.forEach((o) => { if (o.hp < o.maxHp && !o.door) C().heal(b, o, 4); }) },
    n_crack: { b: 'w_fork', r: 3, name: '크레벨', aka: '금 간 소리쇠', desc: '기절한 적에게 피해 +40%', vs: (b, h, f) => (f.st && f.st.stun ? 0.4 : 0) },
    n_empty: { b: 'w_fist', r: 3, name: '바론트', aka: '빈손', desc: '체력이 절반 아래면 피해 +28%', mod: (b, h) => (h.hp <= h.maxHp / 2 ? { dmg: 0.28 } : {}) },
    n_watch: { b: 'a_ember', r: 3, name: '비질라', aka: '마지막 불침번의 외투', desc: '받는 스트레스 −15%, 전투를 시작할 때 등불 +4', mod: () => ({ stressTaken: -0.15 }), start: (b) => C().changeLight(b, 4) },
    n_third: { b: 'c_coin', r: 3, name: '테르사', aka: '세 번째 면이 나온 동전', desc: '치명타를 터뜨리면 다음 차례까지 피해 +15%', hit: (b, h, f, n, crit) => { if (crit) { C().addMods(h, [['dmg', 0.15, 2]]); say(b, h, '피해 +15%', 'n_third'); } } },
    n_oath: { b: 'a_plate', r: 3, name: '오르덴', aka: '지키지 못한 맹세', desc: '쓰러지거나 죽은 동료가 있으면 피해와 방어 +15%', mod: (b, h) => (b.heroes.length < 4 || b.heroes.some((o) => o !== h && o.door) ? { dmg: 0.15, prot: 0.15 } : {}) },
    // 전설: 레이드 보스의 재료로만 만든다
    l_guard: { b: 'w_hinge', r: 4, only: 'gate', name: '그라움', aka: '칠천 년의 빗장', desc: '턴마다 모두의 방어 +10%. 맨 앞에 서면 턴마다 한 번 되받아친다', round: (b, h) => { b.heroes.forEach((o) => C().addMods(o, [['prot', 0.1, 1]])); if (rank(b, h) === 1) h.st.riposte = Math.max(h.st.riposte || 0, 1); } },
    l_blade: { b: 'w_sickle', r: 4, only: 'hook', name: '모르반', aka: '목마른 초승달', desc: '준 피해의 30%만큼 체력을 채운다', hit: (b, h, f, n) => { const v = Math.round(n * 0.3); if (v && h.hp < h.maxHp) { C().heal(b, h, v); first(b, h, '피를 마신다', 'l_blade'); } } },
    l_bow: { b: 'w_long', r: 4, only: 'archer', name: '아스켈', aka: '돌아보지 않는 활', desc: '맞힐 때마다 이번 전투 동안 피해 +8% (최대 +40%)', hit: (b, h) => { b.g_bow = b.g_bow || {}; const n = Math.min(5, (b.g_bow[h.uid] || 0) + 1); if (n === 5 && b.g_bow[h.uid] === 4) say(b, h, '피해 +40%', 'l_bow'); b.g_bow[h.uid] = n; }, mod: (b, h) => ({ dmg: 0.08 * ((b.g_bow || {})[h.uid] || 0) }) },
    l_heal: { b: 'w_needle', r: 4, only: 'sew', name: '라크리사', aka: '마지막 숨을 꿰맨 바늘', desc: '전투마다 한 번, 죽어 가는 동료를 체력 1로 살려 낸다', save: (b, h, o) => { if (!once(b, h, 'save')) return false; o.door = false; o.hp = 1; say(b, o, '숨을 붙잡았다!', 'l_heal'); return true; } },
    l_arcane: { b: 'w_lamp', r: 4, only: 'lamp', name: '노크텔', aka: '삼킨 등불', desc: '등불이 어두울수록 피해가 커진다 (0에서 +50%). 명중 +6', mod: (b) => ({ dmg: 0.5 * (1 - b.run.light / 100), acc: 6 }) },
    l_sword: { b: 'w_great', r: 4, only: 'knight', name: '발데인', aka: '무릎 꿇지 않은 검', desc: '맞을 때마다 이번 전투 동안 피해 +10% (최대 +40%)', hurt: (b, h) => { b.g_sword = b.g_sword || {}; const n = b.g_sword[h.uid] || 0; if (n < 4) { b.g_sword[h.uid] = n + 1; if (n === 3) say(b, h, '피해 +40%', 'l_sword'); } }, mod: (b, h) => ({ dmg: 0.1 * ((b.g_sword || {})[h.uid] || 0) }) },
    l_twin: { b: 'w_twin', r: 4, only: 'rogue', name: '케르벨', aka: '그림자를 벤 쌍칼', desc: '체력이 절반 아래인 적에게 치명타 +25', keen: (b, h, f) => (f.hp <= f.maxHp / 2 ? 25 : 0) },
    l_fist: { b: 'w_fist', r: 4, only: 'brawler', name: '바르가', aka: '쇠보다 단단한 주먹', desc: '같은 적을 이어 때리면 피해 +12%씩 (최대 +48%)', hit: (b, h, f) => { b.g_fist = b.g_fist || {}; const o = b.g_fist[h.uid], n = o && o.f === f.uid ? Math.min(4, o.n + 1) : 1; if (n === 4 && o.n === 3) say(b, h, '피해 +48%', 'l_fist'); b.g_fist[h.uid] = { f: f.uid, n }; }, vs: (b, h, f) => { const o = (b.g_fist || {})[h.uid]; return o && o.f === f.uid ? 0.12 * o.n : 0; } },
    l_candle: { b: 'w_bell', r: 4, only: 'priest', name: '루미엘', aka: '꺼지지 않는 촛불', desc: '치유한 동료의 스트레스 −8', mend: (b, h, o) => { C().addStress(b, o, -8); first(b, h, '마음까지 녹인다', 'l_candle'); } },
    l_horn: { b: 'w_horn', r: 4, only: 'h_hound', name: '가르문트', aka: '두 번 우는 호각', desc: '표식이 찍힌 적을 때리면 보리가 반드시 한 번 더 문다', sure: true },
    l_fork: { b: 'w_fork', r: 4, only: 'tuner', name: '칸토르', aka: '첫 음', desc: '전투 첫 턴에 행동력 +2', start: (b, h) => say(b, h, '행동력 +2', 'l_fork'), pow: 2 },
    l_fan: { b: 'w_folding', r: 4, only: 'h_mask', name: '페르소', aka: '웃음을 멈춘 부채', desc: '탈을 쓰거나 벗은 턴에 피해 +35%', mod: (b, h) => (h.st && h.st.flip === b.round ? { dmg: 0.35 } : {}) },
  };
  function once(b, h, key) { const k = key + h.uid; b.g_once = b.g_once || {}; if (b.g_once[k]) return false; b.g_once[k] = 1; return true; }
  // 장비의 고유 효과가 터졌다: 화면은 'shine'을 받아 장비 이름을 크게 띄운다. x: 네임드 id
  function say(b, u, text, x) { const o = NAMED[x]; C().emit(b, 'shine', u, { ico: iconOf({ x, b: o.b }), r: o.r, name: o.name, text }); C().log(b, `${u.name}: 「${o.name}」 ${text}`, 'good'); }
  const first = (b, h, text, x) => { if (once(b, h, 'first' + x)) say(b, h, text, x); }; // 때릴 때마다 터지는 것은 전투마다 처음 한 번만 알린다

  // ---------- 이력이 만드는 칭호: 장비는 주인들을 거치며 자란다 ----------
  // 횟수는 여기서만 바꾼다
  const FAME = { famed: 5, first: 15, dead: 3, slain: 25, back: 1, dark: 6, elite: 8, holy: 8, clean: 6, boss: 5, owners: 3, each: 3, slayer: 20, breaker: 15, grad: 2 }; // grad: 무사히 졸업한 주인은 두 번 더 함께 돌파한 것으로 친다
  const EVO = {
    famed: { rank: 1, name: '이름난', head: '명', why: '던전을 몇 번이나 돌파해 이름이 났다', w: { dmg: 0.06 }, a: { hp: 3, prot: 0.01 }, c: { crit: 2 } },
    demon: { rank: 2, name: '요사스러운', head: '요', why: '주인을 여럿 잡아먹더니 악마족의 피가 깨어났다', w: { dmg: 0.2 }, a: { prot: 0.1, dodge: 5 }, c: { crit: 8, dmg: 0.05 }, note: '제 차례마다 주인의 체력 5%를 마신다' },
    dark: { rank: 2, name: '마성의', head: '마', why: '불빛 없는 곳에서 싸우다 악마족의 눈을 떴다', w: { dmg: 0.1, crit: 4 }, a: { prot: 0.06, dodge: 7 }, c: { crit: 5, speed: 1 }, note: '어둠 속에서는 피해 +12%, 전투를 시작할 때 등불 −5' },
    divine: { rank: 3, name: '신령한', head: '신', why: '여러 주인의 이름을 새기더니 천족의 빛이 깨어났다', w: { dmg: 0.14, acc: 5 }, a: { prot: 0.07, dodge: 5 }, c: { crit: 4, speed: 1 } },
    holy: { rank: 3, name: '성스러운', head: '성', why: '한 주인과 끝까지 함께하더니 천족의 빛이 깨어났다', w: { dmg: 0.12 }, a: { hp: 5, prot: 0.05 }, c: { stressTaken: -0.12 }, note: '턴마다 모두의 스트레스 −2' },
  };
  const TITLE = {
    human: { name: '망자 사냥꾼', mod: { vs_human: 0.12 } }, beast: { name: '짐승 사냥꾼', mod: { vs_beast: 0.12 } }, sea: { name: '바다 사냥꾼', mod: { vs_sea: 0.12 } }, machine: { name: '기계 사냥꾼', mod: { vs_machine: 0.12 } },
    breaker: { name: '던전 파괴자', mod: { dmg: 0.05 } },
  };
  // 요검, 요궁, 요갑… 머리글자 뒤에 붙는 말
  const SORT = { w_bar: '봉', w_hinge: '추', w_great: '검', w_lance: '창', w_fist: '권', w_spin: '권', w_long: '궁', w_cross: '궁', w_fan: '궁', w_horn: '각', w_club: '봉', w_bell: '장', w_needle: '침', w_censer: '로', w_iron: '봉', w_lamp: '등', w_flash: '등', w_fork: '종', w_glass: '종', w_folding: '선' };
  const kindName = (it) => (it.log.evo ? EVO[it.log.evo].head + (BASES[it.b].slot === 'a' ? '갑' : BASES[it.b].slot === 'c' ? '구' : SORT[it.b] || '도') : '');
  const clears = (it) => it.log.who.reduce((s, e) => s + (e.clears || 0), 0), dead = (it) => it.log.who.filter((e) => e.end).length;
  const long = (it) => it.log.who.filter((e) => (e.clears || 0) >= FAME.each).length, most = (it) => Math.max(0, ...it.log.who.map((e) => (e.clears || 0) + (e.grad !== undefined ? FAME.grad : 0)));
  const sumText = (m) => Object.keys(m).map((k) => statText(k, m[k])).join(', ');
  const evoText = (it) => { const e = EVO[it.log.evo]; return e ? sumText(e[BASES[it.b].slot]) + (e.note ? `. ${e.note}` : '') : ''; };
  // 진화의 길. 조건은 장비가 처음부터 스스로 기억하지만, 사람은 비전서(lore.js)를 주워야 읽을 수 있다.
  // 조건을 모두 채우고 비전서를 다 모으면 「이름 새기는 집」의 노인이 깨운다(camp.awaken). 이름난 것만 저절로 된다
  const DARK = 26; // 등불이 이보다 어두우면 어둠이다
  const l0 = (k) => (it) => it.log[k] || 0, few = (it) => (BASES[it.b].line === 'heal' ? 0.5 : 1); // 약사 계열은 벨 일이 적다
  const REQ = {
    famed: [{ ask: '던전 돌파', n: clears, max: FAME.famed }, { ask: '처치', n: l0('kills'), max: (it) => Math.ceil(FAME.first * few(it)) }],
    demon: [{ ask: '쓰러진 주인', n: dead, max: FAME.dead }, { ask: '처치', n: l0('kills'), max: (it) => Math.ceil(FAME.slain * few(it)) }, { ask: '전멸하거나 달아난 곳에서 돌아오기', n: l0('back'), max: FAME.back }],
    dark: [{ ask: `어둠 속에서 쓰러뜨리기 (등불 ${DARK} 미만)`, n: l0('dark'), max: (it) => Math.ceil(FAME.dark * few(it)) }, { ask: '강적이나 던전의 주인과 싸워 이기기', n: l0('elite'), max: FAME.elite }, { ask: '강화', n: (it) => it.up, max: UP_MAX }],
    holy: [{ ask: '한 주인과 함께 돌파', n: most, max: FAME.holy }, { ask: '아무도 잃지 않고 돌파', n: l0('clean'), max: FAME.clean }, { ask: '던전의 주인과 싸워 이기기', n: l0('boss'), max: FAME.boss }],
    divine: [{ ask: `${FAME.each}번 넘게 돌파한 주인`, n: long, max: FAME.owners }, { ask: '레이드 승리', n: l0('raid'), max: 1 }, { ask: '영웅 등급 이상이거나 승급한 장비', n: (it) => +(it.r >= 3 || !!it.log.rise), max: 1 }],
  };
  const reqs = (it, k) => REQ[k].map((q) => { const max = typeof q.max === 'function' ? q.max(it) : q.max; return { ask: q.ask, n: Math.min(q.n(it), max), max }; });
  const met = (it, k) => reqs(it, k).every((q) => q.n >= q.max);
  const opened = (it) => it.log.open || (it.log.evo ? [it.log.evo] : []);
  const peak = (it) => Math.max(0, ...opened(it).map((k) => EVO[k].rank));
  const pagesOf = (lore, k) => (lore && lore[k]) || 0, whole = (lore, k) => k === 'famed' || pagesOf(lore, k) >= (EVO[k] ? REQ[k].length : 1);
  const titleN = (it, k) => (k === 'breaker' ? clears(it) : (it.log.kin || {})[k] || 0), titleMax = (k) => (k === 'breaker' ? FAME.breaker : FAME.slayer);
  const titleAsk = (k) => ({ human: '망자 처치', beast: '짐승 처치', sea: '바다 것 처치', machine: '기계 처치', breaker: '던전 돌파' }[k]);
  // 지금 노인에게 맡기면 깨어날 것들
  const ready = (it, lore) => Object.keys(REQ).filter((k) => k !== 'famed' && !opened(it).includes(k) && whole(lore, k) && met(it, k));
  // 조건은 찼는데 비전서가 모자라다: 장비가 떨린다
  const hums = (it, lore) => Object.keys(REQ).some((k) => !opened(it).includes(k) && !whole(lore, k) && met(it, k)) || Object.keys(TITLE).some((k) => !(it.log.t || []).includes(k) && !whole(lore, k) && titleN(it, k) >= titleMax(k));
  // 이력을 보고 새로 얻은 것을 돌려준다. 손수 고른 접두사(pin)는 바꾸지 않는다. lore: 지금까지 모은 비전서
  function grow(it, lore) {
    const l = it.log, out = [], old = nameOf(it);
    l.t = l.t || [];
    if (!opened(it).includes('famed') && met(it, 'famed')) {
      l.open = opened(it).concat('famed');
      if (!l.pin && !l.evo) { l.evo = 'famed'; out.push({ evo: 'famed', old }); } else out.push({ open: 'famed' });
    }
    for (const k in TITLE) if (!l.t.includes(k) && whole(lore, k) && titleN(it, k) >= titleMax(k)) { l.t.push(k); out.push({ title: k }); }
    const told = l.told || [];
    ready(it, lore).filter((k) => !told.includes(k)).forEach((k) => { told.push(k); out.push({ ready: k }); });
    if (hums(it, lore) && !told.includes('hum')) { told.push('hum'); out.push({ hum: 1 }); }
    if (told.length) l.told = told;
    return out;
  }
  function wake(it, lore, k) { // 노인이 깨운다
    if (!ready(it, lore).includes(k)) return false;
    it.log.open = opened(it).concat(k); it.log.evo = k; it.log.pin = true;
    return true;
  }
  // 접두사 고르기. k가 비면 처음 모습
  function choose(it, k) { if (k && !opened(it).includes(k)) return false; it.log.open = opened(it).slice(); it.log.evo = k || ''; it.log.pin = true; return true; }
  function showTitle(it, k) { if (!(it.log.t || []).includes(k)) return false; it.log.show = k; return true; }
  // 화면에 그릴 진화의 길과 칭호. 비전서로 읽은 만큼만 알려 준다: 모르는 것은 null
  const roads = (it, lore) => Object.keys(REQ).map((k) => {
    const e = EVO[k], open = opened(it).includes(k), all = open || whole(lore, k), n = all ? REQ[k].length : pagesOf(lore, k), as = Object.assign({}, it, { log: Object.assign({}, it.log, { evo: k }) });
    return { k, open, on: it.log.evo === k, pages: n, need: REQ[k].length, name: n ? e.name : null, kind: n ? kindName(as) : null, effect: all ? evoText(as) : null, skill: all ? evoSkill(as) : '', was: BASES[it.b].sk[1], why: e.why, ready: k !== 'famed' && !open && all && met(it, k), reqs: open ? [] : reqs(it, k).map((q, i) => (i < n ? q : null)) };
  });
  const titles = (it, lore) => Object.keys(TITLE).map((k) => { const got = (it.log.t || []).includes(k), read = got || whole(lore, k), max = titleMax(k); return { k, got, read, name: read ? TITLE[k].name : null, ask: titleAsk(k), effect: read ? sumText(TITLE[k].mod) : null, n: Math.min(titleN(it, k), max), max, on: got && lastTitle(it) === TITLE[k].name }; });
  const ageOf = (h) => 21 + ([...(h.uid + h.name)].reduce((s, x) => (s * 31 + x.charCodeAt(0)) >>> 0, 7) % 14);

  // ---------- 재료 ----------
  const MAT = {
    m_scrap: { name: '쇳조각', ico: 'scrap', desc: '장비를 분해하거나 싸워서 얻는다' }, m_spark: { name: '남은 불씨', ico: 'ember', desc: '강적이나 던전의 주인을 쓰러뜨리면 얻는다. 더 좋은 장비를 만들거나 옵션을 바꿀 때 쓴다' },
    m_shallow: { name: '젖은 쇠못', ico: 'pin', from: 'shallow' }, m_salt: { name: '소금 결정', ico: 'x_salt', from: 'salt' }, m_archive: { name: '번진 양피지', ico: 'book', from: 'archive' }, m_garden: { name: '유리 꽃잎', ico: 'glass', from: 'garden' }, m_pump: { name: '숨 쉬는 밸브', ico: 'wheel', from: 'pump' }, m_chapel: { name: '굳은 밀랍', ico: 'wickr', from: 'chapel' }, m_ship: { name: '따개비 판', ico: 'planks', from: 'ship' }, m_deep: { name: '검은 심지', ico: 'wick', from: 'deep' },
    m_trace: { name: '보스의 흔적', ico: 'm_trace', desc: '던전의 주인을 쓰러뜨리면 얻는다. 셋을 모으면 레이드에 나갈 수 있다' },
    m_scroll: { name: '저주 해제 주문서', ico: 'm_scroll', desc: '치료소에서 죽음의 그림자 1을 지울 때 쓴다. 던전에서 드물게 나온다' },
    r_shell: { name: '봉인의 사슬', ico: 'cog', raid: true }, r_eye: { name: '감긴 하늘 눈', ico: 'eyelid', raid: true }, r_heart: { name: '수장의 심장 조각', ico: 'r_heart', raid: true },
  };
  for (const k in MAT) if (MAT[k].from) MAT[k].desc = `「${D.EXPEDITIONS[MAT[k].from].name}」에서 싸워 이기면 얻는다`;
  for (const k in MAT) if (MAT[k].raid) MAT[k].desc = '레이드 보스만 떨어뜨린다. 전설 장비의 재료다';
  const matOf = (exp) => 'm_' + exp;
  const matText = (m) => Object.keys(MAT).filter((k) => m[k]).map((k) => `${MAT[k].name} ${m[k]}`).join(', ');
  const TIER = { shallow: 1, salt: 2, archive: 2, garden: 3, pump: 3, chapel: 4, ship: 4, deep: 5, raid: 5 };
  const ODDS = [null, [62, 33, 5, 0], [42, 42, 14, 2], [24, 44, 26, 6], [10, 38, 38, 14], [4, 28, 44, 24]];
  const LEGEND = { l_guard: { r_heart: 1, r_shell: 3 }, l_blade: { r_heart: 1, r_shell: 2, r_eye: 1 }, l_bow: { r_heart: 1, r_shell: 1, r_eye: 2 }, l_heal: { r_heart: 1, r_shell: 2, r_eye: 2 }, l_arcane: { r_heart: 1, r_eye: 3 }, l_sword: { r_heart: 2, r_shell: 2 }, l_twin: { r_heart: 1, r_shell: 1, r_eye: 2 }, l_fist: { r_heart: 2, r_shell: 1 }, l_candle: { r_heart: 2, r_eye: 2 }, l_horn: { r_heart: 1, r_shell: 2, r_eye: 1 }, l_fork: { r_shell: 2, r_eye: 2 }, l_fan: { r_heart: 1, r_shell: 1, r_eye: 2 } };

  // ---------- 장비 하나 만들기 ----------
  const round2 = (k, v) => (PCT(k) ? Math.round(v * 100) / 100 : Math.max(1, Math.round(v)));
  function affix(rng, slot, r, have) {
    const pool = Object.keys(AFF[slot]).filter((k) => !have.some((x) => x.k === k)), k = rng.pick(pool), [lo, hi] = AFF[slot][k];
    return { k, v: round2(k, (lo + (hi - lo) * rng.next()) * RARE[r].q) };
  }
  function make(rng, b, r, named) {
    const o = BASES[b], it = { id: `${b}.${rng.int(1, 1e9)}`, b, r, up: 0, aff: [], log: { who: [], kills: 0, back: 0 } };
    if (named) it.x = named;
    for (let i = 0; i < RARE[r].aff; i++) it.aff.push(affix(rng, o.slot, r, it.aff));
    if (o.slot === 'w' && r >= 3) { // 영웅과 전설 무기는 같은 계열의 기술을 하나 더 품는다
      it.sk = rng.pick(spare(b));
    }
    return it;
  }
  const byLine = (line, slot) => Object.keys(BASES).filter((k) => BASES[k].slot === slot && (!line || BASES[k].line === line));
  const forJob = (key, slot) => byLine(lineOf(key), slot).filter((b) => usable(key, b));
  // 던전에서 떨어지는 장비. luck이면 두 번 굴려 좋은 쪽
  function find(rng, tier, luck) {
    const one = () => { let n = rng.next() * 100, r = 0; for (; r < 3 && (n -= ODDS[tier][r]) >= 0; r++); return r; };
    const r = luck ? Math.max(one(), one(), 1) : one();
    const names = Object.keys(NAMED).filter((k) => NAMED[k].r === r);
    if (names.length && r < 4 && rng.chance(r === 3 ? 40 : 22)) { const k = rng.pick(names); return make(rng, NAMED[k].b, r, k); }
    const slot = rng.next() < 0.5 ? 'w' : rng.next() < 0.6 ? 'a' : 'c';
    return make(rng, rng.pick(byLine(null, slot)), r);
  }

  // ---------- 장비의 능력 ----------
  const upRate = (it) => 1 + 0.06 * it.up;
  const nameOf = (it) => (it.first && it.nick === '최초의 브로드 소드' && !it.log.evo ? `「${it.nick}」${it.up ? ` +${it.up}` : ''}` : fullName(it)); // 첫 장의 검은 이름에 이미 종류가 들어 있다
  const fullName = (it) => `${it.nick ? `「${it.nick}」 ` : ''}${it.log.evo ? EVO[it.log.evo].name + ' ' : ''}${it.x ? NAMED[it.x].name : BASES[it.b].name}${it.up ? ` +${it.up}` : ''}`;
  const tagOf = (it) => (it.nick ? nameOf(it) : `「${nameOf(it)}」`); // 새긴 이름은 이미 낫표가 있다
  const lastTitle = (it) => { const t = it.log.t || [], k = t.includes(it.log.show) ? it.log.show : t[t.length - 1]; return k ? TITLE[k].name : ''; };
  const dmgOf = (it) => { const o = BASES[it.b]; return o.dmg.map((v) => Math.round(v * RARE[it.r].dmg * upRate(it) * 10) / 10); };
  // 늘 걸리는 능력치를 모은 것
  function statsOf(it) {
    const o = BASES[it.b], out = {}, add = (k, v) => { out[k] = (out[k] || 0) + v; };
    if (it.broken) return out;
    if (o.slot === 'a') { add('hp', RARE[it.r].hp + it.up * 2); add('prot', RARE[it.r].prot + it.up * 0.005); }
    if (o.mod) for (const k in o.mod) add(k, o.mod[k] * (0.8 + it.r * 0.25) * upRate(it));
    it.aff.forEach((x) => add(x.k, x.v));
    const e = EVO[it.log.evo];
    if (e) for (const k in e[o.slot]) add(k, e[o.slot][k]);
    (it.log.t || []).forEach((k) => { const m = TITLE[k].mod; for (const q in m) add(q, m[q]); });
    if (YD.memory) { const m = YD.memory.still(it); for (const k in m) add(k, m[k]); } // 전 주인의 기억
    if (YD.will) { const m = YD.will.still(it); for (const k in m) add(k, m[k]); } // 이뤄 준 유언
    if (it.log.won) add('vs_' + it.log.won, YD.thief.WON); // 괴물에게서 되찾은 장비
    return out;
  }
  // 깨어난 무기는 두 번째 기술이 접두사의 전용 기술로 바뀐다 (evo.js)
  const evoSkill = (it) => (BASES[it.b].slot === 'w' && EVO[it.log.evo] && EVO[it.log.evo].rank > 1 ? `e_${it.log.evo}_${{ guard: 'n', blade: 'n', heal: 'h' }[BASES[it.b].line] || 'f'}` : '');
  const skillsOf = (it) => { const l = BASES[it.b].sk.concat(it.sk || []), k = evoSkill(it); return k ? [l[0], k].concat(l.slice(2)) : l; };
  const SLOT = { w: '무기', a: '방어구', c: '장신구' };
  const fits = (h, it) => !it.broken && wears(h.key, it);
  const worth = (it) => it.r * 10 + it.up * 2.5 + (it.x ? 5 : 0) + it.aff.length + (it.log.evo ? EVO[it.log.evo].rank * 3 : 0);
  const items = (h) => (h.gear ? ['w', 'a', 'c'].map((s) => h.gear[s]).filter(Boolean) : []);

  // 장비가 바뀌었을 때 용병의 기술과 체력을 맞춘다
  function sync(h) {
    const g = (h.gear = h.gear || { w: null, a: null, c: null }), worn = WORN[h.key];
    if (h.base === undefined) h.base = h.maxHp;
    const hp = items(h).reduce((s, it) => s + (statsOf(it).hp || 0), 0), was = h.maxHp;
    h.maxHp = Math.round(h.base + hp);
    h.hp = h.hp > 0 ? Math.max(1, Math.min(h.maxHp, h.hp + Math.max(0, h.maxHp - was))) : h.hp;
    h.skills = [...new Set((g.w ? skillsOf(g.w) : worn.slice(0, 2)).concat(g.a ? skillsOf(g.a) : worn.slice(2)))];
    h.known = h.skills.slice();
    return h;
  }
  const halves = (h) => { const g = h.gear, worn = WORN[h.key]; return [g.w ? skillsOf(g.w) : worn.slice(0, 2), g.a ? skillsOf(g.a) : worn.slice(2)]; }; // [무기 기술, 방어구 기술]
  const on = (b) => !!(b.run && b.run.g), inDark = (b) => b.run.light < DARK;
  const effects = (h) => items(h).filter((it) => it.x && !it.broken).map((it) => NAMED[it.x]);
  const base = { heroMod: Lab.heroMod, versus: Lab.versus, round: Lab.round, salvage: Lab.salvage, drop: Lab.drop, matText: Lab.matText, extra: Lab.extra, about: Lab.about, pack: Lab.pack };
  let deep = 0; // 조건을 보다가 다시 능력치를 묻는 일을 막는다
  Lab.heroMod = (b, h, key) => {
    let v = base.heroMod(b, h, key);
    if (!on(b) || !h.gear || deep) return v;
    deep++;
    items(h).forEach((it) => { const s = statsOf(it); if (key !== 'hp') v += s[key] || 0; if (key === 'dmg' && it.log.evo === 'dark' && !it.broken && inDark(b)) v += 0.12; });
    const p = PASSIVE[h.key];
    if (p && p.mod) v += p.mod(b, h)[key] || 0;
    if (h.vet) v += SECOND[h.vet].mod[key] || 0;
    effects(h).forEach((e) => { if (e.mod) v += e.mod(b, h)[key] || 0; });
    deep--;
    return v;
  };
  Lab.versus = (b, src, dst) => {
    let v = base.versus(b, src, dst);
    if (!on(b) || !src.gear) return v;
    const p = PASSIVE[src.key];
    if (p && p.vs) v += p.vs(b, src, dst);
    effects(src).forEach((e) => { if (e.vs) v += e.vs(b, src, dst); });
    return v;
  };
  // battle.js가 부르는 자리들
  Lab.armDmg = (u) => (u.gear ? (u.gear.w ? dmgOf(u.gear.w) : D.HEROES[u.key].dmg.map((v) => v * 0.94)) : null);
  Lab.keen = (b, src, dst) => (on(b) && src.side === 'hero' && dst && dst.side === 'foe' ? effects(src).reduce((v, e) => v + (e.keen ? e.keen(b, src, dst) : 0), 0) : 0); // 이 적에게만 더해지는 치명타
  Lab.burst = (b) => (on(b) && b.round === 1 ? b.heroes.reduce((v, h) => v + effects(h).reduce((x, e) => x + (e.pow || 0), 0), 0) : 0); // 첫 턴에 더해지는 행동력
  Lab.sure = (b, u) => on(b) && effects(u).some((e) => e.sure); // 개가 반드시 한 번 더 문다
  Lab.struck = (b, src, dst, n, crit) => {
    if (on(b) && dst.side === 'hero' && src.side === 'foe') effects(dst).forEach((e) => { if (e.hurt && !b.over) e.hurt(b, dst, src, n); });
    if (on(b) && src.side === 'hero') effects(src).forEach((e) => { if (e.hit && !b.over) e.hit(b, src, dst, n, crit); }); };
  Lab.slew = (b, h, f) => {
    if (!on(b)) return;
    const kind = f && Lab.foeKind(f.key);
    items(h).forEach((it) => { // 장비가 벤 것을 기억한다
      const l = it.log, e = l.who.find((x) => x.uid === h.uid);
      l.kills++; if (e) e.kills++;
      if (kind) { l.kin = l.kin || {}; l.kin[kind] = (l.kin[kind] || 0) + 1; }
      if (inDark(b)) l.dark = (l.dark || 0) + 1;
      if (it === h.gear.w) C().emit(b, 'fame', h, { ico: iconOf(it), r: it.r, evo: l.evo || '', kills: l.kills, title: kind && whole(b.run.lore, kind) && !(l.t || []).includes(kind) ? TITLE[kind].name : '', n: kind ? l.kin[kind] : 0, max: FAME.slayer });
    });
    effects(h).forEach((e) => { if (e.slew) e.slew(b, h); });
  };
  const turn0 = Lab.turn;
  Lab.turn = (b, u) => {
    if (on(b) && u.side === 'hero' && u.slot === 0 && !u.door) {
      const l = items(u).filter((it) => it.log.evo === 'demon' && !it.broken), n = Math.min(u.hp - 1, Math.max(1, Math.round(u.maxHp * 0.05)) * l.length);
      if (l.length && n > 0) { u.hp -= n; C().emit(b, 'shine', u, { ico: iconOf(l[0]), r: l[0].r, evo: 'demon', name: (l[0].nick || nameOf(l[0])).replace(/ \+\d+$/, ''), text: `갈증 −${n}` }); C().log(b, `${josa(nameOf(l[0]), '이', '가')} ${u.name}의 피를 마셨다. 체력 −${n}`, 'bad'); }
    }
    return turn0(b, u);
  };
  Lab.holdOn = (b, h) => on(b) && effects(h).some((e) => e.hold && e.hold(b, h));
  Lab.cheat = (b, h) => on(b) && b.heroes.some((o) => o !== h && effects(o).some((e) => e.save && e.save(b, o, h)));
  Lab.mended = (b, h, o) => {
    if (!on(b)) return;
    if (h.key === 'sew') C().addMods(o, [['prot', 0.08, 2]]);
    effects(h).forEach((e) => { if (e.mend) e.mend(b, h, o); });
  };
  Lab.round = (b) => {
    if (on(b)) b.heroes.slice().forEach((h) => effects(h).forEach((e) => { if (b.round === 1 && e.start) e.start(b, h); if (e.round) e.round(b, h); }));
    if (on(b) && b.round === 1) { const n = b.heroes.reduce((s, h) => s + items(h).filter((it) => it.log.evo === 'dark' && !it.broken).length, 0); if (n) C().changeLight(b, -5 * Math.min(2, n)); }
    if (on(b)) { const n = b.heroes.reduce((s, h) => s + items(h).filter((it) => it.log.evo === 'holy').length, 0); if (n) C().partyStress(b, -2 * Math.min(3, n)); }
    base.round(b);
  };
  Lab.about = (x, h) => {
    const out = base.about(x, h);
    if (!h.gear) return out;
    out.unshift([PASSIVE[h.key].name, `패시브: ${PASSIVE[h.key].desc}`]);
    if (h.vet) out.push([SECOND[h.vet].name, `두 번째 패시브: ${SECOND[h.vet].desc}`]);
    return out.concat(items(h).map((it) => [nameOf(it), `${RARE[it.r].name} ${SLOT[BASES[it.b].slot]}: ${lines(it).join(', ')}`]));
  };
  // 장비 한 점의 설명 줄
  function lines(it) {
    const o = BASES[it.b], out = [];
    if (it.broken) return ['부서졌다. 대장간에서 고쳐야 쓸 수 있다'];
    if (o.dmg) out.push(`피해 ${dmgOf(it).map((v) => Math.round(v)).join('–')}`);
    const s = statsOf(it);
    if (o.dmg) it.aff.forEach((x) => out.push(statText(x.k, x.v))); else for (const k in s) if (Math.abs(s[k]) >= (PCT(k) ? 0.005 : 0.5)) out.push(statText(k, s[k]));
    if (o.dmg && it.log.evo) out.push(evoText(it));
    if (o.dmg) (it.log.t || []).forEach((k) => out.push(sumText(TITLE[k].mod)));
    if (o.dmg && YD.will) YD.will.kept(it).filter((e) => !YD.will.faded(it, e)).forEach((e) => out.push(`${e.name}의 유언: ${YD.will.gift(e)}`));
    if (o.dmg && it.log.won) out.push(YD.thief.kinText(it.log.won));
    if (it.x) out.push(NAMED[it.x].desc);
    if (YD.memory) YD.memory.held(it).forEach((e) => { const m = YD.memory.MEM[e.mem.got]; if (o.dmg || m.when || !m.mod) out.push(`${e.name}의 기억: ${m.desc}`); });
    return out;
  }

  // ---------- 탐험에서 얻는 것 ----------
  const BAG = 6; // 던전에서 들고 다닐 수 있는 장비
  const SCROLL = { goal: 15, elite: 6, any: 1 }; // 저주 해제 주문서가 나올 확률(%). 탐험 네다섯 번에 한 장쯤. 길에서 여는 상자는 explore.js
  Lab.salvage = (run, kind) => {
    if (!run.g) return base.salvage(run, kind);
    const got = {}, add = (k, n) => { if (n) got[k] = (got[k] || 0) + n; };
    if (run.expedition === 'raid') return kind === 'goal' ? raidSpoils(run) : null;
    add(matOf(run.expedition), kind === 'goal' ? 4 : kind === 'elite' ? 3 : run.rng.int(1, 2));
    add('m_scrap', run.rng.int(1, 2));
    if (kind === 'goal') { add('m_spark', run.g.tier >= 3 ? 2 : 1); add('m_trace', 1); }
    if (kind === 'elite') add('m_spark', 1);
    if (run.rng.chance(SCROLL[kind] || SCROLL.any)) add('m_scroll', 1);
    for (const k in got) run.gm[k] = (run.gm[k] || 0) + got[k];
    return got;
  };
  function raidSpoils(run) {
    const got = { r_heart: 1, r_shell: 1 + ((run.broke || {}).g_arm ? 2 : 0), r_eye: 1 + ((run.broke || {}).g_eye ? 2 : 0), m_spark: 3 };
    for (const k in got) run.gm[k] = (run.gm[k] || 0) + got[k];
    return got;
  }
  Lab.matText = (m) => (Object.keys(m).some((k) => MAT[k]) ? matText(m) : base.matText(m));
  Lab.drop = (run, kind) => (run.g ? null : base.drop(run, kind));
  // 이긴 싸움이 떨어뜨린 장비. 가방이 넘치면 가장 못한 것을 쇳조각으로 바꾼다
  Lab.gearDrop = (run, kind) => {
    if (!run.g || !(kind === 'goal' || kind === 'elite' || run.rng.chance(26))) return null;
    const it = find(run.rng, run.g.tier, kind === 'goal' || kind === 'elite');
    run.loot.push(it);
    let broke = null;
    if (run.loot.length > BAG) { broke = run.loot.slice().sort((x, y) => worth(x) - worth(y))[0]; run.loot.splice(run.loot.indexOf(broke), 1); run.gm.m_scrap = (run.gm.m_scrap || 0) + scrapOf(broke); }
    return { it, broke };
  };
  const scrapOf = (it) => [1, 2, 4, 8, 0][it.r] + it.up;

  // 던전에서 막 얻은 장비를 그 자리에서 낀다. 쓰던 것은 챙겨 간다
  function wear(run, h, id) {
    const i = run.loot.findIndex((x) => x.id === id), it = run.loot[i];
    if (!it || run.battle && !run.battle.over || !run.party.includes(h) || !YD.gear.fits(h, it)) return false;
    const s = BASES[it.b].slot, old = h.gear[s];
    run.loot.splice(i, 1);
    if (old) { old.log.cur = null; run.kept.push(old); }
    h.gear[s] = it; mark(it, h); sync(h);
    return true;
  }
  // 이 장비를 들고 내려간 사람: 처음 쥔 순서가 곧 1대, 2대 사용자다
  function mark(it, h) {
    let e = it.log.who.find((x) => x.uid === h.uid);
    if (!e) it.log.who.push((e = { uid: h.uid, name: h.name, role: h.role, age: ageOf(h), trips: 0, clears: 0, kills: 0 }));
    e.key = h.key; if (h.skin) e.skin = h.skin; else delete e.skin; // 이력에 그릴 모습
    it.log.cur = h.uid; e.trips++;
  }

  // ---------- 죽음과 회수 ----------
  const strip = (h) => { const l = items(h); h.gear = { w: null, a: null, c: null }; return l; };
  const placeKey = (run) => (run.hall ? 'h' + run.hall.i : 'r' + run.at);
  // 싸움이 끝나는 순간 run.js가 부른다: 이겼으면 쓰러진 동료의 장비를 모두 거두고, 달아났으면 고르게 한다
  Lab.afterFight = (run, over) => {
    if (!run.g) return;
    const dead = run.fallen.filter((h) => items(h).length), at = placeKey(run);
    if (over === 'win') {
      dead.forEach((h) => run.kept.push(...strip(h)));
      run.left = run.left.filter((l) => { if (l.at !== at) return true; l.items.forEach((it) => { it.log.back++; }); run.kept.push(...l.items); return false; });
    }
    if (over === 'fled' && dead.length) run.pick = { n: run.g_great ? 2 : 1, at, who: dead.map((h) => ({ name: h.name, key: h.key, items: strip(h) })) };
    run.g_great = false;
  };
  // ids: 챙길 장비. 한 사람에게서 n개까지. 나머지는 그 자리에 남는다
  function grab(run, ids) {
    const p = run.pick;
    if (!p) return false;
    const rest = [];
    p.who.forEach((h) => { let n = p.n; h.items.forEach((it) => { if (n > 0 && ids.includes(it.id)) { n--; it.log.back++; run.kept.push(it); } else rest.push(it); }); });
    if (rest.length) run.left.push({ at: p.at, items: rest });
    run.pick = null;
    return true;
  }
  const best = (run) => run.pick.who.flatMap((h) => h.items.slice().sort((x, y) => worth(y) - worth(x)).slice(0, run.pick.n).map((it) => it.id));

  // 퇴각 주사위 2개: 10 이상 크게 성공, 7 이상 성공
  const diceBonus = (b) => (b.heroes.some((h) => h.key === 'rogue') ? 1 : 0) + (b.run.light >= 60 ? 1 : 0) + (b.smoke || 0);
  const fleeWhy = (b) => [b.heroes.some((h) => h.key === 'rogue') && '도적이 길을 안다', b.run.light >= 60 && '등불이 밝다', b.smoke && '연기에 숨는다'].filter(Boolean);
  Lab.fleePlus = diceBonus;
  const dicePct = (n) => { let k = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (x + y + n >= 7) k++; return Math.round((k / 36) * 100); };
  Lab.fleeOdds = (b) => (on(b) ? (b.enc.flee === 100 ? 100 : dicePct(diceBonus(b))) : null);
  Lab.fleeDice = (b) => {
    if (!on(b)) return null;
    const d = [b.run.rng.int(1, 6), b.run.rng.int(1, 6)], plus = diceBonus(b), sum = d[0] + d[1] + plus, ok = sum >= 7 || b.enc.flee === 100;
    b.run.g_great = sum >= 10;
    return { d, plus, need: 7, sum, ok, great: sum >= 10, sure: b.enc.flee === 100, why: fleeWhy(b) };
  };

  // 전멸한 자리: 유품 더미
  D.EVENTS.g_pile = { title: '두고 온 유품', prop: 'sacks', lab: true, text: '지난번 탐험이 여기서 끝났다. 짐은 다 흩어졌지만 이름표는 아직 알아볼 수 있다. 바닥에 뭔가 끌려간 자국이 있는데, 되도록 안 보려고 했다.',
    choices: [{ label: '유품을 챙긴다', hint: '남아 있는 장비를 모두 되찾는다', fx: { h: { pile: 1 }, stressAll: 3 }, result: '하나씩 닦아 배낭에 넣었다. 이름표를 봤지만 아무도 소리 내어 읽지 않았다.' }] };
  Lab.extra = (run, fx) => {
    if (!fx.pile) return base.extra(run, fx);
    const p = run.pile;
    if (!p || p.got) return ['남은 것이 없다'];
    p.got = true;
    p.items.forEach((it) => { it.log.back++; });
    run.kept.push(...p.items);
    return p.items.map((it) => `되찾음: ${nameOf(it)}`).concat(p.gone.length ? [`사라짐: ${p.gone.join(', ')}`] : []);
  };

  for (const k in MAT) (D.ICON = D.ICON || {})[k] = MAT[k].ico;
  YD.gear = { usable, baseOf, wears, jobsOf, ofWho, spare, forJob, halves, PIC, FAME, EVO, TITLE, REQ, DARK, reqs, met, whole, ready, hums, wake, titleMax, titleAsk, grow, choose, showTitle, roads, titles, opened, peak, wear, mark, wornIcon, kindName, lastTitle, evoText, sumText, ageOf, clears, LINES, lineOf, PASSIVE, SECOND, VETERAN, RARE, STAT, statText, BASES, NAMED, MAT, TIER, ODDS, LEGEND, WORN, SLOT, BAG, UP_MAX, AFF, make, find, affix, byLine, nameOf, tagOf, iconOf, dmgOf, statsOf, skillsOf, evoSkill, fits, worth, items, sync, lines, scrapOf, strip, grab, best, matOf, matText, dicePct };
})(typeof window !== 'undefined' ? window : globalThis);
