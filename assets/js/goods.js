/* WONPICK goods catalog: smart filters, time-of-day stock, pickup cart */
(function () {
  'use strict';

  var grid = document.getElementById('goodsGrid');
  var emptyEl = document.getElementById('goodsEmpty');
  var cartBody = document.querySelector('[data-cart-body]');
  var search = document.getElementById('catalogSearch');
  var cartPanel = document.getElementById('cartPanel');
  document.querySelector('.open-cart').onclick = function () { cartPanel.showModal(); };
  document.querySelector('.close-cart').onclick = function () { cartPanel.close(); };
  search.addEventListener('input', renderGoods);
  search.form.onsubmit = function (event) {
    event.preventDefault();
    document.getElementById('catalog').scrollIntoView();
  };
  var filter = 'all';
  var playerFilter = '';
  var sizeFilter = '';

  var CAT = { uniform: '유니폼', marking: '마킹', cheer: '응원용품', goods: '굿즈 / 소품', collab: '콜라보' };
  var CATS = ['uniform', 'cheer', 'goods', 'collab', 'marking'];

  function metaLine(p) {
    if (p.playerPick) return '어센틱, 레플리카 선택';
    if (p.players) return p.players.length > 1 ? p.players.join(', ') + ' ' + p.players.length + '종' : p.players[0] + ' 선수';
    if (p.sizes && p.sizes.length > 1) return p.sizes.join(', ') + ' 사이즈';
    if (p.sizes && p.sizes[0] === '단일') return '단일 구성';
    return '옵션 선택';
  }

  function badgesFor(p, st) {
    var out = [];
    if (p.limited) out.push('<span class="goods-badge">한정 수량</span>');
    if (p.onlineSoldOut) out.push('<span class="goods-badge">온라인 품절</span>');
    if (p.priceNote === '20% 할인') out.push('<span class="goods-badge">20% 할인</span>');
    if (st.state === 'out') out.push('<span class="goods-badge is-out">오늘 품절</span>');
    return out.join('');
  }

  function stockClass(state) {
    return state === 'out' ? 'out' : state === 'low' ? 'low' : state === 'reserve' ? 'reserve' : 'ok';
  }

  function matches(p, skipCat) {
    var term = search.value.replace(/\s/g, '').toLowerCase();
    if (!(p.name + CAT[p.cat]).replace(/\s/g, '').toLowerCase().includes(term)) return false;
    if (!skipCat && filter !== 'all' && p.cat !== filter) return false;
    if (playerFilter) {
      var canMark = p.marking || p.id === 'marking-kit';
      var hasTowel = p.players && p.players.indexOf(playerFilter) >= 0;
      if (!canMark && !hasTowel) return false;
    }
    if (sizeFilter && !(p.sizes && p.sizes.indexOf(sizeFilter) >= 0)) return false;
    return true;
  }

  function updateCounts() {
    var byCat = { all: 0, uniform: 0, cheer: 0, goods: 0, collab: 0, marking: 0 };
    WON.PRODUCTS.forEach(function (p) {
      if (matches(p, true)) byCat[p.cat] += 1;
    });
    byCat.all = CATS.reduce(function (n, c) { return n + byCat[c]; }, 0);
    document.querySelectorAll('[data-cat-count]').forEach(function (el) {
      el.textContent = byCat[el.getAttribute('data-cat-count')] || 0;
    });
    return byCat;
  }

  function renderGoods() {
    var sc = WON.currentScenario();
    var byCat = updateCounts();
    var total = byCat.all;
    var shown = 0;
    grid.innerHTML = '';
    WON.PRODUCTS.forEach(function (p) {
      if (!matches(p)) return;
      shown += 1;
      var eager = shown <= 6;
      var st = WON.stockFor(p, sc.id);
      var card = document.createElement('article');
      card.className = 'goods-card' + (st.state === 'out' ? ' is-out' : '');
      card.id = 'p-' + p.id;
      var alerted = WON.alerts.isAlerted(p.id);
      var actionLabel = st.state === 'out' ? '다음 경기일 예약' : st.state === 'reserve' ? '미리 예약하기' : '옵션 선택';
      card.innerHTML =
        '<div class="goods-art">' +
          '<span class="peek-cat">' + CAT[p.cat] + '</span>' +
          '<div class="goods-badges">' + badgesFor(p, st) + '</div>' +
          WONArt.render(p, { eager: eager }) +
        '</div>' +
        '<div class="goods-body">' +

          '<h3>' + p.name + '</h3>' +
          '<p class="goods-meta">' + metaLine(p) + '</p>' +
          '<div class="goods-price-row">' +
            '<span class="goods-price">' + WON.formatPrice(p.price) + (p.priceNote ? '<i>' + p.priceNote + '</i>' : '') + '</span>' +
            '<span class="stock-tag ' + stockClass(st.state) + '">' + st.label + '</span>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-block" data-open="' + p.id + '">' + actionLabel + '</button>' +
          (st.state === 'out' || st.state === 'reserve'
            ? '<button type="button" class="goods-alert" data-alert="' + p.id + '" aria-pressed="' + (alerted ? 'true' : 'false') + '">' + (alerted ? '입고 알림 신청됨' : '다음 홈경기 입고 알림 받기') + '</button>'
            : '') +
        '</div>';
      grid.appendChild(card);
      card.querySelector('[data-open]').addEventListener('click', function () {
        WONOptions.open(p);
      });
      var alertBtn = card.querySelector('[data-alert]');
      if (alertBtn) {
        alertBtn.addEventListener('click', function () {
          var on = WON.alerts.toggle(p.id);
          alertBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
          alertBtn.textContent = on ? '입고 알림 신청됨' : '다음 홈경기 입고 알림 받기';
          WON.toast(on ? '다음 홈경기 입고 알림을 신청했어요' : '입고 알림을 해제했어요');
        });
      }
    });
    if (emptyEl) emptyEl.hidden = shown > 0;

    var resultEl = document.querySelector('[data-filter-result]');
    if (resultEl) {
      var bits = [];
      if (filter !== 'all') bits.push(CAT[filter]);
      if (playerFilter) bits.push(playerFilter + ' 마킹');
      if (sizeFilter) bits.push(sizeFilter + ' 사이즈');
      resultEl.textContent = bits.length
        ? bits.join(', ') + ' 조건, 결과 ' + shown + '종'
        : '전체 ' + total + '종';
    }

    document.querySelectorAll('[data-scenario]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-scenario') === sc.id ? 'true' : 'false');
    });
    var note = document.querySelector('[data-stock-note]');
    if (note) note.textContent = sc.open ? sc.clock + ' 기준 재고, ' + sc.tag : '비경기일, 다음 경기 예약';
    var catalogTime = document.querySelector('[data-catalog-time]');
    if (catalogTime) catalogTime.textContent = sc.open ? sc.clock + ' 기준' : '비경기일';
    var resetBtn = document.getElementById('filterReset');
    if (resetBtn) resetBtn.hidden = !(search.value || filter !== 'all' || playerFilter || sizeFilter);
  }

  function resetFilters() {
    search.value = '';
    filter = 'all';
    playerFilter = '';
    sizeFilter = '';
    var ps = document.getElementById('filterPlayer');
    var ss = document.getElementById('filterSize');
    if (ps) ps.value = '';
    if (ss) ss.value = '';
    document.querySelectorAll('[data-filter]').forEach(function (x) {
      x.setAttribute('aria-pressed', x.getAttribute('data-filter') === 'all' ? 'true' : 'false');
    });
    renderGoods();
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
    var ps = document.getElementById('filterPlayer');
    if (ps) {
      WON.PLAYERS.forEach(function (p) {
        var opt = document.createElement('option');
        opt.value = p.name;
        opt.textContent = p.no + ' ' + p.name;
        ps.appendChild(opt);
      });
      ps.addEventListener('change', function () {
        playerFilter = ps.value;
        renderGoods();
      });
    }
    var ss = document.getElementById('filterSize');
    if (ss) {
      ss.addEventListener('change', function () {
        sizeFilter = ss.value;
        renderGoods();
      });
    }
    var resetBtn = document.getElementById('filterReset');
    if (resetBtn) resetBtn.addEventListener('click', resetFilters);
    document.querySelectorAll('[data-reset-filter]').forEach(function (b) {
      b.addEventListener('click', resetFilters);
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
      cta.textContent = count === 0 ? '담은 상품이 없어요' : '장충 픽업 예약';
    }

    if (!items.length) {
      cartBody.innerHTML = '<div class="cart-empty"><strong>담아 둔 상품이 없어요.</strong><p>상품을 담으면 수령 시간을 예약하고 픽업 패스 QR을 받아요.</p></div>';
    } else {
      cartBody.innerHTML = '';
      items.forEach(function (item) {
        var p = WON.productById(item.id);
        if (!p) return;
        var key = WON.cart.itemKey(item);
        var row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML =
          '<span class="cart-art">' + WONArt.render(p, { player: item.player }) + '</span>' +
          '<div class="cart-copy">' +
            '<strong>' + p.name + '</strong>' +
            '<span>' + [item.size !== '단일' ? item.size : '', item.player ? item.player + ((item.marking || item.id === 'marking-kit') ? ' 마킹' : ' 선택') : ''].filter(Boolean).join(' / ') + '</span>' +
            '<em class="cart-next' + (item.game === WON.GAME.date ? ' is-now' : '') + '">' + WON.gameByDate(item.game).short + ' 경기 수령' + (WON.cart.isShort(item) ? ' / 재고보다 많이 담았어요' : '') + '</em>' +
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
            if (!WON.cart.setQty(key, item.qty + Number(b.getAttribute('data-qty')))) WON.toast('남은 재고를 모두 담았어요');
          });
        });
        row.querySelector('.cart-remove').addEventListener('click', function () {
          WON.cart.remove(key);
        });
      });
    }

    document.querySelector('[data-catalog-count]').textContent = WON.PRODUCTS.length + '종';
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
          (p.towel ? '<span class="player-towel">응원타월 있음</span>' : '<span class="player-towel is-none">타월 없음</span>') +
          '<button type="button" class="btn btn-outline btn-sm" data-mark="' + p.name + '">마킹 담기</button>' +
        '</div>';
      list.appendChild(li);
      li.querySelector('[data-mark]').addEventListener('click', function () {
        WONOptions.open(WON.productById('auth-home'), { player: p.name, marking: true });
      });
    });
  }

  // 첫 화면의 카테고리와 선수 바로가기
  function fromHash() {
    var c = location.hash.match(/^#cat-(\w+)$/), n = location.hash.match(/^#player-(\d+)$/);
    if (!c && !n) return;
    resetFilters();
    if (c && CAT[c[1]]) document.querySelector('[data-filter="' + c[1] + '"]').click();
    var pl = n && WON.playerByNo(Number(n[1]));
    if (pl) { playerFilter = pl.name; document.getElementById('filterPlayer').value = pl.name; renderGoods(); }
  }

  renderFilters();
  renderGoods();
  fromHash();
  window.addEventListener('hashchange', fromHash);
  renderCart();
  renderPlayers();

  document.querySelectorAll('[data-scenario]').forEach(function (b) {
    b.addEventListener('click', function () {
      WON.setScenario(b.getAttribute('data-scenario'));
    });
  });

  window.addEventListener('won:cart', renderCart);
  window.addEventListener('won:scenario', function () {
    renderGoods();
    renderCart();
  });

  document.querySelector('[data-cart-cta]').addEventListener('click', function (e) {
    if (WON.cart.count() === 0) {
      e.preventDefault();
      WON.toast('먼저 상품을 담아 주세요');
    }
  });

  // Deep links from the zone map and navigation.
  function flashHash() {
    if (location.hash && location.hash.indexOf('#p-') === 0) {
      var target = document.querySelector(location.hash);
      if (target) {
        target.classList.add('is-flash');
        target.scrollIntoView({ block: 'center' });
        window.setTimeout(function () { target.classList.remove('is-flash'); }, 1800);
      }
    }
  }
  flashHash();
  window.addEventListener('hashchange', flashHash);
})();
