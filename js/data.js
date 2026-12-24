// 숭숭 월드 - 게임 데이터 (맵, 몬스터, 스킬, 대사)
(function () {
  const K = 540 / 724;            // 원본 배경 → 게임 좌표 배율
  const SEG = 1620;               // 배경 한 장의 가로폭 (게임 좌표)
  const COPIES = [false, true, false]; // 정방향 / 좌우반전 / 정방향 → 오른쪽 끝은 항상 원본의 오른쪽

  // 원본 좌표(x0,x1,y) → 세 장 이어 붙인 맵 좌표 목록
  function expand(list) {
    const out = [];
    COPIES.forEach((flip, i) => {
      for (const p of list) {
        const a = flip ? (2172 - p[1]) : p[0]; const b = flip ? (2172 - p[0]) : p[1];
        out.push({ x0: i * SEG + a * K, x1: i * SEG + b * K, y: p[2] * K });
      }
    });
    return out;
  }
  function expandRopes(list) {
    const out = [];
    COPIES.forEach((flip, i) => {
      for (const r of list) out.push({ x: i * SEG + (flip ? 2172 - r[0] : r[0]) * K, top: r[1] * K, bottom: r[2] * K });
    });
    return out;
  }

  const REGIONS = {
    forest: {
      key: 'forest', chapter: 1, name: T('바나나 숲', 'Banana Forest'), bg: 'bg_forest', bgm: 'forest', ground: 596 * K,
      platforms: expand([[495, 840, 447], [935, 1277, 337]]),
      ropes: expandRopes([[1250, 337, 596], [520, 447, 596]]),
      mobs: [['slime', 0.6], ['bslime', 0.4]], maxMobs: 11, quota: 30, levelReq: 5,
      boss: 'giant', crystal: 'crystal_g', next: 'village', lv: 'Lv.1~5',
    },
    village: {
      key: 'village', chapter: 2, name: T('숭숭 마을', 'Soong Soong Village'), bg: 'bg_village', bgm: 'village', ground: 596 * K,
      platforms: expand([[540, 778, 295], [960, 1298, 345], [1202, 1482, 222], [1580, 1768, 399], [1868, 2092, 307], [1170, 1265, 476], [1122, 1320, 536], [1322, 1405, 516]]),
      ropes: expandRopes([[600, 295, 596], [1700, 399, 596], [1990, 307, 596], [1460, 222, 596]]),
      mobs: [['bsoong', 0.55], ['sslime', 0.45]], maxMobs: 12, quota: 40, levelReq: 10,
      boss: 'shadow', crystal: 'crystal_o', next: 'castle', lv: 'Lv.6~10',
    },
    castle: {
      key: 'castle', chapter: 3, name: T('잊혀진 숭숭성', 'Forgotten Soong Castle'), bg: 'bg_castle', bgm: 'castle', ground: 593 * K,
      platforms: expand([[75, 390, 270], [468, 782, 380], [1228, 1503, 334]]),
      ropes: expandRopes([[220, 270, 593], [640, 380, 593], [1300, 334, 593]]),
      mobs: [['hslime', 0.35], ['psoong', 0.4], ['wisp', 0.25]], maxMobs: 13, quota: 50, levelReq: 18,
      boss: 'dark', crystal: 'crystal_p', next: 'ending', lv: 'Lv.11~20',
    },
  };
  const MAP_W = SEG * 3;

  // 몬스터 정의
  const MOBS = {
    slime: { name: T('작은 슬라임', 'Little Slime'), tex: 'slime', kind: 'slime', hp: 40, atk: 8, exp: 7, speed: 55, bw: 30, bh: 22 },
    bslime: { name: T('바나나 슬라임', 'Banana Slime'), tex: 'bslime', kind: 'slime', hp: 62, atk: 10, exp: 10, speed: 60, bw: 32, bh: 24, banana: true },
    bsoong: { name: T('검은 숭숭이', 'Black Soong'), tex: 'bsoong', kind: 'soong', hp: 220, atk: 16, exp: 24, speed: 80, bw: 26, bh: 36 },
    sslime: { name: T('강화된 슬라임', 'Buff Slime'), tex: 'sslime', kind: 'slime', hp: 260, atk: 18, exp: 28, speed: 75, bw: 34, bh: 26 },
    hslime: { name: T('그림자 슬라임', 'Shadow Slime'), tex: 'hslime', kind: 'slime', hp: 460, atk: 26, exp: 60, speed: 80, bw: 36, bh: 28 },
    psoong: { name: T('그림자 숭숭이', 'Shadow Soongie'), tex: 'psoong', kind: 'soong', hp: 560, atk: 30, exp: 68, speed: 100, bw: 26, bh: 36 },
    wisp: { name: T('어둠의 도깨비불', 'Dark Wisp'), tex: 'wisp', kind: 'wisp', hp: 400, atk: 24, exp: 62, speed: 70, bw: 26, bh: 28 },
    fake: { name: T('가짜 숭숭이', 'Fake Soong'), tex: 'bsoong', kind: 'soong', hp: 260, atk: 18, exp: 0, speed: 110, bw: 26, bh: 36 },
    fake2: { name: T('가짜 숭숭이', 'Fake Soong'), tex: 'psoong', kind: 'soong', hp: 700, atk: 30, exp: 0, speed: 120, bw: 26, bh: 36 },
    mini: { name: T('작은 슬라임', 'Little Slime'), tex: 'slime', kind: 'slime', hp: 60, atk: 8, exp: 0, speed: 70, bw: 30, bh: 22 },
  };

  const BOSSES = {
    giant: { name: T('거대 바나나 슬라임', 'Giant Banana Slime'), tex: 'bslime', kind: 'slime', scale: 3.4, hp: 2800, atk: 16, exp: 150, bw: 34, bh: 26 },
    shadow: { name: T('그림자 숭숭', 'Shadow Soong'), tex: 'bsoong', kind: 'soong', scale: 2.6, hp: 9000, atk: 26, exp: 420, bw: 30, bh: 40 },
    dark: { name: T('다크 숭숭', 'Dark Soong'), tex: 'dsoong', kind: 'soong', scale: 3.3, hp: 36000, atk: 34, exp: 2400, bw: 32, bh: 42 },
  };

  // 레벨 L → L+1 필요 경험치
  const EXP = [0, 20, 30, 45, 60, 120, 150, 190, 230, 270, 320, 370, 420, 470, 520, 580, 640, 720, 800, 880, 999999];

  const SKILLS = [
    { id: 'atk', key: 'X', name: T('초능력 탄환', 'Psychic Shot'), lv: 1, cd: 400, icon: 0 },
    { id: 'q', key: 'Q', name: T('숭숭 러시', 'Soong Rush'), lv: 2, cd: 3000, icon: 1, desc: T('숭숭 1호가 전방으로 돌진! 3회 타격', 'Soong #1 charges forward! 3 hits') },
    { id: 'w', key: 'W', name: T('숭숭 스매시', 'Soong Smash'), lv: 5, cd: 5000, icon: 2, desc: T('숭숭 3호가 바닥을 내려찍어 주변 광역 피해', 'Soong #3 slams the ground, hitting everything nearby') },
    { id: 'e', key: 'E', name: T('바나나 레인', 'Banana Rain'), lv: 8, cd: 8000, icon: 3, desc: T('숭숭 2호의 바나나 폭격! 2초간 다단히트', 'Soong #2\'s banana barrage! Multi-hit for 2s') },
    { id: 'r', key: 'R', name: T('유나를 지켜라!', 'Protect Yuna!'), lv: 10, cd: 12000, icon: 4, desc: T('숭숭이들이 유나를 지킨다! 체력 12% 회복 + 3초간 피해 감소 + 반격', 'The Soongs guard Yuna! Heal 12% + less damage for 3s + counterattack') },
    { id: 'f', key: 'F', name: T('숭숭 대폭주', 'Soong Stampede'), lv: 15, cd: 15000, icon: 5, desc: T('네 마리가 차례로 돌진! 8회 타격', 'All four charge in turn! 8 hits') },
    { id: 'a', key: 'A', name: T('아가들아, 총집합!', 'Babies, Assemble!'), lv: 18, cd: 0, icon: 6, desc: T('궁극의 분신술! 화면 내 모든 몬스터에게 다단히트', 'The ultimate Clone Art! Multi-hits every monster on screen') },
  ];

  // 화자 정보
  const SPEAKERS = {
    yuna: { name: T('유나', 'Yuna'), portrait: 'p_yuna', color: '#ffd6e8' },
    s1: { name: T('숭숭 1호', 'Soong #1'), portrait: 'p_soong', num: 1, color: '#ffe3b0' },
    s2: { name: T('숭숭 2호', 'Soong #2'), portrait: 'p_soong', num: 2, color: '#ffe3b0' },
    s3: { name: T('숭숭 3호', 'Soong #3'), portrait: 'p_soong', num: 3, color: '#ffe3b0' },
    s4: { name: T('숭숭 4호', 'Soong #4'), portrait: 'p_soong', num: 4, color: '#ffe3b0' },
    all: { name: T('숭숭이들', 'The Soongs'), portrait: 'p_soong', num: 0, color: '#ffe3b0' },
    soong: { name: T('숭숭', 'Soong'), portrait: 'p_soong', num: 0, color: '#ffe3b0' },
    dark: { name: T('다크 숭숭', 'Dark Soong'), portrait: 'p_dsoong', color: '#e0a8ff' },
    guard: { name: T('수호자 숭숭', 'Guardian Soong'), portrait: 'p_soong', crown: true, color: '#fff0a0' },
    giant: { name: T('거대 바나나 슬라임', 'Giant Banana Slime'), portrait: null, color: '#fff0a0' },
    shadow: { name: T('그림자 숭숭', 'Shadow Soong'), portrait: 'p_bsoong', color: '#d8c8f0' },
    sys: { name: T('시스템', 'System'), portrait: null, color: '#9fe8ff' },
  };

  // 대사 [화자, 대사, 번역]
  const D = {
    pro1: [['yuna', '오늘은 뭐 먹지?'], ['yuna', '아, 배고프다.']],
    pro2: [['yuna', '어? 저게 뭐야?']],
    pro3: [['yuna', '맨홀에서 빛이 나는데…?']],
    pro4: [['yuna', '으아아아악!!!']],
    wake1: [['s1', '숭?', '살아 있는 거 맞아?'], ['s2', '숭숭.', '바나나를 먹이면 일어나지 않을까?'], ['s3', '숭숭숭!', '내가 깨워볼게!']],
    wake2: [['yuna', '으으… 여기가 어디야?']],
    wake3: [['yuna', '어? 너희는 뭐야?'], ['all', '숭숭!!!', '전설의 분신술사님!'], ['yuna', '…나?'],
      ['s4', '숭숭숭.', '여기는 숭숭월드입니다.'], ['yuna', '숭숭월드?'], ['s4', '숭숭!', '저희 세계를 구해주세요!'],
      ['yuna', '아니, 나 집에 가야 하는데?'], ['s4', '숭숭숭…', '현실 세계로 돌아가는 문이 닫혀버렸어요.'], ['yuna', '뭐?!'],
      ['s4', '숭숭!', '세 개의 초능력 결정을 모으면 문을 열 수 있어요.'], ['yuna', '그럼 그거 모으면 집에 갈 수 있는 거지?'],
      ['all', '숭숭!!!', '네!'], ['yuna', '하아… 알겠어. 같이 가자, 아가들아.']],
    c1a: [['s4', '숭숭!', '첫 번째 결정은 이 숲에 있어요.'], ['yuna', '생각보다 예쁜 곳인데?'], ['s2', '숭숭숭!!!', '바나나다!!!']],
    c1b: [['yuna', '야! 혼자 가지 마!']],
    c1c: [['s2', '숭!!!', '살려주세요!'], ['yuna', '아 진짜, 시작부터 이러기야?']],
    c1skill: [['yuna', '나 초능력 쓸 수 있는 거 맞지?'], ['s1', '숭숭!', '저희를 불러보세요!'], ['yuna', '아가들아, 나와라!']],
    c1skill2: [['yuna', '오?! 진짜 되잖아!']],
    c1boss: [['s4', '숭숭숭!', '저 몬스터가 첫 번째 결정을 가지고 있어요!'], ['yuna', '쟤를 잡으라고?'], ['s3', '숭숭!!!', '저한테 맡기세요!']],
    c1boss2: [['yuna', '…그냥 다 같이 하자.']],
    c1clear: [['yuna', '해냈다!!!'], ['all', '숭숭숭숭!!!', '해냈다!!!'], ['s2', '숭?', '이제 바나나 먹어도 돼요?'], ['yuna', '너는 진짜 바나나밖에 모르니?']],
    c1clear2: [['sys', '초능력 결정 1/3'], ['yuna', '이제 두 개만 더 모으면 집에 갈 수 있겠다.'], ['s4', '숭숭!', '다음은 숭숭 마을이에요!']],
    c2a: [['yuna', '우와, 너희 집이 다 이렇게 생겼어?'], ['s2', '숭숭!', '저기가 제가 좋아하는 바나나 가게예요!'], ['yuna', '또 바나나야?'], ['s1', '숭…', '그런데 마을이 너무 조용해요.']],
    c2b: [['yuna', '어? 너희랑 똑같이 생겼는데?'], ['s4', '숭숭숭!', '어둠의 기운에 감염된 숭숭이들이에요!'], ['yuna', '그럼 우리가 원래대로 돌려놔야겠네.']],
    c2mid: [['s3', '숭숭!!!', '제가 제일 많이 잡았어요!'], ['s1', '숭.', '아까 넘어진 건 누구였지?'], ['s3', '숭…', '…'], ['yuna', '얘들아, 싸우지 말고 몬스터랑 싸워.']],
    c2boss: [['yuna', '뭐야, 너희보다 엄청 크잖아!'], ['s4', '숭숭!', '어둠의 기운이 뭉쳐서 만들어진 가짜 숭숭이예요!'], ['s3', '숭숭숭!!!', '가짜가 진짜를 이길 수는 없지!'], ['yuna', '좋아. 우리 아가들 실력 좀 보여주자.']],
    c2clear: [['s1', '숭숭!', '마을이 원래대로 돌아왔어요!'], ['yuna', '다행이다.'], ['s2', '숭숭숭!!!', '바나나 가게도 무사해요!'], ['yuna', '그게 제일 중요했지?']],
    c2clear2: [['sys', '초능력 결정 2/3'], ['s4', '숭숭숭.', '마지막 결정은 숭숭성에 있어요.'], ['yuna', '드디어 마지막이네. 가자!']],
    c3a: [['yuna', '여기가 마지막 장소야?'], ['s4', '숭숭.', '원래는 숭숭월드를 지키는 수호자가 살던 곳이에요.'], ['yuna', '원래는?'], ['s1', '숭…', '지금은 어둠에 잠식되어 버렸어요.'],
      ['yuna', '그럼 그 수호자를 구하면 되는 거야?'], ['s4', '숭숭!', '유나님의 분신술이라면 가능해요!'], ['yuna', '나한테 너무 기대하는 거 아니야?'], ['all', '숭숭!!!', '아니에요!'], ['yuna', '알겠어, 알겠어. 끝까지 해보자.']],
    c3ult: [['s4', '숭숭숭!', '이제 저희 네 마리의 힘을 하나로 모을 수 있어요!'], ['yuna', '네 마리 전부 동시에?'], ['all', '숭숭!!!', '네!'], ['yuna', '좋아. 아가들아, 총집합!']],
    c3boss: [['dark', '숭숭숭…', '이곳에 들어온 자는 돌아갈 수 없다.'], ['yuna', '아니, 나 집에 가야 한다니까?'], ['dark', '숭!!!', '그 힘을 내게 넘겨라!'],
      ['s1', '숭숭!!!', '유나님에게 손대지 마!'], ['s2', '숭숭!!!', '우리 바나나도 건드리지 마!'], ['yuna', '지금 바나나 얘기는 왜 하는데!']],
    c3boss2: [['yuna', '아가들아, 마지막이다.'], ['yuna', '가자!!!']],
    c3final: [['yuna', '이제 끝내자!'], ['yuna', '아가들아, 총집합!!!'], ['all', '숭숭숭숭!!!', '총집합!!!']],
    end1: [['guard', '숭숭…', '제가 무슨 짓을 한 거죠?'], ['s4', '숭숭!', '이제 괜찮아요. 유나님이 우리 세계를 구해주셨어요!'], ['yuna', '다행이다. 이제 집에 갈 수 있는 거지?']],
    end2: [['sys', '초능력 결정 3/3']],
    end3: [['s1', '숭숭…', '이제 돌아가실 수 있어요.'], ['yuna', '너희는 같이 안 가?'], ['s4', '숭숭.', '저희는 이 세계에 남아야 해요.'], ['yuna', '아…'],
      ['s2', '숭숭숭…', '같이 바나나 먹어서 즐거웠어요.'], ['s3', '숭숭!', '다음에 또 만나요!'], ['yuna', '너희랑 같이 다니는 거 꽤 재밌었는데.'], ['yuna', '아가들아, 잘 있어.']],
    epi1: [['yuna', '…돌아왔다.'], ['yuna', '꿈은 아니었겠지?']],
    epi2: [['soong', '숭!'], ['yuna', '어?'], ['soong', '숭숭!']],
    epi3: [['yuna', '너희 어떻게 왔어?!'], ['s4', '숭숭숭!', '이제 유나님은 완전한 분신술사니까요!'], ['yuna', '그럼 이제 계속 같이 있을 수 있는 거야?'],
      ['all', '숭숭!!!', '네!'], ['yuna', '좋아. 그럼 바나나 먹으러 갈까?'], ['s2', '숭숭숭숭숭!!!', '바나나아아아!!!'], ['yuna', '역시 너는 바나나밖에 모르지?']],
    home0: [['yuna', '…아니다, 오늘은 일단 집에 가자! 너희한테 우리 집 구경시켜 줄게.'], ['all', '숭숭숭숭!', '유나님 집이다!']],
    home1: [['yuna', '짜잔, 여기가 내 방이야!'], ['s2', '숭숭숭!', '바나나 냄새 나요!'], ['yuna', '앗, 바나나… 다 먹었구나. 금방 사 올게!'], ['yuna', '얌전히 기다려야 해? 아무것도 만지지 말고!'], ['all', '숭숭~!', '네에~!']],
    deco0: [['guard', '숭숭!', '아차, 장식을 아직 다 못 골랐어요!'], ['s4', '숭!', '주인공이 직접 골라 주세요! 케이크, 풍선, 벽 장식!']],
    deco1: [['all', '숭숭숭!', '완벽해요!'], ['yuna', '우리 집이 이렇게 예뻤나?']],
    bd1: [['s4', '숭숭!', '잠깐만요! 유나님한테 보여드릴 게 있어요!'], ['yuna', '응? 뭔데?'], ['s1', '숭숭…', '다 같이 힘을 모아서— 하나, 둘!'], ['all', '숭숭숭숭!!!', '포털 오픈!!!']],
    bd2: [['yuna', '포, 포털?! 숭숭월드로 가는 문이잖아!'], ['s3', '숭!', '쉿! 손님들이 와요!']],
    bd3a: [['giant', '말랑…말랑!', '케이크 배달 왔다! 내가 직접 구웠어!'], ['s2', '숭숭!', '우와, 바나나 케이크다!']],
    bd3b: [['shadow', '…숭.', '방 꾸미기, 꽤 잘했군. …선물도 챙겨 왔다.']],
    bd3c: [['guard', '숭숭!', '늦지 않았죠? 유나님은요?'], ['s4', '숭!', '바나나 사러 갔어요! 곧 와요!']],
    bd4a: [['all', '숭숭숭숭!!!', '서프라이즈! 생일 축하해요!!!'], ['yuna', '꺄악?! 이, 이게 다 뭐야…?!']],
    sp1: [['s4', '숭숭!', '지금이에요! 유나님 오기 전에 방을 꾸며요!'], ['s1', '숭…', '오늘 유나님 생일인 거, 모르는 척하느라 힘들었어요.'], ['s3', '숭!', '먼저 방부터! 테마랑 케이크, 현수막만 고르면 돼요!']],
    sp1b: [['s2', '숭숭!', '이제 우리도 꾸며요! 한 명씩 예쁘게!'], ['s4', '숭!', '저는 멋있게 해 주세요!']],
    sp2: [['all', '숭숭숭!', '완벽해요!'], ['s2', '숭숭!', '촛불도 켜 둘게요! 후후, 안 먹었어요!']],
    sp3: [['s1', '숭숭!', '쉿! 발소리 들려요! 다들 숨어요, 불 꺼요!']],
    sp4: [['yuna', '다녀왔어~ 바나나 사 왔… 어? 왜 이렇게 깜깜해?'], ['yuna', '얘들아? 어디 갔어…?']],
    bd3: [['yuna', '내 생일… 어떻게 알았어?'], ['s4', '숭숭!', '분신은 본체에 대해 다 알거든요!'], ['s3', '숭!', '방은 저희가 직접 꾸몄어요! 어때요?'], ['yuna', '진짜 예쁘다… 너희가 이걸 다 했다고?'], ['s2', '숭숭숭!', '케이크 위 바나나는 제가 올렸어요! 하나도 안 먹었어요! …두 개만 먹었어요!'], ['s1', '숭숭.', '얼른 소원 빌어요. 촛불 끄기 전에요!'], ['yuna', '음… 내 소원은—']],
    bd4: [['yuna', '내년 생일에도, 그 다음 생일에도 너희랑 같이 있는 거!'], ['all', '숭숭!!!', '약속이에요!']],
    bd5: [['yuna', '다 같이 불자! 하나, 둘—'], ['all', '숭숭숭숭!', '셋!!!']],
    bd6: [['s2', '숭숭숭숭숭!!!', '이제 케이크 먹어요!!!'], ['yuna', '역시… 너는 먹는 게 제일 좋지?'], ['all', '숭숭숭숭!', '생일 축하해요, 유나님!'], ['yuna', '고마워, 다들. 최고의 생일이야!']],
    bdp1: [['s4', '숭숭!', '다 같이 사진 찍어요! 포즈는 마음대로 골라요!'], ['yuna', '좋아! 여러 장 찍자!']],
    bdp2: [['yuna', '평생 간직할게. 진짜로.'], ['all', '숭숭!', '저희도요!']],
  };

  // 사냥 중 숭숭이 혼잣말 (말풍선)
  const CHATTER = [
    [1, '숭숭!', '유나님 뒤는 제가 지킬게요!'], [2, '숭…?', '저 슬라임 바나나 맛일까?'], [3, '숭숭숭!', '다음은 제가 잡을래요!'],
    [4, '숭숭.', '발판 위에도 몬스터가 있어요.'], [2, '숭숭숭!', '배고파요…'], [3, '숭!', '방금 거 봤어요?!'],
    [1, '숭.', '3호, 너무 앞서가지 마.'], [4, '숭숭!', '로프는 ↑ 키로 오를 수 있어요.'],
  ];

  // English dialogue: same keys and speakers as D. Soong lines keep their cry (converted by cry()) plus the translation.
  const D_EN = {
    pro1: [['yuna', 'What should I eat today?'], ['yuna', 'Ugh, I\'m hungry.']],
    pro2: [['yuna', 'Huh? What\'s that?']],
    pro3: [['yuna', 'Is that manhole… glowing?']],
    pro4: [['yuna', 'Aaaaaaaah!!!']],
    wake1: [['s1', '숭?', 'Is she still alive?'], ['s2', '숭숭.', 'Maybe a banana would wake her up?'], ['s3', '숭숭숭!', 'I\'ll wake her up!']],
    wake2: [['yuna', 'Ugh… where am I?']],
    wake3: [['yuna', 'Huh? What are you guys?'], ['all', '숭숭!!!', 'The Legendary Clone Master!'], ['yuna', '…Me?'],
      ['s4', '숭숭숭.', 'This is Soong Soong World.'], ['yuna', 'Soong Soong World?'], ['s4', '숭숭!', 'Please save our world!'],
      ['yuna', 'Wait, I need to go home, though?'], ['s4', '숭숭숭…', 'The door back to the real world has closed.'], ['yuna', 'What?!'],
      ['s4', '숭숭!', 'Gather the three Power Crystals and the door will open.'], ['yuna', 'So if I collect them, I can go home?'],
      ['all', '숭숭!!!', 'Yes!'], ['yuna', 'Sigh… fine. Let\'s go together, babies.']],
    c1a: [['s4', '숭숭!', 'The first crystal is in this forest.'], ['yuna', 'It\'s prettier than I expected.'], ['s2', '숭숭숭!!!', 'BANANAS!!!']],
    c1b: [['yuna', 'Hey! Don\'t run off alone!']],
    c1c: [['s2', '숭!!!', 'Help meee!'], ['yuna', 'Seriously? Right from the start?']],
    c1skill: [['yuna', 'I can really use superpowers, right?'], ['s1', '숭숭!', 'Try calling us!'], ['yuna', 'Babies, come out!']],
    c1skill2: [['yuna', 'Oh?! It actually works!']],
    c1boss: [['s4', '숭숭숭!', 'That monster has the first crystal!'], ['yuna', 'You want me to beat that?'], ['s3', '숭숭!!!', 'Leave it to me!']],
    c1boss2: [['yuna', '…Let\'s just all do it together.']],
    c1clear: [['yuna', 'We did it!!!'], ['all', '숭숭숭숭!!!', 'We did it!!!'], ['s2', '숭?', 'Can I eat bananas now?'], ['yuna', 'Do you ever think about anything but bananas?']],
    c1clear2: [['sys', 'Power Crystal 1/3'], ['yuna', 'Just two more and I can go home.'], ['s4', '숭숭!', 'Next up is Soong Soong Village!']],
    c2a: [['yuna', 'Whoa, do all your houses look like this?'], ['s2', '숭숭!', 'That\'s my favorite banana shop!'], ['yuna', 'Bananas again?'], ['s1', '숭…', 'But the village is way too quiet.']],
    c2b: [['yuna', 'Huh? They look just like you guys!'], ['s4', '숭숭숭!', 'Those are Soongs infected by dark energy!'], ['yuna', 'Then we\'d better turn them back to normal.']],
    c2mid: [['s3', '숭숭!!!', 'I beat the most monsters!'], ['s1', '숭.', 'And who tripped earlier?'], ['s3', '숭…', '…'], ['yuna', 'Guys, fight the monsters, not each other.']],
    c2boss: [['yuna', 'What? It\'s way bigger than you guys!'], ['s4', '숭숭!', 'It\'s a fake Soong made of dark energy!'], ['s3', '숭숭숭!!!', 'A fake can never beat the real thing!'], ['yuna', 'Alright. Let\'s show them what my babies can do.']],
    c2clear: [['s1', '숭숭!', 'The village is back to normal!'], ['yuna', 'Phew, thank goodness.'], ['s2', '숭숭숭!!!', 'The banana shop is safe too!'], ['yuna', 'That was the important part, huh?']],
    c2clear2: [['sys', 'Power Crystal 2/3'], ['s4', '숭숭숭.', 'The last crystal is in Soong Castle.'], ['yuna', 'Finally, the last one. Let\'s go!']],
    c3a: [['yuna', 'Is this the last place?'], ['s4', '숭숭.', 'The Guardian of Soong Soong World used to live here.'], ['yuna', 'Used to?'], ['s1', '숭…', 'Now it\'s been swallowed by darkness.'],
      ['yuna', 'So we just have to save the Guardian?'], ['s4', '숭숭!', 'With your Clone Arts, you can do it!'], ['yuna', 'Aren\'t you expecting a bit much from me?'], ['all', '숭숭!!!', 'Not at all!'], ['yuna', 'Okay, okay. Let\'s see it through.']],
    c3ult: [['s4', '숭숭숭!', 'Now we can combine the power of all four of us!'], ['yuna', 'All four of you at once?'], ['all', '숭숭!!!', 'Yes!'], ['yuna', 'Alright. Babies, assemble!']],
    c3boss: [['dark', '숭숭숭…', 'None who enter here may return.'], ['yuna', 'Look, I told you, I need to go home!'], ['dark', '숭!!!', 'Hand that power over to me!'],
      ['s1', '숭숭!!!', 'Don\'t you touch Yuna!'], ['s2', '숭숭!!!', 'Don\'t touch our bananas either!'], ['yuna', 'Why are we talking about bananas right now?!']],
    c3boss2: [['yuna', 'Babies, this is it.'], ['yuna', 'Let\'s go!!!']],
    c3final: [['yuna', 'Let\'s finish this!'], ['yuna', 'Babies, assemble!!!'], ['all', '숭숭숭숭!!!', 'Assemble!!!']],
    end1: [['guard', '숭숭…', 'What… what have I done?'], ['s4', '숭숭!', 'It\'s okay now. Yuna saved our world!'], ['yuna', 'Thank goodness. So I can go home now, right?']],
    end2: [['sys', 'Power Crystal 3/3']],
    end3: [['s1', '숭숭…', 'You can go back now.'], ['yuna', 'You\'re not coming with me?'], ['s4', '숭숭.', 'We have to stay in this world.'], ['yuna', 'Oh…'],
      ['s2', '숭숭숭…', 'Eating bananas with you was fun.'], ['s3', '숭숭!', 'See you again!'], ['yuna', 'Hanging out with you guys was pretty fun.'], ['yuna', 'Take care, babies.']],
    epi1: [['yuna', '…I\'m back.'], ['yuna', 'It wasn\'t a dream… right?']],
    epi2: [['soong', '숭!'], ['yuna', 'Huh?'], ['soong', '숭숭!']],
    epi3: [['yuna', 'How did you get here?!'], ['s4', '숭숭숭!', 'Because now you\'re a true Clone Master!'], ['yuna', 'So we can stay together from now on?'],
      ['all', '숭숭!!!', 'Yes!'], ['yuna', 'Great. Then should we go eat bananas?'], ['s2', '숭숭숭숭숭!!!', 'BANANAAAAA!!!'], ['yuna', 'Of course. All you think about is bananas, huh?']],
    home0: [['yuna', '…Actually, let\'s go home first! I\'ll show you my place.'], ['all', '숭숭숭숭!', 'Yuna\'s house!']],
    home1: [['yuna', 'Ta-da, this is my room!'], ['s2', '숭숭숭!', 'It smells like bananas!'], ['yuna', 'Oh, the bananas… all gone. I\'ll go buy some!'], ['yuna', 'Wait here quietly, okay? Don\'t touch anything!'], ['all', '숭숭~!', 'Okaaay~!']],
    deco0: [['guard', '숭숭!', 'Oops, we haven\'t finished picking the decorations!'], ['s4', '숭!', 'You pick them! Cake, balloons, wall decorations!']],
    deco1: [['all', '숭숭숭!', 'Perfect!'], ['yuna', 'Was my place always this pretty?']],
    bd1: [['s4', '숭숭!', 'Wait! We have something to show you!'], ['yuna', 'Hm? What is it?'], ['s1', '숭숭…', 'All our power together— one, two!'], ['all', '숭숭숭숭!!!', 'Portal, open!!!']],
    bd2: [['yuna', 'A-a portal?! That\'s the door to Soong Soong World!'], ['s3', '숭!', 'Shh! The guests are coming!']],
    bd3a: [['giant', 'Squish… squish!', 'Cake delivery! I baked it myself!'], ['s2', '숭숭!', 'Whoa, a banana cake!']],
    bd3b: [['shadow', '…숭.', 'Nice job on the room. …I brought a present, too.']],
    bd3c: [['guard', '숭숭!', 'We\'re not late, are we? Where\'s Yuna?'], ['s4', '숭!', 'She went to buy bananas! She\'ll be back soon!']],
    bd4a: [['all', '숭숭숭숭!!!', 'Surprise! Happy birthday!!!'], ['yuna', 'Kyaa?! Wh-what is all this…?!']],
    sp1: [['s4', '숭숭!', 'Now\'s our chance! Let\'s decorate before Yuna gets back!'], ['s1', '숭…', 'Pretending we didn\'t know it\'s her birthday was so hard.'], ['s3', '숭!', 'Room first! Just pick a theme, a cake and a banner!']],
    sp1b: [['s2', '숭숭!', 'Now let\'s dress up too! One at a time!'], ['s4', '숭!', 'Make me look cool, please!']],
    sp2: [['all', '숭숭숭!', 'Perfect!'], ['s2', '숭숭!', 'I\'ll light the candles too! Hehe, I didn\'t eat any!']],
    sp3: [['s1', '숭숭!', 'Shh! Footsteps! Everyone hide, lights off!']],
    sp4: [['yuna', 'I\'m home~ I got the bananas… huh? Why is it so dark?'], ['yuna', 'Guys? Where did you go…?']],
    bd3: [['yuna', 'My birthday… how did you know?'], ['s4', '숭숭!', 'Clones know everything about their original!'], ['s3', '숭!', 'We decorated the room ourselves! What do you think?'], ['yuna', 'It\'s so pretty… you guys did all this?'], ['s2', '숭숭숭!', 'I put the bananas on the cake! Didn\'t eat one! …Okay, two!'], ['s1', '숭숭.', 'Quick, make a wish before the candles go out!'], ['yuna', 'Hmm… my wish is—']],
    bd4: [['yuna', 'To be with you guys next birthday, and the one after that!'], ['all', '숭숭!!!', 'It\'s a promise!']],
    bd5: [['yuna', 'Let\'s blow them out together! One, two—'], ['all', '숭숭숭숭!', 'THREE!!!']],
    bd6: [['s2', '숭숭숭숭숭!!!', 'Now let\'s eat cake!!!'], ['yuna', 'Of course… eating is your favorite thing, huh?'], ['all', '숭숭숭숭!', 'Happy birthday, Yuna!'], ['yuna', 'Thank you, everyone. Best birthday ever!']],
    bdp1: [['s4', '숭숭!', 'Let\'s all take a photo! Pick any pose you like!'], ['yuna', 'Great! Let\'s take a bunch!']],
    bdp2: [['yuna', 'I\'ll treasure it forever. Really.'], ['all', '숭숭!', 'Us too!']],
  };

  const CHATTER_EN = [
    [1, '숭숭!', 'I\'ve got your back, Yuna!'], [2, '숭…?', 'Does that slime taste like banana?'], [3, '숭숭숭!', 'I\'ll get the next one!'],
    [4, '숭숭.', 'There are monsters on the platforms too.'], [2, '숭숭숭!', 'I\'m hungry…'], [3, '숭!', 'Did you see that?!'],
    [1, '숭.', '#3, don\'t run too far ahead.'], [4, '숭숭!', 'You can climb ropes with the ↑ key.'],
  ];

  // 숭 → Soong in English: '숭숭!' → 'Soong soong!', four or more → 'Soong-soong-soong-soong!'
  function cry(s) {
    if (LANG !== 'en') return s;
    let first = true;
    return s.replace(/숭+/g, (m) => {
      const w = Array(m.length).fill('soong').join(m.length >= 4 ? '-' : ' ');
      const out = first ? w[0].toUpperCase() + w.slice(1) : w; first = false; return out;
    });
  }
  const DL = LANG === 'en' ? D_EN : D;
  for (const k in DL) DL[k] = DL[k].map((l) => (l.length > 2 || /숭/.test(l[1]) ? [l[0], cry(l[1])].concat(l.slice(2)) : l));
  const CH = (LANG === 'en' ? CHATTER_EN : CHATTER).map((c) => [c[0], cry(c[1]), c[2]]);

  window.DATA = { K, SEG, MAP_W, REGIONS, MOBS, BOSSES, EXP, SKILLS, SPEAKERS, D: DL, CHATTER: CH };
})();
