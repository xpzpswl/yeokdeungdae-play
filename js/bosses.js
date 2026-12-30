// 실험실 23~27번: 큰 적, 보스의 새 방식, 종족, 은신과 후유증, 떠돌이 보스와 야영 습격. 자료와 규칙이 여기 모여 있다.
// battle.js가 Lab.*을 불러 묻고, 안쪽 함수는 YD.battle.core로 빌려 쓴다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, on = Lab.on;
  const josa = (...a) => YD.util.josa(...a), B = () => YD.battle, C = () => YD.battle.core; // battle.js는 이 파일보다 늦게 읽힌다

  Object.assign(Lab.LIST, {
    f_big: { name: '큰 적', icon: 'slam', desc: '혼자 두 열을 차지하는 적이 나온다. 둘 중 한 열에만 닿아도 맞힐 수 있다.', where: '소금 갱도, 숨골 양수장, 난파선 묘지, 봉인의 문턱' },
    f_boss: { name: '보스의 새 방식', icon: 'reap', desc: '보스마다 잡는 법이 다르다. 부하, 화분, 숨, 지목, 닻줄, 부위를 쓴다. 푸는 법은 적 정보에 나온다.', where: '보스 전투' },
    f_kin: { name: '종족', icon: 'book', desc: '적을 사람이던 것, 짐승, 바다 것, 장치로 나눈다. 특정 종족에 강한 장신구와 버릇이 있다.', where: '적 정보' },
    f_hide: { name: '은신과 후유증', icon: 'vanish', desc: '숨어 있으면 직접 노릴 수 없다. 사경에서 살아난 사람은 그 탐험 동안 몸이 무겁다.', where: '전투, 야영' },
    f_rover: { name: '떠돌이 보스와 습격', icon: 'night', desc: '어둡거나 짐이 무거우면 찾아오는 놈들이 있다. 망보는 사람 없이 야영하면 습격당한다.', where: '던전의 방, 쉼터' },
  });
  Object.assign(Lab.WEIGHT, { f_big: 0, f_boss: 0, f_hide: 0, f_rover: 0 });

  // ---------- 종족 ----------
  const KINDS = { human: '사람이던 것', beast: '짐승', sea: '바다 것', machine: '장치' };
  const KIN = {
    human: ['wax', 'bell', 'miner', 'novice', 'sailor', 'foreman', 'gardener', 'conductor', 'captain', 'f_giant', 'f_guest'],
    beast: ['moth', 'hound', 'spider', 'bloom', 'f_cart', 'f_pot'],
    sea: ['scale', 'shell', 'boss', 'f_crab', 'f_hand', 'f_lamp'],
    machine: ['inspector', 'weight', 'lungkeeper', 'f_collector', 'f_chain'],
  };

  // ---------- 적 ----------
  Object.assign(D.FOE_SKILLS, {
    // 짐수레 짐승
    f_ram: { name: '짐수레째 들이받기', from: [1, 2], ranks: [1, 2], pick: 'all', acc: 85, crit: 4, dmg: [4, 7], push: 1, move: 75, w: 3 },
    f_spill: { name: '소금 쏟기', from: [1, 2, 3, 4], ranks: [2, 3, 4], pick: 'all', acc: 88, dmg: [1, 3], stress: 4, debuff: [['acc', -8, 2]], w: 1.5 },
    f_stomp: { name: '짓밟기', from: [1, 2], ranks: [1, 2], pick: 'weak', acc: 84, crit: 6, dmg: [6, 10], w: 2 },
    // 물먹은 거인
    f_fist: { name: '불어 터진 주먹', from: [1, 2, 3], ranks: [1, 2], acc: 84, crit: 5, dmg: [7, 11], stun: 55, w: 3 },
    f_soak: { name: '물 들이켜기', from: [1, 2, 3, 4], ranks: [], pick: 'none', selfHeal: 7, w: 1 },
    f_gush: { name: '고인 물 토하기', from: [1, 2, 3, 4], ranks: [2, 3, 4], pick: 'all', acc: 86, dmg: [1, 3], blight: [1, 3, 85], stress: 3, w: 1.7 },
    // 닻게
    f_pinch: { name: '집게로 조이기', from: [1, 2, 3], ranks: [1, 2, 3], acc: 87, crit: 6, dmg: [5, 8], bleed: [2, 3, 95], w: 3 },
    f_cast: { name: '닻 던져 끌기', from: [1, 2, 3, 4], ranks: [3, 4], acc: 88, dmg: [3, 6], push: -2, move: 105, w: 2 },
    f_barnacle: { name: '따개비 세우기', from: [1, 2, 3, 4], ranks: [], pick: 'none', protAll: 0.12, w: 0.8 },
    // 보스의 새 기술: summon·plant 부하, cue 지목, snare 붙잡기, hide 숨기, steal 은화
    f_muster: { name: '빈 번호 부르기', from: [1, 2, 3, 4], ranks: [], pick: 'none', summon: 'miner', w: 3 },
    f_plant: { name: '화분 심기', from: [1, 2, 3, 4], ranks: [], pick: 'none', plant: true, w: 3 },
    f_cue: { name: '지목', from: [1, 2, 3, 4], ranks: [], pick: 'none', cue: true, w: 2.4 },
    f_snare: { name: '닻줄로 옭아매기', from: [1, 2, 3, 4], ranks: [], pick: 'none', snare: true, w: 3 },
    f_gnaw: { name: '빈 입질', from: [1, 2, 3, 4], ranks: [1, 2, 3], acc: 86, crit: 5, dmg: [4, 7], w: 0 },
    // 심지 나방
    f_veil: { name: '재 속에 숨기', from: [1, 2, 3, 4], ranks: [], pick: 'none', hide: 2, w: 1.6 },
    // 불 없는 손님
    f_snuff: { name: '불 거두기', from: [1, 2, 3, 4], ranks: [], pick: 'none', light: -8, selfHeal: 6, w: 1.2 },
    f_cold: { name: '식은 손', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'stressed', acc: 90, crit: 6, dmg: [4, 7], stress: 8, w: 3 },
    f_seat: { name: '빈자리 권하기', from: [1, 2, 3, 4], ranks: [1, 2, 3, 4], pick: 'all', acc: 90, dmg: [1, 3], stress: 6, w: 1.6 },
    // 수금원
    f_levy: { name: '압류', from: [1, 2, 3, 4], ranks: [1, 2, 3], acc: 88, crit: 5, dmg: [5, 8], steal: 6, w: 3 },
    f_stamp: { name: '독촉 도장', from: [1, 2, 3, 4], ranks: [1, 2], pick: 'all', acc: 86, dmg: [3, 6], stress: 3, debuff: [['prot', -0.1, 2]], w: 2 },
    f_drag: { name: '저울 갈고리', from: [1, 2, 3, 4], ranks: [3, 4], acc: 88, dmg: [4, 6], push: -2, move: 100, w: 1.6 },
  });
  const res = (stun, bleed, blight, move) => ({ stun, bleed, blight, move });
  Object.assign(D.FOES, {
    f_cart: { name: '짐수레 짐승', blow: 'blunt', hp: 38, speed: 2, dodge: 0, prot: 0.1, size: 2, skills: ['f_ram', 'f_spill', 'f_stomp'], res: res(55, 20, 40, 85), tip: '두 열을 차지한다. 앞의 둘을 한꺼번에 들이받아 대열을 흩뜨린다. 뒤로 밀어 놓으면 소금만 쏟는다. 출혈에 약하다.' },
    f_giant: { name: '물먹은 거인', blow: 'blunt', hp: 40, speed: 1, dodge: 0, prot: 0.05, size: 2, skills: ['f_fist', 'f_soak', 'f_gush'], res: res(50, 15, 70, 80), tip: '두 열을 차지한다. 주먹에 맞으면 기절하기 쉽고, 물을 들이켜 체력을 채운다. 몸에서 물이 새서 출혈에 약하고, 부식에는 강하다.' },
    f_crab: { name: '닻게', blow: 'slash', hp: 34, speed: 3, dodge: 0, prot: 0.3, size: 2, skills: ['f_pinch', 'f_cast', 'f_barnacle'], res: res(50, 55, 15, 90), tip: '두 열을 차지한다. 닻을 던져 후열을 끌어낸다. 껍데기가 단단하니 방어를 무시하는 부식을 써라.' },
    f_guest: { name: '불 없는 손님', blow: 'slash', hp: 62, speed: 7, dodge: 8, prot: 0, boss: true, big: true, skills: ['f_cold', 'f_seat', 'f_snuff'], res: res(200, 40, 40, 80), tip: '등불이 25 이하면 찾아온다. 한 턴에 두 번 움직이고, 지친 동료를 노린다. 달아나려고 하면 언제든 반드시 달아날 수 있다.' },
    f_collector: { name: '수금원', blow: 'blunt', hp: 66, speed: 3, dodge: 0, prot: 0.2, boss: true, big: true, size: 2, skills: ['f_levy', 'f_stamp', 'f_drag'], res: res(200, 80, 25, 110), tip: '짐이 무거우면 찾아온다. 한 턴에 두 번 움직이고, 은화를 빼앗아 간다. 부식에 약하다. 달아나려고 하면 언제든 반드시 달아날 수 있다.' },
  });
  // still: 스스로 움직이지 않는 것(화분, 닻줄, 부위). 도감과 목록에는 나오지 않는다
  const still = (name, hp, prot, r, tip) => ({ name, blow: 'blunt', hp, speed: 0, dodge: 0, prot, still: true, big: true, skills: [], res: r, tip });
  const PARTS = {
    f_pot: still('유리꽃 화분', 9, 0, res(200, 20, 20, 25), '때가 되면 유리꽃이 피면서 꽃가루가 터진다. 피기 전에 깨뜨려라. 온실지기가 쓰러지면 같이 시든다.'),
    f_chain: still('닻줄', 11, 0.1, res(200, 200, 20, 200), '동료 한 명을 붙잡고 있다. 끊으면 풀려난다. 그냥 두면 3턴 동안 움직이지 못한다.'),
    f_hand: still('움켜쥔 손', 34, 0.1, res(200, 40, 40, 200), '등을 삼킨 자의 손. 부수면 할퀴지 못하고, 주는 피해도 모두 25% 줄어든다.'),
    f_lamp: still('삼킨 등불', 26, 0, res(200, 60, 40, 200), '등을 삼킨 자는 여기로 빛을 먹고 체력을 채운다. 부수면 더는 못 채우지만, 우리 등불도 25 어두워진다.'),
  };
  for (const k in PARTS) Object.defineProperty(D.FOES, k, { enumerable: false, value: PARTS[k] });
  D.SKILLS.vanish.hide = 2;
  { // 은신을 켰을 때만 설명이 바뀐다
    const old = D.SKILLS.vanish.desc;
    Object.defineProperty(D.SKILLS.vanish, 'desc', { enumerable: true, get: () => (YD.townUI && on(YD.townUI.campaign, 'f_hide') ? `${old} 때리거나 맞기 전까지는 적이 직접 노리지 못한다.` : old) });
  }

  const enc = (name, silver, foes, extra) => Object.assign({ name, silver, foes }, extra);
  Object.assign(D.ENCOUNTERS, {
    f_haul: enc('소금을 끄는 것', 30, ['f_cart', 'miner']), f_haul2: enc('멈추지 않는 짐수레', 32, ['f_cart', 'spider', 'moth']),
    f_flood: enc('불어난 근무자', 32, ['f_giant', 'scale']), f_flood2: enc('배수구를 막은 몸', 34, ['wax', 'f_giant', 'scale']),
    f_moor: enc('닻이 내린 자리', 36, ['f_crab', 'sailor']), f_moor2: enc('정박한 껍데기', 38, ['f_crab', 'scale', 'moth']),
    // flee: 퇴각 성공 확률
    f_guest: enc('불 없는 손님', 55, ['f_guest'], { flee: 100, rover: true }), f_collector: enc('수금원', 60, ['f_collector'], { flee: 100, rover: true }),
  });
  const LAIR = { salt: ['f_haul', 'f_haul2'], pump: ['f_flood', 'f_flood2'], ship: ['f_moor', 'f_moor2'], deep: ['f_haul2', 'f_flood', 'f_moor2'] };

  // ---------- 떠돌이 보스의 장신구: 다른 데서는 나오지 않도록 목록(Object.keys)에서 숨긴다 ----------
  const SPOILS = {
    f_t_wick: { name: '다 탄 심지', icon: 'wick', from: 'f_guest', desc: '받는 스트레스 −25%, 속도 +2', mod: { stressTaken: -0.25, speed: 2 } },
    f_t_glove: { name: '손님이 두고 간 장갑', icon: 'pilfer', from: 'f_guest', desc: '치명타 +9, 바다 것에게 피해 +15%', mod: { crit: 9, vs_sea: 0.15 } },
    f_t_ledger: { name: '갚을 수 없는 장부', icon: 'book', from: 'f_collector', desc: '피해 +15%, 사람이던 것에게 피해 +12%', mod: { dmg: 0.15, vs_human: 0.12 } },
    f_t_weigh: { name: '속지 않는 저울추', icon: 'lead', from: 'f_collector', desc: '방어 +12%, 장치에게 피해 +15%', mod: { prot: 0.12, vs_machine: 0.15 } },
  };
  for (const k in SPOILS) { Object.defineProperty(Lab.TRINKETS, k, { enumerable: false, value: Object.assign({ rare: 2 }, SPOILS[k]) }); D.ICON[k] = SPOILS[k].icon; }

  const kindOf = {};
  for (const k in KIN) KIN[k].forEach((id) => { kindOf[id] = k; });
  const foeKind = (key) => kindOf[key] || null;
  // 종족에 따른 피해 보정. 유물, 장신구, 버릇, 승급의 mod에 vs_human 같은 열쇠를 쓰면 stat이 모아 준다
  const versus = (b, src, dst) => (on(b.run, 'f_kin') && Lab.foeKind(dst.key) ? B().stat(b, src, 'vs_' + Lab.foeKind(dst.key)) : 0);

  // ---------- 전투를 만들 때 ----------
  const news = (run) => on(run, 'f_boss');
  const troop = (run, e) => (news(run) && e.foes.includes('boss') ? ['f_hand', 'boss', 'f_lamp', 'moth'] : e.foes);
  const span = (run, key) => (key === 'lungkeeper' && news(run) ? 2 : D.FOES[key].size || 1);
  const GIRTH = { boss: 1.3, foreman: 0.78, gardener: 0.88, conductor: 1, captain: 0.85, lungkeeper: 1.05 }; // 새 방식을 켰을 때 보스 체력 배율
  const girth = (run, key) => (news(run) ? GIRTH[key] || 1 : 1);
  const baseMutate = Lab.mutate;
  Lab.mutate = (b) => {
    const mouth = b.foes.find((f) => f.key === 'boss');
    if (mouth && b.foes.some((f) => f.key === 'f_hand')) b.foes.forEach((f) => { if (f === mouth || f.key === 'f_hand' || f.key === 'f_lamp') f.body = mouth.uid; if (f.body && f !== mouth) f.by = mouth.uid; });
    baseMutate(b);
  };
  const room = (b) => 4 - b.foes.reduce((s, f) => s + (f.size || 1), 0);
  // by: 부른 이의 uid. 부른 이가 쓰러지면 함께 사라진다
  function spawn(b, key, at, extra) {
    b.serial = Math.max(b.serial || 0, b.enc.foes.length + 2, ...b.foes.map((f) => +f.uid.slice(1) + 1));
    const f = Object.assign(C().makeFoe(b.run, key, 'f' + b.serial++), extra);
    b.foes.splice(at, 0, f);
    return f;
  }
  function vanish(b, f) {
    b.foes.splice(b.foes.indexOf(f), 1);
    b.queue = b.queue.filter((q) => q.uid !== f.uid);
    C().emit(b, 'die', f);
  }
  const alive = (b, key, by) => b.foes.filter((f) => f.key === key && !f.corpse && (!by || f.by === by.uid));
  const hero = (b, uid) => b.heroes.find((h) => h.uid === uid);

  // ---------- 능력치 ----------
  const breath = (b, u) => (u.key === 'lungkeeper' && u.size === 2 && b.round && !u.corpse ? (b.round % 2 ? 'in' : 'out') : null);
  const TAKEN = { in: 1.3, out: 0.6 };
  const taken = (b, u) => TAKEN[breath(b, u)] || 1;
  function foeStat(b, u, key) {
    if (key === 'prot' && u.key === 'foreman' && news(b.run)) return 0.1 * alive(b, 'miner', u).length;
    if (key === 'dmg' && u.maimed) return -0.25;
    return 0;
  }

  // ---------- 은신: 혼자 남으면 숨을 곳이 없다 ----------
  function hidden(b, u) {
    if (!u.st || !(u.st.hide > 0) || u.corpse) return false;
    return (u.side === 'hero' ? b.heroes : b.foes).some((o) => o !== u && !o.corpse && !(o.st.hide > 0) && !(D.FOES[o.key] || {}).still);
  }
  function reveal(b, u) { if (u.st && u.st.hide) { delete u.st.hide; C().emit(b, 'status', u, { text: '드러남' }); } }
  function hide(b, u, n) { u.st.hide = n; C().emit(b, 'status', u, { text: '숨음' }); C().log(b, `${josa(u.name, '이', '가')} 숨었다. 때리거나 맞기 전까지는 직접 노릴 수 없다.`, u.side === 'hero' ? 'good' : 'bad'); }
  // 아군이 기술을 쓸 때
  function acted(b, u, s) {
    if (s.side === 'foe') reveal(b, u);
    if (s.hide && on(b.run, 'f_hide')) hide(b, u, s.hide);
  }

  // ---------- 적이 고르는 기술 ----------
  // 정해진 대로 움직이는 보스. undefined면 평소처럼 고른다
  function foePlan(b, f) {
    if (breath(b, f)) return breath(b, f) === 'in' ? 'intake' : 'pipeHit';
    if (f.key !== 'boss' || !f.body) return undefined;
    const p = D.FOES.boss.pattern, id = p[(b.round - 1) % p.length][f.slot];
    if (id === 'blackout') return null;
    if ((id === 'claw' && f.maimed) || (id === 'swallow' && f.blind)) return 'f_gnaw';
    return id;
  }
  const NEW = {
    foreman: ['f_muster', (b, f) => room(b) >= 1 && alive(b, 'miner', f).length < 2],
    gardener: ['f_plant', (b) => room(b) >= 1 && !alive(b, 'f_pot').length],
    conductor: ['f_cue', (b) => b.heroes.length > 1 && !b.heroes.some((h) => h.st.puppet)],
    captain: ['f_snare', (b) => room(b) >= 1 && b.heroes.length > 2 && !alive(b, 'f_chain').length],
  };
  function foeSkills(b, f, list) {
    const n = news(b.run) && NEW[f.key];
    if (n && n[1](b, f)) {
      if (b.round >= 2 && !f.shown) return [n[0]]; // 한 번은 꼭 보여 준다
      return list.concat(n[0]);
    }
    if (f.key === 'moth' && on(b.run, 'f_hide') && !f.st.hide && B().living(b).some((o) => o !== f && !o.st.hide && !D.FOES[o.key].still)) return list.concat('f_veil');
    return list;
  }
  // 적 기술의 나머지 효과
  function foeExtra(b, f, s, targets) {
    const { emit, log } = C(), rng = b.run.rng;
    if (targets.length) reveal(b, f);
    if (s.hide) hide(b, f, s.hide);
    if (s.steal) {
      const n = Math.min(s.steal, b.run.silver);
      if (n) { b.run.silver -= n; emit(b, 'status', f, { text: `은화 −${n}` }); log(b, `${josa(f.name, '이', '가')} 은화 ${n}개를 빼앗아 갔다.`, 'bad'); }
    }
    if (s.summon && room(b) >= 1) {
      const m = spawn(b, s.summon, b.foes.indexOf(f), { by: f.uid });
      m.hp = m.maxHp = Math.round(m.maxHp * 0.6);
      f.shown = true;
      emit(b, 'status', f, { text: '부하 등장!' });
      log(b, `${josa(f.name, '이', '가')} 없는 번호를 불렀다. ${josa(m.name, '이', '가')} 앞을 막아선다. ${josa(f.name, '이', '가')} 쓰러지면 같이 사라진다.`, 'bad');
    }
    if (s.plant && room(b) >= 1) {
      spawn(b, 'f_pot', b.foes.indexOf(f) + 1, { by: f.uid, grow: 2 });
      f.shown = true;
      emit(b, 'status', f, { text: '화분을 심음' });
      log(b, `${josa(f.name, '이', '가')} 화분을 심었다. 두 턴 뒤에 꽃이 핀다. 그 전에 깨뜨려라!`, 'bad');
    }
    if (s.cue) {
      const h = rng.pick(b.heroes);
      h.st.puppet = { by: f.uid, r: b.round };
      f.shown = true;
      emit(b, 'status', h, { text: '지목당함!', bad: true });
      log(b, `${josa(f.name, '이', '가')} ${josa(h.name, '을', '를')} 가리켰다. 다음 턴에 동료를 친다. ${josa(h.name, '을', '를')} 치료하거나 달래 줘라. 아니면 지휘자를 기절시켜라!`, 'bad');
    }
    if (s.snare && room(b) >= 1) {
      const h = rng.pick(b.heroes.filter((o) => !o.st.held));
      const c = spawn(b, 'f_chain', 0, { by: f.uid, holds: h.uid, left: 3 });
      h.st.held = c.uid;
      f.shown = true;
      emit(b, 'status', h, { text: '붙잡힘!', bad: true });
      log(b, `닻줄이 ${josa(h.name, '을', '를')} 휘감았다. 맨 앞의 닻줄을 끊어야 움직일 수 있다!`, 'bad');
    }
  }

  // ---------- 풀려나기와 부서지기 ----------
  function release(b, chain) {
    const h = hero(b, chain.holds);
    if (!h || h.st.held !== chain.uid) return;
    delete h.st.held;
    C().emit(b, 'status', h, { text: '풀려남' });
    C().log(b, `${josa(h.name, '이', '가')} 닻줄에서 풀려났다.`, 'good');
  }
  function unpuppet(b, h, why) {
    if (!h.st.puppet) return;
    delete h.st.puppet;
    C().emit(b, 'status', h, { text: '정신을 차림' });
    C().log(b, `${why} ${josa(h.name, '이', '가')} 정신을 차렸다.`, 'good');
  }
  const soothed = (b, h) => unpuppet(b, h, '동료의 손길에'); // 치유하거나 스트레스를 덜어 주면
  const stunned = (b, f) => b.heroes.forEach((h) => { if (h.st.puppet && h.st.puppet.by === f.uid) unpuppet(b, h, '지휘봉이 멎자'); });
  // 움직이지 않는 것이 부서졌다
  function shatter(b, f) {
    const { log, emit, changeLight } = C(), boss = b.foes.find((o) => o.uid === f.by);
    vanish(b, f);
    if (f.key === 'f_pot') log(b, '꽃이 피기 전에 화분을 깨뜨렸다.', 'good');
    if (f.key === 'f_chain') { log(b, '닻줄을 끊었다!', 'good'); release(b, f); }
    if (!boss || !f.body) return;
    boss.size = (boss.size || 1) + 1; // 몸은 언제나 세 열이다
    if (f.key === 'f_hand') { boss.maimed = true; emit(b, 'status', boss, { text: '약해짐' }); log(b, `손을 부쉈다! ${josa(boss.name, '은', '는')} 이제 할퀴지 못하고, 피해도 25% 줄어든다.`, 'good'); }
    if (f.key === 'f_lamp') { boss.blind = true; emit(b, 'status', boss, { text: '빛을 잃음' }); log(b, `삼킨 등불을 부쉈다! 이제 체력을 못 채우지만, 주위도 어두워진다.`, 'good'); changeLight(b, -25); }
  }
  // 적이 쓰러졌다: 불러낸 것이 함께 사라지고, 지휘가 풀린다
  function fallen(b, f) {
    const mine = b.foes.filter((o) => o.by === f.uid && !o.corpse);
    mine.forEach((o) => { vanish(b, o); if (o.holds) release(b, o); });
    if (mine.some((o) => !o.body)) C().log(b, `${josa(f.name, '이', '가')} 쓰러지자 불러낸 것도 같이 사라졌다.`, 'good');
    stunned(b, f);
  }

  // ---------- 라운드와 차례 ----------
  function round(b) {
    const { log, emit, partyStress } = C();
    b.foes.forEach((f) => { const p = breath(b, f); if (p) { emit(b, 'status', f, { text: p === 'in' ? '들숨' : '날숨' }); log(b, p === 'in' ? `${josa(f.name, '이', '가')} 숨을 들이마신다. 이번 턴은 받는 피해 +30%. 큰 기술을 쓸 때다.` : `${josa(f.name, '이', '가')} 숨을 내쉰다. 이번 턴은 받는 피해 −40%.`, p === 'in' ? 'good' : 'bad'); } });
    for (const c of alive(b, 'f_chain')) if (!hero(b, c.holds) || --c.left <= 0) { vanish(b, c); release(b, c); }
    for (const p of alive(b, 'f_pot')) if (--p.grow <= 0) {
      const at = b.foes.indexOf(p);
      vanish(b, p);
      const f = spawn(b, 'bloom', at, { by: p.by });
      emit(b, 'status', f, { text: '피어남!' });
      log(b, '화분에서 유리꽃이 피면서 꽃가루가 터졌다!', 'bad');
      partyStress(b, 5);
    }
    C().checkOver(b);
  }
  const lag = (h) => (h.st.puppet ? -40 : 0); // 지목된 사람은 그 라운드의 맨 끝에 움직인다: 그 전에 풀 기회가 있다
  // 제 뜻대로 움직이지 못하는 차례면 true
  function turn(b, u) {
    const { emit, log, hurt, addStress } = C(), rng = b.run.rng;
    if (u.st.hide) u.st.hide--;
    if (u.side === 'foe') return !!D.FOES[u.key].still;
    if (u.st.held) {
      const c = b.foes.find((f) => f.uid === u.st.held);
      if (!c) delete u.st.held;
      else if (b.heroes.every((h) => h === u || h.st.held)) { vanish(b, c); release(b, c); } // 구해 줄 사람이 없으면 줄이 느슨해진다
      else { emit(b, 'status', u, { text: '묶여서 차례를 놓침', bad: true }); log(b, `${josa(u.name, '은', '는')} 닻줄에 묶여 꼼짝도 못 한다. 닻줄부터 끊어라.`, 'bad'); addStress(b, u, 4); return true; }
    }
    const p = u.st.puppet;
    if (!p || b.round <= p.r) return false;
    delete u.st.puppet;
    const near = b.heroes.filter((h) => h !== u && !h.door); // 사경에 든 동료는 치지 않는다
    if (!near.length) return false;
    const t = rng.pick(near), d = B().damageRange(b, u, t, { mod: -0.35 }), n = rng.int(d[0], d[1]);
    emit(b, 'act', u, { name: '조종당함', attack: true, targets: [t.uid] });
    log(b, `지휘봉에 홀린 ${josa(u.name, '이', '가')} ${josa(t.name, '을', '를')} 쳤다. 피해 ${n}`, 'bad');
    hurt(b, t, n, {});
    addStress(b, t, 6); addStress(b, u, 4);
    return true;
  }

  // ---------- 사경 후유증: run에 적으므로 탐험이 끝나면 사라진다 ----------
  const SCAR = { dmg: -0.1, speed: -1 };
  function scar(run, h, b) {
    if (!on(run, 'f_hide') || (run.scars || {})[h.uid]) return;
    run.scars = Object.assign({}, run.scars, { [h.uid]: 1 });
    if (b) C().log(b, `${h.name}: 사경을 넘겼지만 후유증이 남았다. 이번 탐험 동안 피해 −10%, 속도 −1.`, 'bad');
  }
  const scarred = (x, h) => !!(x && x.scars && x.scars[h.uid] && on(x, 'f_hide'));
  const base = { heroMod: Lab.heroMod, about: Lab.about, pack: Lab.pack, cool: Lab.cool, drop: Lab.drop, view: Lab.view, step: Lab.step };
  Lab.heroMod = (b, h, key) => base.heroMod(b, h, key) + (SCAR[key] && scarred(b.run, h) ? SCAR[key] : 0);
  Lab.about = (x, h) => base.about(x, h).concat(scarred(x, h) ? [['사경 후유증', '피해 −10%, 속도 −1. 야영할 때 봉합사가 고쳐 준다', true]] : []);
  // 전투가 끝나 상처를 추스르기 직전 (run.js의 finishBattle)
  Lab.cool = (run) => {
    base.cool(run);
    if (run.battle && run.battle.over !== 'lose') run.party.forEach((h) => { if (h.door) scar(run, h); });
    if (run.battle && run.battle.over !== 'win') run.rover = run.raid = null;
  };

  // ---------- 탐험 ----------
  Lab.pack = (c, run) => {
    base.pack(c, run);
    const own = LAIR[run.expedition];
    if (run.well || !on(run, 'f_big') || !own) return;
    const spots = run.map.rooms.filter((r) => r.kind === 'battle' && !r.nem);
    for (let i = 0; i < 2 && spots.length; i++) if (!i || run.rng.chance(40)) spots.splice(run.rng.int(0, spots.length - 1), 1)[0].id = run.rng.pick(own);
  };
  // 떠돌이 보스: 싸움이 없는 방에 들어설 때마다 5%. 한 탐험에 저마다 한 번
  const ROAM = 5, RAID = 20;
  const laden = (run) => (YD.explore && YD.explore.packUsed ? YD.explore.packUsed(run) >= YD.explore.packSize(run) : run.silver >= 100);
  const CALL = { f_guest: (run) => run.light <= 25, f_collector: laden };
  function fight(run, id) { run.phase = 'battle'; run.battle = B().createBattle(run, id, null); }
  function prowl(run) {
    if (!on(run, 'f_rover') || run.well) return false;
    const r = run.map.rooms[run.at];
    if (!r.done && !['event', 'rest', 'empty'].includes(r.kind)) return false;
    for (const k in CALL) if (!(run.met || {})[k] && CALL[k](run) && run.rng.chance(ROAM)) {
      run.met = Object.assign({}, run.met, { [k]: 1 });
      run.rover = k;
      fight(run, k);
      return true;
    }
    return false;
  }
  Lab.drop = (run, kind) => {
    if (!run.rover) return base.drop(run, kind);
    const left = Object.keys(SPOILS).filter((k) => SPOILS[k].from === run.rover && !(run.owned || []).includes(k) && !(run.found || []).includes(k));
    if (!on(run, 'trinket') || !run.found || !left.length) return null;
    const id = run.rng.pick(left);
    run.found.push(id);
    return id;
  };
  // 야영: 망보는 사람이 없으면 불을 끈 뒤 습격당할 수 있다. 다른 묶음의 야영 일도 watch: true면 망을 본다
  const camping = (run) => run.event && run.event.id === 'rest' && on(run, 'camp');
  const watches = (c) => !!c.role && (c.watch || /불침번|망을|망보|앞길을 살핀다/.test(c.label));
  const risky = (run) => on(run, 'f_rover') && !run.well;
  Lab.view = (run) => {
    const v = base.view(run);
    if (!camping(run) || !v.camp) return v;
    return Object.assign({}, v, { choices: v.choices.map((c) => {
      let more = '';
      if (c.id === 'end' && risky(run) && v.camp.used.length) more = v.camp.watch ? ' · 망보는 사람이 있다' : ` · 습격당할 확률 ${RAID}%`;
      if (watches(c) && risky(run)) more = ' · 습격을 막는다';
      if (c.role === 'sew' && on(run, 'f_hide') && Object.keys(run.scars || {}).length) more = ' · 사경 후유증을 없앤다';
      return more ? Object.assign({}, c, { hint: c.hint + more }) : c;
    }) });
  };
  Lab.step = (run, i, c, apply) => {
    const camp = camping(run), r = base.step(run, i, c, apply), t = camp && run.event.camp;
    if (!t) return r;
    if (!r) {
      if (watches(c)) t.watch = true;
      if (c.role === 'sew' && on(run, 'f_hide') && Object.keys(run.scars || {}).length) { run.scars = {}; t.notes.push('사경 후유증이 아물었다'); }
    } else if (r.rested && t.used.length && risky(run) && !t.watch && run.rng.chance(RAID)) {
      run.raid = 'near';
      r.text += ' 불이 꺼지자 사방에서 발소리가 다가온다. 습격이다!';
    }
    return r;
  };
  // 쉼터를 떠나려는 순간 (run.js의 leaveSpot)
  function raid(run) {
    if (run.raid !== 'near') { if (run.raid) run.raid = null; return; }
    run.raid = 'on';
    const pool = D.EXPEDITIONS[run.expedition].pools.hallBattle;
    fight(run, run.rng.pick(pool));
  }

  // ---------- 화면에 적을 글 ----------
  const TIPS = {
    foreman: '빈자리에 광부를 부른다. 광부 하나마다 방어 +10%. 갱도장이 쓰러지면 광부도 사라지니, 어느 쪽부터 칠지 골라라. 번호를 부르면 피해 14를 주거나 기절시켜서 끊는다.',
    gardener: '빈자리에 화분을 심는다. 두 턴 뒤에 유리꽃이 피니 그 전에 깨라. 거름을 주면 다음은 가지치기다. 피해 13을 주거나, 기절시키거나, 자리를 옮겨서 끊어라.',
    lungkeeper: '두 열을 차지한다. 홀수 턴에는 숨을 들이마시고(받는 피해 +30%), 짝수 턴에는 내쉰다(−40%). 큰 기술은 들이마실 때 써라. 숨을 모으면 피해 12를 주거나, 기절시키거나, 자리를 옮겨서 끊어라.',
    conductor: '한 명을 가리켜 다음 턴 끝에 동료를 치게 한다. 그 사람을 치료하거나 달래 주면 풀린다. 지휘자를 기절시켜도 풀린다. 합창은 피해 12를 줘서 끊어라.',
    captain: '한 명을 닻줄로 묶는다. 맨 앞에 생긴 닻줄을 끊어서 구해라. 선장이 쓰러져도 풀린다. 물이 빠지면 다음은 파도다. 피해 15를 줘서 끊어라.',
    boss: '손, 입, 등불이 한 몸이다. 손을 부수면 약해진다. 등불을 부수면 체력을 못 채우지만, 우리도 어두워진다. 입을 쓰러뜨리면 끝난다. 어둠을 들이마실 때는 입에 피해 18을 줘라.',
  };
  const foeTip = (run, u) => (news(run) && (u.body || u.key !== 'boss') && TIPS[u.key] ? TIPS[u.key] : D.FOES[u.key].tip + (u.key === 'moth' && on(run, 'f_hide') ? ' 재 속에 숨으면 여럿을 때리는 기술로만 맞힐 수 있다.' : ''));
  // 몸에 걸린 표시: [글, 색]
  function signs(b, u) {
    const t = [], st = u.st || {};
    if (st.hide > 0) t.push(['은신', 'virtue']);
    if (st.held) t.push(['묶임', 'bad']);
    if (st.puppet) t.push(['지목됨', 'crack']);
    if (u.side === 'hero') { if (b && scarred(b.run, u)) t.push(['후유증', 'bad']); return t; }
    if (b && breath(b, u)) t.push(breath(b, u) === 'in' ? ['들숨 +30%', 'bad'] : ['날숨 −40%', 'good']);
    if (u.maimed) t.push(['손 부서짐', 'bad']);
    if (u.blind) t.push(['등불 깨짐', 'bad']);
    return t;
  }
  // 머리 위에 띄우는 예고: [큰 글, 작은 글]
  function notice(b, u) {
    if (u.grow) return [`${u.grow}턴 뒤 핀다`, '그 전에 깨뜨려라'];
    if (u.holds && hero(b, u.holds)) return [`${hero(b, u.holds).name} 붙잡음`, `끊어라 · ${u.left}턴`];
    if (u.st && u.st.puppet) return ['동료를 친다', '치료하거나 달래면 풀림'];
    return null;
  }

  Object.assign(Lab, { KINDS, foeKind, versus, troop, span, girth, foeStat, taken, breath, hidden, reveal, acted, foePlan, foeSkills, foeExtra, shatter, fallen, stunned, soothed, round, lag, turn, scar, prowl, raid, foeTip, signs, notice, RAID, SPOILS });
})(typeof window !== 'undefined' ? window : globalThis);
