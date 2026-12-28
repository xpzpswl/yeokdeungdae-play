// 1부 이야기: 던전을 처음 돌파하거나 레이드를 처음 이기고 돌아오면 마을에서 대화가 한 번 나온다. (화면은 chapter-ui.js, 글은 docs/worldbook.md의 「확정」)
// 뒤에 이어지는 부는 extend로 붙인다 (part2.js).
// 저장: c.ch = { q: [아직 나오지 않은 것], log: [본 것] }. 하나는 { k, back: 함께 돌아온 이들, lost: 사람을 잃었나, cast: 본 뒤에 남는 { cap, mem } }. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data;
  // [말하는 이, 말, 몸짓, 새 장면인가]. 말하는 이가 비면 지문이다. cap은 그때의 단장, mem은 함께 살아 돌아온 단원
  const TALK = {
    shallow: [['dock', '하나, 둘, 셋, 넷. …좋아. 오늘은 장부에 줄을 긋지 않아도 되겠네.'], ['mem', '계단에 신발이 있었어요. 벗겨진 게 아니라, 가지런히 놓여 있던데요.'], ['dock', '신발을? 이상하네. 급히 달아난 사람은 신발을 챙기지도, 가지런히 놓지도 않아.'], ['cap', '다음에는 더 자세히 보자. 물론, 다 같이 돌아오는 게 먼저다.']],
    salt: [['smith', '그 소금 좀 보자. …짜기만 한 게 아니군. 꼭 눈물 맛이야.'], ['mem', '광부들이 번호를 불렀어요. 우리를 보고도 번호를 부르던데요.'], ['smith', '품삯 번호겠지. 그런데 이 갱도, 소금을 캔 자리가 아니다. 벽마다 쇠를 뽑아낸 구멍이 있어.'], ['cap', '구멍이 몇 개였지?'], ['smith', '부르던 번호만큼.']],
    archive: [['shop', '책을 가져왔다고? 젖은 책은 반값인데… 어라, 이거 장사꾼 장부 같네. 죄다 무기 이름이야.'], ['mem', '줄이 그어진 이름도 있어요. 이건… 우리 창고에 있는 것과 비슷한데요.'], ['shop', '팔린 물건에 줄을 긋는 건 나도 하는 일이야. 그런데 이건 누가, 누구에게 판 거지?'], ['cap', '팔린 게 아니라, 없어진 걸 적은 것 같다.']],
    garden: [['mem', '꽃이 꺾일 때 노랫소리가 났어요. 군가 같았어요. 저만 들은 거 아니죠?'], ['dock', '어젯밤 부두 사람들이 다 같은 꿈을 꿨어. 모르는 하늘 아래 줄을 서 있는 꿈.'], ['cap', '온실지기는 우리를 막은 게 아니라 꽃을 막아선 것 같았다.'], ['dock', '괴물이 꽃을 지킨다고? …그런 말은 처음 들어 봐.']],
    pump: [['old', '기계가 멎었더군. 여기까지 들렸어. 아니, 들리던 것이 안 들렸지.', '틈 앞까지 나와 있다'], ['mem', '물을 퍼내는 기계 아니었어요?'], ['old', '물이 숨소리를 내던가?'], ['cap', '뭔가 아는 게 있으면 말해 주시오.'], ['old', '아직은 짐작이야. 틀렸으면 좋겠다고, 평생 바란 짐작.']],
    chapel: [['smith', '종을 떼어 간 자국이 아니다. 종지기가 제 손으로 풀어 내린 거야. 매듭이 얌전해.'], ['mem', '거기 있던 이들, 우리에게 자꾸 손가락을 입에 댔어요. 조용히 하라고.'], ['smith', '누가 자고 있으면 그러지.'], ['cap', '…그 아래에, 누가 자고 있다는 건가.']],
    ship: [['shop', '내가 파는 물건이 다 거기서 떠내려온 거였어? 어쩐지 닻이 하늘색이더라.'], ['mem', '갑판에 글이 새겨져 있었어요. "우리는 잠들겠다고 한 적이 없다."'], ['shop', '…이거, 떠내려온 단추야. 오늘은 안 팔래. 주인이 있을 것 같아.'], ['cap', '잠든 게 두 수장만이 아니었군.']],
    deep: [['cap', '마지막에 우리에게 물었다. 교대냐고.'], ['dock', '교대? 괴물이?'], ['old', '괴물이 아니었네. 옛 문서에 한 줄이 있어. "봉인의 밤, 루벤이 남아 지켰다." 다음 사람은 끝내 오지 않았지.'], ['mem', '그럼 우리가 쓰러뜨린 건….'], ['old', '이제 보내 준 걸세. 다만, 그 자리가 비었어.']],
    raid: [
      ['smith', '잠깐. 그 조각, 화로 옆에 내려놔 봐라.'],
      ['mem', '왜요? 뜨거워요?'],
      ['smith', '쉿. …들리나?'],
      ['', '창고 안쪽에서 쇠 떨리는 소리가 난다. 하나가 아니다.'],
      ['mem', '장비가… 떨고 있어요. 전부 다요.'],
      ['cap', '심장 조각 때문인가?'],
      ['smith', '조각을 치우면 멎는다. 가까이 대면 다시 떨고. 꼭 아는 사람을 만난 것처럼.'],
      ['mem', '쇠가 누구를 알아봐요?'],
      ['old', '알아보지. 원래 한자리에 있던 것들이니.'],
      ['cap', '어르신. 이번에는 짐작이라고 하지 마시오.', '', true],
      ['old', '…그래. 그 말도 이제 다 썼군.'],
      ['old', '자네들, 땅에 꽂혀 있던 무기들을 어떻게 생각했나?'],
      ['mem', '버려진 거요. 전쟁이 끝나서, 주인이 없어서….'],
      ['old', '버린 물건을 그렇게 가지런히 꽂아 두던가?'],
      ['mem', '…….'],
      ['smith', '못이군.'],
      ['mem', '못이요?'],
      ['smith', '간격도, 깊이도 같았어. 그렇게 박는 건 하나뿐이다. 뭔가를 붙들어 둘 때.'],
      ['cap', '붙들고 있던 게… 봉인인가.'],
      ['', '노인이 천천히 고개를 끄덕인다.'],
      ['mem', '잠깐만요. 그럼 우리가 무기를 가져올 때마다….'],
      ['mem', '틈이 벌어진 게, 우리 때문이에요?'],
      ['old', '자네들이 처음은 아니야. 맨 처음 하나를 뽑은 사람은, 내 선대의 선대라네.'],
      ['cap', '왜 뽑았소?'],
      ['old', '밤마다 무서운 것들이 왔으니까. 아이가 셋 있었고, 손에는 돌멩이뿐이었지.'],
      ['mem', '그 무서운 것들은… 왜 왔던 거예요?'],
      ['old', '자네는 이미 봤을 걸세. 그것들이 싸울 때, 무엇을 보고 있던가?'],
      ['mem', '우리를…. 아니, 아니에요. 우리 손이요. 무기를 보고 있었어요.'],
      ['', '아무도 말하지 않는다. 창고의 떨림이 잦아든다.'],
      ['mem', '지키고 있었던 거네요. 처음부터.'],
      ['old', '우리는 살려고 뽑았고, 저들은 지키려고 막았지. 아무도 서로에게 설명하지 않았어.'],
      ['mem', '우리… 이제 어떡해요?'],
      ['cap', '몰랐다고 끝날 일은 아니다.'],
      ['cap', '하지만 이제 알았지. 그러니 우리가 할 일을 하자. 다 같이.'],
    ],
  };
  const LOST = ['dock', '…자리 하나가 비었네. 이름을 알려 줘. 내가 적어 둘게.'];
  const order = Object.keys(TALK), more = []; // more: 뒤에 이어지는 부 [{ name, order, open, made }]
  const placeOf = (k) => D.EXPEDITIONS[k.replace(/^n_/, '')].name, TITLE = {};
  const nameOf = (k) => (TITLE[k] ? `${placeOf(k)} · ${TITLE[k]}` : placeOf(k));
  // talk: { 열쇠: [제목, 대사] }. 대사의 다섯째 칸은 갈림: 1 전설을 만들었을 때, 0 아직일 때
  function extend(part, talk) { part.order = Object.keys(talk); part.order.forEach((k) => { TITLE[k] = talk[k][0]; TALK[k] = talk[k][1]; }); more.push(part); }
  const parts = (c) => more.filter((p) => p.open(c));
  // 이야기가 없던 때의 저장: 이미 돌파한 곳은 띄우지 않고 「지난 이야기」에 넣는다
  function ready(c) {
    if (!c.ch) c.ch = { q: [], log: order.filter((k) => (k === 'raid' ? c.raids > 0 : c.cleared[k])).map((k) => ({ k, back: [], lost: false })) };
    return c.ch;
  }
  const has = (c, k) => ready(c).q.concat(c.ch.log).some((e) => e.k === k);
  // 귀환할 때 부른다
  function add(c, k, back, dead) { if (TALK[k] && !has(c, k)) c.ch.q.push({ k, back: back.map((h) => h.uid), lost: dead.length > 0 }); }
  const cap = (c) => c.roster.find((h) => h.uid === c.cap) || null;
  // 큰 이야기의 속도: 한 편을 보면 탐험을 GAP번 더 다녀와야 다음 편이 나온다. 그 전에 생긴 이야기는 순서대로 기다린다
  const GAP = 2;
  const due = (c) => ready(c).q.length > 0 && !c.ch.hold && (!(c.ch.wait > 0) || more.some((p) => p.rush && p.rush(c)));
  // 살아서 돌아온 날 한 번 센다. 오늘 나올 이야기의 첫마디는 오늘 사람을 잃었는지에 따른다
  function day(c, dead, flee) {
    ready(c); if (c.ch.wait > 0) c.ch.wait--;
    const held = c.ch.hold; c.ch.hold = 0;
    if (flee && !held && due(c)) c.ch.hold = 1; // 퇴각한 날에는 퇴각 잡담을 보이고, 이야기는 다음에 돌아온 날로 한 번만 미룬다
    if (due(c)) c.ch.q.forEach((e, i) => { e.lost = !i && dead.length > 0; });
  }
  // 기다리는 이야기에서 말할 마을 사람
  function waiting(c) {
    if (!ready(c).q.length || due(c)) return null;
    const l = TALK[c.ch.q[0].k].find((x) => ['dock', 'shop', 'smith', 'old'].includes(x[0]));
    return l ? l[0] : 'dock';
  }
  // 단장 자리가 비었으면 새 단장을 정할 때까지 기다린다
  const next = (c) => (cap(c) && due(c) ? c.ch.q[0] : null);
  // 배역. 단원: 함께 돌아온 이 → 마을의 다른 용병 → 없으면 null(부두 중개인이 맡는다)
  function cast(c, e) {
    if (e.cast) return e.cast;
    const boss = e.lead ? c.roster.find((h) => h.uid === e.lead) : cap(c), rest = c.roster.filter((h) => h !== boss), went = rest.filter((h) => e.back.includes(h.uid)), l = went.length || e.lead ? went : rest; // lead: 던전 안에서 나오는 이야기. 그 자리에 있는 이만 말한다
    const id = (h) => (h ? { uid: h.uid, name: h.name, key: h.key } : null);
    return { cap: id(boss), mem: id(l[Object.keys(TALK).indexOf(e.k) % (l.length || 1)]) };
  }
  // 지금 이 이야기의 대사: [{ who, text, act, cut }]
  function lines(c, e) {
    const p = cast(c, e);
    const own = e.lost && e.k === 'shallow' ? TALK.shallow.slice(1) : TALK[e.k]; // 넷이 다 왔다고 세는 첫마디는 사람을 잃은 날에는 맞지 않는다
    return (e.lost ? [LOST] : []).concat(own).filter((l) => l[4] === undefined || !!l[4] === !!e.made).map(([who, text, act, cut]) => ({ who: who === 'mem' && !p.mem ? 'dock' : who, text, act: act || '', cut: !!cut }));
  }
  // 끝까지 봤거나 건너뛰었다
  function done(c, k) {
    const i = ready(c).q.findIndex((e) => e.k === k);
    if (i < 0) return;
    const [e] = c.ch.q.splice(i, 1); e.cast = cast(c, e); delete e.back; c.ch.log.push(e); c.ch.wait = GAP;
  }
  const seen = (c, k) => ready(c).log.find((e) => e.k === k) || null;
  YD.chapter = { extend, parts, more, TITLE, TALK, LOST, order, nameOf, GAP, due, day, waiting, ready, add, next, cast, lines, done, seen };
})(typeof window === 'undefined' ? globalThis : window);
