// 마을 화면. 규칙은 camp.js와 gear.js에 맡긴다. 건물은 탐험을 마칠 때마다 하나씩 열린다.
(function (root) {
  const YD = root.YD, D = YD.data, T = YD.town, Lab = YD.lab, G = YD.gear, K = YD.camp, TW = D.TOWN, HU = YD.heroesUI;
  const { josa } = YD.util, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let c = null, slot = 1, at = 'gate', exp = 'shallow', who = null, wide = false, goTo = true;
  let tab = 'gear', mine = true, cur = null, line = 'guard', base = null, armed = ''; // 숫돌집: 탭, 이 용병 것만, 고른 장비, 만들 계열, 고른 도면, 한 번 더 눌러야 하는 일

  // ---------- 저장: 칸 셋 ----------
  const KEY = 'jeonseol.save.', LAST = 'jeonseol.last';
  let canSave = true;
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  function save(run) { try { localStorage.setItem(KEY + slot, T.serialize(c, run)); localStorage.setItem(LAST, slot); canSave = true; } catch (e) { canSave = false; } }
  function load(n) { try { return K.load(get(KEY + n) || ''); } catch (e) { return null; } }
  const slots = () => [1, 2, 3].map(load);
  const last = () => { const n = +get(LAST), l = slots(); return l[n - 1] ? n : l.findIndex(Boolean) + 1; };

  // ---------- 지도 ----------
  const PLACE = { clinic: [325, 376, 128], gate: [600, 362, 150], forge: [877, 372, 130], inn: [173, 562, 150], board: [988, 568, 148], shop: [608, 570, 148], tavern: [436, 500, 112], yard: [794, 494, 104] };
  const WORLD = { top: 120, w: 1200, h: 680 }, SIGN = YD.phone.phone ? 17 : 15.5;
  const name = (id) => K.HOUSE[id][0], openIds = () => Object.keys(K.OPEN).filter((id) => K.isOpen(c, id));
  function scenery() {
    const next = K.nextOpen(c), ids = openIds().concat(next || []).sort((a, b) => PLACE[a][1] - PLACE[b][1]);
    return `<svg viewBox="0 ${WORLD.top} ${WORLD.w} ${WORLD.h}" role="group" aria-label="소금목 마을 지도"><image href="assets/scene/town_map.jpg" width="1200" height="800"/>${ids.map((id) => {
      const [x, y, size] = PLACE[id], shut = id === next, text = shut ? `탐험 ${K.OPEN[id] - c.trips}번 더 하면 열린다` : name(id), w = [...text].reduce((n, ch) => n + (/[\s\d]/.test(ch) ? 0.55 : 1), 0) * SIGN + 24;
      return `<g class="bld ${id === at ? 'on' : ''} ${shut ? 'shut' : ''} ${c.fresh === id ? 'fresh' : ''}" data-t="${shut ? 'shut' : 'open'}" data-v="${id}" tabindex="0" role="button" aria-label="${shut ? '아직 닫힌 집: ' : ''}${text}" transform="translate(${x} ${y})"><ellipse cy="-2" rx="${size * 0.46}" ry="15" fill="#0d0b0a" opacity=".55"/><image href="assets/scene/town_${id}.webp" x="${-size / 2}" y="${10 - size * 0.965}" width="${size}" height="${size}"/><rect class="sign" x="${-w / 2}" y="10" width="${w}" height="${SIGN * 1.55}" rx="3"/><text y="${10 + SIGN * 1.16}" style="font-size:${SIGN * 1.06}px">${text}</text></g>`;
    }).join('')}</svg>`;
  }

  // ---------- 조각 ----------
  const chosen = () => K.hero(c, who) || K.hero(c, c.party[0]) || c.roster[0];
  const lineName = (h) => G.LINES[G.lineOf(h.key)].name;
  const gi = (it, cls) => `<span class="g-i ${G.RARE[it.r].cls} ${it.log.evo ? 'evo-' + it.log.evo : ''} ${it.broken ? 'broken' : ''} ${cls || ''}">${YD.art.icon(G.iconOf(it))}${it.up ? `<em>+${it.up}</em>` : ''}</span>`;
  const none = (s) => `<span class="g-i none" title="낡은 기본 ${G.SLOT[s]}"><i>${G.SLOT[s][0]}</i></span>`;
  const three = (h) => `<span class="g-three">${['w', 'a', 'c'].map((s) => (h.gear[s] ? gi(h.gear[s]) : none(s))).join('')}</span>`;
  const vitals = (h) => `<div class="bar hp"><i style="width:${(h.hp / h.maxHp) * 100}%"></i><span>${h.hp}/${h.maxHp}</span></div>${YD.ui.stressPips(h.stress)}`;
  const cracks = (h) => h.cracks.map((k) => `<b class="crack" title="${D.CRACKS[k].desc}">${D.CRACKS[k].name}</b>`).join('');
  const passive = (h) => `<p class="g-pass"><b>${G.PASSIVE[h.key].name}</b> ${G.PASSIVE[h.key].desc}</p>${h.vet ? `<p class="g-pass vet"><b>${G.SECOND[h.vet].name}</b> ${G.SECOND[h.vet].desc}</p>` : ''}`;
  const need = (n) => `<span class="g-need">${Object.keys(n).map((k) => `<span class="${(c.mat[k] || 0) < n[k] ? 'short' : ''}" title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}${G.MAT[k].name} ${c.mat[k] || 0}/${n[k]}</span>`).join('')}</span>`;
  const PICK = ['forge', 'inn', 'clinic', 'board'];
  function rosterList() {
    const pick = at === 'gate', h0 = chosen();
    return `<aside class="roster"><h3>용병 <small>${c.roster.length} / 10</small></h3><p>${pick ? '눌러서 출발조에 넣고 뺀다' : PICK.includes(at) ? '눌러서 용병을 고른다' : '함께 있는 용병'}</p><div class="people">${c.roster.map((h) => {
      const rank = c.party.indexOf(h.uid) + 1;
      return `<button type="button" class="row-hero ${rank ? 'in' : ''} ${PICK.includes(at) && h0 === h ? 'cur' : ''}" data-t="${pick ? 'pick' : 'who'}" data-v="${h.uid}"><span class="mini">${YD.art.head(h)}${rank ? `<em class="rank">${rank}</em>` : ''}</span><span class="info"><b>${h.name}<small>${h.role}</small></b>${vitals(h)}<span class="tags">${three(h)}${cracks(h)}${h.vet ? '<b class="got">고참</b>' : ''}</span></span></button>`;
    }).join('') || '<p class="empty">아무도 없다. 부두에서 고용하자.</p>'}</div></aside>`;
  }
  function deal(act, arg, label) {
    const { price, why } = K.deal(c, act, arg);
    return `<button type="button" data-t="buy" data-a="${act}" data-v="${arg}" aria-disabled="${!!why}" title="${why}">${label}<small>${why && why !== '은화가 모자라다' ? why : price ? `은화 ${price}` : '무료'}</small></button>`;
  }
  function care(fn) {
    const h = chosen();
    if (!h) return '<p class="empty">용병이 없다. 부두에서 고용하자.</p>';
    return `<div class="care"><div class="big">${YD.art.portrait(h)}</div><div class="state"><h3>${h.name} <small>${h.role} · ${lineName(h)}</small></h3>${vitals(h)}<p>체력 <b>${h.hp}/${h.maxHp}</b> · 스트레스 <b>${Math.round(h.stress)}</b></p><div class="tags">${cracks(h)}</div>${passive(h)}</div><div class="deals">${fn(h)}</div></div>`;
  }

  // ---------- 장비 상세: 능력, 기술, 고유 효과, 거쳐 간 사람들 ----------
  function history(it) {
    if (!it.log.who.length) return '<p class="g-hist empty">아직 아무도 들고 내려간 적이 없다.</p>';
    return `<div class="g-hist"><h4>거쳐 간 사람들</h4><ol>${it.log.who.map((e, i) => `<li><b>${i + 1}대 사용자 ${esc(e.name)}</b><small>${e.role} · 돌파 ${e.clears || 0}번 · 처치 ${e.kills}${e.end ? `<br><u>향년 ${e.age || 27}세. 「${e.end}」에서 쓰러짐. 사망 원인: ${e.cause || '어둠'}</u>` : ''}</small></li>`).join('')}</ol>${it.log.kills || it.log.back ? `<p>던전을 모두 ${G.clears(it)}번 돌파했고, ${it.log.kills}마리를 쓰러뜨렸다.${it.log.back ? ` 전멸한 자리에서 ${it.log.back}번 돌아왔다.` : ''}</p>` : ''}</div>`;
  }
  const skillRows = (ids) => (ids.length ? `<ul class="g-skills">${ids.map((k) => `<li>${YD.art.icon(k)}<span><b>${D.SKILLS[k].name}</b><small>${D.SKILLS[k].desc}</small></span></li>`).join('')}</ul>` : '');
  function sheet(it, extra) {
    const o = G.BASES[it.b], own = it.x && G.NAMED[it.x], h = K.holder(c, it.id);
    return `<h3 class="${G.RARE[it.r].cls}">${gi(it)}<span>${esc(G.nameOf(it))}<small>${G.RARE[it.r].name} · ${o.line ? G.LINES[o.line].name + ' ' : ''}${G.SLOT[o.slot]}${G.kindName(it) ? ` · ${G.kindName(it)}` : ''}${own || it.nick ? ` · ${G.BASES[it.b].name}` : ''}${h ? ` · ${h.name} 착용 중` : ''}</small></span></h3>
      <p class="g-stat">${G.lines(it).filter((t) => (!own || t !== own.desc) && t !== G.evoText(it) && !(it.log.t || []).some((k) => t === G.sumText(G.TITLE[k].mod))).map((t) => `<b>${t}</b>`).join('')}</p>${own && !it.broken ? `<p class="g-own"><b>고유 효과</b> ${own.desc}</p>` : ''}${it.log.evo ? `<p class="g-own evo-${it.log.evo}"><b>${G.EVO[it.log.evo].name}</b> ${G.EVO[it.log.evo].why}. ${G.evoText(it)}</p>` : ''}${(it.log.t || []).map((k) => `<p class="g-own"><b>${G.TITLE[k].name}</b> ${G.sumText(G.TITLE[k].mod)}</p>`).join('')}${extra || ''}${skillRows(G.skillsOf(it))}${history(it)}`;
  }

  // ---------- 숫돌집 ----------
  const once = (key, label, sure) => (armed === key ? sure || '정말? 다시 누르기' : label);
  function gearTab() {
    const h = chosen(), fit = (it) => !mine || !h || G.BASES[it.b].slot === 'c' || G.BASES[it.b].line === G.lineOf(h.key);
    const bag = c.bag.filter(fit).sort((a, b) => 'wac'.indexOf(G.BASES[a.b].slot) - 'wac'.indexOf(G.BASES[b.b].slot) || G.worth(b) - G.worth(a));
    let it = cur && K.item(c, cur);
    if (!it || (G.items(h || {}).indexOf(it) < 0 && !bag.includes(it))) it = bag[0] || (h && G.items(h)[0]) || null;
    cur = it && it.id;
    const row = (x) => `<button type="button" class="g-row ${x === it ? 'sel' : ''}" data-t="item" data-v="${x.id}">${gi(x)}<span><b class="${G.RARE[x.r].cls}">${esc(G.nameOf(x))}</b><small>${G.RARE[x.r].name} ${G.SLOT[G.BASES[x.b].slot]} · ${G.lines(x)[0]}</small></span></button>`;
    let acts = '';
    if (it) {
      const worn = h && G.items(h).includes(it), s = G.BASES[it.b].slot, now = h && h.gear[s];
      const cmp = !worn && now ? `<p class="g-cmp">지금 ${h.name}: ${esc(G.nameOf(now))} (${G.lines(now).slice(0, 3).join(', ')})</p>` : '';
      const lockUp = c.trips < K.WORK.up ? '탐험을 두 번 마치면 할 수 있다' : '';
      acts = `${cmp}<div class="g-acts">${it.broken ? `<button type="button" class="main" data-t="fix">고친다${need(K.need.fix())}</button>`
        : `${worn ? '<button type="button" data-t="off">뺀다</button>' : h ? `<button type="button" class="main" data-t="on" aria-disabled="${!G.fits(h, it)}">${josa(h.name, '이', '가')} 낀다</button>` : ''}
        ${lockUp ? `<p class="note">벼리기: ${lockUp}</p>` : it.up >= G.UP_MAX ? (K.master(it) ? `<p class="note g-smith">숫돌집 주인: “이 ${G.kindName(it)}은…! 나는 이걸 더 벼릴 수 없네. 내 능력 밖이야. 이름 새기는 집의 노인을 찾아가 보게.”</p>` : '<p class="note">끝까지 벼렸다. 칭호가 붙은 장비라면 더 갈 수 있다고 한다.</p>') : `<button type="button" data-t="up">벼린다 +${it.up + 1} <i>${K.CHANCE[it.up]}%</i>${need(K.need.up(it))}</button>`}`}
        ${worn || it.r === 4 || it.nick ? '' : `<button type="button" data-t="scrap">${once('scrap', '분해한다')}<small>${G.matText(K.yieldOf(it))}</small></button>`}</div>
        ${it.aff.length && !lockUp && !it.broken ? `<div class="g-affs"><small>옵션 하나 바꾸기 (남은 불씨 1, 쇳조각 3)</small>${it.aff.map((a, i) => `<button type="button" data-t="roll" data-v="${i}">${once('roll' + i, G.statText(a.k, a.v))}</button>`).join('')}</div>` : ''}`;
    }
    return `<div class="g-work"><div class="g-left">${h ? `<div class="g-hero"><span class="mini">${YD.art.head(h)}</span><div><b>${h.name} <small>${h.role} · ${lineName(h)} 장비</small></b>${passive(h)}</div><button type="button" data-t="auto" title="창고에서 가장 좋은 것으로 채운다">알아서 끼기</button></div>
      <div class="g-worn">${['w', 'a', 'c'].map((s) => { const x = h.gear[s]; return x ? row(x) : `<div class="g-row none">${none(s)}<span><b>낡은 ${G.SLOT[s]}</b><small>${s === 'c' ? '아무것도 없다' : `기술: ${(s === 'w' ? G.WORN[h.key].slice(0, 2) : G.WORN[h.key].slice(2)).map((k) => D.SKILLS[k].name).join(', ')}`}</small></span></div>`; }).join('')}</div>` : ''}
      <div class="g-bar"><b>창고 ${c.bag.length} / ${K.BAG}</b><button type="button" data-t="mine" aria-pressed="${mine}">${mine ? '모두 보기' : '이 용병 것만'}</button>${c.trips >= K.WORK.craft ? `<button type="button" data-t="junk" data-v="0">${once('junk0', '일반 모두 분해')}</button><button type="button" data-t="junk" data-v="1">${once('junk1', '고급까지 분해')}</button>` : ''}</div>
      <div class="g-list">${bag.map(row).join('') || '<p class="empty">낄 수 있는 장비가 창고에 없다. 던전에서 찾거나 만들자.</p>'}</div></div>
      <div class="g-det">${it ? sheet(it, acts) : ''}</div></div>`;
  }
  const seen = (b) => { const e = G.BASES[b].from; return c.known[G.matOf(e)] || !T.expeditionLocked(c, e); };
  function makeTab() {
    const all = Object.keys(G.BASES).filter((b) => (line === 'c' ? G.BASES[b].slot === 'c' : G.BASES[b].line === line)), l = all.filter(seen);
    if (!l.includes(base)) base = l[0] || null;
    const o = base && G.BASES[base];
    return `<div class="g-work"><div class="g-left"><div class="g-chips">${Object.keys(G.LINES).map((k) => [k, G.LINES[k].name]).concat([['c', '장신구']]).map(([k, n]) => `<button type="button" class="${k === line ? 'sel' : ''}" data-t="line" data-v="${k}" aria-pressed="${k === line}">${n}</button>`).join('')}</div>
      <div class="g-list">${l.map((b) => { const x = G.BASES[b], ok = K.has(c, K.need.craft(b)); return `<button type="button" class="g-row ${b === base ? 'sel' : ''}" data-t="base" data-v="${b}"><span class="g-i r0">${YD.art.icon(x.ico || x.sk[0])}</span><span><b>${x.name}</b><small>${G.SLOT[x.slot]} · ${G.MAT[G.matOf(x.from)].name}</small></span>${ok ? '<em class="ok" title="재료가 있다">가능</em>' : ''}</button>`; }).join('')}${all.length > l.length ? `<p class="note">아직 모르는 도면 ${all.length - l.length}장. 더 깊은 곳의 재료를 찾으면 알게 된다.</p>` : ''}</div></div>
      <div class="g-det">${o ? `<h3><span class="g-i r0">${YD.art.icon(o.ico || o.sk[0])}</span><span>${o.name}<small>${o.line ? G.LINES[o.line].name + ' ' : ''}${G.SLOT[o.slot]}${o.line ? ` · ${G.LINES[o.line].jobs.map((k) => D.HEROES[k].role).join(', ')}` : ' · 누구나'}</small></span></h3><p class="g-stat">${o.dmg ? `<b>피해 ${o.dmg.join('–')} (일반)</b>` : ''}${o.mod ? Object.keys(o.mod).map((k) => `<b>${G.statText(k, o.mod[k])}</b>`).join('') : ''}</p><p class="note">등급과 옵션은 만들어 봐야 안다. 재료: ${G.MAT[G.matOf(o.from)].desc}.</p>
      <div class="g-acts"><button type="button" class="main" data-t="craft" data-v="">만든다<small>고급 66% · 희귀 29% · 영웅 5%</small>${need(K.need.craft(base))}</button><button type="button" data-t="craft" data-v="1">불씨를 더해 만든다<small>희귀 68% · 영웅 32%</small>${need(K.need.craft(base, true))}</button></div>${skillRows(o.sk)}` : ''}</div></div>`;
  }
  function legendTab() {
    return `<p class="note">전설은 레이드 보스 「먼저 깬 것」의 재료로 두 수장의 무기를 되살린 것이다. 던전의 주인을 쓰러뜨려 보스의 흔적 셋을 모으면 도전할 수 있다. 부위를 부수면 재료를 더 얻는다.</p><div class="g-legend">${Object.keys(G.LEGEND).map((x) => { const n = G.NAMED[x], o = G.BASES[n.b]; return `<div class="g-card"><h3 class="r4"><span class="g-i r4">${YD.art.icon(o.sk[0])}</span><span>${n.name}<small>전설 · ${G.LINES[o.line].name} ${G.SLOT[o.slot]}</small></span></h3><p class="g-own">${n.desc}</p><button type="button" data-t="legend" data-v="${x}" aria-disabled="${!K.has(c, K.need.legend(x))}">벼려 낸다${need(K.need.legend(x))}</button></div>`; }).join('')}</div>`;
  }
  const TABS = () => [['gear', '장비'], ...(c.trips >= K.WORK.craft ? [['make', '만들기']] : []), ...(c.known.m_trace || c.raids ? [['legend', '전설']] : [])];
  function forge() {
    if (!TABS().some(([k]) => k === tab)) tab = 'gear';
    const mats = Object.keys(G.MAT).filter((k) => c.mat[k]);
    return `<div class="g-tabs">${TABS().map(([k, n]) => `<button type="button" class="${k === tab ? 'sel' : ''}" data-t="tab" data-v="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}<div class="g-mats">${mats.map((k) => `<span title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}<b>${c.mat[k]}</b><small>${G.MAT[k].name}</small></span>`).join('') || (c.trips ? '재료가 없다' : '첫 탐험을 마치면 장비를 만들 수 있다')}</div></div>${{ gear: gearTab, make: makeTab, legend: legendTab }[tab]()}`;
  }
  // ---------- 이름 새기는 집 ----------
  function yard() {
    const l = K.all(c).slice().sort((a, b) => b.r - a.r || b.log.kills - a.log.kills).filter((it) => it.r >= 3 || it.log.who.length);
    if (!l.length) return '<p class="empty">새길 만한 장비가 아직 없다. 영웅 등급부터 이름을 새길 수 있고, 누가 들고 내려간 장비는 이력이 남는다.</p>';
    const it = l.find((x) => x.id === cur) || l[0];
    cur = it.id;
    const old = K.master(it) && it.up >= G.UP_MAX ? `<p class="note g-smith">노인: “우리 선대의 선대가 벼리던 물건이로군. 이리 주게.”</p>${it.up < K.upMax(it, true) ? `<div class="g-acts"><button type="button" class="main" data-t="up">노인에게 맡긴다 +${it.up + 1} <i>${K.CHANCE[it.up]}%</i>${need(K.need.up(it))}</button></div>` : ''}` : '';
    const next = G.goals(it), road = next.length ? `<p class="g-goals"><b>다음 칭호</b> ${next.map((t) => `<span>${t}</span>`).join('')}</p>` : '';
    const form = it.r >= 3 ? `<div class="g-name"><label for="gName">새길 이름 (열 글자까지)</label><input id="gName" maxlength="10" autocomplete="off" value="${esc(it.nick || '')}" placeholder="깜장이"><button type="button" class="main" data-t="name">새긴다</button></div>` : '<p class="note">영웅 등급부터 이름을 새길 수 있다.</p>';
    return `<div class="g-work"><div class="g-left"><div class="g-list">${l.map((x) => { const h = K.holder(c, x.id), n = x.log.who.length; return `<button type="button" class="g-row ${x === it ? 'sel' : ''}" data-t="item" data-v="${x.id}">${gi(x)}<span><b class="${G.RARE[x.r].cls}">${esc(G.nameOf(x))}</b><small>${n ? `${n}대째${G.lastTitle(x) ? ` · ${G.lastTitle(x)}` : ''} · 처치 ${x.log.kills}` : '새것'}${h ? ` · ${h.name}` : ''}</small></span></button>`; }).join('')}</div></div><div class="g-det">${sheet(it, old + form + road)}</div></div>`;
  }

  // ---------- 다른 집들 ----------
  const FIT = ['', '일반', '고급', '고급~희귀', '희귀', '영웅'];
  const ROOMS = {
    forge, yard,
    inn: () => care((h) => deal('rest', h.uid, '푹 재운다<i>스트레스 −50</i>')),
    clinic: () => care((h) => deal('heal', h.uid, '상처 치료<i>체력을 모두 회복</i>') + deal('crack', h.uid, '붕괴 치료<i>무너진 마음을 되돌린다</i>')),
    shop: () => `<div class="g-shop"><div class="g-goods">${['bandage', 'oil', 'tea'].map((k) => deal('item', k, `${YD.art.icon(k)}<b>${D.ITEMS[k].name} <u>${c.items[k] || 0} / 6</u></b><i>${D.ITEMS[k].desc}</i>`)).join('')}</div><h3>떠내려온 장비 <small>탐험을 마칠 때마다 바뀐다</small></h3><div class="g-goods">${c.stock.map((s, i) => (s ? deal('gear', i, `${gi(s.it)}<b class="${G.RARE[s.it.r].cls}">${G.nameOf(s.it)}</b><i>${G.RARE[s.it.r].name} ${G.BASES[s.it.b].line ? G.LINES[G.BASES[s.it.b].line].name + ' ' : ''}${G.SLOT[G.BASES[s.it.b].slot]} · ${G.lines(s.it).join(', ')}</i>`) : '<p class="empty">팔렸다</p>')).join('')}</div></div>`,
    board() {
      const h = chosen();
      return `<div class="g-hire">${c.recruits.map((r) => `<div class="g-card"><div class="g-who"><span class="mini">${YD.art.head(r)}</span><span><b>${r.name}</b><small>${r.role} · ${lineName(r)} · 체력 ${r.maxHp}</small></span></div>${passive(r)}${deal('hire', r.uid, '고용한다')}</div>`).join('') || '<p class="empty">오늘은 더 기다리는 이가 없다. 탐험을 다녀오면 새로 온다.</p>'}</div>
      <p class="note g-foot">용병은 죽으면 돌아오지 않지만 장비는 다음 사람이 이어 쓴다. 살아 돌아온 탐험이 ${G.VETERAN}번이면 패시브를 하나 더 얻는다.${h && c.roster.length > 4 ? ` <button type="button" data-t="dismiss">${once('dismiss', `${josa(h.name, '을', '를')} 내보낸다`)}</button>` : ''}</p>`;
    },
    tavern: () => `<div class="g-hire">${[...new Set([c.job, ...c.jobs])].filter(Boolean).map((id) => { const j = D.JOBS[id]; return `<button type="button" class="g-job ${c.job === id ? 'sel' : ''}" data-t="job" data-v="${id}" aria-pressed="${c.job === id}"><b>${j.name}</b><em>은화 ${j.pay}</em><small>${c.job === id ? '맡았다 · ' : ''}${j.text}</small></button>`; }).join('')}</div>`,
    gate() {
      const all = Object.keys(D.EXPEDITIONS), lock = (id) => T.expeditionLocked(c, id), show = all.filter((id) => !lock(id) || [].concat(D.EXPEDITIONS[id].need).some((k) => !lock(k))), e = D.EXPEDITIONS[exp], pile = c.piles.find((p) => p.exp === exp);
      const btn = (id, note, no) => `<button type="button" class="exp ${id === 'raid' ? 'g-raid' : ''} ${exp === id ? 'sel' : ''}" data-t="exp" data-v="${id}" aria-disabled="${!!no}" aria-pressed="${exp === id}" title="${D.EXPEDITIONS[id].desc}"><b>${D.EXPEDITIONS[id].name}</b><i>${note}</i></button>`;
      const why = K.departBlocked(c, exp), tier = G.TIER[exp];
      const spots = [3, 2, 1, 0].map((i) => { const h = K.hero(c, c.party[i]); return `<div class="slot ${h ? '' : 'none'}"><em class="rank">${i + 1}</em>${h ? `${YD.art.portrait(h)}<b>${h.name}</b>` : '<b>비어 있음</b>'}</div>${i ? `<button type="button" class="swap" data-t="swap" data-v="${i - 1}" ${c.party[i] ? '' : 'disabled'} aria-label="${i}열과 ${i + 1}열 바꾸기">⇄</button>` : ''}`; }).join('');
      return `<div class="exps five">${show.map((id) => btn(id, lock(id) ? '잠김' : c.piles.some((p) => p.exp === id) ? '유품 있음' : c.cleared[id] ? '돌파함' : '새 길', lock(id))).join('')}${c.known.m_trace || c.raids ? btn('raid', `흔적 ${c.mat.m_trace || 0}/${K.TRACE}`, !K.canRaid(c)) : ''}</div>
        <p class="expinfo"><b>${e.goal}</b> · 권장 장비 <b class="${G.RARE[Math.max(0, tier - (tier > 2 ? 2 : 1))].cls}">${FIT[tier]}</b> · ${exp === 'raid' ? `전설의 재료${c.raids ? ` · ${c.raids + 1}번째, 더 강해졌다` : ''}` : `${G.MAT[G.matOf(exp)].name}`}${pile ? ` · <span class="g-pile">유품 ${pile.items.length}점${K.MODES[c.mode].lost ? ` (지금 가면 ${Math.round((1 - K.lostRate(c, pile)) * 100)}%씩 남아 있다)` : ''}</span>` : ''}${c.job ? ` · 의뢰: ${D.JOBS[c.job].text}` : ''}</p>
        <div class="muster"><div class="slots">${spots}</div><button type="button" id="departBtn" data-t="depart" aria-disabled="${!!why}">내려간다 ▼<small>${why || ['bandage', 'oil', 'tea'].map((k) => `${D.ITEMS[k].name} ${c.items[k] || 0}`).join(' · ')}</small></button></div>`;
    },
  };

  // ---------- 그리기 ----------
  const map = YD.handsUI.pan(() => $('town').querySelector('.pan'), WORLD);
  const TALL = ['forge', 'yard'];
  function render() {
    const act = document.activeElement, key = act && act.dataset && act.dataset.t ? ['t', 'a', 'v'].filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${act.dataset[k]}"]`).join('') : '';
    const SC = ['.people', '.g-list', '.g-det', '.g-legend'], was = SC.map((q) => { const el = $('town').querySelector(q); return el ? el.scrollTop : 0; }), same = render.at === at + tab, seenItem = render.cur === cur + base;
    if (!K.isOpen(c, at)) at = 'gate';
    if (c.fresh === at) c.fresh = null;
    const tip = wide && K.hint(c);
    $('town').className = `${wide ? 'wide' : ''} home ${!wide && TALL.includes(at) ? 'tall' : ''}`;
    $('campaign').innerHTML = `<b>소금목</b><span class="silver">${YD.art.icon('silver')}은화 ${c.silver}</span><span>다녀온 탐험 ${c.trips}번 · ${K.MODES[c.mode].name}</span><button type="button" data-t="title">타이틀로</button>${canSave ? '' : '<span class="badtext">저장 불가</span>'}`;
    const spot = map.keep();
    $('town').innerHTML = `<div class="view"><div class="pan">${scenery()}</div>${tip ? `<button type="button" class="g-hint" data-t="open" data-v="${tip[0]}">${tip[1]} ▶</button>` : ''}</div>${wide
      ? `<nav class="jumps" aria-label="시설 바로가기">${openIds().map((id) => `<button type="button" class="${id === 'gate' ? 'main' : ''}" data-t="open" data-v="${id}">${name(id)}${id === 'gate' ? ' ▶' : ''}</button>`).join('')}</nav>`
      : `<section class="room at-${at}"><header><div><h2>${name(at)}</h2><p>${K.HOUSE[at][1]}</p></div><div class="grow"><button type="button" class="fold" data-t="fold" title="마을 지도로 돌아간다">지도 ▾</button></div></header>${ROOMS[at]()}</section>`}${rosterList()}`;
    map.show(spot, goTo && PLACE[at]);
    goTo = false;
    SC.forEach((q, i) => { const el = $('town').querySelector(q); if (el && (i === 0 || same) && (q !== '.g-det' || seenItem)) el.scrollTop = was[i]; });
    render.at = at + tab; render.cur = cur + base;
    if (key) { const el = document.querySelector(key); if (el) el.focus({ preventScroll: true }); }
  }
  // 새로 만든 장비를 크게 보여 준다
  function reveal(r) {
    if (!r.ok) return YD.ui.toast(r.text);
    YD.sound.play(r.it.r >= 3 ? 'perk' : 'reward');
    cur = r.it.id;
    YD.ui.modal(`<div class="g-reveal ${G.RARE[r.it.r].cls}"><p class="over">${G.RARE[r.it.r].name} 장비</p>${sheet(r.it)}<div class="row"><button type="button" class="main" data-t="shutModal">좋다</button></div></div>`);
  }
  const told = (r, snd) => { YD.ui.toast(r.text); if (r.ok) YD.sound.play(r.fail ? 'miss' : snd || 'buy/weapon'); };
  // 되돌릴 수 없는 일은 한 번 더 눌러야 한다
  const sure = (key) => { if (armed === key) { armed = ''; return true; } armed = key; return false; };
  const ACT = {
    shutModal() { YD.ui.closeModal(); },
    title() { save(); YD.titleUI.show(); return true; },
    shut(d) { YD.ui.toast(`탐험을 ${K.OPEN[d.v] - c.trips}번 더 다녀오면 문을 연다`); },
    open(d) { at = d.v; wide = false; goTo = true; if (at === 'forge') tab = tab || 'gear'; },
    fold() { wide = true; },
    who(d) { who = d.v; cur = null; if (at === 'forge' && tab !== 'gear') tab = 'gear'; },
    pick(d) { who = d.v; if (!T.toggleParty(c, d.v)) YD.ui.toast('네 명이 모두 찼다. 먼저 한 명을 빼야 한다.'); },
    swap(d) { T.swapParty(c, +d.v); },
    exp(d) { const no = d.v === 'raid' ? (K.canRaid(c) ? '' : `보스의 흔적이 ${K.TRACE}개 있어야 한다. 던전의 주인을 쓰러뜨리면 하나씩 얻는다`) : T.expeditionLocked(c, d.v); if (no) YD.ui.toast(no); else exp = d.v; },
    depart() { const why = K.departBlocked(c, exp); if (why) { YD.ui.toast(why); return; } YD.ui.startRun(K.depart(c, exp)); return true; },
    job(d) { c.job = c.job === d.v ? null : d.v; },
    buy(d) { told(K.buy(c, d.a, d.v), 'buy/' + d.a); },
    dismiss() { if (sure('dismiss')) { const h = chosen(); if (K.dismiss(c, h.uid)) YD.ui.toast(`${h.name}: 장비를 두고 떠났다`); who = null; } },
    tab(d) { tab = d.v; }, line(d) { line = d.v; }, base(d) { base = d.v; }, item(d) { cur = d.v; }, mine() { mine = !mine; },
    on() { const why = K.equip(c, chosen().uid, cur); if (why) YD.ui.toast(why); },
    off() { const h = chosen(), it = K.item(c, cur); K.unequip(c, h.uid, G.BASES[it.b].slot); },
    auto() { const n = K.auto(c, chosen().uid); YD.ui.toast(n ? `${n}점을 갈아 끼웠다` : '지금 낀 것이 가장 좋다'); },
    up() { told(K.upgrade(c, cur, at === 'yard')); }, fix() { told(K.fix(c, cur)); },
    roll(d) { if (sure('roll' + d.v)) told(K.reroll(c, cur, +d.v)); },
    scrap() { const it = K.item(c, cur); if (it.r < 2 || sure('scrap')) told(K.scrap(c, cur), 'buy/mail'); },
    junk(d) { if (sure('junk' + d.v)) told(K.scrapAll(c, +d.v), 'buy/mail'); },
    craft(d) { reveal(K.craft(c, base, !!d.v)); }, legend(d) { reveal(K.legend(c, d.v)); },
    name() { const v = $('gName').value, why = K.rename(c, cur, v); YD.ui.toast(why || (v.trim() ? `「${v.trim()}」 이라 새겼다` : '새긴 이름을 지웠다')); if (!why) YD.sound.play('perk'); },
  };
  function onAct(e) {
    const t = e.target.closest('[data-t]');
    if (!t && c && !wide && document.body.dataset.mode === 'town' && e.target.closest('.pan')) { wide = true; render(); return; }
    if (!t || !c || document.body.dataset.mode !== 'town') return;
    const d = t.dataset, held = armed;
    if (!['buy', 'craft', 'legend', 'up', 'scrap'].includes(d.t)) YD.sound.play('click');
    if (ACT[d.t](d)) return;
    if (held && armed === held) armed = '';
    save(); render();
  }
  document.addEventListener('click', onAct);
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('bld')) { e.preventDefault(); onAct(e); }
    if (e.key === 'Enter' && e.target.id === 'gName') $('town').querySelector('[data-t=name]').click();
  });

  function show() {
    document.body.dataset.mode = 'town';
    if (exp === 'raid' ? !K.canRaid(c) : T.expeditionLocked(c, exp)) exp = 'shallow';
    if (c.piles.length) exp = c.piles[0].exp;
    at = 'gate'; wide = true; goTo = true; armed = ''; who = null;
    render();
  }
  YD.townUI = {
    gearSheet: (it) => sheet(it),
    SAVE_KEY: KEY, slots, last,
    drop(n) { try { localStorage.removeItem(KEY + n); } catch (e) { /* 저장 불가 */ } },
    fresh(seed, mode, n) {
      slot = n; c = K.create(seed, mode); exp = 'shallow'; save(); show();
      YD.intro.play(() => YD.ui.modal(`<p class="over">${K.MODES[c.mode].name}</p><h2>첫 번째 장비를 찾아서</h2><p>옛 전장 아래로 틈이 벌어졌다. 그 끝에는 두 수장의 무기가 잠들어 있다고 한다.</p><ul class="notes"><li>던전에서 <b>재료</b>를 모아 마을에서 <b>장비</b>를 만든다. 쓰는 기술은 장비에서 나온다.</li><li>용병은 죽으면 돌아오지 않는다. 하지만 장비는 다음 사람이 이어 쓴다.</li><li>던전의 주인을 쓰러뜨려 흔적 셋을 모으면 <b>레이드 보스</b>에 도전한다. 전설은 거기서 나온다.</li></ul><div class="row"><button type="button" class="main" data-t="shutModal">마을로</button></div>`));
    },
    resume(n) {
      slot = n || last(); c = load(slot); exp = 'shallow';
      if (!c) return false;
      const run = T.resumeRun(c);
      try { localStorage.setItem(LAST, slot); } catch (e) { /* 저장 불가 */ }
      if (run) YD.ui.startRun(run); else show();
      return true;
    },
    saveRun(run) { if (c && run && !run.settled) save(run); },
    settle(run) { const l = K.comeHome(c, run); save(); return l; },
    show, sheet, gi,
    get campaign() { return c; }, get exp() { return exp; },
  };
})(window);
