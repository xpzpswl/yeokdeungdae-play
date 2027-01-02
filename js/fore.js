// 먼저 온 용병단의 유품: 두 번째 탐험부터, 앞 주인의 기억과 원수가 딸린 장비 하나를 던전에서 얻는다. DOM을 모릅니다.
// 첫 번째는 이른 탐험에 한 번 나오고, 그 뒤로는 일행이 지닌 유품이 적을 때만 몇 번에 한 번씩 다른 용병단의 것이 나온다.
// c.fore = 1: 첫 번째를 얻었다. c.bands = { n: 그 뒤로 얻은 수, at: 마지막으로 얻은 탐험 }. run.fore = { it, f, n, got }: 이번 탐험에 놓인 것
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, josa = (...a) => YD.util.josa(...a);
  const FROM = 1, TO = 5; // 다녀온 탐험이 이만큼일 때 놓인다. 지나치면 다음 탐험에 다시
  const SET = { r: 2, gap: 4, few: 0.5 }, BAND = '마른 노'; // gap: 다음 용병단까지 탐험 몇 번, few: 일행 장비 가운데 유품이 이만큼 못 되면 나온다
  // 그 뒤에 만나는 용병단: [이름, 자리, 쪽지, 흔적]
  const BANDS = [
    ['외상 장부', '짐을 숨겨 둔 자리다. 널판 밑에서', '끈에 묶인 쪽지 두 장은 눅눅하게 들러붙어서 하나만 떼어 낼 수 있을 것 같다.', '널판에는'],
    ['늦은 배', '길을 찾다 멈춘 자리다. 바닥에 그리다 만 길 옆에서', '쪽지 두 장이 얹혀 있는데, 촛농이 굳어서 하나만 떼어 낼 수 있을 것 같다.', '길이 끊긴 쪽에는'],
    ['굽은 못', '문을 막고 버티던 자리다. 무너진 짐 더미 속에서', '쪽지 두 장이 감겨 있는데, 눌려 붙어서 하나만 떼어 낼 수 있을 것 같다.', '문틈에는'],
    ['두 번째 잔', '불을 피우고 쉬던 자리다. 식은 재 옆에서', '쪽지 두 장이 끼워져 있는데, 그을려서 하나만 떼어 낼 수 있을 것 같다.', '재 위에는'],
  ];
  const NAMES = ['리안', '시엘', '하렌', '아린', '세인', '유안', '다온', '루엔', '미레', '노엘', '라온', '에단']; // 그림자 그림이 직업마다 달라 누구에게나 어울리는 이름만

  // 일행 가운데 무기가 가장 허술한 사람이 쓸 수 있는 것을 고른다
  function forge(c, run, rng, n) {
    const top = SET.r, val = ([h, s]) => (h.gear[s] ? G.worth(h.gear[s]) : -1);
    const l = run.party.flatMap((h) => (n ? ['w', 'a'] : ['w']).map((s) => [h, s])).filter(([h, s]) => { const g = h.gear[s]; return G.lineOf(h.key) && !(g && ((g.r > top && !n) || g.bind || YD.revive.gone(g))) && G.forJob(h.key, s).length; }).sort((a, b) => val(a) - val(b)), [to, slot] = l[0] || [];
    if (!to) return null;
    const jobs = G.LINES[G.lineOf(to.key)].jobs, other = jobs.filter((k) => k !== to.key), b = G.forJob(to.key, slot).filter((x) => jobs.some((k) => G.usable(k, x)));
    if (!b.length) return null;
    const base = rng.pick(b), use = (k) => G.usable(k, base), key = other.filter(use)[0] || jobs.filter(use)[0];
    // 원수: 이 던전에 늘 나오고, 갈 수 있는 다른 던전에서도 잘 나오는 적
    const open = Object.keys(D.EXPEDITIONS).filter((id) => id !== 'raid' && !YD.town.expeditionLocked(c, id)), at = (k) => open.reduce((s, id) => s + YD.heir.odds(id, k), 0);
    const foes = Object.keys(D.FOES).filter((k) => YD.heir.odds(run.expedition, k) >= 0.95 && YD.memory.MEM[Lab.foeKind(k)]), most = Math.max(...foes.map(at));
    if (!foes.length) return null;
    const f = rng.pick(foes.filter((k) => at(k) > most - 0.35)), used = c.roster.concat(c.recruits || []).map((h) => h.name).concat(c.lost || [], YD.camp.every(c).flatMap((x) => x.log.who.map((e) => e.name))), name = NAMES.find((x) => !used.includes(x)) || NAMES[n % NAMES.length];
    const it = G.make(rng, base, top), e = { uid: 'fore' + (n || ''), name, role: D.HEROES[key].role, key, age: 27, trips: 4 + n, clears: 2 + n, kills: 6 + n * 3, end: D.EXPEDITIONS[run.expedition].name, cause: D.FOES[f].name, foe: f, mem: { key, opts: [Lab.foeKind(f), G.lineOf(key)] } };
    it.log.who.push(e); it.log.kills = e.kills;
    return { it, f, n, got: false };
  }
  const own = (x) => x.it.log.who.find((e) => /^fore\d*$/.test(e.uid)); // 저장했다 이어 하면 사본이 되므로 늘 장비에서 찾는다
  // camp.js의 lay가 부른다. 두고 온 유품이 있는 던전에서는 그것이 먼저다
  const share = (l) => { const g = l.flatMap(G.items); return g.length ? g.filter(YD.revive.gone).length / g.length : 0; };
  // 이번에 놓을 차례면 몇 번째인지(첫 번째는 0), 아니면 -1
  function due(c, run) {
    if (!c.fore && c.trips >= FROM && c.trips <= TO) return 0;
    const b = c.bands || { n: 0, at: TO + 1 - SET.gap };
    return c.trips > TO && c.trips - b.at >= SET.gap && share(run.party) < SET.few ? b.n + 1 : -1;
  }
  function lay(c, run) {
    const n = due(c, run);
    if (n < 0 || run.pile || !run.rope || run.expedition === 'raid') return;
    const { rooms } = run.map, far = Math.max(...rooms.map((r) => r.x)), spots = rooms.filter((r) => r.kind === 'event' && !r.quest && !r.cells);
    const r = spots.sort((a, b) => Math.abs(a.x - far / 2) - Math.abs(b.x - far / 2))[0], x = r && forge(c, run, YD.util.makeRng((c.seed ^ Math.imul(c.trips + 1, 0x51ed270b)) >>> 0), n);
    if (!x) return;
    Object.assign(r, { id: 'g_fore', done: false, known: true, quest: true });
    run.fore = x;
  }
  // 한번 배낭에 넣었으면 다시 나오지 않는다
  const home = (c, run) => { if (!run.fore || !run.fore.got) return; if (run.fore.n) c.bands = { n: run.fore.n, at: c.trips }; else c.fore = 1; };

  // ---------- 사건 ----------
  const pick = (i) => ({ label: '쪽지를 떼어 낸다', hint: '기억 하나', fx: { h: { fore: i } }, result: '남은 쪽지는 떼다가 찢어졌다. 떼어 낸 쪽지는 말려서 다시 감아 두고, 짐을 배낭에 넣었다.' });
  D.EVENTS.g_fore = { title: '먼저 온 용병단', prop: 'first', pic: 'first', lab: true, text: '누가 먼저 쉬어 간 자리다.', choices: [pick(0), pick(1)] };
  const view0 = Lab.view;
  Lab.view = (run) => {
    const x = run.fore, ev = view0(run);
    if (!x || !run.event || run.event.id !== 'g_fore') return ev;
    const { name: n, mem } = own(x), M = YD.memory.MEM, B = x.n && BANDS[(x.n - 1) % BANDS.length], it = G.nameOf(x.it), foe = D.FOES[x.f].name;
    return Object.assign({}, ev, {
      text: B ? `「${B[0]}」 용병단이 ${B[1]} ${josa(it, '을', '를')} 찾았다. ${B[2]} ${B[3]} ${foe}의 흔적이 남아 있다.` : `「${BAND}」 용병단이 쉬어 간 자리다. 천에 싸인 ${it}에 쪽지 두 장이 감겨 있는데, 젖어서 하나만 떼어 낼 수 있을 것 같다. 둘레에는 ${foe}의 흔적이 어지럽다.`,
      choices: ev.choices.map((ch, i) => (i < 2 ? Object.assign({}, ch, { label: `“${M[mem.opts[i]].say}”`, hint: `${n}의 기억 · ${M[mem.opts[i]].desc}` }) : ch)),
    });
  };
  const extra0 = Lab.extra;
  Lab.extra = (run, fx) => {
    if (fx.fore === undefined) return extra0(run, fx);
    const x = run.fore;
    if (!x || x.got) return ['남은 것이 없다'];
    const e = own(x); x.got = true; e.mem.got = e.mem.opts[fx.fore]; run.kept.push(x.it);
    return [`얻음: ${G.nameOf(x.it)} (${G.RARE[x.it.r].name})`, `${e.name}의 기억: ${YD.memory.MEM[e.mem.got].desc}`, `${e.name}의 원수: ${D.FOES[x.f].name}`];
  };
  YD.fore = { SET, FROM, TO, BAND, BANDS, NAMES, own, share, due, lay, home };
})(typeof window !== 'undefined' ? window : globalThis);
