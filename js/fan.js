// 전투의 아래 판: 왼쪽에 우리 얼굴, 가운데에 고른 사람의 기술, 오른쪽에 배낭과 도망. 본 전투(fight-ui)와 첫 장(trial1-ui)이 같이 쓴다. 규칙은 모른다
(function (root) {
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
  function lens(X) {
    const H = 720, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    let L = null; // { who 치는 사람, goals 맞는 사람들, ids 함께 담을 사람들, far 멀리서 치나, near 이미 다가갔나, solo 한 사람만 비출 때, k 한 번 더 다가가는 배율, t 맞은 때 }
    function view(ids, k = 1) {
      const W = X.W(), l = ids.filter((id) => X.el(id) && X.el(id).pos).map((id) => X.el(id).pos.concat((X.top(id) || 2) / 100)); if (!l.length) return '';
      const ox = W * 0.36, oy = H * 0.6, x0 = Math.min(...l.map(([x, , h]) => x - h * 0.42)), x1 = Math.max(...l.map(([x, , h]) => x + h * 0.42)), y0 = Math.min(...l.map(([, y, h, t]) => y - h * (0.965 - t))), y1 = Math.max(...l.map(([, y]) => y));
      const z = cl(Math.min((W * 0.84) / (x1 - x0), 540 / (y1 - y0)), 1.12, 1.8) * k; // 판 높이만큼 올려 둔 화면(#cam)이라 아래로 56만큼 더 있다
      const tx = cl(W / 2 - ox - ((x0 + x1) / 2 - ox) * z, W - ox - (W + 50 - ox) * z, -ox - (-50 - ox) * z), ty = cl(Math.min(688, 480 + ((y1 - y0) * z) / 2) - oy - (y1 - oy) * z, H + 56 - oy - (H + 110 - oy) * z, 56 - oy - (-20 - oy) * z);
      X.app.style.setProperty('--z', z.toFixed(3));
      return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${z.toFixed(3)})`;
    }
    const aimed = () => (L.solo ? [L.solo] : L.far ? L.goals : L.ids);
    function focus() { if (!L) return; X.all().forEach((e) => { e.classList.toggle('hot', L.ids.includes(e.dataset.id)); e.classList.toggle('goal', L.goals.includes(e.dataset.id)); }); if (!calm() && (L.near || L.solo)) X.cam().style.transform = view(aimed(), L.k); }
    const Z = {
      get on() { return !!L; }, has: (id) => !!L && L.ids.includes(id),
      zoom(who, goals, far) { if (!X.el(who)) return; L = { who, goals: goals.filter((g) => X.el(g)), ids: [], far, near: false, solo: far ? who : '', k: 1, t: 0 }; L.ids = [who].concat(L.goals); X.app.classList.add('close'); focus(); },
      nigh() { if (L && !L.near) { L.near = true; L.solo = ''; focus(); } },
      flew() { if (L && L.far) Z.nigh(); }, // 날아가는 것이 있으면 맞는 쪽으로 옮겨 간다
      moved(id) { if (L && L.ids.includes(id)) { if (id === L.who && !L.far) L.near = true; focus(); } },
      join(id) { if (L && !L.ids.includes(id)) { L.ids.push(id); focus(); } },
      back() { if (L) { L.far = false; focus(); } }, // 되받아친다: 둘을 함께 담는다
      landed(id) { if (!L) return; L.t = performance.now(); if (!L.goals.includes(id)) { L.goals.push(id); if (!L.ids.includes(id)) L.ids.push(id); focus(); } },
      async linger() { const left = L && L.t ? 460 - (performance.now() - L.t) * X.speed() : 0; if (left > 0) await X.wait(left); }, // 맞은 순간은 이만큼 물러나지 않고 보여 준다
      end() { if (!L) return; L = null; X.app.classList.remove('close'); X.all().forEach((e) => e.classList.remove('hot', 'goal')); X.dim().style.opacity = 0; X.cam().style.transform = ''; },
      drop() { L = null; X.app.classList.remove('close'); },
      punch(k, css) { if (L) { L.k = k || 1; focus(); } else X.cam().style.transform = k ? css : ''; },
      frame: (k) => (L ? view(aimed(), k) : ''),
      // 한 사람만 비춘다. 확대 중이 아니면 거짓을 돌려준다
      spot(id, on) { if (!L) return false; L.solo = on && X.el(id) ? id : L.far && !L.near ? L.who : ''; if (!L.solo && !L.near) X.cam().style.transform = ''; focus(); if (L.solo && on) { const [x, y, h] = X.el(id).pos; X.app.style.setProperty('--dx', x + 'px'); X.app.style.setProperty('--dy', y - h * 0.45 + 'px'); } X.dim().style.opacity = on ? on * 0.7 : 0; return true; },
    };
    return Z;
  }
  // 펼친 쪽지: 그 사람을 가리지 않게 옆에 붙인다. 왼쪽이 좁으면 오른쪽. 무대가 56만큼 올라가 있어 위아래 끝도 그만큼 내려 잡는다
  function beside(it, e, W) {
    const [x, y, h] = e.pos, wd = it.offsetWidth, ht = it.offsetHeight, half = h * 0.4 + 8; let l = x - half - wd; if (l < 12) l = x + half;
    it.style.marginLeft = it.style.marginTop = '0'; it.style.transform = 'none'; it.style.left = Math.max(12, Math.min(W - 12 - wd, l)) - e.offsetLeft + 'px'; it.style.top = Math.max(126, Math.min(608 - ht, y - h * 0.8)) - e.offsetTop + 'px';
  }
  // 머리 위로 떠오르는 숫자와 낱말: 먼저 뜬 것과 포개지지 않게 그 위에 얹는다. 같은 낱말이 잇달아 나오면 하나만 보인다 (false)
  function pile(e, top, min = 62) {
    const t = performance.now(), cam = e.parentNode, near = e.closest('.close') ? 1.25 / (parseFloat(getComputedStyle(e).getPropertyValue('--z')) || 1.25) : 1, l = [...cam.querySelectorAll(`.no[data-id="${e.dataset.id}"]`)].filter((o) => o !== e);
    if (!/\d/.test(e.textContent) && l.some((o) => o.textContent === e.textContent && t - o.t0 < 700)) { e.remove(); return false; }
    const H = e.offsetHeight, half = H * near / 2, box = l.map((o) => { const c = o.y0 + o.offsetHeight / 2, h = o.offsetHeight * near / 2; return [c - h, c + h]; }); let c = top + H / 2;
    for (let n = 0; n < 9; n++) { const b = box.find(([a, z]) => c - half < z - 5 && a < c + half - 5); if (!b) break; c = b[0] - half + 3; }
    if (c - half < min && box.length) c = Math.max(...box.map((b) => b[1])) + half - 3;
    e.t0 = t; e.y0 = Math.max(min, c - H / 2); e.style.top = e.y0 + 'px'; return true;
  }
  root.FAN = { TOP, shell, face, slot, line, mark, loss, lens, beside, pile };
})(window);
