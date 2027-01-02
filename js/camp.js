// 이야기 하나(캠페인): 용병, 장비 창고, 재료, 건물 해금, 탐험 출발과 귀환, 유품. DOM을 모릅니다.
// 정해진 밤은 없다. 용병은 바뀌어도 장비는 이어진다.
(function (root) {
  const YD = root.YD, D = YD.data, T = YD.town, TW = D.TOWN, Run = YD.run, Lab = YD.lab, G = YD.gear, U = YD.guild, M = YD.memory, TH = YD.thief, TI = YD.tie, WL = YD.will, HR = YD.heart, LG = YD.legacy, P2 = YD.part2, { makeRng, josa } = YD.util;
  const roll = (c) => makeRng((c.seed + Math.imul(++c.rolls, 0x9e3779b1)) >>> 0);

  // power: 적의 힘. lost: 전멸한 뒤 n번째 탐험에서 유품 하나가 사라졌을 확률
  const MODES = {
    easy: { name: '쉬움', power: 0.88, lost: null, desc: '적이 약하다. 전멸해도 장비는 모두 마을로 돌아오고, 모으던 재료만 잃는다.' },
    normal: { name: '보통', power: 1, lost: [0.1, 0.3, 0.6, 1], desc: '전멸하면 장비가 던전에 남는다. 바로 찾으러 가면 거의 되찾지만, 늦을수록 하나둘 사라진다.' },
    hard: { name: '어려움', power: 1.1, lost: [0.4, 0.7, 1], desc: '적이 강하고 유품이 빨리 사라진다. 전설 장비는 사라지지 않지만 부서진 채 돌아온다.' },
  };
  // 새 게임에서 켜 두는 던전의 콘텐츠. 나머지는 이 게임에서 쓰지 않는다
  const KEEP = ['mutant', 'rush', 'pet', 'dealer', 'dig', 'camp', 'road', 'f_big', 'f_boss', 'f_kin', 'f_hide', 'f_rover', 'newbie', 'r_trap', 'r_jobs1', 'r_jobs2', 'r_duo'];
  // 건물은 하나씩 열린다: 마친 탐험의 수
  const OPEN = { hall: 0, gate: 0, board: 0, forge: 0, shop: 0, inn: 1, clinic: 2, tavern: 3, yard: 4 };
  const WORK = { wear: 0, craft: 1, up: 2, legend: 0 }; // 대장간에서 할 수 있는 일
  const HOUSE = {
    hall: ['용병단 본부', '단장을 세우고, 단원을 살피고, 떠난 동료를 기억한다.'],
    gate: ['봉인의 틈', '함께 갈 네 명과 갈 곳을 정해 내려간다.'], board: ['이름 없는 부두', '새 용병을 고용한다. 네 명이 안 되면 품삯 없이도 온다.'], forge: ['대장간', '장비를 장착하고, 만들고, 강화한다.'], shop: ['난파 잡화점', '소모품과 떠내려온 장비를 판다.'],
    inn: ['마른 이불 여관', '쉬며 스트레스를 푼다.'], clinic: ['치료소', '다친 몸과 무너진 마음을 고친다.'], tavern: ['선술집', '의뢰를 하나 맡는다. 탐험에서 해내면 은화를 받는다.'], yard: ['이름 새기는 집', '좋은 장비에 이름을 새기고, 누가 썼는지 되짚어 본다.'],
  };
  const GROW = [1, 1, 1.08, 1.18, 1.28, 1.22]; // 층이 깊을수록 적을 더 세게: 장비가 자라는 만큼
  const BAG = 40;
  const isOpen = (c, id) => c.trips >= OPEN[id];
  const nextOpen = (c) => Object.keys(OPEN).find((k) => c.trips < OPEN[k]);

  // ---------- 첫걸음 (안내 화면은 tutor.js) ----------
  // 단장 혼자 시작해 셋을 고용하고, 붕대와 낫을 사서 장착하고 떠난다. 다 마치면 안내 없이 시작한 것과 같아진다
  const guildOf = (c) => (!c.guild ? '' : /단$/.test(c.guild) ? c.guild : `${c.guild} 용병단`);
  // 첫 장을 함께 겪은 넷. 단장 로제트는 거기서 뽑은 검을 들고 시작한다
  const TALE = ['knight', 'rogue', 'archer', 'priest'];
  function taleParty(c) {
    const rng = roll(c), it = G.make(rng, 'w_great', 3); it.nick = '최초의 브로드 소드'; it.first = 1;
    it.log.who.push({ uid: 'first', name: '이름 모를 이', role: '누가 이름을 긁어 지워 놓았다', trips: 0, clears: 0, kills: 0 });
    c.roster = TALE.map((key) => Run.giveMind(rng, Run.makeHero(key, { uid: 'h_' + key })));
    c.roster[0].gear = { w: it, a: null, c: null }; c.party = c.roster.map((h) => h.uid);
  }
  function firstSteps(c) {
    const it = c.bag.find((x) => x.b === 'w_sickle');
    c.tut = { tale: 1 }; // tale: 첫 장을 아직 보지 않았다
    c.bag = c.bag.filter((x) => x !== it); c.stock[0] = { it, price: PRICE[1] };
    c.items.bandage--; c.silver += PRICE[1] + COST.bandage;
    c.dex = {}; look(c);
  }
  const tutGoods = (c) => ((c.items.bandage || 0) < 2 ? 'item' : c.stock[0] ? 'gear' : '');
  const tutHook = (c) => { const h = c.roster.find((x) => G.lineOf(x.key) === 'blade'); return h && !h.gear.w && c.bag.some((it) => it.b === 'w_sickle') ? h : null; };
  function found(c, text) { // 용병단 이름
    const why = nameWhy(text);
    if (!why) c.guild = String(text).normalize('NFC').trim();
    return why === '그 말은 쇠에 새기지 않는다' ? '그 이름은 쓸 수 없다' : why;
  }
  function tutSkip(c) {
    if (!c.tut) return;
    c.guild = c.guild || '이름 없는';
    while (c.roster.length < TW.partySize && c.recruits.length) buy(c, 'hire', c.recruits[0].uid);
    if ((c.items.bandage || 0) < 2) buy(c, 'item', 'bandage');
    if (c.stock[0]) buy(c, 'gear', 0);
    delete c.tut; look(c);
  }

  function create(seed, mode, tut) {
    const c = T.newCampaign(seed);
    for (const k in Lab.LIST) c.lab[k] = KEEP.includes(k);
    Object.assign(c, { g: 1, own: 3, mem: 1, tie: 1, will: 1, mode: MODES[mode] ? mode : 'normal', trips: 0, bag: [], mat: {}, piles: [], raids: 0, stock: [], known: {}, lore: {}, jobs: [], job: null, tale: null, wiped: 0, silver: 40 });
    c.items = { oil: 2, bandage: 2, tea: 1 };
    if (tut) taleParty(c);
    c.roster.forEach((h) => { h.w_off = null; G.sync(h); });
    const rng = roll(c); // 첫 장비 둘: 장비를 끼우는 것부터 배운다
    c.bag.push(G.make(rng, 'w_sickle', 1), G.make(rng, 'c_buckle', 1));
    recruits(c); stock(c); postJobs(c); look(c); U.ready(c);
    if (tut) firstSteps(c);
    return c;
  }

  // ---------- 용병 ----------
  function recruits(c) {
    const rng = roll(c), n = Math.max(3 + (U.grade(c) >= 1 ? 1 : 0), TW.partySize - c.roster.length), used = new Set(c.roster.map((h) => h.name).concat(c.lost.slice(-12)));
    const names = TW.names.filter((x) => !used.has(x)), all = Object.keys(D.RANK), lines = Object.keys(G.LINES);
    const miss = lines.filter((l) => !c.roster.some((h) => G.lineOf(h.key) === l)).sort((x, y) => ['heal', 'guard', 'blade', 'arcane', 'bow'].indexOf(x) - ['heal', 'guard', 'blade', 'arcane', 'bow'].indexOf(y));
    c.recruits = [];
    for (let i = 0; i < n; i++) {
      const pool = (miss.length ? G.LINES[miss.shift()].jobs : all).filter((k) => !c.recruits.some((r) => r.key === k));
      const h = Run.rollHero(rng, rng.pick(pool.length ? pool : all), { uid: 'h' + c.nextId++, name: names.length ? names.splice(rng.int(0, names.length - 1), 1)[0] : `이름 없는 이 ${c.nextId}` });
      if (c.trips >= 6) { h.maxHp += 2; h.hp += 2; } // 소문이 퍼져 더 단단한 이들이 온다
      if (c.trips >= 12) { h.maxHp += 2; h.hp += 2; }
      c.recruits.push(G.sync(h));
    }
    U.welcome(c, rng); YD.seorin.visit(c, roll(c));
  }
  function postJobs(c) { const rng = roll(c), ids = Object.keys(D.JOBS).filter((k) => k !== c.job); c.jobs = [0, 1].map(() => ids.splice(rng.int(0, ids.length - 1), 1)[0]); }
  const reach = (c) => Math.max(1, ...Object.keys(c.cleared).map((k) => G.TIER[k] || 1));
  const PRICE = [20, 45, 140, 380], ware = (it) => ({ it, price: PRICE[it.r] + (it.x ? 40 : 0) });
  // 잃은 유품이 떠내려왔으면 앞자리에, 나머지는 새것으로. 진열대를 손봤으면 하나는 늘 좋은 것이다
  function stock(c) {
    const rng = roll(c), lost = (c.flot || []).slice(0, 2).map((x) => ({ it: x.it, price: x.price, lost: x.left })), low = YD.purse.val(c, 'shop');
    c.stock = lost.concat(Array.from({ length: 3 - lost.length }, () => ware(G.find(rng, reach(c)))));
    if (low && !c.stock.some((s) => !s.lost && s.it.r >= low)) { let it = null; for (let i = 0; i < 400 && !(it && it.r >= low); i++) it = G.find(rng, Math.max(3, reach(c))); c.stock[2] = ware(it); }
  }

  // ---------- 재료와 값 ----------
  const has = (c, need) => Object.keys(need).every((k) => (c.mat[k] || 0) >= need[k]);
  const lack = (c, need) => Object.keys(need).filter((k) => (c.mat[k] || 0) < need[k]).map((k) => `${G.MAT[k].name} ${need[k] - (c.mat[k] || 0)}개`).join(', ');
  // 던전 재료가 모자라면 어디서 얻는지도 알려 준다
  const where = (c, need) => { const k = Object.keys(need).find((x) => G.MAT[x].from && (c.mat[x] || 0) < need[x]); return `모자라다: ${lack(c, need)}${k ? `. ${G.MAT[k].name}: 「${D.EXPEDITIONS[G.MAT[k].from].name}」에서 얻는다` : ''}`; };
  const pay = (c, need) => { for (const k in need) c.mat[k] -= need[k]; };
  const gain = (c, got) => { for (const k in got) { c.mat[k] = (c.mat[k] || 0) + got[k]; c.known[k] = 1; } };
  const CHANCE = [100, 90, 75, 60, 50, 45, 35];
  const master = (it) => G.peak(it) >= 2; // 대장간이 손대지 못하는 장비
  const upMax = (it, old) => YD.rise.top(it, old);
  const need = {
    craft: (b, plus) => Object.assign({ [G.matOf(G.BASES[b].from)]: 3, m_scrap: 3 }, plus ? { m_spark: 1 } : {}),
    legend: (x) => Object.assign({}, G.LEGEND[x], { m_spark: 3 }),
    up: (it) => Object.assign({ m_scrap: 2 + it.up * 2 + (it.r >= 3 ? 2 : 0) }, it.up >= 2 ? { [G.matOf(G.BASES[it.b].from)]: 1 } : {}, it.up >= 4 ? { m_spark: it.up - 3 } : {}),
    roll: () => ({ m_spark: 1, m_scrap: 3 }), rise: (it) => [{ m_scrap: 4 }, { m_scrap: 10, m_spark: 1 }, { m_scrap: 14, [G.matOf(G.BASES[it.b].from)]: 2, m_spark: 3 }][it.r], wake: (k) => ({ demon: { m_spark: 3, m_scrap: 10 }, dark: { m_spark: 3, m_ship: 2 }, holy: { m_spark: 4, m_chapel: 2 }, divine: { m_spark: 5, r_eye: 1 } }[k]), fix: () => ({ m_spark: 2, m_scrap: 8 }),
  };
  const chance = (c, it) => Math.min(100, CHANCE[it.up] + YD.purse.val(c, 'forge')); // 대장간을 손봤으면 더 잘 붙는다
  const all = (c) => c.bag.concat(c.roster.flatMap(G.items));
  const every = (c) => all(c).concat(TH.field(c), c.shrine || []); // 던전에 남은 것과 본부에 모신 것까지
  const item = (c, id) => all(c).find((it) => it.id === id);
  const hero = (c, uid) => c.roster.find((h) => h.uid === uid);
  const holder = (c, id) => c.roster.find((h) => G.items(h).some((it) => it.id === id));

  // 만들기: 종류는 고르고, 등급과 옵션은 운이다. 불씨를 더하면 희귀 이상이 나온다
  function craft(c, b, plus) {
    if (!G.BASES[b] || c.trips < WORK.craft) return { ok: false, text: '아직 만들 수 없다' };
    const n = need.craft(b, plus);
    if (!has(c, n)) return { ok: false, text: `모자라다: ${lack(c, n)}` };
    pay(c, n);
    const rng = roll(c), p = rng.next() * 100, r = plus ? (p < 68 ? 2 : 3) : p < 66 ? 1 : p < 95 ? 2 : 3, named = Object.keys(G.NAMED).find((k) => G.NAMED[k].b === b && G.NAMED[k].r === r);
    const it = G.make(rng, b, r, named && rng.chance(25) ? named : null);
    c.bag.push(it);
    return { ok: true, it, text: `${G.tagOf(it)} (${G.RARE[r].name})` };
  }
  function legend(c, x) {
    if (!G.LEGEND[x]) return { ok: false, text: '그런 전설은 없다' };
    const n = need.legend(x);
    if (!has(c, n)) return { ok: false, text: `모자라다: ${lack(c, n)}` };
    pay(c, n);
    const it = G.make(roll(c), G.NAMED[x].b, 4, x);
    c.bag.push(it); c.legendMade = 1; // 2부의 이야기가 갈린다. 나중에 잃어도 남는다
    return { ok: true, it, text: `전설 「${G.NAMED[x].name}, ${G.NAMED[x].aka}」` };
  }
  const resync = (c, id) => { const h = holder(c, id); if (h) G.sync(h); };
  function upgrade(c, id, old) { // old: 이름 새기는 집의 노인에게 맡긴다
    const it = item(c, id);
    if (!it || it.broken) return { ok: false, text: '강화할 수 없다' };
    if (c.trips < WORK.up) return { ok: false, text: '아직 할 수 없다' };
    if (it.up >= upMax(it, old)) return { ok: false, text: '더 강화할 수 없다' };
    const n = need.up(it);
    if (!has(c, n)) return { ok: false, text: where(c, n) };
    pay(c, n);
    if (!roll(c).chance(chance(c, it))) { c.upFail = 1; return { ok: true, fail: true, text: '강화에 실패했지만 장비는 멀쩡하다' }; }
    it.up++; resync(c, id);
    return { ok: true, text: `${G.tagOf(it)}` };
  }
  // 끝까지 강화하고 오래 함께한 장비의 등급을 올린다. 실패는 없다
  function rise(c, id) {
    const it = item(c, id);
    if (!it || c.trips < WORK.up || !YD.rise.ready(it)) return { ok: false, text: '아직 승급할 수 없다' };
    const n = need.rise(it);
    if (!has(c, n)) return { ok: false, text: where(c, n) };
    pay(c, n);
    const r = YD.rise.lift(it, roll(c)); resync(c, id); look(c);
    return Object.assign({ ok: true, text: `${G.tagOf(it)} ${G.RARE[it.r].name} 등급이 되었다` }, r);
  }
  // 유품에 창고의 더 좋은 장비를 녹여 넣는다. 녹인 장비는 사라진다
  // h: 지금 보고 있는 용병. 그 사람이 쓰던 것도 녹일 수 있고, 그러면 되살린 유품을 바로 든다
  const fuels = (c, it, h) => { const g = h && h.gear[G.BASES[it.b].slot]; return YD.revive.fuel(g && g !== it && G.fits(h, it) && c.bag.includes(it) ? [g].concat(c.bag) : c.bag, it); };
  function revive(c, id, x, uid) {
    const it = item(c, id), V = YD.revive, h = uid && hero(c, uid), f = it && fuels(c, it, h).find((o) => o.id === x), worn = f && !c.bag.includes(f);
    if (!f || c.trips < WORK.up) return { ok: false, text: '아직 되살릴 수 없다' };
    if (c.silver < V.price(f)) return { ok: false, text: `은화가 ${V.price(f) - c.silver} 모자라다` };
    c.silver -= V.price(f);
    if (worn) unequip(c, uid, G.BASES[f.b].slot);
    c.bag.splice(c.bag.indexOf(f), 1);
    const r = V.pour(it, f, roll(c)); if (worn) equip(c, uid, id);
    TI.tend(every(c)); resync(c, id); look(c);
    return Object.assign({ ok: true, fuel: f, text: `${G.tagOf(it)} ${G.RARE[it.r].name} 등급이 되었다` }, r);
  }
  // 비전서를 다 모으고 조건을 채운 장비를 이름 새기는 집의 노인이 깨운다
  function awaken(c, id, k) {
    const it = item(c, id), n = it && need.wake(k);
    if (!n || !isOpen(c, 'yard') || !G.ready(it, c.lore).includes(k)) return { ok: false, text: '아직 깨울 수 없다' };
    if (it.broken) return { ok: false, text: '부서졌다. 먼저 고쳐야 한다' };
    if (!has(c, n)) return { ok: false, text: `모자라다: ${lack(c, n)}` };
    pay(c, n); const old = G.nameOf(it); G.wake(it, c.lore, k); resync(c, id); look(c);
    return { ok: true, it, old, k, text: `${G.tagOf(it)} 깨어났다` };
  }
  function reroll(c, id, i) {
    const it = item(c, id), n = need.roll();
    if (!it || !it.aff[i] || c.trips < WORK.up) return { ok: false, text: '바꿀 수 없다' };
    if (!has(c, n)) return { ok: false, text: `모자라다: ${lack(c, n)}` };
    pay(c, n);
    const old = it.aff[i], next = G.affix(roll(c), G.BASES[it.b].slot, it.r, it.aff);
    it.aff[i] = next; resync(c, id);
    return { ok: true, text: `${G.statText(old.k, old.v)} → ${G.statText(next.k, next.v)}` };
  }
  function fix(c, id) {
    const it = item(c, id), n = need.fix();
    if (!it || !it.broken) return { ok: false, text: '멀쩡하다' };
    if (!has(c, n)) return { ok: false, text: `모자라다: ${lack(c, n)}` };
    pay(c, n); delete it.broken; resync(c, id);
    return { ok: true, text: `${G.tagOf(it)} 다시 쓸 수 있다` };
  }
  const yieldOf = (it) => Object.assign({ m_scrap: G.scrapOf(it) }, it.r >= 1 ? { [G.matOf(G.BASES[it.b].from)]: 1 } : {}, it.r >= 3 ? { m_spark: 1 } : {});
  function scrap(c, id) {
    const i = c.bag.findIndex((it) => it.id === id), it = c.bag[i];
    if (!it) return { ok: false, text: '창고에 있는 것만 분해한다' };
    if (it.r === 4) return { ok: false, text: '전설은 분해할 수 없다' };
    if (it.nick) return { ok: false, text: '이름을 새긴 장비는 분해할 수 없다' };
    c.bag.splice(i, 1);
    const got = yieldOf(it);
    gain(c, got); TI.tend(every(c));
    return { ok: true, text: G.matText(got) };
  }
  function scrapAll(c, r) { // 그 등급까지 한꺼번에. 이름 있는 것과 네임드는 남긴다
    const l = c.bag.filter((it) => it.r <= r && !it.nick && !it.x && !it.log.who.length), sum = {};
    l.forEach((it) => { const y = yieldOf(it); for (const k in y) sum[k] = (sum[k] || 0) + y[k]; });
    c.bag = c.bag.filter((it) => !l.includes(it)); gain(c, sum);
    return { ok: !!l.length, n: l.length, text: l.length ? `${l.length}점 → ${G.matText(sum)}` : '분해할 것이 없다' };
  }

  // ---------- 장비 도감 ----------
  // 한 번이라도 가졌던 장비를 적는다. 장비를 잃어도 도감은 남는다. c.dex[id] = { r: 가장 높은 등급, evo: { demon: [장비 이름, 주인] } }
  const DEX = Object.keys(G.BASES).concat(Object.keys(G.NAMED)), AWAKE = ['demon', 'dark', 'holy', 'divine'];
  const PRIZE = {
    found: [[10, { silver: 60 }], [20, { m_spark: 4 }], [30, { page: 1 }], [45, { m_trace: 3 }], [DEX.length, { r_heart: 1 }]],
    awake: [[1, { silver: 80 }], [3, { page: 1 }], [6, { r_eye: 2 }], [10, { r_heart: 1 }]],
  };
  function look(c) { // 새로 적은 종 수를 돌려준다
    const d = (c.dex = c.dex || {});
    let n = 0;
    all(c).forEach((it) => {
      const id = it.x || it.b, e = d[id] || (n++, (d[id] = { r: 0, evo: {} })), who = it.log.who[it.log.who.length - 1];
      e.r = Math.max(e.r, it.r);
      G.opened(it).forEach((k) => { if (AWAKE.includes(k) && !e.evo[k]) e.evo[k] = [it.nick || '', who ? who.name : '']; });
    });
    return n;
  }
  const tally = (c) => ({ found: DEX.filter((k) => (c.dex || {})[k]).length, total: DEX.length, awake: DEX.reduce((s, k) => s + (c.dex && c.dex[k] ? Object.keys(c.dex[k].evo).length : 0), 0) });
  const prizes = (c) => Object.keys(PRIZE).flatMap((kind) => PRIZE[kind].map(([at, gift], i) => ({ id: kind + i, kind, at, gift, n: Math.min(at, tally(c)[kind]), got: !!(c.prize || {})[kind + i] })));
  function claim(c, id) {
    const p = prizes(c).find((x) => x.id === id);
    if (!p || p.got || p.n < p.at) return { ok: false, text: '아직 받을 수 없다' };
    (c.prize = c.prize || {})[id] = 1;
    if (p.gift.silver) { c.silver += p.gift.silver; return { ok: true, text: `은화 +${p.gift.silver}` }; }
    if (p.gift.page) {
      const k = YD.lore.pick(roll(c), 5, c.lore);
      if (!k) { c.silver += 100; return { ok: true, text: '비전서는 벌써 다 모았다. 은화 +100' }; }
      YD.lore.add(c.lore, k); return { ok: true, text: YD.lore.note(k, c.lore) };
    }
    gain(c, p.gift); return { ok: true, text: G.matText(p.gift) };
  }

  // ---------- 장착 ----------
  function equip(c, uid, id) {
    const h = hero(c, uid), i = c.bag.findIndex((it) => it.id === id), it = c.bag[i];
    if (!h || !it) return '창고에 없다';
    if (it.broken) return '부서졌다. 먼저 고쳐야 한다';
    if (!G.fits(h, it)) return `${G.jobsOf(G.baseOf(it)).map((k) => D.HEROES[k].role).join(', ')}만 쓸 수 있다`;
    const s = G.BASES[it.b].slot, old = h.gear[s];
    c.bag.splice(i, 1);
    if (old) c.bag.push(old);
    h.gear[s] = it; G.sync(h);
    return '';
  }
  function unequip(c, uid, s) { const h = hero(c, uid), it = h && h.gear[s]; if (!it || YD.seorin.locked(h, s)) return false; h.gear[s] = null; c.bag.push(it); G.sync(h); return true; }
  const liking = (h, it) => G.worth(it) + (TI.wakes(h, it) ? 8 : 0) + HR.worth(h, it) + YD.heir.worth(h, it); // 아끼는 것과 사연이 있는 것을 먼저, 꺼리는 것은 나중에. 짝이 깨어 있으면 웬만해서는 갈라놓지 않는다
  // 그 칸에 지금 것보다 나은 장비가 창고에 있으면 돌려준다
  function better(c, uid, s) {
    const h = hero(c, uid), top = c.bag.filter((it) => G.BASES[it.b].slot === s && G.fits(h, it)).sort((x, y) => liking(h, y) - liking(h, x))[0];
    return top && (!h.gear[s] || liking(h, top) > liking(h, h.gear[s])) ? top : null;
  }
  // 창고에서 가장 좋은 것으로 채운다
  function auto(c, uid) {
    let n = 0;
    ['w', 'a', 'c'].forEach((s) => {
      const top = better(c, uid, s);
      if (top) { equip(c, uid, top.id); n++; }
    });
    return n;
  }

  // ---------- 이름 새기기 ----------
  const BAD = ['씨발', '시발', '씨빨', '시팔', '씨팔', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '븅신', '지랄', 'ㅈㄹ', '좆', '존나', '졸라', '새끼', 'ㅅㄲ', '개년', '썅', '쌍년', '미친년', '미친놈', '창녀', '걸레년', '보지', '자지', '섹스', '느금', '니애미', '니엄마', '엠창', '애미', '한남충', '김치녀', '빠구리', '강간', 'fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigger', 'faggot', 'sex', 'whore', 'slut', 'asshole'];
  const plain = (s) => String(s).normalize('NFC').toLowerCase().replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/3/g, 'e').replace(/[$5]/g, 's').replace(/[^a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g, '');
  function nameWhy(text) {
    const s = String(text || '').normalize('NFC').trim();
    if (!s) return '이름을 적어야 한다';
    if ([...s].length > 10) return '열 글자까지만 된다';
    if (/[<>&"'`\\]/.test(s)) return '쓸 수 없는 글자가 있다';
    if (BAD.some((x) => plain(s).includes(x))) return '그 말은 쇠에 새기지 않는다';
    return '';
  }
  function rename(c, id, text) {
    const it = item(c, id);
    if (!it || it.r < 3) return '영웅 등급부터 이름을 새길 수 있다';
    if (!String(text || '').trim() && it.nick) { delete it.nick; return ''; }
    const why = nameWhy(text);
    if (!why) it.nick = String(text).normalize('NFC').trim();
    return why;
  }

  // ---------- 마을의 거래 ----------
  const COST = { rest: 12, heal: 9, crack: 24, oil: 12, bandage: 10, tea: 10, hire: 25, shade: 0 }; // 그림자는 은화가 아니라 주문서로 지운다
  function deal(c, act, arg) { // 못 하는 까닭을 돌려준다. price는 값
    const h = hero(c, arg);
    let price = COST[act], why = '';
    if (act === 'rest') why = !isOpen(c, 'inn') ? '아직 닫혀 있다' : !h ? '없는 사람이다' : h.stress < 1 ? '지치지 않았다' : '';
    if (act === 'heal') why = !isOpen(c, 'clinic') ? '아직 닫혀 있다' : !h ? '없는 사람이다' : h.hp >= h.maxHp ? '다치지 않았다' : '';
    if (act === 'crack') why = !isOpen(c, 'clinic') ? '아직 닫혀 있다' : !h ? '없는 사람이다' : !h.cracks.length ? '무너지지 않았다' : '';
    if (act === 'shade') why = !isOpen(c, 'clinic') ? '아직 닫혀 있다' : !h ? '없는 사람이다' : !U.shade(h) ? '그림자가 없다' : U.marked(h) ? '너무 짙어 지울 수 없다' : !c.mat.m_scroll ? '저주 해제 주문서가 없다' : '';
    if (act === 'item') { price = COST[arg]; why = !isOpen(c, 'shop') ? '아직 닫혀 있다' : (c.items[arg] || 0) >= 6 ? '여섯 개까지만 들 수 있다' : ''; }
    if (act === 'gear') { const s = c.stock[+arg]; price = s ? s.price : 0; why = !isOpen(c, 'shop') ? '아직 닫혀 있다' : !s ? '팔렸다' : c.bag.length >= BAG ? '창고가 가득 찼다' : ''; }
    if (act === 'hire') { const r0 = c.recruits.find((r) => r.uid === arg); price = r0 && r0.uniq ? YD.seorin.RULE.price : c.roster.length < TW.partySize ? 0 : COST.hire + U.extra(c.recruits.find((r) => r.uid === arg) || { key: 'gate', gear: {} }); why = !c.recruits.some((r) => r.uid === arg) ? '이미 떠났다' : c.roster.length >= U.seats(c) ? `명단이 가득 찼다 (${U.seats(c)}명)` : ''; }
    return { price, why: why || (c.silver < price ? '은화가 모자라다' : '') };
  }
  // 소모품을 한꺼번에 산다. packMax: 자리와 은화로 살 수 있는 수
  const packMax = (c, k) => Math.max(0, Math.min(6 - (c.items[k] || 0), Math.floor(c.silver / COST[k])));
  function pack(c, k, n) {
    const max = packMax(c, k), why = deal(c, 'item', k).why;
    if (why || n < 1 || n > max) return { ok: false, text: why || '그만큼은 못 산다' };
    for (let i = 0; i < n; i++) buy(c, 'item', k);
    return { ok: true, text: `${D.ITEMS[k].name} +${n}` };
  }
  // 급한 차례. 여관은 조금 지친 정도(10 아래)는 세지 않는다
  const sick = (h) => (h.hp < h.maxHp ? 1 + (1 - h.hp / h.maxHp) * 3 : 0) + h.cracks.length * 2 + U.shade(h) * 0.4;
  const queue = (c, act) => (act === 'rest' ? c.roster.filter((h) => h.stress >= 10).sort((a, b) => b.stress - a.stress) : c.roster.filter((h) => h.hp < h.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp));
  // 모두 돌보기: 은화가 되는 데까지 급한 사람부터
  function tend(c, act) {
    const l = queue(c, act), did = l.filter((h) => buy(c, act, h.uid).ok).length;
    if (!did) return { ok: false, text: l.length ? '은화가 모자라다' : '돌볼 사람이 없다' };
    return { ok: true, n: did, text: `${did}명${act === 'rest' ? '이 푹 잤다' : '의 상처가 아물었다'}${did < l.length ? `. 은화가 모자라 ${l.length - did}명은 돌보지 못했다` : ''}` };
  }
  function buy(c, act, arg) {
    const { price, why } = deal(c, act, arg), h = hero(c, arg);
    if (why) return { ok: false, text: why };
    c.silver -= price;
    if (act === 'rest') { h.stress = Math.max(0, h.stress - 50); if (!h.stress) h.cracks = []; return { ok: true, text: `${josa(h.name, '이', '가')} 푹 잤다. 스트레스 −50` }; }
    if (act === 'heal') { h.hp = h.maxHp; return { ok: true, text: `${h.name}의 상처가 다 아물었다` }; }
    if (act === 'crack') { h.cracks = []; h.stress = Math.min(h.stress, 40); return { ok: true, text: `${josa(h.name, '이', '가')} 제정신을 되찾았다` }; }
    if (act === 'shade') { h.gloom--; c.mat.m_scroll--; return { ok: true, text: `${h.name}의 그림자가 옅어졌다. ${h.gloom ? `남은 그림자 ${h.gloom}` : '이제 그림자가 없다'}` }; }
    if (act === 'item') { c.items[arg] = (c.items[arg] || 0) + 1; return { ok: true, text: `${D.ITEMS[arg].name} +1` }; }
    if (act === 'gear') { const it = c.stock[+arg].it; if (c.flot) c.flot = c.flot.filter((x) => x.it.id !== it.id); c.stock[+arg] = null; const met = TI.home(it, every(c)); c.bag.push(it); return { ok: true, text: `${G.tagOf(it)} 창고에 넣었다${met ? `. 짝이던 ${josa(it.log.mate.name, '과', '와')} 다시 만났다` : ''}` }; }
    const r = c.recruits.splice(c.recruits.findIndex((x) => x.uid === arg), 1)[0];
    c.roster.push(r); YD.seorin.joined(c, r);
    if (c.roster.length === 1 && !U.cap(c)) U.elect(c, r.uid); // 모두 잃은 뒤 처음 온 이가 용병단을 잇는다
    if (c.party.length < TW.partySize) T.toggleParty(c, r.uid);
    if (c.tut) c.party.sort((x, y) => D.PARTY.indexOf(hero(c, x).key) - D.PARTY.indexOf(hero(c, y).key)); // 처음에는 단장이 자리를 정해 준다
    return { ok: true, text: `${josa(r.name, '이', '가')} 합류했다` };
  }
  function dismiss(c, uid) { // 내보내기: 장비는 두고 간다
    const h = hero(c, uid);
    if (!h || c.roster.length <= 1) return false;
    c.bag.push(...G.leave(h));
    c.roster.splice(c.roster.indexOf(h), 1); c.party = c.party.filter((u) => u !== uid); if (c.cap === uid) c.cap = null;
    return true;
  }

  const graduate = (c, uid) => U.graduate(c, uid, roll(c)), growHall = (c) => U.grow(c, YD.camp);

  // ---------- 출발 ----------
  const TRACE = 3;
  const canRaid = (c) => (c.mat.m_trace || 0) >= TRACE;
  function departBlocked(c, id) {
    if (id === 'nail') { const k = P2.place(c); return k ? departBlocked(c, k) : '박을 못이 없다'; } // 2부: 순서대로 한 곳씩
    if (!D.EXPEDITIONS[id]) return '갈 곳을 먼저 골라야 한다';
    if (id === 'raid') { if (!canRaid(c)) return `보스의 흔적 ${c.mat.m_trace || 0} / ${TRACE}`; } else if (T.expeditionLocked(c, id)) return T.expeditionLocked(c, id);
    return c.party.length < TW.partySize ? `네 명을 채워야 한다 (현재 ${c.party.length}명)` : '';
  }
  // 두 사람의 자리를 맞바꾼다. 한쪽이 출발조 밖이면 대신 들어간다
  function trade(c, a, b) {
    const i = c.party.indexOf(a), j = c.party.indexOf(b), h = [a, b].map((u) => hero(c, u));
    if ((i < 0 && j < 0) || a === b || h.some((x) => !x || x.away)) return false;
    if (i >= 0) c.party[i] = b; if (j >= 0) c.party[j] = a;
    return true;
  }
  const lostRate = (c, p) => { const l = MODES[c.mode].lost; return l ? l[Math.min(p.age, l.length - 1)] : 0; };
  function depart(c, id) {
    if (departBlocked(c, id)) return null;
    const nail = id === 'nail', step = P2.done(c); if (nail) id = P2.place(c);
    delete c.tut;
    if (id === 'raid') c.mat.m_trace -= TRACE;
    const ex = D.EXPEDITIONS[id], rng = roll(c), party = c.party.map((u) => hero(c, u));
    party.forEach((h) => { G.sync(h); delete h.g_by; delete h.g_key; delete h.g_kin; delete h.g_end; G.items(h).forEach((it) => G.mark(it, h)); });
    const run = Run.newRun(rng.int(1, 1e9), { party, items: Object.assign({}, c.items), expedition: id });
    run.g = { tier: G.TIER[id], mode: c.mode }; run.lore = Object.assign({}, c.lore); run.pages = [];
    if (nail) run.g.tier = P2.tier(step);
    run.power = ex.power * (id === 'raid' ? 1 : GROW[run.g.tier]) * MODES[c.mode].power * (id === 'raid' ? 1 + 0.12 * c.raids : 1);
    if (nail) run.power = P2.power(step) * MODES[c.mode].power;
    Object.assign(run, { gm: {}, loot: [], kept: [], left: [], broke: {}, pile: null, pick: null });
    if (YD.rope) YD.rope.dig(run); // 밧줄로 내려가는 던전 (rope.js의 PLACES)
    Lab.pack(c, run); U.depart(c, run); if (nail) P2.lay(run, id, step);
    run.k0 = {}; party.forEach((h) => G.items(h).forEach((it) => { run.k0[it.id] = it.log.kills; })); // 귀환 보고에서 이번에 자란 만큼을 보여 준다
    TI.mark(run); LG.depart(c, run);
    lay(c, run); if (!nail) YD.fore.lay(c, run);
    if (id === 'raid') YD.raid.storm(run);
    if (YD.delve) YD.delve.lay(run); // 위에서 보며 걷는 던전: 정해진 내용물을 방마다 놓는다 (delve.js)
    return run;
  }
  // 전에 전멸한 곳이면 유품을 어느 방에 놓는다. 늦을수록 하나씩 사라졌다
  function lay(c, run) {
    const p = c.piles.find((x) => x.exp === run.expedition);
    if (!p) return;
    if (p.items.length || (p.pages || []).length) layPile(c, run, p);
    TH.lay(p, run);
  }
  function layPile(c, run, p) {
    const rate = lostRate(c, p), alive = p.items.filter((x) => x.luck >= rate), gone = p.items.filter((x) => x.luck < rate).map((x) => G.nameOf(x.it));
    if (!alive.length && (gone.length || !(p.pages || []).length)) { run.pile = { items: [], gone, got: true, none: true }; return; }
    const { rooms } = run.map, far = Math.max(...rooms.map((r) => r.x)), spots = rooms.filter((r) => ['battle', 'event', 'empty'].includes(r.kind) && !r.quest);
    const r = spots.sort((x, y) => Math.abs(x.x - far * 0.6) - Math.abs(y.x - far * 0.6) || x.y - y.y)[0];
    Object.assign(r, { kind: 'event', id: 'g_pile', done: false, known: true, quest: true });
    run.pile = { items: alive.map((x) => x.it), gone, pages: p.pages || [], got: false };
  }

  // ---------- 귀환 ----------
  const settled = (run) => run.settled;
  function comeHome(c, run) {
    if (run.phase !== 'end' || run.settled) return [];
    run.settled = true;
    const lines = [], ex = D.EXPEDITIONS[run.expedition], lose = run.end === 'lose', raid = run.expedition === 'raid', rule = MODES[c.mode];
    const dead = lose ? run.fallen.concat(run.party) : run.fallen, back = lose ? [] : run.party.slice(), was = Object.keys(D.EXPEDITIONS).filter((k) => !T.expeditionLocked(c, k));
    const before = nextOpen(c), everyone = run.party.concat(run.fallen);
    if (run.pick) G.grab(run, G.best(run)); // 고르기 전에 끝났다
    // 장비의 이력: 돌파, 죽음, 칭호
    const news = [], safe = !lose || !rule.lost, pages = run.pages || [];
    if (safe) pages.forEach((k) => { YD.lore.add(c.lore, k); news.push({ page: k, evo: 1, text: YD.lore.note(k, c.lore) }); });
    else if (pages.length) lines.push({ bad: true, text: `주운 비전서 ${pages.length}쪽도 그곳에 남았다.` });
    const gearAll = back.flatMap(G.items).concat(run.kept, run.left.flatMap((l) => l.items), lose ? run.party.concat(run.fallen).flatMap(G.items) : []);
    gearAll.forEach((it) => {
      const e = it.log.who.find((x) => x.uid === it.log.cur), h = e && everyone.find((o) => o.uid === e.uid);
      if (!h) return;
      if (lose && !rule.lost) it.log.back++; // 쉬움에서는 장비가 스스로 돌아온다
      if (!lose && run.end !== 'retreat' && !dead.length) it.log.clean = (it.log.clean || 0) + 1;
      if (dead.includes(h)) { e.end = ex.name; e.cause = h.g_by || '어둠'; if (h.g_key) e.foe = h.g_key; } else if (!lose && run.end !== 'retreat') e.clears = (e.clears || 0) + 1;
      const was = G.tagOf(it);
      const tail = (s, a, b) => josa(s, a, b).slice(s.length);
G.grow(it, c.lore).forEach((g) => {
        const now = G.tagOf(it), nm = g.title && G.TITLE[g.title].name;
        // up: 능력치가 실제로 붙은 것만. 결과 화면이 이것을 팝업으로 보여 준다
        const up = g.evo ? { tag: `「${G.EVO[g.evo].name}」`, gain: G.evoText(it), old: g.old, why: G.EVO[g.evo].why } : g.title ? { tag: `칭호 「${nm}」`, gain: G.sumText(G.TITLE[g.title].mod) } : null;
        news.push({ evo: 1, id: it.id, up, big: !!(g.evo || g.ready), text: g.evo ? `${was}${tail(was, '이', '가')} 변했다! ${G.EVO[g.evo].why}. 이제 ${now}, ${G.kindName(it)}이다. ${G.evoText(it)}`
          : g.open ? `${now}에 「${G.EVO[g.open].name}」 길이 열렸다. 장비 창에서 고를 수 있다` : g.ready ? `${now}${tail(now, '이', '가')} 비전서에 적힌 일을 모두 해냈다. 「이름 새기는 집」의 노인이 「${G.EVO[g.ready].name}」 것으로 깨울 수 있다`
            : g.hum ? `${now}${tail(now, '이', '가')} 떨린다. 뭔가 이룬 모양인데, 우리는 아직 그 뜻을 읽지 못한다` : `${now}${tail(now, '이', '가')} 칭호 「${nm}」${tail(nm, '을', '를')} 얻었다. ${G.sumText(G.TITLE[g.title].mod)}` });
      });
    });
    // 길에서 주운 것: 장신구는 장비로, 자재는 쇳조각으로, 귀중품은 은화로
    if (!lose) {
      const rng = roll(c), junk = Object.values(run.mats || {}).reduce((s, n) => s + n, 0), sold = (run.x && run.x.loot) || {}, E = YD.explore.LOOT;
      (run.found || []).forEach(() => run.loot.push(G.make(rng, rng.pick(G.byLine(null, 'c')), rng.int(1, Math.min(3, 1 + Math.ceil(run.g.tier / 2))))));
      if (junk) run.gm.m_scrap = (run.gm.m_scrap || 0) + junk;
      const sum = Object.keys(sold).reduce((s, k) => s + (E[k] ? E[k].price * sold[k] : 0), 0);
      if (sum) { c.silver += sum; lines.push({ text: `귀중품을 팔았다. 은화 +${sum}` }); }
    }
    // 새로 온 장비와 재료
    const field = run.left.flatMap((l) => l.items); // 던전에 남는 것
    if (lose) { field.push(...run.kept, ...run.fallen.flatMap(G.strip), ...run.party.flatMap(G.strip)); run.kept = []; }
    else { gain(c, run.gm); if (Object.keys(run.gm).length) lines.push({ text: `재료: ${G.matText(run.gm)}` }); }
    const sunk = []; // 이번에 아주 사라진 것
    if (run.pile && run.pile.got) c.piles.forEach((x) => { if (x.exp === run.expedition) sunk.push(...x.items.filter((o) => o.luck < lostRate(c, x)).map((o) => o.it)); });
    if (run.pile && run.pile.got) c.piles.forEach((x) => { if (x.exp === run.expedition) { x.items = []; x.pages = []; } });
    TH.after(c, run, lose, dead);
    if (run.thief && run.thief.got && !lose) news.push({ evo: 1, id: run.thief.it.id, up: { tag: '되찾은 장비', gain: TH.kinText(TH.KIN[run.thief.key]) }, big: true, text: `${josa(G.tagOf(run.thief.it), '을', '를')} ${TH.nameOf(run.thief)}에게서 되찾았다. ${TH.kinText(TH.KIN[run.thief.key])}` });
    if (run.pile && run.pile.none) lines.push({ bad: true, text: `두고 온 유품은 벌써 다 사라졌다: ${run.pile.gone.join(', ')}` });
    c.piles.forEach((p) => p.age++);
    c.piles = c.piles.filter((p) => { const l = p.items.filter((x) => x.luck >= lostRate(c, p)); sunk.push(...p.items.filter((x) => !l.includes(x)).map((x) => x.it)); if (!l.length && p.thief) { if (p.items.length) p.pages = []; p.items = []; return true; } if (!l.length && p.items.length) lines.push({ bad: true, text: `「${D.EXPEDITIONS[p.exp].name}」에 두고 온 장비가 모두 사라졌다.` }); return l.length; });
    const came = YD.purse.drift(c, sunk); if (came.length) lines.push({ text: `잃은 줄 알았던 유품이 잡화점에 떠내려왔다: ${came.map((x) => G.nameOf(x.it)).join(', ')}` });
    if (!lose) { c.bag.push(...run.kept, ...run.loot); if (run.loot.length) lines.push({ text: `얻은 장비: ${run.loot.map((it) => `${G.tagOf(it)}(${G.RARE[it.r].name})`).join(', ')}`, items: 1 }); if (run.kept.length) lines.push({ text: `챙겨 온 장비: ${run.kept.map((it) => `${G.tagOf(it)}`).join(', ')}` }); }
    if (field.length) {
      const legends = field.filter((it) => it.r === 4), rest = field.filter((it) => it.r < 4), rng = roll(c);
      if (legends.length) { if (rule.lost) legends.forEach((it) => { it.broken = true; it.log.back++; }); c.bag.push(...legends); lines.push({ bad: !!rule.lost, text: `전설 장비는 사라지지 않는다. ${legends.map((it) => `${G.tagOf(it)}`).join(', ')}${rule.lost ? ' 부서진 채' : ''} 파도에 밀려 돌아왔다.` }); }
      if (!rule.lost) { c.bag.push(...rest); if (rest.length) lines.push({ text: `장비 ${rest.length}점은 모두 마을로 돌아왔다.` }); }
      else if (rest.length) {
        const old = c.piles.find((p) => p.exp === run.expedition), exp = raid ? 'deep' : run.expedition, near = old || c.piles.find((p) => p.exp === exp);
        const add = rest.map((it) => ({ it, luck: rng.next() }));
        const pile = near || { exp, age: 0, items: [], pages: [] };
        pile.items.push(...add); pile.pages = (pile.pages || []).concat(pages); if (!near) c.piles.push(pile);
        const th = !pile.thief && TH.seize(rng, pile, (dead.slice().reverse().find((h) => h.g_kin) || {}).g_kin, dead.length), n = rest.length - (th ? 1 : 0);
        if (th) lines.push({ bad: true, thief: th.it.id, text: `${josa(TH.nameOf(th), '이', '가')} ${josa(G.tagOf(th.it), '을', '를')} 차지했다. 이 장비는 사라지지 않지만, 싸워 이겨야 되찾을 수 있다. 늦을수록 괴물이 강해진다.` });
        if (n) lines.push({ bad: true, text: `장비 ${n}점이 「${D.EXPEDITIONS[exp].name}」에 남았다. 다음 탐험에서 바로 찾으러 가면 ${Math.round((1 - rule.lost[0]) * 100)}% 확률로 남아 있다. 늦을수록 더 사라진다.` });
      }
    }
    // 마지막 기억: 죽은 이가 가장 아끼던 장비 한 점에 남는다. c.cap이 아직 그대로일 때 정한다
    WL.trip(run, dead, back, every(c)); // 전 주인의 유언을 이뤘나. 새 유언은 그 다음에 남는다
    WL.pay(c, all(c), news, (n) => U.praise(c, n));
    const last = M.leave(c, run, dead, all(c), TH.field(c)); WL.leave(run, dead, last);
    last.forEach((x) => news.push({ evo: 1, id: x.it.id, big: true, text: x.home ? `${G.tagOf(x.it)}에 ${x.e.name}의 마지막 기억과 유언이 남았다. 마을에서 새길 수 있다` : `두고 온 ${G.tagOf(x.it)}에 ${x.e.name}의 마지막 기억과 유언이 남았다. 되찾으면 새길 수 있다` }));
    YD.fore.home(c, run);
    HR.after(run, dead, back, lines); // 함께 다닌 동료와 꺼리던 장비
    TI.after(run, dead, back, every(c), news, lines); // 함께 다녀온 장비끼리의 인연
    // 사람
    if (dead.length) lines.unshift({ bad: true, text: `돌아오지 못한 용병: ${dead.map((h) => h.name).join(', ')}` });
    c.lost.push(...dead.map((h) => h.name));
    const chief = U.cap(c);
    dead.forEach((h) => U.record(c, h, 'dead', ex.name, h.g_by || '어둠'));
    c.roster = c.roster.filter((h) => !dead.includes(h));
    if (dead.includes(chief)) lines.push({ bad: true, text: `단장 ${josa(chief.name, '을', '를')} 잃었다.${c.roster.length ? ' 새 단장을 정해야 한다.' : ''}` });
    lines.push(...U.dusk(c, back));
    YD.chapter.ready(c); YD.chat.ready(c); YD.side.day(c, dead);
    if (lose) { c.wiped++; c.items = { oil: 1, bandage: 1, tea: 0 }; lines.push({ bad: true, text: '모으던 재료와 소모품, 주운 은화까지 다 잃었다.' }); }
    else {
      c.items = {}; for (const k in run.items) c.items[k] = Math.min(6, run.items[k]);
      const relics = run.relics.length * TW.relicPrice, bonus = run.end === 'retreat' ? 0 : run.nail ? P2.bonus(run.nail.i) : ex.bonus, job = c.job && D.JOBS[c.job];
      c.silver += run.silver + relics + bonus;
      lines.push({ text: `은화 +${run.silver + relics + bonus}${bonus ? ` (돌파 보수 ${bonus} 포함)` : ''}` });
      if (job && (job.count(run) || 0) >= job.n) { const pay = YD.purse.jobPay(c, c.job); c.silver += pay; c.job = null; lines.push({ text: `의뢰 「${job.name}」 완수: 은화 +${pay}` }); }
      back.forEach((h) => {
        h.st = {}; h.used = {}; h.door = false; h.virtue = null; h.hp = Math.max(1, h.hp); if (run.stats.wins) h.trips++;
        if (h.trips >= G.VETERAN && !h.vet) { h.vet = roll(c).pick(Object.keys(G.SECOND)); lines.push({ text: `${h.name}, 새 패시브 「${G.SECOND[h.vet].name}」 ${G.SECOND[h.vet].desc}` }); }
      });
      const CH = YD.chapter, first = raid ? !c.raids : !c.cleared[run.expedition]; CH.ready(c); // 처음 이겼으면 마을에서 이야기가 이어진다
      if (first && (raid ? run.end === 'win' : run.end !== 'retreat')) CH.add(c, run.expedition, back, dead);
      if (run.end !== 'retreat' && P2.home(c, run, back, dead)) lines.unshift({ text: `봉인의 못 ${c.p2} / ${P2.ORDER.length}` });
      CH.day(c, dead, run.end === 'retreat');
      if (raid && run.end === 'win') { c.raids++; c.known.raidwin = 1; }
      else if (run.end !== 'retreat') {
        c.cleared[run.expedition] = true;
        const fresh = Object.keys(D.EXPEDITIONS).filter((k) => !was.includes(k) && !T.expeditionLocked(c, k));
        if (fresh.length) lines.push({ text: `새로운 길이 열렸다: ${fresh.map((k) => `「${D.EXPEDITIONS[k].name}」`).join(', ')}` });
      }
    }
    if (run.pet && !lose && !c.pets.includes(run.pet)) c.pets.push(run.pet);
    if (!lose && run.pet) c.pet = run.pet;
    lines.push(...news);
    c.roster.forEach(G.sync);
    // 하루가 지난다
    c.trips++; c.night = c.trips + 1; YD.chat.pick(c, run, back, dead); // 큰 이야기가 없는 날의 잡담
    c.roster.forEach((h) => { const out = back.includes(h) || !!h.away; h.hp = out ? h.hp + Math.ceil(((h.maxHp - h.hp) * YD.purse.val(c, 'clinic')) / 100) : h.maxHp; h.stress = Math.max(0, h.stress - (out ? YD.purse.val(c, 'inn') : 35)); if (!h.stress) h.cracks = []; });
    c.party = c.party.filter((u) => hero(c, u));
    if (c.bag.length > BAG) { // 넘치면 못한 것부터 저절로 분해한다
      const n = c.bag.length - BAG, l = c.bag.filter((it) => it.r <= 1 && !it.x && !it.nick && !it.log.mate && !WL.open(it).length).sort((x, y) => G.worth(x) - G.worth(y)).slice(0, n);
      l.forEach((it) => scrap(c, it.id)); if (l.length) lines.push({ text: `창고가 넘쳐 ${l.length}점을 쇳조각으로 바꿨다.` });
    }
    const war = YD.war.opened(c), seen = look(c);
    if (seen) lines.push({ text: `장비 도감에 새로 ${seen}종을 적었다.` });
    if (YD.war.opened(c) > war) lines.push({ text: '도감에 전쟁의 조각이 새로 열렸다.' });
    lines.push(...U.evening(c, run, roll(c)));
    YD.purse.count(c, run, lines); lines.push(...YD.purse.day(c, roll(c))); YD.purse.post(c, roll(c));
    recruits(c); stock(c); postJobs(c);
    if (before && isOpen(c, before)) { c.fresh = before; lines.push({ text: `마을에 「${HOUSE[before][0]}」${josa(HOUSE[before][0], '이', '가').slice(HOUSE[before][0].length)} 문을 열었다.` }); }
    return lines;
  }

  // ---------- 저장 ----------
  function load(text) {
    const c = T.deserialize(text);
    if (!c || !c.g) return null;
    for (const k in Lab.LIST) c.lab[k] = KEEP.includes(k);
    if (!c.mem) { M.recall(c, every(c)); c.mem = 1; }
    c.piles.forEach((p) => { if (p.thief === undefined) TH.seize(roll(c), p, null, 0); }); // 유품을 차지한 괴물이 없던 때의 저장 // 기억이 없던 때의 저장
    if (!c.tie) { TI.recall(c.roster); c.tie = 1; } // 인연이 없던 때의 저장
    if (!c.will) { WL.recall(every(c)); c.will = 1; } // 유언이 없던 때의 저장
    c.lore = c.lore || {}; // 비전서가 없던 때의 저장
    if (c.own !== 3) { // 전용 장비가 없거나 적던 때의 저장: 남의 장비는 벗겨 창고에 두고, 무기가 품은 남의 기술은 제 기술로 바꾼다
      const rng = roll(c); every(c).forEach((it) => { const o = G.BASES[it.b], l = o && o.slot === 'w' && it.sk && !it.bind && G.spare(it.b); if (l && !l.includes(it.sk)) it.sk = rng.pick(l); });
      c.roster.concat(c.recruits || []).forEach((h) => ['w', 'a'].forEach((s) => { const it = h.gear && h.gear[s]; if (it && !it.bind && !G.wears(h.key, it)) { h.gear[s] = null; if (c.roster.includes(h)) c.bag.push(it); } }));
      c.own = 3;
    }
    U.ready(c); YD.chapter.ready(c); YD.chat.ready(c); YD.side.ready(c); c.roster.concat(c.recruits || []).forEach(G.sync); look(c);
    return c;
  }
  // 처음 하는 사람에게 다음 할 일 한 줄
  function hint(c) {
    if (U.vacant(c)) return ['hall', '새 단장 정하기'];
    if (c.roster.length < 4) return ['board', '용병 고용하기'];
    if (!c.trips && c.bag.some((it) => c.roster.some((h) => G.fits(h, it)))) return ['forge', '장비 장착하기'];
    const th = c.piles.map((p) => p.thief).find(Boolean);
    if (th) return ['gate', `빼앗긴 ${th.it.nick ? `「${th.it.nick}」` : G.nameOf(th.it)} 되찾기`];
    if (c.piles.length) return ['gate', `「${D.EXPEDITIONS[c.piles[0].exp].name}」 유품 찾기`];
    const idle = c.bag.find((it) => !it.broken && WL.open(it).length && c.roster.some((h) => G.fits(h, it)));
    if (idle) return ['forge', `${WL.open(idle)[0].name}의 유언이 남은 장비 장착하기`];
    if (isOpen(c, 'yard') && all(c).some((it) => G.ready(it, c.lore).length)) return ['yard', '깨울 수 있는 장비가 있다'];
    if (P2.open(c)) return ['gate', `「${D.EXPEDITIONS[P2.place(c)].name}」에 봉인의 못 박기`];
    if (canRaid(c)) return ['gate', '레이드 도전하기'];
    if (c.fresh) return [c.fresh, `새로 열린 ${HOUSE[c.fresh][0]}`];
    return null;
  }

  const enshrine = (c, id) => LG.place(c, id, YD.camp), unshrine = (c, id) => LG.take(c, id, YD.camp);
  YD.camp = { restock: stock, chance, pack, packMax, tend, queue, sick, trade, better, liking, rise, revive, fuels, enshrine, unshrine, every, guildOf, found, tutGoods, tutHook, tutSkip, DEX, AWAKE, look, tally, prizes, claim, master, upMax, MODES, GROW, OPEN, WORK, HOUSE, BAG, TRACE, COST, CHANCE, BAD, isOpen, nextOpen, create, need, has, lack, all, item, hero, holder, craft, legend, upgrade, awaken, reroll, fix, yieldOf, scrap, scrapAll, equip, unequip, auto, nameWhy, rename, deal, buy, dismiss, graduate, growHall, canRaid, departBlocked, lostRate, depart, comeHome, load, hint, reach };
})(typeof window !== 'undefined' ? window : globalThis);
