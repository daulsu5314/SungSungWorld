// 숭숭이 대모험 - 게임 데이터 (맵, 몬스터, 스킬, 대사)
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
      key: 'forest', chapter: 1, name: '바나나 숲', bg: 'bg_forest', bgm: 'forest', ground: 596 * K,
      platforms: expand([[495, 840, 447], [935, 1277, 337]]),
      ropes: expandRopes([[1250, 337, 596], [520, 447, 596]]),
      mobs: [['slime', 0.6], ['bslime', 0.4]], maxMobs: 11, quota: 30, levelReq: 5,
      boss: 'giant', crystal: 'crystal_g', next: 'village', lv: 'Lv.1~5',
    },
    village: {
      key: 'village', chapter: 2, name: '숭숭 마을', bg: 'bg_village', bgm: 'village', ground: 596 * K,
      platforms: expand([[540, 778, 295], [960, 1298, 345], [1202, 1482, 222], [1580, 1768, 399], [1868, 2092, 307], [1170, 1265, 476], [1122, 1320, 536], [1322, 1405, 516]]),
      ropes: expandRopes([[600, 295, 596], [1700, 399, 596], [1990, 307, 596], [1460, 222, 596]]),
      mobs: [['bsoong', 0.55], ['sslime', 0.45]], maxMobs: 12, quota: 40, levelReq: 10,
      boss: 'shadow', crystal: 'crystal_o', next: 'castle', lv: 'Lv.6~10',
    },
    castle: {
      key: 'castle', chapter: 3, name: '잊혀진 숭숭성', bg: 'bg_castle', bgm: 'castle', ground: 593 * K,
      platforms: expand([[75, 390, 270], [468, 782, 380], [1228, 1503, 334]]),
      ropes: expandRopes([[220, 270, 593], [640, 380, 593], [1300, 334, 593]]),
      mobs: [['hslime', 0.35], ['psoong', 0.4], ['wisp', 0.25]], maxMobs: 13, quota: 50, levelReq: 18,
      boss: 'dark', crystal: 'crystal_p', next: 'ending', lv: 'Lv.11~20',
    },
  };
  const MAP_W = SEG * 3;

  // 몬스터 정의
  const MOBS = {
    slime: { name: '작은 슬라임', tex: 'slime', kind: 'slime', hp: 40, atk: 8, exp: 7, speed: 55, bw: 30, bh: 22 },
    bslime: { name: '바나나 슬라임', tex: 'bslime', kind: 'slime', hp: 62, atk: 10, exp: 10, speed: 60, bw: 32, bh: 24, banana: true },
    bsoong: { name: '검은 숭숭이', tex: 'bsoong', kind: 'soong', hp: 220, atk: 16, exp: 24, speed: 80, bw: 26, bh: 36 },
    sslime: { name: '강화된 슬라임', tex: 'sslime', kind: 'slime', hp: 260, atk: 18, exp: 28, speed: 75, bw: 34, bh: 26 },
    hslime: { name: '그림자 슬라임', tex: 'hslime', kind: 'slime', hp: 460, atk: 26, exp: 60, speed: 80, bw: 36, bh: 28 },
    psoong: { name: '그림자 숭숭이', tex: 'psoong', kind: 'soong', hp: 560, atk: 30, exp: 68, speed: 100, bw: 26, bh: 36 },
    wisp: { name: '어둠의 도깨비불', tex: 'wisp', kind: 'wisp', hp: 400, atk: 24, exp: 62, speed: 70, bw: 26, bh: 28 },
    fake: { name: '가짜 숭숭이', tex: 'bsoong', kind: 'soong', hp: 260, atk: 18, exp: 0, speed: 110, bw: 26, bh: 36 },
    fake2: { name: '가짜 숭숭이', tex: 'psoong', kind: 'soong', hp: 700, atk: 30, exp: 0, speed: 120, bw: 26, bh: 36 },
    mini: { name: '작은 슬라임', tex: 'slime', kind: 'slime', hp: 60, atk: 8, exp: 0, speed: 70, bw: 30, bh: 22 },
  };

  const BOSSES = {
    giant: { name: '거대 바나나 슬라임', tex: 'bslime', kind: 'slime', scale: 3.4, hp: 2800, atk: 16, exp: 150, bw: 34, bh: 26 },
    shadow: { name: '그림자 숭숭', tex: 'bsoong', kind: 'soong', scale: 2.6, hp: 9000, atk: 26, exp: 420, bw: 30, bh: 40 },
    dark: { name: '다크 숭숭', tex: 'dsoong', kind: 'soong', scale: 3.3, hp: 36000, atk: 34, exp: 2400, bw: 32, bh: 42 },
  };

  // 레벨 L → L+1 필요 경험치
  const EXP = [0, 20, 30, 45, 60, 120, 150, 190, 230, 270, 320, 370, 420, 470, 520, 580, 640, 720, 800, 880, 999999];

  const SKILLS = [
    { id: 'atk', key: 'X', name: '초능력 탄환', lv: 1, cd: 400, icon: 0 },
    { id: 'q', key: 'Q', name: '숭숭 러시', lv: 2, cd: 3000, icon: 1, desc: '숭숭 1호가 전방으로 돌진! 3회 타격' },
    { id: 'w', key: 'W', name: '숭숭 스매시', lv: 5, cd: 5000, icon: 2, desc: '숭숭 3호가 바닥을 내려찍어 주변 광역 피해' },
    { id: 'e', key: 'E', name: '바나나 레인', lv: 8, cd: 8000, icon: 3, desc: '숭숭 2호의 바나나 폭격! 2초간 다단히트' },
    { id: 'r', key: 'R', name: '유나를 지켜라!', lv: 10, cd: 12000, icon: 4, desc: '숭숭이들이 유나를 지킨다! 체력 12% 회복 + 3초간 피해 감소 + 반격' },
    { id: 'f', key: 'F', name: '숭숭 대폭주', lv: 15, cd: 15000, icon: 5, desc: '네 마리가 차례로 돌진! 8회 타격' },
    { id: 'a', key: 'A', name: '아가들아, 총집합!', lv: 18, cd: 0, icon: 6, desc: '궁극의 분신술! 화면 내 모든 몬스터에게 다단히트' },
  ];

  // 화자 정보
  const SPEAKERS = {
    yuna: { name: '유나', portrait: 'p_yuna', color: '#ffd6e8' },
    s1: { name: '숭숭 1호', portrait: 'p_soong', num: 1, color: '#ffe3b0' },
    s2: { name: '숭숭 2호', portrait: 'p_soong', num: 2, color: '#ffe3b0' },
    s3: { name: '숭숭 3호', portrait: 'p_soong', num: 3, color: '#ffe3b0' },
    s4: { name: '숭숭 4호', portrait: 'p_soong', num: 4, color: '#ffe3b0' },
    all: { name: '숭숭이들', portrait: 'p_soong', num: 0, color: '#ffe3b0' },
    soong: { name: '숭숭', portrait: 'p_soong', num: 0, color: '#ffe3b0' },
    dark: { name: '다크 숭숭', portrait: 'p_dsoong', color: '#e0a8ff' },
    guard: { name: '수호자 숭숭', portrait: 'p_soong', crown: true, color: '#fff0a0' },
    sys: { name: '시스템', portrait: null, color: '#9fe8ff' },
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
  };

  // 사냥 중 숭숭이 혼잣말 (말풍선)
  const CHATTER = [
    [1, '숭숭!', '유나님 뒤는 제가 지킬게요!'], [2, '숭…?', '저 슬라임 바나나 맛일까?'], [3, '숭숭숭!', '다음은 제가 잡을래요!'],
    [4, '숭숭.', '발판 위에도 몬스터가 있어요.'], [2, '숭숭숭!', '배고파요…'], [3, '숭!', '방금 거 봤어요?!'],
    [1, '숭.', '3호, 너무 앞서가지 마.'], [4, '숭숭!', '로프는 ↑ 키로 오를 수 있어요.'],
  ];

  window.DATA = { K, SEG, MAP_W, REGIONS, MOBS, BOSSES, EXP, SKILLS, SPEAKERS, D, CHATTER };
})();
