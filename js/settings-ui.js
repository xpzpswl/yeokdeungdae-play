// 설정 창(그래픽·사운드·게임플레이)과 「예 / 아니오」 물음. 타이틀, 마을, 던전, 전투가 모두 이 창을 쓴다
(function (root) {
  const YD = (root.YD = root.YD || {}), KEEP = 'heirloom.view', A = () => YD.audio;
  const opt = { shake: true, dust: true, pad: false, endask: true };
  try { const o = JSON.parse(localStorage.getItem(KEEP)); for (const k in opt) if (o && typeof o[k] === 'boolean') opt[k] = o[k]; } catch (e) { /* 처음 값 */ }
  const apply = () => { const f = document.getElementById('fight'); if (f) f.dataset.dust = opt.dust ? 'on' : 'off'; };
  // 컴퓨터에서는 전체 화면만 켜고 끈다. 휴대폰은 가로 고정까지 한다(phone.js)
  const full = () => (YD.phone.full ? YD.phone.full() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()), canFull = !!document.documentElement.requestFullscreen;
  let box = null, tab = 'sound', done = null;
  const TABS = { view: '그래픽', sound: '사운드', play: '게임플레이' };
  const btn = (act, v, label, cls) => `<button type="button" class="${cls || ''}" data-s="${act}" data-v="${v}">${label}</button>`;
  const row = (name, body, cls) => `<div class="st-row ${cls || ''}"><b>${name}</b>${body}</div>`;
  const two = (act, now, l) => `<span class="st-two">${l.map(([v, t]) => `<button type="button" class="${v === now ? 'on' : ''}" aria-pressed="${v === now}" data-s="${act}" data-v="${v}">${t}</button>`).join('')}</span>`;
  const bar = (k, name) => { const m = A().muted(k), n = Math.round(A().opt[k] * 10); return row(name, `<label class="st-bar" style="--p:${n / 100}"><i><u></u></i><input type="range" min="0" max="100" step="5" value="${n}" data-k="${k}" aria-label="${name}"></label><em>${n}</em>${btn('mute', k, '음소거', m ? 'on' : '')}`, m ? 'off' : ''); };
  const PAGE = {
    view: () => (canFull ? row('전체 화면', two('full', document.fullscreenElement ? 1 : 0, [[1, '켜기'], [0, '끄기']])) : '') + row('화면 흔들림', two('shake', +opt.shake, [[1, '켜기'], [0, '끄기']])) + row('배경 먼지', two('dust', +opt.dust, [[1, '켜기'], [0, '끄기']])),
    sound: () => bar('all', '전체') + bar('music', '배경음') + bar('sfx', '효과음'),
    play: () => row('전투 속도', two('speed', YD.ui.speed, [[1, '1배'], [2, '2배']])) + row('이동 조작', two('pad', +opt.pad, [[0, '누르기'], [1, '조이패드']])) + row('턴 종료 확인', two('endask', +opt.endask, [[1, '켜기'], [0, '끄기']])) + (document.querySelector('.titlepage') ? row('프롤로그', btn('intro', '', '다시 보기')) + (YD.tutor.seen() ? row('튜토리얼', btn('tutor', '', '다음 새 게임에서 보기')) : '') : '') + row('조작과 규칙', btn('help', '', '보기')),
  };
  const DO = {
    tab(v) { tab = v; }, close,
    full(v) { if (!!document.fullscreenElement !== !!+v) full().then(() => setTimeout(draw, 120), () => {}); },
    shake(v) { keep('shake', v); }, dust(v) { keep('dust', v); }, pad(v) { keep('pad', v); YD.pad.drop(); }, endask(v) { keep('endask', v); },
    mute(k) { A().set(k === 'all' ? 'on' : 'no_' + k, k === 'all' ? !A().opt.on : !A().opt['no_' + k]); },
    speed(v) { if (YD.ui.speed !== +v) document.getElementById('speedBtn').click(); },
    intro() { close(); YD.intro.play(YD.titleUI.show); }, help() { close(); YD.ui.help(); },
    tutor() { YD.tutor.mark(false); close(); YD.ui.toast('다음에 새 게임을 시작하면 튜토리얼이 다시 나온다'); },
    yes() { end(true); }, no() { end(false); },
  };
  function keep(k, v) { opt[k] = !!+v; try { localStorage.setItem(KEEP, JSON.stringify(opt)); } catch (e) { /* 이번만 쓴다 */ } apply(); }
  function make() {
    if (box) return; box = document.createElement('div'); box.id = 'setBox'; box.hidden = true; document.body.append(box);
    box.addEventListener('click', (e) => { e.stopPropagation(); const t = e.target.closest('[data-s]'); if (!t) { if (e.target === box) done ? end(false) : close(); return; } const { s, v } = t.dataset; YD.sound.play('click'); DO[s](v); if (!box.hidden && !done) { draw(); const f = box.querySelector(`[data-s="${s}"][data-v="${v}"]`); if (f) f.focus({ preventScroll: true }); } });
    box.addEventListener('input', (e) => { const k = e.target.dataset.k, n = +e.target.value; if (!k) return; A().set(k, n / 10); if (n && A().muted(k)) DO.mute(k); const r = e.target.closest('.st-row'); r.classList.remove('off'); r.querySelector('.st-bar').style.setProperty('--p', n / 100); r.querySelector('em').textContent = n; r.querySelector('button').classList.toggle('on', A().muted(k)); });
    box.addEventListener('change', (e) => { if (e.target.dataset.k) YD.sound.play('click'); });
    // 창이 떠 있는 동안 뒤의 화면은 자판을 듣지 않는다
    addEventListener('keydown', (e) => { if (box.hidden) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); done ? end(false) : close(); } if (e.key === 'Tab') { const l = [...box.querySelectorAll('button:not([disabled]), input')], i = l.indexOf(document.activeElement); if (l.length) { e.preventDefault(); l[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + l.length) % l.length].focus(); } } }, true);
  }
  function draw() {
    if (!box || box.hidden || done) return;
    const page = PAGE[tab](), n = page.split('class="st-row').length - 1; // 줄이 많으면 낮은 화면에서도 넘치지 않게 줄 높이를 나눈다
    box.innerHTML = `<div class="st-in" role="dialog" aria-modal="true" aria-label="설정"><header><h2>설정</h2><button type="button" class="st-x" data-s="close" data-v="" aria-label="닫기"></button></header><nav>${Object.keys(TABS).map((k) => `<button type="button" class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}" data-s="tab" data-v="${k}">${TABS[k]}</button>`).join('')}</nav><section style="--n:${n}">${page}</section></div>`;
  }
  function open(t) { make(); if (done) return; if (TABS[t]) tab = t; box.hidden = false; draw(); }
  function close() { if (box) { box.hidden = true; box.innerHTML = ''; } }
  function end(v) { const f = done; done = null; close(); if (f) f(v); }
  // 예 / 아니오. 바깥을 누르거나 Esc는 아니오
  function ask(title, text) { make(); return new Promise((ok) => { done = ok; box.hidden = false; box.innerHTML = `<div class="st-in st-ask" role="alertdialog" aria-modal="true"><h2>${title}</h2><p>${text || ''}</p><div>${btn('yes', '', '예', 'main')}${btn('no', '', '아니오')}</div></div>`; box.querySelector('[data-s="no"]').focus({ preventScroll: true }); }); }
  YD.settings = { open, close, ask, opt, apply, get on() { return !!box && !box.hidden; } };
})(window);
