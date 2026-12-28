// 용병단 본부 화면, 졸업을 권하는 장면, 새 단장 뽑기, 기록의 벽. 규칙은 guild.js. (모양은 style-guild.css)
(function (root) {
  const YD = root.YD, G = YD.gear, K = YD.camp, U = YD.guild, { josa } = YD.util, camp = () => YD.townUI.campaign;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pips = (h) => `<span class="gu-pips" title="죽음의 그림자 ${U.shade(h)} / ${U.SHADE.max}" aria-label="죽음의 그림자 ${U.shade(h)}">${Array.from({ length: U.SHADE.max }, (_, i) => `<i class="${i < U.shade(h) ? 'on' : ''} ${i + 1 >= U.SHADE.ask ? 'deep' : ''}"></i>`).join('')}</span>`;
  const tag = (h) => (U.shade(h) ? `<b class="gu-tag ${U.marked(h) ? 'deep' : ''}" title="죽음의 그림자: ${U.shadeText(h)}">그림자 ${U.shade(h)}</b>` : '');
  const note = (h) => `<p class="gu-shade ${U.marked(h) ? 'deep' : ''}"><b>죽음의 그림자 ${U.shade(h)}</b>${pips(h)}<small>${U.shadeText(h)}</small></p>`;

  // ---------- 본부 ----------
  // once: 한 번 더 눌러야 하는 단추의 글
  function room(c, h, { once, need, gi }) {
    const cap = U.cap(c), next = U.nextHall(c), lead = cap && U.leadOf(cap), mine = h && U.leadOf(h), dead = c.annals.filter((a) => a.fate === 'dead').length;
    const boss = cap ? `<div class="gu-cap"><span class="mini">${YD.art.head(cap)}</span><span><b>${esc(cap.name)}</b><small>${U.nth(c)}대 단장 · ${cap.role}</small></span></div><p><b class="gold">${lead.name}</b> ${lead.text}</p>` : '<p class="bad">단장 자리가 비었다. 오른쪽에서 용병을 골라 세우자.</p>';
    const who = h ? `<div class="gu-cap"><span class="mini">${YD.art.head(h)}</span><span><b>${esc(h.name)}</b><small>${h.role} · 살아 돌아온 탐험 ${h.trips}번</small></span><span class="g-three">${G.items(h).map((it) => gi(it)).join('')}</span></div>${note(h)}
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

  // ---------- 기록의 벽 ----------
  function wall() {
    const c = camp(), l = c.annals.slice().reverse();
    const row = (a) => `<li class="${a.fate}">${YD.art.face(a.key)}<span><b>${esc(a.name)}</b>${a.nth ? `<em>${a.nth}대 단장</em>` : ''}<small>${a.role} · 탐험 ${a.trips}번</small><small>${a.fate === 'grad' ? '무사히 졸업했다' : `「${a.at}」에서 쓰러짐 · ${esc(a.cause || '어둠')}`}</small></span></li>`;
    YD.ui.over(`<div class="gw gu-wall"><header><h2>기록의 벽</h2><p>역대 단장: ${c.caps.map((x, i) => `${i + 1}대 ${esc(x.name)}`).join(' → ')}</p></header>${l.length ? `<ol>${l.map(row).join('')}</ol>` : '<p class="empty">아직 아무도 떠나지 않았다. 이 벽이 오래 비어 있기를.</p>'}<div class="row"><button type="button" class="main" data-do="closeHelp">닫기</button></div></div>`, 'wide gwbox');
  }

  // 마을로 돌아오면: 졸업을 권하고, 단장이 비었으면 정한다. 할 일이 없으면 false
  function next() {
    const c = camp(), h = c && !c.tut && U.asking(c);
    if (h) ask(h.uid); else if (c && !c.tut && U.vacant(c)) vote(); else return false;
    return true;
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-guild]'), c = camp();
    if (!t || !c) return;
    const { guild: act, v } = t.dataset;
    if (act === 'wall') { YD.sound.play('click'); return wall(); }
    if (act === 'next') { YD.sound.play('click'); if (!next()) YD.ui.closeModal(); return; }
    if (act === 'grad') { const r = K.graduate(c, v); if (r.ok) { YD.sound.play('deed'); YD.townUI.touch(); done(r); } else YD.ui.toast(r.text); return; }
    if (act === 'stay') { const h = K.hero(c, v); U.stay(c, v); YD.ui.toast(`${h.name}: ${STAY[(U.shade(h) + h.name.length) % STAY.length]}`); YD.sound.play('click'); }
    if (act === 'elect') { U.elect(c, v); YD.ui.toast(`${U.nth(c)}대 단장 ${U.cap(c).name}`); YD.sound.play('perk'); }
    YD.townUI.touch(); if (!next()) YD.ui.closeModal();
  });
  YD.guildUI = { room, tag, note, pips, ask, next, wall };
})(window);
