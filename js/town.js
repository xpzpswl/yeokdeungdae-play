// 마을(캠페인): 영웅 명단, 시설, 밤, 탐험 출발과 귀환. DOM을 모릅니다.
// 캠페인 상태는 순수 데이터라 JSON으로 그대로 저장됩니다.
(function (root) {
  const YD = (root.YD = root.YD || {});
  const D = YD.data, T = D.TOWN, Run = YD.run;
  const { makeRng, clamp, josa } = YD.util;

  // 저장해도 이어지는 난수: 뽑을 때마다 rolls가 늘어난다
  const roll = (c) => makeRng((c.seed + Math.imul(++c.rolls, 0x9e3779b1)) >>> 0);

  function newCampaign(seed) {
    const c = { v: 2, seed, rolls: 0, night: 1, silver: T.startSilver, items: Object.assign({}, D.RULES.startItems),
      roster: D.PARTY.map((key) => Run.makeHero(key, { uid: 'h_' + key })), recruits: [], party: [], built: {}, cleared: {},
      lost: [], over: null, nextId: 1 };
    c.party = c.roster.map((h) => h.uid);
    refreshRecruits(c);
    return c;
  }
  const hero = (c, uid) => c.roster.find((h) => h.uid === uid);
  const fullHp = (h) => D.HEROES[h.key].hp + h.mail * T.mailHp;

  // 스트레스가 0이 되면 붕괴에서 벗어난다
  function relax(h, n) {
    h.stress = Math.max(0, h.stress - n);
    if (h.stress === 0) h.cracks = [];
  }

  function refreshRecruits(c) {
    const rng = roll(c);
    const n = Math.max(T.recruits + (c.built.board ? 1 : 0), T.partySize - c.roster.length);
    const used = new Set(c.roster.map((h) => h.name).concat(c.lost));
    const names = T.names.filter((x) => !used.has(x));
    const missing = D.PARTY.filter((k) => !c.roster.some((h) => h.key === k)); // 없는 역할부터 온다
    c.recruits = [];
    for (let i = 0; i < n; i++) {
      const key = missing.length ? missing.shift() : rng.pick(D.PARTY);
      const name = names.length ? names.splice(Math.floor(rng.next() * names.length), 1)[0] : `이름 없는 이 ${c.nextId}`;
      const h = Run.makeHero(key, { uid: 'h' + c.nextId++, name });
      if (c.built.board) h.weapon = 1;
      c.recruits.push(h);
    }
  }

  // --- 비용. 살 수 없으면 이유를 돌려준다 ---
  const cost = {
    rest: () => T.cost.rest,
    heal: (c) => (c.built.clinic ? Math.ceil(T.cost.heal / 2) : T.cost.heal),
    crack: (c) => (c.built.clinic ? Math.ceil(T.cost.crack / 2) : T.cost.crack),
    weapon: (c, h) => T.cost.gear[h.weapon],
    mail: (c, h) => T.cost.gear[h.mail],
    hire: (c) => (c.roster.length < T.partySize ? 0 : T.cost.hire), // 넷이 안 되면 무료: 막다른 길 방지
    item: (c, id) => T.cost.items[id] - (c.built.shop ? 4 : 0),
    build: (c, id) => T.buildings[id].cost,
  };
  const gearMax = (c) => (c.built.forge ? 3 : 2);
  const restAmount = (c) => (c.built.inn ? 85 : 50);

  function blocked(c, act, arg) {
    if (c.over) return '끝난 이야기다';
    const h = hero(c, arg);
    let price, why = '';
    if (['rest', 'heal', 'crack', 'weapon', 'mail'].includes(act)) {
      if (!h) return '그런 동료는 없다';
      if (act === 'rest' && h.stress < 1) why = '지치지 않았다';
      if (act === 'heal' && h.hp >= h.maxHp) why = '다치지 않았다';
      if (act === 'crack' && !h.cracks.length) why = '무너지지 않았다';
      if ((act === 'weapon' || act === 'mail') && h[act] >= gearMax(c)) why = h[act] >= 3 ? '더 벼릴 수 없다' : '숫돌집을 넓혀야 한다';
      price = why ? 0 : cost[act](c, h);
    } else if (act === 'hire') {
      if (!c.recruits.some((r) => r.uid === arg)) return '이미 떠나고 없다';
      if (c.roster.length >= T.rosterMax) why = `명단이 가득 찼다 (${T.rosterMax}명)`;
      price = cost.hire(c);
    } else if (act === 'item') {
      if (!D.ITEMS[arg]) return '팔지 않는다';
      if (c.items[arg] >= T.itemMax) why = `${T.itemMax}개까지만 들 수 있다`;
      price = cost.item(c, arg);
    } else if (act === 'build') {
      if (!T.buildings[arg] || !T.buildings[arg].cost) return '넓힐 수 없다';
      if (c.built[arg]) why = '이미 넓혔다';
      price = cost.build(c, arg);
    } else return '모르는 일이다';
    return why || (c.silver < price ? '은화가 모자라다' : '');
  }

  // 마을에서 하는 모든 거래의 입구
  function buy(c, act, arg) {
    const why = blocked(c, act, arg);
    if (why) return { ok: false, text: why };
    const h = hero(c, arg);
    c.silver -= cost[act](c, act === 'item' || act === 'build' ? arg : h);
    let text = '';
    if (act === 'rest') { relax(h, restAmount(c)); text = `${josa(h.name, '이', '가')} 푹 잤다.`; }
    if (act === 'heal') { h.hp = h.maxHp; text = `${h.name}의 상처가 아물었다.`; }
    if (act === 'crack') { h.cracks = []; h.stress = Math.min(h.stress, 60); text = `${josa(h.name, '이', '가')} 제정신을 되찾았다.`; }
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
    if (act === 'build') { c.built[arg] = true; text = `${josa(T.buildings[arg].name, '을', '를')} 넓혔다.`; }
    return { ok: true, text };
  }

  // --- 파티 편성: party[0]이 1열 ---
  function toggleParty(c, uid) {
    const i = c.party.indexOf(uid);
    if (i >= 0) { c.party.splice(i, 1); return true; }
    if (!hero(c, uid) || c.party.length >= T.partySize) return false;
    const order = (id) => D.PARTY.indexOf(hero(c, id).key); // 역할에 맞는 자리에 끼워 넣는다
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
    const need = D.EXPEDITIONS[id].need;
    return need && !c.cleared[need] ? `「${D.EXPEDITIONS[need].name}」 돌파 필요` : '';
  }
  function departBlocked(c, id) {
    if (c.over) return '끝난 이야기다';
    if (!D.EXPEDITIONS[id]) return '갈 곳을 고르지 않았다';
    if (expeditionLocked(c, id)) return expeditionLocked(c, id);
    if (c.party.length < T.partySize) return `${T.partySize}명을 채워야 한다 (현재 ${c.party.length}명)`;
    return '';
  }
  function depart(c, id) {
    if (departBlocked(c, id)) return null;
    return Run.newRun(roll(c).int(1, 1e9), { party: c.party.map((uid) => hero(c, uid)), items: Object.assign({}, c.items), expedition: id });
  }

  // 탐험 결과를 마을에 반영하고 하룻밤을 보낸다. 보고서 문장들을 돌려준다.
  function comeHome(c, run) {
    if (run.phase !== 'end' || run.settled) return [];
    run.settled = true;
    const ex = D.EXPEDITIONS[run.expedition];
    const lines = [];
    const dead = run.end === 'lose' ? run.fallen.concat(run.party) : run.fallen;
    const back = run.end === 'lose' ? [] : run.party.slice();
    if (dead.length) lines.push({ bad: true, text: `돌아오지 못한 동료: ${dead.map((h) => h.name).join(', ')}` });
    c.lost.push(...dead.map((h) => h.name));
    c.roster = c.roster.filter((h) => !dead.includes(h));
    if (run.end === 'lose') {
      c.items = { oil: 0, bandage: 0, tea: 0 };
      lines.push({ bad: true, text: '들고 간 소모품과 모은 은화도 함께 사라졌다.' });
    } else {
      c.items = {};
      for (const k in run.items) c.items[k] = Math.min(T.itemMax, run.items[k]);
      const relics = run.relics.length * T.relicPrice;
      const bonus = run.end === 'retreat' ? 0 : ex.bonus;
      c.silver += run.silver + relics + bonus;
      lines.push({ text: `은화 +${run.silver + relics + bonus} (주운 은화 ${run.silver}, 유물 판매 ${relics}, 돌파 보수 ${bonus})` });
      const strained = [];
      back.forEach((h) => {
        const before = h.stress;
        h.st = {}; h.used = {}; h.door = false; h.virtue = null; h.hp = Math.max(1, h.hp); h.trips++;
        if (run.end === 'retreat') h.stress = clamp(h.stress + 12, 0, h.cracks.length ? 199 : Math.max(99, h.stress));
        if (h.stress > before) strained.push(`${h.name} +${Math.round(h.stress - before)}`);
      });
      if (run.end !== 'retreat') {
        const first = !c.cleared[run.expedition];
        c.cleared[run.expedition] = true;
        const next = Object.keys(D.EXPEDITIONS).find((k) => D.EXPEDITIONS[k].need === run.expedition);
        if (first && next) lines.push({ text: `새로운 길이 열렸다: 「${D.EXPEDITIONS[next].name}」` });
      } else lines.push({ text: `중간에 돌아섰다.${strained.length ? ` 스트레스: ${strained.join(', ')}` : ''}` });
    }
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
      h.hp = out ? h.hp + Math.ceil((h.maxHp - h.hp) / 2) : h.maxHp;
      relax(h, out ? 5 : 30);
    });
    c.night++;
    if (c.night > T.nights) { c.over = 'lose'; return [{ bad: true, text: '마지막 밤이 지났다.' }]; }
    refreshRecruits(c);
    if (!c.roster.length) return [{ text: `밤이 지났다. 남은 밤 ${T.nights - c.night + 1}.` }];
    return [{ text: `밤이 지났다. 남은 밤 ${T.nights - c.night + 1}. 돌아온 동료는 잃은 체력의 절반을, 마을에 남은 동료는 체력 전부와 스트레스 30을 회복했다.` }];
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
      return run;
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
      const c = JSON.parse(text);
      if (c && c.v === 1) upgradeSave(c);
      return c && c.v === 2 && Array.isArray(c.roster) && c.items && c.night ? c : null;
    } catch (e) { return null; }
  }

  YD.town = { newCampaign, hero, fullHp, cost, blocked, buy, gearMax, restAmount, toggleParty, swapParty, expeditionLocked, departBlocked, depart, comeHome, passNight, resumeRun, serialize, deserialize };
})(typeof window !== 'undefined' ? window : globalThis);
