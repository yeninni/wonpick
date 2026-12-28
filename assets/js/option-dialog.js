/* WONPICK option sheet: size, player marking, quantity, add to pickup cart. */
(function () {
  'use strict';

  var dialog = null;

  function ensureDialog() {
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.className = 'opt-dialog';
    dialog.innerHTML = '<div class="opt-sheet" role="document"></div>';
    document.body.appendChild(dialog);
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) close();
    });
    return dialog;
  }

  function close() {
    if (dialog && dialog.open) dialog.close();
  }

  function stockText(product, sc) {
    var st = WON.stockFor(product, sc.id);
    if (st.state === 'out') return WON.NEXT_GAME ? '오늘 현장 재고가 없어요. 다음 홈경기 ' + WON.NEXT_GAME.label + ' 수령으로 예약할 수 있어요.' : '오늘 현장 재고가 없어요. 다음 일정이 나오면 예약할 수 있어요.';
    if (st.state === 'low') return st.label + ', 얼마 남지 않았어요.';
    if (st.state === 'reserve') return '비경기일이에요. 다음 홈경기 ' + WON.GAME.dateLabel + ' ' + WON.GAME.time + ' 수령으로 예약돼요.';
    return st.label + ', 픽업 데스크에서 바로 받아요.';
  }

  function open(product, options) {
    options = options || {};
    var sc = WON.currentScenario();
    var d = ensureDialog();
    var sheet = d.querySelector('.opt-sheet');
    var hasSizes = product.sizes && product.sizes.length > 1;
    var singleSize = product.sizes && product.sizes.length === 1 ? product.sizes[0] : '';
    var playerChoices = product.players || null;
    var needsPlayer = product.playerPick || product.marking || playerChoices;
    var selectedSize = hasSizes ? '' : singleSize;
    var selectedPlayer = options.player || (playerChoices ? playerChoices[0] : '');
    var marking = !!(options.marking && product.marking);
    var qty = 1;
    var stockState = WON.stockFor(product, sc.id).state;
    var outToday = stockState === 'out';
    var game = WON.pickupGame(product);
    var later = game.date !== WON.GAME.date;
    var nextGame = outToday || stockState === 'reserve';
    var blocked = outToday && !later;

    var html = '';
    html += '<button type="button" class="opt-close" aria-label="닫기"><span aria-hidden="true">&times;</span></button>';
    html += '<div class="opt-head">';
    html += '<div class="opt-art">' + WONArt.render(product, { player: selectedPlayer, eager: true }) + '</div>';
    html += '<div class="opt-head-copy">';
    html += '<p class="eyebrow">' + catName(product.cat) + '</p>';
    html += '<h3>' + product.name + '</h3>';
    html += '<p class="opt-sub">' + product.desc + '</p>';
    html += '<p class="opt-price">' + WON.formatPrice(product.price) + (product.priceNote ? '<span class="price-note">' + product.priceNote + '</span>' : '') + '</p>';
    html += '</div></div>';

    html += '<div class="opt-body">';
    if (hasSizes) {
      var sizeLabel = product.playerPick ? '유니폼 종류' : '사이즈';
      html += '<div class="opt-field"><span class="opt-label">' + sizeLabel + '</span><div class="size-chips" role="group" aria-label="' + sizeLabel + ' 선택">';
      product.sizes.forEach(function (s) {
        var left = WON.sizeStock(product, s, sc.id);
        // 오늘 품절이면 다음 경기일 예약으로 담을 수 있게 사이즈는 열어 둔다
        var out = !later && left === 0;
        html += '<button type="button" class="size-chip' + (out ? ' is-out' : '') + '" data-size="' + s + '"' + (out ? ' disabled' : '') + '>' + s + (left !== null && left > 0 ? '<i>' + left + '개</i>' : '') + '</button>';
      });
      html += '</div></div>';
    } else if (singleSize && singleSize !== '단일') {
      html += '<div class="opt-field"><span class="opt-label">' + (product.cat === 'marking' ? '유니폼 종류' : '옵션') + '</span><div class="size-chips" role="group" aria-label="옵션 선택">';
      product.sizes.forEach(function (s) {
        html += '<button type="button" class="size-chip" data-size="' + s + '">' + s + '</button>';
      });
      html += '</div></div>';
      selectedSize = '';
    }

    if (playerChoices) {
      html += '<div class="opt-field"><span class="opt-label">선수</span><div class="size-chips" role="group" aria-label="선수 선택">';
      playerChoices.forEach(function (name) {
        var p = WON.playerByName(name);
        var pl = playerChoices.length > 1 ? WON.sizeStock(product, name, sc.id) : null;
        var none = !later && pl === 0;
        html += '<button type="button" class="size-chip' + (none ? ' is-out' : '') + '" data-player="' + name + '"' + (none ? ' disabled' : '') + '>' + name + (p ? ' ' + p.no : '') + (pl ? '<i>' + pl + '개</i>' : '') + '</button>';
      });
      html += '</div></div>';
    } else if (product.marking) {
      html += '<div class="opt-field"><label class="opt-check"><input type="checkbox" id="opt-marking"><span>선수 마킹 추가 <b>+' + WON.formatPrice(WON.markingPrice()) + '</b></span></label>';
      html += '<div class="opt-player-wrap is-off" id="opt-player-wrap"><select id="opt-player" aria-label="마킹 선수">';
      html += '<option value="">선수를 선택하세요</option>';
      WON.PLAYERS.forEach(function (p) {
        html += '<option value="' + p.name + '">' + p.no + ' ' + p.name + ' (' + p.pos + ')</option>';
      });
      html += '</select></div></div>';
    } else if (product.playerPick) {
      html += '<div class="opt-field"><span class="opt-label">선수 마킹</span><select id="opt-player" aria-label="마킹 선수">';
      html += '<option value="">선수를 선택하세요</option>';
      WON.PLAYERS.forEach(function (p) {
        html += '<option value="' + p.name + '">' + p.no + ' ' + p.name + ' (' + p.pos + ')</option>';
      });
      html += '</select></div>';
    }

    html += '<div class="opt-field opt-qty"><span class="opt-label">수량</span><div class="stepper"><button type="button" data-qty="-1" aria-label="수량 줄이기">−</button><output id="opt-qty">1</output><button type="button" data-qty="1" aria-label="수량 늘리기">+</button></div></div>';
    html += '<p class="opt-stock">' + stockText(product, sc) + '</p>';
    if (nextGame) {
      var alerted = WON.alerts.isAlerted(product.id);
      html += '<div class="opt-next">';
      html += '<div class="opt-next-copy"><strong>' + (outToday ? '다음 홈경기 입고 예약' : '비경기일 예약') + '</strong>';
      html += '<span>' + game.dateLabel + ' ' + game.time + ', ' + game.venue + ' ' + game.awayShort + '전</span></div>';
      html += '<button type="button" class="opt-alert" id="opt-alert" aria-pressed="' + (alerted ? 'true' : 'false') + '">' + (alerted ? '입고 알림 신청됨' : '입고 알림 받기') + '</button>';
      html += '</div>';
    }
    html += '</div>';

    html += '<div class="opt-foot"><div class="opt-total"><span>합계</span><strong id="opt-total">' + WON.formatPrice(product.price) + '</strong></div>';
    html += '<button type="button" class="btn btn-primary" id="opt-add">장바구니 담기</button></div>';

    sheet.innerHTML = html;

    function total() {
      return (product.price + (marking ? WON.markingPrice() : 0)) * qty;
    }

    function picked() {
      return {
        id: product.id, size: selectedSize || singleSize || '단일',
        player: (product.marking && marking) || product.playerPick || playerChoices ? selectedPlayer : '',
        marking: !!(product.marking && marking), game: game.date
      };
    }

    function refresh() {
      var room = (hasSizes && !selectedSize) ? 9 : WON.cart.room(picked());
      qty = Math.max(1, Math.min(qty, room || 1));
      sheet.querySelector('#opt-qty').textContent = qty;
      sheet.querySelector('[data-qty="1"]').disabled = qty >= room;
      sheet.querySelector('[data-qty="-1"]').disabled = qty <= 1;
      sheet.querySelector('#opt-total').textContent = WON.formatPrice(total());
      sheet.querySelectorAll('[data-size]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-size') === selectedSize ? 'true' : 'false');
      });
      sheet.querySelectorAll('[data-player]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-player') === selectedPlayer ? 'true' : 'false');
      });
      var addBtn = sheet.querySelector('#opt-add');
      var needSize = hasSizes && !selectedSize;
      var needPlayer = (product.playerPick || (product.marking && marking)) && !selectedPlayer;
      addBtn.disabled = !!(needSize || needPlayer || blocked || !room);
      addBtn.textContent = blocked ? '오늘 품절' : needSize ? '사이즈를 선택하세요' : needPlayer ? '선수를 선택하세요' : !room ? '남은 재고를 모두 담았어요' : (outToday || stockState === 'reserve' ? '다음 경기일 예약' : '장바구니 담기');
      var wrap = sheet.querySelector('#opt-player-wrap');
      if (wrap) wrap.classList.toggle('is-off', !marking);
      if (product.playerImages) {
        var artImg = sheet.querySelector('.opt-art img');
        if (artImg) {
          artImg.src = WONArt.src(product, { player: selectedPlayer });
          artImg.alt = WONArt.alt(product, { player: selectedPlayer });
        }
      }
    }

    sheet.querySelector('.opt-close').addEventListener('click', close);
    sheet.querySelectorAll('[data-size]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        selectedSize = b.getAttribute('data-size');
        refresh();
      });
    });
    sheet.querySelectorAll('[data-player]').forEach(function (b) {
      b.addEventListener('click', function () {
        selectedPlayer = b.getAttribute('data-player');
        refresh();
      });
    });
    var markingBox = sheet.querySelector('#opt-marking');
    if (markingBox) {
      if (marking) markingBox.checked = true;
      markingBox.addEventListener('change', function () {
        marking = markingBox.checked;
        if (!marking) selectedPlayer = '';
        refresh();
      });
    }
    var playerSelect = sheet.querySelector('#opt-player');
    if (playerSelect) {
      if (options.player) playerSelect.value = options.player;
      playerSelect.addEventListener('change', function () {
        selectedPlayer = playerSelect.value;
        refresh();
      });
    }
    sheet.querySelectorAll('[data-qty]').forEach(function (b) {
      b.addEventListener('click', function () {
        qty += Number(b.getAttribute('data-qty'));
        refresh();
      });
    });
    var alertBtn = sheet.querySelector('#opt-alert');
    if (alertBtn) {
      alertBtn.addEventListener('click', function () {
        var on = WON.alerts.toggle(product.id);
        alertBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        alertBtn.textContent = on ? '입고 알림 신청됨' : '입고 알림 받기';
        WON.toast(on ? '다음 홈경기 입고 알림을 신청했어요' : '입고 알림을 해제했어요');
      });
    }
    sheet.querySelector('#opt-add').addEventListener('click', function () {
      var item = picked();
      item.qty = qty;
      var added = WON.cart.add(item);
      WON.toast(!added ? '남은 재고를 모두 담았어요' : later || nextGame ? game.short + ' 경기 수령으로 담았어요' : '장바구니에 담았어요');
      close();
    });

    refresh();
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', '');
  }

  function catName(cat) {
    return { uniform: '유니폼', marking: '마킹', cheer: '응원용품', goods: '굿즈 / 소품', collab: '콜라보' }[cat] || '상품';
  }

  window.WONOptions = { open: open };
})();
