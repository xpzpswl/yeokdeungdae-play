// 용병단: 죽음의 그림자, 졸업, 단장, 본부 넓히기, 기록의 벽. DOM을 모릅니다. (화면은 guild-ui.js)
// 그림자는 탐험이 끝날 때만 바뀐다: 그 탐험에서 사경에 든 만큼 쌓이고, 탐험을 한 번 쉬면 옅어진다
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, Lab = YD.lab, { josa, clamp } = YD.util;
  const SHADE = { max: 7, ask: 5, step: 5, deep: 32, trip: 3, dmg: 0.15, each: 1 }; // each: 한 탐험에서 사경 몇 번마다 1, trip: 한 탐험에서 늘 수 있는 가장 많은 수
  const SEATS = 10, HALLS = [{ seats: 12, silver: 120, mat: { m_scrap: 15 } }, { seats: 14, silver: 240, mat: { m_scrap: 25, m_spark: 4 } }];

  // ---------- 그림자 ----------
  const shade = (h) => h.gloom || 0, doomed = (h) => shade(h) >= SHADE.max, marked = (h) => shade(h) >= SHADE.ask;
  const grip = (h) => (marked(h) ? -SHADE.deep : -SHADE.step * shade(h)); // 사경에서 버틸 확률에 더하는 값
  const shadeText = (h) => (doomed(h) ? '사경에 드는 순간 죽는다' : marked(h) ? `버틸 확률 −${SHADE.deep}%, 피해 +${SHADE.dmg * 100}%. 이제 지울 수 없다` : shade(h) ? `버틸 확률 −${SHADE.step * shade(h)}%` : '그림자가 없다');
  // 탐험이 끝났다: 돌아온 이는 쌓이고, 쉰 이는 옅어진다
  function dusk(c, back) {
    const lines = [], up = [], down = [];
    c.roster.forEach((h) => {
      if (back.includes(h)) { const n = Math.min(SHADE.trip, Math.ceil((h.falls || 0) / SHADE.each), SHADE.max - shade(h)); if (n) { h.gloom = shade(h) + n; up.push(`${h.name} ${h.gloom}`); } }
      else if (shade(h) && !marked(h)) { h.gloom--; down.push(`${h.name} ${h.gloom}`); }
      delete h.falls;
    });
    if (up.length) lines.push({ bad: true, text: `사경을 헤맨 이에게 죽음의 그림자가 짙어졌다: ${up.join(', ')}` });
    if (down.length) lines.push({ text: `쉬는 동안 그림자가 옅어졌다: ${down.join(', ')}` });
    return lines;
  }

  // ---------- 단장: 계열마다 함께 간 모두를 돕는 것이 다르다 ----------
  const LEAD = {
    guard: { name: '물러서지 않는 단장', text: '함께 간 모두 사경에서 버틸 확률 +5%', mod: { grit: 5 } },
    blade: { name: '앞장서는 단장', text: '함께 간 모두 치명타 +3', mod: { crit: 3 } },
    bow: { name: '눈 밝은 단장', text: '함께 간 모두 속도 +1', mod: { speed: 1 } },
    arcane: { name: '흔들리지 않는 단장', text: '함께 간 모두 받는 스트레스 −10%', mod: { stressTaken: -0.1 } },
    heal: { name: '돌보는 단장', text: '함께 간 모두 치료량 +15%', mod: { heal: 0.15 } },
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
  Lab.heroMod = (b, h, key) => base(b, h, key) + lead(b, key) + (key === 'dmg' && marked(h) ? SHADE.dmg : 0);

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
    const g = gift(h), got = [`은화 +${g.silver}`], gear = G.strip(h), every = c.bag.concat(gear, c.roster.flatMap(G.items), c.piles.flatMap((p) => p.items.map((x) => x.it)));
    every.forEach((it) => { const e = it.log.who.find((x) => x.uid === uid); if (e) e.grad = c.trips; });
    c.bag.push(...gear); c.silver += g.silver;
    if (g.page) { const k = YD.lore.pick(rng, 5, c.lore); if (k) { YD.lore.add(c.lore, k); got.push(YD.lore.note(k, c.lore)); } }
    record(c, h, 'grad', c.trips);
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
  function ready(c) { // 용병단이 없던 때의 저장도 여기서 채운다
    c.annals = c.annals || []; c.caps = c.caps || []; c.hall = clamp(c.hall || 0, 0, HALLS.length);
    if (!c.caps.length && c.roster.length) { const h = byUid(c, 'h_gate') || c.roster[0]; elect(c, h.uid); }
    return c;
  }
  YD.guild = { SHADE, SEATS, HALLS, LEAD, shade, doomed, marked, grip, shadeText, dusk, leadOf, lead, cap, vacant, nth, elect, depart, record, asking, gift, graduate, stay, seats, nextHall, grow, ready };
})(typeof window !== 'undefined' ? window : globalThis);
