// 장비 승급: 끝까지 강화하고 오래 함께한 장비는 평생 한 번 등급이 오른다. (화면은 gear-ui.js, 돈과 재료는 camp.js)
// 승급한 장비는 it.log.rise = { from, to, say }. 승급하면 +6까지, 영웅으로 태어난 장비는 오래 쓰면 노인이 +7까지 벼린다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, G = YD.gear, LG = YD.legacy;
  const AT = [8, 15, 30], DEEP = 50, TOP = 6, BORN = 7;
  const risen = (it) => !!it.log.rise, born = (it) => (risen(it) ? it.log.rise.from : it.r), deep = (it) => LG.years(it) >= DEEP;
  // 지금 이 장비를 어디까지 강화할 수 있나. old: 이름 새기는 집의 노인
  function top(it, old) {
    if (risen(it)) return TOP;
    if (old && G.peak(it) >= 2 && (it.r === 4 || (it.r === 3 && deep(it)))) return BORN;
    return G.UP_MAX;
  }
  // 승급까지 남은 것. 승급할 수 없는 장비면 null
  const road = (it) => (risen(it) || it.r > 2 ? null : { to: it.r + 1, up: Math.min(it.up, G.UP_MAX), upMax: G.UP_MAX, years: Math.min(LG.years(it), AT[it.r]), yearsMax: AT[it.r] });
  const ready = (it) => { const r = road(it); return !!r && !it.broken && r.up >= r.upMax && r.years >= r.yearsMax; };

  // ---------- 이력에 남는 한 줄 ----------
  const FROM = ['흔한 장비', '고급 장비', '희귀한 장비'], TO = ['', '고급 장비', '희귀한 장비', '영웅의 장비'];
  const SAY = {
    any: [
      (a, b) => `${a}지만, 오랜 세월을 거쳐 ${b}가 되었다.`,
      (a, b) => `처음에는 ${a}였다. 수많은 싸움이 이것을 ${b}로 벼려 냈다.`,
      (a, b) => `${a}로 태어났으나, 함께한 날들이 ${b}로 만들었다.`,
      (a, b) => `이제 아무도 이것을 ${a}라 부르지 않는다. 세월이 빚은 ${b}다.`,
      (a, b) => `닳을 때마다 다시 벼려졌다. ${a}는 그렇게 ${b}가 되었다.`,
      (a, b) => `${a}였던 시절의 흠집이 아직 남아 있다. 지금은 누구나 알아보는 ${b}다.`,
    ],
    dead: [(a, b) => `떠난 주인들의 이름이 쌓여, ${a}는 ${b}가 되었다.`, (a, b) => `주인은 떠나도 장비는 남았다. ${a}는 그 무게를 지고 ${b}가 되었다.`],
    one: [(a, b, w) => `한낱 ${a}였지만, ${w}의 손을 떠나지 않아 ${b}가 되었다.`, (a, b, w) => `${w}의 손때가 ${a}를 ${b}로 바꾸었다.`],
    clean: [(a, b) => `누구도 잃지 않고 돌아온 날들이 ${a}를 ${b}로 만들었다.`],
    boss: [(a, b) => `던전의 주인들 앞에서도 부러지지 않았다. ${a}는 이제 ${b}다.`],
    dark: [(a, b) => `빛 없는 곳에서 버틴 시간이 ${a}를 ${b}로 물들였다.`],
    kills: [(a, b) => `셀 수 없이 많은 적을 쓰러뜨린 끝에, ${a}는 ${b}라 불리게 되었다.`],
    back: [(a, b) => `죽음의 자리에서 돌아온 ${a}. 살아남은 세월이 ${b}로 만들었다.`],
    nick: [(a, b, w, n) => `「${n}」 이라는 이름이 먼저 알려졌고, ${a}는 뒤늦게 ${b}가 되었다.`],
  };
  // 겪은 일에 맞는 문구를 앞세우고, 없으면 누구에게나 맞는 문구를 쓴다. 같은 장비는 늘 같은 말
  function pool(it) {
    const l = it.log, out = [], dead = l.who.filter((e) => e.end).length, best = l.who.slice().sort((x, y) => (y.clears || 0) - (x.clears || 0))[0];
    if (dead >= 2) out.push('dead'); if (best && (best.clears || 0) >= 5) out.push('one'); if ((l.clean || 0) >= 4) out.push('clean'); if ((l.boss || 0) >= 3) out.push('boss');
    if ((l.dark || 0) >= 8) out.push('dark'); if (l.kills >= 30) out.push('kills'); if (l.back) out.push('back'); if (it.nick) out.push('nick');
    return { who: best ? best.name : '', keys: out };
  }
  function lines(it, from, to) {
    const p = pool(it), f = (k) => SAY[k].map((s) => s(FROM[from], TO[to], p.who, it.nick));
    return { own: p.keys.flatMap(f), any: f('any') };
  }
  function sayOf(it, from, to) {
    const n = [...it.id].reduce((s, x) => (s * 31 + x.charCodeAt(0)) >>> 0, 7), l = lines(it, from, to), use = l.own.length && n % 4 ? l.own : l.any;
    return use[(n >>> 3) % use.length];
  }
  function lift(it, rng) {
    if (!ready(it)) return null;
    const from = it.r, to = from + 1, say = sayOf(it, from, to), add = G.affix(rng, G.BASES[it.b].slot, to, it.aff);
    it.r = to; it.aff.push(add); it.log.rise = { from, to, say };
    return { it, from, to, say, add };
  }
  YD.rise = { AT, DEEP, TOP, BORN, SAY, FROM, TO, risen, born, deep, top, road, ready, lines, sayOf, lift };
})(typeof window !== 'undefined' ? window : globalThis);
