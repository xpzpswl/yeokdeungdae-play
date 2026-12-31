// 기술 부채: 사람 몸 양옆에 기술을 동그랗게 세운다. 본 전투(fight-ui)와 첫 장(trial1-ui)이 같이 쓴다. 규칙은 모른다
(function (root) {
  const STEP = 97, WIDE = 150;
  // 왼쪽 n칸, 오른쪽 m칸의 자리. cx, cy: 몸 가운데, lo~hi: 세로로 쓸 수 있는 곳
  function spots(cx, cy, n, m, W, lo, hi, edge = W) { // edge: 맨 앞 적의 징표가 시작하는 곳. 오른쪽이 거기에 닿으면 왼쪽 바깥 줄에 세운다
    const tight = cx + WIDE + 48 > edge;
    const col = (c, sgn) => { const st = c > 1 ? Math.min(STEP, (hi - lo) / (c - 1)) : 0, h = (c - 1) * st, y0 = Math.max(lo, Math.min(hi - h, cy - 8 - h / 2)); return Array.from({ length: c }, (_, k) => { const v = c > 1 ? (k / (c - 1)) * 2 - 1 : 0; return [Math.max(54, Math.min(W - 54, cx + (sgn > 0 && tight ? -1 : sgn) * (WIDE - 26 * v * v + (sgn > 0 && tight ? 98 : 0)))), y0 + k * st]; }); };
    return col(n, -1).concat(col(m, 1));
  }
  // 기술 하나. o: { id, icon, name, cost(주먹 그림), pct(기세), on, na, solo, cls }
  const orb = (o, [x, y], cx, cy, k) => `<button class="sk rd ${o.cls || ''} ${o.on ? 'on' : ''} ${o.na ? 'na' : ''} ${o.solo ? 'solo' : ''}" data-k="${o.id}" aria-label="${o.name}" aria-pressed="${!!o.on}" style="left:${x}px;top:${y}px;--dx:${cx - x}px;--dy:${cy - y}px;--k:${k}">${o.icon}<span class="co">${o.pct === undefined ? o.cost : `<em>${o.pct}%</em>`}</span></button>`;
  // 아래 판: 고른 기술의 이름과 효과. go가 있으면 여기서 바로 쓴다
  const plate = (o) => `<div class="tl ${o.bad ? 'bad' : ''}"><button class="back" aria-label="뒤로"></button><div class="tx"><b>${o.name}</b>${o.text ? `<small>${o.text}</small>` : ''}</div>${o.go ? '<button class="go">사용하기</button>' : ''}</div>`;
  // 머리 위 징표: 숫자는 상자 없이 징표 위에
  const mark = (big, small, ally) => `<div class="gs">${big ? `<b>${big}</b>` : ''}${small ? `<small>${small}</small>` : ''}<img class="mk" src="assets/ui/mark_${ally ? 'ally' : 'foe'}.webp" alt=""></div>`;
  // 그림 위쪽이 빈 적: 머리가 시작하는 높이(%). 징표가 머리 바로 위에 오게 한다 (그림에서 잰 값)
  const TOP = {f_cart: 34, f_crab: 43, f_pot: 26, hound: 31, miner: 21, moth: 16, scale: 36, shell: 9, spider: 36, weight: 19};
  root.FAN = { TOP, spots, orb, plate, mark };
})(window);
