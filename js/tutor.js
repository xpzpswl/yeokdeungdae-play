// 첫걸음 안내: 용병단 창설 → (넷이 안 되면 부두) → 잡화점 → 대장간 → 첫 출발. 할 곳만 밝히고 다른 곳을 누르면 비프음만 낸다.
// 순서를 따로 저장하지 않는다. 지금 형편(c)을 보고 다음 할 일을 정하므로 껐다 켜도 이어진다. 규칙은 camp.js의 '첫걸음'. (모양은 style-tutor.css)
(function (root) {
  const YD = root.YD, D = YD.data, K = YD.camp, { josa } = YD.util, $ = (q) => document.querySelector(q);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const camp = () => YD.townUI.campaign;
  const WHO = { dock: ['부두 중개인', 'npc_dock'], shop: ['잡화점 주인', 'npc_shop'], smith: ['대장장이', 'npc_smith'] };
  // 말 묶음: [말하는 이, 말]. cap은 단장
  const TALK = {
    start: [['cap', '좋아. 오늘부터 우리는 「{G}」이다.'], ['cap', '저 위에 벌어진 틈이 보이나? 저기에 누군가의 무기들이 잠들어 있다는 전설이 내려오고 있다더군… 어쩌면 이 검이 거기에서 왔을지도 모르고…']],
    dock: [['dock', '처음 보는 얼굴이네. 설마 혼자서 틈에 내려가려고?'], ['cap', '「{G}」의 단장이다. 함께 내려갈 사람을 찾고 있다.'], ['dock', '여기 규칙부터 알려 줄게. 틈에는 넷이 함께 내려가. 그래야 서로 지켜 줄 수 있거든.'], ['dock', '그래서 우리는 네 명이 모일 때까지는 품삯을 받지 않아. 마침 셋이 기다리고 있어. 만나 봐.']],
    hired: [['dock', '이제 넷이네. 그 얼굴들, 오래 봤으면 좋겠어.'], ['dock', '용병이 더 필요하면 언제든 여기로 와. 넷이 찬 다음부터는 한 사람에 은화 25야. 자리가 비면 넷이 될 때까지는 또 공짜고.']],
    gate: [['cap', '날도 갈아 뒀고, 붕대도 챙겼고… 빠뜨린 건 없는 것 같군.'], ['cap', '우리의 첫 던전 탐사다. 모두가 무사히 돌아올 수 있도록 하자!']],
  };
  let page = 0, hired = '';
  const cap = (c) => c.roster[0];
  const room = () => { const r = $('#town .room'); return r ? (r.className.match(/at-(\w+)/) || [])[1] : ''; };
  // 그 집으로 가는 길: 다른 집 안이면 먼저 나온다
  const way = (id, who, text) => (room() ? { sel: '#town .fold', who, text: '마을로 돌아가자.' } : { sel: `.h-sign[data-v="${id}"]`, hit: `.h-area[data-v="${id}"], .h-sign[data-v="${id}"]`, house: id, who, text });
  function step() {
    const c = camp();
    if (!c || !c.tut || document.body.dataset.mode !== 'town' || !$('#modal').hidden) return null;
    const t = c.tut, said = (k) => t[k], talk = (k) => ({ talk: k });
    if (!c.guild) return { name: true };
    if (!said('start')) return talk('start');
    if (c.roster.length < 4) {
      if (room() !== 'board') return way('board', 'cap', '먼저 사람을 모아야 한다. 「이름 없는 부두」로 가자.');
      if (!said('dock')) return talk('dock');
      return { ...(YD.marketUI.S.at ? { sel: '.at-board .cr-foot', hit: '.at-board .cr-foot button' } : { sel: '.ms-line', hit: '.ms-line .cr-man' }), who: 'dock', text: `${hired ? `${hired} ` : ''}함께 갈 사람을 고용하자. 앞으로 ${4 - c.roster.length}명.` };
    }
    if (said('dock') && !said('hired')) return talk('hired');
    const goods = K.tutGoods(c);
    if (goods) {
      if (room() !== 'shop') return way('shop', 'cap', '이대로 빈손으로 내려가는 건 위험할 것 같군… 먼저 「난파 잡화점」에 들러서 필요한 것 좀 챙기자.');
      return goods === 'item' ? { sel: YD.marketUI.S.at ? '.at-shop [data-ms="pack"]' : '.ms-good[data-v="bandage"]', who: 'shop', text: '첫 출발이라고? 그럼 붕대는 꼭 챙겨야지. 가장 많이 다친 사람의 상처를 아물게 해 줘.' }
        : { sel: YD.marketUI.S.at ? '.at-shop [data-a="gear"]' : '.ms-gear[data-v="0"]', who: 'shop', text: '이건 오늘 떠내려온 낫이야. 녹만 벗기면 쓸 만해. 날랜 손에 딱 맞을걸.' };
    }
    const hook = K.tutHook(c);
    if (hook) {
      if (room() !== 'forge') return way('forge', 'cap', `좋은 무기를 샀으니 ${hook.name}한테 쥐여 줘야겠군. 「대장간」으로 가 보자.`);
      const row = `.fg-face[data-v="${hook.uid}"]`, F = YD.forgeUI.S;
      if (F.view === 'main' && $(`${row}.on`)) return { sel: '.fg-slot.s-w', who: 'smith', text: '무기 칸을 눌러 봐라. 네가 사 온 낫을 꺼내 주지.' };
      return F.view === 'pick' ? { sel: '.at-forge [data-t="on"]', who: 'smith', text: '쓰는 기술은 사람이 아니라 장비에서 나온다. 무기를 바꾸면 싸우는 법도 바뀌지. 장착해 봐라.' }
        : { sel: row, who: 'smith', text: `그 낫, 근접 무기군. ${josa(hook.name, '을', '를')} 골라라.` };
    }
    if (room() !== 'gate') return way('gate', 'cap', '이 정도면 준비는 된 것 같군. 이제 「봉인의 틈」으로 가 보자.');
    if (!said('gate')) return talk('gate');
    if (YD.gateUI.S.view !== 'team') return { sel: '.gt-card[data-v="shallow"]', who: 'cap', text: `우선 봉인의 틈 ${D.FLOOR.shallow}에 있는 「${D.EXPEDITIONS.shallow.name}」부터 살펴보는 게 좋을 것 같군…` };
    return { sel: '#departBtn', who: 'cap', text: '다들 준비됐지? 그럼, 내려가자!' };
  }

  // ---------- 그리기 ----------
  let box = null, now = '', st = null, lost = 0, held = '';
  function face(who) {
    const c = camp();
    if (who === 'cap') return [cap(c).name, YD.art.portrait(cap(c)), '단장'];
    return [WHO[who][0], `<img src="assets/scene/${WHO[who][1]}.webp" alt="">`, ''];
  }
  const NAMES = ['남은 불씨', '녹슨 닻', '첫 번째 장비'];
  function paint(s) {
    const c = camp();
    if (s.name) {
      const [n, pic] = face('cap');
      return `<div class="tu-say tu-name"><div class="tu-pic">${pic}</div><div class="tu-in"><b class="tu-who">${n}<small>${cap(c).role}</small></b><p>마을에는 이 검을 아는 사람이 없었다. 이 검에 대한 정보를 얻으려면 더 깊이 내려가야만 할 것 같군… 우리만으로는 역부족이니… 우린 오늘 용병단을 만든다. 이름은….</p>
        <div class="tu-form"><input id="guildName" maxlength="10" autocomplete="off" aria-label="용병단 이름 (열 글자까지)" placeholder="용병단 이름"><button type="button" class="main" data-tu="name">창설한다</button></div><div class="tu-ideas"><small>떠오르는 이름</small>${NAMES.map((x) => `<button type="button" data-tu="idea" data-v="${x}">${x}</button>`).join('')}</div><p class="tu-why" role="alert"></p></div></div>`;
    }
    const [who, text] = s.talk ? TALK[s.talk][Math.min(page, TALK[s.talk].length - 1)] : [s.who, s.text], [n, pic, tag] = face(who);
    return `${s.talk ? '' : s.house ? '<svg class="tu-hole tu-map" aria-hidden="true"><mask id="tuCut"><rect width="100%" height="100%" fill="#fff"/><polygon/><rect class="s" rx="6"/></mask><g mask="url(#tuCut)"><rect width="100%" height="100%" class="tu-dark"/><g class="tu-line"><polygon/><rect class="s" rx="6"/></g></g></svg>' : '<div class="tu-hole"></div>'}<div class="tu-say ${s.talk ? 'talk' : 'act'}" aria-live="polite"><div class="tu-pic">${pic}</div><div class="tu-in"><b class="tu-who">${n}${tag ? `<small>${tag}</small>` : ''}</b><p>${esc(text).replace('{G}', esc(K.guildOf(c)))}</p><div class="tu-foot">${s.talk ? '<button type="button" class="main" data-tu="next">다음 ▶</button>' : '<em>밝은 곳을 누르세요</em>'}</div></div></div>`;
  }
  // 화면의 자리 → 줄이고 돌린 화면 안의 자리
  function rectOf(el) {
    const r = el.getBoundingClientRect(), p = YD.phone.touch ? YD.phone.point : (x, y) => [x, y], a = p(r.left, r.top), b = p(r.right, r.bottom);
    return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) };
  }
  // 건물 모양(hill-ui.js의 PLACE.area)을 화면 자리로 옮겨 간판과 함께 밝힌다. 둘을 감싸는 네모를 돌려준다
  function house(id, r) {
    const pic = rectOf($('.hill .h-pic')), sky = rectOf($('#campaign')), top = sky.y + sky.h + 6, pts = YD.hillUI.PLACE[id].area.trim().split(/\s+/).map((p) => p.split(',').map(Number)).map(([x, y]) => [pic.x + (x / 1024) * pic.w, Math.max(top, pic.y + (y / 571) * pic.h)]); // 위쪽 줄(은화, 단추)은 밝히지 않는다
    const at = [pts.map((p) => p.map((v) => v.toFixed(1)).join()).join(' '), r.x, r.y, r.w, r.h].join('|');
    if (house.at !== at || house.box !== now) {
      house.at = at; house.box = now;
      box.querySelectorAll('.tu-map polygon').forEach((p) => p.setAttribute('points', at.split('|')[0]));
      box.querySelectorAll('.tu-map .s').forEach((q) => Object.entries({ x: r.x - 5, y: r.y - 5, width: r.w + 10, height: r.h + 10 }).forEach(([k, v]) => q.setAttribute(k, v)));
    }
    const xs = pts.map((p) => p[0]).concat(r.x, r.x + r.w), ys = pts.map((p) => p[1]).concat(r.y, r.y + r.h), x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  function place(el) {
    const r = st.house ? house(st.house, rectOf(el)) : rectOf(el), g = 7, hole = box.querySelector('.tu-hole'), say = box.querySelector('.tu-say'), W = box.offsetWidth, H = box.offsetHeight;
    const x = Math.max(2, r.x - g), y = Math.max(2, r.y - g), w = Math.min(W - 2, r.x + r.w + g) - x, h = Math.min(H - 2, r.y + r.h + g) - y, key = [x, y, w, h, W, H, say.offsetHeight].map(Math.round).join();
    if (key === held) return;
    held = key;
    if (!st.house) Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    // 말풍선은 밝은 곳을 가장 덜 가리는 자리에 놓는다
    const sw = say.offsetWidth, sh = say.offsetHeight, m = 12, mid = (W - sw) / 2, spots = [[mid, H - sh - m], [mid, m], [m, H - sh - m], [W - sw - m, H - sh - m], [m, m], [W - sw - m, m]];
    const over = ([a, b]) => Math.max(0, Math.min(a + sw, x + w) - Math.max(a, x)) * Math.max(0, Math.min(b + sh, y + h) - Math.max(b, y));
    const [a, b] = spots.reduce((best, s) => (over(s) < over(best) ? s : best));
    say.style.left = a + 'px'; say.style.top = b + 'px';
  }
  function draw() {
    const s = step();
    st = s;
    if (!s) { if (box) { box.remove(); box = null; now = ''; } return; }
    if (!box) { box = document.createElement('div'); box.id = 'tutor'; document.body.appendChild(box); now = ''; }
    const key = JSON.stringify(s) + page;
    if (key !== now) {
      now = key; held = ''; lost = 0;
      box.innerHTML = paint(s); box.className = s.sel ? 'spot' : 'full';
      const el = s.sel && $(s.sel);
      if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const b = box.querySelector('.main') || (el && (el.matches('button') ? el : el.querySelector('button')));
      if (b && !s.name) b.focus({ preventScroll: true });
    }
    if (s.sel) {
      const el = $(s.sel);
      if (el) { lost = 0; place(el); } else if (++lost > 90) box.className = 'lost'; // 밝힐 곳이 없으면 막지 않는다
    }
  }
  (function loop() { if (YD.townUI) draw(); requestAnimationFrame(loop); })();

  // ---------- 입력 ----------
  const ACT = {
    next() { const l = TALK[st.talk]; if (page < l.length - 1) page++; else { camp().tut[st.talk] = 1; page = 0; YD.townUI.touch(); } },
    idea(v) { $('#guildName').value = v; },
    name() {
      const why = K.found(camp(), $('#guildName').value);
      if (why) { $('.tu-why').textContent = why; YD.sound.play('beep'); return; }
      YD.sound.play('perk'); page = 0;
      const known = camp().tut.known; // 안내를 이미 마친 기기: 이름만 짓고 준비된 넷으로 시작한다
      if (known) K.tutSkip(camp());
      YD.townUI.touch();
      if (known) YD.townUI.welcome();
    },
  };
  function nope(e) {
    e.preventDefault(); e.stopImmediatePropagation();
    YD.sound.play('beep');
    const h = box.querySelector('.tu-hole') || box.querySelector('.tu-say');
    h.classList.remove('no'); void h.offsetWidth; h.classList.add('no');
  }
  // 문서보다 먼저(window) 받아서, 밝은 곳이 아니면 게임에 닿기 전에 막는다
  root.addEventListener('click', (e) => {
    draw();
    if (!st || !box || box.className === 'lost') return;
    const mine = e.target.closest && e.target.closest('[data-tu]');
    if (mine) { e.stopPropagation(); if (mine.dataset.tu !== 'name') YD.sound.play('click'); ACT[mine.dataset.tu](mine.dataset.v); draw(); return; }
    if (e.target.id === 'guildName') return;
    const ok = st.sel && e.target.closest && e.target.closest(st.hit || st.sel);
    if (!ok) return nope(e);
    if (ok.dataset.a === 'hire') { const r = camp().recruits.find((x) => x.uid === ok.dataset.v); hired = r ? `${josa(r.name, '이', '가')} 들어왔네.` : ''; }
  }, true);
  root.addEventListener('keydown', (e) => {
    if (!st || !box || box.className === 'lost') return;
    if (e.key === 'Enter' && e.target.id === 'guildName') { if (!e.isComposing) { e.preventDefault(); ACT.name(); draw(); } return; }
    if (e.key === 'Escape') return nope(e);
  }, true);
  // 안내는 한 기기에서 한 번만. 끝까지 마쳤을 때 적는다
  const SEEN = 'jeonseol.tutor';
  const seen = () => { try { return !!localStorage.getItem(SEEN); } catch (e) { return false; } };
  const mark = (on) => { try { if (on) localStorage.setItem(SEEN, '1'); else localStorage.removeItem(SEEN); } catch (e) { /* 저장 불가 */ } };
  YD.tutor = { seen, mark, step, get on() { return !!st; } };
})(window);
