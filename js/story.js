// 글 묶음: 사건, 함정, 무너지는 방식, 버릇, 성격, 마을의 밤, 소문. 효과 필드는 run.js의 applyEffects 참고.
(function (root) {
  const D = root.YD.data;
  // role: 그 직업이 있어야 고를 수 있다 / one: 무작위 한 사람({name}) / who: 맡은 사람
  Object.assign(D.EVENTS, {
    salt1: { title: "소금에 절인 월급", prop: "sacks",
      text: "광부들 품삯 자루가 소금에 파묻혀 있다. 맨 위에 밀린 삯을 달라는 쪽지가 놓였는데, 글씨가 제법 사납다.",
      choices: [
        {label: "굳은 자루를 깨뜨린다", hint: "65%: 은화 +30 · 35%: 한 사람 체력 −5", chance: 65, fx: {silver: 30}, bad: {one: {hp: -5, stress: 0}}, result: "은화가 우르르 쏟아졌다. 밀린 이자까지는 안 들었나 보다.", badResult: "소금 덩이가 무너지면서 하필 {name}의 발등에 떨어졌다."},
        {label: "도적이 자루 밑을 뜯는다", hint: "은화 +19", role: "rogue", fx: {silver: 19}, result: "실밥 하나를 당겼다. 오래 밀린 품삯이 후드득 쏟아졌다."},
        {label: "품삯을 그대로 둔다", hint: "아무 일도 없다", fx: {}, result: "아무도 없는 갱도에서 누가 헛기침을 했다."},
      ] },
    salt2: { title: "흰 수염 우물", prop: "spring",
      text: "우물가에 소금이 수염처럼 길게 자랐다. 두레박은 혼자서 오르락내리락한다. 꽤 부지런한 녀석이다.",
      choices: [
        {label: "차를 풀어 씻는다", hint: "검은 차 −1 · 전원 체력 +5", need: "tea", fx: {item: {tea: -1}, hpAll: 5}, result: "물이 잠깐 갈색으로 변하더니, 쓰라리던 상처가 가라앉았다."},
        {label: "봉합사가 맑은 물만 받는다", hint: "붕대 +1 · 전원 체력 +3", role: "sew", fx: {hpAll: 3, item: {bandage: 1}}, result: "수염을 걷어 내니 깨끗한 물이 나왔다. 마른 천도 한 장 있었다."},
        {label: "두레박이 하게 둔다", hint: "아무 일도 없다", fx: {}, result: "두레박은 바빠서 대꾸할 틈도 없어 보였다."},
      ] },
    salt3: { title: "잠든 소금소", prop: "wall",
      text: "소금으로 깎은 커다란 소가 길가에 엎드려 있다. 콧구멍에서 따뜻한 바람이 나오고, 꼬리는 벌써 세 번이나 움직였다.",
      choices: [
        {label: "등불을 콧김에 댄다", hint: "등불 +22 · 전원 스트레스 +6", fx: {light: 22, stressAll: 6}, result: "불꽃이 확 커졌다. 그런데 소가 사람 목소리로 잠꼬대를 했다."},
        {label: "격투가가 등을 두드려 준다", hint: "등불 +12 · 전원 스트레스 −4", role: "brawler", fx: {light: 12, stressAll: -4}, result: "소가 묵은 숨을 시원하게 내뱉었다. 소도 우리도 한결 편해졌다."},
        {label: "까치발로 지나간다", hint: "아무 일도 없다", fx: {}, result: "뒤에서 조그맣게 코 고는 소리가 났다."},
      ] },
    salt4: { title: "낭떠러지 끝의 광차", prop: "fork",
      text: "광차가 낭떠러지 끝에 걸려 있다. 안에서 쇠붙이 부딪치는 소리가 난다. 바퀴 하나는 슬슬 떨어질 마음을 먹은 모양이다.",
      choices: [
        {label: "광차에 올라 뒤진다", hint: "55%: 유물 1개 · 45%: 한 사람 체력 −6 · 한 사람 스트레스 +12", chance: 55, fx: {relic: 1}, bad: {one: {hp: -6, stress: 12}}, result: "낡은 물건 하나를 건졌다. 내리자마자 광차가 아래로 떨어졌다.", badResult: "{name}의 발이 바퀴 축에 끼었다. 바퀴가 껄껄 웃듯이 삐걱거렸다."},
        {label: "갈고리꾼이 짐만 낚아챈다", hint: "은화 +12 · 등유 +1", role: "hook", fx: {silver: 12, item: {oil: 1}}, result: "짐 보따리가 허공을 가르며 날아왔다. 광차에는 먼지만 남았다."},
        {label: "광차 마음대로 하게 둔다", hint: "아무 일도 없다", fx: {}, result: "한참을 기다려도 바닥에 닿는 소리가 나지 않았다."},
      ] },
    garden1: { title: "촛불배 나무", prop: "spring",
      text: "유리 가지마다 노란 배가 열렸다. 씨가 있을 자리에는 작은 불꽃이 흔들린다. 잘 익은 배일수록 심지가 길다.",
      choices: [
        {label: "배에서 기름을 짠다", hint: "등유 +2 · 한 사람 체력 −3", fx: {item: {oil: 2}, one: {hp: -3, stress: 0}}, result: "병에 기름이 가득 찼다. 대신 {name}의 손등에 물집이 잡혔다."},
        {label: "등지기가 잘 익은 불씨를 옮겨 온다", hint: "등불 +18", role: "lamp", fx: {light: 18}, result: "배 하나가 순순히 불씨를 내주었다. 씨앗은 그대로 남겨 두었다."},
        {label: "더 익게 둔다", hint: "아무 일도 없다", fx: {}, result: "덜 익은 배 하나가 휴, 하고 한숨을 돌렸다."},
      ] },
    garden2: { title: "웃는 온실지붕", prop: "wall",
      text: "천장 유리마다 웃는 얼굴이 맺혀 있다. 마지막 얼굴만 아직 입이 없는데, 우리를 보며 웃는 연습을 하는 눈치다.",
      choices: [
        {label: "김 서린 창에 입을 그려 준다", hint: "70%: 전원 스트레스 −15 · 30%: 전원 스트레스 +9", chance: 70, fx: {stressAll: -15}, bad: {stressAll: 9}, result: "조금 삐뚤어졌지만 웃는 입이 됐다. 다들 따라 웃었다.", badResult: "그려 준 입들이 한꺼번에 우리 목소리로 울기 시작했다."},
        {label: "궁수가 금 간 창만 맞힌다", hint: "등불 +10 · 전원 스트레스 −5", role: "archer", fx: {light: 10, stressAll: -5}, result: "뿌연 유리 한 장이 떨어지고, 그 틈으로 부드러운 빛이 들어왔다."},
        {label: "눈을 내리깔고 지나간다", hint: "아무 일도 없다", fx: {}, result: "우리 대신 유리창들이 웃어 주었다."},
      ] },
    garden3: { title: "재봉덩굴", prop: "needle",
      text: "가느다란 덩굴이 찢어진 잎을 꿰매고 있다. 바늘 끝에 실이 여섯 가닥이나 걸렸다. 솜씨는 좋은데, 아무나 다 꿰매려 드는 게 탈이다.",
      choices: [
        {label: "해진 옷을 맡긴다", hint: "전원 스트레스 +5 · 전원 체력 +5", fx: {hpAll: 5, stressAll: 5}, result: "옷도 상처도 말끔히 꿰매졌다. 그런데 다들 단추가 하나씩 늘었다."},
        {label: "봉합사가 실을 좀 나눠 달라고 한다", hint: "붕대 +2", role: "sew", fx: {item: {bandage: 2}}, result: "덩굴이 실을 곱게 감아 건네주었다. 같은 일을 하는 사람은 알아보는 모양이다."},
        {label: "옷깃을 여미고 간다", hint: "아무 일도 없다", fx: {}, result: "덩굴은 다시 잎에 난 구멍을 세기 시작했다."},
      ] },
    garden4: { title: "겨울을 파는 화분", prop: "sacks",
      text: "작은 화분마다 다른 계절이 담겨 있다. 겨울 화분에는 은화가 얼어붙어 있고, 여름 화분은 벌써 땀을 흘린다.",
      choices: [
        {label: "등불로 겨울을 녹인다", hint: "등불 −12 · 은화 +24", fx: {light: -12, silver: 24}, result: "얼음이 녹자 동전과 조그만 장갑 한 짝이 나왔다."},
        {label: "여름 잎을 우린다", hint: "검은 차 +2 · 전원 스트레스 +5", fx: {item: {tea: 2}, stressAll: 5}, result: "따뜻한 찻잎을 챙겼다. 그러자 화분 속 매미들이 한꺼번에 울어 댔다."},
        {label: "화분을 제자리에 둔다", hint: "아무 일도 없다", fx: {}, result: "조그만 가을 화분이 잎을 딱 한 장 떨어뜨렸다."},
      ] },
    chapel1: { title: "한숨 쉬는 방석", prop: "booth",
      text: "나무 의자에 검은 방석이 놓여 있다. 앉으면 근심을 대신 들어 준다고 적혀 있다. 얼마나 많이 들어 줬는지 벌써 푹 꺼졌다.",
      choices: [
        {label: "한 사람이 앉아 본다", hint: "등불 −8 · 한 사람 스트레스 −28", fx: {one: {hp: 0, stress: -28}, light: -8}, result: "{name}의 어깨에서 힘이 쭉 빠졌다. 방석은 조금 더 납작해졌다."},
        {label: "사제가 방석의 근심을 들어 준다", hint: "전원 스트레스 −10", role: "priest", fx: {stressAll: -10}, result: "방석이 길게 한숨을 쉬었다. 우리도 따라 쉬었다."},
        {label: "의자를 비워 둔다", hint: "아무 일도 없다", fx: {}, result: "방석이 천천히 도로 부풀었다."},
      ] },
    chapel2: { title: "종 없는 종줄", prop: "fork",
      text: "종은 없고 밧줄만 늘어져 있다. 줄 끝을 잡으니 위에서 누가 두 번 잡아당긴다. 여기서는 손님을 이렇게 맞나?",
      choices: [
        {label: "세 번 잡아당겨 본다", hint: "60%: 은화 +32 · 40%: 전원 스트레스 +10", chance: 60, fx: {silver: 32}, bad: {stressAll: 10}, result: "천장에서 헌금 주머니가 내려왔다. 매듭까지 단정하게 묶여 있다.", badResult: "위에서 셀 수도 없이 많은 손이 줄을 마주 당겼다."},
        {label: "조율공이 줄이 떨리는 걸 살핀다", hint: "은화 +10 · 전원 스트레스 −6", role: "tuner", fx: {silver: 10, stressAll: -6}, result: "떨림에 박자를 맞춰 줄을 당겼더니, 작은 주머니가 소리 없이 내려왔다."},
        {label: "줄을 놓는다", hint: "아무 일도 없다", fx: {}, result: "밧줄이 공손하게 위로 올라가 버렸다."},
      ] },
    chapel3: { title: "기도하는 빈 갑옷", prop: "altar",
      text: "갑옷 한 벌이 무릎을 꿇고 있다. 투구 속에는 먼지뿐인데, 두 손은 낡은 상자를 꼭 감싸 쥐었다.",
      choices: [
        {label: "손가락을 하나씩 편다", hint: "55%: 유물 1개 · 45%: 한 사람 체력 −5 · 한 사람 스트레스 +15", chance: 55, fx: {relic: 1}, bad: {one: {hp: -5, stress: 15}}, result: "상자 안의 물건에는 아직 온기가 있었다. 갑옷은 그대로 잠들었다.", badResult: "빈 갑옷이 {name}의 손을 덥석 잡았다. 악수라기에는 좀처럼 놓아주지 않았다."},
        {label: "나이트가 경례한다", hint: "은화 +12 · 전원 스트레스 −5", role: "knight", fx: {silver: 12, stressAll: -5}, result: "갑옷도 고개를 숙여 답했다. 손바닥 위에 작은 포상이 놓여 있었다."},
        {label: "기도하게 내버려 둔다", hint: "아무 일도 없다", fx: {}, result: "갑옷 틈으로 드는 바람이 꼭 기도문 외는 소리 같았다."},
      ] },
    chapel4: { title: "하나 모자란 그림자", prop: "altar",
      text: "촛대는 일곱인데 그림자는 여섯이다. 하나가 제단 밑에 숨어 있다. 들킨 줄도 모르고 발끝을 꼼지락거린다.",
      choices: [
        {label: "촛대에 등유를 채운다", hint: "등유 −1 · 전원 스트레스 −14", need: "oil", fx: {item: {oil: -1}, stressAll: -14}, result: "숨었던 그림자가 제자리로 돌아갔다. 촛대 일곱이 나란히 꾸벅꾸벅 졸았다."},
        {label: "그림자와 숨바꼭질을 한다", hint: "등불 −9 · 전원 체력 +5", fx: {light: -9, hpAll: 5}, result: "술래가 백까지 세는 동안 다들 잠시 쉬었다. 술래는 아흔아홉을 세 번이나 셌다."},
        {label: "못 본 척한다", hint: "아무 일도 없다", fx: {}, result: "숨기에는 그림자 발이 너무 컸다."},
      ] },
    ship1: { title: "선장의 둘째 금고", prop: "chest",
      text: "금고 문에 자물쇠가 다섯 개나 달려 있다. 이게 둘째 금고라면, 첫째는 대체 어디에 숨겼을까?",
      choices: [
        {label: "녹슨 경첩을 걷어찬다", hint: "60%: 은화 +35 · 40%: 한 사람 체력 −6", chance: 60, fx: {silver: 35}, bad: {one: {hp: -6, stress: 0}}, result: "경첩이 뚝 떨어지고, 동전이 줄줄이 굴러 나왔다.", badResult: "금고는 꿈쩍도 안 했다. {name}의 발끝만 욱신거렸다."},
        {label: "도적이 뒤판을 살핀다", hint: "은화 +21", role: "rogue", fx: {silver: 21}, result: "뒤판은 그냥 나무였다. 선장은 자물쇠 다는 것만 좋아했나 보다."},
        {label: "금고를 지켜 준다", hint: "아무 일도 없다", fx: {}, result: "보초는 몇 걸음 만에 끝났다."},
      ] },
    ship2: { title: "혼자 젓는 노", prop: "fork",
      text: "마른 갑판 위에서 노 두 자루가 쉬지 않고 움직인다. 물도 없는데 물결 소리가 난다. 물론 배는 조금도 나아가지 않는다.",
      choices: [
        {label: "노를 붙잡아 세운다", hint: "전원 스트레스 −10 · 전원 체력 −2", fx: {hpAll: -2, stressAll: -10}, result: "팔이 얼얼했다. 그래도 오래 이어지던 물결 소리가 드디어 그쳤다."},
        {label: "격투가가 노와 힘겨루기를 한다", hint: "전원 스트레스 −9 · 맡은 이 체력 −1", role: "brawler", fx: {stressAll: -9, who: {hp: -1, stress: 0}}, result: "노 두 자루가 먼저 지쳤다. 갑판 밑에서 누가 작게 손뼉을 쳤다."},
        {label: "계속 젓게 둔다", hint: "아무 일도 없다", fx: {}, result: "노가 아무리 저어도 배는 바다 쪽으로 한 뼘도 못 갔다."},
      ] },
    ship3: { title: "돛대 위의 도시락", prop: "sacks",
      text: "부러진 돛대에 도시락 바구니가 걸려 있다. 아직도 김이 모락모락 난다. 배가 가라앉은 지 서른 해는 됐을 텐데?",
      choices: [
        {label: "돛대에 올라간다", hint: "65%: 전원 체력 +6 · 35%: 한 사람 체력 −6", chance: 65, fx: {hpAll: 6}, bad: {one: {hp: -6, stress: 0}}, result: "따끈한 감자가 들어 있다. 서른 해 동안 딱 알맞게 익었다.", badResult: "판자가 부러지는 바람에 {name}의 엉덩이가 갑판에 먼저 닿았다."},
        {label: "궁수가 바구니 줄을 끊는다", hint: "검은 차 +1 · 전원 체력 +4", role: "archer", fx: {hpAll: 4, item: {tea: 1}}, result: "떨어지는 바구니를 품에 안았다. 감자 밑에는 후식까지 있었다."},
        {label: "주인이 오길 빈다", hint: "아무 일도 없다", fx: {}, result: "피어오르는 김이 작은 돛처럼 펄럭였다."},
      ] },
    ship4: { title: "열세 번째 침상", prop: "booth",
      text: "선원 명단에는 열두 명뿐인데 침상은 열세 개다. 남는 침상에는 오늘 날짜가 수놓여 있다.",
      choices: [
        {label: "한 사람이 누워 본다", hint: "한 사람 체력 +12 · 한 사람 스트레스 +10", fx: {one: {hp: 12, stress: 10}}, result: "{name}의 얼굴에 핏기가 돌았다. 꿈에서 출항하라는 명령을 들었단다."},
        {label: "문지기가 침상 밑을 들여다본다", hint: "붕대 +1 · 전원 스트레스 −6", role: "gate", fx: {item: {bandage: 1}, stressAll: -6}, result: "침상 밑에는 마른 천과 작은 쥐 한 마리가 있었다. 아무래도 쥐가 선장인 것 같다."},
        {label: "침상을 비워 둔다", hint: "아무 일도 없다", fx: {}, result: "이불이 저 혼자 반듯하게 펴졌다."},
      ] },
    any1: { title: "한 짝만 파는 장사꾼", prop: "booth",
      text: "작은 가판대에 왼쪽 장갑과 오른쪽 신발만 놓여 있다. 천막 너머에서 누가 말한다. 짝을 다 맞추려 들면 욕심이란다.",
      choices: [
        {label: "붕대를 주고 바꾼다", hint: "은화 +8 · 붕대 −1 · 등유 +1", need: "bandage", fx: {item: {bandage: -1, oil: 1}, silver: 8}, result: "장사꾼이 붕대를 반으로 뚝 잘랐다. 이제 팔 물건이 두 개로 늘었다."},
        {label: "검은 차를 건넨다", hint: "검은 차 −1 · 붕대 +2", need: "tea", fx: {item: {tea: -1, bandage: 2}}, result: "장사꾼이 반쪽짜리 찻잔에 차를 받았다. 어떻게 안 쏟아지는지는 묻지 않았다."},
        {label: "고개만 반쯤 숙인다", hint: "아무 일도 없다", fx: {}, result: "장사꾼도 반만 웃었다."},
      ] },
    any2: { title: "등 뒤의 작은 문", prop: "wall",
      text: "방금 지나온 벽에 손바닥만 한 문이 생겼다. 안에서 누가 똑똑똑 두드린다. 문고리는 이쪽에만 달려 있다.",
      choices: [
        {label: "문을 열어 준다", hint: "60%: 유물 1개 · 40%: 전원 스트레스 +12", chance: 60, fx: {relic: 1}, bad: {stressAll: 12}, result: "작은 손이 쑥 나와 물건을 내밀었다. 문은 곧 도로 벽이 되었다.", badResult: "문 너머에 우리가 서 있었다. 저쪽 우리가 먼저 비명을 질렀다."},
        {label: "문지기가 문턱을 두드린다", hint: "은화 +14 · 전원 스트레스 −3", role: "gate", fx: {silver: 14, stressAll: -3}, result: "문틈으로 통행세가 나왔다. 이번에는 우리가 받는 쪽이었다."},
        {label: "아무도 없는 척한다", hint: "아무 일도 없다", fx: {}, result: "똑, 하고 한 번 더 두드렸다. 이번에는 아주 작은 소리였다."},
      ] },
    any3: { title: "기침하는 등잔", prop: "valve",
      text: "벽에 걸린 등잔이 자꾸 검은 연기를 뱉는다. 기침이 멎을 때마다 미안하다고 중얼거린다.",
      choices: [
        {label: "남은 기름을 따라 낸다", hint: "등유 +2 · 전원 스트레스 +6", fx: {item: {oil: 2}, stressAll: 6}, result: "기름병이 가득 찼다. 등잔은 마지막으로 길게 기침했다."},
        {label: "등지기가 심지를 다듬어 준다", hint: "등불 +12 · 등유 +1", role: "lamp", fx: {light: 12, item: {oil: 1}}, result: "등잔이 숨을 돌리더니 기름 한 병을 내주었다."},
        {label: "얼른 나으라 한다", hint: "아무 일도 없다", fx: {}, result: "작은 불꽃이 꾸벅 인사했다."},
      ] },
    any4: { title: "주머니 숨긴 웅덩이", prop: "spring",
      text: "얕은 웅덩이 바닥에 주머니가 보인다. 그런데 손을 대려고 하면 조금씩 달아난다. 같이 놀자는 건가?",
      choices: [
        {label: "두 손으로 덮친다", hint: "70%: 은화 +24 · 30%: 등불 −15", chance: 70, fx: {silver: 24}, bad: {light: -15}, result: "물은 달아나고 주머니만 손에 남았다.", badResult: "물이 확 튀어 올라 등불이 흠뻑 젖었다."},
        {label: "갈고리꾼이 끈을 건다", hint: "은화 +18", role: "hook", fx: {silver: 18}, result: "끈이 팽팽하게 당겨졌다. 웅덩이는 거품을 보글거리며 졌다고 했다."},
        {label: "안 놀겠다고 한다", hint: "아무 일도 없다", fx: {}, result: "주머니가 서운한지 물속에서 한 바퀴 돌았다."},
      ] },
    any5: { title: "반 박자 늦은 발소리", prop: "fork",
      text: "걸음을 멈추면 발소리가 하나 더 들린다. 뛰면 따라 뛴다. 그런데 어쩐지 왼발만 있는 것 같다.",
      choices: [
        {label: "발소리에 맞춰 걷는다", hint: "65%: 전원 스트레스 −14 · 35%: 전원 스트레스 +8", chance: 65, fx: {stressAll: -14}, bad: {stressAll: 8}, result: "그럴듯한 행진이 됐다. 마지막 발소리는 흡족한 듯 사라졌다.", badResult: "발소리가 둘로 늘었다. 그런데 둘 다 박자를 못 맞춘다."},
        {label: "조율공이 끝 박자를 친다", hint: "전원 스트레스 −11", role: "tuner", fx: {stressAll: -11}, result: "쇳소리가 딱 한 번 울리자 발소리가 멎었다. 복도가 조용해졌다."},
        {label: "모르는 척 걷는다", hint: "아무 일도 없다", fx: {}, result: "다음 모퉁이에서 발소리는 다른 길로 갔다."},
      ] },
    any6: { title: "길 잃은 장례 행렬", prop: "altar",
      text: "조그만 밀랍 인형들이 빈 상자를 메고 빙빙 돈다. 같은 돌을 벌써 몇 번째 넘는다. 앞장선 녀석을 보니 지도를 거꾸로 들었다.",
      choices: [
        {label: "등불로 길을 밝혀 준다", hint: "등불 −10 · 전원 스트레스 −13", fx: {light: -10, stressAll: -13}, result: "행렬이 드디어 모퉁이를 돌았다. 맨 뒤의 인형이 모자를 벗어 인사했다."},
        {label: "사제가 짧게 작별 인사를 한다", hint: "은화 +6 · 전원 스트레스 −8", role: "priest", fx: {stressAll: -8, silver: 6}, result: "인형들이 상자를 내려놓고 갔다. 안에 작은 사례금이 있었다."},
        {label: "행렬에 길을 비켜 준다", hint: "아무 일도 없다", fx: {}, result: "똑같은 인형에게 길을 세 번이나 비켜 주었다."},
      ] },
    any7: { title: "고개 숙인 돌짐승", prop: "plate",
      text: "돌짐승이 앞발로 작은 상자를 누르고 있다. 목에 걸린 낡은 패에는 ‘착한 짐승’이라고 적혀 있다.",
      choices: [
        {label: "상자를 힘껏 잡아당긴다", hint: "60%: 은화 +28 · 40%: 한 사람 체력 −4 · 한 사람 스트레스 +8", chance: 60, fx: {silver: 28}, bad: {one: {hp: -4, stress: 8}}, result: "상자가 쑥 빠져나왔다. 돌짐승은 자는 척해 주었다.", badResult: "돌로 된 발이 쿵 내려앉았다. {name}의 장화에 발자국이 하나 찍혔다."},
        {label: "나이트가 정중히 부탁한다", hint: "은화 +9 · 붕대 +1", role: "knight", fx: {item: {bandage: 1}, silver: 9}, result: "앞발이 스르르 들렸다. 정말 착한 짐승이었다."},
        {label: "착하다고 칭찬한다", hint: "아무 일도 없다", fx: {}, result: "돌로 된 꼬리가 바닥을 한 번 쓸었다."},
      ] },
    any8: { title: "상자 속의 아침", prop: "chest",
      text: "반쯤 열린 나무 상자에서 아침 냄새가 난다. 갓 구운 빵과 젖은 지붕 냄새다. 상자 바닥은 아직 해 뜨기 전이다.",
      choices: [
        {label: "뚜껑을 활짝 연다", hint: "등불 +20 · 한 사람 스트레스 +12", fx: {light: 20, one: {hp: 0, stress: 12}}, result: "아침 햇살이 쏟아져 나왔다. {name}은 그 빛 속에서 오래전에 살던 집을 보았다."},
        {label: "따뜻한 김을 나눠 마신다", hint: "등불 −8 · 전원 체력 +4", fx: {hpAll: 4, light: -8}, result: "속이 따뜻해졌다. 상자 속 아침은 다시 잠들었다."},
        {label: "그냥 자게 둔다", hint: "아무 일도 없다", fx: {}, result: "상자 안에서 수탉이 조그맣게 울었다."},
      ] },
  });
  // 함정: fx = 걸렸을 때. 선택지는 아래에서 똑같이 붙인다
  const TRAPS = {
    trap1: {title: "인사하는 바닥", prop: "plate", text: "돌판 하나만 유난히 반듯하다. 옆 틈을 보니 작은 쇠망치가 숨어 있다.", sprung: "쇠망치가 튀어나와 {name}의 발목에 깍듯이 인사했다.", fx: {one: {hp: -5, stress: 6}}, disarm: "망치 머리를 돌려놓았다. 이제 인사는 벽이 받을 것이다.", fail: "쇠망치가 기다렸다는 듯이 튀어나왔다."},
    trap2: {title: "소금 이빨", prop: "needle", text: "바닥 틈에 하얀 바늘이 줄줄이 서 있다. 소금 결정이라기에는 너무 가지런하다.", sprung: "하얀 이빨이 {name}의 장화 밑창을 꽉 깨물었다.", fx: {one: {hp: -6, stress: 4}}, disarm: "바늘을 모두 눕혀 놓았다. 이제 얌전한 소금밭이다.", fail: "바늘들이 한꺼번에 벌떡 일어섰다."},
    trap3: {title: "재채기 상자", prop: "chest", text: "상자 뚜껑 틈으로 검은 가루가 샌다. 안에서 누가 코를 훌쩍인다.", sprung: "상자가 재채기를 했다. {name}과 등불이 검댕을 뒤집어썼다.", fx: {one: {hp: -2, stress: 8}, light: -12}, disarm: "작은 구멍부터 뚫었다. 상자는 얌전히 재채기 한 번 하고 말았다.", fail: "상자가 참았던 재채기를 한꺼번에 터뜨렸다."},
    trap4: {title: "태엽 발판", prop: "plate", text: "돌판 밑에서 태엽 감기는 소리가 난다. 벽에는 발뒤꿈치 자국이 여럿 찍혀 있다.", sprung: "{name}의 발밑에서 돌판이 튀어 올랐다. 천장이 생각보다 가까웠다.", fx: {one: {hp: -7, stress: 5}}, disarm: "태엽을 천천히 풀었다. 길게 한숨 쉬는 듯한 소리가 났다.", fail: "마지막 한 바퀴를 남기고 태엽이 튕겨 버렸다."},
    trap5: {title: "귓속말 바늘", prop: "needle", text: "벽에 꽂힌 바늘 끝마다 작은 입이 달려 있다. 무슨 말을 할지 저희끼리 의논하는 중이다.", sprung: "바늘이 {name}의 어깨를 스쳤다. 잊고 싶던 말이 귓가에 또렷하게 들렸다.", fx: {one: {hp: -2, stress: 18}}, disarm: "바늘 끝을 천으로 덮었다. 투덜대던 소리가 웅얼웅얼 잦아들었다.", fail: "작은 입들이 하필 가장 아픈 말부터 골랐다."},
    trap6: {title: "울보 금고", prop: "chest", text: "금고에 동그란 구멍이 두 개 뚫려 있다. 구멍 밑으로 눈물 자국처럼 녹이 흘러내렸다.", sprung: "금고가 {name} 앞에서 목 놓아 울었다. 복도까지 쩌렁쩌렁 울렸다.", fx: {one: {hp: -3, stress: 7}, stressAll: 5}, disarm: "안에서 울음통을 빼냈다. 금고가 입을 꾹 다물었다.", fail: "금고가 울음을 터뜨렸다. 달래기에는 이미 늦었다."},
    trap7: {title: "바람 발닦개", prop: "plate", text: "낡은 발닦개 밑에 풀무가 숨어 있다. 그 둘레 먼지는 한쪽으로만 쓸려 있다.", sprung: "{name}이 발을 디디자 찬바람이 터져 나왔다. 등불이 거의 꺼질 뻔했다.", fx: {one: {hp: -3, stress: 6}, light: -15}, disarm: "풀무 주둥이를 바닥 쪽으로 돌려놓았다. 먼지만 풀풀 날렸다.", fail: "풀무가 남은 바람까지 몽땅 뿜어냈다."},
    trap8: {title: "바느질하는 문턱", prop: "needle", text: "문턱 양쪽에 쇠바늘이 마주 보고 있다. 그 사이에 머리카락보다 가는 실이 걸려 있다.", sprung: "{name}의 옷자락이 문턱에 꿰매졌다. 몸까지 딸려 들어갔다.", fx: {one: {hp: -5, stress: 10}}, disarm: "실을 풀고 바늘귀를 막았다. 오늘 바느질은 여기까지다.", fail: "쇠바늘이 눈 깜짝할 사이에 세 땀이나 떴다."},
  };
  for (const id in TRAPS) {
    const t = TRAPS[id];
    D.EVENTS[id] = Object.assign({ trap: true, choices: [
      { label: '빈틈없이 푼다', role: 'rogue', hint: '반드시 성공 · 은화 +12', fx: { silver: 12 }, result: t.disarm, disarm: true },
      { label: '조심조심 풀어 본다', hint: '60%: 은화 +8 · 40%: 함정에 걸린다', chance: 60, fx: { silver: 8 }, bad: t.fx, result: t.disarm, badResult: t.fail, disarm: true },
      { label: '등불을 바짝 대고 피해 간다', hint: '등불 −8', fx: { light: -8 }, result: '불빛이 닿는 곳만 골라 한 걸음씩 디뎠다.' },
    ] }, t);
  }
  Object.assign(D.CRACKS, {
    cling: {name: "매달림", desc: "회피 −6. 가끔 아끼는 동료 옆으로 비집고 들어가 불안하게 만든다.", act: "cling", lines: ["거기 있어. 내 손 닿는 데만 있어.", "한 걸음만 떨어져도 네가 없어질 것 같아….", "네 그림자를 밟고 갈게. 그러면 안 놓치겠지?"], mod: {dodge: -6}},
    weep: {name: "눈물보", desc: "명중 −6. 가끔 싸우다 말고 울음을 터뜨려 모두를 불안하게 만든다.", act: "weep", lines: ["잠깐만. 자꾸 눈물이 나서 앞이 안 보여.", "다 울었는데… 또 눈물이 나.", "집에 가면 혼날 텐데. 집이 어디였지?"], mod: {acc: -6}},
    greed: {name: "주머니병", desc: "속도 −2. 가끔 다 같이 쓰는 은화를 몰래 챙긴다.", act: "greed", lines: ["이건 내 몫이야. 아직 안 셌잖아.", "동전은 밤에도 도망 안 가.", "조금만 더 모으면 무서운 것도 사 버릴 수 있어."], mod: {speed: -2}},
    doubt: {name: "의심병", desc: "회피 +4, 방어 −8%. 가끔 동료가 치료하거나 도와주려 해도 뿌리친다.", act: "doubt", lines: ["그 손에 뭐 숨겼어?", "약 냄새가 달라. 어제랑 다르다고.", "네가 내 이름을 아는 게 더 수상해."], mod: {dodge: 4, prot: -0.08}},
    cold: {name: "겨울잠", desc: "속도 −3. 가끔 멍하니 있다가 차례를 넘긴다.", act: "cold", lines: ["봄 되면 깨워 줘….", "소리가 아주 멀리서 들려.", "눈은 뜨고 있는데… 그다음은 모르겠어."], mod: {speed: -3}},
    ritual: {name: "불끄는 버릇", desc: "받는 스트레스 +15%. 가끔 나쁜 기운을 쫓는다며 등불을 줄인다.", act: "ritual", lines: ["불꽃이 넷이면 안 돼. 하나는 꺼야 해.", "조금만 어두우면 저것들도 우리가 몇인지 못 셀 거야.", "불씨가 고개를 숙여야 길이 열린대."], mod: {stressTaken: 0.15}},
  });
  Object.assign(D.VIRTUES, {
    dawn: {name: "새벽걸음", desc: "속도 +4, 회피 +8", line: "아침이 길을 잃었나 봐. 우리가 마중 나가자.", mod: {speed: 4, dodge: 8}},
    anchor: {name: "깊은 뿌리", desc: "방어 +12%, 받는 스트레스 −25%", line: "발밑에 아직 땅이 있잖아. 이만하면 든든하지.", mod: {prot: 0.12, stressTaken: -0.25}},
    spark: {name: "웃는 불씨", desc: "피해 +15%, 치명타 +6", line: "무서워서 딸꾹질이 다 나네. 그래도 손은 안 떨려.", mod: {dmg: 0.15, crit: 6}},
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
    lively: {name: "활달한", desc: "어두운 길도 앞장서서 뛰어든다. 발소리보다 웃음소리가 더 크다.", hire: "좋아! 오늘은 저 구멍으로 들어가는 거지?"},
    blunt: {name: "무뚝뚝한", desc: "말을 아낀다. 못다 한 말은 대개 한숨으로 나온다.", hire: "간다. 짐 줘."},
    timid: {name: "겁 많은", desc: "제 그림자에도 놀란다. 덕분에 작은 소리도 놓치지 않는다.", hire: "혹시… 돌아오는 배도 있는 거죠?"},
    proud: {name: "거만한", desc: "제 그림자한테도 윗자리는 내주지 않는다.", hire: "보는 눈은 있군. 내 자리는 비워 뒀겠지?"},
    gentle: {name: "다정한", desc: "제 밥그릇보다 남의 빈 그릇을 먼저 본다.", hire: "길이 멀다면서요. 따뜻한 것도 좀 챙겨 왔어요."},
    gloomy: {name: "음울한", desc: "비 오는 날을 좋아한다. 맑은 날에는 비가 오기를 기다린다.", hire: "바닥까지 내려가면 더 내려갈 데는 없겠지."},
    chatty: {name: "수다스러운", desc: "숨 돌리는 사이에도 다음에 할 이야기를 고른다.", hire: "잘 만났어! 내가 오는 길에 무슨 일이 있었는지 알아?"},
    shrewd: {name: "계산적인", desc: "한숨에도 값을 매긴다. 가끔은 꽤 후하게 쳐준다.", hire: "품삯부터 정하지. 장화 밑창도 공짜로 닳는 건 아니거든."},
    odd: {name: "엉뚱한", desc: "아무도 안 물어본 일에 답을 내놓는다.", hire: "저기요. 천족도 오래 날면 멀미했을까요?"},
    devoted: {name: "헌신적인", desc: "마지막 한 사람이 문을 나설 때까지 자리를 뜨지 않는다.", hire: "같이 내려간 사람은 꼭 같이 올라오게 하겠습니다."},
  };
  D.NIGHTS = {
    night1: { title: "지붕 위의 청어",
      text: "밤새 하늘에서 청어가 내렸다. 아침에 보니 지붕마다 은빛 비늘이 반짝인다. 고양이들은 벌써 회의를 열었다.",
      choices: [
        {label: "청어를 내다 판다", hint: "은화 +20 · 전원 스트레스 +4", fx: {silver: 20, stressAll: 4}, result: "돈은 벌었다. 대신 고양이들이 우리 이름을 외워 갔다."},
        {label: "마을 잔치를 연다", hint: "전원 스트레스 −9", fx: {stressAll: -9}, result: "불판이 식을 때쯤에는 고양이들도 우리 편이 되어 있었다."},
        {label: "지붕을 내버려 둔다", hint: "아무 일도 없다", fx: {}, result: "고양이 회의는 만장일치로 끝났다."},
      ] },
    night2: { title: "빈 배의 손님",
      text: "새벽 부두에 노도 없는 배가 닿았다. 배에 탄 떠돌이가 뱃삯이라며 이상한 노래를 부르고 있다.",
      choices: [
        {label: "따뜻한 차를 대접한다", hint: "검은 차 −1 · 떠돌이가 더 온다", need: "tea", fx: {item: {tea: -1}, hire: 1}, result: "노래가 멎었다. 떠돌이는 일자리가 있느냐고 물었다."},
        {label: "노래를 끝까지 듣는다", hint: "전원 스트레스 −5", fx: {stressAll: -5}, result: "마지막 소절은 꽤 좋았다. 그 앞의 마흔 소절이 문제였지."},
        {label: "그냥 지나간다", hint: "아무 일도 없다", fx: {}, result: "배는 밀물을 타고 조용히 돌아갔다."},
      ] },
    night3: { title: "악몽 먹은 베개",
      text: "여관 주인이 베개 하나를 안고 왔다. 밤새 누군가의 악몽을 먹더니 무거워졌단다.",
      choices: [
        {label: "베개를 햇볕에 말린다", hint: "한 사람 스트레스 −22", fx: {one: {hp: 0, stress: -22}}, result: "{name}의 악몽이 검은 먼지가 되어 날아갔다."},
        {label: "베갯속을 내다 판다", hint: "은화 +18 · 전원 스트레스 +5", fx: {silver: 18, stressAll: 5}, result: "수집가가 냉큼 사 갔다. 저런 걸 사는 사람은 무슨 꿈을 꿀까?"},
        {label: "베개를 돌려준다", hint: "아무 일도 없다", fx: {}, result: "여관 주인이 끙, 하고 베개를 받아 안았다."},
      ] },
    night4: { title: "솥뚜껑 야시장",
      text: "골목마다 솥뚜껑이 뒤집혀 놓였다. 오늘 밤 가게들은 하나같이 무릎보다 낮다.",
      choices: [
        {label: "검은 차를 등유로 바꾼다", hint: "검은 차 −1 · 등유 +2", need: "tea", fx: {item: {tea: -1, oil: 2}}, result: "찻잎 냄새를 맡은 기름 장수가 활짝 웃었다."},
        {label: "남은 붕대를 판다", hint: "은화 +19 · 붕대 −1", need: "bandage", fx: {item: {bandage: -1}, silver: 19}, result: "솥뚜껑 밑에서 동전이 나왔다. 보기보다 속이 깊은 가게였다."},
        {label: "구경만 한다", hint: "아무 일도 없다", fx: {}, result: "허리를 펴니 장이 벌써 파했다."},
      ] },
    night5: { title: "굴뚝 청소부의 부탁",
      text: "굴뚝마다 검은 깃털이 꽉 찼다. 청소부는 굴뚝에 머리카락 한 올도 들이밀기 싫단다.",
      choices: [
        {label: "한 사람이 지붕에 올라간다", hint: "은화 +25 · 한 사람 체력 −3 · 한 사람 스트레스 +5", fx: {silver: 25, one: {hp: -3, stress: 5}}, result: "{name}이 검댕투성이가 되어 내려왔다. 그래도 품삯은 깨끗한 돈이었다."},
        {label: "등유를 태워 연기를 피운다", hint: "은화 +16 · 등유 −1 · 전원 스트레스 −4", need: "oil", fx: {item: {oil: -1}, silver: 16, stressAll: -4}, result: "깃털이 하늘로 솟구쳤다. 잠깐 검은 눈이 내리는 것 같았다."},
        {label: "딴 사람을 찾으라 한다", hint: "아무 일도 없다", fx: {}, result: "청소부는 한참 동안 굴뚝과 눈싸움을 했다."},
      ] },
    night6: { title: "광장의 잠꼬대 대회",
      text: "마을 사람들이 서로의 잠꼬대를 받아 적어 광장에 걸었다. 올해도 생선 장수가 일등을 할 것 같다.",
      choices: [
        {label: "동료의 잠꼬대를 내 본다", hint: "은화 +15 · 한 사람 스트레스 +9", fx: {silver: 15, one: {hp: 0, stress: 9}}, result: "{name}이 장려상을 받았다. 정작 깨어서 한 수상 소감이 잠꼬대보다 짧았다."},
        {label: "웃긴 대목을 같이 읽는다", hint: "전원 스트레스 −7", fx: {stressAll: -7}, result: "생선 장수는 꿈에서도 외상을 안 받았다."},
        {label: "그냥 자게 내버려 둔다", hint: "아무 일도 없다", fx: {}, result: "멀리서 누가 잠꼬대로 생선값을 깎고 있었다."},
      ] },
    night7: { title: "소금목 바느질 모임",
      text: "늙은 재봉사들이 부두에 모여 해진 돛을 고친다. 그런데 남은 천으로 뭘 만들지를 두고 다투는 중이다.",
      choices: [
        {label: "붕대 감는 걸 돕는다", hint: "붕대 +2 · 한 사람 스트레스 +6", fx: {item: {bandage: 2}, one: {hp: 0, stress: 6}}, result: "{name}이 매듭을 열세 번이나 다시 묶었다. 그러고도 간신히 합격했다."},
        {label: "따뜻한 차를 나눈다", hint: "검은 차 −1 · 붕대 +1 · 전원 스트레스 −8", need: "tea", fx: {item: {tea: -1, bandage: 1}, stressAll: -8}, result: "차를 마시며 항구의 옛날이야기를 들었다."},
        {label: "못 본 척 지나간다", hint: "아무 일도 없다", fx: {}, result: "재봉사들은 결국 돛보다 큰 손수건을 만들어 냈다."},
      ] },
    night8: { title: "검은 개의 배달",
      text: "젖은 개가 작은 꾸러미를 물고 왔다. 받는 사람 칸에는 개 발자국이 찍혀 있다.",
      choices: [
        {label: "꾸러미를 풀어 본다", hint: "등유 +1 · 검은 차 +1", fx: {item: {oil: 1, tea: 1}}, result: "병 두 개가 깨지지 않고 들어 있었다. 배달부는 꼬리로 서명을 받아 갔다."},
        {label: "배달부를 따라가 본다", hint: "떠돌이가 더 온다 · 한 사람 스트레스 +6", fx: {hire: 1, one: {hp: 0, stress: 6}}, result: "{name}이 부두를 세 바퀴나 돌았다. 마지막에 가 보니 개 주인이 기다리고 있었다."},
        {label: "잘못 왔다고 일러 준다", hint: "아무 일도 없다", fx: {}, result: "개가 주소를 다시 읽어 보는 시늉을 했다."},
      ] },
    night9: { title: "보름달의 대청소",
      text: "달빛에만 보이는 먼지가 마을을 덮었다. 주민들이 빗자루를 들고 밤새 먼지를 쫓아다닌다.",
      choices: [
        {label: "골목을 같이 쓴다", hint: "은화 +12 · 전원 스트레스 −4", fx: {silver: 12, stressAll: -4}, result: "먼지 속에서 동전을 주웠다. 골목이 훤해지니 마음도 조금 가벼워졌다."},
        {label: "등불을 밝혀 청소를 돕는다", hint: "등유 −1 · 전원 스트레스 −12", need: "oil", fx: {item: {oil: -1}, stressAll: -12}, result: "마지막 먼지가 달아나자 골목 끝까지 웃음소리가 퍼졌다."},
        {label: "아침까지 기다린다", hint: "아무 일도 없다", fx: {}, result: "해가 뜨니 먼지가 안 보인다. 그럼 청소가 끝난 셈이다."},
      ] },
    night10: { title: "일자리 찾는 장화",
      text: "장화 한 켤레가 저 혼자 배에서 내렸다. 발목에는 일자리를 찾는다는 쪽지가 묶여 있다.",
      choices: [
        {label: "장화에 일을 가르쳐 준다", hint: "떠돌이가 더 온다", fx: {hire: 1}, result: "장화가 제 주인을 데려왔다. 주인 쪽이 조금 더 수줍음을 탔다."},
        {label: "마을 심부름을 맡긴다", hint: "은화 +14", fx: {silver: 14}, result: "장화가 잔돈까지 정확히 챙겨 왔다. 한 짝은 조금 늦게 왔다."},
        {label: "길을 비켜 준다", hint: "아무 일도 없다", fx: {}, result: "장화는 곧장 술집으로 걸어갔다."},
      ] },
    night11: { title: "수상한 건강 검진",
      text: "떠돌이 의원이 커다란 숟가락을 대고 맥을 짚는다. 진료비는 재미있는 소문이면 된단다.",
      choices: [
        {label: "한 사람이 진찰을 받아 본다", hint: "한 사람 체력 +9 · 한 사람 스트레스 +5", fx: {one: {hp: 9, stress: 5}}, result: "{name}의 낯빛이 좋아졌다. 그런데 처방전은 숟가락이 읽어 주었다."},
        {label: "검은 차를 처방과 바꾼다", hint: "검은 차 −1 · 붕대 +2", need: "tea", fx: {item: {tea: -1, bandage: 2}}, result: "차는 의원이 마시고, 붕대는 숟가락이 내주었다."},
        {label: "안 아프다고 우긴다", hint: "아무 일도 없다", fx: {}, result: "숟가락이 못 믿겠다는 듯 번쩍였다."},
      ] },
    night12: { title: "봉인석의 생일",
      text: "오늘따라 봉인석 그림자가 마을 끝까지 뻗었다. 아이들이 봉인석 생일이라며 상을 차렸는데, 초를 거꾸로 꽂아 놓았다.",
      choices: [
        {label: "생일 노래를 같이 부른다", hint: "전원 스트레스 −8", fx: {stressAll: -8}, result: "그림자가 잠깐 둥그레졌다. 아이들은 봉인석이 웃은 거라고 했다."},
        {label: "등유를 선물로 준다", hint: "은화 +13 · 등유 −1 · 전원 스트레스 −7", need: "oil", fx: {item: {oil: -1}, stressAll: -7, silver: 13}, result: "그림자가 답례로 누가 오래전에 잃어버린 동전을 밀어 주었다."},
        {label: "멀찍이서 축하한다", hint: "아무 일도 없다", fx: {}, result: "아이들은 초가 몇 개인지를 두고 밤새 다시 셌다."},
      ] },
  };
  D.GOSSIP = [
    "껍데기가 아무리 두꺼워도 부식은 속까지 파먹는다더군. 방어고 뭐고 소용없대.",
    "심지 나방은 맨 앞으로 끌어내 봐. 1열에서는 「재 날갯짓」을 못 쓴다네.",
    "갈고리꾼한테 맡길 거면 표식부터 찍어 둬. 「상처 찢기」가 훨씬 아프게 들어간다더군.",
    "등불이 26보다 어두울 때 싸움을 끝내면 보상을 하나 더 고를 수 있대. 살아 돌아온 사람한테 들었어.",
    "종치기가 종을 들어 올리거든 얼른 기절시켜. 그다음 소리는 안 듣는 게 좋다네.",
    "함정은 도적한테 맡기면 틀림없이 푼다더군. 자물쇠만 잘 따는 양반들이 아니야.",
    "등불이 밝으면 앞길도 잘 보인다네. 옆방이랑 통로를 미리 살피기 좋지.",
    "한 번 지나간 통로에서는 등불이 절반만 닳는대. 심지도 낯을 가리나 봐.",
    "사경에 빠졌다고 벌써 작별 인사 하지 마. 체력을 조금만 채워 줘도 일어나. 다만 두 번, 세 번 겹치면 점점 버티기 힘들어.",
    "출혈이랑 부식은 걸 때마다 쌓인다네. 작은 상처라고 얕보면 큰일 나.",
    "치명타로 쓰러뜨리면 시체가 안 남는대. 뒤에 숨은 녀석들이 제일 싫어하지.",
    "소금 사냥개는 약해진 동료부터 노린다더군. 앞쪽 세 자리에 다친 사람을 세울 때는 조심해.",
    "마을에 남은 동료는 밤새 체력이 다 차고 스트레스도 30이나 줄어든대. 나도 남을까?",
    "던전에서 건진 유물은 돌아오면 은화로 바뀐다네. 아껴 뒀다가 다음에 가져갈 생각은 말게."
  ];

  // 탐험지마다 만날 수 있는 사건과 함정
  const own = (p) => Object.keys(D.EVENTS).filter((k) => k.startsWith(p) && /\d$/.test(k)), any = own('any');
  for (const id in D.EXPEDITIONS) {
    const pool = D.EXPEDITIONS[id].pools;
    pool.event = pool.event.concat(own(id), any);
    pool.trap = Object.keys(TRAPS);
  }
})(typeof window !== 'undefined' ? window : globalThis);
