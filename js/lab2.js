// 실험실 2차: 비장의 한 수, 동행 짐승, 숙적, 적 도감, 흔들리는 갱도. 자료와 규칙이 여기 모여 있다.
// lab.js의 목록에 얹으므로, 빼기로 한 것은 여기서 지우고 index.html에서 빼면 된다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, on = Lab.on;

  Object.assign(Lab.LIST, {
    rush: { name: '비장의 한 수', icon: 'u_knight', desc: '치명타와 처치로 기세를 모아 가득 차면, 직업마다 다른 큰 기술을 한 번 쓴다.', where: '전투의 맨 오른쪽 기술' },
    pet: { name: '동행 짐승', icon: 'pet_cat', desc: '짐승 한 마리가 따라다니며 싸움을 거든다. 던전에서 만나 데려온다.', where: '여관, 전투, 던전의 사건' },
    nemesis: { name: '숙적', icon: 'poster', desc: '달아난 적이 이름을 얻고 더 강해져 돌아온다. 못 잡으면 탐험마다 더 자란다.', where: '봉인의 틈, 던전 지도' },
    dex: { name: '적 도감', icon: 'book', desc: '같은 적을 여러 번 쓰러뜨리면 약점을 알아내 그 적에게 피해가 오르고 은화도 받는다.', where: '마을 위쪽의 「도감」' },
    dig: { name: '흔들리는 갱도', icon: 'dig', desc: '팔수록 은화가 커지고 무너질 위험도 커진다. 언제 멈출지 정한다.', where: '던전의 사건' },
  });
  Object.assign(Lab.WEIGHT, { rush: 0.08, pet: 0.015, dex: 0.02 });

  // --- 비장의 한 수: 기세 100이면 직업마다 하나 ---
  const ALL = [1, 2, 3, 4];
  const ult = (s) => Object.assign({ ult: true, from: ALL, aoe: false }, s);
  Object.assign(D.SKILLS, {
    u_gate: ult({ name: '문짝째 던지기', side: 'foe', ranks: [1, 2], aoe: true, mod: 0.3, acc: 100, crit: 8, stun: 140, desc: '앞의 두 적에게 문짝을 통째로 던져 기절시킨다.' }),
    u_knight: ult({ name: '산 가르기', side: 'foe', ranks: [1, 2, 3], mod: 1.5, acc: 105, crit: 20, desc: '대검에 온몸을 실어 한 적을 가른다.' }),
    u_brawler: ult({ name: '숨도 안 쉬고', side: 'foe', ranks: [1, 2], mod: -0.35, acc: 100, crit: 10, hits: 5, desc: '한 적을 다섯 번 때린다.' }),
    u_hook: ult({ name: '모조리 끌어내기', side: 'foe', ranks: ALL, aoe: true, mod: -0.1, acc: 100, crit: 6, bleed: [3, 3, 140], desc: '사슬을 크게 휘둘러 모든 적을 찢는다.' }),
    u_rogue: ult({ name: '그림자 셋', side: 'foe', ranks: ALL, mod: -0.05, acc: 105, crit: 22, hits: 3, desc: '어느 자리의 적이든 급소를 세 번 찌른다.' }),
    u_archer: ult({ name: '하늘 가득', side: 'foe', ranks: ALL, aoe: true, mod: 0, acc: 100, crit: 12, mark: 2, desc: '모든 적에게 화살을 쏟고 표식을 남긴다.' }),
    u_lamp: ult({ name: '여기가 새벽이다', side: 'foe', ranks: ALL, aoe: true, mod: 0.05, acc: 105, crit: 8, light: 20, desc: '모든 적을 태우고 등불을 20 되살린다.' }),
    u_sew: ult({ name: '한 땀에 모두', side: 'ally', ranks: ALL, aoe: true, heal: [11, 15], cure: true, desc: '모두를 한 번에 꿰맨다. 출혈과 부식도 멎는다.' }),
    u_priest: ult({ name: '천 개의 촛불', side: 'ally', ranks: ALL, aoe: true, heal: [6, 8], stress: -18, desc: '모두의 상처와 마음을 함께 달랜다.' }),
    u_tuner: ult({ name: '첫 울림', side: 'ally', ranks: ALL, aoe: true, stress: -10, buff: [['dmg', 0.3, 3], ['speed', 4, 3], ['crit', 8, 3]], desc: '모두의 피해, 속도, 치명타가 세 차례 동안 크게 오른다.' }),
  });
  const FULL = 100, GAIN = { crit: 14, kill: 11, hurt: 6, door: 14 };
  const ultOf = (run, h) => (on(run, 'rush') && D.SKILLS['u_' + h.key] ? 'u_' + h.key : null);
  // 기세를 더한다. 막 가득 찼으면 true
  function gain(run, why) {
    if (!on(run, 'rush')) return false;
    const was = run.rush || 0;
    run.rush = Math.min(FULL, was + GAIN[why]);
    return was < FULL && run.rush >= FULL;
  }

  // --- 동행 짐승: 라운드가 시작될 때 가끔 거든다 ---
  const PETS = {
    cat: { name: '등불 고양이', nick: '심지', act: { stress: -7 }, pct: 40, does: '몸을 비빈다', desc: '가장 지친 동료의 스트레스 −7' },
    crow: { name: '외눈 까마귀', nick: '세금', act: { mark: 2 }, pct: 45, does: '적의 머리 위를 맴돈다', desc: '체력이 가장 많은 적에게 표식' },
    toad: { name: '소금 두꺼비', nick: '연고', act: { heal: 4 }, pct: 40, does: '상처를 핥는다', desc: '가장 다친 동료의 체력 +4' },
    dog: { name: '세 다리 들개', nick: '넷째', act: { bite: [3, 6] }, pct: 45, does: '물어뜯는다', desc: '맨 앞의 적에게 피해 3–6' },
    coon: { name: '주머니 너구리', nick: '이자', act: { silver: 3 }, pct: 45, does: '적의 주머니를 뒤진다', desc: '은화 +3' },
  };
  D.EVENTS.lab_pet = { title: '따라오는 발소리', prop: 'sacks', lab: true,
    text: '아까부터 발소리가 하나 많다. 돌아보니 짐승 한 마리가 멈춰 서서 딴청을 피운다.',
    choices: [
      { label: '붕대를 감아 준다', hint: '붕대 −1 · 새 짐승이 따라온다', need: 'bandage', fx: { item: { bandage: -1 }, pet: 1 }, result: '짐승은 고맙다는 말 대신 맨 앞에 섰다. 길은 모르는 눈치다.' },
      { label: '손을 내민다', hint: '55% 새 짐승이 따라온다 · 실패하면 한 사람 체력 −5', chance: 55, fx: { pet: 1 }, result: '냄새를 한참 맡더니 옆에 앉았다. 합격인 모양이다.', bad: { one: { hp: -5 } }, badResult: '{name}의 손을 물고 달아났다. 발소리는 다시 맞아떨어졌다.' },
      { label: '모른 척한다', hint: '아무 일도 없다', fx: {}, result: '모퉁이를 돌자 발소리가 멎었다.' },
    ] };
  // 아직 없는 짐승 하나를 데려온다
  function adopt(run) {
    const left = Object.keys(PETS).filter((k) => !(run.pets || []).includes(k));
    if (!left.length) return null;
    const id = run.rng.pick(left);
    run.pets = (run.pets || []).concat(id);
    if (!run.pet) run.pet = id;
    return id;
  }

  // --- 숙적: 달아난 적 하나가 자라서 돌아온다 ---
  const TITLES = ['두 번 죽은', '귀 잘린', '절뚝이는', '이름을 외는', '웃다 만', '빚 받으러 온', '목이 쉰', '셈이 빠른'];
  const GRUDGE = ['너희 냄새. 잊을 리가.', '지난번엔 내가 봐준 거다.', '찾았다. 넷 다.', '아직도 아프다. 너희도 그래야지.', '이번엔 문을 잠가 뒀다.'];
  const foeName = (n) => `${n.title} ${D.FOES[n.key].name}`;
  const small = (key) => !D.FOES[key].big && !D.FOES[key].boss && !D.FOES[key].size;
  // 싸움이 끝난 뒤: 이겼으면 가끔, 졌거나 물러났으면 반드시 하나가 살아 나간다
  function slip(run, b) {
    if (!on(run, 'nemesis') || run.well || run.foe || run.escaped || b.enc.boss) return null;
    if (b.over === 'win' && !run.rng.chance(30)) return null;
    const can = b.enc.foes.filter(small);
    if (!can.length) return null;
    run.escaped = { key: run.rng.pick(can), title: run.rng.pick(TITLES), lv: 1 };
    return run.escaped;
  }
  // 떠날 때: 보통 전투가 있는 곳 하나에 숨어 있다. 지도에는 처음부터 보인다
  function lay(c, run) {
    if (!on(c, 'nemesis') || !c.nemesis || run.well) return;
    const spots = run.map.rooms.concat(run.map.halls).filter((s) => s.kind === 'battle' && D.ENCOUNTERS[s.id].foes.every(small));
    if (!spots.length) return;
    run.foe = Object.assign({}, c.nemesis);
    Object.assign(run.rng.pick(spots), { nem: true, known: true });
  }
  // 전투가 만들어진 뒤 숙적을 끼워 넣는다
  function haunt(b, spot) {
    if (!spot || !spot.nem || !b.run.foe || b.run.nemDead) return null;
    const n = b.run.foe, d = D.FOES[n.key];
    const fit = (r) => d.skills.filter((k) => D.FOE_SKILLS[k].w > 0 && D.FOE_SKILLS[k].from.includes(r)).length;
    let i = b.foes.findIndex((f) => f.key === n.key);
    if (i < 0) { // 같은 무리가 없으면 제 기술을 가장 많이 쓸 자리를 차지한다
      i = b.foes.reduce((best, _, k) => (fit(k + 1) > fit(best + 1) ? k : best), 0);
      const old = b.foes[i];
      b.foes[i] = Object.assign({}, old, { key: n.key, speed: d.speed, dodge: d.dodge, prot: d.prot, res: d.res, mutant: undefined, st: Object.assign({}, old.st, { mods: [] }) });
    }
    const f = b.foes[i];
    f.name = foeName(n);
    f.nem = n.lv;
    f.title = n.title; // 전투 칸은 좁아서 별명만 적는다
    f.hp = f.maxHp = Math.round(d.hp * (b.run.power || 1) * (1.5 + 0.2 * n.lv));
    f.speed = d.speed + 1;
    f.st.mods.push({ k: 'dmg', v: 0.05 + 0.05 * n.lv, t: 999 });
    return f;
  }
  const bounty = (lv) => 20 + 10 * lv;

  // --- 적 도감 ---
  const STEP = 0.06;
  const steps = (key) => (small(key) ? [4, 12, 24] : [1, 2, 4]);
  const level = (dex, key) => steps(key).filter((n) => (dex[key] || 0) >= n).length;
  const study = (run, key) => (on(run, 'dex') && run.dex && key ? level(run.dex, key) * STEP : 0);
  const weak = (key) => Object.entries(D.FOES[key].res).sort((a, b) => a[1] - b[1])[0][0];

  // --- 흔들리는 갱도: 멈출 때를 정하는 내기 ---
  const DIG = [[6, 5], [8, 14], [11, 24], [15, 34], [20, 44], [28, 54]]; // [은화, 무너질 확률]
  D.EVENTS.lab_dig = { title: '흔들리는 갱도', prop: 'dig', lab: true,
    text: '무너진 갱도 틈으로 은화가 보인다. 버팀목은 삐걱거리고, 곡괭이는 누가 두고 갔다. 그 누가 아직 안에 있을지도 모른다.',
    choices: [
      { label: '더 판다', dig: true, hint: '', fx: {} },
      { label: '챙겨서 나간다', hint: '', fx: {} },
    ] };
  const digging = (run) => (run.event.dig = run.event.dig || { n: 0, pot: 0 });
  // 화면에 보여 줄 사건: 갱도는 팔 때마다 글이 바뀐다
  function view(run) {
    const ev = D.EVENTS[run.event.id];
    if (run.event.id !== 'lab_dig') return ev;
    const g = digging(run), next = DIG[g.n], say = ['', '흙이 조금 쏟아졌다.', '버팀목 하나가 금 가는 소리를 냈다.', '천장이 낮아진 것 같다. 기분 탓은 아니다.', '안쪽에서 누가 그만하라고 한 것 같다.', '버팀목이 이제 소리도 내지 않는다.', '더 팔 곳이 없다. 나갈 구멍도 얼마 안 남았다.'];
    return Object.assign({}, ev, { text: g.n ? `${say[g.n]} 지금까지 은화 ${g.pot}개를 캤다.` : ev.text, choices: [
      Object.assign({}, ev.choices[0], { label: g.n ? '더 판다' : '파 본다', hint: next ? `은화 +${next[0]} · 무너질 확률 ${next[1]}%` : '더 팔 곳이 없다' }),
      Object.assign({}, ev.choices[1], { label: g.n ? '챙겨서 나간다' : '그냥 지나간다', hint: g.n ? `은화 +${g.pot}` : '아무 일도 없다' }),
    ] });
  }
  const digOver = (run) => digging(run).n >= DIG.length;
  // 끝났으면 { fx, text, good }, 더 팔 수 있으면 null
  function dig(run, i) {
    const g = digging(run);
    if (i === 1) return { fx: g.pot ? { silver: g.pot } : {}, text: g.pot ? '나오자마자 뒤에서 갱도가 주저앉았다. 셈이 맞았다.' : '곡괭이는 다음 사람 몫으로 두었다.', good: true };
    const [n, risk] = DIG[g.n];
    if (run.rng.chance(risk)) return { fx: { hpAll: -4, stressAll: 6 }, text: `갱도가 무너졌다. ${g.pot ? `캐낸 은화 ${g.pot}개는 도로 묻혔다.` : '캐낸 것은 먼지뿐이다.'}`, good: false };
    g.n++; g.pot += n;
    return null;
  }

  // 「이름」 뒤에 맞는 조사
  const quote = (name, a, b) => `「${name}」${YD.util.josa(name, a, b).slice(name.length)}`;

  // --- lab.js의 흐름에 얹기 ---
  const base = { ready: Lab.ready, pack: Lab.pack, settle: Lab.settle };
  Lab.ready = (c) => {
    base.ready(c);
    for (const k in Lab.LIST) if (c.lab[k] === undefined) c.lab[k] = true; // 새 콘텐츠는 켜 둔다
    const more = { pets: ['cat'], pet: 'cat', nemesis: null, dex: {} };
    for (const k in more) if (c[k] === undefined) c[k] = more[k];
    return c;
  };
  Lab.pack = (c, run) => {
    base.pack(c, run);
    run.slain = {};
    if (on(c, 'rush')) run.rush = 0;
    if (on(c, 'dex')) run.dex = Object.assign({}, c.dex);
    if (on(c, 'pet')) { run.pet = c.pet; run.pets = c.pets.slice(); }
    lay(c, run);
    if (run.well) return;
    // 사건 방이 모두 실험실 것이 되지는 않게 하나는 남긴다
    const spots = run.map.rooms.concat(run.map.halls).filter((s) => s.kind === 'event' && !/^lab_/.test(s.id));
    const ids = [on(c, 'dig') && 'lab_dig', on(c, 'pet') && c.pets.length < Object.keys(PETS).length && 'lab_pet'].filter(Boolean);
    while (ids.length && spots.length > 1) spots.splice(run.rng.int(0, spots.length - 1), 1)[0].id = ids.splice(run.rng.int(0, ids.length - 1), 1)[0];
  };
  Lab.settle = (c, run, back, dead, rng) => {
    const lines = base.settle(c, run, back, dead, rng);
    if (back.length && run.pets && on(c, 'pet')) {
      const fresh = run.pets.filter((k) => !c.pets.includes(k));
      c.pets.push(...fresh);
      fresh.forEach((k) => lines.push({ text: `${PETS[k].name} ${quote(PETS[k].nick, '이', '가')} 마을까지 따라왔다. 여관에서 데려갈 짐승을 고른다.` }));
      if (!c.pet && fresh.length) c.pet = fresh[0];
    }
    if (on(c, 'dex') && back.length) for (const k in run.slain || {}) {
      const was = level(c.dex, k);
      c.dex[k] = (c.dex[k] || 0) + run.slain[k];
      const up = level(c.dex, k) - was;
      if (up) { c.silver += up * 10; lines.push({ text: `도감: ${D.FOES[k].name}의 약점을 알아냈다. 이 적에게 피해 +${Math.round(level(c.dex, k) * STEP * 100)}%, 은화 +${up * 10}` }); }
    }
    if (on(c, 'nemesis') && !run.well) {
      if (run.foe && run.nemDead) c.nemesis = null;
      else if (run.foe && run.stats.wins && c.nemesis && c.nemesis.lv < 5) { c.nemesis.lv++; lines.push({ bad: true, text: `숙적 ${quote(foeName(c.nemesis), '이', '가')} 아직 살아 있다. 더 강해졌다 (${c.nemesis.lv}단계)` }); }
      if (run.escaped && !c.nemesis) { c.nemesis = run.escaped; lines.push({ bad: true, text: `살아 나간 적이 이름을 얻었다: 숙적 「${foeName(c.nemesis)}」. 다음 탐험에서 기다린다. 현상금 은화 ${bounty(1)}` }); }
    }
    return lines;
  };

  Object.assign(Lab, { FULL, PETS, GRUDGE, DIG, STEP, ultOf, gain, adopt, foeName, slip, haunt, bounty, steps, level, study, weak, view, digOver, dig });
})(typeof window !== 'undefined' ? window : globalThis);
