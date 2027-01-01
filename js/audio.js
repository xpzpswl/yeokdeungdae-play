// 소리 파일을 내는 장치. 어떤 소리를 언제 낼지는 sound.js가 정한다.
// 있는 파일은 js/audio-list.js에 적혀 있다. 목록이 비어 있으면 아무것도 읽지 않는다.
// 두 가지 길: 웹(http)에서는 Web Audio로 내고(늦지 않고, 아이폰에서도 음량이 먹는다),
// 더블클릭한 file://에서는 fetch가 막히므로 Audio 요소로 낸다.
(function (root) {
  const YD = (root.YD = root.YD || {});
  const LIST = YD.audioList || {}, DIR = 'assets/audio/', KEEP = 'yeokdeungdae.sound', STD = 7; // STD: 권하는 음량. 0~10칸
  const AC = root.AudioContext || root.webkitAudioContext;
  const web = /^http/.test(location.protocol) && !!AC;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const isLoop = (key) => /^(bgm|amb)_/.test(key) || key === 'sfx_steps';

  const opt = { on: true, all: 10, music: STD, sfx: STD, no_music: false, no_sfx: false };
  try { const o = JSON.parse(localStorage.getItem(KEEP)); for (const k in opt) if (o && typeof o[k] === typeof opt[k]) opt[k] = typeof opt[k] === 'number' ? Math.max(0, Math.min(10, o[k])) : o[k]; } catch (e) { /* 저장을 못 읽으면 처음 값 */ }
  const muted = (k) => (k === 'all' ? !opt.on : opt['no_' + k]), level = (k) => (opt['no_' + k] ? 0 : (opt[k] * opt.all) / 10); // 실제로 나는 크기(0~10)
  function set(k, v) {
    opt[k] = v;
    try { localStorage.setItem(KEEP, JSON.stringify(opt)); } catch (e) { /* 이번만 쓴다 */ }
    if (bus) bus.gain.value = level('sfx') / STD;
    tick();
  }

  // ---------- 장치 켜기: 브라우저는 첫 손길 전에는 소리를 막는다 ----------
  let ctx = null, bus = null, awake = false, tapped = false;
  function context() {
    if (ctx || !AC) return ctx;
    ctx = new AC();
    bus = ctx.createGain(); bus.gain.value = level('sfx') / STD; 
    // 타격음이 여럿 겹쳐도 찢어지지 않게 꼭대기만 누른다
    const lid = ctx.createDynamicsCompressor();
    lid.threshold.value = -3; lid.knee.value = 0; lid.ratio.value = 20; lid.attack.value = 0.002; lid.release.value = 0.12;
    const top = ctx.createGain(); top.gain.value = 0.88; // 곡과 겹쳐도 한계를 넘지 않을 만큼
    bus.connect(lid).connect(top).connect(ctx.destination);
    return ctx;
  }
  const quiet = (p) => { if (p && p.catch) p.catch(() => {}); };
  function touch() {
    if (document.hidden || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; // 진짜 손길이 아니면 켜 봐야 막힌다
    tapped = true;
    if (ctx && ctx.state !== 'running') quiet(ctx.resume());
    if (awake || !Object.keys(LIST).length) return;
    awake = true;
    if (web) quiet(context().resume());
    for (const c in CH) CH[c].decks.forEach(prime);
    preload();
    setInterval(tick, 50);
  }
  ['pointerup', 'touchend', 'click', 'keydown'].forEach((e) => document.addEventListener(e, touch, true));

  // ---------- 짧은 소리 ----------
  const bufs = {}, pool = {}, broken = {}, last = {};
  function preload() {
    const files = Object.keys(LIST).filter((k) => !isLoop(k)).flatMap((k) => LIST[k]);
    if (!web) return files.forEach((f) => voice(f));
    const next = () => { // 넷씩 차례로 읽는다
      const f = files.shift();
      if (f) fetch(DIR + f).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then((b) => { bufs[f] = b; }).catch(() => { broken[f] = true; }).then(next);
    };
    for (let i = 0; i < 4; i++) next();
  }
  function voice(f) { // 같은 소리가 겹치면 하나 더 만든다. 넷까지
    const all = (pool[f] = pool[f] || []);
    let a = all.find((x) => x.paused || x.ended);
    if (!a && all.length < 4) { a = new Audio(); a.preload = 'auto'; a.onerror = () => { broken[f] = true; }; a.src = DIR + f; all.push(a); }
    return a;
  }
  const ready = (key) => (LIST[key] || []).filter((f) => !broken[f] && (isLoop(key) || !web || bufs[f]));
  const has = (key) => ready(key).length > 0;
  // 냈으면 true. vol: 이 소리의 크기, wait: 몇 ms 뒤에
  function play(key, vol, wait) {
    const list = ready(key);
    if (!list.length) return false;
    if (!opt.on || !level('sfx') || document.hidden || !tapped) return true;
    const now = performance.now() + (wait || 0);
    if (Math.abs(now - (last[key] || -1e9)) < 45) return true; // 한순간에 같은 소리를 두 번 내지 않는다
    last[key] = now;
    const fresh = list.length > 1 ? list.filter((f) => f !== last['$' + key]) : list, f = fresh[Math.floor(Math.random() * fresh.length)];
    last['$' + key] = f;
    log.push(key); if (log.length > 200) log.shift();
    if (web) {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = bufs[f]; g.gain.value = vol;
      s.connect(g).connect(bus); s.start(ctx.currentTime + (wait || 0) / 1000);
    } else {
      const go = () => { const a = voice(f); if (!a || document.hidden || !opt.on) return; a.currentTime = 0; a.volume = clamp((vol * level('sfx')) / STD); quiet(a.play()); };
      if (wait) setTimeout(go, wait); else go();
    }
    return true;
  }
  const log = []; // 낸 소리의 이름. 검사할 때 본다

  // ---------- 이어지는 소리: 통로마다 판 둘을 번갈아 써서 바뀔 때와 되풀이할 때 겹쳐 잇는다 ----------
  const deck = () => { const el = new Audio(); el.preload = 'auto'; const d = { el, key: null, file: null, vol: 0, at: 0, to: 0, ms: 1, gain: null }; el.onerror = () => { if (d.file) broken[d.file] = true; }; return d; };
  const CH = {};
  for (const c of ['music', 'amb', 'steps']) CH[c] = { decks: [deck(), deck()], i: 0, key: null, once: false };
  const SILENT = 'data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA';
  function prime(d) { // 아이폰은 손길 안에서 한 번 틀어 본 요소만 나중에도 틀 수 있다
    if (web) { d.gain = ctx.createGain(); d.gain.gain.value = 0; ctx.createMediaElementSource(d.el).connect(d.gain).connect(ctx.destination); }
    d.el.src = SILENT; quiet(d.el.play());
  }
  const place = {}; // 곡마다 듣던 자리: 싸움이 끝나면 이어서 들려준다
  function start(c, key, fade, from) {
    const old = c.decks[c.i], d = c.decks[(c.i ^= 1)], list = ready(key);
    out(old, fade);
    d.file = list[Math.floor(Math.random() * list.length)]; d.key = key; d.at = 0; d.to = 1; d.ms = fade; d.vol = c.vol;
    if (d.gain) d.gain.gain.value = 0; else d.el.volume = 0;
    d.el.src = DIR + d.file;
    if (from) d.el.currentTime = from;
    quiet(d.el.play());
  }
  function out(d, fade) { if (d.key) { d.to = 0; d.ms = fade; } }
  // 통로에 흐를 소리를 정한다. 같은 것이면 그대로 둔다. key가 없으면 잦아든다
  function loop(name, key, o) {
    const c = CH[name];
    if (!awake || (c.key === key && !(key && broken[c.decks[c.i].file]))) return;
    o = o || {};
    const cur = c.decks[c.i], fade = o.fade || 1200;
    if (cur.key && /^bgm_/.test(cur.key)) place[cur.key] = cur.el.currentTime;
    c.key = key; c.once = !!o.once; c.vol = o.vol === undefined ? 1 : o.vol;
    if (!key) return out(cur, fade);
    start(c, key, fade, o.resume && place[key]);
    log.push(`${name}:${key}`);
  }
  // 맞는 순간 곡과 바깥 소리를 잠깐 낮춰 타격음이 묻히지 않게 한다. deep: 남길 크기, ms: 낮춰 둘 시간
  let dip = 1, floor = 1, till = 0;
  function duck(deep, ms) {
    const now = performance.now();
    floor = now < till ? Math.min(floor, deep) : deep; till = Math.max(till, now + ms);
    tick();
  }
  let before = 0;
  function tick() {
    if (!awake) return;
    const now = performance.now(), dt = Math.min(200, now - before); before = now;
    dip = now < till ? floor : Math.min(1, dip + dt / 900);
    for (const name in CH) {
      const c = CH[name], loud = level(name === 'steps' ? 'sfx' : 'music'), still = document.hidden || !opt.on || !loud;
      c.decks.forEach((d) => {
        if (!d.key) return; if (name === 'steps') { const r = (YD.delveUI && YD.delveUI.fast) || (YD.vill.walking && YD.vill.fast) ? 1.35 : 1; if (d.el.playbackRate !== r) d.el.playbackRate = r; } // 뛰면 발소리도 빨라진다
        d.at = clamp(d.at + (d.to > d.at ? dt : -dt) / d.ms * (d.to === d.at ? 0 : 1));
        const v = clamp((Math.sin((d.at * Math.PI) / 2) * d.vol * loud * (name === 'steps' ? (YD.delveUI && YD.delveUI.hush) || 1 : dip)) / STD);
        if (d.gain) d.gain.gain.value = v; else d.el.volume = v;
        if (!d.at && !d.to) { d.el.pause(); d.key = d.file = null; return; }
        if (still) { if (!d.el.paused) d.el.pause(); } else if (d.el.paused && !d.el.ended && !d.el.error) quiet(d.el.play());
      });
      const cur = c.decks[c.i], len = cur.el.duration;
      if (still || !cur.key || !(len > 0) || !isFinite(len)) continue;
      const lap = Math.min(1500, len * 120); // 끝나기 전에 다음 판을 겹쳐 튼다. 길면 1.5초, 짧으면 길이의 12%
      if (!c.once && cur.to === 1 && cur.el.currentTime * 1000 > len * 1000 - lap - 30) start(c, c.key, lap);
    }
  }
  document.addEventListener('visibilitychange', () => {
    tick();
    if (document.hidden) for (const f in pool) pool[f].forEach((a) => a.pause());
    if (!ctx || !tapped) return;
    quiet(document.hidden ? ctx.suspend() : ctx.resume());
  });
  addEventListener('pagehide', () => { for (const c in CH) CH[c].decks.forEach((d) => d.el.pause()); });

  YD.audio = { opt, set, muted, level, has, play, loop, duck, get dip() { return dip; }, context, log, any: Object.keys(LIST).length > 0, music: Object.keys(LIST).some((k) => /^bgm_/.test(k)), get bus() { return bus; }, get tapped() { return tapped; },
    get now() { const o = {}; for (const c in CH) o[c] = CH[c].decks.map((d) => ({ key: d.key, vol: d.gain ? d.gain.gain.value : d.el.volume, t: d.el.currentTime, paused: d.el.paused })); return o; } };
})(window);
