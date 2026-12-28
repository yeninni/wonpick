/* WONPICK pickup booking: one booking per home game, QR pass, coins on pickup */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var q = function (s) { return document.querySelector(s); };
  var itemsEl = $('pickupItems'), slotsEl = $('slots'), agree = $('agree'), confirmBtn = $('confirm');
  var selected = null;      // 고른 시간
  var activeGame = null;    // 지금 예약하는 경기 날짜

  /* ---------- 장바구니를 경기별로 나눈다 ---------- */
  function games() {
    var out = [];
    WON.cart.list().forEach(function (i) { if (out.indexOf(i.game) < 0) out.push(i.game); });
    return out.sort();
  }
  function current() {
    var g = games();
    if (g.indexOf(activeGame) < 0) activeGame = g[0] || WON.GAME.date;
    return WON.gameByDate(activeGame);
  }
  function items() { current(); return WON.cart.list().filter(function (i) { return i.game === activeGame; }); }
  function count(list) { return list.reduce(function (n, i) { return n + i.qty; }, 0); }
  function sum(list) { return list.reduce(function (n, i) { return n + WON.cart.itemPrice(i) * i.qty; }, 0); }
  function isMarking(i) { return i.marking || i.id === 'marking-kit'; }

  /* 오늘 경기는 고른 도착 시간의 슬롯, 다음 경기는 하루 전체 슬롯 */
  function slots() {
    var sc = WON.currentScenario();
    return activeGame === WON.GAME.date && sc.open ? sc.slots : WON.SCENARIOS.closed.slots;
  }

  function renderTabs() {
    var g = games(), box = $('gameTabs');
    box.hidden = g.length < 2;
    box.innerHTML = g.length < 2 ? '' : '<p>받는 경기가 달라서 따로 예약해요.</p>' + g.map(function (d) {
      var n = count(WON.cart.list().filter(function (i) { return i.game === d; }));
      return '<button type="button" data-pick-game="' + d + '" aria-pressed="' + (d === activeGame) + '">' + WON.gameByDate(d).label + ' <b>' + n + '개</b></button>';
    }).join('');
  }

  function renderItems() {
    var list = items();
    if (!list.length) {
      itemsEl.innerHTML = '<div class="pickup-empty"><strong>아직 담은 상품이 없어요.</strong>' +
        '<p>굿즈 목록에서 유니폼과 응원용품을 담으면 수령 시간을 예약할 수 있어요.</p>' +
        '<a class="btn btn-outline btn-sm" href="goods.html">굿즈 목록 보기</a></div>';
      return;
    }
    itemsEl.innerHTML = list.map(function (item) {
      var p = WON.productById(item.id), short = WON.cart.isShort(item);
      return '<div class="pickup-item"><span class="pickup-item-art">' + WONArt.render(p, { player: item.player }) + '</span>' +
        '<span class="pickup-item-copy"><strong>' + p.name + '</strong>' +
        '<span>' + [item.size !== '단일' ? item.size : '', '수량 ' + item.qty].filter(Boolean).join(' / ') + '</span>' +
        (item.player ? '<em>' + item.player + (isMarking(item) ? ' 마킹, 준비 15분' : ' 선택') + '</em>' : '') +
        (short ? '<em class="is-short">지금 재고보다 많이 담았어요</em>' : '') + '</span>' +
        '<span class="pickup-item-side"><strong>' + WON.formatPrice(WON.cart.itemPrice(item) * item.qty) + '</strong>' +
        '<button type="button" class="item-less" data-less="' + WON.cart.itemKey(item) + '" data-to="' + (item.qty - 1) + '">' + (item.qty > 1 ? '1개 빼기' : '삭제') + '</button></span></div>';
    }).join('');
  }

  function renderSlots() {
    var list = slots();
    if (!list.some(function (s) { return s.t === selected && s.left > 0 && !s.passed; })) selected = null;
    slotsEl.innerHTML = list.map(function (s) {
      var off = s.passed || s.left <= 0;
      var load = s.left >= 9 ? '여유' : s.left >= 5 ? '보통' : '혼잡';
      return '<button type="button" class="slot' + (s.rec ? ' is-rec' : '') + '" data-slot="' + s.t + '" aria-pressed="' + (selected === s.t) + '"' +
        (off ? ' disabled' : ' data-load="' + (load === '여유' ? 'calm' : load === '보통' ? 'mid' : 'busy') + '"') + '>' +
        (s.rec ? '<em class="slot-rec">추천</em>' : '') + '<b>' + s.t + '</b><span>' + (s.passed ? '지난 시간' : off ? '마감' : load + ' ' + s.left) + '</span></button>';
    }).join('');
    var g = current(), sc = WON.currentScenario();
    var rec = list.filter(function (s) { return s.rec; })[0];
    $('slotNote').textContent = (rec ? '추천 픽업 시간은 ' + rec.t + '예요. ' : '') +
      (activeGame === WON.GAME.date ? sc.insight : g.dateLabel + ' ' + g.awayShort + '전 당일에 받아요.');
    var mc = count(items().filter(isMarking));
    $('prepNote').textContent = mc ? '마킹 ' + mc + '건, 준비 30분 포함' : '준비 30분 포함';
  }

  function setStep(n) {
    document.querySelectorAll('[data-step]').forEach(function (el) {
      var k = Number(el.getAttribute('data-step'));
      el.classList.toggle('is-active', k === n);
      el.classList.toggle('is-done', k < n);
      if (k === n) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
    });
  }

  function renderSummary() {
    var list = items(), n = count(list), g = current(), total = sum(list);
    var short = list.some(WON.cart.isShort);
    q('[data-sum-game]').textContent = g.label;
    q('[data-sum-items]').textContent = n + '개';
    q('[data-sum-slot]').textContent = selected || '선택 전';
    q('[data-sum-total]').textContent = WON.formatPrice(total);
    q('[data-sum-coins]').textContent = n ? '+' + WON.orders.coinsFor(total) : '0';
    confirmBtn.disabled = !(n && selected && agree.checked && !short);
    confirmBtn.textContent = !n ? '상품을 담아 주세요' : short ? '재고에 맞게 수량을 줄여 주세요' : !selected ? '수령 시간을 골라 주세요' : !agree.checked ? '확인란에 체크해 주세요' : '예약 확정';
    if (!$('chooseView').hidden) setStep(n ? 2 : 1);
  }

  function renderOrders() {
    var list = WON.orders.list();
    $('myOrders').hidden = !list.length || $('chooseView').hidden;
    $('orderLinks').innerHTML = list.slice(0, 5).map(function (o) {
      var g = WON.gameByDate(o.game);
      return '<a href="#p=' + encode(o) + '"><span><b>' + (g ? g.short : '') + ' ' + o.slot + '</b> ' + o.code + '</span><em class="' + (o.done ? 'is-done' : '') + '">' + (o.done ? '수령 완료' : '픽업 대기') + '</em></a>';
    }).join('');
  }

  function render() { current(); renderTabs(); renderItems(); renderSlots(); renderSummary(); renderOrders(); }

  /* ---------- 패스: 예약 내용을 링크에 담아 다른 폰에서도 열린다 ---------- */
  function encode(o) {
    var raw = JSON.stringify([o.code, o.game, o.slot, o.lines.map(function (l) {
      var pl = WON.playerByName(l.player);
      return [l.id, l.size === '단일' ? 0 : l.size, pl ? pl.no : 0, l.marking ? 1 : 0, l.qty];
    })]);
    return btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(str) {
    try {
      var a = JSON.parse(decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/')))));
      if (!/^WON-\d{4}-\d{4}$/.test(a[0]) || !WON.gameByDate(a[1]) || !/^\d\d:\d\d$/.test(a[2])) return null;
      var lines = a[3].map(function (l) {
        var p = WON.productById(l[0]), pl = WON.playerByNo(l[2]);
        if (!p || !(l[4] >= 1 && l[4] <= 9)) throw 0;
        var size = l[1] ? String(l[1]) : '단일';
        if (p.sizes.indexOf(size) < 0) throw 0;
        return { id: p.id, size: size, player: pl ? pl.name : '', marking: !!l[3], qty: Number(l[4]) };
      });
      if (!lines.length) return null;
      return { code: a[0], game: a[1], slot: a[2], lines: lines, total: sum(lines) };
    } catch (e) { return null; }
  }

  function showPass(o, hash) {
    var mine = WON.orders.get(o.code), g = WON.gameByDate(o.game), done = !!(mine && mine.done);
    q('[data-ticket-lead]').textContent = g.dateLabel + ' ' + g.time + ' ' + g.awayShort + '전, 장충체육관 1층 로비 픽업 데스크';
    q('[data-ticket-slot]').textContent = o.slot;
    q('[data-ticket-items]').textContent = count(o.lines) + '개';
    q('[data-ticket-total]').textContent = WON.formatPrice(o.total);
    $('ticketCode').textContent = o.code;
    $('ticketLines').innerHTML = o.lines.map(function (l) {
      return '<li><span>' + WON.cart.itemLabel(l) + '</span><b>' + l.qty + '개</b></li>';
    }).join('');
    q('.pass-status').textContent = done ? '수령 완료' : mine ? '픽업 대기' : '예약 확인';
    q('.pass').classList.toggle('is-done', done);
    q('[data-ticket-eyebrow]').textContent = mine ? 'RESERVATION CONFIRMED' : 'PASS CHECK';
    q('[data-ticket-title]').textContent = done ? '픽업을 마쳤어요' : mine ? '장충 픽업 데스크에서 받아 가세요' : '이 예약을 확인했어요';
    $('coinBox').hidden = !mine;
    $('completeBtn').hidden = done;
    q('[data-pass-coins]').textContent = done ? WON.orders.coinsFor(o.total) + '코인을 받았어요' : '받아 가면 ' + WON.orders.coinsFor(o.total) + '코인';
    $('collectionLink').hidden = !done;
    $('completeBtn').onclick = function () {
      var n = WON.orders.complete(o.code);
      if (n) WON.toast(n + '코인을 받았어요. 선수를 모아 보세요');
      showPass(o, hash);
    };
    $('markingLink').hidden = !(mine && !done && o.game === WON.GAME.date && o.lines.some(isMarking));
    var left = count(WON.cart.list());
    $('newOrder').textContent = left ? '남은 ' + left + '개 예약하기' : '새 예약 시작';
    var url = location.href.split('#')[0].split('?')[0] + '#p=' + hash, box = $('qrBox');
    try {
      var qr = qrcode(0, 'L');
      qr.addData(url); qr.make();
      box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } catch (e) { box.textContent = 'QR을 만들지 못했어요. 예약 번호를 보여 주세요.'; }
    $('chooseView').hidden = true;
    $('phaseBar').hidden = true;
    $('ticketView').hidden = false;
    $('myOrders').hidden = true;
    setStep(3);
    window.scrollTo(0, 0);
  }

  function route() {
    var m = location.hash.match(/^#p=([\w-]+)$/), o = m && decode(m[1]);
    if (o) { showPass(o, m[1]); return; }
    if (m) WON.toast('예약 정보를 읽을 수 없는 QR이에요');
    $('chooseView').hidden = false;
    $('phaseBar').hidden = false;
    $('ticketView').hidden = true;
    render();
  }

  function newCode() {
    var code;
    do { code = 'WON-' + current().code + '-' + Math.floor(1000 + Math.random() * 9000); } while (WON.orders.get(code));
    return code;
  }

  confirmBtn.addEventListener('click', function () {
    if (confirmBtn.disabled) return;
    var list = items();
    var o = {
      code: newCode(), game: activeGame, slot: selected, total: sum(list), at: new Date().toISOString(),
      lines: list.map(function (i) { return { id: i.id, size: i.size, player: i.player, marking: i.marking, qty: i.qty }; })
    };
    WON.orders.add(o);
    var date = activeGame;
    selected = null; agree.checked = false;
    location.hash = 'p=' + encode(o);
    WON.cart.clearGame(date);
  });
  $('newOrder').addEventListener('click', function () { history.pushState(null, '', location.pathname); route(); window.scrollTo(0, 0); });
  slotsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-slot]');
    if (!b || b.disabled) return;
    selected = b.getAttribute('data-slot');
    renderSlots(); renderSummary();
    slotsEl.querySelector('[data-slot="' + selected + '"]').focus();
  });
  $('gameTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick-game]');
    if (b) { activeGame = b.getAttribute('data-pick-game'); selected = null; render(); }
  });
  itemsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-less]');
    if (b) WON.cart.setQty(b.getAttribute('data-less'), Number(b.getAttribute('data-to')));
  });
  agree.addEventListener('change', renderSummary);

  function syncPhase() {
    var sc = WON.currentScenario();
    document.querySelectorAll('[data-scenario]').forEach(function (x) {
      x.setAttribute('aria-pressed', String(x.getAttribute('data-scenario') === sc.id));
    });
    q('[data-phase-note]').textContent = sc.open ? sc.clock + ' 기준, ' + sc.tag : '비경기일';
  }
  document.querySelectorAll('[data-scenario]').forEach(function (b) {
    b.addEventListener('click', function () { WON.setScenario(b.getAttribute('data-scenario')); });
  });
  window.addEventListener('won:scenario', function () { syncPhase(); if (!$('chooseView').hidden) render(); });
  window.addEventListener('won:cart', function () { if (!$('chooseView').hidden) render(); });
  window.addEventListener('hashchange', route);

  syncPhase();
  route();
})();
