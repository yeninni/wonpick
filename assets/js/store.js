/* WONPICK shared store data, scenario state, and pickup cart. No build step. */
(function () {
  'use strict';

  var SCENARIO_KEY = 'wonpick.scenario';
  var CART_KEY = 'wonpick.cart';

  var GAME = {
    date: '2026-12-19',
    dateLabel: '12월 19일 토요일',
    shortDate: '12.19 SAT',
    time: '14:00',
    venue: '서울 장충체육관',
    home: '우리카드 우리WON',
    away: 'OK저축은행 읏맨'
  };

  var SCENARIOS = {
    calm: {
      id: 'calm',
      label: '경기 2시간 전',
      sub: '여유',
      clock: '12:00',
      open: true,
      avgWait: 2,
      summary: '12:00 기준 네 구역 모두 운영 중, 평균 대기 2분',
      note: '경기 시작 2시간 전, 대기 없이 둘러보기 좋은 시간입니다.',
      slots: [
        { t: '12:30', left: 9 },
        { t: '13:00', left: 7 },
        { t: '13:30', left: 5 },
        { t: '16:30', left: 20, after: true }
      ]
    },
    rush: {
      id: 'rush',
      label: '경기 시작 30분 전',
      sub: '혼잡',
      clock: '13:30',
      open: true,
      avgWait: 13,
      summary: '13:30 기준 유니폼 존 대기 16분, 인기 사이즈 품절 임박',
      note: '경기 직전에는 마킹 접수가 밀립니다. 지금 예약하면 경기 후 픽업이 빠릅니다.',
      slots: [
        { t: '13:30', left: 0, reason: '마킹 준비 30분이 필요해 마감됐습니다' },
        { t: '16:30', left: 18, after: true }
      ]
    },
    closed: {
      id: 'closed',
      label: '비경기일',
      sub: '팝업 대기',
      clock: '10:00',
      open: false,
      avgWait: 0,
      summary: '비경기일, 다음 홈경기 12.19 12:00에 굿즈존이 열립니다',
      note: '경기일이 아니면 현장 판매를 하지 않습니다. 다음 경기 수령으로 미리 예약할 수 있습니다.',
      slots: [
        { t: '12.19 12:30', left: 12, next: true },
        { t: '12.19 13:00', left: 12, next: true },
        { t: '12.19 16:30', left: 20, next: true, after: true }
      ]
    }
  };

  var PLAYERS = [
    { no: 2, name: '한태준', pos: '세터' },
    { no: 99, name: '김지한', pos: '아웃사이드 히터' },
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
    'auth-home': { calm: ['ok', '재고 18벌'], rush: ['low', 'L, XL 1벌'], closed: ['reserve', '다음 경기일 수령'] },
    'auth-away': { calm: ['ok', '재고 12벌'], rush: ['low', 'M, L 1벌'], closed: ['reserve', '다음 경기일 수령'] },
    'third-seoul': { calm: ['low', '재고 4벌'], rush: ['out', '오늘 품절'], closed: ['reserve', '다음 경기일 수령'] },
    'replica-home': { calm: ['ok', '재고 26벌'], rush: ['low', 'XL 2벌'], closed: ['reserve', '다음 경기일 수령'] },
    'replica-away': { calm: ['ok', '재고 15벌'], rush: ['ok', '재고 8벌'], closed: ['reserve', '다음 경기일 수령'] },
    'marking-kit': { calm: ['ok', '접수 원활'], rush: ['low', '대기 16분'], closed: ['reserve', '다음 경기일 접수'] },
    'cheer-stick': { calm: ['ok', '재고 40개'], rush: ['low', '재고 6개'], closed: ['reserve', '다음 경기일 수령'] },
    'knit-muffler': { calm: ['ok', '재고 22개'], rush: ['low', '재고 3개'], closed: ['reserve', '다음 경기일 수령'] },
    'emblem-towel': { calm: ['ok', '재고 34개'], rush: ['ok', '재고 11개'], closed: ['reserve', '다음 경기일 수령'] },
    'player-towel': { calm: ['low', '각 4개'], rush: ['out', '오늘 품절'], closed: ['reserve', '다음 경기일 수령'] },
    'hand-towel': { calm: ['ok', '재고 60개'], rush: ['ok', '재고 24개'], closed: ['reserve', '다음 경기일 수령'] },
    'xmas-jersey': { calm: ['ok', '재고 9벌'], rush: ['low', 'M 1벌'], closed: ['reserve', '다음 경기일 수령'] },
    'varsity': { calm: ['ok', '재고 7벌'], rush: ['low', 'L 1벌'], closed: ['reserve', '다음 경기일 수령'] },
    'phone-case': { calm: ['ok', '오늘 18건'], rush: ['low', '오늘 2건'], closed: ['reserve', '다음 경기일 출력'] }
  };

  var SIZE_STOCK = {
    rush: {
      'auth-home': { '100': 1, '105': 0, '110': 0 },
      'auth-away': { '95': 1, '100': 1, '105': 0, '110': 0 },
      'replica-home': { '105': 2, '110': 0 },
      'xmas-jersey': { '95': 0, '100': 1, '105': 0, '110': 0 }
    },
    closed: {}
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

  var scenario = SCENARIOS[read(SCENARIO_KEY, 'calm')] ? read(SCENARIO_KEY, 'calm') : 'calm';
  var cart = read(CART_KEY, []);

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
    var set = STOCK[product.id] || { calm: ['ok', '재고 있음'], rush: ['ok', '재고 있음'], closed: ['reserve', '다음 경기일 수령'] };
    var row = set[sc || scenario] || set.calm;
    return { state: row[0], label: row[1] };
  }

  function sizeStock(product, size, sc) {
    var map = (SIZE_STOCK[sc || scenario] || {})[product.id];
    if (!map) return null;
    return Object.prototype.hasOwnProperty.call(map, size) ? map[size] : null;
  }

  function markingPrice() {
    return 20000;
  }

  function itemKey(item) {
    return [item.id, item.size || '-', item.player || '-'].join('__');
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

  function formatPrice(n) {
    return Number(n).toLocaleString('ko-KR') + '원';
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
    SCENARIOS: SCENARIOS,
    PLAYERS: PLAYERS,
    PRODUCTS: PRODUCTS,
    ZONES: ZONES,
    currentScenario: currentScenario,
    setScenario: setScenario,
    stockFor: stockFor,
    sizeStock: sizeStock,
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
      itemKey: itemKey,
      itemPrice: itemPrice,
      itemLabel: itemLabel
    },
    formatPrice: formatPrice,
    toast: toast
  };
})();
