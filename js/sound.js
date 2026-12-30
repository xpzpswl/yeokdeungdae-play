// 어느 순간에 어떤 소리가 나는지. 소리 파일(audio.js)이 있으면 그것을, 없으면 여기서 합성한 짧은 소리를 낸다.
(function (root) {
  const YD = (root.YD = root.YD || {}), A = YD.audio;

  // ---------- 합성음 ----------
  // 파형이 noise면 잡음을 거른 소리: 주파수는 거르는 높이
  // [파형, 시작 주파수, 끝 주파수, 길이(초), 음량]
  const BANK = {
    click: [['triangle', 420, 380, 0.05, 0.05]],
    beep: [['square', 620, 610, 0.09, 0.05], ['square', 415, 405, 0.16, 0.04]],
    swing: [['noise', 500, 2600, 0.13, 0.06]],
    wipe: [['noise', 700, 3000, 0.24, 0.13], ['triangle', 620, 940, 0.16, 0.012]], wipe2: [['noise', 3000, 800, 0.22, 0.13], ['triangle', 940, 600, 0.15, 0.012]],
    hit: [['noise', 2200, 140, 0.15, 0.24], ['triangle', 140, 38, 0.2, 0.26]],
    crit: [['noise', 3600, 90, 0.34, 0.34], ['triangle', 170, 28, 0.42, 0.32], ['square', 90, 30, 0.3, 0.06]],
    miss: [['sine', 500, 900, 0.1, 0.03]],
    heal: [['sine', 440, 660, 0.28, 0.07]],
    stress: [['sine', 311, 280, 0.4, 0.06], ['sine', 330, 295, 0.4, 0.05]],
    down: [['triangle', 200, 45, 0.8, 0.16]],
    interrupt: [['square', 700, 180, 0.18, 0.06]],
    win: [['triangle', 262, 262, 0.9, 0.08], ['triangle', 392, 392, 1.1, 0.07]],
    lose: [['triangle', 110, 55, 1.6, 0.14]],
    heart: [['sine', 74, 40, 0.17, 0.34]],
  };
  let buf = null, dead = false;
  function hiss(ctx) {
    if (!buf) { buf = ctx.createBuffer(1, ctx.sampleRate >> 1, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return buf;
  }
  function synth(name) {
    if (dead || !A.opt.on || !A.opt.sfx || !A.tapped || document.hidden || !BANK[name]) return;
    try {
      const ctx = A.context();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      for (const [type, a, z, len, vol] of BANK[name]) {
        const v = ctx.createGain(), noise = type === 'noise';
        const o = noise ? ctx.createBufferSource() : ctx.createOscillator();
        const tone = noise ? ctx.createBiquadFilter() : o;
        if (noise) { o.buffer = hiss(ctx); o.loop = true; } else o.type = type;
        tone.frequency.setValueAtTime(a, t); tone.frequency.exponentialRampToValueAtTime(z, t + len);
        v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
        (noise ? o.connect(tone) : o).connect(v).connect(A.bus);
        o.start(t); o.stop(t + len);
      }
    } catch (e) { dead = true; } // 합성음을 못 내도 게임은 계속된다
  }

  // ---------- 소리마다의 크기 (효과음의 바탕은 0.85) ----------
  const MIX = { sfx_click: 0.5, sfx_stress: 0.5, sfx_calm: 0.6, sfx_deny: 0.6, sfx_hit_slash: 1, sfx_hit_blunt: 1, sfx_hit_fire: 1, sfx_crit: 1, sfx_body: 0.9, sfx_hurt: 0.9, sfx_bleed: 0.6, sfx_blight: 0.6, sfx_mark: 0.6, sfx_loot: 0.7, sfx_enter: 0.6 };
  // 앞에 적은 것부터 찾아 있는 것을 낸다. 낸 것이 있으면 true
  function hear(keys, wait, vol) {
    const k = keys.find((x) => A.has(x));
    return !!k && A.play(k, (MIX[k] || 0.85) * (vol || 1), wait);
  }

  // ---------- 화면이 부르는 이름 → [찾아볼 파일들, 대신할 합성음] ----------
  const CUE = {
    beep: [[], 'beep'], hit: [['sfx_hit_blunt'], 'hit'], trap: [['sfx_trap'], 'hit'], gush: [['sfx_bleed'], 'hit'], slam: [['sfx_hit_blunt'], 'hit'], slam2: [['sfx_crit', 'sfx_hit_blunt'], 'crit'], wipe: [[], 'wipe'], wipe2: [[], 'wipe2'], down: [['sfx_door'], 'down'],
    win: [['sfx_goal'], 'win'], reward: [['sfx_loot'], 'win'], ult: [['sfx_ult'], 'win'], deed: [['sfx_deed', 'sfx_rankup'], 'win'], perk: [['sfx_rankup'], 'heal'],
    pack: [['sfx_pack'], 'click'], secret: [['sfx_secret'], 'heal'], shard: [['sfx_shard'], 'heal'], ember: [['sfx_ember', 'sfx_light'], 'heal'], rescue: [['sfx_rescue'], 'heal'],
    // 소모품과 도구
    'use/oil': [['sfx_light']], 'use/bandage': [['sfx_heal']], 'use/tea': [['sfx_calm', 'sfx_heal']],
    'use/i_whet': [['sfx_forge']], 'use/i_pot': [['sfx_hit_fire']], 'use/i_bait': [['sfx_swing']], 'use/i_bell': [['sfx_cue']], 'use/i_smoke': [['sfx_hide']], 'use/i_brew': [['sfx_drink']],
    'use/x_key': [['sfx_unlock', 'sfx_disarm']], 'use/x_shovel': [['sfx_shovel', 'sfx_dig']], 'use/x_bread': [['sfx_eat', 'sfx_heal']],
    'use/x_herb': [['sfx_heal']], 'use/x_anti': [['sfx_heal']], 'use/x_salt': [['sfx_buff']],
    // 마을에서 치른 값
    'buy/rest': [['sfx_calm']], 'buy/heal': [['sfx_heal']], 'buy/crack': [['sfx_calm', 'sfx_heal']], 'buy/cure': [['sfx_heal']], 'buy/trait': [['sfx_calm', 'sfx_heal']],
    'buy/weapon': [['sfx_forge']], 'buy/mail': [['sfx_forge']], 'buy/drink': [['sfx_drink']], 'buy/feast': [['sfx_drink']], 'buy/bet': [['sfx_dice']],
    'buy/w_bath': [['sfx_bath', 'sfx_calm']], 'buy/w_walk': [['sfx_shore', 'sfx_calm']], 'buy/w_song': [['sfx_song', 'sfx_drink']], 'buy/w_lot': [['sfx_build', 'sfx_forge']],
    'buy/learn': [['sfx_rankup']], 'buy/train': [['sfx_rankup']], 'buy/build': [['sfx_build', 'sfx_forge']],
  };
  const GROUP = { use: ['sfx_heal'], buy: ['sfx_buy'] }; // 표에 없는 use/…, buy/…
  let hushed = false; // 못 하는 일을 눌러 이미 다른 소리를 냈다
  function play(name) {
    if (name === 'click' && hushed) return;
    if (name === 'lose' && A.opt.music && A.has('bgm_lose')) return; // 곡이 대신한다
    const g = GROUP[name.split('/')[0]], [keys, other] = CUE[name] || [g || ['sfx_' + name]];
    if (!hear(keys)) synth(other || (g ? 'heal' : name));
  }

  // ---------- 전투 ----------
  // 적의 목소리. 표에 없는 적은 말이 없다
  const VOICE = { wax: 'foe_wax', novice: 'foe_wax', miner: 'foe_wax', hound: 'foe_beast', moth: 'foe_bug', spider: 'foe_bug', shell: 'foe_shell', weight: 'foe_shell', sailor: 'foe_drowned', scale: 'foe_drowned', inspector: 'foe_drowned', bloom: 'foe_plant',
    lungkeeper: 'foe_big', foreman: 'foe_big', gardener: 'foe_big', conductor: 'foe_big', captain: 'foe_big', boss: 'foe_big',
    f_cart: 'foe_cart foe_beast', f_giant: 'foe_giant foe_drowned', f_crab: 'foe_crab foe_shell', f_guest: 'foe_guest foe_big', f_collector: 'foe_collector foe_big',
    t_beast: 'foe_beast', t_human: 'foe_wax', t_sea: 'foe_crab foe_shell', t_machine: 'foe_cart foe_shell',
    j_pillar: 'foe_pillar foe_big', j_plug: 'foe_plug foe_drowned', j_ringer: 'foe_ringer foe_bell', j_gate: 'foe_big' };
  let book = null; // 기술 이름 → 기술
  function skillOf(name, side) {
    const D = YD.data;
    if (!book) { book = { foe: {}, hero: {} }; for (const k in D.FOE_SKILLS) book.foe[D.FOE_SKILLS[k].name] = Object.assign({ id: k }, D.FOE_SKILLS[k]); for (const k in D.SKILLS) book.hero[D.SKILLS[k].name] = D.SKILLS[k]; }
    return book[side][name] || {};
  }
  // 누가 움직이기 시작했다 (휘두르기 0.3초 전)
  function act(e, u) {
    if (!u || !A.any) return;
    const s = skillOf(e.name, u.side);
    if (u.side === 'hero') { if (/^h_do(n|ff)$/.test(s.id)) hear(['sfx_mask', 'sfx_move']); else if (s.swap) hear(['sfx_move']); return; }
    if (s.id === 'gather') return void hear(['boss_swallow', 'sfx_charge']);
    if (s.id === 'toll') return void hear(['foe_bell']);
    if (s.charge) return void hear(['sfx_charge']);
    if (e.attack && VOICE[u.key]) hear(VOICE[u.key].split(' '), 0, 0.8);
  }
  // 이름표에 뜨는 글 → 소리
  const STATUS = [
    [/^끊음/, 'sfx_interrupt'], [/^기절$/, 'sfx_stun'], [/^출혈/, 'sfx_bleed'], [/^부식/, 'sfx_blight'], [/^표식/, 'sfx_mark'], [/^(밀려남|끌려옴)/, 'sfx_move'],
    [/^(대신 막음|보호받음|반격 자세)/, 'sfx_guard'], [/^반격!/, 'sfx_counter'], [/^협공/, 'sfx_join'], [/^(강화|껍데기)/, 'sfx_buff'], [/^심장마비/, 'sfx_heart_attack'],
    [/^현상금/, 'sfx_bounty sfx_loot'], [/^은화 \+/, 'sfx_loot'],
    // 2번 묶음(보스)의 새 방식
    [/^부하 등장/, 'sfx_summon'], [/^화분을 심음/, 'sfx_plant'], [/^피어남/, 'sfx_bloom foe_plant'], [/^지목당함/, 'sfx_cue sfx_mark'], [/^붙잡힘/, 'sfx_snare sfx_move'], [/^풀려남/, 'sfx_interrupt'],
    [/^들숨/, 'sfx_breath_in'], [/^날숨/, 'sfx_breath_out'], [/^(약해짐|빛을 잃음)/, 'sfx_part sfx_interrupt'], [/^숨음/, 'sfx_hide'],
  ];
  // 한 번에 벌어진 일들의 소리를 낸다. 파일로 다 낸 옛 이름을 돌려주어 화면이 합성음을 겹쳐 내지 않게 한다
  function batch(events, blow, b) {
    const need = {}, done = {}, seen = new Set();
    if (!A.any) return new Set();
    const speed = YD.fx.speed, hero = (uid) => b.order.includes(uid), hits = events.filter((e) => e.t === 'hit');
    const say = (keys, old, wait, vol) => { // old: 이 일에 화면이 내는 합성음의 이름
      keys = keys.split(' ');
      const id = keys.join(), ok = seen.has(id) || hear(keys, (wait || 0) / speed, vol);
      seen.add(id);
      if (old) { need[old] = (need[old] || 0) + 1; if (ok) done[old] = (done[old] || 0) + 1; }
      return ok;
    };
    const late = YD.fx.HOLD - 250;
    // 독과 출혈은 때린 것이 아니라 곡을 낮추지 않는다
    const blows = hits.filter((e) => e.kind !== 'bleed' && e.kind !== 'blight');
    if (blows.length) A.duck(blows.some((e) => e.crit) ? 0.25 : 0.4, (blows.some((e) => e.crit) ? 700 : 380) / speed);
    for (const e of events) {
      if (e.t === 'hit') {
        const back = blow && hero(e.uid) === (blow.dir > 0); // 되받아친 공격
        say(e.kind === 'bleed' || e.kind === 'blight' ? 'sfx_' + e.kind : `sfx_hit_${!blow || back ? 'slash' : blow.kind} sfx_hit_slash sfx_hit_blunt`, e.crit ? '' : 'hit');
        if (e.crit) say('sfx_crit', 'crit');
        if (hero(e.uid)) { if (blows.includes(e)) say('sfx_body', '', 30); say('sfx_hurt', '', 110); } // 몸에 꽂히는 소리, 이어서 신음
      } else if (e.t === 'miss') say('sfx_miss', 'miss');
      else if (e.t === 'heal') say('sfx_heal', 'heal');
      else if (e.t === 'stress') { const n = events.reduce((a, x) => a + (x.t === 'stress' && x.uid === e.uid ? x.n : 0), 0); if (n > 0) say('sfx_stress', 'stress', hits.length ? 350 : 0); else if (n < 0) say('sfx_calm', '', 150); }
      else if (e.t === 'light') { const s = act.last || {}; if (e.n > 0) say('sfx_light'); else if (s.side === 'foe') say('sfx_light_lost'); }
      else if (e.t === 'status') { const m = STATUS.find(([r]) => r.test(e.text)); if (m) say(m[1], e.text === '끊음!' ? 'interrupt' : '', hits.length && e.text !== '끊음!' ? 220 : 0); }
      else if (e.t === 'door') say('sfx_door', 'down', 250);
      else if (e.t === 'dead') say('sfx_dead', 'down', blow ? late : 200);
      else if (e.t === 'die') say(e.uid === bossOf(b) ? 'boss_down sfx_foe_die' : 'sfx_foe_die', '', blow ? late : 200);
      else if (e.t === 'mind') say(e.good ? 'sfx_virtue' : 'sfx_break', e.good ? 'win' : 'down', 200);
      else if (e.t === 'rush') say('sfx_rush', '', 400);
      else if (e.t === 'pet') say(`pet_${YD.ui.run && YD.ui.run.pet}`);
      else if (e.t === 'round' && e.surprise === 'hero') say('sfx_ambush');
    }
    return new Set(Object.keys(need).filter((k) => need[k] === done[k]));
  }
  const bossOf = (b) => { if (b.foes.some((f) => f.key === 'boss')) b.bossUid = b.foes.find((f) => f.key === 'boss').uid; return b.bossUid; };

  // ---------- 곡과 장소: 화면이 알려 주지 않아도 지금 모습을 보고 정한다 ----------
  const DRY = ['salt', 'garden', 'chapel', 'deep', 'well'];
  const campaign = () => YD.townUI && YD.townUI.campaign, now = () => YD.ui && YD.ui.run;
  function scene() {
    const mode = document.body.dataset.mode, run = now(), c = campaign();
    const end = c && c.over ? (c.over === 'win' ? 'win' : 'lose') : run && run.phase === 'end' && run.end === 'lose' ? 'lose' : '';
    if (YD.first && YD.first.on) return { music: [] }; // 첫 장은 제 소리를 낸다
    if (end) return { music: end === 'win' ? ['bgm_win', 'bgm_title', 'bgm_town'] : ['bgm_lose'], once: end === 'lose' };
    if (mode === 'town') return { music: ['bgm_town'], amb: ['amb_town'], resume: true };
    if (!run || mode !== 'run') return { music: ['bgm_title', 'bgm_town'] };
    const place = run.well ? 'well' : run.expedition, walk = [`bgm_${place}`, 'bgm_dungeon'], amb = [DRY.includes(place) ? 'amb_dry' : 'amb_wet'];
    if (run.phase === 'battle' && run.battle) {
      const f = run.battle.foes, D = YD.data.FOES, big = f.some((u) => u.boss || (D[u.key] || {}).big) || YD.run.spot(run).kind === 'elite';
      const music = run.battle.enc.boss ? ['bgm_boss', 'bgm_elite', 'bgm_battle'] : f.some((u) => u.nem) ? ['bgm_nemesis', 'bgm_elite', 'bgm_battle'] : big ? ['bgm_elite', 'bgm_battle'] : ['bgm_battle'];
      return { id: run.battle, music, amb, fast: true };
    }
    if (run.phase === 'event' && run.event && run.event.id === 'rest') return { music: ['bgm_camp', ...walk], amb, resume: true };
    return { music: walk, amb, resume: true, steps: document.getElementById('units').classList.contains('walking') };
  }
  // 적이 쓰러져도 싸우는 동안에는 곡을 바꾸지 않는다
  let song = {};
  const first = (keys) => (keys || []).find((k) => A.has(k)) || null;

  // ---------- 달라진 것을 보고 내는 소리: 규칙과 화면은 이 파일을 몰라도 된다 ----------
  let was = {};
  function watch() {
    const run = now(), c = campaign(), mode = document.body.dataset.mode;
    const s = { run, c, mode, night: c && c.night, bless: c && c.bless };
    if (run) Object.assign(s, { at: run.at, silver: run.silver, relics: run.relics.length, goal: run.goal, phase: run.phase, fight: run.battle, event: run.event, result: run.event && run.event.result, digs: run.event && run.event.dig ? run.event.dig.n : 0, camp: run.event && run.event.camp ? JSON.stringify(run.event.camp) : '', traps: run.stats.traps || 0 });
    const p = was; was = s;
    if (c && p.c === c) {
      if (s.night > p.night && mode === 'town' && p.mode === 'town') hear(['sfx_sleep']);
      if (s.bless && !p.bless && mode === 'town') hear(['sfx_drink']);
    }
    if (!run) return;
    if (p.run !== run) { if (p.mode === 'town') hear(['sfx_depart']); return; }
    if (s.at !== p.at) hear(['sfx_enter']);
    if (s.goal && !p.goal) hear(['sfx_goal'], 300);
    if (s.phase === 'battle' && s.fight !== p.fight && run.battle.foes.some((f) => f.nem)) hear(['sfx_nemesis', 'sfx_charge'], 500);
    if (s.phase === 'event' && s.event !== p.event && !s.result) hear(s.event.id === 'rest' ? ['sfx_camp'] : ['sfx_event'], s.at !== p.at ? 350 : 0);
    if (s.digs > p.digs) hear(['sfx_dig']);
    if (s.camp && p.camp && s.camp !== p.camp) hear(['sfx_camp_task', 'sfx_calm']);
    const news = s.result && s.result !== p.result;
    if (news && s.event.id === 'lab_dig' && s.result.good === false) hear(['sfx_cavein', 'sfx_trap']);
    if (s.traps > p.traps) hear(['sfx_disarm']);
    if (s.relics > p.relics) hear(YD.data.RELICS[run.relics[s.relics - 1]].cursed ? ['sfx_curse', 'sfx_relic'] : ['sfx_relic']);
    else if (s.silver > p.silver && s.phase !== 'battle' && s.phase !== 'end' && p.phase !== 'battle') hear(['sfx_loot']);
  }
  function look() {
    if (document.hidden) return;
    watch();
    const s = scene();
    if (!s.id || s.id !== song.id) song = s;
    A.loop('music', first(song.music), { vol: 0.4, fade: song.fast ? 500 : 1400, once: song.once, resume: song.resume });
    A.loop('amb', first(s.amb), { vol: 0.25, fade: 1500, resume: true });
    A.loop('steps', s.steps ? first(['sfx_steps']) : null, { vol: 0.35, fade: 180 });
  }
  if (A.any) {
    setInterval(look, 120);
    // 할 수 없는 일: 단추마다 표시(aria-disabled)가 있다. 차례가 아닐 때의 기술은 설명을 보는 것이라 뺀다
    document.addEventListener('click', (e) => {
      const t = e.target.closest && e.target.closest('[aria-disabled=true]');
      hushed = !!t && !t.closest('.skills.idle') && hear(['sfx_deny']);
      if (hushed) setTimeout(() => { hushed = false; });
    }, true);
  }

  // ---------- 음량 창 ----------
  let pop = null;
  function draw() {
    const row = (k, name) => `<div><b>${name}</b><button type="button" data-k="${k}" data-n="-1" aria-label="${name} 작게">−</button><span role="img" aria-label="${A.opt[k]} / 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < A.opt[k] ? 'on' : ''}"></i>`).join('')}</span><button type="button" data-k="${k}" data-n="1" aria-label="${name} 크게">+</button></div>`;
    pop.innerHTML = `${row('music', '배경음')}${row('sfx', '효과음')}<p>${A.music ? '' : '배경음 파일이 아직 없다.'}</p><button type="button" data-k="on" aria-pressed="${A.opt.on}">${A.opt.on ? '모두 끄기' : '소리 켜기'}</button>`;
    document.getElementById('soundBtn').textContent = A.opt.on ? '소리 켬' : '소리 끔';
  }
  function panel() {
    if (pop && !pop.hidden) { pop.hidden = true; return; }
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'soundPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '소리 크기');
      document.body.appendChild(pop);
      pop.addEventListener('click', (e) => {
        const d = (e.target.closest('button') || { dataset: {} }).dataset;
        if (!d.k) return;
        A.set(d.k, d.k === 'on' ? !A.opt.on : Math.max(0, Math.min(10, A.opt[d.k] + +d.n)));
        const at = `[data-k="${d.k}"]${d.n ? `[data-n="${d.n}"]` : ''}`;
        draw(); pop.querySelector(at).focus({ preventScroll: true }); play('click');
      });
      document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#soundPop, #soundBtn')) pop.hidden = true; });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') pop.hidden = true; });
    }
    draw();
    pop.hidden = false;
  }
  document.getElementById('soundBtn').textContent = A.opt.on ? '소리 켬' : '소리 끔';

  YD.sound = { play, act(e, u) { act.last = u; act(e, u); }, batch, panel, get on() { return A.opt.on; }, set on(v) { A.set('on', !!v); } };
})(window);
