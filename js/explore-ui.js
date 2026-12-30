// 탐험 묶음의 화면: 배낭 창, 도구 줄, 임무 카드, 잡화점. 규칙은 explore.js에 맡긴다.
(function (root) {
  const YD = root.YD, D = YD.data, E = YD.explore, Lab = YD.lab, UI = YD.ui, R = YD.run, T = YD.town;
  const ic = (id) => YD.art.icon(id), $ = (s) => document.querySelector(s);
  let sel = -1; // 배낭에서 고른 칸
  const any = (x) => Lab.on(x, 'pack') || Lab.on(x, 'tools');
  const room = (n, max) => (max >= 99 ? `${n}칸` : `${n}/${max}`);

  // ---------- 던전 ----------
  // 배낭 단추: 이동 중에는 소모품 옆, 전투에서는 우리 차례에 퇴각 옆
  function bagButton(run) {
    if (!any(run)) return '';
    const n = E.packUsed(run), max = E.packSize(run);
    return run.phase === 'battle' ? (Lab.on(run, 'tools') ? '<button type="button" data-x="bag">배낭</button>' : '')
      : `<button type="button" data-x="bag" class="bagbtn ${n >= max ? 'full' : ''}" aria-label="배낭 ${room(n, max)}">${ic('x_bag')}<b>배낭</b><small>${room(n, max)}</small></button>`;
  }
  const descOf = (s, fight) => (s.kind === 'item' ? (fight && D.ITEMS[s.id].fight) || D.ITEMS[s.id].desc : s.kind === 'mat' ? '마을을 증축할 때 쓴다' : s.kind === 'loot' ? `${E.LOOT[s.id].desc}. 마을에 돌아가면 하나에 은화 ${E.LOOT[s.id].price}` : '맡은 임무에 필요해서 버릴 수 없다');
  function showBag() {
    const run = UI.run, all = E.slots(run), max = E.packSize(run), fight = run.phase === 'battle', full = E.over(run) && !fight, s = all[sel];
    const cells = Array.from({ length: Math.max(all.length, max < 99 ? max : 12) }, (_, i) => {
      const o = all[i];
      return o ? `<button type="button" class="${i === sel ? 'sel' : ''} ${i >= max ? 'extra' : ''}" data-x="cell" data-v="${i}" aria-pressed="${i === sel}">${ic(E.iconOf(o))}<em>${o.n}</em><small>${E.nameOf(o)}</small></button>` : '<span></span>';
    }).join('');
    const why = s && s.kind === 'item' ? R.itemBlocked(run, s.id) : '';
    const act = s ? `<div><b>${E.nameOf(s)} ${s.n}</b><p>${descOf(s, fight)}</p>${why && !full ? `<small>${why}</small>` : ''}</div>${s.kind === 'item' && !full ? `<button type="button" data-x="use" ${why ? 'disabled' : ''}>쓴다</button>` : ''}${fight || s.kind === 'shard' || s.kind === 'ember' ? '' : `<button type="button" class="toss" data-x="drop">${s.n}개 버린다</button>`}`
      : `<p>${full ? '한번 버리면 되찾을 수 없다. 버릴 칸을 고르자.' : fight ? '한 차례에 하나씩 쓸 수 있다. 써도 차례는 넘어가지 않는다.' : '칸을 누르면 쓰거나 버릴 수 있다. 한 칸에 소모품은 3개, 자재는 6개, 귀중품은 2개까지 들어간다.'}</p>`;
    UI.modal(`<h2>${full ? '무엇을 버릴까' : '배낭'} <small class="${full ? 'badtext' : ''}">${room(all.length, max)}</small></h2><div class="bag">${cells}</div><div class="bagact">${act}</div>
      <div class="row"><button type="button" class="main" data-x="shut" ${full ? 'disabled' : ''}>${full ? `${all.length - max}칸 넘쳤다` : '닫기'}</button></div>`, 'wide bagbox');
  }
  // 넘쳤으면 창을 열고 true
  function guard() {
    if (!UI.run || !E.over(UI.run)) return false;
    sel = -1;
    showBag();
    return true;
  }
  // 새로 알게 된 것을 한 번만 알린다
  function news(run) {
    if (!run.x || !run.x.news) return;
    UI.toast(run.x.news);
    if (run.x.cue) YD.sound.play(run.x.cue);
    run.x.news = run.x.cue = null;
  }
  // 사건 창의 선택지 아래: 가진 도구
  function toolRow(run) {
    const p = E.target(run), kit = E.kit(run);
    if (!p) return '';
    const t = E.TOOLS[p], know = kit.some((k) => k.note === 'ok') || ((run.x && run.x.know) || {})[p]?.ok;
    return `<div class="kit"><p><b>${t.name}</b>에 도구 쓰기 <small>${know ? `${D.ITEMS[t.tool].name}: ${t.gain}` : '맞으면 탈 없이 더 얻고, 틀리면 도구만 날린다'}</small></p><div>${kit.map((k) => `<button type="button" class="${k.note}" data-x="tool" data-v="${k.id}" title="${D.ITEMS[k.id].name}${{ ok: ': 듣는다', no: ': 듣지 않는다' }[k.note] || ''}">${ic(k.id)}<b>${D.ITEMS[k.id].name}</b><em>${k.n}</em></button>`).join('') || '<small>가진 도구가 없다</small>'}</div></div>`;
  }

  // ---------- 마을 ----------
  const pay = (c, exp, m, depth) => Math.round(D.EXPEDITIONS[exp].bonus * (depth === undefined ? 1 : Lab.DEPTHS[depth].pay) * E.MISSIONS[m].rate * (Lab.lv(c, 'gate') >= 3 ? 1.25 : 1));
  // 등대 입구: 고른 탐험지에 걸린 임무
  function missions(c, exp, cur, depth) {
    if (!Lab.on(c, 'mission') || E.fixedPlace(exp)) return '';
    return `<div class="missions">${E.missions(c, exp).map((m) => `<button type="button" class="${m === cur ? 'sel' : ''}" data-t="mis" data-v="${m}" aria-pressed="${m === cur}">${ic(E.MISSIONS[m].icon)}<b>${E.MISSIONS[m].name}</b><small>은화 ${pay(c, exp, m, depth)}${E.MISSIONS[m].extra ? ` · ${E.MISSIONS[m].extra}` : ''}</small></button>`).join('')}${c.cleared[exp] ? '' : '<p>돌파하면 다른 임무도 걸린다</p>'}</div>`;
  }
  const goal = (exp, m) => E.MISSIONS[m].goal || D.EXPEDITIONS[exp].goal;
  const townBag = (c) => (Lab.on(c, 'pack') ? `배낭 ${E.townSlots(c).length}/${E.townSize(c)}` : any(c) ? '짐 살펴보기' : '');
  const bagLine = (c) => (any(c) ? `<button type="button" class="bagline" data-t="bag">${ic('x_bag')}${townBag(c)}</button>` : '');
  function showStash(c) {
    const size = E.townSize(c), used = E.townSlots(c).length;
    const col = (items, back) => E.wares(c).filter((k) => items[k] > 0).map((k) => `<button type="button" data-t="stash" data-v="${k}" ${back ? 'data-a="back"' : ''}>${ic(k)}<span>${D.ITEMS[k].name}</span><em>${items[k]}</em></button>`).join('') || '<p>비어 있다</p>';
    UI.modal(`<h2>떠날 짐 <small>${size < 99 ? `배낭 ${used}/${size}칸` : ''}</small></h2><p>누르면 하나씩 옮긴다. 한 칸에 3개까지 들어간다. 빈칸이 많을수록 많이 가져온다.</p>
      <div class="stash"><div><h3>들고 간다</h3>${col(c.items)}</div><div><h3>마을에 둔다</h3>${col(c.xStash, true)}</div></div><div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button></div>`, 'wide');
  }
  function shop(c, deal) {
    const list = E.wares(c);
    if (list.length > 3) return `<div class="wares many">${list.map((id) => `<div class="ware" title="${D.ITEMS[id].name}: ${D.ITEMS[id].desc}${D.ITEMS[id].fight ? `. 전투에서는 ${D.ITEMS[id].fight}` : ''}">${ic(id)}<div><h3>${D.ITEMS[id].name} <small>${c.items[id]} / ${T.itemMax(c, id)}</small></h3><p>${D.ITEMS[id].desc}</p></div>${deal('item', id, '산다')}</div>`).join('')}</div>`;
    return `<div class="wares">${list.map((id) => `<div class="ware">${ic(id)}<div><h3>${D.ITEMS[id].name}</h3><p>${D.ITEMS[id].desc}</p><p>가진 수 <b>${c.items[id]}</b> / ${T.itemMax(c, id)}</p></div>${deal('item', id, '산다')}</div>`).join('')}</div>`;
  }
  // 도감: 물건과 도구
  function dex(c) {
    if (!Lab.on(c, 'tools')) return '';
    const keys = Object.keys(E.TOOLS), ok = keys.filter((p) => (c.xKnow[p] || {}).ok);
    return `<h2 class="second">물건과 도구 <small>${ok.length} / ${keys.length}</small></h2><div class="dex props">${keys.map((p) => { const k = c.xKnow[p] || {}, t = E.TOOLS[p]; return `<div class="${k.ok ? '' : 'none'}"><img src="assets/scene/prop_${p}.webp" alt=""><span><b>${t.name} ${k.ok ? ic(k.ok) + D.ITEMS[k.ok].name : '?'}</b><small>${k.ok ? t.gain : k.no && k.no.length ? `듣지 않은 것: ${k.no.map((x) => D.ITEMS[x].name).join(', ')}` : '아직 안 써 봤다'}</small></span></div>`; }).join('')}</div>`;
  }

  // ---------- 입력 ----------
  const ACT = {
    bag() { sel = -1; showBag(); },
    cell(v) { sel = sel === +v ? -1 : +v; showBag(); },
    drop() {
      const s = E.drop(UI.run, sel);
      if (!s) return;
      sel = -1; UI.keep(); UI.refresh(); showBag();
      UI.toast(`${E.nameOf(s)} ${s.n}개를 두고 간다`);
    },
    use() {
      const s = E.slots(UI.run)[sel];
      if (!s) return;
      const r = R.useItem(UI.run, s.id, UI.shown);
      UI.toast(r.text);
      if (!r.ok) return;
      YD.sound.play('use/' + s.id); UI.keep(); UI.refresh();
      if (UI.run.phase === 'battle') UI.closeModal(); else { sel = -1; showBag(); }
    },
    shut() { UI.closeModal(); UI.moveOn(); },
    tool(v) {
      const r = E.useTool(UI.run, v);
      if (!r.ok) return;
      YD.sound.play(r.hit ? 'use/' + v : 'miss');
      if (r.text) UI.toast(r.text);
      UI.keep(); UI.refresh(); UI.showEvent();
    },
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-x]');
    if (!t || t.disabled || !UI.run) return;
    if (t.dataset.x !== 'tool' && t.dataset.x !== 'use') YD.sound.play(['bag', 'drop'].includes(t.dataset.x) ? 'pack' : 'click');
    ACT[t.dataset.x](t.dataset.v);
  });

  YD.exploreUI = { bagButton, guard, news, toolRow, missions, goal, pay, townBag, bagLine, showStash, shop, dex };
})(window);
