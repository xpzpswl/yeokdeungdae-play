// 잡화점과 부두: 주인이 맞아 주고, 물건이나 사람을 직접 누른다. 규칙은 camp.js의 deal, buy, pack (모양은 style-market.css와 style-care.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { at: null, v: null, n: 1, who: null }; // at: item 소모품, gear 장비, man 용병
  const reset = () => Object.assign(S, { at: null, v: null, n: 1, who: null });
  const GOODS = ['bandage', 'oil', 'tea'], USE = { bandage: '가장 많이 다친 사람의 체력 +12', oil: '등불 +30', tea: '가장 지친 사람의 스트레스 −35' };
  const SHOP = { lost: '이거, 너희 물건 아니야? 그물에 걸려 올라왔더라.', hi: ['어머, 또 왔네? 붕대는 넉넉히 챙겨 가~', '어서 와~ 어젯밤 파도에 이것저것 떠내려왔더라고.'], none: '장비는 다 팔렸어. 한 번 다녀오면 또 뭔가 떠내려와 있을걸?', bandage: '그거 하나로 사람 하나 살리는 거야. 더 가져가~', oil: '아래는 정말 캄캄하다며? 기름은 아끼는 거 아니야.', tea: '맛은 없는데, 마시면 손이 덜 떨린대. 진짜야~' };
  const COUNT = ['', '한 명이야', '둘이야', '셋이야', '넷이야'];
  const DOCK = { none: '오늘은 아무도 없어. 한 번 다녀오면 새 얼굴이 와 있을 거야.', musa: '야, 야! 저기 삿갓 쓴 사람 보여?! 동방에서 이름난 무인이래! 저런 사람이 왜 우리 부두에…?', missed: '어제 그 무인? 아침 배로 떠났지… 설마 못 본 거야?!',
    full: '너희 본부, 누울 자리도 없잖아. 방부터 넓혀.' };
  const SAY = { // 용병의 자기소개
    knight: '검 하나는 자신 있다. …밥만 제때 준다면 더 바랄 것도 없고.', rogue: '나? 손 빠르고, 발 빠르고, 배는 많이 고프고! 데려갈 거지~?',
    archer: '멀리 있는 건 잘 맞혀… 가까이 오면? 음, 그땐 도와줄 거지…?', priest: '다친 분이 있다면 저도 데려가 주세요. 적어도 짐은 되지 않을게요.',
    gate: '앞에 서는 건 내가 할게. 문이든 사람이든, 지키는 건 익숙하니까.', brawler: '무기? 여기 두 개 달려 있잖아! 그래서, 누구부터 때리면 돼?',
    hook: '타던 배가 가라앉아서 말이야. 갈고리질이라면 맡겨 둬.', lamp: '저, 등불 드는 일이라면 할 수 있어요… 무서운 건 좀 참아 볼게요!',
    sew: '찢어진 건 뭐든 꿰매요. 옷도, 사람도… 아, 농담이에요. 반쯤은요.', tuner: '여기 파도 소리, 반음 낮은 거 알아? …아무튼, 나 데려가면 심심하진 않을걸.',
    musa: '…소문만큼 대단한 사람은 아니야. 그래도 저 아래로 내려간다면… 같이 가도 될까?',
    h_mask: '어떤 사람이 필요해? 웃는 사람? 무서운 사람? 얼굴이라면 많아.', h_hound: '둘이서 한 사람 몫만 받을게. 아, 이 녀석 밥은 따로 챙겨 줘야 해.',
  };
  const coin = (n) => `<span class="cr-c">${YD.art.icon('silver')}${n}</span>`, fee = (n) => (n ? coin(n) : '<span class="cr-c">공짜</span>');
  const npc = (n) => `<img class="ms-npc ${n}" src="assets/scene/npc_${n}.webp" alt="" draggable="false">`, say = (t) => `<p class="hl-say">${t}</p>`;
  const cls = (it) => G.RARE[it.r].cls, foot = (why, go, note) => `<div class="fg-foot cr-foot"><p>${why ? `<span class="down">${why}</span>` : note || ''}</p><button type="button" data-ms="">취소</button>${go}</div>`;
  const wrap = (v, html) => `<div class="fg hl cr ms ${v}">${html}</div>`;

  // ---------- 잡화점 ----------
  function shop(c) {
    if (S.at === 'item') return item(c);
    if (S.at === 'gear' && c.stock[+S.v]) return gear(c, c.stock[+S.v].it);
    reset();
    const left = c.stock.some(Boolean), lost = c.stock.some((s) => s && s.lost);
    return wrap('v-room', `${npc('shop')}${c.tut ? '' : say(lost ? SHOP.lost : left ? SHOP.hi[c.trips % 2] : SHOP.none)}
      ${GOODS.map((k, i) => `<button type="button" class="ms-good" style="--i:${i - 1}" data-ms="item" data-v="${k}">${YD.art.icon(k)}<span><b>${D.ITEMS[k].name} <small>${c.items[k] || 0} / 6</small></b>${coin(K.COST[k])}</span></button>`).join('')}
      <p class="ms-h">떠내려온 장비</p><div class="ms-gears">${c.stock.map((s, i) => (s ? `<button type="button" class="ms-gear ${cls(s.it)}" data-ms="gear" data-v="${i}">${YD.art.icon(G.iconOf(s.it))}<span><b>${esc(G.nameOf(s.it))}</b>${G.lines(s.it).slice(0, 2).map((t) => `<em>${t}</em>`).join('')}</span>${coin(s.price)}${s.lost ? '<i class="lost">잃었던 유품</i>' : ''}</button>` : '<p class="ms-gear sold">팔렸다</p>')).join('')}</div>`);
  }
  function item(c) {
    const k = S.v, have = c.items[k] || 0, max = K.packMax(c, k), full = have >= 6; S.n = Math.max(1, Math.min(S.n, max));
    const why = full ? '여섯 개까지만 들 수 있다' : !max ? '은화가 모자라다' : '';
    return wrap('v-man', `${npc('shop')}${c.tut ? '' : say(SHOP[k])}<div class="ms-one">${YD.art.icon(k)}<div><h3>${D.ITEMS[k].name}</h3><p>${USE[k]}</p><p class="ms-dim">가진 것 ${have} / 6</p>
      <div class="ms-n"><button type="button" data-ms="n" data-v="-1" aria-label="하나 빼기" aria-disabled="${S.n <= 1}">−</button><b aria-live="polite">${S.n}개</b><button type="button" data-ms="n" data-v="1" aria-label="하나 더" aria-disabled="${S.n >= max}">+</button></div></div></div>
      ${foot(why, `<button type="button" class="main" data-ms="pack" aria-disabled="${!!why}">사기${coin(K.COST[k] * S.n)}</button>`)}`);
  }
  function gear(c, it, X) { // X: 수집가가 파는 것 { price, why, go, off, note }
    const o = G.BASES[it.b], rank = (h) => (c.party.includes(h.uid) ? 1000 : 0) + K.liking(h, it), l = c.roster.filter((h) => G.fits(h, it)).sort((a, b) => rank(b) - rank(a)), h = l.find((x) => x.uid === S.who) || l[0], { price, why } = X || K.deal(c, 'gear', S.v);
    let body = '<p>지금은 쓸 사람이 없다</p>';
    if (h) {
      const d = YD.gearUI.diff(h, it), now = o.slot === 'c' ? [] : YD.gearUI.skillsNow(h, o.slot), sk = G.skillsOf(it), nm = (q) => q.map((k) => D.SKILLS[k].name).join(', '), got = sk.filter((k) => !now.includes(k)), out = o.slot === 'c' ? [] : now.filter((k) => !sk.includes(k));
      body = `<p><strong>${YD.util.josa(h.name, '이', '가')} 쓰면</strong></p><p class="ms-diff">${d.slice(0, X ? 3 : 4).map(([t, ok]) => `<b class="${ok ? 'up' : 'down'}">${t}</b>`).join('') || '<b>달라지는 것이 없다</b>'}${d.length > (X ? 3 : 4) ? `<small>외 ${d.length - (X ? 3 : 4)}개</small>` : ''}</p>${got.length || out.length ? `<p class="ms-diff">${got.length ? `<b class="up">새 기술: ${nm(got)}</b>` : ''}${out.length ? `<b class="down">잃는 기술: ${nm(out)}</b>` : ''}</p>` : ''}`;
    }
    return wrap('v-man', `<div class="fg-pic ms-pic ${cls(it)}">${YD.art.icon(G.iconOf(it))}</div><div class="hl-in ms-in"><small>${YD.gearUI.named(it)}${G.RARE[it.r].name} ${G.ofWho(G.baseOf(it), 1)}${G.SLOT[o.slot]}</small><h3 class="${cls(it)}">${esc(G.nameOf(it))}</h3><p class="fg-st">${G.lines(it).slice(0, 4).map((t) => `<b>${t}</b>`).join('')}</p>
      <div class="ms-use">${l.length > 1 ? `<div class="ms-who">${l.map((x) => `<button type="button" class="fg-face ${x === h ? 'on' : ''}" data-ms="who" data-v="${x.uid}" aria-label="${esc(x.name)}, ${x.role}" aria-pressed="${x === h}">${YD.art.head(x)}</button>`).join('')}</div>` : ''}<div>${body}</div></div></div>
      ${X ? `<div class="fg-foot cr-foot"><p>${why ? `<span class="down">${why}</span>` : X.note}</p>${X.off}${X.go}</div>` : foot(why, `<button type="button" class="main" data-t="buy" data-a="gear" data-v="${S.v}" aria-disabled="${!!why}">사기${coin(price)}</button>`, `<span class="ms-dim">창고 ${c.bag.length} / ${K.BAG}${c.stock[+S.v].lost ? ` · 탐험 ${c.stock[+S.v].lost}번 뒤면 팔려 간다` : ''}</span>`)}`);
  }

  // ---------- 부두 ----------
  function dock(c, X) {
    const l = c.recruits, at = S.at === 'man' && l.find((r) => r.uid === S.v), seats = YD.guild.seats(c), full = c.roster.length >= seats;
    if (at) return man(c, at, X);
    reset();
    const mid = (l.length - 1) / 2;
    return wrap('v-room v-dock', `${npc('dock')}${c.tut ? '' : say(YD.seorin.here(c) ? DOCK.musa : c.musa && c.musa.missed ? DOCK.missed : !l.length ? DOCK.none : full ? DOCK.full : `오늘은 ${COUNT[l.length] || `${l.length}명이야`}. 다들 제 발로 걸어 내려왔지.`)}<div class="hl-top"><span>용병 ${c.roster.length} / ${seats}</span></div>
      <div class="cr-line ms-line n${l.length}">${l.map((h, i) => `<button type="button" class="cr-man ${i > mid ? 'l' : ''}" style="--i:${i - mid}" data-ms="man" data-v="${h.uid}" aria-label="${esc(h.name)}, ${h.role}"><span class="fg-sh"></span>${YD.forgeUI.stand(h)}${h.uniq ? '<i class="fg-new ms-uniq">동방의 무인</i>' : h.vet || !c.roster.some((x) => x.key === h.key) ? `<i class="fg-new">${h.vet ? '고참' : '없는 직업'}</i>` : ''}<span class="cr-n"><span>${esc(h.name)} <small>${h.role}</small></span>${fee(K.deal(c, 'hire', h.uid).price)}</span></button>`).join('')}</div>`);
  }
  function man(c, h, X) {
    const { price, why } = K.deal(c, 'hire', h.uid), its = G.items(h);
    return wrap('v-man', `<div class="hl-big"><span class="fg-sh"></span>${YD.forgeUI.stand(h)}</div>${c.tut ? '' : say(SAY[h.key] || '')}<div class="hl-in ms-in"><h3>${esc(h.name)} <small>${h.role} · ${G.LINES[G.lineOf(h.key)].name}</small></h3><div class="hl-tr">${X.passive(h)}${YD.gearUI.mood(h)}</div>
      ${its.length ? `<div class="ms-its">${its.map((it) => `<span class="${cls(it)}">${YD.art.icon(G.iconOf(it))}<b>${esc(G.nameOf(it))}</b></span>`).join('')}</div>` : ''}</div>${foot(why, `<button type="button" class="main" data-t="buy" data-a="hire" data-v="${h.uid}" aria-disabled="${!!why}">고용하기${fee(price)}</button>`)}`);
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-ms]'), c = YD.townUI.campaign;
    if (!t || !c) return;
    const { ms: act, v } = t.dataset;
    if (act === 'pack') { const r = K.pack(c, S.v, S.n); YD.ui.toast(r.text); YD.sound.play(r.ok ? 'buy/item' : 'click'); if (r.ok) reset(); return YD.townUI.touch(); }
    YD.sound.play('click');
    if (act === 'n') S.n += t.getAttribute('aria-disabled') === 'true' ? 0 : +v;
    else if (act === 'who') S.who = v;
    else Object.assign(S, { at: act || null, v: v || null, n: 1, who: null });
    YD.townUI.touch();
  });
  YD.marketUI = { gear, S, shop, dock, reset, SAY };
})(window);
