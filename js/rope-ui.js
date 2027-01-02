// 밧줄로 내려가는 던전의 화면: 잘라 낸 굴(곧 지도)과 캄캄한 방. 규칙은 rope.js에 맡긴다.
// 1280×720 무대 하나를 화면 높이에 맞춰 줄이고, 남는 옆은 어둠으로 채운다.
(function (root) {
  const YD = root.YD, D = YD.data, P = YD.rope, R = YD.run, UI = YD.ui, S = YD.sound, E = YD.explore, { josa } = YD.util;
  const box = document.createElement('section'); box.id = 'rope'; box.hidden = true; box.setAttribute('aria-label', '던전');
  box.innerHTML = '<div id="rp"></div><div id="rpfade"></div>'; document.body.insertBefore(box, document.getElementById('town'));
  const st = box.firstChild, veil = box.lastChild, $ = (s) => st.querySelector(s), all = (s) => [...st.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let X = 0, key = '', busy = false, tok = 0, scene = null, far = false, ask = false, seenRun = null;
  const ms = (n) => n / UI.speed, w = (n) => new Promise((r) => setTimeout(r, ms(n)));
  function fit() { const W = box.clientWidth, H = box.clientHeight; if (!W) return; const k = Math.min(W / 1280, H / 720); X = Math.max(0, (W / k - 1280) / 2); st.style.transform = `translate(${(W - 1280 * k) / 2}px, ${(H - 720 * k) / 2}px) scale(${k})`; st.style.setProperty('--x', X + 'px'); const c = $('canvas'); if (c) size(c); }
  new ResizeObserver(fit).observe(box);
  const el = (h, p) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; (p || st).append(e); return e; };
  const RUN = () => UI.run, hole = (run) => { const a = P.PLACES[run.expedition].art; return `assets/scene/rp_shaft${a ? '_' + a : ''}.jpg`; };
  const EVEN = [[190, 420, 200, 330, 585, 230], [480, 410, 200, 620, 585, 215], [790, 410, 200, 660, 585, 215], [1090, 420, 200, 960, 600, 230]]; // 네 물건이 고르게 선 방

  // ---------- 자리마다의 좌표: 물건 x y 반지름, 다가간 사람 x y, 이름표 y ----------
  const AT = {
    room: [[187, 400, 190, 330, 585, 252], [455, 340, 200, 545, 585, 170], [783, 370, 200, 672, 585, 172], [1090, 380, 215, 905, 585, 190]],
    roomb: [[187, 405, 185, 330, 585, 262], [485, 380, 205, 620, 585, 205], [765, 365, 195, 850, 590, 205], [1100, 385, 205, 985, 650, 225]],
    roomc: [[195, 425, 190, 318, 590, 295], [495, 385, 210, 640, 585, 205], [795, 400, 190, 880, 590, 225], [1085, 430, 200, 985, 650, 290]],
    salta: [[190, 455, 190, 345, 585, 325], [492, 425, 200, 640, 585, 275], [787, 450, 190, 930, 585, 323], [1085, 378, 205, 950, 585, 178]],
    saltb: [[177, 385, 200, 330, 585, 195], [485, 400, 200, 640, 585, 228], [775, 365, 205, 920, 585, 178], [1075, 440, 200, 910, 585, 305]],
    saltc: [[190, 460, 190, 335, 590, 336], [503, 472, 185, 650, 590, 360], [788, 455, 190, 935, 590, 325], [1090, 448, 195, 950, 590, 315]],
    archivea: [[200, 397, 215, 350, 612, 178], [483, 475, 190, 630, 612, 335], [813, 460, 200, 965, 612, 308], [1105, 450, 200, 965, 612, 293]],
    archiveb: [[187, 382, 205, 345, 585, 206], [492, 362, 205, 640, 585, 178], [790, 355, 210, 945, 585, 178], [1102, 395, 200, 950, 585, 228]],
    archivec: [[186, 385, 195, 335, 580, 228], [478, 400, 190, 625, 580, 253], [784, 365, 205, 930, 580, 183], [1097, 390, 195, 950, 580, 233]],
    gardena: [[195, 380, 205, 350, 590, 178], [478, 445, 190, 630, 590, 309], [770, 425, 205, 930, 590, 273], [1095, 445, 195, 935, 590, 313]],
    gardenb: [[195, 425, 200, 340, 590, 276], [490, 475, 185, 640, 590, 381], [783, 385, 205, 935, 590, 191], [1085, 475, 190, 950, 590, 367]],
    gardenc: [[195, 375, 200, 345, 570, 218], [453, 365, 200, 610, 570, 200], [805, 345, 215, 950, 570, 178], [1095, 390, 200, 940, 570, 245]],
    pumpa: [[182, 440, 195, 330, 608, 280], [490, 412, 205, 640, 608, 221], [792, 490, 185, 935, 608, 371], [1100, 405, 210, 955, 608, 206]],
    pumpb: [[192, 455, 190, 345, 588, 340], [482, 382, 205, 630, 588, 192], [783, 400, 205, 945, 588, 235], [1090, 380, 205, 945, 588, 188]],
    pumpc: [[190, 418, 190, 335, 575, 298], [493, 435, 185, 640, 575, 327], [796, 370, 215, 930, 575, 178], [1087, 418, 190, 940, 575, 301]],
    chapela: [[222, 462, 200, 365, 612, 311], [480, 508, 185, 635, 612, 406], [791, 475, 195, 940, 612, 337], [1080, 470, 195, 940, 612, 331]],
    chapelb: [[177, 400, 215, 330, 588, 178], [467, 415, 200, 630, 588, 255], [811, 428, 200, 955, 588, 281], [1095, 437, 190, 950, 588, 300]],
    chapelc: [[167, 447, 195, 335, 590, 307], [483, 465, 190, 630, 590, 343], [804, 355, 215, 950, 590, 178], [1100, 515, 180, 950, 590, 440]],
    deepa: [[170, 413, 195, 330, 590, 247], [468, 462, 195, 625, 590, 340], [778, 437, 195, 930, 590, 294], [1098, 395, 205, 945, 590, 213]],
    deepb: [[200, 380, 215, 350, 585, 178], [482, 395, 205, 640, 585, 225], [775, 360, 205, 920, 585, 178], [1078, 372, 205, 925, 585, 178]],
    deepc: [[187, 405, 210, 345, 600, 215], [463, 503, 185, 630, 600, 409], [793, 458, 195, 935, 600, 324], [1100, 485, 185, 950, 600, 375]],
    shipa: [[185, 433, 195, 330, 585, 276], [473, 455, 190, 622, 585, 308], [771, 440, 200, 628, 585, 284], [1086, 462, 195, 940, 590, 330]],
    shipb: [[183, 400, 200, 322, 585, 190], [483, 404, 205, 640, 585, 192], [775, 425, 195, 920, 590, 230], [1094, 500, 175, 962, 600, 402]],
    shipc: [[209, 426, 200, 352, 585, 263], [491, 426, 195, 632, 585, 259], [764, 462, 185, 905, 590, 330], [1073, 433, 195, 930, 590, 280]],
  };
  const FLOOR = [0, 522, 918, 1305, 1590], CAM = [0, 0, 395, 770, 1175], RY = [0, 186, 590, 984], H = 196, PROP = [770, 6]; // 굴 그림에서의 바닥, 화면이 비추는 곳, 방의 윗변
  // 어둠이 얼마나 다가왔나. 숫자 대신 이 말과 눈빛, 소리로 안다
  const MOOD = ['조용하다', '뭔가 뒤척인다', '눈을 떴다', '다가온다', '바로 옆이다'];

  // ---------- 동료의 말 ----------
  const SAY = {
    top: { priest: '밧줄이 짧네요… 더 내려가려면 방에서 찾아야겠어요.', lamp: '밧줄이 한 층만큼밖에 없어요… 방에 더 있겠죠?', sew: '밧줄이 한 층 내려갈 만큼밖에 없어요. 방부터 뒤져 봐요.', knight: '밧줄은 한 층 내려갈 만큼뿐이군. 더 가려면 방을 뒤져야 해.', '': '밧줄이 한 층만큼뿐이야. 더 가려면 방에서 찾아야 해.' },
    dark: { gate: '너무 캄캄한데… 다들 내 뒤에 붙어.', hook: '하나도 안 보여. 발밑 조심해!', lamp: '저… 불을 어디부터 비출까요?', sew: '함부로 더듬지 마요. 뭐가 있을지 모르잖아요.', tuner: '쉿… 안쪽에서 숨소리가 나.', knight: '불부터 비춰 봐. 함부로 움직이지 말고.', rogue: '하나도 안 보이잖아… 뭐부터 볼까?', brawler: '뭐야, 왜 이렇게 캄캄해?', priest: '다들 떨어지지 마세요…', archer: '저, 저기 방금 뭐 움직이지 않았어…?', h_mask: '여긴 얼굴이 하나도 안 보이네.', h_hound: '보리가 안 들어가려고 해… 왜 그러지?', musa: '…뭔가 있어. 발소리 죽여.', '': '아무것도 안 보여….' },
    rope: { priest: '밧줄이에요! 한 층은 더 갈 수 있겠어요.', lamp: '밧줄이에요…! 다행이다.', sew: '밧줄 찾았어요. 아직 튼튼해요.', rogue: '밧줄 찾았다~ 이걸로 한 층 더!', '': '밧줄이다! 이걸로 한 층은 더 가겠어.' },
    goods: { priest: '이건… 가져가도 되겠죠?', lamp: '여기 뭐가 있어요…!', sew: '아직 쓸 만하네요. 챙길게요.', rogue: '이런 건 내가 잘 찾지~', brawler: '오, 뭐 있다!', knight: '챙겨 두지.', archer: '여, 여기 있던 건 누구 거였을까…?', '': '쓸 만한 게 있어.' },
    event: { priest: '잠깐만요, 이것 좀 보세요.', lamp: '이거… 뭘까요?', sew: '이건 좀 살펴봐야겠는데요.', '': '이것 좀 봐. 이게 뭐지…?' },
    foe: { priest: '쉿… 자고 있어요.', lamp: '자, 자고 있어요… 조용히….', sew: '쉿. 깨우지 마요.', brawler: '자고 있네. …지금 칠까?', knight: '자고 있군. 먼저 치려면 지금이야.', '': '쉿. …자고 있어.' },
    n2: { priest: '방금… 눈이 마주쳤어요.', lamp: '저기, 저기 눈이요…!', sew: '우리 말고 누가 보고 있어요.', archer: '봐, 봤지? 방금 눈 봤지?!', tuner: '숨소리가 하나 늘었어.', h_hound: '보리가 으르렁거려….', '': '…방금 눈 떴어. 봤어?' },
    n3: { priest: '가까워지고 있어요… 어떡하죠?', lamp: '불이 자꾸 작아져요…!', sew: '이쯤에서 나가는 게 낫지 않아요?', brawler: '올 거면 빨리 오라고…!', knight: '다들 등을 맞대. 온다.', '': '가까워. 한 번 더 비추면 덤빌 거야….' },
    n4: { priest: '바, 바로 옆이에요….', lamp: '움직이지 마요… 옆에 있어요….', sew: '…숨이 제 목에 닿아요.', archer: '…내 옆에 있는 거 너 맞지? 그렇지?', knight: '움직이지 마. …바로 곁이야.', '': '…움직이지 마. 바로 옆이야.' },
    luck: { priest: '…지나갔어요. 지나간 거 맞죠?', lamp: '하아… 안 왔어요….', '': '…안 덤비네. 심장 떨어질 뻔했다.' },
    short: { priest: '밧줄이 모자라요. 방을 더 찾아봐요.', lamp: '밧줄이 모자라요… 방을 더 볼까요?', sew: '밧줄이 모자라요. 방부터 더 봐요.', '': '밧줄이 모자라. 방을 더 뒤져 봐야겠어.' },
    gate: { priest: '길을 막고 있어요… 비켜 갈 틈이 없네요.', lamp: '저, 저길 지나가야 해요…?', sew: '비켜 줄 생각은 없어 보이네요.', brawler: '드디어 제대로 된 상대네!', '': '…길을 막고 있네. 비켜 갈 틈도 없어 보여.' },
  };
  // 던전마다의 규칙을 내려가기 전에 한 사람이 말해 준다
  const TELL = {
    salt: '아래에서 코 고는 소리가 나. …깨우지 말고 내려가 보자.', archive: '찢긴 기록이 책장 사이에 흩어져 있대. 아래 있는 놈의 약점이 적혀 있을지도 몰라.', garden: '저 꽃, 불을 먹고 큰다던데. 조금 나눠 주면 이 층이 환해질 거야.',
    pump: '기계가 아직도 도네. …물이 차오르고 있어.', chapel: '층마다 빈 의자가 하나씩 있어. 누가 앉아 주길 기다리나 봐.', ship: '배가 기울어 있어. 한쪽 방에 들어가면 맞은편은 닫힐 거야.', deep: '잠든 것들이 불씨를 물고 있어. 빼앗으면 저 아래 놈도 약해질 거야.',
  };
  for (const k in TELL) SAY['duty_' + k] = { '': TELL[k] };
  let hush = 0;
  // 지금 낀 무기를 든 모습. 겉옷을 바꿔 입었거나 무기 그림이 없으면 원래 그림
  function figure(h) {
    const R = window.RIG, w = h.gear && h.gear.w, b = w ? w.b : { musa: 'w_musa', knight: 'w_great', rogue: 'w_twin', archer: 'w_long', priest: 'w_bell' }[h.key] || (R && R.first(h.key));
    return R && b && R.can(h.key, b) && !YD.lab.skinOf(RUN(), h) ? R.rig(b, 'idle', w ? w.r : 0, h.key).replace('class="pic"', 'class="rp-pic idle"').replace(' filter="url(#ol)"', '') : YD.art.portrait(h);
  }
  // 장면은 그대로인데 장비만 바꿨으면 그 사람 그림만 갈아 끼운다
  function dress(run) { all('span[data-h]').forEach((e) => { const h = run.party.find((x) => x.uid === e.dataset.h), t = h && figure(h); if (t && e.look !== t) { if (e.look !== undefined || e.innerHTML !== t) e.innerHTML = t; e.look = t; } }); }
  function say(k, h) {
    const run = RUN(), t = SAY[k]; h = h || run.party[Math.floor(Math.random() * run.party.length)]; if (!h || !t) return;
    const old = $('#rptalk'); if (old) old.remove();
    const e = el(`<div id="rptalk"><span>${YD.art.head(h)}</span><p>${t[h.key] || t['']}</p></div>`); const lt = document.querySelector('.torch').getBoundingClientRect(), me = st.getBoundingClientRect(); if (lt.height) e.style.top = Math.max(84, Math.round(((lt.bottom - me.top) * 720) / me.height) + 16) + 'px'; const men = all('.rp-h'); if (men.length) { const xs = men.map((m) => { const r = m.getBoundingClientRect(); return ((r.left + r.width / 2 - me.left) * 1280) / me.width; }), x = xs.reduce((s, v) => s + v, 0) / xs.length; e.style.left = Math.max(310, Math.min(970, Math.round(x))) + 'px'; e.style.top = 'auto'; e.style.bottom = '232px'; } /* 방에서는 팻말을 가리지 않게 일행 머리 위에 띄운다 */ clearTimeout(hush); hush = setTimeout(() => e.remove(), 3600);
  }

  // ---------- 언제나 보이는 것: 밧줄, 어둠, 일행, 소모품 ----------
  // 일행의 체력과 스트레스. 스트레스가 달라졌으면 머리 위에 얼마나 달라졌는지 띄운다
  let mem = { run: null, st: {}, d: {}, at: 0 };
  function crewBar() {
    const run = RUN(), old = mem.run === run ? mem.st : {}, st = {}, now = performance.now(), age = now - mem.at, keep = mem.run === run && age < 2200 ? mem.d : {}, D1 = {}; let fresh = false; // 떠 있는 동안 다시 그려도 이어서 보인다
    run.party.forEach((h) => { const n = Math.round(h.stress), d = old[h.uid] === undefined ? 0 : n - old[h.uid]; st[h.uid] = n; if (d) { D1[h.uid] = d; fresh = true; } });
    const show = fresh ? D1 : keep, late = fresh ? 0 : age; const was = $('.rp-crew'); if (was) was.remove();
    const row = run.party.slice().reverse().map((h) => {
      const n = st[h.uid], d = show[h.uid] || 0;
      return `<span class="${h.hp < h.maxHp * 0.35 ? 'low' : ''} ${n >= 70 ? 'hot' : ''}">${YD.art.head(h)}<i class="hp"><u style="width:${(h.hp / h.maxHp) * 100}%"></u></i><i class="st ${d > 0 ? 'up' : ''}"><u style="width:${Math.min(100, n)}%"></u></i>${d ? `<b class="${d > 0 ? 'up' : 'dn'}" style="animation-delay:-${Math.round(late)}ms">${d > 0 ? '+' + d : '−' + -d}</b>` : ''}</span>`;
    }).join('');
    mem = { run, st, d: show, at: fresh ? now : mem.run === run ? mem.at : -9999 }; el(`<button type="button" class="rph rp-crew" data-rp="crew" aria-label="일행 보기">${row}</button>`);
  }
  // 규칙이 얼마나 쌓였나. 방금 달라졌으면 한 번 튄다
  let tallied = { run: null, n: 0 };
  function dutyChip(run) {
    const d = P.duty(run); if (!d || !d.max) return '';
    const n = run.duty.n, up = tallied.run === run && tallied.n !== n, bad = run.duty.k === 'salt' || run.duty.k === 'pump'; tallied = { run, n };
    return `<button type="button" data-rp="rule" class="rp-b rp-duty ${up ? 'got' : ''} ${bad && n >= d.max * 0.7 ? 'bad' : ''}" aria-label="${d.name} ${n}/${d.max}: ${d.rule}">${d.name} <em>${n}</em>/${d.max}</button>`;
  }
  // 의자에 앉을 사람 고르기
  function seat() {
    const run = RUN(), d = P.duty(run);
    UI.modal(ST.scene('sg-crew', BG(run), `${ST.head('누가 앉을까?', `앉은 사람 스트레스 +${d.sit} · 나머지 −${-d.ease}`)}${ST.row(run.party, 'data-rp="sit"')}${SHUT}`), 'full');
  }
  function hud() {
    const run = RUN(), o = run.rope, inn = o.room > 0 && !run.delve, r = P.inside(run), n = scene && scene.near !== undefined ? scene.near : o.near;
    all('.rph').forEach((e) => e.remove());
    if (!run.delve) el(`<div class="rph rp-tl"><b class="rp-b ${o.gift ? 'got' : ''}">밧줄 <em>${o.n}</em></b><span class="rp-mood m${n}">${MOOD[n]}</span>${dutyChip(run)}</div>`); if (run.delve && P.duty(run)) el(`<div class="rph rp-tl">${dutyChip(run)}</div>`); o.gift = false;
    crewBar();
    el(`<div class="rph rp-sup">${E.OLD.map((id) => `<button type="button" data-item="${id}" aria-disabled="${!!R.itemBlocked(run, id)}" title="${D.ITEMS[id].name}: ${D.ITEMS[id].desc}">${YD.art.icon(id)}<b>${run.items[id]}</b></button>`).join('')}${YD.exploreUI.bagButton(run)}${YD.itemsUI.button(run)}</div>`);
    if (inn && r && r.cells) el('<div class="rph rp-tr"><button type="button" class="rp-b" data-rp="out">방을 나간다</button></div>');
    if (!inn) el(`<div class="rph rp-tr">${run.delve ? '<button type="button" class="rp-b" data-dv="map">지도</button>' : `<button type="button" class="rp-b" data-rp="far">${far ? '가까이 보기' : '전체 보기'}</button>`}<button type="button" class="${run.goal ? 'rp-m' : 'rp-b'}" data-rp="home">${ask ? '정말 돌아갈까?' : '마을로 돌아간다'}<small>${run.goal ? '보수 받기' : '보수 포기'}</small></button></div>`);
  }
  // 일행: 한 사람을 누르고 다른 사람을 누르면 둘이 자리를 바꾼다
  const ST = YD.stageUI, SHUT = '<button type="button" class="sc-btn sc-x" data-rp="shut">닫기</button>', BG = (run) => `assets/scene/bg_${D.EXPEDITIONS[run.expedition] ? run.expedition : 'shallow'}.jpg`;
  let held = null;
  function crew() {
    const run = RUN(), n = run.party.length, mid = (a, b) => (n - 1) / 2 - (a + b) / 2; held = null;
    UI.modal(ST.scene('sg-crew', BG(run), `${ST.head('일행')}${ST.row(run.party, 'data-rp="man"', () => '<span class="sg-sw">⇄ 교체</span>')}<b class="sg-zone" style="--i:${mid(0, Math.min(1, n - 1))}">전열</b>${n > 2 ? `<b class="sg-zone" style="--i:${mid(2, n - 1)}">후열</b>` : ''}${SHUT}`), 'full');
  }
  function man(v) {
    const run = RUN(), l = run.party, at = (u) => l.findIndex((h) => h.uid === u), a = at(held), b = at(v), els = [...document.querySelectorAll('#modal .sg-man')]; S.play('click');
    if (a < 0 || a === b) held = a === b ? null : v;
    else { held = null; if (!R.free(run)) return; [l[a], l[b]] = [l[b], l[a]]; UI.keep(); S.play('move'); crewBar(); }
    els.forEach((e) => { const i = at(e.dataset.v); e.classList.toggle('on', e.dataset.v === held); e.style.setProperty('--i', (l.length - 1) / 2 - i); e.querySelector('.sg-n i').textContent = i + 1; });
  }

  // ---------- 굴 ----------
  const pics = (keys, n) => (keys || []).filter((k) => D.FOES[k]).slice(0, n || 3);
  const troop = (id, run) => pics(run ? YD.lab.troop(run, D.ENCOUNTERS[id]) : (D.ENCOUNTERS[id] || {}).foes);
  const foeSrc = (k) => `assets/foes/${k}.webp`;
  function clue(run, i) {
    const r = run.map.rooms[i], p = P.place(run, i), o = run.rope;
    if (r.shut) return '<b class="dim">닫힌 방</b>';
    if (r.done) return '<b class="dim">다녀온 방</b>';
    if (r.x > o.deep + 1) return '';
    if (r.cells && run.thief && !run.thief.got && r.cells.some((c) => c.thief && !c.done)) return '<b class="r">유품을 가진 괴물</b><small>이 어둠 속에 있다</small>';
    if (r.cells && r.seen) return `<b>덜 뒤진 방</b><small>남은 곳 ${P.left(r)}군데</small>`;
    if (r.scouted && r.cells && !r.seen) return `<b class="g">밝아진 방</b><small>안이 훤히 보인다</small>`;
    const what = { dark: ['깜깜하다', p.hint], event: ['<span class="g">새는 불빛</span>', p.hint], rest: ['<span class="g">따뜻한 불빛</span>', p.hint], battle: ['<span class="r">숨소리</span>', p.hint], elite: ['<span class="r">큰 숨소리</span>', '강적이 있다'] }[r.kind] || ['깜깜하다', ''];
    if (r.id === 'g_fore') return '<b class="g">먼저 온 용병단</b><small>쉬어 간 자리가 보인다</small>';
    if (r.id === 'g_pile') return '<b class="g">두고 온 유품</b><small>여기 있다</small>';
    if (r.thief && run.thief && !run.thief.got) return '<b class="r">유품을 가진 괴물</b><small>여기 숨어 있다</small>';
    return `<b>${what[0]}</b><small>${what[1]}</small>`;
  }
  function shaft() {
    const run = RUN(), o = run.rope, end = P.bottom(run), last = run.map.rooms.length - 1; scene = { shaft: true }; st.classList.add('inshaft');
    st.innerHTML = '';
    const rooms = run.map.rooms.map((r, i) => i).filter((i) => i > 0 && i < last);
    const side = (i) => P.place(run, i).side;
    const wd = el(`<div id="rpworld"><img class="bg side" src="${hole(run)}" alt=""><img class="bg side r" src="${hole(run)}" alt=""><img class="bg" src="${hole(run)}" alt=""><i class="rp-edge"></i><i class="rp-edge r"></i>
      <svg width="0" height="0"><filter id="rpink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="4" seed="7"/><feDisplacementMap in="SourceGraphic" scale="44"/></filter></svg></div>`);
    rooms.forEach((i) => {
      const r = run.map.rooms[i], x = side(i) ? 742 : 48, y = RY[r.x], eyes = !r.seen && !r.scouted && (r.cells || YD.run.fights(r.kind)) ? 1 + o.near : 0;
      el(`<svg class="ink ${r.seen ? 'off' : ''}" style="left:${x - 20}px;top:${y - 20}px" width="530" height="380" viewBox="-20 -20 530 380"><g filter="url(#rpink)"><rect x="18" y="14" width="452" height="312" rx="80" fill="#07090a"/><circle cx="${side(i) ? 20 : 458}" cy="290" r="20" fill="#07090a"/><circle cx="70" cy="30" r="22" fill="#07090a"/></g></svg>`, wd);
      for (let n = 0; n < eyes; n++) el(`<i class="rp-eye" style="left:${x + 70 + ((n * 137 + i * 61) % 330)}px;top:${y + 62 + ((n * 83 + i * 29) % 200)}px;animation-delay:${-((n * 1.7 + i) % 4)}s"></i>`, wd);
    });
    el(`<div class="rp-deep" style="top:${FLOOR[Math.min(4, o.deep)] + 30}px"></div>`, wd);
    const boss = troop(run.map.rooms[last].id, run), tall = (k) => (D.FOES[k].boss || D.FOES[k].size ? 300 : 240), won = run.map.rooms[last].done;
    if (!won) boss.forEach((k, n) => el(`<img class="rp-f gate ${o.deep >= end ? '' : 'unseen'}" src="${foeSrc(k)}" alt="" style="height:${tall(k)}px;left:${740 + n * 135}px;top:${1740 - tall(k) - (n % 2) * 14}px">`, wd));
    rooms.forEach((i) => {
      const r = run.map.rooms[i], now = r.x === o.at && !r.done, t = clue(run, i);
      if (!t) return;
      el(`<button type="button" class="rp-room ${now ? 'now' : ''}" ${now ? `data-rp="go" data-v="${i}"` : 'disabled'} style="left:${side(i) ? 742 : 38}px;top:${RY[r.x]}px"><span class="rp-s">${t}</span>${now ? `<span class="rp-m">${r.seen ? '다시 들어간다' : '들어간다'}</span>` : ''}</button>`, wd);
    });
    const d = P.duty(run); if (d && d.act) for (let f = 1; f < end; f++) if (f <= o.deep) el(`<img class="rp-f rp-prop" src="assets/scene/rp_${d.light ? 'flower' + (run.duty.used.includes(f) ? 1 : 0) : 'chair'}.webp" alt="" style="height:${d.light ? 150 : 140}px;left:${PROP[0]}px;top:${FLOOR[f] - (d.light ? 150 : 140) + PROP[1]}px">`, wd);
    if (d && run.duty.k === 'pump') el(`<div class="rp-water" style="height:${Math.round((run.duty.n / d.max) * 620) + 40}px"></div>`, wd);
    el(`<div id="rplift" style="top:${FLOOR[o.at] - 194}px"><i class="line"></i><img src="assets/scene/rp_lift.webp" alt="">${run.party.slice().reverse().map((h, i) => `<span data-h="${h.uid}" style="left:${8 + i * 42}px">${figure(h)}</span>`).join('')}</div>`, wd);
    hud(); foot(); cam(true);
  }
  function cam(now) { const e = $('#rpworld'); if (!e) return; if (now) e.style.transition = 'none'; e.style.transform = far ? 'translate(420px,64px) scale(.34)' : `translate(0,${-CAM[RUN().rope.at]}px)`; st.classList.toggle('farview', far); if (now) { e.offsetWidth; e.style.transition = ''; } }
  function foot() {
    const run = RUN(), o = run.rope, end = P.bottom(run), n = o.at + 1, old = n <= o.deep, no = P.moveBlocked(run, n), last = run.map.rooms.length - 1, b = [];
    all('.rp-foot').forEach((e) => e.remove());
    if (o.at > 1) b.push(`<button type="button" class="rp-b" data-rp="move" data-v="${o.at - 1}">▲ 한 층 위로</button>`);
    { const d = P.duty(run), no = P.actBlocked(run); if (no !== null) b.push(`<button type="button" class="rp-b ${no ? 'dis' : ''}" data-rp="act">${d.act}<small>${no || (d.light ? `등불 −${d.light}` : '한 명 고르기')}</small></button>`); }
    if (o.at < end) b.push(`<button type="button" class="rp-m ${no ? 'dis' : ''}" data-rp="move" data-v="${n}">▼ ${n < end ? '한 층' : P.PLACES[run.expedition].art ? '맨 아래로' : '길목으로'} 내려간다<small>${old ? '다녀온 층' : no || '밧줄 −1'}</small></button>`);
    else if (!run.map.rooms[last].done) b.push(`<button type="button" class="rp-m" data-rp="go" data-v="${last}">맞서 싸운다</button>`);
    el(`<div class="rp-foot">${b.join('')}</div>`);
  }
  async function move(to) {
    const run = RUN(), o = run.rope, fresh = to > o.deep;
    if (P.moveBlocked(run, to)) { S.play('deny'); say('short'); return; }
    if (!P.move(run, to)) return;
    const my = ++tok; busy = true; far = ask = false; UI.keep(); S.play('move'); all('.rp-foot,.rp-tr,.rp-room').forEach((e) => { e.style.visibility = 'hidden'; });
    $('#rplift').style.transitionDuration = $('#rpworld').style.transitionDuration = ms(1200) + 'ms';
    $('#rplift').style.top = FLOOR[to] - 194 + 'px'; cam();
    if (to === P.bottom(run)) all('.gate').forEach((e) => e.classList.remove('unseen'));
    await w(1250); if (my !== tok) return; busy = false; key = ''; sync();
    if (fresh && to === P.bottom(run)) { S.play('cue'); say('gate'); }
  }

  // ---------- 불이 켜져 있던 방: 사건 창이 이 위에 뜬다 ----------
  function lit(r, i) {
    st.classList.remove('inshaft');
    const run = RUN(), bg = P.place(run, i).bg, ev = D.EVENTS[r.id], src = r.kind === 'rest' ? 'camp' : bg ? 'rp_' + bg : P.PLACES[run.expedition].art ? 'bg_' + run.expedition : 'bg_shallow'; scene = { lit: true };
    st.innerHTML = `<img class="bg side" src="assets/scene/${src}.jpg" alt=""><img class="bg side r" src="assets/scene/${src}.jpg" alt=""><img class="bg" src="assets/scene/${src}.jpg" alt="">${ev && ev.prop && r.kind !== 'rest' ? `<img class="rp-f" src="assets/scene/prop_${ev.prop}.webp" alt="" style="height:300px;left:640px;top:360px">` : ''}`;
    run.party.slice().reverse().forEach((h, j) => stand(el(`<span class="rp-h" data-h="${h.uid}">${figure(h)}</span>`), 130 + j * 100, 680));
    hud(); all('.rp-tr').forEach((e) => e.remove());
  }
  const stand = (e, x, y) => { e.style.left = x - H / 2 + 'px'; e.style.top = y - H * 0.985 + 'px'; };

  // ---------- 캄캄한 방 ----------
  const CX = 640, CY = 612; // 일행이 모여 선 자리
  const home = (j) => [500 + j * 92, 700];
  function dark(r, i) {
    st.classList.remove('inshaft');
    const run = RUN(), o = run.rope, bg = P.place(run, i).bg, at = AT[bg] || EVEN, me = scene = { dark: true, r, i, at, near: o.near, show: o.near, gut: 1, want: 1, L: [], eyes: [], sil: [], beat: 0, pulse: 0, walk: null };
    st.innerHTML = `<img class="bg" src="assets/scene/rp_${bg}.jpg" alt="">`;
    const s = r.cells.findIndex((c) => c.kind === 'battle' && !c.roam);
    if (!r.cells[s].done) { const l = troop(r.cells[s].id, run), [x] = at[s]; l.forEach((k, n) => el(`<img class="rp-f sleep" src="${foeSrc(k)}" alt="" style="height:${n ? 172 : 200}px;left:${Math.max(10, Math.min(1080, x - 100 + (n - (l.length - 1) / 2) * 96))}px;top:${n ? 404 : 384}px">`)); }
    all('.sleep').forEach((e) => { e.style.visibility = r.cells[s].lit ? '' : 'hidden'; });
    run.party.slice().reverse().forEach((h, j) => { const e = el(`<span class="rp-h" data-h="${h.uid}">${figure(h)}</span>`); e.home = home(j); e.at = e.home.slice(); stand(e, ...e.at); });
    size(el('<canvas aria-hidden="true"></canvas>'));
    me.L.push({ x: CX, y: CY, r: 60, t: () => (118 + run.light * 1.55) * (1 - me.show * 0.055), a: 0.95, main: true });
    r.cells.forEach((c, k) => { if (c.roam) return; if (c.lit) { me.L.push({ x: at[k][0], y: at[k][1], r: at[k][2] + 40, t: () => (at[k][2] + 48) * (1 - me.show * 0.05), a: 1 }); label(k, true); } else el(`<button type="button" class="rp-spot ${c.known && c.kind === 'battle' ? 'breath' : ''}" data-rp="shine" data-v="${k}" style="left:${at[k][0]}px;top:${at[k][1]}px">${c.known ? nameOf(run, k) : P.place(run, i).cells[k][1]}<small>비춘다</small></button>`); });
    // 눈빛: 먼 자리에서 시작해 일행 곁으로 다가온다
    [[90, 250], [1190, 265], [330, 205], [960, 175], [640, 215], [60, 520], [1225, 540], [250, 560], [1040, 590]].forEach(([x, y], n) => { const a = Math.atan2(y - CY, x - CX), d = 300 + (n % 3) * 34; me.eyes.push({ fx: x, fy: y, nx: CX + Math.cos(a) * d * 1.18, ny: Math.max(330, CY + Math.sin(a) * d * 0.72), x, y, s: 0.55, o: 0, b: n * 1.3 }); });
    const shades = troop(r.cells[s].id, run).concat(troop('drip')); // 가까이 온 것의 윤곽
    [-1, 1].forEach((d, n) => { const im = new Image(), o2 = { d, x: CX + d * 900, o: 0, pic: null }; im.onload = () => { o2.pic = shade(im); }; im.src = foeSrc(shades[n % shades.length]); me.sil.push(o2); });
    hud(); requestAnimationFrame(() => draw(me));
  }
  const nameOf = (run, k) => { const c = P.inside(run).cells[k]; return c.kind === 'rope' ? '밧줄' : c.kind === 'goods' ? P.GOODS[c.id].name : c.kind === 'battle' ? (c.thief ? '유품을 가진 괴물' : '잠든 무리') : c.kind === 'trap' ? '함정' : D.EVENTS[c.id].title; };
  // 얼마나 깊이 자나: 어둠이 다가올수록 잠이 얕아져, 먼저 치러 가다 들키기 쉽다
  const DOZE = ['깊이 잠들었다', '깊이 잠들었다', '뒤척인다', '<span class="r">잠이 얕다</span>', '<span class="r">곧 깰 것 같다</span>'], doze = (run) => DOZE[run.rope.near];
  function label(k, old, notes) {
    const run = RUN(), c = scene.r.cells[k], [x, , , , , y] = scene.at[k], thing = P.place(run, scene.i).cells[k][0], X0 = Math.max(130, Math.min(1150, x)); let h = '';
    if (c.kind === 'battle') h = c.done ? `<b>${thing}</b><small>조용하다</small>` : `<b class="r">${nameOf(run, k)}</b><small class="doze">${doze(run)}</small>${c.rope ? '<small><span class="g">밧줄</span>을 깔고 있다</small>' : ''}<button type="button" class="rp-m" data-rp="touch" data-v="${k}">먼저 친다</button>`;
    else if (c.kind === 'event' || c.kind === 'trap') h = c.done ? `<b>${D.EVENTS[c.id].title}</b><small>살펴봤다</small>` : `<b class="g">${D.EVENTS[c.id].title}</b><button type="button" class="rp-m" data-rp="touch" data-v="${k}">살펴본다</button>`;
    else h = `<b>${thing}</b><small class="g">${old ? '' : (notes || []).join(' · ')}</small>${old ? '<small>살펴봤다</small>' : ''}`;
    return el(`<div class="rp-s rp-label ${c.done && old ? 'dim' : ''} ${old ? '' : 'pop'}" style="left:${X0}px;top:${y - (c.done || c.kind === 'rope' || c.kind === 'goods' ? 0 : 24)}px">${h}</div>`);
  }
  // 그림은 모두 오른쪽을 본다. 왼쪽을 볼 때는 뒤집는다
  const face = (e, x) => { const d = x - e.at[0]; if (Math.abs(d) > 6) e.classList.toggle('l', d < 0); };
  // 사람을 (x, y)까지 걸린다. 가는 쪽을 보고, 손에 든 작은 불이 함께 간다
  function walk(me, e, x, y, time, lamp) {
    const [x0, y0] = e.at, t0 = performance.now(), T = ms(time); face(e, x); const hand = e.classList.contains('l') ? -26 : 26;
    return new Promise((done) => { const f = () => { if (scene !== me) return done(); const p = Math.min(1, (performance.now() - t0) / T), q = p * p * (3 - 2 * p), nx = x0 + (x - x0) * q, ny = y0 + (y - y0) * q; e.at = [nx, ny]; stand(e, nx, ny - Math.abs(Math.sin(p * Math.PI * 4)) * 5); if (lamp) { lamp.x = nx + hand; lamp.y = ny - 96; } if (p < 1) requestAnimationFrame(f); else done(); }; f(); });
  }
  async function shine(k) {
    const run = RUN(), me = scene, c = me.r.cells[k], a = me.at[k], was = run.rope.near, res = P.shine(run, k); if (!res) return;
    const my = ++tok, gone = () => my !== tok || scene !== me; busy = true; UI.keep(); UI.refresh(); // 등불 눈금이 바로 준다. 결과는 이미 정해져 저장됐다. 아래는 보여 주는 일
    all('.rp-spot, .rp-tr, .rp-label button').forEach((e) => { e.style.visibility = 'hidden'; }); const sp = $(`.rp-spot[data-v="${k}"]`); if (sp) sp.remove();
    const e = $(`[data-h="${res.who.uid}"]`), lamp = { x: e.at[0], y: e.at[1] - 96, r: 40, t: () => 104, a: 0.85 }; me.L.push(lamp); S.play('steps');
    all('.rp-h').forEach((o) => { if (o !== e) face(o, a[0]); }); await walk(me, e, a[3], a[4], 780, lamp); if (gone()) return; face(e, a[0]); // 다 와서는 비출 물건을 본다. 남은 사람들도 그쪽을 본다
    const L = { x: a[0], y: a[1], r: 0, t: () => 92, a: 0.7 }; me.L.push(L); S.play('light'); await w(260); if (gone()) return; // 불을 대 본다. 아직 잘 보이지 않는다
    const scare = res.woke || was >= 2 || (was === 1 && Math.random() < 0.6);
    if (scare) { // 불이 꺼질 듯 줄고, 그 사이 눈빛이 한 걸음 다가온다
      me.want = 0.3; S.play(was >= 2 ? 'breath_in' : 'light_lost'); thump(); await w(300); me.near = me.show = run.rope.near; thump(); await w(was >= 3 ? 620 : 420); if (gone()) return;
      if (res.woke) { me.want = 0; crewBar(); S.play('breath_out'); await w(640); if (gone()) return; me.rush = performance.now(); S.play('ambush'); if (!still) st.classList.add('jolt'); await w(520); st.classList.remove('jolt'); if (gone()) return; busy = false; return UI.enter(); }
      me.want = 1;
    } else me.near = run.rope.near;
    if (c.kind === 'battle') all('.sleep').forEach((x) => { x.style.visibility = ''; });
    L.t = () => (a[2] + 48) * (1 - me.show * 0.05); L.a = 1; S.play(c.kind === 'battle' ? 'hide' : c.kind === 'event' ? 'event' : c.kind === 'rope' ? 'secret' : 'loot');
    await w(380); if (gone()) return;
    label(k, false, res.notes); if (res.trap) { busy = false; me.show = me.near; hud(); return UI.enter(); } lamp.t = () => 70; me.show = me.near; all('.doze').forEach((x) => { x.innerHTML = doze(run); }); if (c.kind === 'rope') run.rope.gift = true; hud();
    const n = run.rope.near, line = c.kind === 'rope' ? 'rope' : c.kind === 'battle' ? 'foe' : n > was && n >= 2 ? (scare && was >= 3 ? 'luck' : 'n' + n) : c.kind === 'event' ? 'event' : Math.random() < 0.55 ? 'goods' : ''; if (line) say(line, res.who);
    all('.rp-spot, .rp-tr, .rp-label button').forEach((x) => { x.style.visibility = ''; }); busy = false; key = keyOf(run);
    if (e.at[1] > 0) walk(me, e, ...e.home, 700, lamp).then(() => { if (!busy) all('.rp-h').forEach((o) => o.classList.remove('l')); const x = me.L.indexOf(lamp); if (x >= 0) me.L.splice(x, 1); });
    YD.exploreUI.guard();
  }

  // ---------- 어둠 ----------
  function size(c) { c.width = Math.round((1280 + 2 * X) / 2); c.height = 360; c.style.left = -X + 'px'; c.style.width = 1280 + 2 * X + 'px'; }
  function thump() { S.play('heart'); if (scene) scene.pulse = 1; setTimeout(() => S.play('heart'), ms(190)); }
  // 까만 몸에 옅은 테두리만 남긴 윤곽
  function shade(im) {
    const h = 230, k = h / im.naturalHeight, c = document.createElement('canvas'), g = c.getContext('2d'), wd = im.naturalWidth * k; c.width = wd + 8; c.height = h + 8;
    const flat = (color) => { const t = document.createElement('canvas'), q = t.getContext('2d'); t.width = c.width; t.height = c.height; q.drawImage(im, 4, 4, wd, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, t.width, t.height); return t; };
    const rim = flat('#8b9a78'), body = flat('#050708'); [[-1.5, 0], [1.5, 0], [0, -1.5]].forEach(([x, y]) => g.drawImage(rim, x, y)); g.drawImage(body, 0, 0); return c;
  }
  const EYES = [0, 1, 4, 7, 9], PACE = [0, 0, 1500, 1050, 720];
  function draw(me) {
    const c = $('canvas'); if (scene !== me || !c || box.hidden) { me.off = true; return; }
    const t = performance.now(), g = c.getContext('2d'), n = me.show, ease = still ? 1 : 0.1;
    me.gut += (me.want - me.gut) * 0.16; me.pulse *= 0.93;
    if (PACE[n] && !busy && !document.hidden && document.getElementById('modal').hidden && t - me.beat > PACE[n]) { me.beat = t; thump(); }
    g.setTransform(0.5, 0, 0, 0.5, X / 2, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(-X, 0, 1280 + 2 * X, 720);
    g.fillStyle = 'rgba(3,5,6,.982)'; g.fillRect(-X, 0, 1280 + 2 * X, 720);
    const flick = still ? 1 : 1 + Math.sin(t / 170) * 0.012 + Math.sin(t / 61) * 0.006 * (1 + n * 1.4) - (n > 2 && Math.sin(t / 900) > 0.93 ? 0.1 : 0);
    me.L.forEach((l, q) => {
      l.r += (l.t() * me.gut - l.r) * ease; const r = Math.max(1, l.r * flick * (1 - me.pulse * 0.05));
      g.globalCompositeOperation = 'destination-out'; const a = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r); a.addColorStop(0, `rgba(0,0,0,${l.a})`); a.addColorStop(0.6, `rgba(0,0,0,${l.a * 0.88})`); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(l.x - r, l.y - r, r * 2, r * 2);
      g.globalCompositeOperation = 'source-over'; const m = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r); m.addColorStop(0, 'rgba(255,170,70,.16)'); m.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = m; g.fillRect(l.x - r, l.y - r, r * 2, r * 2);
      claws(g, l, r, n, t, q, me.L);
    });
    // 윤곽: 다가온 뒤에야 불빛 가장자리에 걸린다
    me.sil.forEach((o, q) => {
      const on = n >= 4 || (n === 3 && !q), R0 = me.L[0].r, goal = CX + o.d * (on ? R0 + (n >= 4 ? 78 : 150) : 760); o.x += (goal - o.x) * 0.045; o.o += ((on ? (n >= 4 ? 1 : 0.7) : 0) - o.o) * 0.05;
      if (!o.pic || o.o < 0.02) return; g.save(); g.globalAlpha = o.o; g.translate(o.x, 706 + Math.sin(t / 700 + q * 2) * 3); if (o.d < 0) g.scale(-1, 1); const k = n >= 4 ? 1.28 : 1.1; g.drawImage(o.pic, -o.pic.width * k / 2, -o.pic.height * k, o.pic.width * k, o.pic.height * k); g.restore();
    });
    me.eyes.forEach((e, q) => {
      const on = q < EYES[n], p = n < 2 ? 0 : (n - 1) / 3; let x = e.fx + (e.nx - e.fx) * p, y = e.fy + (e.ny - e.fy) * p;
      const off = (cx, cy, far) => { const d = Math.hypot(x - cx, y - cy) || 1; if (d < far) { x = cx + ((x - cx) / d) * far; y = cy + ((y - cy) / d) * far; } }; // 불빛과 글자를 피해 물러난 자리에서 본다
      for (let z = 0; z < 3; z++) { me.L.forEach((l) => off(l.x, l.y, l.t() * 0.98 + 14)); me.r.cells.forEach((c, k) => { if (!c.lit && me.at[k]) off(me.at[k][0], me.at[k][1], 112); }); x = Math.max(40 - X, Math.min(1240 + X, x)); y = Math.max(168, Math.min(596, y)); }
      e.x += (x - e.x) * 0.06; e.y += (y - e.y) * 0.06; e.s += (0.6 + n * 0.22 + (q % 3) * 0.12 - e.s) * 0.06;
      const seen = me.gut > 0.6 && me.L.some((l) => Math.hypot(l.x - e.x, l.y - e.y) < l.r * 0.8); e.o += ((on && !seen ? 1 : 0) - e.o) * 0.12; if (e.o < 0.03) return;
      eye(g, e.x, e.y, e.s, e.o, Math.sin(t / 1000 + e.b * 2) > 0.965 ? 0.1 : 1, CX);
    });
    if (me.rush) { const p = Math.min(1, (t - me.rush) / ms(480)); g.globalAlpha = 1; eye(g, CX, 330, 2 + p * p * 11, 1, 1, CX); }
    if (n > 1) { g.fillStyle = `rgba(120,10,4,${(me.pulse * 0.05 * n).toFixed(3)})`; g.fillRect(-X, 0, 1280 + 2 * X, 720); }
    requestAnimationFrame(() => draw(me));
  }
  // 불빛 가장자리를 파고드는 먹빛 손가락. 조용할 때는 없고, 어둠이 다가올수록 길고 많다
  const FINGERS = [0, 5, 9, 14, 19];
  function claws(g, l, r, n, t, q, L) {
    if (r < 60 || !n) return; const m = FINGERS[n], deep = (0.1 + n * 0.075) * (l.main ? 0.62 : 1); g.strokeStyle = '#030506'; g.lineCap = 'round';
    for (let i = 0; i < m; i++) {
      const s = Math.sin(i * 12.9 + q * 7.1), a = ((i + 0.35 * s) / m) * Math.PI * 2 + (still ? 0 : Math.sin(t / 1400 + i) * 0.04), len = r * deep * (0.55 + 0.8 * Math.abs(Math.sin(i * 5.3 + q))) * (still ? 1 : 1 + Math.sin(t / 640 + i * 1.7) * 0.14), bend = (s > 0 ? 1 : -1) * (0.1 + 0.16 * Math.abs(s));
      const bx = l.x + Math.cos(a) * r * 0.98, by = l.y + Math.sin(a) * r * 0.98; if (L.some((o) => o !== l && Math.hypot(o.x - bx, o.y - by) < o.r * 1.02)) continue; // 두 불빛이 겹친 곳에는 어둠이 없다
      const at = (p) => { const R = r * (1.04 - 0.1 * p) - len * p, b = a + bend * p * p + Math.sin(p * 5 + i) * 0.025; return [l.x + Math.cos(b) * R, l.y + Math.sin(b) * R]; };
      let was = at(0); for (let k = 1; k <= 7; k++) { const p = k / 7, now = at(p); g.lineWidth = Math.max(1.6, (15 + r * 0.03) * Math.pow(1 - p, 1.25) + 1); g.beginPath(); g.moveTo(...was); g.lineTo(...now); g.stroke(); was = now; }
    }
  }
  function eye(g, x, y, s, o, open, to) {
    g.save(); g.globalAlpha = o; g.translate(x, y); g.shadowColor = '#cfe39a'; g.shadowBlur = 9 * s;
    [-1, 1].forEach((d) => { g.save(); g.translate(d * 15 * s, 0); g.rotate(d * -0.24); g.scale(1, open); g.fillStyle = '#e9f0bd'; g.beginPath(); g.ellipse(0, 0, 8 * s, 4.6 * s, 0, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = '#10140a'; g.beginPath(); g.ellipse(Math.max(-2.6, Math.min(2.6, (to - x) / 90)) * s, 0, 1.5 * s, 4 * s, 0, 0, 7); g.fill(); g.restore(); });
    g.restore();
  }

  // ---------- 지금 상태에 맞는 장면 ----------
  const keyOf = (run) => [run.seed, run.rope.room, run.rope.at, run.rope.deep, run.goal, run.map.rooms.map((r) => (r.done ? 2 : r.seen ? 1 : 0) + (r.cells || []).map((c) => (c.done ? 2 : c.lit ? 1 : 0)).join('')).join()].join('|');
  function hide() { if (YD.delveUI) YD.delveUI.hide(); if (box.hidden) return; tok++; busy = false; key = ''; scene = null; far = ask = false; box.hidden = true; st.innerHTML = ''; document.body.classList.remove('roping'); }
  function sync() {
    const run = RUN();
    if (!run || !run.rope || run.phase === 'end') { hide(); if (!run) seenRun = null; return; }
    if (run.phase === 'battle' || run.phase === 'reward') { if (YD.fight.on) { hide(); return; } if (!box.hidden) return; if (!run.battle || run.battle.round) return; } // 먹이 덮일 때까지 굴을 그대로 둔다
    if (busy) return;
    const first = box.hidden; if (first) { box.hidden = false; document.body.classList.add('roping'); fit(); }
    if (run.delve) { YD.delveUI.show(run); hud(); if (document.querySelector('#modal .sg-man')) crew(); return; } // 위에서 보며 걷는 던전 (delve-ui.js)
    const k = keyOf(run); if (k === key) { dress(run); hud(); if (document.querySelector('#modal .sg-man')) crew(); return; }
    key = k; const i = run.rope.room, r = i > 0 ? run.map.rooms[i] : null, fresh = seenRun !== run; seenRun = run;
    if (!first) { veil.classList.remove('go'); veil.offsetWidth; veil.classList.add('go'); }
    if (!r) { shaft(); if (fresh && !run.rope.lit && run.rope.deep === 1 && !run.map.rooms.some((x, n) => n && x.seen)) setTimeout(() => { if (RUN() === run && scene && scene.shaft && !busy && run.rope.deep === 1) say(run.duty ? 'duty_' + run.duty.k : 'top'); }, 3100); } else if (r.cells) dark(r, i); else lit(r, i);
  }
  const DO = {
    go(v) { const run = RUN(), r = run.map.rooms[v], was = r.seen; far = ask = false; if (!P.enter(run, +v)) return; if (run.duty && run.duty.slid) { UI.toast('배가 기울어 맞은편 방의 짐이 미끄러져 왔다'); run.duty.slid = null; UI.refresh(); } S.play(r.kind === 'dark' ? 'enter' : 'click'); UI.keep(); if (run.phase === 'room') { sync(); X0(run); if (!was || run.rope.near >= 2) say(run.rope.near >= 2 ? 'n' + run.rope.near : 'dark'); return; } sync(); UI.enter(); },
    move(v) { move(+v); }, shine(v) { shine(+v); },
    async touch(v) {
      const run = RUN(), me = scene, c = P.inside(run).cells[v]; if (!P.touch(run, +v)) return; S.play('click'); UI.keep(); if (c.kind !== 'battle' || run.battle.surprise === 'foe') return UI.enter();
      const my = ++tok; busy = true; all('.rp-spot, .rp-tr, .rp-label button').forEach((e) => { e.style.visibility = 'hidden'; }); all('.doze').forEach((e) => { e.innerHTML = '<b class="r">들켰다!</b>'; }); { const q = document.getElementById('rptalk'); if (q) q.remove(); } S.play('light_lost'); thump(); me.want = 0.45; if (!still) st.classList.add('jolt'); // 다가가다 들켰다: 기습 없이 싸운다
      await w(900); st.classList.remove('jolt'); if (my !== tok || scene !== me) return; busy = false; UI.enter();
    },
    out() { const run = RUN(); if (!P.out(run)) return; S.play('steps'); UI.keep(); sync(); },
    far() { far = !far; S.play('click'); cam(); hud(); },
    home() { const run = RUN(); if (!ask && !run.goal) { ask = true; S.play('click'); return hud(); } ask = false; UI.goHome(); },
    rule() { S.play('click'); UI.toast(P.duty(RUN()).rule); },
    act() {
      const run = RUN(), d = P.duty(run), no = P.actBlocked(run); if (no) { S.play('deny'); UI.toast(no); return; }
      if (d.sit) { S.play('click'); return seat(); }
      const notes = P.act(run); if (!notes) return; S.play('light'); UI.keep(); key = ''; UI.refresh(); sync(); UI.toast(notes[0]);
    },
    sit(v) { const run = RUN(), notes = run.delve ? YD.delve.sit(run, v) : P.act(run, v); UI.closeModal(); if (!notes) return; if (run.delve) { YD.delveUI.seated(v); crewBar(); } S.play('rest'); UI.keep(); key = ''; UI.refresh(); sync(); },
    crew() { S.play('click'); document.getElementById('toast').className = ''; crew(); }, man, shut() { UI.closeModal(); },
  };
  const X0 = (run) => YD.exploreUI.news(run);
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-rp]'); if (!t || t.disabled || busy || !RUN() || !RUN().rope) return; if (t.dataset.rp !== 'home' && ask) { ask = false; hud(); } DO[t.dataset.rp](t.dataset.v); });
  YD.ropeUI = { sync, crewBar, seat, calm() { if (ask) { ask = false; hud(); } }, get busy() { return busy; }, get scene() { return scene; } };
})(window);
