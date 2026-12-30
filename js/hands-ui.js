// 손으로 하는 조작: 꾹 눌러 걷기, 함정 누르기, 마을 지도 끌기. 규칙은 hands.js에 있다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, $ = (id) => document.getElementById(id);
  const point = (e) => YD.phone.point(e.clientX, e.clientY);
  // 끌고 난 뒤에 따라오는 click 하나를 삼킨다
  function eatClick() {
    const eat = (e) => { e.stopPropagation(); e.preventDefault(); };
    document.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', eat, true), 60);
  }

  // ---------- 꾹 눌러서 걷기: 일행 앞쪽을 누르면 앞으로, 일행 쪽을 누르면 뒤로 ----------
  const WAIT = 160, SPLIT = 0.48; // 톡 누르기와 가르는 시간, 앞뒤를 가르는 자리(무대 너비 대비)
  const hint = document.createElement('div');
  hint.id = 'holdHint'; hint.hidden = true; hint.setAttribute('aria-hidden', 'true');
  hint.innerHTML = '<b>◀<small>꾹</small></b><b>▶<small>꾹</small></b>';
  $('stage').appendChild(hint);
  let held = null; // { id, way, on, at }: 처음 누른 쪽으로만 걷는다. 손가락이 밀려도 바뀌지 않는다
  let push = 0;
  const known = () => { try { return localStorage.getItem('yeokdeungdae.hold') === '1'; } catch (e) { return true; } };
  let learned = known();
  const ready = () => { const r = YD.ui.run; return r && document.body.dataset.mode !== 'town' && r.phase === 'walk' && $('modal').hidden ? r : null; };
  function drop() { if (held) clearTimeout(held.timer); held = null; push = 0; }
  function begin() {
    if (!held || !ready()) return drop();
    held.on = true; push = held.way;
    YD.ui.halt();
  }
  $('stage').addEventListener('pointerdown', (e) => {
    if (held || e.button > 0 || !ready() || e.target.closest('button')) return;
    const s = $('stage'), way = point(e)[0] - s.offsetLeft < s.offsetWidth * SPLIT ? -1 : 1;
    held = { id: e.pointerId, way, on: false, at: performance.now(), timer: setTimeout(begin, WAIT) };
    YD.ui.halt(); // 알아서 걷던 중이면 어디를 눌러도 선다
  });
  const end = (e) => {
    if (!held || e.pointerId !== held.id) return;
    if (held.on) {
      if (e.type === 'pointerup') eatClick();
      if (!learned && performance.now() - held.at > 700) { learned = true; try { localStorage.setItem('yeokdeungdae.hold', '1'); } catch (err) { /* 저장 불가 */ } }
    }
    drop();
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  $('stage').addEventListener('contextmenu', (e) => { if (held || YD.phone.touch) e.preventDefault(); }); // 길게 눌러도 메뉴가 뜨지 않게
  addEventListener('blur', drop);

  // ---------- 함정: 보이는 자리에 단추를 얹는다 ----------
  const trap = document.createElement('div');
  trap.id = 'trapSpot'; trap.hidden = true;
  $('stage').appendChild(trap);
  let drawn = '';
  function drawTrap(run) {
    const h = Lab.atTrap(run), v = h ? null : Lab.jobView(run), m = YD.scene.mark;
    trap.hidden = !(h || v) || !m || !$('modal').hidden;
    if (trap.hidden) { drawn = ''; return; }
    trap.style.left = m.x + 'px'; trap.style.top = m.y + 'px'; trap.style.setProperty('--trap', m.size * 0.8 + 'px'); trap.style.setProperty('--low', -(m.low || 0) + 'px');
    const duo = Lab.duoView(run), pairBtn = duo ? `<button type="button" class="duo" data-trap="duo">${duo.o.verb}<small>${duo.a.name}+${duo.b.name}: ${duo.o.gain}</small></button>` : '';
    if (v) return drawJob(run, v, pairBtn);
    const who = Lab.trapHand(run), no = Lab.detourWhy(run), tool = Lab.trapKey(run), key = [run.hall.i, !!tool, who.uid, Lab.chanceOf(who), no, pairBtn].join();
    if (key !== drawn) {
      drawn = key;
      trap.innerHTML = `<button type="button" class="hit" data-trap="disarm" aria-label="${D.EVENTS[h.id].title}: 함정을 푼다"></button>
        <div class="act side"><b>함정! ${D.EVENTS[h.id].title}<small>그냥 걸어가면 밟는다</small></b><button type="button" class="main" data-trap="disarm">해체 ${Lab.chanceOf(who)}%<small>${who.name} · ${D.HEROES[who.key].role}${Lab.isThief(who) ? '' : ' (서툴다)'}</small></button><button type="button" data-trap="detour" aria-disabled="${!!no}">비켜 가기<small>${no || `등불 −${Lab.DETOUR}`}</small></button>${tool ? `<button type="button" class="tool" data-trap="open">${D.ITEMS[tool.tool].name}로 연다<small>확실하고 더 얻는다</small></button>` : ''}${pairBtn}</div>`;
    }
  }
  // 직업의 물건 (jobs.js): 그냥 걸으면 지나친다
  function drawJob(run, v, pairBtn) {
    const key = [run.hall.i, v.id, v.who.uid, v.odds, v.tool, pairBtn].join();
    if (key === drawn) return;
    drawn = key;
    trap.innerHTML = `<button type="button" class="hit" data-trap="job" aria-label="${v.o.title}: ${v.o.verb}"></button>
      <div class="act job"><b>${v.o.title}<small>${v.o.gain}</small></b><button type="button" class="main" data-trap="job">${v.o.verb} ${v.odds}%<small>${v.who.name} · ${D.HEROES[v.who.key].role}${v.expert ? '' : ' (서툴다)'}</small></button>${v.tool ? `<button type="button" class="tool" data-trap="jobTool">${D.ITEMS[v.tool].name} 쓰기<small>무조건 된다</small></button>` : ''}${pairBtn}</div>`;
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
      YD.sound.play('click'); YD.ui.toast('빛이 닿는 데만 골라 한 걸음씩 밟고 지나갔다.');
    } else {
      const r = t.dataset.trap === 'open' ? Lab.openTrap(run) : Lab.disarm(run);
      if (!r) return;
      if (!r.good) { YD.sound.play('trap'); YD.fx.quake($('stage'), true); }
      YD.ui.toast(`${r.good ? `${r.who ? r.who.name + ': ' : ''}${r.text}` : `해체 실패! ${r.text}`} ${r.notes.join(' · ')}`);
    }
    YD.ui.keep(); YD.ui.refresh();
  });
  // 함정이나 물건이 눈에 들어왔을 때 ui.js가 부른다. 걸음은 멈추지 않는다: 보고 손을 떼는 것은 사람의 몫이다
  function spotted(run) { YD.sound.play(Lab.atTrap(run) ? 'mark' : 'click'); }
  function frame(run) {
    if (held && held.on && !ready()) drop(); // 방에 닿았거나 무슨 일이 생겼다
    drawTrap(run);
    const show = !!ready() && (!!push || !learned);
    if (hint.hidden === show) hint.hidden = !show;
    if (show && hint.dataset.way !== String(push)) hint.dataset.way = push;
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
