// 체험판 1 화면과 조작: 장비를 누르고 → (기술) → 대상을 누른다
(function () {
  const T = window.TRIAL1, { GEAR, HERO, FOE } = T, app = document.getElementById('app'), A = 'assets/', $ = (id) => document.getElementById(id);
  const w = (ms) => new Promise((r) => setTimeout(r, ms / speed)), speed = +(new URLSearchParams(location.search).get('speed') || 1), INNER = new URLSearchParams(location.search).has('story') && parent !== window;
  const ga = (n) => n + ((n.charCodeAt(n.length - 1) - 44032) % 28 ? '이' : '가');
  const josa = (n) => n + ((n.charCodeAt(n.length - 1) - 44032) % 28 ? '을' : '를');
  const icon = (id) => `<img src="${A}icons/${id}.webp" alt="" draggable="false">`, dia = (n) => '<i class="d"></i>'.repeat(n);
  let S, sel = null, busy = false, els = {}, rolled = 0, tip = 0, W = 1280, muted = new URLSearchParams(location.search).has('mute'), token = 0, up = {}, wear = { knight: 'w_great', rogue: 'w_twin', archer: 'w_long', priest: 'w_bell' }, who1 = 'knight', grade = 3, tint = 3;
  // 이야기(trial1-story.js)가 쓰는 것: grades 사람마다 다른 등급, guide 지금 눌러야 할 것, waiter 행동이 끝나기를 기다린다
  let grades = null, guide = null, waiter = null, tale = false; const gOf = (id) => (grades ? grades[id] : grade), done = () => { const f = waiter; waiter = null; if (f) f(); };

  // ---------- 화면 맞춤: 세로로 들면 옆으로 돌려 그린다 ----------
  function fit() {
    const iw = innerWidth, ih = innerHeight, turn = ih > iw, a = turn ? ih : iw, b = turn ? iw : ih;
    W = Math.round(Math.max(1280, Math.min(1560, (a / b) * 720)));
    const k = Math.min(a / W, b / 720), x = (a - W * k) / 2, y = (b - 720 * k) / 2;
    app.style.setProperty('--w', W + 'px');
    app.style.transform = turn ? `translate(${iw - y}px, ${x}px) rotate(90deg) scale(${k})` : `translate(${x}px, ${y}px) scale(${k})`;
    if (S) place();
  }
  // ---------- 소리 ----------
  const bank = {}, LV = (k) => { const v = new URLSearchParams(location.search).get(k); return v === null ? 1 : +v; }, VM = LV('m'), VS = LV('s'); // 설정에서 정한 크기
  function snd(n, v) { if (muted) return; try { const a = (bank[n] = bank[n] || new Audio(`${A}audio/${n}.mp3`)); a.currentTime = 0; a.volume = Math.min(1, (v || 0.7) * VS); const p = a.play(); if (p) p.catch(() => {}); } catch (e) { /* 소리가 없어도 된다 */ } }
  let bgm;
  const music = () => { if (!bgm) { bgm = new Audio(`${A}audio/bgm_battle.mp3`); bgm.loop = true; bgm.volume = Math.min(1, 0.3 * VM); } if (muted) bgm.pause(); else bgm.play().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (bgm) { if (document.hidden) bgm.pause(); else if (!muted) bgm.play().catch(() => {}); } });

  // ---------- 그리기 ----------
  const SPOT = { f: [[], [[440, 470]], [[512, 402], [388, 545]], [[525, 385], [455, 465], [385, 548]], [[505, 380], [440, 432], [475, 490], [380, 548]]], b: [[], [[180, 470]], [[240, 402], [112, 545]], [[250, 385], [178, 465], [105, 548]], [[245, 380], [165, 432], [215, 490], [95, 548]]] };
  const FOES = { giant: [918, 402, 300], hound: [758, 548, 215], bell: [1108, 535, 235] };
  const LIT = window.YD.lit, ground = () => (app.dataset.scene === 'wet' ? 'shallow' : 'ruin');
  function build() {
    app.classList.remove('f-act'); app.innerHTML = `${GLOW}<div id="cam"><div id="bg">${LIT.room(ground(), A)}<i class="shade"></i><div class="motes">${Array.from({ length: 12 }, (_, i) => `<i style="left:${(i * 37 + 9) % 97}%;top:${30 + ((i * 29) % 60)}%;--s:${3 + (i % 4)}px;animation-duration:${7 + (i % 5) * 1.6}s;animation-delay:${-i * 1.7}s"></i>`).join('')}</div></div><div id="dim"></div><div id="stage"><div id="veil"></div>${LIT.mist(ground())}</div></div>
      <div id="top"><span id="rd"></span><button id="snd">소리 켬</button><a href="index.html">나가기</a></div><div id="pow"></div><button id="end">턴 종료</button>
      <div id="hand">${FAN.shell('')}</div><div id="ban"></div><div id="cap"></div><div id="log"></div>`;
    els = {}; LIT.on(app, ground());
    app.onclick = (v) => { const on = (q) => v.composedPath().some((x) => x.matches && x.matches(q)); if (!on('#end')) FAN.calm($('end')); if (open && !on('.foe')) { open = null; if (!busy) draw(); } if (sel && !busy && !on('.un, #hand, #end, #top, #talk')) back(); };
    S.heroes.concat(S.foes).forEach((u) => {
      const e = document.createElement('div');
      e.className = 'un' + (u.foe ? ' foe' : wear[u.id] ? ' rigged' : ''); e.dataset.id = u.id;
      e.innerHTML = `<i class="sh"></i><div class="b">${pics(u)}</div><div class="foot"><div class="hp"><i><u></u></i><b></b></div><div class="nm"></div></div><div class="tg"></div>${u.foe ? '<div class="it"></div>' : ''}<div class="hitbox"></div>`;
      e.onclick = (v) => touch(v, u.id);
      $('stage').append(e); els[u.id] = e; pose(u.id, 'idle');
    });
    $('hand').onclick = (e) => { const b = e.target.closest('.own'), k = e.target.closest('.rd'); if (b) choose(b.dataset.own); else if (k) press(k.dataset.k); };
    $('end').onclick = finish;
    if (INNER) $('top').querySelector('a').onclick = (e) => { e.preventDefault(); parent.postMessage('heirloom:first-exit', '*'); }; // 본 게임이 띄운 첫 장이면 이 창 안에 타이틀을 또 열지 않는다
    $('snd').onclick = () => { muted = !muted; $('snd').textContent = muted ? '소리 끔' : '소리 켬'; music(); };
    $('snd').textContent = muted ? '소리 끔' : '소리 켬';
    place(); draw();
  }
  // 무기를 든 모습은 rig.js
  const { HOLD, ARCH, SETS, GRADE, GLOW } = window.RIG, rig = (wp, p, gr = gOf(GEAR[wp].own)) => window.RIG.rig(wp, p, gr);
  const pics = (u) => {
    if (u.id === 'knight') return ['idle', 'raise', 'attack', 'hurt', 'guard', 'kneel'].filter((p) => p !== 'raise' || HOLD[HERO.knight.gear[0]].raise).map((p) => rig(HERO.knight.gear[0], p)).join('');
    if (SETS[u.id]) return Object.keys(SETS[u.id]).map((p) => rig(HERO[u.id].gear[0], p)).join('');
    const l = u.foe ? { idle: '', attack: '_attack', hurt: '_hurt' } : { idle: 'idle', attack: 'attack', hurt: 'hurt', kneel: 'kneel' }; if (u.id === 'giant') Object.assign(l, { windup: '_windup', slam: '_slam' });
    return Object.keys(l).map((p) => `<img class="pic" data-p="${p}" alt="" src="${u.foe ? `${A}foes/${FOE[u.id].pic}` : `${A}chars/${u.id}_`}${l[p]}.webp">`).join('');
  };
  // 치명타 잔상: 움직인 자리에 먹그림자가 남았다가 스르륵 사라진다
  let echo = null;
  function ghost(id, dx, op, ms) { // dx: 몸보다 이만큼 뒤에서 따라붙는다
    const el = els[id], pic = el.querySelector('.b .pic.on'); if (!pic) return;
    const t = getComputedStyle(el.querySelector('.b')).transform, base = t === 'none' ? '' : t, e = document.createElement('div'), c = pic.cloneNode(true); c.querySelectorAll('.glow').forEach((g) => g.remove());
    e.className = 'ghost'; e.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;z-index:${(+el.style.zIndex || 0) - 1};--c:${gOf(id) ? GRADE[gOf(id)][1] : '#efe0bd'}`; e.append(c); el.parentNode.append(e);
    e.animate([{ transform: `translateX(${dx}px) ${base}`, opacity: op }, { transform: `translateX(${dx * 0.8}px) ${base}`, opacity: op * 0.85, offset: 0.35 }, { transform: `translateX(${dx * 0.25}px) ${base}`, opacity: 0 }], { duration: ms / speed, easing: 'ease-in-out' }).onfinish = () => e.remove();
  }
  function haunt(id) { // 움직이는 동안 일정한 거리마다 하나씩 남긴다
    echo = id; let last = null, t0 = 0;
    (function step(t) {
      if (echo !== id || !els[id]) return; requestAnimationFrame(step); if (!t || t - t0 < 30 / speed) return;
      const x = els[id].offsetLeft, y = els[id].offsetTop; if (last && Math.hypot(x - last[0], y - last[1]) > 44) { ghost(id, 0, 0.55, 560); t0 = t; last = [x, y]; } else if (!last) last = [x, y];
    })();
  }
  function pose(id, p) { if (echo === id && p === 'attack') { ghost(id, -14, 0.6, 480); setTimeout(() => { if (echo === id) (id === 'archer' ? [0.35] : [1, 2, 3]).forEach((i) => ghost(id, -62 * i, 0.72 - i * 0.16, 400 + i * 90)); }, 20 / speed); } const l = [...els[id].querySelectorAll('.b .pic')]; if (!l.some((i) => i.dataset.p === p)) p = 'idle'; l.forEach((i) => i.classList.toggle('on', i.dataset.p === p)); }
  function home(id) {
    if (FOES[id]) { const [x, y, h] = FOES[id]; return [x + (W - 1280) * 0.75, y, h]; }
    const u = T.find(S, id), l = T.living(S.heroes).filter((h) => h.row === u.row), s = SPOT[u.row][l.length] || [[300, 470]], p = s[Math.max(0, l.indexOf(u))] || s[0];
    return [p[0] + (W - 1280) * 0.2, p[1], 150 + p[1] * 0.155];
  }
  function put(id, x, y, h, z) { const e = els[id]; e.style.cssText = `left:${x - h / 2}px;top:${y - h * 0.965}px;width:${h}px;height:${h}px;z-index:${z || y}`; e.pos = [x, y, h]; lens.moved(id); }
  function place() { S.heroes.concat(S.foes).forEach((u) => { if (!u.dead && els[u.id]) { put(u.id, ...home(u.id)); els[u.id].classList.toggle('rear', home(u.id)[1] < 430); } }); }
  const who = (id) => HERO[id].name;
  // 적 머리 위: 노리는 사람의 얼굴, 기술 이름, 피해만. 자세한 것은 적을 누르면 나온다
  const rate = (f) => (f.slow ? 0.5 : 1) * (T.rallied(S) ? 1.3 : 1) * T.fury(S), hurts = (f) => f.act.dmg.map((n) => Math.round(n * rate(f))).join('~');
  function marks(f) { // 정면으로 맞는 사람들
    const a = f.act, l = T.living(S.heroes), r = l.filter((h) => h.row === a.to), m = a.who && T.find(S, a.who);
    if (T.dark(S, f)) return [];
    if (a.to === 'one') return m && !m.dead ? [m] : []; if (a.to === 'all') return l;
    return a.run ? r : [m && !m.dead && m.row === a.to ? m : r[0]].filter(Boolean);
  }
  function intent(f) {
    const a = f.act; if (!a || a.to === 'none') return ''; if (a.to === 'charge') return '기 모으는 중'; if (a.to === 'rally') return '종을 울린다';
    const m = a.to === 'all' ? [] : marks(f);
    return `${m.map((h) => `<img src="${A}chars/${h.id}_face.webp" alt="${h.name}">`).join('') || (!T.dark(S, f) ? '' : a.hide ? '<i>?</i>' : `<s>${(a.row || a.to) === 'f' ? '전열' : '후열'}</s>`)}${a.n} <b>${hurts(f)}</b>`;
  }
  // 센 공격: 힘을 모으거나, 모두를 치거나, 피해가 큰 것.
  const mad = (f) => !f.dead && !!f.act && (f.act.to === 'charge' || f.act.to === 'all' || (!!f.act.dmg && f.act.dmg[1] * rate(f) >= 23));
  // 적이나 예고 칸을 누르면 그 자리에서 펼쳐진다. 다시 누르거나 다른 곳을 누르면 접힌다
  let open = null; const last = (g) => GEAR[g].name.split(' ').pop();
  function more(f) {
    const a = f.act, row = (k, t) => (t ? `<p>${k ? `<em>${k}</em>` : ''}${t}</p>` : '');
    if (a.to === 'charge') return row('효과', '다음 턴 전체 공격') + row('저지', '비틀거리게 만들기');
    if (a.to === 'rally') return row('효과', '이번 턴 다른 적의 피해 +30%');
    const m = marks(f), g = Object.keys(GEAR).find((x) => GEAR[x].strong === a.way), dark = T.dark(S, f), wide = !a.run && a.to !== 'one' && a.to !== 'all' && T.living(S.heroes).filter((h) => h.row === a.to).length > 1;
    return row('대상', a.to === 'all' ? '' : dark ? (a.hide ? '알 수 없음' : '') : m.map((h) => h.name).join(', '))
      + row('범위', a.to === 'all' ? '전열 · 후열 피해 60%' : a.run ? `${a.to === 'f' ? '전열' : '후열'} 전체` : dark && !a.hide || wide ? `1명${wide ? ' · 옆 동료 피해 절반' : ''}` : '')
      + row('우선 대상', dark && T.HABIT[T.FOE[f.id].habit])
      + row('받아치기', !dark && g && `${HERO[GEAR[g].own].name}의 ${GEAR[g].name}`)
      + row('방어 실패', { pin: '다음 턴 장비 사용 불가', reel: '다음 턴 행동력 −1', deaf: '다음 턴 명중 −30' }[a.bad]);
  }
  // 누른 적의 쪽지를 위에 펴고, 맞을 수 있는 사람 발밑에 고리를 두른다 (본 전투와 같다)
  function unfold(f) {
    const a = f && f.act, m = !f ? [] : marks(f), row = f && !m.length && /^(f|b)$/.test(a.row || a.to) && !a.hide ? T.living(S.heroes).filter((h) => h.row === (a.row || a.to)) : m;
    S.heroes.forEach((h) => { els[h.id].classList.toggle('aimed', row.includes(h)); els[h.id].classList.toggle('maybe', !m.length && row.length > 1); }); if (!f) { FAN.tip(app); return; }
    const top = [...$('top').children].reduce((n, x) => Math.max(n, x.offsetLeft + x.offsetWidth), 0), box = FAN.tip(app, els[f.id], `<h4>${f.name}<span>·</span>${intent(f)}</h4><div>${more(f)}</div>`, S.heroes.concat(S.foes).filter((u) => !u.dead && els[u.id].pos).map((u) => els[u.id].pos.concat(FAN.TOP[u.id] || 2, !!u.foe)), $('top').offsetLeft + top + 20, $('pow').offsetLeft - 12);
    $('tip').classList.toggle('hot', mad(f)); S.foes.forEach((u) => { const it = els[u.id].querySelector('.it'), q = it.getBoundingClientRect(), t = $('tip').getBoundingClientRect(); it.style.visibility = box && q.left < t.right && t.left < q.right && q.top < t.bottom ? 'hidden' : ''; });
  }
  function tell(id) { const f = T.find(S, id); if (busy || S.over || !f.foe || f.dead || !f.act || f.act.to === 'none') return; open = open === id ? null : id; snd('sfx_click', 0.3); draw(); }
  const power = (use = 0) => { const n = S.pow, m = Math.max(T.POWER, n); $('pow').innerHTML = `행동력 <b>${n}/${m}</b>` + Array.from({ length: m }, (_, i) => `<i class="d ${i < n ? (i >= n - use ? 'use' : '') : 'o'}"></i>`).join(''); };
  // 체력바: 채운 만큼과 안에 적는 숫자
  function bar(el, r, t) { const h = el.querySelector('.hp'); h.querySelector('u').style.width = r * 100 + '%'; h.classList.toggle('low', r <= 0.3); h.querySelector('b').textContent = t; }
  function draw() {
    let tip = null; S.heroes.concat(S.foes).forEach((u) => {
      const e = els[u.id]; e.classList.toggle('door', !!u.door); if (!busy && !u.dead) { up[u.id] = !!u.act && u.act.to === 'all'; pose(u.id, rest(u.id)); }
      if (!u.foe && !u.dead) { const n = u.door ? 3 : WEAR.stage(true, u.hp, u.max); e.dataset.wear = n; e.dataset.worst = Math.max(n, +e.dataset.worst || 0); } // 다친 만큼만 상처가 보인다
      bar(e, u.hp / u.max, u.door ? '사경' : `${u.hp}/${u.max}`);
      e.querySelector('.nm').textContent = u.name;
      const tg = u.foe ? [u.stagger && '비틀거림', u.weak && '약점', u.slow && '묶임', u.bleed && `${u.tox ? '독' : '출혈'} ${u.bleed}`] : [u.stance && '막기', u.pinned && T.held(S, u) && '물림', u.deaf && '귀울림', u.edge && '치명타 준비', u.block && `막기 ${u.block}`, u.guard && !T.find(S, u.guard).dead && '보호 중', u.watch && '버팀 +10%'];
      e.querySelector('.tg').innerHTML = tg.filter(Boolean).map((x) => `<i>${x}</i>`).join('');
      if (u.foe) { const it = e.querySelector('.it'); const show = open === u.id && !busy && !u.dead; it.innerHTML = busy || u.dead ? '' : `<div>${intent(u)}</div>`; it.style.cssText = ''; { const over = e.offsetLeft + e.offsetWidth / 2 + it.offsetWidth / 2 - ($('pow').offsetLeft - 12); if (over > 0 && e.offsetTop < 160) it.style.marginLeft = -over + 'px'; } e.classList.toggle('told', show); if (show) tip = u; if (!busy || u.dead) { e.classList.toggle('mad', mad(u)); e.classList.toggle('max', !u.dead && !!u.act && /charge|all/.test(u.act.to)); } }
    });
    unfold(tip);
    $('rd').textContent = `${INNER ? '' : '체험판 · '}${S.round}턴`;
    power();
    const any = hand(); FAN.calm($('end'));
    $('end').classList.toggle('glow', guide ? !!guide.end : !any && !busy); $('end').classList.toggle('now', !!guide && !!guide.end && !busy);
  }
  // ---------- 고르기 ----------
  function hint(t) { $('cap').textContent = t || ''; $('cap').style.opacity = t ? 1 : 0; }
  let hintT; const brief = (t, ms) => { hint(t); clearTimeout(hintT); hintT = setTimeout(() => hint(''), ms || 1600); };
  const ICON = { '대검 베기': 'cleave', '크게 휘두르기': 'sweep', '빗장 후리기': 'latch', '내려찍기': 'slam', '문짝 내려치기': 'bash', '쾅 닫기': 'door', '꿰기': 'pin', '돌격': 'charge', '독 바른 칼끝': 'venom', '상처 헤집기': 'gut', '낚아채기': 'hook', '거두기': 'reap', '연속 찌르기': 'combo', '급소': 'stab', '막기': 'riposte', '막아서기': 'ward', '자리 교체': 'move', '조준 사격': 'aim', '꿰뚫는 화살': 'shot', '잇달아 쏘기': 'skirmish', '화살비': 'volley', '숨 고르기': 'breathe', '촛대 내려치기': 'smite', '상처 여미기': 'mend', '낙인': 'brand', '지져 막기': 'scorch', '향 피우기': 'incense', '매운 연기': 'i_smoke', '곁을 지킨다': 'x_watch', '합창': 'hymn' };
  // 아래 판: 왼쪽에 얼굴, 가운데에 고른 사람의 기술 (본 전투와 같다)
  const arts = (id) => HERO[id].gear.flatMap((g, n) => GEAR[g].skills.map((s, i) => ({ g, i, s, left: !n }))), usable = (k) => !T.why(S, k.g) && !T.why(S, k.g, k.i), help = (s) => s.to === 'ally' || s.to === 'other';
  let cur = ''; const taught = () => (guide && guide.g ? GEAR[guide.g].own : ''), alone = (k) => !T.targets(S, k.g, k.i).length;
  const allowed = (k) => !guide || (k.g === guide.g && k.i === guide.i);
  function hand(keep) {
    const live = T.living(S.heroes), able = (h) => h && !h.dead && arts(h.id).some(usable), seen = live.find((h) => h.id === cur), now = live.find((h) => h.id === keep) || (guide && guide.g && seen) || (able(seen) ? seen : live.find(able) || seen || live[0]); if (!now) return false; if (!busy) cur = now.id;
    document.querySelector('#hand .fs').innerHTML = S.heroes.slice().reverse().map((h) => { const ok = !busy && able(h), me = taught() === h.id;
      return FAN.face({ id: h.id, name: h.name, img: `<img src="${A}chars/${h.id}_face.webp" alt="">`, tag: ok || busy || h.dead ? '' : h.still ? '막기' : T.held(S, h) ? '물림' : '완료', cls: `${ok && (!guide || me) ? 'ok' : ''} ${me && !busy && cur !== h.id ? 'now' : ''} ${!guide && ok && arts(h.id).some((k) => usable(k) && T.answer(S, k.g, k.i)) ? 'ult' : ''} ${h.door ? 'dr' : ''} ${h.dead ? 'dd' : ''} ${h.id === cur ? 'cur' : ''}` }); }).join('');
    document.querySelectorAll('.un').forEach((e) => e.classList.toggle('cur', !busy && e.dataset.id === cur)); shelf(); return live.some(able);
  }
  function shelf() {
    if (!cur) return; const P = $('pick'), on = (k) => !!sel && !!sel.g && sel.g === k.g && sel.i === k.i;
    P.querySelector('.ks').innerHTML = arts(cur).map((k) => { const no = busy ? '' : T.why(S, k.g) || T.why(S, k.g, k.i) || '', low = /행동력/.test(no); return FAN.slot({ id: `${k.g}:${k.i}`, icon: icon(ICON[k.s.name] || k.g), name: k.s.name, cost: dia(k.s.cost), na: !!no || !allowed(k), poor: low, tag: !no || low ? '' : /이미|썼/.test(no) ? '사용함' : '', on: on(k), solo: on(k) && alone(k), cls: (k.left ? 'wp ' : '') + (guide && allowed(k) && !on(k) ? 'now' : !guide && usable(k) && T.answer(S, k.g, k.i) ? 'ult' : '') }); }).join('');
    if (!sel) panel({ name: HERO[cur].name });
  }
  // 지금 눌러야 할 것을 한마디로
  function lesson() {
    if (!guide || !guide.g) return guide ? guide.say : ''; const o = GEAR[guide.g].own, s = T.skillOf(guide.g, guide.i);
    return cur !== o ? `${josa(HERO[o].name)} 누르세요` : !sel || !sel.g ? `「${s.name}」${josa(s.name).slice(s.name.length)} 누르세요` : alone(guide) ? '「사용하기」를 누르세요' : guide.to ? `${josa(FOE[guide.to] ? FOE[guide.to].name : HERO[guide.to].name)} 누르세요` : guide.say;
  }
  function choose(id) {
    if (busy || S.over) return; if (guide && (!guide.g || GEAR[guide.g].own !== id)) return nudge();
    const l = arts(id), ok = l.filter((k) => usable(k) && allowed(k)); if (!ok.length) snd('sfx_deny', 0.4); else snd('sfx_click', 0.4);
    const k = ok.find((x) => x.left && !help(x.s) && T.answer(S, x.g, x.i)) || ok.find((x) => x.left && /^foe/.test(x.s.to));
    clearTimeout(hintT); drop(); open = null; cur = id; sel = k ? { who: id, g: k.g, i: k.i } : null; draw(); hand(id); if (sel) return pick();
    if (!ok.length) return panel({ name: '', text: T.why(S, l[0].g) || T.why(S, l[0].g, l[0].i) || '행동력이 부족해요', bad: true }); hint(lesson());
  }
  function press(id) {
    if (busy || S.over) return; const [g, n] = id.split(':'), i = +n, s = T.skillOf(g, i); if (guide && !allowed({ g, i })) return nudge();
    const no = T.why(S, g) || T.why(S, g, i); if (no) { snd('sfx_deny', 0.4); if (sel) drop(); return panel({ name: s.name, text: no, bad: true }); }
    if (sel && sel.g === g && sel.i === i) return alone(sel) ? act(g, i) : back();
    snd('sfx_click', 0.4); if (open) { open = null; draw(); } sel = { who: cur, g, i }; pick();
  }
  function back() { snd('sfx_click', 0.3); drop(); }
  function touch(v, id) {
    if (busy) return; const u = T.find(S, id), inside = [...document.querySelectorAll('.un.can .hitbox')].some((q) => { const r = q.getBoundingClientRect(); return v.clientX >= r.left && v.clientX <= r.right && v.clientY >= r.top && v.clientY <= r.bottom; });
    if (!sel) return u.foe ? tell(id) : id !== cur || (guide && guide.g) ? choose(id) : undefined;
    if (els[id].classList.contains('can') || inside) return aim(near(v) || id);
    if (u.foe) return snd('sfx_deny', 0.4); if (id !== sel.who) return choose(id); drop();
  }
  function nudge() { snd('sfx_deny', 0.4); brief(lesson(), 2600); }
  function drop() { sel = null; power(); app.classList.remove('picking'); document.querySelectorAll('.un').forEach((e) => { e.classList.remove('can', 'me'); clean(e); }); if (!busy) shelf(); hint(lesson()); }
  const clean = (e) => e.querySelectorAll('.gs, .pv, .ls').forEach((x) => x.remove());
  function panel(o) { const e = document.querySelector('#pick .tl'); if (e) e.innerHTML = FAN.line(o); }
  function pick() {
    const { who, g, i } = sel, s = T.skillOf(g, i), list = T.targets(S, g, i).filter((u) => !guide || !guide.to || u.id === guide.to), solo = !list.length; app.classList.add('picking'); power(!T.why(S, g, i) ? s.cost : 0); shelf();
    document.querySelectorAll('.un').forEach((e) => e.classList.toggle('me', e.dataset.id === who));
    const back2 = T.answer(S, g, i), own = T.find(S, who); panel({ name: s.name + (back2 ? ' <em class="an">받아치기!</em>' : ''), text: s.desc });
    document.querySelectorAll('.un').forEach((e) => {
      const u = T.find(S, e.dataset.id), on = list.includes(u) || (s.to === 'foes' && u.foe && !u.dead) || (s.to === 'me' && u.id === who); clean(e);
      e.classList.toggle('can', on); if (!on) return;
      const q = u.foe && T.guess(S, g, i, u);
      if (q) { e.querySelector('.hp i').insertAdjacentHTML('beforeend', FAN.loss(q.lo, q.hi, u.hp, u.max)); e.querySelector('.foot').insertAdjacentHTML('beforeend', `<div class="pv">${q.link ? '<em>연계</em> ' : ''}${q.lo}~${q.hi} · ${q.acc}%</div>`); return; }
      if (u.foe) return; e.insertAdjacentHTML('beforeend', s.fx === 'guard' && T.answer(S, g, i, u.id) ? FAN.mark('받아치기!', '', true) : s.fx === 'watch' ? FAN.mark(`버팀 ${T.odds(S, u).sum}%`, `→ ${Math.min(95, T.odds(S, u).sum + 10)}%`, true) : FAN.mark('', '', true));
    });
    hint(guide ? lesson() : back2 && s.fx === 'stance' ? `${back2.name}의 ${josa(back2.act.n)} 받아친다` : s.melee && own.row === 'b' ? `${ga(own.name)} 후열이라 피해가 줄어든다` : solo ? (s.to === 'foes' ? '적을 누르면 모두 공격한다' : '「사용하기」를 누르세요') : list[0].foe ? '때릴 적을 누르세요' : '동료를 누르세요');
  }
  // 그림이 겹쳐 있어도 누른 곳에서 가장 가까운 대상을 고른다
  function near(v) {
    let best = null, d = 1e9;
    document.querySelectorAll('.un.can').forEach((e) => { const r = e.querySelector('.hitbox').getBoundingClientRect(), n = Math.hypot(v.clientX - r.x - r.width / 2, v.clientY - r.y - r.height / 2); if (n < d) { d = n; best = e.dataset.id; } });
    return best;
  }
  function aim(id) { if (busy || !sel || !sel.g) return; const s = T.skillOf(sel.g, sel.i), l = T.targets(S, sel.g, sel.i).filter((u) => !guide || !guide.to || u.id === guide.to); if (s.to === 'me') return id === sel.who && act(sel.g, sel.i); if (s.to === 'foes' ? T.find(S, id).foe : l.some((u) => u.id === id)) act(sel.g, sel.i, id); }
  async function act(g, i, to) {
    drop(); hint(''); lock(true); // 먼저 그려 두고 셈한다: 맞기 전에 결과가 보이지 않게
    const ev = T.use(S, g, i, to); if (!ev) return lock(false);
    power(); await play(ev); if (await over()) return; lock(false); done();
    if (tip === 1) { tip = 2; brief('행동력이 남으면 다른 장비도 이어서 쓸 수 있다', 3600); }
  }
  async function finish() {
    if (busy || S.over) return; if (guide && !guide.end) return nudge(); if (!FAN.sure($('end'), guide || $('end').classList.contains('glow') ? 0 : S.pow)) return snd('sfx_click', 0.3); drop(); hint(''); lock(true); snd('sfx_click', 0.4);
    const ev = T.endTurn(S); await play(ev); if (await over()) return; lock(false); done(); if (tale) return;
    const pin = S.heroes.find((h) => !h.dead && T.held(S, h));
    brief(S.round === T.K.rage && !S.safe ? '싸움이 길어지자 적이 사나워진다' : pin ? `${ga(pin.name)} 물렸다. 사냥개를 잡거나 비틀거리게 하면 풀린다` : `${S.round}턴`, pin ? 2800 : 1500);
  }
  function lock(b) { busy = b; if (b) open = null; app.classList.toggle('busy', b); draw(); }
  // ---------- 연출 ----------
  const at = (id) => els[id].pos;
  const life = (e) => bar(els[e.to], e.hp, `${e.v}/${T.find(S, e.to).max}`);
  function num(id, t, c, up) { const [x, y, h] = at(id), e = document.createElement('div'); e.className = 'no ' + (c || ''); e.dataset.id = id; e.textContent = t; $('cam').append(e); e.style.left = Math.max(12, x - e.offsetWidth / 2) + 'px'; if (!FAN.pile(e, y - h * (up || 0.72))) return; e.animate([{ transform: 'scale(.5)' }, { transform: 'scale(1.15)', offset: 0.15 }, { transform: 'translateY(-10px)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-40px)', opacity: 0 }], { duration: 1250 / speed, fill: 'forwards' }).onfinish = () => e.remove(); }
  const STILL = new URLSearchParams(location.search).has('still'); // 설정에서 흔들림을 껐다
  const shake = (k) => !STILL && $('stage').animate([0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translate(${x * (k || 1)}px, ${(x * (k || 1)) / 2}px)` })), 260 / speed);
  function fx(id, kind, p) { const [x, y] = p || [at(id)[0], at(id)[1] - at(id)[2] * 0.55], e = new Image(); e.className = 'slash' + (kind === 'pierce' ? ' big' : ''); e.src = `${A}fx/hit_${kind || 'slash'}.webp`; e.style.left = x - 110 + 'px'; e.style.top = y - 110 + 'px'; $('cam').append(e); e.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 480 / speed, fill: 'forwards' }).onfinish = () => e.remove(); }
  // 물기: 위아래 이빨이 벌어졌다가 맞부딪치고, 문 채로 잠깐 버티다 사라진다
  function bite(id) {
    const [x, y, h] = at(id), e = document.createElement('div'); e.className = 'bite'; e.style.left = x - 48 + 'px'; e.style.top = y - h * 0.56 - 75 + 'px'; $('cam').append(e);
    [-1, 1].forEach((d) => { const m = document.createElement('i'), at2 = (k) => `translateY(${d * k}px)`; e.append(m); m.animate([{ transform: at2(46), opacity: 0.7 }, { transform: at2(-26), opacity: 1, offset: 0.2 }, { transform: at2(-18), offset: 0.32 }, { transform: at2(-21), opacity: 1, offset: 0.62 }, { transform: at2(-12), opacity: 0 }], { duration: 480 / speed, fill: 'forwards' }); });
    setTimeout(() => e.remove(), 500 / speed);
  }
  function flash(id) { els[id].querySelector('.b').animate([{ filter: 'brightness(2.1)' }, { filter: 'brightness(1.1)' }], 200 / speed); }
  function go(a, b) { const [, , h] = at(a), [bx, by, bh] = at(b), d = T.find(S, a).foe ? 1 : -1; const far = wear[a] ? HOLD[HERO[a].gear[0]].far : 0; put(a, bx + d * (far ? bh * 0.04 + h * far : bh * 0.3 + h * 0.36), by + 4, h, by + 6); } // far: 무기 끝이 적의 몸 가운데에 닿는 거리
  const lens = FAN.lens({ app: document.getElementById('app'), cam: () => $('cam'), dim: () => $('dim'), W: () => W, el: (id) => els[id], all: () => document.querySelectorAll('.un'), top: (id) => FAN.TOP[id], speed: () => speed, wait: (ms) => w(ms) }); // 때리는 순간의 카메라 (fan.js)
  const cam = (id, on) => { if (lens.spot(id, on)) return; if (on) { const [x, y, h] = at(id); const d = $('dim').style; d.setProperty('--dx', x + 'px'); d.setProperty('--dy', y - h * 0.45 + 'px'); d.opacity = on; $('cam').style.transform = `translateX(${Math.max(-130, Math.min(60, 330 - x))}px) scale(1.1)`; } else { $('dim').style.opacity = 0; $('cam').style.transform = ''; } };
  async function banner(t, c, ms) { const b = $('ban'); b.textContent = t; b.style.color = c; b.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: 0.16 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: ms / speed }); await w(ms * 0.8); }
  const say = async (t, ms) => { hint(t); await w(ms); hint(''); };

  // 움직임 하나. 그림 상자(.b)만 흔들어 자리(left/top)와 섞이지 않게 한다
  const body = (id) => els[id].querySelector('.b');
  const move = (id, frames, ms, keep) => body(id).animate(frames.map((t) => (typeof t === 'string' ? { transform: t } : t)), { duration: ms / speed, easing: 'ease-out', fill: keep ? 'forwards' : 'none' }).finished.catch(() => {});
  const still = (id) => body(id).getAnimations().forEach((a) => a instanceof CSSAnimation || a.cancel());
  const knock = (id, k) => { const d = T.find(S, id).foe ? 1 : -1; move(id, ['none', `translateX(${d * 34 * k}px) rotate(${d * 4 * k}deg)`, `translateX(${d * 22 * k}px)`, 'none'], 460); };
  // 쉬는 자세: 사경이면 무릎을 꿇고, 큰 공격을 준비하는 적은 팔을 치켜들고 있다
  const rest = (id) => { const u = T.find(S, id); return up[id] ? 'windup' : els[id].classList.contains('door') ? 'kneel' : !u.foe && !busy && (u.block || u.stance) ? 'guard' : 'idle'; };
  function shock(x, y, wd) { const e = new Image(); e.className = 'shock'; e.src = `${A}fx/shock.webp`; e.style.cssText = `left:${x - wd / 2}px;top:${y - wd * 0.56}px;width:${wd}px;height:${wd}px`; $('cam').append(e); e.animate([{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.08)', opacity: 0.9, offset: 0.6 }, { transform: 'scale(1.12)', opacity: 0 }], { duration: 900 / speed, fill: 'forwards' }).onfinish = () => e.remove(); }
  function fly(html, from, to, ms) { lens.flew(); const e = document.createElement('div'); e.className = 'fly'; e.innerHTML = html; $('cam').append(e); const an = Math.atan2(to[1] - from[1], to[0] - from[0]); return e.animate([{ transform: `translate(${from[0]}px,${from[1]}px) rotate(${an}rad)` }, { transform: `translate(${to[0]}px,${to[1]}px) rotate(${an}rad)` }], { duration: ms / speed }).finished.then(() => e.remove()); }
  CAST.warm(['cane']); // 종소리 그림을 미리 불러 둔다
  const chest = (id) => { const [x, y, h] = at(id); return [x, y - h * 0.45]; };
  const rowMid = (r) => [(r === 'f' ? 446 : 175) + (W - 1280) * 0.2, 478];
  const near2 = (id, foe) => { const [bx, by, bh] = at(id), [, , h] = at(foe); return [bx + bh * 0.3 + h * 0.36, by + 4, h, by + 6]; };

  // 적의 공격: 예고 → 준비 → 때리는 순간. 맞는 반응은 뒤따르는 사건들이 그린다
  async function strike(e, cov) {
    const id = e.who, f = FOE[id], row = /^(f|b|all)$/.test(e.row) ? e.row : null;
    hint(`${f.name}: ${e.n}`);
    e.to.forEach((h) => { els[h].classList.add('brace'); if (!els[h].classList.contains('door')) pose(h, 'guard'); });
    if (row && !e.to.length) await w(250);
    for (const c of cov) { const [x, y] = at(c.to), [, , h] = at(c.who); els[c.who].classList.add('brace'); snd('sfx_move', 0.6); put(c.who, x + 92, y + 6, h, y + 7); els[c.to].classList.add('safe'); pose(c.who, 'guard'); num(c.who, '보호!', 's good'); await w(380); }
    const face = (g) => { const c = cov.find((o) => o.to === g); return c ? c.who : g; };
    if (e.fx === 'slam' || e.fx === 'quake') {
      const [mx, my] = rowMid(row === 'b' ? 'b' : 'f'), h = at(id)[2], x = mx + (e.fx === 'quake' ? 250 : 205);
      if (!lens.on) $('cam').style.transform = 'scale(1.05)'; up[id] = false; pose(id, 'windup'); snd('sfx_charge', 0.5); await move(id, ['none', 'translateX(26px)'], 520, true); await w(60);
      put(id, x, my + 34, h, my + 40); dash(id, 190, 4); await move(id, ['translateX(26px)', 'translate(6px, -58px)'], 190, true); // 치켜든 채로 단숨에 다가가 내리친다
      still(id); pose(id, 'slam'); snd('sfx_hit_blunt', 1); snd('sfx_cavein', 0.5); shock(mx + 30, my + 62, e.fx === 'quake' ? 900 : 560); shake(e.fx === 'quake' ? 3 : 2.2); hint(''); await w(90);
    } else if (e.fx === 'punch') {
      await move(id, ['none', 'translateX(22px)'], 190, true); await w(70); still(id); pose(id, 'attack'); snd('sfx_swing', 0.7); put(id, ...near2(face(e.to[0]), id)); dash(id, 120, 3); await w(130); echo = null; move(id, ['none', 'translateX(-34px)', 'translateX(-46px)'], 640, true); hint(''); await w(20);
    } else if (e.fx === 'bite' || e.fx === 'run') { // 몸을 낮췄다가 뛰어든다
      snd('foe_beast', 0.5); await move(id, ['none', 'translateX(22px)'], 230, true); await w(60); still(id); hint('');
    } else if (e.fx === 'ring') {
      await move(id, ['none', 'translateX(16px)'], 220, true); await w(60); still(id); pose(id, 'attack'); move(id, ['translateX(16px)', 'translateX(-34px)', 'translateX(-40px)'], 900, true); snd('foe_bell', 0.9); const [x, y, h] = at(id), l = e.to.length ? e.to.map(at) : [[...rowMid('b'), 200]];
      await w(60); lens.flew(); await CAST.shots($('cam'), 'sound', [x - h * 0.34, y - h * 0.5], l, speed); hint('');
    }
  }
  async function pounce(id, to) { const s = at(id); pose(id, 'attack'); snd('sfx_swing', 0.6); put(id, ...near2(to, id)); dash(id, 170, 3); await move(id, ['none', `translateY(${-Math.min(70, Math.abs(s[0] - at(id)[0]) * 0.16)}px)`, 'none'], 190); }
  // 단숨에 다가간다. 제 빛깔 그대로인 모습이 옅게 뒤따른다
  function dash(id, t, n) { els[id].style.transition = `left ${t / speed}ms cubic-bezier(.45, 0, .9, .6), top ${t / speed}ms linear`; let k = 0; (function step() { if (k++ >= n || !els[id]) return; shade3(id, 0.34, 190); setTimeout(step, 38 / speed); })(); }
  function shade3(id, op, n) {
    const el = els[id], pic = el && el.querySelector('.b .pic.on'); if (!pic) return; const c = pic.cloneNode(true), e = document.createElement('div'); c.querySelectorAll('.glow').forEach((g) => g.remove());
    e.className = 'shade3'; e.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;z-index:${(+el.style.zIndex || 1) - 1};transform:${getComputedStyle(el.querySelector('.b')).transform}`; e.append(c); el.parentNode.append(e);
    e.animate([{ opacity: op }, { opacity: 0 }], { duration: n / speed, easing: 'ease-out', fill: 'forwards' }).finished.then(() => e.remove(), () => e.remove());
  }
  // 때린 사람은 걸어 돌아가지 않는다. 때린 모습이 옅어지는 사이 제자리에 서 있다
  function retire(id) {
    const e = els[id], u = T.find(S, id); if (!e || !u || u.dead || !e.pos) return; const H0 = home(id), far = Math.hypot(H0[0] - e.pos[0], H0[1] - e.pos[1]); if (far < 40) return;
    shade3(id, 0.85, 200); still(id); pose(id, rest(id)); put(id, ...H0); e.style.transition = 'none'; body(id).animate([{ opacity: 0, transform: `translateX(${u.foe ? -34 : 34}px)` }, { opacity: 1, transform: 'none' }], { duration: 170 / speed, easing: 'ease-out' });
    setTimeout(() => { if (els[id] === e) e.style.transition = ''; }, 60);
  }

  // 우리 편의 공격: 몸을 당겼다가 나간다
  // 휘두른 자리: 마른 붓으로 그은 자국. 휘두르는 쪽으로 그어지고, 꼬리부터 말라 사라진다
  // round: 둥근 자국은 가운데를 축으로 시계 방향(0 = 위)으로, 아니면 왼쪽에서 오른쪽으로 드러난다
  function brush(pic, box, z, round, from, to) {
    const e = document.createElement('div'), m = document.createElement('i'); e.className = 'trail'; e.style.cssText = `left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px;z-index:${Math.round(z)};--c:${tint ? GRADE[tint][1] : '#0000'}`;
    m.style.backgroundImage = `url(${A}fx/trail_${pic}.webp)`; e.append(m); $('cam').append(e);
    const mask = (a, b) => { const soft = round ? 26 : 16, u = round ? 'deg' : '%', o = round ? -90 : 0, g = `${round ? 'conic-gradient(from -90deg,' : 'linear-gradient(90deg,'} #0000 ${a - o - soft}${u}, #000 ${a - o}${u}, #000 ${b - o}${u}, #0000 ${b - o + 5}${u})`; m.style.webkitMaskImage = g; m.style.maskImage = g; };
    const t0 = performance.now(), IN = 85, HOLDS = 70, OUT = 230; mask(from, from + (to - from) * 0.35);
    (function step() {
      const t = (performance.now() - t0) * speed; if (t > IN + HOLDS + OUT) return e.remove();
      const p = Math.min(1, t / IN), q = Math.max(0, (t - IN - HOLDS) / OUT);
      mask(from + (to - from) * 0.8 * q * q, from + (to - from) * (0.35 + 0.65 * p)); e.style.opacity = 1 - 0.75 * q * q; requestAnimationFrame(step);
    })();
  }
  ['slash', 'heavy', 'thrust'].forEach((n) => { new Image().src = `${A}fx/trail_${n}.webp`; }); // 첫 타격에 늦지 않게 미리 불러 둔다
  const trail = (id) => (GEAR[HERO[id].gear[0]].kind === 'blunt' ? 'heavy' : 'slash');
  // 둥글게 휘두르기. 붓 자국 끝이 무기 끝과 만난다. 긴 무기는 위아래로 눌러 머리 위로 너무 솟지 않게 한다
  async function arc(id, hook, hit) { // hook: 낫은 위에서 앞으로 짧게 걸어 당긴다
    tint = gOf(id);
    const [x, y, h] = at(id), R = h * (HOLD[HERO[id].gear[0]].far + 0.05), ry = Math.min(R, h * 0.68), cy = y - h * (hook ? 0.42 : 0.46);
    if (hit) { await w(30); hit(); }
    brush(trail(id), [x - R / 0.96, cy - ry / 0.96, (2 * R) / 0.96, (2 * ry) / 0.96], y + 7, 1, hook ? 0 : -75, 125); await w(hook ? 0 : 60);
  }
  const streak = (id, lift) => { tint = gOf(id); const [x, y, h] = at(id), R = h * HOLD[HERO[id].gear[0]].far, L = R * 1.75 + 30; brush('thrust', [x + R + 30 - L, y - h * lift - L * 0.32, L, L * 0.64], y + 7, 0, 0, 100); };
  // 핀: 낮게 다가가 숨을 멈추고(준비 자세), 용수철처럼 튀어 나간다
  async function stalk(id) {
    pose(id, 'raise'); await move(id, ['translate(-60px, 0)', 'translate(-60px, 5px)', 'translate(-60px, 0)'], 290, true);
    await move(id, ['translate(-60px, 0) scale(1, 1)', 'translate(-74px, 5px) scale(1.03, .94)'], 190, true); await w(60); still(id); stab(id, 70);
    await w(80);
  }
  function stab(id, d) {
    pose(id, 'attack'); snd('sfx_swing', 0.6); move(id, [`translateX(${-d}px)`, `translateX(${d < 50 ? 34 : 24}px)`, 'none'], 210);
    if (HERO[id].gear[0] === 'w_sickle') arc(id, 1); else streak(id, THRUST.rogue);
  }
  // 실비: 화살을 메기고 → 끝까지 당겨 숨을 멈추고 → 놓는다. again: 이어 쏠 때는 짧게
  let calm = 0; // 때린 자세를 너무 오래 붙들지 않게 풀어 준다
  const settle = (id, ms) => { const n = ++calm; setTimeout(() => { if (n === calm && els[id] && els[id].querySelector('.pic.on').dataset.p === 'attack') pose(id, 'idle'); }, ms / speed); };
  // 화살은 맞으면 몸에 꽂혀 떨다가 남고, 빗나가면 뒤로 날아가 버린다
  const mark = {}, THRUST = { rogue: 0.385, knight: 0.41 };
  const spot = (who, to) => { const [x, y, h] = at(to), a = at(who); return [x - h * 0.08, THRUST[who] ? a[1] - a[2] * THRUST[who] : y - h * 0.45]; }; // 찌른 자리
  function stick(id) {
    const a = mark[id], b = body(id), [x, y, h] = at(id), e = document.createElement('i'), old = b.querySelectorAll('.shaft'); if (!a) return; if (old.length > 2) old[0].remove();
    e.className = 'shaft'; e.style.left = a.p[0] - x + h / 2 + 'px'; e.style.top = a.p[1] - y + h * 0.965 + 'px'; b.append(e);
    e.animate([0, 7, -5, 3, -2, 0].map((d) => ({ transform: `rotate(${a.an + d}deg)` })), { duration: 420 / speed, fill: 'forwards' });
  }
  const pluck = () => document.querySelectorAll('.shaft').forEach((e) => { e.classList.add('off'); setTimeout(() => e.remove(), 400 / speed); });
  async function shoot(id, goals, again, miss) { // miss: 빗나갈 적들
    calm++;
    pose(id, 'raise'); await w(again ? 110 : 300);
    pose(id, 'draw'); snd('sfx_charge', 0.25); await move(id, ['translateX(6px)', 'translateX(-5px)', 'translateX(-6px)'], again ? 150 : 230, true);
    if (!again) await move(id, ['translateX(-6px)', 'translate(-7px, 1px)', 'translate(-6px, 0)', 'translate(-7px, 1px)'], 240, true);
    still(id); pose(id, 'attack'); settle(id, 560); snd('sfx_swing', 0.75); move(id, ['translateX(-6px)', 'translateX(-16px) rotate(-1.5deg)', 'none'], 260);
    els[id].querySelectorAll('.pic.on .bs').forEach((l) => l.animate([-9, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 240 / speed));
    const [x, y, h] = at(id), B = ARCH.attack.bow, from = [x + (B[0] / 640 - 0.5) * h + 40, y - h * 0.965 + (B[1] / 640) * h];
    await Promise.all(goals.map((g, i) => {
      const h = at(g)[2], c = chest(g), n = body(g).querySelectorAll('.shaft').length, off = miss && miss.includes(g), p = off ? [c[0] + 620, c[1] - h * 0.5] : [c[0] + h * (g === 'hound' ? 0.17 : -0.05) + [0, -13, 11][n % 3], c[1] - (g === 'hound' ? h * 0.07 : 0) + [0, -h * 0.09, h * 0.08][n % 3]];
      mark[g] = { p, an: (Math.atan2(p[1] - from[1], p[0] - from[0]) * 180) / Math.PI + (g === 'hound' && !off ? 30 : 0) }; return w(i * 45).then(() => { const f = fly('<i class="arrow"></i>', from, p, off ? 300 : 170); if (echo) [1, 2, 3, 4].forEach((k) => w(k * 26).then(() => fly(`<i class="arrow ghost" style="opacity:${0.75 - k * 0.14};--c:${gOf(id) ? GRADE[gOf(id)][1] : '#efe0bd'}"></i>`, from, p, 210))); return off ? w(170) : f; });
    }));
  }
  async function lunge(e, miss) {
    const id = e.who, l = T.living(S.foes).concat(S.foes);
    const goal = e.to || (l.find((f) => f.id === 'hound') || l[0]).id;
    pose(id, 'idle'); await move(id, ['none', 'translate(-14px, 2px) rotate(-4deg)'], 130, true); still(id);
    if (e.melee) { go(id, goal); if (e.all) { const p = at(id); put(id, p[0] + 40, 470, p[2], 640); } if (id === 'rogue') return stalk(id); if (HOLD[HERO[id].gear[0]].raise) pose(id, 'raise'); await move(id, ['none', 'translateY(-16px)', 'none'], 290); if (els[id].querySelector('.pic.on').dataset.p === 'raise') { await move(id, ['none', 'translate(-6px, 2px) rotate(-3deg)'], 110); snd('sfx_swing', 0.6); await arc(id, 0, () => { pose(id, 'attack'); move(id, ['translateX(-12px)', 'translateX(16px)', 'none'], 220); }); } else { snd('sfx_swing', 0.6); pose(id, 'attack'); streak(id, THRUST.knight); move(id, ['translateX(-34px)', 'translateX(22px)', 'none'], 220); } await w(70); if (id === 'priest') settle(id, 480); }
    else await shoot(id, e.all ? T.living(S.foes).concat(S.foes.filter((f) => f.dead && els[f.id] && !els[f.id].classList.contains('gone'))).map((f) => f.id) : [goal], 0, miss);
  }

  async function play(ev) {
    const my = token; let actor = null, foe = null, wave = 0, cov = []; app.classList.add('f-act');
    const back = async () => {
      echo = null; if (!actor) return; await lens.linger(); lens.end(); $('cam').style.transform = ''; retire(actor); cov.forEach((c) => retire(c.who));
      S.heroes.concat(S.foes).forEach((u) => { if (!u.dead) { els[u.id].classList.remove('brace'); pose(u.id, rest(u.id)); } });
      if (!T.find(S, actor).dead) put(actor, ...home(actor)); cov.forEach((c) => { els[c.to].classList.remove('safe'); if (!T.find(S, c.who).dead) put(c.who, ...home(c.who)); }); cov = []; actor = null; foe = null; cam(); await w(300);
    };
    // 이어지는 두 번째 공격도 몸을 당겼다 나간다
    const again = async (e, b) => {
      if (!b || !/^(hit|miss)$/.test(b.t) || b.to !== e.to) return;
      if (actor === 'rogue') { pose(actor, 'raise'); await w(110); stab(actor, 34); await w(70); }
      if (actor === 'archer') await shoot(actor, [e.to], 1, e.t === 'miss' ? [e.to] : null);
    };
    // 여럿을 치는 공격은 모두 한순간에 맞는다: 저마다의 타격을 앞으로 모으고, 쓰러지는 것도 뒤에 모은다
    ev = ev.slice(); const struck = (o) => /^(hit|miss)$/.test(o.t) && !o.dot;
    for (let k = 0; k < ev.length; k++) if (ev[k].t === 'use' && ev[k].atk) {
      const cut = ev.findIndex((o, i) => i > k && /^(use|foe|round)$/.test(o.t)), end = cut < 0 ? ev.length : cut, seg = ev.slice(k + 1, end), h = seg.filter(struck), f = seg.filter((o) => o.t === 'fall');
      if (h.length > 1 && new Set(h.map((o) => o.to)).size === h.length) { h.slice(0, -1).forEach((o) => { o.with = true; }); ev.splice(k + 1, seg.length, ...h, ...f, ...seg.filter((o) => !struck(o) && o.t !== 'fall')); }
    }
    // 한꺼번에 덮치는 적의 공격: 맞는 것이 모두 끝난 뒤에 쓰러진 사람을 비춘다
    for (let k = 0; k < ev.length; k++) if (ev[k].t === 'foe' && /^(slam|quake|ring)$/.test(ev[k].fx)) {
      const cut = ev.findIndex((o, i) => i > k && /^(use|foe|round)$/.test(o.t)), end = cut < 0 ? ev.length : cut, seg = ev.slice(k + 1, end), d = seg.filter((o) => o.t === 'door');
      const h = seg.filter((o) => o.t === 'hurt'), flat = h.length > 1 && !seg.some((o) => /^(cover|parry|blocked|dodge|roll)$/.test(o.t)), nx = (o) => o.t === 'next';
      const l = flat ? seg.filter(nx).concat(h.map((o, i) => (i < h.length - 1 ? Object.assign({}, o, { with: 1 }) : o)), seg.filter((o) => !nx(o) && !h.includes(o))) : seg; // 막은 사람이 없으면 모두 같은 순간에 맞는다
      ev = ev.slice(0, k + 1).concat(l.filter((o) => o.t !== 'door'), d, ev.slice(end));
    }
    for (let k = 0; k < ev.length; k++) {
      if (my !== token) return;
      const e = ev[k], n = ev[k + 1], last = !n || !/hit|miss|hurt|fall|blocked|cover|tag|next/.test(n.t);
      const q = foe && !/run|bite|punch/.test(foe.fx) && n && n.t === 'next'; // 충격이 번지는 동안은 짧게
      if (e.t === 'use') {
        const b = document.querySelector(`.own[data-own=${GEAR[e.gear].own}]`); b.classList.add('off');
        if (e.atk) { actor = e.who; const cut = ev.findIndex((o, i) => i > k && /^(use|foe|round)$/.test(o.t)); if (ev.slice(k + 1, cut < 0 ? ev.length : cut).some((o) => o.t === 'hit' && o.crit)) haunt(actor); { const sk = GEAR[e.gear].skills[e.i]; lens.zoom(actor, ev.slice(k + 1, cut < 0 ? ev.length : cut).filter((o) => /^(hit|miss)$/.test(o.t) && !o.dot && T.find(S, o.to).foe).map((o) => o.to).filter((x, i, l) => l.indexOf(x) === i), !(e.melee || sk.melee), ev.slice(k + 1, cut < 0 ? ev.length : cut).some((o) => o.t === 'fall' || (o.t === 'hit' && o.crit))); } await lunge(e, T.living(S.foes).concat(S.foes).map((f) => f.id).filter((g) => (ev.slice(k + 1).find((o) => o.to === g && /^(hit|miss)$/.test(o.t)) || {}).t === 'miss')); } else { snd('sfx_buff', 0.5); const s = GEAR[e.gear].skills[e.i], pray = SETS[e.who] && SETS[e.who].heal && /^(heal|choir|watch)/.test(s.fx); if (pray) pose(e.who, 'heal'); move(e.who, ['none', 'translateY(-10px)', 'none'], 240); await w(pray ? 420 : 120); }
      } else if (e.t === 'hit') {
        if (!e.dot) { await again(e, ev[k - 1]); lens.landed(e.to); }
        if (e.dot) { num(e.to, `${e.dot} −${e.n}`, 's'); snd('sfx_bleed', 0.5); } else { const arrow = e.kind === 'arrow'; fx(e.to, arrow ? 'arrow' : e.kind, arrow && mark[e.to] ? mark[e.to].p : e.kind === 'pierce' ? spot(actor, e.to) : null); if (arrow) stick(e.to); if (!up[e.to]) pose(e.to, 'hurt'); flash(e.to); if (actor === 'rogue' && HERO.rogue.gear[0] === 'w_sickle') { move(e.to, ['none', 'translateX(10px)', 'translateX(-34px) rotate(-3deg)', 'translateX(-20px)', 'none'], 520); if (T.living(S.foes).length) setTimeout(() => { if (actor === 'rogue') pose('rogue', 'raise'); }, 210 / speed); } else knock(e.to, e.crit ? 1.3 : 0.7); shake(e.crit ? 1.6 : 0.8); num(e.to, `−${e.n}${e.crit ? '!' : ''}`, e.crit ? 'crit' : ''); if (e.crit) snd('sfx_crit', 0.85); else if (e.kind === 'arrow') { snd('sfx_hit_blunt', 0.55); snd('sfx_hit_slash', 0.35); } else snd(`sfx_hit_${e.kind === 'blunt' ? 'blunt' : 'slash'}`, 0.85); if (e.link) num(e.to, '연계!', 's'); }
        life(e); if (e.with) continue; if (n && n.t === 'fall' && !e.dot) await finisher(n.to); else await w(last ? 620 : 230);
      } else if (e.t === 'miss') { await again(e, ev[k - 1]); lens.landed(e.to); num(e.to, '빗나감', 's'); snd('sfx_miss', 0.6); move(e.to, ['none', 'translateX(22px)', 'none'], 320); if (e.with) continue; if (n && n.t === 'fall') await finisher(n.to); else await w(last ? 560 : 240); }
      else if (e.t === 'tag') { num(e.to, e.text, 's' + (e.good ? ' good' : '')); if (/끊었다/.test(e.text)) { up[e.to] = false; pose(e.to, 'hurt'); shake(2); snd('sfx_interrupt', 0.8); } else if (/막/.test(e.text)) { if (HERO[e.to]) pose(e.to, 'guard'); snd('sfx_guard', 0.6); } await w(last ? 520 : 160); }
      else if (e.t === 'coin') { snd('sfx_dice', 0.7); await say('동전이 돈다…', 750); num(e.to, e.win ? '앞면! 행동력 +3' : '뒷면', e.win ? 'good' : 's'); snd(e.win ? 'sfx_loot' : 'sfx_deny', 0.6); await w(650); }
      else if (e.t === 'move') { snd('sfx_move', 0.6); place(); await move(e.to, ['none', 'translateY(-18px)', 'none'], 320); }
      else if (e.t === 'heal') { els[e.to].classList.remove('door'); life(e); if (e.to !== 'priest') pose(e.to, 'idle'); num(e.to, `+${e.n}`, 'good'); INK.heal($('cam'), ...at(e.to), speed); snd('sfx_heal', 0.7); if (e.up) num(e.to, '사경에서 벗어났다', 's good'); await w(n && /heal|tag/.test(n.t) ? 200 : 650); }
      else if (e.t === 'fall') { const l = [e.to]; while (ev[k + 1] && ev[k + 1].t === 'fall') l.push(ev[++k].to); await Promise.all(l.map((x) => sink(x))); }
      else if (e.t === 'foe') {
        await back(); if (!foe) pluck(); actor = e.who; foe = e; wave = 0;
        if (e.idle) { num(e.who, e.n, 's'); if (e.idle === 'rally') { snd('foe_bell', 0.6); pose(e.who, 'attack'); await move(e.who, ['none', 'rotate(6deg)', 'rotate(-5deg)', 'none'], 420); } if (e.idle === 'charge') { up[e.who] = true; pose(e.who, 'windup'); snd('sfx_charge', 0.7); shake(0.8); } await w(620); continue; }
        { const end = ev.findIndex((o, i) => i > k && /^(use|foe|round)$/.test(o.t)); cov = ev.slice(k + 1, end < 0 ? ev.length : end).filter((o, i, l) => o.t === 'cover' && l.findIndex((p) => p.t === 'cover' && p.who === o.who && p.to === o.to) === i); }
        if (e.to.length) { { const stop = ev.findIndex((o, i) => i > k && /^(use|foe|round)$/.test(o.t)); lens.zoom(e.who, e.to.slice(), e.fx === 'ring', up[e.who] || ev.slice(k + 1, stop < 0 ? ev.length : stop).some((o) => /^(door|parry|fall)$/.test(o.t))); } cov.forEach((c) => lens.join(c.who)); }
        await strike(e, cov);
      } else if (e.t === 'next') { if (/run|bite/.test(foe.fx)) await pounce(foe.who, (cov.find((o) => o.to === e.to) || { who: e.to }).who); wave++; }
      else if (e.t === 'whiff') { num(e.who, '아무도 없다!', 's'); snd('sfx_miss', 0.6); await w(800); }
      else if (e.t === 'cover') {  snd('sfx_guard', 0.7); const [x, y] = at(e.to), [, , h] = at(e.who); put(e.who, x + 92, y + 6, h, y + 7); pose(e.who, 'guard'); await w(cov.length ? 60 : 240); }
      else if (e.t === 'parry') await parry(e);
      else if (e.t === 'dodge') { num(e.to, '피했다', 's good', 0.25); await w(420); }
      else if (e.t === 'bad') { num(e.to, e.text, 's bad'); if (e.bad === 'deaf') snd('foe_bell', 0.4); else snd('sfx_deny', 0.6); if (e.bad === 'pin') move(e.to, ['none', 'translateX(16px) rotate(3deg)', 'translateX(-6px)', 'translateX(10px) rotate(2deg)', 'none'], 420); await w(520); }
      else if (e.t === 'blocked') { lens.landed(e.to); pose(e.to, 'guard'); num(e.to, '막았다', 's good'); { const [x, y, h] = at(e.to); INK.spark($('cam'), x + h * 0.32, y - h * 0.48, h * 0.75, speed); } snd('sfx_guard', 0.7); knock(e.to, 0.5); await w(q ? 0 : 480); }
      else if (e.t === 'hurt') { lens.landed(e.to); els[e.to].classList.remove('brace'); if (e.wall) { const [x, y, h] = at(e.to); INK.spark($('cam'), x + h * 0.32, y - h * 0.48, h * 0.75, speed); } else if (foe && foe.fx === 'bite') bite(e.to); else if (foe && foe.fx === 'ring') CAST.hit($('cam'), 'sound', at(e.to), speed); else fx(e.to, e.kind); pose(e.to, e.wall ? 'guard' : 'hurt'); if (!e.wall) flash(e.to); knock(e.to, e.wall ? 0.4 : wave > 1 ? 0.7 : 1.3); shake(e.wall ? 0.5 : wave > 1 ? 0.7 : 1.4); num(e.to, `−${e.n}`, '', foe && foe.fx === 'bite' ? 1.06 : 0); snd('sfx_hurt', wave > 1 ? 0.5 : 0.85); life(e); if (e.with) continue; await w(q ? 0 : last ? 700 : 260); }
      else if (e.t === 'door') { els[e.to].classList.add('door'); bar(els[e.to], 0, '사경'); if (foe && !T.find(S, foe.who).dead) { retire(foe.who); put(foe.who, ...home(foe.who)); els[foe.who].style.transition = 'none'; pose(foe.who, rest(foe.who)); } await w(260); /* 때린 적은 물러나 쓰러진 사람이 보이게 한다 */ pose(e.to, 'kneel'); cam(e.to, 1); snd('sfx_heart_attack', 0.8); await banner('사경', '#ff5a3c', 1500); if (!tip || tip < 3) { tip = 3; await say('맞을 때마다 죽을 수 있다. 치료하면 벗어난다', 2400); } cam(); await w(200); }
      else if (e.t === 'roll') { await lens.linger(); lens.end(); knock(e.to, 0.6); shake(1); await roll(e); }
      else if (e.t === 'die') { lens.end(); await die(e.to); }
      if (e.t === 'round') await back();
    }
    await back(); if (my === token) { place(); app.classList.remove('f-act'); }
  }
  // 쓰러뜨린 순간: 맞은 채로 잠깐 멈추고 살짝 다가간다
  async function finisher(id) { const x = at(id)[0]; lens.punch(1.07, `translateX(${Math.max(-45, 560 - x)}px) scale(1.09)`); shake(1.6); await w(460); }
  // 적이 스러진다: 앞으로 무너지며 먹빛으로 물들고, 먹 부스러기가 되어 흩어진다
  async function sink(id) {
    const [x, y, h] = at(id), b = body(id); snd('sfx_foe_die', 0.8); pose(id, 'hurt'); els[id].classList.add('dying'); await move(id, ['none', 'translate(6px, 10px) rotate(7deg)'], 260, true); shake(1); snd('sfx_hit_blunt', 0.35);
    b.animate([{ filter: 'brightness(1)', opacity: 1 }, { filter: 'brightness(.3)', opacity: 1, offset: 0.45 }, { filter: 'brightness(.16)', opacity: 0 }], { duration: 900 / speed, fill: 'forwards' });
    b.animate([{ transform: 'translate(6px, 10px) rotate(7deg)' }, { transform: 'translate(14px, 34px) rotate(11deg) scale(1.02, .9)' }], { duration: 900 / speed, fill: 'forwards', easing: 'ease-in' });
    for (let i = 0; i < 18; i++) { const e = document.createElement('i'), a = (i * 137) % 100 / 100, c = (i * 61) % 100 / 100, z = 7 + (i * 5) % 13; e.className = 'speck'; e.style.cssText = `left:${x - h * 0.32 + a * h * 0.64}px;top:${y - h * (0.12 + c * 0.66)}px;width:${z}px;height:${z * 0.8}px`; $('cam').append(e); e.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 0, transform: `translate(${30 + a * 70}px, ${-60 - c * 90}px) rotate(${a * 200}deg) scale(.5)` }], { duration: 900 / speed, delay: (260 + (1 - c) * 260) / speed, fill: 'both' }).onfinish = () => e.remove(); }
    await w(950); els[id].classList.add('gone'); await w(120);
  }
  // 받아치기: 맞는 순간 멈췄다가 갈래마다 다르게 되돌려준다
  async function parry(e) {
    const id = e.to, foe = e.foe, [x, y, h] = at(id); pose(id, 'guard'); snd('sfx_guard', 1); snd('sfx_crit', 0.5);
    const g = document.querySelector(`.own[data-own=${GEAR[e.gear].own}]`); if (g) { g.classList.add('save'); setTimeout(() => g.classList.remove('save'), 1100 / speed); }
    lens.back(); lens.punch(1.06, `translateX(${Math.max(-90, Math.min(50, 330 - x))}px) scale(1.06)`); num(id, '받아치기!', 'crit', 0.98);
    if (e.way === 'bite') { // 물리는 자리에 그림자만 남기고 빠진다
      ghost(id, 0, 0.9, 620); snd('sfx_move', 0.7); await move(id, ['none', 'translate(-86px, -26px) rotate(-6deg)', 'translate(-70px, 0)'], 260, true); bite(id); await w(200); pose(id, 'raise'); await w(170); still(id); return;
    }
    INK.spark($('cam'), x + h * 0.34, y - h * 0.5, h * 0.95, speed); flash(id); shake(2); await w(260);
    if (e.way === 'sweep') { const c = chest(foe), from = [x + h * 0.2, y - h * 0.62]; pose(id, 'raise'); await w(150); pose(id, 'draw'); await w(130); pose(id, 'attack'); snd('sfx_swing', 0.8); mark[foe] = { p: c, an: (Math.atan2(c[1] - from[1], c[0] - from[0]) * 180) / Math.PI }; await fly('<i class="arrow"></i>', from, c, 130); }
    else if (e.way === 'sound') { pose(id, 'heal'); const [a, c, q] = at(id); await CAST.shot($('cam'), 'sound', [a + q * 0.34, c - q * 0.5], at(foe), speed); CAST.hit($('cam'), 'sound', at(foe), speed); knock(foe, 1); await w(380); }
    else { await move(id, ['none', 'translateX(-10px)', 'translateX(34px) rotate(3deg)', 'none'], 240); }
  }
  // 버티는 순간. 처음 한 번은 까닭을 하나씩 보여 주고, 다음부터는 짧게
  async function roll(e) {
    const long = rolled++ === 0, my = token; cam(e.to, 1); snd('sfx_breath_in', 0.7);
    document.querySelectorAll('.own').forEach((o) => (o.style.opacity = o.dataset.own === e.to ? 1 : 0.15)); await w(long ? 620 : 320);
    await DICE.toss(e, { box: app, title: `${who(e.to)}, {N} 이상이면 버틴다`, why: e.parts.slice(1).filter((p) => p.n * e.plus > 0).slice(0, 3).map((p) => p.t).join(' · '), speed, long, live: () => my === token, snd: (n) => { if (n === 'throw') snd('sfx_dice', 0.7); else if (n === 'land') snd('sfx_hit_blunt', 0.25); } }); shake(1.2);
    if (e.live) {
      const g = e.why && e.why.img && GEAR[e.why.img] && document.querySelector(`.own[data-own=${GEAR[e.why.img].own}]`); if (g) g.classList.add('save');
      snd('sfx_virtue', 0.8); hint(e.why ? e.why.say : `${ga(who(e.to))} 이를 악물고 버텼다`); await banner('버텼다', '#ffd25e', long ? 1900 : 1300); hint(''); if (g) g.classList.remove('save');
      cam();
    }
    document.querySelectorAll('.own').forEach((o) => (o.style.opacity = ''));
  }
  const scene = (n) => { app.dataset.scene = n || 'ruin'; }; scene(); ['bg_shallow', 'bt_ruin'].forEach((n) => { new Image().src = `${A}scene/${n}.jpg`; });
  async function die(id) {
    const H = HERO[id], G = GEAR[H.gear[0]], [x, y, h] = at(id), el = els[id], u = T.find(S, id); snd('sfx_dead', 0.9); pose(id, 'hurt');
    el.querySelector('.b').animate([{ transform: 'none' }, { transform: 'translate(-30px, 10px) rotate(-74deg)' }], { duration: 700 / speed, fill: 'forwards' }); await w(500); el.classList.add('gone'); await w(350);
    const s = document.createElement('div'); s.className = 'stuck'; s.style.cssText = `left:${x - 75}px;top:${y - 155}px;z-index:${y - 1}`; s.innerHTML = icon(H.gear[0]); s.firstChild.style.transform = 'rotate(155deg)'; $('stage').append(s);
    s.animate([{ transform: 'translateY(-240px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240 / speed, easing: 'ease-in' }); await w(240); shake(); snd('sfx_hit_blunt', 0.8);
    u.end = u.held ? `${['', '한', '두', '세', '네', '다섯'][Math.min(5, u.held)]} 번은 버텼지만, 다음 고비에 쓰러졌다` : '첫 고비를 넘기지 못했다';
    $('log').innerHTML = `${icon(H.gear[0])}<h3>${G.name}</h3>${H.past ? H.past + '<br>' : ''}<b>${H.nth}대 ${H.name}</b> · 탐험 ${H.trips}<br><em>${u.end}</em>`; $('log').style.display = 'block'; hint('사람은 떠나고, 장비는 남았다'); await w(2600); $('log').style.display = 'none'; hint(''); cam(); await w(200);
  }
  // ---------- 처음과 끝 ----------
  function box(html) { const b = document.createElement('div'); b.id = 'box'; b.innerHTML = `<div>${html}</div>`; app.append(b); return b; }
  async function over() {
    if (!S.over) return false; lock(true); await w(500); if (tale) { done(); return true; } snd(S.over === 'win' ? 'sfx_goal' : 'sfx_heart_attack', 0.8);
    const b = box(`<h1>${S.over === 'win' ? '이겼다' : '모두 쓰러졌다'}</h1><div>${S.round}턴 · 죽을 고비 ${S.rolls}번 중 ${S.saved}번 버팀</div><table>${S.heroes.map((h) => `<tr><td>${icon(HERO[h.id].gear[0])}</td><td><b>${GEAR[HERO[h.id].gear[0]].name}</b><br>${HERO[h.id].nth}대 ${h.name}</td><td>${h.dead ? h.end : h.door ? '사경에 빠진 채 업혀 돌아왔다' : h.held ? `고비를 ${h.held}번 버티고 살아 돌아왔다` : '무사히 돌아왔다'}</td></tr>`).join('')}</table><button id="re">다시 하기</button><button id="wp">무기 바꾸기</button><a href="index.html">본 게임으로</a>`);
    b.querySelector('#re').onclick = () => start(); b.querySelector('#wp').onclick = () => { b.remove(); pickArm(); }; return true;
  }
  function start(amb) { token++; sel = null; busy = false; app.classList.remove('picking', 'busy'); const q = new URLSearchParams(location.search).get('seed'); S = T.create(q ? +q : (Date.now() ^ (Math.random() * 1e9)) >>> 0, ...Object.values(wear)); up = {}; build(); if (tip < 1) tip = 1; draw(); if (amb === true || (!q && Math.random() < 0.2)) surprise(); else brief('빛나는 무기 가운데 하나를 누르세요', 5000); }
  // 기습: 사냥개가 먼저 달려든다
  async function surprise() { const my = token; lock(true); snd('sfx_heart_attack', 0.6); await w(350); await banner('기습', '#ff8a4a', 1300); if (my !== token) return; const ev = T.ambush(S); await play(ev); if (my !== token) return; lock(false); brief('기습당했다! 이제 우리 차례다', 3200); }
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));
  // 처음: 네 사람의 무기를 고른다. 고르면 모습도 바뀐다
  function pickArm(first) {
    const b = box(`<h1>${first ? '전투 체험판' : '무기 고르기'}</h1><div class="arms"><div class="ml"><div class="tab">${Object.keys(wear).map((h) => `<button data-h="${h}">${HERO[h].name}</button>`).join('')}</div><div class="me"></div></div><div class="wl"></div></div><ul><li><b>1.</b> <b>장비</b> → 기술 → <b>대상</b> 순서로 누른다. 한 차례에 <b>행동력 4</b>를 나눠 쓴다.</li><li><b>2.</b> 적이 <b>어느 줄</b>을 노리는지만 보인다. 적을 눌러 <b>특징</b>을 읽고, 누구를 노릴지 짐작해서 막는다.</li><li><b>3.</b> 체력이 0이 되면 <b>사경</b>. 행동력이 하나 줄고, 맞을 때마다 죽거나 버틴다.</li></ul><button id="st">시작</button><button id="am">기습당한 채 시작</button>`);
    let t; const m = b.querySelector('.me'), tap = (l, f) => b.querySelectorAll(l).forEach((x) => (x.onclick = () => { f(x.dataset); snd('sfx_click', 0.4); show(); }));
    const show = () => {
      const now = wear[who1], steps = [['idle', 350], ...(HOLD[now].raise ? [['raise', 480]] : []), ...(who1 === 'archer' ? [['draw', 520]] : []), ['attack', 700], ['idle', 0]];
      b.querySelector('.wl').innerHTML = Object.keys(T.ARMS).filter((id) => GEAR[id].own === who1).map((id) => `<button data-w="${id}" class="${id === now ? 'on' : ''}">${icon(id)}<span><b>${GEAR[id].name}</b><small>${T.ARMS[id].note}</small></span></button>`).join('') + `<div class="gr">${GRADE.map(([n, c], i) => `<button data-r="${i}" class="${i === grade ? 'on' : ''}" style="--c:${c}">${n}</button>`).join('')}</div>`;
      b.querySelectorAll('[data-h]').forEach((x) => x.classList.toggle('on', x.dataset.h === who1));
      tap('[data-w]', (d) => { wear[who1] = d.w; }); tap('[data-r]', (d) => { grade = +d.r; });
      m.innerHTML = [...new Set(steps.map((x) => x[0]))].map((p) => rig(now, p)).join(''); clearTimeout(t);
      const go1 = (i) => { [...m.children].forEach((x) => x.classList.toggle('on', x.dataset.p === steps[i][0])); if (steps[i + 1]) t = setTimeout(() => go1(i + 1), steps[i][1]); }; go1(0);
    };
    tap('[data-h]', (d) => { who1 = d.h; }); show();
    b.querySelector('#st').onclick = () => { music(); start(); }; b.querySelector('#am').onclick = () => { music(); start(true); };
  }
  // ---------- 이야기가 쓰는 손잡이 (trial1-story.js) ----------
  const kit = {
    T, GEAR, HERO, A, app, $, w, snd, icon, rig, pose, put, home, place, move, shake, banner, hint, brief, num, lock, draw, build, music, box, pickArm, GRADE,
    get S() { return S; }, get els() { return els; }, get width() { return W; }, get speed() { return speed; },
    // 새 판을 차린다. foes: 나올 적, set: 판을 고치는 함수
    stage(o) { scene(o.scene); token++; sel = null; tale = true; tip = 3; app.classList.remove('picking', 'busy'); S = T.create(o.seed || 1, ...o.arms); S.safe = true; S.foes = S.foes.filter((f) => o.foes.includes(f.id)); if (o.set) o.set(S); up = {}; build(); lock(true); },
    // 정해 준 한 가지만 누르게 하고 끝나기를 기다린다. 아무것도 없으면 마음대로
    must(x) { drop(); guide = x || null; lock(false); hint(lesson()); return new Promise((r) => { waiter = r; }).then(() => { guide = null; hint(''); draw(); }); },
    grades(g) { grades = g; }, leave() { scene(); tale = false; grades = null; guide = null; waiter = null; tip = 0; },
  };
  S = T.create(1); build(); fit(); busy = true;
  window.addEventListener('load', () => (window.TRIAL1_STORY && !new URLSearchParams(location.search).get('seed') ? window.TRIAL1_STORY.menu() : pickArm(true)));
  window.TRIAL1_UI = { kit, get S() { return S; }, get busy() { return busy; }, set state(f) { f(S); place(); draw(); } };
})();
