// 떠다니는 조이패드: 손이 닿은 자리에 둥근 판이 뜨고, 민 쪽으로 걷는다. 짧게 누른 것은 그냥 누르기로 친다.
// 걷는 던전(delve-ui.js)과 마을(vill.js)이 쓴다. 켜고 끄는 것은 설정 → 게임플레이 → 이동 조작
(function (root) {
  const YD = (root.YD = root.YD || {}), R = 96, DEAD = 14, TAP = 260; // 판의 반지름, 안 민 것으로 치는 거리(무대 1280×720 기준), 누르기로 치는 시간
  let id = null, base = [0, 0], now = [0, 0], t0 = 0, pushed = false, run = false, el = null, sign = 1, arrow = null; // arrow: 키보드로 미는 쪽 [가로, 세로, 걷기 0.5 뛰기 1]
  function draw(layer) {
    if (!el || !el.isConnected || el.parentNode !== layer) { if (el) el.remove(); el = document.createElement('div'); el.id = 'dvpad'; el.innerHTML = '<i></i>'; layer.append(el); }
    el.hidden = false; el.style.transform = `translate(${base[0]}px,${base[1]}px)`; el.firstElementChild.style.transform = `translate(${now[0] - base[0]}px,${now[1] - base[1]}px)`; el.classList.toggle('on', pushed); el.classList.toggle('run', run);
  }
  const pad = (YD.pad = {
    get on() { return !!YD.settings.opt.pad; }, get held() { return id !== null; }, get run() { return arrow ? arrow[2] > 0.8 : run; }, key(v) { arrow = v; }, // 살짝 밀면 걷고, 판 가장자리까지 밀면 뛴다. 경계에서 오락가락하지 않게 뛰다가 걷는 자리는 조금 안쪽
    // [가로, 세로, 세기 0~1]. 밀고 있지 않으면 null
    get push() { if (arrow) return arrow; if (id === null || !pushed) return null; const x = now[0] - base[0], y = now[1] - base[1], l = Math.hypot(x, y); return l < DEAD ? null : [x / l, y / l, Math.min(1, (l - DEAD) / (R * 0.8 - DEAD))]; },
    down(pid, p, layer) { if (id !== null) return; id = pid; base = p.slice(); now = p.slice(); t0 = performance.now(); pushed = false; draw(layer); },
    move(pid, p, layer) { if (pid !== id) return; now = p.slice(); const x = now[0] - base[0], y = now[1] - base[1], l = Math.hypot(x, y); if (l > DEAD) pushed = true; { const q = pad.push; run = !!q && q[2] > (run ? 0.64 : 0.82); } if (l > R) base = [now[0] - (x / l) * R, now[1] - (y / l) * R]; draw(layer); }, // 판 밖까지 밀면 판이 따라온다
    up(pid) { if (pid !== id) return false; const tap = !pushed && performance.now() - t0 < TAP; pad.drop(); return tap; },
    drop() { id = null; pushed = run = false; if (el) el.hidden = true; },
    // 민 쪽으로 한 걸음 앞. 막혔으면 벽을 따라 미끄러진다. open(x, y)는 디딜 수 있는가
    step(pos, open, far) {
      const q = pad.push; if (!q) return null; const a0 = Math.atan2(q[1], q[0]);
      for (const a of [0, 0.3, 0.6, 0.9, 1.15, 1.35]) for (const s of a ? [sign, -sign] : [1]) { const a1 = a0 + a * s, x = Math.cos(a1), y = Math.sin(a1); if ([0.15, 0.3, 0.45, 0.6, 0.8, 1].every((k) => open(pos[0] + x * far * k, pos[1] + y * far * k))) { if (a) sign = s; return { to: [pos[0] + x * far, pos[1] + y * far], v: (run ? 1.75 : 0.42 + 0.58 * Math.min(1, q[2] / 0.8)) * Math.max(0.45, Math.cos(a)) }; } }
      return null;
    },
  });
  root.addEventListener('blur', () => pad.drop());
})(window);
