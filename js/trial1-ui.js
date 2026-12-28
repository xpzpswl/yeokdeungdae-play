// 체험판 1 화면과 조작: 장비를 누르고 → (기술) → 대상을 누른다
(function () {
  const T = window.TRIAL1, { GEAR, HERO, FOE } = T, app = document.getElementById('app'), A = 'assets/', $ = (id) => document.getElementById(id);
  const w = (ms) => new Promise((r) => setTimeout(r, ms / speed)), speed = +(new URLSearchParams(location.search).get('speed') || 1);
  const ga = (n) => n + ((n.charCodeAt(n.length - 1) - 44032) % 28 ? '이' : '가');
  const icon = (id) => `<img src="${A}icons/${id}.webp" alt="" draggable="false">`, dia = (n) => '<i class="d"></i>'.repeat(n);
  let S, sel = null, busy = false, els = {}, rolled = 0, tip = 0, W = 1280, muted = false, token = 0;

  // ---------- 화면 맞춤: 세로로 들면 옆으로 돌려 그린다 ----------
  function fit() {
    const iw = innerWidth, ih = innerHeight, turn = ih > iw, a = turn ? ih : iw, b = turn ? iw : ih;
    W = Math.round(Math.max(1280, Math.min(1560, (a / b) * 720)));
    const k = Math.min(a / W, b / 720), x = (a - W * k) / 2, y = (b - 720 * k) / 2;
    app.style.setProperty('--w', W + 'px');
    app.style.transform = turn ? `translate(${iw - y}px, ${x}px) rotate(90deg) scale(${k})` : `translate(${x}px, ${y}px) scale(${k})`;
    if (S) { place(); zone(); }
  }
  // ---------- 소리 ----------
  const bank = {};
  function snd(n, v) { if (muted) return; try { const a = (bank[n] = bank[n] || new Audio(`${A}audio/${n}.mp3`)); a.currentTime = 0; a.volume = v || 0.7; const p = a.play(); if (p) p.catch(() => {}); } catch (e) { /* 소리가 없어도 된다 */ } }
  let bgm;
  const music = () => { if (!bgm) { bgm = new Audio(`${A}audio/bgm_battle.mp3`); bgm.loop = true; bgm.volume = 0.3; } if (muted) bgm.pause(); else bgm.play().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (bgm) { if (document.hidden) bgm.pause(); else if (!muted) bgm.play().catch(() => {}); } });

  // ---------- 그리기 ----------
  const SPOT = { f: [[], [[440, 470]], [[512, 402], [388, 545]], [[525, 385], [455, 465], [385, 548]], [[505, 380], [440, 432], [475, 490], [380, 548]]], b: [[], [[180, 470]], [[240, 402], [112, 545]], [[250, 385], [178, 465], [105, 548]], [[245, 380], [165, 432], [215, 490], [95, 548]]] };
  const FOES = { giant: [945, 402, 300], hound: [800, 545, 215], bell: [1130, 535, 235] };
  function build() {
    app.innerHTML = `<div id="cam"><div class="wall"></div><div class="floor"><div></div></div><svg id="zone" viewBox="0 0 1280 720"></svg><div id="dim"></div><div id="stage"></div></div>
      <div id="top"><span id="rd"></span><button id="snd">소리 켬</button><a href="index.html">나가기</a></div><div id="pow"></div><button id="end">차례 넘기기</button>
      <div id="hand"></div><div id="pick"></div><div id="ban"></div><div id="cap"></div><div id="roll"><h2>버틸 확률 <b id="pc"></b></h2><div id="lns"></div><div id="bar"></div></div><div id="log"></div>`;
    els = {};
    S.heroes.concat(S.foes).forEach((u) => {
      const e = document.createElement('div'), p = u.foe ? `${A}foes/${FOE[u.id].pic}` : `${A}chars/${u.id}_`;
      e.className = 'un' + (u.foe ? ' foe' : ''); e.dataset.id = u.id;
      e.innerHTML = `<i class="sh"></i><div class="b"><img data-p="idle" src="${p}${u.foe ? '' : 'idle'}.webp"><img data-p="attack" src="${p}${u.foe ? '_attack' : 'attack'}.webp"><img data-p="hurt" src="${p}${u.foe ? '_hurt' : 'hurt'}.webp"></div><div class="foot"><div class="hp"><u></u></div><div class="nm"></div></div><div class="tg"></div>${u.foe ? '<div class="it"></div>' : ''}<div class="hitbox"></div>`;
      e.onclick = (v) => aim(near(v) || u.id);
      $('stage').append(e); els[u.id] = e; pose(u.id, 'idle');
    });
    $('hand').innerHTML = S.heroes.map((h) => `<div class="own" data-own="${h.id}"><img src="${A}chars/${h.id}_face.webp" alt="">${HERO[h.id].gear.map((g) => `<button class="ic" data-g="${g}" aria-label="${GEAR[g].name}">${icon(g)}</button>`).join('')}</div>`).join('');
    $('hand').onclick = (e) => { const b = e.target.closest('.ic'); if (b) choose(b.dataset.g); };
    $('end').onclick = finish;
    $('snd').onclick = () => { muted = !muted; $('snd').textContent = muted ? '소리 끔' : '소리 켬'; music(); };
    $('snd').textContent = muted ? '소리 끔' : '소리 켬';
    place(); draw();
  }
  function pose(id, p) { els[id].querySelectorAll('.b img').forEach((i) => i.classList.toggle('on', i.dataset.p === p)); }
  function home(id) {
    if (FOES[id]) { const [x, y, h] = FOES[id]; return [x + (W - 1280) * 0.75, y, h]; }
    const u = T.find(S, id), l = T.living(S.heroes).filter((h) => h.row === u.row), s = SPOT[u.row][l.length] || [[300, 470]], p = s[Math.max(0, l.indexOf(u))] || s[0];
    return [p[0] + (W - 1280) * 0.2, p[1], 150 + p[1] * 0.155];
  }
  function put(id, x, y, h, z) { const e = els[id]; e.style.cssText = `left:${x - h / 2}px;top:${y - h * 0.965}px;width:${h}px;height:${h}px;z-index:${z || y}`; e.pos = [x, y, h]; }
  function place() { S.heroes.concat(S.foes).forEach((u) => { if (!u.dead && els[u.id]) put(u.id, ...home(u.id)); }); }
  function zone() {
    const dx = (W - 1280) * 0.2, l = T.living(S.foes), hot = (r) => l.some((f) => f.act && f.act.dmg && (f.act.to === r || f.act.to === 'all'));
    const poly = (pts, r, name, tx) => `<polygon class="${!busy && hot(r) ? 'hot' : ''}" points="${pts.map(([x, y]) => `${x + dx},${y}`).join(' ')}"/><text x="${tx + dx}" y="608">${name}</text>`;
    $('zone').innerHTML = poly([[100, 362], [305, 362], [288, 585], [30, 585]], 'b', '뒷줄', 34) + poly([[330, 362], [580, 362], [580, 585], [312, 585]], 'f', '앞줄', 316);
  }
  const who = (id) => HERO[id].name;
  function intent(f) {
    const a = f.act; if (!a) return '';
    if (a.to === 'charge') return '<b>힘을 모은다</b> (끊어라!)'; if (a.to === 'none') return a.n; if (a.to === 'rally') return '종을 울린다: 피해 +30%';
    const t = { f: '앞줄', b: '뒷줄', all: '전원' }[a.to] || (a.hide && !f.seen ? '누군가' : who(a.who)), k = (f.slow ? 0.5 : 1) * (T.rallied(S) ? 1.3 : 1);
    return `${a.n} <b>${Math.round(a.dmg[0] * k)}~${Math.round(a.dmg[1] * k)}</b> → ${t}`;
  }
  function draw() {
    S.heroes.concat(S.foes).forEach((u) => {
      const e = els[u.id]; e.classList.toggle('door', !!u.door);
      e.querySelector('.hp u').style.width = (u.hp / u.max) * 100 + '%';
      e.querySelector('.nm').innerHTML = `${u.name} <small>${u.door ? '사경' : u.hp}</small>`;
      const tg = u.foe ? [u.stagger && '비틀거림', u.weak && '약점', u.slow && '묶임', u.bleed && `출혈 ${u.bleed}`] : [u.block && `막기 ${u.block}`, u.guard && !T.find(S, u.guard).dead && '지킴 받음', u.watch && '버팀 +10%'];
      e.querySelector('.tg').innerHTML = tg.filter(Boolean).map((x) => `<i>${x}</i>`).join('');
      if (u.foe) { const it = e.querySelector('.it'); it.innerHTML = busy || u.dead ? '' : intent(u); it.classList.toggle('big', !!u.act && u.act.to === 'all'); }
    });
    $('rd').textContent = `체험판 · 차례 ${S.round}`;
    $('pow').innerHTML = '힘 ' + Array.from({ length: Math.max(T.POWER, S.pow) }, (_, i) => `<i class="d ${i < S.pow ? '' : 'o'}"></i>`).join('');
    let any = false;
    document.querySelectorAll('.ic').forEach((b) => { const g = b.dataset.g, ok = !T.why(S, g) && GEAR[g].skills.some((s, i) => !T.why(S, g, i)); if (ok) any = true; b.classList.toggle('off', !ok); b.classList.toggle('tip', ok && tip === 1 && !busy && GEAR[g].skills[0].dmg !== undefined); });
    document.querySelectorAll('.own').forEach((o) => { const h = T.find(S, o.dataset.own); o.classList.toggle('dr', h.door); o.classList.toggle('dd', h.dead); });
    $('end').classList.toggle('glow', !any && !busy);
    zone();
  }
  // ---------- 고르기 ----------
  function hint(t) { $('cap').textContent = t || ''; $('cap').style.opacity = t ? 1 : 0; }
  let hintT; const brief = (t, ms) => { hint(t); clearTimeout(hintT); hintT = setTimeout(() => hint(''), ms || 1600); };
  function choose(g) {
    if (busy || S.over) return;
    const no = T.why(S, g); if (no) return brief(no);
    const i = GEAR[g].skills.findIndex((s, k) => !T.why(S, g, k)); if (i < 0) return brief('힘이 모자란다');
    clearTimeout(hintT); snd('sfx_click', 0.4); sel = { g, i }; app.classList.add('picking'); pick();
  }
  function drop() { sel = null; app.classList.remove('picking'); document.querySelectorAll('.un').forEach((e) => { e.classList.remove('can'); const s = e.querySelector('.gs'); if (s) s.remove(); }); hint(''); }
  function pick() {
    const { g, i } = sel, G = GEAR[g], s = G.skills[i], list = T.targets(S, g, i), need = list.length > 0;
    $('pick').innerHTML = `<button class="back">← 뒤로</button><div class="gi">${icon(g)}<span>${G.name}</span></div>` + G.skills.map((x, k) => `<button class="sk ${k === i ? 'on' : ''}" data-k="${k}" ${T.why(S, g, k) ? 'disabled' : ''}><span class="co">${dia(x.cost)}</span>${k === i && !need ? '<span class="go">눌러서 쓰기</span>' : ''}<b>${x.name}</b><small>${x.desc}</small></button>`).join('');
    $('pick').querySelector('.back').onclick = () => { drop(); };
    $('pick').querySelectorAll('.sk').forEach((b) => (b.onclick = () => { const k = +b.dataset.k, nt = !T.targets(S, g, k).length; if (nt && (k === sel.i || G.skills[k].to !== 'foes')) return act(g, k); sel.i = k; pick(); }));
    document.querySelectorAll('.un').forEach((e) => {
      const u = T.find(S, e.dataset.id), on = list.includes(u), old = e.querySelector('.gs'); if (old) old.remove();
      e.classList.toggle('can', on || (s.to === 'foes' && u.foe && !u.dead));
      const q = u.foe && !u.dead && (on || s.to === 'foes') && T.guess(S, g, i, u);
      if (q) e.insertAdjacentHTML('beforeend', `<div class="gs">${q.lo}~${q.hi}<small>${q.link ? '<em>연계</em> ' : ''}명중 ${q.acc}%</small></div>`);
      else if (on && s.fx === 'watch') e.insertAdjacentHTML('beforeend', `<div class="gs">버팀 ${T.odds(S, u).sum}%<small>→ ${Math.min(95, T.odds(S, u).sum + 10)}%</small></div>`);
    });
    const own = T.find(S, G.own);
    hint(s.melee && own.row === 'b' ? `${ga(own.name)} 뒷줄이라 피해가 줄어든다` : need ? (list[0].foe ? '때릴 적을 누르세요' : '동료를 누르세요') : s.to === 'foes' ? '적이나 기술을 누르면 모두 공격한다' : '기술을 누르면 쓴다');
  }
  // 그림이 겹쳐 있어도 누른 곳에서 가장 가까운 대상을 고른다
  function near(v) {
    let best = null, d = 1e9;
    document.querySelectorAll('.un.can').forEach((e) => { const r = e.querySelector('.hitbox').getBoundingClientRect(), n = Math.hypot(v.clientX - r.x - r.width / 2, v.clientY - r.y - r.height / 2); if (n < d) { d = n; best = e.dataset.id; } });
    return best;
  }
  function aim(id) { if (busy || !sel) return; const s = T.skillOf(sel.g, sel.i), l = T.targets(S, sel.g, sel.i); if (s.to === 'foes' ? T.find(S, id).foe : l.some((u) => u.id === id)) act(sel.g, sel.i, id); }
  async function act(g, i, to) {
    const ev = T.use(S, g, i, to); if (!ev) return;
    drop(); lock(true); await play(ev); if (await over()) return; lock(false);
    if (tip === 1) { tip = 2; brief('힘이 남으면 다른 장비도 이어서 쓸 수 있다', 3600); }
  }
  async function finish() {
    if (busy || S.over) return; drop(); lock(true); snd('sfx_click', 0.4);
    const ev = T.endTurn(S); await play(ev); if (await over()) return; lock(false);
    brief(`${S.round}번째 차례. 힘이 다시 찼다`, 1500);
  }
  function lock(b) { busy = b; app.classList.toggle('busy', b); draw(); }
  // ---------- 연출 ----------
  const at = (id) => els[id].pos;
  const life = (e) => { els[e.to].querySelector('.hp u').style.width = e.hp * 100 + '%'; const s = els[e.to].querySelector('.nm small'); if (s) s.textContent = e.v; };
  function num(id, t, c) { const [x, y, h] = at(id), e = document.createElement('div'), n = document.querySelectorAll(`.no[data-id=${id}]`).length; e.className = 'no ' + (c || ''); e.dataset.id = id; e.textContent = t; $('cam').append(e); e.style.left = x - e.offsetWidth / 2 + 'px'; e.style.top = y - h * 0.72 - n * 42 + 'px'; e.animate([{ transform: 'scale(.5)' }, { transform: 'scale(1.15)', offset: 0.15 }, { transform: 'translateY(-10px)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-40px)', opacity: 0 }], { duration: 1250 / speed, fill: 'forwards' }).onfinish = () => e.remove(); }
  const shake = (k) => $('stage').animate([0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translate(${x * (k || 1)}px, ${(x * (k || 1)) / 2}px)` })), 260 / speed);
  function fx(id, kind) { const [x, y, h] = at(id), e = new Image(); e.className = 'slash'; e.src = `${A}fx/hit_${kind || 'slash'}.webp`; e.style.left = x - 110 + 'px'; e.style.top = y - h * 0.55 - 110 + 'px'; $('cam').append(e); e.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 480 / speed, fill: 'forwards' }).onfinish = () => e.remove(); }
  function flash(id) { els[id].querySelector('.b').animate([{ filter: 'brightness(3)' }, { filter: 'brightness(1.1)' }], 240 / speed); }
  function go(a, b) { const [, , h] = at(a), [bx, by, bh] = at(b), d = T.find(S, a).foe ? 1 : -1; put(a, bx + d * (bh * 0.3 + h * 0.36), by + 4, h, by + 6); }
  const cam = (id, on) => { if (on) { const [x, y, h] = at(id); app.style.setProperty('--dx', x + 'px'); app.style.setProperty('--dy', y - h * 0.45 + 'px'); $('dim').style.opacity = on; $('cam').style.transform = `translateX(${Math.min(60, 330 - x)}px) scale(1.1)`; } else { $('dim').style.opacity = 0; $('cam').style.transform = ''; } };
  async function banner(t, c, ms) { const b = $('ban'); b.textContent = t; b.style.color = c; b.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: 0.16 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: ms / speed }); await w(ms * 0.8); }
  const say = async (t, ms) => { hint(t); await w(ms); hint(''); };

  async function play(ev) {
    const my = token; let actor = null, moved = false, foe = null;
    const back = async () => { if (actor) { if (!T.find(S, actor).dead) pose(actor, 'idle'); S.heroes.concat(S.foes).forEach((u) => { if (!u.dead) pose(u.id, 'idle'); }); if (moved && !T.find(S, actor).dead) put(actor, ...home(actor)); actor = null; moved = false; cam(); await w(230); } };
    for (let k = 0; k < ev.length; k++) {
      if (my !== token) return;
      const e = ev[k], last = !ev[k + 1] || !/hit|miss|hurt|fall|blocked|cover|tag/.test(ev[k + 1].t);
      if (e.t === 'use') {
        const b = document.querySelector(`.ic[data-g=${e.gear}]`); b.classList.add('off');
        if (e.atk) { actor = e.who; if (e.melee) { moved = true; go(e.who, e.to || T.living(S.foes).concat(S.foes)[0].id); await w(200); } pose(e.who, 'attack'); snd('sfx_swing', 0.6); await w(110); } else { snd('sfx_buff', 0.5); await w(80); }
      } else if (e.t === 'hit') {
        if (e.dot) { num(e.to, `출혈 −${e.n}`, 's'); snd('sfx_bleed', 0.5); } else { fx(e.to, e.kind); pose(e.to, 'hurt'); flash(e.to); shake(e.crit ? 1.6 : 1); num(e.to, `−${e.n}${e.crit ? '!' : ''}`, e.crit ? 'crit' : ''); snd(e.crit ? 'sfx_crit' : `sfx_hit_${e.kind}`, 0.85); if (e.link) num(e.to, '연계!', 's'); }
        life(e); await w(last ? 620 : 240);
      } else if (e.t === 'miss') { num(e.to, '빗나감', 's'); snd('sfx_miss', 0.6); await w(last ? 560 : 240); }
      else if (e.t === 'tag') { num(e.to, e.text, 's' + (e.good ? ' good' : '')); if (/끊었다/.test(e.text)) snd('sfx_interrupt', 0.8); else if (/막/.test(e.text)) snd('sfx_guard', 0.6); await w(last ? 520 : 160); }
      else if (e.t === 'coin') { snd('sfx_dice', 0.7); await say('동전이 돈다…', 750); num(e.to, e.win ? '앞면! 힘 +3' : '뒷면', e.win ? 'good' : 's'); snd(e.win ? 'sfx_loot' : 'sfx_deny', 0.6); await w(650); }
      else if (e.t === 'move') { snd('sfx_move', 0.6); place(); await w(320); }
      else if (e.t === 'heal') { els[e.to].classList.remove('door'); life(e); num(e.to, `+${e.n}`, 'good'); snd('sfx_heal', 0.7); if (e.up) num(e.to, '사경에서 벗어났다', 's good'); await w(650); }
      else if (e.t === 'fall') { snd('sfx_foe_die', 0.8); els[e.to].classList.add('gone'); await w(420); }
      else if (e.t === 'foe') {
        await back(); foe = e.who; actor = e.who;
        if (e.idle) { await sayAt(e.who, e.n); if (e.idle === 'rally') snd('foe_bell', 0.6); if (e.idle === 'charge') snd('sfx_charge', 0.6); await w(500); actor = null; continue; }
        if (e.to.length) { moved = true; go(e.who, e.to.slice().sort((a, b) => at(b)[0] - at(a)[0])[0]); await w(210); }
        pose(e.who, 'attack'); snd('sfx_swing', 0.6); await w(110);
      } else if (e.t === 'whiff') { num(e.who, '아무도 없다!', 's'); snd('sfx_miss', 0.6); await w(700); }
      else if (e.t === 'cover') { num(e.who, '막아섰다!', 's good'); snd('sfx_guard', 0.7); const [x, y] = at(e.to), [, , h] = at(e.who); put(e.who, x + 46, y + 3, h, y + 4); await w(240); }
      else if (e.t === 'blocked') { num(e.to, '막았다', 's good'); snd('sfx_guard', 0.7); await w(480); }
      else if (e.t === 'hurt') { fx(e.to, e.kind); pose(e.to, 'hurt'); flash(e.to); shake(1.3); num(e.to, `−${e.n}`); snd('sfx_hurt', 0.8); life(e); await w(last ? 640 : 300); }
      else if (e.t === 'door') { pose(e.to, 'idle'); els[e.to].classList.add('door'); els[e.to].querySelector('.nm small').textContent = '사경'; cam(e.to, 1); snd('sfx_heart_attack', 0.8); await banner('사경', '#ff5a3c', 1500); if (!tip || tip < 3) { tip = 3; await say('맞을 때마다 죽을 수 있다. 치료하면 벗어난다', 2400); } cam(e.to, 0.0001); cam(); await w(200); }
      else if (e.t === 'roll') await roll(e);
      else if (e.t === 'die') await die(e.to);
      if (e.t === 'round') await back();
    }
    await back(); if (my === token) place();
  }
  const sayAt = async (id, t) => num(id, t, 's');
  // 버티는 순간. 처음 한 번은 까닭을 하나씩 보여 주고, 다음부터는 짧게
  async function roll(e) {
    const long = rolled++ === 0, q = long ? 1 : 0.42; cam(e.to, 1); snd('sfx_breath_in', 0.7);
    document.querySelectorAll('.own').forEach((o) => (o.style.opacity = o.dataset.own === e.to ? 1 : 0.15));
    $('roll').style.display = 'block'; $('lns').innerHTML = $('bar').innerHTML = ''; let sum = 0;
    const neg = e.parts.filter((p) => p.n < 0).reduce((a, p) => a + p.n, 0);
    for (const [i, p] of e.parts.entries()) {
      const l = document.createElement('div'); l.className = 'ln'; l.innerHTML = `${p.img ? icon(p.img) : `<s>${i ? '▼' : '☠'}</s>`}<span>${p.t}<small>${p.d}</small></span><b style="color:${p.n < 0 ? '#ff7a5e' : '#fff'}">${p.n > 0 ? (i ? '+' : '') : '−'}${Math.abs(p.n)}%</b>`;
      $('lns').append(l); await w(20); l.classList.add('in'); sum += p.n; $('pc').textContent = sum + '%'; await w((i ? 400 : 480) * q);
    }
    e.parts.forEach((p, i) => { if (p.n > 0) { const b = document.createElement('i'); b.className = 'c' + p.c; $('bar').append(b); b.offsetWidth; b.style.width = p.n + (i ? 0 : neg) + '%'; } });
    $('pc').textContent = e.sum + '%'; await w(260);
    const n = document.createElement('p'), L = $('bar').clientWidth / 100; $('bar').append(n); snd('sfx_dice', 0.6);
    const stops = long ? [0, 97, 8, 86, 20, e.at] : [0, 92, 12, e.at], off = long ? [0, 0.2, 0.4, 0.6, 0.78, 1] : [0, 0.3, 0.6, 1];
    await n.animate(stops.map((x, i) => ({ left: x * L + 'px', offset: off[i], easing: 'ease-in-out' })), { duration: (long ? 2600 : 1250) / speed, fill: 'forwards' }).finished; await w(long ? 480 : 300);
    $('roll').style.display = 'none'; shake(1.2);
    if (e.live) {
      const g = e.why && e.why.img && document.querySelector(`.ic[data-g=${e.why.img}]`); if (g) g.classList.add('save');
      snd('sfx_virtue', 0.8); hint(e.why ? e.why.say : `${ga(who(e.to))} 이를 악물고 버텼다`); await banner('버텼다', '#ffd25e', long ? 1900 : 1300); hint(''); if (g) g.classList.remove('save');
      cam();
    }
    document.querySelectorAll('.own').forEach((o) => (o.style.opacity = ''));
  }
  async function die(id) {
    const H = HERO[id], G = GEAR[H.gear[0]], [x, y, h] = at(id), el = els[id], u = T.find(S, id); snd('sfx_dead', 0.9); pose(id, 'hurt');
    el.querySelector('.b').animate([{ transform: 'none' }, { transform: 'translate(-30px, 10px) rotate(-74deg)' }], { duration: 700 / speed, fill: 'forwards' }); await w(500); el.classList.add('gone'); await w(350);
    const s = document.createElement('div'); s.className = 'stuck'; s.style.cssText = `left:${x - 75}px;top:${y - 155}px;z-index:${y - 1}`; s.innerHTML = icon(H.gear[0]); s.firstChild.style.transform = 'rotate(155deg)'; $('stage').append(s);
    s.animate([{ transform: 'translateY(-240px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240 / speed, easing: 'ease-in' }); await w(240); shake(); snd('sfx_hit_blunt', 0.8);
    u.end = u.held ? `${['', '한', '두', '세', '네', '다섯'][Math.min(5, u.held)]} 번의 고비를 버티고, 다음 고비에 쓰러졌다` : '첫 고비를 넘기지 못했다';
    $('log').innerHTML = `${icon(H.gear[0])}<h3>${G.name}</h3>${H.past}<br><b>${H.nth}대 ${H.name}</b> · 탐험 ${H.trips}<br><em>${u.end}</em>`; $('log').style.display = 'block'; hint('사람은 떠나고, 장비는 남았다'); await w(2600); $('log').style.display = 'none'; hint(''); cam(); await w(200);
  }
  // ---------- 처음과 끝 ----------
  function box(html) { const b = document.createElement('div'); b.id = 'box'; b.innerHTML = `<div>${html}</div>`; app.append(b); return b; }
  async function over() {
    if (!S.over) return false; lock(true); await w(500); snd(S.over === 'win' ? 'sfx_goal' : 'sfx_heart_attack', 0.8);
    const b = box(`<h1>${S.over === 'win' ? '이겼다' : '모두 쓰러졌다'}</h1><div>${S.round}번째 차례 · 사경의 고비 ${S.rolls}번 가운데 ${S.saved}번 버팀</div><table>${S.heroes.map((h) => `<tr><td>${icon(HERO[h.id].gear[0])}</td><td><b>${GEAR[HERO[h.id].gear[0]].name}</b><br>${HERO[h.id].nth}대 ${h.name}</td><td>${h.dead ? h.end : h.held ? `고비를 ${h.held}번 버티고 살아 돌아왔다` : '무사히 돌아왔다'}</td></tr>`).join('')}</table><button id="re">다시 하기</button><a href="index.html">본 게임으로</a>`);
    b.querySelector('#re').onclick = start; return true;
  }
  function start() { token++; sel = null; busy = false; app.classList.remove('picking', 'busy'); const q = new URLSearchParams(location.search).get('seed'); S = T.create(q ? +q : (Date.now() ^ (Math.random() * 1e9)) >>> 0); build(); if (tip < 1) tip = 1; draw(); brief('빛나는 무기 가운데 하나를 누르세요', 5000); }
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));
  S = T.create(1); build(); fit(); busy = true;
  box(`<h1>전투 체험판</h1><ul><li><b>1.</b> 아래의 <b>장비</b>를 누르고, 기술을 고른 뒤 <b>대상</b>을 누른다.</li><li><b>2.</b> 우리 편은 한 차례에 <b>힘 4</b>를 나눠 쓴다. 쓴 장비는 그 차례에 쉰다.</li><li><b>3.</b> 적의 다음 행동은 머리 위에 보인다. <b>붉은 바닥</b>은 맞는 자리다.</li><li><b>4.</b> 비틀거리는 적을 때리면 <b>연계</b>로 피해가 커진다.</li><li><b>5.</b> 체력이 0이 되면 <b>사경</b>. 맞을 때마다 죽거나 버틴다.</li></ul><button id="st">시작</button>`).querySelector('#st').onclick = () => { music(); start(); };
  window.TRIAL1_UI = { get S() { return S; }, get busy() { return busy; }, set state(f) { f(S); place(); draw(); } };
})();
