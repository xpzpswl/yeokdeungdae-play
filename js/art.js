// 그림 파일 연결. 원본은 Codex(이미지 생성)로 만든 PNG다.
// 캐릭터: 정사각형, 투명 배경, 발끝 높이가 같다. 아군은 오른쪽, 적은 왼쪽을 본다. 모두 공격 자세와 맞는 자세가 있다.
(function (root) {
  const YD = (root.YD = root.YD || {});
  const isHero = (key) => !!YD.data.HEROES[key];
  // 레이드 보스: 제 그림이 오기 전까지 빌려 쓴다
  const LEND = { g_titan: 'f_giant', g_arm: 'f_hand', g_eye: 'f_lamp' };
  const own = (key) => LEND[key] || key;
  const src = (key, pose) => (isHero(key) ? `assets/chars/${key}_${pose}.webp` : `assets/foes/${own(key)}${pose === 'idle' ? '' : '_' + pose}.webp`);
  const img = (key, pose) => `<img class="${pose}" src="${src(key, pose)}" alt="" draggable="false">`;
  // 전투·이동 화면용: 공격·피격 자세를 미리 넣어 두고 CSS로 바꿔 보여 준다
  const figure = (key) => img(key, 'idle') + img(key, 'attack') + img(key, 'hurt');
  const portrait = (key) => img(key, 'idle');
  // 작은 칸에는 얼굴만 잘라 둔 `_face` 그림을 쓴다
  const head = (key) => `<img class="bust" src="${src(key, 'face')}" alt="" draggable="false">`;
  const face = (key) => `<span class="face">${head(key)}</span>`;
  // 기술·소모품·유물의 id가 곧 파일 이름이다
  const icon = (id) => `<img class="icon" src="assets/icons/${(YD.data.ICON || {})[id] || id}.webp" alt="" draggable="false">`;
  YD.art = { figure, portrait, head, face, icon };
})(typeof window !== 'undefined' ? window : globalThis);
