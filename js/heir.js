// 장비를 물려받는 일과 설욕: 떠난 주인을 쓰러뜨린 적을 그 장비로 쓰러뜨리면 이력에 남는다. 화면은 heir-ui.js. DOM을 모릅니다.
// 이력의 한 사람 e에 더 적는 것: key·skin(모습), foe(쓰러뜨린 적), even(설욕한 사람). it.log.met = { 물려받는 장면을 본 사람 uid: 1 }
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, C = () => YD.battle.core, josa = (...a) => YD.util.josa(...a);
  const DMG = 0.1, CALM = 10;
  let names = null;
  const byName = (n) => { if (!names) { names = {}; Object.keys(D.FOES).forEach((k) => { names[D.FOES[k].name] = names[D.FOES[k].name] || k; }); } return names[n]; };
  const foeOf = (e) => (e.end ? e.foe || byName(e.cause) || '' : ''); // foe가 없던 때의 저장은 사망 원인의 이름으로 찾는다
  const same = (e, f) => { const k = foeOf(e); return !!k && !f.thief && (k === f.key || D.FOES[k].name === f.name); };
  // 이 사람이 지닌 장비에 남은, 아직 갚지 못한 주인
  const debts = (it, uid) => (it.broken ? [] : it.log.who.filter((e) => e.uid !== uid && !e.even && foeOf(e)).map((e) => ({ it, e })));
  const owed = (h) => (h.gear ? G.items(h) : []).flatMap((it) => debts(it, h.uid));
  // 추천과 자동 장착이 셈하는 사연의 값: 새긴 기억마다, 갚을 원수가 있으면. 등급 한 단계가 10, 강화 1이 2.5다 (gear.js의 worth)
  const WORTH = { mem: 4, foe: 8, top: 13 };
  const worth = (h, it) => Math.min(WORTH.top, YD.memory.held(it).length * WORTH.mem + (debts(it, h.uid).length ? WORTH.foe : 0));
  const live = (b) => b.run && b.run.g && !b.run.dream;

  // ---------- 원수가 있는 곳 ----------
  // 그 던전에서 이 적이 나올 확률(0~1). 굴을 여러 번 파 보고 센 뒤 적어 둔다
  const TRY = 60, SURE = 0.7, met = {};
  function odds(id, key) {
    if (id === 'raid') return D.ENCOUNTERS.g_raid.foes.includes(key) ? 1 : 0;
    if (!YD.rope.PLACES[id]) return 0;
    if (!met[id]) {
      const n = (met[id] = {}), rng = YD.util.makeRng(97);
      for (let i = 0; i < TRY; i++) {
        const run = { expedition: id, rng, g: {}, party: [], lab: { f_boss: 1 } };
        YD.rope.dig(run);
        const l = run.map.rooms.concat(YD.rope.sleepers(run)).filter((r) => D.ENCOUNTERS[r.id]).flatMap((r) => Lab.troop(run, D.ENCOUNTERS[r.id]));
        new Set(l).forEach((k) => { n[k] = (n[k] || 0) + 1 / TRY; });
      }
    }
    return met[id][key] || 0;
  }
  const lives = (id, e) => odds(id, foeOf(e)) >= SURE;
  // 원수 하나에 던전 하나: 쓰러진 곳에 살면 그곳(돌파했으면 아직 안 깬 곳), 아니면 갈 수 있는 곳 가운데 가장 잘 나오는 곳. 없으면 빈 글
  function lair(c, e) {
    const ids = Object.keys(D.EXPEDITIONS).filter((id) => id !== 'raid' && !YD.town.expeditionLocked(c, id)).concat(c.raids || (c.known || {}).m_trace ? 'raid' : []), here = ids.find((id) => D.EXPEDITIONS[id].name === e.end);
    const l = ids.filter((id) => lives(id, e)).sort((a, b) => odds(b, foeOf(e)) - odds(a, foeOf(e))), fresh = l.find((id) => id !== 'raid' && !(c.cleared || {})[id]);
    if (here && l.includes(here)) return (c.cleared || {})[here] && fresh ? fresh : here; // 이미 돌파한 곳이면 새로 갈 곳에서 갚게 한다
    return l[0] || '';
  }
  // 창고와 용병이 지닌 장비에 남은 원수. 한 사람이 여러 점을 남겼어도 한 번만. h: 지금 지닌 사람(없으면 창고)
  function grudges(c) {
    const out = {};
    YD.camp.all(c).forEach((it) => { const h = YD.camp.holder(c, it.id); debts(it, h && h.uid).forEach(({ e }) => { const o = out[e.uid]; if (!o || (c.party.includes(h && h.uid) && !(o.h && c.party.includes(o.h.uid)))) out[e.uid] = { it, e, h: h || null }; }); });
    return Object.values(out);
  }

  // ---------- 물려받기 ----------
  // 떠났거나 졸업한 주인이 있는 장비를 처음 쥐는 사람이면 { it, e, nth }
  function heir(h, it) {
    if (!h || !it || it.log.who.some((x) => x.uid === h.uid) || (it.log.met || {})[h.uid]) return null;
    const e = it.log.who.filter((x) => x.end || x.grad !== undefined).slice(-1)[0];
    return e ? { it, e, nth: it.log.who.length + 1 } : null;
  }
  const meet = (h, it) => { (it.log.met = it.log.met || {})[h.uid] = 1; };

  // ---------- 전투 ----------
  const base = { versus: Lab.versus, round: Lab.round, slew: Lab.slew };
  Lab.versus = (b, src, dst) => base.versus(b, src, dst) + (live(b) && src.side === 'hero' && dst.side !== 'hero' && owed(src).some((o) => same(o.e, dst)) ? DMG : 0);
  Lab.round = (b) => {
    base.round(b);
    if (!live(b) || b.round !== 1) return;
    const told = (b.run.grudge = b.run.grudge || []);
    for (const h of b.heroes) for (const { it, e } of owed(h)) {
      const f = b.foes.find((x) => !x.corpse && same(e, x));
      if (!f || told.includes(e.uid)) continue;
      told.push(e.uid); // 한 사람의 이야기는 탐험마다 한 번
      C().emit(b, 'shine', h, { ico: G.iconOf(it), r: it.r, name: `${e.name}의 원수`, text: `${f.name}에게 피해 +${DMG * 100}%` });
      C().log(b, `${josa(f.name, '은', '는')} ${josa(e.name, '을', '를')} 쓰러뜨린 적이다. ${h.name}의 피해 +${DMG * 100}%`, 'good');
      return;
    }
  };
  Lab.slew = (b, h, f) => {
    base.slew(b, h, f);
    if (!live(b) || !f || !h.gear) return;
    const l = owed(h).filter((o) => same(o.e, f));
    if (!l.length) return;
    const who = [...new Set(l.map((o) => o.e.uid))], first = l[0];
    // 같은 사람이 남긴 다른 장비에도 함께 적는다
    b.run.party.flatMap((x) => (x.gear ? G.items(x) : [])).forEach((it) => it.log.who.forEach((e) => { if (who.includes(e.uid) && same(e, f)) e.even = h.name; }));
    l.forEach((o) => { o.e.even = h.name; });
    h.stress = Math.max(0, h.stress - CALM); b.run.paid = (b.run.paid || 0) + 1; // 큰 의뢰 「묵은 원수」가 센다
    C().emit(b, 'shine', h, { ico: G.iconOf(first.it), r: first.it.r, name: '설욕', text: `${josa(first.e.name, '을', '를')} 쓰러뜨린 적을 잡았다. 스트레스 −${CALM}` });
    C().log(b, `${josa(h.name, '이', '가')} ${first.e.name}의 원수를 갚았다. 스트레스 −${CALM}`, 'good');
  };

  // 물려받을 때 한마디. {name}: 앞 주인. 직업의 말투를 따른다
  const SAY = {
    end: {
      knight: '{name}… 네 몫까지 들고 가겠다.', rogue: '{name}, 이거 잠깐만 빌릴게~ …돌려줄 순 없겠지만.', archer: '{name}… 나, 이거 떨어뜨리지 않을게…', priest: '{name} 님, 제가 소중히 쓸게요. 지켜봐 주세요.',
      gate: '{name}, 이제 내가 설 차례야. 넌 좀 쉬어.', brawler: '{name}! 이걸로 제일 센 놈부터 때려 줄게!', hook: '{name}, 이건 안 가라앉게 내가 붙들고 있을게.', lamp: '{name} 님… 저, 무서워도 이건 꼭 들고 갈게요.',
      sew: '{name}, 해진 데는 내가 꿰매 뒀어요. 이제 내가 쓸게요.', tuner: '{name}… 두드려 보니까 아직 네 소리가 나.', h_mask: '{name}, 이번 막은 내가 이어서 할게.', h_hound: '보리가 냄새를 맡고 가만히 있네. …{name}, 잘 쓸게.', musa: '{name}이라는 사람 거였구나. 가볍게 안 쓸게.',
    },
    grad: {
      knight: '{name}에게 부끄럽지 않게 써야겠군.', rogue: '{name}도 참, 이 좋은 걸 두고 가네~?', archer: '{name}이 쓰던 거라니까… 조금 덜 무서운 것 같아.', priest: '{name} 님은 잘 지내시겠죠? 잘 쓸게요.',
      gate: '{name}한테 교대받았어. 이제 내 자리야.', brawler: '{name}보다 내가 더 세게 쓸걸?!', hook: '{name}은 뭍으로 갔구나. 난 좀 더 끌어 올려야지.', lamp: '{name} 님처럼 저도… 무사히 돌아올 수 있겠죠?',
      sew: '{name}이 얼마나 아꼈는지 손잡이만 봐도 알겠네요.', tuner: '오, {name}이 길을 잘 들여 놨네. 소리가 맑아.', h_mask: '{name}은 무대에서 내려갔고, 이젠 내 차례네.', h_hound: '보리야, 이거 {name} 냄새 나지? 이제 우리 거야.', musa: '{name}은 무사히 떠났구나. 다행이다.',
    },
  };
  // 이름 뒤의 이/가, 은/는 따위를 받침에 맞춘다
  const say = (h, e) => { const s = (SAY[e.end ? 'end' : 'grad'][h.key] || SAY.end.knight), n = e.name, p = { 이라는: ['이라는', '라는'], 이: ['이', '가'], 은: ['은', '는'] }; return s.replace(/\{name\}(이라는|이(?= )|은(?= ))?/, (_, j) => (j ? josa(n, ...p[j]) : n)); };
  YD.heir = { WORTH, worth, DMG, CALM, SAY, foeOf, debts, owed, odds, lives, lair, grudges, heir, meet, say };
})(typeof window !== 'undefined' ? window : globalThis);
