// 전투 화면. 규칙은 battle.js가 정하고, 여기서는 사건을 차례로 보여 주고 무엇을 할지 묻는다.
// 그림자 뿌리(shadow root) 안에 그려서 체험판의 모양(style-trial1.css)을 그대로 쓰고 다른 화면과 섞이지 않는다.
(function (root) {
  const YD = root.YD, D = YD.data, B = YD.battle, Lab = YD.lab, G = YD.gear, S = YD.sound, FX = YD.fx, { josa } = YD.util, { HOLD, ARCH, GRADE, GLOW, rig, poses } = root.RIG, RIG = root.RIG, INK = root.INK, WEAR = root.WEAR;
  const V = (((document.currentScript || {}).src || '').match(/\?v=\d+/) || [''])[0]; // 새 판을 올렸을 때 옛 모양이 남지 않게
  const LIT = YD.lit, A = 'assets/', esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const host = document.createElement('div'); host.id = 'fight'; host.hidden = true; document.body.insertBefore(host, document.getElementById('toast'));
  // 고를 때 처음 쓰는 그림은 미리 받아 둔다(웹에서 칸이 비어 보이지 않게)
  ['w_row_on.webp', 'w_sel.webp', 'w_mark1.webp', 'w_mark2.webp', 'w_main.webp', 'deck.webp', 'shield.webp'].forEach((f) => { new Image().src = 'assets/ui/' + f; });
  const sh = host.attachShadow({ mode: 'open' }); sh.innerHTML = '<link rel="stylesheet" href="style-trial1.css' + V + '"><link rel="stylesheet" href="style-fight.css' + V + '"><link rel="stylesheet" href="style-fight2.css' + V + '"><link rel="stylesheet" href="style-fan.css' + V + '"><link rel="stylesheet" href="style-giant.css' + V + '"><link rel="stylesheet" href="style-lit.css' + V + '"><div id="app"></div>'; YD.glue.watch(sh);
  const app = sh.getElementById('app'), $ = (id) => sh.getElementById(id), all = (q) => [...sh.querySelectorAll(q)];
  let cur = ''; // 아래 판에 기술이 놓인 사람
  let run = null, b = null, token = 0, W = 1280, els = {}, shown = {}, sel = null, busy = true, open = null, waiter = null, echo = null, calm = 0, tint = 0, rolls = 0, bossX = {}, fresh = false; // fresh: 막 열린 전투라 우리 턴이 아직 한 번도 오지 않았다
  const mark = {};
  let under = false; // 멎은 먹 화면(glass.js)이 덮여 있다: 아래에서 남은 일은 얼른 끝낸다
  const ms = (n) => n / FX.speed / (under ? 90 : 1), w = (n) => new Promise((r) => setTimeout(r, ms(n)));
  const It = YD.items; let bag = null;
  const icon = (id) => `<img src="${A}icons/${(D.ICON || {})[id] || id}.webp" alt="" draggable="false">`, dia = (n) => '<i class="d"></i>'.repeat(n);
  const unit = (id) => (b && B.find(b, id)) || (els[id] && els[id].u), hero = (u) => u.side === 'hero', kin = (u) => D.FOES[u.key] || {};
  const squad = () => !!(b.sq && b.sq.on);

  // ---------- 화면 맞춤 ----------
  function fit() {
    const iw = host.clientWidth, ih = host.clientHeight; if (!iw) return;
    W = Math.round(Math.max(1280, Math.min(1560, (iw / ih) * 720)));
    const k = Math.min(iw / W, ih / 720);
    app.style.setProperty('--w', W + 'px'); app.classList.toggle('wide', W > 1470); app.style.transform = `translate(${(iw - W * k) / 2}px, ${(ih - 720 * k) / 2}px) scale(${k})`;
    if (b && els) { place(); if (!busy) labels(); }
  }
  new ResizeObserver(fit).observe(host);

  // ---------- 무기와 모습 ----------
  // 피가 흐르는 자리(그림의 %): 아군은 왼쪽 어깨, 적은 오른쪽 어깨. 그림의 윤곽에서 잰 값이다
  const SHOULDER = { bell: [73, 31], bloom: [62, 34], boss: [77, 32], captain: [75, 32], conductor: [75, 32], f_cart: [78, 54], f_chain: [67, 37], f_collector: [81, 32], f_crab: [76, 60], f_hand: [72, 34], f_pot: [66, 48], foreman: [81, 32], g_arm: [50, 32], gardener: [71, 32], hound: [73, 52], miner: [69, 45], moth: [78, 41], p_blade: [81, 33], p_chief: [81, 33], p_lance: [81, 33], sailor: [54, 36], scale: [71, 56], shell: [71, 37], spider: [79, 55], t_beast: [73, 33], t_human: [81, 33], t_sea: [78, 33], f_guest: [66, 32], f_lamp: [64, 31], p_lamp: [66, 32], wax: [61, 32], weight: [61, 44], archer: [32, 32], brawler: [34, 32], gate: [32, 32], h_hound: [25, 32], h_mask: [42, 32], hook: [36, 32], knight: [33, 32], lamp: [41, 32], priest: [41, 32], rogue: [42, 32], sew: [38, 32], tuner: [38, 32] };
  const PLAIN = { musa: 'w_musa', knight: 'w_great', rogue: 'w_twin', archer: 'w_long', priest: 'w_bell' };
  // 무기를 따로 그려 둔 사람이면 그 무기의 이름, 아니면 ''
  function armOf(u) {
    if (!hero(u) || Lab.skinOf(run, u) || (u.key === 'h_mask' && u.st && u.st.mask)) return ''; // 탈을 쓴 모습은 통째로 그려 둔 그림을 쓴다
    const it = u.gear && u.gear.w, w0 = it ? it.b : PLAIN[u.key] || RIG.first(u.key);
    return w0 && RIG.can(u.key, w0) ? w0 : '';
  }
  const gOf = (id) => { const u = unit(id), it = u && u.gear && u.gear.w; return it ? it.r : 0; };
  const KNEEL = ['archer', 'priest', 'rogue'], GIANT = ['f_giant', 'j_pillar'];
  function pics(u) {
    if (BIG.own(u)) return BIG.pics(u);
    if (u.corpse) return `<img class="pic on" data-p="idle" alt="" src="${A}fx/${u.corpse > 1 ? 'corpse' : 'corpse2'}.webp">`;
    const wp = armOf(u); if (wp) return poses(u.key, wp).map((p) => rig(wp, p, gOf(u.uid), u.key)).join('');
    const t = document.createElement('div'); t.innerHTML = YD.art.figure(u);
    [...t.children].forEach((i) => { const c = i.className; i.dataset.p = (/attack/.test(c) ? 'attack' : /hurt/.test(c) ? 'hurt' : 'idle') + (/\bon\b/.test(c) ? '_on' : ''); i.className = 'pic'; });
    if (!hero(u) && WEAR.FOES.includes(u.key)) t.insertAdjacentHTML('beforeend', [1, 2].map((n) => ['idle', 'attack', 'hurt'].concat(GIANT.includes(u.key) ? ['windup', 'slam'] : []).map((p) => `<img class="pic" data-p="${p}~${n}" alt="" src="${A}foes/worn/${u.key}_${n}_${p}.webp">`).join('')).join(''));
    if (!hero(u)) { const l = kin(u).skills || []; CAST.warm(l.concat(l.map((k) => (D.FOE_SKILLS[k] || {}).charge)).filter(Boolean)); }
    if (GIANT.includes(u.key)) t.insertAdjacentHTML('beforeend', ['windup', 'slam'].map((p) => `<img class="pic" data-p="${p}" alt="" src="${A}foes/${u.key}_${p}.webp">`).join(''));
    if (KNEEL.includes(u.key) && !Lab.skinOf(run, u)) t.insertAdjacentHTML('beforeend', `<img class="pic" data-p="kneel" alt="" src="${A}chars/${u.key}_kneel.webp">`);
    return t.innerHTML;
  }
  // 기술마다 다른 자세(rig2.js의 ACT). swap: 지금 움직이는 사람이 치켜들 때와 칠 때 대신 쓸 자세와 움직임
  let swap = null;
  function swapFor(u, skill) { const l = hero(u) && armOf(u) && (RIG.ACT[u.key] || {})[skill]; swap = l ? { id: u.uid, raise: l[0], attack: l[1], how: l[2] } : null; return swap; }
  const drawn = (id, p) => !!(els[id] && p && els[id].querySelector(`.b .pic[data-p="${p}"]`));
  const look = (u) => (u.corpse ? 'c' + u.corpse : armOf(u) || 'x'); // 달라지면 그림을 다시 만든다
  function pose(id, p) {
    const el = els[id]; if (!el) return;
    if (echo === id && p === 'attack') { ghost(id, -14, 0.6, 480); setTimeout(() => { if (echo === id) (armOf(unit(id)) && unit(id).key === 'archer' ? [0.35] : [1, 2, 3]).forEach((i) => ghost(id, -62 * i, 0.72 - i * 0.16, 400 + i * 90)); }, ms(20)); }
    const l = [...el.querySelectorAll('.b .pic')], u = unit(id), has = (q) => l.some((i) => i.dataset.p === q);
    if (u && u.st && u.st.mask && has(p + '_on')) p += '_on';
    if (p === 'idle') el.classList.remove('veil');
    if (BIG.own(u)) { el.dataset.pose = p; p = BIG.pose(u, p); l.forEach((i) => i.classList.toggle('on', i.dataset.p === p)); return; }
    el.dataset.pose = p; // 부른 자세의 이름. 다친 정도와 쓰는 기술에 따라 그림만 달라진다
    if (swap && swap.id === id && has(swap[p])) p = swap[p];
    if (p === 'idle' && el.dataset.wear === '3' && has('low')) p = 'low'; else if (p === 'idle' && el.dataset.back && has('back')) p = 'back'; else if (p === 'idle' && el.dataset.worst === '3' && has('torn')) p = 'torn'; else if (has(`${p}~${el.dataset.wear}`)) p += '~' + el.dataset.wear;
    if (!has(p)) p = u && u.st && u.st.mask && has('idle_on') ? 'idle_on' : 'idle';
    l.forEach((i) => i.classList.toggle('on', i.dataset.p === p));
  }
  const rest = (u) => (BIG.on() && BIG.held(u.uid) || !hero(u) && !u.corpse && u.st && u.st.reel ? 'hurt' : u.charging && !u.charging.broken ? 'windup' : els[u.uid].classList.contains('door') ? 'kneel' : u.key === 'musa' && u.st && u.st.high ? 'raise' : hero(u) && b.sq && b.sq.still && b.sq.still[u.uid] ? 'guard' : 'idle');

  // ---------- 자리 ----------
  const HS = [[], [535, 415], [405, 540], [262, 408], [128, 540]], FAR_OFF = 0.85; // 레이드: 카메라가 뒤로 물러난 만큼 우리를 작게 그린다
  // 적의 자리: 머릿수에 맞춰 오른쪽 끝까지 고르게 벌린다. 싸우는 동안 가장 많았던 때를 기준으로 삼아, 하나가 쓰러져도 남은 적이 새로 벌어지지 않게 한다
  let most = { b: null, n: 0 };
  function lane(k) {
    const n = Math.min(4, b.foes.reduce((s, f) => s + B.sizeOf(f), 0)); if (most.b !== b) most = { b, n }; else most.n = Math.max(most.n, n);
    const x0 = 722 + (W - 1280) * 0.6, step = Math.min(225, (W - 110 - x0) / Math.max(1, most.n - 1)), i = Math.min(4, Math.max(1, k)) - 1; return [x0 + step * i, i % 2 ? 408 : 542];
  }
  function home(u) {
    if (BIG.own(u)) return BIG.home(u); if (hero(u) && BIG.on() && BIG.held(u.uid)) return BIG.cage();
    if (hero(u)) { const r = Math.max(1, Math.min(4, B.rankOf(b, u))), [x, y] = HS[r], back = BIG.on() && r < 3 ? Math.max(0, 55 - (W - 1280) * 0.2) : 0; /* 좁은 화면의 레이드: 붙잡힌 사람과 앞 열이 겹치지 않게 */ return [x + (W - 1280) * 0.2 - back, y, (150 + y * 0.155) * (BIG.on() ? FAR_OFF : 1)]; }
    const n = B.sizeOf(u), r = Math.max(1, B.rankOf(b, u)), a = lane(r), z = lane(r + n - 1);
    const big = u.boss || kin(u).big && !kin(u).still, y = n > 1 ? 528 : a[1];
    return [(a[0] + z[0]) / 2, y, n > 2 ? 440 : n > 1 ? 335 : kin(u).still ? 185 : big ? 290 : 148 + y * 0.155];
  }
  function put(id, x, y, h, z) { const e = els[id]; if (!e) return; e.style.cssText = `left:${x - h / 2}px;top:${y - h * 0.965}px;width:${h}px;height:${h}px;--z:${Math.round(z || y)};--ax:${e.ax}%;--ay:${e.ay}%`; e.z = Math.round(z || y); e.pos = [x, y, h]; lens.moved(id); }
  function place() { units().forEach((u) => { if (els[u.uid]) { put(u.uid, ...home(u)); els[u.uid].classList.toggle('rear', els[u.uid].pos[1] < 470); if (BIG.own(u)) BIG.fix(u); } }); }
  let dry = false; const tagsOf = (u) => (dry ? [] : YD.ui.tags(u)); // dry: 켤 때 차리는 연습용 싸움. ui.js는 아직 이 싸움을 모른다
  const units = () => b.heroes.concat(b.foes), at = (id) => els[id].pos;

  // ---------- 그리기 ----------
  const SCENE = { raid: 'deep', nail: 'deep', well: 'shallow' }, SCENES = ['shallow', 'archive', 'pump', 'salt', 'garden', 'chapel', 'ship', 'deep'];
  const sceneOf = (r) => (r.dream ? r.dream.scene : SCENES.includes(r.expedition) ? r.expedition : SCENE[r.expedition] || (r.well ? 'shallow' : 'deep'));
  function build() {
    const sc = sceneOf(run);
    app.className = ''; app.dataset.scene = 'main';
    app.innerHTML = `${GLOW}<div id="cam"><div id="bg">${LIT.has(sc) ? LIT.room(sc, A) : `<b class="wall" style="background-image:url(${A}scene/bg_${sc}.jpg)"></b><b class="floor" style="background-image:url(${A}scene/bg_${sc}.jpg)"></b><b class="wall soft" style="background-image:url(${A}scene/bg_${sc}_s.jpg)"></b><b class="floor soft" style="background-image:url(${A}scene/bg_${sc}_s.jpg)"></b>`}<i class="lamp"></i><i class="shade"></i><div class="motes">${Array.from({ length: 10 }, (_, i) => `<i style="left:${(i * 37 + 9) % 97}%;top:${30 + ((i * 29) % 60)}%;--s:${3 + (i % 4)}px;animation-duration:${7 + (i % 5) * 1.6}s;animation-delay:${-i * 1.7}s"></i>`).join('')}</div></div><div id="dim"></div><div id="stage"><div id="veil"></div>${LIT.mist(sc)}</div></div>
      <div id="top"><button id="menu" aria-label="메뉴" aria-expanded="false"><i></i><i></i><i></i></button><span id="lt"></span><span id="rd"></span><div id="more" hidden><button data-m="set">설정</button><button data-m="log">기록</button>${run.dream ? '<button data-m="dream">버프</button>' : ''}<button data-m="help">도움말</button><span>${YD.VERSION}</span></div></div>
      <button id="pow"></button><button id="end">턴 종료</button><div id="hand">${FAN.shell(`<button id="bag" aria-label="배낭">${icon('x_bag')}<b></b></button><button id="flee" aria-label="도망">${icon('x_flee')}<b>도망</b></button>`)}</div><div id="ban"></div><div id="sign" role="status"></div><div id="cap" role="status"></div><div id="plates"></div>
      <div id="log"></div>`;
    els = {}; shown = {}; app.dataset.phase = ''; if (BIG.on()) BIG.open();
    app.onclick = (v) => { const on = (q) => v.composedPath().some((x) => x.matches && x.matches(q)); if (open && !on('.un')) { open = null; if (!busy) draw(); } if (!on('#menu, #more')) menu(false); if (!on('#end')) FAN.calm($('end')); if (!busy && (sel || bag) && !on('.un, #hand, #end, #top')) back(); };
    $('hand').onclick = (v) => { const e = v.target.closest('.own'), k = v.target.closest('.rd'); if (e) choose(e.dataset.own); else if (k) press(k.dataset.k); };
    $('lt').onclick = () => { if (!busy) { const L = B.lightOf(run.light); brief(`${L.name}. ${L.info}`, 3200); } };
    $('end').onclick = finish; $('pow').onclick = () => { if (busy) return; S.play('click'); brief('네 명이 나눠 쓰는 힘이에요. 턴마다 다시 차요.', 3600); };
    $('flee').onclick = flee;
    $('bag').onclick = () => { if (busy) return; if (!Lab.on(run, 'tools')) return bag ? (S.play('click'), drop()) : openBag(); const x = document.querySelector('#fightBag') || Object.assign(document.createElement('button'), { id: 'fightBag', hidden: true }); x.dataset.x = 'bag'; document.body.append(x); x.click(); };
    $('menu').onclick = () => menu($('more').hidden);
    $('more').onclick = (v) => { const m = v.target.dataset.m; if (!m) return; menu(false); if (m === 'set') YD.settings.open(); if (m === 'log') YD.ui.log(); if (m === 'dream') YD.dreamUI.list(); if (m === 'help') YD.ui.help(); };
    sync();
    if (Lab.on(run, 'pet') && run.pet) $('stage').insertAdjacentHTML('beforeend', `<img class="pet" src="${A}pets/${run.pet}.webp" alt="">`);
  }
  const lamp = () => { $('lt').innerHTML = `${icon('u_lamp')}${Math.round(run.light)}`; $('lt').setAttribute('aria-label', `등불 ${Math.round(run.light)}`); };
  const menu = (on) => { $('more').hidden = !on; $('menu').setAttribute('aria-expanded', on); };
  // 새로 나타난 이를 세우고, 떠난 이를 치운다
  function sync() {
    const now = units(), ids = new Set(now.map((u) => u.uid));
    for (const id in els) if (!ids.has(id)) { const e = els[id]; e.classList.add('gone'); setTimeout(() => e.remove(), 600); delete els[id]; delete shown[id]; }
    now.forEach((u) => {
      let e = els[u.uid];
      if (!e) {
        e = els[u.uid] = document.createElement('div'); e.dataset.id = u.uid; e.dataset.key = u.key;
        e.innerHTML = `<i class="sh"></i><div class="b"></div><div class="ail">${INK.wound}${INK.fume}${INK.dizzy}</div><div class="foot"><em class="rk"></em><div class="hp"><i><u></u></i><b></b>${hero(u) ? '' : '<em class="df" hidden></em>'}</div><div class="st"><u></u></div><div class="nm"></div></div><div class="tg"></div><div class="it"></div><div class="hitbox"></div>`;
        e.onclick = (v) => touch(v, u.uid);
        [e.ax, e.ay] = SHOULDER[u.key] || (hero(u) ? [38, 32] : [75, 32]); $('stage').append(e); shown[u.uid] = { hp: u.hp, st: u.stress, max: u.maxHp };
      }
      if (e.look !== look(u)) { e.look = look(u); e.querySelector('.b').innerHTML = pics(u); pose(u.uid, 'idle'); }
      e.u = u; e.className = `un ${hero(u) ? '' : 'foe'} ${armOf(u) ? 'rigged' : ''} ${u.corpse ? 'body' : ''} ${u.nem && !u.corpse ? 'nem' : ''} ${Lab.hidden(b, u) ? 'hid' : ''} ${['door', 'bled', 'toxic', 'dazed'].filter((k) => e.classList.contains(k)).join(' ')}`;
    });
    place();
  }
  const has = (u, k) => !u.corpse && !!u.st && (k === 'stun' ? !!u.st.stun : u.st.dots.some((d) => d.kind === k)), ail = (id) => { const e = els[id], u = unit(id); if (!e || !u) return; e.classList.toggle('bled', has(u, 'bleed')); e.classList.toggle('toxic', has(u, 'blight')); e.classList.toggle('dazed', has(u, 'stun')); };
  // 다친 정도. wear: 지금 몸의 상처, worst: 이번 전투에서 가장 심했던 때(옷의 피와 찢어진 자국은 나아도 남는다), back: 사경을 넘긴 사람은 전투가 끝날 때까지 붕대를 감는다
  function wear(id) {
    const e = els[id], u = unit(id), door = e.classList.contains('door'), t = e.dataset, now = u.corpse ? 0 : door ? 3 : WEAR.stage(hero(u), shown[id].hp, shown[id].max), worst = Math.max(now, +t.worst || 0, hero(u) && u.doors ? 3 : 0), n = hero(u) ? now : worst, k = hero(u) && u.doors && !door ? '1' : ''; // 끊어진 적의 팔다리는 회복해도 돌아오지 않는다
    if (t.wear === '' + n && t.worst === '' + worst && (t.back || '') === k) return; t.wear = n; t.worst = worst; t.back = k; if (t.pose) pose(id, t.pose.replace('_on', ''));
  }
  // 쓰러진 적은 규칙에서 먼저 시체(최대 체력이 작다)로 바뀐다. 화면이 거기까지 가기 전에는 살아 있을 때의 최대 체력(shown.max)으로 잰다
  const life = (id) => { const e = els[id], u = unit(id), s = shown[id]; if (!e || !s) return; if (u.key === 'g_titan' && BIG.own(u)) BIG.bar(s.hp, s.max); wear(id); const r = Math.max(0, Math.min(1, s.hp / s.max)); e.querySelector('.hp u').style.width = r * 100 + '%'; e.querySelector('.hp').classList.toggle('low', r <= 0.3); e.querySelector('.hp b').textContent = e.classList.contains('door') ? '사경' : `${Math.max(0, s.hp)}/${s.max}`; e.querySelector('.nm').textContent = /^c/.test(e.look) ? '시체' : u.title || u.name; if (hero(u)) { const q = e.querySelector('.st'); q.classList.toggle('hot', s.st >= 100); q.firstChild.style.width = Math.min(100, s.st % 100 || (s.st >= 100 ? 100 : 0)) + '%'; } };
  // 스트레스가 바뀌면 막대가 번쩍인다
  const jolt = (id, n) => { const q = els[id] && els[id].querySelector('.st'); if (q) q.animate([{ transform: 'none', filter: 'none' }, { transform: 'scale(1.12, 2.1)', filter: n > 0 ? 'brightness(1.7)' : 'brightness(1.3) hue-rotate(-90deg)' }, { transform: 'none', filter: 'none' }], 620); };
  const face = (h) => { const t = document.createElement('div'); t.innerHTML = YD.art.head(h); return `<img src="${t.querySelector('img').getAttribute('src')}" alt="${esc(h.name)}">`; };
  const NEUTRAL = { side: 'foe', prot: 0, dodge: 0, speed: 0, st: { mods: [], mark: 0 } };
  // 적 머리 위: 어느 줄을 노리는지, 기술 이름, 피해만
  function plan(f, J) { // J: 보스의 첫 번째 행동
    const I = J || B.intent(b, f); if (!I) { const n = !f.corpse && Lab.notice(b, f); return n ? esc(n[0]) : ''; }
    if (I.idle || !I.dmg) return esc(I.charge ? '기 모으는 중' : I.name);
    return `${I.sure ? face(I.to[0]) : `<s>${I.all && I.rows[1] ? '모두' : I.rows[1] ? '한 명' : (I.rows[0] === 'f' ? '전열' : '후열') + (I.all && I.to.length > 1 ? ' 모두' : '')}</s>`}${esc(I.name)} <b>${I.dmg[0] === I.dmg[1] ? I.dmg[0] : I.dmg.join('~')}</b>`;
  }
  const mad = (f) => { const I = B.intent(b, f); return !!I && (I.charge || B.fierce(b, f)); };
  function more(u) {
    const row = (k, t) => (t ? `<p>${k ? `<em>${k}</em>` : ''}${t}</p>` : '');
    const tags = tagsOf(u).map(([t]) => t).join(' · ');
    if (hero(u)) return `<div>${esc(u.name)}, ${esc(u.role)}</div>` + row('스트레스', Math.round(u.stress) + ' / 200') + row('사경', ((v) => (v.pct ? `주사위 ${v.need} 이상이면 버틴다${v.plus ? ` (${v.plus > 0 ? '+' : '−'}${Math.abs(v.plus)})` : ''}` : '빠지는 순간 죽는다'))(B.save(b, u))) + row('', `속도 ${B.stat(b, u, 'speed')} · 회피 ${B.stat(b, u, 'dodge')} · 방어 ${Math.round(B.stat(b, u, 'prot') * 100)}%`) + row('상태', tags);
    if (u.corpse) return row('', u.corpse > 2 ? '길막음' : u.corpse > 1 ? '전열에 악취' : '다음 턴에 폭발');
    const I = B.intent(b, u), s = I && I.s, n = Lab.notice(b, u), does = [];
    if (s) { if (s.stun) does.push('기절'); if (s.bleed) does.push('출혈'); if (s.blight) does.push('부식'); if (s.stress >= 8) does.push('스트레스 대폭 증가'); if (s.push) does.push(s.push > 0 ? '밀기' : '당기기'); if (s.charge) does.push('다음 턴에 강력한 공격'); }
    const kinds = [['stun', '기절'], ['bleed', '출혈'], ['blight', '부식'], ['move', '이동']].map(([k, t]) => [B.resist(b, u, k), t]), low = kinds.slice().sort((x, y) => x[0] - y[0])[0], some = (f) => kinds.filter(([n]) => f(n)).map(([, t]) => t).join(' · ');
    const c = u.charging && !u.charging.broken ? u.charging : null, stop = c && [c.breakAt ? `피해 ${Math.max(0, c.breakAt - c.taken)}` : ''].concat(kinds.filter(([r, t]) => r < 200 && /기절|이동/.test(t)).map(([, t]) => t)).filter(Boolean).join(' · ');
    // 적 설명은 첫 줄이 특징, 다음 줄부터 「항목: 값」. 지금 준비하는 중이면 저지는 남은 피해로 적는다
    const tip = Lab.foeTip(run, u).split('\n').map((l) => { const m = l.match(/^([^:·]{1,9}): (.+)$/); return m ? (c && m[1] === '저지' ? '' : row(m[1], esc(m[2]))) : row('특징', esc(l)); }).join('');
    return row('효과', does.join(' · ')) + row('막으면', B.fierce(b, u) ? `행동력 +${D.RULES.ward.pow} · 비틀거림` : '') + (n ? row(esc(n[0]), esc(n[1])) : '') + row('저지', stop) + tip + row('약점', low && low[0] < 50 ? low[1] : '') + row('저항', some((r) => r >= 55 && r < 200)) + row('면역', some((r) => r >= 200)) + row('상태', tags);
  }
  function tell(id) { const u = unit(id); if (busy || !u) return; open = open === id ? null : id; S.play('click'); draw(); }
  function draw() {
    if (!b) return;
    units().forEach((u) => {
      const e = els[u.uid]; if (!e) return;
      if (!busy) { shown[u.uid] = { hp: u.hp, st: u.stress, max: u.maxHp }; e.classList.toggle('door', !!u.door); ail(u.uid); }
      life(u.uid); if (!busy) pose(u.uid, rest(u));
      const n = B.rankOf(b, u), z = B.sizeOf(u); e.querySelector('.rk').textContent = z > 1 ? `${n}–${n + z - 1}` : n;
      const tg = u.corpse ? [] : tagsOf(u).filter(([t]) => !/^사경/.test(t) && (hero(u) ? !/▲|▼$/.test(t) : t !== '기절') && /* 적의 기절은 머리 위 예고가 말해 준다 */ !(BIG.own(u) && /단계$|^무너짐/.test(t))); if (hero(u) && b.sq && b.sq.still && b.sq.still[u.uid]) tg.unshift(['막기']);
      e.querySelector('.tg').innerHTML = tg.slice(0, 2).map(([t]) => `<i>${esc(t.replace(/ \(\d+\)$/, ''))}</i>`).join('') + (tg.length > 2 ? `<i>+${tg.length - 2}</i>` : '');
      if (!hero(u)) { const n = u.corpse ? 0 : Math.round(B.stat(b, u, 'prot') * 100), d = e.querySelector('.df'); if (d) { d.hidden = n < 10; d.textContent = n; d.title = `받는 피해 ${n}% 감소`; } }
      const it = e.querySelector('.it'), on = open === u.uid && !busy, t = busy || hero(u) ? '' : plan(u), J = t && u.boss && B.soon(b, u); if (!busy) fresh = false;
      it.innerHTML = (t ? `<div>${t}</div>` : '') + (J ? `<div class="nx"><em>이어서</em>${plan(u, J)}</div>` : ''); e.classList.toggle('told', on && !hero(u)); e.classList.remove('aimed', 'maybe');
      if (u.key === 'g_titan' && BIG.own(u)) BIG.plan(t, !!t && mad(u), t && ((J) => J && plan(u, J))(YD.raid.first(b, u)));
      if (!hero(u)) { e.classList.toggle('mad', !u.corpse && mad(u)); }
    });
    const L = B.lightOf(run.light); lamp(); $('lt').title = `${L.name}. ${L.info}`; app.dataset.light = L.tone; LIT.on(app, BIG.on() ? 'raid' : sceneOf(run), L.tone);
    $('rd').textContent = `${Math.max(1, b.round)}턴`;
    $('flee').classList.toggle('off', !!(b.sq && b.sq.fled)); { const n = It.all.filter((k) => D.ITEMS[k].use !== 'walk').reduce((s, k) => s + It.have(run, k), 0); $('bag').hidden = !Lab.on(run, 'tools') && (!b.sq || !n); $('bag').querySelector('b').textContent = n; $('bag').querySelector('b').hidden = Lab.on(run, 'tools') || !n; $('bag').classList.toggle('off', !!b.sq && b.itemAt === b.round); }
    hand(); power(); unfold(); labels(); // 위쪽 판의 크기가 정해진 뒤에 쪽지와 예고의 자리를 잡는다
  }
  // 누른 사람의 쪽지를 위에 펴고, 적이면 맞을 수 있는 사람 발밑에 고리를 두른다. 레이드에서는 우리 편과 높이 든 눈만 피한다
  let sheet = null;
  function unfold() {
    const u = open && !busy ? unit(open) : null; sheet = null; if (!u || !els[open]) { FAN.tip(app); return; }
    const I = hero(u) || u.corpse ? null : B.intent(b, u); if (I && I.dmg) b.heroes.filter((h) => els[h.uid] && (I.all || I.sure ? I.to.includes(h) : I.s.ranks.includes(B.rankOf(b, h)) && I.rows.includes(B.rankOf(b, h) <= 2 ? 'f' : 'b'))).forEach((h, i, l) => { els[h.uid].classList.add('aimed'); els[h.uid].classList.toggle('maybe', !I.all && !I.sure && l.length > 1); });
    const t = hero(u) || BIG.own(u) ? '' : plan(u), J = t && u.boss && B.soon(b, u), txt = (J ? `<p><em>이어서</em>${plan(u, J)}</p>` : '') + more(u), name = hero(u) ? `${esc(u.name)} <span>${esc(u.role)}</span>` : u.corpse ? '시체' : esc(u.title || u.name);
    sheet = FAN.tip(app, els[open], `<h4>${name}${t ? `<span>·</span>${t}` : ''}</h4><div>${hero(u) ? txt.replace(/^<div>.*?<\/div>/, '') : txt}</div>`, Object.values(els).filter((e) => e.pos && (!BIG.on() || hero(e.u) || e.dataset.key === 'g_eye')).map((e) => e.pos.concat(FAN.TOP[e.dataset.key] || 2, !hero(e.u))), $('top').offsetLeft + $('rd').offsetLeft + $('rd').offsetWidth + 20, $('pow').offsetLeft - 12);
    $('tip').classList.toggle('hot', !hero(u) && mad(u)); hint(''); all('.sayb').forEach((e) => e.remove());
  }
  // 예고끼리 겹치면 한 칸 위로, 화면 밖으로 나가면 안쪽으로
  function labels() {
    units().forEach((f) => { if (els[f.uid]) els[f.uid].querySelector('.it').style.visibility = ''; }); const l = units().filter((f) => els[f.uid]).map((f) => ({ f, e: els[f.uid], it: els[f.uid].querySelector('.it') })).filter((o) => o.it.firstChild);
    l.forEach((o) => { o.it.style.marginTop = o.it.style.marginLeft = ''; const wd = o.it.offsetWidth, x = o.e.offsetLeft + o.e.offsetWidth / 2 - wd / 2, d = Math.max(12 - x, Math.min(0, W - 12 - x - wd)); // 왼쪽으로도 오른쪽으로도 잘리지 않게
      o.it.style.marginLeft = d + 'px'; Object.assign(o, { x: x + d, w: wd, h: o.it.offsetHeight, y: o.e.offsetTop + o.it.offsetTop });
      if (!hero(o.f) && !BIG.own(o.f)) o.y = o.e.offsetTop + o.e.offsetHeight * (FAN.TOP[o.f.key] || 0) / 100 - o.h - 2; }); // 실제 머리 바로 위에 붙인다
    l.forEach((o) => { o.it.style.left = o.it.style.top = o.it.style.transform = ''; });
    l.sort((p, q) => q.y - p.y).forEach((o, i) => { for (let n = 0; n < 4; n++) { const c = l.slice(0, i).find((q) => o.x < q.x + q.w + 4 && q.x < o.x + o.w + 4 && o.y < q.y + q.h + 4 && q.y < o.y + o.h + 4); if (!c) break; o.y = c.y - o.h - 6; } o.y = Math.max(FAN.up(W) + 6, o.y); o.it.style.marginTop = o.y - (o.e.offsetTop + o.it.offsetTop) + 'px';
      const over = o.x + o.w - ($('pow').offsetLeft - 12); if (over > 0 && o.y - FAN.up(W) < $('pow').offsetTop + $('pow').offsetHeight) o.it.style.marginLeft = parseFloat(o.it.style.marginLeft || 0) - over + 'px'; // 행동력 판과 겹치지 않게 왼쪽으로 비킨다
      if (sheet && o.x < sheet[0] + sheet[2] && sheet[0] < o.x + o.w && o.y - FAN.up(W) < sheet[1] + sheet[3]) o.it.style.visibility = 'hidden'; }); // 펼친 쪽지에 걸리는 예고는 잠깐 접는다
  }
  // 행동력: use만큼은 고른 기술이 쓸 몫이라 깜빡인다
  const power = (use = 0) => { const q = b.sq, n = q && q.on ? q.pow : 0, m = Math.max(q ? q.max : 0, n); $('pow').innerHTML = `행동력 <b>${n}/${m}</b>` + Array.from({ length: m }, (_, i) => `<i class="d ${i < n ? (i >= n - use ? 'use' : '') : 'o'}${q.plus && i >= m - q.plus ? ' plus' : ''}"></i>`).join(''); $('pow').setAttribute('aria-label', `행동력 ${m} 중 ${n}`); $('pow').hidden = !q; };

  // ---------- 초상화 줄 ----------
  const byPart = (h, p) => B.skillsOf(h).filter((id) => B.partOf(h, id) === p), LEFT = (h) => byPart(h, 'w'), RIGHT = (h) => byPart(h, 'a').concat('move', Lab.extras(h), Lab.ultOf(run, h) || []), skills = (h) => LEFT(h).concat(RIGHT(h));
  const PART = { w: '무기', a: '방어구' }, gearOf = (h, p) => (h.gear || {})[p], gearIcon = (h, p) => (gearOf(h, p) ? G.iconOf(gearOf(h, p)) : G.wornIcon(h.key, p)), gearName = (h, p) => `낡은 ${PART[p]}`;
  const full = (h) => { const id = [].concat(Lab.ultOf(run, h) || [])[0]; return !!id && (run.rush || 0) >= Lab.FULL; };
  const mine = (h) => (squad() ? b.sq.left.includes(h.uid) : b.active === h.uid);
  const why = (h, id) => { const o = B.options(b, h, id); return o.ok ? '' : o.reason || '지금은 쓸 수 없어요'; };
  // 아래 판에 기술을 놓을 사람: 보던 사람이 아직 움직일 수 있으면 그대로, 아니면 움직일 수 있는 사람
  const stuck = (h) => (b.sq && b.sq.still && b.sq.still[h.uid] ? '막기' : ((tagsOf(h).find(([t]) => /^(웅크림|기절)/.test(t)) || [])[0] || (b.sq && b.sq.late.includes(h.uid) ? '묶임' : '완료')).replace(/ .*/, '')); // 더 움직이지 못하는 까닭
  const fit4 = (h) => !!h && skills(h).some((id) => !why(h, id));
  function lead() { const l = b.heroes, h = l.find((x) => x.uid === cur), a = l.find((x) => x.uid === b.active); return fit4(h) ? h : fit4(a) ? a : l.slice().sort((x, y) => B.rankOf(b, x) - B.rankOf(b, y)).find(fit4) || h || a || l[0]; }
  // 못 쓰는 까닭을 한눈에: 짧은 말만 얹고, 누르면 문장으로 알려 준다
  function brand(h, id, no) { if (!no) return ''; if (!mine(h)) return ''; if (/이미 (썼|움직)/.test(no)) return '사용함'; if (/행동력/.test(no) || D.SKILLS[id].ult) return ''; if (B.options(b, h, id).from) return '자리'; return /적이 없|노릴 수|동료가 없/.test(no) ? '대상 없음' : '사용 불가'; }
  function hand(keep) {
    let any = false; if (!b.heroes.length) return;
    const now = b.heroes.find((h) => h.uid === keep) || lead(); if (!busy) cur = now.uid;
    sh.querySelector('#hand .fs').innerHTML = b.heroes.slice().reverse().map((h) => { const door = els[h.uid] && els[h.uid].classList.contains('door'), ok = !busy && fit4(h); if (!busy && LEFT(h).concat(byPart(h, 'a')).some((id) => !why(h, id))) any = true;
      return FAN.face({ id: h.uid, name: esc(h.name), img: face(h), tag: ok || busy ? '' : stuck(h), cls: `${door ? 'dr' : ''} ${ok ? 'ok' : ''} ${mine(h) ? '' : 'rested'} ${ok && full(h) ? 'ult' : ''} ${h.uid === cur ? 'cur' : ''}` }); }).join('');
    all('.un').forEach((e) => e.classList.toggle('cur', !busy && e.dataset.id === cur));
    FAN.calm($('end')); $('end').classList.toggle('glow', !any && !busy); if (!bag) shelf();
  }
  // 고른 사람의 기술을 한 줄로 놓는다
  function shelf() {
    const h = b.heroes.find((x) => x.uid === cur); if (!h) return; const id = sel && sel.id, ult = [].concat(Lab.ultOf(run, h) || []), P = $('pick'), solo = id && lone(h, id);
    P.querySelector('.ks').innerHTML = skills(h).map((k) => { const no = busy ? '' : why(h, k), low = /행동력/.test(no); return FAN.slot({ id: k, icon: icon(k), name: D.SKILLS[k].name, cost: dia(B.costOf(k)), na: !!no, poor: low, tag: brand(h, k, no), cls: (ult.includes(k) ? 'ult ' : '') + (B.partOf(h, k) === 'w' ? 'wp' : ''), on: k === id, solo: k === id && solo, pct: ult.includes(k) && !full(h) ? Math.floor((run.rush || 0) / Lab.FULL * 100) : undefined }); }).join('');
    if (!id) panel({ name: esc(h.name) });
  }

  // ---------- 고르기 ----------
  let hintT; const hint = (t) => { clearTimeout(hintT); const c = $('cap'); if (!c) return; c.textContent = t || ''; c.style.opacity = t ? 1 : 0; }, brief = (t, n) => { hint(t); hintT = setTimeout(() => hint(''), n || 1800); };
  const lone = (h, id) => { const s = D.SKILLS[id]; return s.side === 'self' || !!B.options(b, h, id).aoe; }; // 대상을 고를 것이 없는 기술
  // 얼굴이나 사람을 누르면 그 사람의 기술이 아래에 놓인다. 바로 때릴 수 있는 무기 기술이 있으면 골라 둔다
  function choose(uid) {
    if (busy) return; const h = b.heroes.find((x) => x.uid === uid); if (!h) return;
    const ok = skills(h).filter((id) => !why(h, id)); if (!dry) S.play(ok.length ? 'click' : 'deny');
    if (sel || bag) drop(); if (open) open = null; cur = uid; if (ok.length && squad()) B.pick(b, uid);
    sel = ok.length ? { uid, id: LEFT(h).find((id) => ok.includes(id) && D.SKILLS[id].side === 'foe') || null } : null; if (sel && !sel.id) sel = null;
    draw(); hand(uid); if (sel) pick(); else if (!ok.length) panel({ name: '', text: esc(why(h, skills(h)[0])), bad: true });
  }
  // 기술이나 소모품을 눌렀다
  function press(k) {
    if (busy) return; if (bag) return grab(k); const h = b.heroes.find((x) => x.uid === cur); if (!h || !skills(h).includes(k)) return;
    const no = why(h, k); if (no) { const f = B.options(b, h, k).from; if (sel) drop(); S.play('deny'); if (f) ranks(true, f); return panel({ name: D.SKILLS[k].name, text: esc(no), bad: true }); }
    if (sel && sel.id === k) return lone(h, k) ? use(B.options(b, h, k).targets[0]) : back();
    S.play('click'); if (open) { open = null; draw(); } sel = { uid: h.uid, id: k }; pick();
  }
  const ally = (id) => !!id && !['foe', 'self'].includes(D.SKILLS[id].side); // 동료에게 쓰는 기술
  function back() { S.play('click'); if (bag && bag.foe) { bag.foe = null; return pickBag(); } drop(); }
  // 전장의 누군가를 눌렀다
  function touch(v, id) {
    if (busy) return; const e = els[id], u = unit(id), inside = all('.un.can .hitbox').some((q) => { const r = q.getBoundingClientRect(); return v.clientX >= r.left && v.clientX <= r.right && v.clientY >= r.top && v.clientY <= r.bottom; });
    if (!sel && !bag) return hero(u) && id !== cur && fit4(u) ? choose(id) : tell(id);
    if (!e) return; if (e.classList.contains('can') || inside) return aim(near(v) || id);
    if (bag || !hero(u)) { S.play('deny'); return; }
    if (sel.uid !== id) return choose(id);
    drop(); tell(id); // 고른 사람을 한 번 더 누르면 그 사람의 상태를 본다
  }
  // 자리 번호는 평소에 숨긴다. 자리를 바꿀 때와, 자리 때문에 못 쓰는 기술을 눌렀을 때만 우리 편에 보인다. from: 그 기술을 쓸 수 있는 자리
  let rankT; function ranks(on, from) {
    clearTimeout(rankT); app.classList.toggle('ranks', on); if (!on) return;
    b.heroes.forEach((h) => { const e = els[h.uid]; if (e) e.querySelector('.rk').classList.toggle('fit', !!from && from.includes(B.rankOf(b, h))); });
    if (from) rankT = setTimeout(() => ranks(!!sel && !!sel.id && !!D.SKILLS[sel.id].swap), 2600);
  }
  function drop() { const had = bag; sel = null; bag = null; app.classList.remove('bagging', 'mend'); ranks(false); if (squad()) power(); app.classList.remove('picking'); all('.un').forEach((e) => { e.classList.remove('can', 'me'); clean(e); }); hint(''); if (b && !busy) { if (had) hand(); else shelf(); } }
  const clean = (e) => e.querySelectorAll('.gs, .pv, .ls').forEach((x) => x.remove());
  // 오르내리는 능력치: 「2턴간 방어 +15%, 회피 +5」
  const STAT = { prot: '방어', dodge: '회피', acc: '명중', dmg: '피해', speed: '속도', crit: '치명타' };
  const mods = (l) => { const by = {}; (l || []).forEach(([k, v, n]) => { if (!STAT[k]) return; const pc = k === 'prot' || k === 'dmg', a = Math.abs(pc ? Math.round(v * 100) : v); (by[n] = by[n] || []).push(`${STAT[k]} ${v < 0 ? '−' : '+'}${a}${pc ? '%' : ''}`); }); return Object.keys(by).map((n) => `${n}턴간 ${by[n].join(', ')}`); };
  function gist(h, id) {
    const s = Lab.tuned(run, h, id), t = []; if (s.high) return '도발 · 다음 정면베기 피해 +80% · 받는 피해 +20%'; if (id === 'h_don') return '공격 기술로 전환 · 턴마다 동료 스트레스 +2'; if (id === 'h_doff') return '지원 기술로 전환';
    if (B.attacks(s)) t.push(`피해 ${B.damageRange(b, h, NEUTRAL, s).map((n) => n * (s.hits || 1)).join('~')}`); if (s.aoe) t.push(s.side === 'foe' ? '광역' : '동료 전체');
    if (s.heal) { const o = B.options(b, h, id).targets || [], p = o.length && B.preview(b, h, unit(o[0]), id); t.push(`회복 ${((p && p.heal) || s.heal).join('~')}`); } if (s.cure) t.push('출혈·부식 제거'); if (s.guard) t.push(`${s.guard}턴간 동료 보호`); if (s.riposte) t.push('반격 1회'); if (s.loot) t.push(`은화 +${s.loot}`); if (s.stun) t.push('기절'); if (s.bleed) t.push('출혈'); if (s.blight) t.push('부식'); if (s.push) t.push(s.push > 0 ? '밀기' : '당기기');
    if (s.mark) t.push(s.side === 'foe' ? '표식' : `${s.mark}턴간 도발`); if (s.hide) t.push('은신'); if (s.vsMark) t.push(`표식 대상 피해 +${Math.round((s.vsMark - 1) * 100)}%`); if (s.light) t.push(`등불 ${s.light > 0 ? '+' : '−'}${Math.abs(s.light)}`);
    t.push(...mods(s.debuff), ...mods(s.buff), ...mods(s.selfBuff)); if (s.stress < 0) t.push(`스트레스 −${-s.stress}`); if (s.stress > 0 && s.side === 'self') t.push(`내 스트레스 +${s.stress}`); if (s.selfStress) t.push(`내 스트레스 ${s.selfStress > 0 ? '+' : '−'}${Math.abs(s.selfStress)}`); if (s.free) t.push('턴 소모 없음'); if (s.uses) t.push(`${s.uses - ((h.used || {})[id] || 0)}번 남음`);
    let was = ''; // 같은 턴이 이어지면 한 번만 적는다
    return t.map((x) => { const m = x.match(/^\d+턴간 /); if (m && m[0] === was) return x.slice(was.length); if (m) was = m[0]; return x; }).join(' · ') || (s.swap ? '' : s.desc);
  }
  // 대상 위의 표시가 화면 밖으로 나가면 안으로 당긴다
  function tuck() { const A = app.getBoundingClientRect(), k = A.width / app.offsetWidth || 1, R = Math.min(A.right, innerWidth) - 6 * k; all('.un.can .gs').forEach((g) => { const q = g.getBoundingClientRect(), d = q.right > R ? R - q.right : q.left < A.left + 6 * k ? A.left + 6 * k - q.left : 0; if (d) g.style.marginLeft = `${d / k}px`; }); }
  // 도망: 한 번 묻고 나서 굴린다. 묻는 동안 전투가 바뀌었으면 그만둔다
  async function flee() {
    if (busy) return; if (b.sq && b.sq.fled) { S.play('deny'); return brief('이번 턴에는 이미 도망을 시도했어요'); }
    S.play('click'); const was = b, n = Lab.fleeOdds(b) || b.enc.flee || D.RULES.fleeChance;
    const odds = n >= 100 ? '지금은 반드시 성공해요' : Lab.fleeOdds(b) ? `주사위 2개의 합이 7 이상이면 성공해요${Lab.fleePlus(b) ? ` (보너스 +${Lab.fleePlus(b)})` : ''}` : `성공 확률 ${n}%`, cost = n < 100 ? `<br>실패하면 ${squad() ? '행동력 1과 ' : ''}한 명의 턴을 잃고, 그 사람의 스트레스가 올라요` : '';
    const lost = run.dream ? '<br><b class="badtext">도망치면 꿈에서 깨어나고, 이번 도전은 끝나요</b>' : run.direct ? `<br><b class="badtext">도망치면 보스의 흔적 ${YD.camp.TRACE}개를 잃어요</b>` : '';
    if (await YD.settings.ask('정말 도망갈까요?', odds + cost + lost) && b === was && !busy) answer(() => B.flee(b));
  }
  // 판 위쪽 한 줄
  function panel(o) { const e = sh.querySelector('#pick .tl'); if (e) e.innerHTML = FAN.line(o); }
  // 머리 위 징표. 보스는 그림마다 머리 자리가 달라 따로 정한다
  function badge(e, big, small) { const u = unit(e.dataset.id); e.insertAdjacentHTML('beforeend', FAN.mark(big, small, hero(u))); const g = e.querySelector('.gs'), q = BIG.own(u) && BIG.crown(u); if (q) { g.style.left = q[0] + 'px'; g.style.top = q[1] + 'px'; } else if (!u.corpse && FAN.TOP[u.key]) g.style.top = FAN.TOP[u.key] - 3 + '%'; else if (u.corpse) g.style.top = '45%'; }
  // 적에게는 체력바에 깎일 만큼을 빗금으로 긋고, 그 아래에 피해와 명중을 적는다
  function gauge(e, u, x, hit) { clean(e); e.querySelector('.hp i').insertAdjacentHTML('beforeend', FAN.loss(x[0], x[1], u.hp, u.maxHp)); e.querySelector('.foot').insertAdjacentHTML('beforeend', `<div class="pv">${x[0] >= u.hp ? '<em>처치</em>' : x[0] === x[1] ? x[0] : x.join('~')}${hit === undefined ? '' : ` · ${hit}%`}</div>`); }
  function pick() {
    const h = b.heroes.find((x) => x.uid === sel.uid), id = sel.id, s = D.SKILLS[id], o = B.options(b, h, id);
    app.classList.add('picking'); app.classList.toggle('mend', ally(id)); shelf();
    all('.un').forEach((e) => e.classList.toggle('me', e.dataset.id === h.uid));
    panel({ name: s.name, text: (B.defends(s) && squad() ? '<i class="an">쓰면 턴 끝</i>' : '') + esc(gist(h, id)) }); ranks(!!s.swap); if (squad()) power(B.costOf(id));
    all('.un').forEach((e) => {
      const u = unit(e.dataset.id), on = o.targets.includes(e.dataset.id); clean(e); e.classList.toggle('can', on); if (!on) return;
      const p = B.preview(b, h, u, id), n = p.hits || 1, x = p.dmg && p.dmg.map((v) => v * n);
      if (x && !BIG.own(u)) return gauge(e, u, x, p.hit);
      const t = x ? [x[0] === x[1] ? x[0] : x.join('~'), `${x[0] >= u.hp ? '<em>처치</em> ' : ''}명중 ${p.hit}%`] : [p.heal ? `+${p.heal.join('~')}` : p.stress < 0 ? `스트레스 −${-p.stress}` : ''];
      if (hero(u) || BIG.own(u) || t[0]) badge(e, t[0], t[1]); else if (p.hit) e.querySelector('.foot').insertAdjacentHTML('beforeend', `<div class="pv">명중 ${p.hit}%</div>`);
    });
    tuck(); labels(); // 누르는 법은 첫 장에서만 알려 준다
  }
  // 그림이 겹쳐 있어도 누른 곳에서 가장 가까운 대상을 고른다
  function near(v) { let best = null, d = 1e9; all('.un.can').forEach((e) => { const r = e.querySelector('.hitbox').getBoundingClientRect(), n = Math.hypot(v.clientX - r.x - r.width / 2, v.clientY - r.y - r.height / 2); if (n < d) { d = n; best = e.dataset.id; } }); return best; }
  function aim(id) { if (bag) return bagAim(id); if (busy || !sel) return; const h = b.heroes.find((x) => x.uid === sel.uid); if (B.options(b, h, sel.id).targets.includes(id)) use(id); }
  function use(to) { const { uid, id } = sel, h = b.heroes.find((x) => x.uid === uid), o = B.options(b, h, id), s = D.SKILLS[id]; answer(() => { if (squad()) B.pick(b, uid); return B.heroAct(b, id, to); }); }
  // ---------- 배낭: 한 턴에 하나, 행동력 1 ----------
  // bag = { id 고른 소모품, foe 미끼를 던진 적 }
  function openBag() { if (!squad()) return; S.play('click'); if (sel) drop(); if (open) { open = null; draw(); } bag = { id: null }; app.classList.add('bagging'); pickBag(); }
  function pickBag() {
    const l = It.all.filter((k) => D.ITEMS[k].use !== 'walk' && It.have(run, k) > 0), k = bag.id, solo = k && It.solo(k);
    const P = $('pick'); app.classList.toggle('picking', !!k); power(k ? It.COST : 0);
    P.querySelector('.ks').innerHTML = l.map((id) => FAN.slot({ id, icon: icon(id), name: D.ITEMS[id].name, count: It.have(run, id), na: !!It.blocked(b, id), cls: 'itm', on: id === k, solo: id === k && !!solo })).join('');
    panel(k ? { name: D.ITEMS[k].name, text: bag.foe ? '누구를 노리게 할까요?' : It.descOf(k, true).replace(/^전투에서 [^.]*\. /, '') } : { name: '배낭', text: '한 턴에 하나 · 행동력 1' });
    const on = !k ? [] : bag.foe ? It.lured(b, unit(bag.foe)) : It.targets(b, k);
    all('.un').forEach((e) => {
      const u = unit(e.dataset.id), can = on.includes(u); clean(e); e.classList.toggle('can', can); if (!can) return;
      if (k === 'i_pot' && !BIG.own(u)) { const n = It.potDmg(u); return gauge(e, u, [n, n]); }
      const t = k === 'i_pot' ? It.potDmg(u) : k === 'bandage' ? `+${It.FIGHT.bandage.hp}` : k === 'tea' ? `스트레스 −${It.FIGHT.tea.calm}` : '';
      badge(e, t);
    });
    tuck(); hint('');
  }
  function grab(id) { const no = It.blocked(b, id); if (no) { S.play('deny'); return panel({ name: D.ITEMS[id].name, text: esc(no), bad: true }); } if (id === bag.id) return It.solo(id) ? useBag(null) : back(); S.play('click'); bag = { id }; pickBag(); }
  function bagAim(id) {
    if (busy || !bag.id) return; const k = bag.id, l = (bag.foe ? It.lured(b, unit(bag.foe)) : It.targets(b, k)).map((u) => u.uid); if (!l.includes(id)) return;
    if (k === 'i_bait' && !bag.foe) { S.play('click'); bag.foe = id; return pickBag(); }
    useBag(bag.foe || id, bag.foe ? id : undefined);
  }
  function useBag(to, by) { const k = bag.id; answer(() => It.use(b, k, to, by)); }
  // 우리 쪽에서 던지거나, 쓰는 사람 머리 위에 띄운다
  async function toss(e) {
    const foes = e.all || (e.uid && unit(e.uid) && !hero(unit(e.uid)) ? [e.uid] : []), us = crew(true), mid = (l) => l.reduce((p, id) => [p[0] + at(id)[0] / l.length, p[1] + (at(id)[1] - at(id)[2] * 0.45) / l.length], [0, 0]);
    const from = mid(us.map((u) => u.uid)), to = foes.length ? mid(foes) : e.uid ? [at(e.uid)[0], at(e.uid)[1] - at(e.uid)[2] * 0.8] : [from[0], from[1] - 60], el = add('toss', `left:${to[0] - 48}px;top:${to[1] - 48}px`); el.innerHTML = icon(e.id);
    S.play('use/' + e.id);
    if (foes.length) { const dx = from[0] - to[0], dy = from[1] - to[1]; await el.animate([{ transform: `translate(${dx}px,${dy}px) rotate(-200deg) scale(.7)` }, { transform: `translate(${dx / 2}px,${dy / 2 - 130}px) rotate(-90deg)`, offset: 0.5 }, { transform: 'none' }], { duration: ms(480) }).finished.catch(() => {}); el.remove(); }
    else once(el, [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.25 }, { transform: 'translateY(-14px)', opacity: 1, offset: 0.75 }, { transform: 'translateY(-34px)', opacity: 0 }], 900);
    if (e.id === 'i_pot') { fx(null, 'fire', to); shake(1.2); foes.forEach((id) => { if (els[id]) { pose(id, 'hurt'); flash(id); knock(id, 0.8); } }); await w(160); }
    else if (e.id === 'i_smoke') { us.forEach((u, i) => { const [x, y, h] = at(u.uid); for (let n = 0; n < 2; n++) { const p = add('puff', `left:${x - 90 + n * 50}px;top:${y - h * (0.35 + n * 0.3)}px`, 'img'); p.src = `${A}fx/ink_fume.webp`; once(p, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 0.85, offset: 0.35 }, { transform: 'translateY(-50px) scale(1.7)', opacity: 0 }], 1500, { delay: ms(i * 70), fill: 'both' }); } }); brief(`도망 확률 ${Lab.fleeOdds(b)}%`, 1800); await w(900); }
    else await w(foes.length ? 120 : 520);
  }
  // 쓸 수 있는 장비 기술과 행동력이 남았을 때만 묻는다 (설정에서 끌 수 있다)
  function finish() { if (busy) return; if (!FAN.sure($('end'), squad() && YD.settings.opt.endask && !$('end').classList.contains('glow') ? b.sq.pow : 0)) return S.play('click'); answer(() => (squad() ? B.endSquad(b) : B.heroAct(b, 'pass', b.active))); }
  function answer(f) {
    if (!waiter) return; const r = f(); if (r.error) { S.play('deny'); return brief(r.error); }
    S.play('click'); drop(); open = null; lock(true); YD.ui.keep(); const go = waiter; waiter = null; go(r.events);
  }
  function lock(on) { busy = on; app.classList.toggle('busy', on); if (!on) sync(); draw(); if (!on && BIG.on()) setTimeout(() => all('.sayb').forEach((e) => e.remove()), ms(700)); } // 레이드: 우리 턴이 오면 말풍선은 곧 걷어 보스의 예고를 비운다
  const ask = () => new Promise((r) => { waiter = r; lock(false); });

  // ---------- 연출 ----------
  const body = (id) => els[id].querySelector('.b'), dirOf = (id) => (hero(unit(id)) ? -1 : 1); // 맞으면 밀려나는 쪽
  const move = (id, f, t, keep) => body(id).animate(f.map((x) => (typeof x === 'string' ? { transform: x } : x)), { duration: ms(t), easing: 'ease-out', fill: keep ? 'forwards' : 'none' }).finished.catch(() => {});
  // 몸이 다 온 뒤에 벤다. 느린 기기에서는 걸음이 밀리므로 시간만 재지 않고 정말 다가갔는지 본다 (반 초 넘게는 기다리지 않는다)
  const reach = async (id, t) => { if (t) await w(t); const e = els[id], t0 = performance.now(); while (e && els[id] === e && Math.hypot(e.offsetLeft - parseFloat(e.style.left), e.offsetTop - parseFloat(e.style.top)) > e.offsetWidth * 0.2 && performance.now() - t0 < 600) await new Promise((r) => setTimeout(r, 12)); };
  const still = (id) => body(id).getAnimations().forEach((a) => a instanceof CSSAnimation || a.cancel());
  const once = (e, f, t, o) => { e.animate(f, Object.assign({ duration: ms(t), fill: 'forwards' }, o)).onfinish = () => e.remove(); };
  const add = (cls, css, tag) => { const e = document.createElement(tag || 'div'); e.className = cls; e.style.cssText = css || ''; $('cam').append(e); return e; };
  function num(id, t, c) { if (!els[id]) return; const [x, y, h] = at(id), e = add('no ' + (c || '')); e.dataset.id = id; e.textContent = t; e.style.left = Math.max(12, Math.min(W - e.offsetWidth - 12, x - e.offsetWidth / 2)) + 'px'; if (!FAN.pile(e, y - h * (/high/.test(c || '') ? 1.3 : /up/.test(c || '') ? 1.12 : 0.72))) return; once(e, [{ transform: 'scale(.5)' }, { transform: 'scale(1.15)', offset: 0.15 }, { transform: 'translateY(-10px)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-40px)', opacity: 0 }], 1250); }
  const shake = (k) => YD.settings.opt.shake && $('stage').animate([0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translate(${x * (k || 1)}px, ${(x * (k || 1)) / 2}px)` })), ms(260));
  function fx(id, kind, p) { const [x, y] = p || [at(id)[0], at(id)[1] - at(id)[2] * 0.55], e = add('slash' + (kind === 'pierce' ? ' big' : ''), `left:${x - 110}px;top:${y - 110}px`, 'img'); e.src = `${A}fx/hit_${kind || 'slash'}.webp`; once(e, [{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.25)', opacity: 0 }], 480); }
  function bite(id) { const [x, y, h] = at(id), e = add('bite', `left:${x - 48}px;top:${y - h * 0.56 - 75}px`); [-1, 1].forEach((d) => { const m = document.createElement('i'), q = (k) => `translateY(${d * k}px)`; e.append(m); m.animate([{ transform: q(46), opacity: 0.7 }, { transform: q(-26), opacity: 1, offset: 0.2 }, { transform: q(-18), offset: 0.32 }, { transform: q(-21), opacity: 1, offset: 0.62 }, { transform: q(-12), opacity: 0 }], { duration: ms(480), fill: 'forwards' }); }); setTimeout(() => e.remove(), ms(500)); }
  const flash = (id) => body(id).animate([{ filter: 'brightness(2.1)' }, { filter: 'brightness(1.1)' }], ms(200));
  let rear = null; // 등 뒤에서 찔린 적은 앞으로 밀린다
  const knock = (id, k) => { if (BIG.own(unit(id))) return move(id, ['none', `translateX(${9 * k}px)`, `translateX(${5 * k}px)`, 'none'], 360); const d = dirOf(id) * (rear === id ? -1 : 1); move(id, ['none', `translateX(${d * 34 * k}px) rotate(${d * 4 * k}deg)`, `translateX(${d * 22 * k}px)`, 'none'], 460); };
  function shock(x, y, wd) { const e = add('shock', `left:${x - wd / 2}px;top:${y - wd * 0.56}px;width:${wd}px;height:${wd}px`, 'img'); e.src = `${A}fx/shock.webp`; once(e, [{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.08)', opacity: 0.9, offset: 0.6 }, { transform: 'scale(1.12)', opacity: 0 }], 900); }
  function fly(html, from, to, t) { if (to[1] > 0) lens.flew(); /* 하늘로 쏘아 올리는 동안은 쏘는 사람을 비춘다 */ const e = add('fly'); e.innerHTML = html; const an = Math.atan2(to[1] - from[1], to[0] - from[0]), f = ([x, y]) => ({ transform: `translate(${x}px,${y}px) rotate(${an}rad)` }); return e.animate([f(from), f(to)], { duration: ms(t) }).finished.then(() => e.remove()); }
  const chest = (id) => { const [x, y, h] = at(id); return [x, y - h * 0.45]; };
  // 때리는 순간의 카메라 (fan.js). 레이드 보스는 몸이 화면을 채우고 있어 쓰지 않는다
  const lens = FAN.lens({ app, cam: () => $('cam'), dim: () => $('dim'), W: () => W, el: (id) => els[id], all: () => all('.un'), top: (id) => FAN.TOP[(unit(id) || {}).key], speed: () => FX.speed, wait: w, lean: () => (BIG.on() ? 1.04 : 1.1) }); // 레이드는 위쪽 체력판에 머리가 닿지 않게 덜 다가간다
  const cam = (id, on) => { if (lens.spot(id, on)) return; if (on && els[id]) { const [x, y, h] = at(id); const d = $('dim').style; d.setProperty('--dx', x + 'px'); d.setProperty('--dy', y - h * 0.45 + 'px'); d.opacity = on; $('cam').style.transform = `translateX(${Math.max(-130, Math.min(60, 330 - x))}px) scale(1.1)`; } else { $('dim').style.opacity = 0; $('cam').style.transform = ''; } };
  async function banner(t, c, n) { const e = $('ban'); e.textContent = t; e.style.color = c; e.classList.toggle('long', t.length > 6); e.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: 0.16 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: ms(n) }); await w(n * 0.8); }
  // 말풍선: 카메라와 따로 화면에 붙인다. 걸치는 사람들의 머리 위로 올려 얼굴을 가리지 않고, 위쪽 안내 글(#cap)과 행동력 판, 레이드 보스의 체력판 아래로만 뜬다
  function speech(id, t) { const e = els[id]; if (!e || !t) return; const [x, y, h] = at(id); bubble(t, x, y - h * 0.98, hero(e.u) ? face(e.u) : ''); }
  function bubble(t, x, y, img) {
    const e = document.createElement('div'); e.className = 'sayb'; e.innerHTML = (img || '') + `<span>${esc(t)}</span>`; app.append(e); const r = e.offsetWidth / 2, l = Math.max(r + 8, Math.min(W - r - 8, x)), up = FAN.up(W);
    const top = Object.values(els).filter((q) => q.pos && img && Math.abs(q.pos[0] - l) < r + q.pos[2] * 0.13).reduce((n, q) => Math.min(n, q.pos[1] - q.pos[2] * (0.98 - (FAN.TOP[q.dataset.key] || 2) / 100)), y);
    e.style.left = l + 'px'; e.style.top = Math.max(e.offsetHeight + (BIG.on() ? 136 : 56), top - up) + 'px'; setTimeout(() => e.remove(), ms(1400 + t.length * 55));
  }
  function plate(e) { const p = document.createElement('div'); p.className = `r${e.r}`; p.innerHTML = `${icon(e.ico)}<span><b>${esc(e.name)}</b><small>${esc(e.text)}</small></span>`; $('plates').append(p); while ($('plates').children.length > 2) $('plates').firstChild.remove(); setTimeout(() => p.remove(), ms(3600)); }
  // 치명타 잔상
  function ghost(id, dx, op, n) {
    const el = els[id], pic = el && el.querySelector('.b .pic.on'); if (!pic) return;
    const t = getComputedStyle(el.querySelector('.b')).transform, base = t === 'none' ? '' : t, e = document.createElement('div'), soft = echo === id && unit(id).key !== 'musa', c = YD.glass.shade(pic, gOf(id) ? GRADE[gOf(id)][1] : soft ? '' : '#efe0bd', soft); if (!c) return; /* 치명타 잔상을 먹으로 칠하면 옆에 선 동료가 까맣게 깜빡인다 */ if (el.classList.contains('turn')) c.style.transform = 'scaleX(-1)';
    e.className = 'ghost baked'; e.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;z-index:${el.z - 1}`; e.append(c); el.parentNode.append(e);
    once(e, [{ transform: `translateX(${dx}px) ${base}`, opacity: op }, { transform: `translateX(${dx * 0.8}px) ${base}`, opacity: op * 0.85, offset: 0.35 }, { transform: `translateX(${dx * 0.25}px) ${base}`, opacity: 0 }], n, { easing: 'ease-in-out' });
  }
  function haunt(id) { echo = id; let last = null, t0 = 0; (function step(t) { if (echo !== id || !els[id]) return; requestAnimationFrame(step); if (!t || t - t0 < ms(30)) return; const x = els[id].offsetLeft, y = els[id].offsetTop; if (last && Math.hypot(x - last[0], y - last[1]) > 44) { ghost(id, 0, 0.55, 560); t0 = t; last = [x, y]; } else if (!last) last = [x, y]; })(); }
  // 붓으로 그은 궤적
  function brush(pic, box, z, round, from, to, spin, flat) {
    const e = add('trail', `left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px;z-index:${Math.round(z)};--c:${tint ? GRADE[tint][1] : '#0000'}`), m = document.createElement('i'); m.style.backgroundImage = `url(${A}fx/trail_${pic}.webp)`; e.append(m); if (flat) e.style.transform = typeof flat === 'string' ? flat : `scaleY(${flat})`; // 둥근 궤적은 칼을 따라 돌며 7시까지 내려간다
    const mask = (a, c) => { const soft = round ? 26 : 16, u = round ? 'deg' : '%', o = round ? -90 : 0, g = `${round ? 'conic-gradient(from -90deg,' : 'linear-gradient(90deg,'} #0000 -400${u}, #0000 ${a - o - soft}${u}, #000 ${a - o}${u}, #000 ${c - o}${u}, #0000 ${c - o + 5}${u}, #0000 800${u})`; /* 양 끝의 먼 점 둘은 늘 같은 방식으로 그리게 한다. 점의 수가 바뀌면 그래픽 장치가 새로 준비하느라 멈칫한다 */ m.style.webkitMaskImage = g; m.style.maskImage = g; };
    const t0 = performance.now(), IN = spin ? 120 : 85, HOLDS = 70, OUT = 230; mask(from, from + (to - from) * 0.35);
    (function step() { const t = (performance.now() - t0) * FX.speed; if (t > IN + HOLDS + OUT) return e.remove(); const p = Math.min(1, t / IN), q = Math.max(0, (t - IN - HOLDS) / OUT); mask(from + (to - from) * 0.8 * q * q, from + (to - from) * (0.35 + 0.65 * p)); if (spin) m.style.transform = `rotate(${spin * (p * 0.9 + 0.1 * Math.min(1, t / (IN + HOLDS)))}deg)`; e.style.opacity = 1 - 0.75 * q * q; requestAnimationFrame(step); })();
  }
  const HEAVY = ['w_bar', 'w_hinge', 'w_bell', 'w_iron', 'w_censer', 'w_fist', 'w_spin', 'w_club', 'w_horn', 'w_lamp', 'w_fork', 'w_glass', 'w_flash'], THRUST = { rogue: 0.385, knight: 0.41 };
  const twin = (u, wp) => ['rogue', 'hook', 'brawler'].includes(u.key) && /twin|venom|sickle|fist|spin/.test(wp); // 두 손에 하나씩 들고 파고든다
  async function arc(id, wp, hook, hit, up, held) { tint = gOf(id); const [x, y, h] = at(id), R = h * (HOLD[wp].far + 0.05), ry = Math.min(R, h * 0.62), cy = y - h * (hook ? 0.42 : 0.46); if (hit) { await w(30); hit(); } brush(HEAVY.includes(wp) ? 'heavy' : 'slash', [x - R / 0.96, cy - R / 0.96, (2 * R) / 0.96, (2 * R) / 0.96], y + 7, 1, hook ? 0 : -75, 125, up ? 40 : held ? 30 : hook ? 62 : 82, (up ? -1 : 1) * (ry / R)) /* up: 아래에서 위로 올려 벤다 */; await w(hook ? 0 : 60); }
  const streak = (id, wp, lift) => { tint = gOf(id); const [x, y, h] = at(id), R = h * HOLD[wp].far, L = R * 1.75 + 30; brush('thrust', [x + R + 30 - L, y - h * lift - L * 0.32, L, L * 0.64], y + 7, 0, 0, 100); };
  function stab(id, wp, d) { pose(id, 'attack'); S.play('swing'); drive(id, -d); if (wp === 'w_sickle') arc(id, wp, 1); else if (HEAVY.includes(wp)) arc(id, wp, 1); else streak(id, wp, THRUST.rogue); }
  const settle = (id, n) => { const k = ++calm; setTimeout(() => { if (k === calm && els[id] && /attack/.test(els[id].dataset.pose)) pose(id, 'idle'); }, ms(n)); };
  function stick(id) { const a = mark[id]; if (!a || !els[id]) return; const [x, y, h] = at(id), e = document.createElement('i'), old = body(id).querySelectorAll('.shaft'); if (old.length > 2) old[0].remove(); e.className = 'shaft'; e.style.left = a.p[0] - x + h / 2 + 'px'; e.style.top = a.p[1] - y + h * 0.965 + 'px'; body(id).append(e); e.animate([0, 7, -5, 3, -2, 0].map((d) => ({ transform: `rotate(${a.an + d}deg)` })), { duration: ms(420), fill: 'forwards' }); }
  const pluck = () => all('.shaft').forEach((e) => { e.classList.add('off'); setTimeout(() => e.remove(), ms(400)); });
  async function shoot(id, goals, again, miss) {
    const wp = armOf(unit(id)); calm++;
    if (wp) { pose(id, 'raise'); await w(again ? 110 : 300); pose(id, 'draw'); await move(id, ['translateX(6px)', 'translateX(-6px)'], again ? 150 : 230, true); if (!again) await move(id, ['translateX(-6px)', 'translate(-7px, 1px)', 'translate(-6px, 0)'], 200, true); }
    else await move(id, ['none', 'translateX(-14px)'], again ? 120 : 300, true);
    still(id); pose(id, 'attack'); settle(id, 560); S.play('swing'); move(id, ['translateX(-6px)', 'translateX(-16px) rotate(-1.5deg)', 'none'], 260);
    const [x, y, h] = at(id), q = wp ? ARCH.attack.bow : [500, 260], from = [x + (q[0] / 640 - 0.5) * h + 40, y - h * 0.965 + (q[1] / 640) * h];
    await Promise.all(goals.filter((g) => els[g]).map((g, i) => { const gh = at(g)[2], c = chest(g), n = body(g).querySelectorAll('.shaft').length, off = miss.includes(g), p = off ? [c[0] + 620, c[1] - gh * 0.5] : [c[0] - gh * 0.05 + [0, -13, 11][n % 3], c[1] + [0, -gh * 0.09, gh * 0.08][n % 3]]; mark[g] = { p, an: (Math.atan2(p[1] - from[1], p[0] - from[0]) * 180) / Math.PI };
      return w(i * 45).then(() => { const f = fly('<i class="arrow"></i>', from, p, off ? 300 : 170); return off ? w(170) : f; }); }));
  }
  // ---------- 실비: 자세 그림만으로 움직인다 ----------
  // 활을 떠난 화살이 닿을 때까지. low: 발을 노린다, sky: 하늘로 쏘아 머리 위로 떨어진다
  function loosed(id, goals, miss, o = {}) {
    const [x, y, h] = at(id), q = (ARCH[els[id].dataset.shot] || ARCH.attack).bow, from = [x + (q[0] / 640 - 0.5) * h + 40, y - h * 0.965 + (q[1] / 640) * h], arrow = '<i class="arrow"></i>';
    return Promise.all(goals.filter((g) => els[g]).map(async (g, i) => {
      const [gx, gy, gh] = at(g), c = chest(g), n = body(g).querySelectorAll('.shaft').length, off = miss.includes(g);
      const p = off ? [gx + 620, c[1] - gh * 0.5] : o.low ? [gx - gh * 0.1 + n * 9, gy - gh * 0.09] : [c[0] - gh * 0.05 + [0, -13, 11][n % 3], c[1] + [0, -gh * 0.09, gh * 0.08][n % 3]];
      mark[g] = { p, an: (Math.atan2(p[1] - from[1], p[0] - from[0]) * 180) / Math.PI };
      if (!o.sky) { await w(i * 45); const f = fly(arrow, from, p, off ? 300 : o.t || 170); return off ? w(170) : f; }
      const foot = [gx - gh * 0.2, gy - 4], q2 = off ? [foot[0] - 30, foot[1]] : p; mark[g] = { p: q2, an: 74 };
      await w(i * 60); await Promise.all(Array.from({ length: o.sky }, (_, k) => w(k * 55).then(() => { const e = k === 0 ? q2 : [gx + [-0.42, 0.34, 0.05, -0.2, 0.5][k % 5] * gh, gy - (k % 2) * 12]; return fly(arrow, [e[0] - 150, e[1] - 620], e, 200); })));
    }));
  }
  const shape = (id, p) => { if (!els[id]) return; const s = swap; swap = null; els[id].dataset.shot = p; pose(id, p); swap = s; };
  const gleam = (id) => { tint = gOf(id); }, let1 = (id, p) => { still(id); shape(id, p); els[id].dataset.pose = 'attack'; S.play('swing'); if (echo === id) ghost(id, -16, 0.6, 420); };
  const SILBI = {
    async shot(id, goals, miss) { shape(id, 'reach'); await w(230); shape(id, 'raise'); await w(200); shape(id, 'draw'); await w(420); let1(id, 'attack'); await loosed(id, goals, miss); },
    async mark(id, goals, miss) { shape(id, 'raise'); await w(200); shape(id, 'kneedraw'); await w(480); let1(id, 'knee'); await loosed(id, goals, miss); },
    async pin(id, goals, miss) { shape(id, 'reach'); await w(200); shape(id, 'kneedraw'); await w(400); let1(id, 'knee'); await loosed(id, goals, miss, { low: 1, t: 150 }); },
    async last(id, goals, miss) { // 마무리 화살: 숨을 멈추고 오래 겨눈다
      const g = goals.find((q) => els[q]); shape(id, 'reach'); await w(220); shape(id, 'kneedraw'); cam(id, 0.75); await w(860); cam(); let1(id, 'knee'); await loosed(id, goals, miss, { t: 110 });
      if (g && !miss.includes(g)) { const [x, y, h] = at(g); gleam(id); brush('thrust', [x - h * 0.95, y - h * 0.76, h * 1.7, h * 0.54], y + 7, 0, 0, 100); }
    },
    async rain(id, goals, miss) { shape(id, 'reach'); await w(200); shape(id, 'skydraw'); await w(440); let1(id, 'sky'); SILBI.up(id, 3); await w(330); await loosed(id, goals, miss, { sky: 3 }); },
    up(id, n) { const [x, y, h] = at(id), q = ARCH.sky.bow, f = [x + (q[0] / 640 - 0.5) * h + 20, y - h * 0.965 + (q[1] / 640) * h]; for (let k = 0; k < n; k++) w(k * 50).then(() => fly('<i class="arrow"></i>', [f[0] - k * 8, f[1] + k * 6], [f[0] + 330 + k * 60, f[1] - 470], 210)); },
    async storm(id, goals, miss) { // 하늘 가득: 세 번 연달아 쏘아 올리고, 한꺼번에 쏟아진다
      shape(id, 'reach'); await w(220); for (let k = 0; k < 3; k++) { shape(id, 'skydraw'); await w(k ? 150 : 460); let1(id, 'sky'); SILBI.up(id, 3); await w(k < 2 ? 130 : 420); }
      shake(0.8); await loosed(id, goals, miss, { sky: 5 });
    },
    async hop(id, goals, miss) { // 물러서며 쏘기: 땅을 차고 뒤로 뛰며 쏘고, 미끄러져 내려앉는다
      const [x, y, h] = at(id); shape(id, 'raise'); await w(200); shape(id, 'hopdraw'); await w(260);
      const slide = (X, Y, t, ease) => { put(id, X, Y, h, 662); els[id].style.transition = `left ${ms(t)}ms ${ease}, top ${ms(t)}ms ${ease}`; };
      slide(x - 34, y - 46, 170, 'cubic-bezier(.2, .6, .5, 1)'); await w(110); let1(id, 'hop'); const f = loosed(id, goals, miss, { t: 180 });
      w(110).then(() => { slide(x - 60, y, 150, 'cubic-bezier(.5, 0, .9, .6)'); return w(150); }).then(() => { if (!els[id] || els[id].dataset.pose !== 'attack') return; shape(id, 'land'); els[id].dataset.pose = 'attack'; slide(x - 84, y, 260, 'ease-out'); });
      await f;
    },
    async cover(id, goals, miss) { // 엄호 사격: 무릎을 꿇고 세 발을 잇달아 쏘아 고개를 못 들게 한다
      shape(id, 'reach'); await w(200); shape(id, 'kneedraw'); await w(360); let1(id, 'knee');
      const g = goals.find((q) => els[q]); if (g) { const [x, y, h] = at(id), [gx, gy, gh] = at(g), q = ARCH.knee.bow, f = [x + (q[0] / 640 - 0.5) * h + 40, y - h * 0.965 + (q[1] / 640) * h]; [[-0.05, 0.78], [0.12, 0.5]].forEach(([a, c], k) => w(k * 90).then(() => fly('<i class="arrow"></i>', f, [gx + gh * a + 520, gy - gh * c - 60], 260))); await w(180); }
      await loosed(id, goals, miss);
    },
  };
  const silbi = (id) => swap && swap.id === id && unit(id).key === 'archer' && armOf(unit(id)) && drawn(id, swap.attack) ? swap.how : '';
  // ---------- 아네사: 자세 그림만으로 움직인다 ----------
  const spot = (id, X, Y) => { const [x, y, h] = at(id); return [x + (X / 640 - 0.5) * h, y - h * 0.965 + (Y / 640) * h]; }; // 자세 그림(640칸)의 한 점이 화면 어디인가
  const wisp = (n, z0, c, z = z0 * 1.55) => `<i class="wisp ${c || ''}" style="width:${z}px;height:${z}px;left:${-z / 2}px;top:${-z / 2}px;background-image:url(${A}fx/ink_${n}.webp)"></i>`;
  // 그림 하나가 떠올랐다 사라진다
  const rise = (n, x, y, z, up, t, wait, cls) => w(wait).then(() => once(add('fly ' + (cls || ''), '', 'div').appendChild(Object.assign(document.createElement('div'), { innerHTML: wisp(n, z) })).parentNode, [{ transform: `translate(${x}px,${y + 16}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x}px,${y}px) scale(1.1)`, opacity: 1, offset: 0.25 }, { transform: `translate(${x}px,${y - up * 0.6}px)`, opacity: 1, offset: 0.7 }, { transform: `translate(${x}px,${y - up}px) scale(.7)`, opacity: 0 }], t));
  const smoky = (id) => armOf(unit(id)) === 'w_censer';
  const ANESA = {
    async brand(id, goals) { // 낙인: 지팡이를 창처럼 당겼다가, 다가서며 곧게 내질러 지진다
      shape(id, 'pull'); await w(420); go(id, goals); await reach(id, 150); let1(id, 'thrust'); streak(id, armOf(unit(id)), 0.39); await w(70); settle(id, 620);
    },
    async smoke(id, goals, miss) { // 부식 바늘: 향로를 크게 휘둘러 독한 연기를 날린다
      shape(id, 'raise'); await w(430); let1(id, 'attack'); await w(120); const f = spot(id, 640, 380);
      await Promise.all(goals.filter((g) => els[g]).map((g) => { const c = chest(g), to = miss.includes(g) ? [c[0] + 480, c[1] - 120] : c; return Promise.all([[0, 74], [70, 54], [130, 40]].map(([t, z], k) => w(t).then(() => fly(wisp('fume', z), f, [to[0], to[1] + (k - 1) * 26], 300)))); })); settle(id, 480);
    },
    async give(id, goals) { // 한 사람 치유: 가슴에 손을 얹어 기도하고, 모은 빛을 내밀어 건넨다
      const g = goals.find((q) => els[q] && q !== id); shape(id, 'pray'); cam(id, 0.6); const [x, y] = spot(id, 340, 250); [0, 1, 2].forEach((k) => rise('ember', x + [-26, 22, 0][k], y - k * 10, 26 + k * 4, 46, 620, k * 130)); await w(720);
      cam(); if (!g) { await w(80); return; } shape(id, 'give'); S.play('mark'); await w(130); const f = spot(id, 515, 320); await Promise.all([0, 70, 130].map((t, k) => w(t).then(() => fly(wisp('ember', 46 - k * 9), f, chest(g), 330))));
    },
    async sing(id, goals) { // 모두에게: 지팡이를 높이 들었다가, 팔을 벌려 노래한다
      const n = smoky(id) ? 'fume' : 'ember'; shape(id, 'lift'); S.play('mark'); await w(520); shape(id, 'sing'); await w(180); const f = spot(id, 569, 150);
      await Promise.all(goals.filter((g) => els[g] && g !== id).map((g, i) => w(i * 90).then(() => Promise.all([0, 80].map((t, k) => w(t).then(() => fly(wisp(n, 48 - k * 14), f, chest(g), 400))))))); await w(160);
    },
    async plant(id, goals) { // 성역: 높이 든 지팡이를 땅에 꽂고 무릎을 꿇는다. 땅에서 빛이 솟는다
      shape(id, 'lift'); await w(500); shape(id, 'plant'); S.play('swing'); const [x, y] = spot(id, 519, 628); shock(x, y, at(id)[2] * 0.8); shake(0.9); await w(160);
      goals.filter((g) => els[g]).forEach((g, i) => { const [gx, gy, gh] = at(g); [-0.3, 0, 0.3].forEach((a, k) => rise('ember', gx + a * gh, gy - gh * (k === 1 ? 0.14 : 0.06), 30, gh * 0.45, 760, i * 70 + k * 60)); }); await w(620);
    },
    async candles(id, goals) { // 천 개의 촛불: 불을 하늘로 들어 올리고, 꽂는 순간 모두의 둘레에 촛불이 켜진다
      shape(id, 'lift'); cam(id, 0.8); const [x, y] = spot(id, 505, -30); for (let k = 0; k < 6; k++) rise('ember', x + [-46, 40, -20, 54, -60, 8][k], y + [10, -6, -30, 34, 40, -44][k], 24 + (k % 3) * 8, 60, 700, k * 110); await w(980); cam();
      shape(id, 'plant'); S.play('swing'); const [px, py] = spot(id, 519, 628); shock(px, py, at(id)[2]); shake(1.4); await w(120);
      goals.filter((g) => els[g]).forEach((g, i) => { const [gx, gy, gh] = at(g); for (let k = 0; k < 7; k++) rise('ember', gx + (((k * 37) % 70) / 100 - 0.35) * gh, gy - gh * (0.05 + ((k * 23) % 60) / 100), 22 + (k % 3) * 9, gh * 0.4, 1000, i * 60 + k * 70); }); await w(820);
    },
    async listen(id, goals) { // 고해: 무릎을 꿇고 귀 기울인다. 동료의 근심이 아네사에게로 옮겨 온다
      const g = goals.find((q) => els[q] && q !== id); shape(id, 'listen'); cam(id, 0.7); await w(520); if (g) { const to = spot(id, 480, 180); await Promise.all([0, 170, 330].map((t, k) => w(t).then(() => fly(wisp('fume', 46 - k * 8, 'grief'), chest(g), to, 520)))); } await w(300); cam(); await w(100);
    },
  };
  const anesa = (id) => swap && swap.id === id && unit(id).key === 'priest' && armOf(unit(id)) && drawn(id, swap.attack) && ANESA[swap.how] ? swap.how : '';
  // ---------- 로제트: 자세 그림만으로 움직인다 ----------
  // 몸이 직접 부딪는 기술은 적에게 바짝 붙는다. reach: 발 가운데에서 닿는 곳까지(키의 몇 배)
  const bump = (id, goals, reach) => { const h = at(id)[2], l = goals.filter((g) => els[g]).map(at).sort((a, c) => a[0] - c[0]); if (l.length) put(id, l[0][0] - l[0][2] * 0.14 - h * reach, l[0][1] + 4, h, l[0][1] + 6); };
  const fore = (id) => { els[id].style.setProperty('--z', 655); els[id].z = 655; }; // 뒤로 뺀 무기가 옆 동료에게 가리지 않게 앞으로 나온다
  const rosUp = (id) => (drawn(id, 'raise') ? 'raise' : 'ward'); // 랜스는 치켜든 그림이 없다
  const side = (id, wp) => { tint = gOf(id); const [x, y, h] = at(id), R = h * (HOLD[wp].far + 0.05); brush(HEAVY.includes(wp) ? 'heavy' : 'slash', [x - R / 0.96, y - h * 0.44 - R / 0.96, (2 * R) / 0.96, (2 * R) / 0.96], y + 7, 1, -70, 118, 70, 0.4); }; // 옆으로 눕힌 궤적
  const glint = (id, goals) => goals.filter((g) => els[g]).forEach((g, i) => { const [x, y, h] = at(g); rise('glint', x - h * 0.16, y - h * 0.62, 34, h * 0.12, 620, i * 80); rise('glint', x + h * 0.17, y - h * 0.42, 24, h * 0.12, 620, i * 80 + 120); });
  const ROSETTE = {
    async slash(id, goals) { // 대검 베기: 몸을 틀어 뒤로 뺐다가, 다가서며 옆으로 크게 쓸어 벤다
      const wp = armOf(unit(id)); shape(id, 'wind'); await w(440); go(id, goals); await reach(id, 150); let1(id, 'sweep'); side(id, wp); await w(80); settle(id, 640);
    },
    async chop(id, goals) { // 내려찍기: 치켜들고 다가서서 곧게 내려찍는다
      const wp = armOf(unit(id)); shape(id, rosUp(id)); await w(430); go(id, goals); await reach(id, 150); let1(id, 'attack'); if (drawn(id, 'raise')) await arc(id, wp, 0); else streak(id, wp, THRUST.knight); await w(70); settle(id, 640);
    },
    async triple(id, goals) { // 세 번 벤다: 옆으로, 위에서, 다시 옆으로
      const wp = armOf(unit(id)); shape(id, 'wind'); await w(400); go(id, goals); await reach(id, 150); let1(id, 'sweep'); side(id, wp); await w(170); shape(id, rosUp(id)); await w(150); let1(id, 'attack'); if (drawn(id, 'raise')) await arc(id, wp, 0); else streak(id, wp, THRUST.knight); await w(150); shape(id, 'wind'); await w(130); let1(id, 'sweep'); side(id, wp); await w(80); settle(id, 1150);
    },
    async ram(id, goals) { // 방패로 들이받기: 방패 뒤에 웅크렸다가 단숨에 밀고 들어간다
      shape(id, 'coil'); await w(480); bump(id, goals, 0.5); await reach(id, 120); let1(id, 'shove'); await w(40); const [x, y, h] = at(id); INK.spark($('cam'), x + h * 0.42, y - h * 0.46, h * 0.6, FX.speed); shake(1); settle(id, 640);
    },
    async hilt(id, goals) { // 칼자루 치기: 무기를 당겨 들었다가 자루 끝으로 턱을 친다
      shape(id, 'ward'); await w(420); bump(id, goals, 0.4); await reach(id, 130); let1(id, 'pommel'); await w(40); const [x, y] = spot(id, 586, 200); INK.spark($('cam'), x, y, at(id)[2] * 0.6, FX.speed); settle(id, 640);
    },
    async rush(id, goals) { // 돌격: 웅크렸다가 땅을 박차고 달려가 그대로 꿰뚫는다
      const wp = armOf(unit(id)); shape(id, 'coil'); await w(400); shape(id, 'dash'); S.play('swing'); haunt(id); go(id, goals); await reach(id, 230); if (echo === id) echo = null; let1(id, 'attack'); streak(id, wp, THRUST.knight); await w(70); settle(id, 640);
    },
    async mountain(id, goals) { // 산 가르기: 하늘 끝까지 치켜들고 숨을 멈춘 뒤, 온몸을 실어 땅까지 가른다
      const wp = armOf(unit(id)); shape(id, 'heave'); cam(id, 0.8); await w(920); cam(); go(id, goals); await reach(id, 210); let1(id, 'crash'); tint = gOf(id); const [x, y, h] = at(id), R = h * (HOLD[wp].far + 0.16); brush(HEAVY.includes(wp) ? 'heavy' : 'slash', [x - R / 0.96, y - h * 0.5 - R / 0.96, (2 * R) / 0.96, (2 * R) / 0.96], y + 7, 1, -80, 128, 88, 0.92); await w(70); shock(x + h * 0.62, y, h * 1.1); shake(1.9); await w(30); settle(id, 760);
    },
    async wall(id, goals) { // 문이 되다: 동료 앞으로 걸어 나가 방패를 세운다
      const g = goals.find((q) => els[q] && q !== id); shape(id, 'coil'); await w(200); if (g) { const [x, y] = at(g), h = at(id)[2]; put(id, x + 120, y + 6, h, 655); await w(230); } shape(id, 'wall'); S.play('mark'); const [x, y, h] = at(id); INK.spark($('cam'), x + h * 0.36, y - h * 0.6, h * 0.5, FX.speed); if (g) glint(id, [g]); await w(780);
    },
    async lock(id, goals) { // 빗장 잠그기: 방패를 앞세워 버티고 서면 모두가 단단해진다
      shape(id, 'coil'); await w(320); shape(id, 'wall'); S.play('swing'); const [x, y, h] = at(id); shock(x, y, h * 0.8); shake(0.8); await w(140); glint(id, goals); await w(760);
    },
    async vow(id, goals) { // 맹세: 무기를 가슴 앞에 곧게 세우고 눈을 감는다
      shape(id, 'oath'); S.play('mark'); cam(id, 0.6); const [x, y] = spot(id, 492, 30); rise('glint', x, y, 52, 14, 700, 160); await w(520); cam(); glint(id, goals); await w(740);
    },
    async knock(id) { // 문고리 울리기: 무기로 방패를 두 번 두들겨 적을 부른다
      for (let k = 0; k < 2; k++) { shape(id, 'ward'); await w(k ? 170 : 300); shape(id, 'bang'); S.play('swing'); const [x, y, h] = at(id); INK.spark($('cam'), x + h * 0.24, y - h * 0.52, h * (0.5 + k * 0.25), FX.speed); shake(0.5 + k * 0.4); await w(k ? 640 : 200); }
    },
    async stance(id) { // 반격 자세: 방패를 내밀고 무기를 뒤로 겨눈 채 기다린다
      shape(id, 'coil'); await w(220); shape(id, 'ward'); S.play('mark'); const [x, y] = spot(id, 110, 90); rise('glint', x, y, 44, 8, 640, 200); await w(860);
    },
  };
  const rosette = (id) => swap && swap.id === id && unit(id).key === 'knight' && armOf(unit(id)) && drawn(id, swap.attack) && ROSETTE[swap.how] ? swap.how : '';
  // ---------- 핀: 자세 그림만으로 움직인다 ----------
  const jump = (id, x, y, z) => { put(id, x, y, at(id)[2], z || 655); els[id].style.transition = 'none'; }; // 그림자처럼 사이를 건너뛰어 나타난다
  const smoke = (id, n = 4) => { const [x, y, h] = at(id); for (let k = 0; k < n; k++) rise('fume', x + [-0.2, 0.18, -0.04, 0.26, -0.3, 0.08][k] * h, y - h * [0.16, 0.24, 0.42, 0.5, 0.36, 0.1][k], h * 0.34, h * 0.14, 620, k * 35, 'shade'); };
  const gone = (id, on) => els[id] && els[id].classList.toggle('veil', on), turn = (id, on) => els[id] && els[id].classList.toggle('turn', on);
  const poke = (id, wp, back) => { tint = gOf(id); const [x, y, h] = at(id), L = h * HOLD[wp].far * 1.75 + 30, R = h * HOLD[wp].far + 30; brush('thrust', [back ? x - R : x + R - L, y - h * THRUST.rogue - L * 0.32, L, L * 0.64], y + 7, 0, 0, 100, 0, back ? 'scaleX(-1)' : 0); };
  const PIN = {
    async stab(id, goals) { // 급소 찌르기: 낮게 겨누다가 미끄러지듯 파고들어 한 번에 찌른다
      const wp = armOf(unit(id)); shape(id, 'raise'); await w(420); go(id, goals); await reach(id, 140); let1(id, 'attack'); poke(id, wp); await w(70); settle(id, 620);
    },
    async behind(id, goals) { // 뒤통수 치기: 연기 속으로 사라졌다가 적의 등 뒤에서 찌른다
      const wp = armOf(unit(id)), g = goals.find((q) => els[q]); shape(id, 'hide'); await w(340); smoke(id); S.play('mark'); await w(110); gone(id, 1); await w(240); if (!g) { gone(id, 0); return; }
      const [gx, gy, gh] = at(g), h = at(id)[2]; jump(id, gx + gh * 0.1 + h * 0.52, gy + 4); turn(id, 1); shape(id, 'raise'); smoke(id, 3); gone(id, 0); await w(250); let1(id, 'attack'); poke(id, wp, 1); rear = g; await w(70); settle(id, 620);
    },
    async venom(id, goals) { // 독 바른 날: 날에 독을 흘리고, 미끄러져 들어가 발목을 벤다
      const wp = armOf(unit(id)); shape(id, 'smear'); const [x, y] = spot(id, 540, 250); rise('bubble', x, y, 26, 16, 520, 160); rise('bubble', x + 22, y - 8, 18, 18, 520, 330); await w(700); go(id, goals); shape(id, 'slide'); await reach(id, 170); let1(id, 'slide'); arc(id, wp, 1); const g = goals.find((q) => els[q]); if (g) { const [gx, gy, gh] = at(g); [-0.16, 0.05, 0.2].forEach((a, k) => rise('bubble', gx + a * gh, gy - gh * 0.18, 26 + k * 5, gh * 0.24, 700, 60 + k * 70)); } await w(80); settle(id, 640);
    },
    async knife(id, goals, miss) { // 단검 던지기: 한 손으로 겨누고 팔을 뒤로 젖혔다가 던진다
      const wp = armOf(unit(id)); shape(id, 'aim'); await w(520); let1(id, drawn(id, 'fling') ? 'fling' : 'throw'); settle(id, 640); const f = spot(id, 610, 230);
      await Promise.all(goals.filter((g) => els[g]).map((g) => { const c = chest(g); return fly(`<i class="knife" style="background-image:url(${RIG.art(wp, gOf(id))})"></i>`, f, miss.includes(g) ? [c[0] + 560, c[1] - 90] : c, 190); }));
    },
    async slash(id, goals) { // 두 손 베기: 팔을 엇갈려 웅크렸다가, 다가서며 활짝 펼쳐 벤다
      const wp = armOf(unit(id)); shape(id, 'fold'); await w(420); go(id, goals); await reach(id, 140); let1(id, 'cross'); arc(id, wp, 0); await w(60); arc(id, wp, 1); await w(60); settle(id, 640);
    },
    async rip(id, goals) { // 상처 찢기: 두 날을 박아 넣고, 팔을 오므리며 잡아 뜯는다
      const wp = armOf(unit(id)); shape(id, 'raise'); await w(400); go(id, goals); await reach(id, 140); let1(id, 'cross'); arc(id, wp, 0); await w(260); let1(id, 'fold'); arc(id, wp, 1); shake(0.6); await w(70); settle(id, 640);
    },
    async triple(id, goals) { // 세 번 벤다
      const wp = armOf(unit(id)); shape(id, 'fold'); await w(400); go(id, goals); await reach(id, 140); let1(id, 'cross'); arc(id, wp, 0); await w(190); shape(id, 'fold'); await w(120); let1(id, 'cross'); arc(id, wp, 1); await w(190); shape(id, 'raise'); await w(120); let1(id, 'attack'); poke(id, wp); await w(70); settle(id, 1150);
    },
    async pick(id, goals) { // 소매치기: 스치듯 다가가 주머니를 털고, 물러나 돈주머니를 던져 보인다
      shape(id, 'raise'); await w(330); bump(id, goals, 0.4); shape(id, 'snatch'); await reach(id, 190); let1(id, 'snatch'); S.play('mark'); await w(90);
    },
    async vanish(id) { // 그림자 숨기: 웅크려 연기를 두르고 어둠에 녹아든다
      shape(id, 'hide'); await w(260); smoke(id, 6); S.play('mark'); await w(170); gone(id, 1); await w(430); smoke(id, 2); gone(id, 0); await w(380);
    },
    async rest(id) { // 숨 고르기: 한쪽 무릎을 꿇고 길게 내쉰다
      shape(id, 'rest'); cam(id, 0.7); await w(560); const [x, y] = spot(id, 440, 330); INK.breath($('cam'), x, y, at(id)[2] * 0.42, FX.speed); await w(820); cam(); await w(140);
    },
    async dare(id) { // 덤벼!: 히죽 웃으며 손가락을 까딱인다
      shape(id, 'raise'); await w(200); shape(id, 'beckon'); S.play('mark'); cam(id, 0.6); await w(860); cam(); await w(120);
    },
    async three(id, goals) { // 그림자 셋: 사라진 뒤 위, 뒤, 앞에서 차례로 찌르고, 적을 지나쳐 멈춰 선다
      const wp = armOf(unit(id)), g = goals.find((q) => els[q]); shape(id, 'hide'); cam(id, 0.8); await w(520); smoke(id, 6); S.play('mark'); await w(150); gone(id, 1); await w(300); cam(); if (!g) { gone(id, 0); return; }
      const [gx, gy, gh] = at(g), h = at(id)[2], cut = async (p, x, y, t) => { jump(id, x, y); turn(id, t); shape(id, p); els[id].dataset.pose = 'attack'; gone(id, 0); S.play('swing'); if (p === 'cross') arc(id, wp, 0); else poke(id, wp, t); await w(150); ghost(id, 0, 0.7, 520); gone(id, 1); smoke(id, 2); await w(70); };
      await cut('leap', gx - gh * 0.08 - h * 0.42, gy - h * 0.3, 0); await cut('attack', gx + gh * 0.1 + h * 0.5, gy + 4, 1); await cut('cross', gx - gh * 0.08 - h * 0.44, gy + 4, 0);
      jump(id, Math.min(W - h * 0.4, gx + gh * 0.34 + h * 0.36), gy + 8); turn(id, 0); shape(id, 'after'); els[id].dataset.pose = 'attack'; gone(id, 0); await w(330); settle(id, 1300); shake(1.4);
    },
  };
  const pin = (id) => swap && swap.id === id && unit(id).key === 'rogue' && armOf(unit(id)) && drawn(id, swap.attack) && PIN[swap.how] ? swap.how : '';
  const FAR = ['lamp', 'tuner', 'sew', 'archer']; // 다가가지 않고 치는 사람들
  const kindOf = (u) => { const wp = armOf(u); if (u.key === 'archer') return 'arrow'; if (wp) return HEAVY.includes(wp) ? 'blunt' : /lance|twin|venom|needle/.test(wp) ? 'pierce' : 'slash'; if (!hero(u)) return Lab.foeKind(u.key) === 'beast' && kin(u).blow === 'slash' ? 'bite' : kin(u).blow; return D.HEROES[u.key].blow; };
  // 적에게 다가선다. 여럿을 칠 때는 가운데로
  function go(id, goals) {
    const h = at(id)[2], l = goals.filter((g) => els[g]).map(at), wp = armOf(unit(id)), far = wp ? HOLD[wp].far : 0; if (!l.length) return;
    if (hero(unit(id))) { const [x, y, gh] = l.slice().sort((a, c) => a[0] - c[0])[0]; put(id, x - (far ? gh * 0.04 + h * far * 0.76 : gh * 0.22 + h * 0.28), l.length > 1 ? 478 : y + 4, h, l.length > 1 ? 640 : y + 6); }
    else { const [x, y, gh] = l.slice().sort((a, c) => c[0] - a[0])[0]; put(id, Math.min(at(id)[0], x + gh * 0.3 + h * 0.34), l.length > 1 ? Math.max(500, at(id)[1]) : y + 4, h, l.length > 1 ? 640 : y + 6); }
  }
  // 겁내지 않고 몸을 실어 파고든다: 단숨에 밀고 들어가, 벤 채로 잠깐 버티고, 물러난다
  const drive = (id, from) => body(id).animate([{ transform: `translateX(${from}px)` }, { transform: 'translate(48px, 3px) rotate(4deg)', offset: 0.18 }, { transform: 'translate(42px, 3px) rotate(4deg)', offset: 0.74 }, { transform: 'none' }], { duration: ms(720), easing: 'ease-out' }).finished.catch(() => {});
  // 기술마다 다른 움직임. 그 자세의 그림이 있을 때만 쓴다. 맞는 순간에 끝난다
  const WAY = {
    async swing(id, wp) { pose(id, 'raise'); await move(id, ['none', 'translateX(-22px) rotate(-3deg)'], 330, true); await reach(id, 70); still(id); S.play('swing'); if (twin(unit(id), wp)) { tint = gOf(id); pose(id, 'attack'); drive(id, -30); arc(id, wp, 0); await w(60); arc(id, wp, 1); await w(60); } else { await arc(id, wp, 1, () => { pose(id, 'attack'); drive(id, -26); }); await w(80); } },
    async ram(id) { pose(id, 'raise'); await move(id, ['translateX(-110px)', 'translate(-122px, 3px) scale(1.02, .97)'], 330, true); await reach(id); still(id); pose(id, 'attack'); S.play('swing'); drive(id, -110); await w(110); clash(id, 0.7); },
    async jab(id) { pose(id, 'raise'); await move(id, ['none', 'translateX(-16px) rotate(-2deg)'], 280, true); await reach(id); still(id); pose(id, 'attack'); S.play('swing'); drive(id, -20); await w(80); clash(id, 0.5); },
    async run(id, wp) { pose(id, 'raise'); await move(id, ['translateX(-150px)', 'translate(-90px, -9px)', 'translate(-40px, 0)'], 330, true); await reach(id); still(id); S.play('swing'); pose(id, 'attack'); streak(id, wp, 0.41); drive(id, -40); await w(80); },
    async leap(id, wp) { pose(id, 'raise'); await move(id, ['translate(-70px, 0)', 'translate(-80px, 8px) scale(1.04, .92)'], 300, true); await reach(id); still(id); pose(id, 'attack'); S.play('swing'); await move(id, ['translate(-90px, -20px)', 'translate(-40px, -104px) rotate(-7deg)', 'translate(4px, -14px)'], 250, true); streak(id, wp, 0.33); move(id, ['translate(4px, -14px)', 'translate(14px, 0)', 'none'], 240); await w(40); },
    async slide(id, wp) { pose(id, 'raise'); await move(id, ['translateX(-120px)', 'translate(-130px, 5px) scale(1.03, .94)'], 270, true); await reach(id); still(id); pose(id, 'attack'); S.play('swing'); drive(id, -130); await w(70); arc(id, wp, 1); await w(60); },
    // 서린의 비장의 한 수: 숨을 멈췄다가 적을 뚫고 등 뒤까지 지나간다. 한 박자 뒤에 베인 자국이 터진다
    async flash(id, wp, goals) { // 파도 가르기: 칼을 거두고 숨을 멈춘다 → 번쩍 지나친다 → 등지고 칼을 넣는다 → 딸깍 하는 순간 적이 갈라진다
      const g = goals.find((q) => els[q]), [x, y, h] = at(id), [gx, gy, gh] = g ? at(g) : [x + 200, y, h];
      const line = (z, k) => { tint = gOf(id); brush('thrust', [gx - gh * 0.95 * k, gy - gh * 0.49 - gh * 0.31 * k, gh * 1.9 * k, gh * 0.62 * k], z, 0, 0, 100); };
      pose(id, 'raise'); cam(g || id, 0.85); await w(240); haunt(id); put(id, gx - gh * 0.32 - h * 0.62, gy + 4, h, 664); els[id].style.transition = `left ${ms(500)}ms cubic-bezier(.4, 0, .25, 1), top ${ms(500)}ms cubic-bezier(.4, 0, .25, 1)`; await w(520); echo = null; await w(180); if (drawn(id, 'grip')) { pose(id, 'grip'); S.play('mark'); } await w(720); // 칼을 거둔 채 적과 같은 줄로 스륵 내려와, 거리를 두고 숨을 멈춘다
      haunt(id); S.play('swing'); pose(id, drawn(id, 'slip') ? 'slip' : 'attack'); put(id, Math.min(1190, gx + gh * 0.3 + h * 0.5), gy + 4, h, 664); els[id].style.transition = `left ${ms(130)}ms linear, top ${ms(130)}ms linear`; await w(70); line(658, 1); await w(300);
      pose(id, 'attack'); await w(720); // 칼을 넣는 동안의 고요
      if (drawn(id, 'shut')) pose(id, 'shut'); S.play('mark'); await w(130); cam(); shake(1.2); S.play('swing'); line(666, 1.7); await w(40);
    },
    async cut(id, wp, goals) { // 정면베기: 그 자리에서 치켜들고, 적 앞까지 곧장 가서, 벤 채로 멈춘다. 몸은 자세 그림으로만 움직인다
      const l = goals.filter((g) => els[g]).map(at).sort((a, c) => a[0] - c[0]), h = at(id)[2]; if (!l.length) return;
      pose(id, 'raise'); await w(260); const [x, y, gh] = l[0], T = 240;
      put(id, x - gh * 0.08 - h * 0.44, y + 4, h, y + 6); els[id].style.transition = `left ${ms(T)}ms linear, top ${ms(T)}ms linear`; await reach(id, T + 20);
      S.play('swing'); pose(id, 'attack'); await arc(id, wp, 0, null, 0, 1);
    },
    async pass(id, wp, goals) { // 스쳐 베기: 몸을 숙인 채 곧장 달려가 아래에서 위로 그으며 적을 지나치고, 바로 뒤에서 벤 채로 멈춘다
      const l = goals.filter((g) => els[g]).map(at).sort((a, c) => a[0] - c[0]), h = at(id)[2]; if (!l.length) return;
      const go1 = async (X, T, ease) => { put(id, X, y + 4, h, y + 6); els[id].style.transition = `left ${ms(T)}ms ${ease}, top ${ms(T)}ms linear`; await reach(id, T); }, [x, y, gh] = l[0];
      pose(id, 'raise'); await w(200); await go1(x - gh * 0.1 - h * 0.42, 210, 'linear');
      S.play('swing'); pose(id, 'attack'); arc(id, wp, 0, null, 1); go1(x + gh * 0.52, 190, 'ease-out'); await w(70);
    },
    async filch(id, wp, goals, miss) { // 소매치기: 낮게 달려가 검집 끝으로 돈주머니를 걸어 채며 적을 지나친다. 빗나가면 빈손으로 지나친다
      const g = goals.find((q) => els[q]), h = at(id)[2]; if (!g) return; const [x, y, gh] = at(g);
      const go1 = async (X, T, ease) => { put(id, X, y + 4, h, y + 6); els[id].style.transition = `left ${ms(T)}ms ${ease}, top ${ms(T)}ms linear`; await reach(id, T); };
      pose(id, 'raise'); await w(200); await go1(x - gh * 0.1 - h * 0.42, 210, 'linear');
      S.play('swing'); go1(x + gh * 0.72, 190, 'linear'); await w(150); if (!miss.includes(g)) pose(id, 'attack'); await w(30);
    },
    async chop(id, wp) { // 떨어진 데서 치켜들고, 땅을 박차고 파고들며 벤다
      await move(id, ['translateX(-170px) rotate(2deg)', 'translateX(-170px)'], 230, true); /* 먼저 걸어 나온 뒤에 치켜든다 */ pose(id, 'raise'); await move(id, ['translateX(-170px)', 'translate(-182px, 5px) scale(1.03, .95)'], 300, true); await reach(id, 90); S.play('swing');
      await move(id, ['translate(-182px, 5px) scale(1.03, .95)', 'translate(-90px, 3px) rotate(2deg)', 'translateX(-14px) rotate(3deg)'], 150, true); still(id); // 발을 떼지 않고 파고든다
      await arc(id, wp, 0, () => { pose(id, 'attack'); drive(id, -14); }); await w(70); if (drawn(id, 'through')) setTimeout(() => { if (els[id] && els[id].dataset.pose === 'attack') pose(id, 'through'); }, ms(160)); // 칼이 몸 뒤 아래까지 빠진다
    },
  };
  // 토하고, 뿌리고, 노려보고, 울리는 것. 달려들지 않고 한 발만 나와서 한다
  const SPOT = /^(spew|saltdust|vent|hush|gaze|bilge|haul|cavein|fortissimo|surge|f_gush|f_spill|f_seat|f_cast|p_glare|p_point|p_signal|p_fall|t_lure|j_collapse|j_backwash|j_drain|j_toll|j_peal|j_x_(blast|thorn|rest|fog|steam|knell))$/;
  const DASH = /^(leap|p_rush|p_step)$/; // 뒤에 있다가 뛰쳐나오는 것
  const skillId = (u, name) => { const s = u.aim && D.FOE_SKILLS[u.aim.id]; return s && s.name === name ? u.aim.id : Object.keys(D.FOE_SKILLS).find((q) => D.FOE_SKILLS[q].name === name); };
  const stays = (u, name) => { const k = skillId(u, name); return !!(kin(u).still || u.key === 'bell' || (k && !DASH.test(k) && (SPOT.test(k) || D.FOE_SKILLS[k].from.every((r) => r > 1)))); };
  // 제자리에서 치는 공격인가: 카메라가 치는 사람을 먼저 비추고, 날아가는 것을 따라 맞는 쪽으로 간다
  function farOff(u, name) {
    if (hero(u)) return !!silbi(u.uid) || !!(swap && swap.id === u.uid && /^(throw|cast|knife|smoke)$/.test(swap.how)) || (FAR.includes(u.key) && !anesa(u.uid) && !pin(u.uid) && !rosette(u.uid));
    return stays(u, name);
  }
  async function heroStrike(u, goals, miss) {
    const id = u.uid, wp = armOf(u), how = wp && swap && swap.id === id && drawn(id, swap.attack) && swap.how;
    if (silbi(id)) return SILBI[how](id, goals, miss);
    if (anesa(id)) return ANESA[how](id, goals, miss);
    if (pin(id)) { fore(id); return PIN[how](id, goals, miss); }
    if (rosette(id)) { fore(id); return ROSETTE[how](id, goals, miss); }
    if (how === 'throw' || how === 'cast') { // 제자리에서 던지거나 겨눈다
      pose(id, 'raise'); await move(id, ['none', 'translate(-16px, 2px) rotate(-4deg)'], 320, true); await w(90); still(id); pose(id, 'attack'); S.play('swing'); move(id, ['translateX(-16px)', 'translateX(20px)', 'none'], 240);
      const [x, y, h] = at(id), from = [x + h * 0.3, y - h * 0.6]; await Promise.all(goals.filter((g) => els[g]).map((g) => { const c = chest(g), to = miss.includes(g) ? [c[0] + 560, c[1] - 90] : c; return fly(how === 'throw' ? `<i class="knife" style="background-image:url(${RIG.art(wp, gOf(id))})"></i>` : '<i class="ember"></i>', from, to, how === 'throw' ? 190 : 260); })); return;
    }
    if (/^(cut|pass|flash|filch)$/.test(how)) return WAY[how](id, wp, goals, miss);
    if (how && how !== 'stab') { pose(id, 'idle'); await move(id, ['none', 'translate(-14px, 2px) rotate(-4deg)'], 130, true); still(id); if (how === 'run' || how === 'ram') pose(id, 'raise'); go(id, goals); return WAY[how](id, wp, goals); }
     pose(id, 'idle'); await move(id, ['none', 'translate(-14px, 2px) rotate(-4deg)'], 130, true); still(id);
    if (u.key === 'archer') return shoot(id, goals, 0, miss);
    if (FAR.includes(u.key)) { if (wp) pose(id, 'raise'); await move(id, ['none', 'translate(-10px, -6px)'], 260, true); if (wp) await w(120); still(id); pose(id, 'attack'); S.play('swing'); move(id, ['translateX(-10px)', 'translateX(18px)', 'none'], 260); if (D.HEROES[u.key].blow === 'fire') await Promise.all(goals.filter((g) => els[g]).map((g) => fly('<i class="ember"></i>', chest(id), chest(g), 240))); else await w(140); return; }
    go(id, goals);
    if (wp && twin(u, wp)) { pose(id, 'raise'); await move(id, ['translate(-60px, 0)', 'translate(-60px, 5px)', 'translate(-60px, 0)'], 290, true); await move(id, ['translate(-60px, 0)', 'translate(-74px, 5px) scale(1.03, .94)'], 170, true); await reach(id, 60); still(id); stab(id, wp, 70); await w(80); return; }
    if (wp && HOLD[wp].raise) { pose(id, 'raise'); if (u.key === 'musa') await w(240); else await move(id, ['none', 'translateY(-16px)', 'none'], 290); await move(id, ['none', 'translate(-6px, 2px) rotate(-3deg)'], 110); await reach(id); S.play('swing'); await arc(id, wp, 0, () => { pose(id, 'attack'); drive(id, -12); }); await w(70); if (u.key === 'priest') settle(id, 480); return; }
    await move(id, ['none', 'translateY(-16px)', 'none'], 290);
    if (wp) { await reach(id); S.play('swing'); pose(id, 'attack'); streak(id, wp, THRUST.knight); drive(id, -34); await w(70); return; }
    await move(id, ['none', 'translate(-20px, 2px) rotate(-5deg)'], 170, true); await reach(id); still(id); pose(id, 'attack'); S.play('swing'); drive(id, -24); await w(90);
  }
  // 막는 자세를 잡은 사람인가
  const held = (id) => { const u = unit(id); return !!u && hero(u) && !u.door && !!(b.sq && b.sq.still && b.sq.still[id]); };
  const clash = (id, k) => { const [x, y, h] = at(id); INK.spark($('cam'), x + h * 0.32, y - h * 0.48, h * (k || 0.8), FX.speed); };
  // 되받아치기: 밀쳐 내고, 곧바로 무기를 치켜들어 벤다
  // 서린의 회피: 발은 그대로 두고 몸만 슬쩍 기울인다(움직임은 그림으로만). 그리고 곧장 파고들어 아래에서 위로 올려 벤다
  let slid = null, early = {};
  function slip(id) { // 공격이 닿기 전에 먼저 빠진다. 남은 시간은 evade가 기다린다
    slid = id; calm++; still(id); els[id].classList.remove('brace'); if (els[id].pos) put(id, ...els[id].pos, 656);
    ghost(id, 0, 0.6, 620); pose(id, drawn(id, 'dodge') ? 'dodge' : 'idle'); num(id, '회피!', 'good up'); S.play('swing'); { const [x, y, h] = home(unit(id)); put(id, x - h * 0.4, y, h, 656); els[id].style.transition = `left ${ms(110)}ms ease-out`; } // 뒤로 곧게 살짝 빠진다
    early[id] = 1;
  }
  async function evade(id) { const was = early[id]; if (!was) slip(id); early[id] = 0; await w(was ? 210 : 430); }
  async function strikeBack(u, f, off) {
    const id = u.uid, wp = armOf(u); slid = null; all(`.no[data-id="${id}"]`).forEach((n) => n.remove()); num(id, '반격!', 'good up'); S.play('mark'); still(id); const h = at(id)[2], [fx0, fy, gh] = at(f); put(id, fx0 - gh * 0.08 - h * 0.44, fy + 4, h, 656); els[id].style.transition = `left ${ms(140)}ms linear, top ${ms(140)}ms linear`; await w(150); if (!els[f]) return;
    S.play('swing'); pose(id, drawn(id, 'slip') ? 'slip' : 'attack'); await arc(id, wp, 0, null, drawn(id, 'slip')); await w(off ? 120 : 60); if (echo === id) echo = null;
  }
  async function riposte(u, f, off) {
    if (slid === u.uid && armOf(u)) return strikeBack(u, f, off);
    const id = u.uid, wp = armOf(u); calm++; still(id); pose(id, 'guard'); all(`.no[data-id="${id}"]`).forEach((n) => n.remove()); num(id, '받아치기!', 'good'); S.play('mark'); if (els[f]) knock(f, 0.7); clash(id, 0.6); await move(id, ['none', 'translateX(-10px)', 'translateX(32px) rotate(3deg)', 'translateX(10px)'], 240); await w(90); if (!els[f]) return;
    if (!wp || FAR.includes(u.key)) return heroStrike(u, [f], off ? [f] : []);
    go(id, [f]); put(id, ...at(id), 655); pose(id, u.key === 'knight' && drawn(id, 'ward') ? 'ward' : 'raise'); await w(270); S.play('swing');
    if (twin(u, wp)) { stab(id, wp, 60); await w(80); return; }
    if (!HOLD[wp].raise) { pose(id, 'attack'); streak(id, wp, THRUST.knight); drive(id, -34); await w(70); return; }
    await arc(id, wp, 0, () => { pose(id, 'attack'); drive(id, -12); }); await w(70);
  }
  let cast = null; // 지금 하는 공격이 제자리에서 쏘는 것이면 그 종류 (cast.js)
  async function foeStrike(u, goals, name, quick) { cast = null; const dodge = () => (quick || []).forEach((g) => els[g] && slip(g));
    const id = u.uid; if (!BIG.own(u)) hint(`${u.title || u.name}: ${name}`); goals.forEach((g) => { if (els[g]) { els[g].classList.add('brace'); if (!els[g].classList.contains('door') && held(g)) pose(g, rest(unit(g))); } });
    const s = u.aim && D.FOE_SKILLS[u.aim.id], far = stays(u, name), slam = !far && GIANT.includes(u.key) && goals.length > 0;
    if (BIG.own(u)) { await BIG.strike(u, goals, u.aim && s && s.name === name ? u.aim.id : Object.keys(D.FOE_SKILLS).find((k) => k.startsWith('g_') && D.FOE_SKILLS[k].name === name), dodge); return; }
    if (slam) {
      const l = goals.map(at), x = l.reduce((n, p) => n + p[0], 0) / l.length; pose(id, 'windup'); await move(id, ['none', 'translateX(26px)'], 420, true); await w(60); put(id, x + 215, 512, at(id)[2], 640); els[id].style.transition = `left ${ms(190)}ms cubic-bezier(.45, 0, .9, .6), top ${ms(190)}ms linear`; trail2(id, 4); await move(id, ['translateX(26px)', 'translate(6px, -58px)'], 190, true); if (quick && quick.length) { dodge(); await w(70); } still(id); pose(id, 'slam'); S.play('swing'); shock(x + 20, 540, goals.length > 1 ? 800 : 520); shake(2.2); hint(''); await w(90); return;
    }
    if (far) { const k0 = kin(u).still ? 0 : 1; await move(id, ['none', `translateX(${16 * k0}px)`], 220, true); await w(60); if (!els[id]) return; still(id); pose(id, 'attack'); move(id, [`translateX(${16 * k0}px)`, `translateX(${-34 * k0}px)`, `translateX(${-40 * k0}px)`], 900, true); const K = CAST.of(skillId(u, name)), to = goals.filter((g) => els[g]); cast = K && CAST.LINE.test(K) ? null : K; S.play(K ? 'cast/' + (u.key === 'bell' ? 'bell' : K) : 'swing');
      if (K) { const [x, y, h] = at(id); await w(60); lens.flew(); setTimeout(dodge, ms(150)); await CAST.shots($('cam'), K, [x - h * 0.34, y - h * 0.5], to.map(at), 1000 / ms(1000)); }
      else { for (const k of [0, 1]) { to.forEach((g) => fly('<i class="wave"></i>', chest(id), chest(g), 360)); await w(80); } await w(70); dodge(); await w(150); }
      hint(''); return; }
    await move(id, ['none', `translateX(${u.size > 1 ? 30 : 22}px)`], 190, true); await w(70); if (!els[id]) return; still(id); pose(id, 'attack'); S.play('swing'); go(id, goals); trail2(id, 3); els[id].style.transition = `left ${ms(120)}ms cubic-bezier(.45, 0, .9, .6), top ${ms(120)}ms linear`; dodge(); await reach(id, 120); echo = null; move(id, ['none', 'translateX(-34px)', 'translateX(-46px)'], 640, true); hint(''); await w(20);
  }
  // 제 빛깔 그대로 남았다가 금세 사라지는 그림
  function shade3(id, op, n) {
    const el = els[id], pic = el && el.querySelector('.b .pic.on'); if (!pic) return; const t = getComputedStyle(el.querySelector('.b')).transform, e = document.createElement('div'), c = pic.cloneNode(true); c.querySelectorAll('.glow').forEach((g) => g.remove()); if (el.classList.contains('turn')) c.style.transform = 'scaleX(-1)';
    e.className = "shade3"; e.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;z-index:${el.z - 1};transform:${t}`; e.append(c); el.parentNode.append(e); once(e, [{ opacity: op }, { opacity: 0 }], n, { easing: 'ease-out' });
  }
  function trail2(id, n) { let k = 0; (function step() { if (k++ >= n || !els[id]) return; shade3(id, 0.34, 190); setTimeout(step, ms(38)); })(); }
  function retire(id) {
    const e = els[id], u = unit(id); if (!e || !u || !e.pos || BIG.own(u) || !/attack|through|raise|coil|fold|slam/.test(e.dataset.pose || '')) return; app.classList.remove('f-blow');
    const H0 = home(u); if (Math.hypot(H0[0] - e.pos[0], H0[1] - e.pos[1]) < 40) return;
    echo = null; shade3(id, 0.85, 200); still(id); pose(id, rest(u)); put(id, ...H0); e.style.transition = 'none'; body(id).animate([{ opacity: 0, transform: `translateX(${hero(u) ? 34 : -34}px)` }, { opacity: 1, transform: 'none' }], { duration: ms(170), easing: 'ease-out' });
    setTimeout(() => { if (els[id] === e) e.style.transition = ''; }, 60);
  }
  async function sink(id) {
    if (!els[id]) return; if (BIG.own(unit(id))) return BIG.sink(unit(id)); const [x, y, h] = at(id), q = body(id), e = els[id]; pose(id, 'hurt'); e.classList.add('dying'); await move(id, ['none', 'translate(6px, 10px) rotate(7deg)'], 260, true); shake(1);
    q.animate([{ filter: 'brightness(1)', opacity: 1 }, { filter: 'brightness(.3)', opacity: 1, offset: 0.45 }, { filter: 'brightness(.16)', opacity: 0 }], { duration: ms(900), fill: 'forwards' }); q.animate([{ transform: 'translate(6px, 10px) rotate(7deg)' }, { transform: 'translate(14px, 34px) rotate(11deg) scale(1.02, .9)' }], { duration: ms(900), fill: 'forwards', easing: 'ease-in' });
    for (let i = 0; i < 18; i++) { const a = ((i * 137) % 100) / 100, c = ((i * 61) % 100) / 100, z = 7 + ((i * 5) % 13); once(add('speck', `left:${x - h * 0.32 + a * h * 0.64}px;top:${y - h * (0.12 + c * 0.66)}px;width:${z}px;height:${z * 0.8}px`, 'i'), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 0, transform: `translate(${30 + a * 70}px, ${-60 - c * 90}px) rotate(${a * 200}deg) scale(.5)` }], 900, { delay: ms(260 + (1 - c) * 260), fill: 'both' }); }
    await w(850);
  }
  // 버티는 순간
  // 주사위를 던지는 창. 말이 끝나기 전에 전투가 바뀌면 그냥 닫힌다
  const throwIt = (e, title, why, long) => { const my = token; return root.DICE.toss(e, { box: app, title, why: why.join(' · '), speed: FX.speed, long, still: calmView(), live: () => my === token && YD.fight.on, snd: (n) => { if (n === 'throw') S.play('dice'); else if (n === 'land') S.play('land'); } }); };
  async function roll(e) {
    const long = rolls++ === 0, u = unit(e.uid); cam(e.uid, 1); all('.own').forEach((o) => { o.style.opacity = o.dataset.own === e.uid ? 1 : 0.15; }); await w(long ? 620 : 320);
    await throwIt(e, `${esc(u.name)}, {N} 이상이면 버틴다`, e.parts.slice(1).filter((p) => p.n * e.plus > 0).sort((a, c) => Math.abs(c.n) - Math.abs(a.n)).slice(0, 3).map((p) => p.t), long); shake(1.2);
    if (e.live) { S.play('perk'); hint(`${josa(u.name, '이', '가')} 이를 악물고 버텼다`); await banner('버텼다', '#ffd25e', long ? 1700 : 1200); hint(''); }
    all('.own').forEach((o) => { o.style.opacity = ''; }); cam();
  }
  async function fell(id) {
    const e = els[id], u = unit(id); if (!e) return; const [x, y] = at(id), it = u.gear && (u.gear.w || u.gear.a || u.gear.c), ic = it ? G.iconOf(it) : G.wornIcon(u.key, 'w'); pose(id, 'hurt');
    body(id).animate([{ transform: 'none' }, { transform: 'translate(-30px, 10px) rotate(-74deg)' }], { duration: ms(700), fill: 'forwards' }); await w(500); e.classList.add('gone'); await w(300);
    const s = document.createElement('div'); s.className = 'stuck'; s.style.cssText = `left:${x - 75}px;top:${y - 155}px;z-index:${Math.round(y) - 1}`; s.innerHTML = icon(ic); s.firstChild.style.transform = 'rotate(155deg)'; $('stage').append(s); s.animate([{ transform: 'translateY(-240px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms(240), easing: 'ease-in' }); await w(240); shake();
    if (it) { const nth = Math.max(1, it.log.who.length); $('log').innerHTML = `${icon(ic)}<h3>${esc(it.nick || G.nameOf(it))}</h3><b>${nth}대 ${esc(u.name)}</b> · 탐험 ${u.trips || 0}번<br><em>${esc(b.enc.name)}에서 쓰러졌다</em>`; $('log').style.display = 'block'; hint(run.dream ? '꿈에서는 다시 일어난다' : '사람은 떠나고, 장비는 남았다'); await w(2300); $('log').style.display = 'none'; hint(''); }
  }
  async function dice(e) { if (!e.sure) await throwIt(e, '{N} 이상이면 도망 성공', e.why || [], true); S.play(e.ok ? 'mark' : 'miss'); await banner(e.great ? '크게 성공' : e.ok ? '도망 성공' : '도망 실패', e.ok ? '#ffd25e' : '#ff8a4a', 1400); hint(''); }

  // 기습: 당한 쪽 위로 붓질이 지나가고, 놀란 사람들의 자리가 뒤바뀐다. 우리가 기습했으면 절반이 기절한다
  async function raid(e) {
    const my = token, ours = e.side === 'hero', l = crew(ours), was = l.map((u) => at(u.uid)), calm = calmView(); if (!l.length) return; app.classList.add('raiding');
    const cx = was.reduce((s, p) => s + p[0], 0) / was.length, cy = was.reduce((s, p) => s + p[1] - p[2] * 0.45, 0) / was.length, wd = 760, d = ours ? -1 : 1;
    S.play(ours ? 'ambush' : 'crit'); const f = add('raid', `left:${cx - wd / 2}px;top:${cy - wd / 3}px;width:${wd}px;height:${(wd * 2) / 3}px`, 'img'); f.src = `${A}fx/raid_${ours ? 'foe' : 'us'}.webp`;
    const A0 = d > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)', B0 = 'inset(0 0 0 0)'; once(f, calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ clipPath: A0, transform: `translateX(${-d * 60}px)` }, { clipPath: B0, transform: 'none', offset: 0.2 }, { clipPath: B0, opacity: 1, transform: 'none', offset: 0.6 }, { clipPath: B0, opacity: 0, transform: `translateX(${d * 30}px)` }], 900);
    await w(130); if (my !== token) return; if (!calm) shake(2.2); l.forEach((u) => { pose(u.uid, 'hurt'); flash(u.uid); }); await w(330); if (my !== token) return;
    const word = banner(ours ? '대열이 뒤엉켰다!' : '적 대열이 뒤엉켰다!', ours ? '#ff8a4a' : '#ffd25e', 1500); S.play('move');
    place(); l.forEach((u, i) => { if (Math.abs(was[i][0] - at(u.uid)[0]) < 5) return; puff(u); if (!calm) body(u.uid).animate([{ transform: 'none' }, { transform: `translateY(-${26 + (i % 2) * 16}px) rotate(${d * 7}deg)` }, { transform: 'none' }], { duration: ms(420), easing: 'ease-out' }); });
    await w(430); if (my !== token) return; l.forEach(puff);
    for (const id of e.out) { if (my !== token) return; if (!els[id]) continue; const [x, y, h] = at(id), q = add('bang', `left:${x - 45}px;top:${y - h * 1.12}px;width:90px;height:90px`, 'img'); q.src = `${A}fx/bang.webp`; once(q, [{ transform: 'scale(.2) rotate(-18deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(6deg)', opacity: 1, offset: 0.18 }, { transform: 'none', opacity: 1, offset: 0.75 }, { transform: 'translateY(-14px)', opacity: 0 }], 1000); ail(id); S.play('stun'); num(id, '기절!', 'good'); await w(170); }
    await word; await w(e.out.length ? 420 : 120); if (my !== token) return; l.forEach((u) => { if (!e.out.includes(u.uid)) pose(u.uid, rest(u)); }); app.classList.remove('raiding');
  }

  // ---------- 사건을 차례로 보여 준다 ----------
  const OLD = { hit: (e) => (e.crit ? 'crit' : 'hit'), miss: () => 'miss', heal: () => 'heal', door: () => 'down', dead: () => 'down', stress: (e) => (e.n > 0 ? 'stress' : ''), mind: (e) => (e.good ? 'win' : 'down') };
  function hear(e, blow) { const seen = S.batch([e], blow, b), n = OLD[e.t] && OLD[e.t](e); if (n && !seen.has(n)) S.play(n); }
  async function play(raw) {
    const my = token, ev = []; if (!raw.length) return;
    raw.forEach((e) => { const o = e.t === 'stress' && ev.find((x) => x.t === 'stress' && x.uid === e.uid); if (o) o.n += e.n; else ev.push(Object.assign({}, e)); });
    raw.filter((e) => e.t === 'log').forEach((e) => YD.ui.logPush(e)); tally(raw);
    let actor = null, act = null, blow = null, cov = [], moved = [], used = {}, ripo = null; const done = new Set(); app.classList.add('f-act');
    const HOLDS = /^(hit|miss|dead|die|corpse|roll|door)$/;
    // 한 사람이 맞는 모습. many: 여럿이 함께 맞는 중이라 화면은 blast가 한 번만 흔든다
    const wound = (e, by, mine2, src, wall, many) => {
      const id = e.uid, u = unit(id); lens.landed(id);
      if (cast && by && !hero(by) && !mine2) { CAST.hit($('cam'), cast, at(id), 1000 / ms(1000)); if (wall) clash(id); } else if (wall) clash(id); else if (src === 'bite') bite(id); else if (!e.crit && !(act && act.ult) && ((mine2 ? ripo : by) || {}).key === 'musa' && src !== 'arrow') { if (!mine2 && swap && swap.how === 'filch') fx(id, 'blunt');  /* 서린: 칼 궤적이 이미 몸을 지나간다. 베인 자국은 치명타 때만 */ } else fx(id, src || 'slash', src === 'arrow' && mark[id] ? mark[id].p : null);
      if (src === 'arrow') stick(id); pose(id, wall ? 'guard' : 'hurt'); flash(id); els[id].classList.remove('brace'); knock(id, wall ? 0.5 : (e.crit ? 1.9 : 1.25) * (hero(u) ? 0.8 : 1)); if (!many) shake(e.crit ? 1.6 : wall ? 0.5 : 0.9); num(id, `−${e.n}${e.crit ? '!' : ''}`, e.crit ? 'crit' : ''); if (wall) num(id, '막았다', 's good');
    };
    // 여럿을 치는 공격: 모두 한순간에 맞는다. 저마다의 첫 타격을 모아 함께 터뜨리고, 딸린 상태와 스트레스도 한꺼번에 띄운 뒤, 쓰러지는 것도 같이 쓰러진다.
    // 사경·버티기·반격처럼 한 사람씩 봐야 하는 일은 남겨 두어 다음 차례에 이어 보여 준다
    const SOLO = /^(반격!|버텨 냈다!|대신 막음|끊음!)$|^은화/;
    async function blast(k) {
      const cut = ev.findIndex((x, i) => i > k && /^(act|round|raid)$/.test(x.t)), win = ev.slice(k + 1, cut < 0 ? ev.length : cut), pool = new Set((act.targets || []).concat(cov.map((c) => c.who))), by = unit(actor);
      if ((act.targets || []).length < 2) return;
      const hits = [...pool].filter((id) => id !== actor && els[id] && unit(id)).map((id) => win.find((x) => x.uid === id && /^(hit|miss)$/.test(x.t) && !/bleed|blight/.test(x.kind || ''))).filter(Boolean); if (hits.length < 2) return;
      hits.forEach((e) => { done.add(e); used[e.uid] = 1; }); S.batch(hits, blow, b);
      const land = hits.filter((e) => e.t === 'hit'), src = kindOf(by); let slips = [];
      hits.forEach((e) => {
        const id = e.uid, u = unit(id);
        if (e.t === 'miss') { els[id].classList.remove('brace'); if (Lab.dodged(b, u) && armOf(u)) slips.push(evade(id)); else { num(id, '빗나감', 's'); move(id, ['none', `translateX(${dirOf(id) * 22}px)`, 'none'], 320); } return; }
        shown[id].hp = Math.max(0, shown[id].hp - e.n); wound(e, by, false, src, !hero(by) && (held(id) || els[id].dataset.pose === 'guard'), true); life(id);
      });
      if (land.length) shake(land.some((e) => e.crit) ? 2.6 : 2);
      const later = (id) => win.some((x) => !done.has(x) && x.t === 'hit' && x.uid === id && !/bleed|blight/.test(x.kind || '')), fallen = land.filter((e) => shown[e.uid].hp <= 0 && !later(e.uid) && win.some((x) => /^(corpse|die)$/.test(x.t) && x.uid === e.uid));
      if (b.over === 'win' && fallen.length && !win.some((x) => !done.has(x) && /^(hit|miss)$/.test(x.t))) await slow(fallen[fallen.length - 1].uid);
      else { if (land.length && !calmView()) lens.punch(1.035, 'scale(1.035)'); await w(230); lens.punch(); }
      if (my !== token) return;
      // 딸린 것: 사람마다 상태 둘까지, 그다음 스트레스
      const tail = win.filter((x) => !done.has(x) && pool.has(x.uid) && els[x.uid] && unit(x.uid) && (x.t === 'stress' || x.t === 'status' && !SOLO.test(x.text) && !(x.text === '저항' && held(x.uid)))), nth = {};
      tail.forEach((x) => {
        const id = x.uid; done.add(x);
        if (x.t === 'stress') { shown[id].st = Math.max(0, shown[id].st + x.n); life(id); jolt(id, x.n); num(id, `스트레스 ${x.n > 0 ? '+' : '−'}${Math.abs(Math.round(x.n))}`, x.n > 0 ? 'mindb' : 's good'); return; }
        if (/^(출혈|부식|기절)$/.test(x.text)) els[id].classList.add({ 출혈: 'bled', 부식: 'toxic', 기절: 'dazed' }[x.text]);
        if (/^(밀려남|끌려옴)$/.test(x.text)) put(id, ...home(unit(id))); // 함께 밀리고 함께 끌려온다
        if ((nth[id] = (nth[id] || 0) + 1) < 3) num(id, x.text, `s ${x.bad ? 'bad' : ''}`);
      });
      if (tail.length) S.batch(tail, blow, b);
      await Promise.all([w(tail.length ? 520 : 330)].concat(slips)); if (my !== token) return;
      const gone = fallen.filter((e) => els[e.uid]); if (!gone.length) return;
      await Promise.all(gone.map((e) => sink(e.uid))); if (my !== token) return; let body0 = false;
      gone.forEach((e) => {
        const id = e.uid, u = unit(id), d = win.find((x) => x.t === 'die' && x.uid === id);
        if (win.some((x) => x.t === 'corpse' && x.uid === id)) { body(id).getAnimations().forEach((a) => a.cancel()); els[id].look = ''; body0 = true; return; }
        done.add(d); const x = els[id]; x.classList.add('gone'); setTimeout(() => x.remove(), 600); delete els[id];
      });
      if (body0) { sync(); gone.forEach((e) => { const u = unit(e.uid); if (u && els[e.uid]) { shown[e.uid].hp = u.hp; shown[e.uid].max = u.maxHp; life(e.uid); } }); }
    }
    // 전투를 열자마자 보스가 먼저 움직일 때: 무엇을 누구에게 하려는지 보여 주고 나서 친다
    const herald = async (u, e) => {
      const s = Object.values(D.FOE_SKILLS).find((x) => x.name === e.name && x.ranks); if (!s) return; const it = els[u.uid].querySelector('.it'), to = e.attack ? (s.pick === 'all' ? e.targets : s.ranks.map((r) => b.heroes[r - 1]).filter(Boolean).map((h) => h.uid)).filter((x) => els[x]) : [], d = to.map((x) => B.damageRange(b, u, unit(x), s));
      const side = s.ranks.every((r) => r <= 2) ? '전열' : s.ranks.every((r) => r > 2) ? '후열' : '', row = s.pick === 'all' ? `${side} 모두`.trim() : side || '한 명', n = d.length ? [Math.min(...d.map((x) => x[0])), Math.max(...d.map((x) => x[1]))].map((x) => x * (s.hits || 1)) : null;
      it.innerHTML = `<div class="nx"><em>선제 공격</em>${n ? `<s>${row}</s>` : ''}${esc(e.name)}${n ? ` <b>${n[0] === n[1] ? n[0] : n.join('~')}</b>` : ''}</div>`; labels(); to.forEach((x) => els[x].classList.add('aimed')); S.play('charge'); await w(1500);
      it.innerHTML = ''; to.forEach((x) => els[x].classList.remove('aimed')); labels();
    };
    for (let k = 0; k < ev.length; k++) {
      if (my !== token) return; const e = ev[k], next = ev.slice(k + 1).find((x) => !done.has(x) && !/log|light|fame|rush|corpse|line|shine/.test(x.t)), last = !next || !HOLDS.test(next.t);
      if (done.has(e) || /^(log|corpse)$/.test(e.t)) continue;
      if (e.uid && !els[e.uid]) { if (unit(e.uid)) sync(); else if (e.t !== 'act') continue; }
      if (act && act.attack && actor && els[actor] && actor !== e.uid && /^(status|stress|line|say|mind)$/.test(e.t) && !/반격|받아|막음|끊음|버텨/.test(e.text || '') && !ev.slice(k).some((x, i, l) => /^(hit|miss)$/.test(x.t) && !/bleed|blight/.test(x.kind || '') && !l.slice(0, i).some((y) => /^(act|round|raid)$/.test(y.t)))) { await lens.linger(); if (my !== token) return; retire(actor); }
      if (lens.on && (/^(round|raid|act|roll|dice|mind|door|dead|line|say|item|pet|burst|light)$/.test(e.t) || (e.uid && els[e.uid] && !lens.has(e.uid) && e.t !== 'join'))) { if (e.t === 'hit' || e.t === 'miss') lens.join(e.uid); else { await lens.linger(); if (my !== token) return; lens.end(); if (actor && act && act.attack) retire(actor); await w(60); } }
      if (e.t === 'round') { pluck(); if (e.surprise && named) named = false; else if (e.surprise) { hear(e); await banner(e.surprise === 'hero' ? '기습당했다' : '기습', e.surprise === 'hero' ? '#ff8a4a' : '#ffd25e', 1300); } else if (e.n > 1 && !BIG.on()) brief(`${e.n}턴`, 1300); YD.ui.logPush({ text: `— ${e.n}턴 —`, tone: 'dim' }); $('rd').textContent = `${e.n}턴`; continue; }
      if (e.t === 'raid') { await raid(e); continue; }
      if (e.t === 'act') {
        const u = unit(e.uid); if (!u || !els[e.uid]) continue; actor = e.uid; act = e; rear = null; swapFor(u, e.id); if (fresh && u.boss && !hero(u) && !BIG.on()) { await herald(u, e); if (my !== token) return; } S.act(e, u);
        if (e.ult) { S.play('ult'); cam(actor, 0.8); await banner(e.name, '#ffd25e', 1100); cam(); }
        const met = [...new Set(ev.slice(k + 1).filter((x) => /^(hit|miss)$/.test(x.t) && x.uid !== actor && !/bleed|blight/.test(x.kind || '')).map((x) => x.uid))], goals = met.length ? met : (e.targets || []).filter((t) => t !== actor);
        if (e.attack && goals.length) {
          blow = { dir: hero(u) ? 1 : -1, kind: { arrow: 'pierce', pierce: 'slash', bite: 'slash' }[kindOf(u)] || kindOf(u) }; if (swap && swap.how === 'filch') blow.kind = 'blunt'; if (!hero(u) && farOff(u, e.name)) blow.kind = /^(ash|blast)$/.test(CAST.of(skillId(u, e.name))) ? 'fire' : 'blunt';
          if (hero(u) && ev.some((x) => x.t === 'hit' && x.crit && x.uid !== actor)) haunt(actor);
          ev.forEach((x) => { if (x.t === 'status' && x.text === '대신 막음' && els[x.uid]) { const to = (e.targets || []).find((t) => t !== x.uid && !met.includes(t) && els[t]); if (to) cov.push({ who: x.uid, to }); } });
          if (!BIG.on()) { // 크게 다가가는 것은 치명타, 쓰러뜨리는 공격, 사경에 빠뜨리는 공격, 비장의 기술, 보스의 강한 공격뿐이다
            const stop = ev.findIndex((x, i) => i > k && /^(act|round|raid)$/.test(x.t)), all_ = goals.concat(cov.map((c) => c.who)), grand = e.ult || (u.boss && els[actor].classList.contains('mad')) || ev.slice(k + 1, stop < 0 ? ev.length : stop).some((x) => x.t === 'hit' ? x.crit && x.uid !== actor : /^(corpse|die|dead|door)$/.test(x.t) && (x.uid === actor || all_.includes(x.uid)) && els[x.uid] && !els[x.uid].classList.contains('body'));
            lens.zoom(actor, all_, farOff(u, e.name), grand); }
          for (const c of cov) { const [x, y] = at(c.to), h = at(c.who)[2]; put(c.who, x + 92, y + 6, h, y + 7); els[c.to].classList.add('safe'); pose(c.who, 'guard'); num(c.who, '보호!', 's good'); await w(360); }
          ev.filter((x) => x.t === 'join' && els[x.uid]).forEach((x) => { moved.push(x.uid); lens.join(x.uid); go(x.uid, goals); pose(x.uid, 'attack'); });
          app.classList.add('f-blow'); if (hero(u)) { app.classList.add('strike'); els[actor].classList.add('lead'); }
          if (hero(u)) await heroStrike(u, goals, met.filter((g) => ev.find((x) => x.uid === g && /^(hit|miss)$/.test(x.t)).t === 'miss')); else await foeStrike(u, goals, e.name, met.filter((g) => { const v = unit(g); return v && hero(v) && armOf(v) && Lab.dodged(b, v) && ev.slice(k + 1).find((x) => x.uid === g && /^(hit|miss)$/.test(x.t)).t === 'miss'; }));
          if (my !== token) return; lens.nigh(); await blast(k); if (my !== token) return;
        } else if (anesa(actor)) await ANESA[swap.how](actor, e.targets || [], []);
        else if (pin(actor)) { fore(actor); await PIN[swap.how](actor, e.targets || [], []); }
        else if (rosette(actor)) { if (swap.how !== 'lock') fore(actor); await ROSETTE[swap.how](actor, e.targets || [], []); }
        else if (BIG.own(u)) await BIG.idle(u, e);
        else { if (!hero(u)) hint(`${u.title || u.name}: ${e.name}`); const does = swap && drawn(actor, swap.raise); if (does) pose(actor, 'raise'); else if (armOf(u) && ['priest', 'sew'].includes(u.key)) pose(actor, 'heal'); else if (armOf(u) && FAR.includes(u.key) && u.key !== 'archer') pose(actor, 'raise'); const long = does && swap.raise === 'breathe' && drawn(actor, 'exhale'), dare = does && swap.raise === 'dare' && drawn(actor, 'flick'), eye = does && u.key === 'archer'; if (!/^(넘기기|도망)$/.test(e.name) && !long && !dare && !eye) move(actor, ['none', 'translateY(-12px)', 'none'], 260); if (long) { const [x, y, h] = at(actor); cam(actor, 0.8); await w(820); pose(actor, 'exhale'); INK.breath($('cam'), x + h * 0.15, y - h * 0.565, h * 0.56, FX.speed); await w(800); cam(); await w(160); } else if (dare) { cam(actor, 0.8); await w(560); pose(actor, 'flick'); S.play('mark'); await w(900); cam(); await w(120); } else if (eye) { cam(actor, 0.75); await w(820); cam(); await w(120); } else await w(does ? 520 : hero(u) ? 240 : 620); hint(''); } // 서린의 숨 고르기: 들이쉬고, 눈을 드러내며 내쉰다
        continue;
      }
      if (e.t === 'dice') { await dice(e); continue; }
      if (e.t === 'item') { actor = act = null; await toss(e); continue; }
      if (e.t === 'light') { lamp(); hear(e); continue; }
      if (e.t === 'pet') { hear(e); const p = sh.querySelector('.pet'); if (p) bubble(`${e.name}!`, p.offsetLeft + p.offsetWidth / 2, p.offsetTop - 6); if (p) p.animate([{ transform: 'none' }, { transform: 'translateY(-40px)' }, { transform: 'none' }], ms(420)); await w(420); continue; }
      if (e.t === 'shine') { plate(Object.assign({}, e, { name: `「${e.name}」` })); S.play('perk'); await w(420); continue; }
      if (e.t === 'fame') { if (e.title && e.n === e.max) { plate({ r: e.r, ico: e.ico, name: `「${e.title}」 자격을 얻었다`, text: '살아 돌아가면 칭호가 붙는다' }); } continue; }
      if (e.t === 'join') continue;
      const u = unit(e.uid); if (!u || !els[e.uid]) continue; const id = e.uid;
      if (BIG.on() && BIG.EVENTS.test(e.t)) { await BIG.event(e, u); if (my !== token) return; continue; }
      if (e.t === 'hit') {
        const dot = /bleed|blight/.test(e.kind || ''), by = actor && act.attack ? unit(actor) : null, mine2 = by && id === actor, src = mine2 ? (ripo && kindOf(ripo)) : !by ? null : kindOf(by), wall = !dot && !mine2 && !!by && !hero(by) && (held(id) || els[id].dataset.pose === 'guard');
        if (!dot && by && !mine2 && used[id] && hero(by)) { if (armOf(by) && twin(by, armOf(by))) { pose(actor, 'raise'); await w(90); stab(actor, armOf(by), 34); await w(60); } else if (by.key === 'archer') await shoot(actor, [id], 1, []); else { move(actor, ['translateX(-16px)', 'translateX(16px)', 'none'], 180); await w(90); } }
        used[id] = 1; shown[id].hp = Math.max(0, shown[id].hp - e.n); hear(e, dot ? null : blow);
        if (dot) { const [x, y, h] = at(id), E = els[id]; INK.ooze($('cam'), e.kind === 'bleed' ? x + (E.ax / 100 - 0.5) * h : x, y - h * (0.965 - (e.kind === 'bleed' ? E.ay / 100 : 0.5)), h, e.kind, FX.speed); }
        if (dot || !by) num(id, `${e.kind === 'bleed' ? '출혈 ' : e.kind === 'blight' ? '부식 ' : ''}−${e.n}`, 's');
        else { wound(e, by, mine2, src, wall); if (wall) await w(130); }
        life(id);
        if (b.over === 'win' && by && !dot && !ev.slice(k + 1).some((x) => /^(hit|miss)$/.test(x.t))) await slow(id);
        if (!dot && next && /^(die|corpse)$/.test(next.t) || (ev[k + 1] && ev.slice(k + 1).some((x) => x.t === 'corpse' && x.uid === id) && !dot)) { lens.punch(1.07, `translateX(${Math.max(-45, 560 - at(id)[0])}px) scale(1.09)`); await w(420); lens.punch(); }
        else await w(dot ? 420 : last ? 560 : 200);
        if (ev.some((x) => x.t === 'corpse' && x.uid === id) && shown[id].hp <= 0 && !ev.slice(k + 1).some((x) => x.t === 'hit' && x.uid === id)) { await sink(id); body(id).getAnimations().forEach((a) => a.cancel()); els[id].look = ''; sync(); shown[id].hp = u.hp; shown[id].max = u.maxHp; life(id); }
      } else if (e.t === 'miss' && Lab.dodged(b, u) && armOf(u)) { hear(e, blow); await evade(id); }
      else if (e.t === 'miss') { num(id, '빗나감', 's'); hear(e, blow); els[id].classList.remove('brace'); move(id, ['none', `translateX(${dirOf(id) * 22}px)`, 'none'], 320); await w(last ? 480 : 220); }
      else if (e.t === 'heal') { shown[id].hp = Math.min(u.maxHp, shown[id].hp + e.n); if (hero(u) && !u.door) els[id].classList.remove('door'); life(id); hear(e); num(id, `+${e.n}`, 'good'); INK.heal($('cam'), ...at(id), FX.speed); if (id !== actor) pose(id, 'idle'); await w(next && next.t === 'heal' ? 180 : 480); }
      else if (e.t === 'stress') { shown[id].st = Math.max(0, shown[id].st + e.n); life(id); jolt(id, e.n); hear(e, blow); num(id, `스트레스 ${e.n > 0 ? '+' : '−'}${Math.abs(Math.round(e.n))}`, e.n > 0 ? 'mindb' : 's good'); await w(next && next.t === 'stress' ? 40 : 380); }
      else if (e.t === 'status' && id === actor && swap && (swap.how === 'filch' && drawn(id, 'loot') || swap.how === 'pick' && drawn(id, 'coin')) && /^은화 \+/.test(e.text)) { await w(220); (act.targets || []).forEach((g) => { if (els[g] && g !== id && !els[g].classList.contains('gone')) pose(g, 'idle'); }); if (swap.how === 'pick') { const [x, y, h] = at(id); put(id, x - h * 0.55, y, h, 655); } pose(id, swap.how === 'pick' ? 'coin' : 'loot'); cam(id, 0.8); app.classList.add('spot'); await w(260); hear(e, blow); num(id, e.text, 'good up high'); await w(1100); cam(); app.classList.remove('spot'); await w(120); } // 적의 뒤에서 멈춰 주머니를 어깨에 메고 웃는다
      else if (e.t === 'status') { if (e.text === '버텨 냈다!' || (e.text === '저항' && held(id))) continue; if (e.text === '반격!') { lens.back(); const blowAt = ev.slice(k + 1).find((x) => /^(hit|miss)$/.test(x.t)); if (blowAt && blowAt.uid === actor && u.key !== 'archer') { if (ripo && els[ripo.uid] && ripo !== u) { put(ripo.uid, ...home(ripo)); pose(ripo.uid, 'idle'); } ripo = u; await riposte(u, actor, blowAt.t === 'miss'); continue; } if (blowAt && blowAt.uid === actor) { ripo = u; num(id, '받아치기!', 'good'); await shoot(id, [actor], 1, blowAt.t === 'miss' ? [actor] : []); continue; } } hear(e, blow); const key = 's' + id, more = used[key] && /^(강화|약화|표식|방어)$/.test(e.text), weak = /^(강화|약화|표식)$/.test(e.text) && ev.slice(k + 1).some((x) => x.t === 'status' && x.uid === id && !/^(강화|약화|표식)$/.test(x.text)); used[key] = 1; if (/^(출혈|부식|기절)$/.test(e.text)) els[id].classList.add({ 출혈: 'bled', 부식: 'toxic', 기절: 'dazed' }[e.text]); if (e.text === '지혈') els[id].classList.remove('bled', 'toxic'); if (more || weak) continue; num(id, e.text, `s ${e.bad ? 'bad' : ''}`); if (e.text === '끊음!') { pose(id, 'hurt'); shake(2); } if (e.text === '비틀거림') { pose(id, 'hurt'); knock(id, 1.2); shake(0.8); } if (/^(밀려남|끌려옴)$/.test(e.text)) { if (id !== actor) put(id, ...home(u)); } await w(next && next.t === 'status' ? 170 : 330); }
      else if (e.t === 'line' || e.t === 'say') { speech(id, e.text); await w(e.t === 'say' ? 900 : 450); }
      else if (e.t === 'rush') { num(id, '기세 가득!', 'good'); hear(e); await w(260); }
      else if (e.t === 'mind') { hear(e); cam(id, 0.8); await banner(`${e.good ? '각성' : '붕괴'} 「${e.name}」`, e.good ? '#ffd25e' : '#c79bff', 1500); cam(); }
      else if (e.t === 'door') { if (els[id].classList.contains('door')) continue; if (actor && actor !== id && els[actor]) { put(actor, ...home(unit(actor))); pose(actor, 'idle'); } els[id].classList.add('door'); shown[id].hp = 0; life(id); await w(220); pose(id, 'kneel'); cam(id, 1); hear(e); await banner('사경', '#ff5a3c', 1500); if (u.doors === 1 && rolls === 0) { hint('맞을 때마다 죽을 수 있어요. 치료하면 벗어나요'); await w(1500); hint(''); } cam(); }
      else if (e.t === 'roll') await roll(e);
      else if (e.t === 'dead') { cam(id, 1); hear(e); await fell(id); cam(); delete els[id]; }
      else if (e.t === 'burst') { shock(at(id)[0], at(id)[1] + 20, 420); shake(2); S.play('crit'); await w(450); }
      else if (e.t === 'die') { hear(e, blow); if (u.corpse) { els[id].classList.add('gone'); await w(300); } else await sink(id); if (els[id]) { els[id].classList.add('gone'); const x = els[id]; setTimeout(() => x.remove(), 600); delete els[id]; } }
    }
    if (my !== token) return; echo = null; swap = null; slid = null; early = {}; if (actor && act && act.attack) { await lens.linger(); if (my !== token) return; } lens.end(); $('cam').style.transform = ''; if (actor && act && act.attack) retire(actor); app.classList.remove('f-blow');
    await w(actor && act.attack ? 160 : 60); if (my !== token) return;
    if (BIG.on()) BIG.rest();
    all('.un.brace, .un.safe, .un.turn, .un.veil').forEach((x) => x.classList.remove('brace', 'safe', 'turn', 'veil')); sync(); units().forEach((u) => { if (els[u.uid]) { els[u.uid].classList.toggle('door', !!u.door); ail(u.uid); shown[u.uid] = { hp: u.hp, st: u.stress, max: u.maxHp }; pose(u.uid, rest(u)); } }); app.classList.remove('f-act', 'strike'); all('.un.lead').forEach((x) => x.classList.remove('lead')); draw(); if (actor && act.attack) await w(240);
  }

  // ---------- 여는 장면과 닫는 장면 (먹붓은 cut.js) ----------
  // 어느 장비가 얼마나 했는지: 싸움이 끝나면 가장 활약한 장비를 부른다
  let deeds = {}, lost = [], named = false;
  function tally(ev) {
    let who = null, part = 'w';
    for (const e of ev) {
      const u = e.uid && unit(e.uid);
      if (e.t === 'act') { who = u && hero(u) ? u : null; if (who) { const id = B.skillsOf(who).find((k) => D.SKILLS[k].name === e.name); part = id && B.partOf(who, id) === 'a' ? 'a' : 'w'; } continue; }
      if (e.t === 'dead' && u && hero(u)) lost.push(u.name);
      if (!who || !u || /bleed|blight/.test(e.kind || '')) continue;
      const d = (deeds[who.uid + part] = deeds[who.uid + part] || { u: who, part, dmg: 0, heal: 0, kill: [] });
      if (e.t === 'hit' && !hero(u)) d.dmg += e.n; if (e.t === 'heal' && hero(u)) d.heal += e.n; if ((e.t === 'corpse' || e.t === 'die' && !u.corpse) && !hero(u)) d.kill.push(u);
    }
  }
  const best = () => { const l = crew(true).map((u) => [u, ['w', 'a'].reduce((n, p) => { const d = deeds[u.uid + p]; return n + (d ? d.dmg + d.heal + d.kill.length * 8 : 0); }, 0)]).filter((x) => x[1]).sort((x, y) => y[1] - x[1]); return l[0] && l[0][0]; };
  function star(raw) {
    const big = (u) => (u.boss ? 60 : u.nem || kin(u).big ? 30 : 8), pt = (d) => d.dmg + d.heal + d.kill.reduce((n, u) => n + big(u), 0), l = Object.values(deeds).filter((d) => pt(d) > 0).sort((x, y) => pt(y) - pt(x)), d = l[0]; if (!d) return '';
    const it = gearOf(d.u, d.part), k = d.kill.slice().sort((x, y) => big(y) - big(x)), name = it ? G.nameOf(it) : gearName(d.u, d.part);
    const did = k.length > 1 && big(k[0]) < 30 ? `적 ${['', '', '둘', '셋', '넷'][k.length] || k.length}을 쓰러뜨렸다` : k.length ? `${josa(k[0].title || k[0].name, '을', '를')} 쓰러뜨렸다` : d.heal > d.dmg ? `체력 ${d.heal}을 채웠다` : `피해 ${d.dmg}을 입혔다`;
    if (raw) return { pic: icon(gearIcon(d.u, d.part)), t: esc(name), long: `가장 활약한 장비: ${esc(did)}`, cls: 'gold' };
    return `<p class="star">${icon(gearIcon(d.u, d.part))}<span><small>가장 활약한 장비</small><b style="color:${it ? GRADE[it.r][1] : '#f1ece0'}">${esc(name)}</b>, ${esc(did)}</span></p>`;
  }
  const crew = (h) => units().filter((u) => els[u.uid] && hero(u) === h).sort((x, y) => B.rankOf(b, x) - B.rankOf(b, y));
  const LET = { '전투 시작': 'cut_start', '전투 승리': 'cut_win' }; // 붓글씨 그림이 있는 제목
  function sign(big, small, cls) { const e = $('sign'); e.className = cls || ''; e.innerHTML = `<div class="hd"><img class="pl" src="${A}fx/cut_plate.webp" alt="">${LET[big] ? `<img class="let" src="${A}fx/${LET[big]}.webp" alt="${big}">` : `<b>${esc(big)}</b>`}</div>${small ? `<span>${esc(small)}</span>` : ''}<div class="got"></div>`; return e; }
  const stamp = (s, e) => s.run(e, [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(.96)', offset: 0.7 }, { opacity: 1, transform: 'none' }], 300, { easing: 'ease-in' });
  // 걸어 들어오거나(from 바깥쪽 거리) 뛰어든다
  const march = (s, l, dx, n, wait) => l.map((u, i) => { if (n > 500) s.run(els[u.uid].querySelector('.b'), [0, -9, 0, -9, 0].map((y) => ({ transform: `translateY(${y}px)` })), n, { delay: wait + i * 80, fill: 'none' }); return s.run(els[u.uid], [{ transform: `translateX(${dx}px)` }, { transform: 'none' }], n, { delay: wait + i * 80, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.3,1)' }); });
  // --- 카메라: 한 무리를 가까이 비춘다. 배경 끝이 드러나지 않게 가둔다 ---
  function shot(l, z, side) { // side: 화면 가운데에서 얼마나 비켜 세우나
    const W = app.clientWidth, H = 720, p = l.filter((u) => els[u.uid]).map((u) => at(u.uid)), n = p.length || 1, ox = W * 0.36, oy = H * 0.6;
    const x = p.reduce((a, q) => a + q[0], 0) / n, y = p.reduce((a, q) => a + q[1] - q[2] * 0.42, 0) / n, cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const tx = cl(W / 2 + (side || 0) - ox - (x - ox) * z, W + 0 - ox - (W + 50 - ox) * z, -ox - (-50 - ox) * z), ty = cl(H * 0.55 + FAN.up(W) - oy - (y - oy) * z, H + FAN.up(W) - oy - (H + 110 - oy) * z, FAN.up(W) - oy - (-20 - oy) * z); // 무대가 아래 판만큼 올라가 있다
    return `translate(${tx}px, ${ty}px) scale(${z})`;
  }
  const WIDE = 'translate(0px, 0px) scale(1)', calmView = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 장면들을 잇는다: [[몇 ms에, 어디를, 거기까지 가는 빠르기]…]
  const film = (s, l) => { if (calmView()) return Promise.resolve(); const T = l[l.length - 1][0]; return s.run($('cam'), l.map(([t, v, e]) => ({ offset: t / T, transform: v, easing: e || 'ease-in-out' })), T, { easing: 'linear' }); };
  const wide = () => { $('cam').getAnimations().forEach((a) => { if (!(a instanceof CSSTransition)) a.cancel(); }); };
  // 내딛는 발밑의 먼지
  const puff = (u) => { if (els[u.uid]) { const [x, y] = at(u.uid); shock(x, y, 150); } };
  const arm = (us) => us.forEach((u) => { if (!els[u.uid].classList.contains('door')) pose(u.uid, 'raise'); });
  async function intro(s, my) {
    const sur = b.surprise, boss = !!b.enc.boss, us = crew(true), them = crew(false), ok = () => my === token, SNAP = 'cubic-bezier(.7,0,.2,1)'; let go = [];
    app.classList.add('lurk'); if (boss) app.classList.add('dusk');
    let cue; // 글자가 찍히는 때
    if (boss) { // 어둠 속의 큰 그림자를 천천히 비춘다
      cue = 2300; go.push(film(s, [[0, shot(them, 1.3)], [2100, shot(them, 1.5), SNAP], [2600, shot(us, 1.2), 'linear'], [3400, shot(us, 1.26), SNAP], [4000, WIDE]])); go.push(...march(s, us, -620, 800, 1900));
    } else if (sur === 'hero') { // 두리번거리는 우리 쪽을 비추다가 적이 덮친다
      cue = 1250; go.push(film(s, [[0, shot(us, 1.34)], [850, shot(us, 1.42), SNAP], [1250, WIDE]])); go.push(...march(s, them, 700, 330, 830));
      s.w(850).then(() => { if (ok() && !s.skip) { us.forEach((u) => pose(u.uid, 'hurt')); S.play('rush'); } });
    } else if (sur === 'foe') { // 모르고 있는 적의 뒤를 우리가 친다
      cue = 1250; arm(us); go.push(film(s, [[0, shot(them, 1.34)], [850, shot(them, 1.4), SNAP], [1250, WIDE]])); go.push(...march(s, us, -700, 330, 830));
      go.push(...them.map((u) => s.run(els[u.uid], [{ transform: 'none' }, { transform: 'translate(14px,-18px)' }, { transform: 'none' }], 260, { delay: 900, fill: 'none' })));
    } else { // 적의 그림자 → 무기를 드는 우리 → 한눈에
      cue = 2500; go.push(film(s, [[0, shot(them, 1.36)], [1200, shot(them, 1.46), SNAP], [1560, shot(us, 1.32), 'linear'], [2200, shot(us, 1.39), SNAP], [2550, WIDE]]));
      go.push(...march(s, them, 150, 950, 60), ...march(s, us, -240, 560, 1080));
    }
    YD.cut.lift(s); s.w(sur === 'hero' ? 700 : boss ? 1500 : 900).then(() => { if (ok()) app.classList.remove('lurk'); });
    if (!sur && !boss) s.w(1720).then(() => { if (!ok()) return; if (!s.skip) { arm(us); S.play('swing'); us.forEach((u, i) => s.run(els[u.uid].querySelector('.b'), [{ transform: 'none' }, { transform: 'translateY(-12px)' }, { transform: 'none' }], 230, { delay: i * 45, fill: 'none' })); } });
    await s.w(cue); if (!ok()) return false; app.classList.remove('lurk');
    if (sur) { S.play(sur === 'hero' ? 'ambush' : 'rush'); named = true; }
    else S.play(boss ? 'charge' : 'cue');
    const e = sign(boss ? b.enc.name : sur === 'hero' ? '기습당했다' : sur === 'foe' ? '기습' : '전투 시작', boss ? '' : b.enc.name, sur === 'hero' ? 'bad' : boss ? 'boss' : '');
    await stamp(s, e); if (!ok()) return false; if (!s.skip) { shake(boss ? 2 : 1.4); (sur === 'hero' ? them : us).forEach(puff); }
    await s.w(boss ? 500 : 1000); if (boss) app.classList.remove('dusk'); await s.w(boss ? 1000 : 100); await Promise.all(go); if (!ok()) return false; wide();
    us.forEach((u) => pose(u.uid, rest(u))); app.classList.remove('entering', 'dusk', 'lurk'); // 글자가 걷히는 동안 단추들이 미끄러져 들어온다
    await s.run(e, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-26px) scale(1.04)' }], 340); if (!ok()) return false;
    e.innerHTML = ''; return true;
  }
  // 마지막 일격: 그 순간이 그대로 멎고, 모두가 먹 그림자가 된다. 색은 맞은 자리에서 솟는 피뿐이다
  const ink = (x, y, dir) => { const e = document.createElement('i'); e.id = 'klight'; e.innerHTML = `<img src="${A}fx/kill_paper.jpg" alt="" style="left:${x - dir * 150}px;top:${y + 30}px;transform:translate(-50%, -50%) scaleX(${dir})"><u style="left:${x + dir * 60}px;top:${y - 40}px"></u>`; return Promise.race([Promise.all([INK.gush.ready(), e.firstChild.decode().catch(() => {})]), new Promise((r) => setTimeout(r, 400))]).then(() => { $('bg').after(e); app.classList.add('final'); return e; }); };
  // 이 순간을 유리에 떠서 덮는다. 아래의 진짜 화면은 바로 제 색으로 돌아간다
  async function freeze(glow) { await YD.glass.take(app); under = true; app.classList.add('blind'); /* 덮인 동안은 아래를 그리지 않는다. 글자가 다 찍힌 뒤 한꺼번에 준비한다(outro) */ app.classList.remove('final'); glow.remove(); all('.gush').forEach((e) => e.remove()); }
  async function slow(id) {
    const l = sh.getAnimations().filter((a) => a.playState === 'running'), [x, y, h] = at(id), plain = calmView(); l.forEach((a) => { a.playbackRate = plain ? 0.15 : a.effect.target && a.effect.target.classList.contains('slash') ? 0.55 : 0.05; });
    if (plain) { $('cam').style.transform = `translateX(${Math.max(-60, 560 - x)}px) scale(1.18)`; await w(720); l.forEach((a) => { a.playbackRate = 1; }); return; }
    const real = (t) => new Promise((r) => setTimeout(r, t)); // 이 순간은 배속을 켜도 늘 같은 빠르기다
    calm++; const my = token, hy = y - h * 0.5, dir = dirOf(id), glow = await ink(x, hy, dir); if (my !== token) return; shake(2); await real(110); // 까만 채로 한 박자
    S.play('gush'); const stop = INK.gush($('cam'), x, hy, y - 4, dir, W, h, 1);
    $('cam').style.transition = `transform 1150ms cubic-bezier(.1,.7,.3,1)`; $('cam').style.transform = lens.on ? lens.frame(1.1) : `translateX(${Math.max(-90, Math.min(40, 560 - x))}px) scale(1.12)`;
    if (!lost.length) { setTimeout(() => { if (my === token) YD.glass.ready(app); }, 180); await real(960); if (my !== token) return; await freeze(glow); $('cam').style.transition = ''; lens.end(); $('cam').style.transform = ''; l.forEach((a) => { a.playbackRate = 1; }); return; }
    await real(1230); app.classList.add('thaw'); app.classList.remove('final'); $('cam').style.transition = ''; glow.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, fill: 'forwards' }).onfinish = () => glow.remove(); stop(); l.forEach((a) => { a.playbackRate = 1; }); setTimeout(() => app.classList.remove('thaw'), 420);
  }
  // 밝기·번짐·겹치기 같은 효과는 처음 그릴 때 그래픽 장치가 준비하느라 화면이 멈칫한다. 첫 싸움의 까만 화면 뒤에서 한 번씩 미리 그려 본다
  let warmed = false;
  async function warm(box = document.getElementById('cut'), cap = 1500, tell = () => {}) { // box: 그동안 화면을 덮고 있는 것. tell: 얼마나 했는지 0~1로 알린다
    if (warmed || calmView() || BIG.on()) return; warmed = true; const my = token, t0 = performance.now(), next = () => new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 120); }), c = $('cam'), us = crew(true), them = crew(false), a = us[0].uid, f = them[0].uid, E = (id) => els[id].classList; let glow;
    const zoom = (k, who = f) => { const [x, y] = at(who); c.style.transform = `translate(${(W * 0.36 - x) * k + W * 0.14}px, ${(432 - y) * k}px) scale(${k})`; };
    const STEPS = [
      [() => { us.forEach((u) => E(u.uid).add('turn', 'cur')); them.forEach((u) => { E(u.uid).add('can'); gauge(els[u.uid], u, [2, 4], 90); }); }, () => { us.forEach((u) => E(u.uid).remove('turn')); them.forEach((u) => { E(u.uid).remove('can'); clean(els[u.uid]); }); }],
      [() => { app.classList.add('lean'); { const [x, y, h] = at(f), d = $('dim').style; d.setProperty('--dx', x + 'px'); d.setProperty('--dy', y - h * 0.45 + 'px'); d.opacity = 0.8; } zoom(1.1); flash(f); fx(f, 'slash'); num(f, '−10', ''); num(a, '빗나감', 's'); life(f); }, () => { app.classList.remove('lean'); us.forEach((u) => E(u.uid).remove('cur')); $('dim').style.opacity = 0; all('.no, .slash').forEach((e) => e.remove()); }, 1],
      [() => { app.classList.add('f-close'); E(f).add('hot'); zoom(1.5); flash(f); fx(f, 'slash'); ghost(a, -20, 0.6, 400); num(f, '−10!', 'crit'); }, () => { app.classList.remove('f-close'); E(f).remove('hot'); }, 1],
      [() => { app.classList.add('f-close'); E(a).add('hot'); zoom(1.8, a); }, () => { app.classList.remove('f-close'); E(a).remove('hot'); }],
      [async () => { const [x, y, h] = at(f); glow = await ink(x, y - h / 2, 1); zoom(1.35); await next(); await YD.glass.warm(app); }, () => { app.classList.remove('final'); glow.remove(); }],
      [() => { c.style.transform = ''; app.classList.add('after'); E(a).add('ace'); if (us[1]) E(us[1].uid).add('door'); }, () => { app.classList.remove('after'); E(a).remove('ace'); if (us[1] && !us[1].door) E(us[1].uid).remove('door'); }],
    ];
    app.classList.add('warming'); app.classList.remove('entering'); box.style.opacity = 0.998; // 아주 조금 비쳐야 브라우저가 가려진 곳도 그린다
    { const [x, y, h] = at(f), old = tint; tint = 3; brush('slash', [x - h, y - h * 1.4, h * 2, h * 2], y, 1, 0, 125, 82, 0.7); tint = 0; brush('thrust', [x - h, y - h, h * 2, h], y, 0, 0, 100); tint = old; shade3(a, 0.3, 500); } // 무기 궤적은 제 시간대로 돌면서 아래 장면들과 함께 그려진다
    // long: 숫자는 커졌다 작아지면서 그리는 길이 바뀌므로 몇 순간을 나눠 그린다
    try { for (const [on, off, long] of STEPS) { if (performance.now() - t0 > cap) break; await on(); for (const t of long ? [0, 140, 330, 560] : [0]) { if (t) all('.no, .slash').forEach((e) => e.getAnimations().forEach((x) => { x.currentTime = t / FX.speed; })); for (let i = 0; i < (t ? 2 : 3); i++) await next(); } if (my !== token) return; off(); tell((STEPS.findIndex((x) => x[0] === on) + 1) / STEPS.length); } while (performance.now() - t0 < 430 / FX.speed) await next(); }
    finally { box.style.opacity = ''; if (my === token) { app.classList.remove('lean', 'f-close', 'final', 'after'); app.classList.add('entering'); if (glow) glow.remove(); c.style.transform = ''; all('.ghost, .no, .slash, .trail, .shade3').forEach((e) => e.remove()); await next(); app.classList.remove('warming'); } else warmed = false; }
  }
  // 게임을 켤 때 타이틀 뒤에서 한다(boot.js). 연습용 싸움을 차려 한 번씩 그려 보고 치운다. 그사이 진짜 싸움이 열리면 물러난다
  async function preheat(box, tell = () => {}) {
    if (warmed || calmView() || b || !host.hidden) return; const c = YD.camp.create(1, 'normal');
    c.roster = ['knight', 'rogue', 'archer', 'priest'].map((k, i) => { const h = YD.run.makeHero(k, 'w' + i); h.uid = 'w' + i; h.gear = { w: null, a: null, c: null }; YD.gear.sync(h); return h; }); c.party = c.roster.map((h) => h.uid);
    const my = ++token, wait = (n) => new Promise((r) => setTimeout(r, n));
    try {
      run = YD.camp.depart(c, 'shallow'); run.phase = 'battle'; b = run.battle = B.createBattle(run, 'first'); b.surprise = null; dry = busy = true; sel = null; open = null; waiter = null; lens.drop();
      host.hidden = false; document.body.classList.add('fighting'); build(); app.classList.add('entering'); fit(); lock(true);
      const pics = [...sh.querySelectorAll('img')]; let got = 0; await Promise.race([Promise.all(pics.map((i) => i.decode().catch(() => {}).then(() => tell(++got / pics.length * 0.25)))), wait(1500)]); if (my !== token) return;
      await warm(box, 3500, (p) => tell(0.25 + p * 0.6)); if (my !== token) return;
      box.style.opacity = 0.998; app.classList.remove('entering'); B.next(b); lock(false); for (const h of b.heroes.slice(0, 2)) { await wait(90); if (my !== token) return; choose(h.uid); tell(0.92); } await wait(120); tell(1); // 우리 턴에 뜨는 단추와 예고, 기술을 골랐을 때의 표시
    } finally { box.style.opacity = ''; if (my === token) { dry = false; cur = ''; close(); } }
  }
  // 싸움이 끝난 뒤. 먹이 덮인 채로 끝나고, 걷는 것은 ui.js가 지도를 다시 그린 다음에 한다. got: 얻은 것(그림 섞인 글)
  async function outro(over, got, stay) { // stay: 그 자리에서 보상을 고른다. 먹으로 덮지 않는다
    if (!b) return false; const my = token, s = YD.cut.scene(), us = crew(true), boss = !!b.enc.boss, sad = lost.length > 0; busy = true; hint(''); $('cam').style.transform = ''; app.classList.add('entering');
    try {
      if (over === 'win' && !sad && !calmView()) { // 「전투 승리」를 찍고, 닦아 내면 얻은 것이 보인다
        if (!YD.glass.on) { s.lock = true; S.play('cue'); shake(2); const glow = await ink(W * 0.5, 330, 1); if (my !== token) return false; await s.w(260); if (my !== token) return false; await freeze(glow); } // 출혈처럼 때리지 않고 끝난 싸움
        s.lock = true; under = false; S.play('win'); const ace = best(), up = us.filter((u) => !els[u.uid].classList.contains('door')), star1 = !stay && ace && up.includes(ace);
        await YD.glass.slam(s, () => { if (my !== token) return; us.forEach((u) => pose(u.uid, u === ace && star1 ? 'raise' : up.includes(u) ? 'idle' : 'kneel')); if (star1) els[ace.uid].classList.add('ace'); app.classList.add('after'); app.classList.remove('blind'); }); s.lock = false; if (my !== token) return false;
        YD.fight.memo = { sad, best: star(true) || null };
        if (stay) return true; // 닦는 것은 보상을 펼친 다음 ui.js가 한다
        film(s, [[0, shot(us, 1.14, -app.clientWidth * 0.15), 'linear'], [3400, shot(us, 1.19, -app.clientWidth * 0.15)]]);
        const e = sign('전투 승리', '', 'win'); e.getAnimations().forEach((x) => x.cancel()); e.querySelector('.got').innerHTML = (got ? `<p class="gain">${got}</p>` : '') + star(); e.insertAdjacentHTML('beforeend', '<p class="tapgo">화면을 누르면 계속합니다</p>');
        await YD.glass.wipe(); if (my !== token) return false; await YD.cut.hold(); if (my !== token) return false;
      } else if (over === 'win') {
        us.forEach((u) => pose(u.uid, els[u.uid].classList.contains('door') ? 'kneel' : 'idle'));
        await s.w(sad ? 700 : 450); if (my !== token) return false; app.classList.add('after');
        const ace = !sad && best(), up = us.filter((u) => !els[u.uid].classList.contains('door')); // 우리 쪽으로 다가가고, 가장 활약한 사람이 무기를 든다
        const aside = -app.clientWidth * 0.15; film(s, sad ? [[0, WIDE], [2600, shot(us, 1.14, aside)]] : [[0, WIDE, 'cubic-bezier(.4,0,.2,1)'], [620, shot(us, 1.14, aside), 'linear'], [3400, shot(us, 1.19, aside)]]); // 사람들은 왼쪽에, 얻은 것은 오른쪽에
        if (!sad) { await s.w(330); if (my !== token) return false; if (ace && up.includes(ace)) { pose(ace.uid, 'raise'); els[ace.uid].classList.add('ace'); S.play('swing'); s.run(els[ace.uid], [{ transform: 'none' }, { transform: 'translate(34px, 8px)' }], 260); } await s.w(220); if (my !== token) return false; }
        S.play(sad ? 'calm' : 'win'); const e = sign(sad ? '싸움이 끝났다' : '전투 승리', sad ? run.dream ? `${josa(lost.join(', '), '은', '는')} 다음 층에서 다시 일어난다` : `${josa(lost.join(', '), '을', '를')} 잃었다` : '', sad ? 'sad' : 'win');
        if (sad) await s.run(e, [{ opacity: 0 }, { opacity: 1 }], 700); else { await stamp(s, e); if (!s.skip) shake(1.2); us.forEach((u, i) => { if (!els[u.uid].classList.contains('door')) s.run(els[u.uid].querySelector('.b'), [{ transform: 'none' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], 300, { delay: i * 70, fill: 'none' }); }); }
        const g = e.querySelector('.got'); g.innerHTML = (got ? `<p class="gain">${got}</p>` : '') + star(); if (my !== token) return false;
        await s.run(g, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 240);
        YD.fight.memo = { sad, best: star(true) || null };
        if (stay) { await s.w(sad ? 2200 : 2000); if (my !== token) return false; film(s, [[0, getComputedStyle($('cam')).transform.replace('none', WIDE)], [420, WIDE]]); await s.run(e, [{ opacity: 1 }, { opacity: 0 }], 260); await s.w(160); if (my !== token) return false; wide(); e.innerHTML = ''; return true; }
        e.insertAdjacentHTML('beforeend', '<p class="tapgo">화면을 누르면 계속합니다</p>'); await s.w(500); await YD.cut.hold(); if (my !== token) return false;
      } else if (over === 'fled') { S.play('move'); us.forEach((u, i) => s.run(els[u.uid], [{ transform: 'none' }, { transform: 'translateX(-760px)' }], 460, { delay: i * 40, easing: 'ease-in' })); await s.w(240); }
      else await s.w(500);
      if (my !== token) return false; await YD.cut.cover(s, over === 'lose' ? 'red' : 'ink', 1, over === 'fled' ? 300 : over === 'lose' ? 900 : 520); return my === token;
    } finally { s.close(); }
  }

  // ---------- 레이드 보스 (giant-ui.js) ----------
  const BIG = YD.giant({ $, w, ms, add, once, shake, put, at, app, S, num, pose, still, move, cam, banner, hint, tell, home, ban: (t, c, n) => { banner(t, c, n); }, get b() { return b; }, get W() { return W; }, get els() { return els; } });
  // ---------- 이음매: ui.js가 부른다 ----------
  async function loop(r, resumed) { // 싸움이 끝나면 true, 도중에 떠나면 false
    run = r; b = r.battle; dry = false; fresh = !b.round; const my = ++token; busy = true; sel = null; open = null; waiter = null; lens.drop(); rolls = 0; deeds = {}; lost = []; named = false;
    YD.fight.memo = null; under = false; YD.glass.off(); { const t = document.getElementById('toast'); if (t) t.className = ''; } // 걷는 동안의 안내는 싸움까지 따라오지 않는다
    if (!b.round) { // 새 싸움: 지도를 먹으로 덮고 들어온다
      const s = YD.cut.scene(), map = document.getElementById(document.body.classList.contains('cutin') ? 'town' : 'stage'), hit = b.surprise === 'hero';
      try {
        S.play('swing'); if (map) s.run(map, [{ transform: 'none' }, { transform: 'translate(-6px,3px) scale(1.02)' }, { transform: 'translate(5px,-3px) scale(1.05)' }, { transform: 'scale(1.12)' }], 460, { fill: 'none' });
        await s.w(120); await YD.cut.cover(s, hit ? 'red' : 'ink', b.surprise === 'foe' ? -1 : 1, 0, (i) => i && S.play('swing')); if (my !== token) return false;
        document.body.dataset.mode = 'run'; host.hidden = false; document.body.classList.add('fighting'); build(); app.classList.add('entering'); fit(); lock(true);
        await Promise.all([s.w(500), Promise.race([Promise.all([...sh.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))), s.w(900)]).then(() => warm().catch(() => {}))]); // 까만 화면에서 잠깐 멈춘다
        if (my !== token) return false;
        if (!(await intro(s, my))) return false;
      } finally { s.close(); document.body.classList.remove('cutin'); }
    } else { host.hidden = false; document.body.classList.add('fighting'); build(); fit(); lock(true); await w(200); if (my !== token) return false; await banner(b.enc.name, '#f3e6c8', 1200); }
    while (my === token && !b.over) {
      if (resumed && b.active) resumed = false; else { const ev = B.next(b); YD.ui.keep(); await play(ev); }
      if (my !== token) return false; const u = B.activeUnit(b); if (!u || b.over) continue;
      if (hero(u)) { const ev = await ask(); if (my !== token) return false; await play(ev); } else { const ev = B.foeAct(b); YD.ui.keep(); await play(ev); }
    }
    if (my !== token) return false; await w(450); return my === token;
  }
  function close() { under = false; BIG.off(); YD.glass.off(); token++; waiter = null; b = null; run = null; els = {}; host.hidden = true; app.innerHTML = ''; document.body.classList.remove('fighting'); }
  document.addEventListener('keydown', (e) => {
    if (host.hidden || busy || !document.getElementById('modal').hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === 'Escape') { FAN.calm($('end')); if (sel || bag) back(); else if (open) { open = null; draw(); } return; }
    if (e.code === 'KeyE' && !sel) return finish();
    if (/^[1-9]$/.test(e.key)) { const l = all('.sk'); if (l[e.key - 1]) l[e.key - 1].click(); }
    else if (e.key === 'Tab') { e.preventDefault(); const l = b.heroes.filter(fit4), i = l.findIndex((h) => h.uid === cur); if (l.length) choose(l[(i + 1) % l.length].uid); }
    else if (sel && (e.key === 'Enter' || e.key === ' ')) { const o = all('.un.can'); e.preventDefault(); if (o.length === 1 || sh.querySelector('.sk.solo')) use(o[0].dataset.id); }
  });
  YD.fight = { sceneOf, loop, preheat, cold: () => !warmed && !calmView(), speech, outro, close, redraw: () => { if (b && !busy) { sync(); draw(); } }, get busy() { return busy; }, get on() { return !host.hidden; }, get root() { return sh; } };
})(window);
