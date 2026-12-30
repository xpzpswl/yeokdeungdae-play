// 프롤로그: 새 게임을 시작하면 그림과 글이 차례로 넘어간다. 누르면 다음, 건너뛸 수 있다
(function (root) {
  const YD = root.YD;
  // 그림 이름, 글(줄마다 따로 떠오른다), 그림이 움직이는 방향
  const PAGES = [
    ['pro1', ['하늘에는 천족이 살았고, 땅 밑에는 악마족이 살았다.', '그 사이에 있는 땅에는 아직 이름이 없었다.'], 'in'],
    ['pro2', ['두 종족은 그 땅을 두고 싸웠다.', '전쟁은 칠천 년이나 이어졌다.'], 'left'],
    ['pro3', ['칠천 년이 지나자, 왜 싸우는지 아무도 기억하지 못했다.', '살아남은 이보다 죽은 이가 많았다.'], 'out'],
    ['pro4', ['마침내 천족의 수장과 악마족의 수장이 마주 섰다.', '둘은 서로를 겨누지 않고, 무기를 땅에 꽂았다.'], 'in'],
    ['pro5', ['그리고 모든 병사와 함께 스스로 봉인 속에 잠들었다.', '잠들고 싶은지, 병사들에게는 아무도 묻지 않았다.'], 'out'],
    ['pro6', ['전장에는 땅에 꽂힌 무기만 남았다.', '그 위로 비가 내리고, 녹이 슬고, 풀이 자랐다.'], 'right'],
    ['pro7', ['긴 세월이 흘러 그 땅에서 새 생명이 태어났다.', '천족도 닮고 악마족도 닮은 그들을, 인간이라 불렀다.'], 'in'],
    ['pro8', ['밤이면 땅의 틈에서 흉측한 것들이 기어 나왔다.', '인간은 그것들을 몬스터라 부르며, 횃불과 돌을 들고 버텼다.'], 'out'],
    ['pro9', ['어느 날, 누군가 땅에 꽂힌 낡은 무기를 뽑았다.', '몬스터가 처음으로 물러섰다. 그때 땅이 조금 흔들렸다.'], 'in'],
    ['pro10', ['그러나 인간은 죽고, 무기는 다른 사람의 손으로 넘어갔다.', '싸움터에 끝까지 남는 것은 언제나 장비였다.'], 'right'],
    ['pro11', ['그리고 지금, 몬스터는 해마다 더 사나워지고 있다.', '봉인에 금이 가고 있지만, 까닭을 아는 사람은 없다.'], 'in'],
    ['pro12', ['이것은 사람보다 오래 산 장비들의 이야기다.', '첫 장은, 첫 장비를 찾던 날부터 시작된다.'], 'out'],
  ];
  const url = (i) => `assets/scene/${PAGES[i][0]}.jpg`;
  let at = -1, timer = 0, done = null, since = 0;
  const box = () => document.querySelector('.p-stage');
  function go(i) {
    clearTimeout(timer);
    const el = box();
    if (!el) return;
    if (i >= PAGES.length) return end();
    at = i; since = performance.now();
    const [, lines, way] = PAGES[i], pic = document.createElement('div');
    pic.className = `p-pic ${way}`; pic.style.backgroundImage = `url(${url(i)})`;
    const pics = el.querySelector('.p-pics');
    pics.append(pic);
    while (pics.children.length > 2) pics.firstChild.remove();
    el.querySelector('.p-text').innerHTML = lines.map((t, n) => `<p style="animation-delay:${0.5 + n * 1.5}s">${t}</p>`).join('');
    el.querySelectorAll('.p-dots i').forEach((d, n) => d.classList.toggle('on', n <= i));
    el.querySelector('[data-p=next]').textContent = i === PAGES.length - 1 ? '시작한다' : '다음 ▶';
    if (PAGES[i + 1]) new Image().src = url(i + 1); // 다음 그림을 미리 받는다
    if (i < PAGES.length - 1) timer = setTimeout(() => go(i + 1), 4200 + lines.join('').length * 85);
  }
  function next() {
    // 글이 다 뜨기 전에 누르면 글부터 보여 준다
    const el = box(), slow = el && [...el.querySelectorAll('.p-text p')];
    if (slow && !el.querySelector('.p-text').classList.contains('all') && performance.now() - since < 2600) return el.querySelector('.p-text').classList.add('all');
    if (el) el.querySelector('.p-text').classList.remove('all');
    go(at + 1);
  }
  function end() {
    clearTimeout(timer);
    const f = done; done = null; at = -1;
    YD.ui.closeModal();
    if (f) f();
  }
  function play(then) {
    done = then;
    YD.ui.modal(`<div class="p-stage" aria-live="polite"><div class="p-pics" aria-hidden="true"></div><div class="p-text"></div><div class="p-foot"><span class="p-dots" aria-hidden="true">${PAGES.map(() => '<i></i>').join('')}</span><button type="button" data-p="skip">건너뛰기</button><button type="button" class="main" data-p="next">다음 ▶</button></div></div>`, 'prologue');
    document.querySelector('[data-p=next]').focus({ preventScroll: true });
    go(0);
  }
  document.addEventListener('click', (e) => {
    if (at < 0 || !box()) return;
    const b = e.target.closest('[data-p]');
    if (!b && !e.target.closest('.p-stage')) return;
    e.stopPropagation();
    if (b && b.dataset.p === 'skip') end(); else next();
  });
  document.addEventListener('keydown', (e) => {
    if (at < 0 || !box()) return;
    const k = e.key;
    if (k === 'Escape') end(); else if (k === 'ArrowRight' || ((k === ' ' || k === 'Enter') && !e.target.closest('button'))) next(); else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  YD.intro = { play, PAGES, get at() { return at; } };
})(window);
