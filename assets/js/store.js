/* WONPICK shared store data, match-day scenario state, and pickup cart. No build step. */
(function () {
  'use strict';

  var SCENARIO_KEY = 'wonpick.scenario';
  var CART_KEY = 'wonpick.cart';
  var ALERT_KEY = 'wonpick.alerts';

  /* 다음 홈경기: 2026-27 V-리그 남자부 12월 23일(수) 19:00, 장충체육관, 한국전력 빅스톰전 */
  var GAME = {
    date: '2026-12-23',
    dateLabel: '12월 23일 수요일',
    shortDate: '12.23 WED',
    time: '19:00',
    openTime: '17:00',
    orderClose: '18:30',
    venue: '서울 장충체육관',
    home: '우리카드 우리WON',
    away: '수원 한국전력 빅스톰',
    awayShort: '한국전력',
    round: '3라운드'
  };

  var HOME_GAMES = [
    { date: '2026-12-23', label: '12.23 (수) 19:00', away: '한국전력 빅스톰', short: '한국전력' },
    { date: '2026-12-31', label: '12.31 (목) 19:00', away: '현대캐피탈 스카이워커스', short: '현대캐피탈' },
    { date: '2027-01-07', label: '1.7 (목) 19:00', away: 'KB손해보험 스타즈', short: 'KB손해보험' },
    { date: '2027-01-10', label: '1.10 (일) 14:00', away: '대한항공 점보스', short: '대한항공' }
  ];

  var NEXT_GAME_LABEL = '12.31 (목) 19:00';

  /* 경기 당일 시간대별 운영 시나리오. 모든 수치는 제안용 시뮬레이션 값입니다. */
  var SCENARIOS = {
    pre2: {
      id: 'pre2', order: 0, phase: 'pre', clock: '17:00', open: true,
      label: '경기 2시간 전', short: '2시간 전', tag: '여유',
      avgWait: 2, level: 0,
      summary: '17:00 굿즈존 오픈. 네 구역 모두 여유롭고 첫 픽업 슬롯 17:30부터 열려 있습니다.',
      insight: '경기 시작 2시간 전에는 대기가 거의 없습니다. 피팅과 마킹을 지금 접수하면 경기 전에 여유롭게 받을 수 있습니다.',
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
      summary: '18:00 입장이 시작되며 유니폼 존 대기가 6분까지 올라왔습니다. 인기 사이즈는 남은 수량이 적습니다.',
      insight: '경기 시작 후 시간대(19:30 이후)는 데스크가 한가합니다. 지금 예약하고 경기 시작 직후에 받는 편이 빠릅니다.',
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
      summary: '18:30 피크. 유니폼 존 대기 16분, 써드 유니폼과 선수 타월은 오늘 품절입니다.',
      insight: '온라인 주문이 18:30에 마감됩니다. 지금 예약하면 19:30 이후 슬롯으로 피크를 건너뛸 수 있습니다.',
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
        { t: '19:00', left: 0, reason: '준비 30분이 필요해 마감됐습니다' },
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
      summary: '19:50 세트 브레이크. 콘세션으로 인파가 몰려 콜라보 존 12분, 응원용품 존 7분입니다.',
      insight: '휴식 시간에는 현장 구매가 몰립니다. 픽업 예약자는 20:30 이후 슬롯을 쓰면 줄을 서지 않습니다.',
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
      summary: '21:05 경기 종료. 픽업 데스크는 22:00까지 연장 운영하고, 인기 상품은 오늘 재고가 마감됐습니다.',
      insight: '종료 후에는 픽업 데스크가 가장 바쁩니다. 21:30 이후 슬롯으로 예약하면 대기 없이 받아 갈 수 있습니다.',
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
      summary: '비경기일에는 팝업 굿즈존을 운영하지 않습니다. 다음 홈경기 12.23 17:00에 열립니다.',
      insight: '비경기일에도 온라인으로 미리 예약해 두면 다음 홈경기 당일 픽업 데스크에서 바로 받을 수 있습니다.',
      zones: {
        uniform: { wait: 0, queue: 0 },
        cheer: { wait: 0, queue: 0 },
        collab: { wait: 0, queue: 0 },
        pickup: { wait: 0, queue: 0 }
      },
      slots: [
        { t: '12.23 17:30', left: 12, next: true, rec: true },
        { t: '12.23 18:00', left: 10, next: true },
        { t: '12.23 19:30', left: 14, next: true },
        { t: '12.23 20:00', left: 12, next: true },
        { t: '12.23 21:00', left: 10, next: true }
      ]
    }
  };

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
    { no: 6, name: '이승원', pos: '세터', role: '주장' }
  ];

  var UNIFORM_SIZES = ['90', '95', '100', '105', '110'];

  var PRODUCTS = [
    {
      id: 'auth-home', name: '26/27 어센틱 홈 유니폼', cat: 'uniform', price: 120000,
      art: 'jersey', colorway: 'home', sizes: UNIFORM_SIZES, marking: true,
      desc: '카드의정석2 SUPER 도트 패턴, 블루와 민트 조합'
    },
    {
      id: 'auth-away', name: '26/27 어센틱 어웨이 유니폼', cat: 'uniform', price: 120000,
      art: 'jersey', colorway: 'away', sizes: UNIFORM_SIZES, marking: true,
      desc: '민트와 레드 조합, 어웨이 경기 착용 모델'
    },
    {
      id: 'third-seoul', name: '26/27 써드 어센틱 서울 유니폼', cat: 'uniform', price: 120000,
      art: 'jersey', colorway: 'third', sizes: UNIFORM_SIZES, marking: true, limited: true,
      desc: '한강 물결과 장충체육관을 담은 the OPUS 시리즈'
    },
    {
      id: 'replica-home', name: '26/27 레플리카 홈 유니폼', cat: 'uniform', price: 62000,
      art: 'jersey', colorway: 'home', sizes: UNIFORM_SIZES, marking: true,
      desc: '경기장에서 가장 많이 보는 홈 레플리카'
    },
    {
      id: 'replica-away', name: '26/27 레플리카 어웨이 유니폼', cat: 'uniform', price: 62000,
      art: 'jersey', colorway: 'away', sizes: UNIFORM_SIZES, marking: true,
      desc: '민트 컬러가 도드라지는 어웨이 레플리카'
    },
    {
      id: 'marking-kit', name: '선수 마킹 패키지', cat: 'marking', price: 20000,
      art: 'number', sizes: ['어센틱', '레플리카'], playerPick: true,
      desc: '등번호와 이름을 새로 부착하고 15분 뒤 데스크에서 찾아갑니다', priceNote: '제안가'
    },
    {
      id: 'cheer-stick', name: '공식 응원봉', cat: 'cheer', price: 45000,
      art: 'stick', sizes: ['단일'],
      desc: '경기장 응원의 기본, 전원 교체 배터리 포함'
    },
    {
      id: 'knit-muffler', name: '26/27 니트머플러', cat: 'cheer', price: 25000,
      art: 'muffler', sizes: ['단일'],
      desc: '경기일 추위를 막는 두꺼운 니트, 한정 수량'
    },
    {
      id: 'emblem-towel', name: '26/27 엠블럼 응원타월', cat: 'cheer', price: 15000,
      art: 'towel', sizes: ['단일'],
      desc: '구단 엠블럼을 크게 넣은 응원타월'
    },
    {
      id: 'player-towel', name: '플레이어 응원타월', cat: 'cheer', price: 15000,
      art: 'towel-player', sizes: ['단일'], players: ['한태준', '김지한'],
      desc: 'KOVO 온라인 품절 상품, 경기일 현장 한정 수량'
    },
    {
      id: 'hand-towel', name: '엠블럼 핸드타월', cat: 'cheer', price: 8000,
      art: 'handtowel', sizes: ['단일'],
      desc: '가볍게 들고 다니는 소형 타월'
    },
    {
      id: 'xmas-jersey', name: '무신사 크리스마스 에디션 유니폼', cat: 'collab', price: 89000,
      art: 'jersey', colorway: 'xmas', sizes: UNIFORM_SIZES, marking: true, priceNote: '예상가',
      desc: '서울의 숲을 니트 패턴으로 담은 윈터 콜렉션'
    },
    {
      id: 'varsity', name: '스파이크 더 서울 바시티 점퍼', cat: 'collab', price: 129000,
      art: 'varsity', sizes: ['M', 'L', 'XL'], priceNote: '예상가',
      desc: '스쿨룩 컨셉, 가슴 와펜과 스냅 버튼'
    },
    {
      id: 'phone-case', name: '픽스팟 커스텀 폰케이스 출력권', cat: 'custom', price: 25000,
      art: 'case', sizes: ['아이폰 15', '아이폰 16', '아이폰 16 Pro', '갤럭시 S25'], priceNote: '예상가',
      desc: '현장에서 20분 안에 출력, 굿즈존 3번 구역'
    }
  ];

  var STOCK = {
    'auth-home': { pre2: ['ok', '재고 18벌'], pre1: ['ok', '재고 14벌'], pre30: ['low', 'L, XL 1벌'], break: ['low', '95, 100 2벌'], after: ['low', '100 3벌'], closed: ['reserve', '다음 경기일 수령'] },
    'auth-away': { pre2: ['ok', '재고 12벌'], pre1: ['ok', '재고 11벌'], pre30: ['low', 'M, L 1벌'], break: ['ok', '재고 6벌'], after: ['ok', '재고 5벌'], closed: ['reserve', '다음 경기일 수령'] },
    'third-seoul': { pre2: ['low', '재고 4벌'], pre1: ['low', '재고 3벌'], pre30: ['out', '오늘 품절'], break: ['out', '오늘 품절'], after: ['out', '오늘 품절'], closed: ['reserve', '다음 경기일 수령'] },
    'replica-home': { pre2: ['ok', '재고 26벌'], pre1: ['ok', '재고 22벌'], pre30: ['low', 'XL 2벌'], break: ['ok', '재고 9벌'], after: ['ok', '재고 7벌'], closed: ['reserve', '다음 경기일 수령'] },
    'replica-away': { pre2: ['ok', '재고 15벌'], pre1: ['ok', '재고 14벌'], pre30: ['ok', '재고 8벌'], break: ['ok', '재고 6벌'], after: ['ok', '재고 5벌'], closed: ['reserve', '다음 경기일 수령'] },
    'marking-kit': { pre2: ['ok', '접수 원활'], pre1: ['ok', '대기 4분'], pre30: ['low', '대기 16분'], break: ['low', '대기 12분'], after: ['ok', '대기 3분'], closed: ['reserve', '다음 경기일 접수'] },
    'cheer-stick': { pre2: ['ok', '재고 40개'], pre1: ['ok', '재고 34개'], pre30: ['low', '재고 6개'], break: ['low', '재고 4개'], after: ['low', '재고 3개'], closed: ['reserve', '다음 경기일 수령'] },
    'knit-muffler': { pre2: ['ok', '재고 22개'], pre1: ['ok', '재고 18개'], pre30: ['low', '재고 3개'], break: ['out', '오늘 품절'], after: ['out', '오늘 품절'], closed: ['reserve', '다음 경기일 수령'] },
    'emblem-towel': { pre2: ['ok', '재고 34개'], pre1: ['ok', '재고 30개'], pre30: ['ok', '재고 11개'], break: ['ok', '재고 8개'], after: ['ok', '재고 6개'], closed: ['reserve', '다음 경기일 수령'] },
    'player-towel': { pre2: ['low', '각 4개'], pre1: ['low', '각 2개'], pre30: ['out', '오늘 품절'], break: ['out', '오늘 품절'], after: ['out', '오늘 품절'], closed: ['reserve', '다음 경기일 수령'] },
    'hand-towel': { pre2: ['ok', '재고 60개'], pre1: ['ok', '재고 52개'], pre30: ['ok', '재고 24개'], break: ['ok', '재고 18개'], after: ['ok', '재고 15개'], closed: ['reserve', '다음 경기일 수령'] },
    'xmas-jersey': { pre2: ['ok', '재고 9벌'], pre1: ['ok', '재고 8벌'], pre30: ['low', 'M 1벌'], break: ['low', 'M 1벌'], after: ['out', '오늘 품절'], closed: ['reserve', '다음 경기일 수령'] },
    'varsity': { pre2: ['ok', '재고 7벌'], pre1: ['ok', '재고 6벌'], pre30: ['low', 'L 1벌'], break: ['low', 'L 1벌'], after: ['out', '오늘 품절'], closed: ['reserve', '다음 경기일 수령'] },
    'phone-case': { pre2: ['ok', '오늘 18건'], pre1: ['ok', '오늘 14건'], pre30: ['low', '오늘 2건'], break: ['low', '오늘 1건'], after: ['out', '오늘 마감'], closed: ['reserve', '다음 경기일 출력'] }
  };

  /* 시간대별 사이즈 잔여. 값이 없는 사이즈는 재고가 충분한 것으로 본다. */
  var SIZE_STOCK = {
    pre30: {
      'auth-home': { '95': 2, '100': 1, '105': 0, '110': 0 },
      'auth-away': { '95': 1, '100': 1, '105': 0, '110': 0 },
      'replica-home': { '95': 4, '100': 3, '105': 2, '110': 0 },
      'xmas-jersey': { '95': 0, '100': 1, '105': 0, '110': 0 }
    },
    break: {
      'auth-home': { '95': 1, '100': 2, '105': 0, '110': 0 },
      'auth-away': { '95': 2, '100': 1, '105': 0, '110': 1 },
      'replica-home': { '95': 1, '100': 1, '105': 1, '110': 0 },
      'xmas-jersey': { '95': 0, '100': 1, '105': 0, '110': 0 }
    },
    after: {
      'auth-home': { '95': 1, '100': 2, '105': 1, '110': 0 },
      'auth-away': { '95': 1, '100': 1, '105': 1, '110': 0 },
      'replica-home': { '95': 1, '100': 2, '105': 1, '110': 1 },
      'xmas-jersey': { '95': 0, '100': 0, '105': 0, '110': 0 }
    }
  };

  var ZONES = [
    {
      id: 'uniform', no: '01', short: '유니폼', name: '유니폼 & 마킹 존',
      desc: '홈, 어웨이, 써드 유니폼을 입어 보고 그 자리에서 마킹을 접수합니다. 접수한 마킹은 15분 뒤 4번 픽업 데스크에서 찾아갑니다.',
      rect: { x: 22, y: 26, w: 118, h: 52 }, stand: { x: 78, y: 88 },
      label: { x: 24, y: 28 },
      items: ['auth-home', 'replica-home', 'third-seoul', 'marking-kit'],
      meta: { fitting: '피팅룸 2칸', staff: '스태프 3명', prep: '마킹 15분' }
    },
    {
      id: 'cheer', no: '02', short: '응원용품', name: '응원용품 존',
      desc: '응원봉, 타월, 머플러를 한자리에 모았습니다. 온라인에서 품절된 선수 타월은 경기일 현장 수량으로만 풀립니다.',
      rect: { x: 160, y: 26, w: 118, h: 52 }, stand: { x: 222, y: 88 },
      label: { x: 162, y: 28 },
      items: ['cheer-stick', 'knit-muffler', 'emblem-towel', 'player-towel'],
      meta: { shelf: '진열 22종', staff: '스태프 2명', prep: '바로 수령' }
    },
    {
      id: 'collab', no: '03', short: '콜라보', name: '콜라보 & 커스텀 존',
      desc: '무신사 윈터 콜렉션과 픽스팟 폰케이스 출력을 함께 운영합니다. 출력 주문은 접수 후 20분이면 완성됩니다.',
      rect: { x: 22, y: 122, w: 118, h: 46 }, stand: { x: 78, y: 116 },
      label: { x: 24, y: 124 },
      items: ['xmas-jersey', 'varsity', 'phone-case'],
      meta: { printer: '출력기 2대', staff: '스태프 2명', prep: '출력 20분' }
    },
    {
      id: 'pickup', no: '04', short: '픽업', name: '장충 픽업 데스크',
      desc: '온라인으로 예약한 주문을 QR로 확인하고 바로 건네드립니다. 마킹 완료 상품과 폰케이스 출력물도 이곳에서 받습니다.',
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
  var cart = read(CART_KEY, []);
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
    var set = STOCK[product.id] || { pre2: ['ok', '재고 있음'], closed: ['reserve', '다음 경기일 수령'] };
    var row = set[sc || scenario] || set.pre2 || ['ok', '재고 있음'];
    return { state: row[0], label: row[1] };
  }

  function sizeStock(product, size, sc) {
    var map = (SIZE_STOCK[sc || scenario] || {})[product.id];
    if (!map) return null;
    return Object.prototype.hasOwnProperty.call(map, size) ? map[size] : null;
  }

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
    return [item.id, item.size || '-', item.player || '-', item.next ? 'next' : 'today'].join('__');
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
    if (item.player) bits.push(item.player + ' 마킹');
    return bits.join(' / ');
  }

  function add(item) {
    var qty = item.qty || 1;
    var key = itemKey(item);
    var found = null;
    for (var i = 0; i < cart.length; i++) if (itemKey(cart[i]) === key) found = cart[i];
    if (found) {
      found.qty = Math.min(9, found.qty + qty);
    } else {
      cart.push({
        id: item.id,
        size: item.size || '단일',
        player: item.player || '',
        marking: !!item.marking,
        next: !!item.next,
        qty: Math.min(9, qty)
      });
    }
    write(CART_KEY, cart);
    emit('won:cart', cart);
  }

  function remove(key) {
    cart = cart.filter(function (i) { return itemKey(i) !== key; });
    write(CART_KEY, cart);
    emit('won:cart', cart);
  }

  function setQty(key, qty) {
    cart.forEach(function (i) {
      if (itemKey(i) === key) i.qty = Math.max(0, Math.min(9, qty));
    });
    cart = cart.filter(function (i) { return i.qty > 0; });
    write(CART_KEY, cart);
    emit('won:cart', cart);
  }

  function clear() {
    cart = [];
    write(CART_KEY, cart);
    emit('won:cart', cart);
  }

  function cartCount() {
    return cart.reduce(function (n, i) { return n + i.qty; }, 0);
  }

  function cartTotal() {
    return cart.reduce(function (n, i) { return n + itemPrice(i) * i.qty; }, 0);
  }

  function hasNextItem() {
    return cart.some(function (i) { return i.next; });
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
    HOME_GAMES: HOME_GAMES,
    NEXT_GAME_LABEL: NEXT_GAME_LABEL,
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
    markingPrice: markingPrice,
    cart: {
      list: function () { return cart.slice(); },
      add: add,
      remove: remove,
      setQty: setQty,
      clear: clear,
      count: cartCount,
      total: cartTotal,
      hasNextItem: hasNextItem,
      itemKey: itemKey,
      itemPrice: itemPrice,
      itemLabel: itemLabel
    },
    alerts: { isAlerted: isAlerted, toggle: toggleAlert },
    formatPrice: formatPrice,
    toast: toast
  };
})();
