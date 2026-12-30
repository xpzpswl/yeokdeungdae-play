// 유품을 차지한 괴물: 두고 온 장비 가운데 가장 값진 한 점은 용병을 쓰러뜨린 종류의 괴물이 가져간다.
// 캠페인에는 pile.thief = { key, title, lv, it }, 탐험에는 run.thief(그 복사본 + mates, got). DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const MAX = 4, WON = 0.08, ALL = [1, 2, 3, 4], res = (stun, bleed, blight, move) => ({ stun, bleed, blight, move });
  Object.assign(D.FOE_SKILLS, {
    t_bite: { name: '물고 흔들기', from: ALL, ranks: [1, 2, 3], pick: 'weak', acc: 88, crit: 6, dmg: [4, 6], bleed: [2, 3, 95], w: 3 },
    t_chop: { name: '무겁게 내리찍기', from: ALL, ranks: [1, 2], acc: 88, crit: 6, dmg: [5, 8], w: 3 },
    t_claw: { name: '집게로 밀어내기', from: ALL, ranks: [1, 2, 3], acc: 88, crit: 4, dmg: [4, 7], push: 1, move: 95, w: 3 },
    t_hook: { name: '갈고리로 끌어오기', from: ALL, ranks: [3, 4], acc: 90, dmg: [3, 6], push: -2, move: 100, w: 3 },
    // 빼앗은 장비를 쓴다: 무기, 방어구, 장신구
    t_swing: { name: '빼앗은 무기 휘두르기', from: ALL, ranks: ALL, acc: 90, crit: 12, dmg: [5, 8], stress: 4, w: 3 },
    t_guard: { name: '빼앗은 갑옷 뒤로 숨기', from: ALL, ranks: [], pick: 'none', selfHeal: 4, w: 2 },
    t_lure: { name: '빼앗은 장신구 흔들기', from: ALL, ranks: ALL, pick: 'stressed', acc: 95, dmg: [1, 3], stress: 11, w: 3 },
  });
  const TOOL = { w: 't_swing', a: 't_guard', c: 't_lure' };
  const WAY = { w: '더 세게 때린다', a: '더 단단하다', c: '더 빠르고 잘 피한다' };
  const foe = (name, blow, hp, speed, dodge, prot, skill, r, tip) => ({ name, blow, hp, speed, dodge, prot, big: true, skills: [skill], res: r, tip });
  const FOES = {
    t_beast: foe('끈투성이 개', 'slash', 44, 6, 8, 0.05, 't_bite', res(45, 15, 40, 45), '약한 동료를 골라 물고 피를 흘리게 한다. 출혈에 약하다.'),
    t_human: foe('겹옷 입은 자', 'slash', 50, 3, 0, 0.15, 't_chop', res(45, 60, 15, 50), '앞의 두 열을 무겁게 내리찍는다. 부식에 약하다.'),
    t_sea: foe('짐 진 소라게', 'blunt', 48, 2, 0, 0.25, 't_claw', res(50, 50, 15, 80), '껍데기가 단단하다. 집게로 동료를 뒤로 밀어낸다. 방어를 무시하는 부식에 약하다.'),
    t_machine: foe('줍는 기계', 'blunt', 48, 4, 2, 0.15, 't_hook', res(15, 80, 35, 60), '후열을 끌어낸다. 피가 없어 출혈은 잘 안 듣고, 기절에 약하다.'),
  };
  const KIN = { t_beast: 'beast', t_human: 'human', t_sea: 'sea', t_machine: 'machine' };
  const TITLES = ['놓지 않는', '이름을 모으는', '되돌아오는', '밤마다 닦는', '주인을 흉내 내는', '값을 모르는'];
  for (const k in FOES) Object.defineProperty(D.FOES, k, { enumerable: false, value: FOES[k] });
  Object.defineProperty(D.ENCOUNTERS, 'g_thief', { enumerable: false, value: { name: '유품을 차지한 것', silver: 34, foes: ['hound', 'wax'] } }); // 무리는 troop이 다시 짠다

  const nameOf = (t) => `${t.title} ${D.FOES[t.key].name}`;
  const kinText = (k) => `${Lab.KINDS[k]}에게 피해 +${Math.round(WON * 100)}%`;
  // 장비의 이력에 남는 사람이 아닌 주인. at: 몇 대 사용자 다음이었는지
  const mark = (t) => (t.it.log.foes || []).slice(-1)[0];
  // 유품 더미에서 한 점을 차지한다. kin: 마지막으로 용병을 쓰러뜨린 적의 종류
  function seize(rng, p, kin, kills) {
    p.thief = null;
    const x = p.items.slice().sort((a, b) => G.worth(b.it) - G.worth(a.it))[0];
    if (!x) return null;
    p.items = p.items.filter((o) => o !== x);
    const key = Object.keys(KIN).find((k) => KIN[k] === kin) || rng.pick(Object.keys(KIN));
    p.thief = { key, title: rng.pick(TITLES), lv: 1, it: x.it };
    (x.it.log.foes = x.it.log.foes || []).push({ name: nameOf(p.thief), key, exp: D.EXPEDITIONS[p.exp].name, at: x.it.log.who.length, kills: kills || 0 });
    return p.thief;
  }
  // 던전에 남은 장비 모두: 더미와 괴물이 가진 것
  const field = (c) => c.piles.flatMap((p) => p.items.map((x) => x.it).concat(p.thief ? p.thief.it : []));

  // 떠날 때: 보통 전투가 있는 곳 하나를 차지하고 있다. 지도에 처음부터 보인다
  function lay(p, run) {
    if (!p || !p.thief) return;
    const { rooms, halls } = run.map, far = Math.max(...rooms.map((r) => r.x)), at = (s) => (s.x !== undefined ? s.x : (rooms[s.a].x + rooms[s.b].x) / 2 + 0.2);
    const near = (l) => l.sort((a, b) => Math.abs(at(a) - far * 0.6) - Math.abs(at(b) - far * 0.6))[0], free = (s) => !s.quest && !s.nem && !s.secret && !s.done;
    const s = near(rooms.filter((r) => r.kind === 'battle' && free(r))) || near(halls.filter((h) => h.kind === 'battle' && free(h))) || (run.rope && YD.rope.sleepers(run).filter(free).pop()) || near(rooms.filter((r) => ['event', 'empty'].includes(r.kind) && free(r)));
    if (!s) return;
    const old = s.kind === 'battle' && D.ENCOUNTERS[s.id];
    run.thief = Object.assign({}, p.thief, { got: false, mates: (old ? old.foes : ['wax']).filter((k) => !D.FOES[k].size && !D.FOES[k].big && !D.FOES[k].boss).slice(0, 2) });
    if (!run.thief.mates.length) run.thief.mates = ['wax'];
    Object.assign(s, { kind: 'battle', id: 'g_thief', thief: true, known: true, done: false });
  }
  // 귀환: 되찾았으면 자리를 비우고, 아니면 하루만큼 강해진다
  function after(c, run, lose, dead) {
    c.piles.forEach((p) => {
      if (!p.thief) return;
      if (run.thief && run.thief.got && p.exp === run.expedition) { p.thief = null; return; }
      if (lose && run.battle && run.battle.id === 'g_thief' && p.exp === run.expedition) mark(p.thief).kills += dead.length;
      p.thief.lv = Math.min(MAX, p.thief.lv + 1);
    });
  }

  // ---------- 전투 ----------
  const base = { troop: Lab.troop, mutate: Lab.mutate, foeSkills: Lab.foeSkills, foeExtra: Lab.foeExtra, fallen: Lab.fallen, foeKind: Lab.foeKind, foeTip: Lab.foeTip, foeStat: Lab.foeStat };
  const here = (run) => (run.thief && !run.thief.got ? run.thief : null);
  Lab.troop = (run, e) => (e !== D.ENCOUNTERS.g_thief ? base.troop(run, e) : here(run) ? [run.thief.key].concat(run.thief.mates) : run.thief ? run.thief.mates : base.troop(run, e));
  Lab.mutate = (b) => {
    base.mutate(b);
    const t = here(b.run), f = t && b.foes.find((o) => FOES[o.key]);
    if (!f) return;
    const s = G.BASES[t.it.b].slot, r = t.it.r;
    f.thief = true; f.title = f.name; f.name = nameOf(t);
    f.hp = f.maxHp = Math.round(f.maxHp * (1 + 0.15 * (t.lv - 1)) * (s === 'a' ? 1.1 + 0.03 * r : 1));
    if (s === 'a') f.prot += 0.08 + 0.02 * r;
    if (s === 'c') { f.speed += 2; f.dodge += 6 + 2 * r; }
    C().emit(b, 'shine', f, { ico: G.iconOf(t.it), r: t.it.r, foe: 1, name: (t.it.nick || G.nameOf(t.it)).replace(/ \+\d+$/, ''), text: `${josa(f.title, '이', '가')} 쥐고 있다. 쓰러뜨리면 되찾는다` });
    C().log(b, `${josa(f.name, '이', '가')} ${josa(G.nameOf(t.it), '을', '를')} 쥐고 있다. 쓰러뜨리면 되찾는다.`, 'bad');
  };
  Lab.foeSkills = (b, f, list) => (f.thief && here(b.run) ? list.concat(TOOL[G.BASES[b.run.thief.it.b].slot]) : base.foeSkills(b, f, list));
  Lab.foeExtra = (b, f, s, targets) => {
    base.foeExtra(b, f, s, targets);
    if (s === D.FOE_SKILLS.t_guard) { C().addMods(f, [['prot', 0.2, 2]]); C().emit(b, 'status', f, { text: '막아섰다' }); C().log(b, `${josa(f.name, '이', '가')} 빼앗은 갑옷 뒤로 숨었다. 방어가 올라간다.`, 'bad'); }
  };
  Lab.fallen = (b, f) => {
    base.fallen(b, f);
    const t = f.thief && here(b.run);
    if (!t) return;
    const it = t.it, kin = KIN[t.key], m = mark(t);
    t.got = true; m.won = true; it.log.won = kin; it.log.back++;
    b.run.kept.push(it);
    C().emit(b, 'shine', f, { ico: G.iconOf(it), r: it.r, back: 1, name: (it.nick || G.nameOf(it)).replace(/ \+\d+$/, ''), text: `되찾았다! ${kinText(kin)}` });
    C().log(b, `${josa(G.nameOf(it), '을', '를')} 되찾았다! 이제 ${kinText(kin)}.`, 'good');
    C().partyStress(b, -8);
  };
  Lab.foeKind = (key) => KIN[key] || base.foeKind(key);
  Lab.foeTip = (run, u) => (FOES[u.key] ? `${FOES[u.key].tip}${here(run) ? ` ${josa(G.nameOf(run.thief.it), '을', '를')} 빼앗아(${run.thief.lv}단계) ${WAY[G.BASES[run.thief.it.b].slot]}. 쓰러뜨리면 되찾는다.` : ''}` : base.foeTip(run, u));
  Lab.foeStat = (b, u, key) => { const t = key === 'dmg' && u.thief && b.run.thief; return base.foeStat(b, u, key) + (t ? 0.12 + 0.07 * (t.lv - 1) + (G.BASES[t.it.b].slot === 'w' ? 0.08 + 0.04 * t.it.r : 0) : 0); };

  YD.thief = { MAX, WON, KIN, WAY, nameOf, kinText, seize, field, lay, after };
})(typeof window !== 'undefined' ? window : globalThis);
