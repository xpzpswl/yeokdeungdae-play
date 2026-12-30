// 용병단: 죽음의 그림자, 졸업, 단장, 본부 넓히기, 기록의 벽, 졸업생 교관, 파견, 명성, 깃발. DOM을 모릅니다. (화면은 guild-ui.js)
// 그림자는 탐험이 끝날 때만 바뀐다: 그 탐험에서 사경에 든 만큼 쌓이고, 탐험을 한 번 쉬면 옅어진다
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, Lab = YD.lab, { josa, clamp } = YD.util;
  const SHADE = { max: 7, ask: 5, step: 5, deep: 32, trip: 3, dmg: 0.15, each: 1 }; // each: 한 탐험에서 사경 몇 번마다 1, trip: 한 탐험에서 늘 수 있는 가장 많은 수
  const SEATS = 10, HALLS = [{ seats: 12, silver: 120, mat: { m_scrap: 15 } }, { seats: 14, silver: 240, mat: { m_scrap: 25, m_spark: 4 } }];

  // ---------- 그림자 ----------
  const shade = (h) => h.gloom || 0, doomed = (h) => shade(h) >= SHADE.max, marked = (h) => shade(h) >= SHADE.ask;
  const grip = (h) => (marked(h) ? -SHADE.deep : -SHADE.step * shade(h)); // 사경에서 버틸 확률에 더하는 값
  const shadeText = (h) => (doomed(h) ? '사경에 빠지는 순간 죽는다' : marked(h) ? `버틸 확률 −${SHADE.deep}%, 피해 +${SHADE.dmg * 100}%. 이제 지울 수 없다` : shade(h) ? `버틸 확률 −${SHADE.step * shade(h)}%` : '그림자가 없다');
  // 탐험이 끝났다: 돌아온 이는 쌓이고, 쉰 이는 옅어진다
  function dusk(c, back) {
    const lines = [], up = [], down = [];
    c.roster.forEach((h) => {
      if (back.includes(h)) { const n = Math.min(SHADE.trip, Math.ceil((h.falls || 0) / SHADE.each), SHADE.max - shade(h)); if (n) { h.gloom = shade(h) + n; up.push(`${h.name} ${h.gloom}`); } }
      else if (c.mode === 'easy' && shade(h) && !marked(h) && !h.away) { // 쉬움에서만 쉬면 옅어진다. 나머지는 주문서로만 지운다
 h.gloom--; down.push(`${h.name} ${h.gloom}`); }
      delete h.falls;
    });
    if (up.length) lines.push({ bad: true, text: `사경을 헤맨 동료에게 죽음의 그림자가 더 짙어졌다: ${up.join(', ')}` });
    if (down.length) lines.push({ text: `쉬는 동안 그림자가 옅어졌다: ${down.join(', ')}` });
    return lines;
  }

  // ---------- 단장: 계열마다 함께 간 모두를 돕는 것이 다르다 ----------
  const LEAD = {
    guard: { name: '물러서지 않는 단장', text: '함께 간 모두가 사경에서 버틸 확률 +5%', mod: { grit: 5 } },
    blade: { name: '앞장서는 단장', text: '함께 간 모두의 치명타 +3', mod: { crit: 3 } },
    bow: { name: '눈 밝은 단장', text: '함께 간 모두의 속도 +1', mod: { speed: 1 } },
    arcane: { name: '흔들리지 않는 단장', text: '함께 간 모두가 받는 스트레스 −10%', mod: { stressTaken: -0.1 } },
    heal: { name: '돌보는 단장', text: '함께 간 모두의 치료량 +15%', mod: { heal: 0.15 } },
  };
  const leadOf = (h) => LEAD[G.lineOf(h.key)];
  const byUid = (c, uid) => c.roster.find((h) => h.uid === uid);
  const cap = (c) => byUid(c, c.cap) || null, vacant = (c) => !!c.roster.length && !cap(c);
  const nth = (c) => c.caps.length;
  function elect(c, uid) {
    const h = byUid(c, uid), last = c.caps[c.caps.length - 1];
    if (!h || c.cap === uid) return false;
    if (last && !last.trips) c.caps.pop(); // 단장으로 한 번도 내려가지 않은 이는 세지 않는다
    const again = c.caps[c.caps.length - 1];
    if (!again || again.uid !== uid) c.caps.push({ uid, name: h.name, role: h.role, trips: 0 });
    c.cap = uid;
    return true;
  }
  const auto = (c) => { if (vacant(c)) elect(c, c.roster.slice().sort((a, b) => b.trips - a.trips)[0].uid); };
  function depart(c, run) {
    auto(c);
    run.party.forEach((h) => { h.falls = 0; });
    const h = run.party.find((x) => x.uid === c.cap);
    if (h) { run.capt = h.uid; c.caps[c.caps.length - 1].trips++; }
  }
  const lead = (b, key) => { const h = b && b.run && b.run.capt && b.heroes && b.heroes.find((o) => o.uid === b.run.capt); return (h && leadOf(h).mod[key]) || 0; };
  const base = Lab.heroMod;
  Lab.heroMod = (b, h, key) => base(b, h, key) + lead(b, key) + (key === 'dmg' && marked(h) ? SHADE.dmg : 0) + ((h.taught && LESSON[h.taught.line].mod[key]) || 0);

  // ---------- 떠난 이들 ----------
  // 기록의 벽: { name, role, key, trips, fate: 'dead' | 'grad', at, cause, nth: 몇 대 단장이었나 }
  function record(c, h, fate, at, cause) {
    const i = c.caps.map((x) => x.uid).lastIndexOf(h.uid);
    c.annals.push(Object.assign({ name: h.name, role: h.role, key: h.key, trips: h.trips || 0, fate, at }, cause ? { cause } : {}, i >= 0 && c.caps[i].trips ? { nth: i + 1 } : {}));
    if (c.cap === h.uid) c.cap = null;
  }
  const asking = (c) => c.roster.find((h) => marked(h) && h.told !== shade(h)) || null; // 졸업을 권할 사람
  const gift = (h) => ({ silver: Math.min(80, 30 + 5 * (h.trips || 0)), page: !!h.vet });
  // 졸업: 장비를 모두 반납하고 살아서 떠난다. 쓰던 장비마다 '무사히 졸업한 주인'으로 남아 성검에 가까워진다
  function graduate(c, uid, rng) {
    const h = byUid(c, uid);
    if (!h || !marked(h)) return { ok: false, text: '아직 졸업할 때가 아니다' };
    const g = gift(h), got = [`은화 +${g.silver}`], gear = G.leave(h), every = c.bag.concat(gear, c.roster.flatMap(G.items), YD.thief.field(c));
    every.forEach((it) => { const e = it.log.who.find((x) => x.uid === uid); if (e) e.grad = c.trips; });
    c.bag.push(...gear); c.silver += g.silver;
    if (g.page) { const k = YD.lore.pick(rng, 5, c.lore); if (k) { YD.lore.add(c.lore, k); got.push(YD.lore.note(k, c.lore)); } }
    record(c, h, 'grad', c.trips); got.push(...praise(c, FAME.grad));
    c.roster = c.roster.filter((o) => o !== h); c.party = c.party.filter((u) => u !== uid);
    return { ok: true, h, gear, got, text: `${josa(h.name, '이', '가')} 무사히 졸업했다` };
  }
  const stay = (c, uid) => { const h = byUid(c, uid); if (h) h.told = shade(h); return !!h; };

  // ---------- 본부 ----------
  const seats = (c) => (c.hall ? HALLS[c.hall - 1].seats : SEATS);
  const nextHall = (c) => HALLS[c.hall || 0] || null;
  function grow(c, K) {
    const n = nextHall(c);
    if (!n) return { ok: false, text: '더 넓힐 수 없다' };
    if (!K.has(c, n.mat)) return { ok: false, text: `모자라다: ${K.lack(c, n.mat)}` };
    if (c.silver < n.silver) return { ok: false, text: '은화가 모자라다' };
    c.silver -= n.silver; for (const k in n.mat) c.mat[k] -= n.mat[k];
    c.hall = (c.hall || 0) + 1;
    return { ok: true, text: `본부를 넓혔다. 이제 ${seats(c)}명까지 함께할 수 있다` };
  }

  // ---------- 명성: 돌파와 레이드, 졸업, 파견으로 쌓인다. 줄지 않는다 ----------
  const FAME = { clear: 1, far: 1, raid: 8, grad: 3 }; // far: 네 번째 층부터 더
  const GRADES = [
    { at: 0, name: '이름 없는 무리', text: '아직 알아보는 사람이 없다' },
    { at: 10, name: '소문난 용병단', text: '부두에 용병이 한 명 더 온다' },
    { at: 25, name: '알아주는 용병단', text: '새 용병 한 명은 자기 무기를 들고 온다' },
    { at: 50, name: '이름 높은 용병단', text: '새 용병 한 명은 고참이다' },
    { at: 90, name: '노래가 된 용병단', text: '들고 오는 무기가 희귀 등급 이상이다' },
  ];
  const grade = (c) => GRADES.reduce((g, x, i) => ((c.fame || 0) >= x.at ? i : g), 0);
  function praise(c, n) {
    const was = grade(c); c.fame = (c.fame || 0) + n; const g = grade(c);
    return [`명성 +${n}`].concat(g > was ? [`이제 「${GRADES[g].name}」으로 불린다. ${GRADES[g].text}`] : []);
  }
  // 새 용병이 왔다: 이름이 알려질수록 좋은 이가 섞인다
  function welcome(c, rng) {
    const g = grade(c), l = c.recruits;
    if (!l.length) return;
    if (g >= 2) { const h = l[0]; h.gear.w = G.make(rng, rng.pick(G.forJob(h.key, 'w')), g >= 4 ? (rng.chance(25) ? 3 : 2) : rng.chance(30) ? 2 : 1); G.sync(h); }
    if (g >= 3) { const h = l[l.length - 1]; h.trips = h.came = G.VETERAN; h.vet = rng.pick(Object.keys(G.SECOND)); h.base += 2; G.sync(h); }
  }
  const extra = (h) => (h.vet ? 20 : 0) + G.items(h).reduce((s, it) => s + 15 * it.r, 0); // 품삯에 더하는 값

  // ---------- 졸업생 교관: 탐험을 마치면 가끔 찾아와 신입 하나를 가르친다. 한 사람에 한 번 ----------
  const LESSON = {
    guard: { text: '최대 체력 +3', mod: {} }, blade: { text: '피해 +6%', mod: { dmg: 0.06 } }, bow: { text: '명중 +5', mod: { acc: 5 } },
    arcane: { text: '받는 스트레스 −6%', mod: { stressTaken: -0.06 } }, heal: { text: '치료량 +10%', mod: { heal: 0.1 } },
  };
  const VISIT = 30; // 찾아올 확률(%)
  const pupils = (c) => c.roster.filter((h) => !h.taught && !marked(h) && (h.trips || 0) < G.VETERAN);
  const guest = (c) => (c.guest !== undefined && c.guest !== null && pupils(c).length ? c.annals[c.guest] || null : null);
  function visit(c, rng) {
    const l = c.annals.map((a, i) => i).filter((i) => c.annals[i].fate === 'grad' && c.annals[i].at < c.trips - 1); // 갓 떠난 이는 쉬는 중이다
    c.guest = null;
    if (!l.length || !rng.chance(VISIT)) return [];
    const i = rng.pick(l), a = c.annals[i];
    if (pupils(c).length) { c.guest = i; return [{ text: `졸업한 ${josa(a.name, '이', '가')} 본부에 찾아왔다.` }]; }
    c.silver += 25; return [{ text: `졸업한 ${josa(a.name, '이', '가')} 들러 술값을 두고 갔다. 은화 +25` }];
  }
  function teach(c, uid) {
    const a = guest(c), h = byUid(c, uid);
    if (!a || !pupils(c).includes(h)) return { ok: false, text: '가르칠 수 없다' };
    const line = G.lineOf(a.key);
    h.taught = { by: a.name, line }; if (line === 'guard') h.base += 3;
    a.pupils = (a.pupils || 0) + 1; c.guest = null; G.sync(h);
    return { ok: true, text: `${josa(h.name, '이', '가')} ${a.name}의 제자가 되었다. ${LESSON[line].text}` };
  }

  // ---------- 파견: 쉬는 용병을 보내면 다음 탐험이 끝날 때 돌아온다. 죽지는 않지만 쉬지도 못한다 ----------
  const ERRAND = {
    cart: { name: '소금 수레 호위', lines: ['guard', 'blade'], silver: 35 },
    field: { name: '옛 전장 뒤지기', lines: ['bow', 'guard'], mat: { m_scrap: 6 } },
    beacon: { name: '꺼진 봉화 살피기', lines: ['arcane'], mat: { m_spark: 1 } },
    care: { name: '어촌 환자 돌보기', lines: ['heal'], items: { bandage: 1, tea: 1 } },
    light: { name: '등대지기 대신하기', lines: ['arcane', 'heal'], items: { oil: 2 } },
    song: { name: '용병단 이름 알리기', lines: ['blade', 'bow'], silver: 12, fame: 2 },
  };
  const ODDS = [50, 90], WEARY = 20; // 맞지 않는 계열, 맞는 계열의 성공률. 실패하면 쌓이는 스트레스
  const slots = (c) => 1 + (c.hall || 0), odds = (h, id) => ODDS[+ERRAND[id].lines.includes(G.lineOf(h.key))];
  const reward = (id) => { const e = ERRAND[id]; return [e.silver ? `은화 ${e.silver}` : '', e.mat ? G.matText(e.mat) : '', ...Object.keys(e.items || {}).map((k) => `${D.ITEMS[k].name} ${e.items[k]}`), `명성 ${e.fame || 1}`].filter(Boolean).join(', '); };
  const post = (c, rng) => { const l = Object.keys(ERRAND); c.errands = [0, 1, 2].map(() => l.splice(rng.int(0, l.length - 1), 1)[0]); };
  function sendWhy(c, id, uid) {
    const h = byUid(c, uid), out = c.roster.filter((o) => o.away);
    if (!h || !c.errands.includes(id)) return '보낼 수 없다';
    if (h.away) return '이미 파견을 나갔다';
    if (out.some((o) => o.away === id)) return '이미 맡은 사람이 있다';
    if (out.length >= slots(c)) return `한 번에 ${slots(c)}명까지 보낸다`;
    if (c.roster.length - out.length - 1 < D.TOWN.partySize) return '탐험할 네 명은 남겨야 한다';
    return '';
  }
  function send(c, id, uid) {
    const why = sendWhy(c, id, uid), h = byUid(c, uid);
    if (why) return { ok: false, text: why };
    h.away = id; c.party = c.party.filter((u) => u !== uid);
    return { ok: true, text: `${josa(h.name, '이', '가')} 「${ERRAND[id].name}」에 나선다. 다음 탐험이 끝나면 돌아온다` };
  }
  const recall = (c, uid) => { const h = byUid(c, uid); if (h) delete h.away; return !!h; };
  function backHome(c, rng) {
    return c.roster.filter((h) => h.away).map((h) => {
      const id = h.away, e = ERRAND[id], ok = rng.chance(odds(h, id));
      delete h.away;
      if (!ok) { h.stress = Math.min(99, h.stress + WEARY); return { bad: true, text: `파견 「${e.name}」: ${josa(h.name, '이', '가')} 허탕을 치고 지쳐 돌아왔다. 스트레스 +${WEARY}` }; }
      if (e.silver) c.silver += e.silver;
      for (const k in e.mat) { c.mat[k] = (c.mat[k] || 0) + e.mat[k]; c.known[k] = 1; }
      for (const k in e.items) c.items[k] = Math.min(6, (c.items[k] || 0) + e.items[k]);
      return { text: `파견 「${e.name}」: ${josa(h.name, '이', '가')} 일을 해냈다. ${reward(id).replace(/, 명성.*/, '')}, ${praise(c, e.fame || 1).join('. ')}` };
    });
  }
  // 탐험이 끝나고 하루가 지난 뒤
  function evening(c, run, rng) {
    const lines = [], won = run.end === 'win' || run.end === 'clear', raid = run.expedition === 'raid';
    if (won) lines.push({ text: praise(c, raid ? FAME.raid : FAME.clear + (G.TIER[run.expedition] >= 4 ? FAME.far : 0)).join('. ') });
    lines.push(...backHome(c, rng), ...visit(c, rng));
    post(c, rng);
    return lines;
  }

  // ---------- 깃발 ----------
  const EMBLEM = ['등불', '검', '닻', '까마귀', '금 간 방패', '열쇠', '늑대', '배', '망치', '갈라진 문', '끊어진 사슬', '불씨'];
  const CLOTH = [['녹슨 붉은색', '#7a2f27'], ['밤바다색', '#2a4162'], ['이끼색', '#46572f'], ['먹색', '#2c2830'], ['그림자색', '#4d3769'], ['겨자색', '#86631f'], ['틈의 빛', '#22595a'], ['잿빛', '#5d5850']];
  const CUT = ['민무늬', '가운데 띠', '반반', '빗금', '테두리'];
  function paint(c, k, v) { const max = { e: EMBLEM, c: CLOTH, p: CUT }[k]; if (!max || !max[v]) return false; c.flag[k] = +v; return true; }

  function ready(c) { // 용병단이 없던 때의 저장도 여기서 채운다
    c.annals = c.annals || []; c.caps = c.caps || []; c.hall = clamp(c.hall || 0, 0, HALLS.length);
    c.flag = c.flag || { e: 0, c: 0, p: 0 };
    if (c.fame === undefined) c.fame = (c.raids || 0) * FAME.raid + Object.keys(c.cleared).length + Math.floor((c.trips || 0) / 2); // 전에 쌓은 공
    if (!c.errands) post(c, YD.util.makeRng((c.seed || 1) + (c.trips || 0)));
    if (!c.caps.length && c.roster.length) { const h = byUid(c, 'h_gate') || c.roster[0]; elect(c, h.uid); }
    return c;
  }
  YD.guild = { SHADE, SEATS, HALLS, LEAD, shade, doomed, marked, grip, shadeText, dusk, leadOf, lead, cap, vacant, nth, elect, depart, record, asking, gift, graduate, stay, seats, nextHall, grow, ready, FAME, GRADES, grade, praise, welcome, extra, LESSON, pupils, guest, visit, teach, ERRAND, ODDS, slots, odds, reward, sendWhy, send, recall, evening, EMBLEM, CLOTH, CUT, paint };
})(typeof window !== 'undefined' ? window : globalThis);
