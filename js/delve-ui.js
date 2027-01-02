// 위에서 보며 걷는 던전의 화면: 바닥을 누르면 걷고, 등불이 닿는 곳만 보인다. 규칙은 delve.js에 맡긴다.
// 그림은 세로 600짜리 화면으로 그리고, 단추와 말풍선은 rope-ui.js의 1280×720 무대(#rp) 위에 얹는다.
(function (root) {
  const YD = root.YD, D = YD.data, V = YD.delve, R = YD.run, UI = YD.ui, S = YD.sound, Lab = YD.lab;
  const box = document.getElementById('rope'), st = document.getElementById('rp'), cv = document.createElement('canvas'), g = cv.getContext('2d'), ink = document.createElement('canvas'), ix = ink.getContext('2d');
  cv.id = 'dv'; cv.hidden = true; box.insertBefore(cv, box.firstChild);
  const TALL = 146, GAP = 64, SPEED = 185, RUN = 1.75, DASH = new Set(['knight', 'musa', 'rogue', 'archer', 'priest']), Q = 5, ORDER = [0, 1, 2, 1], REACH = 92, SENSE = 165, HEAR = 150, SEE = 235, UP = 1.2; // UP: 그림 1이 무대에서 차지하는 크기
  let run = null, on = false, VW = 1066, VH = 600, X0 = 0, Y0 = 0, k0 = 1, scale = 1, trail = [], path = [], face = {}, seen = {}, cam = [0, 0], fade = 0, next = null, held = null, prey = null, moving = false, born = null, brave = false, goal = null, rip = [], eyes = [], noise = {}, beat = {}, hurt = 0, busy = false, last = 0, told = {}, sayT = 0, talker = null, near = [], orbKey = '', orbAt = {}, shown = 100, lit = -1, raf = 0, pos = [0, 0], tok = 0, since = 0;
  let heel = null, lean = 0, reel = 0; // 배가 기우는 중, 지금 기운 정도, 감개가 돌아간 각도
  let rings = [], tread = 0; // 발소리가 퍼지는 고리
  const pics = new Map();
  function pic(src) { let m = pics.get(src); if (!m) { m = new Image(); m.onload = () => { m.ok = true; }; m.src = src; pics.set(src, m); } return m.ok ? m : null; }
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; st.append(e); return e; }, $ = (s) => st.querySelector(s);
  const wait = (n) => new Promise((r) => setTimeout(r, n)), rnd = Math.random;
  function fit() {
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
    k0 = Math.min(W / 1280, H / 720); X0 = (W / k0 - 1280) / 2; Y0 = (H / k0 - 720) / 2; VW = W / k0 / UP; VH = H / k0 / UP;
    const d = Math.min(2, root.devicePixelRatio || 1) * ((YD.phone && YD.phone.phone && Math.min(innerWidth, innerHeight) / H) || 1); scale = (H * Math.max(0.6, d)) / VH; cv.width = Math.round(VW * scale); cv.height = Math.round(VH * scale); ink.width = Math.ceil(VW / Q); ink.height = Math.ceil(VH / Q);
  }
  new ResizeObserver(() => { if (on) fit(); }).observe(box);
  const sx = (x) => (x - cam[0] + VW / 2) * UP - X0, sy = (y) => (y - cam[1] + VH / 2) * UP - Y0; // 그림 속 자리 → 무대 자리
  const art = (m, lit) => `assets/topv/${m.k}${(m.bud === 2 || (m.pool !== undefined && V.wet(run, m))) !== !!lit ? 'b' : ''}.webp`; // 꽃이 핀 방과 물이 찬 방은 그림이 따로 있다. lit이면 반대쪽 그림
  const under = () => run.delve.lit !== undefined, /* 봉인의 문턱 */ bright = (m) => m.bud === 2 || m.lamp === 2, afloat = () => run.delve.tilt !== undefined && !under(), quiet = () => !run.goal && (under() ? !!form().beat : !!run.duty && run.duty.k === 'chapel'), ears = () => (form().beat ? room().spots.filter((s) => s.walk && !dead(s)) : []), room = () => V.here(run), form = () => V.form(run), dead = (s) => V.done(run, s), radius = () => 160 + 2.2 * run.light;

  // ---------- 사람 ----------
  const crew = () => run.party.flatMap((h) => { const n = Lab.skinOf(run, h), l = [{ id: h.uid, k: h.key + (n ? '_' + n : ''), h }]; if (h.key === 'h_hound') l.push({ id: h.uid + 'dog', k: 'dog', dog: 1, h }); return l; }).map((w, i) => { w.i = i; return w; });
  const look = (id) => (face[id] = face[id] || { x: 1, y: 1, p: null, d: 0, still: 9, ax: 0, ay: 0, off: 0 }); let pace = 0, fast = false, tense = false; // fast: 뛰는 중
  // 앞사람 발자취에서 n만큼 뒤
  function at(n) { let q = pos, l = 0; for (let i = trail.length - 1; i >= 0; i--) { const p = trail[i], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l + d >= n) { const k = (n - l) / (d || 1); return [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k]; } l += d; q = p; } return q; }
  // 지금 자리에 일행을 세운다. 뒷사람은 들어온 쪽에 모여 있다가 따라온다
  let facing = [1, 1];
  function gather(ok) {
    const f = form(), c = V.near(ok, ...f.floor.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]).map((v) => v / f.floor.length)), d = Math.hypot(pos[0] - c[0], pos[1] - c[1]) || 1, ux = (pos[0] - c[0]) / d, uy = (pos[1] - c[1]) / d; trail = [];
    for (let i = 70; i > 0; i--) { const q = [pos[0] + ux * i * 3.1, pos[1] + uy * i * 3.1]; trail.push(V.okAt(ok, ...q) ? q : V.near(ok, ...q)); } trail.push(pos.slice()); facing = [ux > 0 ? -1 : 1, uy > 0 ? -1 : 1];
  }
  function place() {
    if (under() && room().tap) V.refill(run, run.delve.pos); const ok = V.open(run); pos = V.near(ok, ...run.delve.pos); gather(ok); if (heel && heel.ph === 'slide') heel = null; if (form().march) room().spots.forEach((s) => { const id = s.r + '/' + s.c, b = beat[id]; if (b && s.walk && b.ph !== 'daze') delete beat[id]; }); // 지키는 무리는 제자리에서 다시 시작한다
    ebb = 0; face = {}; crew().forEach((w, i) => { const h = at(i * GAP), q = V.okAt(ok, ...h) ? h : V.near(ok, ...h); Object.assign(look(w.id), { x: facing[0], y: facing[1], o: [q[0] - h[0], q[1] - h[1]] }); }); blow = push = flow = null; leaves = [];
    cam = [pos[0], pos[1] - 50]; path = []; goal = null; held = null; rip = []; eyes = []; rings = []; tread = 0; noise = {}; brave = false; sought = null; born = pos.slice(); near = []; orbKey = ''; vis = {}; fades = []; thin = {}; const o = $('#dvorbs'); if (o) o.innerHTML = ''; hush();
    room().ex.forEach((e) => { if (e) pic(art(run.delve.rooms[e.to])); }); if (room().bud === 1 || room().pool !== undefined) pic(art(room(), 1)); // 옆방 그림을 미리 받아 둔다
  }
  // ---------- 책장: 불빛과 눈길을 막는다 ----------
  const gloom = document.createElement('canvas'), gx = gloom.getContext('2d'), SHH = 153, SHV = 307; let vis = {}, fades = [], thin = {};
  const sees = (p) => !room().sh || V.sees(room(), pos, p);
  // 책장 뒤로 지는 그림자. z는 그림 좌표로 맞춰 둔 붓, at은 불빛 자리
  function cast(z, m, at, far) { V.rects(m).forEach(([a, b, c, d]) => { if (Math.hypot(Math.max(a - at[0], 0, at[0] - c), Math.max(b - at[1], 0, at[1] - d)) > far) return; const q = [[a, b], [c, b], [c, d], [a, d]], o = ([x, y]) => { const k = 1900 / (Math.hypot(x - at[0], y - at[1]) || 1); return [x + (x - at[0]) * k, y + (y - at[1]) * k]; }; q.forEach((p, i) => { const n = q[(i + 1) % 4], u = o(p), v = o(n), A = (n[0] - p[0]) * (at[1] - p[1]) - (n[1] - p[1]) * (at[0] - p[0]); if (A >= 0) return; /* 불빛을 마주 보는 변만 */ z.beginPath(); z.moveTo(...p); z.lineTo(...n); z.lineTo(...v); z.lineTo(...u); z.closePath(); z.fill(); }); }); }
  // 밝힌 자리의 기억. 발자국을 따라 다시 만들 수 있다
  function memory(i) {
    if (seen[i]) return seen[i]; const c = (seen[i] = document.createElement('canvas')); c.width = 192; c.height = 128; run.delve.rooms[i].trod.forEach((p) => stamp(c, p[0], p[1] - 46, 250, run.delve.rooms[i], p)); return c;
  }
  const spare = document.createElement('canvas'); spare.width = 192; spare.height = 128;
  function stamp(c, x, y, r, m, from) { if (m && m.sh) { const w = spare.getContext('2d'); w.globalCompositeOperation = 'source-over'; w.clearRect(0, 0, 192, 128); stamp(spare, x, y, r); w.save(); w.globalCompositeOperation = 'destination-out'; w.scale(1 / 8, 1 / 8); w.fillStyle = '#000'; cast(w, m, from, 600); w.restore(); c.getContext('2d').drawImage(spare, 0, 0); return; }
    const z = c.getContext('2d'), q = z.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, '#fff'); q.addColorStop(0.7, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); z.save(); z.scale(1 / 8, 1 / 8); z.translate(x, y); z.scale(r, r * 0.78); z.fillStyle = q; z.fillRect(-1, -1, 2, 2); z.restore(); }

  // ---------- 동료의 말 ----------
  const SAY = {
    two: { rogue: '길이 갈리네? 난 아무 데나 좋아~', knight: '길이 갈라지는군. 흩어지지 말고 한쪽씩 본다.', priest: '길이 여럿이네요… 초가 남아 있을 때 둘러봐요.', brawler: '길이 많네! 아무 데나 가 보자.', lamp: '길이 갈려요… 어느 쪽부터 비출까요?', musa: '길이 갈렸다. 바람이 부는 쪽부터 보지.', '': '길이 갈리네. 어느 쪽부터 볼까?' },
    water: { archer: '저, 저기… 물속에 뭐가 있는 것 같은데. 첨벙대지 말자, 응?', gate: '물가로 돌아가자. 첨벙대면 다 깨우겠어.', sew: '물은 되도록 피해요. 소리가 크게 나요.', '': '물이네. 첨벙거리면 누가 깰지도 몰라.' },
    trap: { rogue: '잠깐, 저 돌만 튀어나왔네? 밟지 마~', knight: '멈춰. 저 돌은 밟지 마라.', priest: '잠깐만요, 저 돌… 이상해요.', hook: '잠깐! 저 돌 밑에 뭐 있어.', musa: '…멈춰. 저 돌, 소리가 비어 있어.', '': '잠깐, 저 돌 조심해. 혼자만 튀어나와 있어.' },
    low: { priest: '초가 얼마 안 남았어요… 서둘러요.', lamp: '불이… 불이 자꾸 작아져요.', archer: '어, 어두워지는데? 우리 나갈 수 있는 거 맞지?', knight: '초가 짧아졌다. 기름을 아끼지 마.', '': '초가 얼마 안 남았어. 서두르자.' },
    foe: { priest: '쉿… 자고 있어요.', lamp: '자, 자고 있어요… 조용히….', sew: '쉿. 깨우지 마요.', brawler: '자고 있네. …지금 칠까?', knight: '자고 있군. 먼저 치려면 지금이야.', '': '쉿. …자고 있어.' },
    guard: { rogue: '누가 왔다 갔다 하네. 등 돌릴 때 가자~', knight: '지키는 놈들이 있다. 등을 보일 때 친다.', archer: '저, 저쪽 안 보고 있을 때 지나가면 안 될까…?', '': '누가 서성거려. 등 돌릴 때를 노리자.' },
    gate: { priest: '길을 막고 있어요… 비켜 갈 틈이 없네요.', lamp: '저, 저길 지나가야 해요…?', sew: '비켜 줄 생각은 없어 보이네요.', brawler: '드디어 제대로 된 상대네!', '': '…길을 막고 있네. 비켜 갈 틈도 없어 보여.' },
    shelf: { rogue: '책장으로 길을 막아 놨네? 숨바꼭질하기 딱 좋겠다~', knight: '책장이 시야를 가린다. 모퉁이마다 먼저 살펴라.', priest: '책장이 높네요… 저 너머가 안 보여요.', archer: '책장 뒤에 뭐 없지? 없다고 해 줘….', brawler: '책이 뭐 이리 많아. 길이 하나도 안 보이네!', musa: '…책장이 눈을 가린다. 모퉁이를 조심해.', lamp: '불빛이 책장에 막혀요… 가까이 가야 보이겠어요.', '': '책장에 가려서 안 보여. 모퉁이를 조심하자.' },
    page: { rogue: '어, 종이가 떨어져 있네. 따라가 보자~', knight: '찢긴 종이다. 누가 흘리고 간 흔적이군.', priest: '종잇조각이에요… 저쪽으로 이어져 있어요.', sew: '종이가 이어져 있네요. 따라가 봐요.', '': '종잇조각이 이어져 있어. 따라가 볼까?' },
    glow: { rogue: '책장 너머에 불빛 보여? 누가 돌아다니네~', knight: '책장 너머에 불빛이 움직인다. 책장 뒤에 붙어라.', archer: '저, 저 불빛 우리 거 아니지…? 숨자, 숨자.', lamp: '저건 제 불이 아니에요… 누가 오고 있어요.', '': '책장 너머에 불빛이 움직여. 들키지 말자.' },
    duty: { '': '찢긴 기록이 책장 사이에 흩어져 있대. 맨 아래 있는 놈의 약점이 적혀 있을지도 몰라.' },
    salt: { knight: '광부들이 아직 자고 있다. 조용히만 가면 갱도장 뒤를 칠 수 있을지도 모르겠군.', rogue: '다들 자고 있네? 살금살금 가서 갱도장 깜짝 놀라게 해 주자~', archer: '자, 자고 있으니까… 우리 진짜 조용히 가는 거다? 응?', brawler: '조용히 가야 된다고? …알았어, 노력은 해 볼게!', '': '광부들이 다 자고 있어. 시끄럽게만 안 하면 갱도장 뒤를 칠 수 있을지도 몰라.' },
    cart: { rogue: '오, 광차다! 이거 타면 안쪽까지 한 번에 가겠는데~?', knight: '선로가 안쪽으로 이어져 있군. 빠르긴 하겠다만… 온 갱도가 다 들을 거다.', archer: '서, 설마 저거 타자는 건 아니지…? 저기 막혀 있잖아!', priest: '이걸 타면 금방 가겠지만… 소리가 꽤 클 거예요.', brawler: '광차다! 타자, 타자! 저런 판자쯤은 그냥 부숴!', gate: '굴이 판자로 막혔네. …광차로 받으면 뚫리긴 하겠다.', lamp: '이거 타면… 엄청 시끄럽겠죠…?', hook: '바퀴는 멀쩡하네. 타면 금방인데… 좀 요란할걸?', '': '광차네. 타면 금방이겠지만, 꽤 시끄러울 것 같은데.' },
    ride: { rogue: '야호~!! 더 빨리, 더 빨리~!', knight: '다들 꽉 잡아!! …이거 멈추긴 하는 건가?!', priest: '꺄아아…! 초, 초가 꺼져요!!', archer: '내려 줘! 내려 줘어어!!', brawler: '으하하하! 이거 완전 재밌잖아!!', gate: '…이거 누가 모는 거야? 아무도?!', hook: '배보다 더 흔들리잖아!!', lamp: '으아아, 머리 숙여요, 머리!!', sew: '혀 깨물어요! 다들 입 다물어요!!', tuner: '뭐라고?! 하나도 안 들려!!', h_hound: '보리야, 꽉 붙어!! …넌 왜 신났어?!', h_mask: '손 놓고 타면 더 재밌다던데?!', musa: '…삿갓!! 내 삿갓!!', '': '꽉 잡아!!' },
    garden: { priest: '꽃이 불을 먹는대요… 초를 조금 나눠 주면, 이 안도 환해지지 않을까요?', lamp: '여기 꽃들은 등불을 먹고 자란대요. 저… 조금만 나눠 줘도 될까요?', rogue: '불 먹는 꽃이라며? 편식이 심하네~ 조금 나눠 줘 볼까?', knight: '꽃에게 불을 나눠 주라고? …우리 것도 넉넉하진 않다만.', archer: '저 꽃들, 불 먹고 큰다며. …우리는 안 먹겠지? 응?', '': '저 꽃, 불을 먹고 큰다던데. 조금 나눠 주면 길이 열릴지도 몰라.' },
    pump: { gate: '수문이 여럿이네. 밸브 하나 돌리면 물길이 통째로 바뀌겠어.', hook: '물길을 바꾸는 밸브가 어디 있을 거야. 한쪽을 빼면 다른 쪽이 차겠지.', knight: '물이 차오르고 있군. 오래 끌면 불리하다.', '': '여긴 물이 계속 차오르네. …서두르는 게 좋겠어.' },
    brim: { hook: '이건 못 건너. 물살이 세. 밸브부터 찾자.', archer: '저, 저기 빠지면 끝이지…? 밸브 찾자, 밸브!', rogue: '헤엄은 좀… 밸브를 찾아서 물을 빼 볼까?', gate: '물이 문이네. 그럼 밸브가 열쇠겠지.', priest: '깊어요… 어딘가에서 물을 뺄 수 있을 거예요.', '': '물이 깊어서 못 건너겠어. 밸브를 찾아서 빼야겠네.' },
    tap: { brawler: '밸브다! 내가 돌릴래!', rogue: '오, 밸브네? 돌리면 어디가 마르려나~', sew: '돌리면 이쪽은 마르고, 저쪽은 잠기겠네요.', '': '밸브네. 돌리면 물길이 바뀌겠어.' },
    drain: { rogue: '오~ 물 빠진다. 바닥에 뭐 좀 떨어져 있나?', knight: '물이 빠졌다. 다시 차기 전에 건넌다.', hook: '썰물이네. 지금 건너자.', '': '물이 빠졌어! 이제 건널 수 있겠다.' },
    flood: { rogue: '여긴 잠겼네. 그럼 저쪽이 말랐겠지?', gate: '이쪽은 닫혔고, 저쪽이 열렸겠네.', '': '여긴 물이 찼네. 대신 다른 데가 말랐을 거야.' },
    wash: { rogue: '어… 방금 떠내려간 거, 걔네 맞지? 안녕~', knight: '싸움 하나 덜었군.', archer: '떠, 떠내려갔다…! 잘 가! 오지 마!', brawler: '아~ 내가 때리려고 했는데!', priest: '저런… 헤엄은 칠 줄 알겠죠?', hook: '물 앞에서 잠들면 저렇게 되는 거야.', '': '자던 녀석들이 통째로 쓸려 갔네….' },
    bud: { lamp: '저기, 봉오리가 있어요… 배고파 보여요.', priest: '봉오리네요… 초를 조금 나눠 줄까요?', sew: '말랐네요. 그래도 아직 살아 있어요.', h_mask: '주인공이 아직 자고 있네. 조명이 필요하겠어.', '': '유리꽃이네. 아직 안 피었어.' },
    vine: { rogue: '덩굴이 길을 꽉 막았네. 꽃한테 부탁해 볼까? 아니면 그냥 확 지나가?', knight: '가시덩굴이다. 못 지나갈 건 없다만, 다들 긁힐 거다.', archer: '저, 저 가시 사이로 가자는 건 아니지…?', brawler: '이까짓 가시! …근데 좀 따갑긴 하겠다.', sew: '그냥 지나가면 다 긁혀요. 꿰매는 건 저고요.', gate: '가시로 잠근 문이네. 밀고 가면 열리긴 해. 아플 뿐이지.', musa: '…칼로 쳐도 금방 다시 자란다. 지나가려면 긁힐 각오를 해.', '': '덩굴이 길을 막았네. 헤치고 가면 다들 긁히겠어.' },
    bloom: { rogue: '우와~ 이건 좀 훔쳐 가고 싶은데?', knight: '…이런 곳에도 피는군.', archer: '우와…! 어, 나 지금 하나도 안 무서워!', priest: '예뻐요… 초를 나눠 주길 잘했어요.', brawler: '오오! 터지는 줄 알았네! 예쁘다!', gate: '문이 열렸네. 이런 열쇠도 있구나.', hook: '와… 뭍에서 본 것 중에 제일 예쁘네.', lamp: '폈어요…! 제 불로 폈어요!', sew: '잘 아물었네요. 아니, 잘 폈네요.', tuner: '들려? 꽃잎 열리는 소리. 맑은 음이야.', h_hound: '보리야, 먹는 거 아니야. …먹으면 안 돼!', h_mask: '이제야 막이 올랐네. 박수!', musa: '…눈이 부시네. 삿갓 쓰고 오길 잘했어.', '': '우와… 환해졌다.' },
    ouch: { rogue: '아야야… 이거 새 옷인데~', knight: '큭… 멈추지 말고 지나가라!', archer: '따가, 따가! 아야!', brawler: '아얏! 안 아파! …조금 아파!', sew: '가만히 있어요. 뽑아 줄게요.', lamp: '아, 따가워요…!', '': '아야… 다들 괜찮아?' },
    bask: { knight: '꽃 빛 때문인가… 깰 기미가 없군.', rogue: '쟤네 완전 꿀잠 자는데? 지금이 기회야~', archer: '꽃이 환하니까 푹 자네… 우리 그냥 살금살금 지나가자, 응?', '': '꽃 빛이 좋은가 봐. 깨지도 않고 자네.' },
    chapel: { priest: '여긴… 목소리를 낮춰야 할 것 같아요. 발소리도요.', rogue: '쉿~ 여기 애들 귀가 엄청 밝대. 발끝으로, 발끝으로~', knight: '보는 것보다 듣는 게 빠른 놈들이라더군. 발소리를 죽여라.', archer: '수, 숨소리까지 들리는 건 아니지…? 나 숨 참을까?', brawler: '살금살금? 나 그거 제일 못하는데…!', tuner: '여기선 다들 듣고만 있어. …우리 발소리, 생각보다 크다?', '': '여기 놈들은 소리를 듣고 쫓아온대. 발소리를 조심하자.' },
    ear: { rogue: '쟤 봐, 이쪽은 쳐다보지도 않네? 조용히만 가면 옆으로 지나가도 모르겠는데~', knight: '귀를 세우고 다니는군. 소리만 내지 마라.', archer: '저, 저쪽 듣지 마라, 듣지 마라…!', '': '눈은 안 쓰는 것 같아. 소리만 안 내면 모를 거야.' },
    rug: { rogue: '오, 융단. 여긴 쿵쿵 걸어도 티도 안 나겠다~', knight: '융단 위로 가자. 발소리가 덜 난다.', '': '융단 위는 조용하네. 이쪽으로 밟고 가자.' },
    creak: { brawler: '윽, 마루가 삐걱대! 나 안 무거워! 마루가 낡은 거야!', archer: '사, 삐걱거렸어! 방금 나 아니야!', gate: '마루가 낡았네. 돌아가는 게 낫겠어.', '': '마루가 낡아서 삐걱거려. 여긴 크게 들리겠는데.' },
    organ: { tuner: '풍금이네. 바람이 한 번은 남아 있겠어. …울리면 다 몰려오겠지만.', rogue: '풍금이다! 이거 빵 울리고 튀면, 다들 이리로 오겠지~?', knight: '이걸 울리면 놈들이 이쪽으로 몰리겠군.', '': '풍금이네. 울리면 다들 이쪽으로 오지 않을까?' },
    heard: { rogue: '(속삭이며) 얼음~! 움직이면 들켜!', knight: '(속삭이며) 멈춰라. 움직이지 마.', archer: '(입을 틀어막는다)', '': '(속삭이며) 쉿, 들었나 봐. 움직이지 마.' },
    lured: { rogue: '속았다, 속았어~ 지금이야!', knight: '풍금에 정신이 팔렸다. 지금 움직인다.', '': '다 풍금 쪽으로 갔어. 지금 가자!' },
    ship: { hook: '배가 기울었네. 어딘가에 감개가 있을 거야. 그걸 돌리면 반대로 눕겠지.', gate: '짐을 하나도 안 묶어 놨네. 배가 기울면 전부 문을 막겠어.', rogue: '바닥이 비스듬하네~ 짐에 깔리면 납작해지겠는데?', knight: '화물이 묶여 있지 않군. 미끄러지는 길에는 서지 마라.', archer: '바, 방금 기울었지? 나만 그런 거 아니지?', '': '배가 기울어 있어. 짐이 미끄러질 수도 있으니까 조심하자.' },
    crank: { hook: '닻줄 감개야. 돌리면 조금 있다가 배가 기울어. 그때 길에 서 있지만 마.', brawler: '이거 돌리면 되지? 힘쓰는 건 나한테 맡겨!', rogue: '돌리면 짐이 쭈욱~ 미끄러지겠지? 쟤네를 길 위로 부르면 어떨까?', knight: '감개를 돌리면 소리가 날 거다. 놈들이 이쪽으로 오겠지. …마침 짐이 미끄러지는 길로.', '': '닻줄 감개네. 돌리면 배가 반대로 기울 거야.' },
    groan: { knight: '온다! 길에서 비켜라!', rogue: '온다, 온다~! 다들 비켜!', archer: '기, 기운다! 기울어진다고!', hook: '꽉 잡아! 짐 내려온다!', brawler: '어어, 기운다!', '': '배가 기운다! 비켜!' },
    crush: { rogue: '으… 아프겠다. 지금 가면 되겠는데?', knight: '제대로 깔렸군. 일어나기 전에 친다.', archer: '와… 나 저기 안 서 있길 잘했다….', brawler: '으하하! 시원하게 들이받았네!', priest: '저런… 괜찮으신… 아니, 지금이에요!', hook: '짐 안 묶으면 저렇게 된다니까.', '': '깔렸어! 정신 못 차릴 때 가자.' },
    squash: { rogue: '아야야… 내 허리….', knight: '크윽… 비키라고 했을 텐데. …나한테 한 말이다.', archer: '나 납작해졌어? 납작해졌지?!', sew: '움직이지 말아요. 어디 부러졌나 볼게요.', '': '으윽… 다들 괜찮아?' },
    jam: { gate: '짐이 문을 막았네. 배를 기울여야 치워지겠어.', brawler: '밀어도 꿈쩍도 안 해! …나도 안 되는 게 있네.', '': '짐이 문을 막고 있어. 배를 반대로 기울이면 치워질 거야.' },
    seal: { knight: '마지막 문은 사슬로 묶여 있다더군. 꺼진 큰 등을 둘은 켜야 풀린다.', priest: '여긴 불이 다 꺼졌네요… 큰 등이 셋 있대요. 둘만 켜도 문이 열린다고….', rogue: '큰 등 셋 중에 둘만 켜면 문이 열린대. 하나는 봐주는 건가~?', lamp: '등이… 다 꺼져 있어요. 제가 켜 줄게요. 켜게 해 주세요.', gate: '마지막 문이네. …큰 등을 둘은 켜야 열린대.', archer: '여, 여기가 진짜 끝이지…? 등 두 개만 켜고 얼른 가자, 응?', brawler: '등 켜고, 문 열고, 때려눕히고! 간단하네!', '': '꺼진 큰 등이 셋 있대. 둘을 켜면 마지막 문이 열린다나 봐.' },
    lamp: { lamp: '이 등… 아직 조금 따뜻해요. 불만 옮기면 돼요.', rogue: '크다~ 이거 켜면 여기 훤해지겠는데?', knight: '꺼진 등이군. 불을 옮겨 붙이자.', priest: '불을 나눠 줄게요… 오래 기다렸죠?', '': '꺼진 큰 등이네. 불을 옮겨 붙이자.' },
    lit: { knight: '켜졌군. …이제 놈도 우리가 온 걸 알겠지.', lamp: '켜졌어요…! 제 불로요!', priest: '따뜻해요… 여기 있는 동안은 초를 아껴도 되겠어요.', rogue: '우와~ 눈부셔! 쟤네도 눈 못 뜨겠지?', archer: '밝다…! 나 그냥 여기서 살래!', brawler: '으하하! 훤하다, 훤해!', gate: '들었어? 사슬 하나가 풀렸어.', hook: '등대 같네. …길 잃을 일은 없겠어.', musa: '…어둠이 물러섰다.', tuner: '멀리서 쇳소리가 났어. 사슬 하나가 떨어졌네.', sew: '이제 좀 보이네요. 다친 데 없는지도요.', '': '켜졌다…! 훤하네.' },
    bound: { gate: '사슬로 잠근 문이네. 큰 등을 켜야 풀리겠어.', brawler: '으랏차! …안 끊어지네. 등부터 켜자!', rogue: '자물쇠도 없네. 이건 나도 못 따~ 등부터 켜야겠다.', '': '사슬이 걸려 있어. 큰 등을 더 켜야 해.' },
    greed: { lamp: '등불이… 빨리 줄어요. 누가 먹고 있나 봐요.', knight: '초가 빨리 닳는군. 놈이 눈치챘다.', archer: '저, 저기, 등불이 아까보다 빨리 줄지 않아…?', '': '등불이 더 빨리 줄어. …놈이 눈치챘나?' },
    valve: { hook: '여긴 물이 금방 돌아와. 돌리고 바로 뛰어야 해.', rogue: '돌리고~ 냅다 뛰기! 준비됐지?', knight: '물이 빠지는 건 잠깐이다. 돌리면 멈추지 말고 뛰어라.', archer: '도, 돌리면 뛰는 거지? 나 먼저 뛰어도 돼?', '': '밸브네. 물이 금방 다시 찰 것 같아. 돌리면 바로 뛰자.' },
    dash: { rogue: '빠졌다! 뛰어, 뛰어~!', knight: '지금이다! 뛰어라!', archer: '뛰어! 뛰어어!', hook: '썰물이다! 뛰어!', brawler: '가자아아!', '': '물 빠졌다! 뛰어!' },
    again: { hook: '다시 찼네. 한 번 더 돌리자.', '': '물이 다시 찼어. 한 번 더 돌려야겠네.' },
    washed: { hook: '푸하! …이래서 바로 뛰라고 했잖아.', archer: '푸하! 살았다! 나 살았지?!', rogue: '에취! …다 젖었네~', knight: '푸하…! 다들 무사한가.', '': '푸하…! 다들 괜찮아?' },
    winch: { hook: '권양기네. 돌리면 저 돌이 끌려가겠어. 소리는 좀 날걸?', knight: '저 돌 뒤에 등이 있다. 권양기를 돌리면 치워지겠지. …놈들도 오겠지만.', brawler: '저 돌 치우면 되지? 돌리는 건 나한테 맡겨!', '': '권양기야. 돌리면 저 큰 돌이 끌려가겠어.' },
    drag: { knight: '온다! 길에서 비켜라!', rogue: '온다, 온다~! 다들 비켜!', archer: '우, 움직인다! 저거 움직인다고!', brawler: '어어, 움직인다!', '': '돌이 움직인다! 비켜!' },
    flat: { rogue: '으… 아프겠다. 지금 가면 되겠는데?', knight: '제대로 깔렸군. 일어나기 전에 친다.', archer: '와… 나 저기 안 서 있길 잘했다….', brawler: '으하하! 시원하게 들이받았네!', priest: '저런… 괜찮으신… 아니, 지금이에요!', '': '깔렸어! 정신 못 차릴 때 가자.' },
    ash: { rogue: '재가 푹신하네. 여긴 쿵쿵 걸어도 티도 안 나겠다~', knight: '재 위로 가자. 발소리가 덜 난다.', '': '재가 두껍게 깔렸네. 이 위는 조용하겠어.' },
    rattle: { tuner: '사슬 뭉치네. 당기면 다들 이리로 오겠어. 한 번뿐이고.', rogue: '이거 당기면 와르르 쏟아지겠지? 다들 구경 오겠네~', knight: '이걸 당기면 놈들이 이쪽으로 몰리겠군.', '': '늘어진 사슬이네. 당기면 다들 이쪽으로 오지 않을까?' },
    fooled: { rogue: '속았다, 속았어~ 지금이야!', knight: '사슬에 정신이 팔렸다. 지금 움직인다.', '': '다 사슬 쪽으로 갔어. 지금 가자!' },
    chair: { priest: '빈 의자네요… 한 분만 잠깐 앉아 보시겠어요?', brawler: '오, 의자! 딱 한 명만 앉으라고? 에이~', '': '빈 의자네. 누가 잠깐 앉아 볼까?' },
    seated: { rogue: '으… 이 의자, 엉덩이가 아니라 마음이 무거워지는데?', knight: '…내가 앉아 있을 테니, 다들 숨 좀 돌려라.', priest: '제가 대신 들을게요… 다들 잠깐 쉬세요.', archer: '어, 어째서 내가…? 빨리 일어나도 되지?', brawler: '가만히 앉아 있는 게 세상에서 제일 힘들어!', '': '…내가 앉을게. 다들 잠깐이라도 쉬어.' },
    nag: {
      rogue: ['나 여기서 뿌리내리겠어~ 슬슬 갈까?', '혹시 길 잃은 거야? 괜찮아, 나만 알고 있을게~', '내 주머니가 아직 텅텅 비었거든? 좀 가자~'],
      knight: ['다들 넋 놓고 있을 건가? …나도 잠깐 그랬다만.', '여기서 저녁이라도 먹을 생각인가? 움직이자.', '이러다 갑옷에 녹슬겠군… 농담이다. 아니, 반은 진심이야.'],
      archer: ['저… 우리 안 가? 가만히 있는 게 더 무서운데….', '호, 혹시 나만 빼고 다 뭐 본 거 아니지? 얼른 가자, 응?', '다리가 후들거려서 이러는 건 아니고… 슬슬 가면 안 될까?'],
      priest: ['저… 혹시 서서 주무시는 건 아니죠?', '이러다 초가 먼저 지치겠어요. 슬슬 가 볼까요?', '제가 기다리는 건 잘하는데… 다리는 아니라네요.'],
      brawler: ['이러다 주먹에 먼지 쌓이겠다! 가자, 가자!', '팔굽혀펴기 백 번만 하고 올까? 그 전엔 갈 거지?', '누가 바닥에 풀 발라 놨어? 발 떼, 발!'],
      gate: ['서 있는 건 내 일인데… 다들 나한테 배웠어?', '나야 하루 종일도 서 있지. 근데 너희는 아니잖아.', '여긴 지킬 문도 없어. 슬슬 가자.'],
      hook: ['누가 닻 내렸어? 그럼 이제 좀 올리지?', '여기서 배라도 기다려? 안 와, 내가 장담해.', '계속 안 가면 나 노래한다? 가사 좀 그렇다니까?'],
      lamp: ['저… 저 방금 서서 잔 것 같아요. 얼른 가요….', '등불도 하품하는 것 같아요… 아, 제가 한 건가요?', '이, 이러다 저 여기서 밤새겠어요… 또요….'],
      sew: ['더 서 있으면 다리 저려요. 저린 건 못 꿰매요.', '기다리면서 실 정리 다 했어요. 두 번이나요.', '다친 데도 없는데 왜 서 있어요? …없는 거 맞죠?'],
      tuner: ['발소리가 멎은 지 한참 됐어. 쉼표가 너무 긴데?', '방금 누구 배에서 꼬르륵했지? 난 다 들려.', '박자 세다가 졸았잖아. 슬슬 가자.'],
      h_hound: ['보리가 하품했어. 이 녀석 보기에도 오래 쉰 거야.', '보리가 빨리 가재. 난 그냥 전하는 거야.', '보리야, 네가 앞장설래? 아무도 안 가네.'],
      h_mask: ['관객도 없는데 왜 다들 굳어 있어? 막 오른 지 한참 됐어.', '누가 먼저 움직이나 내기하는 거야? 그럼 내가 질게.', '기다리는 표정은 이제 다 떨어졌어. 갈까?'],
      musa: ['…이러다 해 지겠다. 아, 여긴 원래 안 뜨지.', '…다들 선 채로 수련하는 거야?', '삿갓에 거미줄 치겠어. …슬슬 가자.'],
    },
    rest: { sew: '불 자리가 남아 있네요. 좀 쉬었다 가요.', brawler: '오, 모닥불! 앉자, 앉자.', '': '불 피우던 자리야. 좀 쉬었다 갈까?' },
  };
  const hush = () => { const o = document.getElementById('rptalk'); if (o) o.remove(); sayT = 0; talker = null; };
  const DEEP = { crank: 'winch', groan: 'drag', crush: 'flat', rug: 'ash', organ: 'rattle', lured: 'fooled', tap: 'valve', drain: 'dash', flood: 'again' }; // 문턱에서는 물건이 달라 말도 다르다
  function say(k, once) {
    const id = once || k; if (told[id]) return; told[id] = 1; const t = SAY[(under() && DEEP[k]) || k], own = run.party.filter((h) => t[h.key]), h = own.length ? own[Math.floor(rnd() * own.length)] : run.party[Math.floor(rnd() * run.party.length)]; if (!h) return;
    tell(h, t[h.key] || t[''], k === 'lit');
  }
  let low = false; const tell = (h, line, l) => { hush(); low = !!l; el(`<div id="rptalk"><span>${YD.art.head(h)}</span><p>${line}</p></div>`); talker = h.uid; sayT = 3.8; };

  // ---------- 서 있을 때 ----------
  // 저마다 제멋대로다: 바로 자세를 잡는 사람, 한참 그냥 서 있는 사람이 섞이고, 가끔 기지개를 켜거나 자세를 풀거나 돌아선다
  const span = (a, b) => a + rnd() * (b - a), ART = ['', 'ease', 'fidget'], BODY = { h_hound1: [0.51, 0.74], dog0: [0.2, 0.55], dog1: [0.36, 0.7], dog2: [0.55, 0.74] }; let loaf = 0, bored = 15, nags = 0, spoke = '', used = {};
  // 숨: 들이쉴 때 가슴이 조금 올라간다. 막 멈췄을 때는 더 깊고 빠르다
  const puff = (c) => { const u = c.br % 1, e = (x) => x * x * (3 - 2 * x); return u < 0.38 ? e(u / 0.38) : u < 0.9 ? 1 - e((u - 0.38) / 0.52) : 0; };
  // 줄로 겹쳐 서 있지 않고 한두 걸음 흩어져 저마다 편한 자리에 선다. 앞사람은 그대로 둔다
  const apart = (a, b) => Math.hypot((a[0] - b[0]) / 64, (a[1] - b[1]) / 62);
  function roam(w, c, l, wide) {
    const m = room(), ok = V.ground(run, run.delve.at, 1), far = m.sh ? 78 : wide, base = at(w.i * GAP + c.off), rest = l.filter((o) => o !== w).map((o) => look(o.id)).map((o) => o.go || o.p || pos); let best = null, top = -1e9;
    for (let i = 0; i < 60; i++) {
      const a = rnd() * 6.283, d = span(0.35, 1) * far, q = i ? [pos[0] + Math.cos(a) * d * 1.15, pos[1] + Math.sin(a) * d * 0.72] : c.p; if (!V.okAt(ok, ...q) || !V.clear(ok, c.p, q) || !V.clear(ok, base, q)) continue;
      const room1 = Math.min(1.25, ...rest.map((o) => apart(o, q))), v = room1 * 3 - apart(c.p, q) * 0.3 + rnd() * 0.35; if (v > top) { top = v; best = q; }
    }
    if (best && best !== c.p) c.go = best;
  }
  const inward = (c, l) => { const x = l.reduce((n, o) => n + (look(o.id).p || pos)[0], 0) / l.length; return Math.abs(x - c.p[0]) < 6 ? c.x : x < c.p[0] ? -1 : 1; };
  function idle(w, c, dt, l) {
    if (moving) { c.go = null; c.hop = span(0.25, 1.7); } else if (!tense && w.i && !c.go && c.hop !== 0 && (c.hop = (c.hop === undefined ? span(0.2, 1.3) : c.hop) - dt) <= 0) { c.hop = 0; roam(w, c, l, 128); }
    c.br = (c.br === undefined ? rnd() : c.br) + (dt / (c.slow = c.slow || span(2.7, 3.7))) * (1 + 0.55 * Math.exp(-c.still / 3.5)); c.on = c.on || [1, 0, 0]; c.face = c.face || [1, 1, 1];
    if (c.still === 0) { c.m = 0; c.to = undefined; c.on = [1, 0, 0]; c.face[0] = c.x; return; }
    if (c.to === undefined) { const q = rnd(); c.m = 0; c.face[0] = c.x; if (c.still > 5) { c.still = 1; c.m = q < 0.55 ? 1 : 0; c.on = [1 - c.m, c.m, 0]; c.face[1] = c.x; c.to = c.still + span(2, 8); } else c.to = q < 0.3 ? span(0.15, 0.7) : q < 0.72 ? span(0.9, 2.8) : span(3.2, 7); } // 방에 막 들어섰을 때는 반쯤 이미 편하게 서 있다
    const set = (m, t) => { c.m = m; c.to = c.still + t; c.face[m] = c.x = !m ? c.x : rnd() < 0.75 ? inward(c, l) : c.x; };
    if (tense) { if (c.m) set(0, span(1.5, 3)); } else if (c.still > c.to) {
      const calm = !l.some((o) => o !== w && look(o.id).m === 2) && c.still > 4, q = rnd();
      if (c.m === 0 && w.i && calm && rnd() < 0.14) { c.go = null; roam(w, c, l, 120); c.to = c.still + 3; } else if (c.m === 0) set(calm && q < 0.25 ? 2 : 1, calm && q < 0.25 ? span(1.7, 2.6) : span(4, 11)); else if (c.m === 1) { if (calm && q < 0.5) set(2, span(1.7, 2.6)); else if (q < 0.8) set(0, span(1.5, 5)); else c.to = c.still + span(3, 7); } else set(q < 0.65 ? 1 : 0, span(3.5, 9));
    }
    for (let i = 0; i < 3; i++) c.on[i] = Math.max(0, Math.min(1, c.on[i] + (c.m === i ? dt : -dt) * 7)); if (c.on[1] + c.on[2] > 0.5) c.y = 1;
  }
  // 오래 서 있으면 한 명이 농담처럼 보챈다. 같은 말은 되풀이하지 않는다
  function pester(dt) {
    if (moving || tense || sayT > 0) { if (moving) { loaf = 0; bored = span(13, 19); nags = 0; } return; } loaf += dt; if (loaf < bored || nags >= 3) return;
    const l = run.party.filter((h) => h.uid !== spoke && (SAY.nag[h.key] || []).some((t) => !used[t])); if (!l.length) { used = {}; spoke = ''; loaf = 0; return; }
    const h = l[Math.floor(rnd() * l.length)], t = SAY.nag[h.key].filter((t) => !used[t]), line = t[Math.floor(rnd() * t.length)]; used[line] = 1; spoke = h.uid; nags++; loaf = 0; bored = span(24, 38); tell(h, line);
  }

  // ---------- 누를 수 있는 것 ----------
  const WAY = { L: 'door', R: 'door', stair: 'down', down: 'down', up: 'up', rail: 'door' }, WORD = { door: '들어간다', down: '내려간다', up: '올라간다' };
  const icon = (s) => (s.kind === 'trap' ? 'icons/jaw.webp' : s.kind === 'battle' || s.kind === 'goal' ? 'icons/slash.webp' : s.kind === 'rest' ? 'icons/campfire.webp' : s.kind === 'event' ? 'icons/go_look.webp' : s.look === 'chest' ? 'icons/go_chest.webp' : s.look === 'glint' ? 'icons/go_glint.webp' : V.ref(run, s).id === 'oil' ? 'icons/oil.webp' : 'icons/go_crate.webp');
  const verb = (s) => ({ trap: '함정을 푼다', battle: '먼저 친다', goal: '맞서 싸운다', rest: '쉬어 간다', event: '살펴본다' }[s.kind] || '뒤져 본다');
  const where = (s) => (beat[s.r + '/' + s.c] && beat[s.r + '/' + s.c].p) || s.at;
  function things() {
    const m = room(), f = form(), l = [];
    m.ex.forEach((e, j) => { if (e && V.jam(run, j) !== 1) { const lock = V.lock(run, j); l.push({ id: 'x' + j, jam: V.jam(run, j), lock, door: j, at: f.ex[j].at, go: f.ex[j].go, ic: lock ? 'icons/go_chain.webp' : `icons/go_${WAY[f.ex[j].as]}.webp`, word: lock ? '사슬이 걸려 있다' : WORD[WAY[f.ex[j].as]], r: REACH }); } });
    if (V.canLight(run) && !blow) l.push({ id: 'lamp', lamp: 1, at: [f.lamp[0], f.lamp[1] - 70], go: f.lamp.slice(2), ic: 'icons/go_lamp.webp', word: '불을 옮긴다', r: REACH });
    if (m.cart === 1) l.push({ id: 'cart', cart: 1, at: [f.rail.at[0], f.rail.at[1] - 60], go: f.rail.go, ic: 'icons/go_cart.webp', word: '광차를 탄다', r: 120 });
    if (m.chair === 1) l.push({ id: 'chair', chair: 1, at: [f.chair[0], f.chair[1] - 50], go: f.chair.slice(2), ic: 'icons/go_chair.webp', word: '의자에 앉힌다', r: REACH });
    if (m.bell === 1) l.push({ id: 'bell', bell: 1, at: [f.bell[0], f.bell[1] - 50], go: f.bell.slice(2), ic: under() ? 'icons/go_rattle.webp' : 'icons/go_organ.webp', word: under() ? '사슬을 당긴다' : '풍금을 울린다', r: REACH });
    if (f.crank && !heel) l.push({ id: 'crank', crank: 1, at: [f.crank[0], f.crank[1] - 40], go: f.crank.slice(2), ic: 'icons/go_crank.webp', word: under() ? '권양기를 돌린다' : '감개를 돌린다', r: REACH });
    if (m.tap) l.push({ id: 'tap', tap: 1, at: [f.tap[0], f.tap[1] - 50], go: f.tap.slice(2), ic: 'icons/go_valve.webp', word: '밸브를 돌린다', r: REACH });
    if (m.bud === 1) { const q = [f.bud.at[0], f.bud.at[1] - 20], o = V.over(run, pos), c = f.cross.slice().sort((a, b) => Math.hypot(a[0] - pos[0], a[1] - pos[1]) - Math.hypot(b[0] - pos[0], b[1] - pos[1]))[0]; if (V.okAt(V.open(run, pos), ...f.bud.go)) l.push({ id: 'bud', bud: 1, at: q, go: f.bud.go, ic: 'icons/go_bloom.webp', word: '불을 나눠 준다', r: 135 }); if (o) { const by = o.d < 185; l.push({ id: 'vine', vine: 1, bad: 1, at: by ? [(pos[0] + o.to[0]) / 2, (pos[1] + o.to[1]) / 2] : [(f.cross[0][0] + f.cross[1][0]) / 2, (f.cross[0][1] + f.cross[1][1]) / 2], go: by ? pos.slice() : c, ic: 'icons/go_vine.webp', word: '가시를 헤치고 간다', r: 60 }); } }
    m.spots.forEach((s) => { if (dead(s) || (s.kind === 'trap' && !s.told) || V.under(run, m, s) || V.buried(run, m, s)) return; const foe = s.kind === 'battle' || s.kind === 'goal', p = foe ? where(s) : s.at; l.push({ id: s.r + '/' + s.c, s, at: p, go: foe ? p : s.go, ic: icon(s), word: verb(s), r: s.kind === 'goal' ? 210 : s.walk && f.beat && m.lamp !== 2 ? 104 : foe || s.kind === 'trap' ? 150 : REACH, bad: foe || s.kind === 'trap', who: s.kind === 'trap' ? Lab.trapHand(run) : null }); });
    return l;
  }
  function close() {
    if (!free()) return []; if (born) { if (Math.hypot(pos[0] - born[0], pos[1] - born[1]) < 70) return things().filter((t) => t.s && t.s.kind !== 'battle' && gap(t) < t.r).slice(0, 4); born = null; }
    return things().map((t) => [gap(t), t]).filter((q) => q[0] < q[1].r && sees(q[1].go)).sort((a, b) => a[0] - b[0]).slice(0, 4).map((q) => q[1]);
  }
  const gap = (t) => Math.min(Math.hypot(pos[0] - t.go[0], (pos[1] - t.go[1]) * 1.2), t.id !== sought ? 1e9 : Math.hypot(pos[0] - t.at[0], pos[1] - t.at[1]) * 0.68); // 문이나 물건을 꾹 눌러 다가가면 어느 쪽에 서도 닿는다
  const modal = () => !document.getElementById('modal').hidden, free = () => on && run && run.phase === 'room' && !busy && !next && fade >= 0.5 && !modal();
  const stop = () => { path = []; held = null; goal = null; run.delve.pos = pos.map(Math.round); };
  function use(t) {
    if (!free()) return; stop();
    if (t.jam) { S.play('deny'); UI.toast('건너편이 화물에 막혔다'); return; } if (t.crank) return wind();
    if (t.lock) { S.play('deny'); UI.toast(t.lock > 1 ? '사슬이 둘 걸려 있다. 꺼진 큰 등을 켜야 풀린다' : '사슬이 하나 남았다. 큰 등을 하나 더 켜야 한다'); return; } if (t.door !== undefined) { next = t.door; S.play('door'); return; }
    if (t.cart) return board(); if (t.bud || t.lamp) return feed(); if (t.vine) return rub(); if (t.tap) return crank(); if (t.chair) { S.play('click'); return YD.ropeUI.seat(); } if (t.bell) return ring();
    const s = t.s, c = V.ref(run, s);
    if (s.kind === 'battle') { const n = noise[t.id] || 0; if (!s.walk && run.rng.chance(n * 100)) return wake(s); V.fight(run, s, (form().beat || form().march) && beat[t.id] && beat[t.id].ph === 'go' ? null : 'foe'); return open(); } // 뒤척일수록 먼저 치기 어렵다
    const notes = V.touch(run, s); if (!notes) return;
    if (run.phase !== 'room') return open();
    S.play(c.id === 'oil' ? 'light' : 'loot'); UI.keep(); UI.refresh(); UI.toast(notes.join(' · '));
  }
  function open() { UI.keep(); UI.enter(); UI.refresh(); }
  // 들켰다. 놀란 다음 싸움이 열린다
  async function startle(begin) {
    const my = ++tok; busy = true; stop(); hush(); hurt = 1; S.play('light_lost'); await wait(260); S.play('ambush'); await wait(480); if (my !== tok || !on) { busy = false; return; } busy = false; begin(); open();
  }
  const wake = (s) => startle(() => V.fight(run, s, s.walk && (room().sh || form().beat) ? 'hero' : null));

  // ---------- 광차 ----------
  // in 올라타기 → go 달려 나가 판자를 부순다 → dark 캄캄한 굴 → out 굴에서 튀어나와 선다(누가 누워 있으면 들이받는다) → off 내리기
  const WIDE = 310, NEAR = 80, FLOOR = 38; let trip = null, quake = 0, sought = null;
  const seat = (i, n) => { const gap = Math.min(60, 214 / Math.max(1, n - 1)); return [trip.x + trip.dir * (((n - 1) / 2 - i) * gap), trip.y + 20 - FLOOR - (i % 2) * 5]; };
  function board() { const q = form().rail; stop(); hush(); busy = true; tok++; trip = { ph: 'in', t: 0, x: q.at[0], y: q.at[1], dir: Math.sign(q.out[0] - q.at[0]), gate: q.out[0], from: crew().map((w) => (look(w.id).p || pos).slice()), bits: [] }; S.play('move'); }
  const pop = (src, x, y, o) => trip && trip.bits.push(Object.assign({ src, x, y, t: 0, l: 0.5, vx: 0, vy: 0, k: 1, dir: trip.dir, grow: 0.5 }, o));
  const sparks = (dt) => { if (rnd() < dt * 22) pop('spark', trip.x - trip.dir * (WIDE * 0.33 + rnd() * 20), trip.y + 14, { l: 0.16, k: 0.5 + rnd() * 0.5, lit: 1, grow: 0.2, tail: 1 }); if (rnd() < dt * 12) pop('dust', trip.x - trip.dir * WIDE * 0.5, trip.y + 26, { l: 0.5, k: 0.4 + rnd() * 0.3, vx: -trip.dir * 60, fade: 0.6, tail: 1 }); };
  function haul(dt) {
    const T = trip, l = crew(), n = l.length; T.t += dt; quake = Math.max(0, quake - dt * 2.4); T.bits = T.bits.filter((b) => { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t < b.l; });
    const turn = (ph) => { T.ph = ph; T.t = 0; }; let held = (i) => 1;
    if (T.ph === 'in') { held = (i) => Math.max(0, Math.min(1, (T.t - i * 0.17) / 0.42)); if (T.t > n * 0.17 + 0.62) { turn('go'); S.play('rush'); S.play('carts'); } }
    else if (T.ph === 'go') {
      if (T.x0 === undefined) T.x0 = T.x; const far = Math.abs(T.gate - T.x0) + WIDE * 0.62, k = Math.min(1, T.t / 1.55); T.x = T.x0 + T.dir * far * k ** 2.3; if (k > 0.35) sparks(dt); quake = Math.max(quake, k * 0.12);
      if (!T.broke && (T.gate - T.x) * T.dir < WIDE * 0.5) { T.broke = 1; quake = 1; S.play('break'); S.play('cavein'); pop('splint', T.gate - T.dir * 70, T.y - 55, { l: 0.5, k: 0.95, dir: -T.dir, vx: -T.dir * 150, grow: 0.7 }); pop('puff', T.gate - T.dir * 20, T.y - 20, { l: 0.7, k: 0.8, fade: 0.75, grow: 1 }); }
      if (k >= 1) { const o = V.ride(run); if (!o) { trip = null; busy = false; return; } T.hit = o.hit; T.fresh = o.fresh; place(); UI.keep(); UI.refresh(); turn('dark'); T.bits = []; T.x = 0; T.y = 70; T.broke = 1; quake = 0; const q = SAY.ride, h = run.party[Math.floor(rnd() * run.party.length)]; tell(h, q[h.key] || q['']); sayT = 2.1; S.play('rush'); }
    } else if (T.ph === 'dark') { sparks(dt); quake = 0.14; if (T.t > 2.3) { const q = form().rail; hush(); turn('out'); T.bits = []; T.dir = Math.sign(q.stop[0] - q.from[0]); T.gate = q.from[0]; T.x0 = T.gate - T.dir * WIDE * 0.6; T.x = T.x0; T.y = q.stop[1]; T.stop = q.stop[0]; quake = 1; cam = [T.gate + T.dir * 260, T.y - 20]; fade = 0.35; S.play('break'); S.play('carts'); pop('splint', T.gate + T.dir * 110, T.y - 55, { l: 0.5, k: 0.95, vx: T.dir * 190, grow: 0.7 }); pop('puff', T.gate + T.dir * 30, T.y - 20, { l: 0.7, k: 0.8, fade: 0.75, grow: 1 }); } }
    else if (T.ph === 'out') {
      const k = Math.min(1, T.t / 1.9); T.x = T.x0 + (T.stop - T.x0) * (1 - (1 - k) ** 1.7); if (k < 0.8) { sparks(dt); quake = Math.max(quake, (1 - k) * 0.14); }
      if (T.hit && !T.bang && (T.hit.at[0] - T.x) * T.dir < WIDE * 0.5 + 20) { T.bang = 1; T.x1 = T.x; quake = 1.3; S.play('slam2'); pop('flash', T.hit.at[0] - T.dir * 20, T.hit.at[1] - 60, { l: 0.3, k: 1.25, grow: 0.25 }); pop('puff', T.hit.at[0], T.hit.at[1] - 20, { l: 0.9, k: 1.1, fade: 0.8, grow: 1.2 }); turn('bang'); }
      else if (k >= 1) { quake = 0.5; S.play('slam'); pop('dust', T.x + T.dir * 120, T.y + 22, { l: 0.7, k: 0.8, fade: 0.7 }); land(); turn('off'); }
    } else if (T.ph === 'bang') { if (T.t > 0.62 && !T.over) { T.over = 1; if (V.crash(run, T.hit)) return open(); trip = null; busy = false; place(); } } // 싸움이 화면을 덮을 때까지 그대로 둔다
    else if (T.ph === 'off') { held = (i) => 1 - Math.max(0, Math.min(1, (T.t - 0.25 - i * 0.13) / 0.42)); if (T.t > n * 0.13 + 0.75) { const fresh = T.fresh; trip = null; busy = false; quake = 0; since = 0; l.forEach((w) => { look(w.id).still = 1; }); if (fresh) YD.exploreUI.news(run); return; } }
    if (T.ph !== 'off') pos = [T.x, T.y + 30];
    l.forEach((w, i) => { const c = look(w.id), to = seat(i, n), k = held(i), a = T.ph === 'in' ? T.from[i] : T.ph === 'off' ? at(i * GAP) : to, e = k * k * (3 - 2 * k), shake = T.ph === 'in' || T.ph === 'off' ? 0 : 1; c.p = [a[0] + (to[0] - a[0]) * e, a[1] + (to[1] - a[1]) * e - Math.sin(Math.PI * k) * 46 - shake * Math.abs(Math.sin(T.t * 19 + i * 1.9)) * 4]; c.still = 1; c.on = [1, 0, 0]; c.m = 0; c.x = T.dir; c.y = 1; c.face = [T.dir, T.dir, T.dir]; c.sit = k >= 0.62; });
  }
  const land = () => { const c = cam.slice(), b = trip && trip.bits; place(); cam = c; if (trip) trip.bits = b; };
  // 광차와 그 안에 탄 사람: 앞 벽 위로 나온 몸만 보인다
  function wagon(x, y, dir, folk) {
    const m = pic('assets/topv/cart.webp'); if (!m) return; const h = (WIDE * m.height) / m.width, j = trip && trip.ph !== 'in' && trip.ph !== 'off' ? Math.abs(Math.sin(trip.t * 23)) * 3 : 0;
    g.save(); if (trip && trip.gate !== undefined && trip.ph !== 'dark') { const inn = (trip.ph === 'go' || trip.ph === 'in' ? 1 : -1) * trip.dir; g.beginPath(); if (inn > 0) g.rect(trip.gate - 3000, y - 900, 3006, 1800); else g.rect(trip.gate - 6, y - 900, 3006, 1800); g.clip(); } // 굴 안으로 들어간 만큼은 안 보인다
    g.fillStyle = 'rgba(2,5,5,.5)'; g.beginPath(); g.ellipse(x, y + 18, WIDE * 0.47, 15, 0, 0, 7); g.fill(); g.save(); g.translate(x, y + 22 - j); g.scale(dir || 1, 1); g.drawImage(m, -WIDE / 2, -h, WIDE, h); g.restore();
    if (folk.length) { g.save(); g.beginPath(); g.rect(x - 400, y + 22 - j - NEAR - 500, 800, 500); g.clip(); folk.forEach((w) => person(w)); g.restore(); } g.restore();
  }
  function debris() { trip.bits.forEach((b) => { const m = pic(`assets/topv/${b.src}.webp`); if (!m) return; const q = b.t / b.l, k = b.k * (1 - b.grow * 0.5 + b.grow * q), a = (q < 0.6 ? 1 : (1 - q) / 0.4) * (b.fade || 1); g.save(); g.globalAlpha = a; if (b.lit) g.globalCompositeOperation = 'lighter'; g.translate(b.x, b.y); g.scale(b.dir, 1); g.drawImage(m, b.tail ? -m.width * k : (-m.width * k) / 2, b.tail ? -m.height * k : (-m.height * k) / 2, m.width * k, m.height * k); g.restore(); }); }
  // 캄캄한 굴 속: 도착할 방의 벽과 선로가 뒤로 휙휙 지나간다
  function tunnel(t) {
    const im = pic('assets/topv/SC.webp'), T = trip, w = 700; cam = [0, 0]; if (!im) return; g.save(); g.translate(VW / 2 + Math.sin(t * 61) * 3, VH / 2 + Math.sin(t * 47) * 3);
    const go = ((T.t * 1750) % (w * 2)) * -T.dir; for (let i = -3; i < 4; i++) { g.save(); g.translate(go + i * w, T.y - 505); if (i & 1) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(im, 230, 150, w, 610, 0, 150, w + 1, 610); g.restore(); }
    g.fillStyle = 'rgba(1,4,5,.3)'; g.fillRect(-VW, -VH, VW * 2, VH * 2); for (let i = 0; i < 9; i++) { const u = (t * (1.9 + (i % 3) * 0.4) + i * 0.37) % 1, x = (0.5 - u) * VW * 1.4 * T.dir, y = -190 + ((i * 97) % 330); g.strokeStyle = `rgba(225,232,226,${0.1 + (i % 3) * 0.06})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 170 * T.dir, y); g.stroke(); }
    wagon(T.x, T.y, T.dir, crew()); debris(); const q = g.createRadialGradient(0, 10, 120, 0, 10, 430 + 12 * Math.sin(t * 13)); q.addColorStop(0, 'rgba(255,160,70,.12)'); q.addColorStop(0.45, 'rgba(1,3,3,.35)'); q.addColorStop(1, 'rgba(1,3,3,1)'); g.fillStyle = q; g.fillRect(-VW, -VH, VW * 2, VH * 2); g.restore();
  }

  // ---------- 유리꽃 ----------
  // feed 등불이 봉오리로 날아간다 → open 꽃이 피며 빛이 퍼지고, 닿은 덩굴이 물러난다. push: 가시를 헤치고 건너간다
  let blow = null, push = null, leaves = [], drift = 0;
  const heart = () => { const f = form(); return room().lamp ? [f.lamp[0], f.lamp[1] - 128] : [f.bud.at[0], f.bud.at[1] - 55]; }, leaf = (src, x, y, o) => leaves.push(Object.assign({ src, x, y, vx: 0, vy: 0, a: rnd() * 6.3, va: (rnd() - 0.5) * 5, t: 0, l: 1.4, k: 1, g: 0 }, o));
  function feed() { if (room().bud && run.light < V.LIGHT) { S.play('deny'); UI.toast('등불이 모자라다'); return; } stop(); hush(); busy = true; tok++; const L = light(); blow = { ph: 'feed', t: 0, r: 0, from: [L[0], L[1]] }; const h = heart(); crew().forEach((w) => { const c = look(w.id); c.x = h[0] < (c.p || pos)[0] ? -1 : 1; c.face = [c.x, c.x, c.x]; c.m = 0; }); S.play('cue'); }
  function grow(dt) {
    const B = blow, h = heart(); B.t += dt;
    if (B.ph === 'feed') { if (B.t > 0.95) { const big = !!room().lamp; if (!(big ? V.kindle(run) : V.bloom(run))) { blow = null; busy = false; return; } B.ph = 'open'; B.t = 0; quake = 0.55; S.play('light'); S.play(big ? 'rush' : 'shard'); UI.light(); YD.ropeUI.crewBar(); if (big) { S.play('unlock'); for (let i = 0; i < 22; i++) { const a = rnd() * 6.283, v = span(70, 300); leaf('wisp', h[0], h[1], { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 90, g: 90, l: span(0.7, 1.5), k: span(0.25, 0.6) }); } return; } leaf('petals', h[0], h[1], { l: 0.75, k: 0.5, grow: 1.5, a: 0, va: 0.3, fade: 0.95 }); for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, v = span(90, 330); leaf('petal' + (i % 2), h[0], h[1], { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 110, g: 120, l: span(1.3, 2.6), k: span(0.6, 1.1) }); } } }
    else {
      const k = Math.min(1, B.t / 2), was = B.r; B.r = 1500 * k ** 1.7; // 빛이 닿은 덩굴부터 바스러진다
      if (room().bud) form().vine.forEach((p) => { const x0 = Math.min(...p.map((q) => q[0])), x1 = Math.max(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1])), y1 = Math.max(...p.map((q) => q[1])); for (let n = 0; n < 60; n++) { const x = span(x0, x1), y = span(y0, y1), d = Math.hypot(x - h[0], (y - h[1]) / 0.8); if (d >= was && d < B.r && V.inside(p, x, y) && rnd() < 0.16) leaf('twig', x, y - 20, { vx: span(-60, 60), vy: span(-120, -30), g: 260, l: span(0.5, 1), k: span(0.4, 0.8) }); } });
      if (k > 0.3 && !B.rustle && room().bud) { B.rustle = 1; S.play('pack'); } if (B.t > (room().lamp ? 1.7 : 2.1)) { blow = null; busy = false; since = 2; ebb = 0; UI.keep(); UI.refresh(); if (room().lamp) { told.lit = 0; say('lit'); } else say('bloom', 'bloom' + run.delve.at); }
    }
  }
  function rub() { const o = V.over(run, pos); if (!o) return; stop(); hush(); busy = true; tok++; push = { t: 0, a: pos.slice(), b: o.to, l: Math.max(0.7, o.d / 130) }; S.play('move'); }
  function shove(dt) {
    const p = push; p.t += dt; const k = Math.min(1, p.t / p.l); pos = [p.a[0] + (p.b[0] - p.a[0]) * k, p.a[1] + (p.b[1] - p.a[1]) * k]; moving = true; const e = trail[trail.length - 1]; if (Math.hypot(e[0] - pos[0], e[1] - pos[1]) > 5) trail.push(pos.slice());
    if (rnd() < dt * 16) leaf('twig', pos[0] + span(-40, 40), pos[1] - span(10, 60), { vx: span(-70, 70), vy: span(-130, -40), g: 280, l: span(0.4, 0.8), k: span(0.3, 0.6) });
    if (k > 0.45 && !p.cut) { p.cut = 1; hurt = 0.8; run.delve.pos = p.a.map(Math.round); S.play('hit'); p.note = V.cross(run); pos = [p.a[0] + (p.b[0] - p.a[0]) * k, p.a[1] + (p.b[1] - p.a[1]) * k]; YD.ropeUI.crewBar(); }
    if (k >= 1) { // 뒷사람도 저마다 가시를 헤치고 건너와 모인다
      const at0 = crew().map((w) => (look(w.id).p || pos).slice()); push = null; busy = false; moving = false; pos = p.b.slice(); born = pos.slice(); gather(V.open(run)); crew().forEach((w, i) => { const c = look(w.id); c.off = 0; const h = at(i * GAP); c.o = [at0[i][0] - h[0], at0[i][1] - h[1]]; c.go = i ? h : null; c.hop = 2.5; }); run.delve.pos = pos.map(Math.round); UI.keep(); UI.refresh(); if (p.note) UI.toast(p.note.join(' · ')); told.ouch = 0; say('ouch'); }
  }
  function flutter(dt) { // 꽃이 핀 방에는 꽃잎이 천천히 떠다닌다
    if (room().bud === 2 && !blow && (drift -= dt) < 0) { drift = span(0.5, 1.2); leaf('petal' + (rnd() < 0.5 ? 0 : 1), cam[0] + span(-VW / 2, VW / 2), cam[1] - VH / 2 - 10 + rnd() * VH * 0.5, { vx: span(-22, 22), vy: span(24, 46), va: span(-1, 1), l: span(4, 7), k: span(0.35, 0.65), sway: rnd() * 6, fade: 0.85 }); }
    leaves = leaves.filter((b) => { b.t += dt; b.vy += b.g * dt; b.x += (b.vx + (b.sway ? Math.sin(b.t * 1.7 + b.sway) * 26 : 0)) * dt; b.y += b.vy * dt; b.a += b.va * dt; return b.t < b.l; });
  }
  const strew = () => leaves.forEach((b) => { const m = pic(`assets/topv/${b.src}.webp`); if (!m) return; const q = b.t / b.l, k = b.k * (b.grow ? 0.5 + q * b.grow : 1); g.save(); g.globalAlpha = Math.min(1, b.t * 5, (1 - q) * 3) * (b.fade || 1); g.translate(b.x, b.y); g.rotate(b.a); g.scale(k, k); g.drawImage(m, -m.width / 2, -m.height / 2); g.restore(); });

  // ---------- 발소리 ----------
  // 예배당의 무리는 보지 않고 듣는다. 들은 자리까지 와서 귀를 기울이다 돌아간다. ph: walk 오가기 → hark 멈칫 → go 들은 자리로 → wait 귀 기울이기 → back 제자리로, lure 풍금으로
  const HARK = 0.55, CHASE = 128, LISTEN = 2.6, LURE = 9, TOUCH = 74, NOSE = 138;
  const gait = () => (ears().some((s) => { const b = beat[s.r + '/' + s.c]; return !(b && b.ph === 'lure') && Math.hypot(where(s)[0] - pos[0], where(s)[1] - pos[1]) < 430; }) ? 0.45 : 1); // 누르기로 걸을 때: 듣는 무리가 가까우면 알아서 살금살금 걷는다
  function footfall(gone) {
    tread += gone; if (tread < (fast ? 112 : 64)) return; tread = 0; const on = V.tread(run, pos), R = V.loud(run, pos, pace); rings.push({ p: pos.slice(), R, t: 0, on, hot: 0 }); if (rings.length > 9) rings.shift();
    if (on === 'creak') { S.play('creak'); say('creak'); } else if (on === 'rug' && ears().length) say('rug');
    for (const s of ears()) { const id = s.r + '/' + s.c, b = beat[id]; if (!b || since < 1.2 || b.ph === 'lure') continue; const d = Math.hypot(pos[0] - b.p[0], (pos[1] - b.p[1]) * 1.25); if (d < R) { rings[rings.length - 1].hot = 1; hear(b); } }
  }
  function hear(b) { const calm = b.ph !== 'go' && b.ph !== 'hark'; b.spot = pos.slice(); if (calm) { b.ph = 'hark'; b.rest = HARK; S.play('mark'); say('heard', 'heard' + run.delve.at); } else if (b.ph === 'go') b.way = null; b.x = pos[0] < b.p[0] ? -1 : 1; }
  const stalk = (b, q, v, dt) => { const x = b.p[0]; if (!b.way) b.way = V.route(run, b.p, q); let go = v * dt; while (go > 0 && b.way.length) { const t = b.way[0], dx = t[0] - b.p[0], dy = t[1] - b.p[1], l = Math.hypot(dx, dy); if (l <= go) { b.p = t.slice(); b.way.shift(); go -= l; } else { b.p = [b.p[0] + (dx / l) * go, b.p[1] + (dy / l) * go]; go = 0; } } if (b.p[0] !== x) b.x = b.p[0] < x ? -1 : 1; return !b.way.length; };
  function prowl(s, b, dt) {
    if (room().lamp === 2 && !(blow && blow.ph === 'feed')) { b.ph = 'daze'; return false; } /* 큰 등 빛에 눈이 부셔 꼼짝 못 한다 */ const from = b.p.slice(), to = (q, v) => stalk(b, q, v, dt); b.ph = b.ph || 'walk'; b.rest -= dt;
    if (b.ph === 'walk') { if (b.rest <= 0 && to(b.to ? s.walk : s.at, 46)) { b.to = b.to ? 0 : 1; b.rest = 1.1; b.way = null; } }
    else if (b.ph === 'hark') { if (b.rest <= 0) { b.ph = 'go'; b.way = null; } }
    else if (b.ph === 'go') { const all = crew(), hush = all[0] && look(all[0].id).still > 0.25 && all.some((w) => { const q = look(w.id).p || pos; return Math.hypot(q[0] - b.p[0], (q[1] - b.p[1]) * 1.25) < NOSE; }); /* 모두 멈춰 있으면 코앞까지만 와서 귀를 기울인다 */ if (hush || to(b.spot, CHASE)) { b.ph = 'wait'; b.rest = LISTEN; b.way = null; } }
    else if (b.ph === 'wait') { if (b.rest < LISTEN * 0.5 && !b.look) { b.look = 1; b.x = -b.x; } if (b.rest <= 0) { const off = (e) => { const l = Math.hypot(e[0] - b.p[0], e[1] - b.p[1]) || 1; return Math.hypot(b.p[0] + (e[0] - b.p[0]) / l * 60 - pos[0], b.p[1] + (e[1] - b.p[1]) / l * 60 - pos[1]); }; b.look = 0; b.ph = 'back'; b.way = null; b.home = off(s.walk) > off(s.at) ? 1 : 0; /* 일행 반대쪽으로 돌아간다 */ } }
    else if (b.ph === 'lure') { if (to(b.spot, 150)) { b.x = b.face; if (!b.there) { b.there = 1; b.rest = LURE; told.lured = 0; say('lured'); } if (b.rest <= 0) { b.ph = 'back'; b.way = null; b.there = 0; } } else b.rest = LURE; }
    else if (to(b.home ? s.walk : s.at, 60)) { b.ph = 'walk'; b.to = b.home ? 0 : 1; b.home = 0; b.rest = 1.1; b.way = null; }
    const d = Math.hypot(pos[0] - b.p[0], (pos[1] - b.p[1]) * 1.25); b.d += Math.hypot(b.p[0] - from[0], b.p[1] - from[1]); if (d < 430) say('ear'); return since > 1.2 && d < (b.ph === 'lure' ? 56 : TOUCH) && !b.there;
  }
  // 풍금: 방 안의 듣는 것이 모두 몰려온다. 그동안은 발소리를 못 듣는다
  function ring() { stop(); hush(); if (!V.toll(run)) return; const q = form().bell; if (under()) { S.play('carts'); S.play('break'); } else S.play('organ'); quake = 0.5; rings.push({ p: [q[0], q[1] - 20], R: 1400, t: 0, on: 'bell', hot: 1 }); ears().forEach((s) => { const b = beat[s.r + '/' + s.c]; if (b) Object.assign(b, { ph: 'lure', spot: V.near(V.ground(run, run.delve.at), q[2], q[3]), face: q[0] < q[2] ? -1 : 1, way: null, there: 0, rest: LURE }); }); UI.keep(); UI.refresh(); }
  const ripple = () => rings.forEach((r) => { const big = r.on === 'bell', q = r.t / (big ? 1.6 : 0.85), e = 1 - (1 - q) ** 2, R = r.R * (0.12 + 0.88 * e), m = pic('assets/topv/ring.webp'), a = (1 - q) * (r.on === 'rug' ? 0.4 : r.on === 'creak' || r.hot ? 0.95 : 0.6); if (!m) return; g.save(); g.globalAlpha = a; g.translate(...r.p); g.scale(1, 0.8); g.drawImage(r.hot || r.on === 'creak' ? tint('assets/topv/ring.webp', '#ff7a3c') : m, -R, -R, R * 2, R * 2); g.restore(); });
  const tint = (src, c) => { const id = src + c; if (dim.has(id)) return dim.get(id); const m = pic(src), o = document.createElement('canvas'); o.width = m.width; o.height = m.height; const z = o.getContext('2d'); z.drawImage(m, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = c; z.fillRect(0, 0, o.width, o.height); dim.set(id, o); return o; };

  // ---------- 기우는 배 ----------
  // 감개를 돌리면(fuse) 조금 뒤에 배가 기울고(slide) 화물이 바닥을 쓸고 간다. 그사이 마음대로 걸을 수 있다. 길에 있던 것은 적이든 우리든 깔린다
  // 지키는 무리 ph: walk 오가기 → hark 멈칫 → go 감개 쪽으로 → wait 두리번 → back, daze 깔려서 못 일어난다
  const FUSE = 2.6, SLIDE = 0.85, DAZE = 8, LEAN = 0.009;
  const post = (g, t) => (t ? g.cargo[1] : g.cargo[0]), cargoAt = () => { const f = form(), x = post(f, run.delve.tilt); return heel && heel.ph === 'slide' ? heel.a + (x - heel.a) * Math.min(1, heel.t / SLIDE) ** 2.1 : x; };
  const inLane = (p, pad) => { const l = V.lane(form()); return p[1] > l[1] - pad && p[1] < l[3] + pad && p[0] > l[0] - 20 && p[0] < l[2] + 20; };
  // 화물이 지나가는 길 바깥의 가장 가까운 바닥
  const aside = (p) => { const l = V.lane(form()), ok = V.ground(run, run.delve.at), q = [[p[0], l[1] - 26], [p[0], l[3] + 26]].filter((q) => V.okAt(ok, ...q)).sort((a, b) => Math.abs(a[1] - p[1]) - Math.abs(b[1] - p[1]))[0]; if (q) return q; for (let r = 30; r < 700; r += 20) for (let i = 0; i < 16; i++) { const q = [p[0] + Math.cos(i * 0.3927) * r, p[1] + Math.sin(i * 0.3927) * r]; if (V.okAt(ok, ...q) && !inLane(q, 8)) return q; } return V.near(ok, ...p); };
  const watch = () => room().spots.filter((s) => s.kind === 'battle' && !dead(s)), mind = (s) => { const id = s.r + '/' + s.c; return (beat[id] = beat[id] || { p: s.at.slice(), to: 1, x: 1, rest: 0.6, d: 0 }); };
  function wind() {
    stop(); hush(); if (heel) return; heel = { ph: 'fuse', t: 0, hit: {} }; const f = form(); look(crew()[0].id).x = f.crank[0] < pos[0] ? -1 : 1; S.play('unlock'); S.play('carts');
    watch().forEach((s) => { if (!s.walk) return; const b = mind(s); if (b.ph === 'daze') return; b.ph = 'hark'; b.rest = 0.35; b.spot = f.crank.slice(2); b.way = null; S.play('mark'); });
  }
  function sway(dt) {
    const H = heel, f = form(); H.t += dt;
    if (H.ph === 'fuse') {
      if (H.t < 0.8) reel += dt * 7; else quake = Math.max(quake, 0.1 + 0.12 * (H.t / FUSE)); if (H.t > FUSE - 1.3 && !H.groan) { H.groan = 1; S.play('creak'); if (f.cargo) { told.groan = 0; say('groan'); } }
      if (f.crank && !H.room && !moving) { H.room = 1; const ok = V.ground(run, run.delve.at), c = f.crank, front = (p) => Math.abs(p[0] - c[0]) < 84 && p[1] > c[1] - 8 && p[1] < c[1] + 135, took = [pos.slice()]; crew().forEach((w, i) => { const k = look(w.id), p = k.go || k.p || pos; if (!i) return; if (!front(p)) { took.push(p); return; } let best = null, b = 1e9; for (let x = -240; x <= 240; x += 16) for (let y = -10; y <= 120; y += 13) { const q = [c[0] + x, c[1] + y], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < b && !front(q) && V.okAt(ok, ...q) && !(f.cargo && inLane(q, 8)) && took.every((t) => Math.hypot(t[0] - q[0], (t[1] - q[1]) * 1.6) > 58)) { best = q; b = l; } } if (best) { took.push(best); k.go = best; } }); } // 감개 앞을 비켜 준다
      if (f.cargo && H.t > FUSE - 1 && !moving) crew().forEach((w, i) => { const c = look(w.id), p = c.p || pos; if (i && inLane(p, 10) && !(c.go && !inLane(c.go, 4))) c.go = aside(p); }); // 서 있던 뒷사람은 알아서 비킨다
      if (H.t >= FUSE && free()) { H.a = f.cargo ? post(f, run.delve.tilt) : 0; const was = pos.slice(); if (!V.heel(run)) { heel = null; return; } pos = was; H.ph = 'slide'; H.t = 0; S.play('cavein'); if (f.cargo) S.play('carts'); watch().forEach((s) => { mind(s).way = null; }); path = []; }
      return;
    }
    quake = Math.max(quake, 0.28); if (!f.cargo) { if (H.t > SLIDE) { heel = null; UI.keep(); } return; }
    const x = cargoAt(), way = Math.sign(post(f, run.delve.tilt) - H.a), w = f.cargo[3] / 2, y = f.cargo[2]; for (let i = 0; i < 2; i++) if (rnd() < dt * 26) leaf('dust', x - way * (w + 10), y - span(0, f.cargo[4]), { l: span(0.35, 0.6), k: span(0.5, 0.9), a: 0, va: 0, vx: -way * 40, fade: 0.55 });
    watch().forEach((s) => { const id = s.r + '/' + s.c, b = mind(s); if (H.hit[id] || !inLane(b.p, 22) || Math.abs(b.p[0] - x) > w + 34) return; H.hit[id] = 1; V.smash(run, s); quake = 1.1; S.play('slam2'); Object.assign(b, { ph: 'daze', rest: DAZE, way: null }); noise[id] = 0; b.fly = [b.p.slice(), s.walk ? aside(b.p) : b.p.slice(), 0]; leaf('flash', b.p[0], b.p[1] - 50, { l: 0.3, k: 0.9, a: 0, va: 0 }); leaf('puff', b.p[0], b.p[1] - 20, { l: 0.8, k: 0.8, a: 0, va: 0, fade: 0.75 }); H.crush = 1; });
    if (!H.us && inLane(pos, 0) && Math.abs(pos[0] - x) < w + 24) { H.us = 1; quake = 1.1; hurt = 1; S.play('hit'); const n = V.struck(run), q = aside(pos), old = crew().map((c) => (look(c.id).p || pos).slice()); YD.ropeUI.crewBar(); path = []; held = null; goal = null; pos = q.slice(); gather(V.open(run)); crew().forEach((c, i) => { const k = look(c.id), h = at(i * GAP); k.off = 0; k.o = [old[i][0] - h[0], old[i][1] - h[1]]; k.go = h; k.hop = 2.5; }); run.delve.pos = pos.map(Math.round); UI.toast(n.join(' · ')); told.squash = 0; say('squash'); }
    if (H.t >= SLIDE) { quake = 0.9; S.play('slam'); leaf('dust', x + way * w, y - 20, { l: 0.7, k: 1, a: 0, va: 0, fade: 0.7 }); const ok = V.ground(run, run.delve.at); if (!V.okAt(ok, ...pos)) pos = V.near(ok, ...pos); run.delve.pos = pos.map(Math.round); heel = null; sought = null; if (H.crush) { told.crush = 0; if (!H.us) say('crush'); } UI.keep(); UI.refresh(); }
  }
  function guard(s, b, dt) {
    if (room().lamp === 2 && !(blow && blow.ph === 'feed')) { b.ph = 'daze'; return false; } const from = b.p.slice(), to = (q, v) => stalk(b, q, v, dt); b.ph = b.ph || 'walk'; b.rest -= dt;
    if (b.ph === 'daze') { if (b.rest <= 0) { b.ph = s.walk ? 'back' : 'daze'; b.way = null; } return false; }
    if (heel && heel.ph === 'slide' && inLane(b.p, 22)) return false; // 밀려오는 화물을 보고 얼어붙는다
    if (b.ph === 'walk') { if (b.rest <= 0 && to(b.to ? s.walk : s.at, 46)) { b.to = b.to ? 0 : 1; b.rest = 1.1; b.way = null; } else if (Math.abs(b.p[0] - from[0]) < 0.05) b.x = b.to ? 1 : -1; }
    else if (b.ph === 'hark') { if (b.rest <= 0) { b.ph = 'go'; b.way = null; } }
    else if (b.ph === 'go') { if (to(b.spot, 118)) { b.ph = 'wait'; b.rest = 2.4; b.way = null; } }
    else if (b.ph === 'wait') { if (b.rest < 1.2 && !b.look) { b.look = 1; b.x = -b.x; } if (b.rest <= 0) { b.ph = 'back'; b.way = null; b.look = 0; } }
    else if (to(s.at, 70)) { b.ph = 'walk'; b.to = 1; b.rest = 1; b.way = null; }
    b.d += Math.hypot(b.p[0] - from[0], b.p[1] - from[1]); const d = Math.hypot(pos[0] - b.p[0], (pos[1] - b.p[1]) * 1.25), front = (pos[0] - b.p[0]) * b.x > 0; if (d < 430) say('guard');
    return since > 1.2 && d < (front ? SEE : 74) && V.clear(V.form(run).ok, b.p, pos);
  }

  // ---------- 물길 ----------
  // turn 밸브를 돌린다 → run 물이 차오르거나 빠진다. 물머리는 안쪽 벽에서 앞으로 내려온다
  let flow = null, spin = 0, lap = 0, ebb = 0; const EBB = 4.2; // ebb: 문턱의 못에 물이 다시 차기까지 남은 시간
  const pitBox = () => { const l = form().vine.flat(); return [Math.min(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[0])), Math.max(...l.map((p) => p[1]))]; }, pitMid = () => { const b = pitBox(); return [(b[0] + b[2]) / 2, (Math.max(345, b[1]) + Math.min(868, b[3])) / 2]; }, inPit = (p) => form().vine.some((q) => V.inside(q, ...p));
  function crank() { stop(); hush(); busy = true; tok++; flow = { ph: 'turn', t: 0, f: 0, swept: [] }; const c = look(crew()[0].id), x = form().tap[0]; c.x = x < pos[0] ? -1 : 1; S.play('unlock'); }
  function pour(dt) {
    const F = flow; F.t += dt;
    if (F.ph === 'turn') { spin += dt * 7; quake = Math.max(quake, 0.1); if (F.t < 0.9) return; const gone = V.valve(run); if (!gone) { flow = null; busy = false; return; } F.ph = 'run'; F.t = 0; F.rise = V.wet(run, room()); F.swept = gone.filter((q) => q[0] === run.delve.at).map((q) => q[1]); F.far = gone.length > F.swept.length; quake = 0.6; S.play('shore'); S.play('cavein'); YD.ropeUI.crewBar();
      const ok = V.ground(run, run.delve.at); if (F.rise) crew().forEach((w) => { const c = look(w.id), p = c.p || pos; if (inPit(p)) c.go = V.near(ok, ...p); }); return; }
    const b = pitBox(); F.f = Math.min(1, F.t / 1.9); const y = b[1] + (b[3] - b[1]) * F.f; quake = Math.max(quake, 0.16 * (1 - F.f));
    if (F.f < 1) for (let i = 0; i < 3; i++) { const n = Math.floor(rnd() * 3), k = span(0.7, 1.05), x = span(b[0], b[2]), h = (n === 2 ? 31 : 59) * k + 26; if (rnd() < dt * 45 && inPit([x - h, y]) && inPit([x + h, y]) && inPit([x, y - 26]) && inPit([x, y + 26])) leaf('foam' + (n || ''), x, y, { vx: span(-12, 12), vy: span(20, 60), l: span(0.45, 0.9), k, a: span(-0.08, 0.08), va: 0, fade: 0.9 }); }
    F.swept.forEach((s) => { const id = s.r + '/' + s.c, q = (beat[id] = beat[id] || { p: s.at.slice(), to: 1, x: 1, rest: 9, d: 0 }); if (y > q.p[1] - 40) { q.p[1] += 260 * dt; q.p[0] += Math.sin(F.t * 9) * 60 * dt; } });
    if (F.t > 2.5) { const k = F.swept.length ? 'wash' : F.rise ? 'flood' : 'drain'; const back = F.back; flow = null; busy = false; since = 2.3; sought = null; if (under() && !F.rise) ebb = EBB; UI.keep(); UI.refresh(); if (back === 2) return; told[k] = 0; say(k); }
  }

  // 못에 물이 다시 밀려든다. 바닥에 있던 사람은 떠밀려 나온다
  function surge(dt) {
    if (blow || flow) return; ebb -= dt; if (ebb < 1.5) { quake = Math.max(quake, 0.1 + 0.14 * (1.5 - ebb)); if (rnd() < dt * 20) { const b = pitBox(), x = span(b[0] + 50, b[2] - 50), y = Math.max(345, b[1]) + span(30, 90); if (inPit([x - 40, y]) && inPit([x + 40, y])) leaf('foam' + ['', '1', '2'][Math.floor(rnd() * 3)], x, y, { vy: span(40, 90), l: span(0.4, 0.8), k: span(0.6, 0.9), a: span(-0.08, 0.08), va: 0, fade: 0.9 }); } }
    if (ebb > 0 || !free()) return; ebb = 0; const n = V.refill(run, pos); if (!n) return; S.play('shore'); S.play('cavein'); quake = 0.7; flow = { ph: 'run', t: 0, f: 0, swept: [], rise: true, back: 1 }; const old = crew().map((c) => (look(c.id).p || pos).slice()), ok = V.open(run, n.length ? run.delve.pos : pos);
    if (n.length || path.length) { path = []; held = null; goal = null; } if (n.length) { flow.back = 2; busy = true; hurt = 1; S.play('hit'); pos = run.delve.pos.slice(); YD.ropeUI.crewBar(); UI.toast(n.join(' · ')); told.washed = 0; say('washed'); } else if (!V.okAt(V.near(ok, ...form().side) && ok, ...form().side)) flow.back = 2; // 가운데 섬에 있으면 등을 켜면 된다
    gather(ok); crew().forEach((c, i) => { const k = look(c.id), h = at(i * GAP); k.off = 0; k.o = [old[i][0] - h[0], old[i][1] - h[1]]; k.go = i ? h : null; k.hop = 2.5; if (!i && !n.length) k.o = [0, 0]; }); run.delve.pos = pos.map(Math.round);
  }

  // ---------- 누르기 ----------
  function world(e) { const r = YD.phone && YD.phone.point ? YD.phone.point(e.clientX, e.clientY) : [e.clientX, e.clientY], a = cv.getBoundingClientRect(), o = YD.phone && YD.phone.point ? YD.phone.point(a.left, a.top) : [a.left, a.top], turned = YD.phone && YD.phone.phone && innerHeight > innerWidth, y = turned ? 0 : o[1], x = turned ? 0 : o[0]; return [(r[0] - x) / k0 / UP + cam[0] - VW / 2, (r[1] - y) / k0 / UP + cam[1] - VH / 2]; }
  function aim(w, tap) {
    { const d = (t) => Math.hypot(w[0] - t.at[0], w[1] - t.at[1]), t = things().filter((t) => !t.bad && d(t) < (t.door !== undefined ? 95 : 70)).sort((a, b) => d(a) - d(b))[0]; sought = t ? t.id : null; }
    let to = w; if (tap) { brave = false; let b = null; things().forEach((t) => { if (t.s && !t.s.saw && !sees(t.at)) return; /* 아직 못 본 것은 눌리지 않는다 */ const d = Math.min(Math.hypot(w[0] - t.at[0], w[1] - t.at[1] + (t.bad ? 40 : 0)) / 95, Math.hypot(w[0] - t.go[0], w[1] - t.go[1]) / 46); if (d < 1 && (!b || d < b[0])) b = [d, t]; }); if (b) { to = b[1].go; born = null; if (b[1].s && b[1].s.kind === 'trap') { const q = V.near(V.ground(run, run.delve.at, true), ...to); if (q) to = q; if (gap(b[1]) < 80) { brave = true; to = b[1].go; } } } }
    prey = null; if (tap) { const t = things().find((x) => x.go === to && x.s && (x.s.kind === 'battle' || x.s.kind === 'goal')); prey = t ? t.id : null; }
    path = V.route(run, pos, to); goal = path.length ? path[path.length - 1].slice() : null;
  }
  const spot = (e) => { const w = world(e); return [sx(w[0]), sy(w[1])]; }; // 손이 닿은 무대 자리
  cv.addEventListener('pointerdown', (e) => { if (!free()) return; YD.ropeUI.calm(); if (YD.pad.on) { YD.pad.down(e.pointerId, spot(e), st); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 마우스가 없는 시험 */ } return; } held = { e, t: 0 }; aim(world(e), true); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 마우스가 없는 시험 */ } });
  cv.addEventListener('pointermove', (e) => { if (held) held.e = e; if (YD.pad.held) YD.pad.move(e.pointerId, spot(e), st); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, (e) => { held = null; if (YD.pad.held && YD.pad.up(e.pointerId) && n === 'pointerup' && free()) aim(world(e), true); });
  root.addEventListener('blur', () => { held = null; }); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => { if (on && (e.key === ' ' || e.key === 'Enter') && !e.target.closest('button, input') && free() && close()[0]) { e.preventDefault(); use(close()[0]); } });
  // 한 손가락으로 조이패드를 미는 동안 다른 손가락으로 누른 단추는 브라우저가 click을 보내지 않는다
  let second = 0; st.addEventListener('pointerdown', (e) => { if (!YD.pad.held || !on) return; const t = e.target.closest('[data-dv]'), o = t && near.find((x) => x.id === t.dataset.dv); if (o) { second = performance.now(); use(o); } });
  st.addEventListener('click', (e) => { const t = e.target.closest('[data-dv]'); if (!t || !on || performance.now() - second < 500) return; if (t.dataset.dv === 'map') return map(); const o = near.find((x) => x.id === t.dataset.dv); if (o) use(o); });
  document.addEventListener('click', (e) => { if (on && e.target.closest('[data-dvshut]')) UI.closeModal(); });

  // ---------- 지도: 다녀온 방을 그림 그대로 이어 놓는다 ----------
  function map() {
    if (!free()) return; S.play('click'); stop(); document.getElementById('toast').className = ''; const d = run.delve, far = V.steps(d.rooms, 0), cols = [], spot = {};
    const know = d.rooms.map((m, i) => m.seen || m.ex.some((e) => e && d.rooms[e.to].seen)); d.rooms.forEach((m, i) => { if (know[i]) (cols[far[i]] = cols[far[i]] || []).push(i); });
    const n = cols.length, W = 176, H = 117, high = Math.max(...cols.map((c) => c.length)), zig = high < 3, TH = Math.max(high, zig && n > 1 ? 2 : 1) * (H + 26) - 26; let TW = 0, up = 1;
    // 방이 하나뿐인 칸은 위아래로 엇갈리게 놓아서 더 크게 그린다
    cols.forEach((c, x) => { if (x) TW += zig && c.length === 1 && cols[x - 1].length === 1 ? 126 : W + 34; const off = zig && n > 1 && c.length === 1 ? (up = -up) * (H + 26) / 2 : 0; c.forEach((i, y) => { spot[i] = [TW, (TH - c.length * (H + 26) + 26) / 2 + y * (H + 26) + off]; }); }); TW += W;
    const lines = d.rooms.flatMap((m, i) => (know[i] && m.seen ? m.ex.filter((e) => e && know[e.to] && (e.to > i || !d.rooms[e.to].seen)).map((e) => `<line x1="${spot[i][0] + W / 2}" y1="${spot[i][1] + H / 2}" x2="${spot[e.to][0] + W / 2}" y2="${spot[e.to][1] + H / 2}"/>`) : [])).join('');
    const lead = run.party[0], cells = d.rooms.map((m, i) => { if (!know[i]) return ''; const more = m.seen ? m.spots.filter((s) => s.saw && !dead(s)).length : 0; return `<div class="${i === d.at ? 'now' : ''} ${m.seen ? '' : 'dark'}" style="left:${spot[i][0]}px;top:${spot[i][1]}px">${m.seen ? `<i style="background-image:url(${art(m)});${m.flip ? 'transform:scaleX(-1)' : ''}"></i>${m.sh ? `<svg viewBox="82 55 1371 914" style="width:100%;height:100%">${V.rects(m).map(([a, b, c, e]) => `<rect x="${a}" y="${b}" width="${c - a}" height="${e - b}" fill="#a8814f"/>`).join('')}</svg>` : ''}` : '<b>?</b>'}${more ? `<u>${'<img src="assets/icons/go_look.webp" alt="">'.repeat(Math.min(4, more))}</u>` : ''}${m.seen && m.cart ? '<img class="dv-cart" src="assets/icons/go_cart.webp" alt="광차">' : ''}${m.seen && m.bell && !under() ? '<img class="dv-cart" src="assets/icons/go_organ.webp" alt="풍금">' : ''}${m.seen && m.lamp ? `<img class="dv-cart ${m.lamp === 1 ? 'asleep' : ''}" src="assets/icons/go_lamp.webp" alt="${m.lamp === 1 ? '꺼진 큰 등' : '켜진 큰 등'}">` : ''}${m.seen && m.chair === 1 ? '<img class="dv-cart" style="left:38px" src="assets/icons/go_chair.webp" alt="의자">' : ''}${m.seen && V.ROOMS[m.k].crank && !under() ? '<img class="dv-cart" src="assets/icons/go_crank.webp" alt="감개">' : ''}${m.seen && m.tap && !under() ? '<img class="dv-cart" src="assets/icons/go_valve.webp" alt="밸브">' : ''}${m.seen && m.bud ? `<img class="dv-cart ${m.bud === 1 ? 'asleep' : ''}" src="assets/icons/go_bloom.webp" alt="${m.bud === 1 ? '봉오리' : '핀 꽃'}">` : ''}${i === d.at ? `<span>${YD.art.head(lead)}</span>` : ''}</div>`; }).join('');
    const W0 = st.parentNode.clientWidth, H0 = st.parentNode.clientHeight, Z = Math.min(H0 / 560, W0 * 0.84 / TW, Math.max(H0, W0 * 0.51) * 0.68 / TH); // 양피지의 빈 자리를 채운다
    UI.modal(`<div class="sc tb dv-map"><div class="sc-bg" style="background-image:url(assets/scene/maptable.webp)"></div><div class="tb-pg" style="--y0:.19;--y1:.93"><div class="dv-sheet" style="width:${TW}px;height:${TH}px;zoom:${Z.toFixed(3)}"><svg width="${TW}" height="${TH}">${lines}</svg>${cells}</div></div><h2 class="dv-name">${D.EXPEDITIONS[run.expedition].name}</h2><button type="button" class="sc-btn sc-x" data-dvshut>닫기</button></div>`, 'full');
  }

  // ---------- 움직임 ----------
  function steer() { // 조이패드: 민 쪽으로 한 걸음씩. 알아챈 함정은 밟지 않고, 손 닿는 물건은 어느 쪽에 서도 닿는다
    const ok = V.ground(run, run.delve.at), traps = room().spots.filter((s) => s.kind === 'trap' && s.told && !dead(s)).map((s) => s.at), off = (x, y) => traps.some((p) => { const d = Math.hypot(x - p[0], y - p[1]); return d < 66 && d < Math.hypot(pos[0] - p[0], pos[1] - p[1]); });
    goal = null; prey = null; brave = false; if (!V.okAt(ok, ...pos)) { const q = V.near(ok, ...pos); path = q ? [q] : []; return 0.5; }
    const o = YD.pad.step(pos, (x, y) => V.okAt(ok, x, y) && !off(x, y), Math.max(16, SPEED * pace * 0.07)); path = o ? [o.to] : [];
    { const d = (t) => Math.hypot(pos[0] - t.at[0], pos[1] - t.at[1]), t = things().filter((t) => !t.bad && d(t) < 150).sort((a, b) => d(a) - d(b))[0]; sought = t ? t.id : null; }
    return o ? o.v : 0;
  }
  let steered = false;
  function tick(dt) {
    since += dt; if (sayT > 0 && (sayT -= dt) <= 0) hush(); hurt = Math.max(0, hurt - dt * 1.5);
    const m0 = room(), ready = pic(art(m0)) && (since > 5 || crew().every((w) => pic(`assets/walk/${w.k}.webp`))); if (since > 0.4) crew().forEach((w) => DASH.has(w.h.key) && !w.dog && pic(`assets/run/${w.k}.webp`));
    if (next !== null) { fade -= dt * 2.6; if (fade <= 0) { const j = next; next = null; fade = 0; arrive(j); if (!on) return; } } else if (fade < 1 && ready) fade = Math.min(1, fade + dt * 1.7);
    const was = moving; moving = false; const m = room(), f = form(), d = run.delve;
    if (free()) {
      if (held && (held.t += dt) > 0.22) { held.t = 0.12; aim(world(held.e), false); }
      const want = YD.pad.push ? steer() : -1; if (want < 0 && steered) path = []; steered = want >= 0; // 손을 떼면 선다
      let far = 0; for (let i = 0, a = pos; i < path.length && far < 340; a = path[i++]) far += Math.hypot(path[i][0] - a[0], path[i][1] - a[1]);
      const top = quiet() ? gait() : far > (fast ? 60 : 330) && !wary() ? RUN : 1; // 누르기: 멀리 갈 때는 뛰고, 괴물이 보이면 걷는다
      pace = want >= 0 ? (path.length ? Math.max(Math.min(pace + dt * 4, want), pace - dt * 6) : 0) : path.length ? Math.max(Math.min(pace + dt * 4, top, 0.45 + far / 110), pace - dt * 6) : 0; fast = pace > (fast ? 1.05 : 1.2); // 천천히 떼고 천천히 선다
      let go = SPEED * Math.max(0.3, pace) * dt; const b = pos.slice();
      while (go > 0 && path.length) { const t = path[0], dx = t[0] - pos[0], dy = t[1] - pos[1], l = Math.hypot(dx, dy * 1.18); if (l <= go) { pos = t.slice(); path.shift(); go -= l; } else { pos = [pos[0] + (dx * go) / l, pos[1] + (dy * go) / l]; go = 0; } moving = true; }
      const gone = Math.hypot(pos[0] - b[0], (pos[1] - b[1]) * 1.18);
      if (gone > 0) {
        const e = trail[trail.length - 1]; if (Math.hypot(e[0] - pos[0], e[1] - pos[1]) > 5) trail.push(pos.slice()); if (trail.length > 300) trail.shift();
        const T = m.trod, z = T[T.length - 1]; if (!z || Math.hypot(z[0] - pos[0], z[1] - pos[1]) > 25) { const a = Math.atan2(pos[1] - b[1], pos[0] - b[0]), s = T.length % 2 ? 1 : -1, wet = f.water && V.inside(f.water, ...pos) ? 1 : 0; T.push([Math.round(pos[0] - Math.sin(a) * 8 * s), Math.round(pos[1] + Math.cos(a) * 6 * s), Math.round(a * 100) / 100, wet]); if (wet) rip.push([pos[0], pos[1], 0]); if (T.length > 200) T.shift(); }
        if (quiet()) footfall(gone); const s0 = run.party.reduce((n, h) => n + h.stress, 0), a = V.step(run, gone); if (run.party.reduce((n, h) => n + h.stress, 0) !== s0) { YD.ropeUI.crewBar(); S.play('stress'); }
        if (Math.round(run.light) !== lit) { lit = Math.round(run.light); UI.light(); }
        if (a === 'ambush') return startle(() => V.ambush(run));
      }
      if (prey && path.length) { const t = things().find((x) => x.id === prey); if (!t || gap(t) < 128) { stop(); prey = null; } } // 괴물 앞에서는 한 걸음 남기고 선다
      if (was && !moving) { d.pos = pos.map(Math.round); UI.keep(); }
      m.spots.forEach((s) => sense(s, dt, f)); if (!on || busy) return;
      if (d.rooms.length && since > 2.2) { if (run.duty && run.duty.k === 'archive' && d.at === 0) say('duty'); else if (run.duty && run.duty.k === 'salt' && d.at === 0) say('salt'); else if (d.at === 0 && !(run.duty && ['garden', 'pump', 'chapel', 'ship', 'deep'].includes(run.duty.k)) && m.ex.filter(Boolean).length > 1) say('two'); if (m.sh) say('shelf'); if (run.duty && run.duty.k === 'garden' && d.at === 0) say('garden'); if (under()) { if (d.at === 0) say('seal'); else if (d.lit && !bright(m) && !sayT) say('greed'); if (!sayT && m.lamp === 1 && V.canLight(run) && Math.hypot(f.lamp[2] - pos[0], f.lamp[3] - pos[1]) < 190) say('lamp'); m.ex.forEach((e, j) => { if (e && !sayT && V.lock(run, j) && Math.hypot(f.ex[j].go[0] - pos[0], f.ex[j].go[1] - pos[1]) < 190) say('bound'); }); } else if (d.tide !== undefined && d.at === 0) say('pump'); if (quiet() && d.at === 0) say('chapel'); if (afloat() && d.at === 0) say('ship'); if (f.crank && !heel && !sayT) { if (Math.hypot(f.crank[2] - pos[0], f.crank[3] - pos[1]) < 190) say('crank'); else if (m.ex.some((e, j) => e && V.jam(run, j) === 1 && Math.hypot(f.ex[j].go[0] - pos[0], f.ex[j].go[1] - pos[1]) < 320)) say('jam'); } if (m.bell === 1 && !sayT && Math.hypot(f.bell[2] - pos[0], f.bell[3] - pos[1]) < 170) say('organ'); if (m.chair === 1 && !sayT && Math.hypot(f.chair[2] - pos[0], f.chair[3] - pos[1]) < 170) say('chair'); if (m.tap && !sayT && Math.hypot(f.tap[2] - pos[0], f.tap[3] - pos[1]) < 200) say('tap'); if (m.pool !== undefined && !sayT && f.cross.length && V.wet(run, m)) { const b = pitBox(); if (pos[0] > b[0] - 130 && pos[0] < b[2] + 130 && pos[1] > b[1] - 90) say('brim'); } if (m.bud === 1 && !sayT) { const o = V.over(run, pos); if (o && o.d < 210) say('vine'); else if (Math.hypot(f.bud.at[0] - pos[0], f.bud.at[1] - pos[1]) < 330) say('bud'); } if (m.cart === 1 && Math.hypot(f.rail.at[0] - pos[0], f.rail.at[1] - pos[1]) < 330) say('cart'); if (m.bits && !sayT && m.spots.some((s) => s.id === 'page' && !dead(s)) && m.bits.some((b) => Math.hypot(b[0] - pos[0], b[1] - pos[1]) < 110 && sees(b))) say('page'); if (run.light < 26) say('low'); else told.low = 0; if (f.water && !told.foe) say('water'); }
    }
    shown += (radius() - shown) * Math.min(1, dt * 3); rip = rip.filter((q) => (q[2] += dt) < 1.3); rings = rings.filter((r) => (r.t += dt) < (r.on === 'bell' ? 1.6 : 0.85));
    if (trip) { haul(dt); if (!on) return; } else quake = Math.max(0, quake - dt * 1.6); if (blow) grow(dt); if (push) shove(dt); if (flow) pour(dt); if (ebb > 0) surge(dt); if (heel) sway(dt); if (!on) return; if (afloat()) { const t = (run.delve.tilt ? 1 : -1) * LEAN * (heel && heel.ph === 'slide' ? 2.4 : 1); lean += (t - lean) * Math.min(1, dt * 3.2); } room().spots.forEach((s) => { const b = beat[s.r + '/' + s.c]; if (b && b.fly) { const u = (b.fly[2] = Math.min(1, b.fly[2] + dt * 3.2)); b.p = [0, 1].map((i) => b.fly[0][i] + (b.fly[1][i] - b.fly[0][i]) * (1 - (1 - u) ** 2)); if (u >= 1) b.fly = null; } }); flutter(dt); if (m.pool !== undefined && V.wet(run, m) && !flow && (lap -= dt) < 0) { lap = span(0.25, 0.7); const b = pitBox(), p = [span(b[0], b[2]), span(b[1], b[3])]; if (inPit(p)) rip.push([p[0], p[1], 0.35]); } if (!trip) crew().forEach((w, i) => { const c = look(w.id), lag = (moving ? i * 5 + 5 * Math.sin(c.d / 70 + i * 2.1) * Math.min(1, i) : 0) - c.off; c.off += Math.max(-46 * dt, Math.min(46 * dt, lag)); const home = at(i * GAP + c.off), o = c.o = c.o || [0, 0]; // o: 제자리에서 벗어난 만큼
      if (moving) { const n = Math.hypot(...o), k = n ? Math.max(0, 1 - (100 * dt) / n) : 0; o[0] *= k; o[1] *= k; } else if (c.go) { const x = c.go[0] - home[0] - o[0], y = c.go[1] - home[1] - o[1], n = Math.hypot(x, y), k = n ? Math.min(1, (Math.max(42, Math.min(88, n * 2.6)) * dt) / n) : 1; o[0] += x * k; o[1] += y * k; }
      const p = [home[0] + o[0], home[1] + o[1]]; if (c.p) { /* 뒷사람은 조금 늦게 떼고 간격도 저마다 달라진다 */ const dx = p[0] - c.p[0], dy = p[1] - c.p[1], l = Math.hypot(dx, dy); c.d += l; c.ph = (c.ph || 0) + l / (fast ? 234 : 133); c.still = l > 0.25 ? 0 : c.still + dt; c.ax = c.ax * 0.8 + dx * 0.2; c.ay = c.ay * 0.8 + dy * 0.2; if (Math.abs(c.ax) > 0.25) c.x = c.ax < 0 ? -1 : 1; { const up = -c.ay, side = Math.abs(c.ax); if (up > 0.22 && up > side * 0.4) c.y = -1; else if (up < -0.22 || (l > 0.25 && up < side * 0.22)) c.y = 1; } /* 옆으로 걸을 때는 얼굴이 보이게 */ } c.p = p; });
    if (!trip) { const l = crew(); l.forEach((w) => idle(w, look(w.id), dt, l)); } if (free() && fade >= 1 && since > 2.5) pester(dt);
    const k = Math.min(1, dt * (trip ? 5.5 : fast ? 4.4 : 3.2)), eye = blow ? heart().map((v, i) => v * 0.6 + pos[i] * 0.4 + (i ? 30 : 0)) : flow && flow.ph === 'run' && flow.t < 2.2 ? pitMid().map((v, i) => v * 0.55 + pos[i] * 0.45) : heel && form().cargo ? [pos[0] + Math.max(-150, Math.min(150, (cargoAt() - pos[0]) * (heel.ph === 'slide' ? 0.35 : 0.12))), pos[1] + Math.max(-140, Math.min(140, ((V.lane(form())[1] + V.lane(form())[3]) / 2 - pos[1]) * 0.45))] : pos; if (!trip || trip.ph !== 'dark') cam[0] += (eye[0] - cam[0]) * k, cam[1] += (eye[1] - 50 - cam[1]) * k;
    if (moving || fade < 1 || (trip && trip.ph !== 'dark')) { const L = light(); stamp(memory(d.at), L[0], L[1], shown, m, pos); }
    if (run.light < 26 && !bright(m) && eyes.length < (28 - run.light) / 6 && rnd() < dt * 0.9) eyes.push({ a: rnd() * 6.28, t: 0, l: 2 + rnd() * 2 }); eyes = eyes.filter((e) => (e.t += dt) < e.l);
    if (m.sh) { // 책장 너머의 것은 보이지 않고, 책장 뒤에 사람이 서면 책장이 비친다
      m.spots.forEach((s) => { const id = s.r + '/' + s.c, to = sees(where(s)) ? 1 : 0, v = vis[id]; vis[id] = v === undefined ? to : v + Math.max(-dt * 4, Math.min(dt * 4, to - v)); });
      const men = crew().map((w) => look(w.id).p || pos); V.rects(m).forEach(([a, b, c, e], i) => { const h = m.sh[i][0], back = (p, r) => p[0] > a - r && p[0] < c + r && p[1] < (h ? e : b + 4) && p[1] > b - 116, to = men.some((p) => back(p, 30)) ? 0.3 : m.spots.some((s) => !dead(s) && (vis[s.r + '/' + s.c] || 0) > 0.5 && back(where(s), 10)) ? 0.5 : 1, lit = (h ? [[(a + c) / 2, e + 10], [a + 30, e + 10], [c - 30, e + 10]] : [[a - 10, (b + e) / 2], [c + 10, (b + e) / 2], [(a + c) / 2, e + 10]]).filter(sees).length / (h ? 3 : 2), f = (fades[i] = fades[i] || [to, Math.min(1, lit)]); f[0] += Math.max(-dt * 3, Math.min(dt * 3, to - f[0])); f[1] += Math.max(-dt * 3, Math.min(dt * 3, Math.min(1, lit) - f[1])); });
    }
    if (moving !== was) S.sync && S.sync(); orbs();
  }
  // 함정을 알아채고, 잠든 것이 뒤척이고, 서성이는 것이 우리를 본다
  function sense(s, dt, f) {
    if (busy || !on || dead(s) || V.under(run, room(), s)) return; const id = s.r + '/' + s.c, p = where(s), d = Math.hypot(pos[0] - p[0], (pos[1] - p[1]) * 1.25);
    if (!s.saw && sees(s.at) && ((bright(room()) && !blow) || Math.hypot(s.at[0] - light()[0], (s.at[1] - light()[1]) * 1.28) < shown * 0.9) && (s.kind !== 'trap' || s.told)) s.saw = 1;
    if (s.kind === 'trap') {
      if (d < 175 && s.told === undefined && sees(p) && V.spy(run, s)) { stop(); S.play('cue'); say('trap', 'trap' + id); }
      if (d < (s.told ? 54 : 46) && !(s.told && !brave)) { stop(); hurt = 1; S.play('trap'); V.touch(run, s, true); return open(); }
      if (s.told && !brave && d < 62 && path.length && Math.hypot(path[0][0] - p[0], path[0][1] - p[1]) < d) stop();
    } else if (s.kind === 'battle') {
      if (s.walk) { // 두 자리 사이를 오가며 지킨다. 보는 쪽으로 멀리 본다
        if (f.march) { if (guard(s, mind(s), dt)) return wake(s); return; }
        if (f.beat) { if (prowl(s, (beat[id] = beat[id] || { p: s.at.slice(), to: 1, x: 1, rest: 0.6, d: 0 }), dt)) return wake(s); return; }
        const b = (beat[id] = beat[id] || { p: s.at.slice(), to: 1, x: 1, rest: 0.6, d: 0 }), t = b.to ? s.walk : s.at, dx = t[0] - b.p[0], dy = t[1] - b.p[1], l = Math.hypot(dx, dy);
        if (b.rest > 0) b.rest -= dt; else if (l < 3) { b.to = b.to ? 0 : 1; b.rest = 1.1; } else { b.x = dx < 0 ? -1 : 1; b.p = [b.p[0] + (dx / l) * 46 * dt, b.p[1] + (dy / l) * 46 * dt]; b.d += 46 * dt; }
        const eye = V.sees(room(), b.p, pos); if (d < 430) { if (eye) say('guard'); else say('glow'); } const front = (pos[0] - b.p[0]) * b.x > 0; if (since > 1.2 && eye && d < (front ? SEE : 74)) return wake(s);
      } else if (s.hurt) { noise[id] = 0; // 깔린 것은 못 일어난다
      } else if (bright(room())) { noise[id] = 0; if (d < 300 && room().bud) say('bask'); // 꽃 빛 아래서는 깨지 않는다
      } else {
        const wet = f.water && V.inside(f.water, ...pos), eye = sees(p), up = moving ? (d < 78 && eye ? 9 : quiet() ? (d < V.loud(run, pos, pace) ? 0.7 : 0) : d < (eye ? HEAR : 110) ? 0.55 : wet ? 0.5 * Math.max(0, 1 - d / 700) : 0) : -0.16; if (d < 380 && eye) say('foe'); noise[id] = Math.max(0, (noise[id] || 0) + up * dt * (up > 0 && !quiet() ? Math.max(0.5, pace) : 1)); if (noise[id] >= 1) return wake(s);
      }
    } else if (d < 360) { if (s.kind === 'goal') say('gate'); if (s.kind === 'rest') say('rest'); }
  }
  function arrive(j) {
    const r = V.go(run, j); since = 0; S.play('enter'); place(); UI.keep(); if (r === 'fight') return open(); UI.refresh(); if (r === 'new') YD.exploreUI.news(run);
  }
  const light = () => { const w = crew()[1], p = (w && face[w.id] && face[w.id].p) || pos; return [(p[0] + pos[0]) / 2, (p[1] + pos[1]) / 2 - 46]; };
  // 몸 옆의 동그란 아이콘. 동료가 서 있는 자리는 비켜서 놓는다
  function orbs() {
    const o = $('#dvorbs') || el('<div id="dvorbs"></div>'); near = fade >= 1 ? close() : []; const key = run.delve.at + near.map((t) => t.id).join();
    if (key !== orbKey) { const had = orbKey; orbKey = key; o.innerHTML = near.map((t) => `<button type="button" class="dv-orb ${t.bad ? 'bad' : ''} ${had.includes(t.id) ? 'old' : ''}" data-dv="${t.id}" aria-label="${t.word}"><img src="assets/${t.ic}" alt="">${t.who ? `<span>${YD.art.head(t.who)}</span>` : ''}</button>`).join(''); if (near.length && !had.endsWith(near[near.length - 1].id)) S.play('click'); }
    const cx = sx(pos[0]), cy = sy(pos[1] - 62), used = [], folk = crew().map((w, i) => (face[w.id] && face[w.id].p) || (i ? null : pos)).filter(Boolean), r = 54, x0 = -X0 + r + 6, x1 = 1280 + X0 - r - 6, y0 = -Y0 + 130, y1 = 720 + Y0 - r - 6;
    near.forEach((t, i) => {
      const b = o.children[i], want = Math.atan2(sy(t.at[1]) - cy, sx(t.at[0]) - cx); let best = null;
      for (let n = 0; n < 16; n++) {
        const a = (n * Math.PI) / 8, x = cx + Math.cos(a) * 122, y = cy + Math.sin(a) * 132; if (x < x0 || x > x1 || y < y0 || y > y1 || (y > y1 - 70 && (x < 300 - X0 || x > 980 + X0))) continue;
        let c = Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want))) * 40 + Math.abs(Math.sin(a)) * 34 - (orbAt[t.id] === n ? 26 : 0);
        for (const q of folk) { const ox = Math.min(x + r, sx(q[0] + 30)) - Math.max(x - r, sx(q[0] - 30)), oy = Math.min(y + r, sy(q[1])) - Math.max(y - r, sy(q[1] - TALL)); if (ox > 0 && oy > 0) c += 60 + (300 * ox * oy) / (4 * r * r); }
        near.forEach((q) => { if (q.bad && q.s && q.s.kind !== 'trap' && Math.abs(sx(q.at[0]) - x) < 130 && y > sy(q.at[1] - 130) - 30 && y < sy(q.at[1]) + 40) c += 70; }); // 괴물도 되도록 안 가린다
        for (const q of used) if (Math.hypot(q[0] - x, q[1] - y) < r * 2.1) c += 900;
        if (!best || c < best[0]) best = [c, x, y, n];
      }
      if (!best) best = [0, Math.max(x0, Math.min(x1, cx)), Math.max(y0, Math.min(y1, cy - 130)), 12];
      orbAt[t.id] = best[3]; used.push([best[1], best[2]]); b.style.left = best[1] + 'px'; b.style.top = best[2] + 'px'; b.style.setProperty('--dx', cx - best[1] + 'px');
    });
    const t = document.getElementById('rptalk'); if (t && talker) { const p = (face[talker] && face[talker].p) || pos, y = sy(Math.min(...folk.map((q) => q[1])) - TALL - 12), w = t.offsetWidth / 2 + 8; t.style.left = Math.max(w - X0, Math.min(1280 + X0 - w, sx(p[0]))) + 'px'; const under = low || y - t.offsetHeight < 104 - Y0; t.classList.toggle('under', under); t.style.top = (under ? Math.min(720 + Y0 - 96 - t.offsetHeight, sy(Math.max(...folk.map((q) => q[1]))) + 16) : Math.max(104 - Y0, y - t.offsetHeight)) + 'px'; } // low: 방금 켠 등을 가리지 않게 발밑에 띄운다. 머리 위에 자리가 없을 때도 얼굴을 덮지 않게 발밑으로 내린다
  }

  // ---------- 그리기 ----------
  const flip = (m, f) => { if (!m) return f(); g.save(); g.translate(V.W, 0); g.scale(-1, 1); f(); g.restore(); };
  // 멈춰 서면 저마다 편한 자세를 한다. 살아 있는 적이 가까이 보이면 긴장한 채 그냥 서 있는다
  const wary = () => room().spots.some((s) => (s.kind === 'battle' || s.kind === 'goal') && !dead(s) && s.saw && (!room().sh || (vis[s.r + '/' + s.c] || 0) > 0.4) && Math.hypot(where(s)[0] - pos[0], where(s)[1] - pos[1]) < 330);
  // 머리는 통째로, 가슴은 조금 늘여서, 다리는 그대로 그린다
  function chest(im, sx, sy, C, S, top, [n, h], d) {
    if (d < 0.05) { g.drawImage(im, sx, sy, C, C, -S / 2, -top, S, S); return; } const k = S / C, a = Math.round(C * n), b = Math.round(C * h);
    g.drawImage(im, sx, sy, C, a + 2, -S / 2, -top - d, S, (a + 2) * k); g.drawImage(im, sx, sy + a, C, b - a + 2, -S / 2, -top + a * k - d, S, (b - a) * k + d + 2 * k); g.drawImage(im, sx, sy + b, C, C - b, -S / 2, -top + b * k, S, (C - b) * k);
  }
  function person(w) {
    const c = look(w.id), p = c.p || pos, m = pic(`assets/walk/${w.k}.webp`), f = form(), wet = f.water && V.inside(f.water, ...p), step = (w.dog ? 25 : 31) * (fast ? 1.4 : 1) * (0.94 + (w.i % 4) * 0.045), q = c.d / step + w.i * 1.37, rest = c.still > 0.08, wide = m && m.width > m.height * 3, turn = (c.ph || 0) + w.i * 0.37, dash = wide && fast && !rest && pic(`assets/run/${w.k}.webp`), n = wide ? (rest ? 8 : Math.floor(turn * (dash ? 6 : 8)) % (dash ? 6 : 8)) : rest ? 3 : ORDER[Math.floor(q) % 4], cell = m ? m.height / 2 : 0, up = rest || wide ? 0 : (w.dog ? 1.2 : 2.8) * (0.5 - 0.5 * Math.cos(Math.PI * (q - 0.5))), s = TALL * (w.dog ? 0.66 : wide ? 1.122 : 1.02), on = c.on || [1, 0, 0], face = c.face || [c.x, c.x, c.x], lift = rest ? puff(c) * (w.dog ? 1.9 : 2.7) : 0; if (!m) return; /* wide: 걷기 여덟 장, 뛰기 여섯 장인 그림. 머리 오르내림은 그림에 들어 있다 */
    g.save(); g.translate(p[0], p[1]); g.fillStyle = 'rgba(2,5,5,.5)'; g.beginPath(); g.ellipse(0, -1, 27, 11, 0, 0, 7); g.fill(); if (wet) { g.beginPath(); g.rect(-120, -260, 240, 250); g.clip(); g.translate(0, 10); } const base = g.globalAlpha, seat = w.dog ? 'dog' : w.h.key; for (let i = 0; i < 3; i++) {
      const im = i ? pic(`assets/${ART[i]}/${w.k}.webp`) : m; if (i && !im && c.m === i) { on[i] = 0; on[0] = 1; } if (!im || on[i] <= 0.01) continue; g.save(); g.globalAlpha = base * Math.min(1, on[i] * 2); g.scale(rest ? face[i] : c.x, 1);
      if (i) { const C = im.height, k = (TALL * (w.dog ? 0.66 : 1.122)) / 330, S = C * k; chest(im, 0, 0, C, S, S - 29.1 * k, BODY[seat + i] || (i === 1 ? [0.39, 0.62] : [0.52, 0.69]), lift); } else chest(dash || m, n * cell, c.y < 0 ? cell : 0, cell, s, s * (wide ? 0.888 : 0.966) + up, w.dog ? BODY.dog0 : wide ? [0.39, 0.62] : [0.4, 0.66], lift);
      g.restore(); } g.restore();
    if (wet) { g.strokeStyle = 'rgba(150,205,190,.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(p[0], p[1] - 10, 26, 8, 0, 0, 7); g.stroke(); }
  }
  // 괴물: 전투 그림을 작게. 잠든 것은 어둡게 물들여 둔다
  const dim = new Map(), PACK = [[0, 0], [-64, 20], [60, 26], [-8, -34]];
  function shade(src, dark, w) { const id = src + dark; if (dim.has(id)) return dim.get(id); const m = pic(src); if (!m) return null; const c = document.createElement('canvas'); c.width = w || m.width; c.height = w || m.height; const z = c.getContext('2d'); z.drawImage(m, 0, 0, c.width, c.height); if (dark) { z.globalCompositeOperation = 'source-atop'; z.fillStyle = `rgba(8,14,18,${dark})`; z.fillRect(0, 0, c.width, c.height); } dim.set(id, c); return c; }
  const foe = (k, dark) => shade(`assets/foes/${k}.webp`, dark ? 0.42 : 0, 300);
  const troops = new Map(), troop = (s) => { const id = s.r + '/' + s.c; if (!troops.has(id)) { const e = D.ENCOUNTERS[V.ref(run, s).id]; troops.set(id, e ? Lab.troop(run, e).filter((k) => D.FOES[k]).slice(0, 4) : []); } return troops.get(id); };
  function pack(s, t, list) {
    const id = s.r + '/' + s.c, b = beat[id], at0 = where(s), f = form(), n = Math.min(1, noise[id] || 0), sleep = s.kind === 'battle' && !s.walk, thin = !!s.walk;
    troop(s).forEach((k, i) => {
      const x = at0[0] + PACK[i][0] * (thin ? 0.8 : 1), y = at0[1] + PACK[i][1] * (thin ? 0.35 : 1), big = D.FOES[k].big || D.FOES[k].boss, h = (big ? 250 : 158), m = foe(k, sleep ? 1 : 0), wet = f.water && V.inside(f.water, x, y), to = b ? b.x : pos[0] < x ? -1 : 1, hop = sleep ? Math.sin(t * (1.5 + n * 6) + i) * (1 + n * 2.5) : 0; if (!m) return;
      list.push([y, () => { g.save(); g.translate(x, y); if (!wet) { g.fillStyle = 'rgba(2,5,5,.5)'; g.beginPath(); g.ellipse(0, -2, h * 0.24, h * 0.085, 0, 0, 7); g.fill(); } else { g.beginPath(); g.rect(-200, -320, 400, 312); g.clip(); g.translate(0, 16); } g.scale(to > 0 ? -1 : 1, 1); g.drawImage(m, -h / 2, -h * 0.94 + hop, h, h); g.restore(); if (wet) for (const q0 of [0, 0.5]) { const q = (t * 0.45 + q0 + i * 0.2) % 1; g.strokeStyle = `rgba(150,205,190,${0.4 * (1 - q)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 9, 40 + q * 44, 14 + q * 17, 0, 0, 7); g.stroke(); } }, x]);
    });
  }
  const CRANKY = 92, TAPY = 81; // 밸브 손잡이의 높이
  const sprite = (src, x, y, k, low, dark) => { const m = dark ? shade(src, dark) : pic(src); if (m) g.drawImage(m, x - (m.width * k) / 2, y - m.height * k + (low || 0), m.width * k, m.height * k); };
  // 선로가 드나드는 굴: 광차가 지나가기 전에는 판자로 막혀 있다
  function hole(x, m, list) {
    if (x.as !== 'rail') return false; const q = form().rail, y = (q.out || q.from)[1], broke = m.cart === 0 || m.cart === 2, open = trip ? trip.ph === 'go' ? trip.broke : trip.ph !== 'in' : broke; list.push([x.at[1] - 60, () => sprite(`assets/topv/bar${open ? 1 : 0}.webp`, x.at[0] + (x.at[0] < V.W / 2 ? 6 : -6), y + 52, 1)]); return true;
  }
  function draw(t) {
    const d = run.delve, m = room(), f = form(), img = pic(blow && blow.ph === 'open' && m.bud ? art({ k: m.k }) : flow && flow.ph === 'run' ? art(m, 1) : art(m)), sh = hurt > 0 ? Math.sin(hurt * 40) * 7 * hurt : 0;
    g.setTransform(scale, 0, 0, scale, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH); if (trip && trip.ph === 'dark') return tunnel(t); if (!img) return;
    if (afloat()) { const a = lean + Math.sin(t * 0.8) * 0.0022; g.translate(VW / 2, VH / 2); g.rotate(a); g.scale(1 + Math.abs(a) * 2.1, 1 + Math.abs(a) * 2.1); g.translate(-VW / 2, -VH / 2); }
    g.translate(VW / 2 - cam[0] + sh + quake * 11 * Math.sin(t * 71), VH / 2 - cam[1] + quake * 8 * Math.sin(t * 53)); const floor = () => { flip(m.flip, () => g.drawImage(img, 0, 0, V.W, V.H)); if (flow && flow.ph === 'run') { const b = pic(art(m)), q = pitBox(), y = q[1] - 20 + (q[3] - q[1] + 60) * flow.f; if (!b) return; g.save(); g.beginPath(); g.moveTo(q[0] - 60, q[1] - 90); g.lineTo(q[2] + 60, q[1] - 90); for (let i = 0; i <= 24; i++) g.lineTo(q[2] + 60 - ((q[2] - q[0] + 120) * i) / 24, y + 9 * Math.sin(i * 1.7 + t * 11) + 6 * Math.sin(i * 0.6 - t * 7)); g.closePath(); g.clip(); flip(m.flip, () => g.drawImage(b, 0, 0, V.W, V.H)); g.restore(); return; }
      if (!blow || blow.ph !== 'open' || !m.bud) return; const b = pic(art(m)), h = heart(); if (!b) return; g.save(); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * 0.15708, r = blow.r * (1 + 0.05 * Math.sin(i * 2.7 + t * 5) * (i < 40 ? 1 : 0)); g[i ? 'lineTo' : 'moveTo'](h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r * 0.8); } g.closePath(); g.clip(); flip(m.flip, () => g.drawImage(b, 0, 0, V.W, V.H)); g.restore(); }; floor(); // 꽃이 피는 동안 빛이 닿은 데까지 새 그림이 드러난다
    for (const [x, y, a, wet] of m.trod) { if (wet) continue; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(5,10,10,.45)'; g.beginPath(); g.ellipse(0, 0, 8, 4, 0, 0, 7); g.ellipse(-9, 0, 3.5, 3, 0, 0, 7); g.fill(); g.restore(); }
    if (m.bits) m.bits.forEach(([x, y, a, n]) => { const p = pic(`assets/topv/scrap${n}.webp`); if (!p) return; g.save(); g.translate(x, y); g.rotate(a); const k = (n ? 30 : 56) / p.width; g.drawImage(p, (-p.width * k) / 2, (-p.height * k) / 2, p.width * k, p.height * k); g.restore(); });
    if (m.sh) { gloom.width = ink.width; gloom.height = ink.height; gx.setTransform(1 / Q, 0, 0, 1 / Q, (VW / 2 - cam[0]) / Q, (VH / 2 - cam[1]) / Q); gx.fillStyle = 'rgba(1,4,5,.5)'; for (const [x, y] of [[-9, 0], [9, 0], [0, -7], [0, 7], [0, 0]]) cast(gx, m, [pos[0] + x, pos[1] + y], 900); gx.globalCompositeOperation = 'destination-out'; gx.globalAlpha = 0.3; gx.drawImage(memory(d.at), 0, 0, V.W, V.H); gx.globalAlpha = 1; gx.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true; g.drawImage(gloom, cam[0] - VW / 2, cam[1] - VH / 2, VW, VH); }
    const veil = (s, f) => { if (!m.sh) return f(); const v = vis[s.r + '/' + s.c], a = Math.max(v === undefined ? 1 : v, s.kind === 'battle' || !s.saw ? 0 : 0.35); if (a <= 0.01) return; g.save(); g.globalAlpha = a; f(); g.restore(); };
    const list = [], sunk = (s) => V.under(run, m, s), folk = crew(), L = ((tense = wary()), light()), Z = shown * (1 + Math.sin(t * 9) * 0.008 + Math.sin(t * 3.7) * 0.012);
    m.ex.forEach((e, j) => { if (hole(f.ex[j], m, list)) return; if (e) return; const x = f.ex[j]; if (x.as === 'down') { const b = pic('assets/topv/boards.webp'); if (b) g.drawImage(b, x.at[0] - 130, x.at[1] - 122, 260, 226); } else list.push([x.at[1] + 40, () => sprite('assets/topv/rubble.webp', x.at[0] + (x.at[0] < V.W / 2 ? 14 : -14), x.at[1] + 92, 0.92)]); }); // 안 쓰는 문은 막혀 있다
    m.spots.forEach((s) => {
      const off = dead(s); if (V.buried(run, m, s) && !heel) return; if (sunk(s) && !(flow && flow.ph === 'run')) { if (!off && !s.fix && s.kind === 'goods') { const p = shade(`assets/topv/${s.look}.webp`, 0.5); if (p) { g.save(); g.globalAlpha = 0.42; g.drawImage(p, s.at[0] - p.width / 2 + Math.sin(t * 1.4) * 2, s.at[1] - p.height + 10, p.width, p.height); g.restore(); } } return; } // 물 밑에 비친다
      if (s.kind === 'battle' || s.kind === 'goal') { if (!off) { const own = []; pack(s, t, own); own.forEach(([y, f, x]) => list.push([y, () => veil(s, f), 0, [x, y]])); } return; }
      if (s.fix || s.look === 'none') return;
      if (s.look === 'plate') { if (afloat()) { const b = pic('assets/topv/deckplate.webp'); if (b) { g.save(); if (off) g.globalAlpha = 0.5; g.drawImage(b, s.at[0] - 43, s.at[1] - 29, 86, 58); g.restore(); } return; } const p = pic('assets/topv/plate.webp'); if (p) { g.save(); if (off) g.globalAlpha = 0.5; g.drawImage(p, s.at[0] - 52, s.at[1] - 46, 104, 91); g.restore(); } return; }
      const ev = s.look === 'prop' && D.EVENTS[V.ref(run, s).id], src = s.look === 'prop' ? `assets/scene/prop_${(ev && ev.prop) || 'sacks'}.webp` : `assets/topv/${s.look}.webp`; list.push([s.at[1], () => veil(s, () => { g.save(); g.fillStyle = 'rgba(2,5,5,.45)'; g.beginPath(); g.ellipse(s.at[0], s.at[1] - 3, 42, 14, 0, 0, 7); g.fill(); const p = pic(src); if (p) { const k = s.look === 'prop' ? 104 / p.height : 1, id = s.r + '/' + s.c, to = p.height * k > 112 && folk.some((w) => { const q = look(w.id).p || pos; return Math.abs(q[0] - s.at[0]) < (p.width * k) / 2 + 24 && q[1] < s.at[1] && q[1] > s.at[1] - p.height * k; }) ? 0.45 : 1; thin[id] = (thin[id] || 1) + (to - (thin[id] || 1)) * 0.14; g.globalAlpha *= thin[id]; /* 키 큰 물건은 뒤에 사람이 서면 비친다 */ sprite(src, s.at[0], s.at[1], k, 6, off && s.look !== 'camp' ? 0.5 : 0); } /* 이미 뒤진 것은 어둡게 */ g.restore(); })]);
    });
    if (flow) flow.swept.forEach((s) => { const own = [], id = s.r + '/' + s.c, a = Math.max(0, 1 - Math.max(0, (beat[id] ? beat[id].p[1] : s.at[1]) - s.at[1]) / 260); pack(s, t, own); own.forEach(([y, f]) => list.push([y, () => { g.save(); g.globalAlpha = a; f(); g.restore(); }])); });
    if (m.lamp) { const q = f.lamp, src = `assets/topv/lamp${m.lamp === 2 ? 1 : 0}.webp`, p = pic(src), to = p && folk.some((w) => { const c = look(w.id).p || pos; return Math.abs(c[0] - q[0]) < 60 && c[1] < q[1] && c[1] > q[1] - p.height * 0.8; }) ? 0.55 : 1; thin.lamp = (thin.lamp || 1) + (to - (thin.lamp || 1)) * 0.14; list.push([q[1], () => { g.save(); g.fillStyle = 'rgba(2,5,5,.45)'; g.beginPath(); g.ellipse(q[0], q[1] - 3, 42, 15, 0, 0, 7); g.fill(); g.globalAlpha = thin.lamp; sprite(src, q[0], q[1], 1, 6); g.restore(); }]); }
    if (under()) m.ex.forEach((e, j) => { const n = V.lock(run, j), x = f.ex[j], b = n && pic('assets/topv/bind.webp'); if (b) for (let i = 0; i < n; i++) list.push([x.at[1] + 20 + i, () => { const side = x.as === 'L' || x.as === 'R', c = [x.at[0] + (side ? (x.at[0] < V.W / 2 ? 8 : -8) : 0), x.at[1] - (side ? 32 : 8) + (n > 1 ? i * 40 - 20 : 0)]; g.save(); g.translate(...c); g.scale(side ? 0.62 : 0.9, side ? 1 : 0.72); g.drawImage(b, -b.width / 2, -b.height / 2); g.restore(); }]); }); // 마지막 문에 걸린 사슬: 등을 켤 때마다 하나씩 풀린다
    if (m.chair) { const q = f.chair; list.push([q[1], () => { g.save(); g.fillStyle = 'rgba(2,5,5,.45)'; g.beginPath(); g.ellipse(q[0], q[1] - 3, 38, 13, 0, 0, 7); g.fill(); g.restore(); sprite('assets/topv/chair.webp', q[0], q[1], 1, 6, m.chair === 2 ? 0.45 : 0); }]); }
    if (m.bell !== undefined) { const q = f.bell; list.push([q[1], () => { g.save(); g.fillStyle = 'rgba(2,5,5,.45)'; g.beginPath(); g.ellipse(q[0], q[1] - 4, under() ? 44 : 82, 16, 0, 0, 7); g.fill(); g.restore(); sprite(under() ? 'assets/topv/rattle.webp' : 'assets/topv/organ.webp', q[0], q[1], 1, 6, m.bell ? 0 : 0.4); }]); }
    if (f.cargo) {
      const [, , y, w, d] = f.cargo, H = heel && heel.ph === 'fuse' ? Math.max(0, (heel.t - 0.7) / (FUSE - 0.7)) : 0, x = cargoAt() + (H ? Math.sin(t * 46) * 3.5 * H : 0), q = f.crank, l = V.lane(f);
      if (heel) { const way = heel.ph === 'fuse' ? (run.delve.tilt ? -1 : 1) : run.delve.tilt ? 1 : -1, a = heel.ph === 'fuse' ? 0.16 + 0.3 * H + 0.1 * Math.sin(t * 14) : 0.3; g.save(); g.globalAlpha = a; g.fillStyle = '#c8401c'; g.fillRect(l[0], l[1], l[2] - l[0], l[3] - l[1]); g.globalAlpha = Math.min(1, a * 1.9); g.strokeStyle = '#ffb35a'; g.lineWidth = 9; for (let i = 0; i < 9; i++) { const u = (i / 9 + t * 0.5) % 1, X = way > 0 ? l[0] + (l[2] - l[0]) * u : l[2] - (l[2] - l[0]) * u, Y = (l[1] + l[3]) / 2; g.beginPath(); g.moveTo(X - way * 15, Y - 25); g.lineTo(X + way * 12, Y); g.lineTo(X - way * 15, Y + 25); g.stroke(); } g.restore(); } // 쓸려 갈 길이 붉게 달아오른다
      const src = `assets/topv/cargo_${m.k}.webp`, hid = folk.some((c) => { const p = look(c.id).p || pos; return Math.abs(p[0] - x) < w / 2 + 20 && p[1] < y - d + 6 && p[1] > y - d - f.cargo[5] - 4; }); thin.cargo = (thin.cargo || 1) + ((hid ? 0.74 : 1) - (thin.cargo || 1)) * 0.14;
      list.push([y, () => { g.save(); g.fillStyle = 'rgba(2,5,5,.5)'; g.beginPath(); g.ellipse(x, y - 4, w * 0.56, 20, 0, 0, 7); g.fill(); g.globalAlpha = thin.cargo; sprite(src, x, y, 1, 6); g.restore(); }]);
      list.push([q[1], () => { g.save(); g.fillStyle = 'rgba(2,5,5,.45)'; g.beginPath(); g.ellipse(q[0], q[1] - 3, 50, 16, 0, 0, 7); g.fill(); g.restore(); sprite(under() ? 'assets/topv/winchd.webp' : 'assets/topv/crank.webp', q[0], q[1], 1, 6); const b = pic(under() ? 'assets/topv/winchbar.webp' : 'assets/topv/crankbar.webp'); if (b) { g.save(); g.translate(q[0], q[1] - CRANKY); g.scale(1, 0.5); g.rotate(reel); g.drawImage(b, -b.width / 2, -b.height / 2); g.restore(); } }]);
    }
    if (m.tap) { const q = f.tap; list.push([q[1], () => { g.save(); g.fillStyle = 'rgba(2,5,5,.45)'; g.beginPath(); g.ellipse(q[0], q[1] - 3, 44, 14, 0, 0, 7); g.fill(); g.restore(); sprite('assets/topv/tap.webp', q[0] - 12, q[1], 1, 6); const w = pic('assets/topv/wheel.webp'); if (w) { g.save(); g.translate(q[0] + 9, q[1] - TAPY); g.rotate(spin); g.drawImage(w, -w.width / 2, -w.height / 2); g.restore(); } }]); }
    if (m.sh) V.rects(m).forEach(([a, b, c, e], i) => { const [h, , , n] = m.sh[i], [al, lt] = fades[i] || [1, 1], src = `assets/topv/sh_${h ? 'h' : 'v'}${n}.webp`, p = pic(src), k = shade(src, 0.66), H = h ? SHH : SHV; if (p && k) list.push([e - (h ? 0 : 6), () => { g.save(); g.globalAlpha = al; g.drawImage(p, a - 2, e - H, c - a + 4, H); if (lt < 0.99) { g.globalAlpha = al * (1 - lt); g.drawImage(k, a - 2, e - H, c - a + 4, H); } g.restore(); }]); });
    ripple(); for (const [x, y, q] of rip) { g.strokeStyle = `rgba(150,205,190,${0.55 * (1 - q / 1.3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 14 + q * 75, (14 + q * 75) * 0.42, 0, 0, 7); g.stroke(); }
    m.spots.forEach((s) => { if (s.kind !== 'trap' || dead(s) || !s.told) return; g.save(); g.globalAlpha = 0.35 + 0.25 * Math.sin(t * 5); g.strokeStyle = '#ff8a5a'; g.lineWidth = 3; g.beginPath(); g.ellipse(s.at[0], s.at[1], 70, 34, 0, 0, 7); g.stroke(); g.restore(); });
    if (goal && path.length) { g.strokeStyle = 'rgba(255,214,140,.55)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(goal[0], goal[1], 15 + Math.sin(t * 6) * 2, 7, 0, 0, 7); g.stroke(); }
    { const c = m.cart && !trip ? (m.cart === 1 ? f.rail.at : f.rail.stop) : trip && [trip.x, trip.y], who = trip ? folk.filter((w) => look(w.id).sit) : []; if (c) list.push([c[1] + 22, () => wagon(c[0], c[1], trip ? trip.dir : Math.sign(f.rail.out ? f.rail.out[0] - f.rail.at[0] : f.rail.stop[0] - f.rail.from[0]), who)]); }
    // 큰 물건은 비스듬하다: 물건 밑선보다 위에 선 사람만 뒤에 있는 것으로 치고, 가려진 사람도 비쳐 보인다
    const big = room().bud === 2 ? f.bigb : f.big, hid = (p, [a, b]) => { if (p[0] < a[0] - 34 || p[0] > b[0] + 34) return false; const k = Math.max(0, Math.min(1, (p[0] - a[0]) / (b[0] - a[0]))); return p[1] < a[1] + (b[1] - a[1]) * k; }, men = folk.filter((w) => !trip || !look(w.id).sit).map((w) => { const p = look(w.id).p || pos; return [p[1] + (trip ? 200 : 0), () => person(w), 0, trip ? null : p]; }), go = (q) => q.sort((a, b) => a[0] - b[0]).forEach((l) => l[1]());
    let rest = list.concat(men); // 뒤쪽 물건부터: 그 뒤에 선 것을 먼저 그리고 물건을 덮은 다음 옅게 비친다
    for (const o of big.slice().sort((a, b) => a[0][1] - b[0][1])) { const back = rest.filter((l) => l[3] && hid(l[3], o)); if (!back.length) continue; const far = rest.filter((l) => back.includes(l) || l[0] < Math.min(o[0][1], o[1][1])); rest = rest.filter((l) => !far.includes(l)); go(far); g.save(); g.beginPath(); o[2].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.clip(); floor(); g.globalAlpha = 0.42; go(back); g.restore(); }
    go(rest); if (trip) debris();
    // 누를 수 있는 것: 빛이 닿으면 옅게 숨쉰다
    if (run.phase === 'room') things().forEach((o) => { if ((o.bad && !o.vine) || near.some((n) => n.id === o.id) || (m.sh && !sees(o.go))) return; const l = Math.hypot(o.at[0] - L[0], o.at[1] - L[1]); if (l > Z * 1.05 && (!bright(m) || blow)) return; const y = o.at[1] - (o.s && !o.s.fix ? 52 : 0); if (folk.some((w) => { const p = look(w.id).p || pos; return Math.abs(o.at[0] - p[0]) < 46 && y > p[1] - TALL && y < p[1] + 8; })) return; /* 사람 위에는 안 그린다 */ g.save(); g.globalAlpha = (0.55 + 0.3 * Math.sin(t * 3)) * (bright(m) ? 1 : Math.min(1, (Z * 1.05 - l) / 60)); g.translate(o.at[0], y); g.rotate(0.785); g.fillStyle = '#ffc65c'; g.strokeStyle = '#140c04'; g.lineWidth = 3; g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14); g.restore(); });
    const warm = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,170,80,${a})`); q.addColorStop(0.5, `rgba(255,150,70,${a * 0.53})`); q.addColorStop(1, 'rgba(255,140,50,0)'); g.globalCompositeOperation = 'overlay'; g.fillStyle = q; g.fillRect(cam[0] - VW / 2 - 20, cam[1] - VH / 2 - 20, VW + 40, VH + 40); g.globalCompositeOperation = 'source-over'; };
    warm(L[0], L[1] + 30, Z * 0.95, 0.3); const fires = m.spots.filter((s) => s.look === 'camp'); fires.forEach((s) => warm(s.at[0], s.at[1] - 30, 190, 0.4)); const H = (m.bud || m.lamp) && heart(), open = bright(m) ? (blow ? blow.r : 1500) : 0; if (open) warm(H[0], H[1] + 20, Math.min(m.lamp ? 820 : 520, open), (m.lamp ? 0.6 : 0.34) + 0.03 * Math.sin(t * 1.6)); if (open && m.lamp) { const r = Math.max(1, Math.min(230, open) + 6 * Math.sin(t * 2.3)), q = g.createRadialGradient(H[0], H[1], 0, H[0], H[1], r); q.addColorStop(0, 'rgba(255,176,84,.42)'); q.addColorStop(0.35, 'rgba(255,150,64,.16)'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(H[0] - r, H[1] - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; } strew();
    // 먹 같은 어둠
    ix.setTransform(1, 0, 0, 1, 0, 0); ix.globalCompositeOperation = 'source-over'; ix.globalAlpha = 1; ix.clearRect(0, 0, ink.width, ink.height); ix.fillStyle = '#010303'; ix.fillRect(0, 0, ink.width, ink.height); ix.setTransform(1 / Q, 0, 0, 1 / Q, (VW / 2 - cam[0]) / Q, (VH / 2 - cam[1]) / Q); ix.globalCompositeOperation = 'destination-out'; ix.globalAlpha = 0.36; ix.drawImage(memory(d.at), 0, 0, V.W, V.H); ix.globalAlpha = 1;
    const blob = (x, y, r, a) => { const z = ix.createRadialGradient(0, 0, r * 0.45, 0, 0, r); z.addColorStop(0, `rgba(0,0,0,${a})`); z.addColorStop(0.72, `rgba(0,0,0,${a * 0.75})`); z.addColorStop(1, 'rgba(0,0,0,0)'); ix.save(); ix.translate(x, y); ix.scale(1, 0.78); ix.fillStyle = z; ix.fillRect(-r, -r, r * 2, r * 2); ix.restore(); };
    blob(L[0], L[1] + 30, Z, 1); for (let i = 0; i < 11; i++) { const a = i * 0.571, w = 0.1 * Math.sin(t * 0.9 + i * 2.1); blob(L[0] + Math.cos(a) * Z * (0.72 + w), L[1] + 30 + Math.sin(a) * Z * (0.56 + w * 0.8), Z * (0.26 + 0.05 * Math.sin(i * 5)), 0.6); } fires.forEach((s) => blob(s.at[0], s.at[1] - 20, 150 + Math.sin(t * 7) * 3, 0.8)); if (flow && flow.ph === 'run') { const b = pitBox(), c = pitMid(), a = Math.min(1, flow.t * 2.5, Math.max(0, (2.5 - flow.t) * 2.5)) * 0.85, n = Math.max(1, Math.round((b[2] - b[0]) / 220)); for (let i = 0; i < n; i++) for (const y of [c[1] - 150, c[1] + 130]) blob(b[0] + ((i + 0.5) * (b[2] - b[0])) / n, y, 270, a); } // 물이 움직이는 동안은 수로가 훤히 보인다
    if (heel && f.cargo) { const l = V.lane(f), a = heel.ph === 'fuse' ? Math.min(1, heel.t * 1.6) * 0.8 : 0.9, n = Math.round((l[2] - l[0]) / 190); for (let i = 0; i <= n; i++) blob(l[0] + ((l[2] - l[0]) * i) / n, (l[1] + l[3]) / 2, 215, a); blob(cargoAt(), (l[1] + l[3]) / 2 - 40, 260, a); } // 기우는 동안은 화물이 지나갈 길이 훤히 보인다
    if (f.cargo && !heel) m.spots.forEach((x) => { const b = beat[x.r + '/' + x.c]; if (x.hurt && !dead(x) && b) { b.glim = x.walk && b.ph !== 'daze' ? Math.max(0, (b.glim || 0) - 0.02) : 0.75; if (b.glim > 0) blob(b.p[0], b.p[1] - 50, 190, b.glim); } }); // 깔린 것이 어디 누웠는지 보인다
    if (open) { blob(H[0], H[1] + 60, open * 1.05, 0.93); } else if (m.bud || m.lamp) blob(H[0], H[1] + (m.lamp ? 50 : 10), 96 + 5 * Math.sin(t * 1.3), blow ? 0.5 + blow.t * 0.5 : 0.42); // 봉오리는 어둠 속에서도 희미하게 보인다
    g.imageSmoothingEnabled = true; g.drawImage(ink, cam[0] - VW / 2, cam[1] - VH / 2, VW, VH);
    if (blow) { const glow = (x, y, r, a, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.4, `rgba(${c},${a * 0.45})`); q.addColorStop(1, `rgba(${c},0)`); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }; // 등불에서 봉오리로 날아가는 불빛
      if (blow.ph === 'feed') { for (let i = 0; i < 7; i++) { const u = Math.max(0, Math.min(1, blow.t / 0.72 - i * 0.045)), e = u * u * (3 - 2 * u), x = blow.from[0] + (H[0] - blow.from[0]) * e, y = blow.from[1] + (H[1] - blow.from[1]) * e - Math.sin(Math.PI * e) * 70; if (u > 0 && u < 1) glow(x, y, 46 - i * 5, 0.75 - i * 0.09, '255,190,90'); } const s = pic('assets/topv/wisp.webp'), u = Math.min(1, blow.t / 0.72), e = u * u * (3 - 2 * u); if (s && u < 1) g.drawImage(s, blow.from[0] + (H[0] - blow.from[0]) * e - 24, blow.from[1] + (H[1] - blow.from[1]) * e - Math.sin(Math.PI * e) * 70 - 24, 48, 48); if (blow.t > 0.6) glow(H[0], H[1], 150, (blow.t - 0.6) * 1.9, '255,200,120'); }
      else glow(H[0], H[1], 240 + blow.r * 0.25, Math.max(0, 0.85 - blow.t * 0.6), '255,214,150'); }
    const pair = (x, y, a, s, c) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 12; for (const q of [-9, 9]) { g.beginPath(); g.ellipse(x + q * s, y, 4.4 * s, 2.8 * s, 0, 0, 7); g.fill(); } g.restore(); };
    for (const e of eyes) { const x = L[0] + Math.cos(e.a) * Z * 1.12, y = L[1] + 30 + Math.sin(e.a) * Z * 0.9; if (folk.some((w) => { const p = look(w.id).p || pos; return Math.abs(x - p[0]) < 70 && y > p[1] - TALL - 40 && y < p[1] + 30; })) continue; /* 사람 위에는 안 뜬다 */ pair(x, y, Math.min(1, e.t * 2, (e.l - e.t) * 2) * 0.9 * (Math.sin(e.t * 4) > -0.96 ? 1 : 0), 1, '#ffb35a'); }
    m.spots.forEach((s) => { if (s.kind !== 'battle' || dead(s)) return; const n = noise[s.r + '/' + s.c] || 0, p = where(s); { const b = beat[s.r + '/' + s.c]; if ((s.hurt && (!s.walk || (b && b.ph === 'daze'))) || (s.walk && m.lamp === 2)) { const st = pic('assets/topv/star.webp'); if (st) for (let i = 0; i < 3; i++) { const a = t * 3.4 + i * 2.094; g.drawImage(st, p[0] + Math.cos(a) * 42 - 13, p[1] - 150 + Math.sin(a) * 12 - 13, 26, 26); } return; } if (f.march && s.walk) { const c = b && { hark: '?', go: '!', wait: '…' }[b.ph]; if (c) { g.save(); g.font = '46px "Gungsuh", "궁서", serif'; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#140604'; g.fillStyle = b.ph === 'go' ? '#ff6a3c' : '#ffc65c'; const y = p[1] - 168 + 3 * Math.sin(t * 6); g.strokeText(c, p[0], y); g.fillText(c, p[0], y); g.restore(); } } } if (s.walk && f.beat) { const b = beat[s.r + '/' + s.c], c = b && { hark: '?', go: '!', wait: '…', lure: '♪' }[b.ph]; if (Math.hypot(p[0] - L[0], (p[1] - L[1]) * 1.28) > Z * 0.95) pair(p[0], p[1] - 78, 0.8, 1, '#ff6a3c'); if (c) { g.save(); g.font = '46px "Gungsuh", "궁서", serif'; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#140604'; g.fillStyle = b.ph === 'go' ? '#ff6a3c' : b.ph === 'lure' ? '#9fd0c4' : '#ffc65c'; const y = p[1] - 168 + 3 * Math.sin(t * 6); g.strokeText(c, p[0], y); g.fillText(c, p[0], y); g.restore(); } } else if (s.walk) { if (m.sh) { const q = g.createRadialGradient(p[0], p[1] - 50, 0, p[0], p[1] - 50, 150 + 6 * Math.sin(t * 7)), a = 0.5 * (1 - 0.7 * (vis[s.r + '/' + s.c] || 0)); q.addColorStop(0, `rgba(255,120,50,${a})`); q.addColorStop(0.45, `rgba(210,80,35,${a * 0.42})`); q.addColorStop(1, 'rgba(150,50,20,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(p[0] - 170, p[1] - 220, 340, 340); g.restore(); /* 들고 다니는 불빛이 책장 너머로 번진다 */ } if (Math.hypot(p[0] - L[0], (p[1] - L[1]) * 1.28) > Z * 0.95 && sees(p)) pair(p[0], p[1] - 78, 0.8, 1, '#ff6a3c'); } else if (n > 0.25 && (sees(p) || n > 0.5)) { g.save(); g.globalAlpha = Math.min(1, (n - 0.25) * 2.6); g.font = `${34 + n * 16}px "Gungsuh", "궁서", serif`; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#140604'; g.fillStyle = n > 0.62 ? '#ff6a3c' : '#ffc65c'; const q = n > 0.62 ? '!' : '…'; g.strokeText(q, p[0], p[1] - 142); g.fillText(q, p[0], p[1] - 142); g.restore(); } /* 뒤척이다 곧 깬다 */ });
    g.setTransform(scale, 0, 0, scale, 0, 0); if (hurt > 0) { g.fillStyle = `rgba(150,20,10,${hurt * 0.35})`; g.fillRect(0, 0, VW, VH); } if (fade < 1) { g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, fade)})`; g.fillRect(0, 0, VW, VH); }
  }
  function frame(ms) { if (!on) return; if (YD.fight.on) { YD.ropeUI.sync(); if (!on) return; } /* 싸움이 화면을 덮었으면 쉰다 */ raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; for (let n = YD.delveUI.rush; n-- > 0 && on;) tick(dt); if (on) draw(ms / 1000); }

  // ---------- 열고 닫기 (rope-ui.js의 sync가 부른다) ----------
  function show(r) {
    const same = run === r && on; if (same) { if (r.phase === 'room' && Math.hypot(r.delve.pos[0] - pos[0], r.delve.pos[1] - pos[1]) > 400 && next === null && !moving && !path.length) { fade = 0; place(); } return; }
    trip = null; heel = null; quake = 0; if (run !== r) { reel = 0; seen = {}; told = {}; beat = {}; troops.clear(); orbAt = {}; if (r.stats.wins || r.delve.rooms.filter((m) => m.seen).length > 1) told.two = 1; }
    run = r; on = true; cv.hidden = false; st.classList.add('dving'); st.innerHTML = ''; fit(); busy = false; next = null; fade = 0; since = 0; shown = radius(); lit = -1; place(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    const c = YD.townUI && YD.townUI.campaign; if (c && !c.delved) { c.delved = 1; setTimeout(() => { if (on && run === r && !moving) UI.toast(YD.pad.on ? '화면을 누른 채 밀면 걷고, 끝까지 밀면 뛴다' : '가고 싶은 바닥을 누르면 걸어간다'); }, 2600); } // 처음 한 번만
  }
  function hide() { if (!on) return; YD.pad.drop(); on = false; tok++; busy = false; trip = null; quake = 0; blow = push = flow = heel = null; ebb = 0; leaves = []; moving = false; cancelAnimationFrame(raf); cv.hidden = true; cv.width = cv.height = 1; st.classList.remove('dving'); hush(); pics.clear(); dim.clear(); rings = []; near = []; orbKey = ''; } // 싸우는 동안 그림 메모리를 비운다
  YD.delveUI = { art, show, hide, rush: 1, /* 시험에서 시간을 몇 배로 돌린다 */ things: () => things(), folk: () => crew().map((w) => look(w.id).p || pos), get walking() { return on && moving; }, get fast() { return on && moving && fast; }, get hush() { return on && moving ? (pace < 0.7 ? 0.5 : 1) * (quiet() ? { rug: 0.45, creak: 1.1, '': 1 }[V.tread(run, pos)] : 1) : 1; }, seated(uid) { const h = run.party.find((x) => x.uid === uid); if (h) tell(h, SAY.seated[h.key] || SAY.seated['']); }, get state() { return { on, pace, fast, ebb, blow: blow && blow.ph, push: !!push, flow: flow && flow.ph, heel: heel && heel.ph, tilt: run && run.delve.tilt, guards: on && form().march && room().spots.filter((s) => s.walk).map((s) => { const b = beat[s.r + '/' + s.c]; return b && [b.ph, b.p.map(Math.round).join(), s.hurt || 0]; }), trip: trip && trip.ph, pos, room: run && run.delve.at, k: on && room().k, fade, moving, busy, near: near.map((t) => t.id), noise, ears: on && ears().map((s) => { const b = beat[s.r + '/' + s.c]; return b && [b.ph, b.p.map(Math.round).join()]; }), path: path.length, phase: run && run.phase }; }, screen: (x, y) => { const a = cv.getBoundingClientRect(); return [a.left + ((x - cam[0] + VW / 2) / VW) * a.width, a.top + ((y - cam[1] + VH / 2) / VH) * a.height]; } };
})(window);
