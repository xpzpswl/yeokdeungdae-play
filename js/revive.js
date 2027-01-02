// 유품 되살리기: 앞 주인이 있던 장비에 더 좋은 장비를 녹여 넣으면, 이름과 이력은 그대로 두고 등급이 그만큼 오른다. (화면은 forge-ui.js, 은화와 창고는 camp.js)
// 되살린 장비는 it.log.revive = { from, to }. 여러 번 되살려도 from은 처음 등급이다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, G = YD.gear;
  const PRICE = [0, 80, 200, 500], MOST = 3; // 은화는 올라갈 등급마다. 전설은 만들 수 없다
  const gone = (it) => it.log.who.some((e) => e.end || e.grad !== undefined); // 떠난 주인이 있는가
  const can = (it) => !!it && !it.broken && it.r < MOST && gone(it);
  const sortOf = (it) => G.BASES[it.b].slot + (G.BASES[it.b].line || '');
  // 녹일 수 있는 것: 창고에 있는 같은 계열의 더 좋은 장비. 사연이 있거나 이름이 있는 것은 녹이지 않는다
  const melts = (it, x) => x !== it && x.r > it.r && x.r <= MOST && sortOf(x) === sortOf(it) && !x.broken && !x.x && !x.nick && !x.bind && !x.log.mate && !gone(x);
  const fuel = (bag, it) => (can(it) ? bag.filter((x) => melts(it, x)).sort((a, b) => b.r - a.r || a.up - b.up) : []);
  const price = (x) => PRICE[x.r];
  // 옵션은 모자란 만큼 녹인 장비의 것을 물려받고, 영웅이 되는 무기는 기술도 하나 받는다. 무엇이 붙는지 미리 보여 줄 수 있게 나눠 둔다
  function gift(it, x) {
    const aff = x.aff.filter((a) => !it.aff.some((o) => o.k === a.k)).slice(0, Math.max(0, G.RARE[x.r].aff - it.aff.length)), slot = G.BASES[it.b].slot;
    const l = slot === 'w' && x.r >= 3 && !it.sk ? G.spare(it.b) : [];
    return { aff, sk: l.includes(x.sk) ? x.sk : l[0] || '' };
  }
  function pour(it, x, rng) {
    const from = it.r, g = gift(it, x);
    it.r = x.r; it.aff.push(...g.aff);
    while (it.aff.length < G.RARE[it.r].aff) it.aff.push(G.affix(rng, G.BASES[it.b].slot, it.r, it.aff));
    if (g.sk) it.sk = g.sk;
    it.log.revive = { from: it.log.revive ? it.log.revive.from : from, to: it.r };
    return { it, from, to: it.r, aff: g.aff, sk: g.sk };
  }
  YD.revive = { PRICE, gone, can, fuel, price, gift, pour };
})(typeof window !== 'undefined' ? window : globalThis);
