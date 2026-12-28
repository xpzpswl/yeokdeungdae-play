// 곁가지 이야기의 화면: 건물 안의 말 걸기 단추, 마을 간판의 표시, 「지난 이야기」의 목록. 대화 창은 chapter-ui.js를 함께 쓴다. 규칙은 side.js. (모양은 style-side.css)
(function (root) {
  const YD = root.YD, S = YD.side, { josa } = YD.util, camp = () => YD.townUI.campaign;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nameOf = (e) => (e.cast.me ? e.cast.me.name : YD.chapterUI.NPC[S.whoOf(e.k)][0]);
  // 건물 안: 말을 걸 사람이 있을 때만 단추가 나온다
  function call(c, at) { const e = S.next(c, at); return e ? `<button type="button" class="sd-call" data-side="talk" data-v="${at}">${esc(josa(nameOf(e), '과', '와'))} 이야기하기</button>` : ''; }
  // 마을 간판과 바로가기의 작은 표시
  const mark = (c, id) => (S.next(c, id) ? '<i class="sd-mark" role="img" aria-label="새 이야기가 있다" title="새 이야기가 있다">…</i>' : '');
  function kept(c) {
    const l = S.order.map((k) => S.seen(c, k)).filter(Boolean); if (!l.length) return '';
    return `<h4>곁가지 이야기 <small>${l.length} / ${S.order.length}</small></h4>${l.map((e) => `<button type="button" data-side="again" data-v="${e.k}"><b>${esc(S.nameOf(e.k))}</b><small>${esc(e.cast.me ? `${YD.data.HEROES[e.k].role} ${e.cast.me.name}` : nameOf(e))}: ${esc(S.lines(c, e).find((x) => x.who === (e.cast.me ? 'me' : S.whoOf(e.k))).text)}</small></button>`).join('')}`;
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-side]'), c = t && camp(); if (!c || YD.chapterUI.on) return;
    const e = t.dataset.side === 'again' ? S.seen(c, t.dataset.v) : S.next(c, t.dataset.v);
    if (e) { YD.sound.play('click'); YD.chapterUI.open(e, t.dataset.side === 'again', null, S); }
  });
  YD.sideUI = { call, mark, kept };
})(window);
