// 마을 증축(언제나 켜짐)과 실험실 3차: 기술 훈련, 야영, 병, 외바퀴 행상. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, T = D.TOWN, Lab = YD.lab, on = Lab.on;
  const { josa } = { josa: (...a) => YD.util.josa(...a) }; // util은 battle.js에서 뒤늦게 생긴다

  Object.assign(Lab.LIST, {
    train: { name: '기술 훈련', icon: 'dummy', desc: '은화를 내고 아는 기술을 갈고닦는다. 단계마다 피해·회복과 명중이 오른다.', where: '허수아비 마당' },
    camp: { name: '야영', icon: 'campfire', desc: '쉼터에서 여유 3을 나눠 쓴다. 상처를 치료하거나, 함께 간 동료에게 직업에 맞는 일을 맡긴다.', where: '던전의 쉼터' },
    ill: { name: '병', icon: 'sick', desc: '깊은 곳에서 병을 얻어 온다. 많이 다쳐서 돌아올수록 잘 걸리고, 치료소에서 고친다.', where: '마을로 돌아왔을 때, 치료소' },
    wagon: { name: '외바퀴 행상', icon: 'cart', desc: '행상이 사흘에 한 번 들러 장신구를 판다.', where: '난파 잡화점' },
  });
  Object.assign(Lab.WEIGHT, { train: 0.01, camp: 0.03, wagon: 0.005 });

  // --- 증축: 자재를 모아 건물을 3단계까지 넓힌다 ---
  const MATS = { wood: { name: '널판', icon: 'planks' }, iron: { name: '쇠붙이', icon: 'scrap' }, plan: { name: '도면', icon: 'blueprint' } };
  // 단계마다 [은화, 널판, 쇠붙이, 도면, 효과]
  const BUILD = {
    gate: [[40, 4, 0, 0, '쉼터와 강적이 어디 있는지 알고 떠난다'], [50, 5, 4, 0, '떠날 때 등불 80 → 100'], [75, 6, 6, 3, '돌파 보수 +25%']],
    inn: [[60, 4, 0, 0, '한 번에 줄이는 스트레스 50 → 85'], [50, 5, 4, 0, '재우는 값 14 → 9'], [75, 6, 6, 3, '밤마다 모두의 스트레스가 10 더 풀린다']],
    clinic: [[60, 4, 0, 0, '치료비가 모두 절반'], [50, 5, 4, 0, '방금 돌아온 동료도 밤사이 체력이 다 찬다'], [75, 6, 6, 3, '밤마다 붕괴나 병 하나를 공짜로 고친다']],
    forge: [[70, 4, 0, 0, '장비를 3단계까지 강화'], [50, 5, 4, 0, '강화 값 −25%'], [75, 6, 6, 3, '장비를 4단계까지 강화']],
    shop: [[45, 4, 0, 0, '모든 물건값 −4'], [50, 5, 4, 0, '소모품을 6개까지 들고 간다'], [75, 6, 6, 3, '떠날 때마다 등유와 붕대를 하나씩 덤으로 준다']],
    board: [[50, 4, 0, 0, '떠돌이 +1, 1단계 무기를 들고 온다'], [50, 5, 4, 0, '명단 10 → 12명, 떠돌이 +1'], [75, 6, 6, 3, '떠돌이가 1단계 갑주를 입고 기술도 하나 더 안다']],
    tavern: [[45, 4, 0, 0, '술값 절반, 의뢰 하나 더'], [50, 5, 4, 0, '의뢰 삯 +25%, 주사위 5판까지'], [75, 6, 6, 3, '잔치에서 풀리는 스트레스 18 → 32']],
    yard: [[55, 4, 0, 0, '배우는 값 절반'], [50, 5, 4, 0, '훈련을 3단계까지, 훈련 값 −25%'], [75, 6, 6, 3, '마을에 남은 동료도 밤마다 탐험을 한 번 다녀온 만큼 자란다']],
  };
  const TOP = 3, TOWN_WEIGHT = 1.01; // 마을이 커지는 만큼 얕은 층과 우물을 뺀 곳의 적도 조금 세다
  const lv = (c, id) => +(c.built[id] || 0); // 예전 저장의 true는 1단계
  const nextUp = (c, id) => BUILD[id] && BUILD[id][lv(c, id)];
  function lacking(c, id) {
    const n = nextUp(c, id);
    if (!n) return '더 넓힐 데가 없다';
    const miss = Object.keys(MATS).map((k, i) => [k, n[i + 1] - c.mats[k]]).filter(([, x]) => x > 0);
    return miss.length ? `${miss.map(([k, x]) => `${MATS[k].name} ${x}`).join(', ')} 모자람` : '';
  }
  function raise(c, id) { // 은화는 buy가 치른다
    const n = nextUp(c, id);
    Object.keys(MATS).forEach((k, i) => { c.mats[k] -= n[i + 1]; });
    c.built[id] = lv(c, id) + 1;
  }
  const SWAPS = { iron: ['wood', 3, 1], plan: ['iron', 3, 1], wood: ['plan', 1, 3] }; // 얻을 것: [내줄 것, 몇 개, 받는 수]
  function trade(c, to) {
    const s = SWAPS[to];
    if (!s || c.mats[s[0]] < s[1]) return false;
    c.mats[s[0]] -= s[1]; c.mats[to] += s[2];
    return true;
  }
  // 이긴 싸움에서 자재를 줍는다
  function salvage(run, kind) {
    if (!run.mats) return null;
    const got = { wood: 0, iron: 0, plan: 0 }, n = run.well ? 1 : kind === 'goal' ? 4 : kind === 'elite' ? 3 : 2;
    for (let i = 0; i < n; i++) got[run.rng.chance(58) ? 'wood' : 'iron']++;
    if (!run.well) got.plan = kind === 'goal' ? 2 : kind === 'elite' ? 1 : 0;
    for (const k in got) run.mats[k] += got[k];
    return got;
  }
  const matText = (m) => Object.keys(MATS).filter((k) => m[k]).map((k) => `${MATS[k].name} ${m[k]}`).join(', ');

  // --- 기술 훈련 ---
  const DRILL = [22, 38, 60];
  const drillMax = (c) => (lv(c, 'yard') >= 2 ? 3 : 2);
  const drillable = (s) => !s.common && !s.ult && (s.mod !== undefined || !!s.heal || s.stress < 0);
  // 훈련한 만큼 세진 기술. x는 마을이나 탐험
  function tuned(x, h, id) {
    const s = D.SKILLS[id], n = on(x, 'train') && h && h.train ? h.train[id] || 0 : 0;
    if (!n) return s;
    const t = Object.assign({}, s);
    if (s.mod !== undefined) { t.mod = s.mod + 0.08 * n; t.acc = s.acc + 3 * n; }
    if (s.heal) t.heal = s.heal.map((v) => Math.round(v * (1 + 0.12 * n)) + (v < 6 && n > 1 ? 1 : 0));
    if (s.side !== 'foe' && s.stress < 0) t.stress = s.stress - 2 * n;
    return t;
  }

  // --- 야영: 여유 3을 나눠 쓴다 ---
  const GENERAL = 2;
  const CAMP = {
    gate: { label: '불침번을 선다', hint: '다음 두 전투 동안 전원 방어 +10%', fx: { camp: { prot: 0.1 } } },
    knight: { label: '무용담을 늘어놓는다', hint: '다음 두 전투 동안 전원 피해 +12%', fx: { camp: { dmg: 0.12 } } },
    brawler: { label: '뭉친 어깨를 풀어 준다', hint: '가장 많이 다친 동료 체력 +12', fx: { low: { hp: 12 } } },
    hook: { label: '뱃노래를 부른다', hint: '전원 스트레스 −8', fx: { stressAll: -8 } },
    rogue: { label: '발소리를 죽인다', hint: '다음 두 전투 동안 전원 회피 +8', fx: { camp: { dodge: 8 } } },
    archer: { label: '앞길을 살피고 온다', hint: '남은 방과 통로에 무엇이 있는지 모두 안다', fx: { map: 1 } },
    lamp: { label: '심지를 다듬는다', hint: '등불 +25', fx: { light: 25 } },
    sew: { label: '상처를 덧대어 꿰맨다', hint: '전원 체력 +5', fx: { hpAll: 5 } },
    priest: { label: '고해를 듣는다', hint: '가장 지친 동료 스트레스 −25', fx: { tired: { stress: -25 } } },
    tuner: { label: '박자를 맞춘다', hint: '다음 두 전투 동안 전원 치명타 +5, 속도 +2', fx: { camp: { crit: 5, speed: 2 } } },
  };
  const resting = (run) => run.event && run.event.id === 'rest' && on(run, 'camp');
  const loops = (run) => run.event.id === 'lab_dig' || resting(run);
  const tent = (run) => (run.event.camp = run.event.camp || { left: 3, used: [], notes: [] });
  const digView = Lab.view;
  Lab.view = (run) => {
    if (!resting(run)) return digView(run);
    const t = tent(run), ev = D.EVENTS.rest, choice = (id, cost, c) => Object.assign({}, c, { id, cost, hint: `여유 ${cost} · ${c.hint}`, why: t.used.includes(id) ? '이미 했다' : t.left < cost ? '여유가 모자라다' : '' });
    const jobs = [...new Set(run.party.map((h) => h.key))].filter((k) => CAMP[k]);
    return Object.assign({}, ev, { title: '모닥불', camp: t, text: t.used.length ? t.notes.join(' · ') : ev.text, choices: ev.choices.map((c, i) => choice('g' + i, GENERAL, c))
      .concat(jobs.map((k) => choice(k, 1, Object.assign({ role: k }, CAMP[k]))), { id: 'end', label: '불을 끄고 일어난다', hint: t.left ? `남은 여유 ${t.left}은 사라진다` : '푹 쉬었다', fx: {} }) });
  };
  // 되풀이하는 사건의 한 걸음. 끝나면 결과를, 이어지면 null을 돌려준다
  function step(run, i, choice, apply) {
    if (!resting(run)) {
      const d = Lab.dig(run, i);
      return d && { text: d.text, notes: apply(d.fx).notes, good: d.good };
    }
    const t = tent(run);
    if (choice.id === 'end') return { text: t.used.length ? '재를 덮고 일어섰다. 다들 아쉬우면서 안 그런 척, 불씨를 돌아보지 않았다.' : '앉지도 않고 지나쳤다. 모닥불이 조금 서운했을 것 같다.', notes: t.notes, good: true, rested: true };
    t.used.push(choice.id); t.left -= choice.cost;
    t.notes.push(...apply(choice.fx, choice.role).notes);
    return null;
  }
  const baseRun = Lab.runMod;
  Lab.runMod = (run, key) => baseRun(run, key) + (run.camp && run.camp.left > 0 ? run.camp.mod[key] || 0 : 0);
  function warm(run, mod) { // 여럿이 거들면 더해진다
    const m = Object.assign({}, run.camp && run.camp.left > 0 ? run.camp.mod : {});
    for (const k in mod) m[k] = (m[k] || 0) + mod[k];
    run.camp = { mod: m, left: 2 };
  }
  const cool = (run) => { if (run.camp && run.camp.left > 0) run.camp.left--; };

  // --- 병 ---
  const ILLS = {
    cough: { name: '소금 기침', desc: '명중 −6', mod: { acc: -6 } },
    boil: { name: '따개비 부스럼', desc: '회피 −6', mod: { dodge: -6 } },
    tongue: { name: '검은 혀', desc: '받는 스트레스 +15%', mod: { stressTaken: 0.15 } },
    lung: { name: '물먹은 폐', desc: '속도 −2', mod: { speed: -2 } },
    chill: { name: '뼈 시림', desc: '피해 −10%', mod: { dmg: -0.1 } },
    dream: { name: '낮잠꼬대', desc: '치명타 −4', mod: { crit: -4 } },
  };
  const baseHero = Lab.heroMod, baseAbout = Lab.about;
  Lab.heroMod = (b, h, key) => baseHero(b, h, key) + (on(b.run, 'ill') && h.ill ? ILLS[h.ill].mod[key] || 0 : 0);
  Lab.about = (x, h) => baseAbout(x, h).concat(on(x, 'ill') && h.ill ? [[ILLS[h.ill].name, `병: ${ILLS[h.ill].desc}`, true]] : [], on(x, 'train') && h.train ? Object.keys(h.train).map((k) => [`${D.SKILLS[k].name} ${'Ⅰ Ⅱ Ⅲ'.split(' ')[h.train[k] - 1]}`, '훈련한 기술']) : []);

  // --- 외바퀴 행상 ---
  const owned = (c) => c.trinkets.concat(c.roster.map((h) => h.trinket).filter(Boolean));
  function stock(c, rng) {
    c.wagon = [];
    if (!on(c, 'wagon') || !on(c, 'trinket') || c.night % 3) return false;
    const left = Object.keys(Lab.TRINKETS).filter((k) => !owned(c).includes(k));
    while (c.wagon.length < 3 && left.length) c.wagon.push({ id: left.splice(rng.int(0, left.length - 1), 1)[0], price: 38 + rng.int(0, 4) * 4 });
    return c.wagon.length > 0;
  }

  // --- 흐름에 얹기 ---
  const base = { ready: Lab.ready, pack: Lab.pack, settle: Lab.settle };
  Lab.ready = (c) => {
    base.ready(c);
    if (!c.mats) c.mats = { wood: 0, iron: 0, plan: 0 };
    if (!c.wagon) c.wagon = [];
    for (const k in c.built) c.built[k] = +c.built[k];
    return c;
  };
  Lab.pack = (c, run) => {
    base.pack(c, run);
    run.mats = { wood: 0, iron: 0, plan: 0 };
    if (!run.well && run.expedition !== 'shallow') run.power *= TOWN_WEIGHT;
    if (lv(c, 'gate') >= 1) run.map.rooms.forEach((r) => { if (r.kind === 'rest' || r.kind === 'elite') r.known = true; });
    if (lv(c, 'gate') >= 2) run.light = 100;
    if (lv(c, 'shop') >= 3) { run.items.oil++; run.items.bandage++; }
  };
  Lab.settle = (c, run, back, dead, rng) => {
    const lines = base.settle(c, run, back, dead, rng);
    if (back.length && run.mats && matText(run.mats)) {
      for (const k in run.mats) c.mats[k] += run.mats[k];
      lines.push({ text: `자재: ${matText(run.mats)}. 마을 위쪽의 「증축」에서 쓴다.` });
    }
    if (on(c, 'ill') && run.stats.wins) back.forEach((h) => {
      if (h.ill || !rng.chance(8 + (h.hp < h.maxHp * 0.4 ? 14 : 0))) return;
      h.ill = rng.pick(Object.keys(ILLS));
      lines.push({ bad: true, text: `${josa(h.name, '이', '가')} 병을 얻어 왔다: ${ILLS[h.ill].name} (${ILLS[h.ill].desc}). 치료소에서 고친다.` });
    });
    return lines;
  };
  // 밤이 지날 때 건물이 하는 일
  function dawn(c, away, rng) {
    const lines = [];
    if (lv(c, 'clinic') >= 3) {
      const h = c.roster.find((o) => o.cracks.length) || (on(c, 'ill') && c.roster.find((o) => o.ill));
      if (h) {
        if (h.cracks.length) { h.cracks = []; h.stress = Math.min(h.stress, 60); lines.push({ text: `치료소가 밤새 ${josa(h.name, '을', '를')} 돌봤다. 이제 제정신이 돌아왔다.` }); }
        else { h.ill = null; lines.push({ text: `치료소가 밤새 ${h.name}의 병을 고쳤다.` }); }
      }
    }
    if (lv(c, 'yard') >= 3) c.roster.forEach((h) => { if (!away.includes(h.uid)) { h.trips++; if (on(c, 'rank')) Lab.offer(h, rng); } });
    if (stock(c, rng)) lines.push({ text: '외바퀴 행상이 잡화점 앞에 수레를 세웠다. 장신구는 오늘 하루만 판다.' });
    return lines;
  }

  Object.assign(D.ICON, { wood: 'planks', iron: 'scrap', plan: 'blueprint' });
  Object.assign(Lab, { CAMP, MATS, BUILD, TOP, lv, nextUp, lacking, raise, SWAPS, trade, salvage, matText, DRILL, drillMax, drillable, tuned, loops, step, warm, cool, ILLS, dawn });
})(typeof window !== 'undefined' ? window : globalThis);
