// 마을의 숨: 언덕 마을 그림 위에서 사람들이 걸어 다니고 연기, 불빛, 물결이 움직인다. 누르면 한마디 한다. (자리는 hill-ui.js와 같은 1024×571)
(function (root) {
  const YD = root.YD, K = YD.camp, W = 1024, H = 571, T = 58, P = 1376 / 1024; // T: 선 사람의 키, P: 그림 한 점 ↔ 자리 한 칸
  const rnd = Math.random, span = (a, b) => a + rnd() * (b - a), pick = (l) => l[Math.floor(rnd() * l.length)];
  // ---------- 땅과 문 ----------
  // 단(top 봉인의 틈, mid 대장간, low 선술집, pier 부두)마다 걷는 높이와 좌우 끝. door: 드나드는 문
  const LAND = { top: [136, 236, 640], mid: [371, 196, 684], low: [517, 28, 742], pier: [519, 812, 972] };
  const DOOR = { clinic: ['mid', 288, 359], forge: ['mid', 478, 362], yard: ['mid', 690, 354], inn: ['low', 89, 511], shop: ['low', 384, 511], tavern: ['low', 661, 508], board: ['low', 744, 515] };
  const STAND = [446, 578, 616, 398, 300, 250], SIT = { clinic: [[340, 368], [392, 372], [250, 371]], inn: [[182, 517], [46, 518], [222, 519]] };
  const CHIMNEY = { clinic: [336, 166], hall: [153, 184], forge: [545, 219], yard: [723, 223], tavern: [688, 381] };
  // ---------- 말 ----------
  // idle 평소, tired 지침, hurt 다침, hire 부두에서 기다리는 사람
  const SAY = {
    knight: { idle: ['장비는 손봐 뒀다. 언제든 부르도록.', '이렇게 조용한 날도 있어야지… 오래가진 않겠지만.'], tired: '괜찮다. …조금만 앉아 있다 가겠다.', hurt: '이 정도는 상처도 아니다. …아, 누르지는 말고.', hire: '칼 쓸 사람을 찾는다고 들었다.' },
    rogue: { idle: ['왜, 또 뭐 시키려고? 나 쉬는 중이거든~', '잡화점 아저씨가 나만 보면 물건을 세더라. 억울해~'], tired: '나 지금 영업 끝났어… 내일 와~', hurt: '아야야… 이거 은화로 보상되나?', hire: '일거리 있어? 손은 빠른 편인데~' },
    priest: { idle: ['바람이 좀 잦아들었네요. 다행이에요.', '다들 밥은 챙겨 먹었을까요? 한 번 더 물어봐야겠어요.'], tired: '눈만 감고 있었어요. 자는 거 아니에요… 아마도요.', hurt: '남의 상처는 잘 보면서, 제 건 늘 늦게 보네요.', hire: '다친 분이 많다고 들었어요. 손이 필요하시죠?' },
    archer: { idle: ['저, 저기 창 위에 까마귀… 아까부터 나만 보는 것 같은데?', '활줄 갈았어. 세 번이나. …불안해서.'], tired: '바, 방금 무슨 소리 났지? …아, 내 배였나.', hurt: '안 아파… 아니, 아파. 많이 아파….', hire: '호, 혹시 여기 많이 위험해? …그래도 할게.' },
    brawler: { idle: ['심심해! 언제 나가?', '선술집에서 팔씨름 다 이겼어! 이제 아무도 안 해 줘….'], tired: '나 안 지쳤어! …다리가 지친 거야.', hurt: '하나도 안 아프다니까? 봐, 아야!', hire: '주먹 쓸 데 있다며? 나 불러!' },
    gate: { idle: ['저 문, 어제보다 조금 더 밝은 것 같지 않아?', '문 앞에 서 있으면 마음이 편해. 버릇이야.'], tired: '앉아 있으니까 오히려 어색하네.', hurt: '문짝이 대신 맞아 준 게 이 정도야.', hire: '지킬 문이 있다길래 왔어.' },
    hook: { idle: ['저 배, 밧줄 묶은 꼴 좀 봐. 누구 솜씨야?', '오늘 물때가 좋네. 나가긴 싫지만.'], tired: '닻 내렸어. 오늘은 안 움직여.', hurt: '사슬은 멀쩡해. 내가 좀 안 멀쩡하지.', hire: '배에서 막 내렸어. 다음 일은 여기서 할까 하는데.' },
    lamp: { idle: ['기, 기름은 채워 놨어요. 두 번 확인했어요.', '밤에도 불 켜진 집이 있으면 마음이 놓여요….'], tired: '등불은 아직 괜찮은데… 제가 꺼질 것 같아요.', hurt: '빛이 흔들리는 거예요, 아니면 제가 흔들리는 거예요…?', hire: '저… 불 들 사람, 필요하지 않으세요?' },
    sew: { idle: ['해진 데 있으면 지금 말해요. 나가서 터지면 늦어요.', '실이 모자라요. 다들 왜 그렇게 잘 찢어 와요?'], tired: '바늘귀가 두 개로 보여요. 오늘은 그만할래요.', hurt: '제 건 제가 꿰맸어요. 좀 삐뚤어도 괜찮아요.', hire: '꿰맬 게 많은 곳이라면서요?' },
    tuner: { idle: ['대장간 망치 소리, 오늘은 박자가 맞네.', '저 틈에서 나는 소리… 어제보다 반음 낮아.'], tired: '다들 조금만 조용히 걸어 줄래? 다 들려.', hurt: '갈비뼈에서 나면 안 되는 음이 나.', hire: '이 마을, 이상한 소리가 나네. 마음에 들어.' },
    h_hound: { idle: ['보리가 너 냄새 좋대. 아까 고기 만졌지?', '보리야, 그건 남의 집 신발이야. 내려놔.'], tired: '보리도 나도 오늘은 여기까지야.', hurt: '보리가 자꾸 핥아서 낫질 않네.', hire: '둘인데, 삯은 하나 반만 받을게.' },
    h_mask: { idle: ['오늘은 무슨 얼굴로 나갈까?', '구경꾼이 있으니 좀 낫네. 마을도 무대잖아.'], tired: '지친 얼굴은 탈이 없어. 이건 진짜야.', hurt: '걱정하는 얼굴은 넣어 둬. 나보다 네가 더 아파 보여.', hire: '빈 배역이 있다며?' },
    musa: { idle: ['…바람 소리가 칼 가는 소리 같군. 아니, 대장간인가.', '…여긴 밥이 따뜻해. 그거면 됐어.'], tired: '…앉아서도 벨 수 있어. 안 벨 거지만.', hurt: '…스쳤어. 꽤 깊게.', hire: '…자리, 비었어?' },
  };
  // ---------- 그림: 쓰는 크기로 줄여 두고 본래 것은 버린다(폰 그림 메모리) ----------
  const bank = new Map();
  function bake(src, size, tone) { // size(폭, 높이) → 줄인 그림
    const id = src; if (bank.has(id)) return bank.get(id).c || null; const slot = { c: null, m: 0 }; bank.set(id, slot); const m = new Image();
    m.onload = () => { const [w, h] = size(m.width, m.height), c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.width, c.height); if (tone) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tone; g.fillRect(0, 0, c.width, c.height); } slot.r = m.width / m.height; slot.c = c; };
    m.onerror = () => { const b = src.replace(/_\d\.webp$/, '.webp'); slot.m = b !== src ? b : 1; }; m.src = src; return null;
  }
  const sheet = (src, size) => { const c = bake(src, size, 'rgba(12,24,32,.14)'), s = bank.get(src); return c ? s : typeof s.m === 'string' ? sheet(s.m, size) : null; };
  // ---------- 사람 ----------
  let cv = null, g = null, c = null, U = 1, folk = new Map(), sky = null, last = 0, t = 0, raf = 0, trips = -1, bits = [], said = null, flock = null, flare = 0;
  const open = (id) => K.isOpen(c, id), tired = (h) => h.stress >= 50, hurt = (h) => h.hp < h.maxHp * 0.6;
  const keyOf = (h) => { const n = YD.lab.skinOf(c, h); return h.key + (n ? '_' + n : ''); };
  // 누가 어디에 있나: 출발조는 봉인의 틈 앞, 다친 사람은 치료소 앞, 지친 사람은 여관 앞, 나머지는 돌아다닌다. 부두에는 새 용병
  function cast() {
    const want = new Map(), used = { clinic: 0, inn: 0 }, party = c.party || [];
    c.roster.forEach((h) => {
      if (h.away) return; const i = party.indexOf(h.uid), sick = hurt(h) ? 'clinic' : tired(h) ? 'inn' : '';
      if (i >= 0) want.set(h.uid, { h, at: 'top', x: STAND[i], sit: !!sick });
      else if (sick && open(sick) && used[sick] < 3) { const s = SIT[sick][used[sick]++]; want.set(h.uid, { h, at: DOOR[sick][0], x: s[0], y: s[1], sit: true }); } else if (want.size < 11) want.set(h.uid, { h, at: '', sit: false });
    });
    if (open('board')) c.recruits.slice(0, 3).forEach((h, i) => want.set(h.uid, { h, at: 'pier', x: 838 + i * 52, hire: 1, sit: false }));
    for (const id of folk.keys()) if (!want.has(id)) folk.delete(id);
    const back = trips >= 0 && c.trips > trips; trips = c.trips; if (back) flare = 1; let n = 0;
    want.forEach((w, id) => {
      let f = folk.get(id); const fix = w.at && w.x !== undefined, land = w.at || pick(['mid', 'low']);
      if (!f) { f = { id, x: fix ? w.x : span(LAND[land][1], LAND[land][2]), y: 0, lane: rnd() * 6 - 2, land, dir: rnd() < 0.5 ? 1 : -1, d: rnd() * 90, wait: span(0.5, 5), pose: 0, mix: [1, 0, 0], a: 1, ph: rnd() * 9 }; folk.set(id, f); } else if (f.land === 'pier' && !w.at) Object.assign(f, { land: 'low', go: span(560, 720), wait: 0.4, hire: 0 }); /* 고용하면 부두에서 마을로 걸어 들어온다 */ else if (f.land !== land && fix) { f.land = land; f.x = w.x; f.a = 0; }
      if (back && w.at === 'top') Object.assign(f, { x: 516, land: 'top', a: 0, wait: 0.6 + n * 0.9, go: w.x, out: 1 }), n++; // 탐험에서 막 돌아왔다: 틈에서 걸어 나온다
      Object.assign(f, { h: w.h, k: keyOf(w.h), home: w.at, hx: w.x, hy: w.y, sit: w.sit, hire: w.hire, dog: w.h.key === 'h_hound' }); if (w.sit && !back) f.x = w.x;
    });
  }
  const base = (f) => (f.sit && f.hy ? f.hy : LAND[f.land][0] + f.lane * (f.land === 'top' ? 0.6 : 1));
  function think(f, dt) {
    const S = 23; f.still = true; f.a = Math.min(1, Math.max(0, f.a + (f.in ? -2.2 : f.wait > 0 && f.out ? 0 : 2.2) * dt));
    if (f.in) { if (f.a <= 0) { f.gone = (f.gone || span(3, 9)) - dt; if (f.gone <= 0) { const l = Object.keys(DOOR).filter((k) => open(k) && k !== 'board'), to = DOOR[pick(l)]; f.in = 0; f.gone = 0; f.land = to[0]; f.x = to[1]; f.go = Math.max(LAND[f.land][1], Math.min(LAND[f.land][2], to[1] + pick([-1, 1]) * span(40, 130))); } } return; }
    if (f.sit && !f.out) return; if (said && said.f === f) return;
    if (f.wait > 0) { f.wait -= dt; if (f.wait > 0) return; f.out = 0; f.pose = 0; if (f.go === undefined || f.go === null) plan(f); }
    if (f.go === null || f.go === undefined) { f.wait = span(1, 3); return; }
    const dx = f.go - f.x, mv = Math.sign(dx) * Math.min(Math.abs(dx), S * (0.9 + (f.ph % 1) * 0.25) * dt); if (Math.abs(dx) < 0.6) { f.go = null; if (f.door) { f.door = 0; f.in = 1; f.wait = 0; return; } f.wait = span(3, 9); f.pose = pick([0, 1, 1, 2]); f.turn = span(1.5, 5); if (f.sit) f.dir = f.x < 516 ? 1 : -1; return; }
    f.x += mv; f.d += Math.abs(mv); f.dir = mv < 0 ? -1 : 1; f.still = false;
  }
  function plan(f) {
    const L = LAND[f.land], busy = (x) => [...folk.values()].some((o) => o !== f && o.land === f.land && !o.in && Math.abs((o.go || o.x) - x) < 27);
    if (!f.home && rnd() < 0.3) { const l = Object.keys(DOOR).filter((k) => DOOR[k][0] === f.land && open(k) && k !== 'board'); if (l.length) { f.go = DOOR[pick(l)][1]; f.door = 1; return; } }
    for (let i = 0; i < 12; i++) { const x = f.land === 'top' ? pick(STAND) + span(-8, 8) : f.land === 'pier' ? f.hx + span(-14, 14) : span(Math.max(L[1], f.x - 190), Math.min(L[2], f.x + 190)); if (!busy(x) && Math.abs(x - f.x) > 8) { f.go = x; return; } } f.go = null;
  }
  function paint(f, dt) {
    if (f.a <= 0.01) return; const y = base(f) - (1 - f.a) * 5, px = U, z = g;
    z.save(); z.globalAlpha = f.a; z.translate(f.x, y); z.fillStyle = 'rgba(2,5,7,.5)'; z.beginPath(); z.ellipse(0, -0.5, f.sit ? 17 : 11, f.sit ? 4 : 3.6, 0, 0, 7); z.fill();
    const seat = f.sit && f.still && !f.out && f.go == null ? sheet(`assets/rest/${f.h.key}.webp`, (w, h) => [(w / h) * T * 0.8 * px, T * 0.8 * px]) : null;
    if (seat) { const h = T * 0.8, w = h * seat.r, b = 1 + 0.012 * Math.sin(t * 1.7 + f.ph); if (f.x > 516 && f.land === 'top') z.scale(-1, 1); z.drawImage(seat.c, -w / 2, -h * b + 2, w, h * b); z.restore(); return; }
    const m = sheet(`assets/walk/${f.k}.webp`, (w, h) => { const s = T * 1.1 * px * 2; return [(w / h) * s, s]; }); if (!m) { z.restore(); return; }
    const wide = m.r > 3, cell = m.c.height / 2, s = T * (wide ? 1.122 : 1.02), breath = f.still ? 1 + 0.014 * Math.sin(t * 2 + f.ph) : 1;
    const pose = f.still && f.go == null ? f.pose : 0, im = pose ? sheet(`assets/${pose === 1 ? 'ease' : 'fidget'}/${f.k}.webp`, (w, h) => { const q = (h / 330) * T * 1.122 * px; return [(w / h) * q, q]; }) : null;
    for (let i = 0; i < 3; i++) f.mix[i] = Math.max(0, Math.min(1, f.mix[i] + ((im ? pose : 0) === i ? 5 : -5) * dt)); // 자세가 겹쳐 넘어간다
    const body = im && f.mix[pose] > f.mix[0]; z.scale(f.dir, 1);
    if (body) { const S = im.c.height / px, w = im.c.width / px; z.drawImage(im.c, -w / 2, -(S - 29.1 * ((T * 1.122) / 330)) * breath, w, S * breath); } else {
      const n = f.still ? (wide ? 8 : 3) : wide ? Math.floor((f.d / 53) * 8) % 8 : [0, 1, 2, 1][Math.floor(f.d / 12.3) % 4], up = f.still || wide ? 0 : 0.9 * Math.abs(Math.sin((f.d / 12.3) * Math.PI));
      z.drawImage(m.c, n * cell, 0, cell, cell, -s / 2, -s * (wide ? 0.888 : 0.966) * breath - up, s, s * breath);
    }
    z.restore();
    if (f.dog) { const d = sheet('assets/walk/dog.webp', (w, h) => { const s = T * 1.5 * px; return [(w / h) * s, s]; }); if (d) { const C = d.c.height / 2, q = T * 0.66, want = f.x - f.dir * 24; f.dx = f.dx === undefined ? want : f.dx + (want - f.dx) * Math.min(1, dt * 1.6); const walk = Math.abs(want - f.dx) > 2, n = walk ? [0, 1, 2, 1][Math.floor(t * 5) % 4] : 3; z.save(); z.globalAlpha = f.a; z.translate(f.dx, y + 2); z.scale(walk ? Math.sign(want - f.dx) : f.dir, 1); z.fillStyle = 'rgba(2,5,7,.45)'; z.beginPath(); z.ellipse(0, -0.5, 10, 3, 0, 0, 7); z.fill(); z.drawImage(d.c, n * C, 0, C, C, -q / 2, -q * 0.95, q, q); z.restore(); } }
  }
  // ---------- 그림 조각 흔들기: 배, 깃발, 말린 약초 ----------
  const cutout = new Map(); let hill = null;
  function piece(id, x, y, w, h, f) { // 그림의 한 네모를 가장자리를 흐려 떼어 둔다
    if (cutout.has(id)) return cutout.get(id); const k = document.createElement('canvas'); k.width = w; k.height = h; const z = k.getContext('2d'); z.filter = 'brightness(1.12) saturate(1.08)'; z.drawImage(hill, x, y, w, h, 0, 0, w, h); z.filter = 'none'; z.globalCompositeOperation = 'destination-in';
    for (const [a, b] of [[w, 0], [0, h]]) { const q = z.createLinearGradient(0, 0, a, b), e = f / (a || b); q.addColorStop(0, '#0000'); q.addColorStop(e, '#000'); q.addColorStop(1 - e, '#000'); q.addColorStop(1, '#0000'); z.fillStyle = q; z.fillRect(0, 0, w, h); } cutout.set(id, k); return k;
  }
  function sway(id, x, y, w, h, amp, sp) { const k = piece(id, x, y, w, h, 3); for (let i = 0; i < h; i += 4) { const q = i / h; g.drawImage(k, 0, i, w, 4, x / P + (amp * q * Math.sin(t * sp + q * 2.2 + x)) / P, (y + i) / P, w / P, 4.4 / P); } }
  const glow = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const waver = (s) => 0.5 + 0.25 * Math.sin(t * 7.3 + s) + 0.15 * Math.sin(t * 13.1 + s * 2) + 0.1 * Math.sin(t * 2.3 + s * 3);
  // 하늘은 다녀올 때마다 바뀐다: 해질녘, 밤, 비, 새벽
  const SKY = [{ k: 'dusk', wash: [[0, '196,104,52', 0.13], [1, '60,40,60', 0.02]], lamp: 1 }, { k: 'night', wash: [[0, '6,12,34', 0.5], [1, '6,10,24', 0.26]], lamp: 1.7 }, { k: 'rain', wash: [[0, '20,34,44', 0.34], [1, '14,26,34', 0.2]], lamp: 1.3 }, { k: 'dawn', wash: [[0, '214,196,160', 0.17], [1, '150,180,176', 0.08]], lamp: 0.7 }];
  function air(dt) {
    const S = sky, lamp = S.lamp; g.globalCompositeOperation = 'source-over';
    const q = g.createLinearGradient(0, 0, 0, H); S.wash.forEach(([p, col, a]) => q.addColorStop(p, `rgba(${col},${a})`)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (S.k === 'night') for (let i = 0; i < 46; i++) { const x = (i * 197) % W, y = (i * 83) % 120; if (x > 330 && x < 640) continue; g.fillStyle = `rgba(222,232,255,${0.25 + 0.3 * Math.abs(Math.sin(t * 0.7 + i))})`; g.fillRect(x, y, i % 7 ? 1.1 : 1.9, i % 7 ? 1.1 : 1.9); }
    if (hill.complete && hill.naturalWidth) { const k = piece('boat', 1146, 498, 230, 190, 16); if (S.k !== 'night' && S.k !== 'rain' ? 1 : 0) { g.save(); g.translate(1262 / P, 655 / P + 1.5 * Math.sin(t * 1.15)); g.rotate(0.014 * Math.sin(t * 0.83)); g.drawImage(k, (1146 - 1262) / P, (498 - 655) / P, 230 / P, 190 / P); g.restore(); } sway('flag', 152, 296, 24, 46, 3, 2.1); sway('herb1', 368, 338, 58, 68, 2.4, 1.4); }
    for (let i = 0; i < 15; i++) { const q1 = (t * 0.22 + i * 0.618) % 1, x = 852 + ((i * 89) % 170), y = 441 + ((i * 37) % 118), w = 9 + (i % 4) * 6; if (y > 505 && x < 995 && y < 552) continue; g.fillStyle = `rgba(178,214,214,${0.34 * Math.sin(q1 * Math.PI)})`; g.fillRect(x - w / 2 + q1 * 5, y, w, 1.3); }
    // 봉인의 틈
    flare = Math.max(0, flare - dt * 0.28); g.globalCompositeOperation = 'lighter'; glow(518, 88, 110 + 50 * flare, '96,220,200', 0.16 + 0.07 * Math.sin(t * 1.3) + 0.3 * flare); glow(520, 160, 62, '96,220,200', 0.1 + 0.06 * Math.sin(t * 1.9 + 1)); if (rnd() < dt * (3 + flare * 26)) bits.push({ k: 'mote', x: span(496, 540), y: span(92, 190), vx: span(-4, 4), vy: span(-16, -7), a: 0, l: span(2, 4) });
    if (open('forge')) { const f = waver(1); glow(541, 322, 46 + 8 * f, '255,150,50', (0.2 + 0.22 * f) * lamp); glow(500, 352, 120, '255,140,50', (0.05 + 0.07 * f) * lamp); if (rnd() < dt * 5) bits.push({ k: 'spark', x: span(532, 552), y: 322, vx: span(-16, 12), vy: span(-34, -14), a: 0, l: span(0.5, 1.3) }); }
    for (const id in YD.hillUI.PLACE) if (open(id)) (YD.hillUI.PLACE[id].lit || []).forEach(([x, y, r], i) => glow(x, y, r * 1.9, '255,176,80', (0.1 + 0.17 * waver(x + i)) * lamp * (r > 20 ? 0.35 : 1)));
    g.globalCompositeOperation = 'source-over'; for (const id in CHIMNEY) if (open(id) && rnd() < dt * 1.5) bits.push({ k: 'smoke', x: CHIMNEY[id][0] + span(-2, 2), y: CHIMNEY[id][1], vx: span(4, 9), vy: span(-13, -9), a: 0, l: span(4, 6.5), r: span(3, 5) });
  }
  const far = (b) => b.k === 'smoke';
  function specks(dt, back) {
    bits = bits.filter((b) => { if (far(b) !== back) return true; b.a += dt; if (b.a > b.l) return false; const q = b.a / b.l; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.k === 'smoke') { const r = b.r + q * 13; glow(b.x + 3 * Math.sin(t + b.l * 5), b.y, r * 1.5, '158,172,174', 0.34 * Math.sin(Math.min(1, q * 1.15 + 0.1) * Math.PI)); } else { const mote = b.k === 'mote'; g.globalCompositeOperation = 'lighter'; g.fillStyle = mote ? `rgba(150,244,222,${0.7 * Math.sin(q * Math.PI)})` : `rgba(255,${190 - q * 90 | 0},80,${1 - q})`; g.fillRect(b.x, b.y, mote ? 1.7 : 1.5, mote ? 1.7 : 1.5); g.globalCompositeOperation = 'source-over'; } return true; });
  }
  function front(dt) { // 안개, 비, 새
    for (let i = 0; i < 4; i++) { const w = 420, x = ((t * (7 + i * 3) + i * 410) % (W + w * 2)) - w, y = [438, 300, 540, 470][i], a = (sky.k === 'dawn' ? 0.17 : 0.075) * (i === 1 ? 0.7 : 1); g.save(); g.translate(x, y); g.scale(1, 0.16); glow(0, 0, w / 2, '164,188,188', a); g.restore(); }
    if (sky.k === 'rain') { g.strokeStyle = 'rgba(176,206,214,.3)'; g.lineWidth = 0.9; g.beginPath(); for (let i = 0; i < 90; i++) { const v = 520 + (i % 5) * 50, y = ((t * v + i * 131) % (H + 60)) - 30, x = ((i * 173 + 40) % (W + 90)) - y * 0.16; g.moveTo(x, y); g.lineTo(x - 2.6, y + 16); } g.stroke(); g.strokeStyle = 'rgba(190,220,224,.34)'; for (const L of ['mid', 'low']) for (let i = 0; i < 8; i++) { const q = (t * 2.1 + i * 0.37) % 1, n = Math.floor(t * 2.1 + i * 0.37), x = LAND[L][1] + ((n * 97 + i * 211) % (LAND[L][2] - LAND[L][1])); g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(x, LAND[L][0] + ((n + i) % 8), 2 + q * 5, 0.8 + q * 1.5, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    if (!flock && sky.k !== 'rain' && rnd() < dt / 9) flock = { x: -30, y: span(40, 105), n: 2 + Math.floor(rnd() * 3), v: span(44, 62) };
    if (flock) { flock.x += flock.v * dt; g.strokeStyle = 'rgba(8,11,14,.9)'; g.lineWidth = 2.1; g.lineCap = 'round'; for (let i = 0; i < flock.n; i++) { const x = flock.x - i * 23, y = flock.y + (i % 2) * 11 + 4 * Math.sin(t * 1.3 + i), w = Math.sin(t * 9 + i * 1.9), r = 6.5; g.beginPath(); g.moveTo(x - r, y - r * 0.55 * w); g.quadraticCurveTo(x - r * 0.4, y - r * 0.5, x, y); g.quadraticCurveTo(x + r * 0.4, y - r * 0.5, x + r, y - r * 0.55 * w); g.stroke(); } if (flock.x > W + 120) flock = null; }
  }
  // ---------- 누르면 한마디 ----------
  function speak(f) {
    const L = SAY[f.h.key]; if (!L) return false; hush(); const s = f.hire ? L.hire : hurt(f.h) ? L.hurt : tired(f.h) ? L.tired : L.idle[(f.turns = (f.turns || 0) + 1) % L.idle.length];
    const e = document.createElement('div'); e.className = 'h-say'; e.innerHTML = '<b></b><span></span>'; e.firstChild.textContent = f.h.name || ''; e.lastChild.textContent = s; cv.parentNode.append(e); said = { f, e, t: 3.6 + s.length * 0.06 }; f.wait = Math.max(f.wait, 1.5); f.go = null; f.door = 0; place(); return true;
  }
  function place() { const f = said.f, x = Math.max(120, Math.min(W - 120, f.x)); said.e.style.left = `${(x / W) * 100}%`; said.e.style.top = `${((base(f) - T * (f.sit ? 0.82 : 1)) / H) * 100}%`; if (base(f) < 200) said.e.classList.add('under'); }
  function hush() { if (said) { said.e.remove(); said = null; } }
  function hit(x, y) { return [...folk.values()].filter((f) => f.a > 0.5 && !f.in && Math.abs(f.x - x) < (f.sit ? 17 : 13) && y < base(f) + 4 && y > base(f) - T * (f.sit ? 0.8 : 0.96)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; }
  document.addEventListener('click', (e) => {
    if (!cv || !cv.isConnected || !e.target.closest || !e.target.closest('.h-pic') || e.target.closest('button')) return;
    const r = cv.getBoundingClientRect(), f = hit(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H); if (!f) return hush(); if (speak(f)) { e.stopPropagation(); e.preventDefault(); YD.sound.play('click'); }
  }, true);
  // ---------- 돌리기 ----------
  let cost = 0;
  function frame(now) {
    if (!cv || !cv.isConnected) { raf = 0; cv = null; hush(); return; } raf = requestAnimationFrame(frame); if (document.hidden || now - last < 30) return;
    const dt = Math.min(0.08, (now - last) / 1000); last = now; t += dt; if (document.getElementById('modal') && !document.getElementById('modal').hidden && document.querySelector('#modal .box') && document.querySelector('#modal .box').offsetParent) return;
    const w = Math.min(1376, Math.round(cv.clientWidth * Math.min(2, window.devicePixelRatio || 1))); if (w && cv.width !== w) { cv.width = w; cv.height = Math.round((w * H) / W); if (Math.abs(w / W - U) > 0.02) { bank.clear(); } U = w / W; }
    g.setTransform(U, 0, 0, U, 0, 0); g.clearRect(0, 0, W, H); air(dt); specks(dt, true); const l = [...folk.values()]; l.forEach((f) => think(f, dt)); l.sort((a, b) => base(a) - base(b)).forEach((f) => paint(f, dt)); specks(dt, false); front(dt);
    cost = cost * 0.95 + (performance.now() - now) * 0.05; if (said) { said.t -= dt; if (said.t < 0 || !folk.has(said.f.id)) hush(); else place(); }
  }
  // 마을을 그릴 때마다 부른다
  function wake(camp) {
    const e = document.querySelector('.h-life'); if (!e) return; if (c && c !== camp && c.seed !== camp.seed) { folk.clear(); trips = -1; bits = []; } c = camp; if (said) hush(); cv = e; g = e.getContext('2d'); sky = SKY[YD.life.sky >= 0 ? YD.life.sky : c.trips % SKY.length]; if (!hill) { hill = new Image(); hill.src = 'assets/scene/hill.jpg'; }
    cast(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  YD.life = { wake, get cost() { return [cost, [...bank.values()].reduce((n, s) => n + (s.c ? s.c.width * s.c.height * 4 : 0), 0) / 1e6, bank.size]; }, sky: -1, SAY, LAND, get folk() { return [...folk.values()].map((f) => ({ id: f.id, k: f.k, land: f.land, x: Math.round(f.x), y: Math.round(base(f)), sit: f.sit, in: !!f.in, a: f.a, still: f.still })); } };
})(window);
