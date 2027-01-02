// 배경 캔버스: 시차 스크롤, 지점 소품, 등불의 빛
(function (root) {
  const YD = (root.YD = root.YD || {});
  const D = YD.data;
  const PX = 20; // 이동 거리 1당 화면 픽셀
  let FLOOR = 0.8; // 바닥선 (무대 높이 대비). style.css의 --floor를 읽어 온다
  const cv = document.getElementById('bg');
  const g = cv.getContext('2d');
  let W = 0, H = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motes = Array.from({ length: 46 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, s: 0.4 + ((i * 7) % 10) / 10 }));

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.parentElement.clientWidth; H = cv.parentElement.clientHeight;
    FLOOR = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--floor')) / 100 || 0.8;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  new ResizeObserver(resize).observe(cv.parentElement);

  // floor: 그림에서 바닥선이 있는 높이(비율). 그림을 바꾸면 여기도 맞춘다
  const pic = (src) => Object.assign(new Image(), { src });
  // 배경은 어둡고 흐리게 한 번 구워 둔다: 인물의 먹선과 겹쳐 보이지 않게
  function backdrop(src) {
    const c = document.createElement('canvas');
    const img = pic(src);
    img.onload = () => {
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d');
      x.filter = 'blur(2.2px) brightness(.62) saturate(.62)';
      x.drawImage(img, 0, 0);
      if (!x.filter) { x.fillStyle = 'rgba(12,11,10,.42)'; x.fillRect(0, 0, c.width, c.height); } // 사파리: 흐림 효과가 없어 어둡게만
    };
    c.width = 0;
    return c;
  }
  const BACK = {
    shallow: { img: backdrop('assets/scene/bg_shallow.jpg'), floor: 0.566 },
    archive: { img: backdrop('assets/scene/bg_archive.jpg'), floor: 0.575 },
    pump: { img: backdrop('assets/scene/bg_pump.jpg'), floor: 0.58 },
    salt: { img: backdrop('assets/scene/bg_salt.jpg'), floor: 0.58 },
    garden: { img: backdrop('assets/scene/bg_garden.jpg'), floor: 0.572 },
    chapel: { img: backdrop('assets/scene/bg_chapel.jpg'), floor: 0.588 },
    ship: { img: backdrop('assets/scene/bg_ship.jpg'), floor: 0.572 },
    deep: { img: backdrop('assets/scene/bg_deep.jpg'), floor: 0.577 },
  };
  // 소품: 화면에서의 크기(배경 높이 대비)
  const PROPS = { booth: 0.62, spring: 0.42, fork: 0.72, sacks: 0.4, wall: 0.6, camp: 0.32, valve: 0.62, plate: 0.34, needle: 0.6, chest: 0.34, altar: 0.42, dig: 0.5, x_block: 0.5, x_secret: 0.62, x_lamp: 0.66, x_lost: 0.36, x_shard: 0.36, first: 0.5,
    r_gap: 0.5, r_crack: 0.62, r_hang: 0.4, r_sconce: 0.62, r_tracks: 0.4, r_door: 0.66, r_ceil: 0.66, r_fallen: 0.36, r_tramp: 0.56 }; // r_: 직업의 물건 (jobs.js)
  for (const k in PROPS) PROPS[k] = { img: pic(`assets/scene/prop_${k}.webp`), size: PROPS[k] };
  for (const k of ['shell', 'miner', 'bell', 'bloom', 'weight', 'novice', 'sailor', 'hound']) PROPS['p2_' + k] = { img: pic(`assets/foes/${k}.webp`), size: k === 'hound' ? 0.36 : 0.5 }; // 2부: 길을 비켜 선 것들

  // 벽과 바닥 그림을 좌우로 뒤집어 가며 이어 붙인다
  function wall(b, cam, fy) {
    if (!b.img.width) return;
    const h = Math.max(fy / b.floor, (H - fy) / (1 - b.floor));
    const w = Math.ceil((h * b.img.width) / b.img.height), y = fy - b.floor * h;
    for (let i = Math.floor(cam / w); i * w - cam < W; i++) {
      const x = Math.round(i * w - cam);
      g.save();
      if (i % 2) { g.translate(x + w, 0); g.scale(-1, 1); g.drawImage(b.img, 0, y, w + 1, h); }
      else g.drawImage(b.img, x, y, w + 1, h);
      g.restore();
    }
  }
  const shape = (fill, pts) => { g.fillStyle = fill; g.beginPath(); pts(g); g.fill(); };

  function draw(run, t) {
    if (!W) return;
    const cam = run ? run.walked * PX : t * 0.006;
    const light = run ? run.light : 55;
    const fy = H * FLOOR;
    g.fillStyle = '#14130f'; g.fillRect(0, 0, W, H);
    wall(BACK[run ? (run.well ? 'deep' : run.expedition) : 'deep'] || BACK.deep, cam, fy);

    YD.scene.mark = null; // 보이는 함정의 자리 (hands-ui.js가 읽는다)
    const px = W * 0.46; // 선두의 위치
    if (run) {
      const rooms = run.map.rooms, spotX = (d) => px + (d - run.pos) * PX + W * 0.2;
      const thing = (s, x) => {
        if (s.kind === 'trap' && s.known && !s.done) YD.scene.mark = { x, y: fy, size: H * PROPS[D.EVENTS[s.id].prop].size };
        if (x < -300 || x > W + 300) return;
        if (YD.run.fights(s.kind)) { if (!s.done) lurk(x, fy, t); else prop('fork', x, fy, t); }
        else prop(s.kind === 'event' || s.kind === 'rest' || (s.kind === 'trap' && s.known) ? D.EVENTS[s.id].prop : 'fork', x, fy, t);
      };
      if (run.phase === 'battle') { /* 적이 서 있으니 소품은 치운다 */ }
      else if (run.hall) {
        thing(rooms[run.hall.from], spotX(0)); // 등 뒤로 멀어지는 방
        const h = run.map.halls[run.hall.i];
        if (h.kind !== 'empty' && !(h.kind === 'trap' && !h.known) && // 모르는 함정은 보이지 않는다
           !(h.done && h.kind === 'battle')) thing(h, spotX(D.HALL.dist / 2));
        if (h.kind === 'empty' && h.job && YD.lab.JOBS[h.job.id]) job(h, spotX(D.HALL.dist / 2), fy, t);
        thing(rooms[run.hall.to], spotX(D.HALL.dist));
      } else thing(rooms[run.at], spotX(0));
    }

    // 먼지
    if (!YD.settings || YD.settings.opt.dust) motes.forEach((m) => {
      const x = (((m.x * W * 1.3 - cam * m.s * 0.7 + (calm ? 0 : t * 0.006 * m.s)) % (W * 1.1)) + W * 1.1) % (W * 1.1);
      const y = (m.y * H + (calm ? 0 : t * 0.008 * m.s)) % H;
      g.fillStyle = `rgba(240,214,160,${0.16 * m.s})`; g.fillRect(x, y, 2.5, 2.5);
    });

    // 빛: 등불이 줄수록 원이 좁아진다
    const flick = calm ? 0 : Math.sin(t / 130) * 3 + Math.sin(t / 47) * 2;
    const rad = W * (0.26 + light * 0.0058) + flick;
    // 인물이 서는 바닥을 밝혀 발밑 윤곽을 살린다
    const pool = g.createLinearGradient(0, fy - H * 0.05, 0, fy + H * 0.1);
    pool.addColorStop(0, 'rgba(255,214,150,0)'); pool.addColorStop(0.45, `rgba(255,214,150,${0.05 + light * 0.0013})`); pool.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = pool; g.fillRect(0, fy - H * 0.05, W, H * 0.15);
    const cx = run && run.phase === 'battle' ? W * 0.45 : W * 0.3, cy = fy * 0.72;
    const warm = g.createRadialGradient(cx, cy, 0, cx, cy, rad * 0.75);
    warm.addColorStop(0, `rgba(255,178,84,${0.08 + light * 0.0024})`); warm.addColorStop(1, 'rgba(255,160,70,0)');
    g.fillStyle = warm; g.fillRect(0, 0, W, H);
    const dark = g.createRadialGradient(cx, cy, rad * 0.25, cx, cy, rad);
    dark.addColorStop(0, 'rgba(4,9,11,0)'); dark.addColorStop(1, `rgba(4,9,11,${0.9 - light * 0.0045})`);
    g.fillStyle = dark; g.fillRect(0, 0, W, H);
  }

  // 전투 지점 앞에서 어둠 속에 떠 있는 눈
  function lurk(x, fy, t) {
    for (let i = 0; i < 4; i++) {
      if (!calm && Math.sin(t / 600 + i * 2) > 0.93) continue;
      g.fillStyle = '#ffb35a';
      const ex = x + i * 52, ey = fy - 60 - ((i * 37) % 50);
      g.beginPath(); g.arc(ex, ey, 3, 0, 7); g.arc(ex + 11, ey, 3, 0, 7); g.fill();
    }
  }

  // 직업의 물건: 쓰고 나면 사라지거나, 벽등이면 켜진다
  function job(h, x, fy, t) {
    const o = YD.lab.JOBS[h.job.id], y = fy - H * (o.up || 0), size = H * PROPS[o.prop].size;
    if (h.job.done && o.gone) return;
    if (!h.job.done) YD.scene.mark = { x, y, size, low: fy - y };
    if (o.up) { g.strokeStyle = '#5d4128'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - size * 0.86); g.stroke(); }
    prop(o.prop, x, y, t, h.lit);
  }
  function prop(kind, x, fy, t, lit) {
    const p = PROPS[kind];
    if (!p || !p.img.naturalWidth) return;
    if (kind === 'camp' || lit) {
      const gy = lit ? fy - H * 0.38 : fy - 40, glow = g.createRadialGradient(x, gy, 0, x, gy, 150 + (calm ? 0 : Math.sin(t / 90) * 8));
      glow.addColorStop(0, 'rgba(235,150,60,.45)'); glow.addColorStop(1, 'rgba(235,150,60,0)');
      g.fillStyle = glow; g.fillRect(x - 170, gy - 170, 340, 340);
    }
    const size = H * p.size;
    g.drawImage(p.img, x - size / 2, fy + 8 - size * 0.965, size, size);
  }

  YD.scene = { draw };
})(window);
