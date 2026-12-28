// 체험판 1 (?testType1): 장비를 골라 싸우는 전투의 규칙. 화면은 trial1-ui.js. 본 게임과 저장을 건드리지 않는다.
(function (root) {
  const POWER = 4, DOOR = [67, 50, 33], CAP = 15, CRIT = 10;
  const sk = (name, cost, to, desc, o) => Object.assign({ name, cost, to, desc }, o);
  // to: foe 적 하나, foes 적 전체, ally 동료 하나, other 자신을 뺀 동료, me·all 고를 대상 없음
  const GEAR = {
    w_great: { own: 'knight', name: '성스러운 소금 대검', short: '소금 대검', kind: 'slash', skills: [
      sk('대검 베기', 2, 'foe', '큰 피해', { dmg: [10, 14], acc: 92, melee: 1 }), sk('크게 휘두르기', 3, 'foes', '적 전체를 벤다', { dmg: [6, 9], acc: 90, melee: 1 })] },
    a_plate: { own: 'knight', name: '되받는 갑주', skills: [sk('막아서기', 1, 'other', '동료 대신 맞고 피해는 절반', { fx: 'guard' }), sk('버티기', 1, 'me', '이번 피해를 7 막는다', { fx: 'block', n: 7 })] },
    c_coin: { own: 'knight', name: '구멍 난 동전', skills: [sk('동전 던지기', 1, 'all', '앞면이면 힘 +3, 뒷면이면 꽝', { fx: 'coin' })] },
    w_twin: { own: 'rogue', name: '요사스러운 쌍단검', short: '쌍단검', kind: 'slash', skills: [
      sk('연속 찌르기', 1, 'foe', '두 번 찌른다', { dmg: [3, 5], hits: 2, acc: 95, melee: 1 }), sk('급소', 2, 'foe', '비틀거리는 적에게 꼭 치명타', { dmg: [8, 11], acc: 95, melee: 1, sure: 1 })] },
    a_shade: { own: 'rogue', name: '그림자 외투', skills: [sk('자리 바꾸기', 1, 'ally', '앞줄과 뒷줄을 옮긴다', { fx: 'shift' })] },
    c_key: { own: 'rogue', name: '맞는 문 없는 열쇠', skills: [sk('발 묶기', 1, 'foe', '이번 공격 피해를 절반으로', { fx: 'slow' })] },
    w_long: { own: 'archer', name: '이름난 긴 활', short: '긴 활', kind: 'slash', skills: [
      sk('조준 사격', 1, 'foe', '한 발을 쏜다', { dmg: [6, 9], acc: 92 }), sk('꿰뚫는 화살', 2, 'foe', '맞으면 세 차례 출혈 3', { dmg: [8, 12], acc: 90, bleed: 3 })] },
    a_coat: { own: 'archer', name: '물러서는 외투', skills: [sk('숨 고르기', 1, 'all', '다음 공격 피해 +50%', { fx: 'focus' })] },
    c_lens: { own: 'archer', name: '금 간 렌즈', skills: [sk('들여다보기', 1, 'foe', '노림수를 밝히고 받는 피해 +30%', { fx: 'weak' })] },
    w_bell: { own: 'priest', name: '촛대 지팡이', kind: 'blunt', skills: [
      sk('촛대 내려치기', 1, 'foe', '적을 비틀거리게 한다', { dmg: [2, 4], acc: 95, stagger: 1 }), sk('상처 여미기', 2, 'ally', '체력을 9~13 채운다', { fx: 'heal', heal: [9, 13] })] },
    a_choir: { own: 'priest', name: '합창 예복', skills: [sk('합창', 2, 'all', '모두 피해를 4 막는다', { fx: 'choir', n: 4 })] },
    c_bell: { own: 'priest', name: '벙어리 종', skills: [sk('곁을 지킨다', 1, 'ally', '사경에서 버틸 확률 +10%', { fx: 'watch' })] },
  };
  const g = (t, d, n, c, img, say) => ({ t, d, n, c, img, say });
  const HERO = {
    knight: { name: '로제트', role: '나이트', row: 'f', hp: 32, gear: ['w_great', 'a_plate', 'c_coin'], past: '1대 오르한 · 2대 힐다', nth: 3, trips: '아홉 번', grit: [
      g('「성스러운」 소금 대검', '접두사', 5, 1, 'w_great', '성스러운 빛이 로제트를 붙들었다'), g('되받는 갑주', '장비 능력', 4, 2, 'a_plate', '갑주가 마지막 충격을 받아 냈다'), g('로제트와 대검의 유대', '함께한 탐험 아홉 번', 6, 3, 'w_great', '함께한 아홉 번의 탐험이 로제트를 붙들었다'), g('죽음의 그림자 1', '지난 탐험의 흔적', -5)] },
    rogue: { name: '핀', role: '도적', row: 'f', hp: 24, mul: 1.2, gear: ['w_twin', 'a_shade', 'c_key'], past: '1대 테오', nth: 2, trips: '네 번', grit: [
      g('맞는 문 없는 열쇠', '장비 능력', 4, 2, 'c_key', '열쇠가 닫히는 문을 붙들었다'), g('핀과 쌍단검의 유대', '함께한 탐험 네 번', 3, 3, 'w_twin', '함께한 네 번의 탐험이 핀을 붙들었다'), g('「요사스러운」 쌍단검', '접두사: 피해 +20%의 값', -8, 0, 'w_twin')] },
    archer: { name: '실비', role: '궁수', row: 'b', hp: 24, gear: ['w_long', 'a_coat', 'c_lens'], past: '1대 마레 · 2대 요나', nth: 3, trips: '여섯 번', grit: [
      g('「이름난」 긴 활', '접두사', 3, 1, 'w_long', '이름난 활이 실비를 부끄럽게 두지 않았다'), g('실비와 긴 활의 유대', '함께한 탐험 여섯 번', 5, 3, 'w_long', '함께한 여섯 번의 탐험이 실비를 붙들었다'), g('죽음의 그림자 2', '지난 탐험의 흔적', -10)] },
    priest: { name: '아네사', role: '사제', row: 'b', hp: 26, gear: ['w_bell', 'a_choir', 'c_bell'], past: '1대 그레타', nth: 2, trips: '열두 번', grit: [
      g('그레타의 기억', '전 주인이 남긴 「마지막 버팀」', 6, 1, 'w_bell', '손을 놓지 마. 그레타의 목소리였다'), g('아네사와 촛대의 유대', '함께한 탐험 열두 번', 7, 3, 'w_bell', '함께한 열두 번의 탐험이 아네사를 붙들었다')] },
  };
  // 적의 차례표. row: 줄 전체, one: 한 사람, hide: 누구인지 숨김, charge: 다음에 크게 친다, all: 전원, rally: 이번 피해 +30%
  const FOE = {
    giant: { name: '물먹은 거인', pic: 'f_giant', hp: 50, kind: 'blunt', plan: [{ n: '내려치기', to: 'f', dmg: [16, 20] }, { n: '주먹질', to: 'one', hide: 1, dmg: [23, 30] }, { n: '팔을 치켜든다', to: 'charge' }, { n: '땅 울리기', to: 'all', dmg: [22, 28] }] },
    hound: { name: '소금 사냥개', pic: 'hound', hp: 21, kind: 'slash', plan: [{ n: '물기', to: 'one', dmg: [13, 19] }, { n: '할퀴기', to: 'f', dmg: [10, 15] }] },
    bell: { name: '종치기', pic: 'bell', hp: 20, kind: 'blunt', plan: [{ n: '종 던지기', to: 'b', dmg: [10, 15] }, { n: '종을 울린다', to: 'rally' }] },
  };
  function rngOf(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function create(seed) {
    const S = { rnd: rngOf(seed), round: 0, pow: 0, used: {}, focus: false, over: null, rolls: 0, saved: 0 };
    S.heroes = Object.keys(HERO).map((id) => ({ id, name: HERO[id].name, row: HERO[id].row, hp: HERO[id].hp, max: HERO[id].hp, door: false, held: 0, block: 0, guard: null, watch: 0, dead: false }));
    S.foes = Object.keys(FOE).map((id) => ({ id, name: FOE[id].name, hp: FOE[id].hp, max: FOE[id].hp, step: 0, foe: true, bleed: 0, dead: false }));
    begin(S); return S;
  }
  const rallied = (S) => living(S.foes).some((f) => f.act && f.act.to === 'rally');
  const living = (l) => l.filter((x) => !x.dead), find = (S, id) => S.heroes.concat(S.foes).find((x) => x.id === id);
  const int = (S, [a, b]) => a + Math.floor(S.rnd() * (b - a + 1));
  function begin(S) {
    S.round++; S.pow = POWER; S.used = {}; S.focus = false;
    S.heroes.forEach((h) => { h.block = 0; h.guard = null; h.watch = 0; });
    living(S.foes).forEach((f) => {
      const p = FOE[f.id].plan[f.step % FOE[f.id].plan.length], l = living(S.heroes);
      f.act = Object.assign({}, p); f.stagger = f.weak = f.slow = f.seen = false;
      if (p.to === 'one') { const low = l.slice().sort((a, b) => a.hp - b.hp)[0]; f.act.who = (S.rnd() < 0.45 ? low : l[Math.floor(S.rnd() * l.length)]).id; }
    });
  }
  const skillOf = (id, i) => GEAR[id].skills[i];
  function why(S, id, i) {
    const h = find(S, GEAR[id].own);
    return S.over ? '끝났다' : h.dead ? `${h.name}의 장비는 땅에 꽂혀 있다` : S.used[id] ? '이번 차례에는 이미 썼다' : i !== undefined && skillOf(id, i).cost > S.pow ? '힘이 모자란다' : '';
  }
  function targets(S, id, i) {
    const s = skillOf(id, i), own = GEAR[id].own;
    if (s.to === 'foe') return living(S.foes);
    if (s.to === 'ally') return living(S.heroes);
    return s.to === 'other' ? living(S.heroes).filter((h) => h.id !== own) : [];
  }
  // 이 적을 때리면 얼마나 다치는가 (굴리기 전의 배율)
  function power(S, id, s, f) {
    const h = find(S, GEAR[id].own);
    return (HERO[h.id].mul || 1) * (h.door ? 0.75 : 1) * (s.melee && h.row === 'b' ? 0.6 : 1) * (S.focus ? 1.5 : 1) * (f.stagger && !s.stagger ? 1.5 : 1) * (f.weak ? 1.3 : 1);
  }
  const guess = (S, id, i, f) => { const s = skillOf(id, i); if (!s.dmg) return null; const m = power(S, id, s, f) * (s.sure && f.stagger ? 1.5 : 1); return { lo: Math.round(s.dmg[0] * m) * (s.hits || 1), hi: Math.round(s.dmg[1] * m) * (s.hits || 1), acc: s.acc, link: !!f.stagger && !s.stagger }; };
  function hurtFoe(S, ev, f, n, o) {
    f.hp = Math.max(0, f.hp - n); ev.push(Object.assign({ t: 'hit', to: f.id, n, v: f.hp, hp: f.hp / f.max }, o));
    if (!f.hp) { f.dead = true; ev.push({ t: 'fall', to: f.id }); if (!living(S.foes).length) S.over = 'win'; }
  }
  function use(S, id, i, to) {
    if (why(S, id, i)) return null;
    const s = skillOf(id, i), h = find(S, GEAR[id].own), ok = targets(S, id, i), t = to && ok.find((x) => x.id === to);
    if (/foe$|ally|other/.test(s.to) && !t) return null;
    S.pow -= s.cost; S.used[id] = true;
    const ev = [{ t: 'use', gear: id, i, who: h.id, to: t ? t.id : null, melee: s.melee, atk: !!s.dmg }];
    if (s.dmg) {
      for (const f of s.to === 'foes' ? living(S.foes) : [t]) {
        const m = power(S, id, s, f), link = f.stagger && !s.stagger; let land = false;
        for (let k = 0; k < (s.hits || 1) && !f.dead; k++) {
          if (S.rnd() * 100 >= s.acc) { ev.push({ t: 'miss', to: f.id }); continue; }
          land = true;
          const crit = (s.sure && link) || S.rnd() * 100 < CRIT;
          hurtFoe(S, ev, f, Math.max(1, Math.round(int(S, s.dmg) * m * (crit ? 1.5 : 1))), { crit, link, kind: GEAR[id].kind });
        }
        if (land && link) f.stagger = false;
        if (land && !f.dead && s.bleed) { f.bleed = 3; ev.push({ t: 'tag', to: f.id, text: '출혈' }); }
        if (land && !f.dead && s.stagger) {
          f.stagger = true; ev.push({ t: 'tag', to: f.id, text: '비틀거림' });
          if (f.act && f.act.to === 'charge') { f.act = { n: '주저앉았다', to: 'none' }; f.broke = true; ev.push({ t: 'tag', to: f.id, text: '끊었다!' }); }
        }
      }
      S.focus = false;
    } else if (s.fx === 'guard') { t.guard = h.id; ev.push({ t: 'tag', to: t.id, text: `${h.name}가 막아선다`, good: 1 }); }
    else if (s.fx === 'block') { h.block += s.n; ev.push({ t: 'tag', to: h.id, text: `막기 ${s.n}`, good: 1 }); }
    else if (s.fx === 'choir') living(S.heroes).forEach((o) => { o.block += s.n; ev.push({ t: 'tag', to: o.id, text: `막기 +${s.n}`, good: 1 }); });
    else if (s.fx === 'coin') { const win = S.rnd() < 0.5; if (win) S.pow += 3; ev.push({ t: 'coin', to: h.id, win }); }
    else if (s.fx === 'shift') { t.row = t.row === 'f' ? 'b' : 'f'; ev.push({ t: 'move', to: t.id }); }
    else if (s.fx === 'slow') { t.slow = true; ev.push({ t: 'tag', to: t.id, text: '묶임' }); }
    else if (s.fx === 'focus') { S.focus = true; ev.push({ t: 'tag', to: h.id, text: '다음 공격 +50%', good: 1 }); }
    else if (s.fx === 'weak') { t.weak = true; t.seen = true; ev.push({ t: 'tag', to: t.id, text: '약점' }); }
    else if (s.fx === 'watch') { t.watch = 10; ev.push({ t: 'tag', to: t.id, text: '버팀 +10%', good: 1 }); }
    else if (s.fx === 'heal') { const n = int(S, s.heal), was = t.door; t.hp = Math.min(t.max, t.hp + n); t.door = false; ev.push({ t: 'heal', to: t.id, n, v: t.hp, up: was, hp: t.hp / t.max }); }
    return ev;
  }
  // 버틸 확률과 그 까닭. 장비 덕은 다 합쳐 CAP까지만
  function odds(S, h) {
    const k = Math.min(h.held, 2), parts = [{ t: ['첫 고비', '두 번째 고비', '세 번째 고비'][k], d: '고비를 넘길수록 낮아진다', n: DOOR[k], c: 0 }];
    let left = CAP;
    HERO[h.id].grit.forEach((x) => { const n = x.n > 0 ? Math.min(left, x.n) : x.n; if (x.n > 0) left -= n; if (n) parts.push(Object.assign({}, x, { n })); });
    if (h.watch) parts.push({ t: '아네사가 곁을 지킨다', d: '벙어리 종', n: h.watch, c: 4, img: 'c_bell', say: `아네사가 ${h.id === 'priest' ? '스스로를 다잡았다' : `${h.name}의 손을 놓지 않았다`}` });
    return { parts, sum: Math.max(5, Math.min(95, parts.reduce((a, x) => a + x.n, 0))) };
  }
  function hurtHero(S, ev, h, n, f) {
    let hit = h, d = n;
    const by = h.guard && find(S, h.guard);
    if (by && !by.dead) { hit = by; d = Math.ceil(n / 2); ev.push({ t: 'cover', who: by.id, to: h.id }); }
    const b = Math.min(hit.block, d); hit.block -= b; d -= b;
    if (!d) { ev.push({ t: 'blocked', to: hit.id }); return; }
    if (hit.door) {
      const o = odds(S, hit), at = S.rnd() * 100, live = at < o.sum; S.rolls++;
      let why2 = null, x = o.parts[0].n + o.parts.filter((p) => p.n < 0).reduce((a, p) => a + p.n, 0);
      if (live && at >= x) for (const p of o.parts.slice(1)) if (p.n > 0) { x += p.n; if (at < x) { why2 = p; break; } }
      ev.push({ t: 'roll', to: hit.id, parts: o.parts, sum: o.sum, at, live, why: why2, n: d });
      if (live) { hit.held++; S.saved++; } else { hit.dead = true; hit.door = false; ev.push({ t: 'die', to: hit.id }); if (!living(S.heroes).length) S.over = 'lose'; }
      return;
    }
    hit.hp = Math.max(0, hit.hp - d); ev.push({ t: 'hurt', to: hit.id, n: d, v: hit.hp, hp: hit.hp / hit.max, kind: FOE[f.id].kind });
    if (!hit.hp) { hit.door = true; ev.push({ t: 'door', to: hit.id }); }
  }
  function endTurn(S) {
    if (S.over) return [];
    const ev = [];
    for (const f of S.foes) if (!f.dead && f.bleed) { f.bleed--; hurtFoe(S, ev, f, 3, { dot: 1 }); }
    const rally = rallied(S);
    for (const f of S.foes) {
      if (f.dead || S.over) continue;
      const a = f.act, l = living(S.heroes);
      f.step += f.broke ? 2 : 1; f.broke = false; // 끊기면 큰 공격까지 건너뛴다
      if (!a.dmg) { ev.push({ t: 'foe', who: f.id, n: a.n, to: [], idle: a.to }); continue; }
      let to = a.to === 'all' ? l : a.to === 'one' ? [l.find((h) => h.id === a.who) || l[Math.floor(S.rnd() * l.length)]] : l.filter((h) => h.row === a.to);
      ev.push({ t: 'foe', who: f.id, n: a.n, to: to.map((h) => h.id), row: a.to });
      if (!to.length) { ev.push({ t: 'whiff', who: f.id }); continue; }
      const m = (f.slow ? 0.5 : 1) * (rally ? 1.3 : 1);
      for (const h of to) if (!h.dead && !S.over) hurtHero(S, ev, h, Math.max(1, Math.round(int(S, a.dmg) * m)), f);
    }
    if (!S.over) { begin(S); ev.push({ t: 'round', n: S.round }); }
    return ev;
  }
  root.TRIAL1 = { POWER, GEAR, HERO, FOE, create, use, endTurn, why, targets, guess, odds, find, living, skillOf, rallied };
})(typeof window === 'undefined' ? globalThis : window);
