// 용병단 본부: 방에 모인 사람과 물건을 눌러 고른다. 화면: room 방, man 용병 하나, send 파견, grow 넓히기. 공동 유산·깃발·기록의 벽은 inner-ui.js의 창. 규칙은 guild.js (모양은 style-hall.css)
(function (root) {
  const YD = root.YD, G = YD.gear, K = YD.camp, U = YD.guild, { josa } = YD.util;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { view: 'room', job: null, by: null };
  const reset = () => Object.assign(S, { view: 'room', job: null, by: null });
  // 누르면 하는 말. 둘째 것은 그 사람이 단장일 때
  const SAY = {
    knight: ['다들 무사해서 다행이군… 오늘은 푹 쉬어 두자.'], rogue: ['단장~ 나 심심해. 다음엔 언제 내려가?', '아~ 심심해. 우리 다음엔 언제 내려가?'],
    archer: ['여긴 조용해서 좋네… 너무 조용하면 그것도 좀 무섭지만.'], priest: ['다친 데는 없으세요? 참지 말고 꼭 말씀해 주세요.'],
    gate: ['문은 내가 보고 있으니까, 다들 편히 쉬어.'], brawler: ['몸이 근질근질한데… 누구 한판 할 사람 없어?'], hook: ['여긴 바닥이 안 흔들리니까 영 잠이 안 오네.'],
    lamp: ['등은 제가 봐 둘게요. 먼저 주무셔도 돼요.'], sew: ['옷 뜯어진 사람 있으면 이리 줘 봐요. 금방 꿰매 줄게요.'], tuner: ['저 난로 소리, 박자가 은근히 좋지 않아?'],
    musa: ['이 자리, 바람이 잘 드네. …여기 있어도 돼?'],
    h_mask: ['오늘은 어떤 얼굴이 좋을까? …골라 볼래?'], h_hound: ['이 녀석, 벌써 난로 앞자리를 차지했다니까.'],
  };
  const ICO = { cart: 'cart', field: 'dig', beacon: 'beacon', care: 'bandage', light: 'oil', song: 'hymn' };

  // ---------- 방 ----------
  // 물건 단추. box: 누르는 자리, at: 이름표 가운데 (모두 방 그림의 %)
  const spot = (id, box, at, text, extra) => `<button type="button" class="hl-spot" data-hall="${id}" style="--x:${box[0]};--y:${box[1]};--sw:${box[2]};--sh:${box[3]};--lx:${((at[0] - box[0]) / box[2]) * 100}%;--ly:${((at[1] - box[1]) / box[3]) * 100}%"><span>${text}${extra || ''}</span></button>`;
  function hall(c) {
    const cap = U.cap(c), here = c.roster.filter((h) => !h.away), out = c.roster.length - here.length;
    const more = U.slots(c) - out, can = more > 0 && here.length > YD.data.TOWN.partySize, L = YD.legacy, up = L.all(c).length < L.seats(c) && L.ready(c, K).length, n = `<span>용병 ${c.roster.length} / ${U.seats(c)}</span>`;
    const folk = here.map((h) => `<button type="button" class="hl-p ${h === cap ? 'cap' : ''}" data-t="meet" data-v="${h.uid}" aria-label="${esc(h.name)}, ${h.role}">${U.marked(h) ? '<i class="hl-q">!</i>' : ''}<span class="hl-n">${h === cap ? '<b>★</b> ' : ''}${esc(h.name)}</span></button>`).join('');
    return `<div class="hl-flag">${YD.guildUI.banner(c.flag)}</div>${spot('heir', [8, 9, 21, 40], [18.4, 29.5], '공동 유산', up ? '<i>!</i>' : '')}${spot('flag', [44, 3, 12, 28], [50, 28.4], '명성과 깃발')}${spot('send', [35, 32, 32, 20], [51, 40.6], '파견', can ? `<i>${more}</i>` : out ? `<small>${out}명 나감</small>` : '')}${spot('past', [71, 9, 20, 36], [81.6, 36.6], '기록의 벽')}
      <canvas class="rf-all"></canvas><div class="hl-folk">${folk}</div>${U.nextHall(c) ? `<button type="button" class="rm-do" data-hall="grow">${n}<b>본부 넓히기</b></button>` : `<div class="rm-do">${n}</div>`}`;
  }

  // ---------- 용병 하나 ----------
  function man(c, h, X) {
    const cap = U.cap(c) === h, lead = U.leadOf(h), n = U.shade(h), say = SAY[h.key] || [''], w = ['w', 'a', 'c'];
    const gear = w.map((s) => { const it = h.gear[s]; return it ? `<button type="button" class="${G.RARE[it.r].cls}" data-gear="${it.id}" data-tab="past"><span class="fg-i">${YD.art.icon(G.iconOf(it))}</span><b>${esc(it.nick ? `「${it.nick}」` : G.nameOf(it))}</b></button>` : `<div class="none"><span class="fg-i">${YD.forgeUI.bare(h, s)}</span><b>${s === 'c' ? '빈 칸' : `낡은 ${G.SLOT[s]}`}</b></div>`; }).join('');
    return `<div class="hl-big"><span class="fg-sh"></span>${YD.forgeUI.stand(h)}</div><p class="hl-say">${(cap && say[1]) || say[0]}</p>
      <div class="hl-in"><h3>${esc(h.name)} <small>${cap ? `${U.nth(c)}대 단장 · ` : ''}${h.role} · 살아 돌아온 탐험 ${h.trips}번</small></h3><p class="hl-sd ${U.marked(h) ? 'deep' : ''}"><b>죽음의 그림자</b> ${YD.guildUI.pips(h)}${n ? `<small>${U.shadeText(h)}</small>` : ''}</p>
      <div class="hl-g">${gear}<div class="hl-tr">${X.passive(h)}${YD.gearUI.mood(h)}${h.taught ? `<p class="gu-pupil">${esc(h.taught.by)}의 제자 · ${U.LESSON[h.taught.line].text}</p>` : ''}${cap ? `<p class="g-pass"><b>${lead.name}</b> ${lead.text}</p>` : ''}</div></div></div>
      <div class="fg-foot"><button type="button" class="${U.marked(h) ? '' : 'main'}" data-t="dress" data-v="${h.uid}">장비 바꾸기</button>${cap ? '' : `<button type="button" data-t="lead">단장으로 세우기<small>${lead.text.replace('함께 간 모두 ', '모두 ')}</small></button>`}${U.marked(h) ? '<button type="button" class="main" data-t="grad">졸업시키기</button>' : c.roster.length > 1 ? `<button type="button" data-t="dismiss">${X.once('dismiss', '내보내기')}</button>` : ''}<button type="button" class="end" data-hall="room">닫기</button></div>`;
  }

  // ---------- 파견 ----------
  function send(c) {
    const out = (id) => c.roster.find((o) => o.away === id), free = c.errands.filter((id) => !out(id));
    if (!free.includes(S.job)) S.job = free[0] || null;
    const h = S.by && K.hero(c, S.by), who = h && !h.away ? h : null; if (!who) S.by = null;
    const why = !S.job ? '맡길 일이 없다' : c.roster.length - c.roster.filter((o) => o.away).length <= YD.data.TOWN.partySize ? '탐험할 네 명은 남겨야 한다' : who ? U.sendWhy(c, S.job, who.uid) : c.roster.filter((o) => o.away).length >= U.slots(c) ? `한 번에 ${U.slots(c)}명까지 보낸다` : '';
    const card = (id) => {
      const e = U.ERRAND[id], by = out(id), p = who && U.odds(who, id), gain = U.reward(id).split(', ');
      const in1 = `${YD.art.icon(ICO[id])}<strong>${e.name}</strong><em>${gain.join(' · ')}</em>`;
      return by ? `<div class="hl-job busy">${in1}<div class="hl-by"><span class="mini">${YD.art.head(by)}</span><span>${esc(by.name)}<br><b class="${U.odds(by, id) > 50 ? 'up' : 'down'}">성공 ${U.odds(by, id)}%</b></span><button type="button" data-hall="recall" data-v="${by.uid}">부르기</button></div></div>`
        : `<button type="button" class="hl-job ${S.job === id ? 'on' : ''}" data-hall="job" data-v="${id}" aria-pressed="${S.job === id}">${in1}<span>${who ? `<b class="${p > 50 ? 'up' : 'down'}">성공 ${p}%</b>` : `<small>${e.lines.map((k) => G.LINES[k].name).join(', ')} 계열이 잘한다</small>`}</span></button>`;
    };
    const ok = who && S.job && !why;
    return `<h3 class="hl-h">누구를 어디로 보낼까? <small>다음 탐험이 끝나면 돌아온다</small></h3><div class="hl-jobs">${c.errands.map(card).join('')}</div>
      <div class="fg-faces hl-faces">${c.roster.map((x) => `<button type="button" class="fg-face ${x === who ? 'on' : ''} ${x.away ? 'off' : ''}" ${x.away ? 'disabled' : ''} data-hall="by" data-v="${x.uid}" aria-label="${esc(x.name)}, ${x.role}" aria-pressed="${x === who}">${YD.art.head(x)}</button>`).join('')}</div>
      <div class="hl-go"><p class="${why ? 'down' : ''}">${why || (who ? `${josa(esc(who.name), '을', '를')} 보낸다` : '보낼 사람을 고르자')}</p><button type="button" data-hall="room">취소</button><button type="button" class="main" data-hall="send" aria-disabled="${!ok}">보내기</button></div>`;
  }
  function grow(c, X) {
    const n = U.nextHall(c);
    if (!n) { S.view = 'room'; return hall(c); }
    return `${hall(c)}<div class="hl-ask"><div><b>본부를 넓힌다</b><p>용병 ${n.seats}명까지 함께할 수 있다. 파견과 공동 유산 자리도 하나씩 늘어난다.</p><p><span class="${c.silver < n.silver ? 'down' : ''}">은화 ${c.silver}/${n.silver}</span>${X.need(n.mat)}</p></div><button type="button" data-hall="room">취소</button><button type="button" class="main" data-t="hall">진행</button></div>`;
  }
  function show(c, h, X) {
    if (S.view === 'man' && !h) S.view = 'room';
    const v = S.view, body = v === 'man' ? man(c, h, X) : v === 'send' ? send(c) : v === 'grow' ? grow(c, X) : hall(c);
    return `<div class="fg hl v-${v}">${body}</div>`;
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-hall]'), c = YD.townUI.campaign;
    if (!t || !c) return;
    const { hall: act, v } = t.dataset;
    if (act === 'send' && S.view === 'send') {
      if (t.getAttribute('aria-disabled') === 'true') return YD.ui.toast(t.parentNode.querySelector('p').textContent);
      const r = U.send(c, S.job, S.by); YD.ui.toast(r.text); YD.sound.play(r.ok ? 'buy/hire' : 'click'); S.by = null; return YD.townUI.touch();
    }
    YD.sound.play('click'); if (act === 'heir' || act === 'flag' || act === 'past') return YD.innerUI.open(act);
    if (act === 'recall') U.recall(c, v); else if (act === 'job') S.job = v; else if (act === 'by') S.by = S.by === v ? null : v; else S.view = act;
    YD.townUI.touch();
  });
  YD.hallUI = { S, show, reset, SAY };
})(window);
