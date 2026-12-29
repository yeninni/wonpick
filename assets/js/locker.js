/* WONPICK MY LOCKER: a pixel locker room drawn from what this fan owns.
   One canvas pixel = one art pixel (800 x 615), so the room and the players share a grid. */
(function () {
  'use strict';
  var KEY = 'wonpick.locker', W = 800, H = 615, LW = 64, LH = 160;
  var LEFT = [2, 13, 99, 20, 11], RIGHT = [16, 7, 6, 5, 25];
  var SHEET = [2, 99, 13, 20, 7, 5, 11, 16, 6, 25];
  var STATES = ['idle', 'action', 'touch', 'special', 'unlock'], LAST = { action: 2600, touch: 1500, special: 2400, unlock: 2600 }, CW = 112, CH = 124;
  /* 발이 닿는 자리. 가운데 앞쪽은 비워 둔다. */
  var SPOT = { 2: [164, 424], 13: [226, 456], 99: [294, 374], 20: [352, 334], 11: [402, 300], 16: [462, 320], 7: [492, 402], 6: [604, 446], 5: [586, 352], 25: [668, 398] };
  var ITEMS = [
    { id: 'ticket', name: '직관 티켓' }, { id: 'keyring', name: '유니폼 키링' }, { id: 'towel', name: '응원 타월' },
    { id: 'stick', name: '응원봉' }, { id: 'lights', name: '꼬마전구' }
  ];
  var C = {
    line: '#1b2c55', ink: '#101c3c', royal: '#1f3f9f', cyan: '#62cfe6', white: '#f4f8ff', door: '#9cc8ff', doorHi: '#c3deff', doorLo: '#79a9e6',
    steel: '#c9d6ea', steelLo: '#8ea3c4', yellow: '#ffcf2e', cream: '#fff0c2', creamLo: '#f1d38c', wood: '#ecc796', woodHi: '#f8dfb8', woodLo: '#c4935c', red: '#e5486a'
  };
  var FONT = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 1, 1], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function brush(c) {
    var g = c.getContext('2d');
    return { g: g, r: function (x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); } };
  }
  function digits(b, no, cx, y, s, col) {
    var t = String(no), x = Math.round(cx - (t.length * 4 - 1) * s / 2);
    t.split('').forEach(function (d) {
      FONT[d].forEach(function (row, j) { for (var i = 0; i < 3; i++) if (row & (4 >> i)) b.r(x + i * s, y + j * s, s, s, col); });
      x += 4 * s;
    });
  }
  function star(b, x, y) {
    ['.....o.....', '....oyo....', '....oyo....', 'ooooyyyoooo', 'oyyyyyyyyyo', '.oyyyyyyyo.', '..oyyyyyo..', '..oyyyyyo..', '.oyyyoyyyo.', '.oyyo.oyyo.', '.ooo...ooo.'].forEach(function (row, j) {
      row.split('').forEach(function (p, i) { if (p !== '.') b.r(x + i, y + j, 1, 1, p === 'y' ? C.yellow : '#8a5a00'); });
    });
  }
  function jersey(b, x, y, no) {
    var libero = no === 5, m = libero ? C.white : '#2450c4', lo = libero ? '#cfdcf2' : C.royal, n = libero ? C.royal : C.yellow;
    b.r(x + 14, y - 7, 2, 4, C.steel); b.r(x + 8, y - 3, 14, 2, C.steel);
    b.r(x + 4, y - 1, 22, 3, lo); b.r(x, y + 1, 30, 9, m); b.r(x, y + 9, 5, 2, lo); b.r(x + 25, y + 9, 5, 2, lo);
    b.r(x + 5, y + 2, 20, 34, m); b.r(x + 5, y + 2, 2, 34, lo); b.r(x + 22, y + 2, 3, 34, lo);
    b.r(x + 10, y - 1, 10, 3, C.line); b.r(x + 12, y + 2, 6, 2, C.line);
    b.r(x + 5, y + 33, 20, 1, libero ? C.royal : C.cyan); b.r(x + 5, y + 36, 20, 1, C.ink);
    digits(b, no, x + 15, y + 12, String(no).length > 1 ? 2 : 3, n);
  }

  /* ---------- 라커 한 칸의 정면 그림 (64 x 160) ---------- */
  function locker(no, state) {
    var c = canvas(LW, LH), b = brush(c), has = state.has, fav = state.fav, it = fav ? state.items : [];
    function on(id) { return it.indexOf(id) >= 0; }
    b.r(0, 0, LW, LH, C.line); b.r(1, 1, LW - 2, LH - 2, '#aecdf6');
    b.r(1, 1, LW - 2, 2, '#e2efff'); b.r(1, 150, LW - 2, 9, '#5d7db3'); b.r(1, 150, LW - 2, 1, C.line);
    b.r(18, 5, 28, 14, C.ink); b.r(19, 6, 26, 12, has ? C.royal : '#5a77ab'); digits(b, no, 32, 7, 2, '#fff');
    if (fav) star(b, 49, 6);
    if (!has) {
      b.r(4, 23, 56, 125, C.line); b.r(5, 24, 54, 123, C.door); b.r(5, 24, 54, 2, C.doorHi); b.r(5, 24, 2, 123, C.doorHi); b.r(57, 24, 2, 123, C.doorLo); b.r(5, 145, 54, 2, C.doorLo);
      [31, 37, 43].forEach(function (y) { b.r(17, y, 30, 2, '#4f79b8'); b.r(17, y + 2, 30, 1, C.doorHi); });
      b.r(47, 80, 5, 18, C.line); b.r(48, 81, 3, 16, C.steel); b.r(48, 81, 1, 10, '#fff');
      b.r(45, 101, 9, 6, C.line); b.r(47, 103, 5, 4, C.door); b.r(43, 106, 13, 11, C.line); b.r(44, 107, 11, 9, C.steel); b.r(44, 107, 11, 1, '#fff'); b.r(44, 114, 11, 2, C.steelLo); b.r(49, 110, 2, 3, C.line);
      b.r(12, 58, 1, 76, C.doorLo); b.r(12, 58, 28, 1, C.doorLo); b.r(39, 58, 1, 76, C.doorHi); b.r(12, 133, 28, 1, C.doorHi);
      return c;
    }
    b.r(4, 23, 56, 125, C.ink); b.r(14, 24, 45, 123, C.line); b.r(14, 24, 3, 123, '#142143'); b.r(17, 24, 42, 2, '#142143');
    /* 옆으로 접힌 문 */
    b.r(5, 24, 9, 123, C.door); b.r(5, 24, 2, 123, C.doorHi); b.r(12, 24, 2, 123, C.doorLo); b.r(8, 78, 3, 11, C.steel);
    if (!on('keyring')) { b.r(9, 89, 1, 3, C.white); b.r(8, 92, 3, 9, C.cyan); b.r(8, 96, 3, 2, C.royal); }
    if (fav) { b.r(17, 26, 42, 28, '#c79a52'); b.r(17, 26, 42, 3, '#fffbe6'); b.r(19, 29, 38, 7, C.cream); b.r(23, 36, 30, 7, C.creamLo); }
    /* 선반 */
    b.r(14, 54, 45, 3, fav ? C.cream : C.steel); b.r(14, 57, 45, 1, fav ? C.creamLo : C.steelLo);
    b.r(18, 45, 21, 9, on('towel') ? '#2450c4' : '#fff'); b.r(18, 49, 21, 1, on('towel') ? C.white : '#bccbe4'); b.r(18, 53, 21, 1, on('towel') ? C.cyan : '#bccbe4');
    if (on('towel')) { b.r(22, 41, 17, 4, '#3b6ae0'); b.r(22, 43, 17, 1, C.yellow); for (var f = 18; f < 39; f += 3) b.r(f, 57, 2, 3, '#fff'); }
    b.r(17, 66, 42, 1, C.steelLo); jersey(b, 23, 73, no);
    b.r(14, 122, 45, 2, C.steel); b.r(14, 124, 45, 1, C.steelLo);
    /* 운동화 */
    [20, 34].forEach(function (x) { b.r(x, 136, 7, 7, C.white); b.r(x, 140, 12, 5, C.white); b.r(x + 7, 139, 4, 1, C.cyan); b.r(x, 145, 13, 2, C.steelLo); b.r(x + 3, 138, 3, 1, C.royal); });
    if (on('ticket')) {
      b.r(41, 32, 12, 17, '#8a6a2c'); b.r(42, 33, 10, 15, C.white); b.r(42, 33, 10, 4, C.royal); b.r(44, 39, 6, 1, C.steelLo); for (var p = 42; p < 52; p += 2) b.r(p, 44, 1, 1, C.line);
      b.r(47, 36, 11, 16, '#8a6a2c'); b.r(48, 37, 9, 14, '#e8f8ff'); b.r(48, 37, 9, 4, C.cyan); b.r(50, 43, 5, 1, C.steelLo); for (p = 48; p < 57; p += 2) b.r(p, 47, 1, 1, C.line);
    }
    if (on('keyring')) { b.r(9, 89, 1, 5, C.steel); b.r(6, 94, 8, 4, '#2450c4'); b.r(7, 94, 6, 11, '#2450c4'); b.r(9, 97, 2, 4, C.yellow); b.r(7, 104, 6, 1, C.cyan); b.r(9, 94, 2, 1, C.white); }
    if (on('stick')) { b.r(51, 127, 3, 20, C.white); b.r(53, 127, 1, 20, C.steelLo); b.r(48, 116, 9, 11, '#fff'); b.r(49, 117, 7, 9, C.cyan); b.r(51, 118, 3, 3, '#e8fbff'); b.r(51, 134, 3, 2, C.royal); }
    if (on('lights')) { for (var x = 17; x < 59; x++) b.r(x, 26 + Math.round(Math.abs(Math.sin((x - 17) / 42 * Math.PI * 3)) * 4), 1, 1, C.ink); [[23, C.yellow], [30, C.cyan], [38, C.yellow], [45, C.cyan], [53, C.yellow]].forEach(function (l) { b.r(l[0] - 1, 30, 4, 4, l[1]); b.r(l[0], 31, 1, 1, '#fff'); }); }
    return c;
  }

  /* ---------- 방 ---------- */
  function sx(p, q) { return 400 + p - q; }
  function sy(p, q, z) { return 235 + (p + q) / 2 - (z || 0); }
  function poly(b, pts, col) {
    var lo = Infinity, hi = -Infinity; pts.forEach(function (p) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); });
    for (var x = Math.ceil(lo); x < hi; x++) {
      var ys = [];
      pts.forEach(function (a, i) { var c = pts[(i + 1) % pts.length]; if ((a[0] <= x) !== (c[0] <= x)) ys.push(a[1] + (x - a[0]) * (c[1] - a[1]) / (c[0] - a[0])); });
      if (ys.length > 1) { var t = Math.floor(Math.min.apply(0, ys)), e = Math.floor(Math.max.apply(0, ys)); b.r(x, t, 1, Math.max(1, e - t), col); }
    }
  }
  function box(b, p, q, dp, dq, z, h, top, left, right) {
    function P(a, c, y) { return [sx(a, c), sy(a, c, y)]; }
    poly(b, [P(p, q + dq, z + h), P(p + dp, q + dq, z + h), P(p + dp, q + dq, z), P(p, q + dq, z)], left);
    poly(b, [P(p + dp, q, z + h), P(p + dp, q + dq, z + h), P(p + dp, q + dq, z), P(p + dp, q, z)], right);
    poly(b, [P(p, q, z + h), P(p + dp, q, z + h), P(p + dp, q + dq, z + h), P(p, q + dq, z + h)], top);
  }
  function base() {
    var c = canvas(W, H), b = brush(c), x, y, u;
    b.r(0, 0, W, H, '#e9f3ff');
    for (x = 50; x < 750; x++) { y = x < 400 ? 410 + (x - 50 >> 1) : 585 - (x - 400 >> 1); b.r(x, y, 1, 12, C.line); b.r(x, y, 1, 2, C.royal); }
    /* 바닥 */
    for (y = 235; y < 586; y++) for (x = 50; x < 750; x++) {
      var p = 2 * (y - 235) + (x - 400), q = 2 * (y - 235) - (x - 400);
      if (p < 0 || q < 0 || p >= 700 || q >= 700) continue;
      b.r(x, y, 1, 1, p % 50 < 2 || q % 50 < 2 ? '#a9b8d1' : ((p / 50 | 0) + (q / 50 | 0)) % 2 ? '#c6d1e4' : '#bdc9de');
    }
    /* 벽 */
    for (u = 0; u < 350; u++) [[400 + u, 0], [399 - u, 1]].forEach(function (s) {
      var by = 235 + (u >> 1), t = by - 205, l = s[1];
      b.r(s[0], t, 1, 205, l ? '#d3e2f7' : '#e8f1ff'); b.r(s[0], t, 1, 4, C.line); b.r(s[0], t + 4, 1, 2, '#fff');
      b.r(s[0], t + 13, 1, 9, l ? '#1b378c' : C.royal); b.r(s[0], t + 24, 1, 3, C.cyan); b.r(s[0], by - 6, 1, 6, l ? '#8fa6cb' : '#a7bbdb');
    });
    b.r(399, 34, 1, 201, '#a9bfdf');
    [[50, 1], [749, 0]].forEach(function (s) { b.r(s[0], 205, 1, 205, C.line); });
    /* 라커 윗면과 바깥 옆면, 바닥 그림자 */
    for (var k = 0; k < 14; k++) {
      for (u = 0; u < 320; u++) { b.r(56 + k + u, 407 - (u >> 1) + (k >> 1) - LH - 1, 1, 2, '#eaf4ff'); b.r(743 - k - u, 407 - (u >> 1) + (k >> 1) - LH - 1, 1, 2, '#f7fbff'); }
      b.r(56 + k, 407 + (k >> 1) - LH, 1, LH, '#8db6ee'); b.r(743 - k, 407 + (k >> 1) - LH, 1, LH, '#6c95d2');
    }
    b.r(56, 407 - LH, 1, LH, C.line); b.r(743, 407 - LH, 1, LH, C.line);
    poly(b, [[70, 416], [390, 256], [402, 262], [82, 422]], '#97a7c5');
    poly(b, [[410, 256], [730, 416], [718, 422], [398, 262]], '#a0b0cc');
    b.r(56, 407 - LH, 1, LH, C.line);
    /* 발매트 */
    poly(b, [[sx(232, 222), sy(232, 222)], [sx(322, 222), sy(322, 222)], [sx(322, 322), sy(322, 322)], [sx(232, 322), sy(232, 322)]], '#15306f');
    poly(b, [[sx(232, 222), sy(232, 222, 2)], [sx(322, 222), sy(322, 222, 2)], [sx(322, 322), sy(322, 322, 2)], [sx(232, 322), sy(232, 322, 2)]], C.royal);
    function strip(p0, q0, p1, q1) { poly(b, [[sx(p0, q0), sy(p0, q0, 2)], [sx(p1, q0), sy(p1, q0, 2)], [sx(p1, q1), sy(p1, q1, 2)], [sx(p0, q1), sy(p0, q1, 2)]], C.white); }
    strip(239, 229, 242, 315); strip(312, 229, 315, 315); strip(239, 229, 315, 232); strip(239, 312, 315, 315); strip(239, 270, 315, 273);
    return c;
  }
  function bench(b) {
    var p = 158, q = 132, i;
    poly(b, [[sx(p + 2, q + 6), sy(p + 2, q + 6)], [sx(p + 40, q + 6), sy(p + 40, q + 6)], [sx(p + 40, q + 148), sy(p + 40, q + 148)], [sx(p + 2, q + 148), sy(p + 2, q + 148)]], '#93a4c2');
    [q + 116, q + 18].forEach(function (y) { box(b, p + 4, y, 5, 6, 0, 20, C.line, '#2a4078', C.ink); box(b, p + 27, y, 5, 6, 0, 20, C.line, '#2a4078', C.ink); });
    box(b, p, q, 36, 140, 20, 6, C.woodHi, C.wood, C.woodLo);
    for (i = 12; i < 36; i += 12) poly(b, [[sx(p + i, q), sy(p + i, q, 26)], [sx(p + i + 1.5, q), sy(p + i + 1.5, q, 26)], [sx(p + i + 1.5, q + 140), sy(p + i + 1.5, q + 140, 26)], [sx(p + i, q + 140), sy(p + i, q + 140, 26)]], C.woodLo);
    /* 걸쳐 둔 응원 타월 */
    box(b, p - 1, q + 102, 38, 24, 26, 3, '#2f62dc', C.royal, C.royal);
    poly(b, [[sx(p + 37, q + 102), sy(p + 37, q + 102, 29)], [sx(p + 37, q + 126), sy(p + 37, q + 126, 29)], [sx(p + 37, q + 126), sy(p + 37, q + 126, 10)], [sx(p + 37, q + 102), sy(p + 37, q + 102, 10)]], '#2450c4');
    poly(b, [[sx(p + 37, q + 102), sy(p + 37, q + 102, 17)], [sx(p + 37, q + 126), sy(p + 37, q + 126, 17)], [sx(p + 37, q + 126), sy(p + 37, q + 126, 14)], [sx(p + 37, q + 102), sy(p + 37, q + 102, 14)]], C.cyan);
    for (i = 0; i < 24; i += 3) b.r(sx(p + 37, q + 102 + i) - 2, Math.floor(sy(p + 37, q + 103 + i, 10)), 2, 4, '#fff');
  }
  function shear(g, art, x0, y0, right) {
    for (var i = 0; i < LW; i++) g.drawImage(art, i, 0, 1, LH, x0 + i, y0 + (right ? 1 : -1) * (i >> 1) - LH, 1, LH);
    if (!right) { g.fillStyle = 'rgba(27,44,85,.1)'; for (i = 0; i < LW; i++) g.fillRect(x0 + i, y0 - (i >> 1) - LH, 1, LH); }
  }
  function place(no) {
    var i = LEFT.indexOf(no);
    if (i >= 0) return { x: 70 + 64 * i, y: 414 - 32 * i, right: false };
    i = RIGHT.indexOf(no); return { x: 410 + 64 * i, y: 254 + 32 * i, right: true };
  }
  function shadow(b, x, y, s) {
    [[13, -3], [19, -2], [23, -1], [25, 0], [25, 1], [23, 2], [19, 3], [13, 4]].forEach(function (r) { b.r(x - r[0] * s | 0, y + r[1], r[0] * 2 * s | 0, 1, '#8798b8'); });
  }
  /* 상태 그림은 10열(SHEET 순서) x 5행(STATES 순서), 한 칸 112 x 124, 발 기준선은 122 */
  function sprite(g, sheet, no, x, y, state, breath) {
    var i = SHEET.indexOf(no) * CW, r = STATES.indexOf(state) * CH;
    if (!breath) { g.drawImage(sheet, i, r, CW, CH, x - CW / 2, y - 122, CW, CH); return; }
    g.drawImage(sheet, i, r, CW, 88, x - CW / 2, y - 121, CW, 88); g.drawImage(sheet, i, r + 89, CW, 35, x - CW / 2, y - 33, CW, 35);
  }

  /* ---------- 저장 ---------- */
  var store = { fav: null, items: ['ticket', 'keyring'] };
  try { var raw = JSON.parse(localStorage.getItem(KEY)); if (raw && Array.isArray(raw.items)) store = { fav: raw.fav, items: raw.items.filter(function (i) { return ITEMS.some(function (t) { return t.id === i; }); }) }; } catch (e) { /* 저장 공간을 못 쓰면 기본값 */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 이번 방문 동안만 유지 */ } }

  var view = document.getElementById('lockerRoom'), demo = false, sheet = new Image(), bg = null, timer = 0, drawn = '';
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), acts = {}, nextAction = {};
  function owned() { return demo ? [2, 99, 7, 5] : WON.PLAYERS.map(function (p) { return p.no; }).filter(WON.players.has); }
  function favorite() {
    if (demo) return 99;
    var o = owned(); return o.indexOf(store.fav) >= 0 ? store.fav : o.length ? o[0] : null;
  }
  function items() { return demo ? ['ticket', 'keyring'] : store.items; }
  var room = canvas(W, H), still = null;
  function build() {
    if (!bg) bg = base();
    drawn = ''; still = canvas(W, H); var g = still.getContext('2d'), o = owned(), f = favorite();
    g.drawImage(bg, 0, 0);
    LEFT.concat(RIGHT).forEach(function (no) {
      var at = place(no); shear(g, locker(no, { has: o.indexOf(no) >= 0, fav: no === f, items: items() }), at.x, at.y, at.right);
    });
  }

  /* ---------- 선수 상태 ----------
     첫 영입과 최애 인사는 끝까지 보여 주고, 터치는 개인 행동을 끊는다. 반응은 쌓아 두지 않는다. */
  function stateOf(no) { return acts[no] ? acts[no].s : 'idle'; }
  function play(no, s) {
    var cur = stateOf(no);
    if (owned().indexOf(no) < 0) return false;
    if (s === 'touch' && (cur === 'touch' || cur === 'special' || cur === 'unlock')) return false;
    if (s === 'action' && cur !== 'idle') return false;
    if (s === 'special' && cur === 'unlock') return false;
    acts[no] = { s: s, t: Date.now() };
    return true;
  }
  function rest(no, now) { nextAction[no] = now + 5000 + Math.random() * 9000; }
  function step(now) {
    var o = owned(), busy = 0;
    Object.keys(acts).forEach(function (k) {
      if (o.indexOf(Number(k)) < 0 || now - acts[k].t >= LAST[acts[k].s]) { delete acts[k]; rest(k, now); } else if (acts[k].s === 'action') busy++;
    });
    if (calm.matches) return;
    o.forEach(function (no, i) { if (!nextAction[no]) nextAction[no] = now + 1500 + i * 1700 + Math.random() * 2500; });
    o.filter(function (no) { return !acts[no] && nextAction[no] <= now; }).sort(function (a, c) { return nextAction[a] - nextAction[c]; })
      .forEach(function (no) { if (busy < 2 && play(no, 'action')) busy++; });
  }
  function crowd() { return owned().map(function (no) { return { no: no, x: SPOT[no][0], y: SPOT[no][1] }; }).sort(function (a, c) { return a.y - c.y; }); }
  function jump(no, now) {
    var a = acts[no], e = a ? now - a.t : 0;
    return calm.matches || !a || a.s === 'action' || e > 380 ? 0 : Math.round(Math.sin(e / 380 * Math.PI) * (a.s === 'touch' ? 6 : 10));
  }
  function paint(now) {
    if (!still) build();
    var list = crowd(), key = list.map(function (s) {
      s.state = stateOf(s.no); s.j = jump(s.no, now);
      s.breath = !calm.matches && s.state === 'idle' && Math.floor(now / 480 + s.no) % 4 < 2;
      s.spark = s.state === 'unlock' ? 1 + Math.floor(now / 160) % 3 : 0;
      return [s.no, s.state, s.j, s.breath, s.spark];
    }).join('|') + (sheet.naturalWidth ? '+' : '');
    if (key === drawn) return;
    drawn = key;
    var b = brush(room), g = b.g;
    g.drawImage(still, 0, 0);
    list.concat({ bench: true, y: 392 }).sort(function (a, c) { return a.y - c.y; }).forEach(function (s) {
      if (s.bench) { bench(b); return; }
      shadow(b, s.x, s.y, 1);
      if (sheet.naturalWidth) sprite(g, sheet, s.no, s.x, s.y - s.j, s.state, s.breath);
    });
    list.forEach(function (s) {
      if (s.spark) [[-46, -96], [48, -78], [40, -114]].forEach(function (d, i) {
        var r = 2 + (s.spark + i) % 3, x = s.x + d[0], y = s.y + d[1];
        b.r(x - r * 2, y, r * 4 + 1, 1, '#fff'); b.r(x, y - r * 2, 1, r * 4 + 1, '#fff'); b.r(x - 1, y - 1, 3, 3, '#fff');
      });
    });
    var v = view.getContext('2d'); v.imageSmoothingEnabled = false; v.drawImage(room, 0, 0, view.width, view.height);
  }
  function loop() {
    var now = Date.now(), quick;
    clearTimeout(timer);
    step(now); paint(now);
    quick = Object.keys(acts).some(function (k) { return acts[k].s !== 'action' && now - acts[k].t < 400; });
    if (!document.hidden && (owned().length && !calm.matches || Object.keys(acts).length)) timer = setTimeout(loop, quick ? 40 : 160);
  }
  /* 화면에서 누른 점이 어느 선수 위인지 (앞에 선 선수 먼저) */
  var alpha = null;
  function hit(x, y) {
    var list = crowd().reverse(), i, s, u, v, k;
    if (!alpha && sheet.naturalWidth) { var c = canvas(CW * 10, CH * 5), g = c.getContext('2d'); g.drawImage(sheet, 0, 0); try { alpha = g.getImageData(0, 0, c.width, c.height).data; } catch (e) { alpha = null; } }
    for (i = 0; i < list.length; i++) {
      s = list[i]; u = Math.round(x - s.x + CW / 2); v = Math.round(y - s.y + 122);
      if (u < 0 || v < 0 || u >= CW || v >= CH) continue;
      if (!alpha) { if (Math.abs(x - s.x) < 28 && y > s.y - 112) return s.no; continue; }
      k = ((STATES.indexOf(stateOf(s.no)) * CH + v) * CW * 10 + SHEET.indexOf(s.no) * CW + u) * 4 + 3;
      if (alpha[k]) return s.no;
    }
    return null;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) loop(); });

  /* 최애 라커 정면 (160 x 200) */
  function close(cv) {
    var f = favorite(); if (!f) return;
    var c = canvas(160, 200), b = brush(c), side = LEFT.indexOf(f) >= 0 ? LEFT : RIGHT, i = side.indexOf(f), o = owned();
    b.r(0, 0, 160, 200, '#e8f1ff'); b.r(0, 0, 160, 5, C.royal); b.r(0, 6, 160, 2, C.cyan);
    b.r(0, 170, 160, 30, '#c6d1e4'); b.r(0, 170, 160, 3, '#93a4c2'); b.r(0, 185, 160, 1, '#a9b8d1'); [20, 70, 120].forEach(function (x) { b.r(x, 173, 1, 12, '#a9b8d1'); b.r(x + 25, 186, 1, 14, '#a9b8d1'); });
    [[side[i - 1], 16], [side[i + 1], 144]].forEach(function (n) { if (n[0]) c.getContext('2d').drawImage(locker(n[0], { has: o.indexOf(n[0]) >= 0, items: [] }), n[1], 12); });
    c.getContext('2d').drawImage(locker(f, { has: true, fav: true, items: items() }), 80, 12);
    shadow(b, 41, 188, 1); if (sheet.naturalWidth) sprite(c.getContext('2d'), sheet, f, 41, 188, 'idle');
    var v = cv.getContext('2d'); v.imageSmoothingEnabled = false; v.drawImage(c, 0, 0, cv.width, cv.height);
  }

  window.LOCKER = {
    ITEMS: ITEMS, ORDER: LEFT.concat(RIGHT), W: W, H: H, LW: LW, LH: LH, place: place, owned: owned, favorite: favorite, items: items, closeUp: close,
    isDemo: function () { return demo; },
    stateOf: stateOf, hit: hit,
    setDemo: function (v) { demo = v; acts = {}; nextAction = {}; build(); loop(); },
    setFavorite: function (no) { if (no === favorite()) return; store.fav = no; save(); play(no, 'special'); build(); loop(); },
    toggleItem: function (id) { var i = store.items.indexOf(id); if (i < 0) store.items.push(id); else store.items.splice(i, 1); save(); build(); loop(); return i < 0; },
    welcome: function (no) { play(no, 'unlock'); build(); loop(); },
    touch: function (no) { var ok = play(no, 'touch'); loop(); return ok; },
    refresh: function () { build(); loop(); }
  };
  sheet.onload = loop;
  sheet.src = 'assets/images/cast/states.webp?v=20261229r';
  build(); loop();
})();
