// 손으로 하는 탐험(실험실 41번): 통로를 앞뒤로 걷고, 알아챈 함정은 눌러서 푼다. run.js가 부른다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, on = Lab.on;
  Object.assign(Lab.LIST, {
    r_trap: { no: 41, name: '함정 눌러서 풀기', icon: 'x_key', desc: '미리 알아챈 함정은 빛난다. 멈춰 서서 누르면 손이 빠른 사람이 풀고, 그냥 걸어가면 밟는다. 못 알아챈 함정은 막을 수 없다.', where: '던전의 통로' },
  });
  Object.assign(Lab.WEIGHT, { r_trap: 0 });

  const NEAR = 14; // 함정 이만큼 앞에서 알아챈다
  const THIEF = { rogue: 100, hook: 80, h_mask: 75, h_hound: 70 }; // 손이 빠른 직업. 나머지는 서툴다
  const CLUMSY = 45, PER_LEVEL = 2, DETOUR = 8;
  const mid = D.HALL.dist / 2;
  const live = (run, h) => on(run, 'r_trap') && !!h && h.kind === 'trap' && !h.done;
  // 지금 눌러서 풀 수 있는 함정. 없으면 null
  function atTrap(run) {
    if (!run || run.phase !== 'walk' || !run.hall) return null;
    const h = run.map.halls[run.hall.i];
    return live(run, h) && h.look === 1 && run.pos >= mid - NEAR - 0.01 ? h : null;
  }
  const isThief = (h) => !!THIEF[h.key];
  const chanceOf = (h) => Math.min(THIEF[h.key] === 100 ? 100 : 98, (THIEF[h.key] || CLUMSY) + PER_LEVEL * Lab.levelOf(h));
  // 가장 잘 푸는 사람
  const hand = (run) => run.party.slice().sort((a, b) => chanceOf(b) - chanceOf(a))[0];
  // 다음에 멈출 자리와 까닭. 알아챌지는 한 번만 굴린다
  function stopAt(run, h, stop, spot) {
    if (!live(run, h)) return Lab.jobStop(run, h, stop);
    if (h.look !== 0 && run.pos < mid - NEAR) return mid - NEAR; // 물러났다 다시 와도 앞에서 멈춘다
    if (h.look === undefined) { h.look = h.known || run.rng.chance(spot(run)) ? 1 : 0; if (h.look) h.known = true; }
    return stop;
  }
  function done(run, h) { h.done = true; run.party.forEach((o) => { o.stress = Math.round(o.stress); }); }
  // 풀어 본다: { good, who, text, notes }
  function disarm(run) {
    const h = atTrap(run);
    if (!h) return null;
    const ev = D.EVENTS[h.id], who = hand(run), good = run.rng.chance(chanceOf(who));
    const r = YD.run.applyEffects(run, good ? { silver: isThief(who) ? 12 : 8 } : ev.fx);
    if (good) run.stats.traps = (run.stats.traps || 0) + 1;
    done(run, h);
    return { good, who, title: ev.title, text: good ? ev.disarm : YD.run.named(ev.fail, r.who), notes: r.notes, hit: good ? null : r.who };
  }
  // 잠긴 상자 함정에는 열쇠가 듣는다 (explore.js의 도구)
  function trapKey(run) {
    const h = atTrap(run), t = h && on(run, 'tools') && YD.explore.TOOLS[D.EVENTS[h.id].prop];
    return t && run.items[t.tool] > 0 ? t : null;
  }
  function openTrap(run) {
    const h = atTrap(run), t = trapKey(run);
    if (!t) return null;
    const x = YD.explore.state(run), know = (x.know = x.know || {}), p = D.EVENTS[h.id].prop, k = (know[p] = know[p] || { ok: null, no: [] });
    run.items[t.tool]--;
    k.ok = t.tool;
    const r = YD.run.applyEffects(run, t.fx);
    run.stats.traps = (run.stats.traps || 0) + 1;
    done(run, h);
    return { good: true, who: null, text: YD.run.named(t.text, r.who), notes: [`${D.ITEMS[t.tool].name} −1`].concat(r.notes) };
  }
  // 등불을 바짝 대고 비켜 간다
  const detourWhy = (run) => (run.light < DETOUR ? `등불 ${DETOUR} 필요` : '');
  function detour(run) {
    const h = atTrap(run);
    if (!h || detourWhy(run)) return false;
    run.light -= DETOUR; done(run, h);
    return true;
  }
  Object.assign(Lab, { THIEF, DETOUR, atTrap, isThief, chanceOf, trapHand: hand, stopAt, disarm, trapKey, openTrap, detour, detourWhy, trapLive: live });
})(typeof window !== 'undefined' ? window : globalThis);
