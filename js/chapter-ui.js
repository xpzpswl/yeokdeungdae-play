// 1부 이야기의 화면: 귀환 보고를 닫고 마을에 서면 대화가 나오고, 본부의 「지난 이야기」에서 다시 읽는다. 규칙은 chapter.js. (모양은 style-chapter.css)
(function (root) {
  const YD = root.YD, H = YD.chapter, camp = () => YD.townUI.campaign, $ = (q) => document.querySelector(q);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NPC = { dock: ['부두 중개인', 'npc_dock'], shop: ['잡화점 주인', 'npc_shop'], smith: ['대장장이', 'npc_smith'], old: ['노인', '', '이름 새기는 집'],
    sky: ['깨어난 천족 병사', ''], dem: ['깨어난 악마족 병사', ''], ark: ['아르키엘', ''], bar: ['바르곤', ''] }; // 이들도 이름만 보인다 // 노인은 아직 얼굴 그림이 없다
  let box = null, now = null, list = [], page = 0, again = false, calm = 0, hush = 0, after = null, B = H; // after: 던전 안에서 연 이야기가 끝나면 할 일. B: 지금 펼친 책 (곁가지 이야기 side.js도 이 창을 쓴다)
  // [이름, 그림, 꼬리표]
  function face(who) {
    if (!who) return ['', '', '']; // 지문
    if (NPC[who]) return [NPC[who][0], NPC[who][1] ? `<img src="assets/scene/${NPC[who][1]}.webp" alt="">` : '', NPC[who][2] || ''];
    const p = B.cast(camp(), now)[who], h = p && camp().roster.find((x) => x.uid === p.uid);
    return p ? [p.name, YD.art.portrait(h || p.key), who === 'cap' && (!now.lead || now.capt) ? '단장' : YD.data.HEROES[p.key].role] : ['단장', '', ''];
  }
  function paint() {
    const l = list[page], [name, pic, tag] = face(l.who), last = page === list.length - 1;
    box.innerHTML = `<div class="ch-say ${l.who || 'told'}" role="dialog" aria-modal="true" aria-label="${esc(B.nameOf(now.k))} 이야기" aria-live="polite">${pic ? `<div class="ch-pic">${pic}</div>` : ''}<div class="ch-in"><p class="ch-over">${again ? '지난 이야기 · ' : ''}${esc(B.nameOf(now.k))}</p>${name ? `<b class="ch-who">${esc(name)}${tag ? `<small>${esc(tag)}</small>` : ''}</b>` : ''}${l.act ? `<em class="ch-act">${esc(l.act)}</em>` : ''}<p class="ch-text">${esc(l.text)}</p><div class="ch-foot"><span class="ch-dots" aria-hidden="true">${list.map((x, i) => `<i class="${i <= page ? 'on' : ''}"></i>`).join('')}</span><button type="button" data-ch="skip">${again ? '닫기' : '건너뛰기'}</button><button type="button" class="main" data-ch="next">${last ? '마친다' : '다음 ▶'}</button></div></div></div>`;
    box.querySelector('.main').focus({ preventScroll: true });
  }
  function open(e, re, then, book) {
    now = e; B = book || H; after = then || null; again = !!re; page = 0; list = B.lines(camp(), e);
    box = document.createElement('div'); box.id = 'chapter'; document.body.appendChild(box);
    box.addEventListener('click', (ev) => { ev.stopPropagation(); const b = ev.target.closest('[data-ch]'); YD.sound.play('click'); if (b && b.dataset.ch === 'skip') end(); else next(); });
    paint();
  }
  // 장면이 바뀌면 대화 상자를 잠깐 치운다. 그사이에 누르면 바로 이어진다
  function wake() { clearTimeout(hush); hush = 0; if (box) { box.classList.remove('cut'); paint(); } }
  function next() {
    if (hush) return wake();
    if (page === list.length - 1) return end();
    page++;
    if (list[page].cut) { box.classList.add('cut'); hush = setTimeout(wake, 1100); } else paint();
  }
  function end() {
    const e = now, k = now.k, re = again, then = after;
    clearTimeout(hush); hush = 0;
    box.remove(); box = null; now = null; calm = 0; after = null;
    if (then) then(); else if (!re) { B.done(camp(), k, e); YD.townUI.touch(); }
  }
  // 다른 창이 모두 닫히고 마을이 잠시 보인 뒤에 시작한다. 끝까지 보기 전에 꺼도 남아 있다가 다시 나온다
  const free = () => { const c = camp(); return !!c && !c.tut && document.body.dataset.mode === 'town' && $('#modal').hidden && !!H.next(c); };
  setInterval(() => {
    if (box) { if (document.body.dataset.mode !== (after ? 'run' : 'town') || !$('#modal').hidden) { clearTimeout(hush); hush = 0; box.remove(); box = null; now = null; } return; }
    calm = YD.townUI && free() ? calm + 1 : 0;
    if (calm > 3) open(H.next(camp()));
  }, 130);
  root.addEventListener('keydown', (e) => {
    if (!box) return;
    if (e.key === 'Tab') { e.preventDefault(); const b = [...box.querySelectorAll('button')]; if (!hush) b[(b.indexOf(document.activeElement) + 1) % b.length].focus(); e.stopImmediatePropagation(); return; }
    if (e.key === 'Escape') end(); else if (e.key === 'ArrowRight') next(); else if (e.key === 'Enter' || e.key === ' ') { const b = document.activeElement; if (b && b.dataset && b.dataset.ch === 'skip') end(); else next(); } else { e.stopImmediatePropagation(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  // 본부의 「지난 이야기」
  function room(c) {
    const parts = [{ name: '1부 「뽑는 사람들」', order: H.order }].concat(H.parts(c)), all = parts.flatMap((p) => p.order), n = all.filter((k) => H.seen(c, k)).length;
    const cell = (k) => { const e = H.seen(c, k); if (!e) return '<div class="ch-no"><b>아직 모르는 이야기</b></div>'; const l = H.lines(c, e)[0]; return `<button type="button" data-chapter="${k}"><b>${esc(H.TITLE[k] || H.nameOf(k))}</b><small>${H.TITLE[k] ? `${esc(H.nameOf(k).split(' · ')[0])}: ` : ''}${esc(l.text)}</small></button>`; };
    return `<div class="ch-room"><p class="note">던전에서 돌아와 마을 사람들과 나눈 이야기가 여기에 남는다. <b>${n} / ${all.length}</b></p><div class="ch-list">${parts.reverse().map((p) => (parts.length > 1 ? `<h4>${esc(p.name)}</h4>` : '') + p.order.map(cell).join('')).join('')}${YD.sideUI.kept(c)}${YD.chatUI.kept(c)}</div></div>`;
  }
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-chapter]'); if (!t || box) return; const x = H.seen(camp(), t.dataset.chapter); if (x) { YD.sound.play('click'); open(x, true); } });
  YD.chapterUI = { NPC, room, open, get on() { return !!box; } };
})(window);
