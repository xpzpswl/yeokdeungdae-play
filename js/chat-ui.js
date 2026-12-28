// 마을 잡담의 화면: 귀환 보고를 닫으면 작은 창에 한꺼번에 보이고, 아무 데나 한 번 누르면 닫힌다. 규칙은 chat.js. (모양은 style-chat.css)
(function (root) {
  const YD = root.YD, CT = YD.chat, camp = () => YD.townUI.campaign;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let box = null, calm = 0;
  function row(l, e) {
    if (l.who === 'note') return `<p class="ct-note">${esc(l.text)}</p>`;
    if (!l.who) return `<p class="ct-told">${esc(l.text)}</p>`;
    const npc = YD.chapterUI.NPC[l.who], p = e.cast[l.who], h = p && camp().roster.find((x) => x.uid === p.uid);
    const pic = npc ? (npc[1] ? `<img src="assets/scene/${npc[1]}.webp" alt="">` : '') : p ? YD.art.head(h || p) : '';
    return `<p class="ct-row ${l.who}"><span class="ct-pic">${pic}</span><b>${esc(npc ? npc[0] : p ? p.name : l.who === 'all' ? '모두' : '단장')}</b><span class="ct-text ${l.act ? 'act' : ''}">${esc(l.text)}</span></p>`;
  }
  function open(e, re) {
    const kind = CT.KEEP[CT.kindOf(e.id)], title = CT.of(e.id).title;
    box = document.createElement('div'); box.id = 'chat';
    box.innerHTML = `<div class="ct" role="dialog" aria-label="마을 잡담">${kind ? `<h3>${title ? `${esc(title)}<small>${kind}</small>` : kind}</h3>` : ''}${CT.lines(e).map((l) => row(l, e)).join('')}<button type="button">닫기</button></div>`;
    document.body.appendChild(box); box.querySelector('button').focus({ preventScroll: true });
    box.addEventListener('click', (ev) => { ev.stopPropagation(); YD.sound.play('click'); shut(); });
    if (!re) { CT.done(camp()); YD.townUI.touch(); }
  }
  function shut() { if (box) box.remove(); box = null; calm = 0; }
  const inTown = () => document.body.dataset.mode === 'town' && document.querySelector('#modal').hidden && !YD.chapterUI.on;
  setInterval(() => {
    if (box) { if (!inTown()) shut(); return; }
    const c = YD.townUI && inTown() ? camp() : null;
    calm = c && !c.tut && CT.next(c) && !YD.guild.vacant(c) ? calm + 1 : 0;
    if (calm > 3) open(CT.next(c));
  }, 130);
  root.addEventListener('keydown', (e) => { if (!box) return; if (['Escape', 'Enter', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); shut(); } e.stopImmediatePropagation(); }, true);
  // 기다리는 큰 이야기가 있다는 표시
  function wait(c) {
    const w = YD.chapter.waiting(c); if (!w || c.tut) return '';
    const n = YD.chapterUI.NPC[w][0];
    return `<p class="h-wait">${YD.util.josa(n, '이', '가')} 할 말이 있는 것 같다.</p>`;
  }
  // 「지난 이야기」 아래쪽: 옛날이야기와 두 종족의 기록
  function kept(c) {
    return Object.keys(CT.KEEP).map((k) => { const l = CT.kept(c, k); return l.length ? `<h4>${CT.KEEP[k]} <small>${l.length} / ${CT.CHAT[k].length}</small></h4>${l.map((e) => { const x = CT.of(e.id); return `<button type="button" class="ct-card" data-chat="${e.id}">${x.title ? `<b>${esc(x.title)}</b>` : ''}<small>${esc(x.l[0][1])}</small></button>`; }).join('')}` : ''; }).join('');
  }
  document.addEventListener('click', (ev) => { const t = ev.target.closest('[data-chat]'); if (!t || box) return; const e = CT.ready(camp()).log.find((x) => x.id === t.dataset.chat); if (e) { YD.sound.play('click'); open(e, true); } });
  YD.chatUI = { open, wait, kept, get on() { return !!box; } };
})(window);
