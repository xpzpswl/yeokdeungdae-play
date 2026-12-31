// 첫 장: 새 게임을 처음 시작하면 프롤로그 다음에 trial1.html의 이야기를 화면 가득 띄우고, 끝나면 마을로 잇는다.
(function (root) {
  const YD = root.YD; let frame = null, then = null;
  const F = YD.first = {
    get on() { return !!frame; },
    play(f) {
      if (frame) return; then = f; frame = document.createElement('iframe'); frame.id = 'first'; frame.title = '첫 장'; frame.allow = 'autoplay';
      frame.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:9999;background:#000';
      frame.src = `trial1.html?story=1&speed=${YD.fx.speed || 1}${YD.sound.on ? '' : '&mute=1'}&m=${YD.audio.level('music') / 7}&s=${YD.audio.level('sfx') / 7}${YD.settings.opt.shake ? '' : '&still=1'}`;
      document.documentElement.append(frame); frame.focus();
    },
    end() { if (!frame) return; frame.remove(); frame = null; const f = then; then = null; if (f) f(); },
  };
  root.addEventListener('message', (e) => { if (frame && e.source === frame.contentWindow && e.data === 'heirloom:first-done') F.end(); if (frame && e.source === frame.contentWindow && e.data === 'heirloom:first-exit') root.location.reload(); }); // 나가기: 바깥 게임을 새로 열어 타이틀로 간다
})(window);
