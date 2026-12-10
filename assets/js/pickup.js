/* WONPICK pickup booking flow */
(function () {
  'use strict';

  var itemsEl = document.getElementById('pickupItems');
  var slotsEl = document.getElementById('slots');
  var slotNote = document.getElementById('slotNote');
  var prepNote = document.getElementById('prepNote');
  var agree = document.getElementById('agree');
  var confirmBtn = document.getElementById('confirm');
  var selectedSlot = null;
  var order = null;

  var sc = WON.currentScenario();

  function markingCount() {
    return WON.cart.list().filter(function (i) { return i.marking || i.id === 'marking-kit'; })
      .reduce(function (n, i) { return n + i.qty; }, 0);
  }

  function renderItems() {
    var items = WON.cart.list();
    if (!items.length) {
      itemsEl.innerHTML = '<div class="pickup-empty"><strong>아직 담은 상품이 없습니다.</strong>' +
        '<p>굿즈 목록에서 유니폼과 응원용품을 담으면 수령 시간을 예약할 수 있습니다.</p>' +
        '<a class="btn btn-outline btn-sm" href="goods.html">굿즈 목록 보기</a></div>';
      return;
    }
    itemsEl.innerHTML = '';
    items.forEach(function (item) {
      var p = WON.productById(item.id);
      if (!p) return;
      var row = document.createElement('div');
      row.className = 'pickup-item';
      row.innerHTML =
        '<span class="pickup-item-art">' + WONArt.render(p, { number: item.player ? (WON.playerByName(item.player) || {}).no : null, name: item.player }) + '</span>' +
        '<span class="pickup-item-copy"><strong>' + p.name + '</strong>' +
          '<span>' + [item.size !== '단일' ? item.size : '', '수량 ' + item.qty].filter(Boolean).join(' / ') + '</span>' +
          (item.player ? '<em>' + item.player + ' 마킹, 준비 15분</em>' : '') +
        '</span>' +
        '<span class="pickup-item-side"><strong>' + WON.formatPrice(WON.cart.itemPrice(item) * item.qty) + '</strong><span>' + (p.cat === 'custom' ? '현장 출력' : '픽업 가능') + '</span></span>';
      itemsEl.appendChild(row);
    });
  }

  function renderSlots() {
    sc = WON.currentScenario();
    slotsEl.innerHTML = '';
    var available = 0;
    (sc.slots || []).forEach(function (s) {
      var disabled = !s.left || s.left <= 0;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      b.setAttribute('aria-pressed', selectedSlot === s.t ? 'true' : 'false');
      b.disabled = disabled;
      b.innerHTML = '<b>' + s.t + '</b><span>' + (disabled ? (s.reason ? '마감' : '마감') : (s.next ? '다음 경기일, 잔여 ' + s.left : '잔여 ' + s.left)) + '</span>';
      b.addEventListener('click', function () {
        selectedSlot = s.t;
        renderSlots();
        updateSummary();
      });
      slotsEl.appendChild(b);
      if (!disabled) available++;
    });

    if (!available) {
      slotNote.textContent = (sc.slots && sc.slots[0] && sc.slots[0].reason) ? sc.slots[0].reason + ' 다른 시간을 선택해 주세요.' : '지금은 예약할 수 있는 시간이 없습니다.';
    } else if (sc.id === 'rush') {
      slotNote.textContent = '경기 시작 30분 전에는 마킹 준비가 끝나지 않습니다. 지금 예약하면 경기 종료 후 16:30에 바로 받습니다.';
    } else if (sc.id === 'closed') {
      slotNote.textContent = '비경기일에는 픽업 데스크를 운영하지 않습니다. 다음 홈경기 ' + WON.GAME.dateLabel + ' 수령으로 미리 예약합니다.';
    } else {
      slotNote.textContent = '선택한 시간 30분 전부터 데스크에서 상품을 준비합니다. 경기 시작 전에 여유 있게 받아 가세요.';
    }

    var mc = markingCount();
    prepNote.textContent = mc ? '마킹 ' + mc + '건, 준비 30분 반영' : '준비 30분 반영';

    var stillThere = (sc.slots || []).some(function (s) { return s.t === selectedSlot && s.left > 0; });
    if (!stillThere) selectedSlot = null;
  }

  function updateSummary() {
    var count = WON.cart.count();
    document.querySelector('[data-sum-items]').textContent = count + '건';
    document.querySelector('[data-sum-slot]').textContent = selectedSlot || '선택 전';
    document.querySelector('[data-sum-total]').textContent = WON.formatPrice(WON.cart.total());
    confirmBtn.disabled = !(count > 0 && selectedSlot && agree.checked);

    var step2 = document.querySelector('[data-step="2"]');
    var step1 = document.querySelector('[data-step="1"]');
    step1.classList.toggle('is-active', count === 0);
    step1.classList.toggle('is-done', count > 0);
    step2.classList.toggle('is-active', count > 0 && !selectedSlot);
    step2.classList.toggle('is-done', !!selectedSlot && count > 0);
  }

  function makeCode() {
    var n = Math.floor(1000 + Math.random() * 9000);
    var d = WON.GAME.date.slice(5, 7) + WON.GAME.date.slice(8, 10);
    return 'WON-' + d + '-' + n;
  }

  function drawQr(code) {
    var box = document.getElementById('qrBox');
    box.innerHTML = '';
    try {
      var url = location.href.split('?')[0].split('#')[0] + '?order=' + encodeURIComponent(code);
      var qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } catch (e) {
      box.innerHTML = '<span style="font-size:10px;color:#8b949f">QR 생성 실패</span>';
    }
  }

  function confirm() {
    if (confirmBtn.disabled) return;
    var hasMarking = WON.cart.list().some(function (i) { return i.marking || i.id === 'marking-kit'; });
    order = {
      code: makeCode(),
      slot: selectedSlot,
      items: WON.cart.count(),
      total: WON.cart.total(),
      at: new Date().toISOString()
    };
    document.querySelector('[data-ticket-slot]').textContent = selectedSlot;
    document.querySelector('[data-ticket-items]').textContent = order.items + '건';
    document.querySelector('[data-ticket-total]').textContent = WON.formatPrice(order.total);
    document.getElementById('ticketCode').textContent = order.code;
    drawQr(order.code);

    document.getElementById('chooseView').hidden = true;
    var view = document.getElementById('ticketView');
    view.hidden = false;
    document.querySelector('[data-step="3"]').classList.add('is-active');
    document.querySelector('[data-step="1"]').classList.remove('is-active');
    document.querySelector('[data-step="2"]').classList.remove('is-active');
    document.querySelector('[data-step="1"]').classList.add('is-done');
    document.querySelector('[data-step="2"]').classList.add('is-done');
    var mkLink = document.getElementById('markingLink');
    if (mkLink) mkLink.hidden = !hasMarking;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    WON.cart.clear();
  }

  document.getElementById('newOrder').addEventListener('click', function () {
    document.getElementById('ticketView').hidden = true;
    document.getElementById('chooseView').hidden = false;
    document.querySelector('[data-step="3"]').classList.remove('is-active');
    document.querySelector('[data-step="1"]').classList.add('is-active');
    document.querySelector('[data-step="2"]').classList.remove('is-done');
    selectedSlot = null;
    agree.checked = false;
    var mkLink = document.getElementById('markingLink');
    if (mkLink) mkLink.hidden = true;
    renderItems();
    renderSlots();
    updateSummary();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.querySelectorAll('[data-scenario]').forEach(function (b) {
    b.setAttribute('aria-pressed', b.getAttribute('data-scenario') === sc.id ? 'true' : 'false');
    b.addEventListener('click', function () {
      WON.setScenario(b.getAttribute('data-scenario'));
      document.querySelectorAll('[data-scenario]').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      selectedSlot = null;
      renderSlots();
      updateSummary();
    });
  });

  agree.addEventListener('change', updateSummary);
  confirmBtn.addEventListener('click', confirm);

  renderItems();
  renderSlots();
  updateSummary();
})();
