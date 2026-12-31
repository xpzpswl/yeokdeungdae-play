// 타이틀: 새 게임, 불러오기, 옵션, 끝내기. ui.js보다 먼저 읽고, 부를 때 YD.ui를 쓴다.
(function (root) {
  root.YD.VERSION = '0.60'; // 올릴 때마다 바꾼다. 타이틀과 전투 메뉴에 보인다
  const YD = root.YD, K = YD.camp, D = YD.data, A = YD.audio;
  let mode = 'normal', drop = 0, from = '', over = 0;
  const page = (html, cls) => YD.ui.modal(`<div class="t-in ${cls || ''}">${html}</div><p class="t-ver">버전 ${YD.VERSION}${YD.glass && YD.glass.soft ? 'b' : ''}</p>`, 'titlepage');
  const btn = (act, label, note, cls, v) => `<button type="button" class="${cls || ''}" data-m="${act}" data-v="${v === undefined ? '' : v}">${label}${note ? `<small>${note}</small>` : ''}</button>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const about = (c) => `${c.guild ? `${esc(K.guildOf(c))} · ` : ''}${K.MODES[c.mode].name} · 탐험 ${c.trips}번 · 용병 ${c.roster.length}명${c.raids ? ` · 레이드 ${c.raids}승` : ''}${c.run ? ' · 탐험 중' : ''}`;
  const logo = '<header class="t-logo"><h1>HEIRLOOM</h1><p>사람보다 오래 산 장비들의 이야기</p></header>';
  function show() {
    YD.ui.leave();
    delete document.body.dataset.mode;
    const n = YD.townUI.last(), c = n && YD.townUI.slots()[n - 1];
    page(`${logo}<nav class="t-menu">${c ? btn('resume', '이어하기', about(c), 'main') : ''}${btn('new', '새 게임', '', c ? '' : 'main')}${btn('load', '불러오기')}${btn('opts', '옵션')}${btn('quit', '끝내기')}</nav>`);
  }
  function fresh() {
    const l = YD.townUI.slots(), free = l.findIndex((c) => !c) + 1;
    page(`<h2>새 게임</h2><p class="t-note">난이도는 중간에 바꿀 수 없다.</p><div class="t-modes">${Object.keys(K.MODES).map((k) => `<button type="button" class="${k === mode ? 'sel' : ''}" data-m="mode" data-v="${k}" aria-pressed="${k === mode}"><b>${K.MODES[k].name}</b><small>${K.MODES[k].desc}</small></button>`).join('')}</div>
      ${free ? `<div class="row">${btn('start', '시작한다', `저장 칸 ${free}`, 'main', free)}${btn('back', '돌아가기')}</div>` : `<p class="t-note">저장 칸이 모두 찼다. 덮어쓸 칸을 골라야 한다.</p><div class="row">${l.map((c, i) => btn('start', over === i + 1 ? '지우고 시작? 다시 누르기' : `칸 ${i + 1}에 덮어쓰기`, about(c), '', i + 1)).join('')}${btn('back', '돌아가기')}</div>`}`, 'wide');
  }
  function load() {
    const l = YD.townUI.slots();
    page(`<h2>불러오기</h2><div class="t-slots">${l.map((c, i) => (c ? `<div>${btn('pick', `칸 ${i + 1}`, about(c), 'main', i + 1)}${btn('drop', drop === i + 1 ? '정말 지울까?' : '지우기', '', '', i + 1)}</div>` : `<div><p>칸 ${i + 1}<small>비어 있다</small></p></div>`)).join('')}</div><div class="row">${btn('back', '돌아가기')}</div>`, 'wide');
  }
  function opts() {
    const vol = (k, n) => `<div class="t-vol"><b>${n}</b>${btn('vol', '−', '', '', k + ':-1')}<span role="img" aria-label="${n} ${A.opt[k]} / 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < A.opt[k] ? 'on' : ''}"></i>`).join('')}</span>${btn('vol', '+', '', '', k + ':1')}</div>`;
    page(`<h2>옵션</h2><div class="t-opts">${vol('music', '배경음')}${vol('sfx', '효과음')}<div>${btn('mute', A.opt.on ? '소리 켬' : '소리 끔', '눌러서 바꾼다')}${btn('speed', `전투 속도 ${YD.ui.speed}×`, '눌러서 바꾼다')}${YD.phone.full ? btn('full', '전체 화면', '켜고 끈다') : ''}</div></div><div class="row">${btn('intro', '프롤로그 다시 보기')}${YD.tutor.seen() ? btn('tutor', '튜토리얼 다시 보기', '새 게임을 시작할 때') : ''}${btn('help', '조작과 규칙')}${btn('back', '돌아가기', '', 'main')}</div>`, 'wide');
  }
  const ACT = {
    resume() { YD.ui.closeModal(); YD.townUI.resume(); },
    new() { over = 0; fresh(); }, load() { drop = 0; load(); }, opts, back: show,
    mode(v) { mode = v; fresh(); },
    start(v) { if (YD.townUI.slots()[v - 1] && over !== +v) { over = +v; return fresh(); } over = 0; YD.ui.begin(mode, +v); },
    pick(v) { YD.ui.closeModal(); YD.townUI.resume(+v); },
    drop(v) { if (drop !== +v) drop = +v; else { YD.townUI.drop(+v); drop = 0; } load(); },
    vol(v) { const [k, n] = v.split(':'); A.set(k, Math.max(0, Math.min(10, A.opt[k] + +n))); opts(); },
    mute() { A.set('on', !A.opt.on); document.getElementById('soundBtn').textContent = A.opt.on ? '소리 켬' : '소리 끔'; opts(); },
    speed() { document.getElementById('speedBtn').click(); opts(); }, full() { YD.phone.full(); },
    help() { YD.ui.help(); }, intro() { YD.intro.play(opts); }, tutor() { YD.tutor.mark(false); opts(); YD.ui.toast('다음에 새 게임을 시작하면 튜토리얼이 다시 나온다'); },
    // 브라우저는 스스로 연 창만 닫게 해 준다. 못 닫으면 닫아도 된다고 알린다
    quit() { window.close(); setTimeout(() => page(`<h2>안녕히</h2><p class="t-note">지금까지 한 것은 모두 저장했다. 이제 창을 닫아도 된다.</p><div class="row">${btn('back', '타이틀로', '', 'main')}</div>`, 'wide'), 150); },
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-m]');
    if (!t) return;
    e.stopPropagation(); YD.sound.play('click');
    const { m, v } = t.dataset;
    ACT[m](v);
    const again = document.querySelector(`#modal [data-m="${m}"][data-v="${v}"]`);
    if (again) again.focus({ preventScroll: true });
  });
  YD.titleUI = { show };
})(window);
