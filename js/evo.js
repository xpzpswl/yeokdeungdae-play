// 깨어난 무기의 전용 기술. 요사스러운·마성의·성스러운·신령한 무기는 두 번째 기술이 이것으로 바뀐다(gear.js의 skillsOf). DOM을 모릅니다.
// 끝 글자: n 가까이 치는 무기(방어, 근접), f 멀리 치는 무기(원거리, 술사), h 치유 무기
(function (root) {
  const YD = root.YD, D = YD.data, Lab = YD.lab, G = YD.gear, C = () => YD.battle.core, ALL = [1, 2, 3, 4], BACK = [2, 3, 4];
  // drain: 준 피해 가운데 되돌려받는 몫, selfHp: 자신의 체력을 깎는다, night: 어둠 속에서 더하는 피해, calm: 전원 스트레스를 던다
  Object.assign(D.SKILLS, {
    e_demon_n: { evo: 'demon', name: '피 들이켜기', from: [1, 2, 3], side: 'foe', ranks: [1, 2], mod: 0.15, acc: 92, crit: 8, drain: 0.5, desc: '베고 마신다. 준 피해의 절반만큼 체력을 회복한다.' },
    e_demon_f: { evo: 'demon', name: '붉은 실', from: BACK, side: 'foe', ranks: ALL, mod: -0.05, acc: 95, crit: 6, bleed: [3, 3, 125], drain: 0.4, desc: '꿰뚫은 자리에서 실을 당긴다. 출혈을 남기고, 준 피해의 40%만큼 체력을 회복한다.' },
    e_demon_h: { evo: 'demon', name: '피로 꿰매기', from: BACK, side: 'ally', ranks: ALL, notSelf: true, heal: [10, 14], cure: true, selfHp: 4, desc: '자신의 체력 4를 실로 써서 동료를 크게 회복시키고 출혈과 부식을 없앤다.' },
    e_dark_n: { evo: 'dark', name: '그림자 베기', from: [1, 2, 3], side: 'foe', ranks: [1, 2, 3], mod: 0, acc: 94, crit: 7, night: 0.5, desc: '적의 그림자를 벤다. 어둠 속(등불 26 미만)에서는 피해 +50%.' },
    e_dark_f: { evo: 'dark', name: '숨 죽인 불', from: BACK, side: 'foe', ranks: [2, 3, 4], aoe: true, mod: -0.45, acc: 92, crit: 3, night: 0.3, debuff: [['acc', -8, 2]], desc: '검은 연기로 뒤의 세 열을 덮는다. 2차례 동안 명중 −8. 어둠 속에서는 피해 +30%.' },
    e_dark_h: { evo: 'dark', name: '검은 붕대', from: BACK, side: 'ally', ranks: ALL, heal: [6, 9], buff: [['dodge', 15, 2]], desc: '감은 자리를 어둠이 덮는다. 체력을 회복하고 2차례 동안 회피 +15.' },
    e_holy_n: { evo: 'holy', name: '함께 온 길', from: [1, 2], side: 'foe', ranks: [1, 2], mod: 0.12, acc: 96, crit: 5, calm: 3, desc: '지나온 길의 무게를 싣는다. 전원의 스트레스 −3.' },
    e_holy_f: { evo: 'holy', name: '새벽빛', from: BACK, side: 'foe', ranks: ALL, mod: 0.08, acc: 100, crit: 5, light: 5, desc: '어느 열이든 빛으로 꿰뚫는다. 등불 +5.' },
    e_holy_h: { evo: 'holy', name: '손에 손을', from: BACK, side: 'ally', ranks: ALL, aoe: true, heal: [4, 6], stress: -4, uses: 3, desc: '전원의 체력을 회복하고 스트레스를 4씩 덜어 준다.' },
    e_divine_n: { evo: 'divine', name: '세 이름의 무게', from: [1, 2], side: 'foe', ranks: [1, 2, 3], mod: -0.55, acc: 95, crit: 8, hits: 3, desc: '거쳐 간 세 주인의 몫까지 세 번 벤다.' },
    e_divine_f: { evo: 'divine', name: '세 갈래 별', from: BACK, side: 'foe', ranks: ALL, mod: -0.57, acc: 97, crit: 8, hits: 3, desc: '한 번 겨누어 세 번 맞힌다. 어느 열이든 닿는다.' },
    e_divine_h: { evo: 'divine', name: '포갠 손', from: BACK, side: 'ally', ranks: ALL, heal: [8, 11], stress: -6, buff: [['prot', 0.15, 2]], desc: '세 주인의 손이 함께 어루만진다. 체력을 회복하고 스트레스 −6, 2차례 동안 방어 +15%.' },
  });
  const base = { tuned: Lab.tuned, acted: Lab.acted, struck: Lab.struck };
  Lab.tuned = (x, h, id) => { const s = base.tuned(x, h, id); return s.night && x && x.light < G.DARK ? Object.assign({}, s, { mod: s.mod + s.night }) : s; };
  Lab.acted = (b, u, s) => {
    base.acted(b, u, s);
    b.g_use = { uid: u.uid, drain: s.drain || 0 };
    if (s.selfHp) { const n = Math.min(u.hp - 1, s.selfHp); if (n > 0) { u.hp -= n; C().emit(b, 'status', u, { text: `체력 −${n}` }); } }
    if (s.calm) C().partyStress(b, -s.calm);
  };
  Lab.struck = (b, src, dst, n, crit) => {
    base.struck(b, src, dst, n, crit);
    const g = b.g_use;
    if (g && g.drain && src.side === 'hero' && g.uid === src.uid && src.hp < src.maxHp) C().heal(b, src, Math.max(1, Math.round(n * g.drain)));
  };
})(typeof window !== 'undefined' ? window : globalThis);
