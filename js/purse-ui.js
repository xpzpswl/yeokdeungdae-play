// 은화 쓸 곳의 화면: 집마다 있는 손보기, 선술집의 큰 의뢰와 수집가. 규칙은 purse.js (모양은 style-purse.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp, P = YD.purse;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { ask: '', guest: false, look: false, page: 0, it: null, sure: false };
  const reset = () => Object.assign(S, { ask: '', guest: false, look: false, page: 0, it: null, sure: false });
  const coin = (n, low) => `<span class="cr-c ${low ? 'down' : ''}">${YD.art.icon('silver')}${n}</span>`, pips = (n) => `<span class="pu-pips" role="img" aria-label="3단계 가운데 ${n}단계">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const SAY = {
    safe: { gate: '다 같이 나갔다가 다 같이 들어오는 거지? 그런 건 내 담당이야.', priest: '누구든 다치면 바로 말씀해 주세요. 꼭이요.' },
    relic: { knight: '앞서 간 이의 무기로 싸우라는 거군… 이름값은 내가 하지.', musa: '이름값이라… 칼은 쥔 사람을 닮아 가거든.' },
    debt: { brawler: '그놈 아직 거기 있지? 가자, 지금 당장!', hook: '빚은 갚아야지. 뱃사람은 그런 거 안 잊어.' },
    elite: { brawler: '센 놈만 골라서 셋?! 이거 내 거야, 아무도 손대지 마!', archer: '강적만 셋이라고…? 나, 뒤에 있을게. 아주 뒤에.' },
    road: { lamp: '길은 제가 비출게요. 두 번이면… 네, 할 수 있어요!', rogue: '같은 데를 두 번? 한 번 가 본 길은 눈 감고도 가지~' },
    horde: { tuner: '마흔이면 노래 한 곡은 나오겠는데?', knight: '마흔이라… 도시락을 두 개 싸야겠군.' },
  };
  const BUYER = (t) => `${t}를 찾고 있어요. 하나만 사 가지요.`;

  // ---------- 손보기 ----------
  const main = (c, at) => ({ forge: YD.forgeUI.S.view === 'main', shop: !YD.marketUI.S.at, inn: !YD.careUI.S.who, clinic: !YD.careUI.S.who, tavern: !S.guest }[at]);
  function mend(c, at, tab) {
    if (!P.MEND[at] || c.tut || !main(c, at) || (at === 'forge' && tab !== 'gear')) return '';
    const o = P.MEND[at], n = P.lv(c, at), cost = P.cost(c, at);
    const btn = `<button type="button" class="pu-mend at-${at} ${cost && c.silver >= cost ? 'can' : ''}" data-pu="ask" data-v="${at}" aria-label="${o.name} 손보기"><b>${o.name}</b>${pips(n)}</button>`;
    if (S.ask !== at) return btn;
    return `${btn}<div class="hl-ask pu-ask"><div><b>${o.name}${cost ? ' 손보기' : ''}</b>${pips(n)}<p>${n || ['inn', 'clinic'].includes(at) ? `지금: ${o.text(o.by[n])}` : '아직 손보지 않았다'}</p>${cost ? `<p class="up">다음: ${o.text(o.by[n + 1])}</p>` : ''}</div><button type="button" data-pu="">${cost ? '취소' : '닫기'}</button>${cost ? `<button type="button" class="main" data-pu="mend" data-v="${at}" aria-disabled="${c.silver < cost}">손보기${coin(cost, c.silver < cost)}</button>` : ''}</div>`;
  }

  // 방의 크기 단위(--u)를 쓰도록 방을 감싼 상자 안에 넣는다
  const within = (room, html) => (html ? room.replace(/<\/div>\s*$/, () => html + '</div>') : room);

  // ---------- 선술집: 큰 의뢰와 수집가 ----------
  const big = (c) => c.big || c.bigs;
  function note(c, on) {
    const b = big(c);
    if (!b) return '';
    return `<button type="button" class="nk-note pu-big ${on ? 'on' : ''}" data-nk="job" data-v="big" aria-pressed="${on}"><em>${c.big ? '맡은 의뢰' : '큰 의뢰'}</em><b>${P.BIG[b.id].name}</b><span>${P.say(b)}<small>${c.big ? `${b.did} / ${b.n} · ` : ''}탐험 ${b.left}번 안에</small></span>${coin(P.bigPay(c, b))}</button>`;
  }
  const act = (c) => (c.big ? `<button type="button" data-pu="drop">${S.sure ? '정말? 다시 누르기' : '의뢰 내려놓기'}</button>` : '<button type="button" class="main" data-pu="take">맡기</button>');
  const face = (c) => (c.buyer ? `<button type="button" class="pu-guest" data-pu="guest"><i></i><span><b>수집가</b>${P.WANT[c.buyer.want].text}를 찾는다</span></button>` : '');
  const gone = (it) => it.log.who.filter((e) => e.end || e.grad !== undefined).pop();
  const card = (x, act, on) => `<button type="button" class="ms-gear ${G.RARE[x.r].cls} ${on ? 'on' : ''}" data-pu="${act}" data-v="${x.id}">${YD.art.icon(G.iconOf(x))}<span><b>${esc(x.nick ? `「${x.nick}」` : G.nameOf(x))}</b><em>${gone(x) ? `${esc(gone(x).name)}의 유품` : '새것'}${act === 'look' ? ` · 처치 ${x.log.kills}` : ''}</em></span>`;
  function guest(c) {
    if (!S.guest || !c.buyer) { S.guest = false; return ''; }
    const b = c.buyer, has = b.has, all = P.wares(c), from = S.page * 3 < all.length ? S.page * 3 : 0, l = all.slice(from, from + 3), it = l.find((x) => x.id === S.it);
    if (S.look && has) { const why = P.dealWhy(c); return YD.marketUI.gear(c, has.it, { price: has.price, why, note: '', off: `<button type="button" data-pu="guest">취소</button><button type="button" data-gear="${has.it.id}" data-tab="past">이력</button>`, go: `<button type="button" class="main" data-pu="deal" aria-disabled="${!!why}">사기${coin(has.price, c.silver < has.price)}</button>` }); }
    return `<div class="fg hl cr ms nk pu v-room"><img class="ms-npc" src="assets/scene/npc_buyer.webp" alt="" draggable="false"><p class="hl-say">${b.sold ? '좋은 물건을 얻었네요. 아껴 가며 볼게요.' : BUYER(P.WANT[b.want].text)}</p>
      <p class="ms-h pu-h1">수집가의 물건</p><div class="ms-gears pu-has">${has ? `${card(has.it, 'look')}${coin(has.price)}</button>` : '<p class="ms-gear sold">팔렸다</p>'}</div>
      <p class="ms-h">창고에서 팔기${all.length > 3 ? '<button type="button" data-pu="page">다음 ▶</button>' : ''}</p>${l.length ? `<div class="ms-gears">${l.map((x) => `${card(x, 'pick', x === it)}${coin(P.offer(x))}</button>`).join('')}</div>` : `<p class="pu-none">${b.sold ? '이번에는 더 사지 않는다.' : '찾는 장비가 창고에 없다.'}</p>`}
      <div class="fg-foot cr-foot"><p>${it ? '<span class="down">판 장비는 되찾을 수 없다</span>' : ''}</p><button type="button" data-pu="">돌아가기</button>${it ? `<button type="button" data-gear="${it.id}" data-tab="past">이력</button><button type="button" class="main" data-pu="sell">${S.sure ? '정말? 다시 누르기' : `팔기${coin(P.offer(it))}`}</button>` : ''}</div></div>`;
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-pu]'), c = YD.townUI.campaign;
    if (!t || !c) return;
    const { pu, v } = t.dataset, was = S.sure, told = (r, snd) => { YD.ui.toast(r.text); YD.sound.play(r.ok ? snd : 'click'); };
    S.sure = false;
    if (pu === 'mend') { const r = P.mend(c, v); told(r, 'buy/build'); if (r.ok) S.ask = ''; }
    else if (pu === 'take') { P.take(c); told({ ok: true, text: `「${P.BIG[c.big.id].name}」 의뢰를 맡았다` }, 'buy/mail'); }
    else if (pu === 'drop') { if (was) P.drop(c); else S.sure = true; YD.sound.play('click'); }
    else if (pu === 'deal') { const r = P.deal(c); told(r, 'buy/gear'); if (r.ok) { S.look = false; K.look(c); } }
    else if (pu === 'sell') { if (was) { told(P.sell(c, S.it), 'buy/hire'); S.it = null; } else { S.sure = true; YD.sound.play('click'); } }
    else { YD.sound.play('click'); if (pu === 'ask') S.ask = S.ask === v ? '' : v; else if (pu === 'guest') { S.guest = true; S.look = false; } else if (pu === 'look') { S.look = true; YD.marketUI.reset(); } else if (pu === 'page') { S.page = (S.page + 1) * 3 < P.wares(c).length ? S.page + 1 : 0; S.it = null; } else if (pu === 'pick') S.it = v; else reset(); }
    YD.townUI.touch();
  });
  YD.purseUI = { within, S, reset, SAY, mend, big, note, act, face, guest };
})(window);
