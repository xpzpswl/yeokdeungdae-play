// 번외 던전 「유품의 꿈」의 화면: 들어가는 곳(gate-ui.js가 부른다), 길·버프 고르기, 깨어난 뒤의 결과. 규칙은 dream.js (모양은 style-dream.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, P = YD.dream, UI = YD.ui, S = YD.sound, { josa } = YD.util, RUN = () => UI.run, A = 'assets/dream/';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const box = document.createElement('section'); box.id = 'dream'; box.hidden = true; box.setAttribute('aria-label', '유품의 꿈'); box.innerHTML = '<div id="dm"></div>';
  document.body.insertBefore(box, document.getElementById('town')); const st = box.firstChild;
  let key = '', ask = false;
  function fit() { const W = box.clientWidth, H = box.clientHeight; if (!W) return; const k = Math.min(W / 1280, H / 720), X = Math.max(0, (W / k - 1280) / 2); st.style.transform = `translate(${(W - 1280 * k) / 2}px, ${(H - 720 * k) / 2}px) scale(${k})`; st.style.setProperty('--x', X + 'px'); }
  new ResizeObserver(fit).observe(box);

  const fam = (f) => `<img class="fam" src="${A}${f}.webp" alt="">`, mats = (l) => l.map((t) => `<span>${t}</span>`).join('');
  const WAY = { battle: '전투', elite: '강적', rest: '쉼터', forge: '버프 강화', boss: '우두머리', end: '마지막 적' };

  // ---------- 조각 ----------
  const head = (run) => { const o = run.dream, at = o.floor + (o.step === 'path' ? 1 : 0); return `<div class="dm-top"><b>${P.LV[o.lv].name}</b><span class="dm-pips" role="img" aria-label="${P.LAST}층 가운데 ${at}층">${Array.from({ length: P.LAST }, (_, i) => `<i class="${i + 1 < at ? 'done' : i + 1 === at ? 'now' : ''} ${i + 1 === P.MID || i + 1 === P.LAST ? 'big' : ''}">${i + 1}</i>`).join('')}</span></div>
    <button type="button" class="dm-b dm-out" data-dm="quit">${ask ? '정말 깨어나기' : '꿈에서 깨기'}</button>`; };
  function foot(run) {
    const o = run.dream, l = Object.keys(P.FAM).filter((f) => P.count(run, f));
    return `<div class="dm-men">${run.party.map((h) => `<div class="${o.heir && o.heir.uid === h.uid ? 'heir' : ''}" title="${esc(h.name)}">${YD.art.head(h)}<u class="hp" style="--v:${Math.round((h.hp / h.maxHp) * 100)}%"></u><u class="st" style="--v:${Math.min(100, Math.round(h.stress))}%"></u></div>`).join('')}</div>
      <button type="button" class="dm-b dm-own" data-dm="own">${l.length ? l.map((f) => `<span class="${P.set(run, f) ? 'full' : ''}">${fam(f)}<em>${P.count(run, f)}/${P.SET}</em></span>`).join('') : '아직 버프가 없다'}</button>`;
  }
  const card = (act, v, cls, inner) => `<button type="button" class="dm-card ${cls}" data-dm="${act}" data-v="${v}">${inner}</button>`;
  function boon(run, id, lv, act, was) {
    const f = P.LIST[id][0], n = P.count(run, f), next = Math.min(P.SET, n + (act === 'pick' ? 1 : 0)), on = n >= P.SET;
    return card(act, id, lv > 1 ? 'up' : '', `${lv > 1 ? '<i class="tag">강화</i>' : ''}${fam(f)}<b>${P.LIST[id][1]}</b><p>${P.text(id, lv, run)}</p>${was ? `<small class="was">지금: ${P.text(id, 1, run)}</small>` : `<small class="${next >= P.SET ? 'full' : ''}"><em>${P.FAM[f].name} ${on ? `${n + 1}개` : `${next}/${P.SET}`}</em>${on ? '모음 효과 켜짐' : P.FAM[f].set}</small>`}`);
  }
  const VIEW = {
    heir: (run) => ['어느 유품이 꿈을 꿀까?', '고른 장비의 주인은 이번 꿈 내내 강해진다', run.dream.offer.map((x, i) => { const { h, it } = P.itemOf(run, x), n = it.log.who.length; return card('wake', i, 'heir ' + G.RARE[it.r].cls, `${YD.art.icon(G.iconOf(it))}<b>${esc(G.nameOf(it))}</b><p>${esc(h.name)}: ${P.heirText(x)}</p><small><em>세월 ${x.y}</em>${n ? `${n}대 주인 ${esc(it.log.who[n - 1].name)}` : '첫 주인'}</small>`); }).join('') || card('wake', 0, '', `<img class="way" src="${A}p_heir.webp" alt=""><b>빈손의 꿈</b><p>깨어날 장비가 없다</p>`)],
    path: (run) => [run.dream.floor ? '어느 길로 갈까?' : '꿈속의 첫 길', '', run.dream.paths.map((p, i) => {
      const e = p.enc && D.ENCOUNTERS[p.enc], m = P.LV[run.dream.lv].rest || 1;
      const get = p.k === 'rest' ? `<small><em>회복</em>체력 ${Math.round(P.REST.hp * m * 100)}% · 스트레스 −${P.REST.stress} · 등불 +${P.REST.light}</small>` : p.k === 'forge' ? '<small><em>강화</em>가진 버프 하나를 강화한다</small>' : p.k === 'end' ? '<small><em>끝</em>이기면 꿈을 끝낸다</small>' : `<small>${fam(p.fam)}<em>${P.FAM[p.fam].name} 버프</em>${p.k === 'battle' ? '' : '강화된 채로 얻는다'}</small>`;
      return card('go', i, 'way-' + p.k, `<img class="way" src="${A}p_${p.k === 'boss' ? 'elite' : p.k}.webp" alt=""><b>${WAY[p.k]}</b><p>${e ? e.name : p.k === 'rest' ? '모닥불이 타고 있다' : '모루가 아직 뜨겁다'}</p>${get}`);
    }).join('')],
    boon: (run) => ['버프 고르기', run.dream.fell && run.dream.fell.length ? `쓰러진 ${josa(run.dream.fell.join(', '), '이', '가')} 다시 일어났다` : '', run.dream.offer.map((id) => boon(run, id, run.dream.big, 'pick')).join('')],
    forge: (run) => ['어느 버프를 강화할까?', '', run.dream.offer.map((id) => boon(run, id, 2, 'pick', true)).join('')],
  };
  function draw() {
    const run = RUN(), o = run.dream, [t, sub, cards] = VIEW[o.step](run), n = P.turns(run);
    st.innerHTML = `${head(run)}<h2>${t}${sub ? `<small>${sub}</small>` : ''}</h2><div class="dm-cards n${(cards.match(/class="dm-card/g) || []).length}">${cards}</div>${o.step === 'boon' && n ? `<button type="button" class="dm-b dm-turn" data-dm="turn">다른 버프 보기 <em>${n}</em></button>` : ''}${foot(run)}`;
  }
  const keyOf = (run) => { const o = run.dream; return [run.seed, o.step, o.floor, o.offer.map((x) => x.id || x).join(), o.turn, ask, run.phase].join('|'); };
  function hide() { if (box.hidden) return; box.hidden = true; key = ''; ask = false; st.innerHTML = ''; document.body.classList.remove('dreaming'); }
  function sync() {
    const run = RUN(); if (!run || !run.dream) return hide();
    if (run.phase === 'battle') { if (YD.fight.on) return hide(); if (!box.hidden && run.battle && !run.battle.round) return; } // 먹이 덮일 때까지 그대로 둔다
    if (box.hidden) { box.hidden = false; document.body.classList.add('dreaming'); fit(); }
    if (run.phase !== 'dream') { st.innerHTML = ''; key = ''; return; }
    const k = keyOf(run); if (k !== key) { key = k; draw(); }
  }

  // ---------- 가진 버프 ----------
  function list() {
    const run = RUN(), o = run.dream, l = Object.keys(P.FAM).filter((f) => P.count(run, f)), x = o.heir && P.itemOf(run, o.heir);
    UI.over(`<h2>가진 버프</h2><div class="dm-list">${x ? `<section><h3>${YD.art.icon(G.iconOf(x.it))}${esc(G.nameOf(x.it))}</h3><p>${esc(x.h.name)}: ${P.heirText(o.heir)}</p></section>` : ''}${l.map((f) => `<section><h3>${fam(f)}${P.FAM[f].name} ${P.count(run, f)}/${P.SET}</h3>${Object.keys(o.own).filter((id) => P.LIST[id][0] === f).map((id) => `<p><b>${P.LIST[id][1]}${o.own[id] > 1 ? ' <em>강화</em>' : ''}</b> ${P.text(id, o.own[id], run)}</p>`).join('')}<p class="${P.set(run, f) ? 'full' : 'dim'}">모음 효과: ${P.FAM[f].set}</p></section>`).join('') || '<p>아직 버프가 없다.</p>'}</div><div class="row"><button type="button" class="main" data-do="closeHelp">닫기</button></div>`, 'wide');
  }

  // ---------- 깨어난 뒤 ----------
  function end(run) {
    const lines = YD.townUI.settle(run), o = run.dream, win = run.end === 'win', f = o.done || 0; S.play(win ? 'win' : 'lose'); UI.refresh();
    const who = run.party.concat(run.fallen).sort((a, b) => o.order.indexOf(a.uid) - o.order.indexOf(b.uid)), by = run.stats.by || {}, top = who.slice().sort((a, b) => ((by[b.uid] || {}).pt || 0) - ((by[a.uid] || {}).pt || 0))[0], m = P.ready(YD.townUI.campaign), sets = Object.keys(P.FAM).filter((k) => P.set(run, k));
    UI.modal(`<p class="over">${P.LV[o.lv].name}${o.best && f ? ' · 새 기록' : ''}</p><h2>${win ? '꿈을 끝까지 꾸었다' : `${o.floor || 1}층에서 깨어났다`}</h2>
      <div class="dm-end"><div class="dm-star">${YD.forgeUI.stand(top)}<b>MVP ${esc(top.name)}</b></div><div><p class="dm-got">${Object.keys(o.own).map((id) => `<span title="${P.LIST[id][1]}: ${P.text(id, o.own[id], run)}">${fam(P.LIST[id][0])}${P.LIST[id][1]}</span>`).join('') || '버프 없이 깨어났다'}</p>
      ${sets.length ? `<p class="full">모음 효과: ${sets.map((k) => P.FAM[k].name).join(', ')}</p>` : ''}<ul class="notes">${lines.map((l) => `<li>${esc(l.text)}</li>`).join('')}<li>모은 버프 ${Object.keys(m.got).length} / ${P.total}</li><li>용병과 장비는 그대로다</li></ul></div></div>
      <div class="row"><button type="button" class="main" data-do="home">마을로</button></div>`, 'dm-done wide');
  }

  const DO = {
    wake(v) { if (P.wake(RUN(), +v)) { S.play('perk'); done(); } },
    go(v) { const run = RUN(), k = run.dream.paths[v].k; if (!P.go(run, +v)) return; S.play(k === 'rest' ? 'rest' : 'click'); done(); if (run.phase === 'battle') UI.enter(); else if (k === 'rest') UI.toast('모닥불 옆에서 숨을 돌렸다'); },
    pick(v) { if (P.pick(RUN(), v)) { S.play('perk'); done(); } },
    turn() { if (P.redeal(RUN())) { S.play('click'); done(); } },
    own() { S.play('click'); list(); },
    quit() { const run = RUN(); S.play('click'); if (!ask) { ask = true; return sync(); } ask = false; if (P.quit(run)) { UI.keep(); end(run); } },
  };
  const done = () => { UI.keep(); UI.refresh(); sync(); };
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-dm]'); if (!t || !RUN() || !RUN().dream || RUN().phase !== 'dream') return; if (t.dataset.dm !== 'quit' && ask) ask = false; DO[t.dataset.dm](t.dataset.v); });

  // ---------- 마을의 입구 ----------
  let lv = 0;
  function gate(c, sel, bars, K) {
    const m = P.ready(c), l = c.party.map((u) => K.hero(c, u)).filter(Boolean), rest = c.roster.filter((h) => !c.party.includes(h.uid)); if (!lv || lv > m.lv) lv = m.lv;
    const why = P.blocked(c, lv), L = P.LV[lv], swap = sel || l.length < D.TOWN.partySize;
    const face = (h, at) => `<button type="button" class="rd-f ${h === sel ? 'on' : ''} ${h.away ? 'off' : ''}" data-gate="man" data-v="${h.uid}" aria-label="${at ? `${at}번 자리 ` : ''}${esc(h.name)}, ${h.role}"><span>${YD.art.head(h)}${bars(h)}${at ? `<i>${at}</i>` : ''}</span><b>${esc(h.name)}</b></button>`;
    const four = [3, 2, 1, 0].map((k) => (l[k] ? face(l[k], k + 1) : `<div class="rd-f none"><span><i>${k + 1}</i></span><b>빈 자리</b></div>`)).join('');
    const facts = `<div class="dg-lv">${P.LV.slice(1).map((x, i) => `<button type="button" class="${i + 1 === lv ? 'on' : ''} ${i + 1 > m.lv ? 'lock' : ''}" data-gate="dlv" data-v="${i + 1}" aria-pressed="${i + 1 === lv}">${x.name}<small>${m.win[i + 1] ? '✓ 깼다' : i + 1 > m.lv ? '잠김' : m.best[i + 1] ? `${m.best[i + 1]}층까지` : '새 꿈'}</small></button>`).join('')}</div>
      <p class="rd-l">${L.text || `버프를 모으며 ${P.LAST}층까지 내려간다`}</p><p class="rd-l good">져도 용병과 장비를 잃지 않는다</p>`;
    const who = `<div class="rd-who">${sel ? `<p><b>${esc(sel.name)}</b> <small>${sel.role}</small></p>` : '<p><b>함께 갈 사람</b></p>'}<div class="rd-r rd-b">${rest.map((h) => face(h)).join('') || '<p>쉬는 사람이 없다</p>'}</div></div>`;
    return `<div class="rd-im dg-im"></div><div class="rd-sh"></div><div class="rd dg ${swap ? 'rd-sw' : ''}"><p class="rd-k">번외 · 버프 ${Object.keys(m.got).length}/${P.total}</p><h2>유품의 꿈</h2>${swap ? who : facts}<div class="rd-r rd-p">${four}</div>
      ${sel ? `<div class="rd-d"><button type="button" data-t="dress" data-v="${sel.uid}">장비 바꾸기</button><button type="button" data-gate="sel">취소</button></div>` : `<button type="button" class="main rd-go" data-gate="dgo" aria-disabled="${!!why}">꿈꾸기${why ? `<small>${why}</small>` : ''}</button>`}</div>`;
  }
  function level(c, v) { if (+v > P.ready(c).lv) { UI.toast(P.blocked(c, +v)); return; } lv = +v; }
  function begin(c) { const why = P.blocked(c, lv); if (why) { UI.toast(why); return false; } S.play('charge'); UI.startRun(P.start(c, lv)); return true; }
  YD.dreamUI = { sync, end, list, gate, level, begin };
})(window);
