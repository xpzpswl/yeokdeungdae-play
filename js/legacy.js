// 본부의 공동 유산: 오래 싸운 장비를 본부에 모시면, 겪은 일에 따라 함께 떠나는 모두를 조금씩 돕는다. (화면은 guild-ui.js)
// c.shrine = [장비]. 창고에도 용병에게도 없는 장비다. 탐험에는 run.legacy = [{ kind, lv, name }]로 복사한다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const AT = [12, 28, 50], FAME = 2, big = (b) => YD.memory.big(b.run);
  const KIND = {
    names: { name: '떠난 이름들', why: '여러 주인의 마지막을 지켜봤다', mod: [{}, {}, {}], grit: [2, 3, 5] },
    road: { name: '돌아온 길', why: '아무도 잃지 않고 몇 번이나 돌아왔다', mod: [{ stressTaken: -0.03 }, { stressTaken: -0.05 }, { stressTaken: -0.08 }] },
    throne: { name: '비워 낸 옥좌', why: '던전의 주인을 몇 번이나 이겼다', mod: [{ dmg: 0.04 }, { dmg: 0.06 }, { dmg: 0.09 }], cond: '강적이나 던전의 주인과 싸울 때', when: big },
    dark: { name: '어둠에 익은 눈', why: '빛이 없는 곳에서 많이 싸웠다', mod: [{ acc: 3 }, { acc: 4, crit: 1 }, { acc: 6, crit: 2 }], cond: `등불이 ${G.DARK}보다 어두우면`, when: (b) => b.run.light < G.DARK },
    edge: { name: '무뎌진 날', why: '셀 수 없이 많은 적을 쓰러뜨렸다', mod: [{ dmg: 0.02 }, { dmg: 0.03 }, { dmg: 0.05 }] },
    w: { name: '벽에 걸린 무기', why: '오래 싸운 무기다', mod: [{ crit: 1 }, { crit: 2 }, { crit: 3 }] },
    a: { name: '비어 있는 갑옷', why: '오래 지켜 준 방어구다', mod: [{ prot: 0.01 }, { prot: 0.02 }, { prot: 0.03 }] },
    c: { name: '손때 묻은 장신구', why: '오래 지닌 장신구다', mod: [{ dodge: 1 }, { dodge: 2 }, { dodge: 3 }] },
  };
  const dead = (it) => it.log.who.filter((e) => e.end).length;
  // 장비가 쌓은 세월: 돌파, 처치, 거쳐 간 사람, 이룬 유언, 새긴 이름, 깨어난 모습
  const years = (it) => G.clears(it) * 2 + Math.floor(it.log.kills / 5) + it.log.who.length * 2 + YD.will.kept(it).length * 3 + (it.nick ? 3 : 0) + G.peak(it) * 3;
  const level = (it) => AT.filter((n) => years(it) >= n).length;
  function kindOf(it) {
    const l = it.log, r = [['names', dead(it) / 3], ['road', (l.clean || 0) / 5], ['throne', (l.boss || 0) / 4], ['dark', (l.dark || 0) / 10], ['edge', l.kills / 35]].filter((x) => x[1] >= 1).sort((a, b) => b[1] - a[1]);
    return r.length ? r[0][0] : G.BASES[it.b].slot;
  }
  const text = (kind, lv) => { const k = KIND[kind], m = G.sumText(k.mod[lv - 1]), g = k.grit ? `사경에서 버틸 확률 +${k.grit[lv - 1]}%` : ''; return `함께 떠난 모두 ${k.cond ? k.cond + ' ' : ''}${[m, g].filter(Boolean).join(', ')}`; };
  const seats = (c) => 1 + (c.hall || 0), all = (c) => c.shrine || [];
  // 같은 종류는 가장 깊은 것 하나만 돕는다
  function active(c) {
    const best = {};
    all(c).forEach((it) => { const k = kindOf(it), lv = level(it); if (lv && (!best[k] || best[k].lv < lv)) best[k] = { id: it.id, kind: k, lv, name: (it.nick ? `「${it.nick}」` : G.nameOf(it).replace(/ \+\d+$/, '')) }; });
    return Object.values(best);
  }
  // 모실 수 있는 장비: 부서지지 않고, 세월이 쌓인 것. 세월이 깊은 것부터
  const ready = (c, K) => K.all(c).filter((it) => !it.broken && level(it)).sort((a, b) => years(b) - years(a));
  function place(c, id, K) {
    const it = K.item(c, id), h = K.holder(c, id);
    if (!it) return { ok: false, text: '마을에 없는 장비다' };
    if (it.broken) return { ok: false, text: '부서진 장비다. 먼저 고쳐야 한다' };
    if (!level(it)) return { ok: false, text: `세월이 ${years(it)} / ${AT[0]} 쌓였다. 조금 더 함께 다녀야 한다` };
    if (all(c).length >= seats(c)) return { ok: false, text: '빈자리가 없다. 본부를 넓히면 자리가 늘어난다' };
    if (h) { h.gear[G.BASES[it.b].slot] = null; G.sync(h); } else c.bag.splice(c.bag.indexOf(it), 1);
    c.shrine = all(c).concat(it);
    const first = !it.log.shrine, got = first ? YD.guild.praise(c, FAME) : [];
    it.log.shrine = 1; // 명성은 처음 모실 때 한 번만
    return { ok: true, it, got, kind: kindOf(it), lv: level(it), from: h ? h.name : '', text: `${josa(G.tagOf(it), '을', '를')} 본부에 모셨다` };
  }
  function take(c, id, K) {
    const it = all(c).find((x) => x.id === id);
    if (!it) return { ok: false, text: '본부에 모신 장비가 아니다' };
    if (c.bag.length >= K.BAG) return { ok: false, text: '창고가 가득 찼다' };
    c.shrine = c.shrine.filter((x) => x !== it); c.bag.push(it);
    return { ok: true, it, text: `${josa(G.tagOf(it), '을', '를')} 창고로 도로 꺼냈다` };
  }
  const depart = (c, run) => { run.legacy = active(c).map(({ kind, lv, name }) => ({ kind, lv, name })); };

  // ---------- 전투 ----------
  const base = { heroMod: Lab.heroMod, round: Lab.round }, here = (run) => (run && run.g && run.legacy) || [];
  Lab.heroMod = (b, h, key) => { let v = base.heroMod(b, h, key); if (b.heroes) here(b.run).forEach((x) => { const k = KIND[x.kind], n = k.mod[x.lv - 1][key]; if (n && (!k.when || k.when(b))) v += n; }); return v; };
  const grit = (b) => here(b.run).reduce((n, x) => n + (KIND[x.kind].grit ? KIND[x.kind].grit[x.lv - 1] : 0), 0);
  Lab.round = (b) => {
    base.round(b);
    if (b.round !== 1 || b.run.bowed || !here(b.run).length) return;
    b.run.bowed = 1; // 탐험의 첫 싸움에서만 알린다
    here(b.run).forEach((x) => C().log(b, `공동 유산 ${x.name}: ${text(x.kind, x.lv)}`, 'good'));
  };

  YD.legacy = { AT, FAME, KIND, years, level, kindOf, text, seats, all, active, ready, place, take, depart, grit };
})(typeof window !== 'undefined' ? window : globalThis);
