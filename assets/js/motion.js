/* WONPICK motion: pinned phone story on the home page, slide-up on scroll everywhere */
(function () {
  'use strict';
  if (!document.documentElement.classList.contains('motion-ok')) return;

  /* ---------- 스크롤하면 아래에서 올라온다 ---------- */
  var groups = ['.peek-section .shop-heading', '.peek-card', '.shop-links', '.sim-console', '.zone-section .section-head', '.map-card', '.zone-panel',
    '.band-inner > div:first-child', '.band-cast .cast-sprite', '.schedule h2', '.schedule li',
    '.wallet', '.cast-card', '.player-card', '.mk-card'];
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

  /* ---------- 첫 화면: 폰이 올라오고 화면이 한 장씩 밀려 올라온다 ---------- */
  var story = document.querySelector('.story');
  if (!story) return;
  var intro = story.querySelector('.story-intro'), phone = story.querySelector('.phone');
  var caps = [].slice.call(story.querySelectorAll('[data-cap]')), scrs = [].slice.call(story.querySelectorAll('[data-scr]'));
  var cast = [].slice.call(story.querySelectorAll('.story-cast .cast-sprite'));
  var START = [0.12, 0.35, 0.57, 0.79], SPAN = 0.13;
  var target = 0, now = -1, raf = 0;

  function part(p, a, len) { var t = Math.max(0, Math.min(1, (p - a) / len)); return t * t * (3 - 2 * t); }
  function set(el, k, v) { el.style.setProperty(k, v); }
  function draw(p) {
    var small = innerWidth <= 820, vh = innerHeight;
    var out = part(p, 0.01, 0.1), up = part(p, 0, 0.17);
    set(intro, '--o', 1 - out); set(intro, '--y', -out * vh * 0.16 + 'px'); set(intro, '--s', 1 - out * 0.08);
    intro.style.visibility = out === 1 ? 'hidden' : '';
    set(phone, '--y', (1 - up) * vh * (small ? 0.3 : 0.5) + 'px');
    set(phone, '--x', small ? '0px' : up * Math.min(innerWidth * 0.2, 290) + 'px');
    set(phone, '--s', 0.94 + up * 0.06);
    scrs.forEach(function (el, i) {
      var inn = i ? part(p, START[i] - 0.03, SPAN) : 1, cover = i < 3 ? part(p, START[i + 1] - 0.03, SPAN) : 0;
      el.style.visibility = inn ? '' : 'hidden';
      set(el, '--y', (1 - inn) * 100 + '%'); set(el, '--s', 1 - cover * 0.07); set(el, '--b', 1 - cover * 0.3);
    });
    caps.forEach(function (el, i) {
      var inn = part(p, START[i], 0.07), gone = i < 3 ? part(p, START[i + 1] - 0.06, 0.06) : 0;
      set(el, '--o', inn * (1 - gone)); set(el, '--y', (1 - inn) * 70 - gone * 50 + 'px');
    });
    cast.forEach(function (el, i) {
      var away = part(p, 0.01 + Math.abs(i - 2) * 0.012, 0.11), back = small || i > 2 ? 0 : part(p, 0.84 + i * 0.012, 0.09);
      set(el, '--y', (away - back) * 130 + '%');
      if (i === 2) el.style.opacity = back;
    });
  }
  function measure() {
    var r = story.getBoundingClientRect();
    target = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step() {
    raf = 0;
    now = now < 0 || Math.abs(target - now) < 0.0004 ? target : now + (target - now) * 0.2;
    draw(now);
    if (now !== target) raf = requestAnimationFrame(step);
  }
  addEventListener('scroll', measure, { passive: true });
  addEventListener('resize', function () { now = -1; measure(); });
  measure();
})();
