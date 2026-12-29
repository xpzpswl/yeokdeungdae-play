// 마을 화면. 규칙은 camp.js와 gear.js에 맡긴다. 건물은 탐험을 마칠 때마다 하나씩 열린다.
(function (root) {
  const YD = root.YD, D = YD.data, T = YD.town, Lab = YD.lab, G = YD.gear, K = YD.camp, TW = D.TOWN, HU = YD.heroesUI;
  const { josa } = YD.util, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let c = null, slot = 1, at = 'gate', exp = 'shallow', who = null, wide = false;
  let tab = 'gear', ytab = 'name', cur = null, line = 'guard', base = null, armed = ''; // 대장간: 탭, 고른 장비, 만들 계열, 고른 도면, 한 번 더 눌러야 하는 일

  // ---------- 저장: 칸 셋 ----------
  const KEY = 'jeonseol.save.', LAST = 'jeonseol.last';
  let canSave = true;
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  function save(run) { try { localStorage.setItem(KEY + slot, T.serialize(c, run)); localStorage.setItem(LAST, slot); canSave = true; } catch (e) { canSave = false; } }
  function load(n) { try { return K.load(get(KEY + n) || ''); } catch (e) { return null; } }
  const slots = () => [1, 2, 3].map(load);
  const last = () => { const n = +get(LAST), l = slots(); return l[n - 1] ? n : l.findIndex(Boolean) + 1; };

  const name = (id) => K.HOUSE[id][0];

  // ---------- 조각 ----------
  const chosen = () => K.hero(c, who) || K.hero(c, c.party[0]) || c.roster[0];
  const lineName = (h) => G.LINES[G.lineOf(h.key)].name;
  const gi = (it, cls) => `<span class="g-i ${it.x ? 'nm' : ''} ${G.RARE[it.r].cls} ${it.log.evo ? 'evo-' + it.log.evo : ''} ${it.broken ? 'broken' : ''} ${cls || ''}">${YD.art.icon(G.iconOf(it))}${it.up ? `<em>+${it.up}</em>` : ''}</span>`;
  const none = (s) => `<span class="g-i none" title="낡은 기본 ${G.SLOT[s]}"><i>${G.SLOT[s][0]}</i></span>`;
  const three = (h) => `<span class="g-three">${['w', 'a', 'c'].map((s) => (h.gear[s] ? gi(h.gear[s], YD.gearUI.tied(h, h.gear[s])) : none(s))).join('')}</span>`;
  const vitals = (h) => `<div class="bar hp"><i style="width:${(h.hp / h.maxHp) * 100}%"></i><span>${h.hp}/${h.maxHp}</span></div>${YD.ui.stressPips(h.stress)}`;
  const cracks = (h) => h.cracks.map((k) => `<b class="crack" title="${D.CRACKS[k].desc}">${D.CRACKS[k].name}</b>`).join('');
  const passive = (h) => `<p class="g-pass"><b>${G.PASSIVE[h.key].name}</b> ${G.PASSIVE[h.key].desc}</p>${h.vet ? `<p class="g-pass vet"><b>${G.SECOND[h.vet].name}</b> ${G.SECOND[h.vet].desc}</p>` : ''}`;
  const need = (n) => `<span class="g-need">${Object.keys(n).map((k) => `<span class="${(c.mat[k] || 0) < n[k] ? 'short' : ''}" title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}${G.MAT[k].name} ${c.mat[k] || 0}/${n[k]}</span>`).join('')}</span>`;
  const BARE = ['gate', 'forge', 'hall', 'inn', 'clinic']; // 바로가기 없이 방 전체를 쓰는 집
  function deal(act, arg, label) {
    const { price, why } = K.deal(c, act, arg);
    return `<button type="button" data-t="buy" data-a="${act}" data-v="${arg}" aria-disabled="${!!why}" title="${why}">${label}<small>${why && why !== '은화가 모자라다' ? why : price ? `은화 ${price}` : '무료'}</small></button>`;
  }
  // ---------- 장비 상세: 능력, 기술, 고유 효과, 거쳐 간 사람들 ----------
  // 사람이 아닌 주인: 유품을 차지했던 괴물. n대 사용자 다음에 적는다
  const beasts = (it, n) => (it.log.foes || []).filter((f) => f.at === n).map((f) => `<li class="th-row"><img src="assets/foes/${f.key}_face.webp" alt=""><span><b>${esc(f.name)}</b><small>「${f.exp}」에서 차지했다${f.kills ? ` · 용병 ${f.kills}명을 쓰러뜨렸다` : ''}<br>${f.won ? '<u class="grad">싸워서 되찾음</u>' : '<u>아직 쥐고 있다</u>'}</small></span></li>`).join('');
  function history(it) {
    if (!it.log.who.length) return '<p class="g-hist empty">아직 아무도 들고 내려간 적이 없다.</p>';
    return `<div class="g-hist">${YD.gearUI.riseSay(it)}<h4>거쳐 간 사람들</h4><ol>${it.log.who.map((e, i) => `<li><b>${i + 1}대 사용자 ${esc(e.name)}</b><small>${e.role} · 돌파 ${e.clears || 0}번 · 처치 ${e.kills}${e.end ? `<br><u>향년 ${e.age || 27}세. 「${e.end}」에서 쓰러짐. 사망 원인: ${e.cause || '어둠'}</u>` : e.grad !== undefined ? '<br><u class="grad">무사히 졸업함</u>' : ''}</small>${YD.gearUI.trace(it, e)}</li>${beasts(it, i + 1)}`).join('')}</ol>${it.log.kills || it.log.back ? `<p>던전을 모두 ${G.clears(it)}번 돌파했고, ${it.log.kills}마리를 쓰러뜨렸다.${it.log.back ? ` 죽음의 자리에서 ${it.log.back}번 돌아왔다.` : ''}${it.log.lone ? ` 짝이던 ${esc(YD.util.josa(it.log.lone, '은', '는'))} 돌아오지 않았다.` : ''}</p>` : ''}</div>`;
  }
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
    return `<h3 class="${G.RARE[it.r].cls}">${gi(it)}<span>${esc(G.nameOf(it))}<small>${YD.gearUI.named(it)}${YD.gearUI.kin(it)}${G.RARE[it.r].name} · ${o.line ? G.LINES[o.line].name + ' ' : ''}${G.SLOT[o.slot]}${G.kindName(it) ? ` · ${G.kindName(it)}` : ''}${own || it.nick ? ` · ${G.BASES[it.b].name}` : ''}${h ? ` · ${h.name} 착용 중` : ''}</small></span></h3>
      ${stats(it, extra)}<p class="g-more"><button type="button" data-gear="${it.id}" data-tab="evo">진화</button><button type="button" data-gear="${it.id}" data-tab="past">이력 ${it.log.who.length ? `${it.log.who.length}대` : '없음'}</button></p>`;
  }

  // ---------- 대장간 ----------
  const once = (key, label, sure) => (armed === key ? sure || '정말? 다시 누르기' : label);
  const FG = YD.forgeUI, F = FG.S; // 「장비」 화면은 forge-ui.js가 그린다
  const seen = (b) => { const e = G.BASES[b].from; return c.known[G.matOf(e)] || !T.expeditionLocked(c, e); };
  function makeTab() {
    const all = Object.keys(G.BASES).filter((b) => (line === 'c' ? G.BASES[b].slot === 'c' : G.BASES[b].line === line)), l = all.filter(seen);
    if (!l.includes(base)) base = l[0] || null;
    return FG.make({ c, line, base, l, unknown: all.length - l.length, need });
  }
  function legendTab() {
    return `<p class="note">레이드 보스에게서 얻은 재료로 만든다. 부위를 부수면 더 얻는다.</p><div class="g-legend">${Object.keys(G.LEGEND).map((x) => { const n = G.NAMED[x], o = G.BASES[n.b]; return `<div class="g-card"><h3 class="r4"><span class="g-i r4">${YD.art.icon(x)}</span><span>${n.name}<small>전설 · ${G.LINES[o.line].name} ${G.SLOT[o.slot]}</small></span></h3><p class="g-own">${n.desc}</p><button type="button" data-t="legend" data-v="${x}" aria-disabled="${!K.has(c, K.need.legend(x))}">만들기${need(K.need.legend(x))}</button><details class="calm-more"><summary>사연</summary>${YD.gearUI.tale({ x })}</details></div>`; }).join('')}</div>`;
  }
  const TABS = () => [['gear', '장비'], ...(c.trips >= K.WORK.craft ? [['make', '만들기']] : []), ...(c.known.m_trace || c.raids ? [['legend', '전설']] : [])];
  function forge() {
    if (!TABS().some(([k]) => k === tab)) tab = 'gear';
    const mats = Object.keys(G.MAT).filter((k) => c.mat[k]);
    return `<div class="g-tabs">${TABS().map(([k, n]) => `<button type="button" class="${k === tab ? 'sel' : ''}" data-t="tab" data-v="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}<div class="g-mats">${mats.map((k) => `<span title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}<b>${c.mat[k]}</b><small>${G.MAT[k].name}</small></span>`).join('') || (c.trips ? '' : '첫 탐험을 마치면 장비를 만들 수 있다')}</div></div>${{ gear: () => FG.show({ c, h: chosen(), cur, passive, need, once }), make: makeTab, legend: legendTab }[tab]()}`;
  }
  // ---------- 이름 새기는 집 ----------
  const yardTabs = () => `<div class="g-tabs">${[['name', '새기기'], ['lore', '비전서']].map(([k, n]) => `<button type="button" class="${k === ytab ? 'sel' : ''}" data-t="ytab" data-v="${k}" aria-pressed="${k === ytab}">${n}</button>`).join('')}</div>`;
  const yard = () => yardTabs() + (ytab === 'lore' ? YD.gearUI.shelf() : engrave());
  function engrave() {
    const l = K.all(c).slice().sort((a, b) => b.r - a.r || b.log.kills - a.log.kills).filter((it) => it.r >= 3 || it.log.who.length);
    if (!l.length) return '<p class="empty">새길 만한 장비가 아직 없다. 영웅 등급부터 이름을 새길 수 있고, 누가 들고 내려간 장비는 이력이 남는다.</p>';
    const it = l.find((x) => x.id === cur) || l[0];
    cur = it.id;
    const old = K.upMax(it, true) > G.UP_MAX && !YD.rise.risen(it) && it.up >= G.UP_MAX ? `<p class="note g-smith">노인: “우리 선대의 선대가 벼리던 물건이로군. 이리 주게.”</p>${it.up < K.upMax(it, true) ? `<div class="g-acts"><button type="button" class="main" data-t="up">노인에게 맡긴다 +${it.up + 1} <i>${K.CHANCE[it.up]}%</i>${need(K.need.up(it))}</button></div>` : ''}` : '';
    const wake = G.ready(it, c.lore).map((k) => `<button type="button" class="main" data-gear="${it.id}" data-tab="evo">「${G.EVO[k].name}」 것으로 깨울 수 있다<small>진화 보기</small></button>`).join('');
    const form = it.r >= 3 ? `<div class="g-name"><label for="gName">새길 이름</label><input id="gName" maxlength="10" autocomplete="off" value="${esc(it.nick || '')}" placeholder="열 글자까지"><button type="button" class="main" data-t="name">새긴다</button></div>` : '<p class="note">영웅 등급부터 이름을 새길 수 있다.</p>';
    return `<div class="g-work"><div class="g-left"><div class="g-list">${l.map((x) => { const h = K.holder(c, x.id), n = x.log.who.length; return `<button type="button" class="g-row ${x === it ? 'sel' : ''}" data-t="item" data-v="${x.id}">${gi(x)}<span><b class="${G.RARE[x.r].cls}">${esc(G.nameOf(x))}</b><small>${n ? `${n}대째${G.lastTitle(x) ? ` · ${G.lastTitle(x)}` : ''} · 처치 ${x.log.kills}` : '새것'}${h ? ` · ${h.name}` : ''}</small></span></button>`; }).join('')}</div></div><div class="g-det split"><div class="g-scroll">${sheet(it)}</div>${(wake ? `<div class="g-acts">${wake}</div>` : '') + old + form}</div></div>`;
  }

  // ---------- 다른 집들 ----------
  const ROOMS = {
    forge, yard,
    inn: () => YD.careUI.show(c, true), clinic: () => YD.careUI.show(c, false),
    hall: () => YD.hallUI.show(c, chosen(), { once, need, gi, passive }),
    shop() {
      const use = (it) => { const l = G.BASES[it.b].line, who2 = c.roster.filter((h) => G.fits(h, it)); return !l ? '누구나 쓴다' : who2.length ? `${who2.slice(0, 2).map((h) => h.name).join(', ')}${who2.length > 2 ? ` 외 ${who2.length - 2}명이` : who2.length > 1 ? '이' : josa(who2[0].name, '이', '가').slice(who2[0].name.length)} 쓸 수 있다` : '쓸 사람이 없다'; };
      const left = c.stock.map((s, i) => [s, i]).filter(([s]) => s);
      return `<div class="g-shop"><h3>소모품</h3><div class="g-goods">${['bandage', 'oil', 'tea'].map((k) => deal('item', k, `${YD.art.icon(k)}<b>${D.ITEMS[k].name} <u>${c.items[k] || 0} / 6</u></b><i>${D.ITEMS[k].desc}</i>`)).join('')}</div><h3 title="탐험을 마칠 때마다 바뀐다">떠내려온 장비</h3><div class="g-goods big">${left.map(([s, i]) => deal('gear', i, `${gi(s.it)}<b class="${G.RARE[s.it.r].cls}">${G.nameOf(s.it)}</b><i>${G.lines(s.it).join(' · ')}<br>${use(s.it)}</i>`)).join('') || '<p class="empty">다 팔렸다. 탐험을 다녀오면 새 물건이 떠내려온다.</p>'}</div></div>`;
    },
    board() {
      const lines = Object.keys(G.LINES).map((k) => [G.LINES[k].name, c.roster.filter((h) => G.lineOf(h.key) === k).length]);
      return `<div class="g-hire">${c.recruits.map((r) => `<div class="g-card man"><div class="man-p">${YD.art.portrait(r)}${G.items(r).map((it) => gi(it)).join('')}</div><h3>${r.name}<small>${r.role} · ${lineName(r)}</small></h3>${r.vet ? `<p class="g-pass vet"><b>고참</b> ${G.SECOND[r.vet].name}: ${G.SECOND[r.vet].desc}</p>` : passive(r)}${YD.gearUI.mood(r)}${deal('hire', r.uid, '고용한다')}</div>`).join('') || '<p class="empty">오늘은 더 기다리는 이가 없다. 탐험을 한 번 다녀오면 새 용병이 온다.</p>'}</div>
      <p class="lineup"><b>${c.roster.length} / ${YD.guild.seats(c)}명</b>${lines.map(([n, k]) => `<span class="${k ? '' : 'zero'}">${n} ${k || '없음'}</span>`).join('')}</p>`;
    },
    tavern: () => `<div class="g-hire jobs-in">${[...new Set([c.job, ...c.jobs])].filter(Boolean).map((id) => { const j = D.JOBS[id]; return `<button type="button" class="g-job ${c.job === id ? 'sel' : ''}" data-t="job" data-v="${id}" aria-pressed="${c.job === id}"><b>${j.name}</b><small>${j.text}</small><em>은화 ${j.pay}</em><span>${c.job === id ? '맡은 의뢰 ✓' : '맡기'}</span></button>`; }).join('') || '<p class="empty">붙어 있는 의뢰가 없다.</p>'}</div>`,
    gate: () => YD.gateUI.show(c, exp, { three, cracks, wanted }),
  };

  // ---------- 그리기 ----------
  function render() {
    const act = document.activeElement, key = act && act.dataset && act.dataset.t ? ['t', 'a', 'v'].filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${act.dataset[k]}"]`).join('') : '';
    const SC = ['.g-list', '.g-scroll', '.g-legend', '.ward', '.fg-grid', '.ch-list', '.hl-faces', '.gt-faces', '.fg-cards'], was = SC.map((q) => { const el = $('town').querySelector(q); return el ? el.scrollTop || el.scrollLeft : 0; }), now = at + tab + ytab + F.view + F.slot + F.kind + YD.hallUI.S.view + YD.gateUI.S.view, same = render.at === now, seenItem = render.cur === cur + base;
    if (!K.isOpen(c, at)) at = 'gate';
    if (c.fresh === at) c.fresh = null;
    $('town').className = `home ${wide ? 'wide' : `in ${BARE.includes(at) ? 'bare' : 'solo'}`}`;
    $('campaign').innerHTML = `<b title="탐험 ${c.trips}번 · ${K.MODES[c.mode].name}">${YD.guildUI.banner(c.flag, 'mark')}${esc(K.guildOf(c) || '소금목')}</b><span class="silver" title="은화">${YD.art.icon('silver')}<small>은화</small> <b>${c.silver}</b></span>${['m_scrap', 'm_spark'].map((k) => `<span title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}<small>${G.MAT[k].name}</small> <b>${c.mat[k] || 0}</b></span>`).join('')}<button type="button" data-t="title">타이틀로</button>${canSave ? '' : '<span class="badtext">저장 불가</span>'}`;
    const V = YD.hillUI;
    $('town').innerHTML = wide ? `<div class="view">${V.scene(c)}${V.pride(c, gi)}</div>${V.bar(c)}${V.crew(c, { vitals, gi })}`
      : `<div class="inside" style="background-image:url(assets/scene/in_${at}.jpg)"></div>${BARE.includes(at) ? '' : V.rail(c, at)}<section class="room at-${at}"><header>${(at === 'gate' && YD.gateUI.head(c, exp)) || `${BARE.includes(at) ? '<button type="button" class="fold" data-t="fold">◀ 마을로</button>' : ''}<h2 title="${K.HOUSE[at][1]}">${name(at)}</h2>`}${YD.sideUI.call(c, at)}</header>${ROOMS[at]()}</section>`;
    SC.forEach((q, i) => { const el = $('town').querySelector(q); if (el && same && (q !== '.g-scroll' || seenItem)) el[q === '.fg-cards' || /faces/.test(q) ? 'scrollLeft' : 'scrollTop'] = was[i]; });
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
    open(d) { FG.reset(); YD.hallUI.reset(); YD.gateUI.reset(); YD.careUI.reset(); at = d.v; wide = false; if (at === 'forge') tab = tab || 'gear'; },
    fold() { wide = true; },
    dress(d) { FG.reset(); who = d.v; cur = null; at = 'forge'; tab = 'gear'; wide = false; },
    pride(d) { YD.gearUI.open(d.v, 'past'); return true; },
    meet(d) { who = d.v; YD.hallUI.S.view = 'man'; }, who(d) { who = d.v; cur = null; F.about = false; },
    exp(d) { const no = d.v === 'raid' ? (K.canRaid(c) ? '' : `보스의 흔적이 ${K.TRACE}개 있어야 한다. 던전의 주인을 쓰러뜨리면 하나씩 얻는다`) : d.v === 'nail' ? '' : T.expeditionLocked(c, d.v); if (no) YD.ui.toast(no); else { exp = d.v; YD.gateUI.S.view = 'team'; } },
    depart() { const why = K.departBlocked(c, exp); if (why) { YD.ui.toast(why); return; } if (c.tut) YD.tutor.mark(true); YD.ui.startRun(K.depart(c, exp)); return true; },
    job(d) { c.job = c.job === d.v ? null : d.v; },
    buy(d) { told(K.buy(c, d.a, d.v), 'buy/' + d.a); K.look(c); },
    dismiss() { if (sure('dismiss')) { const h = chosen(); if (K.dismiss(c, h.uid)) YD.ui.toast(`${h.name}: 장비를 두고 떠났다`); who = null; YD.hallUI.reset(); } },
    lead() { const h = chosen(); if (YD.guild.elect(c, h.uid)) { YD.ui.toast(`${YD.guild.nth(c)}대 단장 ${h.name}`); YD.sound.play('perk'); } }, grad() { YD.guildUI.ask(chosen().uid); }, hall() { const r = K.growHall(c); told(r, 'buy/build'); if (r.ok) YD.hallUI.reset(); },
    tab(d) { tab = d.v; FG.reset(); }, ytab(d) { ytab = d.v; }, line(d) { line = d.v; F.mk = false; }, base(d) { base = d.v; F.mk = !!d.v; F.plus = false; }, plus(d) { F.plus = !!d.v; }, item(d) { cur = d.v; },
    // 대장간의 「장비」: 칸 → 카드 → 장착, 장비 하나 → 할 일 → 진행
    slot(d) { const h = chosen(), top = K.better(c, h.uid, d.v); F.view = 'pick'; F.slot = d.v; cur = top ? top.id : null; },
    card(d) { cur = d.v || null; }, look(d) { F.back = F.view; F.view = 'item'; F.todo = ''; F.aff = 0; cur = d.v; }, todo(d) { F.todo = d.v; }, aff(d) { F.aff = +d.v; },
    back() { const was = F.view; F.view = was === 'item' ? F.back : 'main'; F.tidy = false; }, store() { F.view = 'store'; }, kind(d) { F.kind = d.v; }, about() { F.about = !F.about; }, tidy() { F.tidy = !F.tidy; },
    go() {
      if (F.todo === 'rise') return ACT.rise();
      if (F.todo === 'roll') told(K.reroll(c, cur, F.aff)); else if (F.todo === 'scrap') { const r = K.scrap(c, cur); told(r, 'buy/mail'); if (r.ok) { cur = null; F.view = F.back; } } else ACT[F.todo]();
    },
    on() { const h = chosen(), why = K.equip(c, h.uid, cur), f = !why && YD.heart.feel(h, K.item(c, cur)); if (why) { YD.ui.toast(why); return; } F.view = 'main'; cur = null; YD.ui.toast(f ? `${h.name}: “${f.say}”` : '장착했다'); },
    off() { K.unequip(c, chosen().uid, F.slot); },
    auto() { const n = K.auto(c, chosen().uid); YD.ui.toast(n ? `${n}점을 장착했다` : '지금 장착한 것이 가장 좋다'); },
    rise() { const r = K.rise(c, cur); if (!r.ok) return told(r); save(); render(); YD.gearUI.risen(r); return true; },
    up() { told(K.upgrade(c, cur, at === 'yard')); }, fix() { told(K.fix(c, cur)); },
    junk(d) { if (sure('junk' + d.v)) told(K.scrapAll(c, +d.v), 'buy/mail'); },
    craft(d) { reveal(K.craft(c, base, !!d.v)); }, legend(d) { reveal(K.legend(c, d.v)); },
    name() { const v = $('gName').value, why = K.rename(c, cur, v); YD.ui.toast(why || (v.trim() ? `「${v.trim()}」 이라 새겼다` : '새긴 이름을 지웠다')); if (!why) YD.sound.play('perk'); },
  };
  function onAct(e) {
    const t = e.target.closest('[data-t]');
    if (!t || !c || document.body.dataset.mode !== 'town') return;
    const d = t.dataset, held = armed;
    if (!['buy', 'craft', 'legend', 'up', 'rise', 'go'].includes(d.t)) YD.sound.play('click');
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
    at = 'gate'; wide = true; armed = ''; who = null;
    render();
    YD.guildUI.next(); // 졸업을 권할 사람, 비어 있는 단장 자리
  }
  // 첫 장을 아직 못 마친 이야기면 마을보다 먼저 보여 준다
  function tale() { if (!c || !c.tut || !c.tut.tale || c.tut.known) return; const now = c; YD.first.play(() => { if (c !== now) return; delete c.tut.tale; save(); show(); }); }
  YD.townUI = {
    SAVE_KEY: KEY, slots, last,
    drop(n) { try { localStorage.removeItem(KEY + n); } catch (e) { /* 저장 불가 */ } },
    fresh(seed, mode, n) {
      slot = n; c = K.create(seed, mode, true); if (YD.tutor.seen()) c.tut.known = 1; exp = 'shallow'; save(); show();
      YD.intro.play(() => tale()); // 프롤로그 → 첫 장 → 첫걸음 안내(tutor.js)
    },
    welcome() { YD.ui.modal(`<p class="over">${K.MODES[c.mode].name}</p><h2>첫 번째 장비를 찾아서</h2><p>옛 전장 아래로 틈이 벌어졌다. 그 끝에는 두 수장의 무기가 잠들어 있다고 한다.</p><ul class="notes"><li>던전에서 <b>재료</b>를 모아 마을에서 <b>장비</b>를 만든다. 쓰는 기술은 장비에서 나온다.</li><li>용병은 죽으면 돌아오지 않는다. 하지만 장비는 다음 사람이 이어 쓴다.</li><li>던전의 주인을 쓰러뜨려 흔적 셋을 모으면 <b>레이드 보스</b>에 도전한다. 전설은 거기서 나온다.</li></ul><div class="row"><button type="button" class="main" data-t="shutModal">마을로</button></div>`); },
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
    show, gi, stats, history, touch() { c.roster.forEach(G.sync); save(); render(); },
    get campaign() { return c; }, get exp() { return exp; },
  };
})(window);
