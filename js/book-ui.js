// 탁자에 펼친 책: 도움말(갈래 여섯, 한 가지에 두세 줄)과 전투 기록(턴마다 한 쪽, 책장을 넘긴다). 여닫기는 ui.js가 한다. (모양은 style-stage.css의 .bk)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, R = D.RULES, pct = (n) => `${Math.round(n * 100)}%`, { esc } = YD.stageUI;
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  const pairs = (l) => `<dl>${l.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  // [갈래, [[이름, 그림, () => [줄…], () => 표]]]
  const BOOK = () => { const U = YD.guild, S = U.SHADE, W = YD.will.PAY, C = YD.camp; return [
    ['전투', [
      ['행동력', 'w_fist', ['네 명이 행동력을 나눠 쓴다. 누가 먼저 움직일지는 마음대로다.', '한 사람이 한 턴에 무기 한 번, 방어구 한 번을 쓴다.', '「턴 종료」를 누르면 적이 움직인다.'].concat(TOUCH ? [] : ['키보드: 1–9 기술, Enter 사용, Esc 취소, E 턴 종료'])],
      ['막기', 'cover', ['막는 기술을 쓰면 그 사람은 턴을 마친다.', `붉은 테두리가 생긴 적의 공격을 막으면 다음 턴 행동력 +${R.ward.pow}. 한 턴에 한 번이다.`, `막힌 적은 비틀거려서 다음 한 대의 피해가 ${pct(R.ward.reel)} 늘어난다.`]],
      ['적의 예고', 'x_eye', ['적의 머리 위에 다음 행동과 피해가 뜬다. 누르면 자세히 나온다.', '붉은 테두리는 강한 공격을 준비한다는 뜻이다.']],
      ['열과 시체', 'planks', ['1·2열이 전열, 3·4열이 후열이다. 기술마다 쓸 수 있는 열과 닿는 열이 다르다.', `시체는 열을 막고 악취로 전열의 스트레스를 올린다. ${R.corpseRounds}턴 뒤에는 터져서 양옆의 적과 우리 전열을 부식시킨다.`, '치명타, 출혈, 부식으로 죽이면 시체가 남지 않는다.']],
      ['스트레스', 'mem_mind', ['적에게 맞거나 어두우면 오른다. 치명타, 모닥불, 찻잎으로 내린다.', '100이 되면 무너져서 제멋대로 움직인다. 드물게 각성하기도 한다.', '200이 되면 사경에 빠진다.']],
      ['사경', 'die', [`체력이 0이 되면 빠진다. 피해 −${-R.doorMod.dmg * 100}%, 명중 ${R.doorMod.acc}, 속도 ${R.doorMod.speed}.`.replace(/ -/g, ' −'), `다칠 때마다 주사위 2개를 던진다. 합이 ${R.doorNeed[0]} 이상이면 버틴다. 두 번째는 ${R.doorNeed[1]}, 세 번째부터는 ${R.doorNeed[2]} 이상이어야 한다.`, '버틸 확률이 10% 오를 때마다 주사위에 +1. 조금이라도 치료하면 벗어난다.']],
      ['도망', 'x_flee', ['주사위 2개의 합이 7 이상이면 달아난다. 도적이 있으면 +1, 등불이 60 이상이면 +1.', '죽은 동료의 장비를 1점씩 챙긴다. 합이 10 이상이면 2점씩 챙긴다.', '실패하면 턴을 날리고 스트레스가 오른다.']],
    ]],
    ['던전', [
      ['걷기', 'c_boot', ['바닥을 누르면 걸어간다. 설정에서 조이패드로 바꿀 수 있다.', '문이나 물건 곁에 서면 아이콘이 뜬다.', '갈 때마다 방과 길이 바뀐다.']],
      ['등불', 'x_lantern', ['걸을수록 줄어든다. 기름을 쓰면 다시 밝아진다.', '밝으면 안전하고 기습하기 쉽다.', '어두우면 스트레스가 오르고 적이 세진다. 대신 치명타가 잘 터지고 보상이 늘어난다.']],
      ['기습', 'stab', ['잠든 괴물은 깨기 전에, 서성이는 괴물은 등 뒤에서 친다.', '기습하면 적의 대열이 뒤엉키고 절반이 기절한 채 시작한다.', '기습당하면 우리 대열이 뒤엉키고 적이 먼저 움직인다.']],
      ['돌파', 'm_trace', ['길목의 적을 쓰러뜨리면 돌파다.', '던전의 주인은 「보스의 흔적」을 남긴다.', '장비는 6점까지 들고 다닌다. 넘치면 가장 못한 것이 쇳조각이 된다.']],
      ['레이드', 'r_shell', [`보스의 흔적 ${C.TRACE}개로 들어간다. 도망쳐도 돌려받지 못한다.`, '전설 장비의 재료는 레이드에서만 나온다.']],
      ['유품의 꿈', 'w_great', ['봉인의 문턱까지 다녀오면 열린다.', `버프를 모으며 ${YD.dream.LAST}층까지 내려간다. 같은 갈래를 3개 모으면 모음 효과가 켜진다.`, '져도 용병과 장비를 잃지 않는다.']],
      ['전멸', 'x_bag', ['난이도마다 다르다.'], () => pairs(Object.values(C.MODES).map((m) => [m.name, m.desc]))],
    ]],
    ['장비', [
      ['기술과 계열', 'l_sword', ['기술은 무기에 둘, 방어구에 하나다. 영웅과 전설 무기는 하나 더 있다.', '무기와 방어구는 계열이 맞아야 장착한다.'], () => pairs(Object.values(G.LINES).map((l) => [l.name, l.jobs.map((k) => D.HEROES[k].role).join(', ')]))],
      ['등급', 'a_plate', ['만들 때 종류는 고르고, 등급과 옵션은 운이다.', '전설 장비는 레이드에서 얻은 재료로만 만든다.'], () => `<p class="bk-r">${G.RARE.map((r) => `<b class="${r.cls}">${r.name}</b>`).join(' <i>▶</i> ')}</p>`],
      ['강화와 분해', 'x_ember', ['강화에 실패해도 재료만 잃는다.', '필요 없는 장비는 분해해서 쇳조각으로 바꾼다. 이력이 남은 장비는 「한꺼번에 분해」에서 빠진다.', '옵션은 하나씩 다시 뽑을 수 있다.']],
      ['승급', 'flare', [`+${G.UP_MAX}까지 강화하고 세월을 채우면 한 번 승급한다. 세월은 일반 ${YD.rise.AT[0]}, 고급 ${YD.rise.AT[1]}, 희귀 ${YD.rise.AT[2]}.`, `이름과 이력은 그대로 남고, 옵션이 하나 늘고, +${YD.rise.TOP}까지 강화할 수 있다.`, `처음부터 영웅인 장비는 상위 접두사가 깨어난 채 세월 ${YD.rise.DEEP}을 채우면 +${YD.rise.BORN}까지 벼린다.`]],
      ['유품 되살리기', 's_relic', ['앞 주인이 쓰러졌거나 졸업한 장비에 같은 계열의 더 좋은 장비를 녹여 넣는다.', '등급만 오르고 기억, 이력, 강화는 그대로 남는다.', `은화는 고급 ${YD.revive.PRICE[1]}, 희귀 ${YD.revive.PRICE[2]}, 영웅 ${YD.revive.PRICE[3]}.`]],
      ['칭호와 비전서', 'm_scroll', ['장비는 누가 어떻게 썼는지에 따라 바뀐다. 조건은 비전서에 적혀 있다.', '비전서를 모으고 조건을 채우면 「이름 새기는 집」에서 깨운다. 접두사는 세 쪽, 칭호는 한 쪽.', '깨어난 무기는 두 번째 기술이 전용 기술로 바뀐다.']],
    ]],
    ['사연', [
      ['마지막 기억', 'mem_hold', ['용병이 죽으면 가장 아끼던 장비에 마지막 기억이 남는다.', `둘 중 하나를 골라 마을에서 새긴다. 장비 하나에 ${YD.memory.MAX}개까지 남고, 넘치면 오래된 것부터 흐려진다.`]],
      ['유언', 'c_quill', ['죽은 용병은 장비에 부탁을 하나 남긴다.', `다음 주인이 이루면 장비에 힘이 깃들고 은화 ${W.silver}, 남은 불씨 ${W.spark}, 명성 ${W.fame}을 얻는다.`, `이룬 유언의 힘은 장비 하나에 ${YD.will.MAX}개까지 남는다.`]],
      ['설욕', 'x_hunt', [`앞 주인을 쓰러뜨린 적에게 주는 피해 +${pct(YD.heir.DMG)}.`, `그 적을 쓰러뜨리면 이력에 남고 스트레스가 ${YD.heir.CALM} 줄어든다.`]],
      ['장비의 인연', 'w_twin', [`한 사람이 두 장비를 함께 지니고 다니면 가까워진다. 친밀도 ${YD.tie.AT[0]}이면 짝, ${YD.tie.AT[1]}이면 깊은 인연이 된다.`, '짝을 함께 장착해야 효과가 난다. 주인이 바뀌어도 인연은 남는다.', `짝을 빼앗은 괴물에게 주는 피해 +${pct(YD.tie.CALL)}.`]],
      ['아끼는 장비', 'c_thimble', ['용병마다 아끼는 장비와 꺼리는 장비가 다르다.', '아끼는 장비를 지니면 스트레스가 덜 오르고 명중이 오른다. 꺼리는 장비는 반대다.', `꺼리는 장비도 ${YD.heart.TAME}번 돌파하면 손에 익는다. ${YD.heart.MATE}번 넘게 함께 다닌 동료가 남긴 장비는 늘 아낀다.`]],
      ['유품과 괴물', 'x_collect', ['던전에 두고 온 장비 가운데 가장 값진 것은 괴물이 차지한다. 싸워 이기면 되찾는다.', `탐험을 다녀올 때마다 괴물이 세진다. ${YD.thief.MAX}단계까지 오른다.`, `되찾은 장비는 그 적에게 주는 피해 +${pct(YD.thief.WON)}.`]],
    ]],
    ['마을', [
      ['집 손보기', 'silver', ['은화로 집마다 세 단계까지 손본다.', '강화 성공률, 진열된 장비, 의뢰 보수, 돌아왔을 때의 회복이 좋아진다.']],
      ['의뢰와 수집가', 'poster', ['의뢰는 선술집에서 받는다. 큰 의뢰는 탐험 몇 번에 걸쳐 해낸다.', '수집가는 기억이 새겨진 유품을 팔고, 찾는 장비를 비싸게 산다. 판 장비는 되찾을 수 없다.']],
      ['잃은 유품', 'anchor', ['던전에서 사라진 유품은 잡화점에 떠내려오기도 한다.', `탐험 ${YD.purse.KEEP}번 안에 되사지 않으면 팔려 간다.`]],
      ['공동 유산', 'mem_boss', ['오래 싸운 장비를 본부에 모시면 함께 떠나는 네 명이 도움을 받는다.', `세월 ${YD.legacy.AT[0]}부터 모신다. ${YD.legacy.AT[1]}과 ${YD.legacy.AT[2]}에서 효과가 커진다.`, '모신 장비는 잃을 일이 없고, 언제든 다시 꺼낼 수 있다.']],
      ['저장', 'book', ['행동할 때마다 저절로 저장된다. 저장 칸은 셋이다.']],
    ]],
    ['용병단', [
      ['단장', 'mem_capt', ['함께 내려간 단장은 살아 있는 동안 모두를 돕는다.'], () => pairs(Object.keys(U.LEAD).map((k) => [G.LINES[k].name, U.LEAD[k].text.replace(/함께 간 모두(가|의)? ?/, '')]))],
      ['죽음의 그림자', 'mem_shade', [`사경에 빠질 때마다 1씩, 한 탐험에 ${S.trip}까지 쌓인다. 1마다 버틸 확률 −${S.step}%.`, '「저주 해제 주문서」를 치료소에 가져가면 1 옅어진다.', `${S.ask}부터는 지울 수 없고, ${S.max}이 되면 사경에 빠지는 순간 죽는다.`]],
      ['졸업', 'mem_trips', [`그림자가 ${S.ask}에 이르면 단장이 졸업을 권한다.`, '장비를 돌려주고 살아서 떠난다. 가끔 찾아와 한 명을 가르친다.']],
      ['명성과 파견', 'x_horse', ['돌파하면 명성이 오르고, 부두에 좋은 용병이 찾아온다.', `쉬는 용병을 파견 보내면 다음 탐험이 끝날 때 돌아온다. 맞는 계열이면 ${U.ODDS[1]}%, 아니면 ${U.ODDS[0]}% 확률로 성공한다.`]],
    ]],
  ]; };
  const book = (cls, left, right, extra) => `<div class="sc tb bk ${cls}"><div class="sc-bg" style="background-image:url(assets/scene/book.webp)"></div>${extra || ''}<div class="tb-pg bk-l" style="--y0:.075;--y1:.865">${left}</div><div class="tb-pg bk-r0" style="--y0:.075;--y1:.865">${right}</div><button type="button" class="sc-btn sc-x" data-do="closeHelp">닫기</button></div>`;

  // ---------- 도움말 ----------
  const at = { t: 0, i: 0 };
  function pages() {
    const B = BOOK(), l = B[at.t][1], [name, ico, lines, more] = l[at.i];
    return [l.map((x, i) => `<button type="button" class="sc-pick bk-i ${i === at.i ? 'on' : ''}" data-bk="i" data-v="${i}">${YD.art.icon(x[1])}<b>${x[0]}</b></button>`).join(''), `<h3>${YD.art.icon(ico)}${name}</h3>${lines.map((x) => `<p>${x}</p>`).join('')}${more ? more() : ''}`];
  }
  const tabs = () => `<nav class="bk-t">${BOOK().map((x, i) => `<button type="button" class="sc-pick ${i === at.t ? 'on' : ''}" data-bk="t" data-v="${i}">${x[0]}</button>`).join('')}</nav>`;
  const help = () => { const [l, r] = pages(); return book('bk-help', l, r, tabs()); };

  // ---------- 전투 기록 ----------
  const log = { l: [], at: 0, run: null };
  // 턴마다 묶는다. 마지막으로 싸운 전투만
  function split(lines) {
    const out = []; lines.forEach((x) => { const m = /^— (.+) —$/.exec(x.text); if (m) { if (parseInt(m[1], 10) === 1) out.length = 0; out.push({ name: m[1], l: [] }); } else { if (!out.length) out.push({ name: '처음', l: [] }); out[out.length - 1].l.push(x); } });
    return out;
  }
  function who(run, text) {
    const h = run && run.party.concat(run.fallen || []).filter((o) => text.startsWith(o.name)).sort((a, b) => b.name.length - a.name.length)[0]; if (h) return YD.art.head(h);
    const b = run && run.battle, f = b && b.foes && b.foes.find((o) => text.startsWith(o.name)); return f ? YD.heirUI.face(f.key) : '';
  }
  const turn = (k) => { const g = log.l[k]; return !g ? (k ? '' : '<h3>전투 기록</h3><p>아직 아무 일도 없었다.</p>') : `<h3>${g.name}</h3><div class="bk-log">${g.l.map((x) => `<p class="${x.tone || ''}"><span>${who(log.run, x.text)}</span>${esc(x.text)}</p>`).join('')}</div>`; };
  const flips = () => `<div class="bk-fl">${log.at > 0 ? '<button type="button" class="sc-btn" data-bk="n" data-v="-2" aria-label="앞 쪽">◀</button>' : '<i></i>'}${log.at + 2 < log.l.length ? '<button type="button" class="sc-btn" data-bk="n" data-v="2" aria-label="뒤 쪽">▶</button>' : ''}</div>`;
  const record = (lines, run) => { log.l = split(lines).filter((g, i, a) => g.l.length || i < a.length - 1); log.at = Math.max(0, Math.ceil(log.l.length / 2) * 2 - 2); log.run = run; return book('bk-rec', turn(log.at), turn(log.at + 1), flips()); };

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-bk]'), m = document.querySelector('#modal .bk'); if (!t || !m) return;
    YD.sound.play('click'); const { bk, v } = t.dataset, put = (q, h) => { m.querySelector(q).innerHTML = h; };
    if (bk === 'n') { log.at += +v; put('.bk-l', turn(log.at)); put('.bk-r0', turn(log.at + 1)); m.querySelector('.bk-fl').outerHTML = flips(); return; }
    if (bk === 't') { at.t = +v; at.i = 0; m.querySelector('.bk-t').outerHTML = tabs(); } else at.i = +v;
    const [l, r] = pages(); put('.bk-l', l); put('.bk-r0', r);
  });
  YD.bookUI = { help, record, BOOK };
})(window);
