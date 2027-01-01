// 먼저 온 용병단의 유품: 두 번째 탐험부터 한 번, 앞 주인의 기억과 원수가 딸린 무기 하나를 던전에서 얻는다. DOM을 모릅니다.
// c.fore = 1: 이미 얻었다. run.fore = { it, f, got }: 이번 탐험에 놓인 것
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, josa = (...a) => YD.util.josa(...a);
  const FROM = 1, TO = 5; // 다녀온 탐험이 이만큼일 때 놓인다. 지나치면 다음 탐험에 다시
  const SET = { r: 2 }, BAND = '마른 노';
  const NAMES = ['리안', '시엘', '하렌', '아린', '세인', '유안']; // 그림자 그림이 직업마다 달라 누구에게나 어울리는 이름만

  // 일행 가운데 무기가 가장 허술한 사람이 쓸 수 있는 것을 고른다
  function forge(c, run, rng) {
    const val = (h) => (h.gear.w ? G.worth(h.gear.w) : -1), l = run.party.filter((h) => G.lineOf(h.key) && !(h.gear.w && h.gear.w.r >= 3) && G.forJob(h.key, 'w').length).sort((a, b) => val(a) - val(b)), to = l[0];
    if (!to) return null;
    const jobs = G.LINES[G.lineOf(to.key)].jobs, other = jobs.filter((k) => k !== to.key), b = G.forJob(to.key, 'w').filter((x) => jobs.some((k) => G.usable(k, x)));
    if (!b.length) return null;
    const base = rng.pick(b), use = (k) => G.usable(k, base), key = other.filter(use)[0] || jobs.filter(use)[0];
    // 원수: 이 던전에 늘 나오고, 갈 수 있는 다른 던전에서도 잘 나오는 적
    const open = Object.keys(D.EXPEDITIONS).filter((id) => id !== 'raid' && !YD.town.expeditionLocked(c, id)), at = (k) => open.reduce((s, id) => s + YD.heir.odds(id, k), 0);
    const foes = Object.keys(D.FOES).filter((k) => YD.heir.odds(run.expedition, k) >= 0.95 && YD.memory.MEM[Lab.foeKind(k)]), most = Math.max(...foes.map(at));
    if (!foes.length) return null;
    const f = rng.pick(foes.filter((k) => at(k) > most - 0.35)), used = c.roster.concat(c.recruits || []).map((h) => h.name).concat(c.lost || []), name = NAMES.find((n) => !used.includes(n)) || NAMES[0];
    const it = G.make(rng, base, SET.r), e = { uid: 'fore', name, role: D.HEROES[key].role, key, age: 27, trips: 4, clears: 2, kills: 6, end: D.EXPEDITIONS[run.expedition].name, cause: D.FOES[f].name, foe: f, mem: { key, opts: [Lab.foeKind(f), G.lineOf(key)] } };
    it.log.who.push(e); it.log.kills = e.kills;
    return { it, f, got: false };
  }
  const own = (x) => x.it.log.who.find((e) => e.uid === 'fore'); // 저장했다 이어 하면 사본이 되므로 늘 장비에서 찾는다
  // camp.js의 lay가 부른다. 두고 온 유품이 있는 던전에서는 그것이 먼저다
  function lay(c, run) {
    if (c.fore || c.trips < FROM || c.trips > TO || run.pile || !run.rope || run.expedition === 'raid') return;
    const { rooms } = run.map, far = Math.max(...rooms.map((r) => r.x)), spots = rooms.filter((r) => r.kind === 'event' && !r.quest && !r.cells);
    const r = spots.sort((a, b) => Math.abs(a.x - far / 2) - Math.abs(b.x - far / 2))[0], x = r && forge(c, run, YD.util.makeRng((c.seed ^ Math.imul(c.trips + 1, 0x51ed270b)) >>> 0));
    if (!x) return;
    Object.assign(r, { id: 'g_fore', done: false, known: true, quest: true });
    run.fore = x;
  }
  // 한번 배낭에 넣었으면 다시 나오지 않는다
  const home = (c, run) => { if (run.fore && run.fore.got) c.fore = 1; };

  // ---------- 사건 ----------
  const pick = (i) => ({ label: '쪽지를 떼어 낸다', hint: '기억 하나', fx: { h: { fore: i } }, result: '남은 쪽지는 떼다가 찢어졌다. 떼어 낸 쪽지는 말려서 다시 감아 두고, 짐을 배낭에 넣었다.' });
  D.EVENTS.g_fore = { title: '먼저 온 용병단', prop: 'first', pic: 'first', lab: true, text: '누가 먼저 쉬어 간 자리다.', choices: [pick(0), pick(1)] };
  const view0 = Lab.view;
  Lab.view = (run) => {
    const x = run.fore, ev = view0(run);
    if (!x || !run.event || run.event.id !== 'g_fore') return ev;
    const { name: n, mem } = own(x), M = YD.memory.MEM;
    return Object.assign({}, ev, {
      text: `「${BAND}」 용병단이 쉬어 간 자리다. 천에 싸인 ${G.nameOf(x.it)}에 쪽지 두 장이 감겨 있는데, 젖어서 하나만 떼어 낼 수 있을 것 같다. 둘레에는 ${D.FOES[x.f].name}의 흔적이 어지럽다.`,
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
  YD.fore = { SET, FROM, TO, BAND, NAMES, own, lay, home };
})(typeof window !== 'undefined' ? window : globalThis);
