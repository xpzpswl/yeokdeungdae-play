// 글 묶음: 사건, 함정, 무너지는 방식, 버릇, 성격, 마을의 밤, 소문. 효과 필드는 run.js의 applyEffects 참고.
(function (root) {
  const D = root.YD.data;
  // role: 그 직업이 있어야 고를 수 있다 / one: 무작위 한 사람({name}) / who: 맡은 사람
  Object.assign(D.EVENTS, {
    salt1: { title: "소금에 절인 월급", prop: "sacks",
      text: "광부들의 품삯 자루가 소금에 묻혀 있다. 맨 위에는 밀린 삯을 독촉하는 쪽지가 있다. 글씨가 제법 사납다.",
      choices: [
        {label: "굳은 자루를 부순다", hint: "65%: 은화 +30 · 35%: 한 사람 체력 −5", chance: 65, fx: {silver: 30}, bad: {one: {hp: -5, stress: 0}}, result: "은화가 우르르 쏟아졌다. 이자는 못 받은 모양이다.", badResult: "소금 덩이가 무너졌다. {name}의 발등이 먼저 받았다."},
        {label: "도적이 자루의 밑동을 딴다", hint: "은화 +19", role: "rogue", fx: {silver: 19}, result: "실밥 하나를 당겼다. 오랜 체불이 해결됐다."},
        {label: "품삯을 남겨 둔다", hint: "아무 일도 없다", fx: {}, result: "빈 갱도에서 누군가 헛기침했다."},
      ] },
    salt2: { title: "흰 수염 우물", prop: "spring",
      text: "우물 가장자리에 소금 수염이 길게 자랐다. 두레박은 혼자 올라왔다 내려간다. 꽤 부지런한 녀석이다.",
      choices: [
        {label: "차를 풀어 씻는다", hint: "검은 차 −1 · 전원 체력 +5", need: "tea", fx: {item: {tea: -1}, hpAll: 5}, result: "물이 잠깐 갈색으로 변했다. 쓰라리던 상처가 잠잠해졌다."},
        {label: "봉합사가 맑은 물만 거른다", hint: "붕대 +1 · 전원 체력 +3", role: "sew", fx: {hpAll: 3, item: {bandage: 1}}, result: "수염을 걷어 내니 깨끗한 물과 마른 천이 나왔다."},
        {label: "두레박에 일을 맡긴다", hint: "아무 일도 없다", fx: {}, result: "두레박은 대꾸할 틈도 없이 바빴다."},
      ] },
    salt3: { title: "잠든 소금소", prop: "wall",
      text: "소금으로 깎은 커다란 소가 길가에 엎드렸다. 콧구멍마다 따뜻한 바람이 나온다. 꼬리는 벌써 세 번 움직였다.",
      choices: [
        {label: "등불을 콧김에 댄다", hint: "등불 +22 · 전원 스트레스 +6", fx: {light: 22, stressAll: 6}, result: "불꽃이 훌쩍 자랐다. 소가 사람처럼 잠꼬대를 했다."},
        {label: "격투가가 등을 두드린다", hint: "등불 +12 · 전원 스트레스 −4", role: "brawler", fx: {light: 12, stressAll: -4}, result: "묵은 숨이 시원하게 빠졌다. 소도 우리도 한결 편해졌다."},
        {label: "까치발로 지나간다", hint: "아무 일도 없다", fx: {}, result: "뒤에서 작은 코 고는 소리가 났다."},
      ] },
    salt4: { title: "바닥을 모르는 광차", prop: "fork",
      text: "광차가 낭떠러지 끝에 걸려 있다. 안에서는 금속이 부딪치는 소리가 난다. 바퀴 하나가 슬슬 결심을 굳히는 중이다.",
      choices: [
        {label: "광차에 올라 뒤진다", hint: "55%: 유물 1개 · 45%: 한 사람 체력 −6 · 한 사람 스트레스 +12", chance: 55, fx: {relic: 1}, bad: {one: {hp: -6, stress: 12}}, result: "낡은 물건 하나를 건졌다. 광차는 그제야 아래로 떠났다.", badResult: "{name}의 발이 차축에 끼었다. 바퀴가 크게 웃었다."},
        {label: "갈고리꾼이 짐만 낚는다", hint: "은화 +12 · 등유 +1", role: "hook", fx: {silver: 12, item: {oil: 1}}, result: "짐 보따리가 허공을 건너왔다. 광차에는 먼지만 남았다."},
        {label: "광차의 결정을 존중한다", hint: "아무 일도 없다", fx: {}, result: "한참 뒤에도 바닥에 닿는 소리는 없었다."},
      ] },
    garden1: { title: "촛불배 나무", prop: "spring",
      text: "유리 가지마다 노란 배가 달렸다. 씨앗 자리에는 작은 불꽃이 흔들린다. 잘 익은 것은 심지가 길다.",
      choices: [
        {label: "배를 따서 짠다", hint: "등유 +2 · 한 사람 체력 −3", fx: {item: {oil: 2}, one: {hp: -3, stress: 0}}, result: "기름이 병을 채웠다. {name}의 손등에는 뜨거운 물집이 잡혔다."},
        {label: "등지기가 잘 익은 불씨를 옮긴다", hint: "등불 +18", role: "lamp", fx: {light: 18}, result: "배 하나가 순순히 빛을 내주었다. 씨앗은 남겨 두었다."},
        {label: "수확을 미룬다", hint: "아무 일도 없다", fx: {}, result: "어린 배 하나가 안도의 숨을 내쉬었다."},
      ] },
    garden2: { title: "웃는 온실지붕", prop: "wall",
      text: "천장 유리창에 웃는 얼굴들이 맺혔다. 마지막 얼굴은 아직 입이 없다. 우리를 보고 연습하는 눈치다.",
      choices: [
        {label: "김 서린 창에 입을 그려 준다", hint: "70%: 전원 스트레스 −15 · 30%: 전원 스트레스 +9", chance: 70, fx: {stressAll: -15}, bad: {stressAll: 9}, result: "조금 비뚤어진 미소가 완성됐다. 다들 따라 웃었다.", badResult: "그려 준 입들이 일제히 우리 목소리로 울었다."},
        {label: "궁수가 금 간 창만 맞힌다", hint: "등불 +10 · 전원 스트레스 −5", role: "archer", fx: {light: 10, stressAll: -5}, result: "탁한 유리 한 장이 떨어졌다. 틈으로 부드러운 빛이 들었다."},
        {label: "눈을 내리깔고 간다", hint: "아무 일도 없다", fx: {}, result: "유리창들이 우리 대신 웃어 주었다."},
      ] },
    garden3: { title: "재봉덩굴", prop: "needle",
      text: "가느다란 덩굴이 찢어진 잎을 꿰매고 있다. 바늘 끝에 실이 여섯 가닥이다. 솜씨는 좋지만 손님을 가리지 않는다.",
      choices: [
        {label: "해진 옷을 맡긴다", hint: "전원 스트레스 +5 · 전원 체력 +5", fx: {hpAll: 5, stressAll: 5}, result: "옷과 상처가 함께 아물었다. 단추가 하나씩 더 달렸다."},
        {label: "봉합사가 실을 나눠 달라고 한다", hint: "붕대 +2", role: "sew", fx: {item: {bandage: 2}}, result: "덩굴이 실을 곱게 감아 건넸다. 동업자를 알아보는 모양이다."},
        {label: "옷깃을 여미고 간다", hint: "아무 일도 없다", fx: {}, result: "덩굴은 다시 잎의 구멍을 세기 시작했다."},
      ] },
    garden4: { title: "겨울을 파는 화분", prop: "sacks",
      text: "작은 화분마다 서로 다른 계절이 들었다. 겨울 화분 위에는 은화가 얼어붙었다. 여름 화분은 벌써 땀을 흘린다.",
      choices: [
        {label: "등불로 겨울을 녹인다", hint: "등불 −12 · 은화 +24", fx: {light: -12, silver: 24}, result: "얼음 밑에서 동전과 작은 장갑 한 짝이 나왔다."},
        {label: "여름의 잎을 우린다", hint: "검은 차 +2 · 전원 스트레스 +5", fx: {item: {tea: 2}, stressAll: 5}, result: "따뜻한 찻잎을 챙겼다. 화분 속 매미가 한꺼번에 울었다."},
        {label: "계절을 제자리에 둔다", hint: "아무 일도 없다", fx: {}, result: "작은 가을이 잎을 딱 한 장 떨어뜨렸다."},
      ] },
    chapel1: { title: "한 사람 몫의 침묵", prop: "booth",
      text: "나무 의자 위에 검은 방석이 놓였다. 앉은 이의 근심을 대신 들어 준다고 적혀 있다. 방석은 벌써 푹 꺼졌다.",
      choices: [
        {label: "한 사람이 앉는다", hint: "등불 −8 · 한 사람 스트레스 −28", fx: {one: {hp: 0, stress: -28}, light: -8}, result: "{name}의 어깨에서 힘이 풀렸다. 방석은 조금 더 납작해졌다."},
        {label: "사제가 방석의 근심도 듣는다", hint: "전원 스트레스 −10", role: "priest", fx: {stressAll: -10}, result: "방석이 긴 한숨을 쉬었다. 우리도 따라 쉬었다."},
        {label: "의자를 비워 둔다", hint: "아무 일도 없다", fx: {}, result: "방석이 천천히 원래 모양을 찾았다."},
      ] },
    chapel2: { title: "소리 잃은 종줄", prop: "fork",
      text: "종은 없고 밧줄만 늘어졌다. 줄 끝을 잡자 저 위에서 누군가 두 번 잡아당겼다. 손님을 맞는 예법일지도 모른다.",
      choices: [
        {label: "세 번 잡아당긴다", hint: "60%: 은화 +32 · 40%: 전원 스트레스 +10", chance: 60, fx: {silver: 32}, bad: {stressAll: 10}, result: "천장에서 헌금 주머니가 내려왔다. 매듭이 제법 단정했다.", badResult: "위에서 셀 수 없이 많은 손이 답했다."},
        {label: "조율공이 줄의 떨림을 살핀다", hint: "은화 +10 · 전원 스트레스 −6", role: "tuner", fx: {silver: 10, stressAll: -6}, result: "알맞은 박자로 줄을 당겼다. 작은 주머니가 조용히 내려왔다."},
        {label: "손을 놓는다", hint: "아무 일도 없다", fx: {}, result: "밧줄은 공손히 위로 사라졌다."},
      ] },
    chapel3: { title: "빈 갑옷의 기도", prop: "altar",
      text: "갑옷 한 벌이 무릎을 꿇었다. 투구 안에는 먼지만 가득하다. 두 손은 낡은 상자를 꼭 감싸고 있다.",
      choices: [
        {label: "손가락을 하나씩 편다", hint: "55%: 유물 1개 · 45%: 한 사람 체력 −5 · 한 사람 스트레스 +15", chance: 55, fx: {relic: 1}, bad: {one: {hp: -5, stress: 15}}, result: "상자 안의 물건이 아직 따뜻했다. 갑옷은 그대로 잠들었다.", badResult: "빈 갑옷이 {name}의 손을 덥석 잡았다. 악수치고는 오래갔다."},
        {label: "나이트가 경례한다", hint: "은화 +12 · 전원 스트레스 −5", role: "knight", fx: {silver: 12, stressAll: -5}, result: "갑옷이 답례로 고개를 숙였다. 손바닥에 작은 포상이 놓였다."},
        {label: "기도를 방해하지 않는다", hint: "아무 일도 없다", fx: {}, result: "철판 사이에서 바람이 기도문을 읽었다."},
      ] },
    chapel4: { title: "모자라는 그림자", prop: "altar",
      text: "촛대는 일곱인데 그림자는 여섯이다. 하나는 제단 아래에 숨어 있다. 들킨 줄도 모르고 발끝을 꼼지락거린다.",
      choices: [
        {label: "등유로 촛대를 채운다", hint: "등유 −1 · 전원 스트레스 −14", need: "oil", fx: {item: {oil: -1}, stressAll: -14}, result: "그림자가 제자리로 돌아갔다. 촛대 일곱이 가지런히 졸았다."},
        {label: "그림자와 숨바꼭질한다", hint: "등불 −9 · 전원 체력 +5", fx: {light: -9, hpAll: 5}, result: "술래가 백까지 세는 동안 다들 잠시 쉬었다. 아흔아홉을 세 번 셌다."},
        {label: "못 본 척한다", hint: "아무 일도 없다", fx: {}, result: "그림자는 숨기에는 발이 너무 컸다."},
      ] },
    ship1: { title: "선장의 둘째 금고", prop: "chest",
      text: "금고 문에 자물쇠가 다섯 개 달렸다. 선장은 첫째 금고를 대체 어디에 숨겼을까.",
      choices: [
        {label: "녹슨 경첩을 걷어찬다", hint: "60%: 은화 +35 · 40%: 한 사람 체력 −6", chance: 60, fx: {silver: 35}, bad: {one: {hp: -6, stress: 0}}, result: "경첩이 항복했다. 동전들이 줄지어 탈출했다.", badResult: "금고는 꿈쩍도 않았다. {name}의 발끝만 크게 항의했다."},
        {label: "도적이 뒤판을 조사한다", hint: "은화 +21", role: "rogue", fx: {silver: 21}, result: "뒤판은 나무였다. 선장은 자물쇠를 몹시 좋아했던 모양이다."},
        {label: "금고를 지켜 준다", hint: "아무 일도 없다", fx: {}, result: "몇 걸음 만에 경비 근무를 마쳤다."},
      ] },
    ship2: { title: "아직 젓는 노", prop: "fork",
      text: "마른 갑판 위에서 노 두 자루가 쉬지 않고 움직인다. 물도 없는데 물결 소리가 난다. 배는 조금도 나아가지 않는다.",
      choices: [
        {label: "노를 붙잡아 세운다", hint: "전원 스트레스 −10 · 전원 체력 −2", fx: {hpAll: -2, stressAll: -10}, result: "팔은 얼얼했다. 오래된 물결 소리가 마침내 그쳤다."},
        {label: "격투가가 노와 힘을 겨룬다", hint: "전원 스트레스 −9 · 맡은 이 체력 −1", role: "brawler", fx: {stressAll: -9, who: {hp: -1, stress: 0}}, result: "노 두 자루가 먼저 지쳤다. 갑판 밑에서 작은 박수가 났다."},
        {label: "항해를 계속하게 둔다", hint: "아무 일도 없다", fx: {}, result: "노들은 먼 바다를 향해 한 뼘도 못 갔다."},
      ] },
    ship3: { title: "돛대 위의 도시락", prop: "sacks",
      text: "부러진 돛대에 도시락 바구니가 걸렸다. 김이 모락모락 난다. 난파한 지는 대략 서른 해쯤 됐다.",
      choices: [
        {label: "돛대를 타고 올라간다", hint: "65%: 전원 체력 +6 · 35%: 한 사람 체력 −6", chance: 65, fx: {hpAll: 6}, bad: {one: {hp: -6, stress: 0}}, result: "따끈한 감자가 들었다. 서른 해 동안 알맞게 익었다.", badResult: "판자가 부러졌다. {name}의 엉덩이가 갑판에 먼저 도착했다."},
        {label: "궁수가 바구니 줄을 끊는다", hint: "검은 차 +1 · 전원 체력 +4", role: "archer", fx: {hpAll: 4, item: {tea: 1}}, result: "바구니가 품에 안겼다. 감자 밑에는 후식도 있었다."},
        {label: "주인이 오길 바란다", hint: "아무 일도 없다", fx: {}, result: "김이 작은 돛처럼 펄럭였다."},
      ] },
    ship4: { title: "열세 번째 침상", prop: "booth",
      text: "선원 명단에는 열두 명뿐이다. 침상은 열세 개다. 남는 자리에는 오늘 날짜가 수놓였다.",
      choices: [
        {label: "한 사람이 눈을 붙인다", hint: "한 사람 체력 +12 · 한 사람 스트레스 +10", fx: {one: {hp: 12, stress: 10}}, result: "{name}의 얼굴에 핏기가 돌았다. 꿈속에서 출항 명령을 들었다고 한다."},
        {label: "문지기가 침상 밑을 확인한다", hint: "붕대 +1 · 전원 스트레스 −6", role: "gate", fx: {item: {bandage: 1}, stressAll: -6}, result: "침상 밑에는 마른 천과 작은 쥐가 있었다. 쥐가 선장인 듯했다."},
        {label: "빈자리를 남긴다", hint: "아무 일도 없다", fx: {}, result: "이불이 혼자 반듯하게 펴졌다."},
      ] },
    any1: { title: "한쪽만 파는 장사꾼", prop: "booth",
      text: "작은 가판대에 왼쪽 장갑과 오른쪽 신발이 놓였다. 천막 너머에서 목소리가 들린다. 한 벌을 바라면 욕심이란다.",
      choices: [
        {label: "붕대를 건네고 물물교환한다", hint: "은화 +8 · 붕대 −1 · 등유 +1", need: "bandage", fx: {item: {bandage: -1, oil: 1}, silver: 8}, result: "장사꾼이 붕대를 반으로 잘랐다. 이제 팔 물건이 두 개다."},
        {label: "검은 차를 건넨다", hint: "검은 차 −1 · 붕대 +2", need: "tea", fx: {item: {tea: -1, bandage: 2}}, result: "찻잔 반쪽에 차가 채워졌다. 어떻게 담겼는지는 묻지 않았다."},
        {label: "인사만 반쯤 한다", hint: "아무 일도 없다", fx: {}, result: "장사꾼도 반쯤 웃었다."},
      ] },
    any2: { title: "등 뒤의 작은 문", prop: "wall",
      text: "지나온 벽에 손바닥만 한 문이 생겼다. 안쪽에서 노크가 세 번 들렸다. 문고리는 이쪽에만 달렸다.",
      choices: [
        {label: "문을 열어 준다", hint: "60%: 유물 1개 · 40%: 전원 스트레스 +12", chance: 60, fx: {relic: 1}, bad: {stressAll: 12}, result: "작은 손이 물건을 내밀었다. 문은 곧 벽이 되었다.", badResult: "문 너머에 우리가 서 있었다. 저쪽이 먼저 비명을 질렀다."},
        {label: "문지기가 문턱을 두드린다", hint: "은화 +14 · 전원 스트레스 −3", role: "gate", fx: {silver: 14, stressAll: -3}, result: "문틈으로 통행세가 나왔다. 받는 쪽이 우리였다."},
        {label: "빈집인 척한다", hint: "아무 일도 없다", fx: {}, result: "노크가 한 번 더 들렸다. 이번에는 아주 작았다."},
      ] },
    any3: { title: "기침하는 등잔", prop: "valve",
      text: "벽에 걸린 등잔이 자꾸 검은 연기를 뱉는다. 기침이 멎을 때마다 미안하다는 소리가 난다.",
      choices: [
        {label: "남은 기름을 쏟아 받는다", hint: "등유 +2 · 전원 스트레스 +6", fx: {item: {oil: 2}, stressAll: 6}, result: "기름병은 찼다. 등잔이 마지막으로 길게 기침했다."},
        {label: "등지기가 심지를 다듬는다", hint: "등불 +12 · 등유 +1", role: "lamp", fx: {light: 12, item: {oil: 1}}, result: "등잔이 숨을 고르고 기름 한 병을 내주었다."},
        {label: "쾌차를 빈다", hint: "아무 일도 없다", fx: {}, result: "작은 불꽃이 고개를 숙였다."},
      ] },
    any4: { title: "주머니 달린 웅덩이", prop: "spring",
      text: "얕은 물웅덩이 바닥에 주머니가 있다. 손을 가까이 대면 조금씩 멀어진다. 놀이를 좋아하는 모양이다.",
      choices: [
        {label: "두 손으로 덮친다", hint: "70%: 은화 +24 · 30%: 등불 −15", chance: 70, fx: {silver: 24}, bad: {light: -15}, result: "물은 달아났고 주머니는 남았다.", badResult: "웅덩이가 높이 튀었다. 등불이 흠뻑 젖었다."},
        {label: "갈고리꾼이 끈을 건다", hint: "은화 +18", role: "hook", fx: {silver: 18}, result: "끈이 팽팽해졌다. 웅덩이는 물거품을 불며 졌음을 인정했다."},
        {label: "물놀이를 사양한다", hint: "아무 일도 없다", fx: {}, result: "주머니가 서운한 듯 한 바퀴 돌았다."},
      ] },
    any5: { title: "반 박자 늦은 발소리", prop: "fork",
      text: "멈추면 한 걸음이 더 들린다. 뛰면 따라 뛴다. 어쩐지 왼발만 있는 것 같다.",
      choices: [
        {label: "발소리에 맞춰 걷는다", hint: "65%: 전원 스트레스 −14 · 35%: 전원 스트레스 +8", chance: 65, fx: {stressAll: -14}, bad: {stressAll: 8}, result: "근사한 행진이 됐다. 마지막 발소리가 만족한 듯 사라졌다.", badResult: "발소리가 둘로 늘었다. 둘 다 박자를 모른다."},
        {label: "조율공이 끝맺는 박자를 친다", hint: "전원 스트레스 −11", role: "tuner", fx: {stressAll: -11}, result: "딱 한 번 울린 쇳소리에 행진이 끝났다. 복도가 조용해졌다."},
        {label: "모르는 발로 여긴다", hint: "아무 일도 없다", fx: {}, result: "발소리는 다음 모퉁이에서 갈라졌다."},
      ] },
    any6: { title: "길 잃은 장례 행렬", prop: "altar",
      text: "조그만 밀랍 인형들이 빈 상자를 메고 돈다. 몇 바퀴째 같은 돌을 넘고 있다. 앞장선 녀석은 지도를 거꾸로 들었다.",
      choices: [
        {label: "등불로 길을 밝혀 준다", hint: "등불 −10 · 전원 스트레스 −13", fx: {light: -10, stressAll: -13}, result: "행렬이 마침내 모퉁이를 돌았다. 맨 뒤 인형이 모자를 벗었다."},
        {label: "사제가 짧은 작별을 고한다", hint: "은화 +6 · 전원 스트레스 −8", role: "priest", fx: {stressAll: -8, silver: 6}, result: "인형들이 상자를 내려놓았다. 작은 사례금이 남았다."},
        {label: "행렬에 길을 양보한다", hint: "아무 일도 없다", fx: {}, result: "같은 인형에게 세 번 길을 내주었다."},
      ] },
    any7: { title: "고개 숙인 돌짐승", prop: "plate",
      text: "돌짐승이 앞발로 작은 상자를 누르고 있다. 목에는 낡은 패가 걸렸다. 착한 짐승이라고 적혀 있다.",
      choices: [
        {label: "상자를 힘껏 당긴다", hint: "60%: 은화 +28 · 40%: 한 사람 체력 −4 · 한 사람 스트레스 +8", chance: 60, fx: {silver: 28}, bad: {one: {hp: -4, stress: 8}}, result: "상자가 미끄러져 나왔다. 돌짐승은 잠든 척했다.", badResult: "돌발이 쿵 내려앉았다. {name}의 장화에 발자국이 하나 더 생겼다."},
        {label: "나이트가 정중히 허락을 구한다", hint: "은화 +9 · 붕대 +1", role: "knight", fx: {item: {bandage: 1}, silver: 9}, result: "앞발이 스르르 들렸다. 정말로 착한 짐승이었다."},
        {label: "착하다고 칭찬한다", hint: "아무 일도 없다", fx: {}, result: "돌꼬리가 바닥을 한 번 쓸었다."},
      ] },
    any8: { title: "잃어버린 아침", prop: "chest",
      text: "반쯤 열린 나무 상자에서 아침 냄새가 난다. 구운 빵과 젖은 지붕 냄새다. 바닥에는 아직 해가 뜨지 않았다.",
      choices: [
        {label: "뚜껑을 활짝 연다", hint: "등불 +20 · 한 사람 스트레스 +12", fx: {light: 20, one: {hp: 0, stress: 12}}, result: "아침빛이 쏟아졌다. {name}은 그 빛 속에서 오래전 집을 보았다."},
        {label: "따뜻한 김을 나눠 마신다", hint: "등불 −8 · 전원 체력 +4", fx: {hpAll: 4, light: -8}, result: "속이 따뜻해졌다. 작은 아침은 다시 잠들었다."},
        {label: "아침을 깨우지 않는다", hint: "아무 일도 없다", fx: {}, result: "상자 안에서 수탉이 아주 작게 울었다."},
      ] },
  });
  // 함정: fx = 걸렸을 때. 선택지는 아래에서 똑같이 붙인다
  const TRAPS = {
    trap1: {title: "인사하는 바닥", prop: "plate", text: "돌판 한 장만 유난히 반듯하다. 옆 틈에는 작은 쇠망치가 숨어 있다.", sprung: "{name}의 발목에 쇠망치가 깍듯이 인사했다.", fx: {one: {hp: -5, stress: 6}}, disarm: "망치 머리를 돌려 놓았다. 이제 벽에 인사할 것이다.", fail: "쇠망치가 기다렸다는 듯 튀어나왔다."},
    trap2: {title: "소금 이빨", prop: "needle", text: "바닥 틈에 하얀 바늘이 줄지어 섰다. 소금 결정치고는 지나치게 가지런하다.", sprung: "하얀 이빨이 {name}의 장화 밑창을 깨물었다.", fx: {one: {hp: -6, stress: 4}}, disarm: "바늘을 눕혀 놓았다. 얌전한 소금밭이 됐다.", fail: "바늘들이 한꺼번에 허리를 폈다."},
    trap3: {title: "재채기 상자", prop: "chest", text: "상자 뚜껑 사이로 검은 가루가 샌다. 안쪽에서 코를 훌쩍이는 소리가 난다.", sprung: "상자가 재채기했다. {name}과 등불이 검댕을 뒤집어썼다.", fx: {one: {hp: -2, stress: 8}, light: -12}, disarm: "먼저 작은 구멍을 냈다. 얌전한 재채기 한 번으로 끝났다.", fail: "참았던 재채기가 폭풍처럼 터졌다."},
    trap4: {title: "되감는 발판", prop: "plate", text: "돌판 아래에서 태엽이 감긴다. 벽에는 발뒤꿈치 모양의 자국이 여럿 있다.", sprung: "{name}의 발밑에서 돌판이 솟았다. 천장이 뜻밖에 가까웠다.", fx: {one: {hp: -7, stress: 5}}, disarm: "태엽을 천천히 풀었다. 긴 한숨 같은 소리가 났다.", fail: "태엽이 마지막 한 바퀴를 버티지 못했다."},
    trap5: {title: "귓속말 바늘", prop: "needle", text: "벽에 꽂힌 바늘 끝마다 작은 입이 달렸다. 무슨 말을 할지 서로 의논하고 있다.", sprung: "바늘이 {name}의 어깨를 스쳤다. 잊고 싶던 말이 또렷하게 들렸다.", fx: {one: {hp: -2, stress: 18}}, disarm: "바늘 끝을 천으로 덮었다. 불평이 웅얼거림으로 바뀌었다.", fail: "작은 입들이 가장 아픈 말을 먼저 골랐다."},
    trap6: {title: "울보 금고", prop: "chest", text: "금고에 동그란 구멍이 둘 뚫렸다. 구멍 아래에는 눈물 자국 같은 녹이 슬었다.", sprung: "금고가 {name} 앞에서 목청껏 울었다. 복도까지 따라 울었다.", fx: {one: {hp: -3, stress: 7}, stressAll: 5}, disarm: "울음통을 빼냈다. 금고가 조용히 입을 다물었다.", fail: "금고가 달래기에는 너무 큰 소리로 울기 시작했다."},
    trap7: {title: "불꽃 발닦개", prop: "plate", text: "낡은 발닦개 밑에 풀무가 숨었다. 먼지가 한쪽으로만 쓸려 있다.", sprung: "{name}이 발을 디디자 찬바람이 터졌다. 등불이 거의 넘어졌다.", fx: {one: {hp: -3, stress: 6}, light: -15}, disarm: "풀무의 입을 바닥 쪽으로 돌렸다. 먼지만 제법 날렸다.", fail: "풀무가 남겨 둔 바람까지 몽땅 쏟았다."},
    trap8: {title: "바느질 문턱", prop: "needle", text: "문턱 양쪽에 쇠바늘이 마주 본다. 사이에는 머리카락보다 가는 실이 걸렸다.", sprung: "{name}의 옷자락이 문턱에 꿰매졌다. 몸까지 함께 당겨졌다.", fx: {one: {hp: -5, stress: 10}}, disarm: "실을 풀고 바늘귀를 막았다. 오늘의 바느질은 끝났다.", fail: "쇠바늘이 눈 깜짝할 사이에 세 땀을 떴다."},
  };
  for (const id in TRAPS) {
    const t = TRAPS[id];
    D.EVENTS[id] = Object.assign({ trap: true, choices: [
      { label: '빈틈없이 해체한다', role: 'rogue', hint: '반드시 성공 · 은화 +12', fx: { silver: 12 }, result: t.disarm, disarm: true },
      { label: '조심조심 해체한다', hint: '60%: 은화 +8 · 40%: 함정에 걸린다', chance: 60, fx: { silver: 8 }, bad: t.fx, result: t.disarm, badResult: t.fail, disarm: true },
      { label: '등불을 바짝 대고 돌아간다', hint: '등불 −8', fx: { light: -8 }, result: '한 걸음씩, 빛이 닿는 곳만 밟았다.' },
    ] }, t);
  }
  Object.assign(D.CRACKS, {
    cling: {name: "매달림", desc: "회피 −6. 가끔 아끼는 동료 옆으로 비집고 들어가 그를 불안하게 한다.", act: "cling", lines: ["거기 있어. 내 손이 닿는 데만 있어.", "한 걸음만 떨어져도 네가 없어질 것 같아.", "내가 네 그림자를 밟고 갈게. 그러면 안 놓쳐."], mod: {dodge: -6}},
    weep: {name: "눈물보", desc: "명중 −6. 가끔 차례를 버리고 울어 모두를 불안하게 한다.", act: "weep", lines: ["잠깐만. 눈앞이 자꾸 물에 잠겨.", "울음을 다 쏟았는데 또 남았어.", "집에 가면 혼날 텐데. 집이 어디였지?"], mod: {acc: -6}},
    greed: {name: "주머니병", desc: "속도 −2. 가끔 공용 은화를 몰래 챙긴다.", act: "greed", lines: ["이건 내 몫이야. 아직 안 셌잖아.", "동전은 밤에도 도망가지 않아.", "조금만 더 있으면 무서운 것도 살 수 있어."], mod: {speed: -2}},
    doubt: {name: "의심병", desc: "회피 +4, 방어 −8%. 가끔 동료의 치료와 도움을 거절한다.", act: "doubt", lines: ["그 손에 뭘 감췄어?", "약 냄새가 달라. 어제랑 달라.", "네가 내 이름을 아는 게 더 수상해."], mod: {dodge: 4, prot: -0.08}},
    cold: {name: "겨울잠", desc: "속도 −3. 가끔 아무 반응 없이 차례를 흘려보낸다.", act: "cold", lines: ["봄이 오면 깨워.", "소리가 아주 멀어졌어.", "눈은 뜨고 있어. 그다음은 모르겠어."], mod: {speed: -3}},
    ritual: {name: "불끄는 버릇", desc: "받는 스트레스 +15%. 가끔 불길한 기운을 쫓겠다며 등불을 줄인다.", act: "ritual", lines: ["불꽃이 넷이면 안 돼. 하나를 줄여야 해.", "조금만 어두우면 저것도 우릴 못 셀 거야.", "불씨가 고개를 숙여야 길이 열려."], mod: {stressTaken: 0.15}},
  });
  Object.assign(D.VIRTUES, {
    dawn: {name: "새벽걸음", desc: "속도 +4, 회피 +8", line: "아침이 길을 잃었나 봐. 우리가 마중 가자.", mod: {speed: 4, dodge: 8}},
    anchor: {name: "깊은 뿌리", desc: "방어 +12%, 받는 스트레스 −25%", line: "발밑에 아직 땅이 있어. 이만하면 든든하지.", mod: {prot: 0.12, stressTaken: -0.25}},
    spark: {name: "웃는 불씨", desc: "피해 +15%, 치명타 +6", line: "무서워서 딸꾹질이 났어. 그래도 손은 안 떨리네.", mod: {dmg: 0.15, crit: 6}},
  });
  Object.assign(D.TRAITS, {
    catstep: {name: "고양이 발", desc: "회피 +6, 방어 −4%", mod: {dodge: 6, prot: -0.04}},
    heavycoat: {name: "겹겹이 껴입기", desc: "방어 +7%, 속도 −1", mod: {prot: 0.07, speed: -1}},
    keenear: {name: "밝은 귀", desc: "명중 +7, 받는 스트레스 +10%", mod: {acc: 7, stressTaken: 0.1}},
    longstride: {name: "성큼걸음", desc: "속도 +2, 회피 −4", mod: {speed: 2, dodge: -4}},
    steadyarm: {name: "묵직한 팔", desc: "피해 +9%, 속도 −1", mod: {dmg: 0.09, speed: -1}},
    softheart: {name: "여린 마음", desc: "치명타 +4, 받는 스트레스 +12%", mod: {crit: 4, stressTaken: 0.12}},
    humming: {name: "콧노래", desc: "받는 스트레스 −12%, 명중 −4", mod: {stressTaken: -0.12, acc: -4}},
    careful: {name: "두 번 겨누기", desc: "명중 +8, 속도 −1", mod: {acc: 8, speed: -1}},
    thinsole: {name: "얇은 신발", desc: "회피 +7, 받는 스트레스 +10%", mod: {dodge: 7, stressTaken: 0.1}},
    showoff: {name: "큰 동작", desc: "피해 +8%, 회피 −5", mod: {dmg: 0.08, dodge: -5}},
  });
  // 성격: hire 부두에서, crit 치명타를 냈을 때, hurt 크게 다쳤을 때, camp 쉴 때
  D.TEMPERS = {
    lively: {name: "활달한", desc: "어두운 길에도 먼저 뛰어든다. 웃음소리가 발소리보다 크다.", hire: "좋아! 저 구멍이 오늘 갈 곳이지?", crit: ["하나 더 할까?", "방금 봤어? 나도 살짝 놀랐어!"], hurt: ["아야! 인사가 제법 세네!", "잠깐만 웃고 아파할게!"], camp: ["누가 제일 심하게 코를 고나 내기할까?", "불이 작아도 모닥불은 모닥불이지!"]},
    blunt: {name: "무뚝뚝한", desc: "말을 아껴 쓴다. 남은 말은 대개 한숨이 된다.", hire: "간다. 짐 줘.", crit: ["맞았다.", "다음."], hurt: ["깊군.", "아직 선다."], camp: ["불 봐 두지.", "자. 내 몫도 먹어."]},
    timid: {name: "겁 많은", desc: "그림자보다 먼저 놀란다. 덕분에 작은 소리도 놓치지 않는다.", hire: "혹시 돌아오는 배도 있는 거죠?", crit: ["어? 맞았어요?", "눈을 감았는데도 됐어요!"], hurt: ["이 정도면 많이 다친 건가요?", "저 아직 여기 있죠?"], camp: ["다들 잠든 척만 하면 안 돼요?", "저 소리도 장작 타는 소리겠죠?"]},
    proud: {name: "거만한", desc: "자기 그림자에도 윗자리를 양보하지 않는다.", hire: "안목은 있군. 내 자리는 비워 뒀겠지?", crit: ["잘 봐 둬. 두 번은 안 보여 준다.", "겨우 이 정도였나?"], hurt: ["옷값은 받아 내겠다.", "운이 좋은 녀석이군."], camp: ["내가 쉬어야 너희도 안심하겠지.", "칭찬은 내일 마저 듣도록 하지."]},
    gentle: {name: "다정한", desc: "제 식기보다 남의 빈 그릇을 먼저 본다.", hire: "길이 길다면서요. 따뜻한 것도 챙겼어요.", crit: ["이제 조금은 편해질 거예요.", "다들 괜찮아요?"], hurt: ["놀라지 마요. 아직 걸을 수 있어요.", "내 차례였나 봐요. 괜찮아요."], camp: ["손이 차네요. 이쪽으로 오세요.", "오늘은 제가 이불 끝을 잡을게요."]},
    gloomy: {name: "음울한", desc: "비 오는 날을 좋아한다. 맑은 날에는 비를 기다린다.", hire: "바닥까지 내려가면 더 내려갈 일은 없겠지.", crit: ["끝은 늘 갑작스럽군.", "오늘은 운이 남았나 봐."], hurt: ["역시 좋은 일은 짧아.", "아픔만은 성실하네."], camp: ["불이 꺼지기 전 모습이 제일 밝아.", "내일은 오늘보다 짧았으면 좋겠다."]},
    chatty: {name: "수다스러운", desc: "숨을 쉬는 동안에도 다음 이야기를 고른다.", hire: "잘 만났어! 오는 길에 무슨 일이 있었는지 알아?", crit: ["옛날에 우리 이모도 이렇게 했는데!", "이건 술집에서 꼭 이야기해야겠어!"], hurt: ["아야! 어디까지 말했더라?", "잠깐만. 아프다는 말부터 좀 할게."], camp: ["짧은 얘기 하나만 할게. 처음은 십 년 전이야.", "다들 자는구나. 그럼 불한테 얘기하지 뭐."]},
    shrewd: {name: "계산적인", desc: "한숨에도 값을 매긴다. 가끔은 제법 후하게 친다.", hire: "품삯부터 정하지. 장화 밑창도 공짜는 아니거든.", crit: ["한 번에 끝났군. 이득이야.", "수고가 절반으로 줄었어."], hurt: ["치료비가 또 늘었군.", "이건 계산에 없었는데."], camp: ["지금 자 두면 내일 실수가 줄어.", "빵 부스러기도 모아. 모으면 한 입이야."]},
    odd: {name: "엉뚱한", desc: "아무도 묻지 않은 일에 해답을 가지고 있다.", hire: "저기요. 천족도 오래 날면 멀미를 했을까요?", crit: ["방금 탁 소리가 아주 예뻤어.", "왼쪽 양말이 맞을 거랬어!"], hurt: ["별이 보이네. 여기 지하인데.", "아픈 데도 모양이 있다면 이건 세모야."], camp: ["불꽃에도 잘 자라고 해 줬어?", "돌베개는 꿈을 오래 기억한대."]},
    devoted: {name: "헌신적인", desc: "마지막 사람이 문을 넘을 때까지 떠나지 않는다.", hire: "함께 내려간 사람은 함께 올려보내겠습니다.", crit: ["길이 열렸습니다. 먼저 가세요.", "이제 한숨 돌리셔도 됩니다."], hurt: ["다른 분들은 무사합니까?", "제 자리는 아직 비우지 않겠습니다."], camp: ["첫 불침번은 제가 맡겠습니다.", "돌아가면 모두의 잔을 채워 드리죠."]},
  };
  D.NIGHTS = {
    night1: { title: "지붕 위의 청어",
      text: "밤새 청어가 내렸다. 아침이 되자 지붕마다 은빛 비늘이 반짝였다. 고양이들이 회의를 소집했다.",
      choices: [
        {label: "청어를 팔아치운다", hint: "은화 +20 · 전원 스트레스 +4", fx: {silver: 20, stressAll: 4}, result: "돈은 벌었다. 고양이들이 우리 이름을 기억했다."},
        {label: "마을 잔치를 연다", hint: "전원 스트레스 −9", fx: {stressAll: -9}, result: "불판이 식을 무렵에는 고양이도 우리 편이었다."},
        {label: "지붕을 그대로 둔다", hint: "아무 일도 없다", fx: {}, result: "고양이 회의는 만장일치로 끝났다."},
      ] },
    night2: { title: "빈 배의 손님",
      text: "새벽 부두에 노 없는 배가 닿았다. 떠돌이가 뱃삯 대신 이상한 노래를 부르고 있다.",
      choices: [
        {label: "따뜻한 차를 대접한다", hint: "검은 차 −1 · 떠돌이가 더 온다", need: "tea", fx: {item: {tea: -1}, hire: 1}, result: "노래가 멎었다. 떠돌이는 일자리를 물었다."},
        {label: "노래를 끝까지 듣는다", hint: "전원 스트레스 −5", fx: {stressAll: -5}, result: "마지막 소절은 꽤 좋았다. 앞의 마흔 소절이 문제였다."},
        {label: "부두를 지나친다", hint: "아무 일도 없다", fx: {}, result: "배는 밀물에 조용히 돌아갔다."},
      ] },
    night3: { title: "여관의 빈 베개",
      text: "여관 주인이 베개 하나를 품에 안고 왔다. 밤새 누군가의 악몽을 먹어 무거워졌단다.",
      choices: [
        {label: "햇볕에 베개를 말린다", hint: "한 사람 스트레스 −22", fx: {one: {hp: 0, stress: -22}}, result: "{name}의 꿈이 검은 먼지가 되어 날아갔다."},
        {label: "베개 속을 팔아 본다", hint: "은화 +18 · 전원 스트레스 +5", fx: {silver: 18, stressAll: 5}, result: "수집가가 기꺼이 샀다. 무슨 꿈을 꾸는 사람일까."},
        {label: "베개를 돌려준다", hint: "아무 일도 없다", fx: {}, result: "여관 주인이 두 팔에 힘을 주었다."},
      ] },
    night4: { title: "솥뚜껑 야시장",
      text: "골목마다 뒤집은 솥뚜껑이 놓였다. 오늘 밤 가게들은 전부 무릎보다 낮다.",
      choices: [
        {label: "검은 차와 등유를 바꾼다", hint: "검은 차 −1 · 등유 +2", need: "tea", fx: {item: {tea: -1, oil: 2}}, result: "기름 장수가 찻잎 냄새를 맡고 활짝 웃었다."},
        {label: "남은 붕대를 판다", hint: "은화 +19 · 붕대 −1", need: "bandage", fx: {item: {bandage: -1}, silver: 19}, result: "솥뚜껑 밑에서 동전이 나왔다. 꽤 깊은 가게였다."},
        {label: "구경만 한다", hint: "아무 일도 없다", fx: {}, result: "허리를 펴니 시장이 벌써 끝났다."},
      ] },
    night5: { title: "굴뚝 청소부의 부탁",
      text: "굴뚝마다 검은 깃털이 가득 찼다. 청소부는 새 한 마리만큼도 굴뚝에 들어가고 싶지 않다.",
      choices: [
        {label: "한 사람이 지붕에 오른다", hint: "은화 +25 · 한 사람 체력 −3 · 한 사람 스트레스 +5", fx: {silver: 25, one: {hp: -3, stress: 5}}, result: "{name}이 검댕투성이로 내려왔다. 품삯만큼은 깨끗했다."},
        {label: "등유를 빌려 연기를 피운다", hint: "은화 +16 · 등유 −1 · 전원 스트레스 −4", need: "oil", fx: {item: {oil: -1}, silver: 16, stressAll: -4}, result: "깃털이 하늘로 솟았다. 잠깐 검은 눈이 내렸다."},
        {label: "다른 일손을 권한다", hint: "아무 일도 없다", fx: {}, result: "청소부는 굴뚝과 오래 눈싸움을 했다."},
      ] },
    night6: { title: "광장의 잠꼬대 대회",
      text: "마을 사람들이 잠꼬대를 받아 적어 광장에 걸었다. 올해도 생선 장수의 기록이 유력하다.",
      choices: [
        {label: "동료의 잠꼬대를 출품한다", hint: "은화 +15 · 한 사람 스트레스 +9", fx: {silver: 15, one: {hp: 0, stress: 9}}, result: "{name}이 장려상을 받았다. 수상 소감은 깨어 있을 때가 더 짧았다."},
        {label: "웃긴 대목을 함께 읽는다", hint: "전원 스트레스 −7", fx: {stressAll: -7}, result: "생선 장수는 꿈속에서도 외상을 받지 않았다."},
        {label: "잠자는 사람들을 내버려 둔다", hint: "아무 일도 없다", fx: {}, result: "멀리서 누군가 꿈속의 생선값을 깎았다."},
      ] },
    night7: { title: "소금목 바느질 모임",
      text: "늙은 재봉사들이 부두에 모였다. 해진 돛을 고치다 남은 천으로 무엇을 할지 다투는 중이다.",
      choices: [
        {label: "붕대 감는 일을 돕는다", hint: "붕대 +2 · 한 사람 스트레스 +6", fx: {item: {bandage: 2}, one: {hp: 0, stress: 6}}, result: "{name}이 매듭을 열세 번 다시 묶었다. 합격은 간신히 받았다."},
        {label: "따뜻한 차를 나눈다", hint: "검은 차 −1 · 붕대 +1 · 전원 스트레스 −8", need: "tea", fx: {item: {tea: -1, bandage: 1}, stressAll: -8}, result: "차를 마시는 동안 오래된 항구 이야기를 들었다."},
        {label: "가위 소리를 뒤로한다", hint: "아무 일도 없다", fx: {}, result: "재봉사들은 결국 돛보다 큰 손수건을 만들었다."},
      ] },
    night8: { title: "검은 개의 배달",
      text: "젖은 개가 작은 꾸러미를 물고 왔다. 받는 사람 칸에는 발자국이 찍혔다.",
      choices: [
        {label: "꾸러미를 풀어 본다", hint: "등유 +1 · 검은 차 +1", fx: {item: {oil: 1, tea: 1}}, result: "병 두 개가 무사히 도착했다. 배달부가 꼬리로 서명을 받았다."},
        {label: "배달부를 따라간다", hint: "떠돌이가 더 온다 · 한 사람 스트레스 +6", fx: {hire: 1, one: {hp: 0, stress: 6}}, result: "{name}이 부두를 세 바퀴 돌았다. 끝에는 개의 주인이 기다렸다."},
        {label: "잘못 왔다고 알려 준다", hint: "아무 일도 없다", fx: {}, result: "개가 주소를 다시 읽는 시늉을 했다."},
      ] },
    night9: { title: "보름달의 대청소",
      text: "달빛에만 보이는 먼지가 마을을 덮었다. 주민들이 빗자루를 들고 밤을 쫓아다닌다.",
      choices: [
        {label: "골목을 함께 쓴다", hint: "은화 +12 · 전원 스트레스 −4", fx: {silver: 12, stressAll: -4}, result: "먼지 속에서 동전을 찾았다. 골목도 마음도 조금 넓어졌다."},
        {label: "등불을 밝혀 청소를 돕는다", hint: "등유 −1 · 전원 스트레스 −12", need: "oil", fx: {item: {oil: -1}, stressAll: -12}, result: "마지막 먼지가 도망쳤다. 골목 끝까지 웃음이 번졌다."},
        {label: "아침까지 기다린다", hint: "아무 일도 없다", fx: {}, result: "해가 뜨니 먼지가 보이지 않았다. 청소가 끝난 셈이다."},
      ] },
    night10: { title: "부두의 빈 장화",
      text: "장화 한 켤레가 혼자 배에서 내렸다. 일거리를 찾는다는 쪽지가 발목에 묶였다.",
      choices: [
        {label: "장화에 일을 알려 준다", hint: "떠돌이가 더 온다", fx: {hire: 1}, result: "장화가 주인을 데려왔다. 주인 쪽이 조금 더 수줍었다."},
        {label: "마을 심부름을 맡긴다", hint: "은화 +14", fx: {silver: 14}, result: "장화가 잔돈까지 정확히 가져왔다. 한 짝은 조금 늦었다."},
        {label: "길을 비켜 준다", hint: "아무 일도 없다", fx: {}, result: "장화는 곧장 술집으로 향했다."},
      ] },
    night11: { title: "수상한 건강 검진",
      text: "떠돌이 의원이 커다란 숟가락으로 맥을 짚는다. 진료비 대신 재미있는 소문을 받는단다.",
      choices: [
        {label: "한 사람이 진찰을 받는다", hint: "한 사람 체력 +9 · 한 사람 스트레스 +5", fx: {one: {hp: 9, stress: 5}}, result: "{name}의 안색이 좋아졌다. 숟가락이 처방전을 읽었다."},
        {label: "검은 차로 처방을 바꾼다", hint: "검은 차 −1 · 붕대 +2", need: "tea", fx: {item: {tea: -1, bandage: 2}}, result: "의원이 차를 마셨다. 숟가락은 붕대를 내주었다."},
        {label: "건강하다고 우긴다", hint: "아무 일도 없다", fx: {}, result: "숟가락이 의심스럽게 반짝였다."},
      ] },
    night12: { title: "봉인석의 생일",
      text: "봉인석의 그림자가 오늘따라 마을 끝까지 뻗었다. 아이들은 생일상을 차렸다. 초는 거꾸로 꽂았다.",
      choices: [
        {label: "생일 노래를 함께 부른다", hint: "전원 스트레스 −8", fx: {stressAll: -8}, result: "그림자가 잠깐 둥글어졌다. 웃는 모양이라고 아이들이 말했다."},
        {label: "등유를 생일 선물로 준다", hint: "은화 +13 · 등유 −1 · 전원 스트레스 −7", need: "oil", fx: {item: {oil: -1}, stressAll: -7, silver: 13}, result: "그림자가 답례로 오래전 잃어버린 동전을 밀어냈다."},
        {label: "멀리서 축하한다", hint: "아무 일도 없다", fx: {}, result: "아이들은 초가 몇 개인지를 두고 밤새 셌다."},
      ] },
  };
  D.GOSSIP = [
    "껍데기가 아무리 두꺼워도 부식은 속까지 먹는다더군. 방어가 소용없대.",
    "심지 나방을 맨 앞으로 끌어 봐. 1열에서는 재 날갯짓을 못 한다네.",
    "갈고리꾼에게 일을 맡길 거면 먼저 표식을 새겨 둬. 상처 찢기의 손맛이 달라진다더군.",
    "등불이 26보다 어두울 때 싸움을 끝내면 보상을 하나 더 고른대. 살아 돌아온 사람이 그러더군.",
    "종치기가 종을 들어 올리거든 기절시켜. 다음 소리는 들을 필요가 없다네.",
    "도적에게 맡긴 함정은 틀림없이 풀린다더군. 저 양반들 손재주는 자물쇠만 아는 게 아니야.",
    "밝은 등불은 앞길도 잘 보여 준다네. 이웃 방과 통로를 미리 살피기 좋지.",
    "한 번 지나간 통로에서는 등불이 절반만 닳는대. 심지도 낯을 가리나 봐.",
    "사경에 빠졌다고 벌써 작별하지 마. 체력을 조금이라도 돌려주면 일어나. 다만 두 번, 세 번은 점점 못 버텨.",
    "출혈과 부식은 여러 번 겹쳐 걸린다네. 작은 상처라고 얕보면 안 돼.",
    "치명타로 쓰러진 적은 시체를 남기지 않는대. 뒤에 숨은 녀석이 제일 싫어하지.",
    "소금 사냥개는 약한 동료를 노린다더군. 앞쪽 세 자리에 다친 이를 둘 때는 조심해.",
    "마을에 남은 동료는 밤새 체력을 다 채우고 스트레스도 30이나 덜어 낸대. 나도 남을까?",
    "모험에서 건진 유물은 돌아오면 은화로 바뀐다네. 아껴서 다음 탐험에 가져갈 생각은 말게."
  ];

  // 탐험지마다 만날 수 있는 사건과 함정
  const own = (p) => Object.keys(D.EVENTS).filter((k) => k.startsWith(p) && /\d$/.test(k)), any = own('any');
  for (const id in D.EXPEDITIONS) {
    const pool = D.EXPEDITIONS[id].pools;
    pool.event = pool.event.concat(own(id), any);
    pool.trap = Object.keys(TRAPS);
  }
})(typeof window !== 'undefined' ? window : globalThis);
