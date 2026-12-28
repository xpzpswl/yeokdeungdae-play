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
  let sel = null; // { id, targets, i } 선택한 기술과 대상
  let awaiting = null; // 플레이어 입력을 기다리는 resolve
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
    $('light').title = `${L.name}(${L.info}). 등불이 밝을수록 안전하고 기습하기 쉽다. 어두울수록 적이 강해지지만 치명타와 보상이 늘어난다.`;
    document.querySelectorAll('.gauge i').forEach((i) => (i.style.width = run.light + '%'));
    document.body.dataset.light = L.tone;
  }
  function drawRelics() {
    const signs = [];
    if (run.omen && run.omen !== 'clear') signs.push([Lab.OMENS[run.omen].icon, `오늘의 조짐 「${Lab.OMENS[run.omen].name}」: ${Lab.OMENS[run.omen].desc}`]);
    if (run.camp && run.camp.left > 0) signs.push(['campfire', `모닥불의 기운: ${Object.keys(run.camp.mod).map((k) => `${MOD[k]} +${run.camp.mod[k] < 1 ? Math.round(run.camp.mod[k] * 100) + '%' : run.camp.mod[k]}`).join(', ')} (남은 전투 ${run.camp.left})`]);
    if (run.bless) signs.push(['oath', `${run.bless.name}의 가호: ${run.bless.text}`]);
    $('relics').innerHTML = `<b class="silver">${YD.art.icon('silver')}+${run.silver}</b>` + signs.map(([k, t]) => `<span class="omen" tabindex="0" title="${esc(t)}">${YD.art.icon(k)}</span>`).join('') + run.relics.map((id) => `<span tabindex="0" title="${esc(`${D.RELICS[id].name}: ${D.RELICS[id].desc}`)}">${YD.art.icon(id)}</span>`).join('');
  }

  // ---------- 지도: 방을 눌러 이동한다 ----------
  const KIND = {
    start: ['입구', 'move'], goal: ['목표', 'latch'], battle: ['전투', 'slash'], elite: ['강적', 'reap'], event: ['사건', 'shine'], rest: ['쉼터', 'ember'], empty: ['빈 방', ''],
  };
  const nameOf = (s) => (s.id === 'boss' ? '심부' : !s.known ? '모르는 방' : s.id === 'g_pile' && !s.done ? '두고 온 유품' : s.quest && !s.done ? '임무' : s.secret && !s.done ? '비밀 방' : s.nem && !s.done ? '숙적' : s.thief && !s.done ? '빼앗은 자' : s.done && s.kind !== 'start' ? '지나온 방' : KIND[s.kind][0]);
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
      const o = sel && sel.targets.includes(u.uid);
      const picked = o && (sel.aoe || sel.targets[sel.i] === u.uid);
      el.className = `unit ${u.side} ${u.boss || (kin.big && !kin.still) || size > 1 ? 'boss' : ''} ${size > 1 ? 'wide' : ''} ${u.body && u.boss ? 'hulk' : ''} ${b && Lab.hidden(b, u) ? 'hid' : ''} ${u.nem && !u.corpse ? 'nem' : ''} ${u.mutant ? 'odd odd-' + u.mutant : ''} ${u.door ? 'door' : ''} ${u.corpse ? `corpse rot-${u.corpse}` : ''} ${o ? 'target' : ''} ${picked ? 'picked' : ''} ${sel && !o ? 'dimmed' : ''} ${b && b.active === u.uid ? 'active' : ''} ${u.st.stun ? 'stunned' : ''} ${u.st.mask ? 'masked' : ''} ${el.dataset.fx || ''}`;
      const q = (c) => el.querySelector(c);
      q('.rank').textContent = size > 1 ? `${rank}–${rank + size - 1}` : rank;
      q('.nm').textContent = u.corpse ? '시체' : u.title || u.name;
      q('.nm').classList.toggle('long', u.side === 'foe' && q('.nm').textContent.length > 6);
      q('.hp i').style.width = (u.hp / u.maxHp) * 100 + '%';
      q('.hp span').textContent = u.door && b ? `버팀 ${B.grit(b, u)}%` : `${u.hp}/${u.maxHp}`;
      if (u.side === 'hero') {
        q('.pipbar').outerHTML = stressPips(u.stress);
      }
      if (u.side === 'hero' || u.thief && run.thief) q('.arm-b').innerHTML = u.side === 'hero' ? YD.arms.badge(u) : YD.arms.stolen(run.thief.it);
      q('.tags').innerHTML = tags(u).map(([t, c]) => `<b class="${c}">${t}</b>`).join('');
      const head = q('.head');
      el.classList.toggle('chosen', !b && u.uid === shown);
      if (o) { head.innerHTML = previewText(b, u); cutBar(el, b, u); }
      else head.innerHTML = u.charging && !u.charging.broken ? chargeText(u) : noteText(b, u);
      el.setAttribute('aria-label', `${u.name}, ${rank}열, 체력 ${u.hp}/${u.maxHp}${o ? ', 선택 가능한 대상' : ''}`);
      el.tabIndex = o || !b ? 0 : -1;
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
    if (u.corpse) return [[u.corpse > 2 ? '길을 막는다' : u.corpse > 1 ? '악취 · 2라운드 뒤 터짐' : '다음 라운드에 터짐', u.corpse > 1 ? '' : 'bad']];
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
  // 맞거나 나았을 때 체력 막대가 어디까지 달라지는지
  const total = (p) => (p.dmg ? p.dmg.map((n) => n * (p.hits || 1)) : null);
  function cutBar(el, b, u) {
    const p = B.preview(b, B.activeUnit(b), u, sel.id), d = total(p), [a, s] = el.querySelectorAll('.cut'), pc = (n) => (Math.max(0, Math.min(u.maxHp, n)) / u.maxHp) * 100 + '%';
    const put = (c, from, to, cls) => { c.className = `cut ${cls}`; c.style.left = pc(from); c.style.width = `calc(${pc(to)} - ${pc(from)})`; };
    if (d) { put(a, u.hp - d[1], u.hp, ''); put(s, u.hp - d[0], u.hp, 'sure'); }
    else if (p.heal) { put(a, u.hp, u.hp + p.heal[1], 'heal'); put(s, 0, 0, 'sure'); } else { put(a, 0, 0, ''); put(s, 0, 0, 'sure'); }
  }
  function previewText(b, u) {
    const s = Lab.tuned(run, B.activeUnit(b), sel.id);
    const p = B.preview(b, B.activeUnit(b), u, sel.id);
    const bits = [], d = total(p);
    if (d && u.side === 'foe' && !u.corpse && d[1] >= u.hp) bits.push(d[0] >= u.hp ? '<b class="kill">처치</b>' : '<b class="kill may">처치 가능</b>');
    if (p.dmg) bits.push(`${p.dmg[0]}–${p.dmg[1]}${p.hits > 1 ? ` ×${p.hits}` : ''}`, `<small>명중 ${p.hit}%${(p.effects || []).slice(0, 1).map(([n, v]) => ` · <i>${n} ${Math.round(v)}%</i>`).join('')}</small>`);
    if (p.heal) bits.push(`회복 ${p.heal[0]}–${p.heal[1]}`);
    if (p.stress) bits.push(`스트레스 ${p.stress > 0 ? '+' : '−'}${Math.abs(p.stress)}`);
    if (s.light > 0) bits.push(`등불 +${s.light}`);
    if (s.buff && s.side === 'ally') bits.push('강화');
    if (s.guard) bits.push('대신 막기');
    if (s.swap) bits.push('자리 교환');
    if (s.side === 'self') bits.push('다시 눌러 사용');
    return `<div class="preview">${bits.map((x) => `<div>${x}</div>`).join('')}</div>`;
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
    el.innerHTML = `<b title="라운드">${Math.max(1, b.round)}</b>` + (b.active ? chip(b.active, true) : '') + b.queue.map((q) => chip(q.uid)).join('');
  }

  // ---------- 하단: 왼쪽 인물 / 가운데 기술 / 오른쪽 정보 ----------
  let shown = null; // 하단에 보여 주는 영웅의 uid
  function drawPanel() {
    if (!run || !run.party.length) { $('panel').innerHTML = ''; return; }
    const b = inBattle() ? run.battle : null, u = b && B.activeUnit(b);
    const mine = !!(u && u.side === 'hero' && awaiting);
    if (u && u.side === 'hero') shown = u.uid;
    const h = run.party.find((x) => x.uid === shown) || run.party[0];
    shown = h.uid;
    const can = R.free(run);
    const right = b ? '<div id="detail"></div><div id="info"></div>' : `<div id="map"></div>
      <div class="supply ${X().bagButton(run) ? 'withbag' : ''}">${E.OLD.map((id) => `<button type="button" data-item="${id}" aria-disabled="${!!R.itemBlocked(run, id)}" title="${D.ITEMS[id].name}: ${D.ITEMS[id].desc}">${YD.art.icon(id)}<b>${run.items[id]}</b><small>${D.ITEMS[id].desc.replace(/^최\S+ (부상자 )?/, '')}</small></button>`).join('')}
      ${X().bagButton(run)}<button type="button" class="home ${run.goal ? 'main' : ''}" data-do="retreat" ${can ? '' : 'disabled'}><b>${askRetreat ? '정말?' : '귀환'}</b><small>${askRetreat ? '다시 누르기' : run.well ? '올라가기' : run.goal ? '보수 받기' : '보수 포기'}</small></button></div>`;
    $('panel').innerHTML = `${heroSheet(b, h, mine, can)}<div class="deck">${skillRow(b, h, mine)}</div><div class="side">${right}</div>`
      + (b ? '' : run.phase === 'walk' ? `<button type="button" id="walkBtn" data-do="walk">${walking ? '멈추기 ■' : '전진 ▶'}<small>꾹 누르기 · ← → 키</small></button>` : wayButtons());
    if (!b) drawMap();
    drawDetail();
  }
  // 전투 밖에서도 같은 계산식을 쓰기 위한 빈 전투
  const calm = () => ({ run, heroes: run.party, foes: [] });
  function heroSheet(b, h, mine, can) {
    const bb = b || calm(), u = Object.assign({}, h, { st: h.st.mods ? h.st : { mods: [], dots: [], mark: 0 } });
    const i = run.party.indexOf(h);
    const cells = [['치명', Math.round(D.HEROES[h.key].crit + B.stat(bb, u, 'crit') + B.lightOf(run.light).crit) + '%'], ['속도', B.stat(bb, u, 'speed')], ['회피', B.stat(bb, u, 'dodge')], ['방어', Math.round(B.stat(bb, u, 'prot') * 100) + '%']];
    return `<div class="sheet"><div class="pic" data-look="${h.uid}" title="${b ? '' : `${h.name}, ${h.role}`}">${YD.art.head(h)}<em class="rank">${i + 1}</em>${HU.level(run, h)}</div>
      <div class="id"><h2>${h.name}</h2><small>${h.role}</small>
      <p class="vit"><span class="v-hp">체력 <b>${h.hp}/${h.maxHp}</b></span><span class="v-st">스트레스 <b>${Math.round(h.stress)}</b></span></p></div>
      <dl>${cells.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="order">${b ? (mine ? `<button type="button" class="flee" data-do="flee" title="주사위 둘을 굴려 7 이상이면 달아난다. 10 이상이면 유품을 두 배로 챙긴다">퇴각<i> 주사위</i> ${Lab.fleeOdds(b) || b.enc.flee || D.RULES.fleeChance}%</button>${X().bagButton(run)}${sel ? `<button type="button" data-do="cancel">취소${TOUCH ? '' : ' (Esc)'}</button>` : ''}` : '')
        : `<button type="button" data-swap="${i}" ${can && i + 1 < run.party.length ? '' : 'disabled'}>◀ 뒤로</button><button type="button" data-swap="${i - 1}" ${can && i > 0 ? '' : 'disabled'}>앞으로 ▶</button>`}</div></div>`;
  }
  const skillKeys = (h) => B.skillsOf(h).concat(Lab.extras(h), D.COMMON, Lab.ultOf(run, h) || []); // 맨 끝이 비장의 한 수
  function skillRow(b, h, mine) {
    const rank = run.party.indexOf(h) + 1, keys = skillKeys(h), own = B.skillsOf(h);
    const u = Object.assign({}, h, { st: h.st.mods ? h.st : { mods: [], dots: [], mark: 0 } });
    const gain = (s) => (b && !s.common && !s.ult ? gainOf(b, u, s) : '');
    const btn = (id) => {
      const s = D.SKILLS[id], full = s.ult && (run.rush || 0) >= Lab.FULL, ok = mine ? B.options(b, h, id).ok : s.ult ? full : s.from.includes(rank);
      const left = s.uses ? s.uses - ((h.used && h.used[id]) || 0) : 0;
      return `<button type="button" class="skill ${s.common ? 'common' : ''} ${s.ult ? 'ult' : ''} ${s.evo ? 'evk evo-' + s.evo : ''} ${full ? 'full' : ''} ${sel && sel.id === id ? 'sel' : ''}" data-skill="${id}" aria-disabled="${!ok}" aria-label="${s.name}">
        <span class="ic">${YD.art.icon(id)}<kbd>${keys.indexOf(id) + 1}</kbd>${s.uses ? `<em>${left}</em>` : ''}${gain(s)}${s.ult ? `<u title="기세 ${run.rush || 0} / ${Lab.FULL}"><i style="width:${run.rush || 0}%"></i></u>` : ''}</span><b>${s.name}</b></button>`;
    };
    return YD.arms.deck(h, own, keys.slice(own.length), btn, { cls: mine ? '' : 'idle', dmg: B.damageRange(b || calm(), u, NEUTRAL, { mod: 0 }) });
  }
  // 기술 그림 귀퉁이에 적는 값: 피해나 회복
  function gainOf(b, u, s) {
    if (B.attacks(s)) return `<i class="val">${B.damageRange(b, u, NEUTRAL, s).join('–')}</i>`;
    return s.heal ? `<i class="val v-heal">+${s.heal.join('–')}</i>` : '';
  }
  function summary(b, u, s) {
    if (B.attacks(s)) return `피해 ${B.damageRange(b, u, NEUTRAL, s).join('–')}${s.hits ? ` ×${s.hits}` : ''}`;
    if (s.free) return '차례를 쓰지 않는다';
    if (s.riposte) return '도발 · 되받아치기';
    if (s.heal) return `회복 ${s.heal.join('–')}`;
    if (s.guard) return `${s.guard}라운드 보호`;
    if (s.mark) return '도발 · 강화';
    if (s.light > 0) return `등불 +${s.light}`;
    if (s.buff && !s.stress) return s.side === 'self' ? '자신 강화' : '전원 강화';
    if (s.stress) return `스트레스 −${-s.stress}`;
    return s.swap ? '한 칸 이동' : '행동하지 않음';
  }
  const NEUTRAL = { side: 'foe', prot: 0, dodge: 0, speed: 0, st: { mods: [], mark: 0 } }; // 단추에 적을 기본 피해용
  function drawDetail() {
    const el = $('detail');
    if (!el || !run) return;
    const b = inBattle() ? run.battle : null, who = !!(b && peek && peek.uid && B.find(b, peek.uid));
    el.hidden = who; $('info').hidden = !who;
    if (who) { drawInfo(); return; }
    const h = run.party.find((x) => x.uid === shown);
    const id = (peek && peek.skill) || (sel && sel.id);
    if (id && h) {
      const s = Lab.tuned(run, h, id), o = b && awaiting ? B.options(b, h, id) : null;
      const eff = [];
      if (s.stun) eff.push(`기절 ${s.stun}%`);
      if (s.bleed) eff.push(`출혈 ${s.bleed[0]}×${s.bleed[1]}턴`);
      if (s.blight) eff.push(`부식 ${s.blight[0]}×${s.blight[1]}턴`);
      if (s.push) eff.push(s.push > 0 ? `밀기 ${s.push}` : `당기기 ${-s.push}`);
      if (s.light < 0) eff.push(`등불 −${-s.light}`);
      if (s.selfMove) eff.push(s.selfMove > 0 ? `${s.selfMove}열 물러남` : `${-s.selfMove}열 앞으로`);
      if (s.uses) eff.push(`전투당 ${s.uses}회`);
      el.innerHTML = `<div class="say-skill"><h3>${s.name}${Lab.on(run, 'train') && h.train && h.train[s.of || id] ? ` <em class="drill">${'◆'.repeat(h.train[s.of || id])}</em>` : ''}</h3><b>${summary(b || calm(), Object.assign({}, h, { st: h.st.mods ? h.st : { mods: [] } }), s)}${s.acc ? ` · 명중 ${s.acc}` : ''}${eff.length ? ' · ' + eff.join(' · ') : ''}</b><p>${o && !o.ok ? `<span class="badtext">${esc(o.reason)}</span>` : s.desc}</p></div>
        <div class="pips"><div><small>쓰는 자리</small><span>${pips(s.from).reverse().join('')}</span></div>${s.side === 'self' ? '' : `<div><small>${s.side === 'foe' ? '닿는 적' : '닿는 동료'}</small><span>${(s.side === 'foe' ? pips(s.ranks, 'foe') : pips(s.ranks).reverse()).join('')}</span></div>`}</div>`;
    } else if (peek && peek.arm && h) el.innerHTML = YD.arms.about(h, peek.arm);
    else { el.innerHTML = `${awaiting ? '<p class="ask">기술을 고르세요</p>' : ''}<div id="log" class="few" data-do="log" role="button" aria-label="전투 기록 모두 보기"></div>`; drawLog(); }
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
    if (u.corpse) { el.innerHTML = `<h3>${u.name}의 시체</h3><p>${u.corpse > 2 ? '아직은 열을 막을 뿐이다. 다음 라운드부터 악취를 풍긴다.' : u.corpse > 1 ? '라운드마다 아군 1·2열의 스트레스가 오른다. 2라운드 뒤에 터진다.' : '다음 라운드에 터져 양옆의 적과 아군 1·2열에 부식을 남긴다.'} 부수면 터지지 않는다.</p>`; return; }
    const target = sel && sel.targets.includes(u.uid), p = target ? B.preview(b, B.activeUnit(b), u, sel.id) : null;
    const pct = (n) => Math.round(n);
    el.innerHTML = `<h3>${u.name} <small>${u.side === 'hero' ? `${u.role} · 스트레스 ${Math.round(u.stress)}` : `체력 ${u.hp}/${u.maxHp}`}</small></h3>
      ${p && p.dmg ? `<p class="odds"><span>명중 <b>${p.hit}%</b></span><span>치명 <b>${p.crit}%</b></span><span>피해 <b>${p.dmg.join('–')}</b></span>${(p.effects || []).map(([n, v]) => `<span>${n} <b>${pct(v)}%</b></span>`).join('')}</p>` : ''}
      <p class="line">${u.side === 'hero' ? `치명 <b>${Math.round(D.HEROES[u.key].crit + B.stat(b, u, 'crit') + B.lightOf(run.light).crit)}%</b> ` : ''}속도 <b>${B.stat(b, u, 'speed')}</b> 회피 <b>${B.stat(b, u, 'dodge')}</b> 방어 <b>${pct(B.stat(b, u, 'prot') * 100)}%</b>${u.side === 'foe' && Lab.on(run, 'f_kin') ? `<span class="kin">${Lab.KINDS[Lab.foeKind(u.key)]}</span>` : ''}</p>
      <div class="res">${[['stun', '기절'], ['bleed', '출혈'], ['blight', '부식'], ['move', '이동']].map(([k, n]) => `<span class="${k}">${n}<b>${B.resist(b, u, k) >= 200 ? '면역' : B.resist(b, u, k) + '%'}</b></span>`).join('')}</div>
      ${p && p.dmg ? '' : `<p class="tip">${u.nem ? `<b class="badtext">숙적</b>: 보통보다 훨씬 질기고 세다. 쓰러뜨리면 현상금 은화 ${Lab.bounty(u.nem)}, 전원 스트레스 −10. ` : ''}${u.side === 'foe' && Lab.study(run, u.key) ? `<b>도감</b>: 이 적에게 피해 +${Math.round(Lab.study(run, u.key) * 100)}%. ` : ''}${u.mutant ? `<b class="badtext">${Lab.MUTANTS[u.mutant].name}</b>: ${Lab.MUTANTS[u.mutant].desc} ` : ''}${u.side === 'foe' ? Lab.foeTip(run, u) : ''}${(u.cracks || []).map((c) => ` <span class="badtext">${D.CRACKS[c].name}: ${D.CRACKS[c].desc}</span>`).join('')}${HU.habitText(run, u)}${u.virtue ? ` ${D.VIRTUES[u.virtue].name}: ${D.VIRTUES[u.virtue].desc}` : ''}${u.temper ? ` 성격 「${D.TEMPERS[u.temper].name}」, 무너지면 「${D.CRACKS[u.fate].name}」이 되기 쉽다.` : ''}${u.side === 'hero' ? ' ' + Lab.about(run, u).map(([n, t]) => `「${n}」 ${t}`).join(' · ') : ''}</p>`}`;
  }
  // 별명이 있는 장비는 별명으로만 적는다
  const nick = (t) => run.party.reduce((s, h) => YD.gear.items(h).reduce((x, it) => (it.nick ? x.split(YD.gear.nameOf(it)).join(`「${it.nick}」`) : x), s), t);
  const logHtml = (l) => l.map((x) => `<div class="${x.tone || ''}">${esc(nick(x.text))}</div>`).join('');
  function drawLog() {
    const el = $('log');
    if (!el) return;
    el.innerHTML = logHtml(logLines.slice(-1)) + '<small>지난 기록 ▸</small>';
  }

  function refresh() { drawTop(); drawRelics(); syncUnits(); drawTurns(); drawPanel(); }

  // ---------- 이벤트 재생 ----------
  function float(uid, text, cls, delay) {
    const el = els[uid];
    if (!el) return;
    if (/^(stress|calm)/.test(cls) && document.body.classList.contains('acting') && !el.classList.contains('star')) return; // 장면 밖 동료의 변화는 끝난 뒤 칸으로 보인다
    const f = document.createElement('div');
    f.className = 'float ' + cls;
    f.textContent = text;
    f.style.left = el.style.left;
    f.style.setProperty('--floor', getComputedStyle($('stage')).getPropertyValue('--floor')); // 장면이 끝나 무대가 돌아가도 숫자는 튀지 않는다
    f.style.animationDelay = delay / speed + 'ms';
    const ms = cls.startsWith('dmg') ? 1700 : 1300;
    f.style.animationDuration = ms / speed + 'ms';
    $('units').appendChild(f);
    setTimeout(() => f.remove(), (ms + 100 + delay) / speed);
  }
  function banner(text, cls) {
    const el = $('banner');
    el.textContent = text;
    el.className = 'show ' + (cls || '');
    clearTimeout(banner.t);
    banner.t = setTimeout(() => (el.className = ''), 1000 / speed);
  }
  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.className = 'show';
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (el.className = ''), 2200);
  }

  async function play(events, tok) {
    if (!events.length) return;
    const act = events.find((e) => e.t === 'act');
    if (act && els[act.uid]) {
      const side = B.find(run.battle, act.uid)?.side;
      banner(act.name, side + (act.ult ? ' ult' : ''));
      if (act.ult) { const s = $('stage').classList; s.add('ulting'); setTimeout(() => s.remove('ulting'), 1700 / speed); S.play('ult'); }
      S.act(act, B.find(run.battle, act.uid));
      if (act.attack) { // 웅크렸다가 → 내지른다. 맞는 순간은 아래에서 이벤트와 함께 온다
        focusOn(act, side, events);
        await sleep(300);
        if (tok !== token) return;
        lunge(act.uid);
        events.filter((e) => e.t === 'join').forEach((e) => lunge(e.uid));
        S.play('swing');
      }
      await sleep(act.attack ? 95 : 260);
      if (tok !== token) return;
    }
    const nth = {}, crit = events.find((e) => e.t === 'hit' && e.crit), blow = act && act.attack && els[act.uid] ? blowOf(act.uid) : null;
    let landed = false, fell = false;
    let moved = false, hold = 0;
    const seen = S.batch(events, blow, run.battle); // 파일로 이미 낸 소리
    const beep = (n) => { if (!seen.has(n)) { seen.add(n); S.play(n); } };
    for (const e of events) {
      if (e.t === 'log') { logLines.push(e); continue; }
      if (e.t === 'round') { banner(e.surprise === 'hero' ? '기습당했다!' : e.surprise === 'foe' ? '기습 성공!' : `라운드 ${e.n}`, e.surprise === 'hero' ? 'foe' : 'round'); logLines.push({ text: `— 라운드 ${e.n} —`, tone: 'dim' }); moved = true; continue; }
      if (e.t === 'dice') { dice(e); S.play(e.ok ? 'mark' : 'miss'); hold = 1600; continue; }
      if (e.t === 'light') { $('light').classList.add('pulse'); setTimeout(() => $('light').classList.remove('pulse'), 500); continue; }
      const d = (nth[e.uid] = (nth[e.uid] || 0) + 1) * 170 - 170;
      if (e.t === 'hit') { float(e.uid, `−${e.n}${e.crit ? '!' : ''}`, e.crit ? 'dmg crit' : 'dmg', d); beep(e.crit ? 'crit' : 'hit'); impact(e, blow, d); if (blow && !landed) { landed = true; FX.camera($('stage'), true, FX.HOLD + (crit ? 450 : 0), !!crit); } }
      if (e.t === 'rush') float(e.uid, '기세 가득!', 'heal', d + 200);
      if (e.t === 'pet') petHop(e.name);
      if (e.t === 'line' && !(crit && e.when === 'crit')) { const tk = tok; setTimeout(() => { if (tk === token) say(e.uid, e.text); }, act && act.attack ? (FX.HOLD + 250) / speed : 0); hold = Math.max(hold, 500); }
      if (e.t === 'miss') { float(e.uid, '빗나감', 'miss', d); beep('miss'); if (blow && els[e.uid]) FX.dodge(els[e.uid], blow.dir); }
      if (e.t === 'heal') { float(e.uid, `+${e.n}`, 'heal', d); beep('heal'); if (els[e.uid]) FX.mend(els[e.uid]); }
      if (e.t === 'stress') { // 한 사람의 변화는 한 번에 더해 보여 준다
        const all = events.filter((x) => x.t === 'stress' && x.uid === e.uid), n = all.reduce((a, x) => a + x.n, 0);
        if (all[0] === e && n) { float(e.uid, `스트레스 ${n > 0 ? '+' : '−'}${Math.abs(n)}`, (n > 0 ? 'stress' : 'calm') + (events.some((x) => x.t === 'hit' && x.uid === e.uid) ? ' over' : ''), d); if (n > 0) beep('stress'); }
      }
      if (e.t === 'shine') { const tk = tok; setTimeout(() => { if (tk === token) { YD.gearUI.shine(e); S.play('perk'); } }, blow ? 350 / speed : 0); hold = Math.max(hold, 500); }
      if (e.t === 'fame' && events.filter((x) => x.t === 'fame').pop() === e) { const tk = tok; setTimeout(() => { if (tk === token) YD.gearUI.fame(e); }, blow ? 650 / speed : 0); if (e.title && e.n === e.max) hold = Math.max(hold, 900); }
      if (e.t === 'status') { float(e.uid, e.text, 'status', d); if (e.text === '끊음!') beep('interrupt'); }
      if (e.t === 'burst' && els[e.uid]) { FX.burst(els[e.uid]); beep('crit'); hold = Math.max(hold, 650); }
      if (e.t === 'door') { float(e.uid, '사경!', 'dmg crit', d); beep('down'); }
      if ((e.t === 'dead' || e.t === 'die') && els[e.uid] && blow) setTimeout(() => { if (tok === token && els[e.uid]) FX.fall(els[e.uid], blow.dir); }, (FX.HOLD - 250) / speed), fell = true;
      if (e.t === 'dead') { float(e.uid, '죽음', 'dmg crit', d); beep('down'); }
      if (e.t === 'say') { say(e.uid, e.text); hold = 700; }
      if (e.t === 'mind') { banner(`${B.find(run.battle, e.uid)?.name || ''}: ${e.good ? '각성' : '붕괴'} 「${e.name}」`, e.good ? 'round' : 'mind'); float(e.uid, e.good ? '각성!' : '붕괴', e.good ? 'heal' : 'stress', d); beep(e.good ? 'win' : 'down'); hold = 900; }
      if (e.t !== 'act') moved = true;
    }
    const most = Math.max(1, ...Object.values(nth));
    if (act && act.attack) { // 맞붙은 장면을 잠깐 보여 준 뒤 제자리로
      if (crit && blow) critical(crit, act.uid, events.find((e) => e.t === 'line' && e.when === 'crit'));
      await sleep(landed ? FX.HOLD + (fell ? 250 : 0) + (crit ? 450 : 0) : 600); // 맞았으면 1초 멈춰 보여 준다
      if (tok !== token) return;
      unfocus();
    }
    drawTop(); syncUnits(); drawTurns(); drawLog();
    await sleep((moved ? 500 + Math.min(3, most) * 110 : act ? 450 : 60) + hold);
  }
  // 공격 장면: 공격자와 대상만 앞으로 끌어와 크게 보여 준다
  function focusOn(act, side, events) {
    $('stage').classList.add('focus');
    document.body.classList.add('acting');
    clearTimeout(toast.t); $('toast').className = ''; // 안내 문구가 장면을 가리지 않게
    const place = (uid, x, cls) => { const el = els[uid]; if (el) { el.style.left = x + '%'; el.classList.add('star', cls); el.dataset.fx = 'star ' + cls; } };
    // 동료가 대신 막았으면 실제로 맞는 사람을 세운다
    const met = [...new Set(events.filter((e) => (e.t === 'hit' || e.t === 'miss') && e.uid !== act.uid).map((e) => e.uid))];
    const dir = side === 'hero' ? 1 : -1;
    const foes = met.length ? met : act.targets || [];
    foes.forEach((uid, i) => place(uid, 50 + dir * (13 + (i * Math.min(14, 40 / foes.length))), 'struck'));
    place(act.uid, 50 - dir * 13, 'windup');
    events.filter((e) => e.t === 'join').forEach((e) => place(e.uid, 50 - dir * 27, 'windup')); // 협공하는 단짝
  }
  // 치명타: 번쩍 멎고, 뒤로 빛살이 터지고, 아래에 친 사람의 얼굴이 가로지른다
  function critical(e, by, line) {
    const hitEl = els[e.uid], from = els[by];
    if (!hitEl) return;
    const counter = e.uid === by, u = from && !counter ? from : null, hero = u ? u.classList.contains('hero') : hitEl.classList.contains('foe');
    FX.crit($('stage'), hitEl, hero);
    const b = $('banner');
    clearTimeout(banner.t);
    b.className = `show critcut ${hero ? '' : 'foe'}`;
    b.innerHTML = `${u ? YD.art.face(B.find(run.battle, by) || u.dataset.key) : ''}<b>치명타!</b>${line ? `<span>${esc(line.text)}</span>` : ''}`;
    banner.t = setTimeout(() => (b.className = ''), (FX.HOLD + 400) / speed);
  }
  function lunge(uid) {
    const el = els[uid];
    if (!el) return;
    el.classList.replace('windup', 'striking');
    el.dataset.fx = 'star striking';
  }
  const blowOf = (uid) => { const u = els[uid], hero = u.classList.contains('hero'); return { dir: hero ? 1 : -1, kind: (hero ? D.HEROES : D.FOES)[u.dataset.key].blow }; };
  function impact(e, blow, delay) {
    const tok = token;
    setTimeout(() => {
      const el = els[e.uid];
      if (!el || tok !== token) return;
      const hero = el.classList.contains('hero');
      if (blow && hero === (blow.dir > 0)) blow = { dir: -blow.dir, kind: 'slash' }; // 되받아친 공격은 반대로 튄다
      FX.reel(el, blow ? blow.dir : hero ? -1 : 1, { crit: e.crit, small: !blow });
      if (!blow) return;
      FX.mark(el, blow.kind, blow.dir, e.crit);
      FX.quake($('stage'), e.crit);
      if (hero) { const s = $('stage').classList; s.remove('ouch'); void $('stage').offsetWidth; s.add('ouch'); }
    }, delay / speed);
  }
  function unfocus() {
    $('stage').classList.remove('focus', 'ouch');
    document.body.classList.remove('acting');
    FX.camera($('stage'), false);
    for (const k in els) {
      els[k].dataset.fx = '';
      els[k].classList.remove('star', 'windup', 'striking', 'struck');
      if (inBattle() && B.find(run.battle, k)) FX.settle(els[k]); // 죽어 사라지는 이는 쓰러진 채로 둔다
    }
  }
  function say(uid, text) {
    if (!els[uid]) return;
    const f = document.createElement('div');
    f.className = 'say';
    f.textContent = text;
    f.style.left = els[uid].style.left;
    $('units').appendChild(f);
    setTimeout(() => f.remove(), 1900 / speed);
  }

  // ---------- 전투 루프 ----------
  async function battleLoop(resumed) {
    const tok = token, b = run.battle;
    logLines = [];
    walking = false; keyWalk = 0;
    refresh();
    banner(b.enc.name, 'round');
    await sleep(900);
    while (tok === token && !b.over) {
      if (resumed && b.active) resumed = false; // 저장된 차례부터 이어 간다
      else { const ev = B.next(b); keep(); await play(ev, tok); }
      if (tok !== token) return;
      const u = B.activeUnit(b);
      if (!u || b.over) continue;
      if (u.side === 'foe') {
        syncUnits(); drawTurns(); drawPanel();
        await sleep(420);
        if (tok !== token) return;
        const ev = B.foeAct(b);
        keep();
        await play(ev, tok);
      } else {
        const events = await new Promise((res) => { awaiting = res; sel = null; peek = null; syncUnits(); drawTurns(); drawPanel(); });
        if (tok !== token) return;
        await play(events, tok);
      }
    }
    if (tok !== token) return;
    await sleep(500);
    if (tok !== token) return;
    R.finishBattle(run);
    keep();
    refresh();
    if (run.pick) showPick(true);
    else if (run.phase === 'end') showEnd();
    else if (run.phase === 'room') toast('앞 방으로 물러났다. 추스르고 다시 갈 수 있다.');
    else { S.play('reward'); showReward(); }
  }

  function chooseSkill(id) {
    if (!awaiting) { peek = { skill: id }; drawDetail(); return; }
    const b = run.battle, u = B.activeUnit(b), o = B.options(b, u, id);
    if (!o.ok) { toast(`${D.SKILLS[id].name}: ${o.reason}`); return; }
    S.play('click');
    if (sel && sel.id === id) { if (sel.aoe || sel.targets.length === 1) return confirm(sel.targets[0]); sel = null; }
    else if (D.SKILLS[id].side === 'self' && !TOUCH) return confirm(u.uid, id);
    else sel = { id, targets: o.targets, aoe: o.aoe, i: 0 };
    peek = null;
    syncUnits(); drawPanel();
  }
  function confirm(uid, id) {
    if (!awaiting) return;
    const r = B.heroAct(run.battle, id || sel.id, uid);
    if (r.error) { toast(r.error); return; }
    keep();
    const res = awaiting;
    awaiting = null; sel = null; peek = null;
    // 수치는 연출이 끝난 뒤 갱신하고, 강조 표시만 먼저 지운다
    for (const k in els) els[k].classList.remove('target', 'picked', 'dimmed');
    drawPanel();
    res(r.events);
  }
  function flee() {
    if (!awaiting) return;
    const r = B.flee(run.battle);
    if (r.error) { toast(r.error); return; }
    keep();
    const res = awaiting;
    awaiting = null; sel = null; peek = null;
    drawPanel();
    res(r.events);
  }
  function cancel() { if (sel) { sel = null; syncUnits(); drawPanel(); } }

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
  function over(html, cls) { if (!$('modal').hidden && !$('modal').querySelector('.gw')) modalKeep = $('modal').innerHTML; modal(html, cls); }
  function closeModal() { $('modal').hidden = true; $('modal').innerHTML = ''; }

  const fixedSeed = () => Number(new URLSearchParams(location.search).get('seed'));
  const showTitle = () => YD.titleUI.show();
  function showHelp() {
    if (!$('modal').hidden) modalKeep = $('modal').innerHTML;
    const touch = TOUCH ? '기술을 누르면 설명이 나오고, 빛나는 대상을 누르면 씁니다. 자신에게 쓰는 기술은 한 번 더 누르세요. 적이나 동료를 누르면 정보가 나옵니다.' : '<kbd>1</kbd>–<kbd>8</kbd> 기술, <kbd>←</kbd> <kbd>→</kbd> 대상, <kbd>Enter</kbd> 사용, <kbd>Esc</kbd> 취소. 마우스로 기술과 대상을 차례로 눌러도 됩니다.';
    const G = YD.gear, part = (t, x) => `<section><h3>${t}</h3><p>${x}</p></section>`;
    modal(`<h2>조작과 규칙</h2><div class="help">
      ${part('무엇을 하나', '던전에서 재료를 모아 장비를 만들고, 더 깊이 내려갑니다. 던전의 주인을 쓰러뜨리면 「보스의 흔적」을 얻고, 셋을 모으면 레이드 보스에게 도전합니다. 전설 장비는 그 재료로만 만듭니다. 정해진 기한은 없습니다.')}
      ${part('장비', `무기는 기술 둘, 방어구는 기술 하나를 줍니다. 영웅과 전설 무기는 기술이 하나 더 있습니다. 무기와 방어구는 계열이 맞아야 장착할 수 있고, 장신구는 누구나 장착합니다. 빈칸은 낡은 기본 장비로 싸웁니다. 등급은 ${G.RARE.map((r) => `<b class="${r.cls}">${r.name}</b>`).join(', ')} 순입니다.`)}
      ${part('계열', Object.values(G.LINES).map((l) => `<b>${l.name}</b> ${l.jobs.map((k) => D.HEROES[k].role).join(', ')}`).join('<br>'))}
      ${part('대장간', '만들 때 종류는 고르고 등급과 옵션은 운입니다. 강화에 실패해도 재료만 잃습니다. 필요 없는 장비는 분해해 쇳조각으로 바꿉니다. 「한꺼번에 분해」는 누군가 써서 이력이 남은 장비와 이름 있는 장비를 남겨 둡니다. 옵션은 하나씩 다시 뽑을 수 있습니다.')}
      ${part('이력과 칭호', `모든 장비에는 1대 사용자부터 누가 쓰다 어떻게 쓰러졌는지 남고, 그 이력이 장비를 바꿉니다. 무엇을 이루어야 바뀌는지는 던전에서 줍는 <b>비전서</b>에 적혀 있습니다. 접두사는 세 쪽, 칭호는 한 쪽입니다. 비전서를 다 모으고 조건을 채우면 「이름 새기는 집」의 노인이 장비를 깨웁니다. 장비는 비전서를 줍기 전에 한 일도 기억합니다. 장비가 떨리면 이미 무언가를 이룬 것입니다. 깨어난 무기는 두 번째 기술이 전용 기술로 바뀝니다. 영웅 등급부터는 「이름 새기는 집」에서 이름을 새깁니다.`)}
      ${part('마지막 기억', `용병이 죽으면 가장 아끼던 장비 한 점에 마지막 기억이 남습니다. 마을에서 어떻게 쓰러졌는지와 어떻게 싸웠는지 가운데 하나만 골라 새깁니다. 장비 하나에 ${YD.memory.MAX}개까지 또렷하고, 넘치면 가장 오래된 기억이 흐려집니다. 두고 온 장비에 남은 기억은 되찾아야 새길 수 있습니다.`)}
      ${part('유품을 차지한 괴물', `장비를 던전에 두고 오면 가장 값진 한 점은 괴물이 차지합니다. 용병을 쓰러뜨린 적의 종류에 따라 괴물이 달라지고, 지도에 얼굴이 보입니다. 이 장비는 사라지지 않지만 싸워 이겨야 되찾습니다. 탐험을 다녀올 때마다 괴물이 강해집니다(${YD.thief.MAX}단계까지). 되찾은 장비는 그 종류의 적에게 피해가 ${Math.round(YD.thief.WON * 100)}% 늘고, 이력에 괴물도 적힙니다. 잃는 것이 없는 쉬움에서는 나오지 않습니다.`)}
      ${part('장비 승급', `+${YD.gear.UP_MAX}까지 강화하고 오래 함께한 장비는 대장간에서 평생 한 번 승급합니다. 필요한 세월은 일반 ${YD.rise.AT[0]}, 고급 ${YD.rise.AT[1]}, 희귀 ${YD.rise.AT[2]}입니다. 승급하면 이름과 이력은 그대로인 채 등급이 오르고, 옵션이 하나 늘고, +${YD.rise.TOP}까지 강화할 수 있습니다. 영웅으로 태어난 장비는 승급하지 않는 대신 타고난 무기 기술이 하나 더 있고, 상위 접두사가 깨어난 채 세월 ${YD.rise.DEEP}을 채우면 노인이 +${YD.rise.BORN}까지 벼립니다. 전설은 레이드에서만 얻습니다.`)}
      ${part('본부의 공동 유산', `오래 싸운 장비를 용병단 본부에 모시면 함께 떠나는 네 명 모두를 돕습니다. 장비의 세월은 돌파, 처치, 거쳐 간 주인, 이룬 유언으로 쌓이고, ${YD.legacy.AT[0]}부터 모실 수 있습니다. ${YD.legacy.AT[1]}과 ${YD.legacy.AT[2]}에서 효과가 커집니다. 효과의 종류는 장비가 겪은 일로 정해지고, 같은 종류는 하나만 듣습니다. 자리는 하나에서 시작해 본부를 넓힐 때마다 하나씩 늘어납니다. 모신 장비는 잃지 않고, 언제든 다시 꺼낼 수 있습니다.`)}
      ${part('아끼는 장비, 꺼리는 장비', `용병마다 성격이 있어서 같은 장비도 다르게 느낍니다. 아끼는 장비를 지니면 스트레스를 덜 받고 명중이 오릅니다. 꺼리는 장비를 지니면 스트레스를 더 받고 명중이 내려갑니다. 꺼리는 장비도 지니고 ${YD.heart.TAME}번 돌파하면 손에 익어 피해가 오릅니다. ${YD.heart.MATE}번 이상 함께 다닌 동료가 떠나며 남긴 장비는 성격과 상관없이 아낍니다. 주인을 넷 이상 떠나보낸 장비는 대부분의 용병이 꺼립니다. 성격은 부두와 대장간에서 볼 수 있습니다.`)}
      ${part('전 주인의 유언', `용병이 죽으면 가장 아끼던 장비에 부탁 하나가 남습니다. 다음 주인이 그 장비를 지니고 이뤄 주면 장비에 작은 힘이 남고, 은화 ${YD.will.PAY.silver}, 남은 불씨 ${YD.will.PAY.spark}, 명성 ${YD.will.PAY.fame}을 얻습니다. 장비를 지닌 용병의 스트레스도 ${YD.will.PAY.calm} 줄어듭니다. 주인이 또 바뀌어도 이룬 만큼은 그대로 남습니다. 이룬 유언의 힘은 장비 하나에 최근 ${YD.will.MAX}개까지 남습니다.`)}
      ${part('장비끼리의 인연', `한 사람이 두 장비를 함께 지니고 탐험을 다녀오면 둘이 가까워집니다. 돌파하면 더 빨리 가까워지고, 친밀도 ${YD.tie.AT[0]}에 짝이 됩니다. 무엇을 함께 겪었는지에 따라 인연의 종류가 정해집니다. 친밀도 ${YD.tie.AT[1]}에 깊은 인연이 되어 효과가 커집니다. 한 사람이 짝을 함께 장착해야 깨어나고, 주인이 바뀌어도 인연은 남습니다. 짝을 빼앗겼다면 남은 장비를 지니고 가세요. 그 괴물에게 피해가 ${Math.round(YD.tie.CALL * 100)}% 늘어납니다.`)}
      ${part('퇴각 주사위', '주사위 둘을 굴려 7 이상이면 달아납니다. 도적이 살아 있으면 +1, 등불이 60 이상이면 +1입니다. 달아날 때 죽은 동료 한 사람마다 장비 1점을 챙기고, 10 이상이면 2점을 챙깁니다. 실패하면 차례를 잃습니다. 이기면 모두 거둡니다.')}
      ${part('전멸', Object.values(YD.camp.MODES).map((m) => `<b>${m.name}</b> ${m.desc}`).join('<br>'))}
      ${part('탐험', '지도에서 이웃한 방을 누르거나 방향키로 갈 길을 고릅니다. 통로에서는 일행의 앞쪽을 꾹 누르면 앞으로, 일행 쪽을 꾹 누르면 뒤로 걷고, 떼면 섭니다. 함정이 빛나도 걸음은 멈춰 주지 않습니다. 손을 떼고 함정을 누르면 풀 수 있고, 못 보고 계속 걸으면 밟습니다. 들고 다니는 장비는 6점까지이고, 넘치면 가장 못한 것이 쇳조각이 됩니다.')}
      <section class="jobhelp"><h3>직업의 손길</h3><p>빈 통로에 놓인 물건은 누르면 쓰고, 그냥 걸으면 지나칩니다. 맞는 직업은 반드시 성공하고, 다른 사람은 45%쯤입니다.</p><ul>${Object.values(Lab.JOBS).map((o) => `<li><b>${D.HEROES[o.job].role}</b> ${o.title}: ${o.gain}<br><small>데려가면 ${Lab.PERK[o.job]}</small></li>`).join('')}${Object.values(Lab.DUOS).map((o) => `<li><b>${o.pair.map((k) => D.HEROES[k].role).join(' + ')}</b> ${o.verb}: ${o.gain}</li>`).join('')}</ul></section>
      ${part('전투', touch)}
      ${part('열과 시체', '1열이 맨 앞이고, 기술마다 쓸 수 있는 열과 닿는 열이 다릅니다. 죽은 적은 시체로 남아 열을 막습니다. 다음 라운드부터 악취로 아군 1·2열의 스트레스를 올리고, 3라운드 뒤에는 터져 양옆의 적과 아군 1·2열에 부식을 남깁니다. 그 전에 부수면 터지지 않습니다. 치명타나 출혈, 부식으로 죽이면 시체가 남지 않습니다.')}
      ${part('사경', `체력이 0이 되면 사경에 듭니다. 움직일 수는 있지만 피해 −${-D.RULES.doorMod.dmg * 100}%, 명중 ${D.RULES.doorMod.acc}, 속도 ${D.RULES.doorMod.speed}이고, 피해를 받을 때마다 죽을 수 있습니다. 버틸 확률은 한 전투에서 첫 번째 사경 ${D.RULES.deathResist[0]}%, 두 번째 ${D.RULES.deathResist[1]}%, 세 번째부터 ${D.RULES.deathResist[2]}%입니다. 조금이라도 치료하면 벗어나지만, 사경에 든 횟수는 전투가 끝날 때까지 남습니다.`)}
      ${part('죽음의 그림자', `사경에 들 때마다 1씩, 한 탐험에 많아야 ${YD.guild.SHADE.trip}까지 쌓이고 마을로 돌아와도 남습니다. 1마다 버틸 확률이 ${YD.guild.SHADE.step}%씩 낮아집니다. 탐험을 한 번 쉬거나 치료소에 맡기면 1 옅어집니다. ${YD.guild.SHADE.ask}가 되면 더는 지울 수 없고 단장이 졸업을 권합니다. 남겠다고 하면 버틸 확률 −${YD.guild.SHADE.deep}%, 피해 +${YD.guild.SHADE.dmg * 100}%이고, ${YD.guild.SHADE.max}이 되면 사경에 드는 순간 죽습니다.`)}
      ${part('단장', `함께 내려간 단장은 살아 있는 동안 모두를 돕습니다. ${Object.keys(YD.guild.LEAD).map((k) => `<b>${YD.gear.LINES[k].name}</b> ${YD.guild.LEAD[k].text.replace('함께 간 모두 ', '')}`).join(', ')}.`)}
      ${part('용병단', `탐험을 돌파하면 명성이 오르고, 이름이 알려질수록 부두에 좋은 용병이 옵니다. 본부에서 쉬는 용병을 파견 보내면 다음 탐험이 끝날 때 돌아옵니다. 맞는 계열이면 ${YD.guild.ODDS[1]}%, 아니면 ${YD.guild.ODDS[0]}%로 성공합니다. 졸업한 용병은 가끔 찾아와 신입 하나를 가르칩니다.`)}
      ${part('스트레스', '100이 되면 대개 붕괴해 멋대로 행동하고, 드물게 각성합니다. 200이 되면 심장마비로 사경에 들며, 이미 사경이면 죽습니다.')}
      ${part('등불', '밝을수록 안전하고 기습하기 쉽습니다. 어두울수록 적이 강해지지만 치명타와 보상이 늘어납니다.')}
      ${part('저장', '마을에서도 탐험과 전투 도중에도 행동마다 자동으로 저장됩니다. 저장 칸은 셋입니다.')}</div>
      <div class="row"><button type="button" class="main" data-do="closeHelp">닫기</button>${YD.townUI.campaign && document.body.dataset.mode ? '<button type="button" data-do="title">타이틀로</button>' : ''}</div>`, 'wide');
  }
  function closeHelp() {
    if (modalKeep) { $('modal').innerHTML = modalKeep; modalKeep = null; } else closeModal();
  }
  function showEvent() {
    const ev = Lab.view(run), r = run.event.result;
    if (r) modal(`${r.sprung ? '<p class="over trapped">함정에 걸렸다!</p>' : ''}<h2>${ev.title}</h2>${r.itch ? `<p class="itch">${esc(r.itch)}</p>` : ''}<p>${r.text}</p>${r.notes.length ? `<ul class="notes">${r.notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}<div class="row"><button type="button" class="main" data-do="continue">계속 내려간다</button></div>`);
    else modal(`${ev.trap ? '<p class="over">함정을 알아챘다</p>' : ''}<h2>${ev.title}${ev.camp ? ` <small class="left">여유 ${'●'.repeat(ev.camp.left)}${'○'.repeat(3 - ev.camp.left)}</small>` : ''}</h2><p>${ev.text}</p>${HU.warn(run)}<div class="choices ${ev.camp ? 'camp' : ''}">${ev.choices.map((c, i) => {
      const no = R.choiceBlocked(run, c);
      return `<button type="button" data-choice="${i}" ${no ? 'disabled' : ''} class="${c.role ? 'by-role' : ''}">${c.role && !no ? YD.art.face(c.role) : ''}<b>${c.role ? `[${D.HEROES[c.role].role}] ` : ''}${c.label}</b><small>${c.hint}${no ? ` (${no})` : ''}</small></button>`;
    }).join('')}</div>${X().toolRow(run)}`, ev.camp ? 'wide' : '');
  }
  const matIcon = (t) => { const k = Object.keys(YD.gear.MAT).find((x) => t.startsWith(YD.gear.MAT[x].name)); return k ? YD.art.icon(YD.gear.MAT[k].ico) : t.startsWith('은화') ? YD.art.icon('silver') : ''; };
  // 주운 장비가 누구에게 가장 도움이 되는지
  function bestFor(it) {
    if (!run.loot.some((x) => x.id === it.id)) return '';
    const l = run.party.filter((h) => YD.gear.fits(h, it)).map((h) => [h, YD.gearUI.diff(h, it)]), score = (d) => d.filter((x) => x[1]).length - d.filter((x) => !x[1]).length;
    if (!l.length) return '<p class="best">이번 출발조에는 쓸 사람이 없다. 마을에서 다른 용병에게 줄 수 있다.</p>';
    const [h, d] = l.sort((a, b) => score(b[1]) - score(a[1]))[0];
    return `<p class="best gr-diff"><b>${h.name}</b>${YD.gearUI.chips(d)}</p>`;
  }
  function showReward() {
    const r = run.reward;
    if (r.gear && !r.seen && r.gear.it.r >= 2) { r.seen = true; keep(); if (YD.gearUI.found(r.gear.it.id)) return; } // 희귀 이상은 먼저 크게 보여 준다
    const back = run.battle && run.battle.id === 'g_thief' && run.thief && run.thief.got ? run.thief.it : null;
    modal(`<h2>고요해졌다</h2>${back ? `<div class="g-found th-back ${YD.gear.RARE[back.r].cls}">${YD.townUI.gi(back)}<span><b>${esc(YD.gear.nameOf(back))}</b> <em>되찾았다</em><small>${YD.thief.kinText(back.log.won)} · 마을에서 장착할 수 있다</small></span></div>` : ''}<p class="gain"><span>${YD.art.icon('silver')}은화 ${r.silver}</span>${r.mats ? String(r.mats).split(', ').map((m) => `<span>${matIcon(m)}${m}</span>`).join('') : ''}${r.sewn ? '<span>봉합사가 만든 붕대 1</span>' : ''}</p>${r.trinket ? `<p class="found">${YD.art.icon(r.trinket)}장신구 <b>「${Lab.TRINKETS[r.trinket].name}」</b>${HU.grade(run, r.trinket)} ${Lab.TRINKETS[r.trinket].desc}. 마을 대장간에서 채울 수 있다.</p>` : ''}${r.gear ? `<div class="g-found ${YD.gear.RARE[r.gear.it.r].cls}">${YD.townUI.gi(r.gear.it)}<span><b>${esc(YD.gear.nameOf(r.gear.it))}</b> <em>${YD.gear.RARE[r.gear.it.r].name}</em><small>${YD.gear.lines(r.gear.it).join(' · ')}</small></span>${run.loot.some((x) => x.id === r.gear.it.id) ? '<button type="button" data-do="seeGear">지금 장착하기</button>' : run.party.some((h) => YD.gear.items(h).some((x) => x.id === r.gear.it.id)) ? '<em>장착했다</em>' : ''}</div>${bestFor(r.gear.it)}${r.gear.broke ? `<p class="itch">가방이 넘쳐 「${esc(YD.gear.nameOf(r.gear.broke))}」${josa(YD.gear.nameOf(r.gear.broke), '을', '를').slice(YD.gear.nameOf(r.gear.broke).length)} 쇳조각으로 바꿨다.</p>` : ''}` : ''}${r.page ? YD.gearUI.pageCard(r.page) : ''}${(r.loot || []).map((k) => `<p class="found">${YD.art.icon(k)}귀중품 <b>「${E.LOOT[k].name}」</b> ${E.LOOT[k].desc}. 마을에서 은화 ${E.LOOT[k].price}에 팔린다.</p>`).join('')}${r.dark ? '<p>어둠 속에서 이겼다. 보상을 하나 더 고를 수 있다.</p>' : ''}
      ${r.slipped ? `<p class="badtext">시체가 하나 모자란다. 「${r.slipped}」… 달아난 모양이다. 다음 탐험에서 다시 만난다.</p>` : ''}<h3 class="pick-h">${r.picks > 1 ? `${r.picks}개 고르기` : '하나 고르기'}</h3><div class="choices three">${r.options.map((o, i) => {
        const d = o.kind === 'relic' ? D.RELICS[o.id] : D.ITEMS[o.id];
        return `<button type="button" data-reward="${i}"><i>${o.kind === 'relic' ? '유물' : `지금 ${run.items[o.id] || 0}개`}</i>${YD.art.icon(o.id)}<b>${d.name}${o.n ? ` ×${o.n}` : ''}</b><small>${d.desc}</small></button>`;
      }).join('')}</div><div class="row"><button type="button" data-reward="silver">대신 은화 ${D.RULES.passSilver}</button></div>`);
  }
  const report = (lines) => (lines.length ? `<ul class="notes two">${lines.map((l) => (l.evo ? YD.gearUI.news(l) : `<li class="${l.bad ? 'badtext' : ''} ${l.text.length > 34 ? 'long' : ''}">${esc(l.text)}</li>`)).join('')}</ul>` : '');
  // 이번 탐험에서 가장 많이 자란 장비
  function grew(c) {
    const G = YD.gear, K = YD.camp, k0 = run.k0 || {}, l = K.all(c).filter((it) => k0[it.id] !== undefined && it.log.kills > k0[it.id]).sort((a, b) => b.log.kills - k0[b.id] - (a.log.kills - k0[a.id]) || 'wac'.indexOf(G.BASES[a.b].slot) - 'wac'.indexOf(G.BASES[b.b].slot) || b.r - a.r), it = l[0];
    if (!it) return '';
    const h = K.holder(c, it.id), n = it.log.who.length;
    return `<button type="button" class="grew ${G.RARE[it.r].cls}" data-gear="${it.id}" data-tab="past">${YD.townUI.gi(it)}<span><b>${esc(G.nameOf(it))}</b><small>이번 탐험에서 처치 <b class="n">${k0[it.id]} → ${it.log.kills}</b></small><small>${n ? `${n}대 사용자 ${esc(it.log.who[n - 1].name)}` : ''}${h ? '' : ' · 주인을 잃었다'}</small></span></button>`;
  }
  // 은화와 재료는 그림과 함께 한 줄로 모은다
  function gains(lines) {
    const is = (t) => /^(재료: |은화 \+\d+)/.test(t), got = lines.filter((l) => !l.evo && !l.bad && is(l.text)), rest = lines.filter((l) => !got.includes(l));
    return [got.length ? `<p class="gain">${got.flatMap((l) => l.text.replace(/^재료: /, '').split(', ')).map((t) => `<span>${matIcon(t)}${esc(t)}</span>`).join('')}</p>` : '', rest];
  }
  // 탐험 하나가 끝났을 때: 결과를 바로 정산·저장하고 보고한다
  function showEnd() {
    walking = false; keyWalk = 0;
    const lines = YD.townUI.settle(run), c = YD.townUI.campaign;
    refresh();
    S.play(run.end === 'lose' ? 'lose' : 'win');
    const raid = run.expedition === 'raid', win = [raid ? '레이드 성공' : '탐험 성공', raid ? '다시 잠들었다' : '심부에서 돌아왔다', raid ? (c.raids === 1 ? '사슬이 떨어지고 숨소리가 멎었다. 그 자리에 심장 조각 하나가 남아 있었다. 칠천 년 전의 무기를 되살릴 수 있는 재료다. 봉인 너머에서는 벌써 다른 것이 뒤척인다.' : '이번에도 쓰러뜨렸다. 다음에는 더 사납게 깰 것이다.') : `「${D.EXPEDITIONS[run.expedition].name}」의 주인을 쓰러뜨렸다.`];
    const [over, title, text] = {
      win,
      clear: run.nail ? (run.nail.k === 'deep' ? ['봉인의 문턱', '나팔이 울린다', '양쪽에서 일어나는 발소리를 등지고 밧줄을 잡았다. 용병단은 서로 등을 밀며 틈을 빠져나왔다.'] : ['못 박기', '숨소리가 가라앉았다', `「${D.EXPEDITIONS[run.expedition].name}」에 봉인의 못을 박고 돌아왔다.`]) : run.well ? ['밑 빠진 우물', '줄을 당겨 올라왔다', `우물에서 ${run.well.fights}번 이기고 돌아왔다.`] : ['탐험 성공', '돌아가는 길을 찾았다', run.quest ? `「${D.EXPEDITIONS[run.expedition].name}」의 임무 ${josa(`「${E.MISSIONS[run.quest.kind].name}`, '」을', '」를')} 마쳤다.` : `${YD.util.josa(`「${D.EXPEDITIONS[run.expedition].name}`, '」을', '」를')} 끝까지 돌파했다.`],
      retreat: ['귀환', '여기까지', ''],
      lose: ['전멸', '아무도 올라오지 않았다', '새벽에 빈 밧줄만 끌어 올렸다. 부두에는 벌써 다음 용병들이 기다린다.'],
    }[run.end];
    modal(`${raid && run.end === 'win' ? '<img class="endpic" src="assets/scene/pro5.jpg" alt="">' : ''}<p class="over">${over}</p><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${grew(c)}${gains(lines)[0]}${report(gains(lines)[1])}<div class="row"><button type="button" class="main" data-do="home">마을로</button></div>`);
  }
  // 달아난 뒤: 죽은 동료의 장비 가운데 무엇을 챙길지
  let saves = [];
  function showPick(fresh) {
    const G = YD.gear, p = run.pick;
    if (fresh) saves = G.best(run);
    modal(`<p class="over">${p.n > 1 ? '크게 성공' : '퇴각 성공'}</p><h2>유품을 챙긴다</h2><p>죽은 동료 한 사람마다 <b>${p.n}점</b>까지. 나머지는 그 자리에 남고, 다시 가서 이기면 거둘 수 있다.</p><div class="g-pick">${p.who.map((h) => `<section><h3>${YD.art.face(h.key)} ${h.name}</h3>${h.items.map((it) => `<button type="button" class="g-row ${saves.includes(it.id) ? 'sel' : ''}" data-save="${esc(it.id)}" aria-pressed="${saves.includes(it.id)}">${YD.townUI.gi(it)}<span><b class="${G.RARE[it.r].cls}">${esc(G.nameOf(it))}</b><small>${G.RARE[it.r].name} · ${G.lines(it).slice(0, 2).join(' · ')}</small></span><em>${saves.includes(it.id) ? '챙긴다' : '두고 간다'}</em></button>`).join('')}</section>`).join('')}</div><div class="row"><button type="button" class="main" data-do="grab">이대로 달아난다</button></div>`, 'wide');
  }
  function toggleSave(id) {
    const h = run.pick.who.find((x) => x.items.some((it) => it.id === id));
    if (saves.includes(id)) saves = saves.filter((x) => x !== id);
    else { const own = saves.filter((x) => h.items.some((it) => it.id === x)); if (own.length >= run.pick.n) saves = saves.filter((x) => x !== own[0]); saves.push(id); }
    showPick();
  }
  // 퇴각 주사위
  function dice(e) {
    const el = document.createElement('div'), pip = (n) => `<i class="d${n}">${'<u></u>'.repeat(n)}</i>`;
    el.className = `g-dice ${e.ok ? 'ok' : 'no'}`;
    el.innerHTML = `<p>${pip(e.d[0])}${pip(e.d[1])}${e.plus ? `<b>+${e.plus}</b>` : ''}</p><strong>${e.sum}</strong><span>${e.great ? '크게 성공! 유품 2점씩' : e.ok ? '퇴각 성공' : '실패. 7 이상이어야 한다'}</span>`;
    $('stage').appendChild(el);
    setTimeout(() => el.remove(), 1900 / speed);
  }

  // ---------- 런 진행 ----------
  function leaveRun() {
    token++; // 진행 중이던 전투 루프를 멈춘다
    run = null;
    awaiting = null; sel = null; peek = null; modalKeep = null; askRetreat = false; walking = false; keyWalk = 0; logLines = []; shown = null;
    unfocus(); // 공격 장면 도중에 떠나도 화면이 어두운 채 남지 않게
    for (const k in els) delete els[k];
    $('units').innerHTML = '';
  }
  function startRun(next) {
    leaveRun();
    run = next;
    document.body.dataset.mode = 'run'; YD.guildUI.plant();
    closeModal();
    keep();
    refresh();
    if (run.pick) showPick(true);
    else if (run.phase === 'room') { toast(run.walked ? '탐험을 이어 간다' : '지도의 방이나 방향 단추를 눌러 이동하세요'); X().guard(); }
    else enter(true);
  }
  function enter(resumed) { // 지금 국면에 맞는 화면을 연다
    if (run.phase === 'battle') { if (!resumed && (run.rover || run.raid)) toast(run.rover ? '방의 주인이 아닌 것이 들어와 있다. 언제든 달아날 수 있다.' : '야영 중에 습격당했다!'); battleLoop(resumed); }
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
    if (!inTown()) { YD.scene.draw(run, t); YD.hands.frame(run); }
    requestAnimationFrame(frame);
  }

  // ---------- 입력 ----------
  // 새 이야기 고르기 창에서 정한 대로 시작한다
  function begin(mode, slot) {
    leaveRun(); modalKeep = null; closeModal();
    YD.townUI.fresh(fixedSeed() || Math.floor(Math.random() * 1e9) + 1, mode, slot);
  }
  const ACTIONS = {
    seeGear() { YD.gearUI.found(run.reward.gear.it.id); },
    title() { if (run && R.free(run)) keep(); modalKeep = null; showTitle(); },
    grab() { YD.gear.grab(run, saves); keep(); closeModal(); refresh(); if (run.phase === 'end') showEnd(); else toast('앞 방으로 물러났다. 추스르고 다시 갈 수 있다.'); },
    home() { leaveRun(); closeModal(); YD.townUI.show(); },
    retreat() {
      if (!askRetreat && !run.goal) { askRetreat = true; walking = false; drawPanel(); return; }
      askRetreat = false;
      if (R.retreat(run)) showEnd();
    },
    help: showHelp, closeHelp, cancel, flee,
    walk() { askRetreat = false; walking = !walking; drawPanel(); },
    log() { over(`<div class="logall">${logHtml(logLines.slice(-80))}</div><div class="row"><button type="button" class="main" data-do="closeHelp">닫기</button></div>`, 'wide'); const l = document.querySelector('.logall'); l.scrollTop = l.scrollHeight; },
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
    else if (d.skill) chooseSkill(d.skill);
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
      if (R.chooseEvent(run, +d.choice)) { keep(); S.play(q.found && !lost ? 'rescue' : q.n > n ? (q.kind === 'light' ? 'ember' : 'shard') : 'click'); refresh(); showEvent(); }
    }
    else if (d.reward !== undefined) { if (R.pickReward(run, d.reward === 'silver' ? 'silver' : +d.reward)) { keep(); S.play('click'); refresh(); if (run.phase === 'reward') showReward(); else { closeModal(); moveOn(); } } }
    else if (d.uid && !inBattle()) { if (run.party.some((h) => h.uid === d.uid)) { shown = d.uid; peek = null; S.play('click'); syncUnits(); drawPanel(); } }
    else if (d.uid && sel) { if (sel.targets.includes(d.uid)) confirm(d.uid); else toast('그 대상은 노릴 수 없다'); }
  });
  document.addEventListener('pointerover', (e) => {
    if (!run || inTown()) return;
    if (TOUCH && sel) return; // 대상을 고르는 중에는 누르는 것이 곧 결정
    const t = e.target.closest('[data-skill],[data-arm],.unit,[data-look]');
    const nextPeek = !t ? null : t.dataset.arm ? { arm: t.dataset.arm } : t.dataset.skill ? { skill: t.dataset.skill } : t.dataset.look ? { uid: t.dataset.look } : { uid: t.dataset.uid };
    if (JSON.stringify(nextPeek) !== JSON.stringify(peek)) {
      peek = nextPeek;
      const at = sel && !sel.aoe && peek && peek.uid ? sel.targets.indexOf(peek.uid) : -1;
      if (at >= 0 && at !== sel.i) { sel.i = at; syncUnits(); } // 가리킨 대상이 곧 고른 대상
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
    if (!awaiting) return;
    if (/^[1-8]$/.test(e.key)) {
      if (e.repeat) return; // 누르고 있어도 한 번만
      const u = B.activeUnit(run.battle);
      const id = skillKeys(u)[e.key - 1];
      if (id) chooseSkill(id);
    } else if (e.key === 'Escape') cancel();
    else if (sel && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      // 화면의 왼쪽→오른쪽 순서로 이동
      const cur = sel.targets[sel.i];
      const order = sel.targets.slice().sort((a, b) => parseFloat(els[a].style.left) - parseFloat(els[b].style.left));
      const k = (order.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length;
      sel.i = sel.targets.indexOf(order[k]);
      e.preventDefault();
      peek = null;
      syncUnits(); drawDetail();
    } else if (sel && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) confirm(sel.targets[sel.i]); }
  });
  document.addEventListener('keyup', (e) => { if (['ArrowRight', 'KeyD', 'ArrowLeft', 'KeyA'].includes(e.code)) keyWalk = 0; });
  window.addEventListener('blur', () => (keyWalk = 0));
  window.addEventListener('pagehide', () => { if (run && R.free(run)) keep(); }); // 걷던 자리
  $('menuBtn').onclick = (e) => e.currentTarget.setAttribute('aria-expanded', e.currentTarget.parentNode.classList.toggle('open')); // 휴대폰에서만 보인다
  document.addEventListener('click', (e) => { const n = $('menuBtn').parentNode; if (n.classList.contains('open') && (!n.contains(e.target) || e.target.closest('#helpBtn, #titleBtn, #fullBtn'))) { n.classList.remove('open'); $('menuBtn').setAttribute('aria-expanded', 'false'); } });
  $('helpBtn').onclick = () => { if (!$('modal').querySelector('[data-do=closeHelp]')) showHelp(); };
  if (YD.phone.full) { document.documentElement.classList.add('canfull'); $('fullBtn').onclick = YD.phone.full; }
  $('speedBtn').onclick = (e) => { setSpeed(speed === 1 ? 2 : 1); };
  function setSpeed(n) { FX.speed = speed = n; $('speedBtn').textContent = `속도 ${n}×`; try { localStorage.setItem('jeonseol.speed', n); } catch (e) { /* 저장 불가 */ } }
  try { if (localStorage.getItem('jeonseol.speed') === '2') setSpeed(2); } catch (e) { /* 저장 불가 */ }
  $('soundBtn').onclick = S.panel;

  // 걷던 것을 멈춘다. 꾹 누르기가 쓴다
  function halt() { if (walking || keyWalk) { walking = false; keyWalk = 0; if (run) drawPanel(); } }
  YD.ui = { travel, halt, begin, showTitle, keep, refresh, showEvent, moveOn, get shown() { return shown; }, startRun, toast, modal, over, closeModal, toReward: () => showReward(), stressPips, help: showHelp, leave: leaveRun, get speed() { return speed; }, get run() { return run; } };
  showTitle();
  requestAnimationFrame(frame);
})(window);
