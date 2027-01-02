// 봉인의 틈: 그림 속 방을 고르고 「출발 준비」를 누르면(pick) 그 던전 앞에 출발조가 선다(team). 사람을 누르고 다른 사람을 누르면 자리를 바꾼다. 규칙은 camp.js (모양은 style-gate.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp, T = YD.town, { josa } = YD.util;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { view: 'pick', at: null, sel: null };
  const reset = () => Object.assign(S, { view: 'pick', at: null, sel: null });
  const FIT = ['', '일반', '고급', '고급~희귀', '희귀', '영웅'];
  const art = (id) => `assets/scene/bg_${id === 'raid' ? 'deep' : id}.jpg`;
  const real = (c, id) => (id === 'nail' ? YD.part2.place(c) : id);
  const tierOf = (c, id) => (id === 'nail' ? YD.part2.tier(YD.part2.done(c)) : G.TIER[id]);
  const fitCls = (t) => G.RARE[Math.max(0, t - (t > 2 ? 2 : 1))].cls;
  const goal = (c, id) => (id === 'nail' ? `${YD.part2.goal(real(c, id))}` : D.EXPEDITIONS[id].goal);
  const pileOf = (c, id) => c.piles.find((p) => p.exp === real(c, id));
  const lock = (c, id) => (id === 'raid' ? (K.canRaid(c) ? '' : `보스의 흔적이 ${K.TRACE}개 있어야 한다. 던전의 주인을 쓰러뜨리면 하나씩 얻는다`) : id === 'nail' || id === 'dream' ? '' : T.expeditionLocked(c, id));

  // ---------- 갈 곳: 땅을 세로로 자른 그림. 방을 누르면 그 방이 밝아지고 승강기가 그 층에 선다 (모양은 style-shaft.css) ----------
  // 방이 그림에서 차지하는 자리 [왼쪽, 위, 폭, 높이](그림 크기의 %), 오른쪽 방은 승강기가 반대쪽
  const AT = { shallow: [0, 0], dream: [1, 0], salt: [0, 1], archive: [1, 1], garden: [0, 2], pump: [1, 2], chapel: [0, 3], ship: [1, 3], deep: [0, 4], raid: [1, 4] };
  const COL = [[0.5, 45.4], [54.3, 45.2]], ROW = [[9.7, 15.7], [27.1, 15.9], [44.8, 15.8], [62.4, 15.6], [79.5, 18.2]], FLOOR = [25, 43, 60.5, 76.6, 96.4]; // FLOOR: 승강기가 서는 바닥
  const box = (id) => { const [x, y] = AT[id]; return [COL[x][0], ROW[y][0], COL[x][1], ROW[y][1]]; };
  const foesAt = (c, id) => (id === 'dream' ? [] : YD.heir.grudges(c).filter((o) => YD.heir.lair(c, o.e) === id));
  // 방 하나의 사정. hid: 아직 있는 줄도 모르는 곳
  function room(c, id) {
    if (id === 'dream') { const open = YD.dream.isOpen(c), m = open && YD.dream.ready(c); return { id, hid: !open, name: '유품의 꿈', fresh: open && !m.n, m }; }
    if (id === 'raid') { const hid = !(c.known.m_trace || c.raids); return { id, hid, why: lock(c, id), name: hid ? '' : D.ENCOUNTERS.g_raid.name, fresh: !hid && K.canRaid(c) && !c.raids, done: c.raids > 0, foes: hid ? [] : foesAt(c, id) }; }
    const why = lock(c, id); return { id, why, name: D.EXPEDITIONS[id].name, fresh: !why && !c.cleared[id], done: !why && !!c.cleared[id], pile: pileOf(c, id), foes: why ? [] : foesAt(c, id), nail: YD.part2.place(c) === id };
  }
  const ids = Object.keys(AT), goes = (r) => !r.hid && !r.why;
  // 처음 밝힐 방: 두고 온 유품 → 봉인의 못 박기 → 아직 안 깬 길 → 지난번에 고른 곳
  const first = (c, exp) => { const l = ids.map((id) => room(c, id)).filter((r) => goes(r) && r.id !== 'dream' && r.id !== 'raid'); const p = l.find((r) => r.pile); if (!p && YD.part2.place(c)) return 'nail'; return (p || l.find((r) => r.fresh) || l.find((r) => r.id === exp) || l[0]).id; };
  const line = (ico, html, cls) => `<p class="sf-l ${cls || ''}">${ico}<span>${html}</span></p>`, fit = (t) => `추천 장비: <em class="${fitCls(t)}">${FIT[t]}</em>`;
  const go = (attr) => `<div class="sc-acts"><button type="button" class="sc-btn pri sf-go" ${attr}>출발 준비</button></div>`;
  const foe = (l) => (l.length ? line(YD.heirUI.face(YD.heir.foeOf(l[0].e)), `<b class="dn">${esc(l[0].e.name)}의 원수</b>${l.length > 1 ? ` 외 ${l.length - 1}` : ''}`) : '');
  // 옆의 종이
  function paper(c, at) {
    if (at === 'nail') return `<section class="sc-note"><h3>봉인의 못 박기 <small>${YD.part2.done(c) + 1}/${YD.part2.ORDER.length}</small></h3><p>${goal(c, 'nail')}</p>${line('', fit(tierOf(c, 'nail')))}</section>${go('data-t="exp" data-v="nail"')}`;
    const r = room(c, at);
    if (r.hid || (r.why && at !== 'raid')) return `<section class="sc-note"><h3>${r.hid ? '? ? ?' : '잠긴 길'}</h3><p>${r.hid ? '아직 아무도 내려가 본 적이 없다' : r.why}</p></section>`;
    if (at === 'dream') return `<section class="sc-note"><h3>${r.name} <small>번외</small></h3><p>${`버프를 모으며 ${YD.dream.LAST}층까지 내려간다`}</p>${line('', '져도 용병과 장비를 잃지 않는다', 'up')}${line('', `모은 버프 <b>${Object.keys(r.m.got).length}</b> / ${YD.dream.total}`)}</section>${go('data-gate="dream"')}`;
    if (at === 'raid') return `<section class="sc-note"><h3>${r.name} <small>레이드${c.raids ? ` ${c.raids}승` : ''}</small></h3>${line(YD.art.icon(G.MAT.m_trace.ico), `보스의 흔적 <b class="${r.why ? 'dn' : 'up'}">${c.mat.m_trace || 0}</b> / ${K.TRACE}`)}${r.why ? '<p>던전의 주인을 쓰러뜨리면 하나씩 얻는다</p>' : line(['r_shell', 'r_eye'].map((k) => YD.art.icon(G.MAT[k].ico)).join(''), '전설 장비의 재료')}${line('', fit(5))}${foe(r.foes)}</section>${r.why ? '' : go('data-t="exp" data-v="raid"')}`;
    const m = G.MAT[G.matOf(at)], p = r.pile, rule = YD.rope.DUTY[at];
    return `<section class="sc-note"><h3>${r.name}</h3><p>${goal(c, at)}</p>${rule ? `<p class="sf-rule">${rule.rule}</p>` : ''}${line(YD.art.icon(m.ico), m.name)}${line('', fit(tierOf(c, at)))}
      ${p ? line(YD.art.icon('x_bag'), p.thief ? '<b class="dn">빼앗긴 장비가 있다</b>' : `<b class="dn">두고 온 유품 ${p.items.length}점</b>`) : ''}${foe(r.foes)}</section>${go(`data-t="exp" data-v="${at}"`)}`;
  }
  const rect = ([x, y, w, h]) => `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
  function pick(c, exp) {
    if (!S.at || (S.at !== 'nail' && !AT[S.at]) || (S.at === 'nail' && !YD.part2.place(c))) S.at = first(c, exp);
    const on = S.at === 'nail' ? YD.part2.place(c) : S.at;
    return `<div class="sc sf"><div class="sc-bg"></div><div class="sf-map" style="--f:${FLOOR[AT[on][1]]}"><img class="sf-im" src="assets/scene/shaft.webp" alt="" draggable="false">${ids.map((id) => { const r = room(c, id), b = box(id), dot = r.pile ? 'bad' : r.fresh ? 'new' : r.foes && r.foes.length ? 'foe' : '';
      return `<button type="button" class="sc-pick sf-r ${AT[id][0] ? 'R' : 'L'} ${r.hid ? 'hid' : r.why ? 'lock' : ''} ${id === on ? 'on' : ''}" style="${rect(b)};--x0:${b[0]};--y0:${b[1]};--w0:${b[2]};--h0:${b[3]}" data-gate="room" data-v="${id}" aria-label="${r.hid ? '모르는 곳' : r.why ? '잠긴 길' : r.name}" aria-pressed="${id === on}"><i class="sf-lit"></i>${r.hid || (r.why && id !== 'raid') ? '' : `<b class="sf-n">${r.name}${r.done && !dot ? '<em>✓</em>' : ''}</b>`}${dot ? `<i class="sf-dot ${dot}">${dot === 'new' ? '!' : dot === 'bad' ? YD.art.icon('x_bag') : YD.heirUI.face(YD.heir.foeOf(r.foes[0].e))}</i>` : ''}</button>${r.nail && !r.why ? `<button type="button" class="sc-pick sf-nail ${S.at === 'nail' ? 'on' : ''}" style="left:${b[0] + b[2] * (AT[id][0] ? .28 : .72)}%;top:${b[1] + 1}%" data-gate="room" data-v="nail" aria-label="봉인의 못 박기">${YD.art.icon('x_nail')}</button>` : ''}`; }).join('')}
      <div class="sf-lift"><img src="assets/scene/lift.webp" alt=""></div></div>
      <div class="sf-side">${paper(c, S.at)}</div></div>`;
  }
  // 방을 바꿔 누르면 화면을 새로 그리지 않고 불빛과 승강기만 옮긴다
  function move(c, v) {
    const m = document.querySelector('.sf-map'); if (!m) return;
    S.at = v; const on = v === 'nail' ? YD.part2.place(c) : v, y = FLOOR[AT[on][1]], far = y !== +m.style.getPropertyValue('--f');
    if (far) YD.sound.play('creak'); m.style.setProperty('--f', y);
    m.querySelectorAll('.sf-r').forEach((b) => { b.classList.toggle('on', b.dataset.v === on); b.setAttribute('aria-pressed', b.dataset.v === on); });
    const n = m.querySelector('.sf-nail'); if (n) n.classList.toggle('on', v === 'nail');
    document.querySelector('.sf-side').innerHTML = paper(c, v);
  }

  // ---------- 레이드 입장: 화면 가득한 보스 앞에서 얼굴만 눌러 넷을 고르고 바로 싸우러 간다 ----------
  function raid(c) {
    const can = K.canRaid(c), why = can ? K.departBlocked(c, 'raid') : `보스의 흔적 ${c.mat.m_trace || 0} / ${K.TRACE}`, l = c.party.map((u) => K.hero(c, u)).filter(Boolean), n = (f) => l.filter(f).length, rest = c.roster.filter((h) => !c.party.includes(h.uid)), sel = K.hero(c, S.sel);
    if (!sel) S.sel = null;
    const hurt = n((h) => h.hp < h.maxHp * 0.6), tired = n((h) => h.stress >= 50), warn = [hurt ? ['clinic', `다친 사람 ${hurt}`] : null, tired ? ['inn', `지친 사람 ${tired}`] : null].filter((w) => w && K.isOpen(c, w[0]));
    const face = (h, at) => `<button type="button" class="rd-f ${h === sel ? 'on' : ''} ${h.away ? 'off' : ''}" data-gate="man" data-v="${h.uid}" aria-label="${at ? `${at}번 자리 ` : ''}${esc(h.name)}, ${h.role}${h.away ? ', 파견 중' : ''}"><span>${YD.art.head(h)}${bars(h)}${at ? `<i>${at}</i>` : ''}</span><b>${esc(h.name)}</b></button>`;
    const four = [3, 2, 1, 0].map((k) => (l[k] ? face(l[k], k + 1) : `<div class="rd-f none"><span><i>${k + 1}</i></span><b>빈 자리</b></div>`)).join(''), swap = can && (sel || l.length < D.TOWN.partySize);
    const facts = `<p class="rd-l">추천 장비: <em class="${fitCls(5)}">${FIT[5]}</em></p><p class="rd-l rd-m">전설 재료 ${['r_shell', 'r_eye', 'r_heart'].map((k) => `<span title="${G.MAT[k].name}">${YD.art.icon(G.MAT[k].ico)}</span>`).join('')}</p>`;
    const who = `<div class="rd-who">${sel ? `<p><b>${esc(sel.name)}</b> <small>${sel.role}</small> 체력 ${sel.hp}/${sel.maxHp} · 스트레스 ${Math.round(sel.stress)}</p>` : '<p><b>함께 갈 사람</b></p>'}<div class="rd-r rd-b">${rest.map((h) => face(h)).join('') || '<p>쉬는 사람이 없다</p>'}</div></div>`;
    return `<div class="rd-im"></div><div class="rd-sh"></div>
      <div class="rd ${swap ? 'rd-sw' : ''}"><p class="rd-k">레이드${c.raids ? ` · ${c.raids}승` : ''}</p><h2>${D.ENCOUNTERS.g_raid.name}</h2>
        ${swap ? who : facts}
        ${can ? `${swap ? '' : `<div class="rd-w">${warn.map(([id, t]) => `<button type="button" class="gt-chip" data-t="open" data-v="${id}">${t}<em>${K.HOUSE[id][0].split(' ').pop()} ▶</em></button>`).join('')}</div>`}<div class="rd-r rd-p">${four}</div>` : '<p class="rd-l">보스의 흔적: 던전 돌파마다 1개</p>'}
        ${sel ? `<div class="rd-d"><button type="button" data-t="dress" data-v="${sel.uid}">장비 바꾸기</button><button type="button" data-gate="sel">취소</button></div>` : `<button type="button" class="main rd-go" ${can ? 'data-t="depart"' : 'data-gate="no"'} aria-disabled="${!!why}">레이드 입장${why ? `<small>${why}</small>` : ''}</button>`}</div>`;
  }

  // ---------- 함께 갈 사람 ----------
  const bars = (h) => `<u class="hp" style="--v:${Math.round((h.hp / h.maxHp) * 100)}%"></u><u class="st" style="--v:${Math.min(100, Math.round(h.stress))}%"></u>`;
  function info(c, h, X) {
    const at = c.party.indexOf(h.uid);
    return `<div class="gt-info"><h3>${esc(h.name)} <small>${h.role}${at >= 0 ? ` · ${at + 1}번 자리` : ''}</small></h3><p>체력 <b class="${h.hp < h.maxHp * 0.6 ? 'down' : ''}">${h.hp} / ${h.maxHp}</b></p><p>스트레스 <b class="${h.stress >= 50 ? 'down' : ''}">${Math.round(h.stress)}</b></p>${X.three(h)}<div class="tags">${YD.guildUI.tag(h)}${X.cracks(h)}</div></div>
      <div class="gt-do"><button type="button" data-t="dress" data-v="${h.uid}">장비 바꾸기</button>${at >= 0 ? '<button type="button" data-gate="rest">쉬게 하기</button>' : ''}<button type="button" data-gate="sel">취소</button></div>`;
  }
  function team(c, exp, X) {
    const l = c.party.map((u) => K.hero(c, u)).filter(Boolean), rest = c.roster.filter((h) => !c.party.includes(h.uid)), sel = K.hero(c, S.sel), to = real(c, exp), e = D.EXPEDITIONS[to], pile = c.piles.find((p) => p.exp === to), tier = tierOf(c, exp), why = K.departBlocked(c, exp);
    if (!sel) S.sel = null;
    const spot = (i) => { const h = l[i], me = h && h === sel;
      return h ? `<button type="button" class="gt-man ${me ? 'on' : ''}" style="--i:${i}" data-gate="man" data-v="${h.uid}" aria-label="${i + 1}번 자리 ${esc(h.name)}, ${h.role}"><span class="fg-sh"></span>${YD.forgeUI.stand(h)}${sel && !me ? `<span class="gt-sw">⇄ 교체</span>` : ''}<span class="gt-n"><span><i>${i + 1}</i>${esc(h.name)}</span>${bars(h)}</span></button>` : `<div class="gt-man none" style="--i:${i}"><span class="gt-n"><i>${i + 1}</i>빈 자리</span></div>`; };
    // 떠나기 전에 볼 것
    const own = l.flatMap((h) => ['w', 'a'].map((s) => (h.gear[s] && !h.gear[s].broken ? h.gear[s].r : 0))), avg = own.length ? own.reduce((a, b) => a + b, 0) / own.length : 0, want = [0, 0, 1, 1.5, 2, 3][tier], n = (f) => l.filter(f).length;
    const hurt = n((h) => h.hp < h.maxHp * 0.6), tired = n((h) => h.stress >= 50), bare = l.reduce((k, h) => k + ['w', 'a'].filter((s) => !h.gear[s]).length, 0), weak = avg < want - 0.4 && tier > 1;
    const warn = [weak ? ['forge', '장비가 약하다'] : null, hurt ? ['clinic', `다친 사람 ${hurt}`] : null, tired ? ['inn', `지친 사람 ${tired}`] : null, bare && !weak && c.bag.length ? ['forge', `낡은 장비 ${bare}`] : null].filter((w) => w && K.isOpen(c, w[0]));
    const owed = YD.gearUI.owed(c), hold = owed.filter((x) => x.h && c.party.includes(x.h.uid)), here = hold.some((x) => x.e.will.exp === to);
    // 이곳에 사는 원수: 챙긴 것을 먼저, 없으면 창고에 두고 가는 것 하나
    const foes = exp === 'nail' ? [] : YD.heir.grudges(c).filter((o) => YD.heir.lives(to, o.e)), mine = foes.filter((o) => o.h && c.party.includes(o.h.uid)), left = mine.length ? null : foes.filter((o) => !o.h && YD.heir.lair(c, o.e) === to).map((o) => Object.assign({ by: l.find((h) => G.fits(h, o.it)) }, o)).find((o) => o.by);
    const foe = (o) => `${YD.heirUI.face(YD.heir.foeOf(o.e))}<span>${esc(o.e.name)}의 원수</span>`;
    const grudge = mine.length ? `<p class="gt-chip debt"><span>${foe(mine[0])}${mine.length > 1 ? ` +${mine.length - 1}` : ''}</span><em>+${YD.heir.DMG * 100}%</em></p>` : left ? `<button type="button" class="gt-chip debt" data-t="dress" data-v="${left.by.uid}"><span>${foe(left)}</span><em>유품 ▶</em></button>` : '';
    const chips = `${grudge}${pile && pile.thief ? X.wanted(pile.thief) : ''}${pile && pile.items.length ? `<p class="gt-chip bad">유품 ${pile.items.length}점${pile.thief || !K.MODES[c.mode].lost ? '' : ` · ${Math.round((1 - K.lostRate(c, pile)) * 100)}% 남음`}</p>` : ''}${warn.map(([id, t]) => `<button type="button" class="gt-chip" data-t="open" data-v="${id}">${t}<em>${K.HOUSE[id][0].split(' ').pop()} ▶</em></button>`).join('')}${owed.length && hold.length ? `<button type="button" class="gt-chip will" data-will="list">${YD.art.icon('will')}${here ? '유언이 남은 곳' : `지닌 유언 ${hold.length}`}</button>` : ''}${c.job ? `<p class="gt-chip job">의뢰: ${D.JOBS[c.job].text}</p>` : ''}${c.big ? `<p class="gt-chip job">${YD.purse.say(c.big)}<em>${c.big.did} / ${c.big.n}</em></p>` : ''}`;
    return `<div class="gt-bg" style="background-image:url(${art(to)})"></div><div class="gt-goal"><b>${e.name}</b><span>${goal(c, exp)}</span></div><div class="gt-bag">${['bandage', 'oil', 'tea'].concat(YD.items.NEW.filter((k) => c.items[k] > 0)).map((k) => `<span title="${D.ITEMS[k].name}">${YD.art.icon(k)}${c.items[k] || 0}</span>`).join('')}</div>
      <div class="gt-line ${sel ? 'asking' : ''}">${YD.lit.tag(to)}${[3, 2, 1, 0].map(spot).join('')}</div>
      <div class="gt-side">${sel ? info(c, sel, X) : `<div class="gt-chips">${chips}</div><button type="button" class="main" id="departBtn" data-t="depart" aria-disabled="${!!why}">내려가기 ▼${why ? `<small>${why}</small>` : ''}</button>`}</div>
      ${rest.length ? `<div class="fg-faces gt-faces">${rest.map((h) => `<button type="button" class="fg-face ${h === sel ? 'on' : ''} ${h.away ? 'off' : ''}" data-gate="man" data-v="${h.uid}" aria-label="${esc(h.name)}, ${h.role}${h.away ? ', 파견 중' : ''}">${YD.art.head(h)}${bars(h)}</button>`).join('')}${sel && rest.some((h) => !h.away) && c.party.includes(sel.uid) ? `<span class="gt-tip">◀ 누르면 ${esc(sel.name)} 대신 들어온다</span>` : ''}</div>` : ''}`;
  }
  const show = (c, exp, X) => `<div class="fg gt v-${S.view}">${S.view === 'raid' ? raid(c) : S.view === 'dream' ? YD.dreamUI.gate(c, K.hero(c, S.sel), bars, K) : S.view === 'team' ? team(c, exp, X) : pick(c, exp)}</div>`;
  const head = (c, exp) => (S.view === 'raid' || S.view === 'dream' ? '<button type="button" class="fold" data-gate="back">◀ 다른 길</button>' : S.view === 'team' ? `<button type="button" class="fold" data-gate="back">◀ 다른 길</button><h2>${exp === 'nail' ? '봉인의 못 박기' : D.FLOOR[exp]}</h2>` : '');

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-gate]'), c = YD.townUI.campaign;
    if (!t || !c) return;
    const { gate: act, v } = t.dataset;
    YD.sound.play('click');
    if (act === 'room') { move(c, v); return; }
    if (act === 'dgo') { YD.dreamUI.begin(c); return; }
    if (act === 'dream') { reset(); S.view = 'dream'; } if (act === 'dlv') YD.dreamUI.level(c, v);
    if (act === 'back') { const at = S.at; reset(); S.at = at; }
    if (act === 'no') { YD.ui.toast(lock(c, 'raid')); return; }
    if (act === 'sel') S.sel = null;
    if (act === 'rest') { T.toggleParty(c, S.sel); S.sel = null; }
    if (act === 'man') {
      const h = K.hero(c, v), out = !c.party.includes(v);
      if (h.away) YD.ui.toast('파견을 나갈 사람이다. 본부에서 부르면 함께 갈 수 있다.');
      else if (S.sel === v) S.sel = null;
      else if (S.sel && K.trade(c, S.sel, v)) S.sel = null;
      else if (out && c.party.length < D.TOWN.partySize) { T.toggleParty(c, v); S.sel = null; } else S.sel = v;
    }
    YD.townUI.touch();
  });
  YD.gateUI = { S, show, head, reset };
})(window);
