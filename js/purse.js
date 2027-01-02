// 은화 쓸 곳과 큰 의뢰: 마을 손보기, 잃은 유품 되사기, 수집가, 탐험 몇 번에 걸친 의뢰. (화면은 purse-ui.js, 부르는 곳은 camp.js) DOM을 모릅니다.
// c.mend = { 집: 단계 }, c.flot = [{ it, price, left }] 잡화점에 떠내려온 잃은 유품, c.buyer = { want, left, has: { it, price }, sold } 선술집에 온 수집가
// c.bigs = 붙은 큰 의뢰 { id, n, pay, left, exp }, c.big = 맡은 큰 의뢰(같은 모양에 did)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, josa = (...a) => YD.util.josa(...a);
  const round = (n) => Math.round(n / 10) * 10, pct = (n) => `${n}%`;

  // ---------- 마을 손보기 ----------
  const COST = [250, 900, 2400];
  const MEND = {
    forge: { name: '화덕', by: [0, 5, 10, 15], text: (v) => `강화 성공률 +${pct(v)}` },
    shop: { name: '진열대', by: [0, 1, 2, 3], text: (v) => `떠내려온 장비 가운데 하나는 늘 ${G.RARE[v].name}${v < 3 ? ' 이상' : ''}` },
    tavern: { name: '단골 자리', by: [0, 15, 30, 50], text: (v) => `의뢰 보수 +${pct(v)}` },
    inn: { name: '잠자리', by: [6, 12, 18, 25], text: (v) => `귀환할 때 스트레스 −${v}` },
    clinic: { name: '약장', by: [50, 65, 80, 100], text: (v) => `귀환할 때 잃은 체력 ${pct(v)} 회복` },
  };
  const lv = (c, k) => (c.mend && c.mend[k]) || 0, val = (c, k) => MEND[k].by[lv(c, k)], cost = (c, k) => COST[lv(c, k)] || 0;
  function mend(c, k) {
    if (!MEND[k] || !YD.camp.isOpen(c, k)) return { ok: false, text: '아직 손볼 수 없다' };
    const n = cost(c, k);
    if (!n) return { ok: false, text: '더 손볼 데가 없다' };
    if (c.silver < n) return { ok: false, text: `은화가 ${n - c.silver} 모자라다` };
    c.silver -= n; c.mend = c.mend || {}; c.mend[k] = lv(c, k) + 1;
    if (k === 'shop') YD.camp.restock(c);
    return { ok: true, text: `${MEND[k].name} ${lv(c, k)}단계. ${MEND[k].text(val(c, k))}` };
  }

  // ---------- 잃은 유품 되사기: 던전에서 사라진 것이 잡화점으로 떠내려온다 ----------
  const KEEP = 4, HOLD = 2; // 몇 번 다녀올 동안 팔고 있나, 한꺼번에 몇 점까지
  const years = (it) => YD.legacy.years(it), gone = (it) => it.log.who.filter((e) => e.end || e.grad !== undefined).length;
  const ransom = (it) => round(offer(it) * 1.2); // 수집가에게 도로 팔아 남길 수 없게 조금 더 비싸다
  function drift(c, l) { // 사라진 것들 가운데 값진 것이 흘러온다
    const near = l.filter((it) => gone(it) || it.r >= 2).map((it) => ({ it, price: ransom(it), left: KEEP }));
    if (!near.length) return [];
    c.flot = (c.flot || []).concat(near).sort((a, b) => b.price - a.price).slice(0, HOLD);
    return near.filter((x) => c.flot.includes(x));
  }

  // ---------- 수집가 ----------
  const WANT = {
    any: { text: '앞 주인이 있는 장비', ok: (it) => gone(it) > 0 }, two: { text: '주인을 둘 넘게 떠나보낸 장비', ok: (it) => gone(it) > 1 }, mem: { text: '기억이 새겨진 장비', ok: (it) => YD.memory.held(it).length > 0 },
    kills: { text: '적을 스물다섯 넘게 쓰러뜨린 무기', ok: (it) => G.BASES[it.b].slot === 'w' && it.log.kills > 25 }, long: { text: '세월이 깊이 밴 장비', ok: (it) => years(it) >= YD.legacy.AT[1] },
  };
  const FIRST = 6, STAY = 2, COME = 45; // 이만큼 다녀온 뒤부터, 이만큼 머물고, 올 확률(%)
  const sells = (it) => it.r < 4 && !it.bind && !it.broken && !it.first;
  const offer = (it) => round(80 + [0, 50, 140, 320][it.r] + Math.min(60, years(it)) * 7 + YD.memory.held(it).length * 60);
  const wares = (c) => (c.buyer && !c.buyer.sold ? c.bag.filter((it) => sells(it) && WANT[c.buyer.want].ok(it)).sort((a, b) => offer(b) - offer(a)) : []);
  function sell(c, id) { // 한 번 올 때 한 점만 산다
    const it = wares(c).find((x) => x.id === id);
    if (!it) return { ok: false, text: '팔 수 없는 장비다' };
    const n = offer(it); c.bag.splice(c.bag.indexOf(it), 1); c.silver += n; c.buyer.sold = 1; c.sold = (c.sold || 0) + 1;
    YD.tie.tend(YD.camp.every(c));
    return { ok: true, it, n, text: `${josa(G.tagOf(it), '을', '를')} 넘겼다. 은화 +${n}` };
  }

  // 수집가가 들고 온 유품 하나: 용병 가운데 가장 허술한 자리에 맞고, 앞 주인의 기억이 이미 새겨져 있다. 살 때마다 다음 것이 비싸진다
  const NAMES = ['로언', '미르', '이안', '세라', '도윤', '하람', '유진', '레이', '소린', '테오'], ASK = [0, 0, 600, 1600], MORE = 200, TOP = 3600;
  function bring(c, rng) {
    const r = reach(c) > 2 ? 3 : 2, val = (h, s) => (h.gear[s] ? G.worth(h.gear[s]) : -1);
    const l = c.roster.filter((h) => !h.away && G.lineOf(h.key)).flatMap((h) => ['w', 'a'].map((s) => [h, s])).filter(([h, s]) => !(h.gear[s] && h.gear[s].bind) && G.forJob(h.key, s).length).sort((a, b) => val(...a) - val(...b)).slice(0, 3);
    if (!l.length) return null;
    const [to, slot] = rng.pick(l), jobs = G.LINES[G.lineOf(to.key)].jobs, base = rng.pick(G.forJob(to.key, slot)), key = jobs.filter((k) => k !== to.key && G.usable(k, base))[0] || to.key;
    const at = rng.pick(Object.keys(D.EXPEDITIONS).filter((id) => id !== 'raid' && c.cleared[id])), foes = Object.keys(D.FOES).filter((k) => YD.heir.odds(at, k) >= 0.9 && YD.memory.MEM[YD.lab.foeKind(k)]);
    if (!foes.length) return null;
    const f = rng.pick(foes), n = (c.dealt || 0) + 1, used = YD.camp.every(c).flatMap((x) => x.log.who.map((e) => e.name)).concat(c.roster.map((h) => h.name)), opts = [YD.lab.foeKind(f), G.lineOf(key)];
    const it = G.make(rng, base, r); it.up = r; it.log.kills = 12 + r * 6;
    it.log.who.push({ uid: `buyer${c.trips}`, name: rng.pick(NAMES.filter((x) => !used.includes(x))) || NAMES[n % NAMES.length], role: D.HEROES[key].role, key, age: 31, trips: 9 + r, clears: 7 + r, kills: it.log.kills, end: D.EXPEDITIONS[at].name, cause: D.FOES[f].name, foe: f, mem: { key, opts, got: rng.pick(opts) } });
    return { it, price: Math.min(TOP, ASK[r] + MORE * (c.dealt || 0)) };
  }
  const dealWhy = (c) => (!c.buyer || !c.buyer.has ? '팔렸다' : c.bag.length >= YD.camp.BAG ? '창고가 가득 찼다' : c.silver < c.buyer.has.price ? '은화가 모자라다' : '');
  function deal(c) {
    const why = dealWhy(c);
    if (why) return { ok: false, text: why };
    const { it, price } = c.buyer.has; c.silver -= price; c.buyer.has = null; c.dealt = (c.dealt || 0) + 1; c.bag.push(it);
    return { ok: true, it, text: `${G.tagOf(it)} 창고에 넣었다` };
  }

  // ---------- 의뢰 ----------
  const reach = (c) => Math.max(1, ...Object.keys(c.cleared).map((k) => G.TIER[k] || 1));
  const bonus = (c) => 1 + val(c, 'tavern') / 100, five = (n) => Math.round(n / 5) * 5;
  const jobPay = (c, id) => five(D.JOBS[id].pay * (1.3 + 0.6 * (reach(c) - 1)) * bonus(c)); // 깊은 곳까지 간 용병단일수록 많이 준다
  const RATE = [0, 1, 1.4, 1.8, 2.2, 2.6], won = (run) => run.end === 'win' || run.end === 'clear';
  const relics = (run) => run.party.concat(run.fallen).map((h) => h.gear && h.gear.w).filter((it) => it && gone(it));
  // text(n, 던전 이름), add: 이번 탐험에서 해낸 만큼, can: 붙일 수 있나, zero: 어긋나면 처음부터
  const BIG = {
    safe: { name: '모두 무사히', n: 3, left: 4, pay: 190, text: (n) => `한 명도 잃지 않고 던전을 ${n}번 돌파한다`, add: (run) => +(won(run) && !run.fallen.length) },
    relic: { name: '유품의 이름값', n: 10, left: 3, pay: 180, text: (n) => `앞 주인이 있는 무기로 적 ${n}마리를 쓰러뜨린다`, can: (c) => YD.camp.all(c).some((it) => G.BASES[it.b].slot === 'w' && gone(it) && !it.broken), add: (run) => relics(run).reduce((s, it) => s + it.log.kills - ((run.k0 || {})[it.id] === undefined ? it.log.kills : run.k0[it.id]), 0) },
    debt: { name: '묵은 원수', n: 1, left: 4, pay: 210, text: () => '앞 주인을 쓰러뜨린 적을 그 장비로 잡아 설욕한다', can: (c) => YD.heir.grudges(c).some((o) => YD.heir.lair(c, o.e)), add: (run) => run.paid || 0 },
    elite: { name: '강적 사냥', n: 3, left: 4, pay: 190, text: (n) => `강적 ${n}마리를 쓰러뜨린다`, add: (run) => run.stats.elites || 0 },
    road: { name: '길 터 주기', n: 2, left: 4, pay: 190, text: (n, e) => `「${e}」${josa(e, '을', '를').slice(e.length)} ${n}번 돌파한다`, add: (run, b) => +(won(run) && run.expedition === b.exp) },
    horde: { name: '해안 청소', n: 40, left: 4, pay: 170, text: (n) => `적 ${n}마리를 쓰러뜨린다`, add: (run) => run.stats.kills || 0 },
  };
  const say = (b) => BIG[b.id].text(b.n, b.exp ? D.EXPEDITIONS[b.exp].name : ''), bigPay = (c, b) => round(b.pay * bonus(c));
  const EARLY = 2; // 이만큼 다녀온 뒤부터 붙는다
  function post(c, rng) {
    if (c.trips < EARLY) { c.bigs = null; return; }
    const l = Object.keys(BIG).filter((k) => !(c.big && c.big.id === k) && !(c.bigs && c.bigs.id === k) && (!BIG[k].can || BIG[k].can(c))), id = rng.pick(l), o = BIG[id], t = reach(c);
    const at = id === 'road' ? Object.keys(D.EXPEDITIONS).filter((k) => k !== 'raid' && !YD.town.expeditionLocked(c, k) && G.TIER[k] >= t - 1) : [];
    c.bigs = { id, n: o.n, left: o.left, pay: round(o.pay * RATE[t]) };
    if (at.length) c.bigs.exp = rng.pick(at);
  }
  function take(c) { if (!c.bigs || c.big) return false; c.big = Object.assign({ did: 0 }, c.bigs); c.bigs = null; return true; }
  const drop = (c) => { c.big = null; };
  // 귀환: 해낸 만큼 세고, 다 했으면 보수를 받고, 때를 넘기면 없던 일이 된다
  function count(c, run, lines) {
    const b = c.big;
    if (!b) return;
    const n = Math.max(0, BIG[b.id].add(run, b) || 0); b.did = Math.min(b.n, b.did + n); b.left--;
    if (b.did >= b.n) { const p = bigPay(c, b); c.silver += p; c.big = null; lines.push({ text: `큰 의뢰 「${BIG[b.id].name}」 완수: 은화 +${p}` }); }
    else if (b.left <= 0) { c.big = null; lines.push({ bad: true, text: `큰 의뢰 「${BIG[b.id].name}」: 기한을 넘겨 보수를 받지 못했다.` }); }
    else lines.push({ text: `큰 의뢰 「${BIG[b.id].name}」 ${b.did} / ${b.n}. 탐험 ${b.left}번 안에 끝내야 한다.` });
  }

  // 탐험이 끝나고 하루가 지난 뒤
  function day(c, rng) {
    const lines = [];
    if (c.flot) { const out = c.flot.filter((x) => --x.left <= 0); c.flot = c.flot.filter((x) => x.left > 0); if (out.length) lines.push({ bad: true, text: `잡화점에 있던 잃은 유품이 팔려 갔다: ${out.map((x) => G.nameOf(x.it)).join(', ')}` }); }
    if (c.buyer && --c.buyer.left <= 0) c.buyer = null;
    else if (!c.buyer && c.trips >= FIRST && YD.camp.isOpen(c, 'tavern') && rng.chance(COME)) {
      const l = Object.keys(WANT).filter((k) => c.bag.some((it) => sells(it) && WANT[k].ok(it)));
      c.buyer = { want: rng.pick(l.length ? l : ['any']), left: STAY, has: bring(c, rng) }; lines.push({ text: '선술집에 수집가가 왔다.' });
    }
    return lines;
  }
  YD.purse = { COST, MEND, lv, val, cost, mend, KEEP, HOLD, gone, ransom, drift, WANT, FIRST, STAY, COME, offer, wares, sell, ASK, MORE, TOP, bring, dealWhy, deal, reach, jobPay, BIG, RATE, EARLY, say, bigPay, post, take, drop, count, day };
})(typeof window !== 'undefined' ? window : globalThis);
