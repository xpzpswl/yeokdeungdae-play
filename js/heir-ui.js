// 갚지 못한 원수와 전 주인의 기억을 장비 카드에 적는 한 줄. 규칙은 heir.js에 있다. (모양은 style-heir.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, H = YD.heir, M = YD.memory, L = YD.will;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const face = (k) => `<img class="hr-foe" src="assets/foes/${k}_face.webp" alt="" onerror="this.remove()">`;
  const icon = (id) => YD.art.icon(id);

  // 장비 카드의 한 줄과, 골랐을 때 아래에 나오는 한 줄
  const kept = (it) => M.held(it).slice(-1)[0];
  const debt = (it, uid) => H.debts(it, uid).slice(-1)[0];
  const tag = (it, uid) => { const o = it && debt(it, uid); return o ? `<b class="debt">${face(H.foeOf(o.e))}${esc(o.e.name)}의 원수</b>` : kept(it) ? `<b class="debt">${icon('mem_' + kept(it).mem.got)}${esc(kept(it).name)}의 기억</b>` : ''; };
  const want = (c, it, uid) => { const o = it && debt(it, uid); if (!o) { const e = it && kept(it); return e ? `<span class="debt">${esc(e.name)}의 기억: ${M.MEM[e.mem.got].desc}</span>` : ''; } const k = H.foeOf(o.e), at = H.lair(c, o.e); return `<span class="debt">${D.FOES[k].name}에게 피해 +${H.DMG * 100}%${at ? ` · ${D.EXPEDITIONS[at].name}` : ''}</span>`; };
  YD.heirUI = { face, tag, want };
})(window);
