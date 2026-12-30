// 장비를 아끼거나 꺼리는 용병: 성격과 함께 다닌 동료에 따라 같은 장비도 다르게 느낀다. 꺼리던 장비도 함께 돌파하면 손에 익는다.
// h.mates = { 동료 uid: 함께 다녀온 탐험 }, h.tame = { 장비 id: 꺼리면서 돌파한 횟수 }. 성격은 uid로 정해져 저장하지 않는다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, Lab = YD.lab, G = YD.gear, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const TAME = 2, MATE = 2, OLD = 3, MANY = 4;
  const gone = (it, h) => it.log.who.filter((e) => e.end && e.uid !== h.uid), evo = (it, ...k) => k.includes(it.log.evo);
  // love·shun: 그 장비를 그렇게 느끼는 까닭(없으면 빈 값)
  const TEMPER = {
    wary: { name: '겁이 많은', desc: '주인을 둘 이상 떠나보낸 장비를 꺼린다', shun: (h, it) => gone(it, h).length >= 2 && [`주인을 ${gone(it, h).length}명이나 떠나보냈다`, '이거 들었던 사람들… 다 어디 갔어요?'] },
    omen: { name: '징조를 믿는', desc: '마검과 요검이 된 장비를 꺼리고 성스러운 장비를 아낀다', shun: (h, it) => evo(it, 'demon', 'dark') && ['나쁜 것이 깃들었다', '방금 저게 저를 봤어요. 진짜로요.'], love: (h, it) => evo(it, 'holy', 'divine') && ['맑은 기운이 있다', '이걸 쥐고 있으면 숨쉬기가 편해져요.'] },
    fame: { name: '이름을 좇는', desc: '이름이 새겨졌거나 적을 25번 이상 쓰러뜨린 장비를 아낀다', love: (h, it) => (it.nick || it.log.kills >= 25) && [it.nick ? '이름이 알려진 장비다' : '많은 적을 쓰러뜨렸다', '이게 바로 그 장비라고? 내 손에 들어오다니!'] },
    worn: { name: '손때를 아끼는', desc: `직접 ${OLD}번 이상 지니고 다녀온 장비를 아낀다`, love: (h, it) => { const e = it.log.who.find((x) => x.uid === h.uid); return e && (e.trips || 0) >= OLD && ['오래 함께했다', '이젠 손잡이가 내 손에 딱 맞아.']; } },
    loyal: { name: '의리 깊은', desc: '떠난 이의 유언이나 기억이 남은 장비를 아낀다', love: (h, it) => { const e = YD.will.open(it)[0] || YD.memory.held(it)[0]; return e && [`${e.name}의 마음이 남아 있다`, `${e.name}의 몫까지 내가 할게.`]; } },
    first: { name: '첫 주인이 되고 싶은', desc: '전에 주인이 없던 장비를 아낀다', love: (h, it) => (!it.log.who.length || it.log.who[0].uid === h.uid) && ['첫 주인이다', '맨 윗줄에 내 이름이 적히는 거야.'] },
    shine: { name: '귀한 것을 좋아하는', desc: '영웅 등급 이상의 장비를 아낀다', love: (h, it) => it.r >= 3 && ['귀한 장비다', '이런 건 아무나 못 들지. 조심히 다룰게.'] },
    calm: { name: '담담한', desc: '어떤 장비도 꺼리지 않는다' },
  };
  const KEYS = Object.keys(TEMPER);
  const KIND = {
    love: { name: '아낀다', mod: { stressTaken: -0.05, acc: 2 } },
    shun: { name: '꺼린다', mod: { stressTaken: 0.08, acc: -3 } },
    tame: { name: '손에 익었다', mod: { stressTaken: -0.05, dmg: 0.03 } },
  };
  const hash = (s) => { let a = 2166136261; for (const x of s) a = Math.imul(a ^ x.charCodeAt(0), 16777619); return (a ^ (a >>> 13)) >>> 0; };
  const temperOf = (h) => KEYS[hash(`${h.uid}/${h.name}`) % KEYS.length], temper = (h) => TEMPER[temperOf(h)];
  // 이 용병이 이 장비를 어떻게 느끼나: { k, why, say, n? } 또는 없음
  function feel(h, it) {
    if (!h || !it || it.broken) return null;
    const o = (k, l) => ({ k, why: l[0], say: l[1] }), t = temper(h), done = (h.tame || {})[it.id] || 0;
    if (done >= TAME) return o('tame', ['이제는 꺼리지 않는다', '처음엔 무서웠는데, 이젠 없으면 허전하더라.']);
    const m = it.log.who.filter((e) => e.uid !== h.uid && (e.end || e.grad !== undefined) && ((h.mates || {})[e.uid] || 0) >= MATE).slice(-1)[0];
    if (m) return o('love', [`함께 다니던 ${m.name}의 것이다`, m.end ? `${m.name}의 것이야. 다른 사람한테는 못 줘.` : `${josa(m.name, '이', '가')} 물려준 거야. 잘 써야지.`]);
    const n = gone(it, h).length, bad = (t.shun && t.shun(h, it)) || (n >= MANY && !['calm', 'loyal', 'fame'].includes(temperOf(h)) && [`주인을 ${n}명이나 떠나보냈다`, '다음은 내 차례라는 건가.']);
    if (bad) return Object.assign(o('shun', bad), { n: done });
    const good = t.love && t.love(h, it);
    return good ? o('love', good) : null;
  }
  const text = (f) => G.sumText(KIND[f.k].mod), left = (f) => (f.k === 'shun' ? `지니고 ${TAME - f.n}번 더 던전을 돌파하면 손에 익는다` : '');
  const worth = (h, it) => { const f = feel(h, it); return f ? { love: 3, tame: 4, shun: -4 }[f.k] : 0; }; // 자동 장착이 셈하는 값

  // 귀환: 함께 다녀온 동료를 기억하고, 꺼리던 장비로 돌파했으면 한 걸음 가까워진다
  function after(run, dead, back, lines) {
    if (!run.stats.wins && !dead.length) return;
    const crew = back.concat(dead), won = run.end === 'clear' || run.end === 'win';
    back.forEach((h) => {
      if (won) ((run.t0 || {})[h.uid] || []).forEach((o) => {
        const it = G.items(h).find((x) => x.id === o.id), f = it && feel(h, it);
        if (!f || f.k !== 'shun') return;
        h.tame = h.tame || {}; h.tame[it.id] = f.n + 1;
        lines.push({ text: h.tame[it.id] >= TAME ? `${josa(h.name, '은', '는')} 이제 ${josa(G.tagOf(it), '을', '를')} 꺼리지 않는다. 손에 익었다: ${G.sumText(KIND.tame.mod)}` : `${josa(h.name, '이', '가')} 꺼리던 ${G.tagOf(it)}에 조금 익숙해졌다. ${h.tame[it.id]} / ${TAME}`, heart: 1 });
      });
      h.mates = h.mates || {};
      crew.forEach((o) => { if (o !== h) h.mates[o.uid] = (h.mates[o.uid] || 0) + 1; });
    });
  }

  // ---------- 전투 ----------
  const base = { heroMod: Lab.heroMod, round: Lab.round };
  Lab.heroMod = (b, h, key) => {
    let v = base.heroMod(b, h, key);
    if (b.run && b.run.g && b.heroes && h.gear && ['stressTaken', 'acc', 'dmg'].includes(key)) G.items(h).forEach((it) => { const f = feel(h, it); if (f) v += KIND[f.k].mod[key] || 0; });
    return v;
  };
  Lab.round = (b) => {
    base.round(b);
    if (!b.run.g || b.round !== 1 || b.run.felt) return;
    b.run.felt = 1; // 탐험의 첫 싸움에서만 말한다
    b.heroes.forEach((h) => { const l = G.items(h).map((it) => [it, feel(h, it)]).filter((x) => x[1]), x = l.find((y) => y[1].k === 'shun') || l[0]; if (x) C().log(b, `${h.name}: “${x[1].say}” ${josa(G.nameOf(x[0]), '을', '를')} ${KIND[x[1].k].name}. ${text(x[1])}`.replace(/을 손에|를 손에/, (s) => (s[0] === '을' ? '이 손에' : '가 손에')), x[1].k === 'shun' ? 'bad' : 'good'); });
  };

  YD.heart = { TAME, MATE, TEMPER, KIND, temperOf, temper, feel, text, left, worth, after };
})(typeof window !== 'undefined' ? window : globalThis);
