// 대장간의 「장비」: 용병을 세워 두고 칸을 눌러 카드로 고른다. 화면 넷(main 용병, pick 칸 고르기, item 장비 하나, store 창고)과 「만들기」(make). 규칙은 camp.js (모양은 style-forge.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp, { josa } = YD.util;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { view: 'main', slot: 'w', back: 'main', todo: '', aff: 0, kind: 'all', about: false, tidy: false, mk: false, plus: false };
  const NAME = { w: '무기', a: '방어구', c: '장신구' }, slotOf = (it) => G.BASES[it.b].slot, cls = (it) => G.RARE[it.r].cls;
  const title = (it) => esc(it.nick ? `「${it.nick}」${it.up ? ` +${it.up}` : ''}` : G.nameOf(it));
  const reset = () => Object.assign(S, { view: 'main', todo: '', about: false, tidy: false, mk: false, plus: false });

  // ---------- 그림 ----------
  // 서 있는 모습. 무기를 따로 그린 네 직업은 지금 장착한 무기를 든다
  function stand(h) {
    const R = root.RIG, w = h.gear.w;
    return w && !w.broken && R && R.can(h.key, w.b) && !YD.lab.skinOf(YD.townUI && YD.townUI.campaign, h) ? R.GLOW + R.rig(w.b, 'idle', w.r, h.key) : YD.art.portrait(h);
  }
  const big = (it) => (root.RIG && root.RIG.ART.has(it.b) && !it.x ? `<img src="assets/arms/${it.b}${it.r ? '_' + it.r : ''}.webp" alt="">` : YD.art.icon(G.iconOf(it)));
  const old = (h, s) => (s === 'c' ? '빈 칸' : `낡은 ${NAME[s]}`);
  const bare = (h, s) => YD.art.icon(s === 'w' ? { guard: 'w_great', blade: 'w_sickle' }[G.lineOf(h.key)] || (Object.keys(G.BASES).find((b) => G.BASES[b].slot === 'w' && G.BASES[b].line === G.lineOf(h.key))) : s === 'a' ? (Object.keys(G.BASES).find((b) => G.BASES[b].slot === 'a' && G.BASES[b].line === G.lineOf(h.key))) : 'c_coin');
  const dmg = (h) => `피해 ${YD.lab.armDmg(h).map((v) => Math.round(v)).join('–')}`;
  const line = (h, s) => { const it = h.gear[s]; return s === 'w' && !(it && it.broken) ? dmg(h) : it ? G.lines(it)[0] || '' : s === 'c' ? '눌러서 고르기' : '능력 없음'; };

  // ---------- 용병 ----------
  function main(X) {
    const { c, h } = X;
    if (!h) return '<p class="empty">용병이 없다. 부두에서 고용하자.</p>';
    const slot = (s) => { const it = h.gear[s], up = K.better(c, h.uid, s); return `<button type="button" class="fg-slot s-${s} ${it ? cls(it) : 'none'}" data-t="slot" data-v="${s}"><span class="fg-i">${it ? YD.art.icon(G.iconOf(it)) : bare(h, s)}</span><span><small>${NAME[s]}</small><b>${it ? title(it) : old(h, s)}</b><em>${line(h, s)}</em></span>${up ? '<i class="fg-new">더 좋은 것</i>' : ''}</button>`; };
    const any = ['w', 'a', 'c'].some((s) => K.better(c, h.uid, s)), team = c.party.map((u) => K.hero(c, u)).filter(Boolean), all = team.concat(c.roster.filter((x) => !c.party.includes(x.uid)));
    return `<div class="fg-l">${slot('w')}${slot('a')}</div><div class="fg-r">${slot('c')}<button type="button" class="main" data-t="auto" aria-disabled="${!any}">자동 장착</button><button type="button" class="fg-bag" data-t="store">창고 <b>${c.bag.length}</b> / ${K.BAG}</button></div>
      <button type="button" class="fg-man" data-t="about" aria-label="${h.name} 소개"><span class="fg-sh"></span>${stand(h)}</button><p class="fg-name">${h.name} <small>${c.cap === h.uid ? '단장 · ' : ''}${h.role}</small></p>
      ${S.about ? `<div class="fg-about">${X.passive(h)}${YD.gearUI.mood(h)}</div>` : ''}
      <div class="fg-faces" style="--n:${all.length}">${all.map((x) => `<button type="button" class="fg-face ${x === h ? 'on' : ''} ${x.away ? 'off' : ''}" data-t="who" data-v="${x.uid}" aria-label="${x.name}, ${x.role}" aria-pressed="${x === h}">${YD.art.head(x)}${['w', 'a', 'c'].some((s) => K.better(c, x.uid, s)) ? '<i></i>' : ''}</button>`).join('')}</div>`;
  }

  // ---------- 칸 하나를 카드로 ----------
  const options = (c, h, s) => c.bag.filter((it) => slotOf(it) === s && (s === 'c' || G.BASES[it.b].line === G.lineOf(h.key))).sort((a, b) => (a.broken ? 1 : 0) - (b.broken ? 1 : 0) || K.liking(h, b) - K.liking(h, a));
  function pick(X) {
    const { c, h } = X, s = S.slot, now = h.gear[s], l = options(c, h, s), at = l.find((it) => it.id === X.cur) || null, top = K.better(c, h.uid, s);
    const card = (it) => {
      const on = it === at, all = it && !it.broken ? YD.gearUI.diff(h, it) : [], mean = all.find(([t]) => /^평균 피해/.test(t)), d = all.filter((q) => q !== mean), most = s === 'w' ? 3 : 4, few = d.slice(0, d.length > most ? most - 1 : most);
      const cur = !it, x = it || now, tell = cur ? (now ? G.lines(now).slice(0, 4).map((t) => `<b>${t}</b>`).join('') : `<b>${line(h, s) === '눌러서 고르기' ? '아무것도 없다' : line(h, s)}</b>`) : it.broken ? '<b class="down">부서졌다</b>' : (s === 'w' ? `<b class="${mean ? (mean[1] ? 'up' : 'down') : ''}">${dmg({ key: h.key, gear: { w: it } })}</b>` : '') + few.map(([t, ok]) => `<b class="${ok ? 'up' : 'down'}">${t}</b>`).join('') + (d.length > most ? `<small>외 ${d.length - few.length}개</small>` : '') || '<b>달라지는 것이 없다</b>';
      return `<button type="button" class="fg-card ${x ? cls(x) : 'none'} ${on || (cur && !at) ? 'on' : ''} ${it && it.broken ? 'broken' : ''}" data-t="card" data-v="${it ? it.id : ''}" aria-pressed="${on || (cur && !at)}"><i>${cur ? '지금' : G.RARE[it.r].name}</i>${it && it === top ? '<i class="fg-new">추천</i>' : ''}${x ? YD.art.icon(G.iconOf(x)) : bare(h, s)}<strong>${x ? title(x) : old(h, s)}</strong><span>${tell}</span></button>`;
    };
    let say = '';
    if (at && s !== 'c' && !at.broken) { const a = YD.gearUI.skillsNow(h, s), b = G.skillsOf(at), nm = (q) => q.map((k) => D.SKILLS[k].name).join(', '), out = a.filter((k) => !b.includes(k)), got = b.filter((k) => !a.includes(k)); say = `${got.length ? `<span class="up">새 기술: ${nm(got)}</span>` : ''}${out.length ? `<span class="down">잃는 기술: ${nm(out)}</span>` : ''}`; }
    else if (!at && !l.length) say = '<span>바꿀 장비가 창고에 없다</span>';
    const x = at || now;
    return `<div class="fg-side"><span class="fg-sh"></span>${stand(h)}<p class="fg-name">${h.name}</p></div><h3>${NAME[s]} 고르기</h3><div class="fg-cards">${card(null)}${l.map(card).join('')}</div>
      <div class="fg-foot"><p>${say}</p><button type="button" data-t="back">취소</button>${x ? `<button type="button" class="${at && !at.broken ? '' : 'main'}" data-t="look" data-v="${x.id}">자세히</button>` : ''}${at ? (at.broken ? '' : '<button type="button" class="main" data-t="on">장착하기</button>') : now ? '<button type="button" data-t="off">해제하기</button>' : ''}</div>`;
  }

  // ---------- 장비 하나: 고치고 벼린다 ----------
  const plus = (it) => { const n = JSON.parse(JSON.stringify(it)); n.up++; const a = G.lines(it); return G.lines(n).filter((t) => !a.includes(t)).slice(0, 2).join(' · '); };
  // 지금 무엇을 할 수 있는가: [열쇠, 그림, 이름, 작은 글, 막힌 까닭]
  function works(X, it, worn) {
    const { c } = X, shut = c.trips < K.WORK.up ? '탐험을 두 번 마치면 열린다' : '', R = YD.rise, l = [];
    if (it.broken) l.push(['fix', 'w_iron', '수리하기', '다시 쓸 수 있다', '']);
    else if (!shut && it.up >= K.upMax(it) && R.ready(it)) l.push(['rise', 'w_iron', '승급하기', `${G.RARE[it.r].name} → ${G.RARE[it.r + 1].name}`, '']);
    else {
      const full = it.up >= K.upMax(it), why = shut || (full ? (K.upMax(it, true) > it.up ? `대장장이: “이 ${G.kindName(it)}은…! 나는 이걸 더 강화할 수 없네. 내 능력 밖이야. 이름 새기는 집의 노인을 찾아가 보게.”` : R.road(it) ? '끝까지 강화했다. 함께 더 싸워 세월을 채우면 승급할 수 있다.' : it.r === 3 && !R.risen(it) && it.up < 7 ? '대장간에서는 끝까지 강화했다. 오래 쓰면 더 갈 길이 있다.' : '끝까지 강화했다.') : '');
      l.push(['up', 'w_iron', '강화하기', shut ? '아직 못 한다' : full ? '끝까지 했다' : `성공 ${K.CHANCE[it.up]}%`, why]);
    }
    if (it.aff.length && !it.broken) l.push(['roll', 'm_spark', '옵션 바꾸기', `옵션 ${it.aff.length}개`, shut]);
    if (!(it.r === 4 || it.nick)) l.push(['scrap', 'm_scrap', '분해하기', worn ? '쓰는 중' : '재료를 얻는다', worn ? '먼저 해제해야 분해할 수 있다.' : '']);
    return l;
  }
  const ico = (k) => YD.art.icon(G.MAT[k] ? G.MAT[k].ico : k);
  function item(X) {
    const { c, h } = X, it = X.cur && K.item(c, X.cur);
    if (!it) { S.view = 'main'; return main(X); }
    const by = K.holder(c, it.id), l = works(X, it, by), at = l.find((w) => w[0] === S.todo) || l[0], n = it.log.who.length;
    S.todo = at ? at[0] : '';
    let body = '', can = true;
    if (at && at[4]) { body = `<p>${at[4]}</p>`; can = false; }
    else if (at) {
      const cost = { up: K.need.up, rise: K.need.rise, fix: K.need.fix, roll: K.need.roll }[at[0]], k = cost && cost(it); can = !k || K.has(c, k);
      const more = plus(it);
      body = { up: () => `<p class="big">+${it.up} <u>▶</u> +${it.up + 1} <span class="up">${more}</span></p><p>${X.need(k)}${K.CHANCE[it.up] < 100 ? '<span class="down">실패하면 재료만 잃는다</span>' : ''}</p>`,
        rise: () => `<p class="big"><span class="${cls(it)} rk">${G.RARE[it.r].name}</span> <u>▶</u> <span class="${G.RARE[it.r + 1].cls} rk">${G.RARE[it.r + 1].name}</span></p><p>${X.need(k)}</p>`,
        fix: () => `<p class="big">부서진 장비를 되살린다</p><p>${X.need(k)}</p>`,
        roll: () => { S.aff = Math.min(S.aff, it.aff.length - 1); return `<p class="fg-affs">${it.aff.map((a, i) => `<button type="button" class="${i === S.aff ? 'sel' : ''}" data-t="aff" data-v="${i}" aria-pressed="${i === S.aff}">${G.statText(a.k, a.v)}</button>`).join('')}</p><p>${X.need(k)}<span>고른 옵션이 다른 것으로 바뀐다</span></p>`; },
        scrap: () => `<p class="big">장비를 없애고 재료를 얻는다</p><p><span class="up">${G.matText(K.yieldOf(it))}</span>${n ? '<span class="down">이력도 함께 사라진다</span>' : ''}</p>` }[at[0]]();
    }
    const wear = !by && h && G.fits(h, it), full = G.lines(it);
    return `<div class="fg-pic ${cls(it)} ${it.log.evo ? 'evo-' + it.log.evo : ''}">${big(it)}</div><div class="fg-it"><small>${YD.gearUI.named(it)}${YD.gearUI.kin(it)}${G.RARE[it.r].name} ${G.BASES[it.b].line ? G.LINES[G.BASES[it.b].line].name.replace(/^방어$/, slotOf(it) === 'a' ? '' : '방어') + ' ' : ''}${NAME[slotOf(it)]}${by ? ` · ${josa(by.name, '이', '가')} 쓰는 중` : ''}</small><h3 class="${cls(it)}">${title(it)}</h3><p class="fg-st">${full.slice(0, 4).map((t) => `<b>${t}</b>`).join('')}${full.length > 4 ? `<small>외 ${full.length - 4}개</small>` : ''}</p>
      <div class="fg-acts">${l.map(([k, i, t, s, no]) => `<button type="button" class="${S.todo === k ? 'on' : ''} ${no ? 'dim' : ''}" data-t="todo" data-v="${k}" aria-pressed="${S.todo === k}">${ico(i)}<b>${t}</b><small>${s}</small></button>`).join('')}<button type="button" data-gear="${it.id}" data-tab="stat">${ico('blueprint')}<b>기술·이력</b><small>${n ? `${n}대째` : '새것'}</small></button></div>
      ${at ? `<div class="fg-do">${body}</div>` : ''}</div><div class="fg-foot"><p></p><button type="button" data-t="back">취소</button>${wear ? `<button type="button" data-t="on">${h.name}에게 장착하기</button>` : ''}${at && !at[4] ? `<button type="button" class="main" data-t="go" aria-disabled="${!can}">진행</button>` : ''}</div>`;
  }

  // ---------- 창고 ----------
  function store(X) {
    const { c } = X, l = c.bag.filter((it) => S.kind === 'all' || slotOf(it) === S.kind).sort((a, b) => 'wac'.indexOf(slotOf(a)) - 'wac'.indexOf(slotOf(b)) || G.worth(b) - G.worth(a));
    return `<div class="fg-bar"><h3>창고 ${c.bag.length} / ${K.BAG}</h3>${[['all', '전체']].concat(Object.entries(NAME)).map(([k, t]) => `<button type="button" class="${S.kind === k ? 'sel' : ''}" data-t="kind" data-v="${k}" aria-pressed="${S.kind === k}">${t}</button>`).join('')}</div>
      <div class="fg-grid">${l.map((it) => `<button type="button" class="${cls(it)}" data-t="look" data-v="${it.id}"><span class="fg-i">${YD.art.icon(G.iconOf(it))}</span><span><b>${title(it)}</b><em>${G.BASES[it.b].line ? G.LINES[G.BASES[it.b].line].name : '누구나'} · ${it.broken ? '부서졌다' : G.lines(it)[0]}</em></span></button>`).join('') || '<p class="empty">비어 있다. 던전에서 찾거나 만들자.</p>'}</div>
      <div class="fg-foot">${S.tidy ? `<p>이력이나 이름이 있는 장비는 남긴다</p><button type="button" data-t="junk" data-v="0">${X.once('junk0', '일반만 분해')}</button><button type="button" data-t="junk" data-v="1">${X.once('junk1', '고급까지 분해')}</button><button type="button" data-t="tidy">그만두기</button>` : `<p></p>${c.trips >= K.WORK.craft && c.bag.length ? '<button type="button" data-t="tidy">한꺼번에 분해</button>' : ''}<button type="button" class="main" data-t="back">돌아가기</button>`}</div>`;
  }

  // ---------- 만들기: 도면을 카드로 고르고, 고른 것 하나를 만든다 ----------
  const statsOf = (o) => (o.dmg ? [`피해 ${o.dmg.join('–')}`] : []).concat(Object.keys(o.mod || {}).map((k) => G.statText(k, o.mod[k])));
  function make(X) {
    const { c, l } = X, o = X.base && G.BASES[X.base], ok = (b, p) => K.has(c, K.need.craft(b, p));
    if (S.mk && o) {
      const way = (p, name, odds) => `<button type="button" class="${S.plus === p ? 'on' : ''}" data-t="plus" data-v="${p ? 1 : ''}" aria-pressed="${S.plus === p}"><b>${name}</b><span class="fg-odds">${odds.map(([r, n]) => `<i class="r${r}">${G.RARE[r].name} ${n}%</i>`).join('')}</span>${X.need(K.need.craft(X.base, p))}</button>`;
      return `<div class="fg v-item v-make"><div class="fg-pic r0">${big({ b: X.base, r: 0 })}</div><div class="fg-it"><small>${o.line ? `${G.LINES[o.line].name.replace(/^방어$/, o.slot === 'a' ? '' : '방어')} ` : ''}${NAME[o.slot]} · ${o.line ? G.LINES[o.line].jobs.map((k) => D.HEROES[k].role).join(', ') : '누구나'}</small><h3 class="r0">${o.name}</h3><p class="fg-st">${statsOf(o).map((t) => `<b>${t}</b>`).join('')}${(o.sk || []).length ? `<small>기술: ${o.sk.map((k) => D.SKILLS[k].name).join(', ')}</small>` : ''}</p>
        <div class="fg-ways">${way(false, '그냥 만들기', [[1, 66], [2, 29], [3, 5]])}${way(true, '불씨 더하기', [[2, 68], [3, 32]])}</div></div>
        <div class="fg-foot"><p></p><button type="button" data-t="base" data-v="">취소</button><button type="button" class="main" data-t="craft" data-v="${S.plus ? 1 : ''}" aria-disabled="${!ok(X.base, S.plus)}">만들기</button></div></div>`;
    }
    const card = (b) => { const x = G.BASES[b], can = ok(b), m = G.matOf(x.from); return `<button type="button" class="fg-card fg-plan ${can ? 'can' : 'none'}" data-t="base" data-v="${b}"><i>${NAME[x.slot]}</i>${can ? '<i class="fg-new">제작 가능</i>' : ''}${YD.art.icon(b)}<strong>${x.name}</strong><span>${statsOf(x).slice(0, 2).map((t) => `<b>${t}</b>`).join('') || `<b>${(x.sk || []).map((k) => D.SKILLS[k].name).join(', ')}</b>`}<em class="${(c.mat[m] || 0) < 3 ? 'down' : ''}">${ico(m)}${c.mat[m] || 0} / 3</em></span></button>`; };
    return `<div class="fg v-make v-plans"><div class="fg-bar">${Object.keys(G.LINES).map((k) => [k, G.LINES[k].name]).concat([['c', '장신구']]).map(([k, n]) => `<button type="button" class="${k === X.line ? 'sel' : ''}" data-t="line" data-v="${k}" aria-pressed="${k === X.line}">${n}</button>`).join('')}</div>
      <div class="fg-cards">${l.map(card).join('')}${X.unknown ? `<p class="fg-card fg-plan none fg-q"><b>?</b><strong>모르는 도면 ${X.unknown}장</strong><span>더 깊은 곳에서 재료를 찾으면 알게 된다</span></p>` : ''}</div></div>`;
  }

  function show(X) {
    if (!X.h && S.view !== 'store') S.view = 'main';
    return `<div class="fg v-${S.view}">${{ main, pick, item, store }[S.view](X)}</div>`;
  }
  YD.forgeUI = { S, stand, big, bare, show, make, reset, options };
})(window);
