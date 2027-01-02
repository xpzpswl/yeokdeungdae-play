// 용병단 깃발 그림, 졸업을 권하는 장면, 새 단장 뽑기, 졸업생 교관. 본부 안쪽 창은 inner-ui.js, 규칙은 guild.js. (모양은 style-guild.css)
(function (root) {
  const YD = root.YD, G = YD.gear, K = YD.camp, U = YD.guild, ST = YD.stageUI, PIER = 'assets/scene/pier.webp', { josa } = YD.util, camp = () => YD.townUI.campaign;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pips = (h) => `<span class="gu-pips" title="죽음의 그림자 ${U.shade(h)} / ${U.SHADE.max}" aria-label="죽음의 그림자 ${U.shade(h)}">${Array.from({ length: U.SHADE.max }, (_, i) => `<i class="${i < U.shade(h) ? 'on' : ''} ${i + 1 >= U.SHADE.ask ? 'deep' : ''}"></i>`).join('')}</span>`;
  const tag = (h) => (U.shade(h) ? `<b class="gu-tag ${U.marked(h) ? 'deep' : ''}" title="죽음의 그림자: ${U.shadeText(h)}">그림자 ${U.shade(h)}</b>` : '');
  const note = (h) => `<p class="gu-shade ${U.marked(h) ? 'deep' : ''}"><b>죽음의 그림자 ${U.shade(h)}</b>${pips(h)}${U.shade(h) ? `<small>${U.shadeText(h)}</small>` : ''}</p>`;

  // ---------- 깃발 ----------
  let nid = 0;
  function banner(f, cls) {
    const id = 'gf' + ++nid, col = U.CLOTH[f.c][1], cut = ['', '<rect x="21" y="8" width="18" height="76" fill="#0006"/>', '<rect x="30" y="8" width="30" height="76" fill="#0006"/>', '<path d="M9 40 51 8v24L9 64z" fill="#0005"/>', '<path d="M12 8v70M48 8v70" stroke="#e6dabd" stroke-opacity=".55" stroke-width="2.4" fill="none"/>'][f.p];
    const cloth = 'M9 8Q30 11 51 8 49 40 51 74L44 67 38 79 31 69 24 78 17 67 9 76Q11 40 9 8Z';
    return `<svg class="gu-flag ${cls || ''}" viewBox="0 0 60 84" preserveAspectRatio="none" aria-hidden="true"><clipPath id="${id}"><path d="${cloth}"/></clipPath><path d="${cloth}" fill="${col}"/><g clip-path="url(#${id})">${cut}<path d="M16 8q3 30-1 70M44 8q-3 34 1 64" stroke="#0004" stroke-width="3" fill="none"/></g><image href="assets/ui/em_${f.e}.webp" x="14" y="20" width="32" height="32"/><path d="${cloth}" fill="none" stroke="#0c0a09" stroke-width="2.6" stroke-linejoin="round"/><path d="M3 6 57 5" stroke="#0c0a09" stroke-width="7" stroke-linecap="round"/><path d="M4 6 56 5" stroke="#7b6241" stroke-width="3.4" stroke-linecap="round"/></svg>`;
  }
  // 전투와 통로의 뒤쪽에 용병단 깃발을 세운다
  function plant() {
    const stage = document.getElementById('stage'), c = camp();
    let el = document.getElementById('gFlag');
    if (!el) { el = document.createElement('div'); el.id = 'gFlag'; stage.insertBefore(el, document.getElementById('units')); }
    el.innerHTML = c && c.flag ? banner(c.flag) : '';
  }

  // ---------- 졸업을 권한다 ----------
  const LINE = {
    cap: { 5: '{N}, 그동안 고생 많았네. 이제 틈에는 그만 들어가게. 더는 위험하네!', 6: '{N}, 자네 그림자가 더 짙어졌네. 부탁이네. 이제 그만 쉬게.', 7: '{N}, 다음에 쓰러지면 끝일세. 이번만큼은 꼭 살려서 보내고 싶네.' },
    mate: { 5: '단장, 그동안 고생 많았어. 더는 틈에 들어가면 안 돼. 이제 우리가 이어받을게.', 6: '단장, 손이 떨리잖아. 용병단은 우리에게 맡기고 이제 쉬어.', 7: '단장, 다음에 쓰러지면 못 일어나. 제발 살아서 떠나 줘.' },
  };
  function ask(uid) {
    const c = camp(), h = K.hero(c, uid), cap = U.cap(c), own = cap === h, by = own ? c.roster.filter((o) => o !== h).sort((a, b) => b.trips - a.trips)[0] : cap;
    const n = U.shade(h), said = LINE[own ? 'mate' : 'cap'][n].replace('{N}', esc(h.name)), gear = G.items(h), gift = U.gift(h);
    const ico = (k, t, cls) => `<p class="${cls || ''}">${YD.art.icon(k)}<span>${t}</span></p>`;
    YD.ui.modal(ST.scene('sg-bye', PIER, `<div class="sg-pips">죽음의 그림자 ${n}${pips(h)}</div><div class="sg-one gloom">${ST.body(h)}<span class="sg-n">${esc(h.name)}</span></div>
      ${ST.say(by || { name: '부두 중개인', img: 'assets/scene/npc_dock.webp' }, said)}
      <div class="sg-two"><button type="button" class="sc-pick sc-note sg-card" data-guild="grad" data-v="${uid}"><h3>졸업시킨다</h3>${ico('c_boot', '살아서 떠난다', 'up')}${ico('silver', `작별 선물 은화 ${gift.silver}${gift.page ? ', 비전서 한 쪽' : ''}`)}${gear.length ? ico('x_bag', `장비 ${gear.length}점을 돌려받는다`) : ''}</button>
      <button type="button" class="sc-pick sc-note sg-card no" data-guild="stay" data-v="${uid}"><h3>그래도 들어가겠다</h3>${U.doomed(h) ? ico('die', '사경에 빠지면 그 자리에서 죽는다', 'dn') : `${ico('die', `사경 주사위 −${Math.round(U.SHADE.deep / 10)}`, 'dn')}${ico('x_hunt', `주는 피해 +${U.SHADE.dmg * 100}%`, 'up')}`}</button></div>`), 'full');
  }
  const BYE = ['“내가 쓰던 것들, 다음 사람에게 잘 부탁해.”', '“살아서 나가는 날이 올 줄은 몰랐어.”', '“가끔 부두로 술 한잔하러 올게.”'];
  const STAY = ['“한 번만 더. 아직 끝내지 못한 일이 있어.”', '“여기서 그만두면 나 스스로를 용서 못 할 것 같아.”', '“아직은 이 장비를 못 내려놓겠어.”'];
  function done(r) {
    const c = camp();
    YD.ui.modal(ST.scene('sg-bye sg-go', PIER, `<div class="sg-one">${ST.body(r.h)}</div>${ST.say(r.h, BYE[c.annals.length % BYE.length].replace(/[“”]/g, ''))}
      <section class="sc-note sg-got"><h3>${r.text}</h3>${r.gear.length ? `<p>${r.gear.map((it) => YD.art.icon(G.iconOf(it))).join('')}<span>장비 ${r.gear.length}점을 두고 갔다</span></p>` : ''}${r.got.length ? `<p class="up">${r.got.join('<i></i>')}</p>` : ''}</section>
      <div class="sc-acts"><button type="button" class="sc-btn pri" data-guild="next">배웅한다</button></div>`), 'full');
  }

  // ---------- 새 단장 ----------
  // 얼굴을 누르면 그 사람이 의자 앞에 선다
  const byTrips = (c) => c.roster.slice().sort((a, b) => b.trips - a.trips);
  function vote(uid) {
    const c = camp(), l = byTrips(c), h = l.find((o) => o.uid === uid) || l[0], last = c.caps[c.caps.length - 1], fate = last && c.annals.slice().reverse().find((a) => a.name === last.name);
    const why = !fate ? '단장 자리가 비었다' : fate.fate === 'grad' ? `단장 ${josa(esc(last.name), '이', '가')} 졸업했다` : `단장 ${josa(esc(last.name), '을', '를')} 「${fate.at}」에서 잃었다`;
    const live = `<div class="sg-one">${ST.body(h)}</div><div class="sg-side"><section class="sc-note"><h3>${esc(h.name)} <small>${h.role} · 탐험 ${h.trips}번</small></h3><p>${U.leadOf(h).name}</p><p class="up">${U.leadOf(h).text}</p>${U.shade(h) ? `<p class="dn">죽음의 그림자 ${U.shade(h)}</p>` : ''}</section><button type="button" class="sc-btn pri" data-guild="elect" data-v="${h.uid}">단장으로 세운다</button></div>${ST.faces(l, h.uid, 'data-guild="look"')}`;
    swap('sg-vote', live) || YD.ui.modal(ST.scene('sg-vote', 'assets/scene/seat.webp', `${ST.head('새 단장', why)}<div class="sg-live">${live}</div>`), 'full');
  }
  // 이미 그 장면이 떠 있으면 바뀌는 곳만 갈아 끼운다
  const swap = (cls, html) => { const el = document.querySelector(`#modal .${cls} > .sg-live`); if (!el) return false; const was = el.querySelector('.sg-faces').scrollLeft; el.innerHTML = html; el.querySelector('.sg-faces').scrollLeft = was; return true; };

  // ---------- 졸업생 교관 ----------
  function lesson(uid) {
    const c = camp(), a = U.guest(c), t = U.LESSON[G.lineOf(a.key)], l = U.pupils(c), h = l.find((o) => o.uid === uid) || l[0];
    const live = `<div class="sg-one">${ST.body(a.key)}</div>${ST.say({ name: a.name, img: '' }, '다들 잘 있었어? 새 얼굴이 보이네. 한 사람만 내가 봐줄게.')}<div class="sg-side"><section class="sc-note"><h3>${esc(h.name)} <small>${h.role} · 탐험 ${h.trips}번</small></h3><p class="up">${t.text}</p><p><small>한 사람에 한 번만 배울 수 있다</small></p></section><button type="button" class="sc-btn pri" data-guild="teach" data-v="${h.uid}">가르침을 받는다</button></div>${ST.faces(l, h.uid, 'data-guild="pupil"')}`;
    swap('sg-learn', live) || YD.ui.modal(ST.scene('sg-vote sg-learn', 'assets/scene/seat.webp', `${ST.head('졸업생이 찾아왔다', `졸업한 ${a.role}${a.nth ? ` · ${a.nth}대 단장` : ''}${a.pupils ? ` · 제자 ${a.pupils}명` : ''}`)}<div class="sg-live">${live}</div>`), 'full');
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
    if (act === 'teach') { const r = U.teach(c, v); YD.ui.toast(r.text); if (r.ok) YD.sound.play('perk'); }
    if (act === 'look' || act === 'pupil') { YD.sound.play('click'); (act === 'look' ? vote : lesson)(v); return; }
    if (act === 'next') { YD.sound.play('click'); if (!next()) YD.ui.closeModal(); return; }
    if (act === 'grad') { const r = K.graduate(c, v); if (r.ok) { YD.sound.play('deed'); YD.townUI.touch(); done(r); } else YD.ui.toast(r.text); return; }
    if (act === 'stay') { const h = K.hero(c, v); U.stay(c, v); YD.ui.toast(`${h.name}: ${STAY[(U.shade(h) + h.name.length) % STAY.length]}`); YD.sound.play('click'); }
    if (act === 'elect') { U.elect(c, v); YD.ui.toast(`${U.nth(c)}대 단장 ${U.cap(c).name}`); YD.sound.play('perk'); }
    YD.townUI.touch(); if (!next()) YD.ui.closeModal();
  });
  YD.guildUI = { banner, plant, tag, note, pips, ask, next };
})(window);
