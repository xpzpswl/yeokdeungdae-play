// 레이드: 「등대를 입은 것」. 넷이서 한 마리와 길게 싸운다. 부위를 부수면 약해지고 전설 재료를 더 준다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const res = (stun, bleed, blight, move) => ({ stun, bleed, blight, move }), ALL = [1, 2, 3, 4];
  Object.assign(D.FOE_SKILLS, {
    g_slam: { name: '방파제 내려치기', from: ALL, ranks: [1, 2], pick: 'all', acc: 90, crit: 5, dmg: [6, 9], w: 0 },
    g_sweep: { name: '불빛으로 훑기', from: ALL, ranks: ALL, pick: 'all', acc: 90, dmg: [2, 4], stress: 6, w: 0 },
    g_stare: { name: '오래 바라보기', from: ALL, ranks: ALL, pick: 'stressed', acc: 95, crit: 5, dmg: [5, 8], stress: 12, mark: 2, w: 0 },
    g_tide: { name: '밀물 끌어오기', from: ALL, ranks: [3, 4], pick: 'all', acc: 90, dmg: [3, 6], push: -2, move: 100, w: 0 },
    g_kick: { name: '밑돌로 짓누르기', from: ALL, ranks: ALL, acc: 88, crit: 6, dmg: [6, 10], w: 0 },
    g_draw: { name: '등을 켜는 중', from: ALL, ranks: [], pick: 'none', charge: 'g_burn', breakAt: 34, w: 0 },
    g_burn: { name: '백 년 치의 불', from: ALL, ranks: ALL, pick: 'all', acc: 100, crit: 8, dmg: [9, 13], stress: 10, w: 0 },
  });
  const foe = (name, hp, prot, r, tip, more) => Object.assign({ name, blow: 'blunt', hp, speed: 4, dodge: 0, prot, skills: ['g_kick'], res: r, tip }, more);
  const FOES = {
    g_titan: foe('등대를 입은 것', 190, 0.05, res(200, 50, 50, 200), '껍질 팔이 붙어 있으면 방어 +25%. 눈이 떠 있으면 스트레스를 주고 회복한다. 체력이 줄 때마다 행동이 바뀐다. 불을 켤 때 피해 34를 주면 끊긴다.', { boss: true, big: true, size: 2 }),
    g_arm: foe('껍질 팔', 64, 0.15, res(200, 60, 25, 200), '부수면 몸의 방어가 내려가고 내려치기를 못 한다. 등대 껍질을 더 얻는다.', { still: true, big: true, skills: [] }),
    g_eye: foe('등실의 눈', 46, 0, res(200, 40, 60, 200), '부수면 바라보지도 회복하지도 못한다. 꺼진 눈을 더 얻는다.', { still: true, big: true, skills: [] }),
  };
  for (const k in FOES) Object.defineProperty(D.FOES, k, { enumerable: false, value: FOES[k] });
  Object.defineProperty(D.ENCOUNTERS, 'g_raid', { enumerable: false, value: { name: '등대를 입은 것', silver: 150, foes: ['g_arm', 'g_titan', 'g_eye'], boss: true, fatigue: 18, raid: true } });
  Object.defineProperty(D.EXPEDITIONS, 'raid', { enumerable: false, value: { name: '등대의 뿌리', depth: '레이드', power: 1.6, bonus: 0, need: null, info: '쉼터 하나 · 레이드 보스', goal: '「등대를 입은 것」을 쓰러뜨린다',
    desc: '심부보다 아래. 등대가 땅에 박힌 것이 아니라, 무언가가 등대를 입고 있었다.', hall: { battle: 0, event: 0 }, pools: { battle: ['first'], goal: ['g_raid'], hallBattle: ['drip'], event: ['spring'] },
    maps: [{ rooms: ['S 0 1 start', 'A 1 1 rest', 'G 2 1 goal=g_raid'], halls: 'S-A A-G' }] } });

  const base = { mutate: Lab.mutate, foePlan: Lab.foePlan, foeStat: Lab.foeStat, shatter: Lab.shatter, round: Lab.round, signs: Lab.signs, foeTip: Lab.foeTip };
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
  // 한 라운드에 두 번. 단계가 오르면 큰 기술이 섞인다
  const PLAN = { 1: [['slam', 'sweep'], ['kick', 'stare']], 2: [['slam', 'draw'], ['burn', 'tide'], ['kick', 'stare']], 3: [['tide', 'draw'], ['burn', 'slam'], ['stare', 'kick']] };
  Lab.foePlan = (b, f) => {
    if (f.key !== 'g_titan') return base.foePlan(b, f);
    const p = PLAN[phase(f)];
    if (f.slot === 0 && f.g_step === undefined) f.g_step = 0;
    let id = p[(f.g_step || 0) % p.length][f.slot];
    if (f.slot === 1) f.g_step = (f.g_step || 0) + 1;
    if (id === 'burn') id = 'sweep'; // 준비가 끊기지 않았으면 이 자리에 오기 전에 이미 터졌다
    if (id === 'slam' && !part(b, f, 'g_arm')) id = 'kick';
    if ((id === 'stare' || id === 'sweep') && !part(b, f, 'g_eye')) id = 'tide';
    return 'g_' + id;
  };
  Lab.round = (b) => {
    const t = b.foes.find((f) => f.key === 'g_titan');
    if (t) {
      const now = phase(t), { emit, log } = C();
      if ((t.g_phase || 1) !== now) { t.g_phase = now; emit(b, 'status', t, { text: now === 2 ? '물이 차오른다' : '등대가 갈라진다' }); log(b, now === 2 ? '물이 무릎까지 차올랐다. 이제 불을 켜기 시작한다. 끊어라!' : '껍질 사이로 심장이 보인다. 더 세게 날뛴다!', 'bad'); }
      if (part(b, t, 'g_eye') && b.round > 1 && t.hp < t.maxHp) { const n = Math.min(t.maxHp - t.hp, Math.round(t.maxHp * 0.015)); t.hp += n; emit(b, 'heal', t, { n }); }
    }
    base.round(b);
  };
  Lab.shatter = (b, f) => {
    const t = b.foes.find((o) => o.uid === f.by && o.key === 'g_titan');
    base.shatter(b, f);
    if (!t) return;
    b.run.broke = Object.assign({}, b.run.broke, { [f.key]: 1 });
    C().emit(b, 'status', t, { text: f.key === 'g_arm' ? '껍질이 깨졌다' : '눈이 꺼졌다' });
    C().log(b, `${josa(f.name, '을', '를')} 부쉈다! ${f.key === 'g_arm' ? '몸의 방어가 내려가고 내려치지 못한다.' : '더는 바라보지도, 회복하지도 못한다.'} 전설 재료를 더 얻는다.`, 'good');
    b.heroes.slice().forEach((h) => C().addStress(b, h, -6));
  };
  Lab.signs = (b, u) => { const t = base.signs(b, u); if (u.key === 'g_titan') t.push([`${phase(u)}단계`, 'crack']); return t; };
  if (base.foeTip) Lab.foeTip = (run, u) => (FOES[u.key] ? FOES[u.key].tip : base.foeTip(run, u));
  const baseKind = Lab.foeKind;
  Lab.foeKind = (key) => (FOES[key] ? 'sea' : baseKind(key));
  YD.raid = { phase };
})(typeof window !== 'undefined' ? window : globalThis);
