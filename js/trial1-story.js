// 첫 장 「첫 번째 장비를 찾던 날」: 배우는 전투 → 검을 뽑는다 → 던전 안에서 장착 → 거인과 싸운다. 규칙은 trial1.js, 전투 화면은 trial1-ui.js
(function () {
  const K = window.TRIAL1_UI.kit, { T, GEAR, HERO, A, app, $, w, snd, icon } = K, el = (c, h) => { const e = document.createElement('div'); e.className = c; e.innerHTML = h || ''; return e; };
  const INNER = new URLSearchParams(location.search).has('story') && parent !== window; // 본 게임 안에서 첫 장만 보여 준다
  const NEW = 'w_great', OLD = 'w_bar';
  // ---------- 대사: [말하는 이, 말, 밝힐 곳]. 말하는 이가 없으면 해설 ----------
  const N = { knight: '로제트', rogue: '핀', archer: '실비', priest: '아네사' };
  const LINES = {
    enter: [['rogue', '으, 신발 속까지 축축해. 이런 데 정말 검이 있어?'], ['knight', '말소리를 낮춰라. 여기에는 지금 우리만 있는 게 아닌 것 같다.'], ['archer', '…앞에 뭔가 있는 것 같아. 네발 달린 짐승인 것 같은데?']],
    hound: [['priest', '단장, 저 짐승이 우리를 본 것 같아요! 침착하게, 연습한 대로만 해요.'], ['knight', '자, 내가 먼저 공격하겠다. 내 방망이의 맛을 보여주지!']],
    seen: [['rogue', '저것 봐, 적이 비틀거려! 이럴 때 공격하면 더 강력한 데미지를 줄 수 있을 것 같아!'], ['archer', '잠깐. 머리 위를 봐, 눈빛이 이번엔 핀을 노리는 것 같은데?', '.un[data-id=hound] .it'], ['priest', '핀! 그 가벼운 외투로 방어부터 해야 할 것 같아요.', '.own[data-own=rogue]'], ['rogue', '방어 말이지? 무슨 이야기인지 모르겠지만… 좋아… 일단 믿어볼게!']],
    parry: [['rogue', '하! 샥 피했지~? 그리고 이거나 먹어!'], ['knight', '적의 강력한 공격을 무력화시키면 우리의 행동력이 늘어난다. 오른쪽 위에 보이나?', '#pow'], ['rogue', '헤헤, 빈틈투성이잖아? 이번 건 좀 많이 아플 거다~!']],
    free: [['archer', '적을 눌러 봐. 무슨 짓을 하려는지 더 자세히 보일 거야.', '.un[data-id=hound] .it'], ['priest', '이제 마음 가는 대로 해 보세요. 행동력이 남아 있는 한 우린 계속 움직일 수 있어요.', '#hand'], ['knight', '할 일을 마쳤다면 차례를 넘겨야 한다.', '#end']],
    won: [['archer', '해… 해치웠…?'], ['rogue', '닥쳐, 그런 말 하지 말라구… 헌데 이상하네? 저만큼 다쳤다면 달아날 법도 한데 말야, 저 녀석 한 발자국도 물러나지 않았어.'], ['priest', '저기 봐요. 무너진 벽 뒤에서 빛이 새어 나와요.']],
    what: [['rogue', '어? 이게 뭐지?'], ['archer', '자, 잠깐! 함부로 만지지 마… 저거, 손도 안 댔는데 떨고 있는 것 같아…'], ['knight', '떠는 거라기보단, 꼭 누군가를 기다리고 있는 것 같군…']],
    worn: [['knight', '가벼워… 처음 잡았는데도, 마치 오랫동안 사용해온 것만 같아…'], ['priest', '날에 이름이 있었네요. 누가 일부러 긁어 지웠어요.'], ['rogue', '그럼 그 밑에 단장 이름을 적으면 되겠네! 이제 단장이 두 번째 주인이잖아?'], ['archer', '다들 조용히 해봐… 땅이… 아직도 흔들리는 것 같지 않아?']],
    giant: [['archer', '땅이 흔들리는 게 아냐… 저 녀석 때문인 것 같은데?'], ['rogue', '저, 저렇게 큰 녀석은 본 적이 없는데?!']],
    fall: [['priest', '실비! …아직 숨이 남아 있어요. 사경을 헤매는 것 같아요!', '.un[data-id=archer] .hp'], ['knight', '아네사, 실비를 치료해줘. 저 상태에서 또 공격당한다면 버틸 수 없을지도 몰라!'], ['priest', '네, 단장. 지팡이에 깃든 힘으로 깨워보겠습니다.', '.own[data-own=priest]']],
    up: [['archer', '…고마워… 덕분에 살았어…!'], ['knight', '다들 집중해! 저 녀석의 몸이 붉게 달아오른 걸 보니, 강력한 공격을 준비하는 것 같아…! 이번에도 핀인 것 같아!', '.un[data-id=giant] .it'], ['knight', '핀, 내 뒤로 와라. 내 갑주로 받아치겠다.', '.own[data-own=knight]']],
    cut: [['archer', '…벤 자리마다 소금이 맺혔어.'], ['priest', '단장! 검이 떨림을 멈췄어요…! 한 번만 더요!']],
    reel: [['rogue', '우와, 저 덩치가 비틀거려! 단장, 지금이야!!'], ['knight', '좋아! 이 검으로 베어버리겠어!!', '.own[data-own=knight]']],
    charge: [['archer', '저 녀석 팔을 치켜들었어… 저걸 맞으면 우린 끝장이야…', '.un[data-id=giant] .it'], ['priest', '제가 저 녀석이 내려치지 못하도록 지팡이로 균형을 무너뜨려 볼게요.', '.own[data-own=priest]']],
    // 쓰러진 사람은 말하지 않는다
    door: (h) => [h.id === 'archer' ? ['knight', `${h.name}! …아직 숨이 있다.`] : ['archer', `${h.name}! …아직 숨이 있어.`], h.id === 'priest' ? ['knight', '사경이다. 또 맞으면 정말 죽을 수도 있다. 아네사, 지팡이로 상처를 여며라.', '.own[data-own=priest]'] : ['priest', '사경이에요. 또 맞으면 정말 죽을 수도 있어요. 지팡이로 상처를 여미면 일어설 수 있어요.', '.own[data-own=priest]']],
    end: [['rogue', '이겼… 이긴 거지? 정말로?'], ['archer', '저 거인… 뭔가 이상해… 쓰러지는 순간까지 우리를 쳐다보지 않았어…'], ['rogue', '그럼 뭘 봤는데?'], ['archer', '(로제트를 바라보며) 그… 검?'], ['knight', '…일단 돌아가자. 마을에 이 검을 아는 사람이 있을지도 몰라.']],
  };
  const PAGES = {
    pro: [['pro9', ['어느 날, 한 사람이 땅에서 낡은 무기를 뽑았다.', '몬스터가 처음으로 물러섰다. 땅이 조금 흔들렸다.']], ['pro11', ['그리고 지금, 몬스터는 해마다 더 사나워지고 있다.', '봉인에 금이 가고 있다. 까닭을 아는 사람은 없다.']], ['', ['<small>첫 장</small>', '<b>첫 번째 장비를 찾던 날</b>']]],
    find: [['pro12', ['무너진 벽 너머에, 검 하나가 꽂혀 있었다.', '진작 녹슬었어야 할 날이 어제 벼린 것처럼 빛났다.']]],
    end: [['', ['사람은 떠날 수 있다. 하지만… 장비는 남아서 주인의 의지를 전한다.', '로제트는 이 검의 두 번째 주인이 되었다.', '하지만 마지막일지는 모른다…']]],
  };
  // ---------- 대화창: 아무 데나 누르면 다음. 다 나오기 전에 누르면 끝까지 보여 준다 ----------
  function talk(key, h) {
    return new Promise((ok) => {
      const list = h ? LINES[key](h) : LINES[key], b = el('', `<div class="ta"><div class="ta-pic"></div><div class="ta-in"><b></b><small></small><p></p></div><i class="ta-nx">▼</i><button type="button">건너뛰기</button></div>`); b.id = 'talk'; app.append(b); app.classList.add('t-talk'); // 모양은 이 이름표로 바꾼다: 「안에 무엇이 있으면」(:has)을 전투판에 걸면 전투 내내 화면 전체를 다시 계산해 느려진다
      let i = -1, t = 0, full = '', last = 0; const p = b.querySelector('p');
      const clear = () => { app.classList.remove('t-own', 't-hand'); document.querySelectorAll('.looked, .saying').forEach((x) => x.classList.remove('looked', 'saying')); };
      const end = () => { clearInterval(t); clear(); b.remove(); app.classList.remove('t-talk'); ok(); };
      const next = () => {
        if (p.textContent.length < full.length) { clearInterval(t); p.textContent = full; b.classList.add('all'); return; }
        if (++i >= list.length) return end();
        const [who, text, look] = list[i]; clear(); const act = /^\(([^)]+)\)\s*/.exec(text); full = act ? text.slice(act[0].length) : text; b.querySelector('small').textContent = act ? act[1] : ''; p.textContent = ''; b.classList.remove('all'); last = Date.now();
        b.querySelector('b').textContent = N[who]; b.querySelector('.ta-pic').innerHTML = `<img src="${A}chars/${who}_idle.webp" alt="">`; const u = K.els[who]; if (u) u.classList.add('saying');
        if (look) { K.lock(false); const l = document.querySelector(look); if (l) { l.classList.add('looked'); if (l.matches('.own')) app.classList.add('t-own'); if (l.id === 'hand') app.classList.add('t-hand'); } }
        clearInterval(t); t = setInterval(() => { p.textContent = full.slice(0, p.textContent.length + 1); if (p.textContent.length >= full.length) { clearInterval(t); b.classList.add('all'); } }, 26 / K.speed);
      };
      b.onclick = (e) => { if (e.target.tagName === 'BUTTON') return end(); if (Date.now() - last < 120 / K.speed) return; snd('sfx_click', 0.25); next(); }; next();
    });
  }
  // 그림 한 장과 글
  function pages(key) {
    return new Promise((ok) => {
      const list = key === 'pro' && INNER ? PAGES.pro.slice(-1) : PAGES[key], b = el('', '<div class="pg-pic"></div><div class="pg-t"></div><i class="ta-nx">▼</i><button type="button">건너뛰기</button>'); b.id = 'page'; app.append(b); let i = -1;
      const end = () => { b.classList.add('bye'); setTimeout(() => b.remove(), 450 / K.speed); ok(); };
      const next = () => {
        if (++i >= list.length) return end(); const [pic, l] = list[i], q = b.querySelector('.pg-pic'), x = el('pg-one'); if (pic) x.style.backgroundImage = `url(${A}scene/${pic}.jpg)`; q.append(x); while (q.children.length > 2) q.firstChild.remove();
        b.classList.toggle('mid', !pic); b.querySelector('.pg-t').innerHTML = l.map((t, n) => `<p style="animation-delay:${0.3 + n * 0.9}s">${t}</p>`).join('');
      };
      b.onclick = (e) => { if (e.target.tagName === 'BUTTON') return end(); snd('sfx_click', 0.25); next(); }; next();
    });
  }
  // ---------- 판 차리기 ----------
  const keep = { names: {}, dmg: null }, HERO_DMG = [[14, 18], [9, 12]],  PLAIN = { w_bar: '낡은 우드 메이스', w_twin: '낡은 트윈 대거', w_long: '낡은 롱 보우', w_bell: '낡은 캔들 스태프', w_great: '최초의 브로드 소드' };
  function dress() { for (const k in PLAIN) { keep.names[k] = keep.names[k] || GEAR[k].name; GEAR[k].name = PLAIN[k]; } const s = GEAR[NEW].skills; keep.dmg = keep.dmg || s.map((x) => x.dmg); s.forEach((x, i) => { x.dmg = HERO_DMG[i]; }); } // 처음 얻는 영웅 무기는 눈에 띄게 세야 한다
  function undress() { for (const k in keep.names) GEAR[k].name = keep.names[k]; if (keep.dmg) GEAR[NEW].skills.forEach((x, i) => { x.dmg = keep.dmg[i]; }); K.leave(); }
  function stage(arms, foes, act, hp) {
    K.stage({ arms: ['w_twin', 'w_long', 'w_bell'].concat(arms), foes, scene: arms[0] === OLD ? 'wet' : 'ruin', seed: (Math.random() * 1e9) >>> 0, set(S) {
      S.fog = false; // 배우는 동안은 노리는 사람을 다 보여 준다
      // 아직 함께한 시간도 접두사도 없는 사람들이다. 검을 뽑은 뒤에만 「최초의」가 붙는다
      Object.values(HERO).forEach((h) => { h.grit = h.grit.filter((x) => x.d === '장비 능력'); h.nth = 1; h.past = ''; });
      if (arms[0] === NEW) HERO.knight.grit.unshift({ t: '「최초의」 브로드 소드', d: '접두사', n: 8, c: 1, img: NEW, say: '최초의 검이 로제트를 붙들었다' });
      S.foes[0].hp = S.foes[0].max = hp; S.script = act; act(S);
    } });
  }
  const set = (f, n, who) => { f.act = Object.assign({}, T.FOE[f.id].plan.find((p) => p.n === n), who ? { who, hide: 0 } : {}); };
  const foe = () => K.S.foes[0], over = () => !!K.S.over;
  // 적이 오른쪽에서 걸어 들어온다
  async function come(id, ms) { const e = K.els[id]; await e.animate([{ transform: 'translateX(620px)' }, { transform: 'none' }], { duration: ms / K.speed, easing: 'ease-out' }).finished; }
  const hide = (id, on) => { K.els[id].style.opacity = on ? 0 : ''; };
  // 거인이 발을 구르자 천장이 무너져 실비가 사경에 빠진다
  async function rocks() {
    const a = K.S.heroes.find((h) => h.id === 'archer'), at = K.els.archer; K.lock(true); K.pose('giant', 'windup'); await w(420); K.pose('giant', 'attack'); K.shake(4); snd('sfx_cavein', 1); await w(180);
    const r = el('rocks', Array.from({ length: 7 }, (_, i) => `<i style="left:${[60, 150, 20, 110, 190, 80, 140][i]}px;--s:${[1.2, 0.8, 0.7, 1.4, 0.7, 0.9, 1][i]};animation-delay:${(i * 0.07) / K.speed}s"></i>`).join('')); r.style.setProperty('--d', 0.5 / K.speed + 's'); at.append(r); await w(480);
    a.hp = 0; a.door = true; at.classList.add('door'); K.pose('archer', 'hurt'); K.shake(3); snd('sfx_hit_blunt', 1); K.num('archer', a.max, 'hit'); await w(500); K.pose('giant', 'idle'); snd('sfx_heart_attack', 0.8); K.draw(); K.pose('archer', 'kneel'); K.num('archer', '사경', 's'); await w(800); r.remove();
  }
  let told = {};
  // 이길 때까지 마음대로 싸우되, 처음 보는 일이 생기면 한마디씩 한다
  async function fight() {
    while (!over()) {
      const h = K.S.heroes.find((x) => x.door);
      if (h && !told.door) { told.door = 1; await talk('door', h); }
      else if (foe().act.to === 'charge' && !told.charge) { told.charge = 1; await talk('charge'); }
      await K.must();
    }
  }
  // ---------- 검: 뽑고, 살펴보고, 그 자리에서 장착한다 ----------
  async function sword() {
    const x = 830 + (K.width - 1280) * 0.75, e = el('relic', `<i class="ray"></i><img src="${A}icons/${NEW}.webp" alt=""><i class="soil"></i>`); e.style.left = x - 130 + 'px'; $('stage').append(e); snd('sfx_relic', 0.6); await w(900);
    await talk('what'); K.hint('검을 눌러 뽑는다'); const b = el('pull'); b.style.left = x - 150 + 'px'; app.append(b);
    await new Promise((r) => { b.onclick = r; }); b.remove(); K.hint(''); e.classList.add('up'); snd('sfx_charge', 0.6);
    for (const k of [1, 1.8, 2.6]) { K.shake(k); snd('sfx_cavein', 0.35 + k * 0.1); await w(330); }
    snd('sfx_unlock', 0.9); await w(350); await equip(); e.remove();
  }
  function equip() {
    return new Promise((ok) => {
      const s = GEAR[NEW].skills, b = K.box(`<div class="eq"><div class="eq-l"><div class="me">${K.rig(OLD, 'idle', 0)}</div><b>로제트</b><small></small></div><div class="eq-r"><p class="eq-t">영웅 · 무기</p><div class="eq-h"><span class="eq-i">${icon(NEW)}</span><h1>최초의<br>브로드 소드</h1></div>
        <p>브로드 소드 가운데 맨 처음 벼린 것. 세상의 다른 브로드 소드는 모두 이것을 본떴다.</p><ul><li><b>${s[0].name}</b> 피해 ${s[0].dmg.join('~')} <em>낡은 방망이는 ${GEAR[OLD].skills[1].dmg.join('~')}</em></li><li><b>${s[1].name}</b> 적 전체 피해 ${s[1].dmg.join('~')}</li><li><b>최초의</b> 사경에서 버틸 확률 +8%</li></ul>
        <div class="eq-p"><span>1대 <s>　　　　</s> <small>긁어서 지운 이름</small></span><span class="mine"></span></div><button id="eqgo" class="now">장착하기</button></div></div>`);
      b.classList.add('eqb'); const sm = b.querySelector('.eq-l small'); sm.textContent = GEAR[OLD].name; b.querySelector('.me .pic').classList.add('on'); snd('sfx_loot', 0.8);
      b.querySelector('#eqgo').onclick = async () => {
        const go = b.querySelector('#eqgo'); go.disabled = true; go.classList.remove('now'); go.textContent = '장착했다'; snd('sfx_rankup', 0.9);
        const me = b.querySelector('.me'), poses = ['idle', 'raise', 'attack'], show = (p) => me.querySelectorAll('.pic').forEach((x) => x.classList.toggle('on', x.dataset.p === p));
        me.innerHTML = poses.map((p) => K.rig(NEW, p, 3)).join(''); show('idle'); me.animate([{ filter: 'brightness(4)' }, { filter: 'brightness(1)' }], 700 / K.speed); sm.textContent = GEAR[NEW].name; sm.className = 'up'; await w(700);
        show('raise'); await w(420); show('attack'); snd('sfx_swing', 0.8); await w(560); show('idle'); await w(300);
        b.querySelector('.mine').innerHTML = '2대 <b>로제트</b> <small>오늘부터</small>'; snd('sfx_mark', 0.7); await w(700); go.disabled = false; go.textContent = '계속'; go.classList.add('now'); go.onclick = () => { snd('sfx_click', 0.4); b.remove(); ok(); };
      };
    });
  }
  // ---------- 첫 장 ----------
  async function play() {
    dress(); told = {}; K.grades({ knight: 0, rogue: 0, archer: 0, priest: 0 }); K.music(); await pages('pro');
    // 1막: 사냥개 하나
    stage([OLD], ['hound'], (S) => { const f = S.foes[0]; if (S.round === 1) set(f, '물기', 'rogue'); }, 30); hide('hound', 1); await w(700);
    await talk('enter'); hide('hound', 0); snd('foe_beast', 0.8); await come('hound', 700); await w(200); await talk('hound');
    await K.must({ g: OLD, i: 0, to: 'hound', say: '로제트를 누르고, 사냥개를 누르세요' }); await talk('seen');
    await K.must({ g: 'a_shade', i: 0, say: '핀을 누르고, 「막기」를 고르세요' });
    await K.must({ end: 1, say: '「턴 종료」를 누르세요' }); await talk('parry');
    await K.must({ g: 'w_twin', i: 0, to: 'hound', say: '핀을 누르고, 사냥개를 누르세요' });
    if (!over()) { await talk('free'); await fight(); }
    await w(500); await talk('won'); await pages('find'); await sword();
    // 2막: 거인. 검의 빛은 로제트에게만 있다
    K.grades({ knight: 3, rogue: 0, archer: 0, priest: 0 });
    stage([NEW], ['giant'], (S) => { if (S.round === 1) set(S.foes[0], '내려치기', 'rogue'); }, 56); hide('giant', 1); await w(400); await talk('worn');
    for (const k of [1, 1.6, 2.4]) { K.shake(k); snd('sfx_hit_blunt', 0.3 + k * 0.15); await w(420); } hide('giant', 0); snd('foe_giant', 0.9); await come('giant', 1100); K.shake(2); await talk('giant'); await rocks(); await talk('fall'); told.door = 1;
    await K.must({ g: 'w_bell', i: 1, to: 'archer', say: '아네사를 누르고, 「상처 여미기」을 고르세요' }); await talk('up');
    await K.must({ g: 'a_plate', i: 1, to: 'rogue', say: '로제트를 누르고, 「막아서기」를 고르세요' });
    await K.must({ end: 1, say: '「턴 종료」를 누르세요' });
    if (!over()) { await talk('reel'); await K.must({ g: NEW, i: 0, to: 'giant', say: '로제트를 누르고, 거인을 누르세요' }); if (!over()) await talk('cut'); }
    await fight(); await w(400); await talk('end'); await pages('end'); finish();
  }
  function finish() {
    const b = K.box(`<h1>첫 장 끝</h1><div class="eq-h c"><span class="eq-i">${icon(NEW)}</span><div><b>최초의 브로드 소드</b><br><small>1대 이름 모를 이 · 2대 로제트</small></div></div><p>이제부터는 적이 누구를 노리는지 분명하게 알 수 없다.<br>적의 행동을 눌러 특징을 살피면서 전투를 풀어 나가자.</p>${INNER ? '<button id="go">마을로 돌아가기</button>' : '<button id="fr">적 셋과 싸우기</button><button id="rp">처음부터 다시</button><a href="index.html">본 게임으로</a>'}`);
    if (INNER) { snd('sfx_goal', 0.8); b.querySelector('#go').onclick = () => parent.postMessage('heirloom:first-done', '*'); return; }
    snd('sfx_goal', 0.8); b.querySelector('#fr').onclick = () => { undress(); b.remove(); K.pickArm(); }; b.querySelector('#rp').onclick = () => { b.remove(); play(); };
  }
  function menu() {
    if (INNER) return play();
    const b = K.box('<h1>HEIRLOOM</h1><p>사람은 떠나고, 장비는 남는다.</p><button id="tale">첫 장 시작</button><button id="fr">바로 싸우기</button><p><small>첫 장에서는 이야기를 따라가며 싸우는 법을 배운다.</small></p>'); b.classList.add('title');
    b.querySelector('#tale').onclick = () => { snd('sfx_click', 0.4); b.remove(); play(); }; b.querySelector('#fr').onclick = () => { snd('sfx_click', 0.4); b.remove(); K.pickArm(true); };
  }
  window.TRIAL1_STORY = { menu, play, LINES, PAGES };
})();
