// 외부 파일 없이 합성하는 짧은 효과음
(function (root) {
  const YD = (root.YD = root.YD || {});
  let ctx = null;
  const snd = { on: true, play };
  // 파형이 noise면 잡음을 거른 소리: 주파수는 거르는 높이
  // [파형, 시작 주파수, 끝 주파수, 길이(초), 음량]
  const BANK = {
    click: [['triangle', 420, 380, 0.05, 0.05]],
    swing: [['noise', 500, 2600, 0.13, 0.06]],
    hit: [['noise', 2200, 140, 0.15, 0.24], ['triangle', 140, 38, 0.2, 0.26]],
    crit: [['noise', 3600, 90, 0.34, 0.34], ['triangle', 170, 28, 0.42, 0.32], ['square', 90, 30, 0.3, 0.06]],
    miss: [['sine', 500, 900, 0.1, 0.03]],
    heal: [['sine', 440, 660, 0.28, 0.07]],
    stress: [['sine', 311, 280, 0.4, 0.06], ['sine', 330, 295, 0.4, 0.05]],
    down: [['triangle', 200, 45, 0.8, 0.16]],
    interrupt: [['square', 700, 180, 0.18, 0.06]],
    win: [['triangle', 262, 262, 0.9, 0.08], ['triangle', 392, 392, 1.1, 0.07]],
    lose: [['triangle', 110, 55, 1.6, 0.14]],
  };
  let buf = null;
  function hiss() {
    if (!buf) { buf = ctx.createBuffer(1, ctx.sampleRate >> 1, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return buf;
  }
  function play(name) {
    if (!snd.on || !BANK[name]) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      for (const [type, a, z, len, vol] of BANK[name]) {
        const v = ctx.createGain(), noise = type === 'noise';
        const o = noise ? ctx.createBufferSource() : ctx.createOscillator();
        const tone = noise ? ctx.createBiquadFilter() : o;
        if (noise) { o.buffer = hiss(); o.loop = true; } else o.type = type;
        tone.frequency.setValueAtTime(a, t); tone.frequency.exponentialRampToValueAtTime(z, t + len);
        v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
        (noise ? o.connect(tone) : o).connect(v).connect(ctx.destination);
        o.start(t); o.stop(t + len);
      }
    } catch (e) { snd.on = false; } // 소리를 못 내도 게임은 계속된다
  }
  YD.sound = snd;
})(window);
