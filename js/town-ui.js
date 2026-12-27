// 마을 화면. 규칙은 town.js에 맡긴다.
(function (root) {
  const YD = root.YD, D = YD.data, T = YD.town, TW = D.TOWN;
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
  const PLACE = { clinic: [335, 378, 158], gate: [600, 362, 176], forge: [875, 366, 158], inn: [175, 560, 184], board: [1010, 566, 182], shop: [630, 572, 182] };
  function scenery() {
    const blds = Object.keys(PLACE).map((id) => { // 뒤쪽 건물부터 그린다
      const [x, y, size] = PLACE[id], name = TW.buildings[id].name + (c.built[id] ? ' ＋' : ''), w = name.length * 17 + 26;
      return `<g class="bld ${id === at ? 'on' : ''}" data-t="open" data-v="${id}" tabindex="0" role="button" aria-label="${TW.buildings[id].name}" transform="translate(${x} ${y})">
      <ellipse cy="-2" rx="${size * 0.46}" ry="15" fill="#0d0b0a" opacity=".55"/><image href="assets/scene/town_${id}.webp" x="${-size / 2}" y="${10 - size * 0.965}" width="${size}" height="${size}"/>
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
  const gear = (h) => `${h.weapon ? ` 무기${h.weapon}` : ''}${h.mail ? ` 갑주${h.mail}` : ''}`;
  // 오른쪽 명단: 입구에서는 누르면 출발조에 넣고 빼며, 다른 시설에서는 돌볼 동료를 고른다
  function rosterList() {
    const pick = at === 'gate', cur = chosen();
    return `<aside class="roster"><h3>동료 <small>${c.roster.length} / ${TW.rosterMax}</small></h3><p>${pick ? '눌러서 출발조에 넣고 뺀다' : ['inn', 'clinic', 'forge'].includes(at) ? '눌러서 돌볼 동료를 고른다' : '함께 있는 동료'}</p>
      <div class="people">${c.roster.map((h) => {
        const rank = c.party.indexOf(h.uid) + 1;
        return `<button type="button" class="row-hero ${rank ? 'in' : ''} ${['inn', 'clinic', 'forge'].includes(at) && cur === h ? 'cur' : ''}" data-t="${pick ? 'pick' : 'who'}" data-v="${h.uid}"><span class="mini">${YD.art.head(h.key)}${rank ? `<em class="rank">${rank}</em>` : ''}</span><span class="info"><b>${h.name}<small>${h.role}${gear(h)}</small></b>${vitals(h)}<span class="tags">${cracks(h)}</span></span></button>`;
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
    return `<div class="care"><div class="big">${YD.art.portrait(h.key)}</div><div class="state"><h3>${h.name} <small>${h.role}${gear(h)}</small></h3>${vitals(h)}<p>체력 <b>${h.hp}/${h.maxHp}</b> · 스트레스 <b>${Math.round(h.stress)}</b></p><div class="tags">${cracks(h)}</div></div><div class="deals">${fn(h)}</div></div>`;
  }
  const ROOMS = {
    inn: () => care((h) => deal('rest', h.uid, `재우기<i>스트레스 −${T.restAmount(c)}</i>`, h)),
    clinic: () => care((h) => deal('heal', h.uid, '체력 치료<i>체력을 모두 회복</i>', h) + deal('crack', h.uid, '붕괴 치료<i>무너진 마음을 되돌린다</i>', h)),
    forge: () => care((h) => deal('weapon', h.uid, `무기 ${h.weapon} → ${Math.min(3, h.weapon + 1)}<i>피해 +12%</i>`, h) + deal('mail', h.uid, `갑주 ${h.mail} → ${Math.min(3, h.mail + 1)}<i>체력 +${TW.mailHp}</i>`, h)),
    shop: () => `<div class="wares">${Object.keys(D.ITEMS).map((id) => `<div class="ware">${YD.art.icon(id)}<div><h3>${D.ITEMS[id].name}</h3><p>${D.ITEMS[id].desc}</p><p>가진 수 <b>${c.items[id]}</b> / ${TW.itemMax}</p></div>${deal('item', id, '산다')}</div>`).join('')}</div>`,
    board: () => (c.recruits.length ? `<div class="wares">${c.recruits.map((h) => `<div class="ware hire"><div class="mini">${YD.art.head(h.key)}</div><div><h3>${h.name} <small>${h.role}${gear(h)}</small></h3><p>${D.HEROES[h.key].tip}</p></div>${deal('hire', h.uid, '맞아들인다', h)}</div>`).join('')}</div>` : '<p class="empty">오늘은 더 기다리는 떠돌이가 없다. 하룻밤 지나면 새로 온다.</p>') + (c.lost.length ? `<p class="note">잃은 동료: ${c.lost.join(', ')}</p>` : ''),
    gate: gateRoom,
  };
  function gateRoom() {
    const exps = Object.keys(D.EXPEDITIONS).map((id) => {
      const e = D.EXPEDITIONS[id], lock = T.expeditionLocked(c, id);
      return `<button type="button" class="exp ${exp === id ? 'sel' : ''}" data-t="exp" data-v="${id}" aria-disabled="${!!lock}" aria-pressed="${exp === id}" title="${e.desc}"><b>${e.name}</b><i>${e.depth}${c.cleared[id] ? ' · 돌파함' : ''}</i><small>${lock || `${e.info}${e.bonus ? ` · 보수 ${e.bonus}` : ''}`}</small></button>`;
    }).join('');
    const slots = [3, 2, 1, 0].map((i) => {
      const h = T.hero(c, c.party[i]);
      return `<div class="slot ${h ? '' : 'none'}"><em class="rank">${i + 1}</em>${h ? `${YD.art.portrait(h.key)}<b>${h.name}</b>` : '<b>비어 있음</b>'}</div>${i ? `<button type="button" class="swap" data-t="swap" data-v="${i - 1}" ${c.party[i] ? '' : 'disabled'} aria-label="${i}열과 ${i + 1}열 바꾸기">⇄</button>` : ''}`;
    }).join('');
    const why = T.departBlocked(c, exp);
    return `<div class="exps">${exps}</div><div class="muster"><div class="slots">${slots}</div>
      <button type="button" id="departBtn" data-t="depart" aria-disabled="${!!why}">내려간다 ▼<small>${why || Object.keys(D.ITEMS).map((k) => `${D.ITEMS[k].name} ${c.items[k]}`).join(' · ')}</small></button></div>`;
  }

  function render() {
    const act = document.activeElement;
    const key = act && act.dataset && act.dataset.t ? ['t', 'a', 'v'].filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${act.dataset[k]}"]`).join('') : '';
    const list = $('town').querySelector('.people'), scroll = list ? list.scrollTop : 0;
    const b = TW.buildings[at];
    $('campaign').innerHTML = `<b>소금목 마을</b><span class="silver">${YD.art.icon('silver')}은화 ${c.silver}</span>
      <span class="nights" title="마지막 밤까지 「등을 삼킨 자」를 쓰러뜨려야 한다">${YD.art.icon('night')}밤 ${Math.min(c.night, TW.nights)} / ${TW.nights} ${Array.from({ length: TW.nights }, (_, i) => `<i class="${i < c.night - 1 ? 'past' : ''}"></i>`).join('')}</span>
      <button type="button" data-t="sleep" title="탐험하지 않고 모두 회복한다. 밤이 하나 줄어든다.">${armed ? '정말 하룻밤을 쓸까? 다시 누르기' : '하룻밤 보내기'}</button>${canSave ? '' : '<span class="badtext">저장 불가</span>'}`;
    $('town').innerHTML = `<div class="view">${scenery()}</div>
      <section class="room"><header><div><h2>${b.name}</h2><p>${b.desc}</p></div>${b.cost ? (c.built[at] ? `<p class="done">넓힘: ${b.up}</p>` : `<div class="grow">${deal('build', at, `넓히기: ${b.up}`)}</div>`) : ''}</header>${ROOMS[at]()}</section>${rosterList()}`;
    const list2 = $('town').querySelector('.people');
    if (list2) list2.scrollTop = scroll;
    if (key) { const el = document.querySelector(key); if (el) el.focus({ preventScroll: true }); }
  }

  const ACT = {
    open(d) { at = d.v; const p = $('town').querySelector('.people'); if (p) p.scrollTop = 0; },
    exp(d) { const lock = T.expeditionLocked(c, d.v); if (lock) YD.ui.toast(lock); else exp = d.v; },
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
