// 마을 화면. 규칙은 camp.js와 gear.js에 맡긴다. 건물은 탐험을 마칠 때마다 하나씩 열린다.
(function (root) {
  const YD = root.YD, D = YD.data, T = YD.town, Lab = YD.lab, G = YD.gear, K = YD.camp, TW = D.TOWN, HU = YD.heroesUI;
  const { josa } = YD.util, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let c = null, slot = 1, at = 'gate', exp = 'shallow', who = null, wide = false;
  let tab = 'gear', ytab = 'name', mine = true, cur = null, line = 'guard', base = null, armed = ''; // 대장간: 탭, 이 용병 것만, 고른 장비, 만들 계열, 고른 도면, 한 번 더 눌러야 하는 일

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
  const PICK = ['gate', 'forge', 'hall']; // 용병을 골라야 하는 집에만 목록을 둔다
  const low = (h) => (h.hp < h.maxHp * 0.4 ? 'low' : '');
  function rosterList() {
    const pick = at === 'gate', h0 = chosen(), team = c.party.map((u) => K.hero(c, u)).filter(Boolean), l = team.concat(c.roster.filter((h) => !c.party.includes(h.uid)));
    return `<aside class="roster"><h3>용병 <small>${pick ? `출발조 ${team.length} / 4` : `${c.roster.length} / ${YD.guild.seats(c)}`}</small></h3><div class="people">${l.map((h) => {
      const rank = c.party.indexOf(h.uid) + 1;
      return `<button type="button" class="row-hero ${low(h)} ${rank ? 'in' : ''} ${!pick && h0 === h ? 'cur' : ''} ${h.away ? 'off' : ''}" data-t="${pick ? 'pick' : 'who'}" data-v="${h.uid}" aria-label="${h.name}, ${h.role}${rank ? `, ${rank}열` : ''}"><span class="mini">${YD.art.head(h)}${rank ? `<em class="rank">${rank}</em>` : ''}</span><span class="info"><b>${h.name}<small>${c.cap === h.uid ? '단장' : h.role}</small></b>${vitals(h)}<span class="tags">${three(h)}${h.away ? '<b class="gu-tag out">파견</b>' : ''}${YD.guildUI.tag(h)}${cracks(h)}</span></span></button>`;
    }).join('') || '<p class="empty">아무도 없다. 부두에서 고용하자.</p>'}</div></aside>`;
  }
  function deal(act, arg, label) {
    const { price, why } = K.deal(c, act, arg);
    return `<button type="button" data-t="buy" data-a="${act}" data-v="${arg}" aria-disabled="${!!why}" title="${why}">${label}<small>${why && why !== '은화가 모자라다' ? why : price ? `은화 ${price}` : '무료'}</small></button>`;
  }
  // 여관과 치료소: 급한 사람부터 한 줄씩 놓고, 그 자리에서 바로 돌본다
  function ward(l, state, acts, fine) {
    if (!l.length) return '<p class="empty">용병이 없다. 부두에서 고용하자.</p>';
    return `<div class="ward">${l.map((h) => { const a = acts(h); return `<div class="bed ${a ? '' : 'well'}"><span class="mini">${YD.art.head(h)}</span><div class="bed-s"><b>${h.name}<small>${h.role}</small></b>${state(h)}</div>${a ? `<div class="bed-a">${a}</div>` : `<p class="bed-ok">${fine}</p>`}</div>`; }).join('')}</div>`;
  }
  const hpBar = (h) => `<div class="bar hp"><i style="width:${(h.hp / h.maxHp) * 100}%"></i><span>${h.hp}/${h.maxHp}</span></div>`;
  const inn = () => ward(c.roster.slice().sort((a, b) => b.stress - a.stress), (h) => `<p>스트레스 <b class="${h.stress >= 50 ? 'badtext' : ''}">${Math.round(h.stress)}</b>${h.stress >= 1 ? ` → <b class="up">${Math.max(0, Math.round(h.stress) - 50)}</b>` : ''}</p>${YD.ui.stressPips(h.stress)}`, (h) => (h.stress >= 1 ? deal('rest', h.uid, '푹 재운다') : ''), '지치지 않았다');
  const sick = (h) => (h.hp < h.maxHp ? 1 + (1 - h.hp / h.maxHp) * 3 : 0) + h.cracks.length * 2 + YD.guild.shade(h) * 0.4;
  const clinic = () => ward(c.roster.slice().sort((a, b) => sick(b) - sick(a)), (h) => `${hpBar(h)}<div class="tags">${cracks(h)}${YD.guild.shade(h) ? `<b class="gu-tag ${YD.guild.marked(h) ? 'deep' : ''}">죽음의 그림자 ${YD.guild.shade(h)} / ${YD.guild.SHADE.max}</b>` : ''}</div>`,
    (h) => (h.hp < h.maxHp ? deal('heal', h.uid, '상처 치료') : '') + (h.cracks.length ? deal('crack', h.uid, '붕괴 치료') : '') + (YD.guild.shade(h) && !YD.guild.marked(h) ? deal('shade', h.uid, '그림자 지우기') : ''), '다친 곳이 없다');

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
    return `<p class="g-stat">${G.lines(it).filter((t) => (!own || t !== own.desc) && t !== G.evoText(it) && !t.includes('의 기억: ') && !t.includes('의 유언: ') && !(it.log.t || []).some((k) => t === G.sumText(G.TITLE[k].mod))).map((t) => `<b>${t}</b>`).join('')}</p>${own && !it.broken ? `<p class="g-own"><b>고유 효과</b> ${own.desc}</p>` : ''}${extra === undefined ? YD.gearUI.tale(it) : ''}${it.log.evo ? `<p class="g-own evo-${it.log.evo}"><b>${G.EVO[it.log.evo].name}</b> ${G.EVO[it.log.evo].why}. ${G.evoText(it)}</p>` : ''}${(it.log.t || []).map((k) => `<p class="g-own"><b>${G.TITLE[k].name}</b> ${G.sumText(G.TITLE[k].mod)}</p>`).join('')}${extra === undefined ? YD.gearUI.hearts(it) : ''}${YD.gearUI.rise(it)}${YD.gearUI.ties(it)}${YD.gearUI.wills(it)}${YD.gearUI.minds(it)}${extra || ''}${skillRows(G.skillsOf(it))}${extra === undefined ? '' : YD.gearUI.tale(it)}`;
  }
  function sheet(it, extra) {
    const o = G.BASES[it.b], own = it.x && G.NAMED[it.x], h = K.holder(c, it.id);
    return `<h3 class="${G.RARE[it.r].cls}">${gi(it)}<span>${esc(G.nameOf(it))}<small>${YD.gearUI.named(it)}${YD.gearUI.kin(it)}${G.RARE[it.r].name} · ${o.line ? G.LINES[o.line].name + ' ' : ''}${G.SLOT[o.slot]}${G.kindName(it) ? ` · ${G.kindName(it)}` : ''}${own || it.nick ? ` · ${G.BASES[it.b].name}` : ''}${h ? ` · ${h.name} 착용 중` : ''}</small></span></h3>
      ${stats(it, extra)}<p class="g-more"><button type="button" data-gear="${it.id}" data-tab="evo">진화 보기</button><button type="button" data-gear="${it.id}" data-tab="past">이력 ${it.log.who.length ? `${it.log.who.length}대` : '없음'}</button></p>`;
  }

  // ---------- 대장간 ----------
  const once = (key, label, sure) => (armed === key ? sure || '정말? 다시 누르기' : label);
  // 지금 것과 견준 결과: 달라지는 능력치, 잃고 얻는 기술
  function versus(h, it) {
    const s = G.BASES[it.b].slot, now = h.gear[s], a = YD.gearUI.skillsNow(h, s), b = s === 'c' ? [] : G.skillsOf(it), nm = (l) => l.map((k) => D.SKILLS[k].name).join(', '), out = a.filter((k) => !b.includes(k)), got = b.filter((k) => !a.includes(k));
    return `<div class="g-vs"><p class="g-vs-h">${now ? gi(now) : none(s)}<span>${now ? esc(G.nameOf(now)) : s === 'c' ? '빈 칸' : `낡은 ${G.SLOT[s]}`}</span><i>▶</i>${gi(it)}<span class="${G.RARE[it.r].cls}"><b>${esc(it.nick || G.nameOf(it))}</b></span></p><p class="gr-diff">${YD.gearUI.chips(YD.gearUI.diff(h, it))}</p>${got.length ? `<p class="up">얻는 기술: ${nm(got)}</p>` : ''}${out.length ? `<p class="down">잃는 기술: ${nm(out)}</p>` : ''}</div>`;
  }
  let tidy = false;
  function gearTab() {
    const h = chosen(), fit = (it) => !mine || !h || G.BASES[it.b].slot === 'c' || G.BASES[it.b].line === G.lineOf(h.key);
    const bag = c.bag.filter(fit).sort((a, b) => 'wac'.indexOf(G.BASES[a.b].slot) - 'wac'.indexOf(G.BASES[b.b].slot) || G.worth(b) - G.worth(a));
    let it = cur && K.item(c, cur);
    if (!it || (G.items(h || {}).indexOf(it) < 0 && !bag.includes(it))) it = bag[0] || (h && G.items(h)[0]) || null;
    cur = it && it.id;
    const row = (x) => `<button type="button" class="g-row ${x === it ? 'sel' : ''}" data-t="item" data-v="${x.id}">${gi(x, h ? YD.gearUI.tied(h, x) : '')}<span><b class="${G.RARE[x.r].cls}">${esc(G.nameOf(x))}</b><small>${YD.gearUI.named(x)}${h ? YD.gearUI.tag(h, x) : ''}${x.log.mate ? '<u class="ti-tag">인연</u> ' : ''}${YD.rise.ready(x) && c.trips >= K.WORK.up ? '<u class="rs-tag">승급 가능</u> ' : ''}${G.RARE[x.r].name} ${G.SLOT[G.BASES[x.b].slot]} · ${G.lines(x)[0]}</small></span></button>`;
    let acts = '', cmp = '';
    if (it) {
      const worn = h && G.items(h).includes(it), s = G.BASES[it.b].slot, now = h && h.gear[s];
      cmp = !h || !(worn || G.fits(h, it)) ? '' : (worn ? '' : versus(h, it)) + YD.gearUI.heart(h, it);
      const lockUp = c.trips < K.WORK.up ? '탐험을 두 번 마치면 할 수 있다' : '';
      acts = `<div class="g-acts">${it.broken ? `<button type="button" class="main" data-t="fix">수리하기${need(K.need.fix())}</button>`
        : `${worn ? '<button type="button" data-t="off">해제하기</button>' : h ? `<button type="button" class="main" data-t="on" aria-disabled="${!G.fits(h, it)}">지금 장착하기</button>` : ''}
        ${lockUp ? `<p class="note">강화: ${lockUp}</p>` : it.up >= K.upMax(it) ? (YD.rise.ready(it) ? `<button type="button" class="main" data-t="rise">${YD.util.josa(G.RARE[it.r + 1].name, '으로', '로')} 승급하기${need(K.need.rise(it))}</button>` : K.upMax(it, true) > it.up ? `<p class="note g-smith">대장장이: “이 ${G.kindName(it)}은…! 나는 이걸 더 강화할 수 없네. 내 능력 밖이야. 이름 새기는 집의 노인을 찾아가 보게.”</p>` : `<p class="note">${YD.rise.road(it) ? '끝까지 강화했다. 함께 더 싸워 세월을 채우면 승급할 수 있다.' : it.r === 3 && !YD.rise.risen(it) && it.up < 7 ? '대장간에서는 끝까지 강화했다. 오래 쓰면 더 갈 길이 있다.' : '끝까지 강화했다.'}</p>`) : `<button type="button" data-t="up">강화하기 +${it.up + 1} <i>${K.CHANCE[it.up]}%</i>${need(K.need.up(it))}</button>`}`}
        ${worn || it.r === 4 || it.nick ? '' : `<button type="button" data-t="scrap">${once('scrap', '분해하기')}<small>${G.matText(K.yieldOf(it))}</small></button>`}</div>`;
      cmp += `${it.aff.length && !lockUp && !it.broken ? `<div class="g-affs"><small>옵션 하나 바꾸기 (남은 불씨 1, 쇳조각 3)</small>${it.aff.map((a, i) => `<button type="button" data-t="roll" data-v="${i}">${once('roll' + i, G.statText(a.k, a.v))}</button>`).join('')}</div>` : ''}`;
    }
    return `<div class="g-work"><div class="g-left">${h ? `<div class="g-hero"><span class="mini">${YD.art.head(h)}</span><div><b>${h.name} <small>${h.role} · ${lineName(h)}</small></b>${passive(h)}${YD.gearUI.mood(h)}</div><button type="button" data-t="auto" title="창고에서 가장 좋은 것으로 장착한다">자동 장착</button></div>
      <div class="g-worn">${['w', 'a', 'c'].map((s) => { const x = h.gear[s]; return x ? row(x) : `<div class="g-row none">${none(s)}<span><b>낡은 ${G.SLOT[s]}</b><small>${s === 'c' ? '아무것도 없다' : `기술: ${(s === 'w' ? G.WORN[h.key].slice(0, 2) : G.WORN[h.key].slice(2)).map((k) => D.SKILLS[k].name).join(', ')}`}</small></span></div>`; }).join('')}</div>` : ''}
      <div class="g-bar"><b>창고 ${c.bag.length} / ${K.BAG}</b><button type="button" data-t="mine" aria-pressed="${mine}">${mine ? '모두 보기' : '이 용병 것만'}</button>${c.trips >= K.WORK.craft && c.bag.length ? `<button type="button" data-t="tidy" aria-pressed="${tidy}">${tidy ? '닫기' : '한꺼번에 분해'}</button>` : ''}</div>${tidy && c.bag.length ? `<div class="g-tidy"><button type="button" data-t="junk" data-v="0">${once('junk0', '일반만')}</button><button type="button" data-t="junk" data-v="1">${once('junk1', '고급까지')}</button><small>이력이나 이름이 있는 장비는 남긴다</small></div>` : ''}
      <div class="g-list">${bag.map(row).join('') || '<p class="empty">장착할 수 있는 장비가 창고에 없다. 던전에서 찾거나 만들자.</p>'}</div></div>
      <div class="g-det split">${it ? `<div class="g-scroll">${sheet(it, cmp)}</div>${acts}` : ''}</div></div>`;
  }
  const seen = (b) => { const e = G.BASES[b].from; return c.known[G.matOf(e)] || !T.expeditionLocked(c, e); };
  function makeTab() {
    const all = Object.keys(G.BASES).filter((b) => (line === 'c' ? G.BASES[b].slot === 'c' : G.BASES[b].line === line)), l = all.filter(seen);
    if (!l.includes(base)) base = l[0] || null;
    const o = base && G.BASES[base];
    return `<div class="g-work"><div class="g-left"><div class="g-chips">${Object.keys(G.LINES).map((k) => [k, G.LINES[k].name]).concat([['c', '장신구']]).map(([k, n]) => `<button type="button" class="${k === line ? 'sel' : ''}" data-t="line" data-v="${k}" aria-pressed="${k === line}">${n}</button>`).join('')}</div>
      <div class="g-list">${l.map((b) => { const x = G.BASES[b], ok = K.has(c, K.need.craft(b)); return `<button type="button" class="g-row ${b === base ? 'sel' : ''}" data-t="base" data-v="${b}"><span class="g-i r0">${YD.art.icon(b)}</span><span><b>${x.name}</b><small>${G.SLOT[x.slot]} · ${G.MAT[G.matOf(x.from)].name}</small></span>${ok ? '<em class="ok" title="재료가 있다">가능</em>' : ''}</button>`; }).join('')}${all.length > l.length ? `<p class="note">아직 모르는 도면 ${all.length - l.length}장. 더 깊은 곳의 재료를 찾으면 알게 된다.</p>` : ''}</div></div>
      <div class="g-det split">${o ? `<div class="g-scroll"><h3><span class="g-i r0">${YD.art.icon(base)}</span><span>${o.name}<small>${o.line ? G.LINES[o.line].name + ' ' : ''}${G.SLOT[o.slot]}${o.line ? ` · ${G.LINES[o.line].jobs.map((k) => D.HEROES[k].role).join(', ')}` : ' · 누구나'}</small></span></h3><p class="g-stat">${o.dmg ? `<b>피해 ${o.dmg.join('–')} (일반)</b>` : ''}${o.mod ? Object.keys(o.mod).map((k) => `<b>${G.statText(k, o.mod[k])}</b>`).join('') : ''}</p><p class="note">등급과 옵션은 만들어 봐야 안다. 재료: ${G.MAT[G.matOf(o.from)].desc}.</p>${skillRows(o.sk)}</div>
      <div class="g-acts stack"><button type="button" class="main" data-t="craft" data-v="">만들기<small>고급 66% · 희귀 29% · 영웅 5%</small>${need(K.need.craft(base))}</button><button type="button" data-t="craft" data-v="1">불씨를 더해 만들기<small>희귀 68% · 영웅 32%</small>${need(K.need.craft(base, true))}</button></div>` : ''}</div></div>`;
  }
  function legendTab() {
    return `<p class="note">전설은 레이드 보스 「먼저 깬 것」의 재료로 두 수장과 그 장군들의 무기를 되살린 것이다. 던전의 주인을 쓰러뜨려 보스의 흔적 셋을 모으면 도전할 수 있다. 부위를 부수면 재료를 더 얻는다.</p><div class="g-legend">${Object.keys(G.LEGEND).map((x) => { const n = G.NAMED[x], o = G.BASES[n.b]; return `<div class="g-card"><h3 class="r4"><span class="g-i r4">${YD.art.icon(x)}</span><span>${n.name}<small>전설 · ${G.LINES[o.line].name} ${G.SLOT[o.slot]}</small></span></h3><p class="g-own">${n.desc}</p><button type="button" data-t="legend" data-v="${x}" aria-disabled="${!K.has(c, K.need.legend(x))}">만들기${need(K.need.legend(x))}</button>${YD.gearUI.tale({ x })}</div>`; }).join('')}</div>`;
  }
  const TABS = () => [['gear', '장비'], ...(c.trips >= K.WORK.craft ? [['make', '만들기']] : []), ...(c.known.m_trace || c.raids ? [['legend', '전설']] : [])];
  function forge() {
    if (!TABS().some(([k]) => k === tab)) tab = 'gear';
    const mats = Object.keys(G.MAT).filter((k) => c.mat[k]);
    return `<div class="g-tabs">${TABS().map(([k, n]) => `<button type="button" class="${k === tab ? 'sel' : ''}" data-t="tab" data-v="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}<div class="g-mats">${(tab === 'gear' ? [] : mats).map((k) => `<span title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}<b>${c.mat[k]}</b><small>${G.MAT[k].name}</small></span>`).join('') || (tab === 'gear' && c.trips ? '' : c.trips ? '재료가 없다' : '첫 탐험을 마치면 장비를 만들 수 있다')}</div></div>${{ gear: gearTab, make: makeTab, legend: legendTab }[tab]()}`;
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
    const form = it.r >= 3 ? `<div class="g-name"><label for="gName">새길 이름 (열 글자까지)</label><input id="gName" maxlength="10" autocomplete="off" value="${esc(it.nick || '')}" placeholder="깜장이"><button type="button" class="main" data-t="name">새긴다</button></div>` : '<p class="note">영웅 등급부터 이름을 새길 수 있다.</p>';
    return `<div class="g-work"><div class="g-left"><div class="g-list">${l.map((x) => { const h = K.holder(c, x.id), n = x.log.who.length; return `<button type="button" class="g-row ${x === it ? 'sel' : ''}" data-t="item" data-v="${x.id}">${gi(x)}<span><b class="${G.RARE[x.r].cls}">${esc(G.nameOf(x))}</b><small>${n ? `${n}대째${G.lastTitle(x) ? ` · ${G.lastTitle(x)}` : ''} · 처치 ${x.log.kills}` : '새것'}${h ? ` · ${h.name}` : ''}</small></span></button>`; }).join('')}</div></div><div class="g-det split"><div class="g-scroll">${sheet(it)}</div>${(wake ? `<div class="g-acts">${wake}</div>` : '') + old + form}</div></div>`;
  }

  // ---------- 다른 집들 ----------
  const FIT = ['', '일반', '고급', '고급~희귀', '희귀', '영웅'];
  const ROOMS = {
    forge, yard,
    inn, clinic,
    hall: () => YD.guildUI.room(c, chosen(), { once, need, gi }),
    shop() {
      const use = (it) => { const l = G.BASES[it.b].line, who2 = c.roster.filter((h) => G.fits(h, it)); return !l ? '누구나 쓴다' : who2.length ? `${who2.slice(0, 2).map((h) => h.name).join(', ')}${who2.length > 2 ? ` 외 ${who2.length - 2}명이` : who2.length > 1 ? '이' : josa(who2[0].name, '이', '가').slice(who2[0].name.length)} 쓸 수 있다` : '쓸 사람이 없다'; };
      const left = c.stock.map((s, i) => [s, i]).filter(([s]) => s);
      return `<div class="g-shop"><h3>소모품</h3><div class="g-goods">${['bandage', 'oil', 'tea'].map((k) => deal('item', k, `${YD.art.icon(k)}<b>${D.ITEMS[k].name} <u>${c.items[k] || 0} / 6</u></b><i>${D.ITEMS[k].desc}</i>`)).join('')}</div><h3>떠내려온 장비 <small>탐험을 마칠 때마다 바뀐다</small></h3><div class="g-goods big">${left.map(([s, i]) => deal('gear', i, `${gi(s.it)}<b class="${G.RARE[s.it.r].cls}">${G.nameOf(s.it)}</b><i>${G.RARE[s.it.r].name} ${G.BASES[s.it.b].line ? G.LINES[G.BASES[s.it.b].line].name + ' ' : ''}${G.SLOT[G.BASES[s.it.b].slot]} · ${use(s.it)}<br>${G.lines(s.it).join(', ')}</i>`)).join('') || '<p class="empty">다 팔렸다. 탐험을 다녀오면 새 물건이 떠내려온다.</p>'}</div></div>`;
    },
    board() {
      const lines = Object.keys(G.LINES).map((k) => [G.LINES[k].name, c.roster.filter((h) => G.lineOf(h.key) === k).length]);
      return `<div class="g-hire">${c.recruits.map((r) => `<div class="g-card man"><div class="man-p">${YD.art.portrait(r)}${G.items(r).map((it) => gi(it)).join('')}</div><h3>${r.name}<small>${r.role} · ${lineName(r)}</small></h3><p class="man-hp">체력 <b>${r.maxHp}</b> · 속도 <b>${r.speed}</b></p>${r.vet ? `<p class="g-pass vet"><b>고참</b> ${G.SECOND[r.vet].name}: ${G.SECOND[r.vet].desc}</p>` : passive(r)}${YD.gearUI.mood(r)}${deal('hire', r.uid, '고용한다')}</div>`).join('') || '<p class="empty">오늘은 더 기다리는 이가 없다. 탐험을 한 번 다녀오면 새 용병이 온다.</p>'}</div>
      <p class="lineup"><b>지금 용병단 ${c.roster.length} / ${YD.guild.seats(c)}</b>${lines.map(([n, k]) => `<span class="${k ? '' : 'zero'}">${n} ${k || '없음'}</span>`).join('')}</p>`;
    },
    tavern: () => `<div class="g-hire jobs-in">${[...new Set([c.job, ...c.jobs])].filter(Boolean).map((id) => { const j = D.JOBS[id]; return `<button type="button" class="g-job ${c.job === id ? 'sel' : ''}" data-t="job" data-v="${id}" aria-pressed="${c.job === id}"><b>${j.name}</b><small>${j.text}</small><em>은화 ${j.pay}</em><span>${c.job === id ? '맡았다 · 눌러서 그만두기' : '눌러서 맡기'}</span></button>`; }).join('') || '<p class="empty">붙어 있는 의뢰가 없다.</p>'}</div>`,
    gate() {
      const all = Object.keys(D.EXPEDITIONS), lock = (id) => T.expeditionLocked(c, id), show = all.filter((id) => !lock(id) || [].concat(D.EXPEDITIONS[id].need).some((k) => !lock(k))), P2 = YD.part2, step = P2.place(c), nail = exp === 'nail', to = nail ? step : exp, e = D.EXPEDITIONS[to], pile = c.piles.find((p) => p.exp === to);
      const btn = (id, note, no, cls) => `<button type="button" class="exp ${id === 'raid' ? 'g-raid' : ''} ${cls || ''} ${exp === id ? 'sel' : ''}" data-t="exp" data-v="${id}" aria-disabled="${!!no}" aria-pressed="${exp === id}" title="${D.EXPEDITIONS[id].desc}"><b>${D.EXPEDITIONS[id].name}</b><i>${note}</i></button>`;
      const why = K.departBlocked(c, exp), tier = nail ? P2.tier(P2.done(c)) : G.TIER[exp], team = c.party.map((u) => K.hero(c, u)).filter(Boolean);
      const spots = [3, 2, 1, 0].map((i) => { const h = team[i]; return `<div class="slot ${h ? '' : 'none'}"><em class="rank">${i + 1}</em>${h ? `${YD.art.portrait(h)}<b>${h.name}</b>` : '<b>비어 있음</b>'}</div>${i ? `<button type="button" class="swap" data-t="swap" data-v="${i - 1}" ${c.party[i] ? '' : 'disabled'} aria-label="${i}열과 ${i + 1}열 바꾸기">⇄</button>` : ''}`; }).join('');
      // 떠나기 전에 볼 것: 장비가 알맞은지, 다친 사람, 빈 칸
      const own = team.flatMap((h) => ['w', 'a'].map((s) => (h.gear[s] && !h.gear[s].broken ? h.gear[s].r : 0))), avg = own.length ? own.reduce((a, b) => a + b, 0) / own.length : 0, want = [0, 0, 1, 1.5, 2, 3][tier], hurt = team.filter((h) => h.hp < h.maxHp * 0.6).length, tired = team.filter((h) => h.stress >= 50).length, bare = team.reduce((n, h) => n + ['w', 'a'].filter((s) => !h.gear[s]).length, 0);
      const owed = YD.gearUI.owed(c), hold = owed.filter((x) => x.h && c.party.includes(x.h.uid)), here = hold.filter((x) => x.e.will.exp === to);
      const warn = [avg < want - 0.4 && tier > 1 ? ['forge', '장비가 약하다'] : null, hurt ? ['clinic', `다친 사람 ${hurt}`] : null, tired ? ['inn', `지친 사람 ${tired}`] : null, bare && c.bag.length ? ['forge', `낡은 장비 ${bare}`] : null].filter((w) => w && K.isOpen(c, w[0]));
      return `<div class="exps five">${step ? `<button type="button" class="exp nail newway ${nail ? 'sel' : ''}" data-t="exp" data-v="nail" aria-pressed="${nail}"><b>봉인의 못 박기</b><i>${P2.done(c) + 1}/${P2.ORDER.length}</i></button>` : ''}${show.map((id) => btn(id, lock(id) ? '잠김' : c.piles.some((p) => p.exp === id && p.thief) ? '빼앗긴 장비' : c.piles.some((p) => p.exp === id) ? '유품 있음' : c.cleared[id] ? '돌파함' : '새 길', lock(id), !lock(id) && !c.cleared[id] ? 'newway' : '')).join('')}${c.known.m_trace || c.raids ? btn('raid', `흔적 ${c.mat.m_trace || 0}/${K.TRACE}`, !K.canRaid(c)) : ''}</div>
        <div class="gate-i"><div><h3>${nail ? `못 박기: ${e.name}` : e.name}</h3><p>${nail ? `${P2.goal(step)}. 악몽에 취한 병사들이 막아선다` : e.goal}${pile && pile.items.length ? ` · <span class="g-pile">유품 ${pile.items.length}점${pile.thief ? '' : K.MODES[c.mode].lost ? ` (지금 가면 ${Math.round((1 - K.lostRate(c, pile)) * 100)}%씩 남아 있다)` : ''}</span>` : ''}</p></div>${pile && pile.thief ? wanted(pile.thief) : ''}
        <span class="gate-c">얻는 재료<b>${exp === 'raid' ? '전설의 재료' : `${YD.art.icon(G.MAT[G.matOf(to)].ico)}${G.MAT[G.matOf(to)].name}`}</b></span><span class="gate-c">권장 장비<b class="${G.RARE[Math.max(0, tier - (tier > 2 ? 2 : 1))].cls}">${FIT[tier]}</b></span><span class="gate-c">우리 장비<b class="${G.RARE[Math.min(4, Math.round(avg))].cls}">${G.RARE[Math.min(4, Math.round(avg))].name}</b></span></div>
        <div class="muster"><div class="slots">${spots}</div><div class="gate-go">${warn.slice(0, 3).map(([id, t]) => `<button type="button" class="warn" data-t="open" data-v="${id}">${YD.hillUI.mark(id)}${t}</button>`).join('')}${owed.length ? `<button type="button" class="wl-chip ${hold.length ? 'on' : ''}" data-will="list">${YD.art.icon('will')}${here.length ? '유언이 남은 곳' : `지닌 유언 ${hold.length} / ${owed.length}`}</button>` : ''}${c.job ? `<small>의뢰: ${D.JOBS[c.job].text}</small>` : ''}<button type="button" id="departBtn" data-t="depart" aria-disabled="${!!why}">내려간다 ▼<small>${why || ['bandage', 'oil', 'tea'].map((k) => `${D.ITEMS[k].name} ${c.items[k] || 0}`).join(' · ')}</small></button></div></div>`;
    },
  };

  // ---------- 그리기 ----------
  function render() {
    const act = document.activeElement, key = act && act.dataset && act.dataset.t ? ['t', 'a', 'v'].filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${act.dataset[k]}"]`).join('') : '';
    const SC = ['.people', '.g-list', '.g-scroll', '.g-legend', '.ward'], was = SC.map((q) => { const el = $('town').querySelector(q); return el ? el.scrollTop : 0; }), same = render.at === at + tab + ytab, seenItem = render.cur === cur + base;
    if (!K.isOpen(c, at)) at = 'gate';
    if (c.fresh === at) c.fresh = null;
    $('town').className = `home ${wide ? 'wide' : `in ${PICK.includes(at) ? '' : 'solo'}`}`;
    $('campaign').innerHTML = `<b>${YD.guildUI.banner(c.flag, 'mark')}${esc(K.guildOf(c) || '소금목')}</b><span class="silver" title="은화">${YD.art.icon('silver')}<small>은화</small> <b>${c.silver}</b></span>${['m_scrap', 'm_spark'].map((k) => `<span title="${G.MAT[k].name}: ${G.MAT[k].desc}">${YD.art.icon(G.MAT[k].ico)}<small>${G.MAT[k].name}</small> <b>${c.mat[k] || 0}</b></span>`).join('')}<span class="trips">탐험 ${c.trips}번 · ${K.MODES[c.mode].name}</span><button type="button" data-t="title">타이틀로</button>${canSave ? '' : '<span class="badtext">저장 불가</span>'}`;
    const V = YD.hillUI;
    $('town').innerHTML = wide ? `<div class="view">${V.scene(c)}${V.pride(c, gi)}</div>${V.bar(c)}${V.crew(c, { vitals, gi })}`
      : `<div class="inside" style="background-image:url(assets/scene/in_${at}.jpg)"></div>${V.rail(c, at)}<section class="room at-${at}"><header><h2>${name(at)}</h2><p>${K.HOUSE[at][1]}</p>${YD.sideUI.call(c, at)}</header>${ROOMS[at]()}</section>${PICK.includes(at) ? rosterList() : ''}`;
    SC.forEach((q, i) => { const el = $('town').querySelector(q); if (el && (i === 0 || same) && (q !== '.g-scroll' || seenItem)) el.scrollTop = was[i]; });
    render.at = at + tab + ytab; render.cur = cur + base;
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
    open(d) { tidy = false; at = d.v; wide = false; if (at === 'forge') tab = tab || 'gear'; },
    fold() { wide = true; },
    dress(d) { who = d.v; cur = null; at = 'forge'; tab = 'gear'; wide = false; },
    pride(d) { YD.gearUI.open(d.v, 'past'); return true; },
    who(d) { who = d.v; cur = null; if (at === 'forge' && tab !== 'gear') tab = 'gear'; },
    pick(d) { who = d.v; if (!T.toggleParty(c, d.v)) YD.ui.toast(K.hero(c, d.v).away ? '파견을 나갈 사람이다. 본부에서 부르면 함께 갈 수 있다.' : '네 명이 모두 찼다. 먼저 한 명을 빼야 한다.'); },
    swap(d) { T.swapParty(c, +d.v); },
    exp(d) { const no = d.v === 'raid' ? (K.canRaid(c) ? '' : `보스의 흔적이 ${K.TRACE}개 있어야 한다. 던전의 주인을 쓰러뜨리면 하나씩 얻는다`) : d.v === 'nail' ? '' : T.expeditionLocked(c, d.v); if (no) YD.ui.toast(no); else exp = d.v; },
    depart() { const why = K.departBlocked(c, exp); if (why) { YD.ui.toast(why); return; } if (c.tut) YD.tutor.mark(true); YD.ui.startRun(K.depart(c, exp)); return true; },
    job(d) { c.job = c.job === d.v ? null : d.v; },
    buy(d) { told(K.buy(c, d.a, d.v), 'buy/' + d.a); K.look(c); },
    dismiss() { if (sure('dismiss')) { const h = chosen(); if (K.dismiss(c, h.uid)) YD.ui.toast(`${h.name}: 장비를 두고 떠났다`); who = null; } },
    lead() { const h = chosen(); if (YD.guild.elect(c, h.uid)) { YD.ui.toast(`${YD.guild.nth(c)}대 단장 ${h.name}`); YD.sound.play('perk'); } }, grad() { YD.guildUI.ask(chosen().uid); }, hall() { told(K.growHall(c), 'buy/build'); },
    tab(d) { tab = d.v; }, ytab(d) { ytab = d.v; }, line(d) { line = d.v; }, base(d) { base = d.v; }, item(d) { cur = d.v; }, mine() { mine = !mine; }, tidy() { tidy = !tidy; },
    on() { const h = chosen(), why = K.equip(c, h.uid, cur), f = !why && YD.heart.feel(h, K.item(c, cur)); if (why) YD.ui.toast(why); else if (f) YD.ui.toast(`${h.name}: “${f.say}”`); },
    off() { const h = chosen(), it = K.item(c, cur); K.unequip(c, h.uid, G.BASES[it.b].slot); },
    auto() { const n = K.auto(c, chosen().uid); YD.ui.toast(n ? `${n}점을 장착했다` : '지금 장착한 것이 가장 좋다'); },
    rise() { const r = K.rise(c, cur); if (!r.ok) return told(r); save(); render(); YD.gearUI.risen(r); return true; },
    up() { told(K.upgrade(c, cur, at === 'yard')); }, fix() { told(K.fix(c, cur)); },
    roll(d) { if (sure('roll' + d.v)) told(K.reroll(c, cur, +d.v)); },
    scrap() { const it = K.item(c, cur); if (it.r < 2 || sure('scrap')) told(K.scrap(c, cur), 'buy/mail'); },
    junk(d) { if (sure('junk' + d.v)) told(K.scrapAll(c, +d.v), 'buy/mail'); },
    craft(d) { reveal(K.craft(c, base, !!d.v)); }, legend(d) { reveal(K.legend(c, d.v)); },
    name() { const v = $('gName').value, why = K.rename(c, cur, v); YD.ui.toast(why || (v.trim() ? `「${v.trim()}」 이라 새겼다` : '새긴 이름을 지웠다')); if (!why) YD.sound.play('perk'); },
  };
  function onAct(e) {
    const t = e.target.closest('[data-t]');
    if (!t || !c || document.body.dataset.mode !== 'town') return;
    const d = t.dataset, held = armed;
    if (!['buy', 'craft', 'legend', 'up', 'rise', 'scrap'].includes(d.t)) YD.sound.play('click');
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
  YD.townUI = {
    SAVE_KEY: KEY, slots, last,
    drop(n) { try { localStorage.removeItem(KEY + n); } catch (e) { /* 저장 불가 */ } },
    fresh(seed, mode, n) {
      slot = n; c = K.create(seed, mode, true); if (YD.tutor.seen()) c.tut.known = 1; exp = 'shallow'; save(); show();
      YD.intro.play(() => {}); // 끝나면 첫걸음 안내(tutor.js)가 이어받는다
    },
    welcome() { YD.ui.modal(`<p class="over">${K.MODES[c.mode].name}</p><h2>첫 번째 장비를 찾아서</h2><p>옛 전장 아래로 틈이 벌어졌다. 그 끝에는 두 수장의 무기가 잠들어 있다고 한다.</p><ul class="notes"><li>던전에서 <b>재료</b>를 모아 마을에서 <b>장비</b>를 만든다. 쓰는 기술은 장비에서 나온다.</li><li>용병은 죽으면 돌아오지 않는다. 하지만 장비는 다음 사람이 이어 쓴다.</li><li>던전의 주인을 쓰러뜨려 흔적 셋을 모으면 <b>레이드 보스</b>에 도전한다. 전설은 거기서 나온다.</li></ul><div class="row"><button type="button" class="main" data-t="shutModal">마을로</button></div>`); },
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
    show, gi, stats, history, touch() { c.roster.forEach(G.sync); save(); render(); },
    get campaign() { return c; }, get exp() { return exp; },
  };
})(window);
