// 레이드: 「먼저 깬 것」. 넷이서 한 마리와 길게 싸운다. 부위를 부수면 약해지고 전설 재료를 더 준다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const res = (stun, bleed, blight, move) => ({ stun, bleed, blight, move }), ALL = [1, 2, 3, 4];
  Object.assign(D.FOE_SKILLS, {
    g_slam: { name: '사슬 내려치기', from: ALL, ranks: [1, 2], pick: 'all', acc: 90, crit: 5, dmg: [6, 9], w: 0 },
    g_sweep: { name: '하늘빛으로 훑기', from: ALL, ranks: ALL, pick: 'all', acc: 90, dmg: [2, 4], stress: 6, w: 0 },
    g_stare: { name: '오래 바라보기', from: ALL, ranks: ALL, pick: 'stressed', acc: 95, crit: 5, dmg: [5, 8], stress: 12, mark: 2, w: 0 },
    g_tide: { name: '땅째 끌어당기기', from: ALL, ranks: [3, 4], pick: 'all', acc: 90, dmg: [3, 6], push: -2, move: 100, w: 0 },
    g_kick: { name: '뿔로 짓누르기', from: ALL, ranks: ALL, acc: 88, crit: 6, dmg: [6, 10], w: 0 },
    g_draw: { name: '두 힘을 모으는 중', from: ALL, ranks: [], pick: 'none', charge: 'g_burn', breakAt: 34, w: 0 },
    g_burn: { name: '칠천 년 치의 불', from: ALL, ranks: ALL, pick: 'all', acc: 100, crit: 8, dmg: [9, 13], stress: 10, w: 0 },
  });
  const foe = (name, hp, prot, r, tip, more) => Object.assign({ name, blow: 'blunt', hp, speed: 4, dodge: 0, prot, skills: ['g_kick'], res: r, tip }, more);
  const FOES = {
    g_titan: foe('먼저 깬 것', 190, 0.05, res(200, 50, 50, 200), '사슬 감긴 팔이 붙어 있으면 방어 +25%. 눈을 뜨고 있으면 스트레스를 주고 체력을 채운다. 체력이 줄 때마다 행동이 달라진다. 힘을 모을 때 피해 34를 주면 끊긴다.', { boss: true, big: true, size: 2 }),
    g_arm: foe('사슬 감긴 팔', 64, 0.15, res(200, 60, 25, 200), '부수면 몸의 방어가 떨어지고 내려치기를 못 쓴다. 봉인의 사슬을 더 얻는다.', { still: true, big: true, skills: [] }),
    g_eye: foe('하늘 눈', 46, 0, res(200, 40, 60, 200), '부수면 바라보기를 못 쓰고 체력도 못 채운다. 감긴 하늘 눈을 더 얻는다.', { still: true, big: true, skills: [] }),
  };
  for (const k in FOES) Object.defineProperty(D.FOES, k, { enumerable: false, value: FOES[k] });
  Object.defineProperty(D.ENCOUNTERS, 'g_raid', { enumerable: false, value: { name: '먼저 깬 것', silver: 150, foes: ['g_arm', 'g_titan', 'g_eye'], boss: true, fatigue: 18, raid: true } });
  Object.defineProperty(D.EXPEDITIONS, 'raid', { enumerable: false, value: { name: '금 간 봉인', depth: '레이드', power: 1.6, bonus: 0, need: null, info: '쉼터 하나 · 레이드 보스', goal: '「먼저 깬 것」을 쓰러뜨린다',
    desc: '맨 아래. 함께 잠든 두 수장의 꿈이 뒤엉키더니, 주인보다 먼저 눈을 떴다.', hall: { battle: 0, event: 0 }, pools: { battle: ['first'], goal: ['g_raid'], hallBattle: ['drip'], event: ['spring'] },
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
      if ((t.g_phase || 1) !== now) { t.g_phase = now; emit(b, 'status', t, { text: now === 2 ? '봉인이 흔들린다' : '봉인이 갈라진다' }); log(b, now === 2 ? '발밑의 봉인이 흔들린다. 이제부터 두 힘을 모은다. 그 전에 끊어라!' : '사슬 사이로 심장이 보인다. 더 세게 날뛴다!', 'bad'); }
      if (part(b, t, 'g_eye') && b.round > 1 && t.hp < t.maxHp) { const n = Math.min(t.maxHp - t.hp, Math.round(t.maxHp * 0.015)); t.hp += n; emit(b, 'heal', t, { n }); }
    }
    base.round(b);
  };
  Lab.shatter = (b, f) => {
    const t = b.foes.find((o) => o.uid === f.by && o.key === 'g_titan');
    base.shatter(b, f);
    if (!t) return;
    b.run.broke = Object.assign({}, b.run.broke, { [f.key]: 1 });
    C().emit(b, 'status', t, { text: f.key === 'g_arm' ? '사슬이 끊겼다' : '눈이 감겼다' });
    C().log(b, `${josa(f.name, '을', '를')} 부쉈다! ${f.key === 'g_arm' ? '몸의 방어가 떨어졌다. 이제 내려치기도 못 쓴다.' : '이제 바라보지도, 체력을 채우지도 못한다.'} 전설 재료를 더 얻는다.`, 'good');
    b.heroes.slice().forEach((h) => C().addStress(b, h, -6));
  };
  Lab.signs = (b, u) => { const t = base.signs(b, u); if (u.key === 'g_titan') t.push([`${phase(u)}단계`, 'crack']); return t; };
  if (base.foeTip) Lab.foeTip = (run, u) => (FOES[u.key] ? FOES[u.key].tip : base.foeTip(run, u));
  const baseKind = Lab.foeKind;
  Lab.foeKind = (key) => (FOES[key] ? 'sea' : baseKind(key));
  YD.raid = { phase };
})(typeof window !== 'undefined' ? window : globalThis);
