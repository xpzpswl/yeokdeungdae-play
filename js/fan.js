// 전투의 아래 판: 왼쪽에 우리 얼굴, 가운데에 고른 사람의 기술, 오른쪽에 배낭과 도망. 본 전투(fight-ui)와 첫 장(trial1-ui)이 같이 쓴다. 규칙은 모른다
(function (root) {
  // 무대가 아래 판만큼 올라간 높이. 폰처럼 옆으로 긴 화면은 판이 더 높다 (style-fan.css의 #cam과 같은 값). w: 화면 너비
  const up = (w) => 56 + ((w || 1280) - 1280) / 28 * 1.2;
  // 판 하나. tools: 오른쪽에 놓을 단추들
  const shell = (tools) => `<div class="fs"></div><div id="pick"><div class="tl"></div><div class="ks"></div></div><div class="tools">${tools || ''}</div>`;
  // 얼굴 하나. o: { id, name, img, cls, tag(이미 끝난 까닭) }
  const face = (o) => `<button class="own ${o.cls || ''}" data-own="${o.id}" aria-label="${o.name}${o.tag ? ', ' + o.tag : ''}">${o.img}${o.tag ? `<i class="dn">${o.tag}</i>` : ''}</button>`;
  // 기술 하나. o: { id, icon, name, cost(주먹 그림), pct(기세), count(소모품 수), tag(못 쓰는 까닭), poor(행동력이 모자람), on, na, solo, cls }
  const slot = (o) => `<button class="sk rd ${o.cls || ''} ${o.on ? 'on' : ''} ${o.na ? 'na' : ''} ${o.poor ? 'poor' : ''} ${o.solo ? 'solo' : ''}" data-k="${o.id}" aria-label="${o.name}${o.tag ? ', ' + o.tag : ''}" aria-pressed="${!!o.on}"><span class="fr">${o.icon}${o.tag ? `<i class="dn">${o.tag}</i>` : ''}</span><span class="co">${o.count !== undefined ? `<em>${o.count}</em>` : o.pct === undefined ? o.cost : `<em class="pc">${o.pct}%</em>`}</span><small>${o.name}</small>${o.solo ? '<b class="go">사용하기</b>' : ''}</button>`;
  // 판 위쪽 한 줄: 고른 기술의 이름과 효과
  const line = (o) => (o ? `${o.name ? `<b class="${o.bad ? 'bad' : ''}">${o.name}</b>` : ''}${o.text ? `<small class="${o.bad ? 'bad' : ''}">${o.text}</small>` : ''}` : '');
  // 머리 위 징표: 숫자는 상자 없이 징표 위에
  const mark = (big, small, ally) => `<div class="gs">${big ? `<b>${big}</b>` : ''}${small ? `<small>${small}</small>` : ''}<img class="mk" src="assets/ui/mark_${ally ? 'ally' : 'foe'}.webp" alt=""></div>`;
  // 체력바에서 깎일 만큼: 빗금. lo, hi: 피해, hp: 지금 체력, max: 최대 체력
  const loss = (lo, hi, hp, max) => { const a = Math.max(0, hp - hi) / max, c = Math.max(0, hp - lo) / max, e = Math.min(1, hp / max), p = (v) => (v * 100).toFixed(1) + '%'; return `<s class="ls may" style="left:${p(a)};width:${p(c - a)}"></s><s class="ls" style="left:${p(c)};width:${p(e - c)}"></s>`; };
  // 그림 위쪽이 빈 적: 머리가 시작하는 높이(%). 징표가 머리 바로 위에 오게 한다 (그림에서 잰 값)
  const TOP = {f_cart: 34, f_crab: 43, f_pot: 26, hound: 31, miner: 21, moth: 16, scale: 36, shell: 9, spider: 36, weight: 19};
  // ---------- 때리는 순간 ----------
  // 치는 사람과 맞는 사람만 크게 담는 카메라. 나머지는 어둠에 잠기고 글과 단추는 비켜 준다 (모양은 style-fan.css의 .close)
  // X: { app, cam(), dim(), W(), el(id) 사람의 칸(.pos = [x, y, 키]), all() 모든 칸, top(id) 그림 위쪽이 빈 만큼(%), speed(), wait(ms) }
  let near = 1; // 크게 다가간 동안 숫자를 도로 줄이는 배율
  function lens(X) {
    const H = 720, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    let L = null, away = 0; // { who 치는 사람, goals 맞는 사람들, ids 함께 담을 사람들, far 멀리서 치나, big 크게 다가가나, near 이미 다가갔나, solo 한 사람만 비출 때, k 한 번 더 다가가는 배율, t 맞은 때 }
    function view(ids, k = 1) {
      const W = X.W(), l = ids.filter((id) => X.el(id) && X.el(id).pos).map((id) => X.el(id).pos.concat((X.top(id) || 2) / 100)); if (!l.length) return '';
      const ox = W * 0.36, oy = H * 0.6, x0 = Math.min(...l.map(([x, , h]) => x - h * 0.42)), x1 = Math.max(...l.map(([x, , h]) => x + h * 0.42)), y0 = Math.min(...l.map(([, y, h, t]) => y - h * (0.965 - t))), y1 = Math.max(...l.map(([, y]) => y)), cx = (x0 + x1) / 2;
      const z = (L.big ? cl(Math.min((W * 0.84) / (x1 - x0), 540 / (y1 - y0)), 1.12, 1.8) : X.lean ? X.lean() : 1.1) * k; // 판 높이만큼 올려 둔 화면(#cam)이라 아래로 그만큼 더 있다
      // 크게: 한가운데로 데려온다. 살짝: 발 높이는 그대로 두고 그쪽으로 조금만 기운다
      const tx = cl((L.big ? W / 2 : cx + (W / 2 - cx) * 0.3) - ox - (cx - ox) * z, W - ox - (W + 50 - ox) * z, -ox - (-50 - ox) * z), ty = cl((L.big ? Math.min(688, 480 + ((y1 - y0) * z) / 2) : y1) - oy - (y1 - oy) * z, H + up(W) - oy - (H + 110 - oy) * z, up(W) - oy - (-20 - oy) * z);
      size(L.big ? 1.25 / z : 1);
      return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${z.toFixed(3)})`;
    }
    // 숫자는 화면이 커져도 같은 크기로 보인다. 배율을 전투판에 적어 두면 그때마다 화면 전체를 다시 계산하므로 숫자에만 적는다
    function size(n) { if (near === n) return; near = n; X.cam().querySelectorAll('.no').forEach((e) => { e.style.scale = n === 1 ? '' : n; }); }
    const aimed = () => (L.solo ? [L.solo] : L.far ? L.goals : L.ids);
    function focus() { if (!L) return; X.all().forEach((e) => { e.classList.toggle('hot', L.ids.includes(e.dataset.id)); e.classList.toggle('goal', L.goals.includes(e.dataset.id)); }); if (!calm() && (L.near || L.solo)) X.cam().style.transform = view(aimed(), L.k); }
    // 다 물러났다: 비켜 있던 사람들이 제 앞뒤로 돌아온다
    function settle() { clearTimeout(away); away = 0; X.app.classList.remove('leave', 'under'); X.all().forEach((e) => e.classList.remove('hot', 'goal')); }
    const Z = {
      get on() { return !!L; }, has: (id) => !!L && L.ids.includes(id),
      // big: 치명타·마무리·비장의 기술·보스의 강한 공격만 크게 다가가고, 나머지는 밝은 채로 살짝 기운다
      zoom(who, goals, far, big) { if (!X.el(who)) return; settle(); const f = !!(big && far); L = { who, goals: goals.filter((g) => X.el(g)), ids: [], far: f, big: !!big, near: !big, solo: f ? who : '', k: 1, t: 0 }; L.ids = [who].concat(L.goals); X.app.classList.remove('f-close', 'lean'); X.app.classList.add(big ? 'f-close' : 'lean' /* 본 게임 모양에도 있는 이름(close·acting)을 쓰면 화면 전체를 다시 계산한다 */); focus(); },
      nigh() { if (L && !L.near) { L.near = true; L.solo = ''; focus(); } },
      flew() { if (L && L.far) Z.nigh(); }, // 날아가는 것이 있으면 맞는 쪽으로 옮겨 간다
      moved(id) { if (L && L.ids.includes(id)) { if (id === L.who && !L.far) L.near = true; focus(); } },
      join(id) { if (L && !L.ids.includes(id)) { L.ids.push(id); focus(); } },
      back() { if (L) { L.far = false; focus(); } }, // 되받아친다: 둘을 함께 담는다
      landed(id) { if (!L) return; L.t = performance.now(); if (!L.goals.includes(id)) { L.goals.push(id); if (!L.ids.includes(id)) L.ids.push(id); focus(); } },
      async linger() { const left = L && L.t ? (L.big ? 460 : 260) - (performance.now() - L.t) * X.speed() : 0; if (left > 0) await X.wait(left); }, // 맞은 순간은 이만큼 물러나지 않고 보여 준다
      end() { if (!L) return; X.app.classList.toggle('under', L.big); L = null; X.app.classList.remove('f-close', 'lean'); X.app.classList.add('leave'); clearTimeout(away); away = setTimeout(settle, 270 / X.speed()); X.dim().style.opacity = 0; X.cam().style.transform = ''; size(1); },
      drop() { L = null; near = 1; clearTimeout(away); X.app.classList.remove('f-close', 'lean', 'leave', 'under'); },
      punch(k, css) { if (L) { L.k = k || 1; focus(); } else X.cam().style.transform = k ? css : ''; },
      frame: (k) => (L ? view(aimed(), k) : ''),
      // 한 사람만 비춘다. 확대 중이 아니면 거짓을 돌려준다
      spot(id, on) { if (!L) return false; L.solo = on && X.el(id) ? id : L.far && !L.near ? L.who : ''; if (!L.solo && !L.near) X.cam().style.transform = ''; focus(); if (L.solo && on) { const [x, y, h] = X.el(id).pos, d = X.dim().style; d.setProperty('--dx', x + 'px'); d.setProperty('--dy', y - h * 0.45 + 'px'); } X.dim().style.opacity = on && L.big ? on * 0.7 : 0; return true; },
    };
    return Z;
  }
  // 펼친 쪽지: 위쪽 빈 벽에 띄운다. 누른 사람 쪽으로 붙이되 아무 몸도 가리지 않는 자리를 찾고, 없으면 폭을 줄여 본다
  // crowd: 서 있는 사람들 [x, y, 키, 머리 위치%, 적인가], lo, hi: 쓸 수 있는 왼쪽과 오른쪽 끝. 돌려주는 것은 쪽지가 차지한 네모
  function tip(app, e, html, crowd, lo, hi) {
    let t = app.querySelector('#tip'); if (!e) { if (t) t.hidden = true; return null; } if (!t) { t = document.createElement('div'); t.id = 'tip'; t.setAttribute('role', 'status'); app.append(t); }
    t.hidden = false; if (t.html !== html) { t.innerHTML = t.html = html; if (root.YD && root.YD.glue) root.YD.glue.all(t); } // 낱말을 먼저 붙여야 줄 수가 맞는다
    const body = crowd.map(([x, y, h, top, foe]) => [x - h * (foe ? 0.35 : 0.18), x + h * (foe ? 0.35 : 0.18), y - up(app.offsetWidth) - h * (0.965 - top / 100), !foe ? 4 : x === e.pos[0] ? 0.6 : 1]); // 끝 숫자: 우리 편 얼굴은 더 피하고, 누른 적은 조금 덮어도 된다
    let best = null;
    for (const [wide, tight] of [[860], [780], [700], [580], [480], [980, 1], [900, 1], [820, 1], [760, 1], [720, 1], [680, 1], [620, 1]]) { // 그래도 걸리면 글을 조금 줄여 한 줄을 던다
      t.classList.toggle('tight', !!tight); t.style.maxWidth = Math.min(wide, hi - lo) + 'px'; const w = t.offsetWidth, h = t.offsetHeight + 12, want = Math.max(lo, Math.min(hi - w, e.pos[0] - w / 2));
      for (let d = 0; d < hi - lo; d += 12) for (const x of d ? [want - d, want + d] : [want]) { if (x < lo || x + w > hi) continue; const bad = body.reduce((n, [a, c, top, v]) => n + v * Math.max(0, h - top) * Math.max(0, Math.min(c, x + w) - Math.max(a, x)), 0); if (!best || bad < best.bad - 1) best = { bad, x, wide, tight }; if (best.bad < 1) break; }
      if (best && best.bad < 200) break;
    }
    if (best) { t.classList.toggle('tight', !!best.tight); t.style.maxWidth = Math.min(best.wide, hi - lo) + 'px'; t.style.left = best.x + 'px'; } return [t.offsetLeft, t.offsetTop, t.offsetWidth, t.offsetHeight];
  }
  // 턴 종료 한 번 묻기: 쓸 행동력이 남았으면 단추가 「종료하기」로 바뀌고 위에 남은 만큼을 알린다. 한 번 더 누르면 참. 다른 곳을 누르면 calm으로 돌아간다
  const calm = (end) => { if (!end.classList.contains('sure')) return; end.classList.remove('sure'); end.textContent = '턴 종료'; };
  function sure(end, n) { if (end.classList.contains('sure')) { if (performance.now() - end.since < 250) return false; calm(end); return true; } if (!n) return true; end.since = performance.now(); end.innerHTML = `종료하기<i role="status">행동력이 ${n} 남았어요</i>`; end.classList.add('sure'); return false; }
  // 머리 위로 떠오르는 숫자와 낱말: 먼저 뜬 것과 포개지지 않게 그 위에 얹는다. 같은 낱말이 잇달아 나오면 하나만 보인다 (false)
  function pile(e, top, min = 62) {
    const t = performance.now(), cam = e.parentNode, l = [...cam.querySelectorAll(`.no[data-id="${e.dataset.id}"]`)].filter((o) => o !== e);
    if (!/\d/.test(e.textContent) && l.some((o) => o.textContent === e.textContent && t - o.t0 < 700)) { e.remove(); return false; }
    if (near !== 1) e.style.scale = near;
    const H = e.offsetHeight, half = H * near / 2, box = l.map((o) => { const c = o.y0 + o.offsetHeight / 2, h = o.offsetHeight * near / 2; return [c - h, c + h]; }); let c = top + H / 2;
    for (let n = 0; n < 9; n++) { const b = box.find(([a, z]) => c - half < z - 5 && a < c + half - 5); if (!b) break; c = b[0] - half + 3; }
    if (c - half < min && box.length) c = Math.max(...box.map((b) => b[1])) + half - 3;
    e.t0 = t; e.y0 = Math.max(min, c - H / 2); e.style.top = e.y0 + 'px'; return true;
  }
  root.FAN = { TOP, up, shell, face, slot, line, mark, loss, lens, tip, sure, calm, pile };
})(window);
