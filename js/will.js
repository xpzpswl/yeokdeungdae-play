// 전 주인의 유언: 용병이 죽으면 가장 아끼던 장비에 부탁 하나가 남는다. 다음 주인이 그 장비를 지니고 이뤄 주면 장비가 조금 자란다. (화면은 gear-ui.js)
// 이력의 그 사람에게 붙는다: it.log.who[i].will = { k, kin?, exp?, s: 몇 번째 말, n: 지금, max, by: 이뤄 준 사람, paid: 보답을 받음 }. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const MAX = 3; // 장비 하나에 효과로 남는 이룬 유언. 넘치면 가장 최근 셋만 남는다
  const PAY = { silver: 30, spark: 1, fame: 1, calm: 15 };
  const KIN = { beast: '짐승', human: '사람이던 것', sea: '바다 것', machine: '장치' };
  // ask: 할 일, name·mod: 이룬 뒤 장비에 남는 것, say: 죽은 이의 말
  const WILL = {
    kin: { max: 6, name: '대신 갚은 빚', ask: (w) => `이 장비로 ${josa(KIN[w.kin], '을', '를')} ${w.max}번 쓰러뜨리기`, mod: (w) => ({ ['vs_' + w.kin]: 0.05 }), say: ['나를 죽인 놈들이 아직 거기 있어. 네가 대신 갚아 줘.', '무서워하지 마. 그놈들도 쓰러져. 네가 보여 줘.'] },
    place: { max: 1, name: '끝까지 간 길', ask: (w) => `이 장비를 지니고 「${D.EXPEDITIONS[w.exp].name}」 돌파하기`, mod: () => ({ hp: 3 }), say: ['내가 쓰러진 길, 그 끝에 뭐가 있는지 보고 와 줘.', '거기서 한 걸음만 더 가 줘. 그다음은 네가 정해.'] },
    boss: { max: 2, name: '마저 넘은 문턱', ask: (w) => `이 장비로 던전의 주인을 ${w.max}번 이기기`, mod: () => ({ dmg: 0.04 }), say: ['그 문 앞까지는 갔었어. 문은 네가 열어 줘.', '주인이라는 것들도 겁을 내더라. 내가 봤어.'] },
    dark: { max: 5, name: '어둠을 건넌 눈', ask: (w) => `등불이 ${G.DARK}보다 어두울 때 적을 ${w.max}번 쓰러뜨리기`, mod: () => ({ acc: 3, crit: 1 }), say: ['불이 꺼졌을 때 나는 눈을 감아 버렸어. 너는 꼭 뜨고 있어.', '어두운 데다 용기를 두고 왔나 봐. 네가 좀 찾아 줘.'] },
    home: { max: 2, name: '모두 함께 온 날', ask: (w) => `한 명도 잃지 않고 ${w.max}번 돌파하기`, mod: () => ({ stressTaken: -0.06 }), say: ['다음에는 다 같이 돌아와. 한 명도 빠짐없이.', '안 돌아온 건 나 하나면 됐어. 약속해 줘.'] },
    far: { max: 3, name: '이어 걸은 걸음', ask: (w) => `이 장비를 지니고 던전 ${w.max}번 돌파하기`, mod: () => ({ dodge: 3 }), say: ['창고에 넣어 두지 말고 꼭 데리고 다녀 줘.', '나는 여기까지지만, 이 녀석은 더 갈 수 있어.'] },
  };
  (D.ICON = D.ICON || {}).will = 'will';
  const isDone = (e) => e.will.n >= e.will.max;
  const all = (it) => it.log.who.filter((e) => e.will), open = (it) => all(it).filter((e) => !isDone(e)), kept = (it) => all(it).filter(isDone);
  const still = (it) => { const o = {}; kept(it).slice(-MAX).forEach((e) => { const m = WILL[e.will.k].mod(e.will); for (const k in m) o[k] = (o[k] || 0) + m[k]; }); return o; }; // 늘 걸리는 것: gear.js의 statsOf가 더한다
  const ask = (e) => WILL[e.will.k].ask(e.will), say = (e) => WILL[e.will.k].say[e.will.s], name = (e) => WILL[e.will.k].name, gift = (e) => G.sumText(WILL[e.will.k].mod(e.will)), faded = (it, e) => isDone(e) && !kept(it).slice(-MAX).includes(e);
  const hash = (s) => [...s].reduce((a, x) => (a * 33 + x.charCodeAt(0)) >>> 0, 7);

  // ---------- 남기기 ----------
  function write(it, e, x) {
    const busy = open(it).map((o) => o.will), l = ['far'];
    if (x.exp) l.push('place'); if (x.kin && KIN[x.kin]) l.push('kin', 'kin'); if (x.alone) l.push('home', 'home');
    ['dark', 'boss'].forEach((k) => { if (x.end.includes(k)) l.push(k); });
    const same = (k) => busy.some((w) => w.k === k && (k !== 'kin' || w.kin === x.kin) && (k !== 'place' || w.exp === x.exp)), free = l.filter((k) => !same(k)), p = free.length ? free : l, h = hash(e.uid + it.id), k = p[h % p.length];
    e.will = { k, s: (h >>> 4) % WILL[k].say.length, n: 0, max: WILL[k].max };
    if (k === 'kin') e.will.kin = x.kin; if (k === 'place') e.will.exp = x.exp;
  }
  // left: 기억이 남은 자리(memory.leave의 결과). 유언도 같은 장비에 남는다
  function leave(run, dead, left) {
    left.forEach((x) => { const h = dead.find((o) => o.uid === x.e.uid); write(x.it, x.e, { kin: h.g_kin, exp: run.expedition === 'raid' ? null : run.expedition, end: h.g_end || [], alone: dead.length < 4 }); });
  }
  // 유언이 없던 때의 저장: 장비마다 마지막에 떠난 주인 하나가 부탁을 남긴 것으로 친다
  function recall(l) {
    l.forEach((it) => {
      const e = it.log.who.filter((o) => o.end && o.mem).slice(-1)[0];
      if (!e) return;
      const foe = Object.keys(D.FOES).find((k) => D.FOES[k].name === e.cause);
      write(it, e, { kin: foe && Lab.foeKind(foe), exp: Object.keys(D.EXPEDITIONS).find((k) => k !== 'raid' && k !== 'well' && D.EXPEDITIONS[k].name === e.end), end: [], alone: true });
    });
  }

  // ---------- 이루기 ----------
  // 한 걸음 나아간다. 이번에 이룬 것이면 참
  function step(e, n, who) {
    if (n <= 0 || isDone(e)) return false;
    e.will.n = Math.min(e.will.max, e.will.n + n);
    if (!isDone(e)) return false;
    e.will.by = who; return true;
  }
  const slew0 = Lab.slew;
  Lab.slew = (b, h, f) => {
    slew0(b, h, f);
    if (!b.run.g || !h.gear) return;
    const kin = f && Lab.foeKind(f.key), dark = b.run.light < G.DARK;
    G.items(h).filter((it) => !it.broken).forEach((it) => open(it).forEach((e) => {
      const w = e.will;
      if (!(w.k === 'kin' && w.kin === kin || w.k === 'dark' && dark)) return;
      if (!step(e, 1, h.name)) { C().log(b, `${e.name}의 유언 ${w.n} / ${w.max}`, 'good'); return; }
      C().emit(b, 'shine', h, { ico: G.iconOf(it), r: it.r, will: 1, name: `${e.name}의 유언`, text: `이루었다! ${gift(e)}` });
      C().log(b, `${josa(h.name, '이', '가')} ${e.name}의 유언을 이루었다. 「${name(e)}」 ${gift(e)}`, 'good');
    }));
  };
  // 귀환: 떠날 때부터 지니고 있던 장비만 센다 (run.t0은 tie.js가 적는다). 새 유언을 남기기 전에 부른다
  function trip(run, dead, back, live) {
    if (run.end !== 'clear' && run.end !== 'win') return;
    const by = {}; live.forEach((it) => { by[it.id] = it; });
    back.forEach((h) => ((run.t0 || {})[h.uid] || []).forEach((o) => {
      const it = by[o.id];
      if (!it || it.broken || !G.items(h).includes(it)) return;
      open(it).forEach((e) => { const w = e.will; step(e, { far: 1, place: w.exp === run.expedition ? 1 : 0, home: dead.length ? 0 : 1, boss: (it.log.boss || 0) - o.b }[w.k] || 0, h.name); });
    }));
  }
  // 이룬 유언의 보답: 장비가 마을에 돌아왔을 때 한 번 받는다. praise(n)은 명성을 올리고 할 말을 돌려준다
  function pay(c, home, news, praise) {
    home.forEach((it) => kept(it).filter((e) => !e.will.paid).forEach((e) => {
      const h = c.roster.find((o) => o.gear && G.items(o).includes(it));
      e.will.paid = 1; c.silver += PAY.silver; c.mat.m_spark = (c.mat.m_spark || 0) + PAY.spark; c.known.m_spark = 1;
      if (h) h.stress = Math.max(0, h.stress - PAY.calm);
      news.push({ evo: 1, id: it.id, big: true, will: 1, up: { tag: `${e.name}의 유언 「${name(e)}」`, gain: gift(e) }, text: `${josa(e.will.by || '용병단', '이', '가')} ${e.name}의 유언을 이루었다. ${G.tagOf(it)}에 「${name(e)}」 ${gift(e)}. 은화 +${PAY.silver}, ${G.MAT.m_spark.name} +${PAY.spark}, ${praise(PAY.fame).join('. ')}${h ? `, ${h.name} 스트레스 −${PAY.calm}` : ''}` });
    }));
  }

  YD.will = { MAX, PAY, WILL, all, open, kept, isDone, still, ask, say, name, gift, faded, write, leave, recall, trip, pay };
})(typeof window !== 'undefined' ? window : globalThis);
