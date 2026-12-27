// 마을 화면. 규칙은 town.js에 맡긴다.
(function (root) {
  const YD = root.YD, D = YD.data, T = YD.town, Lab = YD.lab, TW = D.TOWN;
  const $ = (id) => document.getElementById(id);
  const SAVE = 'yeokdeungdae.save';
  let c = null; // 현재 캠페인
  let at = 'gate'; // 열어 둔 시설
  let exp = 'shallow'; // 고른 탐험지
  let armed = false; // '하룻밤 보내기' 확인 상태

  // ---------- 저장 ----------
  let canSave = true;
  function save(run) {
    try { localStorage.setItem(SAVE, T.serialize(c, run)); canSave = true; } catch (e) { canSave = false; }
  }
  function load() {
    try { return T.deserialize(localStorage.getItem(SAVE) || ''); } catch (e) { return null; }
  }

  // ---------- 마을 지도 (1200×800, 땅 그림 위에 건물을 놓는다) ----------
  // 건물이 서는 자리 [x, 바닥 y, 크기]. 땅 그림(tools/make_town.py의 SPOTS)과 같아야 한다
  const PLACE = { clinic: [335, 378, 158], gate: [600, 362, 176], forge: [875, 366, 158], inn: [175, 560, 184], board: [1010, 566, 182], shop: [630, 572, 182], tavern: [436, 500, 126], yard: [794, 494, 112] };
  function scenery() {
    const blds = Object.keys(PLACE).sort((a, b) => PLACE[a][1] - PLACE[b][1]).map((id) => { // 뒤쪽 건물부터 그린다
      const [x, y, size] = PLACE[id], name = TW.buildings[id].name + (c.built[id] ? ' ＋' : ''), w = name.length * 17 + 26;
      return `<g class="bld ${id === at ? 'on' : ''}" data-t="open" data-v="${id}" tabindex="0" role="button" aria-label="${TW.buildings[id].name}" transform="translate(${x} ${y})">
      ${id === 'tavern' || id === 'yard' ? `<ellipse cy="-6" rx="${size * 0.62}" ry="24" fill="#b08a66" stroke="#15110e" stroke-width="7"/>` : ''}<ellipse cy="-2" rx="${size * 0.46}" ry="15" fill="#0d0b0a" opacity=".55"/><image href="assets/scene/town_${id}.webp" x="${-size / 2}" y="${10 - size * 0.965}" width="${size}" height="${size}"/>
      <rect class="sign" x="${-w / 2}" y="14" width="${w}" height="31" rx="3"/><text y="37">${name}</text></g>`;
    }).join('');
    return `<svg viewBox="${YD.phone.phone ? '0 172 1200 462' : '0 120 1200 560'}" preserveAspectRatio="xMidYMid ${YD.phone.phone ? 'meet' : 'slice'}" role="group" aria-label="소금목 마을 지도">
      <image href="assets/scene/town_map.jpg" width="1200" height="800"/>
      ${blds}</svg>`;
  }

  // ---------- 조각 ----------
  let who = null; // 시설에서 돌볼 동료
  const chosen = () => T.hero(c, who) || T.hero(c, c.party[0]) || c.roster[0];
  const vitals = (h) => `<div class="bar hp"><i style="width:${(h.hp / h.maxHp) * 100}%"></i><span>${h.hp}/${h.maxHp}</span></div>${YD.ui.stressPips(h.stress)}`;
  const cracks = (h) => h.cracks.map((k) => `<b class="crack" title="${D.CRACKS[k].desc}">${D.CRACKS[k].name}</b>`).join('');
  const trait = (h) => (h.trait && D.TRAITS[h.trait] ? `<b class="trait" title="${D.TRAITS[h.trait].desc}">${D.TRAITS[h.trait].name}</b>` : '');
  // 사람마다 다른 점: 타고난 몸, 성격, 무너지는 버릇
  const nature = (h) => (h.temper ? `성격 「${D.TEMPERS[h.temper].name}」 · 무너지면 「${D.CRACKS[h.fate].name}」` : '');
  const born = (h) => {
    const d = D.HEROES[h.key], b = h.born || {}, out = [];
    const add = (n, v, u) => { if (Math.round(v)) out.push(`<span class="${v > 0 ? 'up' : 'down'}">${n} ${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))}${u || ''}</span>`); };
    add('체력', h.maxHp - d.hp - h.mail * TW.mailHp); add('피해', (b.dmg || 0) * 100, '%'); add('속도', h.speed - d.speed); add('회피', h.dodge - d.dodge); add('명중', b.acc || 0); add('치명', b.crit || 0);
    return out.join('') || '<span>평범한 몸</span>';
  };
  const skillIcons = (list) => list.map((k) => `<span title="${D.SKILLS[k].name}: ${D.SKILLS[k].desc}">${YD.art.icon(k)}</span>`).join('');
  const CARE = ['inn', 'clinic', 'forge', 'tavern', 'yard']; // 동료를 골라 돌보는 곳
  const gear = (h) => `${h.weapon ? ` 무기${h.weapon}` : ''}${h.mail ? ` 갑주${h.mail}` : ''}`;
  // 오른쪽 명단: 입구에서는 누르면 출발조에 넣고 빼며, 다른 시설에서는 돌볼 동료를 고른다
  function rosterList() {
    const pick = at === 'gate', cur = chosen();
    return `<aside class="roster"><h3>동료 <small>${c.roster.length} / ${TW.rosterMax}</small></h3><p>${pick ? '눌러서 출발조에 넣고 뺀다' : CARE.includes(at) ? '눌러서 돌볼 동료를 고른다' : '함께 있는 동료'}</p>
      <div class="people">${c.roster.map((h) => {
        const rank = c.party.indexOf(h.uid) + 1;
        return `<button type="button" class="row-hero ${rank ? 'in' : ''} ${CARE.includes(at) && cur === h ? 'cur' : ''}" data-t="${pick ? 'pick' : 'who'}" data-v="${h.uid}"><span class="mini">${YD.art.head(h.key)}${rank ? `<em class="rank">${rank}</em>` : ''}</span><span class="info"><b>${h.name}<small>${h.role}${gear(h)}</small></b>${vitals(h)}<span class="tags">${trait(h)}${cracks(h)}</span></span></button>`;
      }).join('') || '<p class="empty">아무도 없다. 「이름 없는 부두」에서 동료를 구하자.</p>'}</div></aside>`;
  }
  function deal(act, arg, label, h) {
    const why = T.blocked(c, act, arg);
    const price = T.cost[act](c, h || arg);
    // 이유가 있어도 누를 수 있게 두고, 누르면 이유를 알려 준다
    return `<button type="button" data-t="buy" data-a="${act}" data-v="${arg}" aria-disabled="${!!why}" title="${why}">${label}<small>${price === undefined ? '최고 단계' : why && why !== '은화가 모자라다' ? why : price ? `은화 ${price}` : '무료'}</small></button>`;
  }
  // 고른 동료 한 명을 크게 보여 주고, 할 일을 큰 단추로 놓는다
  function care(fn) {
    const h = chosen();
    if (!h) return '<p class="empty">명단이 비었다. 「이름 없는 부두」에서 동료를 구하자.</p>';
    return `<div class="care"><div class="big">${YD.art.portrait(h.key)}</div><div class="state"><h3>${h.name} <small>${h.role}${gear(h)}</small></h3>${vitals(h)}<p>체력 <b>${h.hp}/${h.maxHp}</b> · 스트레스 <b>${Math.round(h.stress)}</b></p><div class="tags">${trait(h)}${cracks(h)}${Lab.about(c, h).map(([n, t]) => `<b class="got" title="${t}">${n}</b>`).join('')}</div><small>${h.trait ? `${D.TRAITS[h.trait].desc}<br>` : ''}${nature(h)}</small></div><div class="deals">${fn(h)}</div></div>`;
  }
  // 숫돌집의 장신구 칸: 찬 것을 누르면 빼고, 가진 것을 누르면 찬다
  function trinkets(h) {
    if (!Lab.on(c, 'trinket')) return '';
    const one = (k, worn) => `<button type="button" class="${worn ? 'sel' : ''}" data-t="wear" data-v="${worn ? '' : k}" title="${Lab.TRINKETS[k].name}: ${Lab.TRINKETS[k].desc}">${YD.art.icon(k)}<span>${Lab.TRINKETS[k].name}<small>${worn ? '차고 있다 · ' : ''}${Lab.TRINKETS[k].desc}</small></span></button>`;
    return `<div class="trinkets">${h.trinket ? one(h.trinket, true) : ''}${c.trinkets.map((k) => one(k)).join('')}${h.trinket || c.trinkets.length ? '' : '<p>장신구가 없다. 강적과 목표의 적이 떨어뜨린다.</p>'}</div>`;
  }
  function graves() {
    if (!Lab.on(c, 'grave') || !c.graves.length) return c.lost.length ? `<p class="note">잃은 동료: ${c.lost.join(', ')}</p>` : '';
    return `<div class="graves"><b>${c.bless ? `${c.bless.name}의 가호: ${c.bless.text} (다음 탐험)` : `묘비에 한 잔 (은화 ${Lab.TOAST})`}</b>${c.graves.map((g, i) => `<button type="button" data-t="toast" data-v="${i}" ${c.bless ? 'disabled' : ''}>${g.name}<small>${Lab.blessing(g)[0]}</small></button>`).join('')}</div>`;
  }
  const ROOMS = {
    inn: () => care((h) => deal('rest', h.uid, `재우기<i>스트레스 −${T.restAmount(c)}</i>`, h)),
    clinic: () => care((h) => deal('heal', h.uid, '체력 치료<i>체력을 모두 회복</i>', h) + deal('crack', h.uid, '붕괴 치료<i>무너진 마음을 되돌린다</i>', h) + (h.trait ? deal('trait', h.uid, '버릇 고치기<i>다른 버릇으로 바뀐다</i>', h) : '')),
    forge: () => care((h) => deal('weapon', h.uid, `무기 ${h.weapon} → ${Math.min(3, h.weapon + 1)}<i>피해 +12%</i>`, h) + deal('mail', h.uid, `갑주 ${h.mail} → ${Math.min(3, h.mail + 1)}<i>체력 +${TW.mailHp}</i>`, h) + trinkets(h)),
    shop: () => `<div class="wares">${Object.keys(D.ITEMS).map((id) => `<div class="ware">${YD.art.icon(id)}<div><h3>${D.ITEMS[id].name}</h3><p>${D.ITEMS[id].desc}</p><p>가진 수 <b>${c.items[id]}</b> / ${TW.itemMax}</p></div>${deal('item', id, '산다')}</div>`).join('')}</div>`,
    board: () => (c.recruits.length ? `<div class="wares">${c.recruits.map((h) => `<div class="ware hire"><div class="mini">${YD.art.head(h.key)}</div><div><h3>${h.name} <small>${h.role}${gear(h)}</small></h3><p class="say-hire">“${h.temper ? D.TEMPERS[h.temper].hire : D.HEROES[h.key].tip}”</p></div><div class="about"><p class="born">${born(h)}</p><p class="know">${skillIcons(h.skills)}</p><p class="habit">${h.trait ? `「${D.TRAITS[h.trait].name}」 ${D.TRAITS[h.trait].desc}<br>` : ''}${nature(h)}</p></div>${deal('hire', h.uid, '맞아들인다', h)}</div>`).join('')}</div>` : '<p class="empty">오늘은 더 기다리는 떠돌이가 없다. 하룻밤 지나면 새로 온다.</p>') + graves(),
    tavern: () => {
      const h = chosen(), left = TW.betMax - (c.did.bet || 0);
      return `<div class="tavern"><div class="card-in"><h3>한잔하기</h3>${h ? deal('drink', h.uid, `${h.name}에게 한 잔<i>스트레스 −10~45</i>`, h) : ''}${deal('feast', 'all', '잔치 벌이기<i>전원 스트레스 −18</i>')}</div>
        <div class="card-in"><h3>주사위 <small>남은 판 ${left}</small></h3><p>두 개씩 굴려 큰 쪽이 판돈을 가진다.</p><div class="pair">${deal('bet', '10', '10 걸기')}${deal('bet', '25', '25 걸기')}</div></div>
        <div class="card-in jobs"><h3>의뢰 <small>하나만 맡을 수 있다</small></h3>${[...new Set([c.job, ...c.jobs])].filter(Boolean).map((id) => { const j = D.JOBS[id]; return `<button type="button" class="${c.job === id ? 'sel' : ''}" data-t="job" data-v="${id}"><b>${j.name}</b><em>은화 ${j.pay}</em><small>${c.job === id ? '맡았다 · ' : ''}${j.text}</small></button>`; }).join('')}</div>
        <p class="gossip">옆자리에서: “${D.GOSSIP[(c.seed + c.night * 7) % D.GOSSIP.length]}”</p></div>`;
    },
    yard: () => {
      const h = chosen();
      if (!h) return '<p class="empty">명단이 비었다.</p>';
      return `<div class="yard"><div class="who"><h3>${h.name} <small>${h.role}</small></h3><p>들고 갈 기술 <b>${h.skills.length} / 4</b></p><p>눌러서 넣고 뺀다. 모르는 기술은 배워야 한다.</p></div><div class="lesson">${D.HEROES[h.key].pool.map((k) => {
        const s = D.SKILLS[k], own = h.known.includes(k), on = h.skills.includes(k), why = own ? '' : T.blocked(c, 'learn', `${h.uid}:${k}`);
        return `<button type="button" class="${on ? 'sel' : ''} ${own ? '' : 'unknown'}" ${own ? `data-t="equip" data-v="${k}"` : `data-t="buy" data-a="learn" data-v="${h.uid}:${k}"`} aria-pressed="${on}" aria-disabled="${!!why}">${YD.art.icon(k)}<b>${s.name}</b><small>${s.desc}</small><em>${on ? '들고 간다' : own ? '두고 간다' : `배우기 은화 ${T.cost.learn(c)}`}</em></button>`;
      }).join('')}</div></div>`;
    },
    gate: gateRoom,
  };
  function gateRoom() {
    const exps = Object.keys(D.EXPEDITIONS).map((id) => {
      const e = D.EXPEDITIONS[id], lock = T.expeditionLocked(c, id);
      return `<button type="button" class="exp ${exp === id ? 'sel' : ''}" data-t="exp" data-v="${id}" aria-disabled="${!!lock}" aria-pressed="${exp === id}" title="${e.desc}"><b>${e.name}</b><i>${lock ? '잠김' : c.cleared[id] ? '돌파함' : e.depth}</i></button>`;
    }).join('');
    const cur = D.EXPEDITIONS[exp], open = T.wellOpen(c), om = Lab.on(c, 'omen') && Lab.OMENS[c.omen];
    const well = Lab.on(c, 'well') ? `<button type="button" class="exp well ${exp === 'well' ? 'sel' : ''}" data-t="exp" data-v="well" aria-disabled="${!open}" aria-pressed="${exp === 'well'}" title="${D.EXPEDITIONS.well.desc}"><b>밑 빠진 우물</b><i>${open ? (c.wellBest ? `${c.wellBest}승` : '끝없음') : '잠김'}</i></button>` : '';
    const slots = [3, 2, 1, 0].map((i) => {
      const h = T.hero(c, c.party[i]);
      return `<div class="slot ${h ? '' : 'none'}"><em class="rank">${i + 1}</em>${h ? `${YD.art.portrait(h.key)}<b>${h.name}</b>` : '<b>비어 있음</b>'}</div>${i ? `<button type="button" class="swap" data-t="swap" data-v="${i - 1}" ${c.party[i] ? '' : 'disabled'} aria-label="${i}열과 ${i + 1}열 바꾸기">⇄</button>` : ''}`;
    }).join('');
    const why = T.departBlocked(c, exp);
    return `<div class="exps ${well ? 'five' : ''}">${exps}${well}</div><p class="expinfo">${om ? `<span class="omen" title="${om.desc}">${YD.art.icon(c.omen)}${om.name}: ${om.desc}</span>` : ''}<b>${cur.goal}</b> ${cur.info}${cur.bonus ? ` · 보수 은화 ${cur.bonus}` : ''}${c.job ? ` · 의뢰: ${D.JOBS[c.job].text}` : ''}</p><div class="muster"><div class="slots">${slots}</div>
      <button type="button" id="departBtn" data-t="depart" aria-disabled="${!!why}">내려간다 ▼<small>${why || Object.keys(D.ITEMS).map((k) => `${D.ITEMS[k].name} ${c.items[k]}`).join(' · ')}</small></button></div>`;
  }

  function render() {
    const act = document.activeElement;
    const key = act && act.dataset && act.dataset.t ? ['t', 'a', 'v'].filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${act.dataset[k]}"]`).join('') : '';
    const list = $('town').querySelector('.people'), scroll = list ? list.scrollTop : 0;
    const b = TW.buildings[at];
    $('campaign').innerHTML = `<b>소금목 마을</b><span class="silver">${YD.art.icon('silver')}은화 ${c.silver}</span>
      <span class="nights" title="마지막 밤까지 「등을 삼킨 자」를 쓰러뜨려야 한다">${YD.art.icon('night')}밤 ${Math.min(c.night, TW.nights)} / ${TW.nights} ${Array.from({ length: TW.nights }, (_, i) => `<i class="${i < c.night - 1 ? 'past' : ''}"></i>`).join('')}</span>
      <button type="button" data-t="sleep" title="탐험하지 않고 모두 회복한다. 밤이 하나 줄어든다.">${armed ? '정말 하룻밤을 쓸까? 다시 누르기' : '하룻밤 보내기'}</button><button type="button" data-t="lab">실험실</button>${canSave ? '' : '<span class="badtext">저장 불가</span>'}`;
    $('town').innerHTML = `<div class="view">${scenery()}</div>
      <section class="room"><header><div><h2>${b.name}</h2><p>${b.desc}</p></div>${b.cost ? (c.built[at] ? `<p class="done">넓힘: ${b.up}</p>` : `<div class="grow">${deal('build', at, `넓히기: ${b.up}`)}</div>`) : ''}</header>${ROOMS[at]()}</section>${rosterList()}`;
    if (c.tale && document.getElementById('modal').hidden) showTale();
    if (Lab.waiting(c) && document.getElementById('modal').hidden) showPerk();
    const list2 = $('town').querySelector('.people');
    if (list2) list2.scrollTop = scroll;
    if (key) { const el = document.querySelector(key); if (el) el.focus({ preventScroll: true }); }
  }

  // 밤사이 마을에서 생긴 일
  function showTale() {
    const t = D.NIGHTS[c.tale];
    if (!t) { c.tale = null; return; }
    YD.ui.modal(`<p class="over">지난밤 소금목에서</p><h2>${t.title}</h2><p>${t.text}</p><div class="choices">${t.choices.map((ch, i) => {
      const no = T.taleBlocked(c, ch);
      return `<button type="button" data-t="tale" data-v="${i}" ${no ? 'disabled' : ''}><b>${ch.role ? `[${D.HEROES[ch.role].role}] ` : ''}${ch.label}</b><small>${ch.hint}${no ? ` (${no})` : ''}</small></button>`;
    }).join('')}</div>`);
  }
  // 승급: 둘 중 하나
  function showPerk() {
    const h = Lab.waiting(c);
    YD.ui.modal(`<p class="over">승급 ${(h.perks || []).length + 1} / ${Lab.RANKS.length}</p><h2>${YD.util.josa(h.name, '이', '가')} 한 단계 올라섰다</h2><p>${h.role}. 살아 돌아온 탐험 ${h.trips}번. 무엇을 익힐까?</p><div class="choices two">${h.perkPick.map((k, i) => `<button type="button" data-t="perk" data-v="${i}"><b>${Lab.PERKS[k].name}</b><small>${Lab.PERKS[k].desc}</small></button>`).join('')}</div>`);
  }
  function showLab() {
    YD.ui.modal(`<h2>실험실</h2><p>시험 중인 콘텐츠입니다. 누르면 켜지고 꺼집니다. 꺼도 모아 둔 것은 지워지지 않고, 다음 탐험부터 적용됩니다.</p><div class="labs">${Object.keys(Lab.LIST).map((k, i) => { const l = Lab.LIST[k], on = Lab.on(c, k); return `<button type="button" class="${on ? 'sel' : ''}" data-t="toggle" data-v="${k}" aria-pressed="${on}">${YD.art.icon(l.icon)}<span><b>${i + 1}. ${l.name}</b><small>${l.desc}</small><i>${l.where}</i></span><em>${on ? '켜짐' : '꺼짐'}</em></button>`; }).join('')}</div><div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button></div>`, 'wide');
  }
  const ACT = {
    lab() { showLab(); return true; },
    toggle(d) { c.lab[d.v] = !c.lab[d.v]; if (exp === 'well') exp = 'shallow'; const s = document.querySelector('#modal .box').scrollTop; showLab(); document.querySelector('#modal .box').scrollTop = s; },
    perk(d) { const h = Lab.choosePerk(c, +d.v); YD.ui.closeModal(); if (h) { YD.sound.play('heal'); YD.ui.toast(`${h.name}: 「${Lab.PERKS[h.perks[h.perks.length - 1]].name}」`); } },
    wear(d) { Lab.wear(c, chosen().uid, d.v); },
    toast(d) { const why = Lab.toastGrave(c, +d.v); YD.ui.toast(why || `${c.bless.name}의 묘비에 술을 올렸다. 다음 탐험: ${c.bless.text}`); },
    tale(d) {
      const r = T.answerTale(c, +d.v);
      if (!r) return true;
      YD.ui.modal(`<h2>${r.title}</h2><p>${r.text}</p>${r.notes.length ? `<ul class="notes">${r.notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}<div class="row"><button type="button" class="main" data-t="taleEnd">마을로</button></div>`);
    },
    taleEnd() { YD.ui.closeModal(); },
    job(d) { T.takeJob(c, d.v); },
    equip(d) { const why = T.toggleSkill(c, chosen().uid, d.v); if (why) YD.ui.toast(why); },
    open(d) { at = d.v; const p = $('town').querySelector('.people'); if (p) p.scrollTop = 0; },
    exp(d) { const lock = d.v === 'well' ? (T.wellOpen(c) ? '' : '탐험지를 하나 돌파하면 열린다') : T.expeditionLocked(c, d.v); if (lock) YD.ui.toast(lock); else exp = d.v; },
    who(d) { who = d.v; },
    pick(d) { who = d.v; if (!T.toggleParty(c, d.v)) YD.ui.toast('네 명이 모두 찼다. 먼저 한 명을 빼야 한다.'); },
    swap(d) { T.swapParty(c, +d.v); },
    buy(d) { const r = T.buy(c, d.a, d.v); YD.ui.toast(r.text); if (r.ok) YD.sound.play('heal'); },
    sleep() {
      if (!armed) { armed = true; return; }
      armed = false;
      const lines = T.passNight(c);
      if (c.over) { save(); YD.ui.showEnding(c, lines); } else YD.ui.toast('모두 쉬었다. 밤이 하나 지났다.');
    },
    depart() {
      const run = T.depart(c, exp);
      if (!run) { YD.ui.toast(T.departBlocked(c, exp)); return; }
      YD.ui.startRun(run); // 탐험 중에는 ui.js가 행동마다 저장한다
      return true;
    },
  };
  function onAct(e) {
    const t = e.target.closest('[data-t]');
    if (!t || !c || document.body.dataset.mode !== 'town') return;
    const d = t.dataset;
    if (d.t !== 'sleep') armed = false;
    if (d.t !== 'buy') YD.sound.play('click');
    if (ACT[d.t](d)) return;
    save();
    render();
  }
  document.addEventListener('click', onAct);
  document.addEventListener('keydown', (e) => { // SVG 건물도 키보드로 열 수 있게
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('bld')) { e.preventDefault(); onAct(e); }
  });

  function show() {
    document.body.dataset.mode = 'town';
    armed = false;
    if (c.over) { YD.ui.showEnding(c, []); }
    else {
      if (T.expeditionLocked(c, exp)) exp = 'shallow';
      at = c.roster.length < TW.partySize ? 'board' : 'gate';
    }
    render();
  }
  YD.townUI = {
    fresh(seed) { c = T.newCampaign(seed); exp = 'shallow'; save(); show(); },
    resume() {
      c = load(); exp = 'shallow';
      if (!c) return false;
      const run = T.resumeRun(c);
      if (run) YD.ui.startRun(run); else show();
      return true;
    },
    saveRun(run) { if (c && run && !run.settled) save(run); },
    saved() { const s = load(); return s && !s.over ? s : null; },
    settle(run) { const lines = T.comeHome(c, run); save(); return lines; },
    show,
    get campaign() { return c; },
  };
})(window);
