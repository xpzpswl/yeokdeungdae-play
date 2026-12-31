// 레이드: 「모르그라스」. 넷이서 한 마리와 길게 싸운다. 부위를 부수면 약해지고 전설 재료를 더 준다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const res = (stun, bleed, blight, move) => ({ stun, bleed, blight, move }), ALL = [1, 2, 3, 4];
  Object.assign(D.FOE_SKILLS, {
    g_slam: { name: '사슬 내려치기', from: ALL, ranks: [1, 2], pick: 'all', acc: 90, crit: 5, dmg: [6, 9], w: 0 },
    g_sweep: { name: '하늘빛으로 훑기', from: ALL, ranks: ALL, pick: 'all', acc: 90, dmg: [2, 4], stress: 6, w: 0 },
    g_stare: { name: '오래 바라보기', from: ALL, ranks: ALL, pick: 'stressed', acc: 95, crit: 5, dmg: [5, 8], stress: 12, mark: 2, w: 0 },
    g_tide: { name: '땅째 끌어당기기', from: ALL, ranks: [3, 4], pick: 'all', acc: 90, dmg: [3, 6], push: -2, move: 100, w: 0 },
    g_kick: { name: '뿔로 짓누르기', from: ALL, ranks: ALL, acc: 88, crit: 6, dmg: [6, 10], w: 0 },
    g_grab: { name: '움켜쥐기', from: ALL, ranks: ALL, acc: 200, crit: 0, dmg: [2, 4], grab: true, w: 0 },
    g_draw: { name: '두 힘을 모으는 중', from: ALL, ranks: [], pick: 'none', charge: 'g_burn', breakAt: 60, wait: 2, w: 0 }, // breakAt은 몸의 최대 체력에 맞춰 다시 정한다(BREAK)
    g_tick: { name: '두 힘을 모으는 중', from: ALL, ranks: [], pick: 'none', w: 0 },
    g_burn: { name: '칠천 년 치의 불', from: ALL, ranks: ALL, pick: 'all', acc: 100, crit: 8, dmg: [9, 13], stress: 10, w: 0 },
  });
  const foe = (name, hp, prot, r, tip, more) => Object.assign({ name, blow: 'blunt', hp, speed: 4, dodge: 0, prot, skills: ['g_kick'], res: r, tip }, more);
  const FOES = {
    g_titan: foe('모르그라스', 190, 0.05, res(200, 50, 50, 200), '사슬 감긴 팔이 있으면 방어 +25% · 하늘 눈이 있으면 스트레스 공격과 체력 회복 · 체력에 따라 행동 변화\n저지 성공 시: 한 턴 동안 무너짐, 받는 피해 +50%', { boss: true, big: true, size: 2 }),
    g_arm: foe('사슬 감긴 팔', 64, 0.15, res(200, 60, 25, 200), '파괴 시: 몸 방어 감소 · 내려치기와 움켜쥐기 불가 · 봉인의 사슬 추가 획득', { still: true, big: true, skills: [] }),
    g_eye: foe('하늘 눈', 46, 0, res(200, 40, 60, 200), '파괴 시: 바라보기 불가 · 체력 회복 불가 · 감긴 하늘 눈 추가 획득', { still: true, big: true, skills: [] }),
  };
  for (const k in FOES) Object.defineProperty(D.FOES, k, { enumerable: false, value: FOES[k] });
  Object.defineProperty(D.ENCOUNTERS, 'g_raid', { enumerable: false, value: { name: '모르그라스', silver: 150, foes: ['g_arm', 'g_titan', 'g_eye'], boss: true, fatigue: 18, raid: true } });
  Object.defineProperty(D.EXPEDITIONS, 'raid', { enumerable: false, value: { name: '금 간 봉인', depth: '레이드', power: 1.1, bonus: 0, need: null, info: '레이드 보스와 바로 전투', goal: '「모르그라스」를 쓰러뜨린다',
    desc: '맨 아래. 함께 잠든 두 수장의 꿈이 뒤엉키더니, 주인보다 먼저 눈을 떴다.', hall: { battle: 0, event: 0 }, pools: { battle: ['first'], goal: ['g_raid'], hallBattle: ['drip'], event: ['spring'] },
    maps: [{ rooms: ['S 0 1 start', 'G 1 1 goal=g_raid'], halls: 'S-G' }] } });

  const base = { mutate: Lab.mutate, foePlan: Lab.foePlan, foeStat: Lab.foeStat, shatter: Lab.shatter, round: Lab.round, taken: Lab.taken, turn: Lab.turn, notice: Lab.notice, foeExtra: Lab.foeExtra, signs: Lab.signs, foeTip: Lab.foeTip };
  const part = (b, f, key) => b.foes.find((o) => o.key === key && o.by === f.uid);
  const phase = (f) => (f.hp > f.maxHp * 0.66 ? 1 : f.hp > f.maxHp * 0.33 ? 2 : 3);
  Lab.mutate = (b) => {
    const t = b.foes.find((f) => f.key === 'g_titan');
    if (t) b.foes.forEach((f) => { f.body = t.uid; if (f !== t) f.by = t.uid; });
    base.mutate(b);
  };
  Lab.foeStat = (b, u, key) => {
    if (u.key !== 'g_titan') return base.foeStat(b, u, key);
    if (key === 'prot') return part(b, u, 'g_arm') ? 0.25 : 0;
    return key === 'dmg' && phase(u) === 3 ? 0.15 : 0;
  };
  // 한 턴에 두 번. 1단계: 부위 파괴, 2단계: 붙잡힌 동료 구하기, 3단계: 큰 불 저지
  const PLAN = { 1: [['slam', 'sweep'], ['kick', 'stare']], 2: [['grab', 'sweep'], ['tide', 'slam'], ['kick', 'stare']], 3: [['kick', 'draw'], ['stare', 'slam']] };
  const BREAK = 0.17, GRIP = 0.26, SQUEEZE = [4, 7], DOWN = 1.5; // 저지에 드는 피해(몸 최대 체력의 몫), 손아귀를 여는 피해(팔 최대 체력의 몫), 턴마다 조이는 피해, 무너졌을 때 받는 피해
  const down = (b, f) => (f.g_down || 0) >= b.round;
  Lab.foePlan = (b, f) => {
    if (f.key !== 'g_titan') return base.foePlan(b, f);
    if (down(b, f) && (f.slot === 0 || f.g_down > b.round)) return null;
    if (f.charging) return f.slot === 0 ? (b.round % 2 ? 'g_kick' : 'g_tide') : f.charging.wait > 1 ? 'g_tick' : 'g_burn';
    const p = PLAN[phase(f)];
    const a1 = f.slot === 0 && f.aim && f.aim.r === b.round && f.aim.slot === 1 ? f.aim.step : f.g_step; // 두 번째 행동은 턴 첫머리에 벌써 정했다. 첫 번째도 그 짝으로
    let id = p[(a1 || 0) % p.length][f.slot];
    if (f.slot === 1) f.g_step = (f.g_step || 0) + 1;
    if (id === 'grab') { const a = part(b, f, 'g_arm'); if (!a || a.holds || b.heroes.length < 2) id = a ? 'kick' : 'tide'; }
    if (id === 'slam' && !part(b, f, 'g_arm')) id = 'kick';
    if ((id === 'stare' || id === 'sweep') && !part(b, f, 'g_eye')) id = 'tide';
    return 'g_' + id;
  };
  // 보스는 「첫 행동 → 우리 → 두 번째 행동」으로 움직인다. 턴을 마치면 두 번째 행동 뒤에 다음 턴의 첫 행동이 바로 오므로, 그것도 미리 알려 준다
  function first(b, u) {
    if (u.corpse || !u.aim || u.aim.r !== b.round || u.aim.slot !== 1) return null;
    const slot = u.slot, aim = u.aim, c = u.charging, next = !b.queue.some((q) => q.uid === u.uid && q.slot === 0);
    if (next) { b.round++; u.charging = aim.id === 'g_draw' ? { wait: 2 } : aim.id === 'g_burn' ? null : c; }
    u.slot = 0; const id = Lab.foePlan(b, u); u.slot = slot; u.charging = c; if (next) b.round--; if (!id) return null;
    const s = D.FOE_SKILLS[id], to = s.ranks.map((r) => b.heroes[r - 1]).filter(Boolean).map((h) => h.uid);
    u.aim = { r: b.round, slot: 0, id, to }; const I = YD.battle.intent(b, u); u.aim = aim; return I;
  }
  Lab.round = (b) => {
    const t = b.foes.find((f) => f.key === 'g_titan');
    if (t) {
      const { emit } = C(), a = part(b, t, 'g_arm');
      if (a && a.holds && !b.heroes.some((h) => h.uid === a.holds && h.st.held === a.uid)) a.holds = null;
      if (part(b, t, 'g_eye') && b.round > 1 && t.hp < t.maxHp) { const n = Math.min(t.maxHp - t.hp, Math.round(t.maxHp * 0.015)); t.hp += n; emit(b, 'heal', t, { n }); }
    }
    base.round(b);
  };
  // 단계가 바뀐다: 그 자리에서 다음 행동도 새 단계의 것으로 바꾼다
  Lab.ache = (b, u, n) => {
    if (u.key === 'g_arm' && u.holds) { u.grip -= n; if (u.grip <= 0) letGo(b, u); return; }
    if (u.key !== 'g_titan' || u.hp <= 0) return;
    const now = phase(u); if ((u.g_phase || 1) >= now) return;
    u.g_phase = now; u.g_step = 0; if (u.aim) u.aim.step = 0;
    C().emit(b, 'phase', u, { n: now });
    C().log(b, now === 2 ? '봉인이 흔들린다. 거대한 손이 움직이기 시작했다.' : '봉인이 갈라졌다. 사슬 사이로 불이 새어 나온다!', 'bad');
  };
  // 저지당하면 무너진다: 다음 턴이 끝날 때까지 받는 피해가 는다
  Lab.toppled = (b, f) => {
    if (f.key !== 'g_titan') return;
    f.g_down = b.round + 1; C().emit(b, 'topple', f, {}); C().log(b, '모르그라스가 무너졌다! 지금이 기회다. 받는 피해 +50%', 'good');
  };
  Lab.taken = (b, dst) => base.taken(b, dst) * (dst.key === 'g_titan' && down(b, dst) ? DOWN : 1);
  // 붙잡기: 팔에 피해를 주면 놓는다. 못 구하면 턴마다 조여든다
  function letGo(b, a) {
    const h = b.heroes.find((x) => x.uid === a.holds); a.holds = null;
    if (!h || h.st.held !== a.uid) return;
    delete h.st.held; C().emit(b, 'loose', h, { by: a.uid }); C().log(b, `${josa(h.name, '이', '가')} 손아귀에서 풀려났다.`, 'good');
  }
  Lab.foeExtra = (b, f, s, targets) => {
    base.foeExtra(b, f, s, targets);
    if (f.key === 'g_titan' && f.charging) {
      if (s === D.FOE_SKILLS.g_draw) f.charging.breakAt = Math.round(f.maxHp * BREAK);
      if (s === D.FOE_SKILLS.g_tick) f.charging.wait--;
    }
    const a = s.grab && part(b, f, 'g_arm'), h = a && !a.holds && targets.find((x) => b.heroes.includes(x) && !x.door);
    if (!h) return;
    a.holds = h.uid; a.gripMax = a.grip = Math.max(6, Math.round(a.maxHp * GRIP)); h.st.held = a.uid; h.st.hide = 0;
    C().emit(b, 'seize', h, { by: a.uid }); C().log(b, `${josa(h.name, '이', '가')} 붙잡혔다. 사슬 감긴 팔을 쳐서 구해라!`, 'bad');
  };
  Lab.grasped = (b, u) => (b.foes.some((f) => f.uid === u.st.held && f.key === 'g_arm') ? `${josa(u.name, '이', '가')} 붙잡혀 있어요. 사슬 감긴 팔을 치면 풀려나요` : '');
  Lab.turn = (b, u) => {
    const a = u.side === 'hero' && u.st.held && b.foes.find((f) => f.uid === u.st.held && f.key === 'g_arm');
    if (!a) return base.turn(b, u);
    if (u.st.hide) u.st.hide--;
    if (u.door || b.heroes.every((h) => h === u || h.st.held)) { letGo(b, a); return false; }
    const n = Math.round(b.run.rng.int(SQUEEZE[0], SQUEEZE[1]) * (b.run.power || 1)); C().emit(b, 'squeeze', u, { by: a.uid }); C().log(b, `손아귀가 ${josa(u.name, '을', '를')} 조인다. 피해 ${n}`, 'bad');
    C().hurt(b, u, n, {}); if (b.heroes.includes(u)) C().addStress(b, u, 5);
    if (u.door && a.holds) letGo(b, a);
    return true;
  };
  Lab.notice = (b, u) => {
    const h = u.key === 'g_arm' && u.holds && b.heroes.find((x) => x.uid === u.holds);
    return h ? [`${h.name} 붙잡힘`, `피해 ${Math.max(1, u.grip)}이면 구출`] : base.notice(b, u);
  };
  Lab.shatter = (b, f) => {
    if (f.key === 'g_arm' && f.holds) letGo(b, f);
    const t = b.foes.find((o) => o.uid === f.by && o.key === 'g_titan');
    base.shatter(b, f);
    if (!t) return;
    b.run.broke = Object.assign({}, b.run.broke, { [f.key]: 1 });
    C().emit(b, 'broke', t, { part: f.key });
    C().log(b, `${josa(f.name, '을', '를')} 부쉈다! ${f.key === 'g_arm' ? '몸의 방어가 떨어졌다. 이제 내려치지도 붙잡지도 못한다.' : '이제 바라보지도, 체력을 채우지도 못한다.'} 전설 재료를 더 얻는다.`, 'good');
    b.heroes.slice().forEach((h) => C().addStress(b, h, -6));
  };
  Lab.signs = (b, u) => { const t = base.signs(b, u); if (u.key === 'g_titan') { t.push([`${phase(u)}단계`, 'crack']); if (b && down(b, u)) t.push(['무너짐 +50%', 'good']); } if (u.st && u.st.held && b && Lab.grasped(b, u)) { const i = t.findIndex((x) => x[0] === '묶임'); if (i >= 0) t[i] = ['붙잡힘', 'bad']; } return t; };
  if (base.foeTip) Lab.foeTip = (run, u) => (FOES[u.key] ? FOES[u.key].tip : base.foeTip(run, u));
  const baseKind = Lab.foeKind;
  Lab.foeKind = (key) => (FOES[key] ? 'sea' : baseKind(key));
  // 레이드 입장: 지도를 걷지 않고 보스 앞에서 시작한다. run.direct가 없으면 예전에 저장한 레이드라 걷던 방식 그대로 간다
  function storm(run) {
    const at = run.map.rooms.findIndex((r) => r.kind === 'goal');
    run.direct = true; run.prev = run.at; run.at = at; YD.run.enter(run, run.map.rooms[at]);
  }
  YD.raid = { phase, storm, down, first };
})(typeof window !== 'undefined' ? window : globalThis);
