/* WONPICK marking status page */
(function () {
  'use strict';

  var listEl = document.getElementById('orderList');
  var clockOffset = 0; // 분 단위로 흐른 시간

  var ORDER_KEY = 'wonpick.order';

  // 픽업 예약이 없을 때 보여 주는 예시 주문 큐
  var SEED = [
    { code: 'WON-1223-2351', player: '한태준', no: 2, size: '95', qty: 1 },
    { code: 'WON-1223-5101', player: '박진우', no: 7, size: '105', qty: 1 },
    { code: 'WON-1223-7742', player: '이승원', no: 6, size: '100', qty: 2 }
  ];

  var WORK_MIN = 15;   // 마킹 1건 작업 시간
  var QUEUE_GAP = 2;   // 대기열 간격

  var STAGE = {
    queued: { label: '작업 대기', desc: '작업 대기열에 들어갔어요' },
    doing: { label: '마킹 중', desc: '데스크에서 등번호를 인쇄하고 있어요' },
    ready: { label: '수령 가능', desc: '픽업 데스크에서 받아 가세요' }
  };

  /* 장충 픽업에서 예약한 내 주문의 마킹 상품을 읽어 온다. */
  function myOrders() {
    var raw = null;
    try { raw = window.localStorage.getItem(ORDER_KEY); } catch (e) { return []; }
    if (!raw) return [];
    var o;
    try { o = JSON.parse(raw); } catch (e) { return []; }
    if (!o || !o.lines) return [];
    var out = [];
    o.lines.forEach(function (l) {
      if (!l.marking || l.next) return;
      var pl = WON.playerByName(l.player);
      out.push({
        code: o.code,
        player: l.player || '선수',
        no: pl ? pl.no : '-',
        size: l.size && l.size !== '단일' ? l.size : '-',
        qty: l.qty || 1,
        mine: true,
        productId: l.id
      });
    });
    return out;
  }

  function stageFor(elapsed) {
    if (elapsed >= WORK_MIN) return { status: 'ready', remain: 0, progress: 100 };
    if (elapsed > 0) return { status: 'doing', remain: WORK_MIN - elapsed, progress: Math.round((elapsed / WORK_MIN) * 100) };
    return { status: 'queued', remain: WORK_MIN - elapsed, progress: 0 };
  }

  function orders() {
    var list = myOrders().concat(SEED.map(function (s) {
      s.mine = false;
      s.productId = 'auth-home';
      return s;
    }));
    return list.map(function (o, i) {
      // i번째 주문은 (i * QUEUE_GAP)분 뒤에 작업이 시작된다.
      var st = stageFor(clockOffset - i * QUEUE_GAP);
      return {
        code: o.code, player: o.player, no: o.no, size: o.size, qty: o.qty,
        mine: !!o.mine, productId: o.productId || 'auth-home',
        status: st.status, remain: st.remain, progress: st.progress
      };
    });
  }

  function stageIndex(status) {
    return status === 'queued' ? 0 : status === 'doing' ? 1 : 2;
  }

  function renderStats(rows) {
    var c = { queued: 0, doing: 0, ready: 0 };
    rows.forEach(function (r) { c[r.status] += 1; });
    document.querySelector('[data-stat="wait"]').textContent = c.queued;
    document.querySelector('[data-stat="doing"]').textContent = c.doing;
    document.querySelector('[data-stat="ready"]').textContent = c.ready;
  }

  function renderRow(r) {
    var idx = stageIndex(r.status);
    var steps = ['queued', 'doing', 'ready'].map(function (k, i) {
      var cls = i < idx ? 'is-done' : (i === idx ? (r.status === 'ready' ? 'is-done' : 'is-active') : '');
      return '<li class="mk-step ' + cls + '"><span class="mk-step-dot" aria-hidden="true"></span>' +
        '<span class="mk-step-label">' + STAGE[k].label + '</span></li>';
    }).join('');

    var eta;
    if (r.status === 'ready') eta = '<strong class="mk-eta-ok">지금 수령 가능</strong>';
    else if (r.status === 'doing') eta = '약 <strong>' + Math.ceil(r.remain) + '분</strong> 남음';
    else eta = '앞 순서 작업 후 약 <strong>' + Math.ceil(r.remain) + '분</strong>';

    return '<article class="mk-card' + (r.mine ? ' is-mine' : '') + '" data-status="' + r.status + '">' +
      '<div class="mk-card-head">' +
        '<div class="mk-card-id">' +
          '<span class="mk-code">' + r.code + '</span>' +
          (r.mine ? '<span class="mk-mine">내 예약</span>' : '') +
          '<span class="mk-tag mk-tag-' + r.status + '">' + STAGE[r.status].label + '</span>' +
        '</div>' +
        '<div class="mk-card-eta">' + eta + '</div>' +
      '</div>' +
      '<div class="mk-card-body">' +
        '<span class="mk-art">' + WONArt.render(WON.productById(r.productId) || WON.productById('auth-home'), { eager: true }) + '</span>' +
        '<div class="mk-player">' +
          '<span class="mk-number">' + r.no + '</span>' +
          '<span class="mk-player-copy"><strong>' + r.player + '</strong><span>사이즈 ' + r.size + ' / 수량 ' + r.qty + '</span></span>' +
        '</div>' +
        '<ol class="mk-steps">' + steps + '</ol>' +
      '</div>' +
      '<div class="mk-progress">' +
        '<div class="mk-bar" role="progressbar" aria-valuenow="' + r.progress + '" aria-valuemin="0" aria-valuemax="100" aria-label="마킹 진행률">' +
          '<span style="width:' + (r.status === 'queued' ? 6 : r.progress) + '%"></span>' +
        '</div>' +
        '<span class="mk-pct">' + (r.status === 'queued' ? '대기' : r.status === 'ready' ? '완료' : r.progress + '%') + '</span>' +
      '</div>' +
      '<p class="mk-desc">' + STAGE[r.status].desc + '</p>' +
    '</article>';
  }

  function render() {
    var rows = orders();
    renderStats(rows);
    listEl.innerHTML = rows.map(renderRow).join('');
  }

  function myReady(rows) {
    return rows.some(function (r) { return r.mine && r.status === 'ready'; });
  }

  document.querySelectorAll('[data-clock]').forEach(function (b) {
    b.addEventListener('click', function () {
      var wasReady = myReady(orders());
      clockOffset = Number(b.getAttribute('data-clock')) || 0;
      document.querySelectorAll('[data-clock]').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      render();
      if (!wasReady && myReady(orders())) WON.toast('마킹 완료! 픽업 데스크에서 받아 가세요');
    });
  });

  render();
})();
