// 이동 중의 소모품: 아래 줄의 「소모품」을 누르면 가진 것이 카드로 펼쳐지고, 고르면 쓸 사람을 누른다.
(function (root) {
  const YD = root.YD, D = YD.data, I = YD.items; let sel = null;
  const list = (run) => I.walkable(run), count = (run) => list(run).reduce((n, k) => n + run.items[k], 0);
  const button = (run) => (run.phase !== 'battle' && list(run).length ? `<button type="button" data-it="open" class="bagbtn" aria-label="주운 소모품 ${count(run)}개">${YD.art.icon(list(run)[0])}<b>${count(run)}</b><small>소모품</small></button>` : '');
  function show() {
    const run = YD.ui.run, l = list(run); if (!l.length) return YD.ui.closeModal(); if (!l.includes(sel)) sel = null;
    const why = sel ? I.walkBlocked(run, sel) : '';
    YD.ui.modal(`<div class="itm-box"><h2>소모품</h2><div class="itm-cards">${l.map((k) => `<button type="button" class="itm-card ${k === sel ? 'on' : ''} ${D.ITEMS[k].use === 'fight' ? 'war' : ''}" data-it="pick" data-v="${k}" aria-pressed="${k === sel}">${YD.art.icon(k)}<b>${D.ITEMS[k].name} <em>×${run.items[k]}</em></b><small>${D.ITEMS[k].desc}</small></button>`).join('')}</div>
      <div class="itm-foot">${!sel ? '' : why ? `<p>${why}</p>` : `<p>누구에게 쓸까요?</p><div class="itm-who">${run.party.slice().reverse().map((h) => `<button type="button" data-it="use" data-v="${h.uid}" ${sel === 'i_whet' && h.whet ? 'disabled' : ''}>${YD.art.head(h)}<b>${h.name}</b></button>`).join('')}</div>`}<button type="button" data-it="close" class="itm-x">닫기</button></div></div>`, 'full items');
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-it]'), run = YD.ui.run; if (!t || !run) return; const d = t.dataset;
    if (d.it === 'use') { const k = sel, r = I.walkUse(run, k, d.v); YD.ui.toast(r.text); if (!r.ok) return YD.sound.play('deny'); YD.sound.play('use/' + k); YD.ui.keep(); sel = null; if (list(run).length) show(); else YD.ui.closeModal(); return YD.ui.refresh(); }
    YD.sound.play('click');
    if (d.it === 'close') { sel = null; return YD.ui.closeModal(); }
    if (d.it === 'open') { YD.ui.halt(); sel = null; }
    if (d.it === 'pick') sel = d.v;
    show();
  });
  YD.itemsUI = { button, show };
})(window);
