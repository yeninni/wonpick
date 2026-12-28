/* WONPICK motion: things slide up as they scroll into view */
(function () {
  'use strict';
  if (!document.documentElement.classList.contains('motion-ok')) return;

  /* ---------- 스크롤하면 아래에서 올라온다 ---------- */
  var groups = ['.cats a', '.row-head', '.peek-card', '.players-row li', '.sim-console', '.zone-section .section-head', '.map-card', '.zone-panel',
    '.info-in > div', '.wallet', '.cast-card', '.player-card', '.mk-card'];
  var seen = new WeakSet();
  var io = new IntersectionObserver(function (entries) {
    var i = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      io.unobserve(el);
      el.style.setProperty('--d', Math.min(i++, 5) * 0.08 + 's');
      el.classList.add('is-in');
      setTimeout(function () { el.classList.remove('rise', 'is-in'); el.style.removeProperty('--d'); }, 1700);
    });
  }, { rootMargin: '0px 0px -7% 0px' });
  function collect() {
    document.querySelectorAll(groups.join(',')).forEach(function (el) {
      if (seen.has(el)) return;
      seen.add(el);
      // 다시 그려진 목록이 이미 화면에 있으면 그대로 둔다
      if (ready && el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('rise');
      io.observe(el);
    });
  }
  var ready = false;
  document.addEventListener('DOMContentLoaded', function () {
    collect();
    ready = true;
    new MutationObserver(collect).observe(document.querySelector('main'), { childList: true, subtree: true });
  });
})();
