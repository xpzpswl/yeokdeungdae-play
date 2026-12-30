// 마을(캠페인): 영웅 명단, 시설, 밤, 탐험 출발과 귀환. DOM을 모릅니다.
// 캠페인 상태는 순수 데이터라 JSON으로 그대로 저장됩니다.
(function (root) {
  const YD = (root.YD = root.YD || {});
  const D = YD.data, T = D.TOWN, Run = YD.run, Lab = YD.lab, E = YD.explore;
  const { makeRng, clamp, josa } = YD.util;

  // 저장해도 이어지는 난수: 뽑을 때마다 rolls가 늘어난다
  const roll = (c) => makeRng((c.seed + Math.imul(++c.rolls, 0x9e3779b1)) >>> 0);

  // opt: { mode, long } 난이도와 긴 이야기 (journey.js)
  function newCampaign(seed, opt) {
    const c = { v: 4, seed, rolls: 0, night: 1, silver: T.startSilver, items: Object.assign({}, D.RULES.startItems),
      roster: D.PARTY.map((key) => Run.makeHero(key, { uid: 'h_' + key })), recruits: [], party: [], built: {}, cleared: {},
      lost: [], over: null, nextId: 1, did: {}, jobs: [], job: null, tale: null, told: [], open: [] };
    if (Lab.setup(opt)) c.j = Lab.setup(opt);
    Lab.ready(c);
    const rng = roll(c);
    c.roster.forEach((h) => Run.giveMind(rng, h));
    c.party = c.roster.map((h) => h.uid);
    refreshRecruits(c);
    postJobs(c);
    return c;
  }
  const nights = Lab.nights;
  const hero = (c, uid) => c.roster.find((h) => h.uid === uid);
  const fullHp = (h) => D.HEROES[h.key].hp + h.mail * T.mailHp;

  // 스트레스가 0이 되면 붕괴에서 벗어난다
  function relax(h, n) {
    h.stress = Math.max(0, h.stress - n);
    if (h.stress === 0) h.cracks = [];
  }

  function refreshRecruits(c, extra) {
    const rng = roll(c);
    const n = (extra || 0) + Math.max(T.recruits + (c.built.board ? 1 : 0) + (Lab.lv(c, 'board') >= 2 ? 1 : 0), T.partySize - c.roster.length);
    const used = new Set(c.roster.map((h) => h.name).concat(c.lost));
    const names = T.names.filter((x) => !used.has(x));
    const classes = Object.keys(D.RANK).filter((k) => Lab.comes(c, k));
    // 넷이 안 되면 전열·공격·치유가 하나씩은 오고, 나머지는 아무나 온다. 한 번에 같은 직업이 겹치지 않는다
    const has = (keys) => c.roster.some((h) => keys.includes(h.key));
    const missing = c.roster.length < T.partySize ? [['gate', 'knight', 'brawler', 'h_hound'], ['sew', 'priest'], ['hook', 'rogue', 'archer'], ['lamp', 'tuner', 'archer', 'h_mask']].map((g) => g.filter((k) => Lab.comes(c, k))).filter((g) => !has(g)).map((g) => rng.pick(g)) : [];
    let deck = [];
    c.recruits = [];
    for (let i = 0; i < n; i++) {
      if (!deck.length) deck = classes.filter((k) => !c.recruits.some((r) => r.key === k) && !missing.includes(k));
      const key = missing.length ? missing.shift() : deck.splice(rng.int(0, deck.length - 1), 1)[0];
      const name = names.length ? names.splice(Math.floor(rng.next() * names.length), 1)[0] : `이름 없는 이 ${c.nextId}`;
      const h = Run.rollHero(rng, key, { uid: 'h' + c.nextId++, name });
      Lab.born(c, h, rng);
      if (c.built.board) h.weapon = 1;
      if (Lab.lv(c, 'board') >= 3) {
        h.mail = 1; h.maxHp += T.mailHp; h.hp += T.mailHp;
        h.known.push(rng.pick(D.HEROES[key].pool.filter((k) => !h.known.includes(k))));
      }
      c.recruits.push(h);
    }
  }

  // --- 비용. 살 수 없으면 이유를 돌려준다 ---
  const cost = {
    rest: (c) => (Lab.lv(c, 'inn') >= 2 ? 9 : T.cost.rest),
    heal: (c) => (c.built.clinic ? Math.ceil(T.cost.heal / 2) : T.cost.heal),
    crack: (c) => (c.built.clinic ? Math.ceil(T.cost.crack / 2) : T.cost.crack),
    cure: (c) => (c.built.clinic ? Math.ceil(T.cost.cure / 2) : T.cost.cure),
    weapon: (c, h) => gearCost(c, h.weapon),
    mail: (c, h) => gearCost(c, h.mail),
    train: (c, h, id) => Math.ceil(Lab.DRILL[(h.train || {})[id] || 0] * (Lab.lv(c, 'yard') >= 2 ? 0.75 : 1)),
    wagon: (c, id) => (c.wagon.find((w) => w.id === id) || {}).price,
    hire: (c) => (c.roster.length < T.partySize ? 0 : T.cost.hire), // 넷이 안 되면 무료: 막다른 길 방지
    item: (c, id) => (c.built.shop ? Math.max(Math.ceil(T.cost.items[id] / 2), T.cost.items[id] - 4) : T.cost.items[id]),
    build: (c, id) => (Lab.nextUp(c, id) || [0])[0],
    learn: (c) => (c.built.yard ? Math.ceil(T.learn / 2) : T.learn),
    trait: (c) => (c.built.clinic ? Math.ceil(T.retrait / 2) : T.retrait),
    drink: (c) => (c.built.tavern ? Math.ceil(T.drink / 2) : T.drink),
    feast: (c) => (c.built.tavern ? Math.ceil(T.feast / 2) : T.feast),
    bet: (c, n) => +n,
  };
  for (const act in Lab.DEALS) cost[act] = (c, arg) => Lab.DEALS[act].price(c, arg);
  const gearCost = (c, n) => (T.cost.gear[n] === undefined ? undefined : Math.ceil(T.cost.gear[n] * (Lab.lv(c, 'forge') >= 2 ? 0.75 : 1)));
  const gearMax = (c) => 2 + (Lab.lv(c, 'forge') >= 1 ? 1 : 0) + (Lab.lv(c, 'forge') >= 3 ? 1 : 0);
  const itemMax = E.itemMax;
  const rosterMax = (c) => (c.g && YD.guild ? YD.guild.seats(c) : Lab.lv(c, 'board') >= 2 ? 12 : T.rosterMax);
  const betMax = (c) => (Lab.lv(c, 'tavern') >= 2 ? 5 : T.betMax);
  const feastAmount = (c) => (Lab.lv(c, 'tavern') >= 3 ? 32 : 18);
  const jobPay = (c, id) => Math.round(D.JOBS[id].pay * (Lab.lv(c, 'tavern') >= 2 ? 1.25 : 1));
  const restAmount = (c) => (c.built.inn ? 85 : 50);

  function blocked(c, act, arg) {
    if (c.over) return '끝난 이야기다';
    const h = hero(c, arg);
    let price, why = '';
    if (['rest', 'heal', 'crack', 'cure', 'weapon', 'mail', 'trait', 'drink'].includes(act)) {
      if (!h) return '그런 동료는 없다';
      if (act === 'rest' && h.stress < 1) why = '지치지 않았다';
      if (act === 'heal' && h.hp >= h.maxHp) why = '다치지 않았다';
      if (act === 'crack' && !h.cracks.length) why = '무너지지 않았다';
      if (act === 'cure' && !h.ill) why = '앓는 병이 없다';
      if ((act === 'weapon' || act === 'mail') && h[act] >= gearMax(c)) why = h[act] >= T.cost.gear.length ? '더 벼릴 수 없다' : '대장간을 넓혀야 한다';
      if (act === 'trait' && !h.trait) why = '고칠 버릇이 없다';
      if (act === 'drink') why = h.stress < 1 ? '지치지 않았다' : (c.did.drink || []).includes(h.uid) ? '오늘은 이미 마셨다' : '';
      why = why || Lab.refuse(c, h, act);
      price = why ? 0 : cost[act](c, h);
    } else if (act === 'hire') {
      if (!c.recruits.some((r) => r.uid === arg)) return '이미 떠나고 없다';
      if (c.roster.length >= rosterMax(c)) why = `명단이 가득 찼다 (${rosterMax(c)}명)`;
      price = cost.hire(c);
    } else if (act === 'item') {
      if (!D.ITEMS[arg]) return '팔지 않는다';
      why = E.buyBlocked(c, arg);
      price = cost.item(c, arg);
    } else if (act === 'learn') { // arg: 'uid:기술'
      const [id, skill] = String(arg).split(':'), o = hero(c, id);
      if (!o || !D.HEROES[o.key].pool.includes(skill)) return '배울 수 없는 기술이다';
      if (o.known.includes(skill)) why = '이미 안다';
      price = cost.learn(c);
    } else if (act === 'feast') {
      if (c.did.feast) why = '잔치는 이미 벌였다';
      else if (!c.roster.some((o) => o.stress >= 1)) why = '지친 동료가 없다';
      price = cost.feast(c);
    } else if (act === 'bet') {
      if (![10, 25].includes(+arg)) return '그런 판은 없다';
      if ((c.did.bet || 0) >= betMax(c)) why = `하룻밤에 ${betMax(c)}판까지다`;
      price = +arg;
    } else if (act === 'build') {
      if (!T.buildings[arg]) return '넓힐 수 없다';
      why = Lab.lacking(c, arg);
      price = cost.build(c, arg);
    } else if (act === 'train') { // arg: 'uid:기술'
      const [id, skill] = String(arg).split(':'), o = hero(c, id), n = o && ((o.train || {})[skill] || 0);
      if (!Lab.on(c, 'train') || !o || !o.known.includes(skill)) return '아는 기술만 갈고닦을 수 있다';
      if (!Lab.drillable(D.SKILLS[skill])) return '더 다듬을 데가 없는 기술이다';
      if (n >= Lab.drillMax(c)) return n >= Lab.DRILL.length ? '더 갈고닦을 수 없다' : '허수아비 마당을 2단계로 넓혀야 한다';
      price = cost.train(c, o, skill);
    } else if (act === 'wagon') {
      if (!c.wagon.some((w) => w.id === arg)) return '이미 팔렸다';
      price = cost.wagon(c, arg);
    } else if (Lab.DEALS[act]) {
      why = Lab.DEALS[act].why(c, arg);
      price = Lab.DEALS[act].price(c, arg);
    } else return '모르는 일이다';
    return why || (c.silver < price ? '은화가 모자라다' : '');
  }

  // 마을에서 하는 모든 거래의 입구
  function buy(c, act, arg) {
    const why = blocked(c, act, arg);
    if (why) return { ok: false, text: why };
    if (Lab.DEALS[act]) { c.silver -= Lab.DEALS[act].price(c, arg); return { ok: true, text: Lab.DEALS[act].act(c, arg, roll(c)) }; }
    const h = hero(c, arg);
    if (act === 'train') { const [id, skill] = arg.split(':'); c.silver -= cost.train(c, hero(c, id), skill); }
    else c.silver -= cost[act](c, ['item', 'build', 'bet', 'wagon'].includes(act) ? arg : h);
    let text = '';
    if (act === 'rest') { relax(h, Math.round(restAmount(c) * Lab.fond(c, h, 'rest'))); text = `${josa(h.name, '이', '가')} 푹 잤다.`; }
    if (act === 'heal') { h.hp = h.maxHp; text = `${h.name}의 상처가 아물었다.`; }
    if (act === 'crack') { h.cracks = []; h.stress = Math.min(h.stress, 60); text = `${josa(h.name, '이', '가')} 제정신을 되찾았다.`; }
    if (act === 'cure') { text = `${h.name}의 ${josa(Lab.ILLS[h.ill].name, '이', '가')} 나았다.${Lab.admit(c, h)}`; h.ill = null; }
    if (act === 'train') { const [id, skill] = arg.split(':'), o = hero(c, id); o.train = o.train || {}; o.train[skill] = (o.train[skill] || 0) + 1; text = `${o.name}: 「${D.SKILLS[skill].name}」 훈련 ${o.train[skill]}단계.`; }
    if (act === 'wagon') { c.wagon = c.wagon.filter((w) => w.id !== arg); c.trinkets.push(arg); text = `${josa(Lab.TRINKETS[arg].name, '을', '를')} 샀다. 대장간에서 찰 수 있다.`; }
    if (act === 'weapon') { h.weapon++; text = `${h.name}의 무기를 벼렸다.`; }
    if (act === 'mail') { h.mail++; h.maxHp += T.mailHp; h.hp += T.mailHp; text = `${h.name}의 갑주를 덧댔다.`; }
    if (act === 'hire') {
      const i = c.recruits.findIndex((r) => r.uid === arg);
      const r = c.recruits.splice(i, 1)[0];
      c.roster.push(r);
      if (c.party.length < T.partySize) toggleParty(c, r.uid);
      text = `${josa(r.name, '이', '가')} 명단에 이름을 올렸다.`;
    }
    if (act === 'item') { c.items[arg]++; text = `${josa(D.ITEMS[arg].name, '을', '를')} 샀다.`; }
    if (act === 'trait') { const old = h.trait, left = Object.keys(D.TRAITS).filter((k) => k !== old); h.trait = roll(c).pick(left); text = `${h.name}: 「${D.TRAITS[old].name}」 대신 「${D.TRAITS[h.trait].name}」 버릇이 들었다. ${D.TRAITS[h.trait].desc}`; }
    if (act === 'learn') { const [id, skill] = arg.split(':'), o = hero(c, id); o.known.push(skill); text = `${josa(o.name, '이', '가')} ${josa(`「${D.SKILLS[skill].name}`, '」을', '」를')} 배웠다.`; }
    if (act === 'drink') {
      (c.did.drink = c.did.drink || []).push(h.uid);
      const rng = roll(c), n = rng.next(), up = Lab.fond(c, h, 'drink'), k = (v) => Math.round(v * up);
      if (n < 0.2 && Lab.on(c, 'w_ease')) { relax(h, k(28)); text = `${josa(h.name, '이', '가')} 한잔 비웠다. 스트레스 −${k(28)}. 그런데 ${Lab.hangover(c, h, rng)}.`; }
      else if (n < 0.2) { relax(h, 10); h.hp = Math.max(1, h.hp - 4); text = `${josa(h.name, '이', '가')} 싸움에 휘말렸다. 스트레스 −10, 체력 −4`; }
      else if (n > 0.8) { relax(h, k(45)); text = `${josa(h.name, '이', '가')} 밤새 노래했다. 스트레스 −${k(45)}`; }
      else { relax(h, k(28)); text = `${josa(h.name, '이', '가')} 한잔 비웠다. 스트레스 −${k(28)}`; }
    }
    if (act === 'feast') { c.did.feast = true; c.roster.forEach((o) => relax(o, feastAmount(c))); text = `모두 배불리 먹었다. 전원 스트레스 −${feastAmount(c)}`; }
    if (act === 'bet') {
      c.did.bet = (c.did.bet || 0) + 1;
      const a = roll(c), mine = a.int(1, 6) + a.int(1, 6), his = a.int(1, 6) + a.int(1, 6), win = mine > his;
      if (win) c.silver += arg * 2; else if (mine === his) c.silver += +arg;
      text = `내 주사위 ${mine}, 주인장 ${his}. ${win ? `은화 ${arg}을 땄다!` : mine === his ? '비겼다. 판돈을 돌려받았다.' : `은화 ${arg}을 잃었다.`}`;
    }
    if (act === 'build') { const up = Lab.nextUp(c, arg)[4]; Lab.raise(c, arg); text = `${josa(T.buildings[arg].name, '을', '를')} ${Lab.lv(c, arg)}단계로 넓혔다. ${up}`; }
    return { ok: true, text };
  }

  // 들고 갈 기술 넣고 빼기: 언제나 넷까지
  function toggleSkill(c, uid, id) {
    const h = hero(c, uid);
    if (!h || !h.known.includes(id)) return '아직 배우지 않았다';
    if (h.skills.includes(id)) {
      if (!h.skills.some((k) => k !== id && YD.battle.attacks(D.SKILLS[k]))) return '공격 기술 하나는 있어야 한다';
      h.skills = h.skills.filter((k) => k !== id);
    } else if (h.skills.length >= 4) return '넷까지만 들 수 있다. 먼저 하나를 내려놓자';
    else h.skills = D.HEROES[h.key].pool.filter((k) => k === id || h.skills.includes(k));
    return '';
  }

  // --- 의뢰: 밤마다 새로 붙고, 하나를 맡을 수 있다 ---
  function postJobs(c) {
    const rng = roll(c), ids = Object.keys(D.JOBS).filter((k) => k !== c.job);
    c.jobs = [];
    for (let i = 0; i < (c.built.tavern ? 3 : 2); i++) c.jobs.push(ids.splice(rng.int(0, ids.length - 1), 1)[0]);
  }
  function takeJob(c, id) {
    if (c.job === id) { c.job = null; return true; }
    if (!c.jobs.includes(id)) return false;
    c.job = id;
    return true;
  }
  // --- 밤에 생기는 일 ---
  function rollTale(c) {
    const rng = roll(c);
    if (c.roster.length < T.partySize || !rng.chance(T.taleChance)) return;
    const all = Object.keys(D.NIGHTS);
    let left = all.filter((k) => !c.told.includes(k));
    if (!left.length) { c.told = []; left = all; }
    c.tale = rng.pick(left);
    c.told.push(c.tale);
  }
  function taleBlocked(c, ch) {
    if (ch.need && !(c.items[ch.need] > 0)) return `${D.ITEMS[ch.need].name} 필요`;
    if (ch.role && !c.roster.some((h) => h.key === ch.role)) return `${D.HEROES[ch.role].role} 필요`;
    return ch.fx.silver < 0 && c.silver < -ch.fx.silver ? '은화가 모자라다' : '';
  }
  function answerTale(c, i) {
    const t = D.NIGHTS[c.tale], ch = t && t.choices[i];
    if (!ch || taleBlocked(c, ch)) return null;
    const rng = roll(c), good = ch.chance === undefined || rng.chance(ch.chance), fx = (good ? ch.fx : ch.bad) || {}, notes = [];
    const sign = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
    const strain = (h, n) => { if (n < 0) relax(h, -n); else h.stress = clamp(h.stress + n, 0, h.cracks.length ? 199 : Math.max(99, h.stress)); };
    let who = ch.role ? c.roster.find((h) => h.key === ch.role) : null;
    if (fx.silver) { c.silver = Math.max(0, c.silver + fx.silver); notes.push(`은화 ${sign(fx.silver)}`); }
    if (fx.item) for (const k in fx.item) { c.items[k] = clamp(c.items[k] + fx.item[k], 0, Math.max(itemMax(c, k), c.items[k])); notes.push(`${D.ITEMS[k].name} ${sign(fx.item[k])}`); }
    if (fx.stressAll) { c.roster.forEach((h) => strain(h, fx.stressAll)); notes.push(`모든 동료 스트레스 ${sign(fx.stressAll)}`); }
    const one = fx.one || fx.who;
    if (one) {
      who = (fx.who && who) || rng.pick(c.roster);
      if (one.hp) { who.hp = clamp(who.hp + one.hp, 1, who.maxHp); notes.push(`${who.name} 체력 ${sign(one.hp)}`); }
      if (one.stress) { strain(who, one.stress); notes.push(`${who.name} 스트레스 ${sign(one.stress)}`); }
    }
    if (fx.hire) { refreshRecruits(c, fx.hire); notes.push('부두에 새 떠돌이들이 왔다'); }
    c.tale = null;
    return { title: t.title, text: Run.named(good ? ch.result : ch.badResult, who), notes };
  }

  // --- 파티 편성: party[0]이 1열 ---
  function toggleParty(c, uid) {
    const i = c.party.indexOf(uid);
    if (i >= 0) { c.party.splice(i, 1); return true; }
    if ((hero(c, uid) || {}).away) return false; // 파견을 나갔다
    if (!hero(c, uid) || Lab.away(c, hero(c, uid)) || c.party.length >= T.partySize) return false;
    const order = (id) => D.RANK[hero(c, id).key]; // 역할에 맞는 자리에 끼워 넣는다
    let at = c.party.findIndex((o) => order(o) > order(uid));
    if (at < 0) at = c.party.length;
    c.party.splice(at, 0, uid);
    return true;
  }
  function swapParty(c, i) {
    if (i < 0 || i + 1 >= c.party.length) return false;
    [c.party[i], c.party[i + 1]] = [c.party[i + 1], c.party[i]];
    return true;
  }

  // --- 탐험 ---
  function expeditionLocked(c, id) {
    const need = [].concat(D.EXPEDITIONS[id].need || []); // 여럿이면 하나만 돌파해도 열린다
    if (!need.length || need.some((k) => c.cleared[k]) || (c.open || []).includes(id)) return '';
    return `${need.map((k) => `「${D.EXPEDITIONS[k].name}」`).join(' 또는 ')} 돌파 필요`;
  }
  function departBlocked(c, id, depth) {
    if (c.over) return '끝난 이야기다';
    if (!D.EXPEDITIONS[id]) return '갈 곳을 먼저 골라야 한다';
    if (id === 'well' && !wellOpen(c)) return '탐험지를 하나 돌파하면 열린다';
    if (expeditionLocked(c, id)) return expeditionLocked(c, id);
    if (Lab.gateWhy(c, id, depth)) return Lab.gateWhy(c, id, depth);
    if (c.party.length < T.partySize) return `${T.partySize}명을 채워야 한다 (현재 ${c.party.length}명)`;
    return '';
  }
  const wellOpen = (c) => Lab.on(c, 'well') && Object.keys(c.cleared).length > 0;
  function depart(c, id, mission, depth) {
    if (departBlocked(c, id, depth)) return null;
    const run = Run.newRun(roll(c).int(1, 1e9), { party: c.party.map((uid) => hero(c, uid)), items: Object.assign({}, c.items), expedition: id });
    if (E.missions(c, id).includes(mission)) run.mission = mission;
    if (Lab.hasDepth(c, id)) run.jDepth = depth || 0;
    Lab.pack(c, run);
    return run;
  }

  // 탐험 결과를 마을에 반영하고 하룻밤을 보낸다. 보고서 문장들을 돌려준다.
  function comeHome(c, run) {
    if (run.phase !== 'end' || run.settled) return [];
    const lines = homecoming(c, run);
    return lines.concat(Lab.award(c, run).map((k) => ({ text: `업적 「${Lab.DEEDS[k].name}」: ${Lab.DEEDS[k].desc}. ${Lab.giftText(Lab.DEEDS[k])}` })));
  }
  function homecoming(c, run) {
    run.settled = true;
    const ex = D.EXPEDITIONS[run.expedition];
    const lines = [];
    const dead = run.end === 'lose' ? run.fallen.concat(run.party) : run.fallen;
    const back = run.end === 'lose' ? [] : run.party.slice();
    if (dead.length) lines.push({ bad: true, text: `돌아오지 못한 동료: ${dead.map((h) => h.name).join(', ')}` });
    c.lost.push(...dead.map((h) => h.name));
    c.roster = c.roster.filter((h) => !dead.includes(h));
    const was = Object.keys(D.EXPEDITIONS).filter((k) => !expeditionLocked(c, k));
    if (run.end === 'lose') {
      c.items = { oil: 0, bandage: 0, tea: 0 };
      lines.push({ bad: true, text: '들고 간 소모품과 모은 은화도 함께 잃었다.' });
    } else {
      c.items = {};
      for (const k in run.items) c.items[k] = Math.min(itemMax(c, k), run.items[k]);
      const relics = Math.round(run.relics.length * T.relicPrice * (run.well ? 0.5 : 1));
      const bonus = run.end === 'retreat' ? 0 : Math.round(ex.bonus * (Lab.lv(c, 'gate') >= 3 ? 1.25 : 1) * E.rate(run));
      const job = !run.well && c.job && D.JOBS[c.job];
      if (job && (job.count(run) || 0) >= job.n) { const pay = jobPay(c, c.job); c.silver += pay; c.job = null; lines.push({ text: `의뢰 「${job.name}」 완수: 은화 +${pay}` }); }
      else if (job) lines.push({ text: `의뢰 「${job.name}」은 아직 못 끝냈다. 다음 탐험에서 다시 할 수 있다.` });
      const omen = Lab.pay(run, run.silver + relics + bonus), sum = run.silver + relics + bonus + omen;
      c.silver += sum;
      lines.push({ text: `은화 +${sum} (주운 은화 ${run.silver}, 유물 판매 ${relics}${run.well ? '' : `, 돌파 보수 ${bonus}`}${omen ? `, ${Lab.OMENS[run.omen].name} ${omen > 0 ? '+' : '−'}${Math.abs(omen)}` : ''})` });
      const strained = [];
      back.forEach((h) => {
        const before = h.stress;
        h.st = {}; h.used = {}; h.door = false; h.virtue = null; h.hp = Math.max(1, h.hp); if (run.stats.wins) h.trips++; // 싸우지 않고 돌아온 것은 치지 않는다
        if (run.end === 'retreat') h.stress = clamp(h.stress + 12, 0, h.cracks.length ? 199 : Math.max(99, h.stress));
        if (h.stress > before) strained.push(`${h.name} +${Math.round(h.stress - before)}`);
      });
      if (run.well) ; // 우물은 돌파가 없다
      else if (run.end !== 'retreat') {
        c.cleared[run.expedition] = true;
        const fresh = Object.keys(D.EXPEDITIONS).filter((k) => !was.includes(k) && !expeditionLocked(c, k));
        if (fresh.length) lines.push({ text: `새로운 길이 열렸다: ${fresh.map((k) => `「${D.EXPEDITIONS[k].name}」`).join(', ')}` });
      } else lines.push({ text: `중간에 돌아섰다.${strained.length ? ` 스트레스: ${strained.join(', ')}` : ''}` });
    }
    lines.push(...Lab.settle(c, run, back, dead, roll(c)));
    c.party = c.party.filter((uid) => hero(c, uid));
    if (run.end === 'win') { c.over = 'win'; return lines; }
    return lines.concat(passNight(c, back.map((h) => h.uid)));
  }

  // away: 방금 돌아온 사람들. 마을에 남아 있던 사람은 더 많이 회복한다.
  function passNight(c, away) {
    if (c.over) return [];
    away = away || [];
    c.roster.forEach((h) => {
      const out = away.includes(h.uid);
      h.hp = out && Lab.lv(c, 'clinic') < 2 ? h.hp + Math.ceil((h.maxHp - h.hp) / 2) : h.maxHp;
      relax(h, (out ? 5 : 30) + (Lab.lv(c, 'inn') >= 3 ? 10 : 0));
    });
    c.night++;
    if (c.night > nights(c)) { c.over = 'lose'; return [{ bad: true, text: '마지막 밤이 지났다.' }]; }
    refreshRecruits(c);
    c.did = {};
    postJobs(c);
    Lab.rollOmen(c, roll(c));
    const news = Lab.dawn(c, away, roll(c));
    rollTale(c);
    if (!c.roster.length) return [{ text: `밤이 지났다. 남은 밤 ${nights(c) - c.night + 1}.` }];
    return [{ text: `밤이 지났다. 남은 밤 ${nights(c) - c.night + 1}. 돌아온 동료는 ${Lab.lv(c, 'clinic') >= 2 ? '체력을 다 채웠고' : '잃은 체력을 절반 채웠고'}, 마을에 남은 동료는 체력을 다 채우고 스트레스도 ${Lab.lv(c, 'inn') >= 3 ? 40 : 30}만큼 풀었다.` }].concat(news);
  }

  // --- 저장 ---
  // run을 함께 넘기면 탐험 도중 상태까지 저장한다. 영웅은 명단에 있으므로 uid만 적는다.
  const serialize = (c, run) => JSON.stringify(run && !run.settled ? Object.assign({}, c, { run: packRun(run) }) : c);
  const uids = (list) => list.map((h) => h.uid);
  function packRun(run) {
    const b = run.battle;
    return Object.assign({}, run, { rng: run.rng.state(), party: uids(run.party), fallen: uids(run.fallen),
      battle: b && Object.assign({}, b, { run: null, enc: null, heroes: null, ev: [] }) });
  }
  // 저장에서 꺼낸 c.run을 다시 움직이는 탐험으로 만든다. 없거나 깨졌으면 null.
  function resumeRun(c) {
    const p = c.run;
    delete c.run;
    if (!p) return null;
    try {
      const run = Object.assign({}, p, { rng: makeRng(p.rng), party: p.party.map((id) => hero(c, id)), fallen: p.fallen.map((id) => hero(c, id)) });
      if (run.party.concat(run.fallen).some((h) => !h) || !D.EXPEDITIONS[run.expedition] || !run.map) return null;
      if (run.battle) {
        Object.assign(run.battle, { run, enc: D.ENCOUNTERS[run.battle.id], heroes: run.party });
        if (!run.battle.enc) return null;
      }
      return E.wake(run);
    } catch (e) { return null; }
  }
  // 옛 전투 규칙의 저장을 새 능력치로 옮긴다
  function upgradeSave(c) {
    const fix = (o) => {
      const h = Run.makeHero(o.key, { uid: o.uid, name: o.name, weapon: o.weapon, mail: o.mail, trips: o.trips, stress: o.stress });
      h.maxHp = fullHp(h);
      h.hp = clamp(o.hp, 1, h.maxHp);
      return h;
    };
    c.roster = c.roster.map(fix);
    c.recruits = c.recruits.map(fix);
    c.v = 2;
  }
  function deserialize(text) {
    try {
      const c = JSON.parse(text.split('최초의 소금 대검').join('최초의 브로드 소드')); // 첫 장의 검은 이름이 바뀌었다
      if (c && c.v === 1) upgradeSave(c);
      if (c && c.v === 2) { // 양수장이 생기기 전의 저장: 이미 열린 심부를 다시 잠그지 않는다
        if (c.cleared && c.cleared.archive) c.cleared.pump = true;
        c.v = 3;
      }
      if (c && c.v === 3) { // 직업·성격·의뢰가 생기기 전의 저장
        Object.assign(c, { did: {}, jobs: [], job: null, tale: null, told: [], open: c.cleared.pump ? ['deep'] : [], v: 4 });
        const rng = roll(c);
        c.roster.concat(c.recruits).forEach((h) => { h.skills = D.HEROES[h.key].skills.slice(); h.known = h.skills.slice(); Run.giveMind(rng, h); });
        postJobs(c);
      }
      return c && c.v === 4 && Array.isArray(c.roster) && c.items && c.night ? Lab.ready(c) : null;
    } catch (e) { return null; }
  }

  YD.town = { newCampaign, nights, hero, fullHp, cost, blocked, buy, itemMax, rosterMax, betMax, feastAmount, jobPay, gearMax, restAmount, toggleParty, swapParty, toggleSkill, takeJob, taleBlocked, answerTale, expeditionLocked, wellOpen, departBlocked, depart, comeHome, passNight, resumeRun, serialize, deserialize };
})(typeof window !== 'undefined' ? window : globalThis);
