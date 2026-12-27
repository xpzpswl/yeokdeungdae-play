// 3번 영웅 묶음: 버릇 여러 개, 손이 먼저 나가는 버릇, 장신구 두 칸과 등급, 레벨, 야영 기술, 새 직업 둘과 옷 색.
// 실험실 28~33번. lab.js의 흐름에 얹는다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, on = Lab.on;
  const josa = (...a) => YD.util.josa(...a); // util은 battle.js에서 뒤늦게 생긴다
  const ALL = [1, 2, 3, 4];

  Object.assign(Lab.LIST, {
    quirk: { no: 28, name: '버릇 여러 개', icon: 'ear', desc: '좋은 버릇 셋, 나쁜 버릇 셋까지 생긴다. 봉합소에서 나쁜 것은 지우고 좋은 것 하나는 굳힌다.', where: '마을로 돌아왔을 때, 봉합소' },
    itch: { no: 29, name: '손이 먼저 나가는 버릇', icon: 'pilfer', desc: '도벽, 상자 욕심 같은 나쁜 버릇 넷은 던전의 사건에서 묻지 않고 움직인다.', where: '던전 지도의 붉은 느낌표' },
    twin: { no: 30, name: '장신구 두 칸', icon: 'comb', desc: '한 사람이 둘씩 찬다. 흔함, 드묾, 귀함 세 등급에 직업 전용과 짝이 있는 것까지 30종.', where: '숫돌집' },
    level: { no: 31, name: '레벨', icon: 'upper', desc: '0~5레벨. 오를 때마다 명중, 회피, 저항이 조금씩 는다. 2·4·5레벨에 승급을 고른다.', where: '마을로 돌아왔을 때' },
    campset: { no: 32, name: '야영 기술 고르기', icon: 'campfire', desc: '직업마다 야영 일이 셋이다. 그중 둘을 골라 간다.', where: '허수아비 마당, 던전의 쉼터' },
    newbie: { no: 33, name: '탈꾼, 사냥개지기, 옷 색', icon: 'u_h_mask', desc: '새 직업 둘이 부두에 찾아오고, 직업마다 옷 색 세 벌을 고른다.', where: '이름 없는 부두, 허수아비 마당' },
  });
  Object.assign(Lab.WEIGHT, { quirk: 0.015, twin: 0.03, level: 0.02, campset: 0.01 });

  // ---------- 버릇 ----------
  // kind 좋은 것 good, 나쁜 것 bad / when 그때만 듣는 조건 / itch 손이 먼저 나가는 사건
  const WHEN = {
    dark: (b) => b.run.light <= 50,
    front: (b, h) => b.heroes.indexOf(h) === 0,
    fore: (b, h) => b.heroes.indexOf(h) >= 0 && b.heroes.indexOf(h) < 2,
    back: (b, h) => b.heroes.indexOf(h) >= 2,
    first: (b) => b.round === 1,
    hurt: (b, h) => h.hp < h.maxHp / 2,
  };
  const QUIRKS = {};
  // 예전부터 있던 17종은 이름도 효과도 그대로 두고 둘로 나눈다
  const OLD = { good: ['thick', 'night', 'calm', 'wary', 'catstep', 'heavycoat', 'longstride', 'steadyarm', 'humming', 'careful'], bad: ['light', 'rash', 'lucky', 'keenear', 'softheart', 'thinsole', 'showoff'] };
  for (const kind in OLD) OLD[kind].forEach((k) => { QUIRKS[k] = Object.assign({ kind }, D.TRAITS[k]); });
  const q = (kind, name, desc, mod, more) => Object.assign({ kind, name, desc, mod }, more);
  Object.assign(QUIRKS, {
    h_q_beast: q('good', '짐승 다루는 손', '짐승에게 피해 +15%', { vs_beast: 0.15 }),
    h_q_sea: q('good', '소금 먹은 뼈', '바다 것에게 피해 +15%', { vs_sea: 0.15 }),
    h_q_gear: q('good', '나사 눈썰미', '장치에게 피해 +15%', { vs_machine: 0.15 }),
    h_q_owl: q('good', '올빼미 피', '등불 50 이하에서 치명타 +6', { crit: 6 }, { when: 'dark' }),
    h_q_first: q('good', '첫 삽', '첫 라운드에 속도 +4, 피해 +10%', { speed: 4, dmg: 0.1 }, { when: 'first' }),
    h_q_front: q('good', '앞줄 체질', '1열에서 방어 +8%', { prot: 0.08 }, { when: 'front' }),
    h_q_back: q('good', '뒷줄 눈', '3·4열에서 명중 +6, 치명타 +2', { acc: 6, crit: 2 }, { when: 'back' }),
    h_q_blood: q('good', '되직한 피', '출혈과 부식 저항 +20', { res_bleed: 20, res_blight: 20 }),
    h_q_root: q('good', '무거운 엉덩이', '기절과 이동 저항 +20', { res_stun: 20, res_move: 20 }),
    h_q_grit: q('good', '오기', '체력이 절반 아래면 피해 +18%', { dmg: 0.18 }, { when: 'hurt' }),

    h_q_steal: q('bad', '도벽', '사건에서 은화가 생기면 25%로 절반을 빼돌린다', {}, { itch: 'silver' }),
    h_q_chest: q('bad', '상자 욕심', '상자나 자루가 있는 사건에서 25%로 묻지 않고 연다', {}, { itch: ['chest', 'sacks'] }),
    h_q_water: q('bad', '우물 입', '샘이나 우물이 있는 사건에서 25%로 멋대로 입을 댄다', {}, { itch: ['spring'] }),
    h_q_altar: q('bad', '제단 말벗', '제단이나 고해실이 있는 사건에서 25%로 멋대로 말을 건다', {}, { itch: ['altar', 'booth'] }),
    h_q_afraid: q('bad', '어둠 울렁증', '등불 50 이하에서 받는 스트레스 +20%', { stressTaken: 0.2 }, { when: 'dark' }),
    h_q_dogs: q('bad', '물린 기억', '짐승에게 피해 −15%', { vs_beast: -0.15 }),
    h_q_face: q('bad', '아는 얼굴', '사람이던 것에게 피해 −15%', { vs_human: -0.15 }),
    h_q_late: q('bad', '늦잠', '첫 라운드에 속도 −5', { speed: -5 }, { when: 'first' }),
    h_q_shy: q('bad', '앞줄 울렁증', '1·2열에서 명중 −6', { acc: -6 }, { when: 'fore' }),
    h_q_thin: q('bad', '묽은 피', '출혈과 부식 저항 −20', { res_bleed: -20, res_blight: -20 }),
    h_q_knees: q('bad', '무른 무릎', '기절과 이동 저항 −20', { res_stun: -20, res_move: -20 }),
    h_q_moan: q('bad', '엄살', '체력이 절반 아래면 피해 −15%', { dmg: -0.15 }, { when: 'hurt' }),
    h_q_drag: q('bad', '신발 끄는 버릇', '회피 −5', { dodge: -5 }),
  });
  const MAX = 3, GET = 35, ITCH = 25;
  const ofKind = (h, kind) => (h.quirks || []).filter((k) => QUIRKS[k] && QUIRKS[k].kind === kind);
  // x에서 지금 이 사람에게 듣는 버릇 목록. 끄면 예전의 한 칸
  const habits = (x, h) => (on(x, 'quirk') ? (h.quirks || []).filter((k) => QUIRKS[k]) : h.trait && D.TRAITS[h.trait] ? [h.trait] : []);
  function draw(c, h, kind, rng) { // 아직 없는 것 하나
    const left = Object.keys(QUIRKS).filter((k) => QUIRKS[k].kind === kind && !(h.quirks || []).includes(k) && (!QUIRKS[k].itch || on(c, 'itch')));
    return rng.pick(left);
  }
  // 하나 얻는다. 가득 찼으면 굳히지 않은 것 하나가 밀려난다. 밀려난 것을 돌려준다
  function learn(h, id, rng) {
    h.quirks = h.quirks || [];
    if (h.quirks.includes(id)) return null;
    const mine = ofKind(h, QUIRKS[id].kind);
    let out = null;
    if (mine.length >= MAX) { out = rng.pick(mine.filter((k) => k !== h.firm)); h.quirks = h.quirks.filter((k) => k !== out); }
    h.quirks.push(id);
    return out;
  }
  function born(c, h, rng) { // 부두에 온 떠돌이: 좋은 것 하나, 나쁜 것 하나
    if (!on(c, 'quirk')) return;
    h.quirks = [];
    ['good', 'bad'].forEach((k) => learn(h, draw(c, h, k, rng), rng));
  }

  // ---------- 손이 먼저 나가는 버릇 ----------
  const itchy = (run) => (on(run, 'itch') && on(run, 'quirk') ? run.party.flatMap((h) => (h.quirks || []).filter((k) => QUIRKS[k] && QUIRKS[k].itch).map((k) => ({ h, k, itch: QUIRKS[k].itch }))) : []);
  const pays = (ev) => ev.choices.some((c) => c.fx && c.fx.silver > 0);
  const calls = (ev, i) => !!ev && !ev.trap && !['lab_dealer', 'lab_pet'].some((k) => D.EVENTS[k] === ev) && (i.itch === 'silver' ? pays(ev) || !!ev.choices.some((c) => c.dig) : i.itch.includes(ev.prop) && !ev.choices.some((c) => c.dig));
  // 이 사건에서 손이 나갈 수 있는 사람들. 지도와 사건 창이 미리 알려 준다
  const tempted = (run, id) => (D.EVENTS[id] ? itchy(run).filter((i) => calls(D.EVENTS[id], i)) : []);
  // 사건에 들어선 순간: 묻지 않고 첫 선택지를 골라 버린다
  function itch(run, choose, blocked) {
    const i = tempted(run, run.event.id).find((x) => x.itch !== 'silver' && run.rng.chance(ITCH));
    if (!i) return;
    const all = Lab.view(run).choices, n = all.findIndex((c) => !c.role && !blocked(run, c) && Object.keys(c.fx).length);
    if (n < 0 || !choose(run, n)) return; // 지나치는 것뿐이면 참는다
    run.event.result.itch = `${josa(i.h.name, '이', '가')} 묻지도 않고 손을 댔다: 「${all[n].label}」 (버릇: ${QUIRKS[i.k].name})`;
  }
  // 은화가 생긴 뒤: 도벽
  function sticky(run, was, r) {
    const got = run.silver - was;
    if (got < 2) return;
    const i = itchy(run).find((x) => x.itch === 'silver' && run.rng.chance(ITCH));
    if (!i) return;
    const n = Math.floor(got / 2);
    run.silver -= n;
    r.notes.push(`${i.h.name}의 소매가 무거워졌다. 은화 −${n} (버릇: 도벽)`);
  }

  // ---------- 장신구 ----------
  const NEW_KEYS = ['h_mask', 'h_hound'];
  const GRADES = ['흔함', '드묾', '귀함'];
  const T = Lab.TRINKETS, OLD_T = Object.keys(T);
  for (const k of OLD_T) T[k].rare = ['t_bell', 't_tooth', 't_dice', 't_mug'].includes(k) ? 1 : 0;
  // only 그 직업만 / set 함께 차면 더해지는 짝
  const tk = (rare, name, icon, desc, mod, more) => Object.assign({ rare, name, icon, desc, mod }, more);
  Object.assign(T, {
    h_t_hinge: tk(1, '돌쩌귀 목걸이', 'h_t_hinge', '방어 +8%, 기절 저항 +20', { prot: 0.08, res_stun: 20 }, { only: 'gate' }),
    h_t_chain: tk(1, '녹슨 사슬고리', 'h_t_chain', '피해 +10%, 바다 것에게 +10%', { dmg: 0.1, vs_sea: 0.1 }, { only: 'hook' }),
    h_t_match: tk(2, '젖지 않는 성냥갑', 'h_t_match', '피해 +12%, 치명타 +6', { dmg: 0.12, crit: 6 }, { only: 'lamp' }),
    h_t_thimble: tk(2, '뼈 골무', 'h_t_thimble', '치유량 +25%, 회피 +4', { heal: 0.25, dodge: 4 }, { only: 'sew' }),
    h_t_fork: tk(1, '두 갈래 소리쇠', 'h_t_fork', '속도 +3, 명중 +6', { speed: 3, acc: 6 }, { only: 'tuner' }),
    h_t_spur: tk(1, '한 짝뿐인 박차', 'h_t_spur', '피해 +11%, 이동 저항 +20', { dmg: 0.11, res_move: 20 }, { only: 'knight' }),
    h_t_glove: tk(2, '손가락 없는 장갑', 'h_t_glove', '치명타 +8, 회피 +5', { crit: 8, dodge: 5 }, { only: 'rogue' }),
    h_t_wrap: tk(1, '굳은 주먹 붕대', 'h_t_wrap', '피해 +10%, 속도 +2', { dmg: 0.1, speed: 2 }, { only: 'brawler' }),
    h_t_candle: tk(2, '꺼지지 않는 몽당초', 'h_t_candle', '치유량 +20%, 받는 스트레스 −15%', { heal: 0.2, stressTaken: -0.15 }, { only: 'priest' }),
    h_t_string: tk(1, '갓 꼰 활시위', 'h_t_string', '명중 +8, 짐승에게 피해 +10%', { acc: 8, vs_beast: 0.1 }, { only: 'archer' }),
    h_t_teeth: tk(2, '웃는 이 한 벌', 'h_t_teeth', '피해 +12%, 받는 스트레스 −12%', { dmg: 0.12, stressTaken: -0.12 }, { only: 'h_mask' }),
    h_t_whistle: tk(1, '들리지 않는 호각', 'h_t_whistle', '명중 +6, 치명타 +4', { acc: 6, crit: 4 }, { only: 'h_hound' }),
    h_t_sandup: tk(0, '모래시계 위쪽', 'wheel', '속도 +2', { speed: 2 }, { set: 'hour' }),
    h_t_sanddown: tk(0, '모래시계 아래쪽', 'cog', '명중 +5', { acc: 5 }, { set: 'hour' }),
    h_t_left: tk(0, '왼쪽 단추', 'lead', '방어 +4%', { prot: 0.04 }, { set: 'coat' }),
    h_t_right: tk(0, '오른쪽 단추', 'glass', '회피 +4', { dodge: 4 }, { set: 'coat' }),
    h_t_fire: tk(2, '등대지기의 반지', 'h_t_fire', '피해 +9%, 받는 스트레스 −8%', { dmg: 0.09, stressTaken: -0.08 }, { set: 'ring' }),
    h_t_wave: tk(1, '파도의 반지', 'h_t_wave', '치명타 +4, 회피 +4', { crit: 4, dodge: 4 }, { set: 'ring' }),
    h_t_ledger: tk(1, '묘지기의 장부', 'book', '사람이던 것에게 피해 +15%, 명중 +4', { vs_human: 0.15, acc: 4 }),
    h_t_worm: tk(2, '톱니 먹는 벌레', 'spring', '장치에게 피해 +25%, 방어 +6%', { vs_machine: 0.25, prot: 0.06 }),
  });
  const SETS = {
    hour: { name: '온전한 한 시간', desc: '속도 +2, 치명타 +4', mod: { speed: 2, crit: 4 } },
    coat: { name: '여민 외투', desc: '방어 +7%, 받는 스트레스 −10%', mod: { prot: 0.07, stressTaken: -0.1 } },
    ring: { name: '물과 불', desc: '피해 +10%, 치명타 +5', mod: { dmg: 0.1, crit: 5 } },
  };
  // 아직 그림이 없는 장신구 열둘은 기존 아이콘을 빌려 쓴다. 그림이 생기면(art/icons_h3.txt) 이 줄만 지운다
  const LEND = { h_t_hinge: 'latch', h_t_chain: 'hook', h_t_fork: 'tempo', h_t_spur: 'pommel', h_t_glove: 'pilfer', h_t_wrap: 'jab', h_t_candle: 'wick', h_t_string: 'aim', h_t_teeth: 'h_jest', h_t_whistle: 'breathe', h_t_fire: 'shine', h_t_wave: 'acid' };
  for (const k in T) { T[k].icon = LEND[k] || T[k].icon; D.ICON[k] = T[k].icon; }
  const PRICE = [1, 1.3, 1.7]; // 행상의 값: 등급마다
  const ODDS = { goal: [25, 45, 30], elite: [50, 38, 12] };
  const worn = (x, h) => (on(x, 'trinket') ? [h.trinket, on(x, 'twin') ? h.trinket2 : null].filter((k) => k && T[k]) : []);
  const pairOf = (x, h) => { const w = worn(x, h); return w.length === 2 && w[0] !== w[1] && T[w[0]].set && T[w[0]].set === T[w[1]].set ? SETS[T[w[0]].set] : null; };
  const owned = (c) => c.trinkets.concat(c.roster.flatMap((h) => [h.trinket, h.trinket2]).filter(Boolean));
  const wearable = (c, h, id) => (T[id].only && T[id].only !== h.key ? `${D.HEROES[T[id].only].role}만 찰 수 있다` : '');
  // 등급을 먼저 뽑고 그 안에서 고른다. 함께 간 직업의 것이 더 잘 나온다
  function pickTrinket(rng, left, odds, keys) {
    const can = [0, 1, 2].map((g) => left.filter((k) => (T[k].rare || 0) === g)), sum = can.reduce((s, l, g) => s + (l.length ? odds[g] : 0), 0);
    let n = rng.next() * sum, g = 0;
    for (; g < 2; g++) { if (!can[g].length) continue; n -= odds[g]; if (n < 0) break; }
    while (!can[g].length) g--;
    return rng.pick(can[g].flatMap((k) => (!T[k].only ? [k, k] : keys.includes(T[k].only) ? [k, k, k] : [])).concat(can[g].filter((k) => T[k].only && !keys.includes(T[k].only))));
  }
  // 꺼 두었을 때: 이전 함수가 새 장신구를 후보로 세지 않게 잠깐 치웠다가 같은 순서로 되돌린다
  function without(fn) {
    const all = Object.entries(T);
    for (const [k] of all) if (/^h_t_/.test(k)) delete T[k];
    try { return fn(); } finally { for (const [k] of all) delete T[k]; for (const [k, t] of all) T[k] = t; }
  }
  const baseDrop = Lab.drop, baseWear = Lab.wear;
  Lab.drop = (run, kind) => {
    if (!on(run, 'twin')) return without(() => baseDrop(run, kind));
    const id = baseDrop(run, kind);
    if (!id || !ODDS[kind] || !run.found.includes(id)) return id; // 다른 묶음이 정해 준 것은 그대로
    const taken = (k) => run.owned.includes(k) || run.found.includes(k);
    run.found.pop();
    const left = Object.keys(T).filter((k) => !taken(k) && (on(run, 'newbie') || !NEW_KEYS.includes(T[k].only)));
    if (!left.length) return null;
    const got = pickTrinket(run.rng, left, ODDS[kind] || ODDS.elite, run.party.map((h) => h.key));
    run.found.push(got);
    return got;
  };
  // 채우기: slot 1|2. 정하지 않으면 빈 칸, 없으면 첫째 칸. id가 없으면 그 칸을 뺀다
  Lab.wear = (c, uid, id, slot) => {
    const h = c.roster.find((o) => o.uid === uid);
    if (!h || (id && T[id] && wearable(c, h, id))) return false;
    if (!on(c, 'twin') || slot === 1 || (!slot && (!id || !h.trinket || h.trinket2))) return baseWear(c, uid, id);
    if (id && !c.trinkets.includes(id)) return false;
    if (h.trinket2) c.trinkets.push(h.trinket2);
    h.trinket2 = null;
    if (id) { c.trinkets.splice(c.trinkets.indexOf(id), 1); h.trinket2 = id; }
    return true;
  };

  // ---------- 레벨 ----------
  const LEVELS = [1, 2, 4, 5, 9]; // 레벨 1~5에 드는 탐험 횟수. 2·4·5레벨이 lab.js의 승급(RANKS)과 같은 때다
  const GROW = { acc: 1, dodge: 1, res: 3 };
  const levelOf = (h) => LEVELS.filter((n) => (h.trips || 0) >= n).length;

  // ---------- 한 사람에게 걸리는 효과를 모두 더한다 ----------
  const baseHero = Lab.heroMod;
  Lab.heroMod = (b, h, key) => {
    let v = baseHero(b, h, key);
    const run = b.run;
    if (on(run, 'trinket') && on(run, 'twin')) {
      if (h.trinket2 && T[h.trinket2]) v += T[h.trinket2].mod[key] || 0;
      const p = pairOf(run, h);
      if (p) v += p.mod[key] || 0;
    }
    if (on(run, 'level')) { const g = key.startsWith('res_') ? GROW.res : GROW[key]; if (g) v += g * levelOf(h); }
    if (on(run, 'quirk')) {
      if (h.trait && D.TRAITS[h.trait]) v -= D.TRAITS[h.trait].mod[key] || 0; // 예전 한 칸은 battle.js의 mindMod가 이미 더했다: 버릇 목록이 대신한다
      const me = b.heroes.find((o) => o.uid === h.uid) || h;
      for (const k of h.quirks || []) { const d = QUIRKS[k]; if (d && d.mod[key] && (!d.when || WHEN[d.when](b, me))) v += d.mod[key]; }
    }
    return Math.abs(v) < 1e-9 ? 0 : v;
  };

  // ---------- 야영 기술: 직업마다 셋, 그중 둘 ----------
  // h: { cure 병 하나를 고친다, mind 무너진 사람 하나를 달랜다 }
  const job = (id, label, hint, fx) => ({ id, label, hint, fx });
  const next2 = '다음 두 전투 동안 전원';
  const CAMPS = {
    gate: [null, job('h_c_wedge', '문틈을 막는다', '등불 +10 · 전원 스트레스 −4', { light: 10, stressAll: -4 }), job('h_c_doze', '문짝에 기대 존다', '문지기 체력 +10, 스트레스 −12', { who: { hp: 10, stress: -12 } })],
    knight: [null, job('h_c_polish', '갑주를 닦는다', `${next2} 방어 +6%, 치명타 +3`, { camp: { prot: 0.06, crit: 3 } }), job('h_c_vow', '낡은 서약을 왼다', `${next2} 속도 +2 · 전원 스트레스 −4`, { camp: { speed: 2 }, stressAll: -4 })],
    brawler: [null, job('h_c_wrestle', '팔씨름 판을 벌인다', `${next2} 피해 +7% · 전원 스트레스 −3`, { camp: { dmg: 0.07 }, stressAll: -3 }), job('h_c_stand', '물구나무로 잔다', '격투가 체력 +14, 스트레스 −6', { who: { hp: 14, stress: -6 } })],
    hook: [null, job('h_c_net', '그물에서 먹을 것을 건진다', '전원 체력 +3 · 은화 +6', { hpAll: 3, silver: 6 }), job('h_c_hone', '칼날을 간다', `${next2} 치명타 +6`, { camp: { crit: 6 } })],
    rogue: [null, job('h_c_search', '재 속을 뒤진다', '은화 +13', { silver: 13 }), job('h_c_exit', '달아날 길을 그린다', `${next2} 속도 +3, 회피 +3`, { camp: { speed: 3, dodge: 3 } })],
    archer: [null, job('h_c_fletch', '깃을 새로 단다', `${next2} 명중 +8`, { camp: { acc: 8 } }), job('h_c_stars', '없는 별을 읽어 준다', '가장 지친 동료 스트레스 −20', { tired: { stress: -20 } })],
    lamp: [null, job('h_c_spare', '남은 기름을 모은다', '등유 +1', { item: { oil: 1 } }), job('h_c_shadow', '그림자놀이를 한다', '등불 +6 · 전원 스트레스 −6', { light: 6, stressAll: -6 })],
    sew: [null, job('h_c_brew', '약을 달인다', '한 사람의 병을 고친다. 앓는 이가 없으면 가장 다친 동료 체력 +9', { h: { cure: 9 } }), job('h_c_boil', '붕대를 삶는다', '붕대 +1 · 가장 다친 동료 체력 +3', { item: { bandage: 1 }, low: { hp: 3 } })],
    priest: [null, job('h_c_night', '밤을 달래는 노래를 이끈다', `전원 스트레스 −5 · ${next2} 방어 +4%`, { stressAll: -5, camp: { prot: 0.04 } }), job('h_c_brow', '이마를 짚어 준다', '가장 다친 동료 체력 +9, 스트레스 −6', { low: { hp: 9, stress: -6 } })],
    tuner: [null, job('h_c_gears', '어긋난 이음매를 조인다', `${next2} 명중 +5, 속도 +2`, { camp: { acc: 5, speed: 2 } }), job('h_c_lull', '자장가를 흥얼거린다', '가장 지친 동료 스트레스 −14 · 가장 다친 동료 체력 +6', { tired: { stress: -14 }, low: { hp: 6 } })],
    h_mask: [null, job('h_c_paint', '탈을 다시 칠한다', `${next2} 피해 +7%, 치명타 +3`, { camp: { dmg: 0.07, crit: 3 } }), job('h_c_voice', '속엣말을 대신 해 준다', '무너진 한 사람을 달랜다. 없으면 가장 지친 동료 스트레스 −16', { h: { mind: 16 } })],
    h_hound: [null, job('h_c_cuddle', '개를 빌려준다', '가장 지친 동료 스트레스 −18 · 체력 +4', { tired: { stress: -18, hp: 4 } }), job('h_c_rabbit', '토끼를 물어 오게 한다', '전원 체력 +5', { hpAll: 5 })],
  };
  // 새 직업의 첫째 야영 일은 lab3.js의 자료와 같은 꼴로 여기 둔다
  const FIRST = {
    h_mask: { label: '탈놀이 한 판을 벌인다', hint: '전원 스트레스 −8', fx: { stressAll: -8 } },
    h_hound: { label: '개에게 망을 보인다', hint: `${next2} 방어 +5%, 회피 +5`, fx: { camp: { prot: 0.05, dodge: 5 } } },
  };
  const CAMP = Object.assign(Lab.CAMP, FIRST);
  for (const k in CAMPS) CAMPS[k][0] = Object.assign({ id: k }, CAMP[k]); // 첫째는 예전부터 하던 일: id가 곧 직업
  const CARRY = 2;
  const campsOf = (h) => { const all = (CAMPS[h.key] || []).map((j) => j.id), mine = (h.camps || []).filter((k) => all.includes(k)); return mine.length ? mine : all.slice(0, CARRY); };
  function toggleCamp(c, uid, id) {
    const h = c.roster.find((o) => o.uid === uid), mine = h && campsOf(h);
    if (!h || !CAMPS[h.key].some((j) => j.id === id)) return '모르는 일이다';
    if (mine.includes(id)) { if (mine.length === 1) return '하나는 맡아야 한다'; h.camps = mine.filter((k) => k !== id); return ''; }
    if (mine.length >= CARRY) return '둘까지만 고를 수 있다. 먼저 하나를 내려놓자';
    h.camps = CAMPS[h.key].map((j) => j.id).filter((k) => k === id || mine.includes(k));
    return '';
  }
  // 새 직업의 사건 선택지: 있는 사건의 맨 뒤에 더한다
  const bring = (ev, role, label, hint, fx, result) => D.EVENTS[ev].choices.push({ label, hint, role, fx, result, h_new: true });
  bring('confess', 'h_mask', '탈을 씌워 대신 앉힌다', '전원 스트레스 −11', { stressAll: -11 }, '탈은 우리보다 말솜씨가 좋았다. 유리 너머에서 누가 코를 훌쩍였다.');
  bring('letter', 'h_mask', '목소리를 바꿔 가며 읽는다', '전원 스트레스 −9', { stressAll: -9 }, '이모, 집주인, 빚쟁이가 차례로 나왔다. 빚쟁이가 가장 다정했다.');
  bring('shelf', 'h_mask', '책과 말씨름을 한다', '전원 스트레스 −8 · 은화 +6', { stressAll: -8, silver: 6 }, '책이 먼저 입을 다물었다. 갈피에서 화해금이 나왔다.');
  bring('coat', 'h_mask', '작업복을 입고 한 마디 해 준다', '붕대 +1 · 전원 스트레스 −4', { item: { bandage: 1 }, stressAll: -4 }, '“오늘은 그만 들어가 보게.” 소매 끝의 물이 뚝 그쳤다.');
  bring('cellar', 'h_hound', '개에게 자루를 맡게 한다', '은화 +20', { silver: 20 }, '개는 숨 쉬는 자루에는 짖고 은화 자루에는 앉았다. 셈이 정확하다.');
  bring('locker', 'h_hound', '개가 물어뜯게 둔다', '은화 +16 · 붕대 +1', { silver: 16, item: { bandage: 1 } }, '경고문까지 깨끗이 씹어 삼켰다. 반납은 어렵게 되었다.');
  bring('ledger', 'h_hound', '개 발자국으로 서명한다', '은화 +22', { silver: 22 }, '벽 너머의 도장이 잠깐 머뭇거리다가 네 번 찍혔다.');
  bring('breath', 'h_hound', '개와 함께 구멍에 대고 짖는다', '등불 +12 · 전원 스트레스 −6', { light: 12, stressAll: -6 }, '관 속의 숨소리가 멎었다. 한참 뒤 저쪽에서 작게 짖는 소리가 났다.');

  const baseView = Lab.view;
  Lab.view = (run) => {
    const v = baseView(run);
    if (!v.camp) return v.choices.some((c) => c.h_new) && !on(run, 'newbie') ? Object.assign({}, v, { choices: v.choices.filter((c) => !c.h_new) }) : v;
    if (!on(run, 'campset')) return v;
    const t = v.camp, picked = new Set(run.party.flatMap(campsOf)), keys = [...new Set(run.party.map((h) => h.key))];
    const more = keys.flatMap((k) => (CAMPS[k] || []).slice(1).filter((j) => picked.has(j.id)).map((j) => Object.assign({}, j, { role: k, cost: 1, hint: `여유 1 · ${j.hint}`, why: t.used.includes(j.id) ? '이미 했다' : t.left < 1 ? '여유가 모자라다' : '' })));
    const kept = v.choices.filter((c) => !CAMPS[c.id] || picked.has(c.id)), end = kept.findIndex((c) => c.id === 'end');
    const at = (c) => (CAMPS[c.role] ? keys.indexOf(c.role) : -1);
    const mid = kept.slice(0, end).concat(more), plain = mid.filter((c) => at(c) < 0), jobs = mid.filter((c) => at(c) >= 0).sort((a, b) => at(a) - at(b)); // 같은 직업의 일은 나란히
    return Object.assign({}, v, { choices: plain.concat(jobs, kept.slice(end)) });
  };
  // run.js의 applyEffects가 모르는 야영 효과
  function extra(run, fx) {
    const low = run.party.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0], tired = run.party.slice().sort((a, b) => b.stress - a.stress)[0];
    if (fx.cure) {
      const h = on(run, 'ill') && run.party.find((o) => o.ill);
      if (h) { const n = Lab.ILLS[h.ill].name; h.ill = null; return [`${h.name}의 ${josa(n, '이', '가')} 나았다`]; }
      const was = low.hp; low.hp = Math.min(low.maxHp, low.hp + fx.cure); return [`${low.name} 체력 +${low.hp - was}`];
    }
    if (fx.mind) {
      const h = run.party.find((o) => o.cracks.length);
      if (h) { h.cracks = []; h.stress = Math.min(h.stress, 70); return [`${josa(h.name, '이', '가')} 제정신을 되찾았다`]; }
      const was = tired.stress; tired.stress = Math.max(0, was - fx.mind); return [`${tired.name} 스트레스 −${Math.round(was - tired.stress)}`];
    }
    return [];
  }

  // ---------- 새 직업 ----------
  // 탈꾼의 기술은 두 얼굴이다. twin: 탈을 쓰면 바뀌는 기술, of: 그 반대
  const two = (id, bare, mask) => { D.SKILLS[id] = Object.assign({ twin: id + '_m' }, bare); D.SKILLS[id + '_m'] = Object.assign({ of: id }, mask); };
  two('h_fan', { name: '부채 치기', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.2, acc: 93, crit: 4, debuff: [['acc', -8, 2]], desc: '접은 부채로 손목을 친다. 2차례 동안 적의 명중 −8. 탈을 쓰면 「칼춤」.' },
    { name: '칼춤', from: [1, 2, 3], side: 'foe', ranks: [1, 2], mod: 0.22, acc: 92, crit: 8, desc: '부채 속의 칼을 꺼내 돌며 벤다. 탈을 벗으면 「부채 치기」.' });
  two('h_jest', { name: '재담', from: ALL, side: 'ally', ranks: ALL, notSelf: true, stress: -11, desc: '동료 한 명의 스트레스를 11 덜어 준다. 탈을 쓰면 「욕 한 바가지」.' },
    { name: '욕 한 바가지', from: ALL, side: 'foe', ranks: ALL, mod: -0.35, acc: 96, crit: 3, mark: 3, debuff: [['prot', -0.15, 3]], desc: '어느 열이든 표식을 남기고 3차례 동안 방어를 15% 깎는다. 탈을 벗으면 「재담」.' });
  two('h_beat', { name: '장단 넣기', from: [2, 3, 4], side: 'ally', ranks: ALL, aoe: true, stress: -2, buff: [['acc', 6, 2], ['dmg', 0.1, 2]], uses: 2, desc: '2차례 동안 전원의 명중 +6, 피해 +10%. 스트레스를 2 덜어 준다. 탈을 쓰면 「발 구르기」.' },
    { name: '발 구르기', from: [1, 2, 3], side: 'foe', ranks: [1, 2], aoe: true, mod: -0.35, acc: 88, crit: 3, stun: 65, uses: 2, desc: '앞의 두 열을 짓밟아 가끔 기절시킨다. 탈을 벗으면 「장단 넣기」.' });
  two('h_sash', { name: '소매로 감싸기', from: [2, 3, 4], side: 'ally', ranks: ALL, heal: [4, 7], desc: '한 사람의 상처를 긴 소매로 감싸 회복한다. 사경을 벗어나게 한다. 탈을 쓰면 「소매 할퀴기」.' },
    { name: '소매 할퀴기', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.35, acc: 94, crit: 5, bleed: [3, 3, 115], desc: '소매 끝의 쇠붙이로 할퀴어 출혈을 남긴다. 탈을 벗으면 「소매로 감싸기」.' });
  two('h_role', { name: '배역 바꾸기', from: [2, 3, 4], side: 'ally', ranks: ALL, notSelf: true, stress: -4, buff: [['dodge', 12, 3], ['speed', 3, 3]], desc: '한 사람에게 날랜 역을 맡긴다. 3차례 동안 회피 +12, 속도 +3. 탈을 쓰면 「공중제비」.' },
    { name: '공중제비', from: [2, 3, 4], side: 'foe', ranks: [2, 3, 4], mod: 0.05, acc: 90, crit: 9, selfMove: -1, desc: '한 열 앞으로 넘어가며 뒤쪽 적을 찬다. 탈을 벗으면 「배역 바꾸기」.' });
  two('h_bow', { name: '큰절', from: ALL, side: 'foe', ranks: ALL, mod: -0.6, acc: 98, crit: 0, debuff: [['dmg', -0.2, 2]], uses: 2, desc: '절을 받은 적은 머쓱해진다. 2차례 동안 적의 피해 −20%. 탈을 쓰면 「탈 들이밀기」.' },
    { name: '탈 들이밀기', from: [1, 2], side: 'foe', ranks: [1], mod: 0.35, acc: 88, crit: 6, push: 1, move: 100, desc: '맨 앞의 적에게 얼굴을 들이받아 한 열 민다. 탈을 벗으면 「큰절」.' });
  Object.assign(D.SKILLS, {
    h_don: { name: '탈 쓰기', from: ALL, side: 'self', ranks: ALL, free: true, common: true, desc: '기술 넷이 모두 공격으로 바뀐다. 차례를 쓰지 않는다. 쓰고 있는 동안 차례마다 동료의 스트레스 +2.' },
    h_doff: { name: '탈 벗기', from: ALL, side: 'self', ranks: ALL, free: true, common: true, desc: '기술 넷이 모두 돕는 기술로 돌아온다. 차례를 쓰지 않는다.' },
    u_h_mask: { ult: true, name: '끝없는 한 판', from: ALL, side: 'foe', ranks: ALL, aoe: true, mod: -0.05, acc: 102, crit: 10, debuff: [['dmg', -0.2, 2]], desc: '모든 적을 춤판에 끌어들여 치고, 2차례 동안 피해를 20% 줄인다.' },
    // 사냥개지기
    h_sic: { name: '물어!', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: -0.15, acc: 94, crit: 5, bleed: [2, 3, 115], desc: '개가 달려들어 물고 출혈을 남긴다.' },
    h_scent: { name: '냄새 묻히기', from: ALL, side: 'foe', ranks: ALL, mod: -0.55, acc: 98, crit: 0, mark: 3, debuff: [['dodge', -10, 3]], desc: '표식을 남기고 3차례 동안 회피 −10. 표식이 있는 적을 때리면 개가 35%로 한 번 더 문다.' },
    h_heel: { name: '곁을 지켜!', from: [1, 2, 3], side: 'ally', ranks: ALL, notSelf: true, guard: 2, selfBuff: [['prot', 0.12, 2], ['dodge', 5, 2]], desc: '2라운드 동안 개와 함께 동료 하나를 노린 공격을 대신 맞는다. 자신의 방어 +12%, 회피 +5.' },
    h_club: { name: '몽둥이질', from: [1, 2], side: 'foe', ranks: [1, 2], mod: 0.05, acc: 88, crit: 4, stun: 60, desc: '짧은 몽둥이로 후려쳐 가끔 기절시킨다.' },
    h_hunt: { name: '몰이', from: [1, 2, 3, 4], side: 'foe', ranks: ALL, mod: -0.15, acc: 92, crit: 6, vsMark: 1.6, desc: '표식이 있는 적에게 60% 더 큰 피해를 준다. 어느 열이든 닿는다.' },
    h_lick: { name: '상처 핥기', from: ALL, side: 'ally', ranks: ALL, heal: [3, 5], stress: -5, uses: 3, desc: '개가 상처를 핥는다. 한 사람의 체력을 조금 회복하고 스트레스를 5 덜어 준다.' },
    u_h_hound: { ult: true, name: '풀린 목줄', from: ALL, side: 'foe', ranks: ALL, aoe: false, mod: -0.1, acc: 105, crit: 12, hits: 3, bleed: [3, 3, 150], desc: '어느 자리의 적이든 개가 세 번 물어뜯고 깊은 출혈을 남긴다.' },
  });
  Object.assign(D.HEROES, {
    h_mask: { name: '마고', blow: 'slash', role: '탈꾼', tip: '맨얼굴로는 동료를 돕고, 탈을 쓰면 기술이 모두 공격으로 바뀐다. 탈을 오래 쓰면 동료가 불안해한다.', hp: 25, dmg: [5, 9], speed: 6, dodge: 11, prot: 0, crit: 5, res: { stun: 30, bleed: 30, blight: 30, move: 35 } },
    h_hound: { name: '브란카', blow: 'slash', role: '사냥개지기', tip: '개 「보리」와 함께 싸운다. 표식을 남기고, 물어뜯고, 동료 곁을 지킨다.', hp: 29, dmg: [5, 9], speed: 5, dodge: 8, prot: 0.05, crit: 5, res: { stun: 35, bleed: 35, blight: 30, move: 40 } },
  });
  const POOL = { h_mask: ['h_fan', 'h_jest', 'h_beat', 'h_sash', 'h_role', 'h_bow'], h_hound: ['h_sic', 'h_scent', 'h_heel', 'h_hunt', 'h_club', 'h_lick'] }, CORE = { h_mask: ['h_fan'], h_hound: ['h_sic'] };
  for (const k in POOL) Object.assign(D.HEROES[k], { pool: POOL[k], core: CORE[k], skills: POOL[k].slice(0, 4) });
  Object.assign(D.RANK, { h_hound: 2.1, h_mask: 2.6 });
  const NEW = Object.keys(POOL);
  const comes = (c, key) => !NEW.includes(key) || on(c, 'newbie'); // 부두에 찾아올 수 있는 직업
  // 지금 얼굴의 기술 / 넘기기 옆에 더 붙는 행동
  const face = (h, list) => (h.st && h.st.mask ? list.map((k) => (D.SKILLS[k] && D.SKILLS[k].twin) || k) : list);
  const extras = (h) => (h.key === 'h_mask' ? [h.st && h.st.mask ? 'h_doff' : 'h_don'] : []);
  const SAY = { on: ['이제부터는 내가 아니야.', '웃어. 탈이 웃잖아.', '막 올린다!', '이 얼굴은 겁이 없거든.'], off: ['휴, 답답해라.', '방금 건 탈이 한 말이야.', '자, 다시 나야. 놀랐지?', '막간! 물 좀 줘.'] };
  const DOG_SAY = ['보리, 한 입 더!', '잘했어, 놓지 마!', '물라고는 했는데, 먹지는 말고.', '저 냄새야. 가!'];
  const MASK_STRESS = 2;
  function flip(run, h) { h.st.mask = !h.st.mask; return run.rng.pick(h.st.mask ? SAY.on : SAY.off); }
  const BITE = { name: '덤벼드는 보리', mod: -0.55, acc: 96, crit: 4 };
  // 표식이 있는 적을 때리면 개가 한 번 더 문다
  const follow = (b, u, t, marked) => (u.key === 'h_hound' && marked && !b.over && b.foes.includes(t) && !t.corpse && b.run.rng.chance(35) ? BITE : null);
  // 훈련은 두 얼굴이 함께 쓴다
  const baseTuned = Lab.tuned;
  Lab.tuned = (x, h, id) => { const s = D.SKILLS[id], n = s.of && h && h.train && h.train[s.of]; return n ? baseTuned(x, { train: { [id]: n } }, id) : baseTuned(x, h, id); };

  // 묘비가 남기는 것
  const BLESS = { h_mask: ['받는 스트레스 −12%', { stressTaken: -0.12 }], h_hound: ['회피 +4, 피해 +4%', { dodge: 4, dmg: 0.04 }] };
  const baseBlessing = Lab.blessing, baseToast = Lab.toastGrave;
  Lab.blessing = (g) => BLESS[g.key] || baseBlessing(g);
  Lab.toastGrave = (c, i) => { const g = c.graves[i], why = baseToast(c, i); if (!why && BLESS[g.key]) Object.assign(c.bless, { text: BLESS[g.key][0], mod: BLESS[g.key][1] }); return why; };

  // ---------- 옷 색 ----------
  const SKINS = { gate: ['처음 옷', '이끼', '바랜 자주'], hook: ['처음 옷', '짙은 바다', '녹빛'], lamp: ['처음 옷', '재 묻은 파랑', '포도주'], sew: ['처음 옷', '쑥물', '남색'], tuner: ['처음 옷', '벽돌', '청록'],
    knight: ['처음 옷', '깊은 물', '솔잎'], rogue: ['처음 옷', '마른 피', '밤하늘'], brawler: ['처음 옷', '이끼', '남색'], priest: ['처음 옷', '저녁놀', '새벽'], archer: ['처음 옷', '단풍', '진눈깨비'], h_mask: ['처음 옷', '석류', '보랏빛'], h_hound: ['처음 옷', '벽돌', '먼바다'] };
  const skinOf = (x, h) => (on(x, 'newbie') && h && h.skin && SKINS[h.key] && SKINS[h.key][h.skin] ? h.skin : 0);
  function dress(c, uid, n) { const h = c.roster.find((o) => o.uid === uid); if (!h || !SKINS[h.key][n]) return false; h.skin = +n; return true; }

  // ---------- 마을의 거래: town.js가 모르는 일은 여기서 찾는다. arg는 'uid:id' ----------
  const split = (c, arg) => { const [uid, id] = String(arg).split(':'); return { h: c.roster.find((o) => o.uid === uid), id }; };
  const half = (c, n) => (c.built.clinic ? Math.ceil(n / 2) : n);
  Lab.DEALS = Object.assign(Lab.DEALS || {}, {
    purge: { price: (c) => half(c, 30),
      why(c, arg) { const { h, id } = split(c, arg); return !on(c, 'quirk') || !h || !(h.quirks || []).includes(id) ? '그런 버릇이 없다' : QUIRKS[id].kind !== 'bad' ? '나쁜 버릇만 지운다' : ''; },
      act(c, arg) { const { h, id } = split(c, arg); h.quirks = h.quirks.filter((k) => k !== id); return `${h.name}: 「${QUIRKS[id].name}」 버릇을 지웠다.`; } },
    firm: { price: (c) => half(c, 45),
      why(c, arg) { const { h, id } = split(c, arg); return !on(c, 'quirk') || !h || !(h.quirks || []).includes(id) ? '그런 버릇이 없다' : QUIRKS[id].kind !== 'good' ? '좋은 버릇만 굳힌다' : h.firm && h.quirks.includes(h.firm) ? (h.firm === id ? '이미 굳혔다' : '한 사람에 하나만 굳힌다') : ''; },
      act(c, arg) { const { h, id } = split(c, arg); h.firm = id; return `${h.name}: 「${QUIRKS[id].name}」 버릇을 굳혔다. 이제 밀려나지 않는다.`; } },
  });

  // ---------- 흐름에 얹기 ----------
  const base = { ready: Lab.ready, pack: Lab.pack, settle: Lab.settle, dawn: Lab.dawn, about: Lab.about };
  Lab.ready = (c) => {
    base.ready(c);
    for (const h of c.roster.concat(c.recruits || [])) if (!h.quirks) h.quirks = h.trait && QUIRKS[h.trait] ? [h.trait] : []; // 예전 저장의 한 칸을 옮긴다
    return c;
  };
  Lab.pack = (c, run) => { base.pack(c, run); run.owned = owned(c); };
  Lab.settle = (c, run, back, dead, rng) => {
    const lines = base.settle(c, run, back, dead, rng);
    if (!run.stats.wins) return lines;
    if (on(c, 'level')) back.forEach((h) => {
      const lv = levelOf(h);
      if (lv > LEVELS.filter((n) => h.trips - 1 >= n).length) lines.push({ text: `${josa(h.name, '이', '가')} ${lv}레벨이 되었다. 명중 +${GROW.acc}, 회피 +${GROW.dodge}, 저항 +${GROW.res}` });
    });
    if (on(c, 'quirk') && !run.well) back.forEach((h) => {
      if (!rng.chance(GET)) return;
      const id = draw(c, h, rng.chance(run.end === 'retreat' ? 25 : 65) ? 'good' : 'bad', rng), out = learn(h, id, rng), d = QUIRKS[id];
      lines.push({ bad: d.kind === 'bad', text: `${h.name}에게 ${d.kind === 'good' ? '좋은' : '나쁜'} 버릇이 들었다: 「${d.name}」 ${d.desc}${out ? ` (「${QUIRKS[out].name}」 버릇은 사라졌다)` : ''}` });
    });
    return lines;
  };
  Lab.dawn = (c, away, rng) => {
    if (!on(c, 'twin')) return without(() => base.dawn(c, away, rng));
    const lines = base.dawn(c, away, rng);
    // 행상: 이미 가진 것은 빼고, 등급만큼 값을 매긴다
    const have = owned(c), pool = Object.keys(T).filter((k) => comes(c, T[k].only) && !have.includes(k));
    const sold = new Set();
    c.wagon = c.wagon.filter((w) => {
      if (!pool.includes(w.id) || sold.has(w.id)) { const left = pool.filter((k) => !sold.has(k) && !c.wagon.some((o) => o.id === k)); if (!left.length) return false; w.id = rng.pick(left); }
      sold.add(w.id);
      w.price = Math.round(w.price * PRICE[T[w.id].rare || 0]);
      return true;
    });
    return lines;
  };
  Lab.about = (x, h) => {
    const list = base.about(x, h), p = pairOf(x, h);
    if (on(x, 'trinket') && on(x, 'twin') && h.trinket2 && T[h.trinket2]) list.push([T[h.trinket2].name, `장신구: ${T[h.trinket2].desc}`]);
    if (p) list.push([p.name, `장신구 짝: ${p.desc}`]);
    return list;
  };

  Object.assign(Lab, { QUIRKS, QUIRK_MAX: MAX, ITCH, ofKind, habits, learnQuirk: learn, born, itchy, tempted, itch, sticky, GRADES, SETS, worn, pairOf, owned, wearable, LEVELS, GROW, levelOf, CAMPS, CAMP_CARRY: CARRY, campsOf, toggleCamp, extra, comes, face, extras, flip, follow, DOG_SAY, MASK_STRESS, SKINS, skinOf, dress });
})(typeof window !== 'undefined' ? window : globalThis);
