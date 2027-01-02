// 마을 화면. 규칙은 camp.js와 gear.js에 맡긴다. 건물은 탐험을 마칠 때마다 하나씩 열린다.
(function (root) {
  const YD = root.YD, D = YD.data, T = YD.town, Lab = YD.lab, G = YD.gear, K = YD.camp, TW = D.TOWN, HU = YD.heroesUI;
  const { josa } = YD.util, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let c = null, slot = 1, at = 'gate', exp = 'shallow', who = null, wide = false, left = null; // left: 방금 나온 집. 마을에서 그 집 문 앞에 선다
  let tab = 'gear', cur = null, line = 'guard', base = null, armed = ''; // 대장간: 탭, 고른 장비, 만들 계열, 고른 도면, 한 번 더 눌러야 하는 일

  // ---------- 저장: 칸 셋 ----------
  const KEY = 'jeonseol.save.', LAST = 'jeonseol.last';
  let canSave = true;
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  function save(run) { try { localStorage.setItem(KEY + slot, T.serialize(c, run)); localStorage.setItem(LAST, slot); canSave = true; } catch (e) { if (canSave) YD.ui.toast('저장 공간이 모자라 저장하지 못했어요'); canSave = false; } }
  function load(n) { try { return K.load(get(KEY + n) || ''); } catch (e) { return null; } }
  const slots = () => [1, 2, 3].map(load);
  const broken = (n) => !!get(KEY + n) && !load(n); // 글은 있는데 읽지 못하는 칸. 빈칸으로 여기면 새 게임이 덮어쓴다
  const last = () => { const n = +get(LAST), l = slots(); return l[n - 1] ? n : l.findIndex(Boolean) + 1; };

  const name = (id) => K.HOUSE[id][0];

  // ---------- 조각 ----------
  const chosen = () => K.hero(c, who) || K.hero(c, c.party[0]) || c.roster[0];
  const gi = (it, cls) => `<span class="g-i ${it.x ? 'nm' : ''} ${G.RARE[it.r].cls} ${it.log.evo ? 'evo-' + it.log.evo : ''} ${it.broken ? 'broken' : ''} ${cls || ''}">${YD.art.icon(G.iconOf(it))}${it.up ? `<em>+${it.up}</em>` : ''}</span>`;
  const none = (s) => `<span class="g-i none" title="낡은 기본 ${G.SLOT[s]}"><i>${G.SLOT[s][0]}</i></span>`;
  const three = (h) => `<span class="g-three">${['w', 'a', 'c'].map((s) => (h.gear[s] ? gi(h.gear[s], YD.gearUI.tied(h, h.gear[s])) : none(s))).join('')}</span>`;
  const vitals = (h) => `<div class="bar hp"><i style="width:${(h.hp / h.maxHp) * 100}%"></i><span>${h.hp}/${h.maxHp}</span></div>${YD.ui.stressPips(h.stress)}`;
  const cracks = (h) => h.cracks.map((k) => `<b class="crack" title="${D.CRACKS[k].desc}">${D.CRACKS[k].name}</b>`).join('');
  const passive = (h) => `<p class="g-pass"><b>${G.PASSIVE[h.key].name}</b> ${G.PASSIVE[h.key].desc}</p>${h.vet ? `<p class="g-pass vet"><b>${G.SECOND[h.vet].name}</b> ${G.SECOND[h.vet].desc}</p>` : ''}`;
  const need = (n) => `<span class="g-need">${Object.keys(n).map((k) => `<span class="${(c.mat[k] || 0) < n[k] ? 'short' : ''}" title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}${G.MAT[k].name} ${c.mat[k] || 0}/${n[k]}</span>`).join('')}</span>`;
  const BARE = ['gate', 'forge', 'hall', 'inn', 'clinic', 'shop', 'board', 'tavern', 'yard']; // 바로가기 없이 방 전체를 쓰는 집
  // ---------- 장비 상세: 능력, 기술, 고유 효과, 거쳐 간 사람들 ----------
  // 앞 주인이 떠난 장비를 처음 쥐면 물려받는 장면을 보여 준다
  function inherit(h, l) { if (c.tut || !l.some((it) => YD.heir.heir(h, it))) return false; save(); render(); const ok = YD.heirUI.scene(h, l); save(); return ok; }
  // 문에서: 유품을 차지한 괴물
  const wanted = (t) => `<button type="button" class="th-want ${G.RARE[t.it.r].cls}" data-gear="${t.it.id}" data-tab="past" aria-label="빼앗긴 장비 보기"><img src="assets/foes/${t.key}_face.webp" alt=""><span><small>${esc(YD.thief.nameOf(t))} · ${t.lv}단계</small><b>${esc(t.it.nick ? `「${t.it.nick}」` : G.nameOf(t.it))}</b><small>쥐고 있다. 이기면 되찾는다</small></span>${gi(t.it)}</button>`;
  const skillRows = (ids) => (ids.length ? `<ul class="g-skills">${ids.map((k) => `<li>${YD.art.icon(k)}<span><b>${D.SKILLS[k].name}</b><small>${D.SKILLS[k].desc}</small></span></li>`).join('')}</ul>` : '');
  // 능력: 능력치, 고유 효과, 접두사와 칭호의 효과, 기술
  function stats(it, extra) {
    const own = it.x && G.NAMED[it.x];
    return `<p class="g-stat">${G.lines(it).filter((t) => (!own || t !== own.desc) && t !== G.evoText(it) && !t.includes('의 기억: ') && !t.includes('의 유언: ') && !(it.log.t || []).some((k) => t === G.sumText(G.TITLE[k].mod))).map((t) => `<b>${t}</b>`).join('')}</p>${own && !it.broken ? `<p class="g-own"><b>고유 효과</b> ${own.desc}</p>` : ''}${it.log.evo ? `<p class="g-own evo-${it.log.evo}"><b>${G.EVO[it.log.evo].name}</b> ${G.EVO[it.log.evo].why}. ${G.evoText(it)}</p>` : ''}${(it.log.t || []).map((k) => `<p class="g-own"><b>${G.TITLE[k].name}</b> ${G.sumText(G.TITLE[k].mod)}</p>`).join('')}${extra === undefined ? YD.gearUI.hearts(it) : ''}${YD.gearUI.rise(it)}${YD.gearUI.ties(it)}${YD.gearUI.wills(it)}${YD.gearUI.minds(it)}${extra || ''}${skillRows(G.skillsOf(it))}`;
  }
  function sheet(it, extra) {
    const o = G.BASES[it.b], own = it.x && G.NAMED[it.x], h = K.holder(c, it.id);
    return `<h3 class="${G.RARE[it.r].cls}">${gi(it)}<span>${esc(G.nameOf(it))}<small>${YD.gearUI.named(it)}${YD.gearUI.kin(it)}${G.RARE[it.r].name} · ${G.ofWho(G.baseOf(it))}${G.SLOT[o.slot]}${G.kindName(it) ? ` · ${G.kindName(it)}` : ''}${own || it.nick ? ` · ${G.BASES[it.b].name}` : ''}${h ? ` · ${h.name} 착용 중` : ''}</small></span></h3>
      ${stats(it, extra)}<p class="g-more"><button type="button" data-gear="${it.id}" data-tab="evo">진화</button><button type="button" data-gear="${it.id}" data-tab="past">이력 ${it.log.who.length ? `${it.log.who.length}대` : '없음'}</button></p>`;
  }

  // ---------- 대장간 ----------
  const once = (key, label, sure) => (armed === key ? sure || '정말? 다시 누르기' : label);
  const FG = YD.forgeUI, F = FG.S, NK = YD.nookUI; // 「장비」 화면은 forge-ui.js가 그린다
  const seen = (b) => { const e = G.BASES[b].from; return c.known[G.matOf(e)] || !T.expeditionLocked(c, e); };
  function makeTab() {
    const all = Object.keys(G.BASES).filter((b) => (line === 'c' ? G.BASES[b].slot === 'c' : G.BASES[b].line === line)), l = all.filter(seen);
    if (!l.includes(base)) base = l[0] || null;
    return FG.make({ c, line, base, l, unknown: all.length - l.length, need });
  }
  const TABS = () => [['gear', '장비'], ...(c.trips >= K.WORK.craft ? [['make', '만들기']] : []), ...(c.known.m_trace || c.raids ? [['legend', '전설']] : [])];
  function forge() {
    if (!TABS().some(([k]) => k === tab)) tab = 'gear';
    const mats = Object.keys(G.MAT).filter((k) => c.mat[k]);
    return `<div class="g-tabs">${TABS().map(([k, n]) => `<button type="button" class="${k === tab ? 'sel' : ''}" data-t="tab" data-v="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}<div class="g-mats">${mats.map((k) => `<span title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}<b>${c.mat[k]}</b><small>${G.MAT[k].name}</small></span>`).join('') || (c.trips ? '' : '첫 탐험을 마치면 장비를 만들 수 있다')}</div></div>${{ gear: () => FG.show({ c, h: chosen(), cur, passive, need, once }), make: makeTab, legend: () => NK.legend({ c, need }) }[tab]()}`;
  }

  // ---------- 다른 집들 ----------
  const ROOMS = {
    forge, yard: () => NK.yard({ c, cur, need }),
    inn: () => YD.careUI.show(c, true), clinic: () => YD.careUI.show(c, false),
    hall: () => YD.hallUI.show(c, chosen(), { once, need, gi, passive }),
    shop: () => YD.marketUI.shop(c), board: () => YD.marketUI.dock(c, { passive }),
    tavern: () => NK.tavern(c),
    gate: () => YD.gateUI.show(c, exp, { three, cracks, wanted }),
  };

  // ---------- 그리기 ----------
  function render() {
    const act = document.activeElement, key = act && act.dataset && act.dataset.t ? ['t', 'a', 'v'].filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${act.dataset[k]}"]`).join('') : '';
    const SC = ['.g-scroll', '.ward', '.fg-grid', '.ch-list', '.hl-faces', '.gt-faces', '.fg-cards'], was = SC.map((q) => { const el = $('town').querySelector(q); return el ? el.scrollTop || el.scrollLeft : 0; }), now = at + tab + F.view + F.slot + F.kind + YD.hallUI.S.view + YD.gateUI.S.view + NK.S.view, same = render.at === now, seenItem = render.cur === cur + base;
    if (!K.isOpen(c, at)) at = 'gate';
    if (c.fresh === at) c.fresh = null;
    $('town').className = `home ${wide ? 'wide' : `in ${BARE.includes(at) ? 'bare' : 'solo'}`}`;
    $('campaign').innerHTML = `<b title="탐험 ${c.trips}번 · ${K.MODES[c.mode].name}">${YD.guildUI.banner(c.flag, 'mark')}${esc(K.guildOf(c) || '소금목')}</b><span class="silver" title="은화">${YD.art.icon('silver')}<small>은화</small> <b>${c.silver}</b></span>${['m_scrap', 'm_spark'].map((k) => `<span title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}<small>${G.MAT[k].name}</small> <b>${c.mat[k] || 0}</b></span>`).join('')}<button type="button" data-t="title">타이틀로</button>${canSave ? '' : '<span class="badtext">저장 불가</span>'}`;
    const V = YD.hillUI;
    $('town').innerHTML = wide ? `<div class="view">${YD.chatUI.wait(c)}<i class="vt-slot"></i>${V.pride(c, gi)}</div>${V.bar(c)}`
      : `<div class="inside" style="background-image:url(assets/scene/in_${at}.jpg)"></div>${BARE.includes(at) ? '' : V.rail(c, at)}<section class="room at-${at}"><header>${(at === 'gate' && YD.gateUI.head(c, exp)) || `${BARE.includes(at) ? '<button type="button" class="fold" data-t="fold">◀ 마을로</button>' : ''}<h2 title="${K.HOUSE[at][1]}">${name(at)}</h2>`}${YD.sideUI.call(c, at)}</header>${YD.purseUI.within(ROOMS[at](), YD.purseUI.mend(c, at, tab))}</section>`;
    SC.forEach((q, i) => { const el = $('town').querySelector(q); if (el && same && (q !== '.g-scroll' || seenItem)) el[q === '.fg-cards' || /faces/.test(q) ? 'scrollLeft' : 'scrollTop'] = was[i]; });
    if (wide) { YD.vill.wake(c, $('town').querySelector('.vt-slot'), left); left = null; }
    const on = $('town').querySelector('.fg-card.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    render.at = now; render.cur = cur + base;
    if (key) { const el = document.querySelector(key); if (el) el.focus({ preventScroll: true }); }
  }
  // 새로 만든 장비를 크게 보여 준다
  function reveal(r) {
    if (!r.ok) return YD.ui.toast(r.text);
    K.look(c);
    YD.sound.play(r.it.r >= 3 ? 'perk' : 'reward');
    cur = r.it.id;
    YD.ui.modal(`<div class="g-reveal ${G.RARE[r.it.r].cls}">${YD.gearUI.burst(r.it)}<div class="g-new"><p class="over">${G.RARE[r.it.r].name} 장비</p>${sheet(r.it)}</div><div class="row"><button type="button" class="main" data-t="shutModal">좋다</button></div></div>`, 'wide');
  }
  const told = (r, snd) => { YD.ui.toast(r.text); if (r.ok) YD.sound.play(r.fail ? 'miss' : snd || 'buy/weapon'); };
  // 되돌릴 수 없는 일은 한 번 더 눌러야 한다
  const sure = (key) => { if (armed === key) { armed = ''; return true; } armed = key; return false; };
  const ACT = {
    shutModal() { YD.ui.closeModal(); },
    title() { save(); YD.titleUI.show(); return true; },
    shut(d) { YD.ui.toast(`탐험을 ${K.OPEN[d.v] - c.trips}번 더 다녀오면 문을 연다`); },
    open(d) { FG.reset(); YD.hallUI.reset(); YD.gateUI.reset(); YD.careUI.reset(); YD.marketUI.reset(); NK.reset(); YD.purseUI.reset(); at = d.v; wide = false; if (at === 'forge') tab = tab || 'gear'; },
    walk(d) { YD.vill.go(d.v); return true; }, // 간판을 누르면 걸어가고, 닿으면 enter가 부른다
    fold() { wide = true; left = at; },
    dress(d) { FG.reset(); who = d.v; cur = null; at = 'forge'; tab = 'gear'; wide = false; },
    pride(d) { YD.gearUI.open(d.v, 'past'); return true; },
    meet(d) { who = d.v; YD.hallUI.S.view = 'man'; }, who(d) { who = d.v; cur = null; F.about = false; },
    exp(d) { if (d.v === 'raid') { if (K.canRaid(c)) exp = 'raid'; YD.gateUI.S.view = 'raid'; YD.sound.play('charge'); return; } const no = d.v === 'nail' ? '' : T.expeditionLocked(c, d.v); if (no) YD.ui.toast(no); else { exp = d.v; YD.gateUI.S.view = 'team'; } },
    depart() { const why = K.departBlocked(c, exp); if (why) { YD.ui.toast(why); return; } if (c.tut) YD.tutor.mark(true); YD.ui.startRun(K.depart(c, exp)); return true; },
    job(d) { c.job = c.job === d.v ? null : d.v; },
    buy(d) { told(K.buy(c, d.a, d.v), 'buy/' + d.a); K.look(c); },
    dismiss() { if (sure('dismiss')) { const h = chosen(); if (K.dismiss(c, h.uid)) YD.ui.toast(`${h.name}: 장비를 두고 떠났다`); who = null; YD.hallUI.reset(); } },
    lead() { const h = chosen(); if (YD.guild.elect(c, h.uid)) { YD.ui.toast(`${YD.guild.nth(c)}대 단장 ${h.name}`); YD.sound.play('perk'); } }, grad() { YD.guildUI.ask(chosen().uid); }, hall() { const r = K.growHall(c); told(r, 'buy/build'); if (r.ok) YD.hallUI.reset(); },
    tab(d) { tab = d.v; FG.reset(); NK.reset(); }, line(d) { line = d.v; F.mk = false; }, base(d) { base = d.v; F.mk = !!d.v; F.plus = false; }, plus(d) { F.plus = !!d.v; }, item(d) { cur = d.v; NK.S.view = 'item'; NK.S.todo = 'name'; },
    // 대장간의 「장비」: 칸 → 카드 → 장착, 장비 하나 → 할 일 → 진행
    slot(d) { const h = chosen(), top = K.better(c, h.uid, d.v); F.view = 'pick'; F.slot = d.v; cur = top ? top.id : null; },
    card(d) { cur = d.v || null; }, look(d) { F.back = F.view; F.view = 'item'; F.todo = ''; F.aff = 0; cur = d.v; }, todo(d) { F.todo = d.v; }, aff(d) { F.aff = +d.v; },
    back() { const was = F.view; F.view = was === 'item' ? F.back : 'main'; F.tidy = false; }, store() { F.view = 'store'; }, kind(d) { F.kind = d.v; }, about() { F.about = !F.about; }, tidy() { F.tidy = !F.tidy; },
    go() {
      if (F.todo === 'rise') return ACT.rise();
      if (F.todo === 'revive') return ACT.revive();
      if (F.todo === 'roll') told(K.reroll(c, cur, F.aff)); else if (F.todo === 'scrap') { const r = K.scrap(c, cur); told(r, 'buy/mail'); if (r.ok) { cur = null; F.view = F.back; } } else ACT[F.todo]();
    },
    on() { const h = chosen(), why = K.equip(c, h.uid, cur), it = K.item(c, cur), f = !why && YD.heart.feel(h, it); if (why) { YD.ui.toast(why); return; } F.view = 'main'; cur = null; if (inherit(h, [it])) return true; YD.ui.toast(f ? `${h.name}: “${f.say}”` : '장착했다'); },
    off() { if (YD.seorin.locked(chosen(), F.slot)) { YD.ui.toast(`${chosen().name}: “이 칼은… 안 돼. 미안.”`); return; } K.unequip(c, chosen().uid, F.slot); },
    auto() { const h = chosen(), had = G.items(h), n = K.auto(c, h.uid); if (n && inherit(h, G.items(h).filter((it) => !had.includes(it)))) return true; YD.ui.toast(n ? `${n}점을 장착했다` : '지금 장착한 것이 가장 좋다'); },
    rise() { const r = K.rise(c, cur); if (!r.ok) return told(r); save(); render(); YD.gearUI.risen(r); return true; },
    fuel(d) { F.fuel = d.v; }, pour(d) { ACT.look(d); F.todo = 'revive'; F.fuel = d.a === d.v ? '' : d.a; },
    revive() {
      const h = chosen(), it = K.item(c, cur), f = it && FG.melting({ c, h }, it), r = f ? K.revive(c, cur, f.id, h && h.uid) : { text: '녹일 장비가 없다' };
      if (!r.ok) return told(r);
      F.fuel = ''; save(); render(); YD.gearUI.revived(r, h && h.gear[G.BASES[it.b].slot] === it ? () => inherit(h, [it]) : null); return true;
    },
    up() { told(K.upgrade(c, cur, at === 'yard')); }, fix() { told(K.fix(c, cur)); },
    junk(d) { if (sure('junk' + d.v)) told(K.scrapAll(c, +d.v), 'buy/mail'); },
    craft(d) { reveal(K.craft(c, base, !!d.v)); }, legend(d) { reveal(K.legend(c, d.v)); },
    name() { const v = $('gName').value, why = K.rename(c, cur, v); YD.ui.toast(why || (v.trim() ? `「${v.trim()}」(이)라고 새겼다` : '새긴 이름을 지웠다')); if (!why) YD.sound.play('perk'); },
  };
  function onAct(e) {
    const t = e.target.closest('[data-t]');
    if (!t || !c || document.body.dataset.mode !== 'town') return;
    const d = t.dataset, held = armed;
    if (!['buy', 'craft', 'legend', 'up', 'rise', 'go', 'revive'].includes(d.t)) YD.sound.play('click');
    if (ACT[d.t](d)) return;
    if (held && armed === held) armed = '';
    save(); render();
  }
  document.addEventListener('click', onAct);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'gName') $('town').querySelector('[data-t=name]').click();
  });

  function show() {
    document.body.dataset.mode = 'town';
    if (exp === 'nail' ? !YD.part2.open(c) : exp === 'raid' ? !K.canRaid(c) : T.expeditionLocked(c, exp)) exp = 'shallow';
    if (c.piles.length) exp = c.piles[0].exp;
    at = 'gate'; wide = true; armed = ''; who = null; left = null;
    render();
    YD.guildUI.next(); // 졸업을 권할 사람, 비어 있는 단장 자리
  }
  // 첫 장을 아직 못 마친 이야기면 마을보다 먼저 보여 준다
  function tale() { if (!c || !c.tut || !c.tut.tale || c.tut.known) return; const now = c; YD.first.play(() => { if (c !== now) return; delete c.tut.tale; save(); show(); }); }
  YD.townUI = {
    SAVE_KEY: KEY, slots, last, broken,
    drop(n) { try { localStorage.removeItem(KEY + n); } catch (e) { /* 저장 불가 */ } },
    fresh(seed, mode, n) {
      slot = n; c = K.create(seed, mode, true); if (YD.tutor.seen()) c.tut.known = 1; exp = 'shallow'; save(); show();
      YD.intro.play(() => tale()); // 프롤로그 → 첫 장 → 첫걸음 안내(tutor.js)
    },
    welcome() { YD.ui.modal(`<p class="over">${K.MODES[c.mode].name}</p><h2>첫 번째 장비를 찾아서</h2><p>옛 전장 밑으로 틈이 벌어졌다. 그 끝에 두 수장의 무기가 잠들어 있다고 한다.</p><ul class="notes"><li>던전에서 <b>재료</b>를 모아 마을에서 <b>장비</b>를 만든다. 어떤 기술을 쓸지는 장비에 달렸다.</li><li>용병은 한번 죽으면 돌아오지 않는다. 그래도 장비는 다음 사람이 이어 쓴다.</li><li>던전의 주인을 쓰러뜨려 흔적 셋을 모으면 <b>레이드 보스</b>에게 도전할 수 있다. 전설 장비는 거기서 나온다.</li></ul><div class="row"><button type="button" class="main" data-t="shutModal">마을로</button></div>`); },
    resume(n) {
      slot = n || last(); c = load(slot); exp = 'shallow';
      if (!c) return false;
      const run = T.resumeRun(c);
      try { localStorage.setItem(LAST, slot); } catch (e) { /* 저장 불가 */ }
      if (run) YD.ui.startRun(run); else { show(); tale(); }
      return true;
    },
    saveRun(run) { if (c && run && !run.settled) save(run); },
    settle(run) { const l = K.comeHome(c, run); save(); return l; },
    enter(id) { ACT.open({ v: id }); save(); render(); },
    show, gi, stats, touch() { c.roster.forEach(G.sync); save(); render(); },
    get campaign() { return c; }, get cur() { return cur; }, get exp() { return exp; },
  };
})(window);
