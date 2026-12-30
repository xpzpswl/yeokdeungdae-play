// 소모품: 던전에서 줍는 여섯 가지와, 전투 중에 소모품을 쓰는 규칙. 전투에서는 행동력 1을 쓰고 한 턴에 하나만. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const NEW = ['i_whet', 'i_pot', 'i_bait', 'i_bell', 'i_smoke', 'i_brew'], OLD = ['bandage', 'oil', 'tea'];
  // desc 보상과 가방에 적는 말, use 'walk' 이동 중에만, 'fight' 전투에서만, 'both'
  Object.assign(D.ITEMS, {
    i_whet: { name: '숫돌', desc: '다음 전투 동안 한 사람의 피해 +20%', use: 'walk' },
    i_pot: { name: '기름 단지', desc: '전투에서 던진다. 적 전열에 피해 4~12', use: 'fight' },
    i_bait: { name: '미끼 고기', desc: '전투에서 던진다. 적 하나가 다른 사람을 노리게 만든다', use: 'fight' },
    i_bell: { name: '녹슨 종', desc: '전투에서 울린다. 적 하나의 강력한 공격이 한 턴 늦어진다', use: 'fight' },
    i_smoke: { name: '연막 주머니', desc: '전투에서 터뜨린다. 이번 전투에서 퇴각하기가 훨씬 쉬워진다', use: 'fight' },
    i_brew: { name: '수상한 물약', desc: '마셔 봐야 안다. 약일 수도 있고 독일 수도 있다', use: 'both' },
  });
  // 전투 중의 회복은 이동 중보다 작다
  const FIGHT = { bandage: { hp: 6, desc: '한 사람의 체력 +6. 피도 멎는다' }, oil: { light: 20, desc: '등불 +20' }, tea: { calm: 18, desc: '한 사람의 스트레스 −18' } };
  const COST = 1, WHET = 0.2, SMOKE = 2, B = () => YD.battle, have = (run, id) => run.items[id] || 0, all = OLD.concat(NEW);
  const descOf = (id, fight) => (fight && FIGHT[id] ? FIGHT[id].desc : D.ITEMS[id].desc);
  const live = (b) => B().living(b).filter((f) => !(D.FOES[f.key] || {}).still);
  const potDmg = (f) => clamp(Math.round(f.maxHp * 0.25), 4, 12);
  const lured = (b, f) => { const I = B().intent(b, f); return I && I.dmg && !I.all && I.s ? b.heroes.filter((h) => !Lab.hidden(b, h) && I.s.ranks.includes(B().rankOf(b, h))) : []; };
  // 늦출 수 있는 강력한 공격: 화면의 붉은 테두리와 같은 기준
  const loud = (b, f) => { const I = B().intent(b, f); return !!I && !!I.dmg && !f.belled && B().fierce(b, f); };

  // 전투에서 이 소모품을 쓸 대상. 대상이 필요 없으면 []
  function targets(b, id) {
    if (id === 'bandage') return b.heroes.filter((h) => h.door || h.hp < h.maxHp || h.st.dots.some((d) => d.kind === 'bleed'));
    if (id === 'tea') return b.heroes.filter((h) => h.stress >= 1);
    if (id === 'i_brew') return b.heroes.slice();
    if (id === 'i_bait') return live(b).filter((f) => lured(b, f).length > 1);
    if (id === 'i_bell') return live(b).filter((f) => loud(b, f));
    if (id === 'i_pot') return B().living(b).filter((f) => B().rankOf(b, f) <= 2);
    return [];
  }
  const NONE = { bandage: '다친 동료가 없다', tea: '지친 동료가 없다', i_bait: '미끼를 물 만한 적이 없다', i_bell: '강력한 공격을 준비 중인 적이 없다', i_pot: '전열에 적이 없다' };
  const solo = (id) => ['oil', 'i_pot', 'i_smoke'].includes(id); // 고르지 않고 바로 쓴다
  function blocked(b, id) {
    if (!b || b.over || !b.sq || !b.sq.on) return '우리 차례에만 쓸 수 있다';
    if (!D.ITEMS[id] || !all.includes(id)) return '전투에서는 쓸 수 없다';
    if (D.ITEMS[id].use === 'walk') return '싸우기 전에 미리 써야 한다';
    if (!(have(b.run, id) > 0)) return '남은 것이 없다';
    if (b.itemAt === b.round) return '한 턴에 하나씩만 쓸 수 있다';
    if (b.sq.pow < COST) return '행동력이 모자란다';
    if (id === 'oil') return b.run.light >= 95 ? '등불이 이미 가득하다' : '';
    if (id === 'i_smoke') return b.smoke ? '이미 연기가 자욱하다' : (Lab.fleeOdds(b) || 0) >= 100 ? '지금도 언제든 달아날 수 있다' : '';
    return targets(b, id).length ? '' : NONE[id] || '';
  }
  // to: 고른 대상, by: 미끼를 물릴 동료
  function use(b, id, to, by) {
    const why = blocked(b, id); if (why) return { error: why };
    const l = targets(b, id), t = l.find((u) => u.uid === to);
    if (!solo(id) && !t) return { error: '거기에는 쓸 수 없다' };
    const bait = id === 'i_bait' && lured(b, t).find((h) => h.uid === by);
    if (id === 'i_bait' && !bait) return { error: '그 자리는 노릴 수 없다' };
    const C = B().core, josa = YD.util.josa, name = D.ITEMS[id].name;
    return B().aside(b, () => {
      b.run.items[id]--; b.itemAt = b.round; b.sq.pow -= COST;
      C.emit(b, 'item', t || null, { id, name, all: id === 'i_pot' ? l.map((f) => f.uid) : undefined });
      C.log(b, `${josa(name, '을', '를')} 썼다.`);
      if (id === 'bandage') { t.st.dots = t.st.dots.filter((d) => d.kind !== 'bleed'); C.heal(b, t, FIGHT.bandage.hp); }
      if (id === 'oil') C.changeLight(b, FIGHT.oil.light);
      if (id === 'tea') C.addStress(b, t, -FIGHT.tea.calm);
      if (id === 'i_pot') l.forEach((f) => { if (b.foes.includes(f) && !b.over) C.hurt(b, f, potDmg(f), {}); });
      if (id === 'i_bait') { t.aim.to = [bait.uid]; t.aim.lure = true; C.emit(b, 'status', t, { text: '미끼를 물었다' }); }
      if (id === 'i_bell') {
        const next = t.aim.id; t.belled = true;
        if (!t.charging) t.charging = { next, breakAt: 0, taken: 0 };
        t.aim.bell = true; t.aim.to = []; C.emit(b, 'status', t, { text: '멈칫했다' });
      }
      if (id === 'i_smoke') b.smoke = SMOKE;
      if (id === 'i_brew') brew(b.run, t, b);
    });
  }
  // 수상한 물약: 여섯 번에 네 번은 좋은 일. b가 없으면 이동 중이다
  const DOSE = [[2, 'heal'], [1, 'calm'], [1, 'fire'], [1, 'sour'], [1, 'fear']];
  function brew(run, h, b) {
    let roll = run.rng.next() * 6, k = 'heal'; for (const [w, x] of DOSE) { roll -= w; if (roll < 0) { k = x; break; } }
    const C = B().core, who = YD.util.josa(h.name, '은', '는');
    if (k === 'heal') { if (b) C.heal(b, h, 10); else h.hp = Math.min(h.maxHp, h.hp + 10); return `${who} 몸이 후끈해졌다. 체력 +10`; }
    if (k === 'calm') { if (b) C.addStress(b, h, -25); else h.stress = Math.max(0, h.stress - 25); return `${who} 마음이 놓였다. 스트레스 −25`; }
    if (k === 'fire') { if (b) { C.addMods(h, [['dmg', 0.3, 3]]); C.emit(b, 'status', h, { text: '힘이 솟는다' }); } else h.whet = Math.max(h.whet || 0, 0.3); return `${who} 힘이 솟는다. 다음 전투 동안 피해 +30%`; }
    if (k === 'sour') { if (b) { C.addMods(h, [['acc', -10, 2], ['dodge', -5, 2]]); C.emit(b, 'status', h, { text: '속이 뒤집힌다', bad: true }); } else h.hp = Math.max(1, h.hp - 5); return `${who} 속이 뒤집혔다. 체력 −5`; }
    if (b) C.addStress(b, h, 12); else h.stress = Math.min(99, Math.max(h.stress, h.stress + 12)); return `${who} 헛것을 봤다. 스트레스 +12`;
  }

  // ---------- 이동 중 ----------
  const walkable = (run) => NEW.filter((id) => have(run, id) > 0);
  function walkBlocked(run, id) {
    if (!YD.run.free(run)) return '이동 중에만 쓸 수 있다';
    if (!(have(run, id) > 0)) return '남은 것이 없다';
    if (D.ITEMS[id].use === 'fight') return '전투에서 쓴다';
    return id === 'i_whet' && run.party.every((h) => h.whet) ? '모두 이미 날을 갈았다' : '';
  }
  function walkUse(run, id, who) {
    const why = NEW.includes(id) ? walkBlocked(run, id) : '쓸 수 없다', h = run.party.find((x) => x.uid === who);
    if (why || !h) return { ok: false, text: why || '누구에게 쓸지 고른다' };
    if (id === 'i_whet' && h.whet) return { ok: false, text: '이미 날을 갈았다' };
    run.items[id]--;
    if (id === 'i_brew') return { ok: true, uid: who, text: brew(run, h) };
    h.whet = WHET;
    return { ok: true, uid: who, text: `${YD.util.josa(h.name, '이', '가')} 날을 갈았다. 다음 전투 동안 피해 +20%` };
  }
  const was = Lab.mutate;
  Lab.mutate = (b) => { was(b); b.heroes.forEach((h) => { if (h.whet) { h.st.mods.push({ k: 'dmg', v: h.whet, t: 99 }); delete h.whet; } }); };

  // ---------- 보상 ----------
  // 유물 하나, 늘 쓰는 것 하나, 새 소모품 하나. 유물이 다 떨어졌으면 새 소모품이 하나 더
  const SUP = [['bandage', 2], ['oil', 1], ['tea', 2]];
  function rewards(run, relics) {
    const pick = (l) => l.splice(Math.floor(run.rng.next() * l.length), 1)[0], news = NEW.slice(), item = (id, n) => ({ kind: 'item', id, n }), [id, n] = SUP[Math.floor(run.rng.next() * 3)];
    return [relics.length ? pick(relics) : item(pick(news), 1), item(id, n), item(pick(news), 1)];
  }
  YD.items = { NEW, OLD, all, FIGHT, COST, descOf, have, targets, lured, solo, blocked, use, potDmg, walkable, walkBlocked, walkUse, rewards };
})(typeof window !== 'undefined' ? window : globalThis);
