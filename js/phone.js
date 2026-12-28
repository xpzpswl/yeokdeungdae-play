// 휴대폰·태블릿: 게임 전체를 한 장으로 보고 화면에 맞게 줄인다. 휴대폰을 세로로 들면 옆으로 돌려 그린다.
// 컴퓨터에서는 아무 일도 하지 않는다.
(function (root) {
  const YD = (root.YD = root.YD || {});
  const doc = document.documentElement;
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const phone = touch && Math.min(screen.width, screen.height) < 600;
  const TALL = 460; // 휴대폰 화면의 높이를 몇 칸으로 볼지. 줄이면 글자가 커진다
  // 손가락이 닿은 자리를 줄이고 돌린 화면 안의 자리로 바꾼다
  let now = { k: 1, turned: false, w: 0 };
  const point = (x, y) => (now.turned ? [y / now.k, (now.w - x) / now.k] : [x / now.k, y / now.k]);
  YD.phone = { touch, phone, point };
  if (!touch) return;
  doc.classList.add('touch');
  if (phone) { doc.classList.add('phone'); document.getElementById('phoneCss').media = 'all'; document.querySelectorAll('.phone-css, .phoneCss').forEach((l) => { l.media = 'all'; }); }
  const typing = () => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName);
  function fit() {
    if (typing()) return; // 자판이 올라와 화면이 줄어든 것이다
    const w = innerWidth, h = innerHeight, turned = phone && h > w;
    const long = turned ? h : w, short = turned ? w : h;
    const k = phone ? Math.min(short / TALL, long / 960) : Math.min(1, w / 960, h / 600);
    now = { k, turned, w };
    const W = long / k, H = short / k, s = doc.style;
    s.setProperty('--w', W + 'px'); s.setProperty('--h', H + 'px');
    s.setProperty('--vw', W / 100 + 'px'); s.setProperty('--vh', H / 100 + 'px');
    s.setProperty('--fit', turned ? `translateX(${w}px) rotate(90deg) scale(${k})` : `scale(${k})`);
  }
  addEventListener('resize', fit);
  addEventListener('focusout', () => setTimeout(fit, 350));
  addEventListener('orientationchange', () => setTimeout(fit, 300));
  fit();
  // 전체 화면: 되는 기기에서는 가로로 고정까지 한다
  YD.phone.full = doc.requestFullscreen && async function () {
    try {
      if (document.fullscreenElement) return void (await document.exitFullscreen());
      await doc.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation.lock('landscape');
    } catch (e) { /* 가로 고정이 안 되는 기기: 돌려 그린 화면으로 하면 된다 */ }
  };
})(window);
