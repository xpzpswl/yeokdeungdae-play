// 전쟁의 조각: 칠천 년 전쟁을 일곱 장으로 나눈 이야기. 네임드 장비를 발견하면 도감에서 읽는다. (화면은 dex-ui.js)
// 앞면은 그 시대의 장비를 하나라도 발견하면, 뒷면은 모두 발견하고 큰 이야기 part부를 마치면 열린다. 능력치 보상은 없다. DOM을 모릅니다.
(function (root) {
  const YD = root.YD, CH = YD.chapter;
  const ERA = [
    { name: '문을 두드린 시대', years: '1~1000년', part: 3, need: ['l_guard', 'n_empty'],
      front: '천족은 땅에 성문을 세웠고, 악마족은 그 문을 두드렸다. 바르곤이 사흘 밤낮을 두드렸지만 아르키엘의 빗장은 끝내 부러지지 않았다.',
      back: '문을 두드리며 처음 한 말은 "열어라"가 아니라 "같이 살자"였다. 문이 너무 두꺼워서 안에서는 들리지 않았다.' },
    { name: '땅이 상한 시대', years: '1001~2000년', part: 1, need: ['l_blade', 'n_bark', 'n_fang'],
      front: '붉은 여울이 넘치고 소금 호수가 말랐다. 나중에는 짐승들까지 싸움에 끌려 나왔다.',
      back: '양쪽 모두 이 땅을 위해 싸운다고 했다. 정작 땅이 죽어 간다고 적어 둔 사람은 사냥개지기 하나뿐이었다.' },
    { name: '하늘이 내려앉은 시대', years: '2001~3000년', part: 2, need: ['n_night', 'n_wind', 'n_crack'],
      front: '장군들은 자다가 죽었고 망루는 나팔 소리에 무너졌다. 그 뒤로 양쪽 모두 잠을 자지 않았다.',
      back: '첫 싸움을 기억하던 이들이 이 무렵 사라지거나 기억을 잃었다. 카벨이 네 번째 막사에서 훔친 것은 목숨이 아니라 유언의 사본이었다. 그는 다 읽고도 믿지 않았다.' },
    { name: '멈출 뻔한 시대', years: '3001~4000년', part: 2, need: ['l_bow', 'n_third', 'n_home'],
      front: '3333년, 두 장군이 동전을 던졌다. 앞도 뒤도 아닌 면이 나왔고, 그날은 아무도 죽지 않았다.',
      back: '두 장군은 유언의 반쪽을 서로 가져오기로 했다. 그런데 약속한 날 짙은 안개가 끼었다. 둘은 서로 다른 언덕에서 밤새 기다렸고, 상대가 오지 않은 줄로만 알았다.' },
    { name: '성의 시대', years: '4001~5000년', part: 1, need: ['n_stain', 'n_shut', 'n_oath'],
      front: '땅을 빼앗던 싸움이 성에서 버티는 싸움으로 바뀌었다. 요새마다 피난민이 갇혔다.',
      back: '군가의 마지막 줄도 이때 바뀌었다. "이 땅을 위하여" 대신 "옆 사람을 위하여"라고 불렀다.' },
    { name: '꿰맨 시대', years: '5001~6000년', part: 1, need: ['n_twice', 'l_heal'],
      front: '의무병들이 적과 아군을 가리지 않고 꿰매기 시작했다. 양쪽 지휘부는 이들을 벌했다.',
      back: '무라와 일리아는 만난 적이 없다. 하지만 같은 병사를 한 번씩 살린 적이 있다. 그 병사는 두 사람이 꿰맨 실을 끝까지 풀지 않았다.' },
    { name: '잊은 시대', years: '6001~7000년', part: 1, need: ['n_warm', 'n_soot', 'n_moth', 'l_arcane'],
      front: '두 군대의 병사들이 향로 하나에 둘러앉았다. 기록관은 마지막 장에 까닭을 적지 못했다. 두 수장은 무기를 꽂았다.',
      back: '두 수장은 병사들에게 묻지 않았다. 물어보면 아무도 잠들지 않으리라는 걸 알고 있었다. 그것이 두 사람의 마지막 잘못이었다.' },
  ];
  const BLUR = '글자가 번져서 아직 읽을 수 없다.';
  // 큰 이야기를 어디까지 마쳤나. 3부는 아직 없다
  const PART = { 1: (c) => CH.order.every((k) => CH.seen(c, k)), 2: (c) => !!CH.seen(c, 'n_deep'), 3: () => false };
  const found = (c, i) => ERA[i].need.filter((id) => (c.dex || {})[id]);
  // { n 찾은 수, of 모두, front, back: ''(장비가 모자람) | 'blur'(때가 아님) | 'open' }
  function state(c, i) { const n = found(c, i).length, of = ERA[i].need.length; return { n, of, front: n > 0, back: n < of ? '' : PART[ERA[i].part](c) ? 'open' : 'blur' }; }
  const opened = (c) => ERA.filter((e, i) => state(c, i).front).length;
  YD.war = { ERA, BLUR, PART, found, state, opened };
})(typeof window === 'undefined' ? globalThis : window);
