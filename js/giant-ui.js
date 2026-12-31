// 레이드 보스 「모르그라스」의 전투 화면. 몸 하나에 팔과 눈이 붙어 있고, 체력바와 저지 게이지도 그림이다.
// 규칙은 raid.js가 정한다. fight-ui.js가 필요한 손발(put, w, add…)을 넘겨주고, 여기서는 그 보스만의 자세와 연출을 맡는다.
(function (root) {
  const YD = root.YD, D = YD.data, A = 'assets/raid/', T = 1254, S = 620, K = S / T; // T: 그림을 받은 칸, S: 화면에 그리는 크기
  // 자세 그림: [칸 안에서 차지하는 상자 l,t,r,b, 보스 칸에서의 자리 x,y, 배율]. 어깨가 몸의 그루터기에 맞게 잰 값이다
  const POSE = {
    g_titan: { idle: [[317, 223, 1243, 1205], 0, 0, 1], roar: [[112, 17, 1243, 1205], 0, 0, 1], down: [[274, 372, 1240, 1205], 0, 0, 1] },
    g_arm: { idle: [[21, 448, 684, 1238], 0, 0, 1], raise: [[17, 12, 1222, 1236], -44, -7, 0.6], slam: [[19, 20, 1228, 1254], -88, 464, 0.6], grab: [[11, 396, 1243, 840], -148, 194, 0.62], low: [[21, 448, 684, 1238], -70, 20, 1] },
    g_eye: { idle: [[68, 24, 545, 546], 0, 110, 1], glare: [[93, 19, 1158, 1203], 38, 173, 0.43], low: [[68, 24, 545, 546], -30, 250, 1] },
  };
  const NAME = { g_titan: 'body', g_arm: 'arm', g_eye: 'eye' }, FILE = { low: 'idle' };
  const FIST = [-57, 596], PUPIL = [190, 345], SEAL = [745, 830], MOUTH = [640, 200];

  YD.giant = (X) => { // X: fight-ui.js가 넘기는 손발
    const esc = (s) => String(s).replace(/[&<>"]/g, ''), { $, w, ms, add, once, shake, put, at, S: snd } = X, app = X.app;
    let st = null;
    const on = () => !!(X.b && X.b.enc && X.b.enc.raid), own = (u) => on() && !!u && !!POSE[u.key];
    const L = () => X.W - S - 6, P = ([x, y]) => [L() + x * K, 6 + y * K]; // 보스 칸의 점 → 화면
    const unit = (k) => X.b.foes.find((f) => f.key === k), el = (k) => { const u = unit(k); return u && X.els[u.uid]; };
    const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- 자리 ----------
    // 맞는 자리(발밑 x,y와 키). 그림은 여기에 매이지 않고 보스 칸에 붙어 있다
    function home(u) {
      const x = L();
      if (u.key === 'g_titan') return [x + 346, 548, 330, 300];
      if (u.key === 'g_eye') return [x + 100, 404, 430, 290];
      return st && st.held ? [x + 80, 430, 250, 400] : [x + 146, 522, 236, 400];
    }
    const cage = () => { const [x, y] = P(FIST); return [x + 4, y + 72, 170, 405]; }; // 손아귀에 붙잡힌 사람
    function pics(u) {
      return Object.keys(POSE[u.key]).map((p) => `<img class="pic" data-p="${p}" alt="" src="${A}${NAME[u.key]}_${FILE[p] || p}.webp">`).join('');
    }
    // 자세 그림과 막대를 보스 칸의 제자리에 놓는다
    function fix(u) {
      const e = X.els[u.uid], [x, y, h] = home(u), l = x - h / 2, t = y - h * 0.965;
      e.querySelectorAll('.b .pic').forEach((i) => { const [b, ox, oy, s] = POSE[u.key][i.dataset.p], [px, py] = P([ox + b[0] * s, oy + b[1] * s]); i.style.cssText = `left:${px - l}px;top:${py - t}px;width:${(b[2] - b[0]) * s * K}px;height:${(b[3] - b[1]) * s * K}px;right:auto;bottom:auto`; });
      const q = e.querySelector('.foot').style, f = u.key === 'g_eye' ? P([190, 560]) : st && st.held ? P([230, 740]) : P([70, 690]); if (u.key !== 'g_titan') { q.left = f[0] - l + 'px'; q.top = f[1] - t + 'px'; }
      const hb = e.querySelector('.hitbox').style, c = u.key === 'g_eye' ? [40, 110, 420, 560] : u.key === 'g_arm' ? (st && st.held ? [-140, 430, 520, 740] : [20, 640, 560, 1230]) : [560, 330, 1240, 1200], a = P(c.slice(0, 2)), z = P(c.slice(2)); hb.left = a[0] - l + 'px'; hb.top = a[1] - t + 'px'; hb.width = z[0] - a[0] + 'px'; hb.height = z[1] - a[1] + 'px'; hb.right = hb.bottom = 'auto';
    }
    // 징표가 가리킬 곳(칸 안에서의 자리)
    const crown = (u) => { const [x, y, h] = home(u), c = P(u.key === 'g_eye' ? [230, 300] : u.key === 'g_arm' ? (st && st.held ? [190, 560] : [300, 800]) : [900, 640]); return [c[0] - (x - h / 2), c[1] - (y - h * 0.965)]; };
    const down = () => { const u = unit('g_titan'); return !!u && YD.raid.down(X.b, u); };
    // 부른 자세 → 실제 그림. 맞는 동안에도 하던 자세를 지킨다
    function pose(u, p) {
      if (st.act[u.key]) return st.act[u.key];
      if (POSE[u.key][p] && p !== 'idle') return p;
      if (st.down) return u.key === 'g_titan' ? 'down' : 'low';
      if (u.key === 'g_titan') return st.gauge ? 'roar' : 'idle';
      if (u.key === 'g_arm') return st.held ? 'grab' : 'idle';
      return st.gaze ? 'glare' : 'idle';
    }
    const show = () => { ['g_titan', 'g_arm', 'g_eye'].forEach((k) => { const u = unit(k); if (u && X.els[u.uid]) X.pose(u.uid, 'idle'); }); app.classList.toggle('g-down', !!st.down); };
    const act = (k, p) => { st.act[k] = p; const u = unit(k); if (u && X.els[u.uid]) X.pose(u.uid, p || 'idle'); };
    const lean = (dx, t, dy) => { app.style.setProperty('--gt', ms(t) + 'ms'); app.style.setProperty('--gx', `${dx}px ${dy || 0}px`); };

    // ---------- 여는 일 ----------
    function open() {
      const u = unit('g_titan'), a = unit('g_arm');
      st = { act: {}, held: a && a.holds || '', down: u && YD.raid.down(X.b, u), gauge: null, gaze: false, phase: u ? u.g_phase || 1 : 1 };
      app.classList.add('giant'); lean(0, 0); app.dataset.phase = st.phase;
      $('bg').insertAdjacentHTML('afterbegin', '<b class="cave"></b><b class="cave hot"></b>');
      app.insertAdjacentHTML('beforeend', `<div id="boss"><h2></h2><div class="bbar"><i class="fl"><u></u></i><em style="left:33%"></em><em style="left:66%"></em><b></b></div><div class="bgauge" hidden><i class="fl"><u></u></i><b></b></div><div class="plans"><button class="bplan" type="button"></button><button class="bplan" type="button"></button></div></div><i id="gglow"></i>`);
      $('boss').querySelector('.plans').onclick = (v) => { v.stopPropagation(); const f = unit('g_titan'); if (f) X.tell(f.uid); };
      ['crush', 'fire', 'gaze', 'shatter', 'gather', 'roar'].forEach((f) => { new Image().src = `${A}fx_${f}.webp`; });
      fill(u);
    }
    function fill(u) { const c = u && u.charging; st.gauge = c && c.wait && !c.broken ? { n: c.taken, max: c.breakAt, wait: c.wait } : null; st.gaze = !!(u && u.aim && /g_(stare|sweep)/.test(u.aim.id || '') && u.aim.r === X.b.round) && !!unit('g_eye'); }
    // 규칙과 화면을 맞춘다 (한 묶음의 연출이 끝난 뒤)
    function rest() {
      const u = unit('g_titan'), a = unit('g_arm'); if (!st) return; st.act = {}; lean(0, 260); $('boss').classList.remove('now'); if (!u) return;
      st.down = YD.raid.down(X.b, u); st.held = a && a.holds || ''; fill(u); clutch(); show(); X.b.foes.forEach((f) => { if (X.els[f.uid] && own(f)) { put(f.uid, ...home(f)); fix(f); } });
    }
    // ---------- 체력바와 게이지 ----------
    let last = null;
    function bar(hp, max) { // 몸의 체력이 바뀔 때마다
      const q = $('boss'); if (!q) return; const u = unit('g_titan') || last; last = u;
      q.querySelector('h2').textContent = D.FOES.g_titan.name; q.querySelector('.bbar u').style.width = Math.max(0, hp / max * 100) + '%'; q.querySelector('.bbar b').textContent = `${Math.max(0, hp)}/${max}`;
      if (st.gauge && st.hp !== undefined && hp < st.hp) st.gauge.n += st.hp - hp;
      st.hp = hp; meter();
    }
    function meter() {
      const g = $('boss').querySelector('.bgauge'), s = st.gauge; g.hidden = !s; $('boss').classList.toggle('side', !!s); if (!s) return;
      g.querySelector('u').style.width = Math.min(100, s.n / s.max * 100) + '%'; g.querySelector('b').textContent = `${s.wait}턴 뒤 폭발 · 저지 ${Math.min(s.n, s.max)}/${s.max}`; g.classList.toggle('soon', s.wait < 2);
    }
    // 글판 두 장: 이번 턴에 할 행동 둘. 불을 모으는 중은 게이지가 알려 주므로 적지 않는다
    function plan(html, mad, pre) { // pre: 이어서 오는 다음 턴의 첫 행동
      const [p, q] = $('boss') ? $('boss').querySelectorAll('.bplan') : []; if (!q) return; if (st.gauge) html = '';
      const l = [html, pre].filter(Boolean); if (!l.length && st.down) l.push('무너짐 · 받는 피해 +50%');
      [p, q].forEach((e, i) => { e.innerHTML = l[i] || ''; e.hidden = !l[i]; e.classList.toggle('mad', !!mad && !!l[i] && l[i] === html); });
    }

    const call = (t) => { plan(esc(t)); $('boss').classList.add('now'); }; // 지금 쓰는 기술 이름을 글판에 띄운다

    // ---------- 붙잡힌 사람 ----------
    function clutch() { // 손톱만 따로 겹쳐 그려서 사람이 손안에 든 것처럼 보인다
      let c = $('stage').querySelector('.claw'); const u = unit('g_arm'); if (!st.held || !u) { if (c) c.remove(); return; }
      if (!c) { c = document.createElement('img'); c.className = 'claw'; c.src = `${A}arm_grab.webp`; c.alt = ''; $('stage').append(c); }
      const [b, ox, oy, s] = POSE.g_arm.grab, [x, y] = P([ox + b[0] * s, oy + b[1] * s]); c.style.cssText = `left:${x}px;top:${y}px;width:${(b[2] - b[0]) * s * K}px`;
    }

    // ---------- 그림 이펙트 ----------
    // 가운데(또는 바닥)가 x,y인 그림 하나
    function fx(name, x, y, wd, f, t, o = {}) { const e = add('gfx ' + (o.cls || ''), `left:${x}px;top:${y}px;width:${wd}px;margin-left:${-wd * (o.ax === undefined ? 0.5 : o.ax)}px;${o.css || ''}`, 'img'); e.src = `${A}fx_${name}.webp`; const k = o.ay === undefined ? 0.5 : o.ay, tr = (s) => `translateY(${-k * 100}%) ${s}`; once(e, f.map((q) => Object.assign({}, q, { transform: tr(q.transform || '') })), t, o.opt); return e; }
    const crush = (x, y, wd) => fx('crush', x, y, wd, [{ transform: 'scale(.25, .1)', opacity: 1 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.16 }, { transform: 'none', opacity: 1, offset: 0.62 }, { transform: 'scale(1.02, .9)', opacity: 0 }], 900, { ay: 1, css: 'transform-origin:50% 100%;z-index:642' });
    const burst = (x, y, wd) => fx('shatter', x, y, wd, [{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(.9) rotate(5deg)', opacity: 1, offset: 0.22 }, { transform: 'scale(1.1) rotate(9deg)', opacity: 1, offset: 0.6 }, { transform: 'scale(1.3) rotate(12deg)', opacity: 0 }], 1000);
    const ring = (wd) => { const [x, y] = P(MOUTH); [0, 220].forEach((t, i) => setTimeout(() => X.els && fx('roar', x, y, wd, [{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(.8)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.35)', opacity: 0 }], 800 + i * 120), ms(t))); };
    const glow = (t, o) => { const e = $('gglow'); if (e && !calm()) e.animate([{ opacity: 0 }, { opacity: o || 0.8, offset: 0.25 }, { opacity: 0 }], { duration: ms(t) }); };

    // ---------- 공격: 맞는 순간에 끝난다 ----------
    async function strike(u, goals, id, dodge) {
      call((D.FOE_SKILLS[id] || {}).name || '');
      const g = goals.filter((x) => X.els[x]), l = g.map(at), mid = l.length ? l.reduce((n, p) => n + p[0], 0) / l.length : 400, foot = l.length ? Math.max(...l.map((p) => p[1])) : 500, arm = !!el('g_arm'), eye = !!el('g_eye');
      if (id === 'g_slam' && arm && !st.held) { // 팔을 하늘까지 치켜들었다가 전열을 내려친다
        act('g_arm', 'raise'); lean(26, 420); snd.play('charge'); await w(620); lean(-170, 130); await w(70); act('g_arm', 'slam'); snd.play('swing'); dodge(); await w(70); crush(mid, foot + 24, 660); shake(2.8); await w(60); return;
      }
      if ((id === 'g_sweep' || id === 'g_stare') && eye) { // 눈을 부릅뜨고 빛으로 훑는다
        act('g_eye', 'glare'); snd.play('charge'); X.cam(unit('g_eye').uid, 0.55); await w(620); X.cam(); const [ex, ey] = P(PUPIL), aim = (p) => { const dx = p[0] - ex, dy = p[1] - p[2] * 0.45 - ey; return [Math.atan2(-dy, -dx) * 180 / Math.PI, Math.hypot(dx, dy)]; }, a = l.slice().sort((p, q) => q[0] - p[0]).map(aim); if (!a.length) return;
        const far = Math.max(...a.map((q) => q[1])) + 120, turn = (q) => ({ transform: `rotate(${q[0]}deg)` }), o = { ax: 1, css: 'transform-origin:100% 50%;z-index:950' };
        snd.play('swing'); dodge(); if (a.length > 1) { fx('gaze', ex, ey, far, [Object.assign({ opacity: 0 }, turn(a[0])), Object.assign({ opacity: 1, offset: 0.12 }, turn(a[0])), Object.assign({ opacity: 1, offset: 0.7 }, turn(a[a.length - 1])), Object.assign({ opacity: 0 }, turn(a[a.length - 1]))], 640, o); await w(260); } else { fx('gaze', ex, ey, far, [Object.assign({ opacity: 0 }, turn(a[0])), Object.assign({ opacity: 1, offset: 0.1 }, turn(a[0])), Object.assign({ opacity: 1, offset: 0.75 }, turn(a[0])), Object.assign({ opacity: 0 }, turn(a[0]))], 760, o); await w(130); } shake(1.2); return;
      }
      if (id === 'g_burn') { // 가슴의 불이 터져 화면을 휩쓴다
        act('g_titan', 'roar'); gather(620); snd.play('ult'); await w(760); ring(900); glow(1500, 0.95); shake(3.4); snd.play('use/i_pot'); const e = add('gfx', `left:0;top:${foot + 40}px;width:1180px;z-index:955;transform-origin:50% 100%`, 'img'); e.src = `${A}fx_fire.webp`; const tr = (x, s) => `translate(${x}px, -100%) scale(${s})`;
        once(e, [{ transform: tr(X.W - 200, 0.8), opacity: 1 }, { transform: tr(-140, 1.06), opacity: 1, offset: 0.62 }, { transform: tr(-900, 1.1), opacity: 0 }], 1050); dodge(); await w(430); return;
      }
      if (id === 'g_grab' && arm) { // 손을 뻗어 한 사람을 움켜쥔다
        act('g_arm', 'raise'); snd.play('charge'); await w(420); lean(Math.max(-330, Math.min(0, mid - P(FIST)[0] + 14)), 210); await w(90); act('g_arm', 'grab'); snd.play('swing'); await w(130); shake(1.4); return;
      }
      if (id === 'g_tide') { // 땅을 끌어당긴다: 뒤에서부터 바닥이 솟으며 앞으로 밀려온다
        act('g_titan', 'roar'); if (arm && !st.held) act('g_arm', 'raise'); snd.play('charge'); await w(480); ring(640); if (arm && !st.held) act('g_arm', 'slam'); snd.play('slam2'); dodge(); [0, 1, 2].forEach((i) => setTimeout(() => X.els && crush(mid - 170 + i * 170, foot + 20 - i * 8, 330), ms(i * 120))); shake(2.4); await w(140); return;
      }
      // 뿔로 짓누르기: 몸을 통째로 기울여 덮친다
      lean(40, 260); await w(330); act('g_titan', 'down'); if (arm && !st.held) act('g_arm', 'low'); if (eye) act('g_eye', 'low'); lean(Math.max(-215, Math.min(-90, mid + 70 - P([470, 800])[0])), 150); snd.play('swing'); dodge(); await w(130); crush(mid + 10, foot + 22, 430); shake(2.4); await w(40);
    }
    function gather(t) { const [x, y] = P(SEAL); fx('gather', x, y, 560, [{ transform: 'scale(1.35) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(-130deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(.12) rotate(-420deg)', opacity: 1 }], t + 260, { cls: 'suck' }); }
    // 때리지 않는 행동
    async function idle(u, e) {
      const c = u.charging; if (c && c.wait) { fill(u); meter(); act('g_titan', 'roar'); snd.play('charge'); gather(760); glow(900, 0.5); shake(0.9); await w(860); X.ban(`${c.wait}턴 뒤 폭발`, '#ffb23e', 1300); await w(1080); return; }
      call(e.name); await w(620);
    }

    // ---------- 규칙이 알려 주는 일 ----------
    async function event(e, u) {
      if (e.t === 'phase') { // 온몸으로 울부짖고, 동굴이 달아오른다
        st.phase = e.n; act('g_titan', 'roar'); snd.play('charge'); X.cam(u.uid, 0.55); await w(260); ring(1100); shake(3); glow(1600, 0.7); await w(160); app.dataset.phase = e.n; const [x, y] = P([300, 1200]); crush(x, y, 760); if (e.n > 2) { const s = P(SEAL); burst(s[0], s[1], 460); snd.play('slam2'); }
        await X.banner(e.n === 2 ? '봉인이 흔들린다' : '봉인이 갈라졌다', '#ff8a4a', 1700); X.cam(); act('g_titan', ''); return;
      }
      if (e.t === 'topple') { // 저지 성공
        const [x, y] = P(SEAL); st.gauge = null; meter(); burst(x, y, 620); snd.play('interrupt'); snd.play('slam2'); shake(3); await w(240); st.down = true; st.act = {}; show(); const f = P([700, 1215]); crush(f[0], f[1], 820); shake(2.6); snd.play('down'); plan(); await X.banner('무너졌다!', '#ffd25e', 1500); return;
      }
      if (e.t === 'seize') { const h = X.els[u.uid]; if (!h) return; st.held = u.uid; X.still(u.uid); clutch(); const a = unit('g_arm'); if (a) { put(a.uid, ...home(a)); fix(a); } lean(0, 380); st.act = {}; show(); put(u.uid, ...cage()); X.pose(u.uid, 'hurt'); X.num(u.uid, '붙잡힘!', 's'); snd.play('stun'); await w(560); return; }
      if (e.t === 'loose') { st.held = ''; clutch(); const a = unit('g_arm'); if (a && X.els[a.uid]) { put(a.uid, ...home(a)); fix(a); } show(); if (X.els[u.uid]) { const [x, y] = at(u.uid); burst(x, y - 90, 300); put(u.uid, ...X.home(u)); X.pose(u.uid, 'idle'); X.num(u.uid, '구출!', 'good'); } snd.play('slam2'); shake(1.4); await w(520); return; }
      if (e.t === 'squeeze') { const a = unit('g_arm'); if (a && X.els[a.uid]) X.move(a.uid, ['none', 'translateX(-8px)', 'translateX(7px)', 'translateX(-5px)', 'none'], 360); X.num(u.uid, '조이기', 's'); snd.play('stun'); shake(0.9); await w(200); return; }
      if (e.t === 'broke') { snd.play('slam2'); await X.banner(e.part === 'g_arm' ? '사슬 감긴 팔 파괴' : '하늘 눈 파괴', '#ffd25e', 1300); }
    }
    const EVENTS = /^(phase|topple|seize|loose|squeeze|broke)$/;
    // 부위가 부서지거나 보스가 쓰러진다
    async function sink(u) {
      const e = X.els[u.uid]; st.act = {}; e.classList.add('dying');
      if (u.key !== 'g_titan') { const p = P(u.key === 'g_eye' ? [230, 350] : st.held ? [0, 560] : [320, 900]); burst(p[0], p[1], 620); snd.play('slam2'); shake(2.6); e.querySelector('.b').animate([{ filter: 'brightness(2.2)', opacity: 1 }, { filter: 'brightness(.6)', opacity: 0 }], { duration: ms(420), fill: 'forwards' }); await w(620); return; }
      st.gauge = null; st.down = true; show(); const b = e.querySelector('.b'), [x, y] = P([700, 1215]); snd.play('down'); shake(3); crush(x, y, 860); [[560, 500], [860, 700], [700, 900]].forEach((p, i) => setTimeout(() => X.els && burst(...P(p), 420), ms(i * 180)));
      b.animate([{ filter: 'brightness(1)', opacity: 1, transform: 'none' }, { filter: 'brightness(.3)', opacity: 1, transform: 'translateY(20px)', offset: 0.5 }, { filter: 'brightness(.1)', opacity: 0, transform: 'translateY(90px)' }], { duration: ms(1300), fill: 'forwards' }); await w(1250);
    }
    return { on, own, home, crown, cage, pics, fix, pose, open, rest, bar, plan, strike, idle, event, sink, EVENTS, held: (id) => !!st && st.held === id, get st() { return st; }, off() { st = null; last = null; } };
  };
})(window);
