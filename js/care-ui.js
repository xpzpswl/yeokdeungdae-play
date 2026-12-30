// 여관과 치료소: 돌봐야 할 사람이 방에 모이고, 누르면 그 사람을 돌본다. 규칙은 camp.js의 deal, buy, tend (모양은 style-care.css)
(function (root) {
  const YD = root.YD, D = YD.data, K = YD.camp, U = YD.guild;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { who: null, job: null };
  const reset = () => Object.assign(S, { who: null, job: null });
  const REST = ['knight', 'rogue', 'archer', 'priest', 'gate', 'brawler', 'hook', 'lamp', 'sew', 'tuner', 'h_mask', 'h_hound', 'musa'].filter((k) => D.HEROES[k]), KNEEL = ['rogue', 'archer', 'priest'], FRONT = 5; // 앉은 그림, 무릎 꿇은 그림이 있는 직업, 방에 세우는 사람 수
  const SAY = { // [여관, 치료소]
    knight: ['하암… 아니, 하품한 게 아니다. …조금만 눕겠다.', '이 정도는 별거 아니다. …윽, 거긴 누르지 마라!'],
    rogue: ['이불에서 햇볕 냄새 나… 나 오늘 안 일어날 거야, 깨우지 마~', '아야야, 살살 좀 해~! 이거 그냥 긁힌 거라구…'],
    archer: ['눈만 감으면 아래에서 나던 소리가 들려… 오늘은 여기서 자도 될까?', '많이 깊어…? 아니, 말하지 마. 안 볼래…'],
    priest: ['죄송해요, 조금만 앉아 있을게요… 다리에 힘이 안 들어가네요.', '저보다 다른 분들 먼저 봐 주세요… 정말이에요, 전 괜찮아요.'],
    gate: ['문 앞은 누가 지키지…? 알았어, 알았다고. 잠깐만 눈 붙일게.', '내가 막았으니까 이 정도로 끝난 거야. 그렇지?'],
    brawler: ['나 하나도 안 졸린데? …어, 왜 천장이 보이지?', '침 바르면 낫는다니까? …아, 안 낫네.'],
    hook: ['배에선 서서도 잤는데 말이야. 침대는 너무 푹신해서 이상해.', '이거 흉터 남으려나? 남으면 얘깃거리 하나 생기는 거고.'],
    lamp: ['등을 끄고 자는 게 아직도 좀 무서워요… 하나만 켜 둬도 될까요?', '조금 데인 것뿐이에요. 찬물만 있으면… 아, 따가워요!'],
    sew: ['손이 떨려서 바늘귀에 실도 안 들어가네… 오늘은 좀 자야겠어요.', '남은 잘 꿰매면서 내 건 영 못 하겠네요. 좀 도와줄래요?'],
    tuner: ['옆방에서 코 고는 소리, 박자가 하나도 안 맞아… 그래도 졸리다.', '맥이 엇박으로 뛰는데… 이거 괜찮은 거 맞지?'],
    musa: ['누워서 자는 건 오랜만이야. …배에서는 앉아서 잤거든.', '이 정도는 침만 발라도… 아니, 농담이야. 부탁할게.'],
    h_mask: ['잘 때는 어떤 얼굴을 해야 하지…? 그냥 벗고 잘까.', '웃는 얼굴인데 왜 아파 보이냐고? …아프니까 그렇지.'],
    h_hound: ['이 녀석이 먼저 이불 속에 들어가 버렸어. 나는 어디서 자라고?', '나보다 이 녀석부터 봐 줘. 아까부터 발을 절더라고.'],
  };
  const coin = (n) => `<span class="cr-c">${YD.art.icon('silver')}${n}</span>`;
  const paper = () => `<span class="cr-c">${YD.art.icon('m_scroll')}1</span>`;
  const bar = (v, cls) => `<u class="${cls}" style="--v:${Math.min(100, Math.round(v))}%"></u>`;
  const pic = (h, inn) => (inn && REST.includes(h.key) ? `<img class="sit" src="assets/rest/${h.key}.webp" alt="" draggable="false">` : !inn && h.hp < h.maxHp / 2 && KNEEL.includes(h.key) ? `<img src="assets/chars/${h.key}_kneel.webp" alt="" draggable="false">` : YD.forgeUI.stand(h));
  // 지금 필요한 일. 짙어진 그림자는 지울 수 없지만 알려는 준다
  const roll = () => ((YD.townUI.campaign || {}).mat || {}).m_scroll || 0; // 저주 해제 주문서
  const needs = (h, inn) => (inn ? (h.stress >= 1 ? ['rest'] : []) : [h.hp < h.maxHp && 'heal', h.cracks.length && 'crack', U.shade(h) && 'shade'].filter(Boolean));
  const badge = (h, inn) => (inn ? `<span class="${h.stress >= 50 ? 'hot' : ''}">스트레스 ${Math.round(h.stress)}</span>` : `${h.hp < h.maxHp ? `<span class="${h.hp < h.maxHp * 0.6 ? 'hot' : ''}">${YD.art.icon('bandage')}${h.hp} / ${h.maxHp}</span>` : ''}${h.cracks.map((k) => `<span class="hot">${YD.art.icon('mem_mind')}${D.CRACKS[k].name}</span>`).join('')}${U.shade(h) ? `<span class="dim">${YD.art.icon('mem_shade')}${U.shade(h)}</span>` : ''}`);

  // ---------- 방 ----------
  function main(c, inn) {
    const act = inn ? 'rest' : 'heal', l = inn ? K.queue(c, 'rest') : c.roster.filter((h) => needs(h).some((k) => k !== 'shade' || (roll() && !U.marked(h)))).sort((a, b) => K.sick(b) - K.sick(a)), ill = l.slice(0, FRONT), rest = l.slice(FRONT).concat(c.roster.filter((h) => !l.includes(h)));
    const q = K.queue(c, act), cost = K.COST[act], n = Math.min(q.length, Math.floor(c.silver / cost)), mid = (ill.length - 1) / 2, some = n && n < q.length;
    return `${inn || !c.roster.some((h) => U.shade(h)) ? '' : `<p class="cr-roll">${YD.art.icon('m_scroll')}저주 해제 주문서 <b>${roll()}</b></p>`}<div class="cr-line n${ill.length}">${ill.map((h, i) => `<button type="button" class="cr-man ${i > mid ? 'l' : ''}" style="--i:${i - mid}" data-care="who" data-v="${h.uid}" aria-label="${esc(h.name)}, ${h.role}"><span class="fg-sh"></span>${pic(h, inn)}<span class="cr-b">${badge(h, inn)}</span><span class="cr-n">${esc(h.name)}${bar(inn ? h.stress : (h.hp / h.maxHp) * 100, inn ? 'st' : 'hp')}</span></button>`).join('')}</div>
      ${l.length ? '' : `<p class="cr-none">${!c.roster.length ? '용병이 없다. 부두에서 고용하자.' : inn ? '다들 푹 쉬었다.' : '다친 사람이 없다.'}</p>`}
      ${rest.length ? `<div class="fg-faces cr-faces">${rest.map((h) => `<button type="button" class="fg-face ${l.includes(h) ? 'ill' : 'off'}" data-care="who" data-v="${h.uid}" aria-label="${esc(h.name)}, ${h.role}">${YD.art.head(h)}${bar(inn ? h.stress : (h.hp / h.maxHp) * 100, inn ? 'st' : 'hp')}</button>`).join('')}</div>` : ''}
      ${q.length > 1 ? `<button type="button" class="main cr-all" data-care="all" data-v="${act}" aria-disabled="${!n}">${some ? `급한 ${n}명 ` : ''}${inn ? (some ? '재우기' : '모두 재우기') : some ? '치료' : '상처 모두 치료'}${coin((n || q.length) * cost)}</button>` : ''}`;
  }

  // ---------- 한 사람 ----------
  const JOB = {
    heal: ['bandage', '상처 치료', (h) => `체력 <b class="down">${h.hp}</b> ▶ <b class="up">${h.maxHp}</b>`],
    crack: ['mem_mind', '붕괴 치료', (h) => `<b class="down">${h.cracks.map((k) => D.CRACKS[k].name).join(', ')}</b> 없애기`],
    shade: ['mem_shade', '그림자 지우기', (h) => (U.marked(h) ? '너무 짙어 지울 수 없다' : !roll() ? `그림자 <b class="down">${U.shade(h)}</b> · 주문서가 없다` : `그림자 <b class="down">${U.shade(h)}</b> ▶ <b class="up">${U.shade(h) - 1}</b>`)],
  };
  function one(c, h, inn) {
    const l = needs(h, inn), ok = l.filter((k) => k !== 'shade' || !U.marked(h)); if (!l.includes(S.job)) S.job = ok[0] || l[0];
    const { price, why } = K.deal(c, S.job, h.uid), now = Math.round(h.stress), after = Math.max(0, now - 50), crazy = !inn && h.cracks[0];
    return `<div class="hl-big ${inn && REST.includes(h.key) ? 'cr-sit' : ''}"><span class="fg-sh"></span>${pic(h, inn)}</div><p class="hl-say">${crazy ? D.CRACKS[crazy].line : (SAY[h.key] || ['', ''])[+!inn]}</p>
      <div class="hl-in cr-in"><h3>${esc(h.name)} <small>${h.role}</small></h3>${inn ? `<p class="cr-big">스트레스 <b class="${now >= 50 ? 'down' : ''}">${now}</b><i>▶</i><b class="up">${after}</b></p><div class="cr-bar" style="--a:${Math.min(100, after)}%;--v:${Math.min(100, now)}%"></div>`
      : `<div class="cr-jobs">${l.map((k) => `<button type="button" class="${S.job === k ? 'on' : ''}" data-care="job" data-v="${k}" aria-pressed="${S.job === k}">${YD.art.icon(JOB[k][0])}<strong>${JOB[k][1]}</strong><span>${JOB[k][2](h)}</span>${k === 'shade' ? (U.marked(h) ? '' : paper()) : coin(K.COST[k])}</button>`).join('')}</div>`}</div>
      <div class="fg-foot cr-foot"><button type="button" data-care="who">취소</button><button type="button" class="main" data-t="buy" data-a="${S.job}" data-v="${h.uid}" aria-disabled="${!!why}">${inn ? '푹 재우기' : '진행'}${S.job === 'shade' ? (why ? '' : paper()) : why && why !== '은화가 모자라다' ? '' : coin(price)}</button></div>`;
  }
  function show(c, inn) {
    const h = S.who && K.hero(c, S.who), on = h && needs(h, inn).length; if (!on) reset();
    return `<div class="fg hl cr ${on ? 'v-man' : 'v-room'}">${on ? one(c, h, inn) : main(c, inn)}</div>`;
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-care]'), c = YD.townUI.campaign;
    if (!t || !c) return;
    const { care: act, v } = t.dataset, inn = !!document.querySelector('.at-inn');
    if (act === 'all') { const r = K.tend(c, v); YD.ui.toast(r.text); YD.sound.play(r.ok ? `buy/${v}` : 'click'); return YD.townUI.touch(); }
    YD.sound.play('click');
    if (act === 'job') S.job = v;
    if (act === 'who') { const h = v && K.hero(c, v); if (h && !needs(h, inn).length) YD.ui.toast(inn ? `${h.name}: 쉬지 않아도 된다` : `${h.name}: 다친 데가 없다`); S.who = v || null; S.job = null; }
    YD.townUI.touch();
  });
  YD.careUI = { S, show, reset, SAY };
})(window);
