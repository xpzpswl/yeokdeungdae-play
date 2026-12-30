// 마을 화면. 규칙은 town.js에 맡긴다.
(function (root) {
  const YD = root.YD, D = YD.data, T = YD.town, Lab = YD.lab, TW = D.TOWN;
  const $ = (id) => document.getElementById(id);
  const SAVE = 'yeokdeungdae.save';
  const WU = YD.town2UI, JU = YD.journeyUI; // 마을 묶음과 긴 여정 묶음
  const HU = YD.heroesUI; // 3번 영웅 묶음의 화면 조각
  let c = null; // 현재 캠페인
  let at = 'gate'; // 열어 둔 시설
  let exp = 'shallow'; // 고른 탐험지
  let mis = 'hunt'; // 고른 임무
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
  const PLACE = { clinic: [325, 376, 128], gate: [600, 362, 150], forge: [877, 372, 130], inn: [173, 562, 150], board: [988, 568, 148], shop: [608, 570, 148], tavern: [436, 500, 112], yard: [794, 494, 104] };
  const WORLD = { top: 120, w: 1200, h: 680 }; // 지도에서 둘러볼 수 있는 곳
  const SIGN = YD.phone.phone ? 17 : 15.5; // 간판 글자 크기
  const picOf = (id) => `assets/scene/town_${id}${Lab.lv(c, id) >= 2 ? '_up' : ''}.webp`; // 2단계부터 넓힌 그림
  function scenery() {
    const blds = Object.keys(PLACE).sort((a, b) => PLACE[a][1] - PLACE[b][1]).map((id) => { // 뒤쪽 건물부터 그린다
      const [x, y, base] = PLACE[id], size = base * (1 + (id === 'gate' ? 0 : 0.04) * Lab.lv(c, id)), // 입구는 화면 위에 닿아 있어 키우지 않는다
        name = TW.buildings[id].name + (Lab.lv(c, id) ? ' ' + '◆'.repeat(Lab.lv(c, id)) : ''), w = name.length * SIGN + 20;
      return `<g class="bld ${id === at ? 'on' : ''}" data-t="open" data-v="${id}" tabindex="0" role="button" aria-label="${TW.buildings[id].name}" transform="translate(${x} ${y})">
      <ellipse cy="-2" rx="${size * 0.46}" ry="15" fill="#0d0b0a" opacity=".55"/><image href="${picOf(id)}" x="${-size / 2}" y="${10 - size * 0.965}" width="${size}" height="${size}"/>
      <rect class="sign" x="${-w / 2}" y="10" width="${w}" height="${SIGN * 1.55}" rx="3"/><text y="${10 + SIGN * 1.16}" style="font-size:${SIGN * 1.06}px">${name}</text></g>`;
    }).join('');
    return `<svg viewBox="0 ${WORLD.top} ${WORLD.w} ${WORLD.h}" role="group" aria-label="소금목 마을 지도">
      <image href="assets/scene/town_map.jpg" width="1200" height="800"/>
      ${WU.lots(c, at)}${blds}</svg>`;
  }

  // ---------- 조각 ----------
  let who = null; // 시설에서 돌볼 동료
  const chosen = () => T.hero(c, who) || T.hero(c, c.party[0]) || c.roster[0];
  const vitals = (h) => `<div class="bar hp"><i style="width:${(h.hp / h.maxHp) * 100}%"></i><span>${h.hp}/${h.maxHp}</span></div>${YD.ui.stressPips(h.stress)}`;
  const cracks = (h) => h.cracks.map((k) => `<b class="crack" title="${D.CRACKS[k].desc}">${D.CRACKS[k].name}</b>`).join('') + (Lab.on(c, 'ill') && h.ill ? `<b class="ill" title="병: ${Lab.ILLS[h.ill].desc}">${Lab.ILLS[h.ill].name}</b>` : '');
  const trait = (h, all) => (Lab.on(c, 'quirk') ? HU.habits(c, h, all) : h.trait && D.TRAITS[h.trait] ? `<b class="trait" title="${D.TRAITS[h.trait].desc}">${D.TRAITS[h.trait].name}</b>` : '');
  // 사람마다 다른 점: 타고난 몸, 성격, 무너지는 버릇
  const nature = (h) => (h.temper ? `성격 「${D.TEMPERS[h.temper].name}」 · 무너지면 「${D.CRACKS[h.fate].name}」` : '');
  const born = (h) => {
    const d = D.HEROES[h.key], b = h.born || {}, out = [];
    const add = (n, v, u) => { if (Math.round(v)) out.push(`<span class="${v > 0 ? 'up' : 'down'}">${n} ${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))}${u || ''}</span>`); };
    add('체력', h.maxHp - d.hp - h.mail * TW.mailHp); add('피해', (b.dmg || 0) * 100, '%'); add('속도', h.speed - d.speed); add('회피', h.dodge - d.dodge); add('명중', b.acc || 0); add('치명', b.crit || 0);
    return out.join('') || '<span>평범한 몸</span>';
  };
  const skillIcons = (list) => list.map((k) => `<span title="${D.SKILLS[k].name}: ${D.SKILLS[k].desc}">${YD.art.icon(k)}</span>`).join('');
  const CARE = ['inn', 'clinic', 'forge', 'tavern', 'yard', 'board']; // 동료를 골라 돌보는 곳
  const gear = (h) => `${h.weapon ? ` 무기${h.weapon}` : ''}${h.mail ? ` 갑주${h.mail}` : ''}`;
  // 오른쪽 명단: 입구에서는 누르면 출발조에 넣고 빼며, 다른 시설에서는 돌볼 동료를 고른다
  function rosterList() {
    const pick = at === 'gate', cur = chosen();
    return `<aside class="roster"><h3>동료 <small>${c.roster.length} / ${T.rosterMax(c)}</small></h3><p>${pick ? '눌러서 출발조에 넣고 뺀다' : CARE.includes(at) ? '눌러서 돌볼 동료를 고른다' : '함께 있는 동료'}</p>
      <div class="people">${c.roster.map((h) => {
        const rank = c.party.indexOf(h.uid) + 1;
        return `<button type="button" class="row-hero ${rank ? 'in' : ''} ${CARE.includes(at) && cur === h ? 'cur' : ''}" data-t="${pick ? 'pick' : 'who'}" data-v="${h.uid}"><span class="mini">${YD.art.head(h)}${rank ? `<em class="rank">${rank}</em>` : ''}${HU.level(c, h)}</span><span class="info"><b>${h.name}<small>${h.role}${gear(h)}</small></b>${vitals(h)}<span class="tags">${WU.offTag(c, h)}${JU.outTag(c, h)}${trait(h)}${cracks(h)}</span></span></button>`;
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
    return `<div class="care"><div class="big">${YD.art.portrait(h)}</div><div class="state"><h3>${h.name} <small>${h.role}${HU.level(c, h, true)}${gear(h)}</small></h3>${vitals(h)}<p>체력 <b>${h.hp}/${h.maxHp}</b> · 스트레스 <b>${Math.round(h.stress)}</b></p><div class="tags">${WU.offTag(c, h)}${trait(h, true)}${cracks(h)}${Lab.about(c, h).filter((x) => !x[2] && x[1] !== '훈련한 기술').map(([n, t]) => `<b class="got" title="${t}">${n}</b>`).join('')}</div><small>${h.trait && !Lab.on(c, 'quirk') ? `${D.TRAITS[h.trait].desc}<br>` : ''}${nature(h)}</small></div><div class="deals">${fn(h)}</div></div>`;
  }
  // 대장간의 장신구 칸: 찬 것을 누르면 빼고, 가진 것을 누르면 찬다
  function trinkets(h) {
    if (!Lab.on(c, 'trinket')) return '';
    if (Lab.on(c, 'twin')) return HU.trinkets(c, h);
    const one = (k, worn) => `<button type="button" class="${worn ? 'sel' : ''}" data-t="wear" data-v="${worn ? '' : k}" title="${Lab.TRINKETS[k].name}: ${Lab.TRINKETS[k].desc}">${YD.art.icon(k)}<span>${Lab.TRINKETS[k].name}<small>${worn ? '차고 있다 · ' : ''}${Lab.TRINKETS[k].desc}</small></span></button>`;
    return `<div class="trinkets">${h.trinket ? one(h.trinket, true) : ''}${c.trinkets.map((k) => one(k)).join('')}${h.trinket || c.trinkets.length ? '' : '<p>장신구가 없다. 강적이나 목표인 적을 쓰러뜨리면 나온다.</p>'}</div>`;
  }
  // 여관의 짐승 칸: 하나만 데려간다
  function petBox() {
    if (!Lab.on(c, 'pet')) return '';
    return `<div class="trinkets pets">${c.pets.map((k) => { const p = Lab.PETS[k]; return `<button type="button" class="${c.pet === k ? 'sel' : ''}" data-t="pet" data-v="${k}" aria-pressed="${c.pet === k}" title="${p.name}: ${p.desc}"><img class="icon" src="assets/pets/${k}.webp" alt=""><span>${p.nick}</span></button>`; }).join('')}<p>함께 간다: ${Lab.PETS[c.pet].name}. ${Lab.PETS[c.pet].desc}.${c.pets.length < Object.keys(Lab.PETS).length ? ' 다른 짐승은 던전에서 만날 수 있다.' : ''}</p></div>`;
  }
  // 도감: 쓰러뜨린 적과 알아낸 약점
  function showDex() {
    const RES = { stun: '기절', bleed: '출혈', blight: '부식', move: '이동' }, keys = Object.keys(D.FOES).concat(Object.values(Lab.SECOND).filter((k) => c.dex[k])), met = keys.filter((k) => c.dex[k]);
    YD.ui.modal(`<h2>적 도감 <small>${met.length} / ${keys.length}</small></h2><p>같은 적을 여러 번 쓰러뜨리면 약점을 알게 된다. 단계가 오를 때마다 그 적에게 피해 +${Math.round(Lab.STEP * 100)}%, 은화 +10.</p><div class="dex">${keys.map((k) => {
      const n = c.dex[k] || 0, lv = Lab.level(c.dex, k), next = Lab.steps(k)[lv];
      return n ? `<div title="${D.FOES[k].tip}">${YD.art.face(k)}<span><b>${D.FOES[k].name} <em>${'◆'.repeat(lv)}${'◇'.repeat(3 - lv)}</em></b><small>${next ? `${n} / ${next}마리` : `${n}마리 · 다 알아냈다`}${lv ? ` · 피해 +${Math.round(lv * Lab.STEP * 100)}%` : ''}</small><small>잘 통하는 것: ${RES[Lab.weak(k)]}</small></span></div>` : '<div class="none"><span class="face">?</span><span><b>아직 모르는 적</b></span></div>';
    }).join('')}</div>${YD.exploreUI.dex(c)}<div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button>${WU.links(c)}</div>`, 'wide');
  }
  // 사흘에 한 번 오는 행상
  const wagon = () => (c.wagon.length && Lab.on(c, 'wagon') ? `<div class="wagon"><b>${YD.art.icon('cart')}외바퀴 행상<small>오늘 하루만</small></b>${c.wagon.map((w) => deal('wagon', w.id, `${YD.art.icon(w.id)}<span>${Lab.TRINKETS[w.id].name}${HU.grade(c, w.id)}<i>${Lab.TRINKETS[w.id].desc}</i></span>`)).join('')}</div>` : '');
  // 증축: 지금 있는 건물의 다음 단계 단추, 그리고 마을 전체를 보는 창
  const price = (n) => `<span class="price">${YD.art.icon('silver')}${n[0]}${Object.keys(Lab.MATS).map((k, i) => (n[i + 1] ? `<span class="${c.mats[k] < n[i + 1] ? 'short' : ''}" title="${Lab.MATS[k].name}">${YD.art.icon(k)}${n[i + 1]}</span>` : '')).join('')}</span>`;
  function growBtn(id) {
    const n = Lab.nextUp(c, id), why = T.blocked(c, 'build', id);
    return n ? `<button type="button" data-t="buy" data-a="build" data-v="${id}" aria-disabled="${!!why}" title="${why}">${Lab.lv(c, id) + 1}단계: ${n[4]}${price(n)}</button>` : '<p class="done">다 넓혔다</p>';
  }
  let building = false;
  function showBuild() {
    building = true;
    const stock = Object.keys(Lab.MATS).map((k) => `<span>${YD.art.icon(k)}${Lab.MATS[k].name} <b>${c.mats[k]}</b></span>`).join('');
    YD.ui.modal(`<h2>마을 증축</h2><p class="stock"><span>${YD.art.icon('silver')}은화 <b>${c.silver}</b></span>${stock}<small>자재는 탐험에서 싸워 이길 때마다 줍는다. 강적과 목표인 적은 도면도 떨어뜨린다.</small></p><div class="builds">${Object.keys(PLACE).map((id) => { const l = Lab.lv(c, id); return `<div><img src="${picOf(id)}" alt=""><div><h3>${TW.buildings[id].name} <em>${'◆'.repeat(l)}${'◇'.repeat(Lab.TOP - l)}</em></h3>${growBtn(id)}</div></div>`; }).join('')}</div>
      ${WU.lotNote(c)}<div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button>${Object.keys(Lab.SWAPS).map((to) => { const [from, n, m] = Lab.SWAPS[to]; return `<button type="button" data-t="trade" data-v="${to}" ${c.mats[from] < n ? 'disabled' : ''}>${Lab.MATS[from].name} ${n} → ${Lab.MATS[to].name} ${m}</button>`; }).join('')}</div>`, 'wide');
  }
  function graves() {
    if (!Lab.on(c, 'grave') || !c.graves.length) return c.lost.length ? `<p class="note">잃은 동료: ${c.lost.join(', ')}</p>` : '';
    return `<div class="graves"><b>${c.bless ? `${c.bless.name}의 가호: ${c.bless.text} (다음 탐험)` : `묘비에 한 잔 (은화 ${Lab.TOAST})`}</b>${c.graves.map((g, i) => `<button type="button" data-t="toast" data-v="${i}" ${c.bless ? 'disabled' : ''}>${g.name}<small>${Lab.blessing(g)[0]}</small></button>`).join('')}</div>`;
  }
  const ROOMS = {
    inn: () => care((h) => WU.inn(c, h, deal, T.restAmount(c)) + petBox()),
    clinic: () => care((h) => deal('heal', h.uid, '체력 치료<i>체력을 가득 채운다</i>', h) + deal('crack', h.uid, '붕괴 치료<i>무너진 마음을 되돌린다</i>', h) + (h.ill && Lab.on(c, 'ill') ? deal('cure', h.uid, `병 치료<i>${Lab.ILLS[h.ill].name}: ${Lab.ILLS[h.ill].desc}</i>`, h) : '') + (Lab.on(c, 'quirk') ? HU.clinic(c, h, deal) : h.trait ? deal('trait', h.uid, '버릇 고치기<i>다른 버릇으로 바뀐다</i>', h) : '')),
    forge: () => care((h) => deal('weapon', h.uid, `무기 ${h.weapon} → ${Math.min(4, h.weapon + 1)}<i>피해 +12%</i>`, h) + deal('mail', h.uid, `갑주 ${h.mail} → ${Math.min(4, h.mail + 1)}<i>체력 +${TW.mailHp}</i>`, h) + trinkets(h)),
    shop: () => YD.exploreUI.shop(c, deal) + wagon(),
    board: () => (c.recruits.length ? `<div class="wares">${c.recruits.map((h) => `<div class="ware hire"><div class="mini">${YD.art.head(h)}</div><div><h3>${h.name} <small>${h.role}${gear(h)}</small></h3><p class="say-hire">“${h.temper ? D.TEMPERS[h.temper].hire : D.HEROES[h.key].tip}”</p></div><div class="about"><p class="born">${born(h)}</p><p class="know">${skillIcons(h.skills)}</p><p class="habit">${Lab.on(c, 'quirk') ? HU.habitLines(c, h) : h.trait ? `「${D.TRAITS[h.trait].name}」 ${D.TRAITS[h.trait].desc}<br>` : ''}${nature(h)}</p></div>${deal('hire', h.uid, '맞아들인다', h)}</div>`).join('')}</div>` : '<p class="empty">오늘은 더 찾아온 떠돌이가 없다. 하룻밤 자고 나면 새로 온다.</p>') + graves() + WU.pier(c, chosen(), deal),
    w_lots: () => WU.lotRoom(c),
    tavern: () => {
      const h = chosen(), left = T.betMax(c) - (c.did.bet || 0);
      return `<div class="tavern"><div class="card-in"><h3>한잔하기</h3>${h ? WU.tavern(c, h, deal) : ''}${deal('feast', 'all', `잔치 벌이기<i>전원 스트레스 −${T.feastAmount(c)}</i>`)}</div>
        <div class="card-in"><h3>주사위 <small>남은 판 ${left}</small></h3><p>두 개씩 굴려 큰 쪽이 판돈을 가져간다.</p><div class="pair">${deal('bet', '10', '10 걸기')}${deal('bet', '25', '25 걸기')}</div></div>
        <div class="card-in jobs"><h3>의뢰 <small>하나만 맡을 수 있다</small></h3>${[...new Set([c.job, ...c.jobs])].filter(Boolean).map((id) => { const j = D.JOBS[id]; return `<button type="button" class="${c.job === id ? 'sel' : ''}" data-t="job" data-v="${id}"><b>${j.name}</b><em>은화 ${T.jobPay(c, id)}</em><small>${c.job === id ? '맡았다 · ' : ''}${j.text}</small></button>`; }).join('')}</div>
        <p class="gossip">옆자리에서: “${D.GOSSIP[(c.seed + c.night * 7) % D.GOSSIP.length]}”</p></div>`;
    },
    yard: () => {
      const h = chosen();
      if (!h) return '<p class="empty">명단이 비었다.</p>';
      return `<div class="yard"><div class="who"><h3>${h.name} <small>${h.role}</small></h3><p>들고 갈 기술 <b>${h.skills.length} / 4</b></p><p>눌러서 넣고 뺀다. 모르는 기술은 배워야 한다.</p>${HU.yard(c, h)}</div><div class="lesson">${D.HEROES[h.key].pool.map((k) => {
        const s = D.SKILLS[k], own = h.known.includes(k), on = h.skills.includes(k), why = own ? '' : T.blocked(c, 'learn', `${h.uid}:${k}`);
        const n = (h.train || {})[k] || 0, drill = own && Lab.on(c, 'train') && Lab.drillable(s), no = drill && T.blocked(c, 'train', `${h.uid}:${k}`);
        return `<div class="les"><button type="button" class="${on ? 'sel' : ''} ${own ? '' : 'unknown'}" ${own ? `data-t="equip" data-v="${k}"` : `data-t="buy" data-a="learn" data-v="${h.uid}:${k}"`} aria-pressed="${on}" aria-disabled="${!!why}">${YD.art.icon(k)}<b>${s.name}</b><small>${s.desc}</small><em>${on ? '들고 간다' : own ? '두고 간다' : `배우기 은화 ${T.cost.learn(c)}`}</em></button>${drill ? `<button type="button" class="train" data-t="buy" data-a="train" data-v="${h.uid}:${k}" aria-disabled="${!!no}" title="${no || '단계가 오를 때마다 피해나 회복이 늘고 더 잘 맞는다'}">${'◆'.repeat(n)}${'◇'.repeat(3 - n)}<span>${n >= Lab.drillMax(c) ? (n >= 3 ? '끝' : '마당 2단계 필요') : `훈련 ${T.cost.train(c, h, k)}`}</span></button>` : ''}</div>`;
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
    const depth = JU.depthOf(c, exp), slots = [3, 2, 1, 0].map((i) => {
      const h = T.hero(c, c.party[i]);
      return `<div class="slot ${h ? '' : 'none'}"><em class="rank">${i + 1}</em>${h ? `${YD.art.portrait(h)}<b>${h.name}</b>` : '<b>비어 있음</b>'}</div>${i ? `<button type="button" class="swap" data-t="swap" data-v="${i - 1}" ${c.party[i] ? '' : 'disabled'} aria-label="${i}열과 ${i + 1}열 바꾸기">⇄</button>` : ''}`;
    }).join('');
    const why = T.departBlocked(c, exp, depth), XU = YD.exploreUI, bag = XU.townBag(c);
    if (!YD.explore.missions(c, exp).includes(mis)) mis = 'hunt';
    return `<div class="exps ${well ? 'five' : ''}">${exps}${well}${JU.core(c, exp)}</div>${JU.depths(c, exp)}${XU.missions(c, exp, mis, depth)}<p class="expinfo">${om ? `<span class="omen" title="${om.desc}">${YD.art.icon(c.omen)}${om.name}: ${om.desc}</span>` : ''}${Lab.on(c, 'nemesis') && c.nemesis && exp !== 'well' ? `<span class="omen foe" title="쓰러뜨리면 현상금 은화 ${Lab.bounty(c.nemesis.lv)}">숙적 <u>${Lab.foeName(c.nemesis)}</u> ${c.nemesis.lv}단계</span>` : ''}<b>${XU.goal(exp, mis)}</b> ${mis === 'hunt' ? cur.info : ''}${cur.bonus && !Lab.on(c, 'mission') ? ` · 보수 은화 ${cur.bonus}` : ''}${c.job ? ` · 의뢰: ${D.JOBS[c.job].text}` : ''}</p><div class="muster"><div class="slots">${slots}</div>
      ${bag ? '<div class="go">' : ''}<button type="button" id="departBtn" data-t="depart" aria-disabled="${!!why}">내려간다 ▼<small>${why || (bag ? (XU.missions(c, exp, mis) ? `임무: ${YD.explore.MISSIONS[mis].name}` : cur.name) : YD.explore.OLD.map((k) => `${D.ITEMS[k].name} ${c.items[k]}`).join(' · '))}</small></button>${bag ? `${XU.bagLine(c)}</div>` : ''}</div>`;
  }

  // ---------- 지도 둘러보기: 끌어서 움직인다 ----------
  let wide = false; // 시설 창을 접었나
  let goTo = true; // 다음에 그릴 때 고른 건물로 지도를 옮긴다
  const map = YD.handsUI.pan(() => $('town').querySelector('.pan'), WORLD);
  const shortcuts = () => `<nav class="jumps" aria-label="시설 바로가기">${['gate', ...Object.keys(PLACE).filter((k) => k !== 'gate'), ...(WU.lotsOpen(c) ? ['w_lots'] : [])].map((id) => `<button type="button" class="${id === 'gate' ? 'main' : ''}" data-t="open" data-v="${id}">${id === 'w_lots' ? '빈터' : TW.buildings[id].name}${id === 'gate' ? ' ▶' : ''}</button>`).join('')}</nav>`;
  function render() {
    const act = document.activeElement;
    const key = act && act.dataset && act.dataset.t ? ['t', 'a', 'v'].filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${act.dataset[k]}"]`).join('') : '';
    const list = $('town').querySelector('.people'), scroll = list ? list.scrollTop : 0;
    if (at === 'w_lots' && !WU.lotsOpen(c)) at = 'gate';
    $('town').classList.toggle('wide', wide);
    const b = at === 'w_lots' ? WU.ROOM : TW.buildings[at], nights = T.nights(c);
    $('campaign').innerHTML = `<b>소금목 마을</b><span class="silver">${YD.art.icon('silver')}은화 ${c.silver}</span>
      <span class="nights" title="마지막 밤까지 「등을 삼킨 자」를 쓰러뜨려야 한다">${YD.art.icon('night')}밤 ${Math.min(c.night, nights)} / ${nights}${JU.badge(c)} ${Array.from({ length: nights > 14 ? 0 : nights }, (_, i) => `<i class="${i < c.night - 1 ? 'past' : ''}"></i>`).join('')}</span>
      <button type="button" data-t="sleep" title="탐험하지 않고 모두 회복한다. 밤이 하나 줄어든다.">${armed ? '정말 하룻밤 쉴까? 다시 누르기' : '하룻밤 보내기'}</button>${Lab.on(c, 'dex') ? '<button type="button" data-t="dex">도감</button>' : ''}<button type="button" data-t="build">증축</button><button type="button" data-t="lab">실험실</button>${canSave ? '' : '<span class="badtext">저장 불가</span>'}`;
    const spot = map.keep();
    $('town').innerHTML = `<div class="view"><div class="pan">${scenery()}</div></div>
      ${wide ? shortcuts() : `<section class="room"><header><div><h2>${b.name}</h2><p>${b.desc}</p></div><div class="grow">${at === 'w_lots' ? '' : growBtn(at)}<button type="button" class="fold" data-t="fold" title="시설 창을 접고 마을을 넓게 본다">지도 ▾</button></div></header>${ROOMS[at]()}</section>`}${rosterList()}`;
    map.show(spot, goTo && (at === 'w_lots' ? WU.SPOT[0] : PLACE[at]));
    goTo = false;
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
    YD.ui.modal(`<h2>실험실</h2><p>아직 시험 중인 기능입니다. 눌러서 켜고 끕니다. 꺼도 모아 둔 것은 그대로 남고, 다음 탐험부터 바뀝니다.</p><div class="labs">${Object.keys(Lab.LIST).map((k, i) => { const l = Lab.LIST[k], on = Lab.on(c, k); return `<button type="button" class="${on ? 'sel' : ''}" data-t="toggle" data-v="${k}" aria-pressed="${on}">${YD.art.icon(l.icon)}<span><b>${l.no || i + 1}. ${l.name}</b><small>${l.desc}</small><i>${l.where}</i></span><em>${on ? '켜짐' : '꺼짐'}</em></button>`; }).join('')}</div><div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button></div>`, 'wide');
  }
  const ACT = {
    lab() { showLab(); return true; },
    dex() { showDex(); return true; },
    build() { showBuild(); return true; },
    trade(d) { if (Lab.trade(c, d.v)) { save(); showBuild(); } return true; },
    pet(d) { c.pet = d.v; },
    mis(d) { mis = d.v; },
    bag() { YD.exploreUI.showStash(c); return true; },
    stash(d) { if (!YD.explore.stash(c, d.v, d.a === 'back')) YD.ui.toast('배낭에 자리가 없다'); save(); render(); YD.exploreUI.showStash(c); return true; },
    toggle(d) { c.lab[d.v] = !c.lab[d.v]; if (exp === 'well') exp = 'shallow'; const s = document.querySelector('#modal .box').scrollTop; showLab(); document.querySelector('#modal .box').scrollTop = s; },
    perk(d) { const h = Lab.choosePerk(c, +d.v); YD.ui.closeModal(); if (h) { YD.sound.play('perk'); YD.ui.toast(`${h.name}: 「${Lab.PERKS[h.perks[h.perks.length - 1]].name}」`); } },
    wear(d) { if (Lab.on(c, 'twin')) HU.wear(c, chosen(), d); else Lab.wear(c, chosen().uid, d.v); },
    toast(d) { const why = Lab.toastGrave(c, +d.v); YD.ui.toast(why || `${c.bless.name}의 묘비에 술을 올렸다. 다음 탐험: ${c.bless.text}`); },
    tale(d) {
      const r = T.answerTale(c, +d.v);
      if (!r) return true;
      YD.ui.modal(`<h2>${r.title}</h2><p>${r.text}</p>${r.notes.length ? `<ul class="notes">${r.notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}<div class="row"><button type="button" class="main" data-t="taleEnd">마을로</button></div>`);
    },
    taleEnd() { building = false; YD.ui.closeModal(); },
    job(d) { T.takeJob(c, d.v); },
    equip(d) { const why = T.toggleSkill(c, chosen().uid, d.v); if (why) YD.ui.toast(why); },
    fold() { wide = true; },
    open(d) { at = d.v; wide = false; goTo = true; const p = $('town').querySelector('.people'); if (p) p.scrollTop = 0; },
    exp(d) { const lock = d.v === 'well' ? (T.wellOpen(c) ? '' : '던전을 하나 돌파하면 열린다') : T.expeditionLocked(c, d.v) || (d.v === 'j_core' && !Lab.coreOpen(c) ? '바깥을 먼저 돌파해야 열린다' : ''); if (lock) YD.ui.toast(lock); else exp = d.v; },
    who(d) { who = d.v; },
    pick(d) { who = d.v; if (Lab.awayText(c, T.hero(c, d.v))) { YD.ui.toast(Lab.awayText(c, T.hero(c, d.v))); return; } if (!T.toggleParty(c, d.v)) YD.ui.toast('네 자리가 다 찼다. 먼저 한 명을 빼야 한다.'); },
    swap(d) { T.swapParty(c, +d.v); },
    buy(d) { const r = T.buy(c, d.a, d.v); YD.ui.toast(r.text); if (r.ok) YD.sound.play('buy/' + d.a); if (building) { const s = document.querySelector('#modal .box').scrollTop; showBuild(); document.querySelector('#modal .box').scrollTop = s; } },
    sleep() {
      if (!armed) { armed = true; return; }
      armed = false;
      const lines = T.passNight(c);
      if (c.over) { save(); YD.ui.showEnding(c, lines); } else YD.ui.toast('모두 푹 쉬었다. 하룻밤이 지났다.');
    },
    depart() {
      const run = T.depart(c, exp, mis, JU.depthOf(c, exp));
      if (!run) { YD.ui.toast(T.departBlocked(c, exp, JU.depthOf(c, exp))); return; }
      YD.ui.startRun(run); // 탐험 중에는 ui.js가 행동마다 저장한다
      return true;
    },
  };
  function onAct(e) {
    const t = e.target.closest('[data-t]');
    if (!t && c && !wide && document.body.dataset.mode === 'town' && e.target.closest('.pan')) { wide = true; armed = false; render(); return; } // 빈 땅을 누르면 넓게
    if (!t || !c || document.body.dataset.mode !== 'town') return;
    const d = t.dataset;
    if (d.t !== 'sleep') armed = false;
    if (d.t !== 'buy') YD.sound.play('click');
    if ((ACT[d.t] || HU.ACT[d.t])(d, c, chosen())) return;
    WU.check(c);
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
      if (T.expeditionLocked(c, exp) || exp === 'j_core') exp = Lab.coreOpen(c) ? 'j_core' : 'shallow';
      at = c.roster.length < TW.partySize ? 'board' : 'gate'; goTo = true; wide = false;
    }
    render();
  }
  YD.townUI = {
    fresh(seed, opt) { c = T.newCampaign(seed, opt); WU.sync(c, true); exp = 'shallow'; save(); show(); },
    resume() {
      c = load(); exp = 'shallow';
      if (!c) return false;
      WU.sync(c);
      const run = T.resumeRun(c);
      if (run) YD.ui.startRun(run); else show();
      return true;
    },
    saveRun(run) { if (c && run && !run.settled) save(run); },
    saved() { const s = load(); return s && !s.over ? s : null; },
    settle(run) { const lines = T.comeHome(c, run); WU.sync(c); save(); return lines; },
    show,
    get campaign() { return c; },
    get exp() { return exp; },
  };
})(window);
