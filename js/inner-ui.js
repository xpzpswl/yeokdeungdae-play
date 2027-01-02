// 본부 안쪽 창: 공동 유산(벽감 셋), 명성과 깃발(깃발 걸이), 기록의 벽(초상 액자), 지난 이야기(책). 규칙은 legacy.js와 guild.js. (모양은 style-inner.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp, L = YD.legacy, U = YD.guild, ST = YD.stageUI, { josa } = YD.util, { esc } = ST, camp = () => YD.townUI.campaign;
  const XS = [0.194, 0.498, 0.802]; // 벽감 셋의 가운데 (그림의 가로)
  const SHUT = '<button type="button" class="sc-btn sc-x" data-t="shutModal">닫기</button>', name = (it) => esc(it.nick ? `「${it.nick}」` : G.nameOf(it));
  const scene = (cls, img, title, sub, html) => ST.scene(`in ${cls}`, `assets/scene/${img}.webp`, `${ST.head(title, sub)}${html}${SHUT}`);
  // 같은 창이면 속만 갈아 끼운다. 옆으로 굴린 자리는 그대로 둔다
  function put(cls, html) {
    const el = document.querySelector(`#modal .${cls}`); if (!el) return YD.ui.modal(html, 'full');
    const was = [...el.querySelectorAll('[data-keep]')].map((x) => [x.scrollLeft, x.scrollTop]); el.outerHTML = html;
    document.querySelectorAll(`#modal .${cls} [data-keep]`).forEach((x, i) => { if (was[i]) [x.scrollLeft, x.scrollTop] = was[i]; });
  }

  // ---------- 공동 유산 ----------
  let pick = null; // 모실 장비를 고르는 중이면 그 장비의 id
  // 두 종족의 저울: 1부를 마친 뒤부터 보인다. 무엇에 쓰이는지는 적지 않는다
  function scale(c) {
    if (!YD.chapter.order.every((k) => YD.chapter.seen(c, k))) return '';
    const s = YD.tale.scale(K.all(c).concat(L.all(c))), sum = s.sky + s.dem, t = sum ? ((s.dem - s.sky) / sum) * 16 : 0, y = Math.round(Math.sin((t * Math.PI) / 180) * 260) / 10, num = (n) => (n % 1 ? n.toFixed(1) : n);
    return `<div class="in-scale" aria-label="천족의 세월 ${num(s.sky)}, 악마족의 세월 ${num(s.dem)}"><b class="sky">천족 ${num(s.sky)}</b><svg viewBox="0 0 80 40" aria-hidden="true"><path d="M40 6V35M30 36H50"/><path d="M14 ${10 - y}L66 ${10 + y}"/><path class="sky" d="M14 ${10 - y}l-8 13h16z"/><path class="dem" d="M66 ${10 + y}l-8 13h16z"/></svg><b class="dem">악마족 ${num(s.dem)}</b></div>`;
  }
  function heir() {
    const c = camp(), on = L.active(c).map((x) => x.id), l = L.all(c), n = L.seats(c), can = L.ready(c, K); if (pick && !can.some((it) => it.id === pick)) pick = null;
    const at = (i, h) => `style="--x:${XS[i]}"${h || ''}`, it1 = pick && can.find((it) => it.id === pick), near = !can.length && K.all(c).filter((it) => !it.broken && it.log.who.length).sort((a, b) => L.years(b) - L.years(a))[0];
    const cell = (i) => {
      const it = l[i] || (i === l.length && it1), no = i >= n;
      const box = no ? `<div class="in-n lock" ${at(i)}>${YD.art.icon('latch')}</div>` : it ? `<button type="button" class="sc-pick in-n r${it.r} ${it === it1 ? 'ghost' : ''}" ${at(i)} ${it === it1 ? 'disabled' : `data-gear="${it.id}" data-tab="past"`} aria-label="${esc(G.nameOf(it))} 이력 보기">${YD.benchUI.pic(it)}</button>` : `<button type="button" class="sc-pick in-n none" ${at(i)} data-inner="pick" aria-label="모실 장비 고르기"><b>+</b></button>`;
      if (pick) return it ? box : '';
      if (no) return `${box}<div class="in-p" ${at(i)}><p>본부를 넓히면 열린다</p></div>`;
      if (!it) return `${box}<div class="in-p" ${at(i)}>${can.length ? '<p>오래 싸운 장비를 모시면 모두를 돕는다</p><button type="button" class="sc-btn pri" data-inner="pick">모시기</button>' : `<p>세월 ${L.AT[0]}부터 모실 수 있다${near ? `<small>${name(near)} ${L.years(near)} / ${L.AT[0]}</small>` : ''}</p>`}</div>`;
      const k = L.kindOf(it), up = L.AT[L.level(it)], off = !on.includes(it.id);
      return `${box}<div class="in-p" ${at(i)}><h3 class="r${it.r}">${name(it)}</h3><p class="${off ? 'off' : ''}">${off ? '같은 종류가 이미 돕고 있다' : L.text(k, L.level(it)).replace('함께 떠난 모두 ', '모두 ')}</p><button type="button" class="sc-btn" data-inner="take" data-v="${it.id}">꺼내기</button></div>`;
    };
    const k = it1 && L.kindOf(it1), h = it1 && K.holder(c, it1.id), side = it1 ? `<div class="in-side" style="--x:${l.length === 2 ? 0.498 : l.length ? 0.802 : 0.65}"><section class="sc-note"><h3>${name(it1)}</h3><p><b>${L.KIND[k].name}</b></p><p class="up">${L.text(k, L.level(it1)).replace('함께 떠난 모두 ', '모두 ')}</p><p><small>${L.KIND[k].why}${h ? `<br>${josa(esc(h.name), '이', '가')} 지니고 있다` : ''}<br>모셔 두면 들고 싸울 수 없다</small></p></section><button type="button" class="sc-btn pri" data-inner="enshrine" data-v="${it1.id}">본부에 모신다</button></div>` : '';
    const row = it1 ? `<div class="in-row" data-keep>${can.map((it) => `<button type="button" class="sc-pick in-g r${it.r} ${it === it1 ? 'on' : ''}" data-inner="see" data-v="${it.id}" aria-label="${esc(G.nameOf(it))}" aria-pressed="${it === it1}">${YD.art.icon(G.iconOf(it))}</button>`).join('')}</div>` : '';
    put('in-heir', scene('in-heir', 'shrine', '공동 유산', '', [0, 1, 2].map(cell).join('') + side + row + (it1 ? '' : scale(c))));
  }
  function enshrined(r) {
    YD.benchUI.got(r.it, '본부에 모셨다', `<h3>${L.KIND[r.kind].name}</h3><p class="gb-big">${L.text(r.kind, r.lv)}</p><p>${r.from ? `${josa(esc(r.from), '이', '가')} 두 손으로 내려놓았다. ` : ''}${L.KIND[r.kind].why}.</p>${r.got.length ? `<p class="up"><b>${r.got.join('. ')}</b></p>` : ''}`, '<button type="button" class="sc-btn pri" data-inner="heir">고개를 숙인다</button>');
  }

  // ---------- 명성과 깃발 ----------
  function flag() {
    const c = camp(), g = U.grade(c), now = U.GRADES[g], up = U.GRADES[g + 1], f = c.flag, B = YD.guildUI.banner, b = (k, i, label, html, css) => `<button type="button" class="sc-pick in-${k === 'p' ? 'p1' : k} ${f[k] === i ? 'on' : ''}" data-inner="paint" data-k="${k}" data-v="${i}" aria-label="${label}" aria-pressed="${f[k] === i}" ${css || ''}>${html}</button>`;
    put('in-flag', scene('in-flag', 'loft', '명성과 깃발', '', `<div class="in-cloth">${B(f)}</div>
      <section class="sc-note in-fame"><h3>${now.name}</h3><p><b>명성 ${c.fame}${up ? ` / ${up.at}` : ''}</b></p>${up ? `<span class="sc-bar"><i style="width:${((c.fame - now.at) / (up.at - now.at)) * 100}%"></i></span><p><small>${up.at}이 되면: ${up.text}</small></p>` : '<p><small>더 오를 곳이 없다</small></p>'}</section>
      <div class="in-tools"><div class="in-ems">${U.EMBLEM.map((n, i) => b('e', i, `문양 ${n}`, `<img src="assets/ui/em_${i}.webp" alt="">`)).join('')}</div><div class="in-dyes">${U.CLOTH.map(([n, col], i) => b('c', i, `천 ${n}`, '', `style="--dye:${col}"`)).join('')}</div><div class="in-cuts">${U.CUT.map((n, i) => b('p', i, `무늬 ${n}`, B({ e: f.e, c: f.c, p: i }))).join('')}</div></div>`));
  }

  // ---------- 기록의 벽 ----------
  const P = { page: 0, sel: 0, tab: 0, i: 0 };
  function past() {
    const c = camp(), l = c.annals.slice().reverse(), per = 6, n = Math.max(1, Math.ceil(l.length / per)), cap = U.cap(c); P.page = Math.min(P.page, n - 1); P.sel = Math.min(P.sel, Math.max(0, l.length - 1));
    const list = l.slice(P.page * per, (P.page + 1) * per), a = l[P.sel];
    const frame = (x, j) => { const i = P.page * per + j; return `<button type="button" class="sc-pick in-fr ${x.fate} ${i === P.sel ? 'on' : ''}" data-inner="who" data-v="${i}" aria-label="${esc(x.name)}, ${x.role}" aria-pressed="${i === P.sel}"><span>${YD.art.face(x.key)}</span><img src="assets/ui/fr_${x.fate === 'grad' ? 'gold' : 'dark'}.webp" alt="" draggable="false">${x.nth ? '<em>★</em>' : ''}<b>${esc(x.name)}</b></button>`; };
    const note = a ? `<section class="sc-note in-who"><h3>${esc(a.name)}${a.nth ? ` <small>${a.nth}대 단장</small>` : ''}</h3><p>${a.role} · 탐험 ${a.trips}번${a.pupils ? ` · 제자 ${a.pupils}명` : ''}</p><p class="${a.fate === 'grad' ? 'up' : 'down'}">${a.fate === 'grad' ? '무사히 졸업했다' : `「${a.at}」에서 쓰러졌다 · ${esc(a.cause || '어둠')}`}</p></section>` : '<section class="sc-note in-who"><p>아직 아무도 떠나지 않았다. 이 벽은 오래오래 비어 있으면 좋겠다.</p></section>';
    put('in-past', scene('in-past', 'memory', '기록의 벽', cap ? `${U.nth(c)}대 단장 ${esc(cap.name)}` : '', `<div class="in-wall">${list.map(frame).join('')}</div>${n > 1 ? `<button type="button" class="sc-btn in-pv" data-inner="flip" data-v="-1" aria-label="앞쪽" ${P.page ? '' : 'disabled'}>◀</button><button type="button" class="sc-btn in-nx" data-inner="flip" data-v="1" aria-label="뒤쪽" ${P.page < n - 1 ? '' : 'disabled'}>▶</button>` : ''}${note}<button type="button" class="sc-btn in-book" data-inner="tales">지난 이야기</button>`));
  }

  // ---------- 지난 이야기 ----------
  // 갈피마다 [이름, [{ id, kind, name, sub, text }]]. 아직 모르는 이야기는 자리만 보인다
  function shelf(c) {
    const H = YD.chapter, S = YD.side, CT = YD.chat, NPC = YD.chapterUI.NPC, out = [];
    [{ name: '1부', order: H.order }].concat(H.parts(c)).forEach((p) => out.push([/^\d부/.test(p.name) ? p.name.slice(0, 2) : p.name, p.order.map((k) => { const e = H.seen(c, k); return e ? { id: k, kind: 'chapter', name: H.TITLE[k] || H.nameOf(k), sub: H.TITLE[k] ? H.nameOf(k).split(' · ')[0] : '', text: H.lines(c, e)[0].text } : null; })]));
    const side = S.order.map((k) => S.seen(c, k)).filter(Boolean); if (side.length) out.push(['동료', side.map((e) => { const me = e.cast.me, w = me ? 'me' : S.whoOf(e.k); return { id: e.k, kind: 'side', name: S.nameOf(e.k), sub: me ? `${D.HEROES[e.k].role} ${me.name}` : NPC[S.whoOf(e.k)][0], text: S.lines(c, e).find((x) => x.who === w).text }; })]);
    const talk = Object.keys(CT.KEEP).flatMap((k) => CT.kept(c, k).map((e) => { const x = CT.of(e.id); return { id: e.id, kind: 'chat', name: x.title || CT.KEEP[k], sub: CT.KEEP[k], text: x.l[0][1] }; })); if (talk.length) out.push(['옛글', talk]);
    return out;
  }
  function tales() {
    const B = shelf(camp()); P.tab = Math.min(P.tab, B.length - 1); const l = B[P.tab][1]; if (!l[P.i]) P.i = Math.max(0, l.findIndex(Boolean)); const x = l[P.i];
    const tabs = `<nav class="bk-t">${B.map((t, i) => `<button type="button" class="sc-pick ${i === P.tab ? 'on' : ''}" data-inner="tab" data-v="${i}">${t[0]}</button>`).join('')}</nav>`;
    put('in-tales', `<div class="sc tb bk in-tales"><div class="sc-bg" style="background-image:url(assets/scene/book.webp)"></div>${tabs}<div class="tb-pg bk-l" style="--y0:.075;--y1:.865" data-keep>${l.map((t, i) => (t ? `<button type="button" class="sc-pick bk-i ${i === P.i ? 'on' : ''}" data-inner="tale" data-v="${i}"><b>${esc(t.name)}</b></button>` : '')).join('')}${l.some((t) => !t) ? `<p class="in-hid">아직 모르는 이야기 ${l.filter((t) => !t).length}</p>` : ''}</div>
      <div class="tb-pg bk-r0" style="--y0:.075;--y1:.865">${x ? `<h3>${esc(x.name)}</h3>${x.sub ? `<p class="in-sub">${esc(x.sub)}</p>` : ''}<p>${esc(x.text)}</p><button type="button" class="sc-btn pri in-read" data-inner="read">다시 보기</button>` : '<p>던전에서 돌아와 나눈 이야기가 여기에 남는다.</p>'}</div><button type="button" class="sc-btn sc-x" data-inner="past">닫기</button></div>`);
  }
  // 창을 닫고 대화를 열었다가, 다 읽으면 책으로 돌아온다
  function read() {
    const c = camp(), x = shelf(c)[P.tab][1][P.i]; if (!x) return; YD.ui.closeModal();
    if (x.kind === 'chat') YD.chatUI.open(YD.chat.ready(c).log.find((e) => e.id === x.id), true); else YD.chapterUI.open(x.kind === 'side' ? YD.side.seen(c, x.id) : YD.chapter.seen(c, x.id), true, null, x.kind === 'side' ? YD.side : null);
    const t = setInterval(() => { if (YD.chapterUI.on || YD.chatUI.on) return; clearInterval(t); if (document.body.dataset.mode === 'town' && document.getElementById('modal').hidden) tales(); }, 90);
  }

  const ACT = {
    heir() { pick = null; heir(); }, pick() { const l = L.ready(camp(), K); if (!l.length) return YD.ui.toast(`세월 ${L.AT[0]}부터 모실 수 있다`); pick = l[0].id; heir(); }, see(d) { pick = d.v; heir(); },
    enshrine(d) { const r = K.enshrine(camp(), d.v); if (!r.ok) return YD.ui.toast(r.text); pick = null; YD.sound.play('deed'); YD.townUI.touch(); enshrined(r); },
    take(d) { const r = K.unshrine(camp(), d.v); YD.ui.toast(r.text); YD.townUI.touch(); heir(); },
    flag, paint(d) { U.paint(camp(), d.k, d.v); YD.townUI.touch(); flag(); },
    past, who(d) { P.sel = +d.v; past(); }, flip(d) { P.page += +d.v; P.sel = P.page * 6; past(); },
    tales, tab(d) { P.tab = +d.v; P.i = -1; tales(); }, tale(d) { P.i = +d.v; tales(); }, read,
  };
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-inner]'); if (!t || !camp() || t.disabled) return; if (t.dataset.inner !== 'enshrine') YD.sound.play('click'); ACT[t.dataset.inner](t.dataset); });
  YD.innerUI = { open(k) { if (k === 'past') Object.assign(P, { page: 0, sel: 0 }); ACT[k]({}); } };
})(window);
