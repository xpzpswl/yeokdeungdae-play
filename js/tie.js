// 장비끼리의 인연: 한 사람이 함께 지니고 다닌 장비 둘은 짝이 된다. 주인이 바뀌어도 인연은 장비에 남는다.
// it.log.pals[다른 장비 id] = { n: 함께한 깊이, k: 처치, b: 주인, x: 어둠, d: 함께 겪은 죽음, s: 무사 귀환 }
// it.log.mate = { id, kind, lv, name }. 장비 하나에 짝은 하나다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, M = YD.memory, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const AT = [5, 12], DEEP = 1.6, CALL = 0.15, KEEP = 5;
  const KIND = {
    // 무엇을 함께 겪었나
    edge: { name: '나란한 칼자국', why: '많은 적을 함께 쓰러뜨렸다', mod: { dmg: 0.07 } },
    door: { name: '함께 넘은 문턱', why: '던전의 주인을 여러 번 함께 쓰러뜨렸다', mod: { dmg: 0.1, prot: 0.05 }, cond: '강적이나 던전의 주인과 싸울 때', when: (b) => M.big(b.run) },
    dark: { name: '어둠 속의 신호', why: '어두운 곳에서 함께 싸웠다', mod: { acc: 6, crit: 4 }, cond: `등불이 ${G.DARK}보다 어두우면`, when: (b) => b.run.light < G.DARK },
    road: { name: '돌아오는 길동무', why: '아무도 잃지 않고 함께 돌아왔다', mod: { stressTaken: -0.12 } },
    hands: { name: '같은 손을 잃은 사이', why: '같은 주인이 떠나는 것을 함께 보았다', mod: { prot: 0.03 }, grit: 5 },
    // 특별한 일이 없었으면 놓인 자리대로
    wa: { name: '등을 맡긴 사이', why: '한 주인의 앞뒤를 오래 지켰다', mod: { dmg: 0.03, prot: 0.05 } },
    wc: { name: '손에 익은 버릇', why: '늘 같은 사람 손에서 움직였다', mod: { crit: 3, acc: 4 } },
    ac: { name: '몸에 붙은 부적', why: '늘 같은 사람 몸에 붙어 다녔다', mod: { dodge: 5, speed: 1 } },
  };
  const rate = (m) => (m.lv > 1 ? DEEP : 1), scale = (mod, f) => { const o = {}; for (const k in mod) o[k] = Math.abs(mod[k]) < 1 ? Math.round(mod[k] * f * 100) / 100 : Math.round(mod[k] * f); return o; };
  const text = (m) => { const k = KIND[m.kind], g = k.grit ? `, 사경에서 버틸 확률 +${Math.round(k.grit * rate(m))}%` : ''; return `${k.cond ? k.cond + ' ' : ''}${G.sumText(scale(k.mod, rate(m)))}${g}`; };
  const nameOf = (m) => `${m.lv > 1 ? '깊은 인연' : '인연'} 「${KIND[m.kind].name}」`;
  const short = (it) => (it.nick ? `「${it.nick}」` : G.nameOf(it).replace(/ \+\d+$/, ''));

  // 지금 함께 장착해 깨어 있는 인연. 짝은 하나씩이라 한 사람에 많아야 하나다
  function active(h) {
    if (!h || !h.gear) return null;
    const l = G.items(h).filter((it) => !it.broken);
    for (const a of l) { const b = a.log.mate && l.find((x) => x !== a && x.id === a.log.mate.id && x.log.mate && x.log.mate.id === a.id); if (b) return { a, b, m: a.log.mate }; }
    return null;
  }
  // 이 장비를 끼면 깨어날 인연 / 빼면 잠들 인연
  const wakes = (h, it) => { const m = it.log.mate, s = G.BASES[it.b].slot; return m && !it.broken && G.items(h).some((x) => x.id === m.id && !x.broken && G.BASES[x.b].slot !== s) ? m : null; };

  // ---------- 쌓기 ----------
  const mark = (run) => { run.t0 = {}; run.party.forEach((h) => { run.t0[h.uid] = G.items(h).map((it) => ({ id: it.id, s: G.BASES[it.b].slot, k: it.log.kills, x: it.log.dark || 0, b: it.log.boss || 0 })); }); };
  // 길동무는 한 번도 물러서거나 동료를 잃지 않았을 때만
  function kindOf(p, slots) {
    const l = [['hands', p.d / 2], ['door', p.b / 3], ['dark', p.x / 6], ['edge', p.k / 18], ['road', p.s * 2 >= p.n ? p.s / 2.5 : 0]].filter((x) => x[1] >= 1).sort((a, b) => b[1] - a[1]);
    return l.length ? l[0][0] : ['wa', 'wc', 'ac'].find((k) => slots.includes(k[0]) && slots.includes(k[1]));
  }
  // 귀환: 떠날 때부터 끝까지 함께 있던 장비마다 하나씩 쌓는다. live: 남아 있는 모든 장비
  function after(run, dead, back, live, news, lines) {
    const by = {}; live.forEach((it) => { by[it.id] = it; });
    const won = run.end === 'clear' || run.end === 'win';
    for (const uid in run.t0 || {}) {
      const died = dead.some((h) => h.uid === uid), h = back.find((o) => o.uid === uid);
      if (!died && (!h || !run.stats.wins)) continue;
      const l = run.t0[uid].filter((o) => by[o.id] && (died || G.items(h).some((x) => x.id === o.id))), pairs = [];
      l.forEach((o, i) => l.slice(i + 1).forEach((q) => {
        const a = by[o.id], b = by[q.id], add = { n: 1 + (won ? 1 : 0) + (died ? 1 : 0), k: Math.min(a.log.kills - o.k, b.log.kills - q.k), b: Math.min((a.log.boss || 0) - o.b, (b.log.boss || 0) - q.b), x: Math.min((a.log.dark || 0) - o.x, (b.log.dark || 0) - q.x), d: died ? 1 : 0, s: won && !dead.length ? 1 : 0 };
        const p = Object.assign({ n: 0, k: 0, b: 0, x: 0, d: 0, s: 0 }, (a.log.pals || {})[b.id]);
        for (const k in add) p[k] += Math.max(0, add[k]);
        [[a, b], [b, a]].forEach(([x, y]) => { (x.log.pals = x.log.pals || {})[y.id] = Object.assign({}, p); });
        pairs.push({ a, b, p, slots: o.s + q.s });
      }));
      pairs.sort((x, y) => y.p.n - x.p.n).forEach((x) => join(x, by, news));
    }
    tend(live, lines);
  }
  const depth = (it) => (it.log.mate ? (it.log.pals[it.log.mate.id] || { n: 0 }).n : 0);
  function join({ a, b, p, slots }, by, news) {
    const same = a.log.mate && b.log.mate && a.log.mate.id === b.id && b.log.mate.id === a.id;
    if (p.n < AT[0] || (!same && (depth(a) >= p.n || depth(b) >= p.n))) return; // 더 오래 함께한 쪽이 짝이 된다
    if (same) {
      if (a.log.mate.lv > 1 || p.n < AT[1]) return;
      a.log.mate.lv = b.log.mate.lv = 2;
    } else {
      [a, b].forEach((it) => { const old = it.log.mate && by[it.log.mate.id]; if (old) old.log.mate = null; });
      const kind = kindOf(p, slots), lv = p.n >= AT[1] ? 2 : 1;
      a.log.mate = { id: b.id, kind, lv, name: short(b) }; b.log.mate = { id: a.id, kind, lv, name: short(a) };
    }
    const m = a.log.mate;
    news.push({ evo: 1, id: a.id, big: true, tie: b.id, up: { tag: nameOf(m), gain: text(m), deep: m.lv > 1 }, text: `${josa(short(a), '과', '와')} ${josa(short(b), '이', '가')} ${same ? '깊은 인연이 되었다' : '짝이 되었다'}. 「${KIND[m.kind].name}」 ${text(m)}` });
  }
  // 영영 사라진 짝을 정리하고, 오래된 기록을 덜어 낸다
  function tend(live, lines) {
    const ids = new Set(live.map((it) => it.id)), by = {}; live.forEach((it) => { by[it.id] = it; });
    live.forEach((it) => {
      const l = it.log, m = l.mate;
      if (m && ids.has(m.id)) m.name = short(by[m.id]);
      if (m && !ids.has(m.id)) { l.mate = null; l.lone = m.name; if (lines) lines.push({ bad: true, text: `${josa(short(it), '은', '는')} 짝이던 ${josa(m.name, '을', '를')} 영영 잃었다.` }); }
      if (!l.pals) return;
      const keep = Object.keys(l.pals).filter((k) => ids.has(k)).sort((x, y) => (l.mate && l.mate.id === y) - (l.mate && l.mate.id === x) || l.pals[y].n - l.pals[x].n).slice(0, KEEP), o = {};
      keep.forEach((k) => { o[k] = l.pals[k]; }); l.pals = o;
    });
  }
  // 잃었다가 되찾은 장비: 옛 짝이 아직 혼자면 다시 짝이 되고, 아니면 혼자가 된다
  function home(it, live) {
    const m = it.log.mate, o = m && live.find((x) => x.id === m.id);
    if (!m) return false;
    if (!o || o === it || (o.log.mate && o.log.mate.id !== it.id)) { it.log.mate = null; it.log.lone = m.name; return false; }
    o.log.mate = { id: it.id, kind: m.kind, lv: m.lv, name: short(it) }; delete o.log.lone;
    const p = (it.log.pals || {})[o.id]; if (p) (o.log.pals = o.log.pals || {})[it.id] = Object.assign({}, p);
    return true;
  }
  // 인연이 없던 때의 저장: 지금 함께 지닌 장비는 이미 어느 정도 가까운 것으로 친다
  function recall(roster) {
    roster.forEach((h) => { const l = G.items(h); l.forEach((a) => l.forEach((b) => {
      if (a === b) return;
      const e = [a, b].map((it) => it.log.who.find((x) => x.uid === h.uid));
      if (e[0] && e[1]) (a.log.pals = a.log.pals || {})[b.id] = { n: Math.min(AT[0] - 1, Math.min(e[0].trips, e[1].trips) + Math.min(e[0].clears, e[1].clears)), k: Math.min(e[0].kills, e[1].kills), b: 0, x: 0, d: 0, s: 0 };
    })); });
  }

  // ---------- 전투 ----------
  const base = { heroMod: Lab.heroMod, versus: Lab.versus, round: Lab.round };
  Lab.heroMod = (b, h, key) => {
    let v = base.heroMod(b, h, key);
    const t = b.run && b.run.g && b.heroes && active(h);
    if (!t) return v;
    const k = KIND[t.m.kind];
    if (k.mod[key] && (!k.when || k.when(b))) v += scale({ x: k.mod[key] }, rate(t.m)).x;
    return v;
  };
  const grit = (h) => { const t = active(h); return t && KIND[t.m.kind].grit ? Math.round(KIND[t.m.kind].grit * rate(t.m)) : 0; };
  // 빼앗긴 짝을 쥔 괴물 앞에서는 남은 장비가 짝을 부른다
  const calling = (run, h) => (run.thief && !run.thief.got && h.gear && G.items(h).find((it) => !it.broken && it.log.mate && it.log.mate.id === run.thief.it.id)) || null;
  Lab.versus = (b, src, dst) => base.versus(b, src, dst) + (dst.thief && calling(b.run, src) ? CALL : 0);
  Lab.round = (b) => {
    base.round(b);
    if (!b.run.g || b.round !== 1) return;
    const thief = b.foes.some((f) => f.thief), call = thief && b.heroes.map((h) => [h, calling(b.run, h)]).find((x) => x[1]);
    if (call) {
      const [h, it] = call;
      C().emit(b, 'shine', h, { ico: G.iconOf(it), r: it.r, tie: 1, name: short(it), text: `짝을 알아보았다! 괴물에게 피해 +${Math.round(CALL * 100)}%` });
      C().log(b, `${h.name}의 ${josa(short(it), '이', '가')} 빼앗긴 짝을 알아보았다. 괴물에게 피해 +${Math.round(CALL * 100)}%`, 'good');
    }
    if (b.run.tied) return; // 탐험의 첫 싸움에서만 알린다
    b.run.tied = 1;
    const l = b.heroes.map((h) => [h, active(h)]).filter((x) => x[1]).sort((x, y) => y[1].m.lv - x[1].m.lv);
    l.forEach(([h, t], i) => {
      if (!i && !call) C().emit(b, 'shine', h, { ico: G.iconOf(t.a), ico2: G.iconOf(t.b), r: Math.max(t.a.r, t.b.r), tie: 1, name: KIND[t.m.kind].name, text: `${h.name}의 두 장비가 짝을 이룬다` });
      C().log(b, `${h.name}: ${nameOf(t.m)} ${text(t.m)}`, 'good');
    });
  };

  YD.tie = { home, AT, DEEP, CALL, KIND, text, nameOf, short, active, wakes, mark, kindOf, after, tend, recall, grit, calling, depth };
})(typeof window !== 'undefined' ? window : globalThis);
