// 서린: 아주 가끔 부두에 나타나는 단 한 사람. 전용 전설 무기 「백로」를 들고 오고, 살아 있는 동안에는 그 칼을 아무에게도 넘기지 않는다.
// 보통 뽑기에는 섞이지 않는다: 자리(RANK)와 장비(BASES, NAMED)를 셀 수 없게 넣어 두었다. gear.js 바로 뒤에 불러온다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, Lab = YD.lab, KEY = 'musa', SWORD = 'w_musa', NAME = '서린';
  const RULE = { from: 4, pct: 6, again: 5, price: 150, high: 0.8, open: 0.2, fresh: 0.3, frail: 0.5, least: 15, back: -0.35 }; // frail: 늘 더 받는 피해. least: 적의 명중이 이보다 낮아지지 않는다. back: 회피 반격의 피해. from: 이 탐험부터, pct: 올 확률(%), again: 놓친 뒤 쉬는 탐험 수
  const hide = (o, k, v) => Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true });

  // ---------- 사람과 기술 ----------
  Object.assign(D.SKILLS, {
    m_cut: { name: '정면베기', from: [1, 2], side: 'foe', ranks: [1, 2], mod: 0.35, acc: 92, crit: 10, desc: '머리 위에서 곧게 내려 벤다. 이 기술로 적을 쓰러뜨리면 행동력 1을 돌려받는다.' },
    m_slip: { name: '스쳐 베기', from: [1, 2, 3], side: 'foe', ranks: [1, 2], mod: -0.2, acc: 96, crit: 4, selfBuff: [['dodge', 10, 2]], desc: '스치듯 베고 물러선다. 2차례 동안 회피 +10.' },
    m_high: { name: '상단 자세', from: [1, 2], side: 'self', ranks: [1, 2, 3, 4], high: true, mark: 2, desc: '칼을 머리 위로 들고 적을 끌어들인다. 다음 정면베기의 피해 +80%. 그때까지 받는 피해 +20%.' },
  });
  D.HEROES[KEY] = { name: NAME, blow: 'slash', role: '무인', tip: '동방에서 온 이름 높은 무인. 피하고, 피하면 반드시 되받아친다. 맞으면 크게 다친다.', hp: 36, dmg: [7, 12], speed: 7, dodge: 70, prot: 0, crit: 8, res: { stun: 35, bleed: 30, blight: 30, move: 45 }, pool: ['m_cut', 'm_slip', 'm_high', 'breathe'], core: ['m_cut'], skills: ['m_cut', 'm_slip', 'm_high', 'breathe'] };
  hide(D.RANK, KEY, 1.3);
  G.PASSIVE[KEY] = { name: '회피 반격', desc: '공격을 피하면 반드시 되받아친다. 기절하면 피하지 못하고, 받는 피해 +50%' };
  G.WORN[KEY] = ['m_cut', 'm_slip', 'breathe'];
  hide(G.BASES, SWORD, { slot: 'w', name: '환도', line: 'blade', sk: ['m_cut', 'm_slip'], dmg: [7, 12], from: 'deep' });
  hide(G.NAMED, 'l_musa', { b: SWORD, r: 4, name: '백로', aka: '돌아가지 못한 칼', desc: '아직 다치지 않은 적에게 피해 +30%', vs: (b, h, f) => (f.hp >= f.maxHp ? RULE.fresh : 0) });
  Object.assign(D.VOICE, { [KEY]: {
    crit: ['…들어갔다.', '한 번이면 충분해.', '방금 건… 스승님도 웃으셨을 거야.'],
    hurt: ['윽… 아직 칼은 놓지 않았어.', '…이 정도로 물러설 거였으면 배를 안 탔지.', '괜찮아. …조금만 떨어져 있어 줘.'],
    kill: ['…편히 가.', '끝났어. 다음은 누구야?'],
    door: ['{name}…! 눈 떠. 아직 할 얘기 남았잖아.', '{name}! …또 늦은 건가, 나는.'],
    camp: ['여기 별은… 고향이랑 자리가 조금 다르네.', '칼 닦는 소리, 시끄러우면 말해 줘.'],
  } });

  // 야영, 옷, 비장의 한 수, 데려가면 좋은 점
  const camp = (id, label, hint, fx) => ({ id, label, hint, fx });
  Lab.CAMPS[KEY] = [camp(KEY, '말없이 칼을 닦는다', '다음 두 전투 동안 전원 치명타 +5', { camp: { crit: 5 } }), camp('h_c_tea', '고향의 차를 끓인다', '전원 스트레스 −7', { stressAll: -7 }), camp('h_c_east', '동방의 이야기를 들려준다', '가장 지친 동료 스트레스 −18', { tired: { stress: -18 } })];
  Lab.CAMP[KEY] = { label: '말없이 칼을 닦는다', hint: '다음 두 전투 동안 전원 치명타 +5', fx: { camp: { crit: 5 } } };
  Lab.SKINS[KEY] = ['처음 옷'];
  D.SKILLS.u_musa = { ult: true, from: [1, 2, 3, 4], aoe: false, name: '파도 가르기', side: 'foe', ranks: [1, 2, 3], mod: 1.6, acc: 110, crit: 25, desc: '숨을 멈추고 한 적을 단번에 가른다.' };
  if (Lab.PERK) Lab.PERK[KEY] = '사건에서 겁먹지 않는다. 받는 스트레스 −20%';
  Object.assign((D.ICON = D.ICON || {}), { m_cut: 'cleave', m_slip: 'slash', m_high: 'riposte', u_musa: 'u_knight' });

  // ---------- 전투 ----------
  const base = { tuned: Lab.tuned, acted: Lab.acted, taken: Lab.taken, slew: Lab.slew }, up = (u) => !!(u && u.st && u.st.high && !u.door);
  Lab.tuned = (x, h, id) => { const s = base.tuned(x, h, id); return id === 'm_cut' && up(h) ? Object.assign({}, s, { mod: s.mod + RULE.high }) : s; };
  Lab.acted = (b, u, s) => {
    base.acted(b, u, s);
    b.m_cut = s.name === D.SKILLS.m_cut.name ? u.uid : null;
    if (b.m_cut) u.st.high = false;
    if (s.high) { u.st.high = true; YD.battle.core.emit(b, 'status', u, { text: '상단 자세' }); }
  };
  Lab.taken = (b, u) => base.taken(b, u) * (u.key === KEY ? 1 + RULE.frail + (up(u) ? RULE.open : 0) : 1);
  // 공격을 피하면 횟수에 상관없이 되받아친다. 기절했거나 사경이면 못 한다. battle.js의 counter가 부른다
  const BACK = { name: '회피 반격', mod: RULE.back, acc: 200, crit: 8 };
  // 장비와 기술로 회피가 더 올라도 최소한은 맞는다. 기절하면 몸이 굳어 피하지 못한다
  Lab.aimed = (b, src, dst, c) => (dst.key !== KEY || src.side !== 'foe' ? c : dst.st.stun ? c + YD.battle.stat(b, dst, 'dodge') : Math.max(RULE.least, c));
  Lab.dodged = (b, h) => (h.key === KEY && !h.door && !h.st.stun ? BACK : null);
  Lab.slew = (b, h, f) => {
    base.slew(b, h, f);
    if (h.key !== KEY || b.m_cut !== h.uid || !b.sq || !b.sq.on || b.m_back === b.round) return;
    b.m_back = b.round; b.sq.pow++; b.sq.max = Math.max(b.sq.max, b.sq.pow);
    YD.battle.core.emit(b, 'status', h, { text: '한칼! 행동력 +1' });
  };

  // ---------- 칼은 주인을 떠나지 않는다 ----------
  const mine = (h, it) => !!it && it.bind === h.uid;
  const fits0 = G.fits;
  G.fits = (h, it) => (h.key === KEY && G.BASES[it.b].slot === 'w' ? mine(h, it) && !it.broken : fits0(h, it));
  const locked = (h, s) => !!h && !!h.gear && mine(h, h.gear[s]);
  // 살아서 떠나는 사람의 짐: 제 칼은 들고 가고 나머지만 두고 간다
  G.leave = (h) => G.strip(h).filter((it) => !mine(h, it));

  // ---------- 부두에 온 날 ----------
  function born(c, rng) {
    const h = YD.run.rollHero(rng, KEY, { uid: 'h' + c.nextId++, name: NAME }), it = G.make(rng, SWORD, 4, 'l_musa');
    h.hp = h.maxHp = D.HEROES[KEY].hp; h.born = { dmg: 0, crit: 0, acc: 0 }; h.uniq = 1;
    it.sk = 'm_high'; it.bind = h.uid;
    h.gear = { w: it, a: null, c: null };
    return G.sync(h);
  }
  // 용병 명단을 새로 쓸 때마다 부른다. 안 데려간 채 하루가 지났으면 이미 떠났다
  function visit(c, rng) {
    const m = (c.musa = c.musa || { next: RULE.from });
    m.missed = false;
    if (m.done || c.tut || (YD.seorin.wait && !m.here)) return null; // wait: 그림이 다 들어올 때까지 저절로 나타나지 않는다
    if (m.here) { m.here = null; m.missed = true; m.next = c.trips + RULE.again; return null; }
    if (c.trips < m.next || !rng.chance(RULE.pct)) return null;
    const h = born(c, rng); m.here = h.uid; c.recruits.push(h);
    return h;
  }
  const here = (c) => (c.musa && c.musa.here && (c.recruits || []).find((h) => h.uid === c.musa.here)) || null;
  function joined(c, h) { if (h.uniq && c.musa) { c.musa.here = null; c.musa.done = 1; } }

  YD.seorin = { wait: true, KEY, SWORD, NAME, RULE, visit, born, here, joined, locked, mine };
})(typeof window !== 'undefined' ? window : globalThis);
