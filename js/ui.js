// 화면과 입력. 규칙은 battle.js / run.js에 맡기고 결과만 그린다.
(function (root) {
  const Lab = root.YD.lab;
  const YD = root.YD, D = YD.data, B = YD.battle, R = YD.run, S = YD.sound, FX = YD.fx;
  const E = YD.explore, X = () => YD.exploreUI; // 탐험 묶음의 화면은 뒤에 읽힌다
  const { josa } = YD.util;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TOUCH = YD.phone.touch; // 손가락에는 '가리키기'가 없다: 설명이 필요한 것은 한 번 눌러 읽고 다시 눌러 쓴다
  const WALK_SPEED = 9; // 초당 이동 거리

  const HU = YD.heroesUI; // 3번 영웅 묶음의 화면 조각
  let run = null;
  let token = 0; // 재시작하면 증가: 이전 전투 루프를 멈춘다
  let speed = 1;
  let walking = false, keyWalk = 0; // keyWalk: 누르고 있는 방향 (1 앞으로, -1 뒤로)
  let logLines = [];
  let askRetreat = false; // 귀환 재확인
  let peek = null; // 자세히 보고 있는 대상
  let asked = ''; // 터치: 설명을 읽은 소모품
  const els = {}; // uid → 유닛 DOM

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms / speed));
  const inTown = () => document.body.dataset.mode === 'town';
  const keep = () => YD.townUI.saveRun(run); // 결과가 정해질 때마다 저장: 창을 닫아도 되돌릴 수 없다
  const inBattle = () => run && run.phase === 'battle';

  // ---------- 상단 ----------
  function drawTop() {
    if (!run) return;
    const L = B.lightOf(run.light);
    $('lightNum').textContent = Math.round(run.light);
    $('lightName').textContent = L.name;
    $('lightTier').textContent = L.info;
    $('light').title = `${L.name}(${L.info}). 밝을수록 안전하고 기습하기도 쉽다. 어두울수록 적이 세지지만 치명타가 잘 터지고 보상도 는다.`;
    document.querySelectorAll('.gauge i').forEach((i) => i.style.setProperty('--lv', run.light + '%'));
    document.body.dataset.light = L.tone;
  }
  function drawRelics() {
    const signs = [];
    if (run.omen && run.omen !== 'clear') signs.push([Lab.OMENS[run.omen].icon, `오늘의 조짐 「${Lab.OMENS[run.omen].name}」: ${Lab.OMENS[run.omen].desc}`]);
    if (run.camp && run.camp.left > 0) signs.push(['campfire', `모닥불 기운: ${Object.keys(run.camp.mod).map((k) => `${MOD[k]} +${run.camp.mod[k] < 1 ? Math.round(run.camp.mod[k] * 100) + '%' : run.camp.mod[k]}`).join(', ')} (남은 전투 ${run.camp.left})`]);
    if (run.bless) signs.push(['oath', `${run.bless.name}의 가호: ${run.bless.text}`]);
    $('relics').innerHTML = `<b class="silver">${YD.art.icon('silver')}+${run.silver}</b>` + signs.map(([k, t]) => `<span class="omen" tabindex="0" title="${esc(t)}">${YD.art.icon(k)}</span>`).join('') + run.relics.map((id) => `<span tabindex="0" title="${esc(`${D.RELICS[id].name}: ${D.RELICS[id].desc}`)}">${YD.art.icon(id)}</span>`).join('');
  }

  // ---------- 지도: 방을 눌러 이동한다 ----------
  const KIND = {
    start: ['입구', 'move'], goal: ['목표', 'latch'], battle: ['전투', 'slash'], elite: ['강적', 'reap'], event: ['사건', 'shine'], rest: ['쉼터', 'ember'], empty: ['빈 방', ''],
  };
  const nameOf = (s) => (s.id === 'boss' ? '심부' : !s.known ? '모르는 방' : s.id === 'g_pile' && !s.done ? '두고 온 유품' : s.id === 'g_fore' && !s.done ? '먼저 온 용병단' : s.quest && !s.done ? '임무' : s.secret && !s.done ? '비밀 방' : s.nem && !s.done ? '숙적' : s.thief && !s.done ? '빼앗은 자' : s.done && s.kind !== 'start' ? '지나온 방' : KIND[s.kind][0]);
  function drawMap() {
    const el = $('map');
    if (!el) return;
    const { rooms, halls } = run.map, ways = run.phase === 'room' ? R.exits(run) : [];
    const cols = Math.max(...rooms.map((r) => r.x)), gap = Math.min(74, 372 / cols), box = 34;
    const w = 40 + cols * gap + 8, px = (r) => 24 + r.x * gap, py = (r) => 21 + r.y * 43;
    let s = '';
    halls.forEach((h, i) => {
      const a = rooms[h.a], b = rooms[h.b], way = ways.some((e) => e.hall === i), here = run.hall && run.hall.i === i;
      s += `<path class="hall ${h.trod ? 'past' : ''} ${way || here ? 'now' : ''}" d="M${px(a)} ${py(a)}L${px(b)} ${py(b)}"/>`;
      if (h.known && !h.done) s += `<circle class="${h.kind} ${h.nem || h.thief ? 'nemspot' : ''}" cx="${(px(a) + px(b)) / 2}" cy="${(py(a) + py(b)) / 2}" r="6"><title>통로에 ${h.nem ? '숙적이 있다' : h.thief ? '유품을 빼앗은 괴물이 있다' : h.id === 'x_block' ? '무너진 돌이 있다' : h.kind === 'battle' ? '적이 있다' : h.kind === 'trap' ? '함정이 있다' : '무언가 있다'}</title></circle>` + HU.mark(run, h, (px(a) + px(b)) / 2 + 8, (py(a) + py(b)) / 2 - 7);
    });
    rooms.forEach((r, i) => {
      const x = px(r), y = py(r), way = ways.some((e) => e.to === i), label = nameOf(r);
      const cls = `${r.done ? 'past' : ''} ${r.known ? r.kind : ''} ${way ? 'way' : ''} ${i === run.at && !run.hall ? 'here-room' : ''} ${run.hall && run.hall.to === i ? 'way' : ''}`;
      s += `<g class="room-node ${cls}" ${way ? `data-go="${i}" tabindex="0" role="button"` : ''} aria-label="${label}"><title>${label}${way ? ': 눌러서 이동' : ''}</title><rect x="${x - box / 2}" y="${y - box / 2}" width="${box}" height="${box}" rx="2"/>`;
      if (r.id === 'boss') s += `<image href="assets/foes/boss_face.webp" x="${x - 17}" y="${y - 17}" width="34" height="34"/>`;
      else if (!r.known) s += `<text x="${x}" y="${y + 7}">?</text>`;
      else if (r.thief && !r.done && run.thief && !run.thief.got) s += `<rect class="nembox" x="${x - 17}" y="${y - 17}" width="34" height="34"/><image href="assets/foes/${run.thief.key}_face.webp" x="${x - 15}" y="${y - 15}" width="30" height="30"/>`;
      else if (r.nem && !r.done) s += `<rect class="nembox" x="${x - 17}" y="${y - 17}" width="34" height="34"/><image href="assets/foes/${run.foe.key}_face.webp" x="${x - 15}" y="${y - 15}" width="30" height="30"/>`;
      else if (r.id === 'g_pile' && !r.done) s += `<rect class="pilebox" x="${x - 17}" y="${y - 17}" width="34" height="34"/><image href="assets/icons/x_bag.webp" x="${x - 14}" y="${y - 14}" width="28" height="28"/>`;
      else if ((r.quest && run.quest || r.secret) && !r.done) s += `<image href="assets/icons/${r.secret ? 'x_secret' : E.MISSIONS[run.quest.kind].icon}.webp" x="${x - 14}" y="${y - 14}" width="28" height="28"/>`;
      else if (KIND[r.kind][1]) s += `<image href="assets/icons/${KIND[r.kind][1]}.webp" x="${x - 13}" y="${y - 13}" width="26" height="26"/>`;
      s += '</g>' + HU.mark(run, r, x + 14, y - 12);
    });
    let x, y;
    if (run.hall) {
      const a = rooms[run.hall.from], b = rooms[run.hall.to], t = 0.25 + (run.pos / D.HALL.dist) * 0.5;
      x = px(a) + (px(b) - px(a)) * t; y = py(a) + (py(b) - py(a)) * t;
    } else { x = px(rooms[run.at]); y = py(rooms[run.at]) - 8; }
    s += `<path class="here" d="M${x} ${y + 4}l-8 -15h16z"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${Math.max(300, w)} 128" role="group" aria-label="탐험 지도">${s}</svg><p>${run.well ? `우물 <b>${run.well.step + 1}</b>층 · 이긴 싸움 <b>${run.well.fights}</b> · 언제든 귀환` : run.goal ? '<b>목표를 이뤘다.</b> 돌아가면 보수를 받는다' : `목표: <b>${E.goalText(run)}</b>`}</p>`;
  }
  // 방에 서 있을 때: 나갈 길을 방향 단추로 보여 준다
  const ARROW = { up: '▲', down: '▼', left: '◀', right: '▶' };
  function wayButtons() {
    if (run.phase !== 'room') return '';
    return `<div id="ways"><p>${run.well ? '더 내려갈까?' : run.goal ? '더 둘러볼까?' : ''}</p>${R.exits(run).map((e) => {
      const r = run.map.rooms[e.to], h = run.map.halls[e.hall];
      return `<button type="button" class="way-${e.dir} ${r.done ? 'seen' : ''}" data-go="${e.to}" aria-label="${ARROW[e.dir]} ${nameOf(r)}"><b>${ARROW[e.dir]}</b><small>${nameOf(r)}${h.known && !h.done ? `<i>${h.nem ? '통로에 숙적' : h.id === 'x_block' ? '통로가 막힘' : h.kind === 'battle' ? '통로에 적' : h.kind === 'trap' ? '통로에 함정' : '통로에 무언가'}</i>` : ''}</small></button>`;
    }).join('')}</div>`;
  }

  // ---------- 유닛 ----------
  const xOf = (side, rank, size) => (side === 'hero' ? 42 - (rank - 1) * 11.4 : 58 + (rank - 1 + ((size || 1) - 1) / 2) * 11.4); // 큰 적은 차지한 열의 가운데에 선다

  function syncUnits() {
    const b = inBattle() ? run.battle : null;
    const list = run.party.concat(b ? b.foes : []);
    const alive = new Set(list.map((u) => u.uid));
    for (const uid in els) {
      if (!alive.has(uid) && !els[uid].classList.contains('gone')) {
        const el = els[uid];
        el.classList.add('gone');
        delete els[uid];
        setTimeout(() => el.remove(), 600);
      }
    }
    syncPet();
    YD.gearUI.graves(run, inBattle(), (r) => xOf('hero', r));
    list.forEach((u) => {
      const rank = u.side === 'hero' ? run.party.indexOf(u) + 1 : B.rankOf(b, u), size = B.sizeOf(u), kin = D.FOES[u.key] || {};
      let el = els[u.uid];
      if (!el) el = els[u.uid] = makeUnit(u);
      el.style.left = xOf(u.side, rank, size) + '%';
      el.style.width = size > 1 ? size * 11.4 - 0.4 + '%' : '';
      el.className = `unit ${u.side} ${u.boss || (kin.big && !kin.still) || size > 1 ? 'boss' : ''} ${size > 1 ? 'wide' : ''} ${u.body && u.boss ? 'hulk' : ''} ${b && Lab.hidden(b, u) ? 'hid' : ''} ${u.nem && !u.corpse ? 'nem' : ''} ${u.mutant ? 'odd odd-' + u.mutant : ''} ${u.door ? 'door' : ''} ${u.corpse ? `corpse rot-${u.corpse}` : ''} ${b && b.active === u.uid ? 'active' : ''} ${u.st.stun ? 'stunned' : ''} ${u.st.mask ? 'masked' : ''} ${el.dataset.fx || ''}`;
      const q = (c) => el.querySelector(c);
      q('.rank').textContent = size > 1 ? `${rank}–${rank + size - 1}` : rank;
      q('.nm').textContent = u.corpse ? '시체' : u.title || u.name;
      q('.nm').classList.toggle('long', u.side === 'foe' && q('.nm').textContent.length > 6);
      q('.hp i').style.width = (u.hp / u.maxHp) * 100 + '%';
      q('.hp span').textContent = u.door && b ? `주사위 ${((v) => v.need - v.plus)(B.save(b, u))}+` : `${u.hp}/${u.maxHp}`;
      if (u.side === 'hero') {
        q('.pipbar').outerHTML = stressPips(u.stress);
      }
      if (u.side === 'hero' || u.thief && run.thief) q('.arm-b').innerHTML = u.side === 'hero' ? YD.arms.badge(u) : YD.arms.stolen(run.thief.it);
      q('.tags').innerHTML = tags(u).map(([t, c]) => `<b class="${c}">${t}</b>`).join('');
      const head = q('.head');
      el.classList.toggle('chosen', !b && u.uid === shown);
      head.innerHTML = u.charging && !u.charging.broken ? chargeText(u) : noteText(b, u);
      el.setAttribute('aria-label', `${u.name}, ${rank}열, 체력 ${u.hp}/${u.maxHp}`);
      el.tabIndex = b ? -1 : 0;
    });
  }
  // 따라온 짐승: 대열 뒤에 작게 서 있다가 거들 때 뛰어오른다
  function syncPet() {
    const id = Lab.on(run, 'pet') && run.pet, old = $('units').querySelector('.pet');
    if (old && old.dataset.pet === id) return;
    if (old) old.remove();
    if (!id) return;
    const el = document.createElement('div');
    el.className = 'pet'; el.dataset.pet = id; el.title = `${Lab.PETS[id].name} 「${Lab.PETS[id].nick}」: ${Lab.PETS[id].desc}`;
    el.innerHTML = `<img src="assets/pets/${id}.webp" alt="${Lab.PETS[id].name}" draggable="false">`;
    $('units').appendChild(el);
  }
  function petHop(name) {
    const el = $('units').querySelector('.pet');
    if (!el) return;
    el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
    const f = document.createElement('div');
    f.className = 'petname'; f.textContent = `${name}!`;
    $('units').appendChild(f);
    setTimeout(() => f.remove(), 1300 / speed);
  }
  function makeUnit(u) {
    const el = document.createElement('div');
    el.dataset.uid = u.uid;
    el.dataset.key = u.key;
    el.setAttribute('role', 'button');
    el.innerHTML = `<div class="head"></div><div class="fig">${YD.art.figure(u)}${u.side === 'foe' ? '<img class="rot" src="assets/fx/corpse.webp" alt="" draggable="false"><img class="rot late" src="assets/fx/corpse2.webp" alt="" draggable="false"><u class="stink"><i></i><i></i><i></i></u>' : ''}</div>
      <div class="plate"><div class="nmrow"><em class="rank"></em><span class="nm"></span></div>
      <div class="bar hp"><i></i><u class="cut"></u><u class="cut sure"></u><span></span></div>${u.side === 'hero' ? stressPips(0) : ''}
      ${u.side === 'hero' || u.thief ? '<div class="arm-b"></div>' : ''}<div class="tags"></div></div>`;
    $('units').appendChild(el);
    el.querySelectorAll('.fig img').forEach((i) => i.decode && i.decode().catch(() => {})); // 자세를 바꾸는 순간 멈칫하지 않게 미리 풀어 둔다
    return el;
  }
  // 스트레스 10칸. 100을 넘으면 두 번째 색으로 다시 채운다
  function stressPips(n) {
    const f = Math.round(n / 10);
    return `<div class="pipbar ${n >= 100 ? 'high' : ''}" title="스트레스 ${Math.round(n)} / 200">${Array.from({ length: 10 }, (_, i) => `<i class="${f >= i + 11 ? 'two' : f > i ? 'one' : ''}"></i>`).join('')}</div>`;
  }
  function tags(u) {
    const t = [], st = u.st;
    if (u.corpse) return [[u.corpse > 2 ? '길막음' : u.corpse > 1 ? '악취 · 2턴 뒤 터짐' : '다음 턴에 터짐', u.corpse > 1 ? '' : 'bad']];
    if (u.nem) t.push([`숙적 ${u.nem}단계`, 'nemtag']);
    if (u.mutant) t.push([Lab.MUTANTS[u.mutant].name, 'odd']);
    if (u.door) t.push(['사경', 'bad']); // 버틸 확률은 체력 막대에 적는다
    else if (inBattle() && u.doors) t.push([`사경 ${u.doors}번`, 'bad']);
    if (u.side === 'hero' && YD.guild.marked(u)) t.push([`그림자 ${YD.guild.shade(u)}`, 'bad']);
    if (u.salted) t.push(['소금', 'good']);
    t.push(...Lab.signs(inBattle() ? run.battle : calm(), u));
    if (st.mask) t.push(['탈', 'virtue']);
    if (st.dots) {
      for (const [kind, label] of [['bleed', '출혈'], ['blight', '부식']]) { const d = B.dotOf(u, kind); if (d.n) t.push([`${label} ${d.n} (${d.t})`, kind]); }
      if (st.stun) t.push(['기절', 'bad']);
      if (st.reel) t.push(['비틀거림', 'mark']);
      if (st.mark) t.push(['표식', 'mark']);
      if (st.riposte) t.push(['반격', 'good']);
      if (st.guard) t.push([`${B.find(run.battle, st.guard.by)?.name || ''}의 보호`, 'good']);
      const sum = {};
      st.mods.forEach((m) => { if (MOD[m.k]) sum[m.k] = (sum[m.k] || 0) + m.v; });
      for (const k in sum) if (sum[k]) t.push([`${MOD[k]} ${sum[k] > 0 ? '▲' : '▼'}`, sum[k] > 0 ? 'good' : 'bad']);
    }
    (u.cracks || []).forEach((c) => t.push([D.CRACKS[c].name, 'crack']));
    if (u.virtue) t.push([D.VIRTUES[u.virtue].name, 'virtue']);
    return t;
  }
  const MOD = { prot: '방어', dodge: '회피', acc: '명중', dmg: '피해', speed: '속도', crit: '치명' };
  function chargeText(f) {
    const ch = f.charging;
    return `<div class="intent charge">${D.FOE_SKILLS[ch.next].name} 준비<small>${ch.breakAt ? `피해 ${Math.max(0, ch.breakAt - ch.taken)} 더 주면 끊김` : '기절·이동으로 끊기'}</small></div>`;
  }
  // 화분, 닻줄, 지목: 무엇이 다가오고 어떻게 막는지
  function noteText(b, u) {
    const n = b && !u.corpse && Lab.notice(b, u);
    return n ? `<div class="intent charge note">${esc(n[0])}<small>${esc(n[1])}</small></div>` : '';
  }
  function drawTurns() {
    const el = $('turns');
    document.body.classList.toggle('fight', !!inBattle());
    if (!inBattle()) { el.innerHTML = ''; return; }
    const b = run.battle;
    const chip = (uid, now) => {
      const u = B.find(b, uid);
      if (!u || (D.FOES[u.key] || {}).still) return '';
      return `<span class="${u.side} ${now ? 'now' : ''}" title="${u.name}">${YD.art.face(u)}<em>${B.rankOf(b, u)}</em></span>`;
    };
    el.innerHTML = `<b title="턴">${Math.max(1, b.round)}</b>` + (b.active ? chip(b.active, true) : '') + b.queue.map((q) => chip(q.uid)).join('');
  }

  // ---------- 하단: 왼쪽 인물 / 가운데 기술 / 오른쪽 정보 ----------
  let shown = null; // 하단에 보여 주는 영웅의 uid
  function drawPanel() {
    if (!run || !run.party.length) { $('panel').innerHTML = ''; return; }
    if (run.rope && !inBattle()) { $('panel').innerHTML = '<i></i>'; return; } // 굴 화면(rope-ui.js)이 대신한다
    const b = inBattle() ? run.battle : null;
    const h = run.party.find((x) => x.uid === shown) || run.party[0];
    shown = h.uid;
    const can = R.free(run);
    const right = b ? '<div id="detail"></div><div id="info"></div>' : `<div id="map"></div>
      <div class="supply ${X().bagButton(run) || YD.itemsUI.button(run) ? 'withbag' : ''}">${E.OLD.map((id) => `<button type="button" data-item="${id}" aria-disabled="${!!R.itemBlocked(run, id)}" title="${D.ITEMS[id].name}: ${D.ITEMS[id].desc}">${YD.art.icon(id)}<b>${run.items[id]}</b><small>${D.ITEMS[id].desc.replace(/^최\S+ (부상자 )?/, '')}</small></button>`).join('')}
      ${X().bagButton(run) || YD.itemsUI.button(run)}<button type="button" class="home ${run.goal ? 'main' : ''}" data-do="retreat" ${can ? '' : 'disabled'}><b>${askRetreat ? '정말?' : '귀환'}</b><small>${askRetreat ? '다시 누르기' : run.well ? '올라가기' : run.goal ? '보수 받기' : '보수 포기'}</small></button></div>`;
    $('panel').innerHTML = `${heroSheet(b, h, can)}<div class="deck">${skillRow(b, h)}</div><div class="side">${right}</div>`
      + (b ? '' : run.phase === 'walk' ? `<button type="button" id="walkBtn" data-do="walk">${walking ? '멈추기 ■' : '전진 ▶'}<small>꾹 누르기 · ← → 키</small></button>` : wayButtons());
    if (!b) drawMap();
    drawDetail();
  }
  // 전투 밖에서도 같은 계산식을 쓰기 위한 빈 전투
  const calm = () => ({ run, heroes: run.party, foes: [] });
  function heroSheet(b, h, can) {
    const bb = b || calm(), u = Object.assign({}, h, { st: h.st.mods ? h.st : { mods: [], dots: [], mark: 0 } });
    const i = run.party.indexOf(h);
    const cells = [['치명', Math.round(D.HEROES[h.key].crit + B.stat(bb, u, 'crit') + B.lightOf(run.light).crit) + '%'], ['속도', B.stat(bb, u, 'speed')], ['회피', B.stat(bb, u, 'dodge')], ['방어', Math.round(B.stat(bb, u, 'prot') * 100) + '%']];
    return `<div class="sheet"><div class="pic" data-look="${h.uid}" title="${b ? '' : `${h.name}, ${h.role}`}">${YD.art.head(h)}<em class="rank">${i + 1}</em>${HU.level(run, h)}</div>
      <div class="id"><h2>${h.name}</h2><small>${h.role}</small>
      <p class="vit"><span class="v-hp">체력 <b>${h.hp}/${h.maxHp}</b></span><span class="v-st">스트레스 <b>${Math.round(h.stress)}</b></span></p></div>
      <dl>${cells.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="order">${b ? ''
        : `<button type="button" data-swap="${i}" ${can && i + 1 < run.party.length ? '' : 'disabled'}>◀ 뒤로</button><button type="button" data-swap="${i - 1}" ${can && i > 0 ? '' : 'disabled'}>앞으로 ▶</button>`}</div></div>`;
  }
  const skillKeys = (h) => B.skillsOf(h).concat(Lab.extras(h), D.COMMON, Lab.ultOf(run, h) || []); // 맨 끝이 비장의 한 수
  function skillRow(b, h) {
    const rank = run.party.indexOf(h) + 1, keys = skillKeys(h), own = B.skillsOf(h);
    const u = Object.assign({}, h, { st: h.st.mods ? h.st : { mods: [], dots: [], mark: 0 } });
    const gain = (s) => (b && !s.common && !s.ult ? gainOf(b, u, s) : '');
    const btn = (id) => {
      const s = D.SKILLS[id], full = s.ult && (run.rush || 0) >= Lab.FULL, ok = s.ult ? full : s.from.includes(rank);
      const left = s.uses ? s.uses - ((h.used && h.used[id]) || 0) : 0;
      return `<button type="button" class="skill ${s.common ? 'common' : ''} ${s.ult ? 'ult' : ''} ${s.evo ? 'evk evo-' + s.evo : ''} ${full ? 'full' : ''}" data-skill="${id}" aria-disabled="${!ok}" aria-label="${s.name}">
        <span class="ic">${YD.art.icon(id)}<kbd>${keys.indexOf(id) + 1}</kbd>${s.uses ? `<em>${left}</em>` : ''}${gain(s)}${s.ult ? `<u title="기세 ${run.rush || 0} / ${Lab.FULL}"><i style="width:${run.rush || 0}%"></i></u>` : ''}</span><b>${s.name}</b></button>`;
    };
    return YD.arms.deck(h, own, keys.slice(own.length), btn, { cls: 'idle', dmg: B.damageRange(b || calm(), u, NEUTRAL, { mod: 0 }) });
  }
  // 기술 그림 귀퉁이에 적는 값: 피해나 회복
  function gainOf(b, u, s) {
    if (B.attacks(s)) return `<i class="val">${B.damageRange(b, u, NEUTRAL, s).join('–')}</i>`;
    return s.heal ? `<i class="val v-heal">+${s.heal.join('–')}</i>` : '';
  }
  function summary(b, u, s) {
    if (B.attacks(s)) return `피해 ${B.damageRange(b, u, NEUTRAL, s).join('–')}${s.hits ? ` ×${s.hits}` : ''}`;
    if (s.free) return '턴 소모 없음';
    if (s.riposte) return '도발 · 반격';
    if (s.heal) return `회복 ${s.heal.join('–')}`;
    if (s.guard) return `${s.guard}턴 보호`;
    if (s.mark) return '도발 · 강화';
    if (s.light > 0) return `등불 +${s.light}`;
    if (s.buff && !s.stress) return s.side === 'self' ? '자신 강화' : '전체 강화';
    if (s.stress) return `스트레스 −${-s.stress}`;
    return s.swap ? '한 칸 이동' : '턴 넘기기';
  }
  const NEUTRAL = { side: 'foe', prot: 0, dodge: 0, speed: 0, st: { mods: [], mark: 0 } }; // 단추에 적을 기본 피해용
  function drawDetail() {
    const el = $('detail');
    if (!el || !run) return;
    const b = inBattle() ? run.battle : null, who = !!(b && peek && peek.uid && B.find(b, peek.uid));
    el.hidden = who; $('info').hidden = !who;
    if (who) { drawInfo(); return; }
    const h = run.party.find((x) => x.uid === shown);
    const id = peek && peek.skill;
    if (id && h) {
      const s = Lab.tuned(run, h, id);
      const eff = [];
      if (s.stun) eff.push(`기절 ${s.stun}%`);
      if (s.bleed) eff.push(`출혈 ${s.bleed[0]}×${s.bleed[1]}턴`);
      if (s.blight) eff.push(`부식 ${s.blight[0]}×${s.blight[1]}턴`);
      if (s.push) eff.push(s.push > 0 ? `밀기 ${s.push}` : `당기기 ${-s.push}`);
      if (s.light < 0) eff.push(`등불 −${-s.light}`);
      if (s.selfMove) eff.push(s.selfMove > 0 ? `${s.selfMove}열 물러남` : `${-s.selfMove}열 앞으로`);
      if (s.uses) eff.push(`한 전투에 ${s.uses}번`);
      el.innerHTML = `<div class="say-skill"><h3>${s.name}${Lab.on(run, 'train') && h.train && h.train[s.of || id] ? ` <em class="drill">${'◆'.repeat(h.train[s.of || id])}</em>` : ''}</h3><b>${summary(b || calm(), Object.assign({}, h, { st: h.st.mods ? h.st : { mods: [] } }), s)}${s.acc ? ` · 명중 ${s.acc}` : ''}${eff.length ? ' · ' + eff.join(' · ') : ''}</b><p>${s.desc}</p></div>
        <div class="pips"><div><small>쓰는 자리</small><span>${pips(s.from).reverse().join('')}</span></div>${s.side === 'self' ? '' : `<div><small>${s.side === 'foe' ? '닿는 적' : '닿는 동료'}</small><span>${(s.side === 'foe' ? pips(s.ranks, 'foe') : pips(s.ranks).reverse()).join('')}</span></div>`}</div>`;
    } else if (peek && peek.arm && h) el.innerHTML = YD.arms.about(h, peek.arm);
    else { el.innerHTML = `<div id="log" class="few" data-do="log" role="button" aria-label="전투 기록 모두 보기"></div>`; drawLog(); }
  }
  // 접어 둔 설명(습성, 취향)은 누르면 펼친다
  document.addEventListener('click', (e) => { const p = e.target.closest('.g-pass, .hr-mood'); if (p && !e.target.closest('button')) p.classList.toggle('more'); });
  const pips = (from, side) => [1, 2, 3, 4].map((r) => `<i class="${from.includes(r) ? 'on' : ''} ${side || ''}">${r}</i>`);
  // 오른쪽: 가리키거나 고른 대상의 정보. 없으면 전투 기록
  function drawInfo() {
    const el = $('info');
    if (!el || !inBattle()) return;
    const b = run.battle;
    const u = B.find(b, (peek && peek.uid) || '');
    if (!u) return;
    if (u.corpse) { el.innerHTML = `<h3>${u.name}의 시체</h3><p>${u.corpse > 2 ? '아직은 열을 막고 있을 뿐이다. 다음 턴부터 악취를 풍긴다.' : u.corpse > 1 ? '턴마다 우리 쪽 1·2열의 스트레스가 오른다. 2턴 뒤에 터진다.' : '다음 턴에 터져서 양옆의 적과 우리 쪽 1·2열을 부식시킨다.'} 부수면 터지지 않는다.</p>`; return; }
    const pct = (n) => Math.round(n);
    el.innerHTML = `<h3>${u.name} <small>${u.side === 'hero' ? `${u.role} · 스트레스 ${Math.round(u.stress)}` : `체력 ${u.hp}/${u.maxHp}`}</small></h3>
      <p class="line">${u.side === 'hero' ? `치명 <b>${Math.round(D.HEROES[u.key].crit + B.stat(b, u, 'crit') + B.lightOf(run.light).crit)}%</b> ` : ''}속도 <b>${B.stat(b, u, 'speed')}</b> 회피 <b>${B.stat(b, u, 'dodge')}</b> 방어 <b>${pct(B.stat(b, u, 'prot') * 100)}%</b>${u.side === 'foe' && Lab.on(run, 'f_kin') ? `<span class="kin">${Lab.KINDS[Lab.foeKind(u.key)]}</span>` : ''}</p>
      <div class="res">${[['stun', '기절'], ['bleed', '출혈'], ['blight', '부식'], ['move', '이동']].map(([k, n]) => `<span class="${k}">${n}<b>${B.resist(b, u, k) >= 200 ? '면역' : B.resist(b, u, k) + '%'}</b></span>`).join('')}</div>
      ${`<p class="tip">${u.nem ? `<b class="badtext">숙적</b>: 보통 적보다 훨씬 질기고 세다. 쓰러뜨리면 현상금 은화 ${Lab.bounty(u.nem)}, 모두의 스트레스 −10. ` : ''}${u.side === 'foe' && Lab.study(run, u.key) ? `<b>도감</b>: 이 적에게 피해 +${Math.round(Lab.study(run, u.key) * 100)}%. ` : ''}${u.mutant ? `<b class="badtext">${Lab.MUTANTS[u.mutant].name}</b>: ${Lab.MUTANTS[u.mutant].desc} ` : ''}${u.side === 'foe' ? Lab.foeTip(run, u).replace(/\n/g, ' / ') : ''}${(u.cracks || []).map((c) => ` <span class="badtext">${D.CRACKS[c].name}: ${D.CRACKS[c].desc}</span>`).join('')}${HU.habitText(run, u)}${u.virtue ? ` ${D.VIRTUES[u.virtue].name}: ${D.VIRTUES[u.virtue].desc}` : ''}${u.temper ? ` 성격 「${D.TEMPERS[u.temper].name}」, 무너지면 「${D.CRACKS[u.fate].name}」이 되기 쉽다.` : ''}${u.side === 'hero' ? ' ' + Lab.about(run, u).map(([n, t]) => `「${n}」 ${t}`).join(' · ') : ''}</p>`}`;
  }
  // 별명이 있는 장비는 별명으로만 적는다
  const nick = (t) => run.party.reduce((s, h) => YD.gear.items(h).reduce((x, it) => (it.nick ? x.split(YD.gear.nameOf(it)).join(`「${it.nick}」`) : x), s), t);
  const logHtml = (l) => l.map((x) => `<div class="${x.tone || ''}">${esc(nick(x.text))}</div>`).join('');
  function drawLog() {
    const el = $('log');
    if (!el) return;
    el.innerHTML = logHtml(logLines.slice(-1)) + '<small>지난 기록 ▸</small>';
  }

  function refresh() { if (YD.ropeUI) YD.ropeUI.sync(); if (YD.dreamUI) YD.dreamUI.sync(); if (inBattle() && !YD.fight.on) return; /* 먹이 덮일 때까지 지도를 그대로 둔다 */ drawTop(); drawRelics(); syncUnits(); drawTurns(); drawPanel(); if (inBattle()) YD.fight.redraw(); }

  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    const say = document.querySelector('#tutor .tu-say'); // 안내 말풍선이 위에 있으면 아래에 띄운다
    el.style.cssText = say && say.getBoundingClientRect().top < innerHeight * 0.4 ? 'top:auto;bottom:22%;left:50%' : '';
    el.className = 'show';
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (el.className = ''), 2200);
  }

  // ---------- 전투: 싸우는 화면은 fight-ui.js ----------
  async function battleLoop(resumed) {
    const tok = token;
    logLines = [];
    walking = false; keyWalk = 0;
    refresh();
    if (!(await YD.fight.loop(run, resumed)) || tok !== token) return;
    const over = run.battle.over, coin = run.silver;
    R.finishBattle(run);
    keep();
    const won = run.phase === 'reward' && run.reward || {}, got = [run.silver > coin ? `은화 +${run.silver - coin}` : ''].concat(won.mats ? String(won.mats).split(', ') : []).filter(Boolean).map((t) => `<span>${matIcon(t)}${esc(t)}</span>`).join('');
    if (!(await YD.fight.outro(over, got, run.phase === 'reward')) || tok !== token) return;
    if (run.phase === 'reward') { // 닦는 동안은 승리와 전리품만 보인다. 새 장비는 다 닦고 한 박자 뒤에 꺼낸다
      const late = YD.glass.on; showReward(false, late); await YD.glass.wipe(); if (tok !== token) return;
      if (!document.querySelector('.sp.wait')) { S.play('reward'); return; }
      S.play('reward'); await new Promise((r) => setTimeout(r, 900)); if (tok === token) YD.gearUI.reveal(); return;
    }
    YD.fight.close();
    refresh();
    const s = YD.cut.scene(); await s.w(400); s.run($('stage'), [{ transform: 'scale(1.09)' }, { transform: 'none' }], 1000, { fill: 'none' }); await YD.cut.lift(s); s.close();
    if (tok !== token) return;
    if (run.pick) showPick(true);
    else if (run.phase === 'end') showEnd();
    else if (run.phase === 'dream') YD.dreamUI.sync();
    else if (run.phase === 'room') toast(run.delve ? '들어온 문 앞으로 물러났다. 어둠이 아직도 우리를 보고 있다.' : run.rope ? '밧줄 쪽으로 물러났다. 어둠이 아직도 우리를 보고 있다.' : '앞 방으로 물러났다. 숨 좀 돌리고 다시 가면 된다.');
    else showReward();
  }

  // ---------- 창 ----------
  let modalKeep = null; // 도움말을 닫으면 되돌아갈 창
  function modal(html, cls) {
    const m = $('modal');
    m.innerHTML = `<div class="box ${cls || ''}" role="dialog" aria-modal="true">${html}</div>`;
    m.hidden = false;
    const f = m.querySelector('button:not([disabled])');
    if (f) f.focus({ preventScroll: true });
  }
  // 지금 창 위에 덮어 연다. closeHelp가 되돌린다
  function over(html, cls) { if (!$('modal').hidden && !$('modal').querySelector('.gb-line')) modalKeep = $('modal').innerHTML; modal(html, cls); }
  function closeModal() { $('modal').hidden = true; $('modal').innerHTML = ''; }

  const fixedSeed = () => Number(new URLSearchParams(location.search).get('seed'));
  const showTitle = () => YD.titleUI.show();
  const showHelp = () => over(YD.bookUI.help(), 'full');
  function closeHelp() {
    if (modalKeep) { $('modal').innerHTML = modalKeep; modalKeep = null; } else closeModal();
  }
  function showEvent() {
    const ev = Lab.view(run);
    if (ev.camp) return YD.restUI.camp(run, ev);
    YD.eventUI.show(run, ev);
  }
  const matIcon = (t) => { const k = Object.keys(YD.gear.MAT).find((x) => t.startsWith(YD.gear.MAT[x].name)); return k ? YD.art.icon(YD.gear.MAT[k].ico) : t.startsWith('은화') ? YD.art.icon('silver') : ''; };
  // 전투 승리 화면에서 고르게 한다. 새 장비가 먼저, 그다음이 유물. 자세한 글은 눌러야 펼친다
  function spoils() {
    const r = run.reward, ic = YD.art.icon, l = [{ pic: ic('silver'), t: r.silver }], put = (p, t, long, cls) => l.push({ pic: p ? ic(p) : '', t, long, cls });
    if (r.mats) String(r.mats).split(', ').forEach((m) => { const p = matIcon(m); l.push({ pic: p, t: p ? (m.match(/\d+$/) || [m])[0] : m }); });
    if (/저주 해제/.test(r.mats || '')) { const x = l.find((y) => y.pic === matIcon('저주 해제 주문서')); if (x) Object.assign(x, { t: '저주 해제 주문서', long: '치료소에 가져가면 죽음의 그림자 1을 지운다.', cls: 'gold' }); }
    if (r.sewn) put('bandage', 1);
    const back = run.battle && run.battle.id === 'g_thief' && run.thief && run.thief.got ? run.thief.it : null;
    if (back) put(YD.gear.iconOf(back), `${esc(YD.gear.nameOf(back))} 되찾음`, `${YD.thief.kinText(back.log.won)} · 마을에서 장착할 수 있다`, 'gold');
    if (r.trinket) put(r.trinket, `${Lab.TRINKETS[r.trinket].name}`, `장신구${HU.grade(run, r.trinket)} ${Lab.TRINKETS[r.trinket].desc}. 마을 대장간에서 채울 수 있다.`, 'gold');
    if (r.gear && r.gear.broke) { const n = YD.gear.nameOf(r.gear.broke); put('scrap', '가방이 넘쳤다', `「${esc(n)}」${josa(n, '을', '를').slice(n.length)} 쇳조각으로 바꿨다.`); }
    if (r.page) put('blueprint', '비전서', esc(r.page.text), 'gold');
    (r.loot || []).forEach((k) => put(k, E.LOOT[k].name, `${E.LOOT[k].desc}. 마을에서 은화 ${E.LOOT[k].price}에 팔린다.`, 'gold'));
    if (r.slipped) put('', '하나가 달아났다', `시체가 하나 모자란다. 「${r.slipped}」… 다음 탐험에서 또 마주칠 것이다.`, 'bad');
    if (r.dark) put('', '어둠 속의 승리', '보상을 하나 더 고를 수 있다.', 'gold');
    return l;
  }
  function showReward(again, late) {
    const r = run.reward;
    if (r.gear && (!r.seen || again === true)) { r.seen = true; keep(); if (YD.gearUI.found(r.gear.it.id, YD.restUI.head(run, spoils()), again === true, late)) return; }
    YD.restUI.prizes(run, spoils());
  }
  // 보상을 다 고르면 그제야 싸움터를 떠난다
  async function leaveField() {
    const tok = token; closeModal();
    if (YD.fight.on) {
      const s = YD.cut.scene(); await YD.cut.cover(s); if (tok !== token) return;
      YD.fight.close(); refresh(); await s.w(400); if (tok !== token) return; s.run($('stage'), [{ transform: 'scale(1.09)' }, { transform: 'none' }], 1000, { fill: 'none' }); await YD.cut.lift(s); s.close(); if (tok !== token) return;
    }
    moveOn();
  }
  const report = (lines) => (lines.length ? `<ul class="notes two">${lines.map((l) => (l.evo ? YD.gearUI.news(l) : `<li class="${l.bad ? 'badtext' : ''} ${l.text.length > 34 ? 'long' : ''}">${esc(l.text)}</li>`)).join('')}</ul>` : '');
  // 이번 탐험에서 가장 많이 자란 장비
  function grew(c) {
    const G = YD.gear, K = YD.camp, k0 = run.k0 || {}, l = K.all(c).filter((it) => k0[it.id] !== undefined && it.log.kills > k0[it.id]).sort((a, b) => b.log.kills - k0[b.id] - (a.log.kills - k0[a.id]) || 'wac'.indexOf(G.BASES[a.b].slot) - 'wac'.indexOf(G.BASES[b.b].slot) || b.r - a.r), it = l[0];
    if (!it) return '';
    const h = K.holder(c, it.id), n = it.log.who.length;
    return `<button type="button" class="grew ${G.RARE[it.r].cls}" data-gear="${it.id}" data-tab="past">${YD.townUI.gi(it)}<span><b>${esc(G.nameOf(it))}</b><small>이번 탐험에서 처치 <b class="n">${k0[it.id]} → ${it.log.kills}</b></small><small>${n ? `${n}대 주인 ${esc(it.log.who[n - 1].name)}` : ''}${h ? '' : ' · 주인을 잃었다'}</small></span></button>`;
  }
  // 탐험 하나가 끝났을 때: 결과를 바로 정산·저장하고 보고한다
  function showEnd() {
    walking = false; keyWalk = 0;
    if (run.dream) return YD.dreamUI.end(run);
    const held = YD.endUI.before(run), lines = YD.townUI.settle(run), c = YD.townUI.campaign;
    refresh();
    S.play(run.end === 'lose' ? 'lose' : 'win');
    const raid = run.expedition === 'raid', win = [raid ? '레이드 성공' : '탐험 성공', raid ? '다시 잠들었다' : '심부에서 돌아왔다', raid ? (c.raids === 1 ? '사슬이 떨어지고 숨소리가 멎었다. 그 자리에 심장 조각이 하나 남아 있었다. 칠천 년 전의 무기를 되살릴 재료다. 그런데 봉인 너머에서 벌써 다른 것이 뒤척인다.' : '이번에도 쓰러뜨렸다. 하지만 다음에 깨면 더 사나울 것이다.') : `「${D.EXPEDITIONS[run.expedition].name}」의 주인을 쓰러뜨렸다.`];
    const [over, title, text] = {
      win,
      clear: run.nail ? (run.nail.k === 'deep' ? ['봉인의 문턱', '나팔이 울린다', '양쪽에서 몰려오는 발소리를 뒤로하고 밧줄을 잡았다. 용병단은 서로 등을 밀어 주며 틈을 빠져나왔다.'] : ['못 박기', '숨소리가 가라앉았다', `「${D.EXPEDITIONS[run.expedition].name}」에 봉인의 못을 박고 돌아왔다.`]) : run.well ? ['밑 빠진 우물', '줄을 당겨 올라왔다', `우물에서 ${run.well.fights}번 이기고 돌아왔다.`] : ['탐험 성공', '돌아가는 길을 찾았다', run.quest ? `「${D.EXPEDITIONS[run.expedition].name}」의 임무 ${josa(`「${E.MISSIONS[run.quest.kind].name}`, '」을', '」를')} 마쳤다.` : `${YD.util.josa(`「${D.EXPEDITIONS[run.expedition].name}`, '」을', '」를')} 끝까지 돌파했다.`],
      retreat: ['귀환', '여기까지', ''],
      lose: raid ? ['전멸', '사슬 끝이 조용해졌다', '봉인 앞에서 아무도 돌아오지 않았다. 쓰러진 자리의 장비는 「봉인의 문턱」까지 끌려가 있었다. 부두에는 벌써 다음 용병들이 기다린다.'] : ['전멸', '아무도 올라오지 않았다', '새벽에 끌어 올린 밧줄에는 아무도 없었다. 그런데 부두에는 벌써 다음 용병들이 기다린다.'],
    }[run.end];
    const where = D.EXPEDITIONS[run.expedition], name = !raid && where && run.end !== 'lose' && !run.nail && !run.well ? where.name : title, g = grew(c);
    const more = (raid && run.end === 'win' ? '<img class="endpic" src="assets/scene/pro5.jpg" alt="">' : '') + (g && !(held && held.w && g.includes(`data-gear="${held.w.id}"`)) ? g : '');
    modal(YD.endUI.html(run, held, { over, name, text }, lines, more, report) + YD.endUI.pop(YD.endUI.risen(lines, YD.camp.all(c))), 'ending'); YD.endUI.show();
    $('modal').style.setProperty('--en-bg', `url(assets/scene/bg_${YD.fight.sceneOf(run)}.jpg)`);
  }
  // 달아난 뒤: 죽은 동료의 장비 가운데 무엇을 챙길지
  let saves = [];
  function showPick(fresh) {
    const G = YD.gear, p = run.pick;
    if (fresh) saves = G.best(run);
    modal(`<p class="over">${p.n > 1 ? '크게 성공' : '도망 성공'}</p><h2>유품을 챙긴다</h2><p>죽은 동료 한 사람마다 <b>${p.n}점</b>까지. 나머지는 그 자리에 남지만, 다시 가서 이기면 되찾을 수 있다.</p><div class="g-pick">${p.who.map((h) => `<section><h3>${YD.art.face(h.key)} ${h.name}</h3>${h.items.map((it) => `<button type="button" class="g-row ${saves.includes(it.id) ? 'sel' : ''}" data-save="${esc(it.id)}" aria-pressed="${saves.includes(it.id)}">${YD.townUI.gi(it)}<span><b class="${G.RARE[it.r].cls}">${esc(G.nameOf(it))}</b><small>${G.RARE[it.r].name} · ${G.lines(it).slice(0, 2).join(' · ')}</small></span><em>${saves.includes(it.id) ? '챙긴다' : '두고 간다'}</em></button>`).join('')}</section>`).join('')}</div><div class="row"><button type="button" class="main" data-do="grab">이대로 달아난다</button></div>`, 'wide');
  }
  function toggleSave(id) {
    const h = run.pick.who.find((x) => x.items.some((it) => it.id === id));
    if (saves.includes(id)) saves = saves.filter((x) => x !== id);
    else { const own = saves.filter((x) => h.items.some((it) => it.id === x)); if (own.length >= run.pick.n) saves = saves.filter((x) => x !== own[0]); saves.push(id); }
    showPick();
  }
  // ---------- 런 진행 ----------
  function leaveRun() {
    token++; // 진행 중이던 전투 루프를 멈춘다
    run = null;
    peek = null; modalKeep = null; askRetreat = false; walking = false; keyWalk = 0; logLines = []; shown = null;
    YD.cut.stop(); YD.fight.close(); // 싸우는 도중에 떠나도 전투 화면이 남지 않게
    for (const k in els) delete els[k];
    $('units').innerHTML = '';
    if (YD.ropeUI) YD.ropeUI.sync(); if (YD.dreamUI) YD.dreamUI.sync(); // 굴과 꿈 화면을 걷는다
  }
  function startRun(next) {
    leaveRun();
    run = next;
    const fresh = run.phase === 'battle' && run.battle && !run.battle.round && inTown(); // 레이드처럼 곧바로 싸우는 곳: 먹이 다 덮일 때까지 마을 화면을 그대로 둔다 (fight-ui.js가 바꾼다)
    if (fresh) document.body.classList.add('cutin'); else document.body.dataset.mode = 'run'; YD.guildUI.plant();
    closeModal();
    keep();
    refresh();
    if (run.pick) showPick(true);
    else if (run.phase === 'room') { const now = run; if (run.walked) toast('탐험을 이어 간다'); else setTimeout(() => { if (run === now && !run.rope && run.phase === 'room' && !run.walked) toast('지도의 방이나 방향 단추를 눌러 이동하세요'); }, 2900); X().guard(); }
    else enter(true);
    if (run.phase === 'room' && !run.walked) placeCard();
  }
  // 던전에 들어설 때 어디까지 내려왔는지 크게 한 번 보여 준다
  function placeCard() {
    const f = D.FLOOR[run.expedition], old = document.querySelector('.placecard'); if (old) old.remove(); if (!f || run.well) return;
    $('toast').className = ''; // 마을에서 띄운 안내가 남아 가리지 않게
    const el = document.createElement('div'); el.className = 'placecard'; el.innerHTML = `<small>봉인의 틈 ${f}</small><b>${D.EXPEDITIONS[run.expedition].name}</b>`;
    document.body.append(el); setTimeout(() => el.remove(), 3000);
  }
  function enter(resumed) { // 지금 국면에 맞는 화면을 연다
    if (run.phase === 'battle') { if (!resumed && (run.rover || run.raid)) toast(run.rover ? '이 방의 주인이 아닌 놈이 들어와 있다. 언제든 달아날 수 있다.' : '야영 중에 습격당했다!'); battleLoop(resumed); }
    else if (run.phase === 'event') showEvent();
    else if (run.phase === 'reward') showReward();
    else if (run.phase === 'end') showEnd();
  }
  function arrived() {
    if (run.phase === 'walk') { keep(); return YD.hands.spotted(run); } // 함정이나 물건이 눈에 들어왔다. 걸음은 이어진다
    walking = false; keyWalk = 0;
    keep();
    refresh();
    if (run.phase === 'room' && run.scouted) toast(`정찰: 앞에 있는 것 ${run.scouted}가지를 알아냈다`);
    if (run.phase === 'room') X().news(run);
    if (run.event && run.event.result && run.event.result.sprung) { S.play('trap'); FX.quake($('stage'), true); }
    enter();
  }
  // 사건·전투를 마친 뒤: 통로였다면 계속 걷고, 목표였다면 알려 준다
  function moveOn() {
    walking = false;
    refresh();
    if (X().guard()) return; // 배낭이 넘쳤으면 버릴 것부터 고른다
    X().news(run);
    if (run.phase === 'event') return showEvent(); // 배가 고파졌다
    if (run.rope && run.goal && !run.rope.told) { run.rope.told = true; keep(); toast(run.nail ? '못을 박았다! 마을로 돌아가면 보수를 받는다. 더 둘러봐도 된다.' : '길을 뚫었다! 마을로 돌아가면 보수를 받는다. 더 둘러봐도 된다.'); }
    if (run.goal && R.room(run).kind === 'goal' && run.phase === 'room') toast(run.nail ? '못을 박았다! 「귀환」하면 보수를 받는다. 더 둘러봐도 된다.' : '목표를 이뤘다! 「귀환」하면 보수를 받는다. 더 둘러봐도 된다.');
    if (!R.free(run)) enter(); // 야영 습격, 떠돌이 보스가 물러난 뒤의 방
  }
  function travel(to) {
    if (!run || !R.go(run, to)) return;
    S.play('click');
    askRetreat = false; peek = null;
    walking = false; // 걷는 것은 손으로: 꾹 누르거나, 키를 누르거나, 「전진」
    keep();
    refresh();
  }

  let last = 0, lastStress = '', lastStep = -1;
  function frame(t) {
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const way = keyWalk || YD.hands.push || (walking ? 1 : 0), go = run && run.phase === 'walk' && way && $('modal').hidden;
    if (go && way < 0 && walking) walking = false;
    $('units').classList.toggle('back', !!go && way < 0);
    $('units').classList.toggle('walking', !!go);
    if (go) {
      const done = R.walk(run, way * dt * WALK_SPEED * (YD.lab.atTrap(run) ? 1 : speed));
      drawTop();
      const s = run.party.map((h) => Math.round(h.stress)).join();
      if (Math.floor(run.pos) !== lastStep) { lastStep = Math.floor(run.pos); drawMap(); }
      if (s !== lastStress) { lastStress = s; syncUnits(); }
      if (done) arrived();
    }
    if (!inTown() && !(run && run.rope && document.body.classList.contains('roping'))) { YD.scene.draw(run, t); YD.hands.frame(run); }
    requestAnimationFrame(frame);
  }

  // ---------- 입력 ----------
  // 새 이야기 고르기 창에서 정한 대로 시작한다
  function begin(mode, slot) {
    leaveRun(); modalKeep = null; closeModal();
    YD.townUI.fresh(fixedSeed() || Math.floor(Math.random() * 1e9) + 1, mode, slot);
  }
  const ACTIONS = {
    title() { if (run && R.free(run)) keep(); modalKeep = null; showTitle(); },
    grab() { YD.gear.grab(run, saves); keep(); closeModal(); refresh(); if (run.phase === 'end') showEnd(); else toast(run.delve ? '들어온 문 앞으로 물러났다. 어둠이 아직도 우리를 보고 있다.' : run.rope ? '밧줄 쪽으로 물러났다. 어둠이 아직도 우리를 보고 있다.' : '앞 방으로 물러났다. 숨 좀 돌리고 다시 가면 된다.'); },
    home() { leaveRun(); closeModal(); YD.townUI.show(); },
    retreat() {
      if (!askRetreat && !run.goal) { askRetreat = true; walking = false; drawPanel(); return; }
      askRetreat = false;
      if (R.retreat(run)) showEnd();
    },
    help: showHelp, closeHelp,
    walk() { askRetreat = false; walking = !walking; drawPanel(); },
    log() { over(YD.bookUI.record(logLines.slice(-400).map((x) => ({ text: nick(x.text), tone: x.tone })), run), 'full'); },
    continue() { R.continueEvent(run); keep(); closeModal(); moveOn(); },
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-do],[data-go],[data-skill],[data-arm],[data-swap],[data-item],[data-choice],[data-reward],[data-save],.unit,[data-look]');
    if (TOUCH && !(t && t.dataset.item)) asked = '';
    if (!t) {
      const tip = TOUCH && e.target.closest('[title]');
      if (tip && tip.getAttribute('title')) toast(tip.getAttribute('title'));
      return;
    }
    const d = t.dataset;
    if (d.save) { S.play('click'); toggleSave(d.save); }
    else if (d.do) { S.play('click'); ACTIONS[d.do](); }
    else if (d.go !== undefined) travel(+d.go);
    else if (d.skill) { peek = { skill: d.skill }; drawDetail(); }
    else if (d.arm) { // 장비 이름: 능력과 이력을 모두 펼친다
      const it = (run.party.find((h) => h.uid === shown) || { gear: {} }).gear[d.arm];
      S.play('click');
      if (it) YD.gearUI.open(it.id);
      else { peek = { arm: d.arm }; drawDetail(); }
    }
    else if (d.swap !== undefined) { if (R.swapParty(run, +d.swap)) { keep(); S.play('click'); refresh(); } }
    else if (d.item && TOUCH && asked !== d.item) { asked = d.item; toast(`${D.ITEMS[d.item].name}: ${D.ITEMS[d.item].desc}. 다시 누르면 사용`); }
    else if (d.item) { asked = ''; const r = R.useItem(run, d.item); toast(r.text); if (r.ok) { keep(); S.play('use/' + d.item); refresh(); } }
    else if (d.choice !== undefined) {
      if (D.EVENTS[run.event.id].scene) { // 2부의 끝: 이야기가 던전 안에서 나온다
        const c = YD.townUI.campaign, now = run;
        S.play('click'); closeModal();
        YD.chapterUI.open(YD.part2.scene(c, run), false, () => { if (run !== now) return; YD.part2.finish(c, run); keep(); showEnd(); });
        return;
      }
      const q = run.quest || {}, n = q.n, lost = q.found;
      if (R.chooseEvent(run, +d.choice)) { YD.restUI.done(); keep(); S.play(q.found && !lost ? 'rescue' : q.n > n ? (q.kind === 'light' ? 'ember' : 'shard') : 'click'); refresh(); showEvent(); }
    }
    else if (d.reward !== undefined) { if (R.pickReward(run, d.reward === 'silver' ? 'silver' : +d.reward)) { keep(); S.play('click'); if (run.phase === 'reward') showReward(); else leaveField(); } }
    else if (d.uid && !inBattle()) { if (run.party.some((h) => h.uid === d.uid)) { shown = d.uid; peek = null; S.play('click'); syncUnits(); drawPanel(); } }
  });
  document.addEventListener('pointerover', (e) => {
    if (!run || inTown()) return;
    const t = e.target.closest('[data-skill],[data-arm],.unit,[data-look]');
    const nextPeek = !t ? null : t.dataset.arm ? { arm: t.dataset.arm } : t.dataset.skill ? { skill: t.dataset.skill } : t.dataset.look ? { uid: t.dataset.look } : { uid: t.dataset.uid };
    if (JSON.stringify(nextPeek) !== JSON.stringify(peek)) {
      peek = nextPeek;
      drawDetail();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('modal').hidden) { if (e.key === 'Escape' && $('modal').querySelector('[data-do=closeHelp]')) closeHelp(); return; }
    if (!run || inTown()) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.go !== undefined && e.target.tagName !== 'BUTTON') { e.preventDefault(); travel(+e.target.dataset.go); return; }
    const dir = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[e.code];
    if (run.phase === 'room' && dir) { e.preventDefault(); if (!e.repeat) { const w = R.exits(run).find((x) => x.dir === dir); if (w) travel(w.to); } return; }
    if (run.phase === 'walk' && (dir === 'right' || dir === 'left')) { e.preventDefault(); if (!e.repeat) { keyWalk = dir === 'right' ? 1 : -1; walking = false; drawPanel(); } return; }
  });
  document.addEventListener('keyup', (e) => { if (['ArrowRight', 'KeyD', 'ArrowLeft', 'KeyA'].includes(e.code)) keyWalk = 0; });
  window.addEventListener('blur', () => (keyWalk = 0));
  window.addEventListener('pagehide', () => { if (run && R.free(run)) keep(); }); // 걷던 자리
  $('menuBtn').onclick = (e) => e.currentTarget.setAttribute('aria-expanded', e.currentTarget.parentNode.classList.toggle('open')); // 휴대폰에서만 보인다
  document.addEventListener('click', (e) => { const n = $('menuBtn').parentNode; if (n.classList.contains('open') && (!n.contains(e.target) || e.target.closest('#helpBtn, #titleBtn, #setBtn'))) { n.classList.remove('open'); $('menuBtn').setAttribute('aria-expanded', 'false'); } });
  $('helpBtn').onclick = () => { if (!$('modal').querySelector('[data-do=closeHelp]')) showHelp(); };
  if (YD.phone.full) { document.documentElement.classList.add('canfull'); $('fullBtn').onclick = YD.phone.full; }
  $('speedBtn').onclick = (e) => { setSpeed(speed === 1 ? 2 : 1); };
  function setSpeed(n) { FX.speed = speed = n; $('speedBtn').textContent = `속도 ${n}×`; try { localStorage.setItem('jeonseol.speed', n); } catch (e) { /* 저장 불가 */ } }
  try { if (localStorage.getItem('jeonseol.speed') === '2') setSpeed(2); } catch (e) { /* 저장 불가 */ }
  $('setBtn').onclick = () => YD.settings.open(); YD.settings.apply();

  // 걷던 것을 멈춘다. 꾹 누르기가 쓴다
  function halt() { if (walking || keyWalk) { walking = false; keyWalk = 0; if (run) drawPanel(); } }
  YD.ui = { enter, goHome: () => { if (R.retreat(run)) { $('toast').className = ''; showEnd(); } }, tags, log: () => ACTIONS.log(), logPush: (e) => logLines.push(e), travel, halt, begin, showTitle, keep, refresh, showEvent, moveOn, get shown() { return shown; }, startRun, toast, modal, over, closeModal, light: drawTop, toReward: (again) => showReward(again), stressPips, help: showHelp, leave: leaveRun, get speed() { return speed; }, get run() { return run; } };
  showTitle();
  requestAnimationFrame(frame);
})(window);
