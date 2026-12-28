// 손으로 하는 조작: 플로팅 조이스틱, 함정 누르기, 마을 지도 끌기. 규칙은 hands.js에 있다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, $ = (id) => document.getElementById(id);
  const point = (e) => YD.phone.point(e.clientX, e.clientY);
  // 끌고 난 뒤에 따라오는 click 하나를 삼킨다
  function eatClick() {
    const eat = (e) => { e.stopPropagation(); e.preventDefault(); };
    document.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', eat, true), 60);
  }

  // ---------- 플로팅 조이스틱: 무대를 누르고 끈 자리에 나타난다 ----------
  const R = 46, DEAD = 0.28;
  const stick = document.createElement('div');
  stick.id = 'stick'; stick.hidden = true; stick.setAttribute('aria-hidden', 'true');
  stick.innerHTML = '<b>◀</b><i></i><b>▶</b>';
  document.body.appendChild(stick);
  let held = null; // { id, x, y, on, wait }: wait면 가운데로 돌아올 때까지 움직이지 않는다
  let push = 0;
  const known = () => { try { return localStorage.getItem('yeokdeungdae.stick') === '1'; } catch (e) { return true; } };
  let learned = known();
  const ready = () => { const r = YD.ui.run; return r && document.body.dataset.mode !== 'town' && (r.phase === 'room' || r.phase === 'walk') && $('modal').hidden ? r : null; };
  function put(x, y) { stick.style.left = x + 'px'; stick.style.top = y + 'px'; }
  function drop() { held = null; push = 0; stick.classList.remove('held'); stick.firstChild.nextSibling.style.transform = ''; }
  $('stage').addEventListener('pointerdown', (e) => {
    if (held || e.button > 0 || !ready() || e.target.closest('button')) return;
    const [x, y] = point(e);
    held = { id: e.pointerId, x, y, on: false, wait: false };
  });
  document.addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.id) return;
    const run = ready(), [x, y] = point(e), dx = x - held.x, dy = y - held.y, far = Math.hypot(dx, dy);
    if (!run) return drop();
    if (!held.on) {
      if (far < 10) return;
      held.on = true;
      stick.classList.add('held'); put(held.x, held.y);
      YD.ui.halt();
      if (!learned) { learned = true; try { localStorage.setItem('yeokdeungdae.stick', '1'); } catch (err) { /* 저장 불가 */ } }
    }
    const k = Math.min(1, R / (far || 1));
    stick.firstChild.nextSibling.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const h = Math.max(-1, Math.min(1, dx / R)), v = Math.max(-1, Math.min(1, dy / R));
    if (Math.abs(h) < DEAD && Math.abs(v) < DEAD) held.wait = false;
    push = 0;
    if (held.wait) return;
    if (run.phase === 'walk') push = Math.abs(h) < DEAD ? 0 : h;
    else if (Math.max(Math.abs(h), Math.abs(v)) > 0.6) { // 방: 민 쪽에 길이 있으면 그리로
      const dir = Math.abs(h) >= Math.abs(v) ? (h > 0 ? 'right' : 'left') : v > 0 ? 'down' : 'up', w = YD.run.exits(run).find((q) => q.dir === dir);
      held.wait = true;
      if (w) { YD.ui.travel(w.to); YD.ui.halt(); if (dir === 'right') held.wait = false; } // 오른쪽은 민 채로 이어 걷는다
    }
  });
  const end = (e) => { if (held && e.pointerId === held.id) { if (held.on && e.type === 'pointerup') eatClick(); drop(); } };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  addEventListener('blur', drop);

  // ---------- 함정: 보이는 자리에 단추를 얹는다 ----------
  const trap = document.createElement('div');
  trap.id = 'trapSpot'; trap.hidden = true;
  $('stage').appendChild(trap);
  let drawn = '';
  function drawTrap(run) {
    const h = Lab.atTrap(run), v = h ? null : Lab.jobView(run), m = YD.scene.mark;
    trap.hidden = !(h || v) || !m || !$('modal').hidden;
    document.body.classList.toggle('trapped', !!h && !trap.hidden); // 함정 앞에서는 「전진」 단추를 치운다
    if (trap.hidden) { drawn = ''; return; }
    trap.style.left = m.x + 'px'; trap.style.top = m.y + 'px'; trap.style.setProperty('--trap', m.size * 0.8 + 'px'); trap.style.setProperty('--low', -(m.low || 0) + 'px');
    const duo = Lab.duoView(run), pairBtn = duo ? `<button type="button" class="duo" data-trap="duo">${duo.o.verb}<small>${duo.a.name}+${duo.b.name}: ${duo.o.gain}</small></button>` : '';
    if (v) return drawJob(run, v, pairBtn);
    const who = Lab.trapHand(run), no = Lab.detourWhy(run), tool = Lab.trapKey(run), key = [run.hall.i, !!tool, who.uid, Lab.chanceOf(who), no, pairBtn].join();
    if (key !== drawn) {
      drawn = key;
      trap.innerHTML = `<button type="button" class="hit" data-trap="disarm" aria-label="${D.EVENTS[h.id].title}: 함정을 푼다"></button>
        <div class="act${pairBtn ? " side" : ""}"><b>함정! ${D.EVENTS[h.id].title}<small>그대로 걸으면 밟는다</small></b><button type="button" class="main" data-trap="disarm">해체 ${Lab.chanceOf(who)}%<small>${who.name} · ${D.HEROES[who.key].role}${Lab.isThief(who) ? '' : ' (서툴다)'}</small></button><button type="button" data-trap="detour" aria-disabled="${!!no}">비켜 가기<small>${no || `등불 −${Lab.DETOUR}`}</small></button>${tool ? `<button type="button" class="tool" data-trap="open">${D.ITEMS[tool.tool].name}로 연다<small>확실하고 더 얻는다</small></button>` : ''}${pairBtn}</div>`;
    }
  }
  // 직업의 물건 (jobs.js): 그냥 걸으면 지나친다
  function drawJob(run, v, pairBtn) {
    const key = [run.hall.i, v.id, v.who.uid, v.odds, v.tool, pairBtn].join();
    if (key === drawn) return;
    drawn = key;
    trap.innerHTML = `<button type="button" class="hit" data-trap="job" aria-label="${v.o.title}: ${v.o.verb}"></button>
      <div class="act job"><b>${v.o.title}<small>${v.o.gain}</small></b><button type="button" class="main" data-trap="job">${v.o.verb} ${v.odds}%<small>${v.who.name} · ${D.HEROES[v.who.key].role}${v.expert ? '' : ' (서툴다)'}</small></button>${v.tool ? `<button type="button" class="tool" data-trap="jobTool">${D.ITEMS[v.tool].name} 쓰기<small>반드시 된다</small></button>` : ''}${pairBtn}</div>`;
  }
  trap.addEventListener('click', (e) => {
    const t = e.target.closest('[data-trap]'), run = YD.ui.run;
    if (!t || !run) return;
    e.stopPropagation();
    if (t.dataset.trap.startsWith('job') || t.dataset.trap === 'duo') {
      const r = t.dataset.trap === 'duo' ? Lab.doDuo(run) : Lab.doJob(run, t.dataset.trap === 'jobTool');
      if (!r) return;
      YD.sound.play(r.good ? 'reward' : 'trap');
      YD.ui.toast(`${r.who ? r.who.name + ': ' : ''}${r.text} ${r.notes.join(' · ')}`);
    } else if (t.dataset.trap === 'detour') {
      if (!Lab.detour(run)) return YD.ui.toast(Lab.detourWhy(run));
      YD.sound.play('click'); YD.ui.toast('한 걸음씩, 빛이 닿는 곳만 밟았다.');
    } else {
      const r = t.dataset.trap === 'open' ? Lab.openTrap(run) : Lab.disarm(run);
      if (!r) return;
      if (!r.good) { YD.sound.play('trap'); YD.fx.quake($('stage'), true); }
      YD.ui.toast(`${r.good ? `${r.who ? r.who.name + ': ' : ''}${r.text}` : `해체 실패! ${r.text}`} ${r.notes.join(' · ')}`);
    }
    YD.ui.keep(); YD.ui.refresh();
  });
  // 함정을 알아채고 멈췄을 때 ui.js가 부른다. 민 채로 지나가지 않게 손을 한 번 떼게 한다
  function spotted() {
    push = 0; if (held) held.wait = true;
    YD.sound.play('mark');
  }
  function frame(run) {
    drawTrap(run);
    const show = !!ready() && (held && held.on || (YD.phone.touch && !learned));
    if (stick.hidden === show) stick.hidden = !show;
    if (show && !(held && held.on)) { const s = $('stage'); put(110, s.offsetTop + s.offsetHeight - 70); } // 처음 하는 사람에게만 보이는 자리
  }
  document.addEventListener('keydown', (e) => { // F: 앞의 함정이나 물건에 손을 쓴다
    if (e.code === 'KeyF' && !e.repeat && !trap.hidden && $('modal').hidden) trap.querySelector('.hit').click();
  });
  YD.hands = { get push() { return push; }, frame, spotted };

  // ---------- 마을 지도 끌기 ----------
  // 손가락은 브라우저의 스크롤을 그대로 쓰고(미끄러짐까지), 마우스는 여기서 끈다
  function pan(find, world) {
    const base = () => (YD.phone.phone ? 1080 : 1600);
    const spot = (el, sx) => [sx * (el.scrollLeft + el.clientWidth / 2), sx * (el.scrollTop + el.clientHeight / 2)];
    let drag = null;
    document.addEventListener('pointerdown', (e) => {
      const el = e.pointerType === 'mouse' && e.button === 0 && e.target.closest('.pan');
      if (el) drag = { el, x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop, on: false };
    });
    document.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on && Math.hypot(dx, dy) < 6) return;
      drag.on = true; drag.el.classList.add('drag');
      drag.el.scrollLeft = drag.l - dx; drag.el.scrollTop = drag.t - dy;
    });
    const stop = () => { if (drag && drag.on) { eatClick(); drag.el.classList.remove('drag'); } drag = null; };
    document.addEventListener('pointerup', stop);
    document.addEventListener('pointercancel', stop);
    document.addEventListener('mousedown', (e) => { if (e.target.closest('.pan')) e.preventDefault(); }); // 그림 끌기나 글자 고르기가 시작되지 않게
    const size = (el) => { // 지도가 창보다 작아지지 않게
      const w = Math.max(base(), el.clientWidth * 1.12, (el.clientHeight * 1.08 * world.w) / world.h), svg = el.firstElementChild;
      svg.style.width = w + 'px'; svg.style.height = (w * world.h) / world.w + 'px';
      return w / world.w;
    };
    const at = (el, k, p, smooth) => el.scrollTo({ left: p[0] * k - el.clientWidth / 2, top: p[1] * k - el.clientHeight / 2, behavior: smooth ? 'smooth' : 'instant' });
    addEventListener('resize', () => { const el = find(); if (el && el.clientWidth) size(el); });
    return {
      keep() { const el = find(); return el && el.clientWidth ? spot(el, world.w / el.scrollWidth) : null; }, // 보고 있던 가운데 (지도 좌표)
      show(was, to) {
        const el = find(); if (!el) return;
        const k = size(el), goal = to && [to[0], to[1] - world.top - to[2] * 0.42];
        at(el, k, was || goal || [world.w / 2, world.h / 2]);
        if (was && goal) at(el, k, goal, !matchMedia('(prefers-reduced-motion: reduce)').matches);
      },
    };
  }
  YD.handsUI = { pan };
})(window);
