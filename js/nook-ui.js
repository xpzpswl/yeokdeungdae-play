// 선술집의 벽보, 이름 새기는 집(장비와 비전서), 대장간의 「전설」. 규칙은 camp.js와 gear.js (모양은 style-nook.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { job: null, view: 'main', todo: 'name', evo: null, book: null, notes: false, leg: null }; // view: main 장비 고르기, item 장비 하나, lore 비전서
  const reset = () => Object.assign(S, { job: null, view: 'main', todo: 'name', evo: null, book: null, notes: false, leg: null });
  const SAY = { // 의뢰를 보고 한마디 하는 용병. 앞에 적은 사람부터 찾는다
    trap: { rogue: '함정? 그건 내가 밟기 전에 찾아 줄게. …아마도~?', hook: '덫이라… 배에서 쥐덫은 많이 치워 봤지. 비슷하지 않겠어?' },
    kill: { brawler: '열둘?! 그거 나 혼자 해도 돼? 응? 되지?!', knight: '열둘이라… 세다가 잊어버리지나 않으면 좋겠군.' },
    crit: { tuner: '구경거리라고? 박자만 맞으면 여섯 번쯤이야… 아마도.', archer: '급소만 맞히면 되는 거지…? 보는 사람이 없으면 더 잘할 수 있는데.' },
    elite: { hook: '센 놈 하나만 잡으면 된다는 거지? 난 이게 좋은데.', knight: '센 녀석이 있다는 말이군… 배부터 채우고 가는 게 좋겠다.' },
    clean: { gate: '아무도 안 잃으면 되는 거야? 그건 의뢰가 아니어도 할 건데.', priest: '모두 같이 돌아오기만 하면 된대요. …저는 이게 제일 좋아요.' },
    dark: { lamp: '등불을 아끼라니… 저, 저는 반대예요! …그래도 따라는 갈게요.', rogue: '어두운 데서 더 잘 보이는 사람, 여기 있잖아~? 나 말이야, 나.' },
    look: { archer: '구석구석 다 보고 오라는 거네… 이상한 거 만지지만 않으면 괜찮겠지…?', priest: '아래에 뭐가 있는지 적어 오면 되나 봐요. 글씨는 제가 쓸게요.' },
  };
  const ART = true; // 노인의 그림(assets/scene/npc_old.webp)이 오면 true
  const OLD = { hi: ['어디 보자… 오래 쓴 물건일수록 할 말이 많은 법이지. 하나 올려 보게.', '왔는가. 천천히 고르게, 이름은 한 번 새기면 오래 가거든.'], none: '아직 새길 만한 게 없구먼… 좀 더 들고 다니다 오게나.' };
  const coin = (n) => `<span class="cr-c">${YD.art.icon('silver')}${n}</span>`, say = (t) => (t ? `<p class="hl-say">${t}</p>` : ''), cls = (it) => G.RARE[it.r].cls;
  const wrap = (v, html) => `<div class="fg hl cr nk ${v}">${html}</div>`, foot = (note, btns) => `<div class="fg-foot cr-foot"><p>${note || ''}</p>${btns}</div>`;
  const pips = (n, max) => `<span class="nk-pips" role="img" aria-label="${max}쪽 가운데 ${n}쪽">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

  // ---------- 선술집 ----------
  function tavern(c) {
    const P = YD.purse, PU = YD.purseUI, come = PU.guest(c), b = PU.big(c), l = [...new Set([c.job, ...c.jobs])].filter(Boolean), at = l.includes(S.job) || (S.job === 'big' && b) ? S.job : b ? 'big' : l[0];
    if (come) return come;
    if (!at) return wrap('v-room', '<p class="cr-none">오늘은 붙은 의뢰가 없다.</p>');
    S.job = at;
    const talk = at === 'big' ? PU.SAY[b.id] : SAY[at], men = c.party.map((u) => K.hero(c, u)).filter(Boolean).concat(c.roster), key = Object.keys(talk).find((k) => men.some((h) => h.key === k)), h = men.find((x) => x.key === key) || men[0], mine = c.job === at;
    return wrap('v-room', `${h ? `<div class="hl-big"><span class="fg-sh"></span>${YD.forgeUI.stand(h)}</div>` : ''}${say(key && talk[key])}
      <div class="nk-notes n${l.length + (b ? 1 : 0)}">${PU.note(c, at === 'big')}${l.map((k) => `<button type="button" class="nk-note ${k === at ? 'on' : ''}" data-nk="job" data-v="${k}" aria-pressed="${k === at}"><b>${D.JOBS[k].name}</b><span>${D.JOBS[k].text}</span>${c.job === k ? '<s>맡은 의뢰</s>' : ''}${coin(P.jobPay(c, k))}</button>`).join('')}</div>${PU.face(c)}
      ${foot('', at === 'big' ? PU.act(c) : `<button type="button" class="${mine ? '' : 'main'}" data-t="job" data-v="${at}">${mine ? '의뢰 내려놓기' : c.job ? '이 의뢰로 바꾸기' : '맡기'}</button>`)}`);
  }

  // ---------- 이름 새기는 집 ----------
  const age = (it) => (it.log.who.length ? `${it.log.who.length}대째 · 처치 ${it.log.kills}` : '새것');
  const deep = (it) => K.upMax(it, true) > G.UP_MAX && !YD.rise.risen(it); // 노인만 더 벼릴 수 있는 장비
  function yard(X) {
    const { c } = X, it = S.view === 'item' && K.all(c).find((x) => x.id === X.cur);
    if (S.view === 'lore') return lore(c);
    if (it) return item(X, it);
    S.view = 'main';
    const wake = (x) => +!!G.ready(x, c.lore).length, l = K.all(c).filter((x) => x.r >= 3 || x.log.who.length).sort((a, b) => wake(b) - wake(a) || b.r - a.r || b.log.kills - a.log.kills), got = Object.keys(YD.lore.BOOK);
    return wrap(`v-room ${ART ? '' : 'alone'}`, `${ART ? '<img class="ms-npc old" src="assets/scene/npc_old.webp" alt="" draggable="false">' : ''}${say(l.length ? OLD.hi[c.trips % 2] : OLD.none)}
      <div class="fg-cards nk-gears">${l.map((x) => `<button type="button" class="fg-card ${cls(x)} ${x.broken ? 'broken' : ''}" data-t="item" data-v="${x.id}">${wake(x) ? '<i class="fg-new">깨울 수 있다</i>' : ''}${YD.art.icon(G.iconOf(x))}<strong>${esc(x.nick ? `「${x.nick}」` : G.nameOf(x))}</strong><span>${age(x)}</span></button>`).join('')}</div>
      <button type="button" class="fg-card nk-lore" data-nk="lore">${YD.art.icon('book')}<strong>비전서</strong><span>모은 쪽 ${got.reduce((s, k) => s + (c.lore[k] || 0), 0)} / ${got.reduce((s, k) => s + YD.lore.max(k), 0)}</span></button>`);
  }
  function item(X, it) {
    const { c } = X, h = K.holder(c, it.id), o = G.BASES[it.b], roads = G.roads(it, c.lore), ready = roads.filter((r) => r.ready), can = it.r >= 3, max = K.upMax(it, true), old = deep(it);
    if (S.todo === 'name' && !can && ready.length) S.todo = 'wake';
    let body, go = '';
    if (S.todo === 'name') {
      body = can ? `<p class="nk-name"><label for="gName">새길 이름</label><input id="gName" maxlength="10" autocomplete="off" value="${esc(it.nick || '')}" placeholder="열 글자까지"></p>` : '<p>영웅 등급부터 이름을 새길 수 있다.</p>';
      if (can) go = '<button type="button" class="main" data-t="name">새기기</button>';
    } else if (S.todo === 'wake') {
      const r = ready.find((x) => x.k === S.evo) || ready[0];
      if (r) { const n = K.need.wake(r.k); S.evo = r.k; body = `<p class="big">${ready.map((x) => `<button type="button" class="nk-evo evo-${x.k} ${x === r ? 'sel' : ''}" data-nk="evo" data-v="${x.k}" aria-pressed="${x === r}">${x.name} ${x.kind}</button>`).join('')}${r.effect.split(', ').map((t) => `<span class="${/−/.test(t) ? 'loss' : 'up'}">${t}</span>`).join('')}</p><p>${X.need(n)}</p>`; go = `<button type="button" class="main" data-nk="wake" aria-disabled="${!K.has(c, n)}">깨우기</button>`; } else body = '<p>비전서를 모으고 이력을 더 쌓으면 깨울 수 있다.</p>';
      go = `<button type="button" data-gear="${it.id}" data-tab="evo">진화 보기</button>${go}`;
    } else if (!old) body = '<p>노인은 깨운 영웅·전설 장비만 벼려 준다.</p>';
    else if (it.up < G.UP_MAX) body = `<p>대장간에서 +${G.UP_MAX}까지 강화하면 그다음은 노인이 벼려 준다.</p>`;
    else if (it.up >= max) body = '<p>더 벼릴 수 없다.</p>';
    else { const n = K.need.up(it); body = `<p class="big">+${it.up} <u>▶</u> +${it.up + 1} <span>성공 ${K.chance(c, it)}%</span></p><p>${X.need(n)}<span class="down">실패하면 재료만 잃는다</span></p>`; go = `<button type="button" class="main" data-t="up" aria-disabled="${!K.has(c, n)}">맡기기</button>`; }
    const act = (k, i, t, s, dim) => `<button type="button" class="${S.todo === k ? 'on' : ''} ${dim ? 'dim' : ''}" data-nk="todo" data-v="${k}" aria-pressed="${S.todo === k}">${YD.art.icon(i)}<b>${t}</b><small>${s}</small></button>`;
    return wrap('v-man', `<div class="fg-pic ${cls(it)} ${it.log.evo ? 'evo-' + it.log.evo : ''}">${YD.forgeUI.big(it)}</div><div class="nk-in"><small>${YD.gearUI.named(it)}${G.RARE[it.r].name} ${G.ofWho(G.baseOf(it), 1)}${G.SLOT[o.slot]} · ${age(it)}${h ? ` · ${YD.util.josa(h.name, '이', '가')} 쓰는 중` : ''}</small><h3 class="${cls(it)}">${esc(G.nameOf(it))}</h3>
      <div class="fg-acts">${act('name', 'c_quill', '이름 새기기', can ? (it.nick ? '다시 새기기' : '아직 없다') : '영웅부터', !can)}${act('wake', 'ember', '깨우기', ready.length ? '깨울 수 있다' : '아직 못 한다', !ready.length)}${act('up', 'w_iron', '강화 맡기기', !old ? '아직 못 한다' : it.up >= max ? '다 올렸다' : `+${it.up}`, !old || it.up < G.UP_MAX || it.up >= max)}<button type="button" data-gear="${it.id}" data-tab="past">${YD.art.icon('blueprint')}<b>이력 보기</b><small>${it.log.who.length ? `${it.log.who.length}대째` : '없음'}</small></button></div>
      <div class="fg-do">${body}</div></div>${foot('', `<button type="button" data-nk="main">취소</button>${go}`)}`);
  }
  // 비전서 네 권. 모은 쪽만큼 조건이 드러난다
  function lore(c) {
    const Lo = YD.lore, ks = Object.keys(Lo.BOOK), at = S.book || ks.find((k) => c.lore[k]) || ks[0], n = c.lore[at] || 0, max = Lo.max(at), got = Lo.TITLES.filter((k) => c.lore[k]);
    const v = (it) => G.reqs(it, at).slice(0, n).reduce((s, q) => s + q.n / q.max, 0), it = n ? K.all(c).filter((x) => x.log.who.length && !G.opened(x).includes(at)).sort((a, b) => v(b) - v(a))[0] : null;
    const rows = n ? G.reqs(it || { b: 'w_great', r: 0, up: 0, log: { who: [], kills: 0, back: 0 } }, at).slice(0, n) : [];
    const body = S.notes ? `<div class="nk-t">${Lo.TITLES.map((k) => (c.lore[k] ? `<p><b>${G.TITLE[k].name}</b> ${G.titleAsk(k)} ${G.titleMax(k)} · <span class="up">${G.sumText(G.TITLE[k].mod)}</span></p>` : '<p class="dim">? ? ?</p>')).join('')}</div>`
      : !n ? '<p>아직 한 쪽도 못 찾았다. 던전의 주인과 강적이 갖고 있다.</p>'
        : `<p class="big"><b class="evo-${at}">「${G.EVO[at].name}」 장비로 깨운다</b>${n >= max ? `<span class="up">무기 ${G.sumText(G.EVO[at].w)}</span>` : ''}</p><p>${rows.map((q) => `<span class="${it && q.n >= q.max ? 'up' : 'wait'}">${it && q.n >= q.max ? '✔ ' : ''}${q.ask} ${it ? `${q.n} / ${q.max}` : q.max}</span>`).join('')}${n < max ? `<span class="nk-dim">? ? ? 못 찾은 쪽 ${max - n}</span>` : ''}</p>${it ? `<p><button type="button" class="nk-near" data-gear="${it.id}" data-tab="evo">가장 가까운 장비: ${esc(G.nameOf(it))}</button></p>` : ''}`;
    return wrap(`v-man v-lore ${S.notes ? 'v-notes' : ''}`, `<div class="nk-books">${ks.map((k) => { const m = c.lore[k] || 0; return `<button type="button" class="fg-card evo-${k} ${m ? '' : 'none'} ${k === at && !S.notes ? 'on' : ''}" data-nk="book" data-v="${k}" aria-pressed="${k === at && !S.notes}">${YD.art.icon('book')}<strong>${m ? Lo.BOOK[k] : '? ? ?'}</strong>${pips(m, Lo.max(k))}</button>`; }).join('')}</div><div class="fg-do">${body}</div>
      ${foot('', `<button type="button" data-nk="notes" aria-pressed="${S.notes}">칭호 쪽지 ${got.length} / ${Lo.TITLES.length}</button><button type="button" class="main" data-nk="main">돌아가기</button>`)}`);
  }

  // ---------- 대장간의 「전설」 ----------
  function legend(X) {
    const { c } = X, who = (x) => G.NAMED[x].only, here = (x) => c.roster.some((h) => h.key === who(x)), ks = Object.keys(G.LEGEND).sort((p, q) => here(q) - here(p)), /* 내 용병이 쓸 수 있는 것부터 */ kind = (x) => { const o = G.baseOf({ x, b: G.NAMED[x].b }); return `${G.ofWho(o)}${G.SLOT[o.slot]}`; };
    if (S.leg) {
      const x = S.leg, n = K.need.legend(x), own = G.NAMED[x];
      return `<div class="fg v-item v-make nk-leg"><div class="fg-pic r4">${YD.art.icon(x)}</div><div class="fg-it"><small>전설 · ${kind(x)}</small><h3 class="r4">${own.name} <small>${own.aka}</small></h3><div class="fg-do"><p><b>고유 효과</b></p><p>${own.desc}</p></div><div class="nk-need">${X.need(n)}</div></div>
        ${foot('', `<button type="button" data-nk="tale">사연 읽기</button><button type="button" data-nk="leg">취소</button><button type="button" class="main" data-t="legend" data-v="${x}" aria-disabled="${!K.has(c, n)}">만들기</button>`)}</div>`;
    }
    return `<div class="fg v-make v-plans nk-legs"><div class="fg-cards">${ks.map((x) => { const n = G.LEGEND[x], ok = K.has(c, K.need.legend(x)); return `<button type="button" class="fg-card r4 ${ok ? 'can' : ''}" data-nk="leg" data-v="${x}">${ok ? '<i class="fg-new">제작 가능</i>' : ''}${YD.art.icon(x)}<strong>${G.NAMED[x].name}</strong><span>${D.HEROES[who(x)].role}</span><em>${Object.keys(n).map((m) => `<span class="${(c.mat[m] || 0) < n[m] ? 'down' : ''}">${YD.art.icon(G.MAT[m].ico)}${n[m]}</span>`).join('')}</em></button>`; }).join('')}</div></div>`;
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-nk]'), c = YD.townUI.campaign;
    if (!t || !c) return;
    const { nk: act, v } = t.dataset;
    if (act === 'wake') { const r = K.awaken(c, YD.townUI.cur, S.evo); if (!r.ok) return YD.ui.toast(r.text); YD.townUI.touch(); return YD.gearUI.woke(r); }
    YD.sound.play('click');
    if (act === 'tale') return YD.ui.over(`<h2>${G.NAMED[S.leg].name}</h2>${YD.gearUI.tale({ x: S.leg })}<div class="row"><button type="button" class="main" data-do="closeHelp">닫기</button></div>`, 'wide');
    ({ job() { S.job = v; }, main() { S.view = 'main'; S.notes = false; }, lore() { S.view = 'lore'; }, todo() { S.todo = v; }, evo() { S.evo = v; }, book() { S.book = v; S.notes = false; }, notes() { S.notes = !S.notes; }, leg() { S.leg = v || null; } })[act]();
    YD.townUI.touch();
  });
  YD.nookUI = { S, reset, tavern, yard, legend, SAY, OLD };
})(window);
