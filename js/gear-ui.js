// 장비 창: 능력, 진화(접두사와 칭호), 이력. 그리고 새 장비를 크게 보여 주고 바로 견주어 끼우는 창. (모양은 style-gearwin.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inTown = () => document.body.dataset.mode === 'town', U = () => YD.townUI, camp = () => U().campaign;
  let cur = null, tab = 'stat';

  // 마을과 탐험 어디에 있든 id로 찾는다
  function find(id) {
    const c = camp(), run = !inTown() && YD.ui.run;
    const l = (c ? K.every(c) : []).concat(run && run.g ? [].concat(run.loot, run.kept, ...run.left.map((x) => x.items), ...(run.pick ? run.pick.who.map((h) => h.items) : []), ...run.party.concat(run.fallen).map(G.items)) : []);
    return l.find((x) => x.id === id) || null;
  }
  const tone = (it) => `${G.RARE[it.r].cls} ${it.log.evo ? 'evo-' + it.log.evo : ''}`;
  const big = (it) => `<span class="gw-pic ${it.x ? 'nm' : ''} ${tone(it)} ${it.broken ? 'broken' : ''}">${YD.art.icon(G.iconOf(it))}${it.up ? `<em>+${it.up}</em>` : ''}</span>`;
  const meter = (n, max) => `<span class="gw-bar" role="img" aria-label="${max} 가운데 ${n}"><i style="width:${(n / max) * 100}%"></i><b>${n} / ${max}</b></span>`;

  // ---------- 진화 ----------
  // 지금까지 읽은 비전서: 탐험 중에는 그 자리에서 주운 것까지
  const lore = () => { const run = !inTown() && YD.ui.run; return (run && run.lore) || (camp() && camp().lore) || {}; };
  const line = (q) => (q ? `<li class="${q.n >= q.max ? 'done' : ''}"><span>${q.ask}</span><b>${q.n >= q.max ? '이룸' : `${q.n} / ${q.max}`}</b><i style="width:${(q.n / q.max) * 100}%"></i></li>` : '<li class="dim"><span>???</span></li>');
  const pips = (n, max) => `<span class="gw-pips" aria-label="비전서 ${max}쪽 가운데 ${n}쪽">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const costOf = (k) => { const c = camp(), n = K.need.wake(k); return Object.keys(n).map((m) => `<span class="${(c.mat[m] || 0) < n[m] ? 'lack' : ''}">${G.MAT[m].name} ${c.mat[m] || 0}/${n[m]}</span>`).join(' '); };
  // 전용 기술: 무엇이 무엇으로 바뀌는지
  const swap = (r) => (r.skill ? `<span class="gw-sk">${YD.art.icon(r.skill)}<span><b>${D.SKILLS[r.skill].name}</b><small>「${D.SKILLS[r.was].name}」 대신. ${D.SKILLS[r.skill].desc}</small></span></span>` : '');
  function tree(it) {
    const town = inTown(), known = lore(), l = G.roads(it, known), by = (k) => l.find((r) => r.k === k), plain = !it.log.evo;
    const node = (r) => {
      if (r.open) return `<button type="button" class="gw-node evo-${r.k} open ${r.on ? 'on' : ''}" data-gw="evo" data-v="${r.k}" aria-pressed="${r.on}"><b>${r.name}<u>${r.kind}</u></b><em>${r.on ? '지금 모습' : town ? '눌러서 바꾸기' : '열림'}</em><small class="gw-eff">${r.effect}</small>${swap(r)}</button>`;
      if (!r.pages) return `<div class="gw-node shut veil"><b>? ? ?</b><small>아직 모르는 모습</small></div>`;
      return `<div class="gw-node evo-${r.k} shut ${r.ready ? 'ready' : ''}"><b>${r.name}<u>${r.kind}</u></b>${r.k === 'famed' ? '' : `<small>${pips(r.pages, r.need)}</small>`}<ul class="gw-req">${r.reqs.map(line).join('')}</ul><small class="gw-eff">${r.effect || '효과 ???'}</small>${swap(r)}${r.ready ? (town && K.isOpen(camp(), 'yard') ? `<button type="button" class="main gw-wake" data-gw="wake" data-v="${r.k}">노인에게 맡겨 깨운다<small>${costOf(r.k)}</small></button>` : '<em class="gw-wake">「이름 새기는 집」에서 깨울 수 있다</em>') : ''}</div>`;
    };
    const base = `<button type="button" class="gw-node base open ${plain ? 'on' : ''}" data-gw="evo" data-v="" aria-pressed="${plain}"><b>처음 모습</b><em>${plain ? '지금 모습' : town ? '눌러서 바꾸기' : ''}</em></button>`;
    const t = G.titles(it, known).sort((x, y) => y.got - x.got || y.read - x.read || y.n / y.max - x.n / x.max), dark = t.filter((x) => !x.read).length;
    return `${G.hums(it, known) ? '<p class="gw-hum">장비가 떨린다. 무언가를 이룬 모양인데, 그것을 적은 비전서를 아직 찾지 못했다.</p>' : ''}<section><h3>접두사 <small>${Object.keys(known).length ? '비전서를 읽은 만큼 조건이 드러난다' : '조건은 던전 어딘가의 비전서에 적혀 있다'}</small></h3><div class="gw-tree"><div>${base}</div><div>${node(by('famed'))}</div><div>${['demon', 'dark', 'holy', 'divine'].map((k) => node(by(k))).join('')}</div></div></section>
      <section><h3>칭호 <small>얻은 칭호의 효과는 모두 함께 걸린다. 앞세울 이름만 고른다</small></h3><div class="gw-titles">${t.filter((x) => x.read).map((x) => (x.got ? `<button type="button" class="gw-node open ${x.on ? 'on' : ''}" data-gw="title" data-v="${x.k}" aria-pressed="${x.on}"><b>${x.name}</b><em>${x.on ? '앞세운 칭호' : town ? '앞세우기' : '얻음'}</em><small class="gw-eff">${x.effect}</small></button>` : `<div class="gw-node shut"><b>${x.name}</b><small>${x.ask}</small>${meter(x.n, x.max)}<small class="gw-eff">${x.effect}</small></div>`)).join('')}${dark ? `<div class="gw-node shut veil"><b>? ? ?</b><small>아직 모르는 칭호 ${dark}개</small></div>` : ''}</div></section>`;
  }
  // 노인의 손에서 깨어나는 순간
  function woke(r) {
    YD.sound.play('perk');
    YD.ui.modal(`<div class="g-reveal gw-woke ${tone(r.it)}">${burst(r.it)}<div class="g-new"><p class="over">${G.EVO[r.k].why}</p><h2>${esc(G.nameOf(r.it))}</h2><p class="gw-was">${esc(r.old)} → <b>${G.kindName(r.it)}</b></p><p class="g-own evo-${r.k}"><b>${G.EVO[r.k].name}</b> ${G.evoText(r.it)}</p>${swap({ skill: G.evoSkill(r.it), was: G.BASES[r.it.b].sk[1] })}<p class="g-smith">노인: “${{ demon: '피 냄새를 맡았구먼. 쥔 손이 먼저 물릴 게야.', dark: '불을 끄고 보게. 이쪽을 보고 있지 않나.', holy: '한 사람의 손때가 이만큼 쌓이면 쇠도 정을 붙이지.', divine: '이름이 셋이면 무거울 텐데, 용케 가볍구먼.' }[r.k]}”</p></div><div class="row"><button type="button" class="main" data-t="shutModal">받아 든다</button></div></div>`, 'wide');
  }
  // ---------- 전 주인의 마지막 기억 ----------
  const M = YD.memory, later = new Set(); // 「나중에」를 누른 것: 이 창을 닫을 때까지 다시 묻지 않는다
  const away = (it) => !!camp() && !K.all(camp()).includes(it) && K.every(camp()).includes(it); // 아직 던전에 있거나 본부에 모셨다
  const waiting = () => K.all(camp()).flatMap((it) => M.wait(it).map((e) => ({ it, e })));
  const place = (it, e) => it.log.who.indexOf(e) + 1;
  // 남은 기억이 있으면 묻는다. all: 미뤄 둔 것까지
  function remember(all) {
    if (all) later.clear();
    const x = waiting().find(({ it, e }) => !later.has(it.id + e.uid));
    if (x) recall(x.it, x.e);
    return !!x;
  }
  function recall(it, e) {
    const key = M.jobOf(e), full = M.held(it).length >= M.MAX ? M.held(it)[0] : null, left = waiting().length, id = `data-id="${it.id}" data-u="${e.uid}"`;
    const card = (k, over) => { const m = M.MEM[k]; return `<button type="button" class="gm-card" data-mem="pick" data-v="${k}" ${id}>${YD.art.icon('mem_' + k)}<span><small>${over}</small><b>${m.name}</b><q>${m.say}</q><em>${m.desc}</em></span></button>`; };
    YD.sound.play('deed');
    YD.ui.modal(`<div class="gm ${tone(it)}"><figure>${YD.art.portrait(key)}<figcaption><b>${esc(e.name)}</b><small>${place(it, e)}대 사용자 · ${e.role}</small><small>「${e.end}」에서 쓰러짐</small></figcaption></figure>
      <div><p class="over">전 주인의 마지막 기억${left > 1 ? ` · 남은 기억 ${left}` : ''}</p><h2>${big(it)}<span>${esc(G.nameOf(it))}</span></h2><p>${esc(e.name)}의 기억이 남아 있다. <b>하나만</b> 새길 수 있다.</p>
      <div class="gm-two">${card(e.mem.opts[0], '어떻게 쓰러졌나')}${card(e.mem.opts[1], '어떻게 싸웠나')}</div>
      ${e.will && !L.isDone(e) ? `<p class="wl-say">${YD.art.icon('will')}<span><b>유언</b> “${L.say(e)}”<small>${L.ask(e)}</small></span></p>` : ''}
      ${full ? `<p class="gm-full">기억은 ${M.MAX}개까지 또렷하다. 새로 새기면 ${esc(full.name)}의 「${M.MEM[full.mem.got].name}」${YD.util.josa(M.MEM[full.mem.got].name, '이', '가').slice(M.MEM[full.mem.got].name.length)} 흐려진다.</p>` : ''}
      <div class="row"><button type="button" data-mem="later" ${id}>나중에 정한다</button>${full ? `<button type="button" data-mem="pass" ${id}>새기지 않고 보내 준다</button>` : ''}</div></div></div>`, 'wide gmbox');
  }
  function engraved(r) {
    const m = M.MEM[r.e.mem.got];
    YD.sound.play('perk');
    YD.ui.modal(`<div class="gm done ${tone(r.it)}"><div class="gm-seal">${big(r.it)}${YD.art.icon('mem_' + r.e.mem.got)}</div><div><p class="over">기억을 새겼다</p><h2>${m.name}</h2><p class="gm-say">“${m.say}”</p><p class="g-own mem"><b>${esc(r.e.name)}의 기억</b> ${m.desc}</p><p class="note">이 장비를 지닌 이가 효과를 받는다. 전투에서 가끔 ${esc(r.e.name)}의 목소리가 들린다.</p>${r.e.will ? L.isDone(r.e) ? '' : will(r.it, r.e) : ''}<div class="row"><button type="button" class="main" data-guild="next">간직한다</button></div></div></div>`, 'wide gmbox');
  }
  // ---------- 전 주인의 유언 ----------
  const L = YD.will;
  const will = (it, e) => { const w = e.will, ok = L.isDone(e); return `<p class="g-own wl ${ok ? 'ok' : ''} ${L.faded(it, e) ? 'faded' : ''}">${YD.art.icon('will')}<span><b>${esc(e.name)}의 유언${ok ? ` 「${L.name(e)}」` : ''}</b> ${ok ? `${L.gift(e)}<small>${esc(w.by || '용병단')}이(가) 이루었다${L.faded(it, e) ? `. 효과는 최근 ${L.MAX}개까지만 남는다` : ''}</small>` : `${L.ask(e)}<small>“${L.say(e)}” 이루면 ${L.gift(e)}</small>`}</span>${ok ? '' : `<em class="wl-n">${w.n} / ${w.max}</em>`}</p>`.replace(`${esc(w.by || '용병단')}이(가)`, esc(YD.util.josa(w.by || '용병단', '이', '가'))); };
  const wills = (it) => L.open(it).concat(L.kept(it).reverse()).map((e) => will(it, e)).join('');
  // 용병단에 남은 유언 모두. 지니고 있는 것부터
  const owed = (c) => K.all(c).flatMap((it) => L.open(it).map((e) => ({ it, e, h: K.holder(c, it.id) }))).sort((a, b) => !!b.h - !!a.h || b.e.will.n / b.e.will.max - a.e.will.n / a.e.will.max);
  function owedList() {
    const c = camp(), l = owed(c), gone = YD.thief.field(c).reduce((n, it) => n + L.open(it).length, 0);
    YD.ui.modal(`<h2>남은 유언 ${l.length}</h2><p class="note">떠난 이가 장비에 남긴 부탁이다. 그 장비를 지니고 이뤄 주면 장비에 힘이 남고, 은화 ${L.PAY.silver}, 남은 불씨 ${L.PAY.spark}, 명성 ${L.PAY.fame}을 얻는다.${gone ? ` 던전에 두고 온 장비에도 ${gone}개가 남아 있다.` : ''}</p><div class="wl-list">${l.map(({ it, e, h }) => `<button type="button" data-gear="${it.id}" data-tab="stat">${U().gi(it)}<span><b>${esc(e.name)}의 유언</b><em>${L.ask(e)}</em><small>${h ? `${h.name}이 지니고 있다${c.party.includes(h.uid) ? ' · 출발조' : ''}`.replace(`${h.name}이 `, YD.util.josa(h.name, '이', '가') + ' ') : '창고에 있다'} · 이루면 ${L.gift(e)}</small></span><i>${e.will.n} / ${e.will.max}</i></button>`).join('') || '<p class="empty">남은 유언이 없다.</p>'}</div><div class="row"><button type="button" class="main" data-t="shutModal">닫기</button></div>`, 'wide');
  }
  document.addEventListener('click', (ev) => { if (ev.target.closest('[data-will]') && camp()) { YD.sound.play('click'); owedList(); } });

  // ---------- 아끼는 장비, 꺼리는 장비 ----------
  const HR = YD.heart, tag = (h, it) => { const f = HR.feel(h, it); return f ? `<u class="hr-tag ${f.k}">${{ love: '아낌', shun: '꺼림', tame: '익숙함' }[f.k]}</u> ` : ''; };
  const mood = (h) => `<p class="hr-mood"><b>${HR.temper(h).name}</b> ${HR.temper(h).desc}</p>`;
  const heart = (h, it) => { const f = HR.feel(h, it); return f ? `<p class="hr-say ${f.k}"><span class="mini">${YD.art.head(h)}</span><span>“${esc(f.say)}”<small><b>${HR.KIND[f.k].name}</b> ${esc(f.why)}. ${HR.text(f)}${HR.left(f) ? `. ${HR.left(f)}` : ''}</small></span></p>` : ''; };
  // 장비 창: 지닌 이의 마음. 창고에 있으면 누가 아끼고 누가 꺼리는지
  function hearts(it) {
    const c = camp(); if (inTown() && c && YD.legacy.all(c).includes(it)) return `<p class="lg-in"><b>공동 유산 「${YD.legacy.KIND[YD.legacy.kindOf(it)].name}」</b> ${YD.legacy.text(YD.legacy.kindOf(it), YD.legacy.level(it))}</p>`;
    const h = inTown() ? c && K.holder(c, it.id) : YD.ui.run.party.find((x) => G.items(x).includes(it));
    if (h) return heart(h, it);
    if (!inTown() || !c || away(it)) return '';
    const by = (k) => c.roster.filter((x) => G.fits(x, it) && (HR.feel(x, it) || {}).k === k).map((x) => esc(x.name)).join(', '), love = by('love'), shun = by('shun');
    return love || shun ? `<p class="hr-who">${love ? `<span class="love"><b>아끼는 이</b> ${love}</span>` : ''}${shun ? `<span class="shun"><b>꺼리는 이</b> ${shun}</span>` : ''}</p>` : '';
  }

  // ---------- 네임드 ----------
  const named = (it) => (it && it.x ? `<u class="nm-tag">네임드</u> ${G.NAMED[it.x].aka} · ` : '');
  // 어느 종족의 것인지
  const kin = (it) => { const k = YD.tale.kinOf(it); return `<u class="kin-tag ${k}">${k === 'none' ? '주인 모름' : k === 'both' ? '천족 · 악마족' : YD.tale.KIN[k]}</u> `; };
  const story = (it) => { const a = YD.tale.born(it), b = YD.tale.kinOf(it); return `<div class="nm-tale plain ${b}"><b>${YD.tale.KIN[a]}의 본${a === b ? '' : ` · 깨어나 ${YD.tale.KIN[b]}의 것이 되었다`}</b><span>${YD.tale.storyOf(it)}</span></div>`; };
  const tale = (it) => { const t = YD.tale.taleOf(it); return !it.x ? story(it) : t ? `<div class="nm-tale"><b>${t[0]} · ${t[1]}</b><span>${t[2]}</span></div>` : ''; };
  // ---------- 승급 ----------
  const RI = YD.rise, gr = (r) => G.RARE[r].name;
  // 능력 칸: 승급까지 남은 것, 또는 태생
  function rise(it) {
    const r = RI.road(it), bar = (t, n, m) => `<span class="${n >= m ? 'ok' : ''}">${t} ${n}&nbsp;/&nbsp;${m}<i><u style="width:${(n / m) * 100}%"></u></i></span>`;
    if (r) return `<div class="rs r${r.to}"><b>${gr(it.r)} 태생</b> <small>${gr(r.to)} 등급으로 한 번 승급 · +${RI.TOP}까지 강화</small><div class="rs-go">${bar('강화', r.up, r.upMax)}${bar('세월', r.years, r.yearsMax)}</div></div>`;
    if (RI.risen(it)) return `<div class="rs r${it.r}"><b>${gr(RI.born(it))} 태생, ${YD.util.josa(gr(it.r), '으로', '로')} 승급</b> <small>+${RI.TOP}까지 강화할 수 있다</small></div>`;
    if (it.r === 3) return `<div class="rs r3"><b>영웅 태생</b> <small>${it.sk ? '타고난 기술이 하나 더 있다. ' : ''}${RI.top(it, true) > G.UP_MAX ? `이름 새기는 집의 노인이 +${RI.BORN}까지 벼릴 수 있다` : `${G.peak(it) >= 2 ? '' : '상위 접두사가 깨어나고 '}세월 ${RI.DEEP}을 채우면 이름 새기는 집의 노인이 +${RI.BORN}까지 벼린다`}</small><div class="rs-go">${bar('세월', Math.min(RI.DEEP, YD.legacy.years(it)), RI.DEEP)}</div></div>`;
    return '';
  }
  const riseSay = (it) => (RI.risen(it) ? `<p class="rs-say">${esc(it.log.rise.say)}</p>` : '');
  function risen(r) {
    const it = r.it;
    YD.sound.play('perk');
    YD.ui.modal(`<div class="g-reveal ${tone(it)}">${burst(it)}<div class="g-new"><p class="over">장비가 승급했다</p><h2>${esc(G.nameOf(it))}</h2><p class="rs-up"><b class="${G.RARE[r.from].cls}">${gr(r.from)}</b><i>▶</i><b class="${G.RARE[r.to].cls}">${gr(r.to)}</b></p>${riseSay(it)}<p>새 옵션: <b class="up">${G.statText(r.add.k, r.add.v)}</b></p><p class="note">이름과 이력은 그대로다. 이제 +${RI.TOP}까지 강화할 수 있다.</p><div class="row"><button type="button" class="main" data-t="shutModal">좋다</button></div></div></div>`, 'wide');
  }
  // 능력 칸에 적는 기억
  const minds = (it) => M.held(it).map((e) => `<p class="g-own mem">${YD.art.icon('mem_' + e.mem.got)}<span><b>${esc(e.name)}의 기억 「${M.MEM[e.mem.got].name}」</b> ${M.MEM[e.mem.got].desc}</span></p>`).join('') + (inTown() && !away(it) ? M.wait(it).map((e) => `<button type="button" class="gm-wait" data-mem="open" data-id="${it.id}" data-u="${e.uid}">${esc(e.name)}의 마지막 기억이 남아 있다. 눌러서 새기기</button>`).join('') : '');
  // 이력의 그 사람 아래에 적는 한 줄
  const trace = (it, e) => mind1(it, e) + (e.will ? `<small class="gm-line wl-line ${L.isDone(e) ? 'ok' : ''}">유언: ${L.ask(e)} ${L.isDone(e) ? `<b>이룸</b> · ${esc(e.will.by || '용병단')}` : `<b>${e.will.n}&nbsp;/&nbsp;${e.will.max}</b>`}</small>` : '');
  const mind1 = (it, e) => { const m = e.mem && e.mem.got && M.MEM[e.mem.got]; return m ? `<small class="gm-line ${e.mem.faded ? 'faded' : ''}">“${m.say}”<br>기억 「${m.name}」 ${e.mem.faded ? '흐려졌다' : m.desc}</small>` : e.mem && !e.mem.skip ? '<small class="gm-line">마지막 기억이 새겨지기를 기다린다</small>' : ''; };
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-mem]');
    if (!t) return;
    const { mem: act, v, id, u } = t.dataset, it = id && find(id), e = it && it.log.who.find((x) => x.uid === u);
    if (act === 'next') { YD.sound.play('click'); remember(true); return; }
    if (act === 'open') { YD.sound.play('click'); YD.ui.closeModal(); recall(it, e); return; }
    if (act === 'later') { later.add(id + u); YD.sound.play('click'); }
    if (act === 'pick') { const r = M.engrave(it, u, v); if (r) { K.all(camp()).includes(it) && camp().roster.forEach(G.sync); U().touch(); engraved(r); } return; }
    if (act === 'pass') { M.engrave(it, u, ''); U().touch(); YD.ui.toast(`${YD.util.josa(e.name, '을', '를')} 조용히 보내 주었다`); }
    if (!YD.guildUI.next()) YD.ui.closeModal();
  });

  // ---------- 장비끼리의 인연 ----------
  const TI = YD.tie, tied = (h, it) => { const t = TI.active(h); return t && (t.a === it || t.b === it) ? 'tied' : ''; };
  const pair = (a, b, cls) => `<span class="ti-pair ${cls || ''}">${U().gi(a)}<i></i>${b ? U().gi(b) : '<span class="g-i none"></span>'}</span>`;
  // 짝이 지금 어디 있나
  function whereIs(it, m) {
    if (!inTown()) { const h = YD.ui.run.party.find((x) => tied(x, it)); return h ? [1, `${h.name}에게서 깨어 있다`] : [0, '함께 장착하면 깨어난다']; }
    const c = camp(), h = K.holder(c, it.id), o = K.holder(c, m.id), p = c.piles.find((x) => x.thief && x.thief.it.id === m.id);
    if (h && tied(h, it)) return [1, `${h.name}에게서 깨어 있다`];
    return [0, p ? `짝은 ${YD.thief.nameOf(p.thief)}의 손에 있다. 이 장비를 지니고 가면 괴물에게 피해 +${Math.round(TI.CALL * 100)}%` : YD.thief.field(c).some((x) => x.id === m.id) ? '짝이 아직 던전에 있다' : o ? `짝은 ${o.name}에게 있다. 한 사람이 함께 장착하면 깨어난다` : '짝은 창고에 있다. 함께 장착하면 깨어난다'];
  }
  function ties(it) {
    const l = it.log, m = l.mate;
    if (m) {
      const b = find(m.id), [on, note] = whereIs(it, m), n = TI.depth(it);
      return `<button type="button" class="ti-row ${on ? 'on' : ''}" data-gear="${m.id}" data-tab="stat" aria-label="짝 ${esc(m.name)} 보기">${pair(it, b, on ? '' : 'off')}<span><b>${TI.nameOf(m)}</b><em>${TI.text(m)}</em><small>짝: ${esc(b ? TI.short(b) : m.name)} · ${note}${m.lv > 1 ? '' : ` · 깊은 인연까지 ${Math.min(n, TI.AT[1])} / ${TI.AT[1]}`}</small></span></button>`;
    }
    const k = l.pals && Object.keys(l.pals).filter((x) => find(x)).sort((x, y) => l.pals[y].n - l.pals[x].n)[0], b = k && find(k);
    return b ? `<button type="button" class="ti-row wait" data-gear="${k}" data-tab="stat" aria-label="${esc(TI.short(b))} 보기">${pair(it, b, 'off')}<span><b>가까워지는 중</b><small>${esc(TI.short(b))}${b.log.mate ? ' (다른 짝이 있다)' : ''}</small><span class="ti-bar"><i style="width:${Math.min(100, (l.pals[k].n / TI.AT[0]) * 100)}%"></i></span></span><em class="ti-n">${Math.min(l.pals[k].n, TI.AT[0])} / ${TI.AT[0]}</em></button>` : '';
  }

  // 비전서 책장: 이름 새기는 집
  function shelf() {
    const c = camp(), Lo = YD.lore, best = (k) => K.all(c).filter((it) => it.log.who.length && !G.opened(it).includes(k)).map((it) => { const q = G.reqs(it, k).slice(0, c.lore[k] || 0); return { it, q, v: q.reduce((s, x) => s + x.n / x.max, 0) }; }).sort((x, y) => y.v - x.v)[0];
    return `<div class="gl"><p class="note">던전의 주인과 강적, 벽 뒤의 방, 두고 온 유품에서 비전서를 한 쪽씩 줍는다. 세 쪽을 모으고 조건을 채운 장비는 노인이 깨운다. 장비는 비전서가 없을 때 한 일도 모두 기억한다.</p><div class="gl-books">${Object.keys(Lo.BOOK).map((k) => {
      const n = c.lore[k] || 0, max = Lo.max(k), all = n >= max, b = n ? best(k) : null, open = K.all(c).filter((it) => G.opened(it).includes(k)).length, rows = b ? b.q : n ? G.reqs({ b: 'w_great', r: 0, up: 0, log: { who: [], kills: 0, back: 0 } }, k).slice(0, n) : [];
      return `<div class="gl-book evo-${k} ${n ? '' : 'none'}"><h3>${YD.art.icon('blueprint')}<span>${n ? Lo.BOOK[k] : '? ? ?'}<small>${n ? `${G.EVO[k].name} 장비` : '아직 한 쪽도 없다'}</small></span>${pips(n, max)}</h3>${n ? `<ul class="gw-req">${rows.concat(Array(max - n).fill(null)).map(line).join('')}</ul><p>${all ? G.sumText(G.EVO[k].w) + (G.EVO[k].note ? `. ${G.EVO[k].note}` : '') + ' (무기)' : '효과 ???'}</p>${b ? `<button type="button" data-gear="${b.it.id}" data-tab="evo">가장 가까운 장비: ${esc(G.nameOf(b.it))}</button>` : ''}${open ? `<small>깨운 장비 ${open}점</small>` : ''}` : ''}</div>`;
    }).join('')}</div><h3>사냥 쪽지 <small>칭호의 조건이 한 쪽에 하나씩 적혀 있다</small></h3><div class="gl-notes">${Lo.TITLES.map((k) => (c.lore[k] ? `<span><b>${G.TITLE[k].name}</b> ${G.titleAsk(k)} ${G.titleMax(k)} · ${G.sumText(G.TITLE[k].mod)}</span>` : '<span class="none">? ? ?</span>')).join('')}</div></div>`;
  }
  const pageCard = (p) => (p ? `<p class="gl-got evo-${p.k}">${YD.art.icon('blueprint')}<span><b>비전서를 주웠다</b>${esc(p.text)}</span></p>` : '');
  const TABS = { stat: ['능력', (it) => `<div class="gw-stat">${U().stats(it)}</div>`], evo: ['진화', tree], past: ['이력', (it) => tale(it) + U().history(it)] };
  function draw() {
    const it = find(cur);
    if (!it) return;
    const o = G.BASES[it.b], h = K.holder(camp(), it.id), ready = G.ready(it, lore()).length || G.opened(it).length > 1, was = document.querySelector('.gw-body'), top = was && was.dataset.tab === tab ? was.scrollTop : 0;
    YD.ui.over(`<div class="gw ${tone(it)}"><header>${big(it)}<div><p>${named(it)}${kin(it)}${G.RARE[it.r].name} ${o.line ? G.LINES[o.line].name + ' ' : ''}${G.SLOT[o.slot]}${G.kindName(it) ? ` · ${G.kindName(it)}` : ''}${h ? ` · ${h.name} 착용 중` : ''}</p><h2>${esc(G.nameOf(it))}</h2>${G.lastTitle(it) ? `<p class="gw-title">${G.lastTitle(it)}</p>` : ''}${it.log.who.length ? `<p class="gw-sum">${it.log.who.length}대째 · 처치 ${it.log.kills}${it.log.who.some((e) => e.end) ? ` · 떠나보낸 주인 ${it.log.who.filter((e) => e.end).length}명` : ''}</p>` : ''}</div></header>
      <nav class="gw-tabs">${Object.keys(TABS).map((k) => `<button type="button" class="${k === tab ? 'sel' : ''}" data-gw="tab" data-v="${k}" aria-pressed="${k === tab}">${TABS[k][0]}${k === 'evo' && ready ? ' ●' : k === 'past' && it.log.who.length ? ` ${it.log.who.length}대` : ''}</button>`).join('')}<button type="button" class="main" data-do="closeHelp">닫기</button></nav>
      <div class="gw-body" data-tab="${tab}">${TABS[tab][1](it)}</div></div>`, 'wide gwbox');
    document.querySelector('.gw-body').scrollTop = top;
  }
  function open(id, t) { cur = id; tab = t || 'stat'; if (find(id)) draw(); }

  // ---------- 견주기 ----------
  // 지금 낀 것과 바꾸면 달라지는 것: [글, 좋은가]
  function diff(h, it) {
    const s = G.BASES[it.b].slot, old = h.gear[s], a = old ? G.statsOf(old) : {}, b = G.statsOf(it), out = [];
    if (s === 'w') { const mid = (x) => { const [p, q] = YD.lab.armDmg({ key: h.key, gear: { w: x } }); return (p + q) / 2; }, d = Math.round((mid(it) - mid(old)) * 10) / 10; if (d) out.push([`평균 피해 ${d > 0 ? '+' : '−'}${Math.abs(d)}`, d > 0]); }
    new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => { const d = (b[k] || 0) - (a[k] || 0); if (Math.abs(d) >= (Math.abs(a[k] || b[k]) < 1 ? 0.005 : 0.5)) out.push([G.statText(k, d), k === 'stressTaken' ? d < 0 : d > 0]); });
    const now = TI.active(h), w = TI.wakes(h, it); // 바꾸면 잠들거나 깨어나는 인연
    if (now && (now.a === old || now.b === old)) out.push([`인연 「${TI.KIND[now.m.kind].name}」 잠듦`, false]);
    if (w) out.push([`인연 「${TI.KIND[w.kind].name}」 깨어남`, true]);
    const f = HR.feel(h, it), was = old && HR.feel(h, old);
    if (was && (!f || f.k !== was.k)) out.push([{ love: '아끼던 장비를 내려놓음', shun: '꺼리던 장비를 내려놓음', tame: '손에 익은 장비를 내려놓음' }[was.k], was.k === 'shun']);
    if (f) out.push([{ love: '아끼는 장비', shun: '꺼리는 장비', tame: '손에 익은 장비' }[f.k], f.k !== 'shun']);
    return out;
  }
  const chips = (l) => (l.length ? l.map(([t, ok]) => `<b class="${ok ? 'up' : 'down'}">${t}</b>`).join(' ') : '<b>달라지는 것이 없다</b>');
  function skillsNow(h, s) { return s === 'c' ? [] : h.gear[s] ? G.skillsOf(h.gear[s]) : s === 'w' ? G.WORN[h.key].slice(0, 2) : G.WORN[h.key].slice(2); }
  const burst = (it) => `<div class="gr-burst ${tone(it)}"><img src="assets/fx/crit_gold.webp" alt="">${big(it)}</div>`;
  // 던전에서 얻은 장비
  function found(id, top, quiet) {
    const run = YD.ui.run, it = run.loot.find((x) => x.id === id);
    if (!it) return false;
    const s = G.BASES[it.b].slot, own = it.x && G.NAMED[it.x], fit = run.party.filter((h) => G.fits(h, it)), names = (l) => l.map((k) => D.SKILLS[k].name).join(', ');
    const all = G.lines(it), change = (h) => { const l = diff(h, it).filter((x) => !top || h.gear[s] || !all.includes(x[0])); return top && !l.length ? '' : chips(l); }; // 빈 칸이면 위에 적은 능력이 그대로 늘어난다
    if (!quiet) YD.sound.play(it.r >= 3 ? 'perk' : 'reward');
    YD.ui.modal(`${top ? `<div class="sp">${top}<h3>새 장비를 찾았다</h3>` : ''}<div class="gr ${tone(it)}">${burst(it)}<div class="gr-in"><p class="over">${named(it)}${G.RARE[it.r].name} ${G.SLOT[s]}${G.BASES[it.b].line ? ` · ${G.LINES[G.BASES[it.b].line].name} 계열` : ''}</p><h2>${esc(G.nameOf(it))}</h2><p class="g-stat">${G.lines(it).filter((t) => !own || t !== own.desc).map((t) => `<b>${t}</b>`).join('')}</p>${own ? `<p class="g-own"><b>고유 효과</b> ${own.desc}</p>${top ? '' : tale(it)}` : ''}${s === 'c' ? '' : `<p class="gr-sk">기술: <b>${names(G.skillsOf(it))}</b></p>`}</div>
      <div class="gr-fit">${fit.map((h) => `<div><span class="mini">${YD.art.head(h)}</span><p><b>${h.name}</b> <small>${h.gear[s] ? esc(G.nameOf(h.gear[s])) : s === 'c' ? '빈 장신구 칸' : `낡은 ${G.SLOT[s]}`}${s === 'c' ? '' : ` (${names(skillsNow(h, s))})`}</small><span class="gr-diff">${change(h)}</span></p><button type="button" class="${top ? 'main' : ''}" data-gw="wear" data-v="${h.uid}" data-id="${it.id}">지금 장착하기</button></div>`).join('') || '<p class="note">지금 일행 가운데 쓸 수 있는 사람이 없다. 마을에서 임자를 찾아 주자.</p>'}</div>
      <div class="row"><button type="button" class="${top ? '' : 'main'}" data-gw="pack">가방에 넣기</button></div></div>${top ? '</div>' : ''}`, top ? `full spoils ${YD.fight.on ? '' : 'alone'}` : 'wide');
    return true;
  }
  // 귀환 보고에서 장비가 자란 소식
  function news(l) {
    if (l.page) return `<li class="gl-li">${pageCard({ k: l.page, text: l.text })}</li>`;
    const it = l.id && find(l.id);
    return it ? `<li class="g-news ${l.big ? 'gw-grown ' + tone(it) : ''}"><button type="button" data-gear="${it.id}" data-tab="${l.tie || l.will ? 'stat' : 'evo'}" aria-label="${esc(G.nameOf(it))} 진화 보기">${l.tie && find(l.tie) ? pair(it, find(l.tie)) : U().gi(it)}</button><span>${esc(l.text)}</span></li>` : `<li class="g-news">${esc(l.text)}</li>`;
  }

  // ---------- 전투에서 활약하는 순간 ----------
  // 무대 왼쪽 위에 장비 이름표를 띄운다
  function plate(o) {
    const stage = document.getElementById('stage');
    let box = stage.querySelector('.g-plates');
    if (!box) { box = document.createElement('div'); box.className = 'g-plates'; box.setAttribute('aria-live', 'polite'); stage.appendChild(box); }
    const el = document.createElement('div');
    el.className = `g-plate r${o.r} ${o.mem ? 'mem' : ''} ${o.foe ? 'taken' : ''} ${o.tie ? 'tie' : ''} ${o.will ? 'will' : ''} ${o.evo ? 'evo-' + o.evo : ''} ${o.big ? 'big' : ''}`;
    el.innerHTML = `${o.ico2 ? `<span class="ti-pair">${YD.art.icon(o.ico)}<i></i>${YD.art.icon(o.ico2)}</span>` : YD.art.icon(o.ico)}<span><b>${esc(o.name)}</b><small>${esc(o.text)}</small></span>`;
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.remove(), (o.mem || o.foe || o.tie || o.will ? 4600 : o.big ? 3400 : 2500) / YD.fx.speed);
  }
  const shine = (e) => plate({ r: e.r, mem: e.mem, foe: e.foe, tie: e.tie, will: e.will, ico2: e.ico2, evo: e.evo, ico: e.ico, name: `「${e.name}」`, text: e.text, big: true });
  function fame(e) {
    const got = e.title && e.n === e.max;
    plate({ r: e.r, evo: e.evo, ico: e.ico, big: got, name: got ? `「${e.title}」 자격을 얻었다` : `처치 ${e.kills}`, text: got ? '살아 돌아가면 칭호가 붙는다' : e.title ? `${e.title} ${e.n} / ${e.max}` : '이력에 새겨졌다' });
  }
  // 쓰러진 용병의 무기는 싸움이 끝날 때까지 그 자리에 꽂혀 있다
  function graves(run, fight, xOf) {
    const units = document.getElementById('units'), dead = fight && run.g ? run.fallen.filter((h) => G.items(h).length) : [], key = dead.map((h, i) => h.uid + (run.party.length + i)).join();
    if (graves.key === key && units.querySelectorAll('.g-grave').length === dead.length) return;
    graves.key = key;
    units.querySelectorAll('.g-grave').forEach((e) => e.remove());
    dead.forEach((h, i) => {
      const it = h.gear.w || G.items(h)[0], el = document.createElement('div');
      el.className = `g-grave ${tone(it)}`; el.style.left = xOf(run.party.length + i + 1) + '%'; el.title = `${h.name}의 ${G.tagOf(it)}. 이기면 거둘 수 있다`;
      el.innerHTML = `<span>${YD.art.icon(G.iconOf(it))}</span><small>${h.name}</small>`;
      units.appendChild(el);
    });
  }

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-gear]'), t = e.target.closest('[data-gw]');
    if (g) { YD.sound.play('click'); open(g.dataset.gear, g.dataset.tab); return; }
    if (!t) return;
    const d = t.dataset, it = find(cur);
    if (d.gw === 'tab') { YD.sound.play('click'); tab = d.v; draw(); }
    if (d.gw === 'evo' || d.gw === 'title') {
      if (t.classList.contains('shut')) return YD.ui.toast('아직 열리지 않았다');
      if (!inTown()) return YD.ui.toast('마을에서 바꿀 수 있다');
      if (away(it)) return YD.ui.toast('창고에 있어야 바꿀 수 있다');
      if (t.classList.contains('on')) return;
      if (d.gw === 'evo') G.choose(it, d.v); else G.showTitle(it, d.v);
      YD.sound.play('perk'); U().touch(); draw();
    }
    if (d.gw === 'wake') {
      if (away(it)) return YD.ui.toast('창고에 있어야 깨울 수 있다');
      const r = K.awaken(camp(), cur, d.v);
      if (!r.ok) return YD.ui.toast(r.text);
      YD.ui.closeModal(); U().touch(); woke(r);
    }
    if (d.gw === 'wear') {
      const run = YD.ui.run, h = run.party.find((x) => x.uid === d.v);
      if (G.wear(run, h, d.id)) { YD.sound.play('buy/weapon'); YD.ui.toast(`${YD.util.josa(h.name, '이', '가')} ${G.tagOf(find(d.id))} 장착했다`); }
      YD.ui.toReward();
    }
    if (d.gw === 'pack') { YD.sound.play('click'); YD.ui.toReward(); }
  });
  YD.gearUI = { hearts, named, kin, tale, rise, riseSay, risen, heart, mood, tag, wills, owed, ties, tied, remember, minds, trace, skillsNow, shelf, pageCard, open, found, news, shine, fame, graves, diff, chips, burst };
})(window);
