// 직업마다 던전에서 하는 일(실험실 42·43번): 빈 통로의 물건을 눌러서 쓴다. 데려가기만 해도 듣는 효과도 여기 있다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, E = YD.explore, on = Lab.on;
  Object.assign(Lab.LIST, {
    r_jobs1: { no: 42, name: '직업의 손길 1', icon: 'x_shovel', desc: '빈 통로에 도적, 갈고리꾼, 격투가, 궁수, 등지기, 사냥개지기가 잘 다루는 물건이 놓인다. 이들을 데려가면 던전에서 저마다 한몫한다.', where: '던전의 통로' },
    r_jobs2: { no: 43, name: '직업의 손길 2', icon: 'x_salt', desc: '문지기, 나이트, 사제, 봉합사, 조율공, 탈꾼이 잘 다루는 물건이 놓인다. 이들을 데려가면 던전에서 저마다 한몫한다.', where: '던전의 통로' },
  });
  Object.assign(Lab.LIST, { r_duo: { no: 44, name: '둘이 함께', icon: 'x_bag', desc: '도적과 갈고리꾼, 등지기와 궁수, 격투가와 나이트, 사제와 봉합사를 함께 데려가면 던전에서 둘이 힘을 합쳐 할 일이 생긴다.', where: '던전의 통로' } });
  Object.assign(Lab.WEIGHT, { r_jobs1: 0.015, r_jobs2: 0.015, r_duo: 0 }); // 봇으로 재어 맞춘 값

  const NEAR = 9, PAST = 4, RATE = 65; // 앞에서 멈추는 거리, 지나쳐도 닿는 거리, 빈 통로에 물건이 놓일 확률 %
  const CLUMSY = 45, PER_LEVEL = 2;
  const mid = D.HALL.dist / 2;
  /* job: 잘하는 직업(반드시 성공), set: 실험실 스위치, prop: 그림, verb: 단추, gain: 단추 아래 설명
     fx: 성공, lose: 서툰 사람이 실패했을 때, cost: 잘하는 사람이 치르는 값, tool: 대신 쓸 수 있는 도구, gone: 쓰고 나면 사라진다, up: 떠 있는 높이 */
  const JOBS = {
    lock: { set: 1, job: 'rogue', title: '굳게 잠긴 함', prop: 'chest', verb: '자물쇠 따기', gain: '귀중품 1개', tool: 'x_key',
      fx: { x: 'loot' }, good: '자물쇠가 열리면서 ‘오…’ 하고 작게 감탄했다.', lose: { who: { hp: -3 } }, bad: '자물쇠가 {name}의 손가락을 물고 안 놔줬다. 겨우 빼냈더니 함이 삐쳤는지 이제 꿈쩍도 안 한다.' },
    gap: { set: 1, job: 'hook', title: '구덩이 너머 짐', prop: 'r_gap', verb: '짐 낚아 오기', gain: '귀중품 1개',
      fx: { x: 'loot' }, good: '짐이 휙 날아왔다. 주인까지 딸려 올까 봐 다들 잠깐 숨을 죽였다.', lose: { who: { stress: 8 } }, bad: '짐이 구덩이로 떨어졌다. {name}은 바닥에 닿는 소리를 아직도 기다리고 있다.' },
    crack: { set: 1, job: 'brawler', title: '금 간 벽', prop: 'r_crack', verb: '벽 부수기', gain: '자재 3개 · 지름길', tool: 'x_shovel', short: true,
      fx: { x: 'mats' }, good: '벽이 와르르 무너졌다. 안쪽에 쓸 만한 자재가 쌓여 있다.', lose: { who: { hp: -4 } }, bad: '벽은 멀쩡한데 {name}의 어깨가 안 멀쩡하다.' },
    hang: { set: 1, job: 'archer', title: '매달린 주머니', prop: 'r_hang', verb: '줄 맞히기', gain: '소모품 2개', gone: true, up: 0.22,
      fx: { x: 'supply' }, good: '줄이 끊어지자 주머니가 사뿐히 내려앉았다. 한두 번 해 본 솜씨가 아니다. 주머니 쪽이.', lose: { stressAll: 4 }, bad: '빗나갔다. 그 소리가 통로 끝까지 갔다가, 조금 다른 목소리가 되어 돌아왔다.' },
    sconce: { set: 1, job: 'lamp', title: '꺼진 벽등', prop: 'r_sconce', verb: '불 붙이기', gain: '등불 +18 · 이 통로는 밝다', lit: true,
      fx: { light: 18 }, good: '벽등이 참았던 숨을 내쉬듯 확 켜졌다. 이제 이 통로는 어두워지지 않는다.', lose: { light: -6 }, bad: '심지가 불만 홀랑 받아먹고 시치미를 뗀다.' },
    tracks: { set: 1, job: 'h_hound', title: '이어지는 발자국', prop: 'r_tracks', verb: '냄새 쫓기', gain: '은화 8 · 다음 싸움에서 먼저 친다', gone: true, hunt: true,
      fx: { silver: 8 }, good: '발자국 주인이 흘린 은화를 주웠다. 어디로 갔는지도 알아냈다.', lose: { stressAll: 4 }, bad: '한참 따라갔는데, 알고 보니 우리 발자국이었다.' },
    door: { set: 2, job: 'gate', title: '덜 닫힌 덧문', prop: 'r_door', verb: '빗장 걸기', gain: '전원 스트레스 −4 · 두 번 싸우는 동안 기습 없음', bar: 2, tool: 'x_key',
      fx: { stressAll: -4 }, good: '빗장을 걸자 문 너머가 조용해졌다. 어쩐지 실망한 눈치다.', lose: { stressAll: 4 }, bad: '안쪽에서 누가 문을 잡아당겼다. 힘겨루기는 비긴 셈 치고 물러났다.' },
    ceil: { set: 2, job: 'knight', title: '하품하는 천장', prop: 'r_ceil', verb: '천장 받치기', gain: '귀중품 1개 · 본인 체력 −3', cost: { who: { hp: -3 } },
      fx: { x: 'loot' }, good: '{name}이 천장을 받치는 동안 돌 밑에 깔린 짐을 꺼냈다. 천장은 벌렸던 입을 도로 다물었다.', lose: { hpAll: -3 }, bad: '천장이 기어이 하품을 마저 했다. 다들 돌을 한 줌씩 뒤집어썼다.' },
    altar: { set: 2, job: 'priest', title: '더럽혀진 제단', prop: 'altar', verb: '정화하기', gain: '다음 싸움에 명중 +8, 피해 +10%', tool: 'x_salt', bless: true,
      fx: {}, good: '검은 얼룩이 걷히고 촛불도 더는 흔들리지 않는다. 다음 싸움까지는 우리를 지켜봐 줄 모양이다.', lose: { who: { stress: 10 } }, bad: '제단이 {name}의 기도를 따라 읽는다. 틀린 데까지 그대로.' },
    fallen: { set: 2, job: 'sew', title: '쓰러진 사람', prop: 'r_fallen', verb: '치료해 주기', gain: '은화 10 · 가까운 방 이야기를 듣는다', tool: 'bandage', gone: true,
      fx: { silver: 10, x: 'peek' }, good: '꿰맨 자리를 보고 씩 웃더니, 앞에 뭐가 있는지 알려 주고 제 발로 떠났다.', lose: { stressAll: 5 }, bad: '붕대가 자꾸 풀린다. 그 사람은 괜찮다면서 벽 쪽으로 돌아누웠다.' },
    pipe: { set: 2, job: 'tuner', title: '웅웅대는 관', prop: 'valve', verb: '소리 맞추기', gain: '가까운 방 둘을 미리 안다 · 전원 스트레스 −3', short: true,
      fx: { stressAll: -3, x: 'peek' }, good: '관이 제 음을 찾았다. 그러자 이어진 방들이 차례로 같은 소리를 냈다.', lose: { stressAll: 5 }, bad: '관이 틀린 음을 마음에 들어 한다. 한동안 그 소리만 웅웅 울렸다.' },
    tramp: { set: 2, job: 'h_mask', title: '길을 막은 떠돌이', prop: 'r_tramp', verb: '말로 구슬리기', gain: '소모품 2개', tool: 'tea', gone: true,
      fx: { x: 'supply' }, good: '한 대목을 끝까지 듣더니 가진 것을 나눠 줬다. 길은 원래 비켜 줄 생각이었단다.', lose: { silver: -6 }, bad: '통행료 이야기로 넘어갔다. 정신을 차려 보니 우리가 돈을 내고 있었다.' },
  };
  const sw = (n) => 'r_jobs' + n;
  const SET = {}; // 직업 → 스위치 번호
  for (const k in JOBS) SET[JOBS[k].job] = JOBS[k].set;
  // 이 직업이 있고 그 묶음이 켜져 있으면 그 사람
  const by = (run, key) => (on(run, sw(SET[key])) ? run.party.find((h) => h.key === key) : null);

  // --- 놓기 ---
  const basePack = Lab.pack;
  Lab.pack = (c, run) => {
    basePack(c, run);
    const can = Object.keys(JOBS).filter((k) => on(run, sw(JOBS[k].set)));
    if (!can.length || run.well || !run.map) return;
    let deck = [];
    run.map.halls.forEach((h) => {
      if (h.kind !== 'empty' || h.nem || !h.a || !h.b || !run.rng.chance(RATE)) return;
      if (!deck.length) deck = can.slice();
      h.job = { id: deck.splice(run.rng.int(0, deck.length - 1), 1)[0], done: false };
    });
  };

  // --- 만나기 ---
  const live = (h) => !!h && h.kind === 'empty' && !!h.job && !h.job.done && !!JOBS[h.job.id];
  const jobStop = (run, h, stop) => (live(h) && !h.job.met && run.pos < mid - NEAR ? mid - NEAR : stop);
  // run.js: 길 중간에서 멈춘 까닭을 매듭짓는다. 정말 멈췄으면 true
  function halted(run, h, spot) {
    if (live(h)) return (h.job.met = true);
    Lab.stopAt(run, h, mid, spot);
    return h.look === 1;
  }
  function atJob(run) {
    if (!run || run.phase !== 'walk' || !run.hall) return null;
    const h = run.map.halls[run.hall.i];
    return live(h) && run.pos >= mid - NEAR - 0.01 && run.pos <= mid + PAST ? h : null;
  }
  const chance = (o, h) => (h.key === o.job ? 100 : Math.min(98, CLUMSY + PER_LEVEL * Lab.levelOf(h)));
  // 지금 물건을 어떻게 다룰 수 있나: { o, who, odds, expert, tool }
  function jobView(run) {
    const h = atJob(run);
    if (!h) return null;
    const o = JOBS[h.job.id], who = run.party.slice().sort((a, b) => chance(o, b) - chance(o, a))[0], expert = who.key === o.job;
    return { id: h.job.id, o, who, expert, odds: chance(o, who), tool: !expert && o.tool && run.items[o.tool] > 0 ? o.tool : null };
  }
  // 손을 쓴다. tool이면 도구로. { good, who, text, notes }
  function doJob(run, tool) {
    const v = jobView(run);
    if (!v || (tool && !v.tool)) return null;
    const { o, who } = v, h = run.map.halls[run.hall.i], good = !!tool || run.rng.chance(v.odds), notes = [], A = YD.run.applyEffects;
    if (tool) { run.items[v.tool]--; notes.push(`${D.ITEMS[v.tool].name} −1`); }
    if (good && o.cost && !tool) notes.push(...A(run, o.cost, who).notes);
    const r = A(run, good ? o.fx : o.lose, who);
    notes.push(...r.notes);
    if (good) {
      if (o.short) { h.trod = true; if (o.fx.x !== 'peek') notes.push('지름길: 이 통로에서는 등불이 절반만 닳는다'); }
      if (o.lit) { h.lit = true; notes.push('이 통로에서는 등불이 닳지 않는다'); }
      if (o.hunt) { run.hunt = true; notes.push('다음 싸움에서 먼저 친다'); }
      if (o.bar) { run.barred = o.bar; notes.push(`${o.bar}번 싸우는 동안 기습당하지 않는다`); }
      if (o.bless) { run.blessed = true; notes.push('다음 싸움: 명중 +8, 피해 +10%'); }
      run.stats.jobs = (run.stats.jobs || 0) + 1;
    }
    h.job.done = true; h.job.good = good;
    run.party.forEach((x) => { x.stress = Math.round(x.stress); });
    return { good, who: tool ? null : who, text: YD.run.named(good ? o.good : o.bad, who), notes };
  }

  // --- 둘이 함께: 둘 다 데려갔을 때만 단추가 하나 더 ---
  /* at: 어디서 (trap = 알아챈 함정), 언제나 성공한다 */
  const DUOS = {
    trap: { pair: ['rogue', 'hook'], at: ['trap'], verb: '떼어 가기', gain: '다음 싸움에 쓴다', text: '{a}이 나사를 풀고 {b}이 통째로 걸어 올렸다. 함정도 새 일자리가 마음에 드는 눈치다.' },
    fire: { pair: ['lamp', 'archer'], at: ['sconce'], verb: '불화살 쏘기', gain: '앞쪽 통로까지 밝힌다', text: '{a}이 불을 붙이고 {b}이 쏘았다. 저 앞 어둠 속에서 벽등이 하나씩 켜진다.' },
    heave: { pair: ['brawler', 'knight'], at: ['crack', 'ceil'], verb: '함께 밀어내기', gain: '숨은 방이나 귀중품 2개', text: '{a}과 {b}이 셋을 세기도 전에 밀어 버렸다. 돌은 셋까지 다 세고 나서 넘어갔다.' },
    save: { pair: ['priest', 'sew'], at: ['fallen'], verb: '함께 살리기', gain: '새 동료로 찾아올 수 있다', text: '{a}이 붙잡고 {b}이 꿰맸다. 그 사람은 마을 이름을 두 번이나 되묻고는 제 발로 떠났다.' },
  };
  // 지금 자리에서 둘이 할 수 있는 일: { id, o, a, b }
  function duoView(run) {
    if (!run || !on(run, 'r_duo')) return null;
    const v = Lab.atTrap(run) ? { id: 'trap' } : jobView(run);
    if (!v) return null;
    for (const id in DUOS) {
      const o = DUOS[id], [a, b] = o.pair.map((k) => run.party.find((h) => h.key === k));
      if (a && b && o.at.includes(v.id)) return { id, o, a, b };
    }
    return null;
  }
  function doDuo(run) {
    const v = duoView(run);
    if (!v) return null;
    const h = run.map.halls[run.hall.i], notes = [], A = YD.run.applyEffects;
    if (v.id === 'trap') { h.done = true; run.kitTrap = (run.kitTrap || 0) + 1; run.stats.traps = (run.stats.traps || 0) + 1; notes.push(...A(run, { silver: 12 }).notes, `다음 싸움에서 맨 앞 적에게 피해 ${KIT}`); }
    else { h.job.done = h.job.good = true; run.stats.jobs = (run.stats.jobs || 0) + 1; }
    if (v.id === 'fire') { // 이 통로와, 닿을 방에서 이어지는 통로들
      const near = run.map.halls.filter((x) => x === h || x.a === run.hall.to || x.b === run.hall.to);
      near.forEach((x) => { x.lit = true; });
      notes.push(...A(run, { light: 18 }).notes, `통로 ${near.length}곳에서 등불이 닳지 않는다`);
    }
    if (v.id === 'heave') {
      h.trod = true;
      if (run.x && run.x.secret) { E.reveal(run); run.x.news = null; run.x.cue = null; notes.push('벽 너머로 비밀 방이 보여서 지도에 적어 두었다'); }
      else notes.push(...A(run, { x: 'loot' }).notes, ...A(run, { x: 'loot' }).notes);
    }
    if (v.id === 'save') { run.saved = (run.saved || 0) + 1; notes.push(...A(run, { stressAll: -5 }).notes, '무사히 돌아가면 새 동료 후보가 부두로 찾아온다'); }
    run.party.forEach((p) => { p.stress = Math.round(p.stress); });
    const say = v.o.text.replace(/\{a\}(.)/, (_, p) => YD.run.named(`{name}${p}`, v.a)).replace(/\{b\}(.)/, (_, p) => YD.run.named(`{name}${p}`, v.b));
    return { good: true, who: null, text: say, notes };
  }
  const KIT = 9;
  // 살려 보낸 사람은 누구든 살아 돌아온 밤에 부두로 온다
  const baseDawn = Lab.dawn, baseSettle = Lab.settle;
  Lab.settle = (c, run, back, dead, rng) => {
    const lines = baseSettle(c, run, back, dead, rng);
    if (run.saved && back.length) c.savedMen = (c.savedMen || 0) + run.saved;
    return lines;
  };
  Lab.dawn = (c, away, rng) => {
    const lines = baseDawn(c, away, rng);
    for (; c.savedMen > 0; c.savedMen--) {
      const h = E.stranger(c, rng);
      Lab.ready(c); c.recruits.push(h); Lab.ready(c);
      lines.push({ text: `던전에서 살려 보낸 ${YD.run.named('{name}이', h)} (${D.HEROES[h.key].role}) 이름 없는 부두에서 기다린다.` });
    }
    return lines;
  };

  // --- 데려가면 ---
  const PERK = {
    rogue: '함정을 더 잘 알아챈다', hook: '막힌 통로를 맨손으로 치워도 절반만 지친다', brawler: '막힌 통로를 맨손으로 치워도 다치지 않는다',
    archer: '옆방을 미리 알아볼 확률 +10%', lamp: '걸을 때 등불이 12% 덜 닳는다', h_hound: '기습당할 확률 −30%',
    gate: '달아날 때 받는 스트레스 10 → 4', knight: '함정을 밟으면 대신 맞고 피해를 30% 줄인다', priest: '제단과 고해실에서는 스트레스를 받지 않는다',
    sew: '싸움에서 이기면 20%로 붕대 1개를 만든다', tuner: '어두워도 비밀 방을 찾는다', h_mask: '사건에서 받는 스트레스 −30%',
  };
  const lightRate = (run) => (run.hall && run.map.halls[run.hall.i].lit ? 0 : by(run, 'lamp') ? 0.88 : 1);
  const scoutMore = (run) => (by(run, 'archer') ? 10 : 0);
  const fleeStress = (run) => (by(run, 'gate') ? 4 : 10);
  const clawRate = (run) => ({ hp: by(run, 'brawler') ? 0 : by(run, 'hook') ? -0.05 : -0.1, light: by(run, 'hook') ? 8 : 15 });
  // 밟은 함정: 나이트가 대신 맞는다. [효과, 맞는 사람]
  function shield(run, fx) {
    const k = fx.one && by(run, 'knight');
    if (!k) return [fx, null];
    const { one, ...rest } = fx;
    return [{ ...rest, who: { ...one, hp: one.hp && -Math.max(1, Math.round(-one.hp * 0.7)) } }, k];
  }
  // 사건에서 받는 스트레스를 줄인다 (run.js의 applyEffects가 먼저 부른다)
  function soothe(run, fx) {
    if (run.phase !== 'event' || !run.event || !fx) return fx;
    const ev = D.EVENTS[run.event.id], none = ev && ['altar', 'booth'].includes(ev.prop) && by(run, 'priest');
    const rate = none ? 0 : by(run, 'h_mask') ? 0.7 : by(run, 'musa') ? 0.8 : 1;
    if (rate === 1) return fx;
    const less = (n) => (n > 0 ? Math.round(n * rate) : n), out = { ...fx };
    if (out.stressAll > 0) out.stressAll = less(out.stressAll);
    for (const k of ['one', 'who', 'low', 'tired']) if (out[k] && out[k].stress > 0) out[k] = { ...out[k], stress: less(out[k].stress) };
    return out;
  }
  const baseAmbush = Lab.ambush;
  Lab.ambush = (run) => baseAmbush(run) * (by(run, 'h_hound') ? 0.7 : 1);
  // battle.js: 보스가 아닌 싸움이 열릴 때 한 번. 'foe'면 우리가 먼저 치고, 'safe'면 기습당하지 않는다
  function opening(run) {
    const safe = run.barred > 0;
    if (safe) run.barred--;
    if (run.hunt) { run.hunt = false; return 'foe'; }
    return safe ? 'safe' : null;
  }
  const baseMutate = Lab.mutate;
  Lab.mutate = (b) => {
    baseMutate(b);
    if (b.run.kitTrap && b.foes.length) { // 떼어 온 함정: 맨 앞 적에게. 이것만으로 쓰러지지는 않는다
      const f = b.foes[0], n = Math.min(KIT * b.run.kitTrap, f.hp - 1);
      if (n > 0) f.hp -= n;
      b.run.kitTrap = 0;
    }
    if (!b.run.blessed) return;
    b.run.blessed = false;
    b.heroes.forEach((h) => { h.st.mods.push({ k: 'acc', v: 8, t: 99 }, { k: 'dmg', v: 0.1, t: 99 }); });
  };
  function stitched(run) { // 이긴 뒤
    if (!by(run, 'sew') || !run.rng.chance(20)) return false;
    run.items.bandage++;
    if (E.over(run)) { run.items.bandage--; return false; }
    return true;
  }
  Object.assign(Lab, { DUOS, duoView, doDuo, JOBS, PERK, jobSet: SET, jobBy: by, jobStop, halted, atJob, jobView, doJob, jobLive: live, lightRate, scoutMore, fleeStress, clawRate, shield, soothe, opening, stitched });
})(typeof window !== 'undefined' ? window : globalThis);
