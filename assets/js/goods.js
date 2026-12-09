/* WONPICK goods catalog and pickup cart */
(function () {
  'use strict';

  var grid = document.getElementById('goodsGrid');
  var cartBody = document.querySelector('[data-cart-body]');
  var cartPanel = document.getElementById('cartPanel');
  var filter = 'all';

  var CAT = { uniform: '유니폼', marking: '마킹', cheer: '응원용품', collab: '콜라보', custom: '커스텀' };

  function metaLine(p) {
    if (p.id === 'phone-case') return '기종 4종, 현장 출력 20분';
    if (p.cat === 'marking') return '어센틱, 레플리카 선택';
    if (p.players) return p.players.join(', ') + ' 2종';
    if (p.sizes && p.sizes.length > 1) return p.sizes.join(', ') + ' 사이즈';
    if (p.sizes && p.sizes[0] === '단일') return '단일 구성';
    return '옵션 선택';
  }

  function badgesFor(p) {
    var out = [];
    if (p.limited) out.push('<span class="goods-badge">한정 수량</span>');
    if (p.id === 'player-towel') out.push('<span class="goods-badge">온라인 품절</span>');
    if (p.id === 'phone-case') out.push('<span class="goods-badge">현장 출력</span>');
    return out.join('');
  }

  function stockClass(state) {
    return state === 'out' ? 'out' : state === 'low' ? 'low' : state === 'reserve' ? 'reserve' : 'ok';
  }

  function renderGoods() {
    var sc = WON.currentScenario();
    grid.innerHTML = '';
    WON.PRODUCTS.forEach(function (p) {
      if (filter !== 'all' && p.cat !== filter) return;
      var st = WON.stockFor(p, sc.id);
      var card = document.createElement('article');
      card.className = 'goods-card';
      card.id = 'p-' + p.id;
      card.innerHTML =
        '<div class="goods-art">' +
          '<div class="goods-badges">' + badgesFor(p) + '</div>' +
          WONArt.render(p) +
        '</div>' +
        '<div class="goods-body">' +
          '<span class="goods-cat">' + CAT[p.cat] + '</span>' +
          '<h3>' + p.name + '</h3>' +
          '<p class="goods-meta">' + metaLine(p) + '</p>' +
          '<div class="goods-price-row">' +
            '<span class="goods-price">' + WON.formatPrice(p.price) + (p.priceNote ? '<i>' + p.priceNote + '</i>' : '') + '</span>' +
            '<span class="stock-tag ' + stockClass(st.state) + '">' + st.label + '</span>' +
          '</div>' +
          '<button type="button" class="btn btn-outline btn-block" data-open="' + p.id + '">' +
            (st.state === 'out' ? '다음 경기일 예약' : st.state === 'reserve' ? '미리 예약하기' : '옵션 선택') +
          '</button>' +
        '</div>';
      grid.appendChild(card);
      card.querySelector('[data-open]').addEventListener('click', function () {
        WONOptions.open(p);
      });
    });
  }

  function renderFilters() {
    document.querySelectorAll('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-filter');
        document.querySelectorAll('[data-filter]').forEach(function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        renderGoods();
      });
    });
  }

  function renderCart() {
    var items = WON.cart.list();
    var count = WON.cart.count();
    var total = WON.cart.total();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = count; });
    document.querySelectorAll('[data-cart-total]').forEach(function (el) { el.textContent = WON.formatPrice(total); });

    var bar = document.querySelector('[data-cart-bar]');
    if (bar) bar.classList.toggle('is-empty', count === 0);

    var cta = document.querySelector('[data-cart-cta]');
    if (cta) {
      cta.classList.toggle('is-disabled', count === 0);
      cta.setAttribute('aria-disabled', count === 0 ? 'true' : 'false');
      cta.textContent = count === 0 ? '담은 상품이 없습니다' : '장충 픽업 예약';
    }

    if (!items.length) {
      cartBody.innerHTML = '<div class="cart-empty"><strong>담아 둔 상품이 없습니다.</strong><p>상품을 담으면 수령 시간을 예약하고 픽업 코드를 받을 수 있습니다.</p></div>';
    } else {
      cartBody.innerHTML = '';
      items.forEach(function (item) {
        var p = WON.productById(item.id);
        if (!p) return;
        var key = WON.cart.itemKey(item);
        var row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML =
          '<span class="cart-art">' + WONArt.render(p, { number: item.player ? (WON.playerByName(item.player) || {}).no : null, name: item.player }) + '</span>' +
          '<div class="cart-copy">' +
            '<strong>' + p.name + '</strong>' +
            '<span>' + [item.size !== '단일' ? item.size : '', item.player ? item.player + ' 마킹' : ''].filter(Boolean).join(' / ') + '</span>' +
            '<div class="cart-line">' +
              '<div class="mini-qty">' +
                '<button type="button" data-qty="-1" aria-label="수량 줄이기">−</button>' +
                '<output>' + item.qty + '</output>' +
                '<button type="button" data-qty="1" aria-label="수량 늘리기">+</button>' +
              '</div>' +
              '<span class="cart-price">' + WON.formatPrice(WON.cart.itemPrice(item) * item.qty) + '</span>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="cart-remove" aria-label="삭제">삭제</button>';
        cartBody.appendChild(row);
        row.querySelectorAll('[data-qty]').forEach(function (b) {
          b.addEventListener('click', function () {
            WON.cart.setQty(key, item.qty + Number(b.getAttribute('data-qty')));
          });
        });
        row.querySelector('.cart-remove').addEventListener('click', function () {
          WON.cart.remove(key);
        });
      });
    }

    document.querySelector('[data-catalog-count]').textContent = '14종';
    document.querySelector('[data-catalog-time]').textContent = WON.currentScenario().clock + ' 기준';
  }

  function renderPlayers() {
    var list = document.getElementById('playerGrid');
    WON.PLAYERS.forEach(function (p) {
      var li = document.createElement('li');
      li.className = 'player-card';
      li.innerHTML =
        '<div class="player-no">' + p.no + '</div>' +
        '<div class="player-copy">' +
          '<strong>' + p.name + '</strong>' +
          '<span>' + p.pos + (p.role ? ' / ' + p.role : '') + '</span>' +
        '</div>' +
        '<div class="player-foot">' +
          (p.name === '한태준' || p.name === '김지한' ? '<span class="player-towel">응원타월 있음</span>' : '<span class="player-towel is-none">타월 없음</span>') +
          '<button type="button" class="btn btn-outline btn-sm" data-mark="' + p.name + '">마킹 담기</button>' +
        '</div>';
      list.appendChild(li);
      li.querySelector('[data-mark]').addEventListener('click', function () {
        WONOptions.open(WON.productById('auth-home'), { player: p.name, marking: true });
      });
    });
  }

  renderFilters();
  renderGoods();
  renderCart();
  renderPlayers();

  function syncScenario() {
    var sc = WON.currentScenario();
    document.querySelectorAll('[data-scenario]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-scenario') === sc.id ? 'true' : 'false');
    });
    var note = document.querySelector('[data-stock-note]');
    if (note) note.textContent = (sc.open ? sc.clock : '비경기일') + ' 기준 재고';
  }

  document.querySelectorAll('[data-scenario]').forEach(function (b) {
    b.addEventListener('click', function () {
      WON.setScenario(b.getAttribute('data-scenario'));
    });
  });

  window.addEventListener('won:cart', renderCart);
  window.addEventListener('won:scenario', function () {
    renderGoods();
    renderCart();
    syncScenario();
  });
  syncScenario();

  document.querySelector('[data-cart-cta]').addEventListener('click', function (e) {
    if (WON.cart.count() === 0) {
      e.preventDefault();
      WON.toast('먼저 상품을 담아 주세요');
    }
  });

  // Deep links from the zone map and navigation.
  if (location.hash && location.hash.indexOf('#p-') === 0) {
    var target = document.querySelector(location.hash);
    if (target) {
      target.classList.add('is-flash');
      window.setTimeout(function () { target.classList.remove('is-flash'); }, 1800);
    }
  }
})();
