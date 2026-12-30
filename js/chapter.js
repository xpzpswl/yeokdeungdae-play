// 1부 이야기: 던전을 처음 돌파하거나 레이드를 처음 이기고 돌아오면 마을에서 대화가 한 번 나온다. (화면은 chapter-ui.js, 글은 docs/worldbook.md의 「확정」)
// 뒤에 이어지는 부는 extend로 붙인다 (part2.js).
// 저장: c.ch = { q: [아직 나오지 않은 것], log: [본 것] }. 하나는 { k, back: 함께 돌아온 이들, lost: 사람을 잃었나, cast: 본 뒤에 남는 { cap, mem } }. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, D = YD.data;
  // [말하는 이, 말, 몸짓, 새 장면인가]. 말하는 이가 비면 지문이다. cap은 그때의 단장, mem은 함께 살아 돌아온 단원
  const TALK = {
    shallow: [['dock', '하나, 둘, 셋, 넷… 휴, 다 왔네. 오늘은 장부에 줄 안 그어도 되겠다.'], ['mem', '저기… 계단에 신발이 있었어요. 누가 벗어 던진 게 아니라, 가지런히 놓여 있던데요?'], ['dock', '신발을? 이상한데… 급하게 도망치는 사람이 신발을 나란히 벗어 놓고 갈 리가 없잖아.'], ['cap', '나도 그게 마음에 걸리는군… 다음에 내려가면 좀 더 살펴보자. 물론, 다 같이 돌아오는 게 먼저다.']],
    salt: [['smith', '그 소금 이리 좀 줘 봐라. …음? 이거, 짜기만 한 게 아닌데. 꼭 눈물 맛 같군.'], ['mem', '그걸 드셨어요? …아무튼요, 거기 광부들이 우릴 보고도 계속 번호만 부르던데요.'], ['smith', '품삯 번호겠지. 그런데 그 갱도, 소금을 캔 자리가 아닌 것 같더군. 벽마다 쇠를 뽑아낸 구멍이 있어.'], ['cap', '구멍이…? 몇 개나 있었지?'], ['smith', '그게 말이다… 딱 광부들이 부르던 번호만큼이더군.']],
    archive: [['shop', '책을 가져왔다고? 젖은 책은 반값인데… 어라? 이거 꼭 장사꾼 장부 같잖아. 죄다 무기 이름인데?'], ['mem', '줄이 그어진 이름도 있어요. 어, 잠깐만요… 이건 우리 창고에 있는 거랑 비슷하지 않아요?'], ['shop', '팔린 물건에 줄 긋는 건 나도 맨날 하는 일인데… 이건 누가 누구한테 판 건지 모르겠네.'], ['cap', '판 게 아닐지도 모르지. 없어진 걸 적어 둔 것 같은데…']],
    garden: [['mem', '저기… 꽃이 꺾일 때 노랫소리 나지 않았어요? 꼭 군가 같았는데… 저만 들은 거 아니죠?'], ['dock', '그러고 보니 어젯밤에 부두 사람들이 다 똑같은 꿈을 꿨대. 처음 보는 하늘 아래 줄지어 서 있는 꿈.'], ['cap', '온실지기도 좀 이상했어. 우리를 막은 게 아니라, 꽃을 막아선 것 같았거든.'], ['dock', '괴물이 꽃을 지켰다고? 에이, 설마… 그런 말은 처음 들어 보는데.']],
    pump: [['old', '기계가 멎었나 보군. 여기까지 들리더라고… 아니지, 늘 들리던 게 갑자기 안 들렸어.', '틈 앞까지 나와 있다'], ['mem', '어? 그거 그냥 물 퍼내는 기계 아니었어요?'], ['old', '글쎄… 자네는 물이 숨소리를 내는 걸 들어 본 적이 있나?'], ['cap', '어르신, 뭔가 아시는 것 같은데… 말해 주시면 안 되겠소?'], ['old', '아직은 짐작일 뿐이야. 제발 틀리기만을 평생 빌어 온 짐작이지만…']],
    chapel: [['smith', '이건 종을 억지로 떼어 간 자국이 아닌 것 같은데… 종지기가 제 손으로 풀어 내렸나 보군. 매듭이 아주 얌전해.'], ['mem', '거기 있던 녀석들도 이상했어요. 자꾸 손가락을 입에 대던데요? 조용히 하라는 것처럼…'], ['smith', '그야… 보통 누가 자고 있으면 그러지 않나?'], ['cap', '잠깐. 그럼 그 아래에… 누가 자고 있다는 건가?']],
    ship: [['shop', '뭐? 내가 파는 물건이 다 거기서 떠내려온 거였어? 어쩐지… 닻이 하늘색이더라니.'], ['mem', '갑판에 글도 새겨져 있었어요. "우리는 잠들겠다고 한 적이 없다."… 좀 이상하지 않아요?'], ['shop', '…이거 말이야, 떠내려온 단추인데. 오늘은 안 팔래. 왠지 주인이 있을 것 같아서…'], ['cap', '그럼 잠든 게 두 수장만이 아니었다는 말인가…']],
    deep: [['cap', '그 녀석, 마지막에 우리한테 뭔가 물어보더군. …교대냐고.'], ['dock', '교대? 잠깐만, 괴물이 그런 말을 했다고?'], ['old', '괴물이 아니었던 게지. 옛 문서에 이런 말이 있네. "봉인의 밤, 루벤이 남아 지켰다." …다음 사람은 끝내 안 왔다더군.'], ['mem', '어… 그럼 우리가 쓰러뜨린 건…'], ['old', '이제야 쉬게 해 준 걸지도 모르지. 다만… 그 자리가 비어 버렸군.']],
    raid: [
      ['smith', '잠깐만. 그 조각, 화로 옆에 좀 내려놔 봐라.'],
      ['mem', '왜요? 혹시 뜨거워요?'],
      ['smith', '쉿, 조용히 해 봐라. …들리나?'],
      ['', '창고 안쪽에서 쇠 떨리는 소리가 난다. 한둘이 아니다.'],
      ['mem', '어…? 장비가 떨고 있는 것 같은데요? 저기 있는 거 전부 다요!'],
      ['cap', '설마, 그 심장 조각 때문인가?'],
      ['smith', '그런 것 같군. 치우면 멎고, 가까이 대면 또 떨어. 꼭 아는 사람이라도 만난 것처럼…'],
      ['mem', '에이, 쇠가 누굴 알아봐요?'],
      ['old', '알아볼 수도 있지. 원래 한자리에 있던 것들이니까.'],
      ['cap', '어르신. 이번엔 짐작이라고 하고 넘어가지 마시오.', '', true],
      ['old', '허허… 그래. 그 말도 이제 더는 못 써먹겠군.'],
      ['old', '자네들, 땅에 꽂혀 있던 무기들 말이야. 그게 뭐라고 생각했나?'],
      ['mem', '그냥 버려진 거 아니에요? 전쟁도 끝났고, 주인도 없으니까…'],
      ['old', '버린 물건을 누가 그렇게 가지런히 꽂아 두겠나?'],
      ['mem', '…….'],
      ['smith', '…못이군.'],
      ['mem', '네? 못이요?'],
      ['smith', '간격도, 깊이도 다 똑같았잖나. 그렇게 박는 건 못밖에 없어. 뭔가를 붙들어 둘 때 말이다.'],
      ['cap', '그럼 붙들고 있던 게… 설마, 봉인인가?'],
      ['', '노인이 천천히 고개를 끄덕인다.'],
      ['mem', '자, 잠깐만요. 그럼 우리가 무기를 가져올 때마다…'],
      ['mem', '틈이 벌어진 게… 우리 때문이었던 거예요?'],
      ['old', '자네들이 처음은 아니야. 맨 처음 하나를 뽑은 사람은… 내 선대의 선대거든.'],
      ['cap', '그분은… 왜 뽑은 거요?'],
      ['old', '밤마다 무서운 것들이 왔다더군. 집에는 아이가 셋이나 있는데, 손에 쥔 건 돌멩이뿐이었으니…'],
      ['mem', '그 무서운 것들은… 대체 왜 왔던 건데요?'],
      ['old', '자네도 이미 봤을 것 같은데. 그것들이 싸울 때, 뭘 쳐다보고 있던가?'],
      ['mem', '그야 우리를… 어? 아니다, 우리 손이요. 우리가 든 무기를 보고 있었어요…'],
      ['', '아무도 입을 열지 않는다. 창고에서 나던 떨림도 잦아든다.'],
      ['mem', '그럼… 지키고 있었던 거네요. 처음부터 계속…'],
      ['old', '우리는 살려고 뽑았고, 저쪽은 지키려고 막은 거지. 서로 한마디라도 해 봤으면 좋았을 텐데…'],
      ['mem', '우리… 이제 어떡하면 좋아요?'],
      ['cap', '…몰랐다고 하고 넘어갈 수는 없겠지.'],
      ['cap', '그래도 이제는 알았으니까… 우리가 할 수 있는 것부터 해 보자. 다 같이.'],
    ],
  };
  const LOST = ['dock', '…자리가 하나 비었네. 이름 좀 알려 줄래? 내가 적어 둘게…'];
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
