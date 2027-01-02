// 밧줄로 내려가는 던전: 층, 어두운 방, 밧줄, 길목. DOM을 모릅니다.
// run.rope가 있으면 이 방식이다. 없으면(예전 저장, 레이드) 지도 위를 걷는 이전 방식 그대로.
//   run.rope = { n: 밧줄, at: 지금 층, deep: 내려가 본 가장 깊은 층, near: 어둠이 다가온 정도 0~4, room: 들어가 있는 방(-1이면 굴), cell: 겪는 중인 자리 }
//   어두운 방은 kind 'dark'이고 자리(cells) 넷을 가진다. 자리의 kind는 rope | goods | event | battle | trap(비추면 바로 겪는다)
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab;
  const RISK = [0, 10, 25, 45, 70], COST = 14, CALM = 26, FLED = 2, EASE = 2; // 깰 확률 %, 한 번 비추는 등불, 이 밑이면 비출 때마다 지친다, 달아난 뒤의 어둠
  const SNEAK = [0, 10, 25, 45, 65], QUIET = 0.5, PREY = 3; // 잠든 것에게 다가가다 들킬 확률 %, 그 방의 것을 쓰러뜨린 뒤의 깰 확률은 이만큼만, 어둠이 이만큼 다가와 있을 때 깨우면 습격당한다(그 전이면 맞붙는다)
  const DREAD = [0, 1, 2, 3, 4], WOKE = 5; // 모두가 받는 스트레스: 비추기 전에 어둠이 다가와 있던 만큼, 깨웠을 때 더
  // 자리: [이름, 어둠 속의 기척, 어울리는 사람들, 사건으로 못 박을 것]
  const PLACES = {
    shallow: { floors: 3, rooms: [
      { f: 1, side: 0, kind: 'dark', bg: 'room', hint: '쇳소리가 난다', cells: [['잠긴 상자', '쇳소리', ['rogue', 'h_mask', 'tuner']], ['벽의 틈', '찬 바람', ['archer', 'h_hound', 'lamp']], ['우물', '물방울 소리', ['priest', 'hook', 'sew'], 'spring'], ['빗장 걸린 문', '나무 삐걱대는 소리', ['knight', 'gate', 'brawler', 'musa']]] },
      { f: 1, side: 1, kind: 'event', bg: 'store', hint: '조용하다', ids: ['letter', 'confess'] },
      { f: 2, side: 0, kind: 'dark', bg: 'roomb', hint: '물이 떨어진다', cells: [['술통', '술 냄새', ['brawler', 'hook', 'archer'], 'cellar'], ['부서진 찬장', '나무 삐걱대는 소리', ['rogue', 'sew', 'h_mask']], ['배수관', '물 떨어지는 소리', ['priest', 'tuner', 'lamp']], ['뒤집힌 배', '젖은 나무 냄새', ['knight', 'gate', 'musa', 'h_hound']]] },
      { f: 2, side: 1, kind: 'battle', bg: '', hint: '가깝다' },
      { f: 3, side: 0, kind: 'dark', bg: 'roomc', hint: '재 냄새가 난다', cells: [['항아리', '시큼한 냄새', ['priest', 'sew', 'lamp']], ['식은 가마', '재 냄새', ['rogue', 'hook', 'h_mask']], ['빈 새장', '사슬 소리', ['archer', 'h_hound', 'tuner']], ['갑옷 더미', '녹 냄새', ['knight', 'gate', 'brawler', 'musa'], 'coat']] },
      { f: 3, side: 1, kind: 'rest', bg: '', hint: '인기척이 없다' },
    ] },
  };
  // 나머지 던전: 층마다 어두운 방 하나와 불빛이 있는 방 하나. 어두운 방 쪽(왼쪽 0, 오른쪽 1)과 자리 넷만 다르다
  // [어두운 방의 쪽, 기척, 자리 넷], 둘째 층의 맞은편은 쉼터, 셋째 층의 맞은편은 강적
  const TRAP = 25; // 어두운 방의 물건 하나가 함정일 확률 %
  const A = ['knight', 'gate', 'brawler', 'musa'], Q = ['rogue', 'h_mask', 'tuner'], C = ['priest', 'sew', 'lamp'], H = ['archer', 'h_hound', 'hook']; // 힘, 손재주, 살핌, 눈썰미
  const OTHER = {
    salt: { sleep: ['husk', 'drip'], trap: 0, rows: [
      [0, '바퀴가 삐걱댄다', [['기울어진 광차', '쇠 부딪는 소리', H, 'salt4'], ['곡괭이 더미', '녹 냄새', A], ['소금 자루', '짠 냄새', C], ['막힌 갱목 문', '나무 삐걱대는 소리', Q]]],
      [0, '두레박이 오르내린다', [['소금 수염 우물', '두레박 소리', C, 'salt2'], ['걸린 작업복', '옷 스치는 소리', Q], ['갈라진 소금 기둥', '알갱이 떨어지는 소리', A], ['도시락 놓인 탁자', '양철 달그락대는 소리', H]]],
      [0, '누가 코를 곤다', [['소금으로 깎은 소', '따뜻한 콧김', A, 'salt3'], ['무너진 갱목', '흙 떨어지는 소리', H], ['식은 화로', '재 냄새', C], ['번호표 벽', '쇳조각 짤랑대는 소리', Q]]]] },
    archive: { elite: ['wall', 'hard'], rows: [
      [0, '책장 넘기는 소리', [['책장', '속삭이는 소리', Q, 'shelf'], ['무너진 책 더미', '젖은 종이 냄새', A], ['읽다 만 책상', '촛농 냄새', C], ['편지가 꽂힌 벽', '종이 스치는 소리', H]]],
      [0, '서랍이 여닫힌다', [['서랍장', '서랍 여닫는 소리', Q], ['유리 칸막이', '유리 닦는 소리', C, 'confess'], ['부러진 사다리', '나무 삐걱대는 소리', H], ['문서 궤짝', '쇠고리 소리', A]]],
      [1, '사슬이 흔들린다', [['근무표 걸린 벽', '펜 긁는 소리', C, 'ledger'], ['공구 자루', '쇠 부딪는 소리', A], ['책 나르는 승강기', '사슬 소리', Q], ['두루마리 선반', '마른 먼지 냄새', H]]]] },
    garden: { rows: [
      [1, '작은 불꽃이 깜빡인다', [['유리 가지 나무', '심지 타는 냄새', C, 'garden1'], ['깨진 화분', '사기그릇 긁히는 소리', Q], ['돌 물통', '물방울 소리', H], ['꽃 다듬는 탁자', '가위 소리', A]]],
      [0, '실 잡아당기는 소리', [['가시덩굴', '바느질 소리', Q, 'garden3'], ['손수레', '바퀴 삐걱대는 소리', A], ['깨진 진열장', '마른 꽃 냄새', H], ['씨앗 자루', '씨앗 구르는 소리', C]]],
      [0, '찬 바람이 샌다', [['계절이 든 화분', '서늘한 바람', H, 'garden4'], ['두엄 상자', '썩은 풀 냄새', A], ['식은 난로', '재 냄새', C], ['무너진 유리창', '유리 밟히는 소리', Q]]]] },
    pump: { elite: ['pressure'], goal: 'lung', rows: [
      [0, '쇠가 천천히 식는다', [['황동 밸브', '쇠 돌아가는 소리', Q, 'valve'], ['식은 보일러', '그을음 냄새', A], ['젖은 작업복', '물 떨어지는 소리', C, 'coat'], ['눈금판', '바늘 떨리는 소리', H]]],
      [1, '물소리가 맑다', [['맑은 물통', '고인 물소리', C, 'cistern'], ['여과망', '철망 긁히는 소리', H], ['부러진 톱니바퀴', '기름 냄새', A], ['철제 사물함', '문 삐걱대는 소리', Q]]],
      [1, '숨소리 같은 바람', [['열린 관', '숨 들이쉬는 소리', H, 'breath'], ['작업대', '쇳가루 냄새', Q], ['매달린 갈고리', '사슬 소리', A], ['쌓인 쇠관', '녹 냄새', C]]]] },
    chapel: { rows: [
      [1, '방석 꺼지는 소리', [['검은 방석 의자', '한숨 소리', C, 'chapel1'], ['넘어진 긴 의자', '나무 삐걱대는 소리', A], ['일곱 촛대', '촛농 냄새', H, 'chapel4'], ['낭독대', '종이 넘기는 소리', Q]]],
      [0, '줄이 흔들린다', [['늘어진 종줄', '줄 당기는 소리', H, 'chapel2'], ['빈 종틀', '쇠 울리는 소리', A], ['예복 상자', '좀약 냄새', C], ['마른 물그릇', '돌 갈리는 소리', Q]]],
      [0, '쇠붙이가 떨린다', [['무릎 꿇은 갑옷', '쇠 떨리는 소리', A, 'chapel3'], ['찢긴 천이 덮인 탁자', '천 스치는 소리', C], ['부서진 풍금', '낮은 바람 소리', H], ['커튼 더미', '묵은 먼지 냄새', Q]]]] },
    ship: { rows: [
      [0, '자물쇠가 덜그럭댄다', [['선장의 금고', '자물쇠 소리', Q, 'ship1'], ['밧줄 더미', '젖은 삼 냄새', H], ['묶인 화물', '그물 조이는 소리', A], ['녹슨 대포', '화약 냄새', C]]],
      [1, '노 젓는 소리', [['저절로 움직이는 노', '물결 소리', A, 'ship2'], ['부러진 돛대', '따뜻한 밥 냄새', H, 'ship3'], ['기댄 닻', '쇠 긁히는 소리', C], ['술통', '술 냄새', Q]]],
      [1, '침상이 흔들린다', [['정돈된 침상', '이불 스치는 소리', C, 'ship4'], ['부서진 조타 바퀴', '나무 도는 소리', A], ['선원의 궤짝', '경첩 소리', Q], ['그물 침대', '줄 삐걱대는 소리', H]]]] },
    deep: { elite: ['hard'], goal: 'boss', rows: [
      [0, '어둠이 한곳에 몰려 있다', [['금 간 렌즈', '유리 떨리는 소리', Q, 'lens'], ['넘어진 등롱', '식은 기름 냄새', C], ['사슬 감긴 돌', '사슬 소리', A], ['녹슨 무기 더미', '녹 냄새', H]]],
      [0, '물이 위로 떨어진다', [['거꾸로 떨어지는 샘', '물방울 소리', C, 'spring'], ['멈춘 톱니바퀴', '기름 냄새', A], ['빗장 걸린 철문', '빗장 소리', Q], ['꺼진 등 선반', '심지 냄새', H]]],
      [0, '틈에서 빛이 샌다', [['유리 칸막이', '유리 닦는 소리', C, 'confess'], ['쓰러진 기둥', '돌 갈리는 소리', A], ['끊어진 권양기', '사슬 소리', Q], ['녹은 초 더미', '촛농 냄새', H]]]] },
  };
  for (const k in OTHER) {
    const o = OTHER[k], rooms = o.rows.flatMap(([side, hint, cells], i) => {
      const dark = { f: i + 1, side, kind: 'dark', bg: k + 'abc'[i], hint, cells }, lit = { f: i + 1, side: 1 - side, kind: ['event', 'rest', 'elite'][i], bg: '', hint: ['조용하다', '인기척이 없다', '덩치가 크다'][i] };
      return side ? [lit, dark] : [dark, lit];
    });
    PLACES[k] = { floors: 3, rooms, art: k, trap: o.trap === undefined ? TRAP : o.trap, elite: o.elite, goal: o.goal, sleep: o.sleep };
  }
  const GOODS = {
    coin: { name: '은화', fx: { silver: 14 } }, herb: { name: '약초', fx: { hpPct: 0.12 } }, oil: { name: '등유', fx: { item: { oil: 1 } } },
    cloth: { name: '붕대', fx: { item: { bandage: 1 } } }, tea: { name: '찻잎', fx: { item: { tea: 1 } } }, loot: { name: '귀중품', fx: { x: 'loot' } }, bag: { name: '버려진 짐', fx: { x: 'supply' } }, page: { name: '찢긴 기록', fx: {} },
  };
  // --- 던전마다의 규칙 ---
  // run.duty = { k: 던전, n: 쌓인 것, used: [이 층에서 이미 쓴 것] }. 없으면(젖은 층계, 예전 저장) 규칙이 없다
  //   name: 이름표, max: 다 찬 수, rule: 떠나기 전에 보이는 한 줄, act: 층마다 한 번 할 수 있는 일
  const DUTY = {
    salt: { name: '소란', max: 2, rule: '소란을 2번 내기 전에 우두머리에게 가면 기습한다' },
    archive: { name: '기록', max: 3, rule: '책장 사이에 숨은 기록을 찾을수록 우두머리가 약해진다' },
    garden: { name: '꽃', max: 3, rule: '꽃에 등불을 나눠 주면 그곳이 밝아지고 덩굴이 물러난다', act: '꽃에 불을 준다', light: 15 },
    pump: { name: '물', max: 10, rule: '걸을수록 물이 차고 우두머리가 강해진다. 밸브를 돌리면 물길이 바뀐다', drain: 4 },
    chapel: { name: '의자', max: 3, rule: '발소리를 들으면 쫓아온다. 빈 의자에 한 명을 앉히면 그 사람만 지치고 나머지는 편해진다', act: '의자에 앉힌다', sit: 18, ease: -10 },
    ship: { name: '', max: 0, get rule() { return YD.delve && !YD.delve.hold.ship ? '감개를 돌리면 배가 기울고 화물이 미끄러진다. 길에 있으면 적도 우리도 깔린다' : '배가 기울어 층마다 한쪽 방에만 들어갈 수 있다'; } },
    deep: { get name() { return YD.delve && !YD.delve.hold.deep ? '큰 등' : '불씨'; }, max: 3, get rule() { return YD.delve && !YD.delve.hold.deep ? '큰 등을 둘 켜면 마지막 문이 열린다. 셋 다 켜면 우두머리가 더 약해진다' : '잠든 적을 쓰러뜨려 불씨를 모을수록 우두머리가 약해진다'; } },
  };
  const BOSS = { salt: [1.1, 0], chapel: [1.25, 0], garden: [1, 0], archive: [1.1, -0.1], pump: [0.85, 0.035], deep: [1.15, -0.1] }; // 맨 아래 적의 체력: 처음 배율, 하나 쌓일 때마다 (걷는 던전은 먼저 치기가 쉬워 조금 더 세다)
  const duty = (run) => (run.rope && run.duty && DUTY[run.duty.k] ? DUTY[run.duty.k] : null);
  function tally(run, n) { const d = duty(run), was = d ? run.duty.n : 0; if (d) run.duty.n = Math.max(0, Math.min(d.max, was + n)); return d ? run.duty.n - was : 0; }
  // 이 층에서 할 수 있는 일. 못 하면 까닭, 할 수 있으면 빈 글, 아예 없으면 null
  function actBlocked(run) {
    const d = duty(run), o = run.rope;
    if (!d || !d.act || o.room > 0 || run.phase !== 'room' || o.at >= bottom(run) || run.duty.used.includes(o.at)) return null;
    return d.light && run.light < d.light ? '등불이 모자라다' : '';
  }
  function act(run, uid) {
    if (actBlocked(run) !== '') return null;
    const d = duty(run), o = run.rope, notes = [];
    if (d.light) { run.light -= d.light; o.near = 0; run.map.rooms.forEach((r) => { if (r.x === o.at && r.kind !== 'goal') { r.known = true; if (r.cells) { r.scouted = true; r.cells.forEach((c) => { c.known = true; }); } } }); notes.push('이 층이 밝아졌다'); }
    if (d.sit) { const h = run.party.find((x) => x.uid === uid); if (!h) return null; run.party.slice().forEach((x) => YD.run.stressOut(x, x === h ? d.sit : d.ease)); notes.push(h.name); }
    run.duty.used.push(o.at); tally(run, 1);
    return notes;
  }
  // 맨 아래 적과 싸우기 시작할 때
  function face(run) {
    const d = duty(run), b = run.battle, l = d && !(run.duty.k === 'chapel' && YD.delve && YD.delve.hold.chapel) && BOSS[run.duty.k]; /* 예배당은 걷게 된 다음부터 */ if (!d || !b || b.round) return;
    if (run.duty.k === 'salt' && run.duty.n < d.max) b.surprise = 'foe';
    if (l) b.foes.forEach((f) => { f.hp = f.maxHp = Math.max(1, Math.round(f.maxHp * (l[0] + (run.delve ? 0.15 : 0) + l[1] * run.duty.n))); });
  }
  const mix = (rng, a) => { a = a.slice(); for (let i = a.length; i-- > 1;) { const j = rng.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // --- 굴 파기: 있던 지도를 갈아 끼운다. 방 번호 0은 밧줄 위, 맨 끝은 길목 ---
  function dig(run) {
    const P = PLACES[run.expedition], ex = D.EXPEDITIONS[run.expedition], rng = run.rng, decks = {};
    if (!P) return false;
    const own = P.rooms.flatMap((p) => (p.cells || []).map((c) => c[3])).filter(Boolean); // 제자리가 있는 사건은 다른 방에서 나오지 않는다
    const draw = (k) => { if (!decks[k] || !decks[k].length) decks[k] = mix(rng, ex.pools[k].filter((x) => !own.includes(x))); return decks[k].pop(); };
    let goods = [];
    const good = () => { if (!goods.length) goods = mix(rng, Object.keys(GOODS).filter((k) => k !== 'page')); return { kind: 'goods', id: goods.pop() }; };
    const rooms = [{ name: 'S', x: 0, y: 1, kind: 'start', id: null, done: true, known: true }];
    P.rooms.forEach((p, i) => {
      const r = { name: 'r' + i, x: p.f, y: p.side * 2, kind: p.kind, id: null, done: false, known: false };
      if (p.kind === 'event') r.id = p.ids ? rng.pick(p.ids) : draw('event');
      if (p.kind === 'battle') r.id = draw('battle');
      if (p.kind === 'elite') r.id = rng.pick(P.elite || ex.pools.elite);
      if (p.kind === 'rest') r.id = 'rest';
      if (p.kind === 'dark') {
        // 첫 층의 밧줄은 그냥 놓여 있고, 그 아래로는 잠든 것이 깔고 누웠다
        const foe = { kind: 'battle', id: P.sleep ? rng.pick(P.sleep) : draw(p.f < 2 || P.art ? 'hallBattle' : 'battle'), rope: p.f > 1 };
        const rest = [foe, p.f === 1 ? { kind: 'rope', id: null } : good(), good()], fixed = p.cells.filter((c) => c[3]).length;
        if (fixed > 1) rest.pop();
        if (P.trap && fixed < 2 && rng.chance(P.trap)) rest[2] = { kind: 'trap', id: draw('trap') };
        if (run.expedition === 'archive') rest[rest.length - 1] = { kind: 'goods', id: 'page' };
        const left = mix(rng, rest);
        r.cells = p.cells.map((c) => Object.assign(c[3] ? { kind: 'event', id: c[3] } : left.pop(), { lit: false, done: false, known: false }));
      }
      rooms.push(r);
    });
    rooms.push({ name: 'G', x: P.floors + 1, y: 1, kind: 'goal', id: P.goal || rng.pick(ex.pools.goal), done: false, known: true });
    run.map = { rooms, halls: [] };
    run.at = run.prev = 0;
    run.rope = { n: 1, at: 1, deep: 1, near: 0, room: -1, cell: -1, lit: 0, found: 0 };
    if (DUTY[run.expedition]) run.duty = { k: run.expedition, n: 0, used: [] };
    return true;
  }

  const sleepers = (run) => (run.rope ? run.map.rooms.flatMap((r) => (r.cells || []).filter((c) => c.kind === 'battle' && !c.roam)) : []);

  // --- 묻기 ---
  const place = (run, i) => PLACES[run.expedition].rooms[i - 1] || { bg: '', hint: '' }; // 맨 아래에는 방 이름이 없다. 방 그림과 자리 이름
  const inside = (run) => (run.rope.room > 0 ? run.map.rooms[run.rope.room] : null);
  const spot = (run) => { const r = run.map.rooms[run.at], o = run.rope; return o.cell >= 0 && r.cells ? r.cells[o.cell] : r; };
  const cells = (run) => (run.rope ? run.map.rooms.flatMap((r) => (r.cells || []).filter((c) => c.kind === 'event')) : []);
  // 떠돌이 상인처럼 끼어드는 사건이 앉을 자리: 밝은 방의 사건과 주울 것이 있던 자리 하나. 제 사건이 있는 물건은 덮지 않는다
  function spare(run) {
    const cell = run.map.rooms.flatMap((r) => r.cells || []), lit = run.map.rooms.filter((r) => r.kind === 'event');
    return lit.concat(cell.some((c) => /^lab_/.test(c.id)) ? [] : cell.filter((c) => c.kind === 'goods' && c.id !== 'page').slice(-1)).filter((s) => !/^lab_/.test(s.id));
  }
  const bottom = (run) => PLACES[run.expedition].floors + 1;
  const left = (r) => (r.cells || []).filter((c) => !c.roam && !c.done).length;
  const cost = (run) => COST * Lab.lightRate(run) * Math.max(0.1, 1 + YD.battle.relicMod(run, 'lightCost'));
  const sleeper = (r) => r.cells.findIndex((c) => c.kind === 'battle' && !c.roam && !c.done);
  const risk = (run) => { const r = inside(run), p = run.light < 1 ? Math.max(RISK[3], RISK[run.rope.near]) : RISK[run.rope.near]; return r && r.cells && sleeper(r) < 0 ? Math.round(p * QUIET) : p; };
  const sneak = (run) => SNEAK[run.rope.near];
  // 그 자리에 갈 사람: 어울리는 사람이 있으면 그 사람, 없으면 자리마다 정해진 순서로 하나
  function hand(run, k) {
    const want = place(run, run.rope.room).cells[k][2];
    return run.party.find((h) => h.key === want.find((x) => run.party.some((o) => o.key === x))) || run.party[k % run.party.length];
  }

  // --- 움직이기 ---
  function moveBlocked(run, to) {
    const o = run.rope;
    if (run.phase !== 'room' || o.room > 0) return '지금은 내려갈 수 없다';
    if (to < 1 || to > bottom(run) || Math.abs(to - o.at) !== 1) return '한 번에 한 층씩';
    return to > o.deep && o.n < 1 ? '밧줄이 모자라다' : '';
  }
  function move(run, to) {
    if (moveBlocked(run, to)) return false;
    const o = run.rope;
    if (to > o.deep) { o.n--; o.deep = to; }
    o.at = to;
    return true;
  }
  const here = (run, i) => { const r = run.map.rooms[i]; return !!r && i > 0 && r.x === run.rope.at; };
  function enter(run, i) {
    const o = run.rope, r = run.map.rooms[i];
    if (run.phase !== 'room' || o.room > 0 || !here(run, i) || r.done) return false;
    const seen = r.seen;
    if (r.known && r.cells && (!seen || r.scouted)) r.cells.forEach((c) => { c.known = true; }), r.scouted = true; // 미리 알아낸 방
    if (run.duty && run.duty.k === 'ship') run.map.rooms.forEach((x) => { if (x !== r && x.x === r.x && x.kind !== 'goal' && !x.done) { x.done = x.shut = true; run.duty.slid = GOODS.bag.name; YD.run.applyEffects(run, GOODS.coin.fx); YD.run.applyEffects(run, GOODS.bag.fx); } }); // 한쪽에 들어서면 배가 기울어 맞은편이 닫히고, 그 방의 짐이 이쪽으로 미끄러져 온다
    o.room = run.at = i; o.cell = -1; run.prev = 0;
    r.known = true;
    if (!seen) YD.explore.arrived(run);
    r.seen = true;
    if (r.cells) return true;
    if (!YD.run.fights(r.kind) && Lab.prowl(run)) return true; // 떠돌이 보스
    YD.run.enter(run, r);
    if (r.kind === 'goal') face(run);
    return true;
  }
  function out(run) {
    const o = run.rope;
    if (run.phase !== 'room' || o.room < 0) return false;
    const r = inside(run);
    if (r.cells && !left(r)) r.done = true;
    o.room = o.cell = -1; run.at = run.prev = 0;
    return true;
  }
  // 한 자리를 비춘다. { woke, who, notes }를 돌려준다. woke면 이미 싸움이 열려 있다
  function shine(run, k) {
    const o = run.rope, r = o && inside(run), c = r && r.cells && r.cells[k];
    if (run.phase !== 'room' || !c || c.roam || c.lit) return null;
    const p = risk(run), was = o.near, who = hand(run, k), out = { woke: false, who, notes: [], risk: p };
    run.light = Math.max(0, run.light - cost(run));
    const dread = DREAD[o.near] + (run.light < CALM ? 3 : 0); if (dread) YD.run.applyEffects(run, { stressAll: dread });
    c.lit = c.known = true;
    o.lit++; if (run.duty && run.duty.k === 'pump') tally(run, 1); o.near = Math.min(RISK.length - 1, o.near + 1);
    if (c.kind === 'rope') { o.n++; o.found++; c.done = true; out.notes = ['밧줄 +1']; }
    if (c.kind === 'goods') { out.notes = YD.run.applyEffects(run, GOODS[c.id].fx).notes; c.done = true; if (c.id === 'page') { tally(run, 1); out.notes = ['우두머리가 약해진다']; } }
    if (run.rng.chance(p)) {
      out.woke = true; if (run.duty && run.duty.k === 'salt') tally(run, 1);
      if (WOKE) YD.run.applyEffects(run, { stressAll: WOKE });
      let i = sleeper(r);
      if (i < 0) i = r.cells.push({ kind: 'battle', id: run.rng.pick(D.EXPEDITIONS[run.expedition].pools.hallBattle), roam: true, lit: true, done: false }) - 1; // 이 방의 것은 이미 쓰러졌다: 다른 데서 왔다
      r.cells[i].lit = true;
      fight(run, i, was >= PREY ? 'hero' : null);
    } else if (c.kind === 'trap') { out.trap = true; o.cell = k; c.known = !!r.scouted; YD.run.enter(run, c); } // 비추러 간 사람이 밟는다. 미리 알던 것이면 피할 길을 고른다
    return out;
  }
  function fight(run, k, first) { // first: 'hero'면 기습당했고 'foe'면 우리가 먼저 치고, null이면 들켰다
    const r = inside(run), c = r.cells[k];
    run.rope.cell = k;
    run.phase = 'battle';
    run.battle = YD.battle.createBattle(run, c.id, c);
    if (!run.battle.enc.boss) run.battle.surprise = first;
  }
  // 비춘 자리의 것을 건드린다: 잠든 것이면 살금살금 다가가 먼저 친다(어둠이 다가와 있을수록 들키기 쉽고, 들키면 기습 없이 싸운다). 사건이면 연다
  function touch(run, k) {
    const r = run.rope && inside(run), c = r && r.cells && r.cells[k];
    if (run.phase !== 'room' || !c || !c.lit || c.done) return false;
    if (c.kind === 'battle') { const heard = run.rng.chance(sneak(run)); if (heard && run.duty && run.duty.k === 'salt') tally(run, 1); fight(run, k, heard ? null : 'foe'); return true; }
    if (c.kind !== 'event' && c.kind !== 'trap') return false;
    run.rope.cell = k;
    YD.run.enter(run, c);
    return true;
  }

  // --- run.js가 부른다 ---
  // 싸움이 끝났다. 달아났으면 밧줄로 돌아가 있고, 어둠은 가시지 않는다
  function fought(run, over) {
    if (run.delve) { if (over === 'fled') YD.delve.back(run, true); return; } // 이겼으면 보상까지 받은 뒤 leave가 마무리한다
    const o = run.rope, s = spot(run), r = run.map.rooms[run.at];
    if (over === 'fled') { if (r.cells) r.cells = r.cells.filter((c) => !c.roam); o.near = Math.max(o.near, FLED); o.room = o.cell = -1; return; }
    if (run.duty && run.duty.k === 'deep' && r.cells && s.kind === 'battle' && !s.roam) tally(run, 1);
    o.near = r.cells ? Math.min(o.near, Math.max(1, o.near - EASE)) : 0; // 어두운 방에서 싸운 소리는 남는다. 불 켜진 방에서 이기면 가신다
    if (s.rope || ((r.kind === 'battle' || r.kind === 'elite') && !run.rover && r.x < bottom(run))) { o.n++; o.found++; s.rope = false; o.gift = true; }
  }
  // 겪던 것을 마쳤다. 어두운 방이면 그 자리에 남고, 다른 방이면 밧줄로 돌아온다
  function left0(run) {
    const o = run.rope, r = run.map.rooms[run.at];
    if (run.phase !== 'room' || o.room < 0) return;
    if (run.delve) { if (r.cells) { r.cells = r.cells.filter((c) => !c.roam); if (!left(r)) r.done = true; } return YD.delve.back(run); }
    if (run.duty && run.duty.k === 'pump' && o.cell >= 0 && r.cells && (r.cells[o.cell] || {}).id === 'valve') tally(run, -DUTY.pump.drain); // 밸브를 만지고 나면 물이 빠진다
    if (run.duty && run.duty.k === 'ship' && !r.cells && r.done && r.kind !== 'goal' && r.kind !== 'elite') { o.n++; o.found++; o.gift = true; } // 밧줄이 있는 방을 놓쳤으니 여기서 얻는다
    if (r.cells) { o.cell = -1; r.cells = r.cells.filter((c) => !c.roam); if (!left(r)) r.done = true; } else if (r.done) { o.room = -1; run.at = run.prev = 0; }
  }

  YD.rope = { DUTY, BOSS, duty, tally, face, actBlocked, act, PLACES, GOODS, RISK, COST, SNEAK, EASE, DREAD, WOKE, dig, sleepers, spare, place, inside, spot, cells, bottom, left, cost, risk, sneak, sleeper, hand, moveBlocked, move, here, enter, out, shine, touch, fought, leave: left0 };
})(typeof window !== 'undefined' ? window : globalThis);
