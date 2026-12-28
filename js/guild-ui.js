// 용병단 본부 화면, 졸업을 권하는 장면, 새 단장 뽑기, 기록의 벽. 규칙은 guild.js. (모양은 style-guild.css)
(function (root) {
  const YD = root.YD, G = YD.gear, K = YD.camp, U = YD.guild, { josa } = YD.util, camp = () => YD.townUI.campaign;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pips = (h) => `<span class="gu-pips" title="죽음의 그림자 ${U.shade(h)} / ${U.SHADE.max}" aria-label="죽음의 그림자 ${U.shade(h)}">${Array.from({ length: U.SHADE.max }, (_, i) => `<i class="${i < U.shade(h) ? 'on' : ''} ${i + 1 >= U.SHADE.ask ? 'deep' : ''}"></i>`).join('')}</span>`;
  const tag = (h) => (U.shade(h) ? `<b class="gu-tag ${U.marked(h) ? 'deep' : ''}" title="죽음의 그림자: ${U.shadeText(h)}">그림자 ${U.shade(h)}</b>` : '');
  const note = (h) => `<p class="gu-shade ${U.marked(h) ? 'deep' : ''}"><b>죽음의 그림자 ${U.shade(h)}</b>${pips(h)}<small>${U.shadeText(h)}</small></p>`;

  // ---------- 본부 ----------
  // once: 한 번 더 눌러야 하는 단추의 글
  let tab = 'crew';
  const TABS = { crew: '용병단', send: '파견', heir: '공동 유산', flag: '명성과 깃발', past: '지난 이야기' };
  const SIDE = { crew, send, heir, flag, past: (c) => YD.chapterUI.room(c) };
  function room(c, h, kit) {
    const note = { send: U.slots(c) - c.roster.filter((o) => o.away).length };
    return `<nav class="g-tabs">${Object.keys(TABS).map((k) => `<button type="button" class="${k === tab ? 'sel' : ''}" data-guild="tab" data-v="${k}" aria-pressed="${k === tab}">${TABS[k]}</button>`).join('')}<span class="gu-note">${tab === 'send' ? `더 보낼 수 있는 수 ${note.send}` : ''}</span></nav>${SIDE[tab](c, h, kit)}`;
  }
  // 파견: 오른쪽에서 고른 용병을 세 가지 일 가운데 하나에 보낸다
  function send(c, h) {
    return `<div class="gu-room gu-send">${c.errands.map((id) => { const e = U.ERRAND[id], by = c.roster.find((o) => o.away === id), why = h && !by ? U.sendWhy(c, id, h.uid) : '', p = h && U.odds(h, id);
      return `<section class="g-card ${by ? 'on' : ''}"><h3>${e.name}</h3>${by ? '' : `<p>${e.lines.map((k) => G.LINES[k].name).join(', ')} 계열이 잘한다</p>`}<p class="gold">${U.reward(id)}</p>${by ? `<div class="gu-cap"><span class="mini">${YD.art.head(by)}</span><span><b>${esc(by.name)}</b><small>성공 ${U.odds(by, id)}%</small></span></div><button type="button" data-guild="recall" data-v="${by.uid}">부르기<small>파견을 취소한다</small></button>` : h ? `<button type="button" class="${why ? '' : 'main'}" data-guild="send" data-v="${id}" data-u="${h.uid}" aria-disabled="${!!why}">${josa(esc(h.name), '을', '를')} 보낸다<small>${why || `성공 ${p}%${p > 50 ? '' : ' · 서툰 일이다'}`}</small></button>` : ''}</section>`; }).join('')}</div>
      <p class="note g-foot">다음 탐험이 끝나면 돌아온다. 죽지는 않지만 쉬지 못해 그림자도 옅어지지 않는다.</p>`;
  }
  // ---------- 공동 유산 ----------
  const L = YD.legacy, deg = (n) => ['', '첫 세월', '깊은 세월', '전설이 된 세월'][n];
  const span = (it) => { const y = L.years(it), up = L.AT[L.level(it)]; return `세월 ${y}${up ? ` / ${up}` : ''}`; };
  // 두 종족의 저울: 1부를 마친 뒤부터 보인다. 무엇에 쓰이는지는 적지 않는다
  function scale(c) {
    if (!YD.chapter.order.every((k) => YD.chapter.seen(c, k))) return '';
    const s = YD.tale.scale(K.all(c).concat(L.all(c))), sum = s.sky + s.dem, t = sum ? ((s.dem - s.sky) / sum) * 16 : 0, y = Math.round(Math.sin((t * Math.PI) / 180) * 260) / 10, num = (n) => (n % 1 ? n.toFixed(1) : n);
    return `<div class="lg-scale" aria-label="천족의 세월 ${num(s.sky)}, 악마족의 세월 ${num(s.dem)}"><span class="sky"><b>천족</b> ${num(s.sky)}</span><svg viewBox="0 0 80 40" aria-hidden="true"><path d="M40 6V35M30 36H50"/><path d="M14 ${10 - y}L66 ${10 + y}"/><path class="sky" d="M14 ${10 - y}l-8 13h16z"/><path class="dem" d="M66 ${10 + y}l-8 13h16z"/></svg><span class="dem"><b>악마족</b> ${num(s.dem)}</span><small>용병단의 장비가 쌓은 세월을 두 종족의 것으로 나누어 단다.</small></div>`;
  }
  function heir(c, h, { gi }) {
    const on = L.active(c).map((x) => x.id), l = L.all(c), n = L.seats(c), can = L.ready(c, K).length;
    const cell = (i) => {
      const it = l[i];
      if (it) { const k = L.kindOf(it), lv = L.level(it); return `<section class="g-card lg-seat ${on.includes(it.id) ? 'on' : ''} ${G.RARE[it.r].cls}"><button type="button" class="lg-pic" data-gear="${it.id}" data-tab="past" aria-label="${esc(G.nameOf(it))} 이력 보기">${gi(it)}</button><h4>${esc(it.nick ? `「${it.nick}」` : G.nameOf(it))}</h4><p><b class="gold">${L.KIND[k].name}</b> <small>${deg(lv)}</small></p><p>${L.text(k, lv)}</p>${on.includes(it.id) ? '' : '<p class="bad">같은 종류가 이미 돕고 있다</p>'}<button type="button" data-guild="unheir" data-v="${it.id}">꺼내기</button></section>`; }
      if (i < n) return `<section class="g-card lg-seat empty"><span class="lg-pic none"></span><h4>빈 자리</h4><p>오래 싸운 장비를 모시면 함께 떠나는 모두를 돕는다.</p><button type="button" class="${can ? 'main' : ''}" data-guild="heirs">모실 장비 고르기<small>${can ? `모실 수 있는 장비 ${can}점` : '아직 세월이 모자라다'}</small></button></section>`;
      return '<section class="g-card lg-seat lock"><span class="lg-pic none"></span><h4>닫힌 자리</h4><p>본부를 넓히면 열린다.</p></section>';
    };
    return `<div class="gu-room lg-room">${[0, 1, 2].map(cell).join('')}</div>${scale(c)}<p class="note g-foot">세월은 돌파, 처치, 거쳐 간 주인, 이룬 유언으로 쌓인다. 모신 장비는 싸울 수 없지만 잃지 않는다.</p>`;
  }
  function heirs() {
    const c = camp(), l = L.ready(c, K), near = K.all(c).filter((it) => !it.broken && !L.level(it) && it.log.who.length).sort((a, b) => L.years(b) - L.years(a)).slice(0, 3);
    const row = (it, no) => { const k = L.kindOf(it), h = K.holder(c, it.id); return `<button type="button" ${no ? `data-gear="${it.id}" data-tab="past"` : `data-guild="heir" data-v="${it.id}"`} class="${no ? 'no' : ''}">${YD.townUI.gi(it)}<span><b class="${G.RARE[it.r].cls}">${esc(G.nameOf(it))}</b><em>${no ? '아직 세월이 모자라다' : `「${L.KIND[k].name}」 ${L.text(k, L.level(it))}`}</em><small>${h ? `${josa(esc(h.name), '이', '가')} 지니고 있다 · ` : ''}${L.KIND[k].why}</small></span><i>${span(it)}</i></button>`; };
    YD.ui.modal(`<h2>본부에 모실 장비</h2><p class="note">고르면 창고나 용병에게서 옮겨 온다. 언제든 다시 꺼낼 수 있다.</p><div class="wl-list lg-list">${l.map((it) => row(it)).join('')}${near.map((it) => row(it, 1)).join('')}${l.length + near.length ? '' : '<p class="empty">아직 함께 싸운 장비가 없다.</p>'}</div><div class="row"><button type="button" class="main" data-t="shutModal">닫기</button></div>`, 'wide');
  }
  function enshrined(r) {
    const it = r.it, who = it.log.who.map((e) => esc(e.name));
    YD.ui.modal(`<div class="g-reveal lg-done ${G.RARE[it.r].cls}">${YD.gearUI.burst(it)}<div class="g-new"><p class="over">본부에 모셨다</p><h2>${esc(G.nameOf(it))}</h2><p>${r.from ? `${josa(esc(r.from), '이', '가')} 두 손으로 내려놓았다. ` : ''}${L.KIND[r.kind].why}.</p><p class="lg-in"><b>「${L.KIND[r.kind].name}」</b> ${L.text(r.kind, r.lv)}</p>${who.length ? `<p class="note">거쳐 간 사람들: ${who.slice(-6).join(', ')}${who.length > 6 ? ` 외 ${who.length - 6}명` : ''}</p>` : ''}${r.got.length ? `<p class="gold">${r.got.join('. ')}</p>` : ''}<div class="row"><button type="button" class="main" data-t="shutModal">고개를 숙인다</button></div></div></div>`, 'wide');
  }
  // ---------- 깃발 ----------
  let nid = 0;
  function banner(f, cls) {
    const id = 'gf' + ++nid, col = U.CLOTH[f.c][1], cut = ['', '<rect x="21" y="8" width="18" height="76" fill="#0006"/>', '<rect x="30" y="8" width="30" height="76" fill="#0006"/>', '<path d="M9 40 51 8v24L9 64z" fill="#0005"/>', '<path d="M12 8v70M48 8v70" stroke="#e6dabd" stroke-opacity=".55" stroke-width="2.4" fill="none"/>'][f.p];
    const cloth = 'M9 8Q30 11 51 8 49 40 51 74L44 67 38 79 31 69 24 78 17 67 9 76Q11 40 9 8Z';
    return `<svg class="gu-flag ${cls || ''}" viewBox="0 0 60 84" preserveAspectRatio="none" aria-hidden="true"><clipPath id="${id}"><path d="${cloth}"/></clipPath><path d="${cloth}" fill="${col}"/><g clip-path="url(#${id})">${cut}<path d="M16 8q3 30-1 70M44 8q-3 34 1 64" stroke="#0004" stroke-width="3" fill="none"/></g><image href="assets/ui/em_${f.e}.webp" x="14" y="20" width="32" height="32"/><path d="${cloth}" fill="none" stroke="#0c0a09" stroke-width="2.6" stroke-linejoin="round"/><path d="M3 6 57 5" stroke="#0c0a09" stroke-width="7" stroke-linecap="round"/><path d="M4 6 56 5" stroke="#7b6241" stroke-width="3.4" stroke-linecap="round"/></svg>`;
  }
  function flag(c) {
    const g = U.grade(c), now = U.GRADES[g], up = U.GRADES[g + 1], f = c.flag;
    return `<div class="gu-room gu-fame"><section class="g-card"><h3>${now.name}<small>명성 ${c.fame}</small></h3>${up ? `<div class="gu-bar"><i style="width:${((c.fame - now.at) / (up.at - now.at)) * 100}%"></i></div><p>다음: <b class="gold">${up.name}</b> (${up.at})<br>${up.text}</p>` : '<p>더 오를 곳이 없다.</p>'}<ul>${U.GRADES.slice(1, g + 1).map((x) => `<li>${x.text}</li>`).join('')}</ul></section>
      <section class="g-card gu-edit">${banner(f)}<div><div class="gu-ems">${U.EMBLEM.map((n, i) => `<button type="button" class="${f.e === i ? 'sel' : ''}" data-guild="paint" data-k="e" data-v="${i}" aria-label="문양 ${n}"><img src="assets/ui/em_${i}.webp" alt=""></button>`).join('')}</div>
      <div class="gu-dye">${U.CLOTH.map(([n, col], i) => `<button type="button" class="${f.c === i ? 'sel' : ''}" data-guild="paint" data-k="c" data-v="${i}" aria-label="천 ${n}" style="--dye:${col}"></button>`).join('')}</div>
      <div class="gu-cut">${U.CUT.map((n, i) => `<button type="button" class="${f.p === i ? 'sel' : ''}" data-guild="paint" data-k="p" data-v="${i}">${n}</button>`).join('')}</div></div></section></div>`;
  }
  // 전투와 통로의 뒤쪽에 용병단 깃발을 세운다
  function plant() {
    const stage = document.getElementById('stage'), c = camp();
    let el = document.getElementById('gFlag');
    if (!el) { el = document.createElement('div'); el.id = 'gFlag'; stage.insertBefore(el, document.getElementById('units')); }
    el.innerHTML = c && c.flag ? banner(c.flag) : '';
  }

  function crew(c, h, { once, need, gi }) {
    const cap = U.cap(c), next = U.nextHall(c), lead = cap && U.leadOf(cap), mine = h && U.leadOf(h), dead = c.annals.filter((a) => a.fate === 'dead').length;
    const boss = cap ? `<div class="gu-cap"><span class="mini">${YD.art.head(cap)}</span><span><b>${esc(cap.name)}</b><small>${U.nth(c)}대 단장 · ${cap.role}</small></span></div><p><b class="gold">${lead.name}</b> ${lead.text}</p>` : '<p class="bad">단장 자리가 비었다. 오른쪽에서 용병을 골라 세우자.</p>';
    const who = h ? `<div class="gu-cap"><span class="mini">${YD.art.head(h)}</span><span><b>${esc(h.name)}</b><small>${h.role} · 살아 돌아온 탐험 ${h.trips}번</small></span></div>${note(h)}${h.taught ? `<p class="gu-pupil">${esc(h.taught.by)}의 제자 · ${U.LESSON[h.taught.line].text}</p>` : ''}<div class="gu-gear">${G.items(h).map((it) => `<button type="button" data-gear="${it.id}" data-tab="past">${gi(it)}<span><b class="${G.RARE[it.r].cls}">${esc(G.nameOf(it))}</b><small>${it.log.who.length ? `${it.log.who.length}대째 · 처치 ${it.log.kills}` : '새것'}</small></span></button>`).join('')}</div>
      <div class="gu-acts">${h === cap ? '' : `<button type="button" data-t="lead">단장으로 세운다<small>${mine.text}</small></button>`}${U.marked(h) ? '<button type="button" class="main" data-t="grad">졸업시킨다<small>장비를 반납하고 살아서 떠난다</small></button>' : c.roster.length > 1 ? `<button type="button" data-t="dismiss">${once('dismiss', '내보낸다')}<small>장비는 두고 떠난다</small></button>` : ''}</div>` : '<p class="empty">아무도 없다. 부두에서 고용하자.</p>';
    return `<div class="gu-room"><section class="g-card"><h3>단장</h3>${boss}</section><section class="g-card">${who}</section>
      <section class="g-card"><h3>본부 <small>용병 ${c.roster.length} / ${U.seats(c)}</small></h3>${next ? `<button type="button" data-t="hall">넓히기: ${next.seats}명까지${need(next.mat)}<small>은화 ${next.silver}</small></button>` : '<p class="note">더 넓힐 곳이 없다.</p>'}<button type="button" data-guild="wall">기록의 벽<small>졸업 ${c.annals.length - dead}명 · 전사 ${dead}명</small></button></section></div>`;
  }

  // ---------- 졸업을 권한다 ----------
  const LINE = {
    cap: { 5: '{N}, 그동안 고생했네. 더 이상 자네가 틈에 들어가는 것은 위험하네!', 6: '{N}, 자네 그림자가 더 짙어졌네. 부탁이네. 이제 그만 쉬게.', 7: '{N}, 다음에 쓰러지면 끝일세. 이번에는 정말로 살려서 보내고 싶네.' },
    mate: { 5: '단장, 그동안 고생 많았어. 더는 틈에 들어가면 안 돼. 이제 우리가 이어받을게.', 6: '단장, 손이 떨리잖아. 용병단은 우리에게 맡기고 이제 쉬어.', 7: '단장, 다음에 쓰러지면 못 일어나. 제발 살아서 떠나 줘.' },
  };
  function ask(uid) {
    const c = camp(), h = K.hero(c, uid), cap = U.cap(c), own = cap === h, by = own ? c.roster.filter((o) => o !== h).sort((a, b) => b.trips - a.trips)[0] : cap;
    const n = U.shade(h), said = LINE[own ? 'mate' : 'cap'][n].replace('{N}', esc(h.name)), gear = G.items(h), gift = U.gift(h);
    const risk = U.doomed(h) ? '사경에 드는 순간 바로 죽는다. 돌아올 수 없을지도 모른다' : `전투 중 죽을 위험이 크다. 첫 사경에서 버틸 확률 ${YD.data.RULES.deathResist[0] - U.SHADE.deep}%, 대신 피해 +${U.SHADE.dmg * 100}%`;
    YD.ui.modal(`<div class="gu-ask"><p class="over">죽음의 그림자 ${n}</p><div class="gu-duo"><figure class="who">${YD.art.portrait(h)}<figcaption>${esc(h.name)}<small>${h.role} · 탐험 ${h.trips}번</small>${pips(h)}</figcaption></figure>
      <div class="gu-say">${by ? `<span class="mini">${YD.art.head(by)}</span>` : '<span class="mini"><img src="assets/scene/npc_dock.webp" alt=""></span>'}<p><b>${by ? esc(by.name) : '부두 중개인'}<small>${by && by === cap ? '단장' : ''}</small></b>“${said}”</p>
      <div class="choices"><button type="button" class="main" data-guild="grad" data-v="${uid}">졸업시킨다<small>${gear.length ? `장비 ${gear.length}점을 반납하고 ` : ''}살아서 떠난다. 작별 선물: 은화 ${gift.silver}${gift.page ? ', 비전서 한 쪽' : ''}</small></button><button type="button" data-guild="stay" data-v="${uid}">그래도 들어가겠다<small>${risk}</small></button></div></div></div></div>`, 'wide');
  }
  const BYE = ['“내가 쓰던 것들, 다음 사람에게 잘 부탁해.”', '“살아서 나가는 날이 올 줄은 몰랐어.”', '“가끔 부두로 술 한잔하러 올게.”'];
  const STAY = ['“한 번만 더. 아직 끝내지 못한 일이 있어.”', '“여기서 멈추면 내가 나를 용서하지 못해.”', '“이 장비가 아직 나를 놓아주지 않네.”'];
  function done(r) {
    const c = camp();
    YD.ui.modal(`<div class="gu-ask"><p class="over">졸업</p><div class="gu-duo"><figure class="who bye">${YD.art.portrait(r.h)}</figure><div class="gu-say"><h2>${r.text}</h2><p>${BYE[c.annals.length % BYE.length]}</p><ul class="notes">${r.gear.length ? `<li>반납한 장비: ${r.gear.map((it) => esc(G.tagOf(it))).join(', ')}</li>` : ''}${r.got.map((t) => `<li>${t}</li>`).join('')}<li>기록의 벽과 쓰던 장비의 이력에 이름이 남았다.</li></ul><div class="row"><button type="button" class="main" data-guild="next">배웅한다</button></div></div></div></div>`, 'wide');
  }

  // ---------- 새 단장 ----------
  function vote() {
    const c = camp(), last = c.caps[c.caps.length - 1], fate = last && c.annals.slice().reverse().find((a) => a.name === last.name);
    const why = !fate ? '단장 자리가 비었다.' : fate.fate === 'grad' ? `단장 ${josa(esc(last.name), '이', '가')} 졸업했다.` : `단장 ${josa(esc(last.name), '을', '를')} 「${fate.at}」에서 잃었다.`;
    YD.ui.modal(`<p class="over">용병단 본부</p><h2>새 단장을 정한다</h2><p>${why} 누가 용병단을 이끌까?</p><div class="gu-vote">${c.roster.slice().sort((a, b) => b.trips - a.trips).map((h) => `<button type="button" data-guild="elect" data-v="${h.uid}"><span class="mini">${YD.art.head(h)}</span><span><b>${esc(h.name)}<small>${h.role} · 탐험 ${h.trips}번</small></b><small>${U.leadOf(h).text}</small>${tag(h)}</span></button>`).join('')}</div>`, 'wide');
  }

  // ---------- 졸업생 교관 ----------
  function lesson() {
    const c = camp(), a = U.guest(c), l = U.LESSON[G.lineOf(a.key)];
    YD.ui.modal(`<div class="gu-ask"><p class="over">졸업생이 찾아왔다</p><div class="gu-duo"><figure class="who bye">${YD.art.portrait(a.key)}<figcaption>${esc(a.name)}<small>졸업한 ${a.role}${a.nth ? ` · ${a.nth}대 단장` : ''}${a.pupils ? ` · 제자 ${a.pupils}명` : ''}</small></figcaption></figure>
      <div><p class="gu-word">“다들 잘 있었어? 새 얼굴이 보이네. 한 사람만 내가 봐줄게.”</p><p>배우면: <b class="gold">${l.text}</b> (한 사람에 한 번)</p><div class="gu-vote one">${U.pupils(c).map((h) => `<button type="button" data-guild="teach" data-v="${h.uid}"><span class="mini">${YD.art.head(h)}</span><span><b>${esc(h.name)}<small>${h.role} · 탐험 ${h.trips}번</small></b></span></button>`).join('')}</div></div></div></div>`, 'wide');
  }

  // ---------- 기록의 벽 ----------
  function wall() {
    const c = camp(), l = c.annals.slice().reverse();
    const row = (a) => `<li class="${a.fate}">${YD.art.face(a.key)}<span><b>${esc(a.name)}</b>${a.nth ? `<em>${a.nth}대 단장</em>` : ''}<small>${a.role} · 탐험 ${a.trips}번${a.pupils ? ` · 제자 ${a.pupils}명` : ''}</small><small>${a.fate === 'grad' ? '무사히 졸업했다' : `「${a.at}」에서 쓰러짐 · ${esc(a.cause || '어둠')}`}</small></span></li>`;
    YD.ui.over(`<div class="gw gu-wall"><header><h2>기록의 벽</h2><p>역대 단장: ${c.caps.map((x, i) => `${i + 1}대 ${esc(x.name)}`).join(' → ')}</p></header>${l.length ? `<ol>${l.map(row).join('')}</ol>` : '<p class="empty">아직 아무도 떠나지 않았다. 이 벽이 오래 비어 있기를.</p>'}<div class="row"><button type="button" class="main" data-do="closeHelp">닫기</button></div></div>`, 'wide gwbox');
  }

  // 마을로 돌아오면: 졸업을 권하고, 단장이 비었으면 정한다. 할 일이 없으면 false
  function next() {
    const c = camp(), h = c && !c.tut && U.asking(c);
    if (c && !c.tut && YD.gearUI.remember()) return true; // 떠난 이의 기억이 먼저다
    if (h) ask(h.uid); else if (c && !c.tut && U.vacant(c)) vote(); else if (c && !c.tut && U.guest(c)) lesson(); else return false;
    return true;
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-guild]'), c = camp();
    if (!t || !c) return;
    const { guild: act, v } = t.dataset;
    if (['tab', 'send', 'recall', 'paint'].includes(act)) {
      let r = { ok: true };
      if (act === 'tab') tab = v;
      if (act === 'send') { r = U.send(c, v, t.dataset.u); YD.ui.toast(r.text); }
      if (act === 'recall') U.recall(c, v);
      if (act === 'paint') U.paint(c, t.dataset.k, v);
      YD.sound.play(act === 'send' && r.ok ? 'buy/hire' : 'click');
      return YD.townUI.touch();
    }
    if (act === 'heirs') { YD.sound.play('click'); return heirs(); }
    if (act === 'heir') { const r = K.enshrine(c, v); if (!r.ok) return YD.ui.toast(r.text); YD.sound.play('deed'); YD.townUI.touch(); return enshrined(r); }
    if (act === 'unheir') { const r = K.unshrine(c, v); YD.ui.toast(r.text); YD.sound.play('click'); return YD.townUI.touch(); }
    if (act === 'teach') { const r = U.teach(c, v); YD.ui.toast(r.text); if (r.ok) YD.sound.play('perk'); }
    if (act === 'wall') { YD.sound.play('click'); return wall(); }
    if (act === 'next') { YD.sound.play('click'); if (!next()) YD.ui.closeModal(); return; }
    if (act === 'grad') { const r = K.graduate(c, v); if (r.ok) { YD.sound.play('deed'); YD.townUI.touch(); done(r); } else YD.ui.toast(r.text); return; }
    if (act === 'stay') { const h = K.hero(c, v); U.stay(c, v); YD.ui.toast(`${h.name}: ${STAY[(U.shade(h) + h.name.length) % STAY.length]}`); YD.sound.play('click'); }
    if (act === 'elect') { U.elect(c, v); YD.ui.toast(`${U.nth(c)}대 단장 ${U.cap(c).name}`); YD.sound.play('perk'); }
    YD.townUI.touch(); if (!next()) YD.ui.closeModal();
  });
  YD.guildUI = { room, banner, plant, tag, note, pips, ask, next, wall };
})(window);
