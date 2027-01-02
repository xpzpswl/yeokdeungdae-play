// 게임을 켤 때의 로딩. 밤의 대장간에서 검이 손잡이부터 끝까지 달궈진다(그림은 index.html 맨 앞에 있다). 그 뒤에서 연습용 싸움을 차려 치명타 같은 효과를 한 번씩 그려 둔다.
// 처음 쓰는 효과는 그래픽 장치가 준비하는 동안 화면이 멎는다. 싸우는 도중이 아니라 여기서 멎게 하는 것이다
(function (root) {
  const YD = root.YD, modal = document.getElementById('modal'), cover = document.getElementById('boot'), LIMIT = 6500, FROM = 0.25; // LIMIT: 아무리 느려도 이만큼 지나면 타이틀을 보여 준다. FROM: 여기까지는 스크립트를 받으며 찼다
  const wait = (n) => new Promise((r) => setTimeout(r, n));
  async function start() {
    if (!cover) return; cover.ready = true; cover.style.animation = 'none';
    if (modal.hidden || !YD.fight || !YD.fight.cold()) { cover.remove(); return; }
    const tell = (p) => { cover.style.setProperty('--p', Math.max(0, Math.min(1, p))); cover.setAttribute('aria-valuenow', Math.round(p * 100)); }; tell(FROM);
    const title = new Image(); title.src = 'assets/scene/title.jpg'; const ready = title.decode().catch(() => {}); // 로딩이 걷히면 바로 보일 그림
    modal.style.visibility = 'hidden'; // 타이틀이 불투명하게 덮고 있으면 브라우저가 그 뒤를 그리지 않는다
    try {
      await Promise.race([Promise.all([...cover.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))), wait(1500)]); cover.classList.add('on'); await wait(60);
      await Promise.race([YD.fight.preheat(cover, (p) => tell(FROM + p * (0.97 - FROM))), wait(LIMIT)]);
      if (!modal.hidden) await Promise.race([ready, wait(1500)]);
    } catch (e) { console.error('BOOT ' + e.stack); /* 준비하지 못하면 첫 싸움에서 준비한다 */ }
    modal.style.visibility = '';
    if (!modal.hidden) { tell(1); await wait(320); cover.classList.add('out'); const f = modal.querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); await wait(380); } // 로딩 중에 다른 화면이 열렸으면 바로 비킨다
    cover.remove();
  }
  YD.boot = { done: start() };
})(window);
