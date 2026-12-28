/* WONPICK player pixel collection: coin wallet, unlock / map-appearance toggles, sprite previews */
(function () {
  'use strict';

  var grid = document.getElementById('collectionGrid');
  if (!grid || !window.WON || !window.WON.collection || !window.WONZone || !WONZone.renderPlayerCard) return;

  var progressEl = document.querySelector('[data-collection-progress]');
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  var cards = [];
  var bob = 0;
  var timer = 0;
  var inView = true;
  var pending = false;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function paint(card, frame) {
    if (!card.canvas) return;
    WONZone.renderPlayerCard(card.canvas, card.player, {
      silhouette: !card.data.unlocked,
      bob: card.data.unlocked && frame
    });
  }

  function paintAll(frame) {
    cards.forEach(function (c) { paint(c, frame); });
  }

  function startTick() {
    if (timer || reduce) return;
    timer = window.setInterval(function () {
      if (!inView || document.hidden) return;
      bob = bob ? 0 : 1;
      cards.forEach(function (c) { if (c.data.unlocked) paint(c, bob); });
    }, 720);
  }

  function render() {
    var list = WON.collection.list();
    var unlocked = list.filter(function (p) { return p.unlocked; }).length;
    var active = list.filter(function (p) { return p.active; }).length;
    cards = [];
    grid.innerHTML = list.map(function (p) {
      var state = p.active ? 'active' : p.unlocked ? 'owned' : 'locked';
      var badge = p.active ? '지도 등장 중' : p.unlocked ? '보유' : '미보유';
      var posLine = p.pos + (p.role ? ' · ' + p.role : '');
      var action = p.unlocked
        ? '<button type="button" class="btn btn-sm doll-btn ' + (p.active ? 'is-on' : 'is-off') + '" data-doll-toggle="' + esc(p.name) + '" aria-pressed="' + (p.active ? 'true' : 'false') + '">' + (p.active ? '지도에 등장 중' : '지도에 등장시키기') + '</button>'
        : '<button type="button" class="btn btn-primary btn-sm doll-btn doll-unlock" data-doll-unlock="' + esc(p.name) + '">' + p.cost + '코인으로 해금</button>';
      return '<article class="doll-card" data-player="' + esc(p.name) + '" data-state="' + state + '">' +
        '<div class="doll-stage">' +
          '<canvas class="doll-canvas" width="168" height="168" role="img" aria-label="' + esc(p.name) + ' 선수 픽셀 캐릭터"></canvas>' +
          '<span class="doll-no">' + p.no + '</span>' +
          '<span class="doll-badge">' + badge + '</span>' +
        '</div>' +
        '<div class="doll-body">' +
          '<div class="doll-name"><strong>' + esc(p.name) + '</strong><span>' + esc(posLine) + '</span></div>' +
          '<p class="doll-sub">등번호 ' + p.no + ' · 2026-27 시즌</p>' +
          '<div class="doll-actions">' + action + '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    grid.querySelectorAll('.doll-card').forEach(function (el, i) {
      cards.push({ el: el, player: list[i], canvas: el.querySelector('.doll-canvas'), data: list[i] });
    });
    paintAll(bob);
    startTick();

    if (progressEl) {
      progressEl.innerHTML = '<b>' + unlocked + '</b> / ' + list.length + '명 해금' +
        '<span class="cp-sep" aria-hidden="true"></span>지금 지도에 <b>' + active + '</b>명 등장 중';
    }
  }

  function scheduleRender() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(function () { pending = false; render(); });
  }

  grid.addEventListener('click', function (event) {
    var unlockBtn = event.target.closest('[data-doll-unlock]');
    if (unlockBtn) {
      var name = unlockBtn.getAttribute('data-doll-unlock');
      var res = WON.collection.unlock(name);
      if (res.ok) {
        WON.toast(name + ' 해금! 굿즈존에 등장했어요');
      } else if (res.reason === 'coins') {
        WON.toast('코인이 ' + res.need + '개 부족해요. 픽업을 완료하면 코인이 쌓여요');
      }
      return;
    }
    var toggleBtn = event.target.closest('[data-doll-toggle]');
    if (toggleBtn) {
      var who = toggleBtn.getAttribute('data-doll-toggle');
      var on = WON.collection.toggle(who);
      WON.toast(on ? who + ' 선수를 굿즈존에 세웠어요' : who + ' 선수를 잠시 내려놨어요');
    }
  });

  window.addEventListener('won:coins', scheduleRender);
  window.addEventListener('won:collection', scheduleRender);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { inView = en.isIntersecting; });
    }, { rootMargin: '120px' });
    io.observe(grid);
  }

  render();
})();
