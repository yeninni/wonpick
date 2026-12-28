/* WONPICK pickup booking flow: time slots by match-day phase, QR pass */
(function () {
  'use strict';

  var itemsEl = document.getElementById('pickupItems');
  var slotsEl = document.getElementById('slots');
  var slotNote = document.getElementById('slotNote');
  var prepNote = document.getElementById('prepNote');
  var agree = document.getElementById('agree');
  var confirmBtn = document.getElementById('confirm');
  var selectedSlot = null;
  var selectedSlotData = null;
  var order = null;

  function sc() { return WON.currentScenario(); }

  function markingCount() {
    return WON.cart.list().filter(function (i) { return i.marking || i.id === 'marking-kit'; })
      .reduce(function (n, i) { return n + i.qty; }, 0);
  }

  function nextCount() {
    return WON.cart.list().filter(function (i) { return i.next; })
      .reduce(function (n, i) { return n + i.qty; }, 0);
  }

  function renderItems() {
    var items = WON.cart.list();
    if (!items.length) {
      itemsEl.innerHTML = '<div class="pickup-empty"><strong>아직 담은 상품이 없어요.</strong>' +
        '<p>굿즈 목록에서 유니폼과 응원용품을 담으면 수령 시간을 예약할 수 있어요.</p>' +
        '<a class="btn btn-outline btn-sm" href="goods.html?v=3">굿즈 목록 보기</a></div>';
      return;
    }
    itemsEl.innerHTML = '';
    items.forEach(function (item) {
      var p = WON.productById(item.id);
      if (!p) return;
      var row = document.createElement('div');
      row.className = 'pickup-item';
      row.innerHTML =
        '<span class="pickup-item-art">' + WONArt.render(p, { player: item.player }) + '</span>' +
        '<span class="pickup-item-copy"><strong>' + p.name + '</strong>' +
          '<span>' + [item.size !== '단일' ? item.size : '', '수량 ' + item.qty].filter(Boolean).join(' / ') + '</span>' +
          (item.player ? (item.marking || item.id === 'marking-kit' ? '<em>' + item.player + ' 마킹, 준비 15분</em>' : '<em>' + item.player + ' 선택</em>') : '') +
          (item.next ? '<em class="is-next">다음 홈경기 수령 예약</em>' : '') +
        '</span>' +
        '<span class="pickup-item-side"><strong>' + WON.formatPrice(WON.cart.itemPrice(item) * item.qty) + '</strong><span>' + (item.next ? '다음 경기' : '당일 픽업') + '</span></span>';
      itemsEl.appendChild(row);
    });
  }

  function loadOf(s) {
    if (s.next) return s.left >= 10 ? '여유' : '보통';
    if (s.left >= 9) return '여유';
    if (s.left >= 5) return '보통';
    return '혼잡';
  }

  function renderSlots() {
    var cur = sc();
    slotsEl.innerHTML = '';
    var available = 0;
    (cur.slots || []).forEach(function (s) {
      var passed = !!s.passed;
      var disabled = passed || !s.left || s.left <= 0;
      var load = loadOf(s);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      if (s.rec) b.classList.add('is-rec');
      if (!disabled) b.setAttribute('data-load', load === '여유' ? 'calm' : load === '보통' ? 'mid' : 'busy');
      b.setAttribute('aria-pressed', selectedSlot === s.t ? 'true' : 'false');
      b.disabled = disabled;
      var tag;
      if (passed) tag = '지난 시간';
      else if (disabled) tag = s.reason ? '마감' : '마감';
      else tag = (s.next ? '다음 경기일 ' : '') + load + ' ' + s.left;
      b.innerHTML = (s.rec ? '<em class="slot-rec">추천</em>' : '') +
        '<b>' + s.t + '</b>' +
        '<span>' + tag + '</span>';
      b.addEventListener('click', function () {
        selectedSlot = s.t;
        selectedSlotData = s;
        renderSlots();
        updateSummary();
      });
      slotsEl.appendChild(b);
      if (!disabled) available++;
    });

    var rec = WON.recommendedSlot(cur);
    if (!available) {
      slotNote.textContent = '지금은 예약할 수 있는 시간이 없어요. 비경기일로 바꾸면 다음 홈경기 수령을 예약할 수 있어요.';
    } else if (rec) {
      slotNote.textContent = '추천 픽업 시간은 ' + rec.t + '예요. ' + cur.insight;
    } else {
      slotNote.textContent = cur.insight;
    }

    var mc = markingCount();
    prepNote.textContent = mc ? '마킹 ' + mc + '건, 준비 30분 포함' : '준비 30분 포함';

    var stillThere = (cur.slots || []).some(function (s) { return s.t === selectedSlot && s.left > 0 && !s.passed; });
    if (!stillThere) { selectedSlot = null; selectedSlotData = null; }
  }

  function updateSummary() {
    var count = WON.cart.count();
    document.querySelector('[data-sum-items]').textContent = count + '건';
    document.querySelector('[data-sum-slot]').textContent = selectedSlot || '선택 전';
    document.querySelector('[data-sum-total]').textContent = WON.formatPrice(WON.cart.total());
    confirmBtn.disabled = !(count > 0 && selectedSlot && agree.checked);

    var nextEl = document.querySelector('[data-sum-next]');
    if (nextEl) {
      var nc = nextCount();
      nextEl.hidden = !(nc > 0 || (selectedSlotData && selectedSlotData.next));
      if (!nextEl.hidden) {
        var slotIsNext = !!(selectedSlotData && selectedSlotData.next);
        var nextLabel = (nc > 0 && !slotIsNext)
          ? '다음 홈경기(' + WON.NEXT_GAME.label + ')'
          : '다음 홈경기(' + WON.HOME_GAMES[0].label + ')';
        nextEl.textContent = nextLabel + ' 수령 상품은 다음 경기일 픽업으로 접수돼요.';
      }
    }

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
      box.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 0, scalable: true });
    } catch (e) {
      box.innerHTML = '<span style="font-size:10px;color:#8b949f">QR 생성 실패</span>';
    }
  }

  function confirm() {
    if (confirmBtn.disabled) return;
    var lines = WON.cart.list().map(function (i) {
      return {
        id: i.id, size: i.size, player: i.player || '',
        marking: !!(i.marking || i.id === 'marking-kit'), next: !!i.next, qty: i.qty
      };
    });
    var hasMarking = lines.some(function (i) { return i.marking && !i.next; });
    var isNext = !!(selectedSlotData && selectedSlotData.next);
    order = {
      code: makeCode(),
      slot: selectedSlot,
      items: WON.cart.count(),
      total: WON.cart.total(),
      next: isNext,
      at: new Date().toISOString(),
      lines: lines
    };
    // 픽업 예약 완료 보상: 기본 30코인 + 추가 상품당 5코인(최대 20코인)
    var earned = 30 + Math.min(20, Math.max(0, order.items - 1) * 5);
    order.earned = earned;
    try { localStorage.setItem('wonpick.order', JSON.stringify(order)); } catch (e) { /* private mode */ }
    if (WON.coins) WON.coins.add(earned);
    var earnedEl = document.querySelector('[data-ticket-earned]');
    if (earnedEl) {
      earnedEl.textContent = '+' + earned + '코인 · 잔액 ' + (WON.coins ? WON.coins.balance().toLocaleString('ko-KR') : '0') + '코인';
    }
    document.querySelector('[data-ticket-slot]').textContent = selectedSlot;
    document.querySelector('[data-ticket-items]').textContent = order.items + '건';
    document.querySelector('[data-ticket-total]').textContent = WON.formatPrice(order.total);
    var lead = document.querySelector('[data-ticket-lead]');
    if (lead) {
      lead.textContent = isNext
        ? WON.GAME.dateLabel + ' ' + WON.GAME.time + ', 장충체육관 1층 로비 픽업 데스크. 다음 홈경기 수령 예약으로 접수됐어요.'
        : WON.GAME.dateLabel + ' ' + WON.GAME.time + ', 장충체육관 1층 로비 픽업 데스크';
    }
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
    selectedSlotData = null;
    agree.checked = false;
    var mkLink = document.getElementById('markingLink');
    if (mkLink) mkLink.hidden = true;
    renderItems();
    renderSlots();
    updateSummary();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  function syncPhase() {
    var cur = sc();
    document.querySelectorAll('[data-scenario]').forEach(function (x) {
      x.setAttribute('aria-pressed', x.getAttribute('data-scenario') === cur.id ? 'true' : 'false');
    });
    var note = document.querySelector('[data-phase-note]');
    if (note) note.textContent = cur.open ? cur.clock + ' 기준, ' + cur.tag : '비경기일';
  }

  document.querySelectorAll('[data-scenario]').forEach(function (b) {
    b.addEventListener('click', function () {
      WON.setScenario(b.getAttribute('data-scenario'));
    });
  });

  window.addEventListener('won:scenario', function () {
    syncPhase();
    selectedSlot = null;
    selectedSlotData = null;
    renderSlots();
    updateSummary();
  });
  window.addEventListener('won:cart', function () {
    renderItems();
    updateSummary();
  });

  agree.addEventListener('change', updateSummary);
  confirmBtn.addEventListener('click', confirm);

  syncPhase();
  renderItems();
  renderSlots();
  updateSummary();
})();
