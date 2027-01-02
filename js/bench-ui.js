// 장비가 주인공인 장면들. 작업대(장비 창), 장비가 달라지는 순간, 전 주인의 기억, 물려받기, 남은 유언. (모양은 style-scene.css와 style-bench.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp, M = YD.memory, L = YD.will, H = YD.heir, HR = YD.heart, TI = YD.tie, RI = YD.rise, GU = YD.gearUI;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), josa = (...a) => YD.util.josa(...a), icon = (k) => YD.art.icon(k);
  const inTown = () => document.body.dataset.mode === 'town', U = () => YD.townUI, camp = () => U().campaign, tone = GU.tone, gr = (r) => G.RARE[r].name;
  const away = (it) => !!camp() && !K.all(camp()).includes(it) && K.every(camp()).includes(it); // 아직 던전에 있거나 본부에 모셨다
  const lore = () => { const run = !inTown() && YD.ui.run; return (run && run.lore) || (camp() && camp().lore) || {}; }; // 탐험 중에는 그 자리에서 주운 비전서까지
  const holder = (it) => (!inTown() && YD.ui.run && YD.ui.run.party ? YD.ui.run.party.find((x) => x.gear && G.items(x).includes(it)) : camp() && K.holder(camp(), it.id)) || null;

  // ---------- 크게 보는 그림 ----------
  const BIG = new Set('a_plate a_cape a_brace a_shade a_sash a_vest a_glove a_coat a_hide a_collar a_ward a_choir a_apron a_ember a_beat a_wickc a_jest a_door a_hood a_moss c_coin c_buckle c_quill c_bell c_tooth c_lens c_boot c_key c_mug c_thimble l_guard l_blade l_bow l_heal l_arcane l_horn l_sword l_twin l_fan l_fist l_fork l_candle l_musa n_bark n_bolt n_crack n_empty n_fang n_home n_moth n_night n_oath n_shut n_soot n_stain n_third n_twice n_warm n_watch n_wet n_wind w_bell w_censer w_lamp w_flash w_iron'.split(' '));
  const PAIR = ['w_twin', 'w_venom'];
  function pic(it) {
    const k = G.iconOf(it) === 'w_musa' ? 'l_musa' : G.iconOf(it), arm = !BIG.has(k) && root.RIG && root.RIG.ART.has(k), src = BIG.has(k) ? `assets/bench/it/${k}.webp` : arm ? `assets/arms/${k}${it.r ? '_' + it.r : ''}.webp` : `assets/icons/${k}.webp`, one = `<img src="${src}" alt="" draggable="false">`;
    return `<span class="gb-pic ${arm ? 'lay' : ''} ${PAIR.includes(k) ? 'two' : ''} ${it.broken ? 'broken' : ''} ${it.log.evo ? 'evo-' + it.log.evo : ''}">${one}${PAIR.includes(k) ? one : ''}</span>`;
  }
  const mat = (it, more, tag) => `<div class="gb-mat"><i class="gb-glow"></i>${tag ? `<button type="button" class="sc-pick gb-it" data-gb="stat" aria-label="능력 보기">${pic(it)}</button>` : `<div class="gb-it">${pic(it)}</div>`}${it.up ? `<b class="gb-up">+${it.up}</b>` : ''}${more || ''}</div>`;
  const kind = (it) => { const o = G.BASES[it.b], k = YD.tale.kinOf(it), n = G.kindName(it); return [`${gr(it.r)} ${G.SLOT[o.slot]}`, G.ofWho(G.baseOf(it)).trim(), n, k === 'none' ? '' : k === 'both' ? '천족 · 악마족' : YD.tale.KIN[k]].filter(Boolean).join(' · '); };

  // ---------- 작업대 ----------
  const SEALS = ['famed', 'demon', 'dark', 'holy', 'divine'];
  let cur = null, sel = 'stat';
  const roads = (it) => { const l = G.roads(it, lore()); return SEALS.map((k) => l.find((r) => r.k === k)); };
  const seal = (k) => `<img class="gb-seal" src="assets/bench/seal_${k}.webp" alt="" draggable="false">`;
  const row = (p, name, text, cls) => `<p class="gb-row ${cls || ''}">${p}<span><small>${name}</small><b>${text}</b></span></p>`;
  const bar = (t, n, m) => `<span class="gb-bar"><em>${t} <b>${n}<i>/</i>${m}</b></em><span class="sc-bar ${n >= m ? 'full' : ''}"><i style="width:${Math.min(100, (n / m) * 100)}%"></i></span></span>`;
  const skills = (ids) => (ids.length ? `<div class="gb-sk">${ids.map((k) => `<p>${icon(k)}<span><b>${D.SKILLS[k].name}</b><small>${D.SKILLS[k].desc}</small></span></p>`).join('')}</div>` : '');

  // 능력: 지금 이 장비가 주는 것만
  function able(it) {
    const own = it.x && G.NAMED[it.x], t = it.log.t || [], skip = new Set([own && own.desc, it.log.evo && G.evoText(it)].concat(t.map((k) => G.sumText(G.TITLE[k].mod)))), h = holder(it), f = h && HR.feel(h, it), c = camp(), m = it.log.mate, out = [];
    const num = G.lines(it).filter((x) => !skip.has(x) && !x.includes('의 기억: ') && !x.includes('의 유언: '));
    if (it.log.evo) out.push(row(seal(it.log.evo), G.EVO[it.log.evo].name, G.evoText(it)));
    t.forEach((k) => out.push(row('<img class="gb-tg" src="assets/bench/tag.webp" alt="">', G.TITLE[k].name, G.sumText(G.TITLE[k].mod))));
    M.held(it).forEach((e) => out.push(row(icon('mem_' + e.mem.got), `${esc(e.name)}의 기억`, M.MEM[e.mem.got].desc)));
    L.kept(it).filter((e) => !L.faded(it, e)).forEach((e) => out.push(row(icon('will'), `${esc(e.name)}의 유언`, L.gift(e))));
    if (m && h && GU.tied(h, it)) out.push(row(icon(G.iconOf(GU.item(m.id) || it)), TI.nameOf(m), TI.text(m)));
    if (c && inTown() && YD.legacy.all(c).includes(it)) out.push(row(icon('will'), `공동 유산 「${YD.legacy.KIND[YD.legacy.kindOf(it)].name}」`, YD.legacy.text(YD.legacy.kindOf(it), YD.legacy.level(it)), 'wide'));
    if (f) out.push(row(`<i class="gb-face">${YD.art.head(h)}</i>`, `${esc(josa(h.name, '이', '가'))} ${{ love: '아낀다', shun: '꺼린다', tame: '길들였다' }[f.k]}`, HR.text(f), f.k));
    const by = (k) => (h || !c || !inTown() || away(it) ? [] : c.roster.filter((x) => G.fits(x, it) && (HR.feel(x, it) || {}).k === k)), fans = (k, n) => { const l = by(k); return l.length ? `<span class="gb-fans">${l.slice(0, 5).map((x) => `<i class="gb-face" title="${esc(x.name)}">${YD.art.head(x)}</i>`).join('')}${n}</span>` : ''; }, like = fans('love', '아낀다') + fans('shun', '꺼린다');
    return `<p class="gb-num">${num.map((x) => `<b>${x}</b>`).join('')}</p>${own && !it.broken ? `<p class="gb-own"><b>고유 효과</b> ${own.desc}</p>` : ''}${skills(G.skillsOf(it))}${out.length ? `<div class="gb-rows">${out.join('')}</div>` : ''}${like ? `<p class="gb-like">${like}</p>` : ''}${grow(it)}`;
  }
  // 승급까지 남은 것. 이미 끝난 것은 적지 않는다
  function grow(it) {
    const r = RI.road(it);
    if (r) return `<div class="gb-grow"><b class="to r${r.to}">${gr(r.to)} 승급</b>${bar('강화', r.up, r.upMax)}${bar('세월', r.years, r.yearsMax)}</div>`;
    if (it.r === 3 && !RI.risen(it) && !it.log.revive && RI.top(it, true) <= G.UP_MAX) return `<div class="gb-grow"><b class="to r3">+${RI.BORN} 강화</b>${bar('세월', Math.min(RI.DEEP, YD.legacy.years(it)), RI.DEEP)}</div>`;
    return '';
  }

  // 봉인: 아직 깨어나지 않은 모습
  function evo(it, r) {
    const town = inTown(), e = G.EVO[r.k];
    if (!r.open && !r.pages) return '<h3>아직 모르는 모습</h3><p>던전에서 비전서를 찾으면 드러난다.</p>';
    const need = K.need.wake(r.k), c = camp(), cost = () => Object.keys(need).map((m) => `<span class="${(c.mat[m] || 0) < need[m] ? 'dn' : ''}">${icon(G.MAT[m].ico)}${c.mat[m] || 0}/${need[m]}</span>`).join('');
    const was = D.SKILLS[r.was], sk = r.skill ? `<div class="gb-swap"><p>${icon(r.was)}<small>${was.name}</small></p><i>▶</i><p>${icon(r.skill)}<span><b>${D.SKILLS[r.skill].name}</b><small>${D.SKILLS[r.skill].desc}</small></span></p></div>` : '';
    const act = r.on ? (town ? '<button type="button" class="sc-btn" data-gb="wear" data-v="">처음 모습으로</button>' : '') : r.open ? (town ? `<button type="button" class="sc-btn pri" data-gb="wear" data-v="${r.k}">이 모습으로</button>` : '') : r.ready ? (town && K.isOpen(c, 'yard') ? `<button type="button" class="sc-btn pri" data-gb="wake" data-v="${r.k}">깨운다 ${cost()}</button>` : '<p class="up"><b>「이름 새기는 집」에서 깨울 수 있다</b></p>') : '';
    return `<h3 class="evo-${r.k}">${r.name} <small>${r.kind}</small></h3>${r.open ? `<p>${e.why}.</p>` : ''}<p class="gb-big">${r.effect || '효과는 남은 비전서에 적혀 있다'}</p>${sk}${r.reqs.length ? `<div class="gb-reqs">${r.reqs.map((q) => (q ? bar(q.ask, Math.min(q.n, q.max), q.max) : '<span class="gb-bar dim"><em>? ? ?</em><span class="sc-bar"></span></span>')).join('')}</div>` : ''}${act ? `<div class="gb-act">${act}</div>` : ''}`;
  }
  // 칭호: 얻은 것은 효과를 모두 받고, 앞에 붙일 이름만 고른다
  function titles(it) {
    const town = inTown(), t = G.titles(it, lore()).sort((x, y) => y.got - x.got || y.read - x.read || y.n / y.max - x.n / x.max), dark = t.filter((x) => !x.read).length;
    return `<h3>칭호 <small>${t.some((x) => x.got) ? '효과는 모두 받는다. 앞에 붙일 이름만 고른다' : '이루면 이름 앞에 붙는다'}</small></h3><div class="gb-tags">${t.filter((x) => x.read).map((x) => (x.got ? `<button type="button" class="sc-pick gb-t ${x.on ? 'on' : ''}" data-gb="title" data-v="${x.k}" ${town ? '' : 'disabled'} aria-pressed="${x.on}"><b>${x.name}</b><small class="up">${x.effect}</small></button>` : `<div class="gb-t no"><b>${x.name}</b><small>${x.ask}</small>${bar('', x.n, x.max)}</div>`)).join('')}${dark ? `<div class="gb-t no"><b>? ? ?</b><small>아직 모르는 칭호 ${dark}개</small></div>` : ''}</div>`;
  }
  // 짝이 지금 어디 있나
  function mate(it) {
    const l = it.log, m = l.mate, k = !m && l.pals && Object.keys(l.pals).filter((x) => GU.item(x)).sort((x, y) => l.pals[y].n - l.pals[x].n)[0];
    return m ? { id: m.id, it: GU.item(m.id), m } : k ? { id: k, it: GU.item(k), n: l.pals[k].n } : null;
  }
  function tie(it) {
    const x = mate(it), b = x.it, two = `<div class="gb-two">${icon(G.iconOf(it))}<i></i>${b ? icon(G.iconOf(b)) : '<b>?</b>'}</div>`, go = b ? `<div class="gb-act"><button type="button" class="sc-btn" data-gear="${b.id}">짝 보기</button></div>` : '';
    if (!x.m) return `<h3>가까워지는 중</h3>${two}<p>${esc(TI.short(b))}${b.log.mate ? ' (다른 짝이 있다)' : ''}</p>${bar('함께 싸운 횟수', Math.min(x.n, TI.AT[0]), TI.AT[0])}${go}`;
    const [on, note] = GU.whereIs(it, x.m), n = TI.depth(it);
    return `<h3>${TI.nameOf(x.m)}</h3>${two}<p class="gb-big ${on ? 'up' : ''}">${TI.text(x.m)}</p><p>${esc(b ? TI.short(b) : x.m.name)} · ${note}</p>${x.m.lv > 1 ? '' : bar('깊은 인연까지', Math.min(n, TI.AT[1]), TI.AT[1])}${go}`;
  }

  // ---------- 거쳐 간 주인들 ----------
  const HAS = ['archive', 'chapel', 'deep', 'garden', 'pump', 'salt', 'shallow', 'ship'];
  const placeOf = (name) => { const k = Object.keys(D.EXPEDITIONS).find((x) => D.EXPEDITIONS[x].name === name); return `bg_${HAS.includes(k) ? k : k === 'well' ? 'shallow' : 'deep'}`; };
  const back = (e) => (e.end ? placeOf(e.end) : e.grad !== undefined ? 'hill' : 'camp'), who = (e) => ({ key: M.jobOf(e), skin: e.skin });
  const foe = (k) => `<img class="hr-foe" src="assets/foes/${k}_face.webp" alt="" onerror="this.remove()">`;
  function cells(it) {
    const out = [], beasts = (n) => (it.log.foes || []).filter((f) => f.at === n).forEach((f) => out.push({ t: 'beast', f }));
    it.log.who.forEach((e, i) => { out.push({ t: 'man', e, n: i + 1 }); beasts(i + 1); });
    return out;
  }
  function frame(it, x, i) {
    const a = `type="button" class="sc-pick gb-man`, b = `data-gb="m:${i}" aria-pressed="${sel === 'm:' + i}"`, on = sel === 'm:' + i ? 'sel' : '';
    if (x.t === 'beast') return `<button ${a} beast ${on}" ${b}><span class="ph">${foe(x.f.key)}</span><em>${esc(x.f.name)}</em></button>`;
    const e = x.e, k = H.foeOf(e), h = holder(it), now = h && h.uid === e.uid, wait = inTown() && !away(it) && M.wait(it).includes(e);
    const marks = `${e.mem && e.mem.got ? icon('mem_' + e.mem.got) : ''}${e.will && L.isDone(e) ? icon('will') : ''}${e.even && k ? `<i class="even">${foe(k)}</i>` : ''}`;
    return `<button ${a} ${e.end ? 'late' : e.grad !== undefined ? 'grad' : ''} ${now ? 'now' : ''} ${e.uid === 'first' ? 'blank' : ''} ${on}" ${b}><span class="ph">${YD.art.head(who(e))}</span><i class="n">${x.n}대</i><span class="mk">${marks}</span>${wait || (e.will && !L.isDone(e)) ? '<u>!</u>' : ''}<em>${esc(e.name)}</em></button>`;
  }
  function man(it, x) {
    if (x.t === 'beast') return `<h3>${esc(x.f.name)}</h3><div class="gb-end">${foe(x.f.key)}<p>「${x.f.exp}」에서 이 장비를 빼앗았다.${x.f.kills ? ` 용병 ${x.f.kills}명을 쓰러뜨렸다.` : ''}<br><b class="${x.f.won ? 'up' : 'dn'}">${x.f.won ? '싸워서 되찾았다' : '아직 쥐고 있다'}</b></p></div>`;
    const e = x.e, k = H.foeOf(e), m = e.mem && e.mem.got && M.MEM[e.mem.got], wait = inTown() && !away(it) && M.wait(it).includes(e), ok = e.will && L.isDone(e);
    return `<h3>${x.n}대 주인 ${esc(e.name)} <small>${e.role}</small></h3>${e.uid === 'first' ? '' : `<p class="gb-cnt"><span>탐험 <b>${e.trips || 0}</b></span><span>돌파 <b>${e.clears || 0}</b></span><span>처치 <b>${e.kills || 0}</b></span></p>`}
      ${e.end ? `<div class="gb-end">${k ? foe(k) : ''}<p>「${esc(e.end)}」에서 ${e.age || 27}살에 쓰러졌다.<br>${k ? (e.even ? `<b class="up">${esc(josa(e.even, '이', '가'))} ${esc(josa(e.cause, '을', '를'))} 잡아 설욕했다</b>` : `<b class="dn">${esc(e.cause)}</b> 이 장비로 잡으면 설욕`) : `사망 원인: ${esc(e.cause || '어둠')}`}</p></div>` : e.grad !== undefined ? '<p class="up"><b>무사히 졸업했다</b></p>' : ''}
      ${m ? row(icon('mem_' + e.mem.got), `기억 「${m.name}」${e.mem.faded ? ' · 흐려졌다' : ''}`, e.mem.faded ? `“${m.say}”` : m.desc, `wide ${e.mem.faded ? 'off' : ''}`) : ''}${wait ? `<div class="gb-act"><button type="button" class="sc-btn pri" data-mem="open" data-id="${it.id}" data-u="${e.uid}">마지막 기억 새기기</button></div>` : ''}
      ${e.will ? row(icon('will'), ok ? `유언 「${L.name(e)}」 이룸` : `유언 ${e.will.n}/${e.will.max}`, ok ? L.gift(e) : `${L.ask(e)} <i>${L.gift(e)}</i>`, `wide ${L.faded(it, e) ? 'off' : ''}`) : ''}`;
  }
  // 태어난 이야기
  function born(it) {
    const t = YD.tale.taleOf(it), a = YD.tale.born(it), gone = it.log.who.filter((e) => e.end).length;
    return `<h3>${it.x && t ? `${t[0]} <small>${t[1]}</small>` : `${YD.tale.KIN[a] || '주인 모를'} 장비`}</h3><p>${it.x && t ? t[2] : YD.tale.storyOf(it)}</p>${RI.risen(it) ? `<p><b>${esc(it.log.rise.say)}</b></p>` : ''}<p class="gb-cnt"><span>처치 <b>${it.log.kills}</b></span>${it.log.who.length ? `<span>주인 <b>${it.log.who.length}</b></span>` : ''}${gone ? `<span>떠나보낸 주인 <b>${gone}</b></span>` : ''}${it.log.back ? `<span>넘긴 고비 <b>${it.log.back}</b></span>` : ''}</p>`;
  }

  function note(it) {
    const r = sel.startsWith('evo:') && roads(it).find((x) => x.k === sel.slice(4)), c = sel.startsWith('m:') && cells(it)[+sel.slice(2)];
    return r ? evo(it, r) : c ? man(it, c) : sel === 'title' ? titles(it) : sel === 'tie' && mate(it) ? tie(it) : sel === 'born' ? born(it) : able(it);
  }
  function draw() {
    const it = GU.item(cur);
    if (!it) return;
    const h = holder(it), f = h && HR.feel(h, it), rs = roads(it), got = (it.log.t || []).length, x = mate(it), l = cells(it), old = document.querySelector('.gb-line'), left = old ? old.scrollLeft : -1, on = (k) => (sel === k ? 'sel' : '');
    const more = `${h ? `<div class="gb-who ${f ? f.k : ''}"><i class="gb-face">${YD.art.head(h)}</i><b>${esc(h.name)}</b></div>` : ''}${x ? `<button type="button" class="sc-pick gb-mate ${on('tie')} ${x.m ? '' : 'far'}" data-gb="tie" aria-label="인연 보기">${x.it ? icon(G.iconOf(x.it)) : '<b>?</b>'}</button>` : ''}`;
    YD.ui.over(`<div class="sc gb ${tone(it)}"><div class="sc-bg"></div>${mat(it, more, true)}<button type="button" class="sc-btn sc-x" data-do="closeHelp">닫기</button>
      <nav class="gb-seals">${rs.map((r) => `<button type="button" class="sc-pick ${r.open ? 'open' : r.pages ? 'shut' : 'dark'} ${r.on ? 'on' : ''} ${r.ready ? 'ready' : ''} ${on('evo:' + r.k)}" data-gb="evo:${r.k}" aria-label="${r.name || '모르는 모습'}">${seal(r.open || r.pages ? r.k : 'none')}${r.ready ? '<u>!</u>' : ''}</button>`).join('')}<button type="button" class="sc-pick tg ${got ? 'open' : 'shut'} ${on('title')}" data-gb="title-all" aria-label="칭호"><span><img class="gb-seal" src="assets/bench/tag.webp" alt=""><b>${got || ''}</b></span></button></nav>
      <div class="gb-side"><header class="gb-hd"><h2 class="sc-h">${esc(G.nameOf(it))}</h2><p class="sc-sub">${kind(it)}</p></header>
      <section class="sc-note gb-note" aria-live="polite"><div class="sc-in">${note(it)}</div></section></div>
      <div class="gb-rope"></div><div class="gb-line"><button type="button" class="sc-pick gb-born ${on('born')}" data-gb="born"><img src="assets/bench/tag.webp" alt=""><b>${it.x ? '사연' : '태생'}</b></button>${l.map((c, i) => frame(it, c, i)).join('')}${l.length ? '' : '<span class="gb-man none"><span class="ph"></span><em>첫 주인</em></span>'}</div></div>`, 'full');
    const s = document.querySelector('.gb-line'), t = s.querySelector('.gb-man.sel');
    spill(); s.scrollLeft = left >= 0 ? left : t ? t.offsetLeft - (s.clientWidth - t.offsetWidth) / 2 : 0;
  }
  // 종이 아래에 더 있으면 알린다
  const spill = () => { const n = document.querySelector('.gb-note .sc-in'), f = () => n.parentNode.classList.toggle('more', n.scrollHeight - n.scrollTop - n.clientHeight > 6); n.onscroll = f; f(); };
  function pick(k) {
    sel = k;
    document.querySelectorAll('.gb [data-gb]').forEach((b) => b.classList.toggle('sel', (b.dataset.gb === 'title-all' ? 'title' : b.dataset.gb) === k && !b.closest('.sc-note')));
    const n = document.querySelector('.gb-note .sc-in'); n.innerHTML = note(GU.item(cur)); n.scrollTop = 0; spill();
  }
  function open(id, t) {
    const it = GU.item(id); cur = id; sel = 'stat';
    if (!it) return;
    if (t === 'evo') { const l = roads(it), r = l.find((x) => x.ready) || l.find((x) => x.on) || l.find((x) => x.pages && !x.open) || l[0]; sel = 'evo:' + r.k; }
    if (t === 'past') sel = it.log.who.length ? 'm:' + (cells(it).length - 1) : 'born';
    draw();
  }

  // ---------- 장비가 달라지는 순간 ----------
  // o: { it, over, up: [전 등급, 뒤 등급], body, acts }
  // two: 짝이 된 다른 장비, was: 전 이름, attr: 겉 태그에 더할 것
  function card(o, cls) {
    return `<div class="sc gb gb-mo ${tone(o.it)} ${cls || ''}" ${o.attr || ''}><div class="sc-bg"></div>${mat(o.it, `${o.two ? `<div class="gb-it">${pic(o.two)}</div>` : ''}${o.more || ''}`).replace('class="gb-mat"', `class="gb-mat ${o.two ? 'duo' : ''}"`)}<div class="gb-side"><header class="gb-hd"><p class="sc-sub">${o.over}</p>${o.was ? `<p class="gb-was">${esc(o.was)} <i>▶</i></p>` : ''}<h2 class="sc-h">${esc(G.nameOf(o.it))}</h2>${o.two ? `<h2 class="sc-h ${tone(o.two)}">${esc(G.nameOf(o.two))}</h2>` : ''}${o.up ? `<p class="gb-rk"><b class="r${o.up[0]}">${gr(o.up[0])}</b><i>▶</i><b class="r${o.up[1]}">${gr(o.up[1])}</b></p>` : ''}</header>
      <section class="sc-note">${o.body}</section><div class="sc-acts">${o.acts}</div></div></div>`;
  }
  const moment = (o, cls) => YD.ui.modal(card(o, cls), 'full');
  const OK = (t) => `<button type="button" class="sc-btn pri" data-t="shutModal">${t}</button>`;
  // 노인의 손에서 깨어났다
  function woke(r) {
    YD.sound.play('perk');
    const sk = G.evoSkill(r.it), was = D.SKILLS[G.BASES[r.it.b].sk[1]];
    moment({ it: r.it, over: '봉인이 깨졌다', more: `<img class="gb-stamp" src="assets/bench/seal_${r.k}.webp" alt="">`, body: `<h3 class="evo-${r.k}">${G.EVO[r.k].name} <small>${G.kindName(r.it)}</small></h3><p class="gb-big">${G.evoText(r.it)}</p>${sk ? `<div class="gb-swap"><p>${icon(G.BASES[r.it.b].sk[1])}<small>${was.name}</small></p><i>▶</i><p>${icon(sk)}<span><b>${D.SKILLS[sk].name}</b><small>${D.SKILLS[sk].desc}</small></span></p></div>` : ''}<p class="gb-talk"><b>노인</b> “${{ demon: '피 냄새를 맡았구먼. 쥔 손이 먼저 물릴 게야.', dark: '불을 끄고 보게. 이쪽을 보고 있지 않나.', holy: '한 사람의 손때가 이만큼 쌓이면 쇠도 정을 붙이지.', divine: '이름이 셋이면 무거울 텐데, 용케 가볍구먼.' }[r.k]}”</p>`, acts: OK('받아 든다') }, 'wake');
  }
  function risen(r) {
    YD.sound.play('perk');
    moment({ it: r.it, over: '장비가 승급했다', up: [r.from, r.to], body: `<p class="gb-big up">${G.statText(r.add.k, r.add.v)}</p>${RI.risen(r.it) ? `<p>${esc(r.it.log.rise.say)}</p>` : ''}<p>이제 +${RI.TOP}까지 강화할 수 있다.</p>`, acts: OK('좋다') });
  }
  // 유품을 되살렸다. then: 쓰던 것을 녹여 바로 장착했으면 물려받는 장면으로 이어진다
  function revived(r, then) {
    const it = r.it, e = it.log.who.filter((x) => x.end || x.grad !== undefined).slice(-1)[0], got = r.aff.map((a) => G.statText(a.k, a.v)).concat(r.sk ? `기술 「${D.SKILLS[r.sk].name}」` : []);
    YD.sound.play('perk');
    moment({ it, over: '유품이 되살아났다', up: [r.from, r.to], body: `${got.length ? `<p class="gb-big up">${got.join('<br>')}</p>` : ''}<p>${josa(esc(e.name), '이', '가')} 남긴 이력은 그대로다.</p>`, acts: '<button type="button" class="sc-btn pri" data-revived>좋다</button>' });
    document.querySelector('[data-revived]').addEventListener('click', () => { YD.ui.closeModal(); if (then) then(); }, { once: true });
  }
  // 대장간에서 만들었거나, 본부에 모셨거나: 부르는 쪽이 글을 정한다
  const got = (it, over, text, acts) => moment({ it, over, body: text || able(it), acts: acts || OK('좋다') });

  // ---------- 전 주인의 마지막 기억 ----------
  const later = new Set(); // 「나중에」를 누른 것: 이 창을 닫을 때까지 다시 묻지 않는다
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
    const full = M.held(it).length >= M.MAX ? M.held(it)[0] : null, left = waiting().length, id = `data-id="${it.id}" data-u="${e.uid}"`;
    const card = (k, over) => { const m = M.MEM[k]; return `<button type="button" class="sc-pick sc-note gb-mem" data-mem="pick" data-v="${k}" ${id}><small>${over}</small>${icon('mem_' + k)}<h3>${m.name}</h3><p>“${m.say}”</p><b class="up">${m.desc}</b></button>`; };
    YD.sound.play('deed');
    YD.ui.modal(`<div class="sc gb gb-rc ${tone(it)}"><div class="sc-bg"></div><figure class="gb-ghost">${YD.art.portrait(who(e))}</figure><div class="gb-gn"><b>${esc(e.name)}</b><small>${place(it, e)}대 주인 · 「${esc(e.end || '')}」에서 쓰러짐</small></div>
      <header class="gb-hd">${pic(it)}<div><p class="sc-sub">전 주인의 마지막 기억${left > 1 ? ` · ${left}개 남음` : ''}</p><h2 class="sc-h">${esc(G.nameOf(it))}</h2></div></header>
      <div class="gb-side"><div class="gb-cards">${card(e.mem.opts[0], '어떻게 쓰러졌나')}${card(e.mem.opts[1], '어떻게 싸웠나')}</div>${full ? `<p class="gb-warn">새로 새기면 ${esc(full.name)}의 기억 「${M.MEM[full.mem.got].name}」은 흐려진다</p>` : '<p class="gb-warn">하나만 새길 수 있다</p>'}
      <div class="sc-acts"><button type="button" class="sc-btn" data-mem="later" ${id}>나중에</button>${full ? `<button type="button" class="sc-btn" data-mem="pass" ${id}>새기지 않고 보내 준다</button>` : ''}</div></div></div>`, 'full');
  }
  function engraved(r) {
    const e = r.e, m = M.MEM[e.mem.got];
    YD.sound.play('perk');
    moment({ it: r.it, over: '기억을 새겼다', more: `<span class="gb-stamp mem">${icon('mem_' + e.mem.got)}</span>`, body: `<h3>${m.name} <small>${esc(e.name)}의 기억</small></h3><p class="gb-big">${m.desc}</p><p class="gb-talk">“${m.say}”</p>${e.will && !L.isDone(e) ? row(icon('will'), `${esc(e.name)}의 유언`, `${L.ask(e)} <i>${L.gift(e)}</i>`, 'wide') : ''}`, acts: '<button type="button" class="sc-btn pri" data-guild="next">간직한다</button>' }, 'wake');
  }

  // ---------- 물려받는 장면 ----------
  // l: 방금 쥔 장비들. 보여 줄 것이 있으면 하나만 보여 주고 참
  function inherit(h, l) {
    const x = l.map((it) => H.heir(h, it)).filter(Boolean).sort((a, b) => YD.legacy.years(b.it) - YD.legacy.years(a.it))[0];
    if (!x) return false;
    const { it, e, nth } = x, f = HR.feel(h, it), due = H.owed(h).find((o) => o.it === it);
    const list = M.held(it).map((o) => `<span>${icon('mem_' + o.mem.got)}${M.MEM[o.mem.got].name}</span>`).concat(L.open(it).slice(0, 1).map((o) => `<span>${icon('will')}${esc(o.name)}의 유언</span>`), due ? [`<span>${foe(H.foeOf(due.e))}${esc(due.e.name)}의 원수</span>`] : []);
    H.meet(h, it); YD.sound.play('perk');
    YD.ui.modal(`<div class="sc gb gb-hr ${tone(it)} ${e.end ? 'late' : ''}"><div class="old" style="background-image:url(assets/scene/${back(e)}.jpg)"></div><div class="new" style="background-image:url(assets/scene/camp.jpg)"></div><i class="gb-seam"></i>
      <figure class="a">${YD.art.portrait(who(e))}</figure><figure class="b">${YD.art.portrait(h)}</figure><p class="gb-nm a"><small>${it.log.who.indexOf(e) + 1}대</small>${esc(e.name)}</p><p class="gb-nm b"><small>${nth}대</small>${esc(h.name)}</p>
      <div class="gb-pass"><i class="gb-glow"></i>${pic(it)}</div><header class="gb-hd"><h2 class="sc-h">${esc(G.nameOf(it))}</h2>${list.length ? `<p class="gb-got">${list.join('')}</p>` : ''}</header>
      <p class="gb-say">${esc(f && f.k !== 'tame' ? f.say : H.say(h, e))}</p><div class="sc-acts"><button type="button" class="sc-btn pri" data-t="shutModal">이어받기</button></div></div>`, 'full');
    return true;
  }

  // ---------- 남은 유언 ----------
  // 지니고 있는 것부터
  const owed = (c) => K.all(c).flatMap((it) => L.open(it).map((e) => ({ it, e, h: K.holder(c, it.id) }))).sort((a, b) => !!b.h - !!a.h || b.e.will.n / b.e.will.max - a.e.will.n / a.e.will.max);
  function wills() {
    const c = camp(), l = owed(c), gone = YD.thief.field(c).reduce((n, it) => n + L.open(it).length, 0);
    YD.ui.modal(`<div class="sc gb gb-wl"><div class="sc-bg"></div><header class="gb-hd"><h2 class="sc-h">남은 유언 ${l.length}</h2><p class="sc-sub">그 장비를 지니고 이루면 ${icon('silver')}${L.PAY.silver} ${icon('ember')}${L.PAY.spark} 명성 ${L.PAY.fame}${gone ? ` · 던전에 두고 온 유언 ${gone}` : ''}</p></header><button type="button" class="sc-btn sc-x" data-t="shutModal">닫기</button>
      <div class="gb-list">${l.map(({ it, e, h }) => `<button type="button" class="sc-pick sc-note ${tone(it)}" data-gear="${it.id}" data-tab="past"><i class="gb-face late">${YD.art.head(who(e))}</i><span><small>${esc(e.name)}의 유언</small><b>${L.ask(e)}</b><small class="up">${L.gift(e)}</small>${bar('', e.will.n, e.will.max)}</span><span class="gb-by">${icon(G.iconOf(it))}<small>${h ? esc(h.name) : '창고'}</small></span></button>`).join('') || '<p class="gb-none">남은 유언이 없다</p>'}</div></div>`, 'full');
  }

  document.addEventListener('click', (ev) => {
    const w = ev.target.closest('[data-will]'), g = ev.target.closest('[data-gear]'), m = ev.target.closest('[data-mem]'), t = ev.target.closest('[data-gb]');
    if (w && camp()) { YD.sound.play('click'); wills(); return; }
    if (g) { YD.sound.play('click'); open(g.dataset.gear, g.dataset.tab); return; }
    if (m) { mem(m.dataset); return; }
    if (!t) return;
    const k = t.dataset.gb, v = t.dataset.v, it = GU.item(cur);
    if (k === 'wear' || k === 'title' || k === 'wake') {
      if (away(it)) return YD.ui.toast(`창고에 있어야 ${k === 'wake' ? '깨울' : '바꿀'} 수 있다`);
      if (k === 'wake') { const r = K.awaken(camp(), cur, v); if (!r.ok) return YD.ui.toast(r.text); YD.ui.closeModal(); U().touch(); woke(r); return; }
      if (k === 'title' && t.classList.contains('on')) return;
      if (k === 'wear') G.choose(it, v); else G.showTitle(it, v);
      YD.sound.play('perk'); U().touch(); draw(); return;
    }
    YD.sound.play('click'); pick(k === 'title-all' ? 'title' : k);
  });
  function mem({ mem: act, v, id, u }) {
    const it = id && GU.item(id), e = it && it.log.who.find((x) => x.uid === u);
    if (act === 'next') { YD.sound.play('click'); remember(true); return; }
    if (act === 'open') { YD.sound.play('click'); YD.ui.closeModal(); recall(it, e); return; }
    if (act === 'later') { later.add(id + u); YD.sound.play('click'); }
    if (act === 'pick') { const r = M.engrave(it, u, v); if (r) { K.all(camp()).includes(it) && camp().roster.forEach(G.sync); U().touch(); engraved(r); } return; }
    if (act === 'pass') { M.engrave(it, u, ''); U().touch(); YD.ui.toast(`${josa(e.name, '을', '를')} 조용히 보내 주었다`); }
    if (!YD.guildUI.next()) YD.ui.closeModal();
  }
  Object.assign(GU, { open, pic, owed, woke, risen, revived, got, remember });
  YD.benchUI = { open, card, pic, big: (it) => { const k = G.iconOf(it) === 'w_musa' ? 'l_musa' : G.iconOf(it); return BIG.has(k) ? `assets/bench/it/${k}.webp` : ''; }, mat, kind, inherit, got, wills, foe, seal };
})(window);
