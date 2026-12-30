// 장비 도감: 한 번이라도 가졌던 장비와 깨운 모습을 모은다. 못 본 것은 그림자로만 보인다. (모양은 style-dex.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp, camp = () => YD.townUI.campaign;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slotOf = (id) => G.BASES[G.NAMED[id] ? G.NAMED[id].b : id].slot, nameOf = (id) => (G.NAMED[id] || G.BASES[id]).name, picOf = (id) => (G.NAMED[id] ? G.iconOf({ x: id, b: G.NAMED[id].b }) : id);
  const TABS = { w: ['무기', (id) => !G.NAMED[id] && slotOf(id) === 'w'], a: ['방어구', (id) => !G.NAMED[id] && slotOf(id) === 'a'], c: ['장신구', (id) => !G.NAMED[id] && slotOf(id) === 'c'], x: ['네임드·전설', (id) => !!G.NAMED[id]], war: ['전쟁의 조각', null], gift: ['보상', null] };
  let tab = 'w', cur = null, era = 0;
  const as = (id, k) => ({ b: G.NAMED[id] ? G.NAMED[id].b : id, r: 0, up: 0, aff: [], log: { evo: k, who: [], kills: 0, back: 0 } });
  const seen = (id) => (camp().dex || {})[id], list = (t) => K.DEX.filter(TABS[t][1]);
  const stamps = (e) => `<span class="dx-st">${K.AWAKE.map((k) => `<i class="evo-${k} ${e && e.evo[k] ? 'on' : ''}"></i>`).join('')}</span>`;
  const cell = (id) => { const e = seen(id); return `<button type="button" class="dx-cell ${e ? G.RARE[e.r].cls : 'dim'} ${id === cur ? 'sel' : ''}" data-dex="pick" data-v="${id}" aria-label="${e ? nameOf(id) : '아직 모르는 장비'}"><span class="g-i ${e ? G.RARE[e.r].cls : ''}">${YD.art.icon(picOf(id))}</span><b>${e ? nameOf(id) : '???'}</b>${stamps(e)}</button>`; };
  // 못 본 장비는 어디로 가면 얻는지만 알려 준다
  function where(id) {
    const n = G.NAMED[id], from = G.BASES[n ? n.b : id].from, open = !YD.town.expeditionLocked(camp(), from);
    if (n) return n.r === 4 ? '레이드 보스의 재료로 만드는 전설 장비다.' : `${G.RARE[n.r].name} 등급의 이름 있는 장비다. 던전에서 줍거나, 대장간에서 같은 종류를 만들 때 가끔 나온다.`;
    return open ? `「${D.EXPEDITIONS[from].name}」의 재료로 대장간에서 만들거나 던전에서 줍는다.` : '아직 가 보지 못한 곳의 재료로 만든다. 던전에서 줍기도 한다.';
  }
  function info(id) {
    const e = seen(id), n = G.NAMED[id], o = G.BASES[n ? n.b : id], lore = camp().lore, line = G.ofWho(n ? G.baseOf({ x: id, b: n.b }) : o);
    if (!e) return `<div class="dx-in"><h3 class="dim"><span class="g-i">${YD.art.icon(picOf(id))}</span><span>? ? ?<small>${line}${G.SLOT[o.slot]}</small></span></h3><p>${where(id)}</p></div>`;
    const skills = o.sk.map((k) => D.SKILLS[k].name).join(', ');
    return `<div class="dx-in"><h3 class="${G.RARE[e.r].cls}"><span class="g-i ${G.RARE[e.r].cls}">${YD.art.icon(picOf(id))}</span><span>${nameOf(id)}<small>${n ? `${n.aka} · ` : ''}${YD.gearUI.kin(n ? { x: id } : { b: id })}${line}${G.SLOT[o.slot]} · 가장 좋은 것: ${G.RARE[e.r].name}</small></span></h3>${n ? `<p class="g-own"><b>고유 효과</b> ${n.desc}</p>${YD.gearUI.tale({ x: id })}` : YD.gearUI.tale({ b: id })}${skills ? `<p>기술: <b>${skills}</b></p>` : ''}
      <ul class="dx-evo">${K.AWAKE.map((k) => { const s = e.evo[k], it = as(id, k), sk = G.evoSkill(it); return s ? `<li class="on evo-${k}"><b>${G.kindName(it)}</b><span>${s[0] ? `「${esc(s[0])}」` : nameOf(id)}${s[1] ? ` · ${esc(s[1])}의 손에서 깨어났다` : ''}${sk ? `<small>전용 기술 「${D.SKILLS[sk].name}」</small>` : ''}</span></li>` : `<li class="evo-${k}"><b>${lore[k] ? G.kindName(it) : '?'}</b><span>${lore[k] ? '아직 깨우지 못했다' : '아직 모르는 모습'}</span></li>`; }).join('')}</ul></div>`;
  }
  // 전쟁의 조각: 왼쪽에 일곱 시대, 오른쪽에 앞면과 뒷면. 열리지 않은 시대는 찾은 수만 보인다
  const WR = YD.war;
  function war() {
    const c = camp(), e = WR.ERA[era], s = WR.state(c, era);
    const row = (x, i) => { const t = WR.state(c, i); return `<button type="button" class="wr-row ${t.front ? '' : 'dim'} ${i === era ? 'sel' : ''}" data-dex="era" data-v="${i}" aria-pressed="${i === era}"><i>${i + 1}</i><span><b>${t.front ? x.name : '? ? ?'}</b>${t.front ? `<small>전쟁 ${x.years}</small>` : ''}</span><em>${t.n} / ${t.of}</em></button>`; };
    const gear = (id) => (seen(id) ? `<span class="wr-g ${G.RARE[G.NAMED[id].r].cls}"><span class="g-i ${G.RARE[G.NAMED[id].r].cls}">${YD.art.icon(picOf(id))}</span>${nameOf(id)}</span>` : '<span class="wr-g no">???</span>');
    const page = s.front ? `<h3><span>${e.name}<small>전쟁 ${e.years}</small></span></h3><p class="wr-front">${e.front}</p><h4>감춰진 이야기</h4>${s.back === 'open' ? `<p class="wr-back">${e.back}</p>` : `<p class="wr-no">${s.back ? WR.BLUR : `이 시대의 장비를 모두 찾으면 읽을 수 있다. ${s.n} / ${s.of}`}</p>`}<div class="wr-need">${e.need.map(gear).join('')}</div>`
      : `<h3 class="dim"><span>? ? ?</span></h3><p class="wr-no">이 시대에 이름을 남긴 장비를 아직 찾지 못했다. ${s.n} / ${s.of}</p>`;
    return `<div class="dx-body wr"><div class="wr-list">${WR.ERA.map(row).join('')}</div><div class="dx-in">${page}</div></div>`;
  }
  const giftText = (g) => (g.silver ? `은화 ${g.silver}` : g.page ? '비전서 한 쪽' : G.matText(g));
  function gifts() {
    const row = (p) => { const ok = !p.got && p.n >= p.at; return `<div class="dx-gift ${p.got ? 'got' : ok ? 'ok' : ''}"><span><b>${p.kind === 'found' ? `장비 ${p.at}종 발견` : `장비 ${p.at}번 깨우기`}</b><small>${giftText(p.gift)}</small></span>${p.got ? '<em>받았다</em>' : ok ? `<button type="button" class="main" data-dex="claim" data-v="${p.id}">받기</button>` : `<em>${p.n} / ${p.at}</em>`}</div>`; };
    const l = K.prizes(camp()); return `<div class="dx-gifts"><div>${l.filter((p) => p.kind === 'found').map(row).join('')}</div><div>${l.filter((p) => p.kind === 'awake').map(row).join('')}<p class="note">같은 장비라도 요검, 마검, 성검, 신검으로 깨울 때마다 따로 센다. 장비를 잃어도 도감에는 남는다.</p></div></div>`;
  }
  function draw() {
    const c = camp(), t = K.tally(c), gift = K.prizes(c).filter((p) => !p.got && p.n >= p.at).length, l = !TABS[tab][1] ? [] : list(tab), was = document.querySelector('.dx-grid'), top = was && was.dataset.tab === tab ? was.scrollTop : 0;
    if (TABS[tab][1] && !l.includes(cur)) cur = l.find(seen) || l[0];
    YD.ui.over(`<div class="gw dx"><header><h2>장비 도감</h2><p>발견 <b>${t.found} / ${t.total}</b> · 깨운 모습 <b>${t.awake}</b></p></header>
      <nav class="gw-tabs">${Object.keys(TABS).map((k) => `<button type="button" class="${k === tab ? 'sel' : ''}" data-dex="tab" data-v="${k}" aria-pressed="${k === tab}">${TABS[k][0]}${k === 'gift' ? (gift ? ` ${gift}` : '') : k === 'war' ? ` <small>${WR.opened(c)}/${WR.ERA.length}</small>` : ` <small>${list(k).filter(seen).length}/${list(k).length}</small>`}</button>`).join('')}<button type="button" class="main" data-do="closeHelp">닫기</button></nav>
      ${tab === 'gift' ? gifts() : tab === 'war' ? war() : `<div class="dx-body"><div class="dx-grid" data-tab="${tab}">${l.map(cell).join('')}</div>${info(cur)}</div>`}</div>`, 'wide gwbox');
    const g = document.querySelector('.dx-grid'); if (g) g.scrollTop = top;
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-dex]');
    if (!t || !camp()) return;
    const d = t.dataset;
    if (d.dex === 'claim') { const r = K.claim(camp(), d.v); YD.ui.toast(r.text); if (r.ok) { YD.sound.play('reward'); YD.townUI.touch(); } } else YD.sound.play('click');
    if (d.dex === 'tab') tab = d.v;
    if (d.dex === 'pick') cur = d.v;
    if (d.dex === 'era') era = +d.v;
    draw();
  });
  YD.dexUI = { open(t) { tab = t || tab; draw(); } };
})(window);
