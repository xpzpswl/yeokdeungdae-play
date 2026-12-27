// 긴 여정 묶음의 화면 조각: 새 이야기 고르기, 깊이 고르기, 결말. town-ui.js와 ui.js가 부른다. 규칙은 journey.js에 있다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab;
  let pick = { mode: 'norm', long: false };
  let depth = 0;

  function showSetup() {
    const m = Lab.MODES[pick.mode], n = (long) => m.nights[+long];
    YD.ui.modal(`<h2>어떤 이야기를 시작할까</h2><div class="setup"><h3>어려움</h3><div class="choices three">${Object.keys(Lab.MODES).map((k) => `<button type="button" class="${k === pick.mode ? 'sel' : ''}" data-j="mode" data-v="${k}" aria-pressed="${k === pick.mode}"><b>${Lab.MODES[k].name}</b><small>${Lab.MODES[k].desc}</small></button>`).join('')}</div>
      <h3>길이</h3><div class="choices two"><button type="button" class="${pick.long ? '' : 'sel'}" data-j="long" data-v="" aria-pressed="${!pick.long}"><b>${n(false)}밤</b><small>지금까지 하던 길이. 네다섯 곳을 돌파하고 마지막 층으로 간다.</small></button><button type="button" class="${pick.long ? 'sel' : ''}" data-j="long" data-v="1" aria-pressed="${pick.long}"><b>${n(true)}밤</b><small>탐험지마다 얕게, 보통, 깊게를 고른다. 새 보스가 나오고, 마지막 층은 두 조가 나누어 간다.</small></button></div></div>
      <div class="row"><button type="button" class="main" data-j="start">시작한다</button><button type="button" data-j="back">돌아가기</button></div>`, 'wide');
  }
  const ACT = {
    mode(v) { pick.mode = v; showSetup(); },
    long(v) { pick.long = !!v; showSetup(); },
    start() { YD.ui.begin(Object.assign({}, pick)); },
    back() { if (document.body.dataset.mode === 'town' && YD.townUI.campaign && !YD.townUI.campaign.over) YD.ui.closeModal(); else YD.ui.showTitle(); },
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-j]');
    if (!t) return;
    e.stopPropagation();
    YD.sound.play('click');
    ACT[t.dataset.j](t.dataset.v);
    const again = document.querySelector(`#modal [data-j="${t.dataset.j}"][data-v="${t.dataset.v}"]`);
    if (again) again.focus({ preventScroll: true });
  });

  // ---------- 등대 입구 ----------
  const depthOf = (c, exp) => (Lab.hasDepth(c, exp) ? Math.min(depth, Lab.depthMax(c, exp)) : undefined);
  function depths(c, exp) {
    if (!Lab.hasDepth(c, exp)) return '';
    const now = depthOf(c, exp);
    return `<div class="depths">${Lab.DEPTHS.map((d, i) => { const no = Lab.depthWhy(c, exp, i); return `<button type="button" class="${i === now ? 'sel' : ''}" data-t="depth" data-v="${i}" aria-pressed="${i === now}" aria-disabled="${!!no}" title="${no || d.desc}"><b>${d.name}</b>${Lab.reached(c, exp) > i ? '<em>돌파</em>' : ''}</button>`; }).join('')}<span>${Lab.DEPTHS[now].desc}</span></div>`;
  }
  const core = (c, exp) => (Lab.twofold(c) ? `<button type="button" class="exp core ${exp === 'j_core' ? 'sel' : ''}" data-t="exp" data-v="j_core" aria-disabled="${!Lab.coreOpen(c)}" aria-pressed="${exp === 'j_core'}" title="${D.EXPEDITIONS.j_core.desc}"><b>등실 심장부</b><i>${Lab.coreOpen(c) ? '마지막' : '잠김'}</i></button>` : '');
  const outTag = (c, h) => (Lab.twofold(c) && h.jOut ? '<b class="outtag" title="「뒤집힌 등실」의 바깥을 지나왔다. 심장부에는 갈 수 없다">바깥 다녀옴</b>' : '');
  const badge = (c) => (c.j ? ` · ${Lab.MODES[Lab.modeOf(c)].name}` : '');

  // ---------- 결말 ----------
  function ending(c) {
    const id = Lab.ending(c), e = Lab.ENDS[id];
    return { title: e.title, text: e.text, pic: Lab.on(c, 'j_end') ? `<img class="endpic" src="assets/scene/${e.pic}.jpg" alt="">` : '', over: Lab.on(c, 'j_end') ? `승리 · 결말 「${e.name}」` : '승리' };
  }

  Object.assign(YD.heroesUI.ACT, {
    depth(d, c) { const no = Lab.depthWhy(c, YD.townUI.exp, +d.v); if (no) YD.ui.toast(no); else depth = +d.v; },
  });
  YD.journeyUI = { showSetup, depthOf, depths, core, outTag, badge, ending };
})(window);
