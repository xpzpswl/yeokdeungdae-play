// 마을 첫 화면: 한 장으로 그린 언덕 마을. 건물 자리, 간판의 할 일, 대표 장비, 출발조. (모양은 style-hill.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = 1024, H = 571; // 그림(assets/scene/hill.jpg)을 이 크기로 보고 자리를 적는다
  // at: 간판 자리, area: 누를 수 있고 잠기면 어두워지는 모양, lit: 불이 켜지는 창
  const PLACE = {
    hall: { at: [115, 262], area: '52,219 61,192 145,193 146,183 158,183 159,193 177,219 171,283 182,286 115,293 47,286 55,279', lit: [[96, 234, 9], [146, 234, 9]] },
    gate: { at: [530, 152], area: '320,138 344,22 456,22 466,70 500,26 556,48 572,88 622,132 585,140 522,206 506,138' },
    clinic: { at: [300, 366], area: '176,300 250,262 240,232 285,164 328,168 332,164 348,166 346,214 363,240 352,250 358,358 250,362 180,352', lit: [[287, 231, 15], [289, 332, 17]] },
    forge: { at: [486, 372], area: '386,268 400,232 570,232 582,268 580,368 390,372' },
    yard: { at: [752, 382], area: '596,276 650,234 710,236 712,220 737,220 738,248 757,278 752,300 776,284 816,288 834,330 832,374 690,384 602,362 580,335 580,300', lit: [[639, 274, 11], [727, 306, 13]] },
    inn: { at: [140, 456], area: '30,384 62,302 165,310 172,330 212,330 232,385 246,420 244,516 40,508 28,460', lit: [[84, 405, 15], [203, 406, 11], [162, 416, 13], [196, 473, 10]] },
    shop: { at: [383, 466], area: '303,455 325,408 450,410 465,455 480,508 288,508', lit: [[383, 474, 34]] },
    tavern: { at: [636, 456], area: '538,440 570,397 678,400 680,380 700,380 702,404 736,442 742,512 530,512 536,460', lit: [[623, 478, 13], [697, 478, 13], [660, 492, 17]] },
    board: { at: [890, 470], area: '766,450 826,450 830,500 868,478 952,376 1010,490 992,552 780,532 764,505' },
  };
  const ids = Object.keys(PLACE);
  // 간판 둘째 줄: 지금 그 집에서 할 일
  function todo(c, id) {
    const n = (k, a, b) => (k ? `${a} ${k}${b}` : '');
    if (!K.isOpen(c, id)) return `탐험 ${K.OPEN[id] - c.trips}번 뒤`;
    if (id === 'gate') return c.piles.length ? '유품이 남아 있다' : K.canRaid(c) ? '레이드 도전 가능' : '';
    if (id === 'hall') { const l = c.roster.filter((h) => YD.guild.marked(h)).length; return YD.guild.vacant(c) ? '단장이 없다' : l ? `졸업할 용병 ${l}명` : `용병 ${c.roster.length} / ${YD.guild.seats(c)}`; }
    if (id === 'board') return n(c.recruits.length, '새 용병', '명');
    if (id === 'forge') return c.trips < K.WORK.craft ? '' : n(craftable(c).length, '만들 수 있는 장비', '');
    if (id === 'inn') return n(c.roster.filter((h) => h.stress >= 50).length, '지친 용병', '명');
    if (id === 'clinic') return n(c.roster.filter((h) => h.hp < h.maxHp * 0.6 || h.cracks.length || (YD.guild.shade(h) > 1 && !YD.guild.marked(h))).length, '다친 용병', '명');
    if (id === 'shop') return n(c.stock.filter(Boolean).length, '장비', '점');
    if (id === 'tavern') return c.job ? '의뢰를 맡았다' : n(c.jobs.length, '의뢰', '건');
    return n(K.all(c).filter((it) => it.r >= 3 && !it.nick).length, '이름 없는 명품', '점');
  }
  const known = (c, b) => { const e = G.BASES[b].from; return c.known[G.matOf(e)] || !YD.town.expeditionLocked(c, e); };
  const craftable = (c) => Object.keys(G.BASES).filter((b) => known(c, b) && K.has(c, K.need.craft(b)));
  // 마을이 내세우는 장비 하나: 칭호, 이력, 등급 순
  function champion(c) {
    const fame = (it) => (it.log.evo ? G.EVO[it.log.evo].rank * 60 : 0) + it.r * 12 + it.log.who.length * 6 + it.log.kills + (it.nick ? 15 : 0);
    return K.all(c).filter((it) => it.log.who.length).sort((a, b) => fame(b) - fame(a))[0] || null;
  }
  // at: 들어가 있는 집(없으면 전체 풍경)
  function scene(c, at) {
    const open = (id) => K.isOpen(c, id), p = at && PLACE[at].at, Z = 1.8;
    const clamp = (v, lo) => Math.min(1 - lo, Math.max(lo, v)), near = p ? `style="width:${Z * 100}%;left:50%;top:50%;transform:translate(${-clamp(p[0] / W, 0.28) * 100}%,${-clamp((p[1] - 60) / H, 0.26) * 100}%)"` : '';
    return `<div class="hill ${at ? 'near' : ''}"><div class="h-pic" ${near}><img src="assets/scene/hill.jpg" alt="" draggable="false"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${ids.map((id) => `<g class="h-area ${open(id) ? '' : 'shut'} ${c.fresh === id ? 'fresh' : ''}" data-t="${open(id) ? 'open' : 'shut'}" data-v="${id}">${open(id) ? (PLACE[id].lit || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('') : ''}<polygon points="${PLACE[id].area}"/></g>`).join('')}</svg><span class="h-flag">${YD.guildUI.banner(c.flag)}</span>
      ${at ? '' : ids.map((id) => { const [x, y] = PLACE[id].at, t = todo(c, id); return `<button type="button" class="h-sign ${open(id) ? '' : 'shut'} ${id === 'gate' ? 'go' : ''} ${c.fresh === id ? 'fresh' : ''}" data-t="${open(id) ? 'open' : 'shut'}" data-v="${id}" style="left:${(x / W) * 100}%;top:${(y / H) * 100}%"><b>${K.HOUSE[id][0]}</b>${t ? `<small>${t}</small>` : ''}</button>`; }).join('')}</div></div>`;
  }
  function pride(c, gi) {
    const it = champion(c);
    if (!it) return '';
    const l = it.log, h = K.holder(c, it.id), n = l.who.length, gone = l.who.filter((e) => e.end).length;
    return `<button type="button" class="h-pride ${G.RARE[it.r].cls}" data-t="pride" data-v="${it.id}" aria-label="대표 장비 이력 보기">${gi(it)}<span><b>${esc(it.nick ? `「${it.nick}」 ${G.kindName(it)}` : G.nameOf(it).replace(/ \+\d+$/, ''))}</b><small>${n}대 사용자 ${esc(l.who[n - 1].name)}${h ? '' : ' · 창고'}</small><small>처치 ${l.kills}${gone ? ` · 주인 ${gone}명을 떠나보냈다` : ''}</small></span></button>`;
  }
  // 오른쪽: 출발조를 장비와 함께 크게, 나머지는 작게
  const bare = (h, s) => `<span class="g-i none h-old">${s === 'c' ? '<i>장신구</i>' : YD.art.icon(G.wornIcon(h.key, s))}</span>`; // 낡은 기본 장비
  function crew(c, kit) {
    const card = (h, i) => `<button type="button" class="h-mate" data-t="dress" data-v="${h.uid}" aria-label="${h.name}의 장비 바꾸기"><span class="mini">${YD.art.head(h)}${i ? `<em class="rank">${i}</em>` : ''}</span><span class="h-who"><b>${h.name}<small>${h.away ? '파견 중' : c.cap === h.uid ? '단장' : h.role}</small>${YD.guild.shade(h) ? `<i class="h-shade ${YD.guild.marked(h) ? 'deep' : ''}" title="죽음의 그림자">${YD.guild.shade(h)}</i>` : ''}</b>${kit.vitals(h)}</span><span class="h-kit"><span class="g-three">${['w', 'a', 'c'].map((s) => (h.gear[s] ? kit.gi(h.gear[s]) : bare(h, s))).join('')}</span></span></button>`;
    const team = c.party.map((u) => K.hero(c, u)).filter(Boolean), rest = c.roster.filter((h) => !c.party.includes(h.uid));
    return `<aside class="roster h-crew"><h3>출발조 <small>${team.length} / 4</small></h3><div class="people">${team.map((h, i) => card(h, i + 1)).join('')}${team.length < 4 ? `<button type="button" class="h-empty" data-t="open" data-v="${rest.length ? 'gate' : 'board'}">빈 자리 ${4 - team.length}<small>${rest.length ? '눌러서 출발조 채우기' : '부두에서 고용하기'}</small></button>` : ''}${rest.length ? `<h4>남은 용병 ${rest.length}명</h4>${rest.map((h) => card(h, 0)).join('')}` : ''}</div></aside>`;
  }
  function bar(c) {
    const tip = K.hint(c), far = c.known.m_trace || c.raids ? `보스의 흔적 ${Math.min(c.mat.m_trace || 0, K.TRACE)} / ${K.TRACE}` : '던전의 주인을 쓰러뜨려 흔적을 얻는다';
    return `<nav class="h-bar" aria-label="할 일"><button type="button" data-t="open" data-v="hall">용병단 ${c.roster.length}</button><button type="button" data-t="open" data-v="forge">창고 ${c.bag.length}</button><button type="button" class="h-dex ${K.prizes(c).some((p) => !p.got && p.n >= p.at) ? 'gift' : ''}" data-dex="open">도감 ${K.tally(c).found}</button>${tip ? `<button type="button" class="h-goal" data-t="open" data-v="${tip[0]}">${tip[1]} ▶</button>` : `<p class="h-goal">다음 목표: ${far}</p>`}<button type="button" class="main" data-t="open" data-v="gate">탐험 떠나기</button></nav>`;
  }
  YD.hillUI = { scene, pride, crew, bar, champion, PLACE };
})(typeof window === 'undefined' ? globalThis : window);
