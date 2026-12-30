// 마을 묶음(실험실 34~37번): 쉬는 법 고르기, 입원, 새 구역, 묘비록과 업적. lab.js의 흐름에 얹는다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, T = D.TOWN, Lab = YD.lab, E = YD.explore, on = Lab.on;
  const josa = (...a) => YD.util.josa(...a); // util은 battle.js에서 뒤늦게 생긴다

  Object.assign(Lab.LIST, {
    w_ease: { no: 34, name: '쉬는 법 고르기', icon: 'beer', desc: '여관, 술집, 부두에 쉬는 법이 다섯 가지 있다. 많이 풀릴수록 뒤탈도 따르고, 버릇에 따라 좋아하거나 싫어하는 곳이 있다.', where: '여관, 술집, 부두' },
    w_ward: { no: 35, name: '입원', icon: 'sick', desc: '버릇 지우기, 굳히기, 병 치료에는 하룻밤이 걸린다. 그동안은 떠날 수 없으니 대신 갈 사람을 키워 둔다.', where: '치료소' },
    w_lots: { no: 36, name: '새 구역', icon: 'blueprint', desc: '건물 단계를 모두 더해 8이 넘으면 빈터 두 곳에 새 구역을 짓는다. 다섯 가지 중 둘을 고른다.', where: '증축' },
    w_tomb: { no: 37, name: '묘비록과 업적', icon: 'book', desc: '떠난 동료의 마지막을 적어 둔다. 업적 24개는 새 이야기를 시작해도 남고, 옷 색과 짐승을 열어 준다.', where: '이름 없는 부두, 도감' },
  });
  Object.assign(Lab.WEIGHT, { w_ease: 0, w_ward: 0, w_lots: 0, w_tomb: 0 });

  // ---------- 자리 비움: h.w_off = { why, night }. 그 밤이 지나면 저절로 풀린다 ----------
  const OFF = { ward: '입원 중', bath: '몸살', gone: '사라짐' };
  const OFF_LONG = { ward: '치료소에 누워 있다', bath: '뜨거운 물에 몸이 퍼져서 못 떠난다', gone: '어젯밤 노래판에 나가 아직 돌아오지 않았다' };
  const away = (c, h) => (h && h.w_off && h.w_off.night === c.night ? h.w_off.why : '');
  const awayText = (c, h) => { const w = away(c, h); return w ? `${josa(h.name, '은', '는')} ${OFF_LONG[w]}. 하룻밤 지나면 돌아온다` : ''; };
  const spare = (c, h) => c.roster.filter((o) => o !== h && !away(c, o)).length >= T.partySize; // 이 사람이 빠져도 넷이 떠날 수 있나
  function leave(c, h, why) { h.w_off = { why, night: c.night }; c.party = c.party.filter((u) => u !== h.uid); }

  // ---------- 쉬는 법 ----------
  const lv = Lab.lv;
  const EASE = {
    rest: { name: '푹 자기', at: 'inn', risk: '뒤탈 없음' },
    w_bath: { name: '뜨거운 목욕', at: 'inn', amount: (c) => (lv(c, 'inn') ? 95 : 70), price: (c) => (lv(c, 'inn') >= 2 ? 14 : 20), chance: 10, risk: '10% 이번에는 못 떠남' },
    drink: { name: '한잔', at: 'tavern', risk: '20% 나쁜 버릇, 은화 손실' },
    w_song: { name: '노래판', at: 'tavern', amount: () => 40, price: (c) => (lv(c, 'tavern') ? 5 : 10), chance: 15, risk: '15% 하루 사라짐' },
    w_walk: { name: '물가 산책', at: 'board', amount: () => 20, price: () => 0, chance: 0, risk: '하룻밤에 한 명' },
  };
  // 버릇마다 좋아하는 곳(회복 +25%)과 싫어하는 곳(가지 않는다). 「푹 자기」를 싫어하는 버릇은 얕은 잠뿐이다
  const LIKE = { calm: 'w_bath', heavycoat: 'w_bath', h_q_root: 'rest', h_q_late: 'rest', humming: 'w_song', showoff: 'w_song', h_q_front: 'w_song', lucky: 'drink', h_q_blood: 'drink', h_q_steal: 'drink', longstride: 'w_walk', h_q_sea: 'w_walk', softheart: 'w_walk', h_q_back: 'w_walk' };
  const HATE = { light: 'rest', h_q_thin: 'w_bath', h_q_moan: 'w_bath', keenear: 'w_song', h_q_shy: 'w_song', wary: 'drink', careful: 'drink', thinsole: 'w_walk', h_q_knees: 'w_walk', h_q_drag: 'w_walk' };
  const taste = (c, h, act) => {
    if (!on(c, 'w_ease') || !on(c, 'quirk')) return { like: '', hate: '' };
    const find = (map) => (h.quirks || []).find((k) => map[k] === act) || '';
    const hate = find(HATE);
    return { like: hate ? '' : find(LIKE), hate };
  };
  const fond = (c, h, act) => (taste(c, h, act).like ? 1.25 : 1);
  // town.js가 묻는다: 이 사람에게 이 일을 할 수 없는 이유
  function refuse(c, h, act) {
    if (away(c, h) === 'gone') return '자리에 없다';
    const t = taste(c, h, act);
    if (t.hate) return `가기 싫어한다: ${Lab.QUIRKS[t.hate].name}`;
    if (act === 'cure') return wardWhy(c, h);
    return '';
  }
  const calmDown = (h, n) => { h.stress = Math.max(0, h.stress - n); if (!h.stress) h.cracks = []; };
  // 술의 뒤탈(20%): 나쁜 버릇이나 은화
  function hangover(c, h, rng) {
    if (on(c, 'quirk') && rng.chance(50)) {
      const left = Object.keys(Lab.QUIRKS).filter((k) => Lab.QUIRKS[k].kind === 'bad' && !(h.quirks || []).includes(k) && (!Lab.QUIRKS[k].itch || on(c, 'itch')));
      const id = rng.pick(left);
      Lab.learnQuirk(h, id, rng);
      return `나쁜 버릇 「${Lab.QUIRKS[id].name}」이 들었다`;
    }
    const n = Math.min(c.silver, 12);
    c.silver -= n;
    return n ? `술값 시비로 은화 ${n}을 물어 줬다` : '술값 시비가 붙었지만 털릴 돈이 없었다';
  }

  const byUid = (c, uid) => c.roster.find((h) => h.uid === uid);
  function easeDeal(id) {
    const e = EASE[id];
    return {
      price: (c) => e.price(c),
      why(c, uid) {
        const h = byUid(c, uid);
        if (!on(c, 'w_ease') || !h) return '할 수 없는 일이다';
        if (id === 'w_walk' && c.did.w_walk) return '오늘은 벌써 한 명이 다녀왔다';
        return refuse(c, h, id) || (h.stress < 1 ? '지치지 않았다' : '');
      },
      act(c, uid, rng) {
        const h = byUid(c, uid), n = Math.round(e.amount(c) * fond(c, h, id)), name = josa(h.name, '이', '가');
        const was = Math.round(h.stress);
        calmDown(h, n);
        if (id === 'w_walk') { c.did.w_walk = 1; return `${name} 물가를 한 바퀴 걸었다. 스트레스 −${Math.min(was, n)}`; }
        const slip = rng.chance(e.chance) && spare(c, h);
        if (id === 'w_bath') { if (slip) leave(c, h, 'bath'); return `${name} 김이 오르는 통에 몸을 담갔다. 스트레스 −${Math.min(was, n)}${slip ? '. 그런데 너무 오래 있었던 탓에 이번 탐험은 쉰다' : ''}`; }
        if (slip) leave(c, h, 'gone');
        return `${name} 목이 쉬도록 노래했다. 스트레스 −${Math.min(was, n)}${slip ? '. 그 뒤로 아무도 못 봤다. 내일은 돌아온다' : ''}`;
      },
    };
  }
  for (const id of ['w_bath', 'w_song', 'w_walk']) Lab.DEALS[id] = easeDeal(id);

  // ---------- 입원 ----------
  const wardWhy = (c, h) => (!on(c, 'w_ward') ? '' : away(c, h) === 'ward' ? '이미 누워 있다' : !spare(c, h) ? '입원시키면 떠날 네 명이 안 된다' : '');
  const admit = (c, h) => { if (on(c, 'w_ward')) { leave(c, h, 'ward'); return ' 오늘 밤은 치료소에 눕는다.'; } return ''; };
  for (const id of ['purge', 'firm']) {
    const old = Lab.DEALS[id];
    const who = (c, arg) => byUid(c, String(arg).split(':')[0]);
    Lab.DEALS[id] = { price: old.price,
      why(c, arg) { const h = who(c, arg); return old.why(c, arg) || (away(c, h) === 'gone' ? '자리에 없다' : '') || wardWhy(c, h); },
      act(c, arg, rng) { return old.act(c, arg, rng) + admit(c, who(c, arg)); } };
  }

  // ---------- 새 구역 ----------
  const LOT_MAX = 2, LOT_NEED = 8;
  // cost: [은화, 널판, 쇠붙이, 도면]
  const LOTS = {
    w_keep: { name: '등대지기 숙소', cost: [150, 0, 0, 4], desc: '떠날 때 넷 모두 스트레스 −10', say: '빈 침상이 넉넉하다. 잘 때는 늘 불을 끈다.' },
    w_herb: { name: '약초밭', cost: [120, 12, 0, 0], desc: '떠날 때마다 말린 약초와 해독제 2개씩', say: '물을 주면 자라고, 말을 걸면 시든다.' },
    w_bell: { name: '종루', cost: [150, 0, 12, 0], desc: '기습당할 확률 절반', say: '울리는 사람도 없는데 때가 되면 꼭 울린다.' },
    w_port: { name: '무역 부두', cost: [180, 0, 0, 3], desc: '귀중품 값 +40%', say: '어디서 온 배인지는 묻지 않는 게 규칙이다.' },
    w_mind: { name: '기억의 방', cost: [130, 0, 0, 4], desc: '새 떠돌이가 1레벨로 온다', say: '서랍마다 남이 살았던 하루가 하나씩 들어 있다.' },
  };
  const levels = (c) => Object.keys(Lab.BUILD).reduce((s, k) => s + lv(c, k), 0);
  const hasLot = (c, id) => on(c, 'w_lots') && c.w_lots.includes(id);
  const lotShort = (c, id) => Object.keys(Lab.MATS).map((k, i) => [k, LOTS[id].cost[i + 1] - c.mats[k]]).filter(([, n]) => n > 0).map(([k, n]) => `${Lab.MATS[k].name} ${n}`).join(', ');
  Lab.DEALS.w_lot = {
    price: (c, id) => LOTS[id].cost[0],
    why(c, id) {
      if (!on(c, 'w_lots') || !LOTS[id]) return '지을 수 없다';
      if (c.w_lots.includes(id)) return '이미 지었다';
      if (c.w_lots.length >= LOT_MAX) return '빈터가 없다';
      if (levels(c) < LOT_NEED) return `건물 단계 합이 ${LOT_NEED}은 되어야 한다 (지금 ${levels(c)})`;
      const s = lotShort(c, id);
      return s ? `${s} 모자람` : '';
    },
    act(c, id) { Object.keys(Lab.MATS).forEach((k, i) => { c.mats[k] -= LOTS[id].cost[i + 1]; }); c.w_lots.push(id); return `빈터에 ${josa(LOTS[id].name, '을', '를')} 지었다. ${LOTS[id].desc}`; },
  };

  // ---------- 묘비록 ----------
  const WORDS = {
    lively: ['먼저 가서 자리 맡아 둘게!', '아직 안 끝났지? 그럼 됐어.'], blunt: ['춥군.', '불은… 끄지 마라.'], timid: ['저, 이번에는 안 도망쳤어요.', '손 좀… 잡아 주세요.'],
    proud: ['이 자리도 내가 고른 거다.', '우는 얼굴은 보기 싫군.'], gentle: ['밥은 꼭 챙겨 먹어요.', '다들 무사하죠? 그럼 괜찮아요.'], gloomy: ['거봐. 비가 온다니까.', '생각보다 조용하네.'],
    chatty: ['아직 할 얘기가 남았는데…', '이 얘기는 꼭 과장해서 전해 줘.'], shrewd: ['외상값은… 없던 걸로 하지.', '손해 보는 장사였어. 후회는 없고.'], odd: ['아, 이래서 아래가 위였구나.', '내 모자는 누가 쓸래?'],
    devoted: ['저를 두고 문을 닫으십시오.', '모두 올라갔습니까?'],
  };
  const placeName = (run) => (D.EXPEDITIONS[run.expedition] || {}).name || '이름 없는 층';
  function bury(c, run, dead, rng) {
    dead.forEach((h) => c.w_tombs.unshift({ name: h.name, key: h.key, skin: h.skin || 0, night: c.night, place: placeName(run), foe: (h.w_by || ''), kills: h.w_kills || 0, trips: h.trips || 0, word: rng.pick(WORDS[h.temper] || WORDS.blunt) }));
  }

  // ---------- 업적: 능력치는 주지 않는다. gift: 옷 색 [직업, 번호]이나 짐승 ----------
  const won = (r) => r && (r.end === 'clear' || r.end === 'win') && !r.well;
  const n = (c, k) => c.w_n[k] || 0;
  const deed = (name, desc, test, gift) => ({ name, desc, test, gift });
  const DEEDS = {
    first: deed('첫 귀환', '탐험지를 처음 돌파한다', (c, r) => won(r), ['gate', 3]),
    whole: deed('넷이 가서 넷이', '한 명도 잃지 않고 다섯 번 돌파한다', (c) => n(c, 'whole') >= 5, ['priest', 3]),
    sweep: deed('백 마리째', '한 이야기에서 적 100마리를 쓰러뜨린다', (c) => n(c, 'kills') >= 100, ['hook', 3]),
    crit: deed('급소 수집가', '한 탐험에서 치명타를 12번 낸다', (c, r) => r && r.stats.crits >= 12, ['rogue', 3]),
    dark: deed('불 꺼진 길', '등불 10 이하로 탐험지를 돌파한다', (c, r) => won(r) && r.light <= 10, ['h_mask', 3]),
    bright: deed('기름 부자', '등불 80 이상으로 탐험지를 돌파한다', (c, r) => won(r) && r.light >= 80, ['lamp', 3]),
    traps: deed('발밑 조심', '한 탐험에서 함정을 4개 없앤다', (c, r) => r && r.stats.traps >= 4, ['archer', 3]),
    curious: deed('참견쟁이', '한 탐험에서 사건 8가지를 겪는다', (c, r) => r && r.stats.events >= 8, 'crow'),
    elite: deed('이름값', '한 이야기에서 강적 10무리를 이긴다', (c) => n(c, 'elites') >= 10, ['knight', 3]),
    well: deed('두레박 열 번', '우물에 한 번 내려가 10번 이긴다', (c, r) => r && r.well && r.well.fights >= 10 && r.end !== 'lose', 'toad'),
    rover: deed('밤손님 배웅', '떠돌이 보스를 쓰러뜨린다', (c, r) => r && r.slain && (r.slain.f_guest || r.slain.f_collector), ['brawler', 3]),
    kind: deed('여섯 가지 일', '토벌 말고 다른 임무를 다섯 번 마친다', (c) => n(c, 'quests') >= 5, 'coon'),
    build: deed('동네 유지', '건물 단계를 모두 더해 12가 되게 넓힌다', (c) => levels(c) >= 12, ['sew', 3]),
    lots: deed('빈터 없음', '새 구역 두 곳을 짓는다', (c) => c.w_lots.length >= LOT_MAX, ['tuner', 3]),
    veteran: deed('고참', '5레벨 동료가 생긴다', (c) => c.roster.some((h) => Lab.levelOf(h) >= 5), ['h_hound', 3]),
    crowd: deed('북적이는 명단', '동료가 열 명이 된다', (c) => c.roster.length >= 10, 'dog'),
    rich: deed('무거운 주머니', '은화 400을 모은다', (c) => c.silver >= 400, ['rogue', 4]),
    friend: deed('단짝 두 쌍', '단짝이 두 쌍 생긴다', (c) => Object.values(c.bonds).filter((b) => b.kind === 'friend').length >= 2, ['hook', 4]),
    book: deed('박물학자', '도감에 적 20종을 적는다', (c) => Object.keys(c.dex || {}).length >= 20, ['lamp', 4]),
    places: deed('모든 층', '심부를 뺀 탐험지 일곱 곳을 돌파한다', (c) => Object.keys(D.EXPEDITIONS).filter((k) => k !== 'deep').every((k) => c.cleared[k]), ['archer', 4]),
    grief: deed('줄지은 묘비', '동료 여섯을 떠나보내고도 마을을 지킨다', (c) => c.lost.length >= 6 && c.over !== 'lose', ['gate', 4]),
    win: deed('등이 켜지다', '「등을 삼킨 자」를 쓰러뜨린다', (c) => c.over === 'win', ['knight', 4]),
    early: deed('이른 새벽', '세 밤 넘게 남기고 이야기를 끝낸다', (c) => c.over === 'win' && YD.town.nights(c) - c.night >= 3, ['priest', 4]),
    spotless: deed('빈 묘비', '아무도 잃지 않고 이야기를 끝낸다', (c) => c.over === 'win' && !c.lost.length, ['sew', 4]),
  };
  const SKIN_NAMES = { gate: ['등대 흰빛', '무쇠'], hook: ['소금꽃', '깊은 멍'], lamp: ['심지불', '밤안개'], sew: ['안개비', '검은 실'], tuner: ['놋쇠'], knight: ['서리', '해 질 녘'], rogue: ['낡은 동전', '재'], brawler: ['화톳불'], priest: ['등꽃', '먹구름'], archer: ['겨울나무', '밤바다'], h_mask: ['달빛'], h_hound: ['눈밭'] };
  for (const k in SKIN_NAMES) Lab.SKINS[k] = Lab.SKINS[k].slice(0, 3).concat(SKIN_NAMES[k]);
  const has = (c, id) => (c.w_deeds || []).includes(id);
  const lockOf = (c, key, i) => (i < 3 ? null : Object.keys(DEEDS).find((k) => Array.isArray(DEEDS[k].gift) && DEEDS[k].gift[0] === key && DEEDS[k].gift[1] === i));
  const locked = (c, key, i) => { const d = lockOf(c, key, i); return !!d && !has(c, d); };
  const giftText = (d) => (Array.isArray(d.gift) ? `${D.HEROES[d.gift[0]].role}의 옷 「${Lab.SKINS[d.gift[0]][d.gift[1]]}」` : `짐승 「${Lab.PETS[d.gift].nick}」이 처음부터 함께한다`);
  // 새로 이룬 것을 적고 돌려준다
  function award(c, run) {
    if (!on(c, 'w_tomb')) return [];
    const fresh = Object.keys(DEEDS).filter((k) => !has(c, k) && DEEDS[k].test(c, run));
    c.w_deeds.push(...fresh);
    return fresh;
  }
  // 다른 이야기에서 이룬 업적을 물려준다 (화면이 부른다)
  function inherit(c, ids, fresh) {
    for (const k of ids) if (DEEDS[k] && !has(c, k)) c.w_deeds.push(k);
    if (fresh && on(c, 'w_tomb')) for (const k of c.w_deeds) { const g = DEEDS[k].gift; if (typeof g === 'string' && !c.pets.includes(g)) c.pets.push(g); }
  }
  const baseDress = Lab.dress;
  Lab.dress = (c, uid, i) => { const h = byUid(c, uid); return h && locked(c, h.key, +i) ? false : baseDress(c, uid, i); };

  // ---------- 흐름에 얹기 ----------
  const base = { ready: Lab.ready, pack: Lab.pack, settle: Lab.settle, born: Lab.born };
  Lab.ready = (c) => {
    base.ready(c);
    const more = { w_lots: [], w_tombs: [], w_deeds: [], w_n: {} };
    for (const k in more) if (c[k] === undefined) c[k] = more[k];
    return c;
  };
  Lab.pack = (c, run) => {
    base.pack(c, run);
    if (hasLot(c, 'w_keep')) run.party.forEach((h) => calmDown(h, 10));
    if (hasLot(c, 'w_herb')) for (let i = 0; i < 2; i++) for (const k of ['x_herb', 'x_anti']) { run.items[k]++; if (E.over(run)) run.items[k]--; } // 배낭이 차면 두고 간다
    if (hasLot(c, 'w_bell')) run.w_bell = true;
  };
  const ambush = (run) => (run.w_bell ? 0.5 : 1); // battle.js: 기습당할 확률
  Lab.settle = (c, run, back, dead, rng) => {
    const lines = base.settle(c, run, back, dead, rng);
    if (back.length && hasLot(c, 'w_port')) {
      const loot = (run.x && run.x.loot) || {}, sum = Math.round(Object.keys(loot).reduce((s, k) => s + E.LOOT[k].price * loot[k], 0) * 0.4);
      if (sum) { c.silver += sum; lines.push({ text: `무역 부두에서 귀중품을 더 비싸게 팔았다. 은화 +${sum}` }); }
    }
    bury(c, run, dead, rng);
    const add = (k, v) => { c.w_n[k] = n(c, k) + v; };
    add('kills', run.stats.kills || 0); add('elites', run.end === 'lose' ? 0 : run.stats.elites || 0);
    if (won(run) && !dead.length) add('whole', 1);
    if (won(run) && run.quest) add('quests', 1);
    return lines;
  };
  Lab.born = (c, h, rng) => { base.born(c, h, rng); if (hasLot(c, 'w_mind')) h.trips = Math.max(h.trips, Lab.LEVELS[0]); };

  Object.assign(Lab, { OFF, away, awayText, spare, EASE, taste, fond, refuse, hangover, wardWhy, admit, LOTS, LOT_MAX, LOT_NEED, levels, hasLot, lotShort, ambush, DEEDS, hasDeed: has, lockOf, lockedSkin: locked, giftText, award, inherit });
})(typeof window !== 'undefined' ? window : globalThis);
