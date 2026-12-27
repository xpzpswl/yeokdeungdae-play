// 3번 영웅 묶음의 화면 조각. town-ui.js와 ui.js가 부른다. 규칙은 heroes2.js에 있다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, base = Object.assign({}, YD.art);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- 그림: 이름 대신 사람을 넘기면 옷 색과 탈을 알아본다 ----------
  const now = () => (document.body.dataset.mode === 'run' && YD.ui && YD.ui.run) || (YD.townUI && YD.townUI.campaign);
  const file = (key, skin, pose) => (skin ? `assets/chars/skins/${key}_${skin}_${pose}.webp` : `assets/chars/${key}_${pose}.webp`);
  const img = (cls, src) => `<img class="${cls}" src="${src}" alt="" draggable="false">`;
  const wears = (h) => (typeof h === 'object' && D.HEROES[h.key] ? Lab.skinOf(now(), h) : 0);
  const keyOf = (h) => (typeof h === 'object' ? h.key : h);
  const masked = (h) => typeof h === 'object' && h.key === 'h_mask' && h.st && h.st.mask;
  Object.assign(YD.art, {
    figure(h) {
      const key = keyOf(h), n = wears(h);
      if (!n && key !== 'h_mask') return base.figure(key);
      return ['idle', 'attack', 'hurt'].map((p) => img(p, file(key, n, p))).join('') + (key === 'h_mask' ? img('idle on', file(key, n, 'on')) + img('attack on', file(key, n, 'onattack')) : '');
    },
    portrait: (h) => (wears(h) ? img('idle', file(h.key, wears(h), 'idle')) : base.portrait(keyOf(h))),
    head: (h) => (wears(h) || masked(h) ? img('bust', file(h.key, wears(h), masked(h) ? 'onface' : 'face')) : base.head(keyOf(h))),
    face: (h) => `<span class="face">${YD.art.head(h)}</span>`,
  });

  // ---------- 버릇 ----------
  const Q = Lab.QUIRKS;
  const order = (h) => Lab.ofKind(h, 'good').concat(Lab.ofKind(h, 'bad'));
  const tip = (k, h) => `${Q[k].kind === 'good' ? '좋은' : '나쁜'} 버릇 「${Q[k].name}」: ${Q[k].desc}${h.firm === k ? ' (굳혔다)' : ''}`;
  // 좁은 명단에는 개수만, 돌보는 칸에는 이름까지
  function habits(c, h, all) {
    if (all) return order(h).map((k) => `<b class="quirk ${Q[k].kind}" title="${esc(tip(k, h))}">${h.firm === k ? '◆' : ''}${Q[k].name}</b>`).join('');
    return ['good', 'bad'].map((kind) => { const l = Lab.ofKind(h, kind); return l.length ? `<b class="quirk ${kind}" title="${esc(l.map((k) => tip(k, h)).join(' / '))}">${kind === 'good' ? '버릇 ▲' : '버릇 ▼'}${l.length}</b>` : ''; }).join('');
  }
  const habitLines = (c, h) => order(h).map((k) => `<span class="${Q[k].kind === 'good' ? 'up' : 'down'}">「${Q[k].name}」</span> ${Q[k].desc}<br>`).join('');
  const habitText = (run, u) => (u.side !== 'hero' ? '' : Lab.habits(run, u).map((k) => ` 버릇 「${(Q[k] || D.TRAITS[k]).name}」: ${(Q[k] || D.TRAITS[k]).desc}`).join(''));
  const clinic = (c, h, deal) => (order(h).length ? `<div class="habits">${order(h).map((k) => (Q[k].kind === 'good' && h.firm && h.quirks.includes(h.firm) ? `<p class="${h.firm === k ? 'firm' : 'keep'}"><b class="good">${h.firm === k ? '◆ ' : ''}${Q[k].name}</b><small>${h.firm === k ? '굳힌 버릇 · ' : ''}${Q[k].desc}</small></p>`
    : deal(Q[k].kind === 'bad' ? 'purge' : 'firm', `${h.uid}:${k}`, `<b class="${Q[k].kind}">${Q[k].kind === 'bad' ? '지우기' : '굳히기'}</b> ${Q[k].name}<i>${Q[k].desc}</i>`))).join('')}</div>` : '<p class="note">아직 아무 버릇이 없다.</p>');

  // ---------- 손이 먼저 나가는 버릇: 지도의 느낌표와 사건 창의 한 줄 ----------
  const names = (l) => [...new Set(l.map((i) => `${i.h.name}(${Q[i.k].name})`))].join(', ');
  function mark(run, spot, x, y) { // title 속성은 휴대폰에서 눌렀을 때 ui.js가 읽어 준다
    if (!spot.known || spot.done || spot.kind !== 'event') return '';
    const l = Lab.tempted(run, spot.id);
    return l.length ? `<g class="itchspot" title="${esc(`손이 먼저 나갈 수 있다: ${names(l)}`)}"><title>${esc(`손이 먼저 나갈 수 있다: ${names(l)}`)}</title><circle cx="${x}" cy="${y}" r="8"/><text x="${x}" y="${y + 5}">!</text></g>` : '';
  }
  function warn(run) {
    const l = Lab.tempted(run, run.event.id).filter((i) => i.itch === 'silver');
    return l.length ? `<p class="itch">${esc(names(l))}: 은화가 생기면 ${Lab.ITCH}%로 절반을 빼돌린다.</p>` : '';
  }

  // ---------- 장신구 ----------
  const T = Lab.TRINKETS;
  const grade = (x, k) => (Lab.on(x, 'twin') ? ` <em class="grade g${T[k].rare || 0}">${Lab.GRADES[T[k].rare || 0]}${T[k].only ? ` · ${D.HEROES[T[k].only].role}` : ''}</em>` : '');
  const pairNote = (k) => (T[k].set ? ` · 짝 「${Lab.SETS[T[k].set].name}」` : '');
  function trinkets(c, h) {
    const slot = (n) => {
      const k = n === 1 ? h.trinket : h.trinket2;
      return k ? `<button type="button" class="sel" data-t="wear" data-v="" data-a="${n}" title="${T[k].name}: ${T[k].desc}. 누르면 뺀다">${YD.art.icon(k)}<span>${T[k].name}${grade(c, k)}<small>${T[k].desc}</small></span></button>` : '<p class="hole">빈 칸</p>';
    };
    const p = Lab.pairOf(c, h), can = (k) => !Lab.wearable(c, h, k);
    const bag = c.trinkets.slice().sort((a, b) => can(b) - can(a) || (T[b].rare || 0) - (T[a].rare || 0));
    return `<div class="trinkets worn">${slot(1)}${slot(2)}${p ? `<p class="pairs">짝이 맞았다. ${p.name}: ${p.desc}</p>` : ''}</div><div class="trinkets held">${bag.map((k) => `<button type="button" data-t="wear" data-v="${k}" aria-disabled="${!can(k)}" title="${T[k].name}: ${T[k].desc}">${YD.art.icon(k)}<span>${T[k].name}${grade(c, k)}<small>${T[k].desc}${pairNote(k)}</small></span></button>`).join('') || '<p>가진 장신구가 없다. 강적과 목표의 적이 떨어뜨린다.</p>'}</div>`;
  }
  function wear(c, h, d) {
    if (!d.v) return Lab.wear(c, h.uid, '', +d.a);
    const why = Lab.wearable(c, h, d.v) || (h.trinket && h.trinket2 ? '두 칸이 다 찼다. 먼저 하나를 눌러서 뺀다' : '');
    if (why) YD.ui.toast(why); else Lab.wear(c, h.uid, d.v, h.trinket ? 2 : 1);
  }

  // ---------- 레벨 ----------
  const level = (x, h, word) => (!Lab.on(x, 'level') ? '' : word ? ` ${Lab.levelOf(h)}레벨` : `<em class="lv" title="${Lab.levelOf(h)}레벨: 명중 +${Lab.levelOf(h) * Lab.GROW.acc}, 회피 +${Lab.levelOf(h) * Lab.GROW.dodge}, 저항 +${Lab.levelOf(h) * Lab.GROW.res}">${Lab.levelOf(h)}</em>`);

  // ---------- 허수아비 마당: 야영 기술과 옷 ----------
  const yard = (c, h) => `<div class="more">${Lab.on(c, 'campset') ? `<button type="button" data-t="camps">야영 기술<small>${Lab.campsOf(h).length} / ${Lab.CAMP_CARRY}</small></button>` : ''}${Lab.on(c, 'newbie') ? '<button type="button" data-t="dress">옷 색</button>' : ''}</div>`;
  function showCamps(c, h) {
    const mine = Lab.campsOf(h);
    YD.ui.modal(`<h2>${h.name}의 야영 기술 <small>${mine.length} / ${Lab.CAMP_CARRY}</small></h2><p>쉼터에서 할 수 있는 일 가운데 둘을 골라 간다. 하나에 여유 1을 쓴다.</p><div class="choices three">${Lab.CAMPS[h.key].map((j) => `<button type="button" class="${mine.includes(j.id) ? 'sel' : ''}" data-t="camp" data-v="${j.id}" aria-pressed="${mine.includes(j.id)}"><b>${j.label}</b><small>${j.hint}</small><i>${mine.includes(j.id) ? '들고 간다' : '두고 간다'}</i></button>`).join('')}</div><div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button></div>`, 'wide');
  }
  function showDress(c, h) {
    const cur = Lab.skinOf(c, h);
    YD.ui.modal(`<h2>${h.name}의 옷 색</h2><div class="choices three dress">${Lab.SKINS[h.key].map((n, i) => Lab.lockedSkin(c, h.key, i) ? `<div class="lockskin"><b>${n}</b><small>업적 「${Lab.DEEDS[Lab.lockOf(c, h.key, i)].name}」<br>${Lab.DEEDS[Lab.lockOf(c, h.key, i)].desc}</small></div>` : `<button type="button" class="${cur === i ? 'sel' : ''}" data-t="skin" data-v="${i}" aria-pressed="${cur === i}">${img('idle', file(h.key, i, 'idle'))}<b>${n}</b></button>`).join('')}</div><div class="row"><button type="button" class="main" data-t="taleEnd">닫기</button></div>`, 'wide');
  }
  const ACT = {
    camps(d, c, h) { showCamps(c, h); return true; },
    camp(d, c, h) { const why = Lab.toggleCamp(c, h.uid, d.v); if (why) YD.ui.toast(why); showCamps(c, h); },
    dress(d, c, h) { showDress(c, h); return true; },
    skin(d, c, h) { Lab.dress(c, h.uid, +d.v); showDress(c, h); },
  };
  YD.heroesUI = { habits, habitLines, habitText, clinic, mark, warn, grade, trinkets, wear, level, yard, ACT };
})(window);
