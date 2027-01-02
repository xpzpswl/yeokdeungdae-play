// 마을 첫 화면의 글: 간판과 할 일, 대표 장비, 아래 띠의 출발조. 마을 그림과 걷기는 vill.js. (모양은 style-hill.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 간판 둘째 줄: 지금 그 집에서 할 일
  function todo(c, id) {
    const n = (k, a, b) => (k ? `${a} ${k}${b}` : '');
    if (!K.isOpen(c, id)) return `탐험 ${K.OPEN[id] - c.trips}번 뒤`;
    if (id === 'gate') return c.piles.some((p) => p.thief) ? '빼앗긴 장비' : c.piles.length ? '유품' : K.canRaid(c) ? '레이드' : '';
    if (id === 'hall') { const l = c.roster.filter((h) => YD.guild.marked(h)).length; return YD.guild.vacant(c) ? '단장 없음' : l ? `졸업할 용병 ${l}명` : ''; }
    if (id === 'board') return n(c.roster.length < 4 && c.recruits.filter((h) => !h.uniq).length, '새 용병', '명');
    if (id === 'forge') return c.trips < K.WORK.craft ? '' : upgradable(c) ? `승급할 장비 ${upgradable(c)}점` : n(c.trips < K.WORK.up ? 0 : K.all(c).filter((it) => YD.revive.can(it) && K.fuels(c, it).some((x) => YD.revive.price(x) <= c.silver)).length, '되살릴 유품', '점');
    if (id === 'inn') return n(c.roster.filter((h) => h.stress >= 50).length, '지친 용병', '명');
    if (id === 'clinic') return n(c.roster.filter((h) => h.hp < h.maxHp * 0.6 || h.cracks.length || (YD.guild.shade(h) > 1 && !YD.guild.marked(h))).length, '다친 용병', '명');
    if (id === 'shop') return n((c.flot || []).length, '잃은 유품', '점');
    if (id === 'tavern') return c.buyer ? '수집가' : c.bigs && !c.big ? '큰 의뢰' : c.job ? '' : n(c.jobs.length, '의뢰', '건');
    return n(K.all(c).filter((it) => G.ready(it, c.lore).length).length, '깨울 장비', '점');
  }
  // 셀 수 있는 일은 동그란 숫자로, 나머지는 짧은 말로 붙인다
  function badge(c, id, t) {
    const m = open1(c, id) && /^(\D+) (\d+)(명|점|건)$/.exec(t);
    return !t ? '' : m ? `<i class="h-n ${id === 'clinic' || id === 'inn' ? 'bad' : ''}" title="${t}" aria-label="${t}">${m[2]}</i>` : `<small>${t}</small>`;
  }
  const open1 = (c, id) => K.isOpen(c, id);
  // 마을이 내세우는 장비 하나: 칭호, 이력, 등급 순
  function champion(c) {
    const fame = (it) => (it.log.evo ? G.EVO[it.log.evo].rank * 60 : 0) + it.r * 12 + it.log.who.length * 6 + it.log.kills + (it.nick ? 15 : 0);
    return K.all(c).filter((it) => it.log.who.length).sort((a, b) => fame(b) - fame(a))[0] || null;
  }
  // 걸어 다니는 마을(vill.js)의 간판 하나. 누르면 그 집까지 걸어간다
  const label = (c, id) => `<b>${mark(id)}${K.HOUSE[id][0]}</b>${badge(c, id, todo(c, id))}${YD.sideUI.mark(c, id)}`;
  const sign = (c, id) => `<button type="button" class="h-sign ${open1(c, id) ? '' : 'shut'} ${id === 'gate' ? 'go' : ''} ${c.fresh === id ? 'fresh' : ''}" data-t="${open1(c, id) ? 'walk' : 'shut'}" data-v="${id}">${label(c, id)}</button>`;
  // 건물 표시 그림과 바로가기
  function upgradable(c) { return c.trips < K.WORK.up ? 0 : K.all(c).filter(YD.rise.ready).length; }
  const ICO = ['gate', 'forge', 'inn', 'clinic', 'shop', 'tavern', 'board', 'yard', 'hall'], SHORT = { gate: '봉인의 틈', forge: '대장간', board: '부두', shop: '잡화점', inn: '여관', clinic: '치료소', tavern: '선술집', yard: '새기는 집', hall: '본부' };
  const face = (id) => `assets/ui/pl_${ICO.indexOf(id)}.webp`, mark = (id) => `<img class="pl" src="${face(id)}" alt="" draggable="false">`;
  // 지금 들를 까닭이 있는 집
  function urgent(c, id) {
    if (!K.isOpen(c, id)) return false;
    const U = YD.guild;
    return { gate: () => c.piles.length || K.canRaid(c), hall: () => U.vacant(c) || c.roster.some(U.marked), inn: () => c.roster.some((h) => h.stress >= 50), clinic: () => c.roster.some((h) => h.hp < h.maxHp * 0.6 || h.cracks.length), board: () => c.recruits.length && c.roster.length < 4, yard: () => K.all(c).some((it) => G.ready(it, c.lore).length), tavern: () => c.buyer || (c.bigs && !c.big) || (!c.job && c.jobs.length), forge: () => c.bag.some((it) => it.broken) || upgradable(c), shop: () => (c.flot || []).length }[id]();
  }
  function rail(c, at) {
    return `<nav class="rail" aria-label="건물 바로가기"><button type="button" class="fold" data-t="fold" aria-label="마을로">◀<span> 마을로</span></button>${Object.keys(SHORT).map((id) => { const o = K.isOpen(c, id); return `<button type="button" class="${id === at ? 'sel' : ''} ${o ? '' : 'shut'} ${urgent(c, id) ? 'call' : ''}" data-t="${o ? 'open' : 'shut'}" data-v="${id}" title="${SHORT[id]}" aria-label="${SHORT[id]}" ${id === at ? 'aria-current="page"' : ''}>${mark(id)}<span>${SHORT[id]}</span>${YD.sideUI.mark(c, id)}</button>`; }).join('')}</nav>`;
  }
  function pride(c, gi) {
    const it = champion(c);
    if (!it) return '';
    const l = it.log, h = K.holder(c, it.id), n = l.who.length;
    return `<button type="button" class="h-pride ${G.RARE[it.r].cls}" data-t="pride" data-v="${it.id}" aria-label="대표 장비 이력 보기">${gi(it)}<span><b>${esc(it.nick ? `「${it.nick}」 ${G.kindName(it)}` : G.nameOf(it).replace(/ \+\d+$/, ''))}</b><small>${n}대 ${esc(l.who[n - 1].name)} · 처치 ${l.kills}</small></span></button>`;
  }
  // 아래 띠의 출발조 얼굴: 다친 사람, 지친 사람을 떠나기 전에 알아본다. 누르면 그 사람의 장비
  function crew(c) {
    const l = c.party.map((u) => K.hero(c, u)), rest = c.roster.filter((h) => !c.party.includes(h.uid) && !h.away), v = (n) => Math.max(0, Math.min(100, Math.round(n)));
    return `<div class="h-crew" aria-label="출발조">${[0, 1, 2, 3].map((i) => l[i]).map((h) => (h ? `<button type="button" class="h-mate" data-t="dress" data-v="${h.uid}" title="${esc(h.name)}" aria-label="${esc(h.name)}, 체력 ${h.hp} / ${h.maxHp}, 스트레스 ${Math.round(h.stress)}. 장비 보기">${YD.art.head(h)}<u class="hp" style="--v:${v((h.hp / h.maxHp) * 100)}%"></u><u class="st ${h.stress >= 100 ? 'hot' : ''}" style="--v:${v(h.stress)}%"></u></button>` : `<button type="button" class="h-mate none" data-t="open" data-v="${rest.length ? 'gate' : 'board'}" aria-label="빈 자리 ${rest.length ? '채우기' : '고용하기'}">+</button>`)).join('')}</div>`;
  }
  function bar(c) {
    const tip = K.hint(c), far = c.known.m_trace || c.raids ? `보스의 흔적 ${Math.min(c.mat.m_trace || 0, K.TRACE)} / ${K.TRACE}` : '';
    const owed = YD.gearUI.owed(c).length;
    const mem = K.all(c).reduce((s, it) => s + YD.memory.wait(it).length, 0);
    return `<nav class="h-bar" aria-label="할 일"><button type="button" class="h-dex ${K.prizes(c).some((p) => !p.got && p.n >= p.at) ? 'gift' : ''}" data-dex="open">도감 ${K.tally(c).found}</button>${mem ? `<button type="button" class="h-mem" data-mem="next">남은 기억 ${mem}</button>` : ''}${owed ? `<button type="button" class="h-will" data-will="list">유언 ${owed}</button>` : ''}${tip ? `<button type="button" class="h-goal" data-t="open" data-v="${tip[0]}">${tip[1]} ▶</button>` : `<p class="h-goal">${far}</p>`}${crew(c)}<button type="button" class="main" data-t="open" data-v="gate">탐험 떠나기</button></nav>`;
  }
  YD.hillUI = { sign, label, todo, face, urgent, rail, mark, pride, crew, bar, champion };
})(typeof window === 'undefined' ? globalThis : window);
