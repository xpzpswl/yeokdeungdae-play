// 던전에서 물건을 살필 때의 창: 그 던전 안에 물건과 일행이 서 있고, 고를 것은 그림 카드로 보인다. 규칙은 run.js
(function (root) {
  const YD = root.YD, D = YD.data, E = YD.explore, Lab = YD.lab;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ic = (id) => YD.art.icon(id);
  const HOVER = !!(root.matchMedia && root.matchMedia('(hover: hover)').matches); // 폰에서는 title이 알림으로 떠서 도구 단추에 달지 않는다
  // 사건마다 따로 그린 물건(assets/ev). 없으면 scene/prop_*.webp
  const PIC = {
    confess: 'booth', coat: 'wetcoat', cistern: 'cistern', ledger: 'roster', breath: 'breath', locker: 'toolsack', shelf: 'books', lens: 'lens',
    salt2: 'winch', salt3: 'ox', salt4: 'tipcart', garden1: 'pear', garden2: 'smile', garden3: 'sewvine', garden4: 'season', chapel1: 'cushion', chapel2: 'belltie', chapel3: 'kneeler', chapel4: 'seven',
    ship1: 'safe', ship2: 'oars', ship3: 'mast', ship4: 'bunk', any1: 'stall', any2: 'door', any3: 'cough', any4: 'pouch', any5: 'steps', any6: 'dolls', any7: 'beast', any8: 'morning',
    trap1: 'hammer', trap2: 'salteeth', trap3: 'sneeze', trap4: 'spring_plate', trap5: 'whisper', trap6: 'weep', trap7: 'mat', trap8: 'thread', lab_dealer: 'dealer', lab_curse: 'grin', lab_pet: 'stray',
  };
  const LOW = ['pouch', 'hammer', 'salteeth', 'spring_plate', 'mat', 'steps']; // 바닥에 깔린 것은 조금 작게
  // 창에 띄우는 한 줄. 없으면 사건의 글을 그대로 쓴다
  const LINE = {
    confess: '안에는 아무도 없는데 의자가 아직 따뜻하다.', cellar: '자루 몇 개가 숨이라도 쉬는 것처럼 들썩인다.', letter: '벽돌 틈마다 받지 못한 편지가 꽂혀 있다.', spring: '물방울이 천장으로 떨어진다. 바닥에서 뭔가 반짝인다.',
    valve: '하나만 반짝인다. 잡아 보니 손잡이가 따뜻하다.', coat: '젖은 작업복 네 벌이 곱게 개켜져 있다.', cistern: '물에 비친 우리만 눈을 감고 있다.', ledger: '오늘 날짜 옆에 서명란 네 칸이 비어 있다.',
    breath: '누가 깊이 잠든 것처럼 고르게 숨을 쉰다.', locker: '꼬리표에서 읽을 수 있는 말은 ‘반납’뿐이다.', shelf: '방금 우리가 한 말이 그대로 적혀 있다.', lens: '불을 아무리 갖다 대도 한 점만은 어둡다.',
    salt1: '밀린 삯을 달라는 쪽지가 놓여 있다.', salt2: '두레박이 혼자서 오르락내리락한다.', salt3: '소금으로 깎은 소인데 꼬리가 벌써 세 번 움직였다.', salt4: '안에서 쇠붙이 소리가 난다. 바퀴는 곧 빠질 것 같다.',
    garden1: '잘 익은 배일수록 심지가 길다.', garden2: '유리에 맺힌 얼굴 하나만 아직 입이 없다.', garden3: '덩굴이 찢어진 잎을 꿰매고 있다.', garden4: '겨울 화분에는 은화가 얼어붙어 있다.',
    chapel1: '앉으면 근심을 대신 들어 준다고 적혀 있다.', chapel2: '줄을 잡으니 위에서 누가 두 번 잡아당긴다.', chapel3: '빈 갑옷이 낡은 상자를 꼭 감싸 쥐고 있다.', chapel4: '촛대는 일곱인데 그림자는 여섯이다.',
    ship1: '이게 둘째 금고라면 첫째는 어디에 숨겼을까?', ship2: '물도 없는데 노 두 자루가 쉬지 않고 움직인다.', ship3: '가라앉은 지 서른 해인데 아직도 김이 난다.', ship4: '선원은 열두 명인데 침상은 열세 개다.',
    any1: '왼쪽 장갑과 오른쪽 신발만 판다.', any2: '작은 문 안에서 누가 똑똑똑 두드린다.', any3: '기침이 멎을 때마다 미안하다고 중얼거린다.', any4: '손을 대려고 하면 주머니가 조금씩 달아난다.',
    any5: '걸음을 멈추면 발소리가 하나 더 들린다.', any6: '앞장선 인형이 지도를 거꾸로 들었다.', any7: '목에 걸린 패에 ‘착한 짐승’이라고 적혀 있다.', any8: '상자에서 아침 냄새가 난다. 갓 구운 빵 냄새다.',
    trap1: '옆 틈에 작은 쇠망치가 숨어 있다.', trap2: '바닥 틈에 하얀 바늘이 줄줄이 서 있다.', trap3: '안에서 누가 코를 훌쩍인다.', trap4: '돌판 밑에서 태엽 감기는 소리가 난다.',
    trap5: '바늘마다 작은 입이 달려 저희끼리 의논한다.', trap6: '구멍 밑으로 눈물 자국처럼 녹이 흘러내렸다.', trap7: '발닦개 밑에 풀무가 숨어 있다.', trap8: '머리카락보다 가는 실이 걸려 있다.',
    lab_dealer: '다리는 언제 나오느냐고 물었더니 다음 장날이란다.', lab_curse: '열쇠까지 꽂혀 있다. 누가 봐도 함정이다.', lab_pet: '짐승 한 마리가 멈춰 서서 딴청을 피운다.',
    x_shard: '등불을 대니 조각 속 불꽃이 반대쪽으로 기운다.', x_lamp: '통로를 밝히던 등잔이다. 심지에는 거미가 산다.', x_lost: '우리를 보고도 본체만체한다.', x_block: '천장이 내려앉아 길이 막혔다.', x_secret: '벽인 줄 알았는데 문이다. 자물쇠가 이쪽에 달렸다.',
    x_meal: '배에서 차례로 꼬르륵 소리가 난다.', g_pile: '지난번 탐험이 여기서 끝났다.',
    p2_a_shallow: '껍데기 파수가 슬그머니 벽에 붙어 길을 내준다.', p2_a_salt: '광부들이 곡괭이를 내려놓고 양쪽으로 물러섰다.', p2_a_archive: '종치기가 종을 얼른 소매로 감쌌다.', p2_a_garden: '유리꽃이 벌어지다 말고 고개를 돌렸다.',
    p2_a_pump: '오가던 쇳덩이가 우리 앞에서 딱 멈췄다.', p2_a_chapel: '수도자들이 입에 손가락을 댄 채 물러섰다.', p2_a_ship: '선원들이 노를 세워 들고 양쪽에 늘어섰다.', p2_a_deep: '사냥개들이 모두 빈자리 한곳만 바라본다.', p2_hall: '길을 막고 있던 것이 옆으로 비켰다.',
  };

  // ---------- 효과 글을 그림 조각으로 ----------
  const num = (s) => parseInt(String(s).replace('−', '-'), 10);
  const chip = (icon, n, good, who, name) => ({ icon, n, good, who, name }); // name이 있으면 n은 수, 없으면 n이 낱말
  let names = null;
  const itemOf = (t) => { names = names || Object.keys(D.ITEMS).map((k) => [D.ITEMS[k].name, k]).concat([['봉인석 조각', 'x_shard'], ['불씨', 'x_ember']]); const m = names.find(([n]) => n === t); return m && m[1]; };
  // 한 토막 → 조각. 모르는 말은 글 그대로
  function one(t, ctx) {
    t = t.trim().replace(/ \([^)]*\)$/, ''); let m;
    const who = /^(전원|한 사람|맡은 이) /.exec(t); if (who) { ctx.who = who[1]; t = t.slice(who[0].length); }
    const solo = ctx.who && ctx.who !== '전원' ? '한 명' : '';
    if ((m = /^체력 ([+−]\d+%?)$/.exec(t))) return chip('s_hp', m[1], num(m[1]) > 0, solo, '체력');
    if ((m = /^최대 체력의 (\d+%) 회복$/.exec(t))) return chip('s_hp', '+' + m[1], true, solo, '체력');
    if ((m = /^스트레스 ([+−]\d+)$/.exec(t))) return chip('s_stress', m[1], num(m[1]) < 0, solo, '스트레스');
    if ((m = /^등불 ([+−]\d+)$/.exec(t))) return chip('x_lantern', m[1], num(m[1]) > 0, '', '등불');
    if ((m = /^(?:주운 )?은화 ([+−]\d+)$/.exec(t))) return chip('silver', m[1], num(m[1]) > 0, '', '은화');
    if ((m = /^(.+) ([+−]\d+)$/.exec(t)) && itemOf(m[1])) return chip(itemOf(m[1]), m[2], num(m[2]) > 0, '', m[1]);
    if (/^유물 \d+개$/.test(t) || /^유물 「/.test(t)) return chip('s_relic', '유물', true);
    if (/^저주받은 유물/.test(t)) return chip('s_relic', '저주받은 유물', false);
    if ((m = /^귀중품 (\d+)개(와 비전서 한 쪽)?$/.exec(t))) return [chip('x_collect', '+' + m[1], true, '', '귀중품')].concat(m[2] ? chip('book', '비전서', true) : []);
    if ((m = /^장신구 (\d+)개$/.exec(t))) return chip('x_ring', '+' + m[1], true, '', '장신구');
    if (/^비전서 한 쪽$/.test(t)) return chip('book', '비전서', true);
    if (/새 짐승이 따라온다$/.test(t)) return chip('pet_cat', '짐승이 따라옴', true);
    if (/함정에 걸린다$/.test(t)) return chip('jaw', '함정 발동', false);
    if (/지도를 모두 알게 된다$/.test(t)) return chip('blueprint', '지도', true);
    if ((m = /^무너질 확률 (\d+%)$/.exec(t))) return chip('x_block', m[1], false, '', '무너짐');
    if (/함께 (입구로 )?돌아간다$/.test(t)) return chip('s_one', '함께 돌아감', true);
    if (/^가는 길에 뭔가 따라붙을지도/.test(t)) return chip('x_eye', '뒤를 밟힐 수 있음', false);
    if (/장비를 모두 되찾는다$/.test(t)) return chip('x_bag', '장비 되찾기', true);
    if (t === '기억 하나') return chip('m_trace', '기억', true);
    return chip('', t, null);
  }
  // "60%: 유물 1개 · 40%: 전원 체력 −3, 등불 −8" → [{ odds, l: [조각] }]
  function rows(hint) {
    hint = String(hint || ''); if (!hint || hint === '아무 일도 없다') return [];
    if (hint.startsWith('저주받은 유물')) hint = '저주받은 유물';
    const out = [{ l: [] }]; let cur = out[0], left = 0;
    hint.split(' · ').forEach((p) => {
      const ctx = {}; let m;
      if ((m = /^(\d+)%:? (.*)$/.exec(p))) { if (cur.l.length) out.push((cur = { l: [] })); cur.odds = +m[1]; left = 100 - m[1]; p = m[2]; }
      else if (/^실패하면 /.test(p)) { out.push((cur = { l: [], odds: left })); p = p.slice(5); }
      else if (p === '반드시 성공') { cur.odds = 100; return; }
      if ((m = /^([^+−\d]+(?:, [^+−\d]+)+) ([+−]\d+)$/.exec(p))) p = m[1].split(', ').map((x) => `${x} ${m[2]}`).join(', '); // 등유, 붕대, 검은 차 +1
      p.split(', ').forEach((x) => { cur.l = cur.l.concat(one(x, ctx)); });
    });
    return out.filter((r) => r.l.length);
  }
  const draw = (c) => `<span class="ev-c ${c.good === true ? 'up' : c.good === false ? 'dn' : ''}${c.icon || c.face ? '' : ' tx'}">${c.face || ''}${c.icon ? ic(c.icon) : ''}${c.name ? `<i>${c.name}</i>` : ''}<b>${esc(c.n)}</b>${c.who ? `<small>${c.who}</small>` : ''}</span>`;
  // 카드에 적는 결과: 확률이 갈리면 좌우로 나누고, 아니면 한 줄에 하나씩
  function fx(hint) {
    const l = rows(hint), one = (r) => r.l.map((c) => draw(Object.assign({}, c, { who: '' }))).join(''), who = (r) => (r.l.some((c) => c.who) ? '<small>한 명만</small>' : '');
    if (l.length < 2) return l.map((r) => `<span class="ev-l${r.l.length > 2 ? ' two' : ''}">${r.odds === 100 ? '<em>반드시 성공</em>' : ''}${one(r)}${who(r)}</span>`).join('');
    return `<span class="ev-odds">${l.map((r) => { const g = r.l.filter((c) => c.good === true).length >= r.l.filter((c) => c.good === false).length; return `<span class="ev-h ${g ? 'up' : 'dn'}"><em>${r.odds || ''}%${who(r)}</em><span class="ev-l">${one(r)}</span></span>`; }).join('')}</span>`;
  }

  // ---------- 장면 ----------
  const src = (run, id, ev) => { const own = id === 'confess' && run.expedition === 'deep' ? 'glass' : PIC[id], p2 = /^p2_/.test(ev.prop || '') && ev.prop.slice(3); return own ? `assets/ev/${own}.webp` : p2 ? `assets/foes/${p2}.webp` : `assets/scene/prop_${ev.prop || 'sacks'}.webp`; };
  function scene(run, ev, more) {
    const id = run.event.id, c = YD.townUI && YD.townUI.campaign;
    const folk = run.party.slice(0, 4).map((h, i) => { const n = c && Lab.skinOf ? Lab.skinOf(c, h) : 0; return `<div class="ev-p p${i}"><img src="assets/ease/${h.key}${n ? '_' + n : ''}.webp" onerror="this.onerror=null;this.src='assets/ease/${h.key}.webp'" alt=""></div>`; }).join('');
    return `<section class="ev ${more.cls || ''}${more.line.length > 46 ? ' long' : ''}">${place(run)}<i class="ev-pool"></i>${folk}<div class="ev-o${LOW.includes(PIC[id]) ? ' low' : ''}"><img src="${src(run, id, ev)}" alt=""></div>
      <header><h2 class="${ev.trap ? 'trap' : ''}">${ev.trap ? ic('jaw') : ''}${ev.title}</h2><p>${more.line}</p></header>${more.body}</section>`;
  }
  const STEP = 3.7; // 장면의 1u가 방 그림에서 몇 점인가
  function place(run) {
    const V = YD.delve, d = run.delve;
    if (!d || !V || !YD.delveUI) return `<div class="ev-bg" style="background-image:url(assets/scene/bg_${YD.rope.PLACES[run.expedition] && run.expedition !== 'dream' ? run.expedition : 'shallow'}.jpg)"></div>`;
    const m = V.here(run), g = V.form(run), s = m.spots.find((x) => V.ref(run, x) && V.ref(run, x).id === run.event.id), at = (s && (s.at || s.go)) || [V.W / 2, 560];
    // 넷과 물건이 모두 바닥을 딛는 자리 가운데 그 물건에서 가장 가까운 곳
    let best = [at[0], at[1] + 20], top = -1e9; const feet = [[0, 0], [-10, 0], [10, 0], [-20, 0], [20, 0], [-38, -3], [38, -3], [-61, 1], [61, 1], [-70, 1], [70, 1], [-53, 1], [53, 1]];
    for (let y = 200; y < 940; y += 20) for (let x = 200; x < 1340; x += 20) { let n = 0; for (const [a, b] of feet) if (V.okAt(g.ok, x + a * STEP, y + b * STEP)) n++; const v = n * 90 - Math.hypot(x - at[0], (y - at[1]) * 1.2); if (v > top) { top = v; best = [x, y]; } }
    return `<div class="ev-room"><img class="${m.flip ? 'flip' : ''}" src="${YD.delveUI.art(m)}" style="left:calc(50cqw - var(--u) * ${(best[0] / STEP).toFixed(1)});top:calc(var(--fy) - var(--u) * ${(best[1] / STEP).toFixed(1)})" alt=""></div>`;
  }
  function tools(run) {
    const p = E.target(run); if (!p) return '';
    const t = E.TOOLS[p], kit = E.kit(run), know = kit.some((k) => k.note === 'ok') || ((run.x && run.x.know) || {})[p]?.ok; if (!kit.length) return '';
    return `<div class="ev-kit"><p>도구 쓰기</p><div>${kit.map((k) => `<button type="button" class="${k.note || ''}" data-x="tool" data-v="${k.id}" ${HOVER ? `title="${D.ITEMS[k.id].name}${{ ok: ': 듣는다', no: ': 듣지 않는다' }[k.note] || ''}"` : ''} aria-label="${D.ITEMS[k.id].name}">${ic(k.id)}<em>${k.n}</em></button>`).join('')}</div><small>${know ? t.gain : '맞는 도구면 더 얻는다'}</small></div>`;
  }
  function ask(run, ev) {
    const cards = [], pass = [], away = [];
    ev.choices.forEach((c, i) => {
      const no = YD.run.choiceBlocked(run, c), key = c.role && D.HEROES[c.role];
      if (key && no && !run.party.some((h) => h.key === c.role)) { away.push(c.role); return; }
      const f = fx(c.hint);
      if (!f && !no) pass.push(`<button type="button" class="ev-pass" data-choice="${i}">${c.label}</button>`);
      else cards.push(`<button type="button" class="ev-card${key ? ' by' : ''}" data-choice="${i}" ${no ? 'disabled' : ''}>${key ? `<i class="ev-f">${YD.art.face(c.role)}</i>` : ''}<strong>${c.label}</strong>${no ? `<span class="ev-no">${no}</span>` : ''}<span class="ev-fx">${f}</span></button>`);
    });
    // 지금 일행에 없는 직업이 할 수 있는 일은 얼굴만 작게
    const gone = away.length ? `<span class="ev-away" title="${esc(away.map((k) => D.HEROES[k].role).join(', '))}이 있으면 할 수 있는 일이 더 있다">${away.map((k) => YD.art.face(k)).join('')}</span>` : '';
    const text = (typeof ev.text === 'string' ? ev.text : '').replace(/[^.]*하나만 떼어 낼 수 있을 것 같다\./, ' 쪽지는 하나만 떼어 낼 수 있다.').replace(/ +/g, ' '), line = ev === D.EVENTS[run.event.id] || !/개를 캤다/.test(text) ? LINE[run.event.id] || (run.event.id === 'g_fore' ? text : run.event.id === 'lab_dig' ? '무너진 갱도 틈으로 은화가 보인다.' : text) : text;
    YD.ui.modal(scene(run, ev, { line, body: `${YD.heroesUI.warn(run)}${tools(run)}<div class="ev-do"><div class="ev-cards n${cards.length}">${cards.join('')}</div>${pass.length || gone ? `<div class="ev-side">${gone}${pass.join('')}</div>` : ''}</div>` }), 'full');
  }
  // ---------- 결과 ----------
  const TALK = /^([^:"]+): "([\s\S]*)"$/;
  function got(run, n) {
    n = String(n); let m = n.match(TALK);
    if (m) return `<p class="talk"><b>${m[1]}</b>${m[2]}</p>`;
    if ((m = /^유물 「(.+?)」: (.*)$/.exec(n))) { const id = Object.keys(D.RELICS).find((k) => D.RELICS[k].name === m[1]); return `<div class="ev-got">${ic(id || 's_relic')}<p><b>${m[1]}</b><small>${m[2]}</small></p></div>`; }
    if ((m = /^(.+?) 「(.+?)」: (.*)$/.exec(n))) return `<div class="ev-got">${/^장신구/.test(n) ? ic('x_ring') : (() => { const k = Object.keys(Lab.PETS).find((x) => Lab.PETS[x].nick === m[2]); return k ? `<img class="icon" src="assets/pets/${k}.webp" alt="">` : ic('m_trace'); })()}<p><b>${m[2]}</b><small>${m[3]}</small></p></div>`;
    if ((m = /^귀중품 「(.+?)」(?: \((.*)\))?/.exec(n))) return draw(chip('x_collect', m[1], true, m[2] || ''));
    const h = run.party.find((x) => n.startsWith(x.name + ' ')), c = [].concat(one(h ? n.slice(h.name.length + 1) : n, {}))[0];
    if (h) { c.face = YD.art.face(h.key); c.who = ''; }
    return c.icon || h ? draw(c) : `<p class="ev-t">${n}</p>`;
  }
  function tell(run, ev, r) {
    const snap = r.sprung || (ev.trap && r.good === false), l = r.notes.map((n) => got(run, n)), is = (x) => x.startsWith('<span');
    YD.ui.modal(scene(run, ev, { cls: `told ${snap ? 'sprung' : ''}`, line: r.text, body: `${snap ? '<p class="ev-snap">함정에 걸렸다!</p>' : ''}${r.itch ? `<p class="itch">${esc(r.itch)}</p>` : ''}<div class="ev-end"><div class="ev-sum">${l.filter(is).join('')}</div>${l.filter((x) => !is(x)).join('')}<button type="button" class="main" data-do="continue">확인</button></div>` }), 'full');
  }
  function show(run, ev) { const r = run.event.result; if (r) tell(run, ev, r); else ask(run, ev); }
  YD.eventUI = { show, rows, one, PIC, LINE, src };
})(typeof window !== 'undefined' ? window : globalThis);
