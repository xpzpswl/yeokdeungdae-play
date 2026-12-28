// 비전서: 장비가 무엇이 될 수 있는지 적힌 낡은 쪽지. 한 쪽을 주울 때마다 접두사의 조건이 하나씩 드러난다. DOM을 모릅니다.
// c.lore = { demon: 2, beast: 1 } 처럼 모은 쪽수를 적는다. 접두사는 세 쪽, 칭호는 한 쪽.
(function (root) {
  const YD = root.YD, Lab = YD.lab, G = YD.gear, E = YD.explore;
  const BOOK = { demon: '붉은 비전서', dark: '검은 비전서', holy: '흰 비전서', divine: '푸른 비전서' };
  const TITLES = Object.keys(G.TITLE);
  // 던전의 깊이마다 나오는 비전서의 무게(t는 칭호의 쪽지 전부). 9는 레이드
  const POOL = { 1: { t: 1 }, 2: { t: 40, demon: 60 }, 3: { t: 15, demon: 60, dark: 25 }, 4: { t: 10, demon: 10, dark: 45, holy: 35 }, 5: { t: 5, dark: 25, holy: 45, divine: 25 }, 9: { divine: 1 } };
  const CHANCE = { goal: 80, elite: 40, battle: 7 }; // 이긴 싸움에서 한 쪽이 나올 확률
  const max = (k) => (BOOK[k] ? G.REQ[k].length : 1), left = (lore, k) => (lore[k] || 0) < max(k);
  const add = (lore, k) => { lore[k] = Math.min(max(k), (lore[k] || 0) + 1); };
  // 아직 없는 쪽 하나를 고른다. 그 깊이의 것을 다 모았으면 더 얕은 곳의 것이 나온다
  function pick(rng, tier, lore) {
    for (let n = tier; n > 0; n = n === 9 ? 5 : n - 1) {
      const w = POOL[n], l = Object.keys(w).flatMap((k) => (k === 't' ? TITLES.filter((t) => left(lore, t)).map((t, i, a) => [t, w.t / a.length]) : left(lore, k) ? [[k, w[k]]] : []));
      let x = rng.next() * l.reduce((s, o) => s + o[1], 0);
      for (const [k, v] of l) if ((x -= v) <= 0) return k;
    }
    return null;
  }
  const bookOf = (k) => BOOK[k] || '사냥 쪽지';
  // 방금 읽은 한 쪽에 적힌 것
  function note(k, lore) {
    const n = lore[k] || 0;
    if (!BOOK[k]) return `「사냥 쪽지」 칭호 「${G.TITLE[k].name}」: ${G.titleAsk(k)} ${G.titleMax(k)}`;
    const q = G.REQ[k][n - 1], m = typeof q.max === 'function' ? q.max({ b: 'w_great', log: {} }) : q.max;
    return `「${BOOK[k]}」 ${n} / ${max(k)}쪽, ${G.EVO[k].name} 장비: ${q.ask}${m > 1 ? ` ${m}` : ''}`;
  }
  // 탐험에서 한 쪽을 줍는다
  function take(run, tier) {
    const k = pick(run.rng, tier || run.g.tier, run.lore = run.lore || {});
    if (!k) return null;
    add(run.lore, k); (run.pages = run.pages || []).push(k);
    return { k, text: note(k, run.lore) };
  }
  Lab.pageDrop = (run, kind) => {
    if (!run.g) return null;
    const raid = run.expedition === 'raid';
    return run.rng.chance(raid ? (kind === 'goal' ? 100 : 0) : CHANCE[kind] || CHANCE.battle) ? take(run, raid ? 9 : 0) : null;
  };

  // 강적과 주인을 이긴 일은 함께 싸운 장비가 기억한다. 비전서가 없어도 쌓인다
  const salvage0 = Lab.salvage;
  Lab.salvage = (run, kind) => {
    if (run.g && (kind === 'goal' || kind === 'elite')) run.party.flatMap(G.items).forEach((it) => {
      const up = (k) => { it.log[k] = (it.log[k] || 0) + 1; };
      up('elite'); if (kind === 'goal') up('boss'); if (run.expedition === 'raid') up('raid');
    });
    return salvage0(run, kind);
  };
  // 벽 뒤의 방에는 늘 한 쪽이 있다
  const apply0 = E.apply;
  E.apply = (run, id, notes) => {
    apply0(run, id, notes);
    if (run.g && run.event && run.event.id === 'x_secret' && (id === 'vault' || id === 'loot')) { const p = take(run); if (p) notes.push(p.text); }
  };
  // 유품 더미: 그때 주웠던 쪽을 되찾는다. 없으면 가끔 누군가의 쪽지가 끼어 있다
  const extra0 = Lab.extra;
  Lab.extra = (run, fx) => {
    const p = fx.pile && run.pile, was = p && !p.got, out = extra0(run, fx);
    if (!was) return out;
    const old = (p.pages || []).filter((k) => { if (!left(run.lore, k)) return false; add(run.lore, k); run.pages.push(k); return true; });
    if (old.length) return out.concat(`되찾음: 비전서 ${old.length}쪽`);
    const x = run.rng.chance(50) && take(run);
    return x ? out.concat(x.text) : out;
  };
  YD.lore = { BOOK, POOL, CHANCE, TITLES, max, add, pick, take, note, bookOf };
})(typeof window !== 'undefined' ? window : globalThis);
