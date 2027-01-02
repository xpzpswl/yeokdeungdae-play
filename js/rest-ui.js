// 모닥불에 둘러앉는 장면과 전투 승리 뒤 보상을 고르는 장면. 규칙은 lab3.js·run.js, 창은 ui.js가 연다
(function (root) {
  const YD = root.YD, D = YD.data, A = 'assets/';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TALK = /^([^:"]+): "([\s\S]*)"$/; // 로제트: "…" → 알림이 아니라 사람의 말
  const note = (n) => { const m = String(n).match(TALK); return m ? `<li class="talk"><b>${m[1]}</b>${m[2]}</li>` : `<li>${n}</li>`; };

  // ---------- 모닥불 ----------
  // 앉아 쉬는 그림이 있는 직업. 없으면 무릎 꿇은 그림, 그것도 없으면 서 있는 그림
  const REST = ['knight', 'rogue', 'archer', 'priest', 'gate', 'brawler', 'hook', 'lamp', 'sew', 'tuner', 'h_mask', 'h_hound', 'musa'].filter((k) => D.HEROES[k]), KNEEL = { knight: 'rig/knight_kneel', rogue: 'chars/rogue_kneel', archer: 'chars/archer_kneel', priest: 'chars/priest_kneel' };
  const pic = (k) => (REST.includes(k) ? `rest/${k}` : KNEEL[k] || `chars/${k}_idle`);
  // 네 자리: 앞자리일수록 오른쪽. 가로는 가운데에서, 세로는 화면 가운데에서 잰 발밑, 키, 왼쪽을 보는가
  const SEAT = [[69, 20, 42.5, 1], [36, -3, 35, 1], [-36, -3, 35, 0], [-69, 20, 42.5, 0]]; // 배경 그림(camp.jpg)의 담요 자리에 맞췄다
  // 느낌표를 누르면 하는 말. 일마다 다른 말이 없으면 직업의 말을 쓴다
  const SAY = {
    musa: '칼 좀 닦고 있을게. 시끄러우면 말해 줘.', h_c_tea: '차 마실래? 고향에서 가져온 건데… 이제 조금밖에 안 남았네.', h_c_east: '동쪽 바다 얘기, 들어 볼래? 별건 없지만… 조용하긴 해.',
    knight: '다들 표정이 어둡군… 옛날 얘기라도 하나 해 줄까?', h_c_polish: '갑옷이 엉망이야. 지금 닦아 둬야 할 것 같군…', h_c_vow: '잊을 뻔했군… 서약이라도 한번 외워 보겠다.',
    rogue: '신발에 천 좀 감아 봐. 발소리가 너무 크다구~', h_c_search: '이런 잿더미엔 꼭 뭐가 있더라? 잠깐만 있어 봐~', h_c_exit: '혹시 모르니까 도망칠 길은 봐 둬야지, 안 그래?',
    archer: '저 앞이 조용한 게 더 이상해… 내가 살짝 보고 올까?', h_c_fletch: '깃이 다 상했네… 지금 갈아 두는 게 나을 것 같아.', h_c_stars: '여긴 별이 안 보이네… 그래도 얘기는 해 줄 수 있어.',
    priest: '많이 지치신 것 같아요… 저한테 털어놓으실래요?', h_c_night: '다 같이 조용히 노래라도 불러 볼까요?', h_c_brow: '잠깐 이마 좀 짚어 볼게요. 열이 있는 것 같아요.',
    gate: '먼저들 자. 문 앞은 내가 지키고 있을게.', brawler: '어깨가 돌덩이네! 이리 와 봐, 내가 풀어 줄게.', hook: '노래 하나 할까? 배에서 배운 건데, 가사는 좀 그래.', lamp: '심지가 다 탔네요. 조금만 다듬으면 더 밝아질 거예요.',
    sew: '아까 꿰맨 데가 벌어진 것 같은데… 어디 좀 봐요.', tuner: '다들 발이 안 맞던데? 박자만 맞춰도 훨씬 나을 거야.', h_mask: '이 표정이 별로면… 다른 얼굴로 바꿔 볼까?', h_hound: '이 녀석, 사람 기분은 귀신같이 안다니까.',
  };
  const ACTS = ['bandage', 'mem_human', 'wick']; // 모두가 함께 하는 일의 그림
  let pick = null, last = null, told = 0;
  const dots = (n, max) => `<span class="cf-dots" aria-label="${n}">${'<i></i>'.repeat(n)}${'<i class="o"></i>'.repeat(Math.max(0, max - n))}</span>`;
  const jobsOf = (ev, h) => ev.choices.map((c, i) => ({ c, i })).filter((o) => o.c.role === h.key);
  // 새로 생긴 알림을 사람 옆에 띄울 것과 아래에 적을 것으로 나눈다
  function sort(run, notes) {
    const by = {}, rest = [], talk = {}, put = (h, t) => (by[h.uid] = by[h.uid] || []).push(t);
    notes.forEach((n) => {
      const t = String(n), m = t.match(TALK), h = run.party.find((x) => (m ? m[1] === x.name : t.startsWith(x.name + ' ')));
      if (m && h) talk[h.uid] = m[2]; else if (h) put(h, t.slice(h.name.length + 1)); else if (/^전원 (체력|스트레스)/.test(t)) run.party.forEach((x) => put(x, t.slice(3).replace(/ \(.*\)$/, ''))); else rest.push(t);
    });
    return { by, rest, talk };
  }
  const tint = (t) => (/스트레스/.test(t) ? 'st' : /체력/.test(t) ? 'hp' : '');
  function camp(run, ev) {
    if (last !== run.event) { last = run.event; pick = null; told = 0; }
    const r = run.event.result, t = ev.camp, all = r ? r.notes : t.notes, got = sort(run, r ? all : all.slice(told)), me = run.party.find((h) => h.uid === pick); told = all.length;
    const blocked = (c) => YD.run.choiceBlocked(run, c), ask = r || pick === null ? null : me ? jobsOf(ev, me) : ev.choices.map((c, i) => ({ c, i })).filter((o) => 'c' + o.i === pick), first = ask && (ask.find((o) => !blocked(o.c)) || ask[0]);
    const word = !r && me && first ? SAY[first.c.id] || SAY[me.key] : '';
    const folk = run.party.map((h, i) => {
      const [x, y, tall, left] = SEAT[i] || SEAT[3], mine = r ? [] : jobsOf(ev, h), can = mine.some((o) => !blocked(o.c)), say = got.talk[h.uid] || (me === h ? word : ''), up = got.by[h.uid] || [];
      return `<div class="cf-p s${i} ${left ? 'l' : ''} ${me === h ? 'on' : ''}" style="--x:${x};--y:${y};--t:${REST.includes(h.key) ? tall : i % 3 ? tall : tall + 6}"><i class="cf-sh"></i><img src="${A}${pic(h.key)}.webp" alt="" draggable="false">${mine.length ? `<button type="button" class="cf-hit" data-rest="${h.uid}" aria-label="${esc(h.name)}에게 말을 건다"></button>` : ''}${can && !ask ? '<b class="cf-q" aria-hidden="true">!</b>' : ''}
        <span class="cf-n"><b>${esc(h.name)}</b><u class="hp" style="--v:${Math.round((h.hp / h.maxHp) * 100)}%"><i></i></u><u class="st" style="--v:${Math.min(100, Math.round(h.stress))}%"><i></i></u></span>${up.length ? `<span class="cf-up ${r ? 'stay' : ''}">${up.map((n) => `<b class="${tint(n)}">${n}</b>`).join('')}</span>` : ''}${say ? `<p class="cf-say">${r ? `<small>${esc(h.name)}</small>` : ''}${say}</p>` : ''}</div>`;
    }).join('');
    const end = ev.choices.findIndex((c) => c.id === 'end'), group = ev.choices.map((c, i) => ({ c, i })).filter((o) => !o.c.role && o.c.id !== 'end');
    const line = ({ c, i }) => { const no = blocked(c), cost = c.cost || 0; return `<div class="cf-row"><p><b>${c.label}</b>${cost ? dots(cost, cost) : ''}<small>${c.hint.replace(/^여유 \d+ · /, '')}</small></p><button type="button" class="main" data-choice="${i}" ${no ? 'disabled' : ''}>${no || '진행'}</button></div>`; };
    const foot = r ? `<div class="cf-end">${got.rest.length ? `<p class="cf-chips">${got.rest.map((n) => `<span>${n}</span>`).join('')}</p>` : ''}<p class="cf-tale ${run.raid === 'near' ? 'bad' : ''}">${r.text}</p></div>`
      : ask ? `<div class="cf-ask"><div class="cf-rows">${ask.map(line).join('')}</div><button type="button" class="cf-no" data-rest="">취소</button></div>`
        : `<div class="cf-acts">${group.map(({ c, i }, n) => `<button type="button" data-rest="c${i}" class="${blocked(c) ? 'off' : ''}"><i>${YD.art.icon(ACTS[n] || 'campfire')}</i>${c.label}</button>`).join('')}</div>`;
    const html = `<div class="cf ${ask ? 'asking' : ''} ${r ? 'over' : ''}"><div class="cf-bg"></div><div class="cf-glow"></div>${folk}${got.rest.length && !r ? `<p class="cf-chips fly">${got.rest.map((n) => `<span>${n}</span>`).join('')}</p>` : ''}
      <header><h2>모닥불</h2>${r ? '' : `<span>남은 여유 ${dots(t.left, 3)}</span>`}${r ? '<button type="button" class="main" data-do="continue">일어나기</button>' : `<button type="button" class="${t.left ? '' : 'main'}" data-rest="c${end}">일어나기</button>`}</header>${foot}</div>`;
    YD.ui.modal(html, 'full');
  }

  // ---------- 전투 승리: 얻은 것을 그 자리에서 고른다 ----------
  let card = null, tell = null, lastWin = null;
  const chipHtml = (l) => `<div class="sp-got"><div class="sp-chips">${l.map((c, i) => (c.long ? `<button type="button" class="${c.cls || ''} ${tell === i ? 'on' : ''}" data-tell="${i}" aria-expanded="${tell === i}">${c.pic || ''}${c.t}</button>` : `<span class="${c.cls || ''}">${c.pic || ''}${c.t}</span>`)).join('')}</div>${tell !== null && l[tell] ? `<p class="sp-tell">${l[tell].long}</p>` : ''}</div>`;
  function head(run, chips) {
    if (lastWin !== run.reward) { lastWin = run.reward; card = null; tell = null; step = 0; }
    const m = YD.fight.memo || {};
    return `<div class="sp-hd ${m.sad ? 'sad' : ''}"><img class="pl" src="${A}fx/cut_plate.webp" alt="">${m.sad ? '<b>싸움이 끝났다</b>' : `<img class="let" src="${A}fx/cut_win.webp" alt="전투 승리">`}</div>${chipHtml((m.best ? [m.best] : []).concat(chips))}`;
  }
  let step = 0;
  function prizes(run, chips) {
    if (step !== 1) { step = 1; tell = null; }
    const top = head(run, chips), r = run.reward; if (card !== null && !r.options[card]) card = null;
    YD.ui.modal(`<div class="sp">${top}<h3>${r.picks > 1 ? `${r.picks}개를 골라 주세요` : '하나를 골라 주세요'}</h3><div class="sp-cards">${r.options.map((o, i) => {
      const d = o.kind === 'relic' ? D.RELICS[o.id] : D.ITEMS[o.id];
      return `<button type="button" class="sp-card ${card === i ? 'on' : ''} ${o.kind}" style="--i:${i}" data-card="${i}" aria-pressed="${card === i}"><i>${o.kind === 'relic' ? '유물' : `소모품 · 지금 ${run.items[o.id] || 0}개`}</i>${YD.art.icon(o.id)}<b>${d.name}${o.n ? ` ×${o.n}` : ''}</b><small>${d.desc}</small></button>`;
    }).join('')}</div><div class="sp-ok"><button type="button" data-reward="silver">대신 은화 ${D.RULES.passSilver}</button><button type="button" class="main" ${card === null ? 'disabled' : `data-reward="${card}"`}>이걸로 하기</button></div></div>`, `full spoils ${YD.fight.on ? '' : 'alone'}`);
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-rest],[data-card],[data-tell]'), run = YD.ui.run; if (!t || !run) return; const d = t.dataset, still = (s) => { const x = document.querySelector(s); if (x) x.focus({ preventScroll: true }); };
    YD.sound.play('click');
    if (d.rest !== undefined) { const was = pick; pick = d.rest === '' ? null : d.rest; YD.ui.showEvent(); if (pick === null && was) still(`[data-rest="${was}"]`); }
    else if (d.card !== undefined) { card = +d.card; document.querySelector('.sp').classList.add('calm'); again(); still(`[data-card="${card}"]`); }
    else { tell = tell === +d.tell ? null : +d.tell; again(); still(`[data-tell="${d.tell}"]`); }
  });
  function again() { const gear = !!document.querySelector('.spoils .gr'); YD.ui.toReward(gear); const s = document.querySelector('.spoils'); if (s) s.classList.add('calm'); }
  YD.restUI = { camp, prizes, head, note, done() { pick = null; } };
})(window);
