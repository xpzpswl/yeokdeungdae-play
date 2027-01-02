// 장비 도감: 한 번이라도 가졌던 장비와 깨운 모습을 모은다. 못 본 것은 그림자로만 보인다. (모양은 style-stage.css의 책과 style-inner.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp, camp = () => YD.townUI.campaign;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const baseOf = (id) => (G.NAMED[id] ? G.NAMED[id].b : id), slotOf = (id) => G.BASES[baseOf(id)].slot, nameOf = (id) => (G.NAMED[id] || G.BASES[id]).name, picOf = (id) => (G.NAMED[id] ? G.iconOf({ x: id, b: baseOf(id) }) : id);
  const TABS = { w: ['무기', (id) => !G.NAMED[id] && slotOf(id) === 'w'], a: ['방어구', (id) => !G.NAMED[id] && slotOf(id) === 'a'], c: ['장신구', (id) => !G.NAMED[id] && slotOf(id) === 'c'], x: ['네임드', (id) => !!G.NAMED[id]], war: ['전쟁', null], gift: ['보상', null] }, WR = YD.war;
  let tab = 'w', cur = null, era = 0;
  const as = (id, k) => ({ x: G.NAMED[id] ? id : undefined, b: baseOf(id), r: 0, up: 0, aff: [], log: { evo: k, who: [], kills: 0, back: 0 } });
  const seen = (id) => (camp().dex || {})[id], list = (t) => K.DEX.filter(TABS[t][1]), h3 = (t) => `<h3>${t}</h3>`;
  const cell = (id) => { const e = seen(id), n = e ? K.AWAKE.filter((k) => e.evo[k]).length : 0; return `<button type="button" class="sc-pick dx-c ${e ? '' : 'no'} ${id === cur ? 'on' : ''}" data-dex="pick" data-v="${id}" aria-label="${e ? nameOf(id) : '아직 모르는 장비'}" aria-pressed="${id === cur}">${YD.art.icon(picOf(id))}${n ? `<i>◆${n}</i>` : ''}</button>`; };
  // 못 본 장비는 어디로 가면 얻는지만 알려 준다
  function where(id) {
    const n = G.NAMED[id], from = G.BASES[baseOf(id)].from, open = !YD.town.expeditionLocked(camp(), from);
    if (n) return n.r === 4 ? '레이드 보스의 재료로 만든다.' : `${G.RARE[n.r].name} 장비다. 던전에서 줍거나, 같은 종류를 만들 때 가끔 나온다.`;
    return open ? `「${D.EXPEDITIONS[from].name}」의 재료로 만들거나 던전에서 줍는다.` : '아직 가 보지 못한 곳의 재료로 만든다. 던전에서 줍기도 한다.';
  }
  function info(id) {
    const e = seen(id), n = G.NAMED[id], b = G.BASES[baseOf(id)], line = G.ofWho(n ? G.baseOf({ x: id, b: n.b }) : b), pic = `<span class="dx-pic ${e ? '' : 'no'}">${YD.benchUI.pic(Object.assign(as(id, ''), { r: e ? e.r : 1 }))}</span>`, lore = camp().lore;
    if (!e) return `<div class="dx-t">${pic}<div>${h3('? ? ?')}<p>${line}${G.SLOT[b.slot]}</p></div></div><p>${where(id)}</p>`;
    const it = n ? { x: id, b: n.b } : { b: id }, kin = YD.tale.kinOf(it), t = YD.tale.taleOf(it), story = n ? t && t[2] : YD.tale.storyOf(it), woke = K.AWAKE.filter((k) => e.evo[k]);
    return `<div class="dx-t">${pic}<div>${h3(nameOf(id))}<p>${n && n.aka ? `${n.aka}<br>` : ''}${kin === 'none' ? '' : `${kin === 'both' ? '천족 · 악마족' : YD.tale.KIN[kin]} · `}${line}${G.SLOT[b.slot]}</p><p><em class="${G.RARE[e.r].cls}">${G.RARE[e.r].name}</em></p></div></div>
      ${story ? `<p>${story}</p>` : ''}${n ? `<p><b>고유 효과</b> ${n.desc}</p>` : ''}${b.sk.length ? `<div class="dx-sk">${b.sk.map((k) => `<span>${YD.art.icon(k)}${D.SKILLS[k].name}</span>`).join('')}</div>` : ''}
      <div class="dx-ev">${K.AWAKE.map((k) => `<div class="${e.evo[k] ? '' : 'no'}">${YD.benchUI.seal(k)}${e.evo[k] || lore[k] ? G.kindName(as(id, k)) : '?'}</div>`).join('')}</div>${woke.map((k) => { const s = e.evo[k], sk = G.evoSkill(as(id, k)); return `<p><b>${G.kindName(as(id, k))}</b> ${[s[0] ? `「${esc(s[0])}」` : '', s[1] ? esc(s[1]) : '', sk ? `기술 「${D.SKILLS[sk].name}」` : ''].filter(Boolean).join(' · ')}</p>`; }).join('')}`;
  }
  // 전쟁의 조각: 왼쪽에 일곱 시대, 오른쪽에 앞면과 뒷면. 열리지 않은 시대는 찾은 수만 보인다
  function war() {
    const c = camp(), e = WR.ERA[era], s = WR.state(c, era);
    const row = (x, i) => { const t = WR.state(c, i); return `<button type="button" class="sc-pick bk-i ${i === era ? 'on' : ''}" data-dex="era" data-v="${i}" aria-pressed="${i === era}"><b>${i + 1}. ${t.front ? x.name : '? ? ?'}</b><em>${t.n}/${t.of}</em></button>`; };
    const need = `<div class="dx-need">${e.need.map((id) => `<span class="${seen(id) ? '' : 'no'}" title="${seen(id) ? nameOf(id) : '???'}">${YD.art.icon(picOf(id))}</span>`).join('')}</div>`;
    return [WR.ERA.map(row).join(''), s.front ? `${h3(e.name)}<p>${e.front}</p>${s.back === 'open' ? `<p>${e.back}</p>` : `<p class="in-hid">${s.back ? WR.BLUR : '이 시대의 장비를 모두 찾으면 뒷이야기가 나온다'}</p>`}${need}` : `${h3('? ? ?')}<p>이 시대에 이름을 남긴 장비를 아직 찾지 못했다.</p>`];
  }
  const giftText = (g) => (g.silver ? `은화 ${g.silver}` : g.page ? '비전서 한 쪽' : g.r_heart && !camp().known.r_heart ? '전설 장비의 재료' : G.matText(g));
  function gifts() {
    const row = (p) => { const ok = !p.got && p.n >= p.at; return `<div class="dx-gf ${p.got ? 'got' : ''}"><span>${p.kind === 'found' ? `장비 ${p.at}종 발견` : `장비 ${p.at}번 깨우기`}<small>${giftText(p.gift)}</small></span>${p.got ? '<em>받았다</em>' : ok ? `<button type="button" class="sc-btn pri" data-dex="claim" data-v="${p.id}">받기</button>` : `<em>${p.n} / ${p.at}</em>`}</div>`; };
    const l = K.prizes(camp()), of = (k) => l.filter((p) => p.kind === k).map(row).join(''); return [of('found'), of('awake')];
  }
  function draw() {
    const c = camp(), gift = K.prizes(c).filter((p) => !p.got && p.n >= p.at).length, l = TABS[tab][1] ? list(tab) : [], el = document.querySelector('#modal .dx'), was = el && el.dataset.tab === tab ? el.querySelector('.bk-l').scrollTop : 0;
    if (l.length && !l.includes(cur)) cur = l.find(seen) || l[0];
    const [left, right] = tab === 'gift' ? gifts() : tab === 'war' ? war() : [`<p class="dx-n">${TABS[tab][0]} ${l.filter(seen).length} / ${l.length}</p><div class="dx-g">${l.map(cell).join('')}</div>`, info(cur)];
    const html = `<div class="sc tb bk dx" data-tab="${tab}"><div class="sc-bg" style="background-image:url(assets/scene/book.webp)"></div><nav class="bk-t">${Object.keys(TABS).map((k) => `<button type="button" class="sc-pick ${k === tab ? 'on' : ''}" data-dex="tab" data-v="${k}" aria-pressed="${k === tab}">${TABS[k][0]}${k === 'gift' && gift ? ` ${gift}` : ''}</button>`).join('')}</nav><div class="tb-pg bk-l" style="--y0:.075;--y1:.865">${left}</div><div class="tb-pg bk-r0" style="--y0:.075;--y1:.865">${right}</div><button type="button" class="sc-btn sc-x" data-do="closeHelp">닫기</button></div>`;
    if (el) el.outerHTML = html; else YD.ui.over(html, 'full');
    document.querySelector('#modal .dx .bk-l').scrollTop = was;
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
