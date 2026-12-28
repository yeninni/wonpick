/* WONPICK shared store data, match-day scenario state, and pickup cart. No build step. */
(function () {
  'use strict';

  var SCENARIO_KEY = 'wonpick.scenario';
  var CART_KEY = 'wonpick.cart';
  var ALERT_KEY = 'wonpick.alerts';
  var ORDERS_KEY = 'wonpick.orders';
  var WALLET_KEY = 'wonpick.wallet';

  /* 홈경기 일정. 경기가 끝나면 다음 경기로 자동으로 넘어간다. 새 일정은 여기에만 추가하면 된다. */
  var SCHEDULE = [
    { date: '2026-12-23', time: '19:00', away: '수원 한국전력 빅스톰', awayShort: '한국전력' },
    { date: '2026-12-31', time: '19:00', away: '천안 현대캐피탈 스카이워커스', awayShort: '현대캐피탈' },
    { date: '2027-01-07', time: '19:00', away: 'KB손해보험 스타즈', awayShort: 'KB손해보험' },
    { date: '2027-01-10', time: '14:00', away: '인천 대한항공 점보스', awayShort: '대한항공' }
  ];
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var GAME_LENGTH = 3.5 * 3600 * 1000;

  function startOf(g) { return Date.parse(g.date + 'T' + g.time + ':00+09:00'); }
  function toMin(t) { return Number(t.slice(0, 2)) * 60 + Number(t.slice(3)); }
  function toClock(m) { m = (m + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
  SCHEDULE.forEach(function (g) {
    var m = Number(g.date.slice(5, 7)), d = Number(g.date.slice(8));
    var day = DAYS[new Date(g.date + 'T12:00:00Z').getUTCDay()];
    g.short = m + '.' + d;
    g.label = g.short + ' (' + day + ') ' + g.time;
    g.dateLabel = m + '월 ' + d + '일 ' + day + '요일';
    g.code = g.date.slice(5, 7) + g.date.slice(8);
    g.venue = '서울 장충체육관';
  });
  var UPCOMING = SCHEDULE.filter(function (g) { return startOf(g) + GAME_LENGTH > Date.now(); });
  var GAME = UPCOMING[0] || SCHEDULE[SCHEDULE.length - 1];
  var NEXT_GAME = UPCOMING[1] || null;
  var SEASON_OVER = !UPCOMING.length;

  /* 시나리오는 19:00 경기 기준으로 적고, 낮 경기면 시각을 통째로 옮긴다. */
  var SHIFT = toMin(GAME.time) - toMin('19:00');
  function at(text) {
    return SHIFT ? String(text).replace(/\b\d\d:\d\d\b/g, function (t) { return toClock(toMin(t) + SHIFT); }) : text;
  }
  function gameByDate(date) {
    for (var i = 0; i < SCHEDULE.length; i++) if (SCHEDULE[i].date === date) return SCHEDULE[i];
    return null;
  }

  /* 경기 당일 도착 시간대별 운영 시나리오 */
  var SCENARIOS = {
    pre2: {
      id: 'pre2', order: 0, phase: 'pre', clock: '17:00', open: true,
      label: '경기 2시간 전', short: '2시간 전', tag: '여유',
      avgWait: 2, level: 0,
      summary: '17:00 굿즈존 오픈. 네 구역 모두 여유롭고 첫 픽업 슬롯 17:30부터 열려 있어요.',
      insight: '경기 시작 2시간 전에는 대기가 거의 없어요. 지금 마킹을 접수하면 경기 전에 여유롭게 받아요.',
      zones: {
        uniform: { wait: 2, queue: 1 },
        cheer: { wait: 1, queue: 1 },
        collab: { wait: 2, queue: 1 },
        pickup: { wait: 1, queue: 1 }
      },
      slots: [
        { t: '17:30', left: 12, rec: true },
        { t: '18:00', left: 10 },
        { t: '18:30', left: 8 },
        { t: '19:00', left: 6 },
        { t: '19:30', left: 14 },
        { t: '20:00', left: 12 },
        { t: '20:30', left: 12 },
        { t: '21:00', left: 10 },
        { t: '21:30', left: 8 }
      ]
    },
    pre1: {
      id: 'pre1', order: 1, phase: 'pre', clock: '18:00', open: true,
      label: '경기 1시간 전', short: '1시간 전', tag: '보통',
      avgWait: 5, level: 1,
      summary: '18:00 입장이 시작돼 유니폼 존 대기가 6분까지 올라왔어요. 인기 사이즈는 남은 수량이 적어요.',
      insight: '경기 시작 후(19:30 이후)는 데스크가 한가해요. 지금 예약하고 경기 시작 직후에 받는 편이 빨라요.',
      zones: {
        uniform: { wait: 6, queue: 2 },
        cheer: { wait: 3, queue: 1 },
        collab: { wait: 5, queue: 2 },
        pickup: { wait: 3, queue: 1 }
      },
      slots: [
        { t: '17:30', left: 0, passed: true },
        { t: '18:00', left: 0, passed: true },
        { t: '18:30', left: 3 },
        { t: '19:00', left: 1 },
        { t: '19:30', left: 11, rec: true },
        { t: '20:00', left: 9 },
        { t: '20:30', left: 10 },
        { t: '21:00', left: 8 },
        { t: '21:30', left: 6 }
      ]
    },
    pre30: {
      id: 'pre30', order: 2, phase: 'pre', clock: '18:30', open: true,
      label: '경기 30분 전', short: '30분 전', tag: '혼잡',
      avgWait: 13, level: 3,
      summary: '18:30 피크. 유니폼 존 대기 16분, 써드 유니폼과 선수 타월은 오늘 품절이에요.',
      insight: '온라인 주문이 18:30에 마감돼요. 지금 예약하면 19:30 이후 슬롯으로 피크를 건너뛸 수 있어요.',
      zones: {
        uniform: { wait: 16, queue: 5 },
        cheer: { wait: 9, queue: 3 },
        collab: { wait: 14, queue: 4 },
        pickup: { wait: 11, queue: 4 }
      },
      slots: [
        { t: '17:30', left: 0, passed: true },
        { t: '18:00', left: 0, passed: true },
        { t: '18:30', left: 0, passed: true },
        { t: '19:00', left: 0, reason: '준비 30분이 필요해 마감됐어요' },
        { t: '19:30', left: 9, rec: true },
        { t: '20:00', left: 7 },
        { t: '20:30', left: 8 },
        { t: '21:00', left: 5 },
        { t: '21:30', left: 4 }
      ]
    },
    break: {
      id: 'break', order: 3, phase: 'live', clock: '19:50', open: true,
      label: '세트 간 휴식', short: '세트 휴식', tag: '몰림',
      avgWait: 10, level: 2,
      summary: '19:50 세트 브레이크. 콘세션으로 인파가 몰려 콜라보 존 대기 12분이에요.',
      insight: '휴식 시간에는 현장 구매가 몰려요. 픽업 예약자는 20:30 이후 슬롯을 쓰면 줄을 서지 않아요.',
      zones: {
        uniform: { wait: 11, queue: 4 },
        cheer: { wait: 7, queue: 3 },
        collab: { wait: 12, queue: 4 },
        pickup: { wait: 8, queue: 2 }
      },
      slots: [
        { t: '17:30', left: 0, passed: true },
        { t: '18:00', left: 0, passed: true },
        { t: '18:30', left: 0, passed: true },
        { t: '19:00', left: 0, passed: true },
        { t: '19:30', left: 0, passed: true },
        { t: '20:00', left: 2 },
        { t: '20:30', left: 10, rec: true },
        { t: '21:00', left: 6 },
        { t: '21:30', left: 5 }
      ]
    },
    after: {
      id: 'after', order: 4, phase: 'post', clock: '21:05', open: true,
      label: '경기 종료 후', short: '종료 후', tag: '마감 임박',
      avgWait: 5, level: 1,
      summary: '21:05 경기 종료. 픽업 데스크는 22:00까지 운영하고, 인기 상품은 오늘 재고가 마감됐어요.',
      insight: '종료 후에는 픽업 데스크가 가장 바빠요. 21:30 이후 슬롯으로 예약하면 대기 없이 받아 갈 수 있어요.',
      zones: {
        uniform: { wait: 4, queue: 2 },
        cheer: { wait: 5, queue: 2 },
        collab: { wait: 3, queue: 1 },
        pickup: { wait: 9, queue: 3 }
      },
      slots: [
        { t: '17:30', left: 0, passed: true },
        { t: '18:00', left: 0, passed: true },
        { t: '18:30', left: 0, passed: true },
        { t: '19:00', left: 0, passed: true },
        { t: '19:30', left: 0, passed: true },
        { t: '20:00', left: 0, passed: true },
        { t: '20:30', left: 0, passed: true },
        { t: '21:00', left: 0, passed: true },
        { t: '21:30', left: 5, rec: true },
        { t: '22:00', left: 9 }
      ]
    },
    closed: {
      id: 'closed', order: 5, phase: 'off', clock: '10:00', open: false,
      label: '비경기일', short: '비경기일', tag: '팝업 대기',
      avgWait: 0, level: 0,
      summary: '비경기일에는 굿즈존을 운영하지 않아요. 다음 홈경기는 ' + GAME.label + '이에요.',
      insight: '비경기일에도 온라인으로 미리 예약해 두면 다음 홈경기 당일 픽업 데스크에서 바로 받을 수 있어요.',
      zones: {
        uniform: { wait: 0, queue: 0 },
        cheer: { wait: 0, queue: 0 },
        collab: { wait: 0, queue: 0 },
        pickup: { wait: 0, queue: 0 }
      },
      slots: [
        { t: '17:30', left: 12, next: true, rec: true },
        { t: '18:00', left: 10, next: true },
        { t: '19:30', left: 14, next: true },
        { t: '20:00', left: 12, next: true },
        { t: '21:00', left: 10, next: true }
      ]
    }
  };

  Object.keys(SCENARIOS).forEach(function (id) {
    var sc = SCENARIOS[id];
    ['clock', 'summary', 'insight'].forEach(function (k) { sc[k] = at(sc[k]); });
    sc.slots.forEach(function (sl) { sl.t = at(sl.t); });
  });

  var SCENARIO_ORDER = ['pre2', 'pre1', 'pre30', 'break', 'after'];

  var PLAYERS = [
    { no: 2, name: '한태준', pos: '세터', towel: true },
    { no: 99, name: '김지한', pos: '아웃사이드 히터', towel: true },
    { no: 13, name: '비예나', pos: '아포짓' },
    { no: 20, name: '아라우조', pos: '아포짓' },
    { no: 7, name: '박진우', pos: '미들블로커', role: '부주장' },
    { no: 5, name: '오재성', pos: '리베로' },
    { no: 11, name: '한성정', pos: '아웃사이드 히터' },
    { no: 16, name: '김동영', pos: '아포짓' },
    { no: 6, name: '이승원', pos: '세터', role: '주장' },
    { no: 25, name: '김완종', pos: '미들블로커' }
  ];

  var UNIFORM_SIZES = ['90', '95', '100', '105', '110'];

  var PRODUCTS = [
    {
      id: 'auth-home', name: '26/27 어센틱 홈 유니폼', cat: 'uniform', price: 120000,
      image: 'assets/images/goods/authentic-home.webp', sizes: UNIFORM_SIZES, marking: true,
      desc: '블루 바탕에 민트 포인트, SUPER PLAY 콘셉트의 26/27 홈 어센틱'
    },
    {
      id: 'auth-away', name: '26/27 어센틱 어웨이 유니폼', cat: 'uniform', price: 120000,
      image: 'assets/images/goods/authentic-away.webp', sizes: UNIFORM_SIZES, marking: true,
      desc: '민트 바탕에 핑크 포인트, SUPER FAN 콘셉트의 26/27 어웨이 어센틱'
    },
    {
      id: 'authentic-libero', name: '26/27 어센틱 리베로 유니폼', cat: 'uniform', price: 120000,
      image: 'assets/images/goods/authentic-libero.webp', sizes: UNIFORM_SIZES, marking: true,
      desc: '핑크 바탕에 민트 포인트, 리베로 포지션이 착용하는 26/27 어센틱'
    },
    {
      id: 'third-seoul', name: '26/27 써드 어센틱 메인 유니폼', cat: 'uniform', price: 120000,
      image: 'assets/images/goods/third-authentic-main.webp', sizes: UNIFORM_SIZES, marking: true, limited: true,
      desc: '한강 물결과 장충체육관, 남산서울타워를 담은 SUPER CITY 써드 어센틱'
    },
    {
      id: 'replica-home', name: '26/27 레플리카 홈 유니폼', cat: 'uniform', price: 62000,
      image: 'assets/images/goods/replica-home.webp', sizes: UNIFORM_SIZES, marking: true,
      desc: '경기장에서 가장 많이 보는 26/27 홈 레플리카'
    },
    {
      id: 'replica-away', name: '26/27 레플리카 어웨이 유니폼', cat: 'uniform', price: 62000,
      image: 'assets/images/goods/replica-away.webp', sizes: UNIFORM_SIZES, marking: true,
      desc: '민트 컬러가 도드라지는 26/27 어웨이 레플리카'
    },
    {
      id: 'replica-libero', name: '26/27 레플리카 리베로 유니폼', cat: 'uniform', price: 62000,
      image: 'assets/images/goods/replica-libero.webp', sizes: UNIFORM_SIZES, marking: true,
      desc: '핑크와 민트 조합의 26/27 리베로 레플리카'
    },
    {
      id: 'marking-kit', name: '선수 마킹 패키지', cat: 'marking', price: 20000,
      image: 'assets/images/goods/marking-sheet-home.webp', sizes: ['어센틱', '레플리카'], playerPick: true,
      desc: '등번호와 이름을 새로 부착해 15분 뒤 픽업 데스크에서 찾아가요'
    },
    {
      id: 'photo-marking', name: '25-26 포토 마킹지', cat: 'marking', price: 20000,
      image: 'assets/images/goods/photo-marking.webp', sizes: ['단일'],
      desc: '선수 포토와 등번호를 한 장에 담은 포토 마킹지'
    },
    {
      id: 'cheer-stick', name: '[KOVO] 우리카드 공식 응원봉', cat: 'cheer', price: 45000,
      image: 'assets/images/goods/official-lightstick.webp', sizes: ['단일'],
      desc: 'KOVO와 코팬글로벌이 함께 만든 우리카드 공식 응원봉'
    },
    {
      id: 'knit-muffler', name: '26/27 니트머플러', cat: 'cheer', price: 25000,
      image: 'assets/images/goods/knit-muffler.webp', sizes: ['단일'],
      desc: '경기일 추위를 막는 두꺼운 니트, 한정 수량'
    },
    {
      id: 'emblem-towel', name: '26/27 응원타올', cat: 'cheer', price: 15000,
      image: 'assets/images/goods/fan-towel-2627.webp', sizes: ['단일'],
      desc: '우리카드 우리WON과 SPIKE THE SEOUL을 양면에 담은 응원타올'
    },
    {
      id: 'player-towel', name: '플레이어 응원타월', cat: 'cheer', price: 15000,
      image: 'assets/images/goods/player-towel-taejun.webp', sizes: ['단일'],
      players: ['한태준', '김지한'],
      playerImages: {
        '한태준': 'assets/images/goods/player-towel-taejun.webp',
        '김지한': 'assets/images/goods/player-towel-jihan.webp'
      },
      onlineSoldOut: true,
      desc: 'KOVO 온라인 품절 상품, 경기일 현장 한정 수량'
    },
    {
      id: 'hand-towel', name: '[우리카드] 엠블럼 핸드타월', cat: 'cheer', price: 8000,
      image: 'assets/images/goods/emblem-hand-towel.webp', sizes: ['단일'],
      desc: '가볍게 들고 다니는 엠블럼 소형 타월'
    },
    {
      id: 'hood-zip', name: '26/27 손그림 후드집업', cat: 'goods', price: 69000,
      image: 'assets/images/goods/hand-hoodie.webp', sizes: ['M', 'L', 'XL'], onlineSoldOut: true,
      desc: '스튜디오팡파레 손그림 그래픽 후드집업, 시즌 한정'
    },
    {
      id: 'hand-tee', name: '26/27 손그림 반팔티', cat: 'goods', price: 39000,
      image: 'assets/images/goods/hand-tee.webp', sizes: ['M', 'L', 'XL'],
      desc: '같은 손그림 라인의 반팔 티셔츠'
    },
    {
      id: 'card-wallet', name: '26/27 손그림 맥세이프 카드지갑', cat: 'goods', price: 25000,
      image: 'assets/images/goods/magsafe-wallet.webp', sizes: ['단일'],
      desc: '손그림 패턴을 새긴 맥세이프 카드지갑'
    },
    {
      id: 'stadium-bag', name: '26/27 직관가방', cat: 'goods', price: 64000,
      image: 'assets/images/goods/stadium-bag.webp', sizes: ['단일'],
      desc: '직관 필수품을 한 번에 담는 대용량 더플백'
    },
    {
      id: 'home-keyring', name: '26/27 홈 유니폼 키링', cat: 'goods', price: 12000,
      image: 'assets/images/goods/home-keyring.webp', sizes: ['단일'],
      desc: '홈 유니폼을 미니어처로 재현한 키링'
    },
    {
      id: 'bag-taejun', name: '스트링 백_한태준', cat: 'goods', price: 20000,
      image: 'assets/images/goods/string-bag-taejun.webp', sizes: ['단일'], players: ['한태준'], onlineSoldOut: true,
      desc: '한태준 선수 등번호 2를 넣은 스트링 백'
    },
    {
      id: 'bag-jihan', name: '스트링 백_김지한', cat: 'goods', price: 20000,
      image: 'assets/images/goods/string-bag-jihan.webp', sizes: ['단일'], players: ['김지한'], onlineSoldOut: true,
      desc: '김지한 선수 등번호 99를 넣은 스트링 백'
    },
    {
      id: 'clover-taejun', name: '클로버 키링 (한태준)', cat: 'goods', price: 7500,
      image: 'assets/images/goods/clover-keyring-taejun.webp', sizes: ['단일'], players: ['한태준'],
      desc: '네잎클로버를 담은 한태준 선수 키링'
    },
    {
      id: 'clover-jihan', name: '클로버 키링 (김지한)', cat: 'goods', price: 7500,
      image: 'assets/images/goods/clover-keyring-jihan.webp', sizes: ['단일'], players: ['김지한'], onlineSoldOut: true,
      desc: '네잎클로버를 담은 김지한 선수 키링'
    },
    {
      id: 'mug', name: '26/27 머그컵', cat: 'goods', price: 15900,
      image: 'assets/images/goods/mug-2627.webp', sizes: ['단일'],
      desc: '우리카드 엠블럼을 새긴 네이비 머그컵'
    },
    {
      id: 'compact-mirror', name: '26/27 컴팩트 거울', cat: 'goods', price: 4900,
      image: 'assets/images/goods/compact-mirror.webp', sizes: ['단일'],
      desc: '가방에 넣고 다니기 좋은 원형 컴팩트 거울'
    },
    {
      id: 'powerbank', name: '26/27 보조배터리', cat: 'goods', price: 18000,
      image: 'assets/images/goods/powerbank.webp', sizes: ['단일'],
      desc: '우리카드 로고를 넣은 휴대용 보조배터리'
    },
    {
      id: 'bandana', name: '26/27 반다나', cat: 'goods', price: 18000,
      image: 'assets/images/goods/bandana.webp', sizes: ['단일'],
      desc: '카드의정석2 SUPER 패턴을 담은 반다나'
    },
    {
      id: 'xmas-jersey', name: 'MUSINSA 레플리카 크리스마스 유니폼', cat: 'collab', price: 89000,
      image: 'assets/images/goods/musinsa-xmas-jersey.webp', sizes: UNIFORM_SIZES, marking: true,
      desc: '무신사가 디자인한 서울의 숲 니트 패턴 윈터 유니폼'
    },
    {
      id: 'varsity', name: 'MUSINSA 바시티 자켓', cat: 'collab', price: 151200,
      image: 'assets/images/goods/musinsa-varsity.webp', sizes: ['M', 'L', 'XL'], priceNote: '20% 할인',
      desc: '무신사 콜라보 스쿨룩 바시티 자켓, 정상가 189,000원'
    }
  ];

  /* 사이즈별 현장 재고(예시). 순서는 2시간 전, 1시간 전, 30분 전, 세트 휴식, 종료 후.
     상품 전체 재고와 상태 문구는 전부 이 표에서 계산한다. */
  var PHASES = ['pre2', 'pre1', 'pre30', 'break', 'after'];
  var INVENTORY = {
    'auth-home': { '90': [3, 2, 1, 1, 1], '95': [5, 4, 1, 1, 0], '100': [5, 4, 1, 1, 1], '105': [3, 2, 1, 0, 0], '110': [2, 2, 1, 1, 1] },
    'auth-away': { '90': [2, 2, 1, 1, 1], '95': [3, 3, 1, 1, 1], '100': [3, 3, 1, 1, 0], '105': [2, 2, 1, 1, 1], '110': [2, 1, 1, 0, 0] },
    'authentic-libero': { '90': [2, 1, 1, 1, 1], '95': [2, 2, 1, 0, 0], '100': [2, 2, 1, 1, 1], '105': [2, 1, 1, 1, 0], '110': [1, 1, 0, 0, 0] },
    'third-seoul': { '90': [0, 0, 0, 0, 0], '95': [1, 1, 0, 0, 0], '100': [2, 1, 0, 0, 0], '105': [1, 1, 0, 0, 0], '110': [0, 0, 0, 0, 0] },
    'replica-home': { '90': [4, 3, 2, 2, 1], '95': [6, 5, 3, 2, 2], '100': [7, 6, 2, 1, 1], '105': [5, 4, 2, 2, 1], '110': [4, 4, 2, 2, 2] },
    'replica-away': { '90': [3, 3, 2, 1, 1], '95': [4, 4, 2, 2, 1], '100': [4, 3, 2, 1, 1], '105': [2, 2, 1, 1, 1], '110': [2, 2, 1, 1, 1] },
    'replica-libero': { '90': [2, 2, 1, 1, 1], '95': [3, 2, 1, 1, 0], '100': [3, 2, 2, 1, 1], '105': [2, 2, 1, 1, 1], '110': [1, 1, 1, 1, 1] },
    'photo-marking': { '단일': [20, 16, 8, 6, 4] },
    'cheer-stick': { '단일': [40, 34, 6, 4, 3] },
    'knit-muffler': { '단일': [22, 18, 3, 0, 0] },
    'emblem-towel': { '단일': [34, 30, 11, 8, 6] },
    'player-towel': { '한태준': [4, 2, 0, 0, 0], '김지한': [4, 2, 0, 0, 0] },
    'hand-towel': { '단일': [60, 52, 24, 18, 15] },
    'hood-zip': { 'M': [2, 1, 0, 0, 0], 'L': [2, 1, 0, 0, 0], 'XL': [0, 0, 0, 0, 0] },
    'hand-tee': { 'M': [5, 4, 3, 2, 1], 'L': [5, 4, 2, 2, 1], 'XL': [4, 3, 2, 2, 2] },
    'card-wallet': { '단일': [18, 15, 9, 7, 5] },
    'stadium-bag': { '단일': [8, 5, 2, 1, 0] },
    'home-keyring': { '단일': [28, 24, 9, 6, 4] },
    'bag-taejun': { '단일': [5, 3, 0, 0, 0] },
    'bag-jihan': { '단일': [5, 3, 0, 0, 0] },
    'clover-taejun': { '단일': [16, 12, 7, 5, 3] },
    'clover-jihan': { '단일': [6, 4, 0, 0, 0] },
    'mug': { '단일': [20, 18, 7, 5, 4] },
    'compact-mirror': { '단일': [30, 26, 10, 8, 5] },
    'powerbank': { '단일': [15, 12, 5, 4, 2] },
    'bandana': { '단일': [18, 14, 5, 4, 3] },
    'xmas-jersey': { '90': [1, 1, 0, 0, 0], '95': [2, 2, 0, 0, 0], '100': [3, 2, 1, 1, 0], '105': [2, 2, 0, 0, 0], '110': [1, 1, 0, 0, 0] },
    'varsity': { 'M': [2, 2, 0, 0, 0], 'L': [3, 2, 1, 1, 0], 'XL': [2, 2, 0, 0, 0] }
  };
  var UNIT = { 'photo-marking': '장', 'hood-zip': '벌', 'hand-tee': '벌' };
  var MAX_QTY = 9;

  var ZONES = [
    {
      id: 'uniform', no: '01', short: '유니폼', name: '유니폼 & 마킹 존',
      desc: '26/27 홈, 어웨이, 리베로, 써드 유니폼을 입어 보고 그 자리에서 마킹을 접수해요. 접수한 마킹은 15분 뒤 4번 픽업 데스크에서 찾아가요.',
      rect: { x: 22, y: 26, w: 118, h: 52 }, stand: { x: 78, y: 88 },
      label: { x: 24, y: 28 },
      items: ['auth-home', 'replica-home', 'third-seoul', 'marking-kit'],
      meta: { fitting: '피팅룸 2칸', staff: '스태프 3명', prep: '마킹 15분' }
    },
    {
      id: 'cheer', no: '02', short: '응원용품', name: '응원용품 존',
      desc: '공식 응원봉, 응원타올, 니트머플러, 선수 타월을 한자리에 모았어요. 온라인에서 품절된 선수 타월은 경기일 현장 수량으로만 풀려요.',
      rect: { x: 160, y: 26, w: 118, h: 52 }, stand: { x: 222, y: 88 },
      label: { x: 162, y: 28 },
      items: ['cheer-stick', 'knit-muffler', 'emblem-towel', 'player-towel'],
      meta: { shelf: '진열 5종', staff: '스태프 2명', prep: '바로 수령' }
    },
    {
      id: 'collab', no: '03', short: '콜라보', name: '콜라보 & 손그림 굿즈 존',
      desc: '무신사 윈터 콜렉션과 26/27 손그림 굿즈, 직관가방을 함께 팔아요. 손그림 라인은 시즌 한정 수량이라 경기일마다 빨리 소진돼요.',
      rect: { x: 22, y: 122, w: 118, h: 46 }, stand: { x: 78, y: 116 },
      label: { x: 24, y: 124 },
      items: ['xmas-jersey', 'varsity', 'hood-zip', 'stadium-bag'],
      meta: { shelf: '진열 4종', staff: '스태프 2명', prep: '바로 수령' }
    },
    {
      id: 'pickup', no: '04', short: '픽업', name: '장충 픽업 데스크',
      desc: '온라인으로 예약한 주문을 QR로 확인하고 바로 건네드려요. 마킹 완료 상품도 이곳에서 받아요.',
      rect: { x: 196, y: 120, w: 82, h: 34 }, stand: { x: 237, y: 166 },
      label: { x: 198, y: 122 },
      items: [],
      meta: { counters: '창구 3개', staff: '스태프 3명', prep: '평균 40초' }
    }
  ];

  var LEVELS = [
    { id: 0, label: '여유', color: '#dff3ea' },
    { id: 1, label: '보통', color: '#dbeeff' },
    { id: 2, label: '혼잡', color: '#ffe8c9' },
    { id: 3, label: '매우 혼잡', color: '#ffdcd6' }
  ];

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* private mode: keep the in-memory copy only */
    }
  }

  var savedScenario = read(SCENARIO_KEY, 'pre2');
  var scenario = SCENARIOS[savedScenario] ? savedScenario : 'pre2';
  var cart = read(CART_KEY, []).filter(function (i) { return productById(i.id); }).map(function (i) {
    if (!UPCOMING.some(function (g) { return g.date === i.game; })) i.game = GAME.date;
    delete i.next;
    return i;
  });
  var alerts = read(ALERT_KEY, []);

  function emit(name, detail) {
    try {
      window.dispatchEvent(new CustomEvent(name, { detail: detail }));
    } catch (e) {
      var ev = document.createEvent('CustomEvent');
      ev.initCustomEvent(name, true, true, detail);
      window.dispatchEvent(ev);
    }
  }

  function productById(id) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return null;
  }

  function currentScenario() {
    return SCENARIOS[scenario];
  }

  function setScenario(id) {
    if (!SCENARIOS[id] || id === scenario) return;
    scenario = id;
    write(SCENARIO_KEY, id);
    emit('won:scenario', SCENARIOS[id]);
  }

  function stockFor(product, sc) {
    var id = sc || scenario, i = PHASES.indexOf(id);
    if (i < 0) return { state: 'reserve', label: product.id === 'marking-kit' ? '다음 경기일 접수' : '다음 경기일 수령' };
    var inv = INVENTORY[product.id];
    if (!inv) {
      var w = SCENARIOS[id].zones.uniform.wait;
      return { state: w > 10 ? 'low' : 'ok', label: w <= 2 ? '접수 원활' : '대기 ' + w + '분' };
    }
    var total = Object.keys(inv).reduce(function (n, k) { return n + inv[k][i]; }, 0);
    var unit = UNIT[product.id] || (product.cat === 'uniform' || product.cat === 'collab' ? '벌' : '개');
    if (!total) return { state: 'out', label: '오늘 품절' };
    return { state: total <= 5 ? 'low' : 'ok', label: '재고 ' + total + unit };
  }

  /* 선택지(사이즈나 선수) 하나의 남은 수량. 재고를 따로 세지 않는 경우 null. */
  function sizeStock(product, key, sc) {
    var i = PHASES.indexOf(sc || scenario), inv = INVENTORY[product.id];
    if (i < 0 || !inv || !inv[key]) return null;
    return inv[key][i];
  }

  /* 오늘 품절이면 다음 경기, 아니면 가장 가까운 홈경기에 받는다. */
  function pickupGame(product) {
    return stockFor(product).state === 'out' && NEXT_GAME ? NEXT_GAME : GAME;
  }

  function stockKey(item) {
    var inv = INVENTORY[item.id];
    return inv && inv[item.size] ? item.size : item.player;
  }
  function limitFor(item) {
    if (item.game && item.game !== GAME.date) return MAX_QTY;
    var left = sizeStock({ id: item.id }, stockKey(item));
    return left === null ? MAX_QTY : Math.min(MAX_QTY, left);
  }
  /* 같은 사이즈를 마킹만 다르게 담아도 재고는 함께 줄어든다. */
  function sameStock(a, b) { return a.id === b.id && a.game === b.game && stockKey(a) === stockKey(b); }
  function inCart(item) {
    return cart.reduce(function (n, i) { return n + (sameStock(i, item) ? i.qty : 0); }, 0);
  }
  function roomFor(item) { return Math.max(0, limitFor(item) - inCart(item)); }
  function isShort(item) { return inCart(item) > limitFor(item); }

  function zoneState(zoneId, sc) {
    var s = (sc && SCENARIOS[sc.id] ? sc : currentScenario());
    var z = s.zones[zoneId] || { wait: 0, queue: 0 };
    var levelOf = z.wait <= 1 ? 0 : z.wait <= 5 ? 1 : z.wait <= 10 ? 2 : 3;
    return { wait: s.open ? z.wait : 0, queue: s.open ? z.queue : 0, level: s.open ? levelOf : -1 };
  }

  function levelOfWait(wait) {
    if (wait <= 1) return 0;
    if (wait <= 5) return 1;
    if (wait <= 10) return 2;
    return 3;
  }

  function recommendedSlot(sc) {
    var s = sc || currentScenario();
    var list = s.slots || [];
    for (var i = 0; i < list.length; i++) if (list[i].rec) return list[i];
    for (var j = 0; j < list.length; j++) if (!list[j].passed && list[j].left > 0) return list[j];
    return null;
  }

  function markingPrice() {
    return 20000;
  }

  function itemKey(item) {
    return [item.id, item.size || '-', item.player || '-', item.marking ? 'mk' : '-', item.game].join('__');
  }

  function itemPrice(item) {
    var p = productById(item.id);
    if (!p) return 0;
    return p.price + (item.marking ? markingPrice() : 0);
  }

  function itemLabel(item) {
    var p = productById(item.id);
    if (!p) return '상품';
    var bits = [p.name];
    if (item.size && item.size !== '단일') bits.push(item.size);
    if (item.player) bits.push(item.player + ((item.marking || item.id === 'marking-kit') ? ' 마킹' : ' 선택'));
    return bits.join(' / ');
  }

  function saveCart() { write(CART_KEY, cart); emit('won:cart', cart); }

  /* 재고를 넘으면 담을 수 있는 만큼만 담고, 실제로 담은 수량을 돌려준다. */
  function add(item) {
    var it = {
      id: item.id, size: item.size || '단일', player: item.player || '',
      marking: !!item.marking, game: item.game || GAME.date, qty: 0
    };
    var qty = Math.min(item.qty || 1, roomFor(it));
    if (qty <= 0) return 0;
    var key = itemKey(it);
    var found = cart.filter(function (i) { return itemKey(i) === key; })[0];
    if (!found) { found = it; cart.push(it); }
    found.qty += qty;
    saveCart();
    return qty;
  }

  function remove(key) {
    cart = cart.filter(function (i) { return itemKey(i) !== key; });
    saveCart();
  }

  /* 늘릴 수 없으면 false */
  function setQty(key, qty) {
    var it = cart.filter(function (i) { return itemKey(i) === key; })[0];
    if (!it) return false;
    if (qty > it.qty && roomFor(it) <= 0) return false;
    it.qty = Math.min(MAX_QTY, qty);
    cart = cart.filter(function (i) { return i.qty > 0; });
    saveCart();
    return true;
  }

  function clearGame(date) {
    cart = cart.filter(function (i) { return i.game !== date; });
    saveCart();
  }

  function cartCount() {
    return cart.reduce(function (n, i) { return n + i.qty; }, 0);
  }

  function cartTotal() {
    return cart.reduce(function (n, i) { return n + itemPrice(i) * i.qty; }, 0);
  }

  /* ---------- 예약 ---------- */
  var orders = read(ORDERS_KEY, []);
  function saveOrders() { write(ORDERS_KEY, orders); emit('won:orders', orders); }
  function orderByCode(code) { return orders.filter(function (o) { return o.code === code; })[0] || null; }
  function addOrder(o) { orders.unshift(o); orders = orders.slice(0, 20); saveOrders(); }
  function coinsFor(total) { return Math.min(400, 100 + Math.floor(total / 1000)); }

  /* 코인은 예약 때가 아니라 실제로 받아 갔을 때, 예약마다 한 번만 쌓인다. */
  function completeOrder(code) {
    var o = orderByCode(code);
    if (!o || o.done) return 0;
    o.done = new Date().toISOString();
    var n = coinsFor(o.total);
    saveOrders();
    addCoins(n, '픽업 완료 ' + o.code);
    return n;
  }

  /* ---------- 코인과 선수 컬렉션 ---------- */
  var PLAYER_PRICE = 300;
  var wallet = read(WALLET_KEY, null) || { coins: 100, log: [{ n: 100, why: '첫 방문 선물' }], owned: [], away: [] };
  function saveWallet() { write(WALLET_KEY, wallet); emit('won:wallet', wallet); }
  function addCoins(n, why) {
    wallet.coins += n;
    wallet.log.unshift({ n: n, why: why });
    wallet.log = wallet.log.slice(0, 30);
    saveWallet();
  }
  function playerByNo(no) { return PLAYERS.filter(function (p) { return p.no === no; })[0] || null; }
  function buyPlayer(no) {
    var p = playerByNo(no);
    if (!p || wallet.owned.indexOf(no) >= 0 || wallet.coins < PLAYER_PRICE) return false;
    wallet.owned.push(no);
    addCoins(-PLAYER_PRICE, p.name + ' 선수 영입');
    return true;
  }
  /* 굿즈존에 나오게 하거나 쉬게 한다. 새로 모은 선수는 바로 나온다. */
  function toggleActive(no) {
    var i = wallet.away.indexOf(no);
    if (i >= 0) wallet.away.splice(i, 1); else wallet.away.push(no);
    saveWallet();
    return i >= 0;
  }
  function activePlayers() {
    return wallet.owned.filter(function (no) { return playerByNo(no) && wallet.away.indexOf(no) < 0; });
  }

  function formatPrice(n) {
    return Number(n).toLocaleString('ko-KR') + '원';
  }

  function isAlerted(id) {
    return alerts.indexOf(id) >= 0;
  }

  function toggleAlert(id) {
    if (isAlerted(id)) alerts = alerts.filter(function (x) { return x !== id; });
    else alerts.push(id);
    write(ALERT_KEY, alerts);
    emit('won:alerts', alerts);
    return isAlerted(id);
  }

  var toastTimer = null;
  function toast(message) {
    var el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function playerByName(name) {
    for (var i = 0; i < PLAYERS.length; i++) if (PLAYERS[i].name === name) return PLAYERS[i];
    return null;
  }

  window.WON = {
    GAME: GAME,
    NEXT_GAME: NEXT_GAME,
    UPCOMING: UPCOMING,
    SEASON_OVER: SEASON_OVER,
    gameByDate: gameByDate,
    pickupGame: pickupGame,
    at: at,
    SCENARIOS: SCENARIOS,
    SCENARIO_ORDER: SCENARIO_ORDER,
    PLAYERS: PLAYERS,
    PRODUCTS: PRODUCTS,
    ZONES: ZONES,
    LEVELS: LEVELS,
    currentScenario: currentScenario,
    setScenario: setScenario,
    stockFor: stockFor,
    sizeStock: sizeStock,
    zoneState: zoneState,
    levelOfWait: levelOfWait,
    recommendedSlot: recommendedSlot,
    productById: productById,
    playerByName: playerByName,
    playerByNo: playerByNo,
    markingPrice: markingPrice,
    cart: {
      list: function () { return cart.slice(); },
      add: add,
      remove: remove,
      setQty: setQty,
      clearGame: clearGame,
      room: roomFor,
      isShort: isShort,
      count: cartCount,
      total: cartTotal,
      itemKey: itemKey,
      itemPrice: itemPrice,
      itemLabel: itemLabel
    },
    orders: { list: function () { return orders.slice(); }, get: orderByCode, add: addOrder, complete: completeOrder, coinsFor: coinsFor },
    wallet: { coins: function () { return wallet.coins; }, log: function () { return wallet.log.slice(); } },
    players: {
      price: PLAYER_PRICE, buy: buyPlayer, toggle: toggleActive, active: activePlayers,
      has: function (no) { return wallet.owned.indexOf(no) >= 0; },
      count: function () { return wallet.owned.length; }
    },
    alerts: { isAlerted: isAlerted, toggle: toggleAlert },
    formatPrice: formatPrice,
    toast: toast
  };

  /* 페이지마다 같은 일정, 장바구니 수, 코인을 채운다. */
  var FILL = {
    'game-label': GAME.label, 'game-short': GAME.short, 'game-date': GAME.dateLabel, 'game-away': GAME.awayShort,
    'next-label': NEXT_GAME ? NEXT_GAME.label : '일정 확정 후'
  };
  document.querySelectorAll('[data-game]').forEach(function (el) { el.textContent = FILL[el.getAttribute('data-game')]; });
  document.querySelectorAll('[data-at]').forEach(function (el) { el.textContent = at(el.textContent); });
  function syncChrome() {
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = cartCount(); });
    document.querySelectorAll('[data-coins]').forEach(function (el) { el.textContent = wallet.coins.toLocaleString('ko-KR'); });
  }
  window.addEventListener('won:cart', syncChrome);
  window.addEventListener('won:wallet', syncChrome);
  syncChrome();
})();
