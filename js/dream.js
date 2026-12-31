// 번외 던전 「유품의 꿈」: 아홉 층을 내려가며 기억(버프)을 모으고, 갈래를 엮어 마지막 적을 쓰러뜨린다. DOM을 모릅니다. (화면은 dream-ui.js)
// 꿈속의 일이라 용병도 장비도 잃지 않는다: 캠페인을 통째로 베껴 그 안에서 싸우고, 깨어나면 버린다. 날짜도 지나지 않는다
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, K = YD.camp, T = YD.town, R = YD.run, B = YD.battle, C = () => YD.battle.core, { josa, clamp, makeRng } = YD.util;
  const LAST = 9, MID = 5, SET = 3, DIM = 50, LIT = 50; // DIM: 어둡다, LIT: 밝다
  const pct = (v) => `${Math.round(v * 100)}%`;

  // ---------- 기억 ----------
  // 갈래: set은 서로 다른 기억 SET개를 모으면 켜지는 효과
  const FAM = {
    blade: { name: '칼날', set: '치명타를 내면 그 피해의 절반만큼 한 번 더 피해를 준다' },
    parry: { name: '반격', set: '반격이 맞으면 반격 자세가 풀리지 않는다' },
    brink: { name: '사경', set: '전투마다 한 번, 죽을 순간에 버틴다' },
    blood: { name: '출혈', set: '출혈 중인 적은 받는 피해 +25%' },
    rust: { name: '부식', set: '턴이 시작될 때 모든 적에게 부식' },
    dark: { name: '어둠', set: `등불 ${DIM} 미만이면 턴마다 행동력 +1, 받는 피해 −15%` },
    lamp: { name: '등불', set: `등불 ${LIT} 이상이면 받는 피해 −20%` },
    guard: { name: '방패', set: '받는 피해 −22%' },
    dice: { name: '주사위', set: '턴마다 주사위 1개: 1·2 행동력 +1, 3·4 모두 회복, 5·6 모든 적에게 피해' },
    bond: { name: '동료', set: '치유받은 사람은 2턴 동안 피해 +20%' },
  };
  // [갈래, 이름, [값, 강화한 값], 설명(값, run), 처음에는 잠겨 있나]
  const LIST = {
    b_edge: ['blade', '벼린 날', [0.12, 0.2], (v) => `모두 피해 +${pct(v)}`],
    b_vital: ['blade', '급소를 아는 손', [8, 13], (v) => `모두 치명타 +${v}`],
    b_first: ['blade', '첫 칼', [0.35, 0.55], (v) => `첫 턴에 피해 +${pct(v)}`],
    b_end: ['blade', '숨통 끊기', [0.25, 0.4], (v) => `체력이 절반 이하인 적에게 피해 +${pct(v)}`],
    b_big: ['blade', '거인 사냥', [0.2, 0.32], (v) => `강적과 우두머리에게 피해 +${pct(v)}`, 1],
    b_chain: ['blade', '이어 베기', [1, 2], (v) => `적을 쓰러뜨리면 행동력 +1 (턴마다 ${v}번)`, 1],

    p_back: ['parry', '되갚는 칼', [0.5, 0.85], (v) => `반격 피해 +${pct(v)}`],
    p_open: ['parry', '겨눈 칼끝', [2, 4], (v) => (v > 3 ? '전투를 시작할 때 모두 반격 자세' : '전투를 시작할 때 전열이 반격 자세')],
    p_thorn: ['parry', '가시 돋친 갑옷', [0.35, 0.55], (v) => `맞으면 받은 피해의 ${pct(v)}를 돌려준다`],
    p_rage: ['parry', '맞을수록', [0.08, 0.13], (v) => `맞을 때마다 그 사람의 피해 +${pct(v)} (5번까지)`],
    p_stand: ['parry', '물러서지 않는 발', [0.18, 0.28], (v) => `반격 자세인 동안 방어 +${pct(v)}`, 1],
    p_debt: ['parry', '피의 빚', [5, 9], (v) => `반격으로 적을 쓰러뜨리면 모두 체력 +${v}`, 1],

    d_wrath: ['brink', '벼랑 끝의 힘', [0.2, 0.33], (v) => `사경인 동료가 있으면 모두 피해 +${pct(v)}`],
    d_breath: ['brink', '질긴 숨', [10, 20], (v) => `사경 주사위 +${v / 10}`],
    d_flame: ['brink', '마지막 불꽃', [0.35, 0.65], (v) => `사경인 사람의 피해 +${pct(v)}`],
    d_burst: ['brink', '쓰러지며 벤 칼', [7, 12], (v, r) => `누가 사경에 빠지면 모든 적에게 피해 ${scale(r, v)}`],
    d_rise: ['brink', '다시 일어서기', [0.3, 0.5], (v) => `전투마다 한 번, 사경에 빠질 순간에 체력 ${pct(v)}로 버틴다`, 1],
    d_calm: ['brink', '두 번째 숨', [0.12, 0.2], (v) => `전투가 끝날 때 체력이 1인 사람도 ${pct(v)}까지 일어난다`, 1],

    r_saw: ['blood', '톱니 날', [40, 65], (v, r) => `공격이 맞으면 ${v}% 확률로 출혈 ${scale(r, 2)}×2턴`],
    r_deep: ['blood', '벌어진 상처', [0.2, 0.33], (v) => `출혈 중인 적에게 피해 +${pct(v)}`],
    r_scent: ['blood', '피 냄새', [12, 20], (v) => `출혈 중인 적에게 치명타 +${v}`],
    r_drink: ['blood', '목마른 칼', [2, 4], (v) => `출혈 중인 적을 맞히면 체력 +${v}`],
    r_thick: ['blood', '깊은 흉터', [1, 2], (v, r) => `기술이 거는 출혈 피해 +${scale(r, v)}`, 1],
    r_spread: ['blood', '옮겨붙는 피', [1, 2], (v) => (v > 1 ? '출혈 중인 적이 쓰러지면 모든 적에게 출혈이 옮는다' : '출혈 중인 적이 쓰러지면 다른 적 하나에게 출혈이 옮는다'), 1],

    u_tip: ['rust', '녹슨 칼끝', [40, 65], (v, r) => `공격이 맞으면 ${v}% 확률로 부식 ${scale(r, 2)}×2턴`],
    u_weak: ['rust', '삭은 손목', [0.12, 0.2], (v) => `부식 중인 적의 피해 −${pct(v)}`],
    u_soft: ['rust', '무른 갑옷', [0.18, 0.3], (v) => `부식 중인 적이 받는 피해 +${pct(v)}`],
    u_many: ['rust', '번지는 녹', [0.07, 0.11], (v) => `부식 중인 적 하나마다 모두 피해 +${pct(v)}`],
    u_strong: ['rust', '독한 녹', [1, 2], (v, r) => `기술이 거는 부식 피해 +${scale(r, v)}`, 1],
    u_corpse: ['rust', '삭아 없어진 몸', [3, 5], (v, r) => `적이 시체를 남기지 않고, 쓰러지면 옆 적에게 부식 ${scale(r, v)}×2턴`, 1],

    k_power: ['dark', '어둠의 힘', [0.34, 0.52], (v) => `등불 ${DIM} 미만이면 피해 +${pct(v)}`],
    k_eye: ['dark', '밤눈', [10, 16], (v) => `등불 ${DIM} 미만이면 치명타 +${v}`],
    k_step: ['dark', '그림자 걸음', [10, 16], (v) => `등불 ${DIM} 미만이면 회피 +${v}`],
    k_snuff: ['dark', '불 끄는 손', [14, 24], (v) => `전투마다 등불 −${v}, 모두 스트레스 −${v / 2}`],
    k_leap: ['dark', '먼저 덮친 밤', [1, 2], (v) => `등불 ${DIM} 미만이면 첫 턴 행동력 +${v}`, 1],
    k_sip: ['dark', '어둠을 마신 칼', [7, 12], (v) => `등불 ${DIM} 미만에서 적을 쓰러뜨리면 그 사람 체력 +${v}`, 1],

    l_bright: ['lamp', '환한 칼', [0.18, 0.28], (v) => `등불 ${LIT} 이상이면 피해 +${pct(v)}`],
    l_oil: ['lamp', '아낀 기름', [12, 20], (v) => `전투를 시작할 때 등불 +${v}`],
    l_warm: ['lamp', '따뜻한 빛', [2, 3], (v) => `등불 ${LIT} 이상이면 턴마다 모두 체력 +${v}`],
    l_glare: ['lamp', '눈부심', [8, 13], (v) => `등불 ${LIT} 이상이면 적의 명중 −${v}`],
    l_calm: ['lamp', '함께 켠 불', [2, 4], (v) => `턴마다 모두 스트레스 −${v}`, 1],
    l_reveal: ['lamp', '숨을 곳이 없다', [1, 2], (v) => `전투를 시작할 때 적 ${v > 1 ? '모두' : '하나'}에게 표식`, 1],

    g_hide: ['guard', '두꺼운 가죽', [0.1, 0.16], (v) => `모두 방어 +${pct(v)}`],
    g_body: ['guard', '버티는 몸', [0.15, 0.25], (v) => `모두 최대 체력 +${pct(v)}`],
    g_wall: ['guard', '맞댄 방패', [0.2, 0.32], (v) => `전투 첫 2턴 동안 모두 방어 +${pct(v)}`],
    g_last: ['guard', '굳은 결심', [0.15, 0.25], (v) => `체력이 절반 미만이면 방어 +${pct(v)}`],
    g_bash: ['guard', '방패로 밀기', [0.8, 1.2], (v) => `방어의 ${pct(v)}만큼 피해 증가`, 1],
    g_rest: ['guard', '쉬는 숨', [0.25, 0.4], (v) => `전투가 끝나면 잃은 체력의 ${pct(v)} 회복`, 1],

    c_again: ['dice', '다시 던진 주사위', [1, 2], (v) => `실패한 사경 주사위를 다시 던진다 (전투마다 ${v}번)`],
    c_start: ['dice', '운수 좋은 날', [4, 3], (v) => `전투마다 주사위 1개: ${v} 이상이면 첫 턴 행동력 +2`],
    c_slip: ['dice', '빗나간 칼', [7, 12], (v) => `모두 회피 +${v}`],
    c_joy: ['dice', '겹친 행운', [2, 4], (v) => `치명타를 내면 모두 체력 +${v}`],
    c_more: ['dice', '넓은 소매', [1, 2], (v) => `버프를 고를 때 후보 +${v}`, 1],
    c_turn: ['dice', '뒤집은 패', [1, 2], (v) => `층마다 후보를 ${v}번 바꿀 수 있다`, 1],

    a_four: ['bond', '어깨를 맞대고', [0.13, 0.21], (v) => `넷이 모두 서 있으면 피해 +${pct(v)}`],
    a_left: ['bond', '남은 사람의 몫', [0.3, 0.5], (v) => `쓰러진 동료 하나마다 피해 +${pct(v)}`],
    a_heal: ['bond', '약손', [0.25, 0.42], (v) => `치유량 +${pct(v)}`],
    a_ear: ['bond', '들어 주는 귀', [0.22, 0.38], (v) => `모두 받는 스트레스 −${pct(v)}`],
    a_join: ['bond', '함께 뻗은 칼', [18, 30], (v) => `공격하면 ${v}% 확률로 동료가 협공`, 1],
    a_share: ['bond', '나눠 마신 물', [2, 4], (v) => `동료를 치유하면 나머지도 체력 +${v}`, 1],
  };
  // 유품의 기억: 들고 간 장비 하나가 깨어난다. 세월이 쌓인 장비일수록 세다
  const HEIR = {
    w: { text: (n) => `피해 +${pct(0.2 + n)}, 치명타 +6`, mod: (n) => ({ dmg: 0.2 + n, crit: 6 }) },
    a: { text: (n) => `방어 +${pct(0.12 + n / 2)}, 받는 스트레스 −20%`, mod: (n) => ({ prot: 0.12 + n / 2, stressTaken: -0.2 }) },
    c: { text: (n) => `속도 +2, 회피 +${Math.round(8 + n * 40)}, 치유량 +${pct(0.15 + n)}`, mod: (n) => ({ speed: 2, dodge: Math.round(8 + n * 40), heal: 0.15 + n }) },
  };
  const LV = [null,
    { name: '얕은 꿈', power: 3, step: 0.07, text: '' },
    { name: '깊은 꿈', power: 3.5, step: 0.08, rest: 0.5, text: '쉼터의 회복이 절반으로 준다' },
    { name: '깨지 않는 꿈', power: 3.8, step: 0.085, rest: 0.5, wake: 1, end: 'g_raid', text: '전투마다 적 하나가 깨어나고, 마지막에 모르그라스가 기다린다' }];
  const scale = (run, n) => Math.max(1, Math.round(n * ((run && run.power) || 1)));

  // ---------- 만나는 적 ----------
  const POOL = {
    a: ['shift', 'cart', 'vein', 'kennel', 'mourners', 'stacks'], b: ['bed', 'prowl', 'hedge', 'brood', 'nightshift', 'chainworks', 'drain', 'crew'], c: ['vesper', 'choirloft', 'penance', 'mutiny', 'cargo', 'vault', 'pressure'],
    e1: ['overseer', 'orchard', 'f_haul2', 'f_flood2', 'j_pillar'], e2: ['vigilkeep', 'watch', 'f_moor2', 'f_collector', 'f_guest', 'j_plug', 'j_ringer', 'j_gate'], mid: ['foreman', 'gardener', 'conductor', 'captain', 'lung'],
  };
  const SCENE = { a: ['salt', 'archive'], b: ['garden', 'pump'], c: ['chapel', 'ship'] };
  const band = (n) => (n < 3 ? 'a' : n < 6 ? 'b' : 'c');

  Object.defineProperty(D.EXPEDITIONS, 'dream', { enumerable: false, value: { name: '유품의 꿈', depth: '번외', power: 1, bonus: 0, need: null, info: '버프를 모으며 아홉 층을 내려간다', goal: '아홉 번째 층의 적을 쓰러뜨린다', desc: '오래된 물건도 꿈을 꾼다.', hall: { battle: 0, event: 0 },
    pools: { battle: ['first'], goal: ['boss'], hallBattle: ['drip'], event: ['spring'] }, maps: [{ rooms: ['S 0 1 start', 'G 1 1 goal=boss'], halls: 'S-G' }] } });

  // ---------- 지금 가진 기억 ----------
  const own = (run) => (run.dream ? run.dream.own : {});
  const val = (run, id) => { const l = own(run)[id]; return l ? LIST[id][2][l - 1] : 0; };
  const count = (run, f) => Object.keys(own(run)).filter((id) => LIST[id][0] === f).length;
  const set = (run, f) => !!run.dream && count(run, f) >= SET;
  const text = (id, lv, run) => LIST[id][3](LIST[id][2][lv - 1], run);
  const total = Object.keys(LIST).length;

  // ---------- 캠페인에 남는 것 ----------
  const ready = (c) => { if (!c.dream) c.dream = { n: 0, lv: 1, best: {}, win: {}, open: [], got: {} }; return c.dream; };
  const isOpen = (c) => !!(c.cleared && c.cleared.deep) || c.raids > 0; // 봉인의 문턱까지 뚫은 용병단
  const locked = (c) => Object.keys(LIST).filter((id) => LIST[id][4] && !ready(c).open.includes(id));
  const blocked = (c, lv) => (!isOpen(c) ? '「봉인의 문턱」을 돌파하면 열린다' : lv > ready(c).lv ? `「${LV[lv - 1].name}」을 깨면 열린다` : c.party.length < D.TOWN.partySize ? `네 명을 채워야 한다 (현재 ${c.party.length}명)` : '');

  // ---------- 들어가기 ----------
  function start(c, lv) {
    lv = lv || 1; if (blocked(c, lv)) return null;
    const mine = ready(c); mine.n++;
    const seed = (makeRng(((c.seed || 1) ^ Math.imul(mine.n, 0x9e3779b1)) >>> 0).int(1, 1e9)), z = JSON.parse(JSON.stringify(Object.assign({}, c, { run: undefined }))); // 베낀 용병단
    const party = z.party.map((u) => z.roster.find((h) => h.uid === u));
    party.forEach((h) => { G.sync(h); Object.assign(h, { stress: 0, cracks: [], virtue: null, gloom: 0, st: {}, used: {}, door: false }); delete h.g_by; delete h.g_key; delete h.g_kin; h.hp = h.maxHp; });
    const run = R.newRun(seed, { party, items: { oil: 0, bandage: 2, tea: 1 }, expedition: 'dream' });
    run.g = { tier: 5, mode: c.mode }; run.lore = {}; run.pages = [];
    Object.assign(run, { gm: {}, loot: [], kept: [], left: [], broke: {}, pile: null, pick: null, k0: {} });
    Lab.pack(z, run); if (YD.legacy.depart) YD.legacy.depart(z, run); YD.guild.depart(z, run); YD.tie.mark(run); run.pet = null;
    run.at = run.map.rooms.findIndex((r) => r.kind === 'goal'); run.light = 80; run.phase = 'dream';
    run.dream = { lv, floor: 0, own: {}, heir: null, step: 'heir', offer: heirs(run), paths: [], hp: Object.fromEntries(party.map((h) => [h.uid, h.maxHp])), order: party.map((h) => h.uid), all: Object.keys(LIST).filter((id) => !LIST[id][4] || mine.open.includes(id)), turn: 0, scene: 'deep' };
    power(run);
    return run;
  }
  const power = (run) => { const o = run.dream, l = LV[o.lv]; run.power = l.power * (1 + l.step * Math.max(0, o.floor - 1)) * K.MODES[run.g.mode].power; };
  // 가장 오래 쓴 장비 셋
  function heirs(run) {
    const l = run.party.flatMap((h) => ['w', 'a', 'c'].map((s) => h.gear && h.gear[s] && !h.gear[s].broken && { uid: h.uid, slot: s, id: h.gear[s].id, n: Math.min(0.2, YD.legacy.years(h.gear[s]) / 200), y: YD.legacy.years(h.gear[s]) }).filter(Boolean)).sort((a, b) => b.y - a.y || run.rng.next() - 0.5);
    const out = []; l.forEach((x) => { if (out.length < 3 && !out.some((o) => o.uid === x.uid)) out.push(x); }); return out;
  }
  const itemOf = (run, x) => { const h = run.party.concat(run.fallen).find((o) => o.uid === x.uid); return { h, it: h.gear[x.slot] }; };
  const heirText = (x) => HEIR[x.slot].text(x.n);
  function wake(run, i) {
    const o = run.dream; if (run.phase !== 'dream' || o.step !== 'heir' || (o.offer.length && !o.offer[i])) return false;
    o.heir = o.offer[i] || null; ahead(run); return true;
  }

  // ---------- 길 ----------
  function ahead(run) {
    run.dream.done = run.dream.floor; const o = run.dream, rng = run.rng, n = o.floor + 1, used = [], fams = Object.keys(FAM), late = n > 5;
    const have = fams.filter((f) => count(run, f) > 0 && o.all.some((id) => LIST[id][0] === f && !o.own[id]));
    const fam = () => { const l = (have.some((f) => !used.includes(f)) && rng.chance(55) ? have : fams).filter((f) => !used.includes(f) && o.all.some((id) => LIST[id][0] === f && !o.own[id])), f = rng.pick(l.length ? l : fams); used.push(f); return f; };
    const foe = (pool) => { const l = POOL[pool].filter((e) => !(o.met || []).includes(e) && !used.includes(e)), e = rng.pick(l.length ? l : POOL[pool]); used.push(e); return e; };
    const war = () => ({ k: 'battle', enc: foe(band(n)), fam: fam() }), hard = () => ({ k: 'elite', enc: foe(late ? 'e2' : 'e1'), fam: fam() }), forge = () => (Object.values(o.own).includes(1) ? { k: 'forge' } : war());
    o.step = 'path'; o.offer = []; o.turn = 0;
    o.paths = n === LAST ? [{ k: 'end', enc: LV[o.lv].end || 'boss' }] : n === MID ? [{ k: 'boss', enc: foe('mid'), fam: fam() }]
      : n === 1 ? [war(), war()] : n === 2 || n === 6 ? [war(), war(), hard()] : n === 3 || n === 7 ? [war(), hard(), forge()] : [war(), hard(), { k: 'rest' }];
  }
  const REST = { hp: 0.5, stress: 30, light: 25 };
  function go(run, i) {
    const o = run.dream, p = o.paths[i]; if (run.phase !== 'dream' || o.step !== 'path' || !p) return false;
    o.floor++; power(run); o.now = p;
    if (p.k === 'rest') {
      const m = LV[o.lv].rest || 1; run.party.forEach((h) => { h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * REST.hp * m)); R.stressOut(h, -REST.stress); }); run.light = clamp(run.light + REST.light, 0, 100);
      ahead(run); return true;
    }
    if (p.k === 'forge') { o.step = 'forge'; o.offer = shuffle(run.rng, Object.keys(o.own).filter((id) => o.own[id] === 1)).slice(0, 4); return true; }
    (o.met = o.met || []).push(p.enc); o.scene = p.k === 'end' ? 'deep' : run.rng.pick(SCENE[band(o.floor)]);
    const s = R.spot(run); Object.assign(s, { kind: 'goal', id: p.enc, done: false, known: true });
    run.phase = 'battle'; run.battle = B.createBattle(run, p.enc, s); return true;
  }
  function shuffle(rng, l) { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = rng.int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; }

  // ---------- 기억 고르기 ----------
  // 앞의 둘은 길에 적힌 갈래에서, 나머지는 아무 갈래에서
  function deal(run) {
    const o = run.dream, free = o.all.filter((id) => !o.own[id]), mine = shuffle(run.rng, free.filter((id) => LIST[id][0] === (o.now || {}).fam)).slice(0, 2);
    o.offer = mine.concat(shuffle(run.rng, free.filter((id) => !mine.includes(id)))).slice(0, 3 + val(run, 'c_more')); o.big = o.now.k !== 'battle' ? 2 : 1;
  }
  function pick(run, id) {
    const o = run.dream; if (run.phase !== 'dream' || !o.offer.includes(id)) return false;
    if (o.step === 'forge') o.own[id] = 2; else if (o.step === 'boon') { o.own[id] = o.big; } else return false;
    if (LIST[id][0] === 'guard') body(run);
    ahead(run); return true;
  }
  const turns = (run) => Math.max(0, val(run, 'c_turn') - run.dream.turn);
  function redeal(run) { const o = run.dream; if (o.step !== 'boon' || !turns(run)) return false; o.turn++; deal(run); return true; }
  function body(run) { const m = 1 + val(run, 'g_body'); run.party.concat(run.fallen).forEach((h) => { const max = Math.round(run.dream.hp[h.uid] * m), d = max - h.maxHp; h.maxHp = max; if (d > 0 && h.hp > 0) h.hp = Math.min(max, h.hp + d); }); }

  // ---------- 전투가 끝난 뒤 ----------
  const finish0 = R.finishBattle;
  R.finishBattle = (run) => {
    if (!run.dream) return finish0(run);
    const b = run.battle, o = run.dream; if (run.phase !== 'battle' || !b || !b.over) return false;
    run.stats.rounds += b.round; Lab.cool(run);
    if (b.over === 'win') {
      run.stats.wins++; o.done = o.floor;
      const fell = run.fallen.splice(0), back = val(run, 'd_calm'); run.party.push(...fell); run.party.sort((x, y) => o.order.indexOf(x.uid) - o.order.indexOf(y.uid));
      run.party.forEach((h) => {
        const out = fell.includes(h); h.st = {}; h.used = {}; h.door = false; h.doors = 0; delete h.dead; delete h.whet; delete h.salted;
        if (out) { h.hp = Math.round(h.maxHp * 0.3); h.cracks = []; h.stress = Math.min(h.stress, 60); } else h.hp = Math.max(1, h.hp, Math.round(h.maxHp * back));
        h.hp = Math.min(h.maxHp, h.hp + Math.round((h.maxHp - h.hp) * (0.2 + val(run, 'g_rest')))); R.stressOut(h, -8);
      });
      o.fell = fell.map((h) => h.name); run.light = clamp(run.light - 7, 0, 100);
      if (o.floor >= LAST) { run.phase = 'end'; run.end = 'win'; } else { run.phase = 'dream'; o.step = 'boon'; deal(run); }
      run.battle = null; return true;
    }
    run.phase = 'end'; run.end = b.over === 'fled' ? 'retreat' : 'lose'; return true;
  };
  function quit(run) { if (run.phase !== 'dream') return false; run.phase = 'end'; run.end = 'retreat'; return true; }

  // ---------- 깨어나기: 용병단에는 얻은 것만 남는다 ----------
  const home0 = K.comeHome;
  K.comeHome = (c, run) => {
    if (!run.dream) return home0(c, run);
    if (run.phase !== 'end' || run.settled) return [];
    run.settled = true;
    const o = run.dream, m = ready(c), f = o.done || 0, win = run.end === 'win', rng = makeRng(run.seed + 7), lines = [], first = win && !m.win[o.lv];
    Object.keys(o.own).forEach((id) => { m.got[id] = 1; });
    const best = f > (m.best[o.lv] || 0); if (best) m.best[o.lv] = f;
    const gm = {}; if (f) gm.m_scrap = f * 2; if (f >= MID) gm.m_spark = 1; if (win) { gm.m_trace = 1; gm.m_spark = 2; }
    for (const k in gm) { c.mat[k] = (c.mat[k] || 0) + gm[k]; c.known[k] = 1; }
    if (f) lines.push({ text: `재료: ${G.matText(gm)}` });
    if (first) {
      m.win[o.lv] = 1; if (LV[o.lv + 1]) { m.lv = Math.max(m.lv, o.lv + 1); lines.push({ text: `새로운 꿈이 열렸다: 「${LV[o.lv + 1].name}」` }); }
      const it = G.make(rng, rng.pick(G.byLine(null, rng.pick(['w', 'a'])).filter((k) => !G.BASES[k].only)), 3); c.bag.push(it); lines.push({ text: `얻은 장비: ${G.tagOf(it)}(${G.RARE[it.r].name})`, items: 1 }); K.look(c);
    } else if (win) m.win[o.lv]++;
    const shut = shuffle(rng, locked(c)).slice(0, Math.floor(f / 3) + (win ? 1 : 0)); m.open.push(...shut); o.fresh = shut; o.best = best;
    if (shut.length) lines.push({ text: `다음 꿈부터 새 버프가 나온다: ${shut.map((id) => `「${LIST[id][1]}」`).join(', ')}` });
    return lines;
  };

  // ---------- 저장: 꿈속의 사람들은 용병단에 없으므로 함께 적어 둔다 ----------
  const save0 = T.serialize, wake0 = T.resumeRun;
  T.serialize = (c, run) => { if (!run || !run.dream) return save0(c, run); run.dream.crew = run.party.concat(run.fallen); const s = save0(c, run); delete run.dream.crew; return s; };
  T.resumeRun = (c) => {
    if (!c.run || !c.run.dream) return wake0(c);
    const real = c.roster; c.roster = c.run.dream.crew || []; let run = null; try { run = wake0(c); } finally { c.roster = real; }
    if (run) delete run.dream.crew; return run;
  };

  // ---------- 전투 ----------
  const base = {}; ['heroMod', 'versus', 'keen', 'tuned', 'struck', 'slew', 'fallen', 'foeStat', 'taken', 'round', 'burst', 'holdOn', 'cheat', 'grip', 'partner', 'mended', 'mutate', 'signs'].forEach((k) => { base[k] = Lab[k]; });
  const on = (b) => !!(b && b.run && b.run.dream), v = (b, id) => val(b.run, id), dark = (b) => b.run.light < DIM, lit = (b) => b.run.light >= LIT;
  const once = (b, k, max) => { const o = b.dr = b.dr || {}; if ((o[k] || 0) >= (max || 1)) return false; o[k] = (o[k] || 0) + 1; return true; };
  const dot = (u, kind) => !!u.st && !!u.st.dots && u.st.dots.some((d) => d.kind === kind);
  const say = (b, u, t) => C().emit(b, 'status', u, { text: t });
  const foesTurn = (b) => !!(b.sq && !b.sq.on); // 적의 턴에 우리가 친다면 반격이다
  const smear = (b, f, kind, n, by) => { if (!f.corpse && b.foes.includes(f)) { f.st.dots.push({ kind, n: scale(b.run, n), t: 2, by }); say(b, f, kind === 'bleed' ? '출혈' : '부식'); } };
  const mend = (b, l, n) => l.forEach((h) => { if (h.hp < h.maxHp && b.heroes.includes(h)) C().heal(b, h, n); });
  const quake = (b, n) => B.living(b).slice().forEach((f) => { if (!b.over && b.foes.includes(f) && !f.corpse) C().hurt(b, f, scale(b.run, n), {}); });
  const grim = (f) => !!(f.boss || (D.FOES[f.key] || {}).big);
  let deep = 0;

  Lab.heroMod = (b, h, key) => {
    let n = base.heroMod(b, h, key); if (!on(b)) return n;
    const x = b.run.dream.heir; if (x && x.uid === h.uid) n += HEIR[x.slot].mod(x.n)[key] || 0;
    if (key === 'dmg') {
      n += v(b, 'b_edge') + (b.round === 1 ? v(b, 'b_first') : 0) + (h.door ? v(b, 'd_flame') : 0) + (b.heroes.some((o) => o.door) ? v(b, 'd_wrath') : 0) + (dark(b) ? v(b, 'k_power') : 0) + (lit(b) ? v(b, 'l_bright') : 0) + (foesTurn(b) ? v(b, 'p_back') : 0);
      n += b.run.fallen.length ? b.run.fallen.length * v(b, 'a_left') : v(b, 'a_four');
      if (v(b, 'u_many')) n += v(b, 'u_many') * B.living(b).filter((f) => dot(f, 'blight')).length;
      if (v(b, 'g_bash') && !deep) { deep++; n += Math.max(0, B.stat(b, h, 'prot')) * v(b, 'g_bash'); deep--; }
    }
    if (key === 'crit') n += v(b, 'b_vital') + (dark(b) ? v(b, 'k_eye') : 0);
    if (key === 'dodge') n += v(b, 'c_slip') + (dark(b) ? v(b, 'k_step') : 0);
    if (key === 'prot') n += v(b, 'g_hide') + (b.round <= 2 ? v(b, 'g_wall') : 0) + (h.hp < h.maxHp / 2 ? v(b, 'g_last') : 0) + (h.st && h.st.riposte ? v(b, 'p_stand') : 0);
    if (key === 'heal') n += v(b, 'a_heal');
    if (key === 'stressTaken') n -= v(b, 'a_ear');
    return n;
  };
  Lab.versus = (b, src, dst) => base.versus(b, src, dst) + (on(b) && dst.side === 'foe' ? (dst.hp <= dst.maxHp / 2 ? v(b, 'b_end') : 0) + (grim(dst) ? v(b, 'b_big') : 0) + (dot(dst, 'bleed') ? v(b, 'r_deep') : 0) : 0);
  Lab.keen = (b, src, dst) => base.keen(b, src, dst) + (on(b) && src.side === 'hero' && dst && dst.side === 'foe' && dot(dst, 'bleed') ? v(b, 'r_scent') : 0);
  Lab.tuned = (x, h, id) => {
    const s = base.tuned(x, h, id); if (!x || !x.dream) return s;
    const more = {}; if (s.bleed && own(x).r_thick) more.bleed = [s.bleed[0] + scale(x, val(x, 'r_thick')), s.bleed[1], s.bleed[2]]; if (s.blight && own(x).u_strong) more.blight = [s.blight[0] + scale(x, val(x, 'u_strong')), s.blight[1], s.blight[2]];
    return more.bleed || more.blight ? Object.assign({}, s, more) : s;
  };
  Lab.struck = (b, src, dst, n, crit) => {
    base.struck(b, src, dst, n, crit); if (!on(b) || b.over) return;
    const here = (u) => b.foes.includes(u) && !u.corpse;
    if (src.side === 'hero' && dst.side === 'foe') {
      if (dot(dst, 'bleed') && v(b, 'r_drink')) mend(b, [src], v(b, 'r_drink'));
      if (crit && v(b, 'c_joy')) mend(b, b.heroes.slice(), v(b, 'c_joy'));
      if (foesTurn(b)) { if (set(b.run, 'parry') && b.heroes.includes(src)) src.st.riposte = Math.max(1, src.st.riposte || 0); if (!here(dst) && v(b, 'p_debt')) mend(b, b.heroes.slice(), v(b, 'p_debt')); }
      if (here(dst) && crit && set(b.run, 'blade')) C().hurt(b, dst, Math.max(1, Math.round(n / 2)), {});
      if (b.over || !here(dst)) return;
      if (v(b, 'r_saw') && b.run.rng.chance(v(b, 'r_saw'))) smear(b, dst, 'bleed', 2, src.uid);
      if (v(b, 'u_tip') && b.run.rng.chance(v(b, 'u_tip'))) smear(b, dst, 'blight', 2, src.uid);
    } else if (src.side === 'foe' && dst.side === 'hero' && b.heroes.includes(dst)) {
      if (v(b, 'p_rage') && (dst.st.raged || 0) < 5) { dst.st.raged = (dst.st.raged || 0) + 1; C().addMods(dst, [['dmg', v(b, 'p_rage'), 99]]); }
      if (v(b, 'p_thorn') && here(src)) { say(b, dst, '가시'); C().hurt(b, src, Math.max(1, Math.round(n * v(b, 'p_thorn'))), { by: dst.uid }); }
    }
  };
  Lab.slew = (b, h, f) => {
    if (!on(b)) return base.slew(b, h, f);
    const n = b.ev.length; base.slew(b, h, f); b.ev = b.ev.slice(0, n).concat(b.ev.slice(n).filter((e) => e.t !== 'fame')); // 꿈속의 처치는 장비에 남지 않는다
    if (b.sq && b.sq.on && v(b, 'b_chain')) { const k = 'chain' + b.round; if (once(b, k, v(b, 'b_chain'))) { b.sq.pow++; say(b, h, '행동력 +1'); } }
    if (dark(b) && v(b, 'k_sip')) mend(b, [h], v(b, 'k_sip'));
  };
  Lab.fallen = (b, f) => {
    const bled = on(b) && f.dr_bled; base.fallen(b, f); if (!on(b)) return;
    const l = B.living(b).filter((o) => o !== f);
    if (bled && l.length && v(b, 'r_spread')) (v(b, 'r_spread') > 1 ? l : [b.run.rng.pick(l)]).forEach((o) => { o.st.dots.push({ kind: 'bleed', n: Math.max(bled, scale(b.run, 2)), t: 2 }); say(b, o, '출혈'); });
    if (v(b, 'u_corpse')) {
      const i = b.foes.indexOf(f), near = i >= 0 ? [b.foes[i - 1], b.foes[i + 1]].filter((o) => o && !o.corpse) : l.slice(0, 1);
      if (f.corpse && i >= 0) { b.foes.splice(i, 1); C().emit(b, 'die', f); }
      near.forEach((o) => smear(b, o, 'blight', v(b, 'u_corpse')));
    }
  };
  Lab.foeStat = (b, u, key) => base.foeStat(b, u, key) + (!on(b) ? 0 : key === 'dmg' ? (dot(u, 'blight') ? -v(b, 'u_weak') : 0) + (u.woke ? 0.2 : 0) : key === 'acc' && lit(b) ? -v(b, 'l_glare') : 0);
  Lab.taken = (b, u) => {
    let m = base.taken(b, u); if (!on(b)) return m;
    if (u.side === 'foe') { if (dot(u, 'bleed') && set(b.run, 'blood')) m *= 1.25; if (dot(u, 'blight')) m *= 1 + v(b, 'u_soft'); } else { if (set(b.run, 'guard')) m *= 0.78; if (lit(b) && set(b.run, 'lamp')) m *= 0.8; if (dark(b) && set(b.run, 'dark')) m *= 0.85; }
    return m;
  };
  Lab.mutate = (b) => {
    base.mutate(b); if (!on(b)) return;
    if (v(b, 'l_oil')) b.run.light = clamp(b.run.light + v(b, 'l_oil'), 0, 100);
    if (v(b, 'k_snuff')) { b.run.light = clamp(b.run.light - v(b, 'k_snuff'), 0, 100); b.heroes.forEach((h) => R.stressOut(h, -v(b, 'k_snuff') / 2)); }
    if (LV[b.run.dream.lv].wake && !b.enc.raid) { const f = b.run.rng.pick(b.foes); f.woke = 1; f.maxHp = f.hp = Math.round(f.maxHp * 1.25); }
  };
  Lab.signs = (b, u) => { const t = base.signs(b, u); return u.woke && !u.corpse ? t.concat([['깨어남', 'bad']]) : t; };
  Lab.round = (b) => {
    if (on(b)) {
      if (b.round === 1) {
        if (v(b, 'p_open')) b.heroes.slice(0, v(b, 'p_open')).forEach((h) => { h.st.riposte = 2; say(b, h, '반격 자세'); });
        if (v(b, 'l_reveal')) { const l = B.living(b).slice().sort((x, y) => y.hp - x.hp); (v(b, 'l_reveal') > 1 ? l : l.slice(0, 1)).forEach((f) => { f.st.mark = Math.max(f.st.mark || 0, 3); say(b, f, '표식'); }); }
        if (v(b, 'c_start')) { const d = b.run.rng.int(1, 6), ok = d >= v(b, 'c_start'); b.lucky = ok ? 2 : 0; say(b, b.heroes[0], ok ? `주사위 ${d}: 행동력 +2` : `주사위 ${d}`); }
      }
      if (lit(b) && v(b, 'l_warm')) mend(b, b.heroes.slice(), v(b, 'l_warm'));
      if (v(b, 'l_calm')) C().partyStress(b, -v(b, 'l_calm'));
      if (set(b.run, 'rust')) B.living(b).forEach((f) => smear(b, f, 'blight', 1));
      b.gift = 0;
      if (set(b.run, 'dice')) { const d = b.run.rng.int(1, 6); say(b, b.heroes[0], `주사위 ${d}`); if (d < 3) b.gift = 1; else if (d < 5) mend(b, b.heroes.slice(), 5); else quake(b, 5); }
      if (b.over) return;
    }
    base.round(b);
  };
  Lab.burst = (b) => base.burst(b) + (!on(b) ? 0 : (b.round === 1 ? (b.lucky || 0) + (dark(b) ? v(b, 'k_leap') : 0) : 0) + (b.gift || 0) + (dark(b) && set(b.run, 'dark') ? 1 : 0));
  Lab.holdOn = (b, h) => {
    if (base.holdOn(b, h)) return true; if (!on(b)) return false;
    if (v(b, 'd_rise') && once(b, 'rise')) { h.hp = Math.max(1, Math.round(h.maxHp * v(b, 'd_rise'))); say(b, h, '다시 일어섰다!'); C().emit(b, 'heal', h, { n: h.hp }); return true; }
    if (v(b, 'd_burst')) quake(b, v(b, 'd_burst'));
    return false;
  };
  Lab.cheat = (b, h) => { if (base.cheat(b, h)) return true; if (on(b) && set(b.run, 'brink') && once(b, 'cheat')) { h.door = true; h.hp = 0; say(b, h, '아직 아니다!'); return true; } return false; };
  Lab.grip = (run) => base.grip(run) + val(run, 'd_breath');
  Lab.again = (b, h) => { if (!on(b) || !v(b, 'c_again') || !once(b, 'again', v(b, 'c_again'))) return false; say(b, h, '다시 던진다!'); return true; };
  Lab.partner = (b, u) => { const p = base.partner(b, u); if (p || !on(b) || !v(b, 'a_join') || !b.run.rng.chance(v(b, 'a_join'))) return p; const l = b.heroes.filter((o) => o !== u && !o.door && !o.st.stun); return l.length ? b.run.rng.pick(l) : null; };
  Lab.mended = (b, h, o) => {
    base.mended(b, h, o); if (!on(b)) return;
    if (set(b.run, 'bond')) C().addMods(o, [['dmg', 0.2, 2]]);
    if (v(b, 'a_share') && h !== o && !b.shared) { b.shared = 1; try { mend(b, b.heroes.filter((x) => x !== o), v(b, 'a_share')); } finally { b.shared = 0; } }
  };

  YD.dream = { FAM, LIST, LV, LAST, MID, SET, REST, total, ready, isOpen, blocked, start, wake, go, pick, redeal, turns, quit, text, heirText, itemOf, count, set, locked };
})(typeof window !== 'undefined' ? window : globalThis);
