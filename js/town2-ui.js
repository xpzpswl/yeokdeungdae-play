// 마을 묶음의 화면 조각: 쉬는 법, 새 구역, 묘비록, 업적. town-ui.js가 부른다. 규칙은 town2.js에 있다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab;
  const KEY = 'yeokdeungdae.deeds';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- 업적은 이야기 바깥에 따로 저장한다 ----------
  function kept() { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter((k) => Lab.DEEDS[k]) : []; } catch (e) { return []; } }
  function sync(c, fresh) {
    Lab.inherit(c, kept(), fresh);
    try { localStorage.setItem(KEY, JSON.stringify(c.w_deeds)); } catch (e) { /* 저장 불가: 마을 위쪽에 이미 알린다 */ }
  }
  // 마을에서 한 일로 새로 이룬 것
  function check(c) {
    const got = Lab.award(c, null);
    if (got.length) YD.sound.play('deed');
    if (got.length) YD.ui.toast(got.length > 1 ? `업적 ${got.length}개를 이뤘다: ${got.map((k) => Lab.DEEDS[k].name).join(', ')}` : `업적 「${Lab.DEEDS[got[0]].name}」! ${Lab.giftText(Lab.DEEDS[got[0]])}`);
    sync(c);
  }

  // ---------- 쉬는 법 ----------
  const mood = (c, h, id) => { const t = Lab.taste(c, h, id); return t.like ? ` <u title="${Lab.QUIRKS[t.like].name}">좋아함 +25%</u>` : ''; };
  const ease = (c, h, id, deal, label, n) => deal(id, h.uid, `${label}<i>스트레스 −${n}${mood(c, h, id)}<br>${Lab.EASE[id].risk}</i>`, h);
  const inn = (c, h, deal, rest) => (Lab.on(c, 'w_ease') ? ease(c, h, 'rest', deal, '푹 자기', Math.round(rest * Lab.fond(c, h, 'rest'))) + ease(c, h, 'w_bath', deal, '뜨거운 목욕', Math.round(Lab.EASE.w_bath.amount(c) * Lab.fond(c, h, 'w_bath'))) : deal('rest', h.uid, `재우기<i>스트레스 −${rest}</i>`, h));
  const tavern = (c, h, deal) => (Lab.on(c, 'w_ease') ? deal('drink', h.uid, `${h.name} 한잔<i>스트레스 −28~45${mood(c, h, 'drink')} · ${Lab.EASE.drink.risk}</i>`, h) + deal('w_song', h.uid, `${h.name} 노래판<i>스트레스 −${Math.round(40 * Lab.fond(c, h, 'w_song'))}${mood(c, h, 'w_song')} · ${Lab.EASE.w_song.risk}</i>`, h) : deal('drink', h.uid, `${h.name}에게 한 잔<i>스트레스 −10~45</i>`, h));
  // 부두 아래쪽 한 줄: 산책, 묘비록
  function pier(c, h, deal) {
    const walk = Lab.on(c, 'w_ease') && h ? deal('w_walk', h.uid, `${h.name} 물가 산책<i>스트레스 −${Math.round(20 * Lab.fond(c, h, 'w_walk'))}${mood(c, h, 'w_walk')}</i>`, h) : '';
    const book = Lab.on(c, 'w_tomb') && c.w_tombs.length ? `<button type="button" data-t="tombs">묘비록<small>${c.w_tombs.length}명</small></button>` : '';
    return walk || book ? `<div class="pier">${walk}${book}</div>` : '';
  }
  const offTag = (c, h) => { const w = Lab.away(c, h); return w ? `<b class="offtag" title="${esc(Lab.awayText(c, h))}">${Lab.OFF[w]}</b>` : ''; };

  // ---------- 새 구역 ----------
  const SPOT = [[92, 326, 116], [1100, 354, 116]]; // 지도의 빈터
  const SIGN = YD.phone.phone ? 17 : 15.5;
  const lotsOpen = (c) => Lab.on(c, 'w_lots') && (c.w_lots.length > 0 || Lab.levels(c) >= Lab.LOT_NEED);
  function lots(c, at) {
    if (!lotsOpen(c)) return '';
    return SPOT.map(([x, y, s], i) => {
      const id = c.w_lots[i], name = id ? Lab.LOTS[id].name : '빈터', w = name.length * SIGN + 20;
      return `<g class="bld lot ${at === 'w_lots' ? 'on' : ''}" data-t="open" data-v="w_lots" tabindex="0" role="button" aria-label="${name}" transform="translate(${x} ${y})">
        ${id ? `<image href="assets/scene/town_${id}.webp" x="${-s / 2}" y="${10 - s * 0.965}" width="${s}" height="${s}"/>` : '<path d="M-34 -8v-34M0 -4v-40M34 -8v-34M-44 -32h88M-44 -18h88" fill="none" stroke="#15110e" stroke-width="7"/>'}
        <rect class="sign" x="${-w / 2}" y="10" width="${w}" height="${SIGN * 1.55}" rx="3"/><text y="${10 + SIGN * 1.16}" style="font-size:${SIGN * 1.06}px">${name}</text></g>`;
    }).join('');
  }
  const ROOM = { name: '빈터', desc: '마을 끝에 있는 빈터 두 곳이다. 한번 지으면 이 이야기가 끝날 때까지 못 바꾼다.' };
  const price = (c, id) => { const n = Lab.LOTS[id].cost; return `<span class="price">${YD.art.icon('silver')}${n[0]}${Object.keys(Lab.MATS).map((k, i) => (n[i + 1] ? `<span class="${c.mats[k] < n[i + 1] ? 'short' : ''}">${YD.art.icon(k)}${n[i + 1]}</span>` : '')).join('')}</span>`; };
  function lotCard(c, id, why) {
    const l = Lab.LOTS[id], own = c.w_lots.includes(id);
    return `<div class="lotcard ${own ? 'own' : ''}"><img src="assets/scene/town_${id}.webp" alt=""><h3>${l.name}</h3><p>${l.desc}</p>${own ? '<em>지었다</em>' : `<button type="button" data-t="buy" data-a="w_lot" data-v="${id}" aria-disabled="${!!why}" title="${why}">짓기${price(c, id)}</button>`}</div>`;
  }
  const lotRoom = (c) => `<div class="lotrow">${Object.keys(Lab.LOTS).map((id) => lotCard(c, id, YD.town.blocked(c, 'w_lot', id))).join('')}</div>`;
  // 증축 창 아래쪽의 한 줄
  const lotNote = (c) => (!Lab.on(c, 'w_lots') ? '' : `<p class="lotnote">${lotsOpen(c) ? `빈터 ${Lab.LOT_MAX - c.w_lots.length}곳 남음. 지도 양 끝의 「빈터」에서 짓는다.` : `건물 단계 합 <b>${Lab.levels(c)} / ${Lab.LOT_NEED}</b>. 다 채우면 빈터 두 곳에 새 구역을 짓는다.`}</p>`);

  // ---------- 묘비록 ----------
  function showTombs(c) {
    YD.ui.modal(`<h2>묘비록 <small>${c.w_tombs.length}명</small></h2><div class="tombs">${c.w_tombs.map((g) => `<div>${YD.art.face({ key: g.key, skin: g.skin })}<span><b>${esc(g.name)} <small>${D.HEROES[g.key].role} · ${g.night}번째 밤</small></b><small>${g.place}${g.foe ? `, 「${g.foe}」` : ''} · 쓰러뜨린 적 ${g.kills} · 탐험 ${g.trips}번</small><q>${g.word}</q></span></div>`).join('') || '<p>아직 묘비가 없다.</p>'}</div><div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button></div>`, 'wide');
  }
  // ---------- 업적 ----------
  function showDeeds(c) {
    const keys = Object.keys(Lab.DEEDS), n = keys.filter((k) => Lab.hasDeed(c, k)).length;
    YD.ui.modal(`<h2>업적 <small>${n} / ${keys.length}</small></h2><p>새 이야기를 시작해도 남는다. 옷은 허수아비 마당의 「옷 색」에서 갈아입고, 짐승은 다음 이야기부터 함께한다.</p><div class="deeds">${keys.map((k) => { const d = Lab.DEEDS[k], ok = Lab.hasDeed(c, k); return `<div class="${ok ? 'got' : ''}"><b>${ok ? '◆' : '◇'} ${d.name}</b><small>${d.desc}</small><i>${Lab.giftText(d)}</i></div>`; }).join('')}</div><div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button></div>`, 'wide');
  }
  const links = (c) => (Lab.on(c, 'w_tomb') ? '<button type="button" data-t="deeds">업적</button><button type="button" data-t="tombs">묘비록</button>' : '');

  Object.assign(YD.heroesUI.ACT, {
    tombs(d, c) { showTombs(c); return true; },
    deeds(d, c) { showDeeds(c); return true; },
  });
  YD.town2UI = { SPOT, sync, check, inn, tavern, pier, offTag, lots, lotsOpen, lotRoom, lotNote, ROOM, links };
})(window);
