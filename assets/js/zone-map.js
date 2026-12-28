/* WONPICK goods zone simulator: isometric store, walking fans, collected players, guide, zone panel. */
(function () {
  'use strict';

  /* ---------- canvas & 2:1 isometric grid ---------- */
  var W = 320, H = 246;
  var OX = 140, OY = 72;        // screen position of tile (0, 0)
  var COLS = 20, ROWS = 15;
  var WALL_H = 58;
  var MAX_SCALE = 6;

  function iso(tx, ty) { return { x: OX + (tx - ty) * 8, y: OY + (tx + ty) * 4 }; }
  function R(v) { return Math.round(v); }

  /* ---------- zone geometry in tile space ---------- */
  var GEO = {
    uniform: {
      tiles: { x0: 1, y0: 1, x1: 6, y1: 6 },
      pin: { x: 4, y: 3.4, z: 34 },
      queue: { y: 6.62, x0: 3.8, step: 1.15, approach: 7.18, node: 'uIn', face: 'N' },
      guide: { x: 8.6, y: 8.2 },
      serve: 4.2
    },
    cheer: {
      tiles: { x0: 10, y0: 1, x1: 18, y1: 4 },
      pin: { x: 14.2, y: 3.0, z: 30 },
      queue: { y: 5.12, x0: 11.8, step: 1.15, approach: 5.68, node: 'sIn', face: 'N' },
      guide: { x: 16.8, y: 6.2 },
      serve: 2.8
    },
    collab: {
      tiles: { x0: 1, y0: 9, x1: 7, y1: 12 },
      pin: { x: 3.4, y: 10.4, z: 30 },
      queue: { y: 8.55, x0: 2.6, step: 1.15, approach: 8.02, node: 'cIn', face: 'S' },
      guide: { x: 7.8, y: 8.8 },
      serve: 3.6
    },
    pickup: {
      tiles: { x0: 11, y0: 8, x1: 17, y1: 11 },
      pin: { x: 14.6, y: 9.0, z: 30 },
      queue: { y: 11.65, x0: 11.6, step: 1.15, approach: 12.22, node: 'pIn', face: 'N' },
      guide: { x: 17.5, y: 12.6 },
      serve: 2.4
    },
    photo: {
      tiles: { x0: 7, y0: 12, x1: 10, y1: 15 },
      pin: { x: 8.6, y: 12.4, z: 35 },
      queue: { y: 13.55, x0: 8.0, step: 1.1, approach: 12.95, node: 'photoN', face: 'S', parallel: true },
      guide: { x: 10.7, y: 12.5 },
      serve: 3.4
    }
  };
  var ZONE_IDS = ['uniform', 'cheer', 'collab', 'pickup', 'photo'];
  var WON_ZONE_IDS = ['uniform', 'cheer', 'collab', 'pickup'];

  var PHOTO_ZONE = {
    id: 'photo', no: 'P', short: '포토존', name: '포토존',
    desc: WON.GAME.short + ' ' + WON.GAME.awayShort + '전 포토 프레임과 링라이트가 준비된 포토존이에요. 경기 시작 전에 들러서 사진 남기고 가세요.',
    items: [], meta: {}
  };

  /* ---------- walking network ---------- */
  var NODES = {
    door: { x: 19.0, y: 14.6 },
    front: { x: 16.9, y: 12.9 },
    pIn: { x: 16.2, y: 12.3 },
    photoN: { x: 9.5, y: 11.3 },
    hub: { x: 10.2, y: 7.6 },
    uIn: { x: 7.6, y: 6.62 },
    cIn: { x: 7.7, y: 8.55 },
    sIn: { x: 11.2, y: 5.12 }
  };
  var LINKS = [
    ['door', 'front'], ['front', 'pIn'], ['front', 'photoN'], ['photoN', 'hub'],
    ['hub', 'uIn'], ['hub', 'cIn'], ['hub', 'sIn'], ['uIn', 'cIn']
  ];
  var ADJ = {};
  LINKS.forEach(function (l) {
    (ADJ[l[0]] = ADJ[l[0]] || []).push(l[1]);
    (ADJ[l[1]] = ADJ[l[1]] || []).push(l[0]);
  });

  function nearestNode(x, y) {
    var best = 'hub', bd = Infinity;
    Object.keys(NODES).forEach(function (id) {
      var n = NODES[id];
      var d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y);
      if (d < bd) { bd = d; best = id; }
    });
    return best;
  }

  function routeNodes(from, to) {
    if (from === to) return [from];
    var queue = [[from]], seen = {};
    seen[from] = true;
    while (queue.length) {
      var path = queue.shift(), last = path[path.length - 1];
      var next = ADJ[last] || [];
      for (var i = 0; i < next.length; i++) {
        var n = next[i];
        if (seen[n]) continue;
        seen[n] = true;
        if (n === to) return path.concat(n);
        queue.push(path.concat(n));
      }
    }
    return [from, to];
  }

  function nodePoints(ids) {
    return ids.map(function (id) { return { x: NODES[id].x, y: NODES[id].y }; });
  }

  /* route from a position (near `fromNode`) to a node, as tile points */
  function pathFromNode(fromNode, toNode) {
    return nodePoints(routeNodes(fromNode, toNode));
  }

  /* ---------- crowd spots ---------- */
  var BROWSE_SPOTS = {
    uniform: [
      { x: 2.5, y: 3.6, face: 'N', node: 'uIn' },
      { x: 2.3, y: 5.2, face: 'N', node: 'uIn' },
      { x: 5.6, y: 3.2, face: 'N', node: 'uIn' }
    ],
    cheer: [
      { x: 12.4, y: 3.0, face: 'N', node: 'sIn' },
      { x: 15.0, y: 3.0, face: 'N', node: 'sIn' },
      { x: 17.2, y: 2.4, face: 'N', node: 'sIn' }
    ],
    collab: [
      { x: 2.5, y: 10.6, face: 'S', node: 'cIn' },
      { x: 3.6, y: 11.9, face: 'S', node: 'cIn' },
      { x: 5.6, y: 11.8, face: 'S', node: 'cIn' },
      { x: 6.6, y: 10.2, face: 'S', node: 'cIn' }
    ],
    pickup: [
      { x: 15.6, y: 9.6, face: 'N', node: 'pIn' }
    ]
  };

  var WANDER_SPOTS = [
    { x: 8.2, y: 6.3, node: 'hub' }, { x: 5.4, y: 7.6, node: 'uIn' }, { x: 9.0, y: 9.4, node: 'hub' },
    { x: 12.6, y: 6.4, node: 'hub' }, { x: 16.4, y: 6.8, node: 'hub' }, { x: 14.6, y: 12.1, node: 'front' },
    { x: 10.9, y: 11.9, node: 'photoN' }, { x: 17.6, y: 10.6, node: 'front' }, { x: 8.6, y: 8.2, node: 'hub' },
    { x: 12.2, y: 9.6, node: 'pIn' }, { x: 13.6, y: 6.2, node: 'hub' }, { x: 6.4, y: 8.0, node: 'cIn' }
  ];

  /* ---------- smooth isometric drawing helpers (tile space -> screen units) ---------- */
  var JERSEYS = {
    home: ['#1f3f9f', '#62cfe6'], away: ['#6fd0c0', '#ee4f8c'], third: ['#2b55d8', '#b9d8ff'],
    libero: ['#f06aa3', '#7fe0cf'], replica: ['#3a7fe0', '#a5ecf7'], navy: ['#1b2c55', '#dfe9fb'],
    white: ['#f4f8ff', '#7db4ff'], sky: ['#9cc8ff', '#ffffff']
  };

  function rand01(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function up(p, z) { return { x: p.x, y: p.y - z }; }
  function poly(ctx, pts, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.closePath(); ctx.fill();
  }
  function rr(ctx, x, y, w, h, r, fill, stroke, lw) {
    ctx.beginPath();
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.6; ctx.stroke(); }
  }
  function dot(ctx, x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  /* draw inside a plane; local units are screen units (1 tile = 8), y grows downward */
  function onFront(ctx, x0, y, z, fn) {      // faces the viewer, runs along x
    var p = iso(x0, y); ctx.save(); ctx.transform(1, 0.5, 0, 1, p.x, p.y - z); fn(ctx); ctx.restore();
  }
  function onSide(ctx, x, y1, z, fn) {       // faces the viewer, runs along y (left = larger y)
    var p = iso(x, y1); ctx.save(); ctx.transform(1, -0.5, 0, 1, p.x, p.y - z); fn(ctx); ctx.restore();
  }
  function onFloor(ctx, x0, y0, z, fn) {
    var p = iso(x0, y0); ctx.save(); ctx.transform(1, 0.5, -1, 0.5, p.x, p.y - z); fn(ctx); ctx.restore();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 800) + ' ' + size + "px SUIT, 'Apple SD Gothic Neo', sans-serif";
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  }

  function groundShadow(ctx, x0, y0, x1, y1, a) {
    ctx.save();
    [0.34, 0.18, 0.04].forEach(function (m) {
      onFloor(ctx, x0 - m + 0.1, y0 - m + 0.14, 0, function () {
        rr(ctx, 0, 0, (x1 - x0 + 2 * m) * 8, (y1 - y0 + 2 * m) * 8, 3, 'rgba(38,78,150,' + (a || 0.07) + ')');
      });
    });
    ctx.restore();
  }

  /* solid box standing on the floor (or on z0) */
  function box(ctx, x0, y0, x1, y1, h, col, z0, noShadow) {
    z0 = z0 || 0;
    if (!noShadow && !z0) groundShadow(ctx, x0, y0, x1, y1);
    var a = iso(x0, y0), b = iso(x1, y0), c = iso(x1, y1), d = iso(x0, y1), t = z0 + h;
    poly(ctx, [up(b, t), up(c, t), up(c, z0), up(b, z0)], col[1]);
    poly(ctx, [up(d, t), up(c, t), up(c, z0), up(d, z0)], col[2]);
    var g = ctx.createLinearGradient(0, c.y - t, 0, c.y - z0);
    g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(40,80,160,0.12)');
    poly(ctx, [up(d, t), up(c, t), up(b, t), up(b, z0), up(c, z0), up(d, z0)], g);
    poly(ctx, [up(a, t), up(b, t), up(c, t), up(d, t)], col[0]);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.55; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(d.x, d.y - t); ctx.lineTo(c.x, c.y - t); ctx.lineTo(b.x, b.y - t); ctx.stroke();
  }
  var WHITE = ['#ffffff', '#dbe7fb', '#edf3ff'];
  var BLUE = ['#5b95ff', '#1c57d6', '#2f73f5'];
  var NAVY = ['#33508c', '#15264d', '#1e3365'];
  var SKY = ['#dcebff', '#a9c9fb', '#c3dbff'];

  /* a T-shirt / jersey centred on x, hanging from y */
  function shirt(ctx, x, y, w, kind, num) {
    var j = JERSEYS[kind], s = w / 10;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-1.6, 0); ctx.lineTo(-5, 1.7); ctx.lineTo(-4, 4.4); ctx.lineTo(-3, 4); ctx.lineTo(-3.1, 10.4);
    ctx.quadraticCurveTo(0, 11, 3.1, 10.4); ctx.lineTo(3, 4); ctx.lineTo(4, 4.4); ctx.lineTo(5, 1.7); ctx.lineTo(1.6, 0);
    ctx.quadraticCurveTo(0, 1.7, -1.6, 0); ctx.closePath();
    ctx.fillStyle = j[0]; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = j[1]; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.moveTo(-3, 11); ctx.lineTo(3.4, 6.2); ctx.lineTo(3.4, 7.6); ctx.lineTo(-1, 11); ctx.fill();
    ctx.fillRect(-5.2, 3.5, 1.7, 1.2); ctx.fillRect(3.5, 3.5, 1.7, 1.2);
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#001a55'; ctx.fillRect(1.6, 0, 4, 11);
    ctx.restore();
    if (num) text(ctx, num, 0, 5.3, 3.8, '#ffffff');
    ctx.restore();
  }

  /* folded stack: small coloured slabs on a table top */
  function stack(ctx, x, y, z, w, d, cols) {
    cols.forEach(function (c, i) { box(ctx, x, y, x + w, y + d, 1.5, [c, shadeHex(c, 0.8), shadeHex(c, 0.9)], z + i * 1.6, true); });
  }
  function shadeHex(hex, k) {
    var n = [1, 3, 5].map(function (i) { return Math.round(parseInt(hex.substr(i, 2), 16) * k); });
    return 'rgb(' + n.join(',') + ')';
  }

  function plant(ctx, tx, ty, s) {
    var p = iso(tx, ty);
    groundShadow(ctx, tx - 0.25, ty - 0.25, tx + 0.25, ty + 0.25);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
    [[-5, -17, '#3f9f82'], [5, -17, '#3f9f82'], [-2.6, -21, '#57b896'], [3, -21.5, '#57b896'], [0, -24, '#79d0b0']].forEach(function (l) {
      ctx.fillStyle = l[2]; ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(l[0] * 1.5 - 1.5, l[1] * 0.6, l[0], l[1]);
      ctx.quadraticCurveTo(l[0] * 0.5 + 2, l[1] * 0.6, 0, -6); ctx.fill();
    });
    rr(ctx, -3.6, -7.5, 7.2, 8, 1.8, '#ffffff'); rr(ctx, 0.6, -7.5, 3, 8, 1.6, '#d6e4fb');
    ctx.restore();
  }

  /* ---------- static furniture, depth sorted with people ---------- */
  var PROPS = [];
  function prop(d, fn) { PROPS.push({ d: d, draw: fn }); }

  function rackY(ctx, x, y0, y1, kinds) {
    groundShadow(ctx, x - 0.2, y0, x + 0.2, y1);
    var a = iso(x, y0), b = iso(x, y1), top = 21;
    ctx.strokeStyle = '#8fa9d6'; ctx.lineWidth = 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - top); ctx.lineTo(b.x, b.y - top); ctx.lineTo(b.x, b.y); ctx.stroke();
    kinds.forEach(function (k, i) {
      var y = y0 + (y1 - y0) * (i + 0.55) / kinds.length;
      onSide(ctx, x + 0.05, y, top - 1, function () { shirt(ctx, 0, 0, 13, k); });
    });
  }
  function rackX(ctx, x0, x1, y, kinds) {
    groundShadow(ctx, x0, y - 0.2, x1, y + 0.2);
    var a = iso(x0, y), b = iso(x1, y), top = 21;
    ctx.strokeStyle = '#8fa9d6'; ctx.lineWidth = 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - top); ctx.lineTo(b.x, b.y - top); ctx.lineTo(b.x, b.y); ctx.stroke();
    kinds.forEach(function (k, i) {
      onFront(ctx, x0 + (x1 - x0) * (i + 0.5) / kinds.length, y + 0.05, top - 1, function () { shirt(ctx, 0, 0, 12, k); });
    });
  }

  function buildProps() {
    /* 01 유니폼 & 마킹 */
    prop(3.3, function (ctx) {
      box(ctx, 2.6, 0.5, 5.4, 1.7, 33, WHITE);
      onFront(ctx, 2.6, 1.7, 33, function () {
        rr(ctx, 0, 0, 22.4, 5, 0, '#2f73f5'); text(ctx, 'FITTING', 11.2, 2.7, 3.2, '#fff');
        [1.4, 11.9].forEach(function (x, k) {
          rr(ctx, x, 7, 9.2, 25, 1, k ? '#a9cbff' : '#8db8ff');
          ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 0.6;
          for (var i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + i * 1.85, 7.6); ctx.lineTo(x + i * 1.85, 31.5); ctx.stroke(); }
        });
      });
    });
    prop(4.2, function (ctx) { rackY(ctx, 1.4, 1.9, 4.1, ['home', 'home', 'third', 'away']); });
    prop(6.9, function (ctx) { rackY(ctx, 1.4, 4.4, 6.0, ['libero', 'replica', 'home']); });
    prop(9.75, function (ctx) {
      box(ctx, 3.1, 5.0, 5.9, 5.85, 12, BLUE);
      onFront(ctx, 3.1, 5.85, 12, function () { rr(ctx, 1.6, 3, 19.2, 6.4, 1.6, 'rgba(255,255,255,0.18)'); text(ctx, '선수 마킹', 11.2, 6.4, 4.2, '#fff'); });
      box(ctx, 3.4, 5.15, 4.15, 5.65, 5, NAVY, 12, true);
      onFloor(ctx, 4.5, 5.12, 12.2, function () { rr(ctx, 0, 0, 8.4, 4.6, 0.8, '#eaf2ff'); text(ctx, '99', 4.2, 2.4, 4, '#1f3f9f'); });
    });

    /* 02 응원용품 */
    prop(13.9, function (ctx) {
      box(ctx, 11.4, 1.7, 13.7, 2.6, 11, WHITE);
      onFront(ctx, 11.4, 2.6, 11, function () { rr(ctx, 1.4, 2, 15.6, 3.2, 0.8, '#bcd6ff'); rr(ctx, 1.4, 6.2, 15.6, 3.2, 0.8, '#9cc3ff'); });
      stack(ctx, 11.55, 1.85, 11, 0.55, 0.55, ['#1f3f9f', '#62cfe6', '#ffffff', '#2f73f5']);
      stack(ctx, 12.3, 1.85, 11, 0.55, 0.55, ['#6fd0c0', '#ffffff', '#6fd0c0']);
      stack(ctx, 13.03, 1.85, 11, 0.55, 0.55, ['#2f73f5', '#a9cbff', '#1f3f9f']);
    });
    prop(17.1, function (ctx) {
      box(ctx, 14.7, 1.7, 17, 2.6, 11, WHITE);
      onFront(ctx, 14.7, 2.6, 11, function () { rr(ctx, 1.4, 2, 15.6, 7.4, 0.8, '#d6e6ff'); text(ctx, 'CHEER', 9.2, 5.8, 4, '#2f73f5'); });
      [14.85, 15.5, 16.2].forEach(function (x, i) {
        box(ctx, x, 1.95, x + 0.5, 2.35, 7, i % 2 ? SKY : WHITE, 11, true);
        onFront(ctx, x, 2.35, 18, function () { dot(ctx, 2, 3.4, 1.3, i % 2 ? '#ffffff' : '#2f73f5'); });
      });
    });
    prop(16.05, function (ctx) {            // light sticks
      box(ctx, 12, 3.35, 13.3, 4.0, 8, NAVY);
      for (var i = 0; i < 5; i++) {
        var p = iso(12.2 + i * 0.23, 3.68), y = p.y - 8;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x, y - 6); ctx.stroke();
        dot(ctx, p.x, y - 8, 2.5, '#dff0ff'); dot(ctx, p.x, y - 8, 1.6, i % 2 ? '#ffd15c' : '#4d94ff'); dot(ctx, p.x - 0.8, y - 8.9, 0.6, '#fff');
      }
    });
    prop(19.6, function (ctx) {
      box(ctx, 15.4, 3.3, 17.2, 4.0, 8, SKY);
      stack(ctx, 15.55, 3.4, 8, 0.5, 0.45, ['#ffffff', '#2f73f5']); stack(ctx, 16.2, 3.4, 8, 0.5, 0.45, ['#62cfe6', '#ffffff', '#1f3f9f']);
    });

    /* 03 콜라보 & 손그림 */
    prop(11.9, function (ctx) {
      box(ctx, 1.4, 9.4, 3.1, 10.2, 10, WHITE);
      onFront(ctx, 1.4, 10.2, 10, function () { rr(ctx, 1.2, 2, 11.2, 5.6, 1, '#d6e6ff'); });
      ['#ee4f8c', '#2f73f5', '#ffd15c', '#57b896'].forEach(function (c, i) {
        var p = iso(1.7 + i * 0.36, 9.8); ctx.strokeStyle = '#8fa9d6'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.arc(p.x, p.y - 15, 1.1, 0, 7); ctx.stroke(); rr(ctx, p.x - 1.5, p.y - 14, 3, 3.6, 0.9, c);
      });
    });
    prop(14.4, function (ctx) { rackX(ctx, 4.1, 6.7, 9.5, ['navy', 'white', 'sky', 'navy']); });
    prop(14.5, function (ctx) {
      box(ctx, 2.2, 11.0, 4.7, 11.8, 9, WHITE);
      onFront(ctx, 2.2, 11.8, 9, function () { rr(ctx, 1.4, 1.8, 17.2, 5.4, 1.2, '#2f73f5'); text(ctx, '손그림 굿즈', 10, 4.6, 3.8, '#fff'); });
      stack(ctx, 2.4, 11.15, 9, 0.5, 0.5, ['#1b2c55', '#ffffff']); stack(ctx, 3.1, 11.15, 9, 0.5, 0.5, ['#a9cbff', '#2f73f5', '#ffffff']); stack(ctx, 3.85, 11.15, 9, 0.5, 0.5, ['#ffffff', '#1b2c55']);
    });
    prop(17.3, function (ctx) {
      box(ctx, 5.4, 11.0, 6.7, 11.8, 9, SKY);
      box(ctx, 5.6, 11.2, 6.5, 11.6, 5, BLUE, 9, true);
      var p = iso(6.05, 11.4); ctx.strokeStyle = '#1b2c55'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(p.x, p.y - 14.5, 2.6, Math.PI, 0); ctx.stroke();
    });

    /* 04 픽업 데스크 */
    prop(19.6, function (ctx) {
      box(ctx, 11.4, 8.1, 16.6, 8.7, 20, WHITE);
      onFront(ctx, 11.4, 8.7, 20, function () {
        for (var r = 0; r < 2; r++) for (var i = 0; i < 6; i++) {
          rr(ctx, 1.4 + i * 6.7, 1.8 + r * 8.6, 5.9, 7.2, 0.8, '#d3e3ff');
          var c = ['#2f73f5', '#ffffff', '#8db8ff', '#1f3f9f'][(i + r * 2) % 4];
          rr(ctx, 2.4 + i * 6.7, 4.4 + r * 8.6, 3.9, 4.6, 0.6, c); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(4 + i * 6.7, 4.4 + r * 8.6, 0.8, 4.6);
        }
      });
    });
    prop(23.7, function (ctx) {
      box(ctx, 11.5, 10.1, 16.8, 11.0, 12, BLUE);
      onFront(ctx, 11.5, 11.0, 12, function () { rr(ctx, 2, 2.6, 38.4, 7, 2, 'rgba(255,255,255,0.18)'); text(ctx, 'PICK UP', 21.2, 6.3, 5.4, '#fff'); });
      [12.2, 13.6, 15.0].forEach(function (x) {
        box(ctx, x, 10.45, x + 0.7, 10.6, 5.4, NAVY, 12.6, true);
        onFront(ctx, x, 10.6, 17.6, function () { rr(ctx, 0.5, 0.5, 4.6, 3.8, 0.4, '#8fd0ff'); });
      });
      box(ctx, 16.1, 10.3, 16.55, 10.7, 14, WHITE, 12, true);
      onFront(ctx, 16.1, 10.7, 26, function () { rr(ctx, 0.4, 1, 2.8, 2.8, 0.2, '#1b2c55'); rr(ctx, 1, 1.6, 1.6, 1.6, 0, '#fff'); });
    });
    prop(27.4, function (ctx) {
      var pts = [13.2, 14.7, 16.2].map(function (x) { return iso(x, 11.3); });
      ctx.strokeStyle = '#4d94ff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y - 9);
      ctx.quadraticCurveTo((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2 - 4.5, pts[1].x, pts[1].y - 9);
      ctx.quadraticCurveTo((pts[1].x + pts[2].x) / 2, (pts[1].y + pts[2].y) / 2 - 4.5, pts[2].x, pts[2].y - 9); ctx.stroke();
      pts.forEach(function (p) { rr(ctx, p.x - 2.2, p.y - 1, 4.4, 2, 1, '#8fa9d6'); rr(ctx, p.x - 0.7, p.y - 10, 1.4, 10, 0.6, '#5a7bb8'); dot(ctx, p.x, p.y - 10.4, 1.3, '#2f73f5'); });
    });

    /* 포토존 */
    prop(19.9, function (ctx) {
      box(ctx, 7.1, 12.3, 10.1, 12.5, 32, SKY);
      onFront(ctx, 7.1, 12.5, 32, function () {
        ctx.save(); rr(ctx, 1, 1, 22, 30, 1); ctx.clip();
        var g = ctx.createLinearGradient(0, 0, 22, 30); g.addColorStop(0, '#5b95ff'); g.addColorStop(1, '#1b46b8'); ctx.fillStyle = g; ctx.fillRect(0, 0, 24, 32);
        dot(ctx, 21, 5, 9, 'rgba(255,255,255,0.14)'); dot(ctx, 2, 28, 10, 'rgba(255,255,255,0.12)');
        ctx.restore();
        text(ctx, 'WONPICK', 12, 7, 4.6, '#fff'); text(ctx, GAME_LABEL(), 12, 12, 3, '#cfe3ff');
      });
    });
    prop(24.4, function (ctx) {
      var p = iso(10.4, 14.0);
      groundShadow(ctx, 10.2, 13.8, 10.6, 14.2);
      ctx.strokeStyle = '#5a7bb8'; ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 15); ctx.lineTo(p.x, p.y - 4); ctx.lineTo(p.x - 3, p.y); ctx.moveTo(p.x, p.y - 4); ctx.lineTo(p.x + 3, p.y); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(p.x, p.y - 20, 5, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#a9cbff'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(p.x, p.y - 20, 6.2, 0, 7); ctx.stroke();
    });

    /* 입구와 소품 */
    prop(32.2, function (ctx) { plant(ctx, 19.3, 12.6, 1); });
    prop(20.2, function (ctx) { plant(ctx, 6.1, 14.1, 0.85); });
    prop(9.1, function (ctx) { plant(ctx, 8.4, 0.7, 1.05); });
    prop(20.1, function (ctx) { plant(ctx, 19.4, 0.8, 0.95); });
    prop(16.5, function (ctx) {
      box(ctx, 1.6, 13.4, 4.4, 14.2, 6, BLUE); box(ctx, 1.6, 13.4, 4.4, 14.2, 2, SKY, 6, true);
    });
    prop(29.9, function (ctx) {
      box(ctx, 15.2, 13.9, 16.4, 14.2, 14, WHITE);
      onFront(ctx, 15.2, 14.2, 14, function () { rr(ctx, 0.8, 1, 8, 11, 0.8, '#2f73f5'); text(ctx, 'QR', 4.8, 5, 4.2, '#fff'); text(ctx, '픽업', 4.8, 9.2, 2.7, '#cfe3ff'); });
    });
  }
  function GAME_LABEL() { return WON.GAME.short + ' ' + WON.GAME.awayShort + '전'; }

  /* ---------- room ---------- */
  function paintBackdrop(ctx) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#f6f9ff'); g.addColorStop(1, '#dce9ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    dot(ctx, 288, 40, 62, 'rgba(120,170,255,0.16)'); dot(ctx, 300, 30, 36, 'rgba(90,150,255,0.16)'); dot(ctx, 18, 214, 60, 'rgba(120,170,255,0.18)');
  }
  var MAT = {
    '-1': ['#e8edf6', '#d4dcea'], 0: ['#d3f3e6', '#8fdcbd'], 1: ['#d6e6ff', '#94bdff'],
    2: ['#ffe9c9', '#f5bf70'], 3: ['#ffdcd5', '#f39c8d'], photo: ['#e3ecff', '#a9c5fb']
  };
  function paintFloor(ctx, sc) {
    var bk = iso(0, 0), r = iso(COLS, 0), f = iso(COLS, ROWS), l = iso(0, ROWS);
    ctx.save(); ctx.shadowColor = 'rgba(40,90,190,0.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 26;
    poly(ctx, [up(bk, 0), r, up(r, -7), up(f, -7), up(l, -7), l], '#b9d1f7'); ctx.restore();
    poly(ctx, [l, f, up(f, -7), up(l, -7)], '#c9dcfb'); poly(ctx, [f, r, up(r, -7), up(f, -7)], '#9dbdf2');
    var g = ctx.createLinearGradient(l.x, 0, r.x, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eef4ff');
    poly(ctx, [bk, r, f, l], g);
    ctx.strokeStyle = 'rgba(110,155,230,0.16)'; ctx.lineWidth = 0.5; ctx.beginPath();
    for (var x = 2; x < COLS; x += 2) { var a = iso(x, 0), b = iso(x, ROWS); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    for (var y = 2; y < ROWS; y += 2) { var c = iso(0, y), d = iso(COLS, y); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); }
    ctx.stroke();
    ZONE_IDS.forEach(function (id) {
      var t = GEO[id].tiles, key = id === 'photo' ? 'photo' : WON.zoneState(id, sc).level, m = MAT[key];
      onFloor(ctx, t.x0, t.y0, 0, function () { rr(ctx, 0, 0, (t.x1 - t.x0) * 8, (t.y1 - t.y0) * 8, 7, m[0], m[1], 0.9); });
    });
    onFloor(ctx, 17.1, 13.5, 0, function () { rr(ctx, 0, 0, 20, 10, 3, '#2f73f5'); rr(ctx, 1.2, 1.2, 17.6, 7.6, 2, null, 'rgba(255,255,255,0.6)', 0.6); text(ctx, 'WELCOME', 10, 5.2, 3.6, '#fff'); });
  }

  var PICS = {};
  function pic(name) {
    if (!PICS[name]) { PICS[name] = new Image(); PICS[name].onload = function () { artVersion++; }; PICS[name].src = 'assets/images/goods/' + name + '.webp'; }
    return PICS[name].complete && PICS[name].naturalWidth ? PICS[name] : null;
  }
  var artVersion = 0;
  function frame(ctx, x, y, w, h, name) {
    rr(ctx, x + 0.8, y + 1.2, w, h, 1.6, 'rgba(50,95,190,0.16)'); rr(ctx, x, y, w, h, 1.6, '#ffffff', '#c6dafb', 0.6);
    var im = pic(name), s = Math.min(w, h) - 2;
    if (im) ctx.drawImage(im, x + (w - s) / 2, y + (h - s) / 2, s, s);
  }
  function paintWalls(ctx) {
    var bl = iso(0, 0), ll = iso(0, ROWS), rt = iso(COLS, 0), T = WALL_H;
    var g1 = ctx.createLinearGradient(ll.x, 0, bl.x, 0); g1.addColorStop(0, '#f2f7ff'); g1.addColorStop(1, '#d9e7ff');
    poly(ctx, [up(bl, T), up(ll, T), ll, bl], g1);
    var g2 = ctx.createLinearGradient(bl.x, 0, rt.x, 0); g2.addColorStop(0, '#e7f0ff'); g2.addColorStop(1, '#fbfdff');
    poly(ctx, [up(bl, T), up(rt, T), rt, bl], g2);
    // big soft curves on the right wall
    onFront(ctx, 0, 0, T, function () {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, COLS * 8, T); ctx.clip();
      ctx.fillStyle = 'rgba(94,150,255,0.16)'; ctx.beginPath(); ctx.moveTo(0, T); ctx.bezierCurveTo(20, 10, 60, 60, 92, 30); ctx.bezierCurveTo(118, 6, 140, 30, 160, 8); ctx.lineTo(160, T); ctx.fill();
      ctx.restore();
      rr(ctx, 7, 9, 62, 20, 10, '#2f73f5'); text(ctx, 'WONPICK', 38, 19.6, 11.5, '#ffffff');
      frame(ctx, 86, 13, 16, 20, 'fan-towel-2627'); frame(ctx, 104, 13, 16, 20, 'knit-muffler'); frame(ctx, 122, 13, 16, 20, 'official-lightstick'); frame(ctx, 140, 13, 14, 20, 'emblem-hand-towel');
    });
    onSide(ctx, 0, ROWS, T, function () {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, ROWS * 8, T); ctx.clip();
      ctx.fillStyle = 'rgba(94,150,255,0.14)'; ctx.beginPath(); ctx.moveTo(0, 20); ctx.bezierCurveTo(30, 0, 60, 50, 120, 22); ctx.lineTo(120, T); ctx.lineTo(0, T); ctx.fill();
      ctx.restore();
      frame(ctx, 14, 12, 18, 22, 'hand-tee'); frame(ctx, 34, 12, 18, 22, 'stadium-bag');
      frame(ctx, 66, 10, 15, 19, 'authentic-libero'); frame(ctx, 82.5, 10, 15, 19, 'authentic-away'); frame(ctx, 99, 10, 15, 19, 'authentic-home');
    });
    // wall caps
    poly(ctx, [up(bl, T), up(ll, T), { x: ll.x - 3, y: ll.y - T - 1.5 }, { x: bl.x, y: bl.y - T - 3 }], '#2f73f5');
    poly(ctx, [up(bl, T), up(rt, T), { x: rt.x + 3, y: rt.y - T - 1.5 }, { x: bl.x, y: bl.y - T - 3 }], '#5b95ff');
    poly(ctx, [up(bl, 2.4), up(ll, 2.4), ll, bl], '#a9c8fb'); poly(ctx, [up(bl, 2.4), up(rt, 2.4), rt, bl], '#c1d8fd');
  }
  function paintWallDecor() {}

  function paintOverhead(ctx, sc) {
    var a = iso(COLS, 12.9), b = iso(COLS, ROWS);
    [a, b].forEach(function (p) { rr(ctx, p.x - 1.4, p.y - 34, 2.8, 34, 1.2, '#2f73f5'); });
    onSide(ctx, COLS, ROWS, 38, function () {
      rr(ctx, -2, 0, 21, 9.5, 3, sc.open ? '#2f73f5' : '#8496b8'); text(ctx, sc.open ? 'OPEN' : 'CLOSED', 8.5, 5, sc.open ? 5.4 : 4.4, '#fff');
    });
  }

  function paintDots(ctx, pts, color) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([0.1, 3.6]);
    ctx.beginPath(); pts.forEach(function (p, i) { var s = iso(p.x, p.y); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); });
    ctx.stroke(); ctx.restore();
  }
  function paintZoneOutline(ctx, id, color) {
    var t = GEO[id].tiles;
    onFloor(ctx, t.x0, t.y0, 0, function () { rr(ctx, -1.2, -1.2, (t.x1 - t.x0) * 8 + 2.4, (t.y1 - t.y0) * 8 + 2.4, 8, null, color, 1.4); });
  }

  /* ---------- people: 9-frame sheets (front, back, side x stand, step, step) ---------- */
  var CELL_W = 144, CELL_H = 240, PERSON_H = 25.5, SHEETS = {};
  var FAN_SHEETS = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'];
  function sheet(id) {
    if (!SHEETS[id]) { SHEETS[id] = new Image(); SHEETS[id].onload = function () { artVersion++; }; SHEETS[id].src = 'assets/images/cast/' + id + '.webp'; }
    var im = SHEETS[id];
    return im.complete && im.naturalWidth ? im : null;
  }
  FAN_SHEETS.concat(['guide', 's1', 's2']).forEach(sheet);

  function drawPerson(ctx, sx, sy, look, dir, frameNo, moving, opts) {
    opts = opts || {};
    ctx.fillStyle = 'rgba(30,66,140,0.17)'; ctx.beginPath(); ctx.ellipse(sx, sy, 6, 2.6, 0, 0, 7); ctx.fill();
    var im = sheet(look); if (!im) return;
    var h = PERSON_H * (opts.scale || 1), w = h * CELL_W / CELL_H;
    var col = (dir === 'N' ? 3 : dir === 'S' ? 0 : 6) + (moving ? 1 + frameNo : 0);
    ctx.save(); ctx.translate(sx, sy);
    if (dir === 'L') ctx.scale(-1, 1);
    ctx.drawImage(im, col * CELL_W, 0, CELL_W, CELL_H, -w / 2, -h * 0.965, w, h);
    ctx.restore();
    if (opts.bag) {
      var bx = sx + (dir === 'L' ? 5 : -8.4);
      ctx.strokeStyle = '#2f73f5'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(bx + 2, sy - 8.2, 1.2, Math.PI, 0); ctx.stroke();
      rr(ctx, bx, sy - 8, 4, 4.8, 0.6, '#ffffff', '#2f73f5', 0.5); dot(ctx, bx + 2, sy - 5.5, 0.9, '#2f73f5');
    }
    if (opts.pass) { rr(ctx, sx + 5, sy - 15, 4, 6, 0.9, '#1b2c55'); rr(ctx, sx + 5.6, sy - 14.3, 2.8, 4.2, 0.4, '#8fd0ff'); }
    if (opts.stick) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx + 6, sy - 9); ctx.lineTo(sx + 7, sy - 15); ctx.stroke(); dot(ctx, sx + 7.2, sy - 16.6, 2, '#dff0ff'); dot(ctx, sx + 7.2, sy - 16.6, 1.2, '#4d94ff'); }
    if (opts.tag) {
      ctx.font = "800 5px SUIT, sans-serif"; var tw = ctx.measureText(opts.tag).width + 6, ty = sy - h - 5.5;
      rr(ctx, sx - tw / 2, ty, tw, 7.4, 3.7, opts.tagColor || '#1b2c55'); text(ctx, opts.tag, sx, ty + 3.9, 5, '#fff');
    }
  }

  /* ---------- the simulator ---------- */
  function ZoneMap(root) {
    var canvas = root.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var stage = canvas.parentElement;
    var chips = root.querySelector('.map-zones');
    var tabsEl = root.querySelector('.zone-tabs');
    var statusEl = root.querySelector('.map-status');
    var bubble = root.querySelector('.map-bubble');
    var panelEl = root.querySelector('.zone-panel');
    var pop = root.querySelector('.map-pop');
    var zoneButtons = [];
    var tabButtons = [];

    var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reduced = !!(motionQuery && motionQuery.matches);

    buildProps();
    PROPS.sort(function (a, b) { return a.d - b.d; });

    var state = {
      t: 0, last: 0, raf: 0, visible: true,
      hover: null, selected: null, popOpen: false, tour: false, lastPanel: null,
      fans: [], nextId: 1, spawnTimer: 0,
      sparks: [], flash: null,
      guide: { x: 18.6, y: 14.3, dir: 'S', moving: false, path: [], done: null, node: 'door', gridX: 18, gridY: 14 },
      guideNode: 'door'
    };
    var staffSeeds = [
      { x: 12.45, y: 9.72, dir: 'S', id: 901, look: staffLook(901) },
      { x: 13.75, y: 9.72, dir: 'S', id: 902, look: staffLook(902) },
      { x: 15.05, y: 9.72, dir: 'S', id: 903, look: staffLook(903) },
      { x: 4.6, y: 4.75, dir: 'S', id: 904, look: staffLook(904) }
    ];
    function staffLook(id) { return id % 2 ? 's1' : 's2'; }

    function zoneInfo(id) { return id === 'photo' ? PHOTO_ZONE : WON.ZONES.filter(function (z) { return z.id === id; })[0]; }
    function zoneStateFor(id, sc) {
      if (id === 'photo') return null;
      return WON.zoneState(id, sc);
    }

    /* ----- simulation targets ----- */
    function targets(sc) {
      var out = { queues: {}, browse: {}, wander: 0, photo: 0 };
      if (!sc.open) {
        WON_ZONE_IDS.forEach(function (id) { out.queues[id] = 0; out.browse[id] = 0; });
        return out;
      }
      var lvl = Math.max(0, Math.min(3, sc.level));
      WON_ZONE_IDS.forEach(function (id) {
        var zs = WON.zoneState(id, sc);
        out.queues[id] = Math.min(zs.queue, queueSlots(id));
        out.browse[id] = id === 'pickup' ? (lvl >= 2 ? 1 : 0) : Math.min([0, 1, 1, 2][lvl], BROWSE_SPOTS[id].length);
      });
      out.wander = [2, 3, 5, 7][lvl];
      out.photo = [0, 1, 1, 2][lvl];
      return out;
    }

    function queueSlots(id) {
      return id === 'photo' ? 2 : 5;
    }

    function slotPos(id, i) {
      var q = GEO[id].queue;
      return { x: q.x0 + i * q.step, y: q.y };
    }

    /* ----- fan factory ----- */
    function freshLook(id) {
      var best = null, low = 1e9;
      FAN_SHEETS.forEach(function (_, i) {
        var k = FAN_SHEETS[(i + id) % FAN_SHEETS.length];
        var n = state.fans.filter(function (f) { return f.look === k; }).length;
        if (n < low) { low = n; best = k; }
      });
      return best;
    }
    function newFan(kind, zoneId) {
      var id = state.nextId++;
      var f = {
        id: id, kind: kind, zone: zoneId || null, x: NODES.door.x, y: NODES.door.y,
        dir: 'S', moving: false, path: [], done: null, timer: 0, state: 'walk', node: 'door',
        look: freshLook(id), serving: false, pass: false, bag: false, stopLeft: 0, phase: Math.floor(rand01(id) * 4),
        spot: -1
      };
      if (kind === 'queue' || kind === 'photo') { f.bag = false; }
      state.fans.push(f);
      return f;
    }

    /* movement helpers */
    function moveAlong(ent, dt, speed, cb) {
      // ent has x, y, dir, path
      var left = speed * dt;
      while (left > 0 && ent.path.length) {
        var p = ent.path[0];
        var dx = p.x - ent.x, dy = p.y - ent.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < 0.02) { ent.path.shift(); continue; }
        if (Math.abs(dx) > Math.abs(dy)) ent.dir = dx > 0 ? 'R' : 'N';
        else ent.dir = dy > 0 ? 'L' : 'N';
        if (d <= left) {
          ent.x = p.x; ent.y = p.y; left -= d; ent.path.shift();
        } else {
          ent.x += dx / d * left; ent.y += dy / d * left; left = 0;
        }
      }
      ent.moving = ent.path.length > 0;
      if (!ent.moving && cb) cb(ent);
      return ent.moving;
    }

    function cleanPath(pts, x, y) {
      var out = [];
      pts.forEach(function (p) {
        if (Math.abs(p.x - x) < 0.05 && Math.abs(p.y - y) < 0.05) return;
        out.push({ x: p.x, y: p.y });
      });
      return out.length ? out : pts.slice(-1).map(function (p) { return { x: p.x, y: p.y }; });
    }

    function walkFanToNodeRoute(f, fromNode, toNode, extra) {
      var pts = pathFromNode(fromNode, toNode).concat(extra || []);
      f.path = cleanPath(pts, f.x, f.y);
      f.node = toNode;
      f.moving = f.path.length > 0;
    }

    function slotPath(f, zoneId, i) {
      var q = GEO[zoneId].queue;
      var s = slotPos(zoneId, i);
      var from = f.node || nearestNode(f.x, f.y);
      var pts = nodePoints(routeNodes(from, q.node));
      pts.push({ x: s.x, y: q.approach || q.y });
      pts.push({ x: s.x, y: s.y });
      return cleanPath(pts, f.x, f.y);
    }

    /* queue handling */
    var queues = { uniform: [], cheer: [], collab: [], pickup: [] };
    var photoSpots = [null, null];

    function joinQueue(f, zoneId) {
      var q = queues[zoneId];
      q.push(f);
      f.kind = 'queue'; f.zone = zoneId; f.state = 'queue'; f.serving = false;
      var idx = q.length - 1;
      f.path = slotPath(f, zoneId, idx);
      f.node = q.length ? GEO[zoneId].queue.node : f.node;
      f.moving = f.path.length > 0;
      f.dir = GEO[zoneId].queue.face;
    }

    function moveQueueFan(f, zoneId, idx) {
      var s = slotPos(zoneId, idx);
      var q = GEO[zoneId].queue;
      if (Math.abs(f.y - s.y) < 0.02) {
        f.path = [{ x: s.x, y: s.y }];   // shuffle along the line
      } else {
        f.path = [{ x: s.x, y: q.approach }, { x: s.x, y: s.y }];
      }
      f.moving = f.path.length > 0;
      f.dir = idx ? 'L' : q.face;
    }

    function queueAdvance(zoneId) {
      var q = queues[zoneId];
      q.forEach(function (f, i) { moveQueueFan(f, zoneId, i); });
    }

    function queueRemove(f) {
      var q = queues[f.zone];
      var i = q.indexOf(f);
      if (i >= 0) q.splice(i, 1);
      f.zone = null;
    }

    function startServe(f, zoneId) {
      if (f.serving) return;
      f.serving = true;
      f.path = [];
      f.moving = false;
      f.dir = GEO[zoneId].queue.face;
      f.timer = GEO[zoneId].serve * (0.85 + rand01(f.id) * 0.4);
      f.state = 'serve';
      if (zoneId === 'pickup') f.pass = true;
      f.done = function () { finishServe(f); };
    }

    function finishServe(f) {
      var zoneId = f.zone;
      f.serving = false;
      if (zoneId) {
        var q = queues[zoneId];
        var i = q.indexOf(f);
        if (i === 0) {
          q.shift();
          var s = slotPos(zoneId, 0);
          addSpark(s.x, s.y, zoneId === 'pickup' ? 'pass' : 'bag');
          if (q.length) queueAdvance(zoneId);
        } else if (i > 0) {
          q.splice(i, 1);
          q.forEach(function (g, k) { if (k >= i) moveQueueFan(g, zoneId, k); });
        }
      }
      f.zone = null;
      f.pass = false;
      leaveFan(f, zoneId);
    }

    function leaveFan(f, viaZone) {
      // walk back to the door and disappear
      var zoneId = viaZone || f.zone;
      var q = zoneId && GEO[zoneId] ? GEO[zoneId].queue : null;
      var from = f.node || nearestNode(f.x, f.y);
      var pts = [];
      if (q && (f.state === 'queue' || (f.state === 'serve' && f.kind === 'queue'))) {
        pts.push({ x: f.x, y: q.approach });
        pts.push({ x: NODES[q.node].x, y: q.approach });
        pts.push({ x: NODES[q.node].x, y: NODES[q.node].y });
        from = q.node;
      } else if (q && f.state === 'photo') {
        pts.push({ x: f.x, y: q.approach });
        pts.push({ x: NODES.photoN.x, y: q.approach });
        pts.push({ x: NODES.photoN.x, y: NODES.photoN.y });
        from = 'photoN';
      } else if (f.state === 'browse' && f.spotRef) {
        var spot = f.spotRef;
        pts.push({ x: spot.x, y: spot.y });
        from = spot.node;
      }
      pts = pts.concat(nodePoints(routeNodes(from, 'door')));
      pts.push({ x: NODES.door.x, y: NODES.door.y + 0.4 });
      f.state = 'leave';
      f.path = cleanPath(pts, f.x, f.y);
      f.moving = f.path.length > 0;
      f.done = function () { f.dead = true; };
      f.bag = !f.player && (f.bag || rand01(f.id * 3.3) < 0.75);
    }

    function addSpark(x, y, kind) {
      state.sparks.push({ x: x, y: y, kind: kind, t: 0 });
    }

    /* browse spots & wandering */
    function freeBrowseSpot(zoneId) {
      var spots = BROWSE_SPOTS[zoneId] || [];
      for (var i = 0; i < spots.length; i++) {
        var used = state.fans.some(function (f) { return f.kind === 'browse' && f.zone === zoneId && f.spot === i && f.state !== 'leave'; });
        if (!used) return i;
      }
      return -1;
    }

    function sendToBrowse(f, zoneId, spotIdx) {
      var spot = BROWSE_SPOTS[zoneId][spotIdx];
      f.kind = 'browse'; f.zone = zoneId; f.spot = spotIdx; f.state = 'browse';
      f.spotRef = { x: spot.x, y: spot.y, node: spot.node };
      var from = f.node || nearestNode(f.x, f.y);
      var pts = nodePoints(routeNodes(from, spot.node));
      pts.push({ x: spot.x, y: spot.y });
      f.path = cleanPath(pts, f.x, f.y);
      f.node = spot.node;
      f.moving = f.path.length > 0;
      f.dir = spot.face;
      f.done = function () { f.timer = 2.2 + rand01(f.id + 3) * 2.6; f.dir = spot.face; f.done = function () { leaveFan(f); }; };
    }

    var wanderCount = 0;
    function sendToWander(f) {
      var spot = WANDER_SPOTS[Math.floor(rand01(f.id * 7.7 + f.stopLeft * 3.1) * WANDER_SPOTS.length)];
      if (!f.player) f.kind = 'wander';
      f.state = 'wander';
      var from = f.node || nearestNode(f.x, f.y);
      var pts = nodePoints(routeNodes(from, spot.node));
      pts.push({ x: spot.x, y: spot.y });
      f.path = cleanPath(pts, f.x, f.y);
      f.node = spot.node;
      f.moving = f.path.length > 0;
      f.done = function () {
        f.timer = 1.4 + rand01(f.id * 2.2 + f.stopLeft) * 1.8;
        f.dir = ['S', 'S', 'R', 'L'][Math.floor(rand01(f.id + f.stopLeft * 5) * 4)];
        f.done = function () {
          if (f.stopLeft > 0) { f.stopLeft--; sendToWander(f); }
          else leaveFan(f);
        };
      };
    }

    function sendToPhoto(f, spotIdx) {
      var q = GEO.photo.queue;
      var s = slotPos('photo', spotIdx);
      f.kind = 'photo'; f.zone = 'photo'; f.state = 'photo'; f.spot = spotIdx;
      var from = f.node || nearestNode(f.x, f.y);
      var pts = nodePoints(routeNodes(from, q.node));
      pts.push({ x: s.x, y: q.approach });
      pts.push({ x: s.x, y: s.y });
      f.path = cleanPath(pts, f.x, f.y);
      f.node = q.node;
      f.moving = f.path.length > 0;
      f.dir = q.face;
      f.done = function () {
        f.timer = GEO.photo.serve;
        f.dir = 'S';
        state.flash = { x: s.x, y: s.y, t: 0.16 };
        f.done = function () {
          if (photoSpots[f.spot] === f) photoSpots[f.spot] = null;
          f.state = 'serve';
          leaveFan(f);
        };
      };
    }

    /* ----- collected players stroll around the store ----- */
    function syncPlayers() {
      var on = WON.players.active();
      state.fans.forEach(function (f) {
        if (f.player && f.state !== 'leave' && on.indexOf(f.player) < 0) { f.done = null; f.timer = 0; leaveFan(f); }
      });
      on.forEach(function (no, i) {
        if (state.fans.some(function (f) { return f.player === no && f.state !== 'leave'; })) return;
        var f = newFan('player');
        f.player = no; f.look = 'p' + no; f.stopLeft = 1e6 - i * 7;
        f.tag = no + ' ' + WON.playerByNo(no).name;
        var s = WANDER_SPOTS[(i * 3 + no) % WANDER_SPOTS.length];
        f.x = s.x; f.y = s.y; f.node = s.node;
        sendToWander(f); f.kind = 'player';
      });
    }

    /* ----- spawning & reconciling ----- */
    function countKind(kind, zoneId) {
      var n = 0;
      for (var i = 0; i < state.fans.length; i++) {
        var f = state.fans[i];
        if (f.kind === kind && (zoneId === undefined || f.zone === zoneId) && f.state !== 'leave') n++;
      }
      return n;
    }

    function reconcile(sc, dt) {
      if (!sc.open) {
        // closed day: everyone heads for the door right away
        WON_ZONE_IDS.forEach(function (id) {
          var q = queues[id];
          while (q.length) {
            var qf = q.shift();
            qf.done = null; qf.timer = 0; qf.serving = false;
            if (qf.state !== 'leave') { qf.state = 'queue'; leaveFan(qf, id); }
          }
        });
        photoSpots.forEach(function (pf, i) {
          if (pf && !pf.dead) { pf.done = null; pf.timer = 0; leaveFan(pf); }
          photoSpots[i] = null;
        });
        state.fans.forEach(function (f) {
          if (f.state === 'leave' || f.state === 'queue' || f.state === 'photo') return;
          f.done = null; f.timer = 0;
          leaveFan(f);
        });
        return;
      }
      var tg = targets(sc);
      state.spawnTimer -= dt;
      syncPlayers();
      // queues
      WON_ZONE_IDS.forEach(function (id) {
        var q = queues[id];
        var want = tg.queues[id];
        if (q.length < want && state.spawnTimer <= 0) {
          var f = newFan('queue', id);
          joinQueue(f, id);
          state.spawnTimer = 0.16;
        } else if (q.length > want) {
          var tail = q[q.length - 1];
          if (tail && tail.serving) {
            // currently being served: keep, bubble will leave soon
          } else if (tail) {
            q.pop();
            tail.zone = null; tail.state = 'queue'; tail.done = null;
            var qg = GEO[id].queue;
            tail.state = 'browse';
            tail.path = [{ x: tail.x, y: qg.approach }];
            leaveFanFromQueueTail(tail, id);
          }
        }
      });
      // photo
      var photoNow = photoSpots.filter(function (f) { return f && !f.dead; }).length;
      if (photoNow < tg.photo && state.spawnTimer <= 0) {
        var idx = photoSpots[0] == null ? 0 : photoSpots[1] == null ? 1 : -1;
        if (idx >= 0 && photoSpots[idx] == null) {
          var pf = newFan('photo', 'photo');
          photoSpots[idx] = pf;
          sendToPhoto(pf, idx);
          state.spawnTimer = 0.22;
        }
      } else if (photoNow > tg.photo) {
        var last = null;
        for (var pi = 1; pi >= 0; pi--) if (photoSpots[pi] && photoSpots[pi].state === 'photo') last = pi;
        if (last != null && photoSpots[last]) {
          var p2 = photoSpots[last];
          photoSpots[last] = null;
          p2.done = null;
          p2.timer = 0;
          leaveFan(p2);
        }
      }
      // browse + wander
      WON_ZONE_IDS.forEach(function (id) {
        var wantB = tg.browse[id];
        var have = countKind('browse', id);
        if (have < wantB && state.spawnTimer <= 0) {
          var si = freeBrowseSpot(id);
          if (si >= 0) {
            var bf = newFan('browse', id);
            sendToBrowse(bf, id, si);
            state.spawnTimer = 0.22;
          }
        }
      });
      var wantW = tg.wander;
      var haveW = countKind('wander');
      if (haveW < wantW && state.spawnTimer <= 0) {
        var wf = newFan('wander');
        wf.stopLeft = 1 + Math.floor(rand01(wf.id) * 3);
        sendToWander(wf);
        state.spawnTimer = 0.22;
      }
    }

    function leaveFanFromQueueTail(f, id) {
      // walk off from the queue line to the aisle, then to the door
      var q = GEO[id].queue;
      var from = q.node;
      var pts = [{ x: f.x, y: q.approach }, { x: NODES[q.node].x, y: q.approach }, { x: NODES[q.node].x, y: NODES[q.node].y }];
      pts = pts.concat(nodePoints(routeNodes(from, 'door')));
      pts.push({ x: NODES.door.x, y: NODES.door.y + 0.4 });
      f.state = 'leave';
      f.path = cleanPath(pts, f.x, f.y);
      f.moving = f.path.length > 0;
      f.done = function () { f.dead = true; };
    }

    /* ----- per-frame update ----- */
    function updateFans(dt, sc) {
      reconcile(sc, dt);
      var arr = state.fans;
      for (var i = arr.length - 1; i >= 0; i--) {
        var f = arr[i];
        if (f.dead) { arr.splice(i, 1); continue; }
        // move
        if (f.path.length) {
          moveAlong(f, dt, f.kind === 'queue' ? 2.6 : 1.95, function (ent) {
            if (!ent.done) return;
            if (ent.state === 'serve' && ent.kind === 'queue') {
              // arrival at queue head: wait for the previous serve
              return;
            }
            var cb = ent.done; ent.done = null; cb(ent);
          });
        } else if (f.timer > 0) {
          f.timer -= dt;
          if (f.timer <= 0) {
            f.timer = 0;
            if (f.done) { var cb2 = f.done; f.done = null; cb2(f); }
          }
        }
      }
      // start serving queue heads that arrived & are idle
      WON_ZONE_IDS.forEach(function (id) {
        var q = queues[id];
        if (!q.length) return;
        var head = q[0];
        if (!head.serving && !head.path.length && !head.done && head.state === 'queue') {
          startServe(head, id);
        }
      });
      // sparks & flash timers
      for (var s = state.sparks.length - 1; s >= 0; s--) {
        state.sparks[s].t += dt;
        if (state.sparks[s].t > 0.9) state.sparks.splice(s, 1);
      }
      if (state.flash) {
        state.flash.t -= dt;
        if (state.flash.t <= 0) state.flash = null;
      }
    }

    function updateGuide(dt) {
      var g = state.guide;
      if (g.path.length) {
        moveAlong(g, dt, 5.6, function () {
          g.node = g.nodeAfter || g.node;
          if (g.done) { var cb = g.done; g.done = null; cb(); }
        });
      }
    }

    /* ----- guide routing ----- */
    function guideTo(zoneId, onArrive) {
      var g = state.guide;
      var toNode = zoneId ? GEO[zoneId].queue.node : 'door';
      var pts = nodePoints(routeNodes(g.node || nearestNode(g.x, g.y), toNode));
      if (zoneId) {
        pts.push({ x: GEO[zoneId].guide.x, y: GEO[zoneId].guide.y });
      } else {
        pts.push({ x: NODES.door.x, y: NODES.door.y + 0.4 });
      }
      g.path = cleanPath(pts, g.x, g.y);
      g.moving = g.path.length > 0;
      g.node = toNode;
      g.done = function () {
        if (onArrive) onArrive();
      };
    }

    /* ----- rendering ----- */
    var room = null, roomKey = '';
    function resizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      var k = Math.max(2, Math.min(MAX_SCALE, (stage.clientWidth || 640) / W * dpr));
      if (Math.abs(canvas.width - Math.round(W * k)) > 1) { canvas.width = Math.round(W * k); canvas.height = Math.round(canvas.width * H / W); }
      return canvas.width / W;
    }
    function paintRoom(sc, k) {
      var key = [sc.id, k.toFixed(3), artVersion].join('|');
      if (key === roomKey) return;
      roomKey = key;
      room = room || document.createElement('canvas');
      room.width = canvas.width; room.height = canvas.height;
      var c = room.getContext('2d');
      c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = 'high';
      paintBackdrop(c); paintFloor(c, sc); paintWalls(c);
    }
    function drawScene(sc, now) {
      var k = resizeCanvas();
      paintRoom(sc, k);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(room, 0, 0);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';

      if (state.hover && state.hover !== state.selected) paintZoneOutline(ctx, state.hover, 'rgba(47,115,245,0.35)');
      if (state.selected) {
        var pulse = reduced ? 0.75 : 0.55 + 0.35 * Math.abs(Math.sin(now / 520));
        paintZoneOutline(ctx, state.selected, 'rgba(47,115,245,' + pulse.toFixed(2) + ')');
      }
      if (state.guide.path.length) paintDots(ctx, [{ x: state.guide.x, y: state.guide.y }].concat(state.guide.path), 'rgba(47,115,245,0.7)');

      var items = PROPS.slice();
      if (sc.open) staffSeeds.forEach(function (s) {
        items.push({ d: s.x + s.y, draw: function (c) {
          var pos = iso(s.x, s.y);
          drawPerson(c, pos.x, pos.y, s.look, 'S', 0, false);
        } });
      });
      state.fans.forEach(function (f) {
        items.push({ d: f.x + f.y, draw: function (c) {
          var pos = iso(f.x, f.y);
          drawPerson(c, pos.x, pos.y, f.look, f.dir, Math.floor(now / 170 + f.phase) % 2, !reduced && f.moving, {
            bag: f.bag, pass: f.pass, stick: f.kind === 'browse' && f.zone === 'cheer' && !f.moving,
            tag: f.tag, tagColor: '#2f73f5', scale: f.player ? 1.1 : 1
          });
        } });
      });
      items.push({ d: state.guide.x + state.guide.y, draw: function (c) {
        var pos = iso(state.guide.x, state.guide.y);
        c.strokeStyle = 'rgba(47,115,245,0.55)'; c.lineWidth = 1; c.beginPath(); c.ellipse(pos.x, pos.y, 7.5, 3.6, 0, 0, 7); c.stroke();
        drawPerson(c, pos.x, pos.y, 'guide', state.guide.dir, Math.floor(now / 150) % 2, !reduced && state.guide.moving, { scale: 1.12 });
      } });
      items.sort(function (a, b) { return a.d - b.d; });
      for (var i = 0; i < items.length; i++) items[i].draw(ctx);

      state.sparks.forEach(function (s) {
        var pos = iso(s.x, s.y), q = s.t / 0.9, y = pos.y - 29 - q * 10;
        ctx.globalAlpha = Math.max(0, 1 - q);
        dot(ctx, pos.x, y, 3.6, s.kind === 'pass' ? '#2f73f5' : '#ffc53d');
        text(ctx, s.kind === 'pass' ? 'QR' : 'W', pos.x, y + 0.2, s.kind === 'pass' ? 3.2 : 4, '#fff');
        ctx.globalAlpha = 1;
      });
      if (state.flash) {
        var fp = iso(state.flash.x, state.flash.y);
        ctx.globalAlpha = 0.7; dot(ctx, fp.x, fp.y - 16, 15, '#ffffff'); ctx.globalAlpha = 1;
      }
      paintOverhead(ctx, sc);
      if (!sc.open) { ctx.fillStyle = 'rgba(22,42,92,0.42)'; ctx.fillRect(0, 0, W, H); }
    }

    function frame(now) {
      if (!state.last) state.last = now;
      var dt = Math.min(0.05, (now - state.last) / 1000);
      state.last = now;
      var sc = WON.currentScenario();
      updateFans(dt, sc);
      updateGuide(dt);
      drawScene(sc, now);
      syncLive();
      if (state.visible && !reduced) state.raf = requestAnimationFrame(frame);
      else state.raf = 0;
    }

    function start() {
      if (state.raf) return;
      state.last = 0;
      if (reduced) {
        drawScene(WON.currentScenario(), 0);
        syncLive();
        return;
      }
      state.raf = requestAnimationFrame(frame);
    }

    /* reduced motion: drop everyone at their spots */
    function snapshot(sc) {
      state.fans.forEach(function (f) { f.dead = true; });
      state.fans = [];
      queues = { uniform: [], cheer: [], collab: [], pickup: [] };
      photoSpots = [null, null];
      var tg = targets(sc);
      WON_ZONE_IDS.forEach(function (id) {
        for (var i = 0; i < tg.queues[id]; i++) {
          var f = newFan('queue', id);
          var s = slotPos(id, i);
          f.x = s.x; f.y = s.y; f.dir = GEO[id].queue.face; f.path = []; f.state = 'queue'; f.zone = id;
          f.serving = false; f.done = null;
          queues[id].push(f);
        }
        for (var b = 0; b < tg.browse[id]; b++) {
          var sp = BROWSE_SPOTS[id][b];
          if (!sp) continue;
          var bf = newFan('browse', id);
          bf.x = sp.x; bf.y = sp.y; bf.dir = sp.face; bf.path = []; bf.state = 'browse'; bf.zone = id; bf.spot = b; bf.done = null;
        }
      });
      for (var w = 0; w < tg.wander; w++) {
        var ws = WANDER_SPOTS[w % WANDER_SPOTS.length];
        var wf = newFan('wander');
        wf.x = ws.x; wf.y = ws.y; wf.path = []; wf.state = 'wander'; wf.done = null;
      }
      for (var ph = 0; ph < tg.photo; ph++) {
        var ps = newFan('photo', 'photo');
        var ppos = slotPos('photo', ph);
        ps.x = ppos.x; ps.y = ppos.y; ps.dir = 'S'; ps.path = []; ps.state = 'serve'; ps.zone = 'photo'; ps.spot = ph; ps.done = null;
      }
      syncPlayers();
      state.fans.forEach(function (f) { if (f.player) { f.path = []; f.moving = false; f.dir = 'S'; } });
      // place guide at selected zone
      if (state.selected) {
        var g = GEO[state.selected].guide;
        state.guide.x = g.x; state.guide.y = g.y; state.guide.path = []; state.guide.moving = false;
        state.guide.node = GEO[state.selected].queue.node;
        state.guide.dir = 'S';
      }
      drawScene(sc, 0);
      syncLive();
    }

    /* ----- UI ----- */
    function bubbleFor(zoneId) {
      var sc = WON.currentScenario();
      if (!sc.open) return '오늘은 비경기일이에요. 다음 홈경기 ' + WON.GAME.label + '에 만나요.';
      if (!zoneId) return '입구에서 기다리고 있어요. 구역을 눌러 주세요.';
      if (zoneId === 'pickup') {
        if (sc.id === 'pre30') return '픽업 카운터도 붐비네요. 예약하면 ' + WON.at('19:30') + ' 이후는 바로 받아요.';
        if (sc.id === 'after') return '종료 후 픽업이 몰려요. ' + WON.at('21:30') + ' 슬롯을 쓰면 줄이 없어요.';
        return 'QR 픽업 카운터예요. 예약 주문은 QR 보여 주고 40초면 받아요.';
      }
      if (zoneId === 'uniform') {
        if (sc.id === 'pre30') return '유니폼 존 대기 16분. 인기 사이즈는 1벌씩 남았어요.';
        if (sc.id === 'break') return '휴식 시간에는 마킹 접수가 밀려요. 온라인으로 미리 담아 두세요.';
        if (sc.id === 'after') return '종료 후에는 마킹 없이 바로 수령할 수 있어요.';
        return '유니폼 존이에요. 마킹은 15분이면 끝나요.';
      }
      if (zoneId === 'cheer') {
        if (sc.id === 'pre30') return '응원봉 재고 6개. 먼저 챙기는 편이 좋아요.';
        if (sc.id === 'break') return '휴식 시간에 응원용품이 잘 팔려요.';
        return '응원용품 존이에요. 선수 타월은 현장 수량만 있어요.';
      }
      if (zoneId === 'collab') {
        if (sc.id === 'pre30') return '손그림 후드집업은 오늘 품절이에요. 무신사 윈터 콜렉션은 1벌씩 남았어요.';
        if (sc.id === 'break') return '휴식 시간 콜라보 존 대기 12분이에요.';
        if (sc.id === 'after') return '직관가방과 윈터 콜렉션은 오늘 마감됐어요. 다음 경기로 예약할 수 있어요.';
        return '콜라보 존이에요. 무신사 윈터 콜렉션과 손그림 굿즈가 있어요.';
      }
      if (zoneId === 'photo') return '포토존이에요. ' + WON.GAME.awayShort + '전 프레임에서 사진 남기고 가세요.';
      return '구경하고 싶은 구역을 눌러 주세요.';
    }

    var lastBubble = null, bubbleHidden = false, bubbleTimer = 0;
    function syncBubble() {
      if (!bubble) return;
      var text = state.bubbleText || bubbleFor(state.selected);
      if (text !== lastBubble) {
        lastBubble = text; bubbleHidden = false; clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(function () { bubbleHidden = true; syncBubble(); }, 4500);
      }
      bubble.textContent = text;
      var pos = iso(state.guide.x, state.guide.y);
      var left = Math.max(16, Math.min(84, (pos.x / W) * 100));
      bubble.style.left = left + '%';
      bubble.style.top = ((pos.y - 33) / H * 100) + '%';
      if (state.popOpen || bubbleHidden) text = '';
      bubble.classList.toggle('is-hidden', !text);
    }

    function setStatus() {
      if (!statusEl) return;
      var sc = WON.currentScenario();
      var zid = state.selected;
      var html = '<span class="status-dot"></span>';
      if (zid && zid !== 'photo') {
        var zone = zoneInfo(zid);
        var zs = WON.zoneState(zid, sc);
        html += zone.no + ' ' + zone.name + ', ' + (sc.open ? '대기 ' + zs.wait + '분(' + WON.LEVELS[zs.level].label + ')' : '운영 전') + ', ' + sc.clock + ' 기준';
      } else if (zid === 'photo') {
        html += 'P 포토존, ' + (sc.open ? '대기 없음 · 바로 촬영' : '운영 전') + ', ' + sc.clock + ' 기준';
      } else {
        html += sc.summary;
      }
      html += ' · 매장 안 <b data-people>' + state.fans.filter(function (f) { return f.state !== 'leave'; }).length + '</b>명';
      statusEl.innerHTML = html;
    }

    function syncLive() {
      var sc = WON.currentScenario();
      var live = root.querySelector('[data-map-people]');
      if (live) live.textContent = state.fans.filter(function (f) { return f.state !== 'leave'; }).length;
      // header status string (cheap: only when changed)
      if (statusEl && state._statusKey !== (state.selected + '|' + sc.id + '|' + state.fans.length)) {
        state._statusKey = state.selected + '|' + sc.id + '|' + state.fans.length;
        setStatus();
      }
    }

    /* ----- popup card ----- */
    function renderPop(zoneId) {
      if (!pop) return;
      var sc = WON.currentScenario();
      var zone = zoneInfo(zoneId);
      if (!zone) { pop.classList.add('is-hidden'); state.popOpen = false; return; }
      var html = '';
      var lvlTxt, waitTxt, extra = '', link = '';
      if (zoneId === 'photo') {
        waitTxt = sc.open ? '대기 없음' : '운영 전';
        lvlTxt = sc.open ? '여유' : '휴무';
        extra = '<span>포토 프레임 1개</span><span>링라이트</span><span>무료</span>';
        link = '<a class="pop-link" href="goods.html">굿즈 보러 가기 <i aria-hidden="true">→</i></a>';
      } else {
        var zs = WON.zoneState(zoneId, sc);
        var lv = zs.level < 0 ? -1 : zs.level;
        waitTxt = sc.open ? zs.wait + '분' : '운영 전';
        lvlTxt = lv < 0 ? '운영 전' : WON.LEVELS[lv].label;
        if (zoneId === 'pickup') {
          extra = '<span>창구 3개</span><span>평균 40초</span><span>분당 4.5명</span>';
          link = '<a class="pop-link" href="pickup.html">픽업 예약하기 <i aria-hidden="true">→</i></a>';
        } else {
          var outN = 0;
          zone.items.forEach(function (pid) {
            var pr = WON.productById(pid);
            if (pr && WON.stockFor(pr, sc.id).state === 'out') outN++;
          });
          extra = '<span>상품 ' + zone.items.length + '종</span>' + (outN ? '<span class="is-alert">품절 ' + outN + '종</span>' : '<span>품절 없음</span>') + '<span>' + Object.keys(zone.meta).slice(1, 2).map(function (k) { return zone.meta[k]; })[0] + '</span>';
          link = '<a class="pop-link" href="goods.html">이 존 상품 보기 <i aria-hidden="true">→</i></a>';
        }
      }
      var no = zone.no;
      var tip = bubbleFor(zoneId);
      pop.innerHTML =
        '<div class="pop-head">' +
        '<span class="pop-no">' + no + '</span>' +
        '<div class="pop-title"><strong>' + zone.name + '</strong><span>대기 ' + waitTxt + ' · ' + lvlTxt + '</span></div>' +
        '<button type="button" class="pop-close" aria-label="안내 닫기">×</button>' +
        '</div>' +
        '<p class="pop-tip">' + tip + '</p>' +
        '<div class="pop-meta">' + extra + '</div>' +
        (link ? '<div class="pop-foot">' + link + '</div>' : '');
      pop.classList.remove('is-hidden');
      pop.setAttribute('data-zone', zoneId);
      state.popOpen = true;
      positionPop(zoneId);
      var close = pop.querySelector('.pop-close');
      if (close) close.addEventListener('click', function (e) { e.stopPropagation(); closePop(); });
    }

    function positionPop(zoneId) {
      if (!pop || !state.popOpen) return;
      var t = GEO[zoneId].tiles;
      var c = iso((t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2 + 0.3);
      var sw = stage.clientWidth, sh = stage.clientHeight;
      if (!sw) return;
      var pw = pop.offsetWidth, ph = pop.offsetHeight;
      var ax = c.x / W * sw, ay = c.y / H * sh;
      var left = Math.max(8, Math.min(sw - pw - 8, ax - pw / 2));
      var top = ay - ph - 14;
      if (top < 6) top = Math.min(sh - ph - 6, ay + 26);
      pop.style.left = R(left) + 'px';
      pop.style.top = R(top) + 'px';
    }

    function closePop() {
      state.popOpen = false;
      if (pop) pop.classList.add('is-hidden');
    }

    /* ----- zone panel (unchanged data/flow, plus pickup throughput) ----- */
    function renderPanel(zoneId) {
      if (!panelEl || !zoneId) return;
      state.lastPanel = zoneId;
      var sc = WON.currentScenario();
      var zone = zoneInfo(zoneId);
      if (!zone) return;
      if (zoneId === 'photo') {
        panelEl.innerHTML =
          '<div class="zone-panel-head"><span class="zone-no">P</span><h3>' + zone.name + '</h3>' +
          '<p class="zone-desc">' + zone.desc + '</p></div>' +
          '<dl class="zone-stats"><div><dt>대기</dt><dd>' + (sc.open ? '없음' : '운영 전') + '</dd></div>' +
          '<div><dt>진행</dt><dd>' + (sc.open ? '촬영 중' : '운영 전') + '</dd></div>' +
          '<div><dt>이용</dt><dd>무료</dd></div></dl>' +
          '<div class="pickup-mini"><div class="pickup-mini-top"><span class="pickup-mini-code">' + WON.GAME.short + ' 포토 프레임</span><span class="tag tag-blue">FREE</span></div>' +
          '<p>입구 옆 포토존에서 오늘 경기 프레임으로 사진을 남겨 보세요. 찍은 사진은 촬영을 도와드리는 링라이트 옆에 바로 보여 드려요.</p>' +
          '<a class="btn btn-primary btn-sm" href="goods.html">굿즈 보러 가기</a></div>';
        return;
      }
      var zs = WON.zoneState(zoneId, sc);
      var rec = WON.recommendedSlot(sc);
      var levelLabel = zs.level >= 0 ? WON.LEVELS[zs.level].label : '운영 전';
      var pct = zs.level < 0 ? 0 : Math.min(100, Math.round(zs.wait / 16 * 100));
      var html = '';
      html += '<div class="zone-panel-head">';
      html += '<span class="zone-no">' + zone.no + '</span>';
      html += '<h3>' + zone.name + '</h3>';
      html += '<p class="zone-desc">' + zone.desc + '</p>';
      html += '</div>';

      html += '<dl class="zone-stats">';
      html += '<div><dt>대기 시간</dt><dd>' + (sc.open ? zs.wait + '분' : '운영 전') + '</dd></div>';
      html += '<div><dt>혼잡도</dt><dd class="cong-text" data-level="' + (zs.level < 0 ? -1 : zs.level) + '">' + levelLabel + '</dd></div>';
      Object.keys(zone.meta).slice(0, 1).forEach(function (k) {
        html += '<div><dt>' + labelFor(k) + '</dt><dd>' + zone.meta[k] + '</dd></div>';
      });
      html += '</dl>';

      html += '<div class="cong-meter" aria-hidden="true"><span data-level="' + (zs.level < 0 ? -1 : zs.level) + '" style="width:' + pct + '%"></span></div>';

      if (rec) {
        html += '<div class="zone-rec">';
        html += '<span class="zone-rec-label">' + (rec.next ? '다음 홈경기 추천 슬롯' : '지금 추천 픽업 슬롯') + '</span>';
        html += '<strong>' + rec.t + '</strong>';
        html += '<span class="zone-rec-left">잔여 ' + rec.left + '</span>';
        html += '<a class="text-link" href="pickup.html">예약 <span class="arrow">→</span></a>';
        html += '</div>';
      }

      if (zoneId === 'pickup') {
        html += '<div class="pickup-mini">';
        html += '<div class="pickup-mini-top"><span class="pickup-mini-code">예약 조회</span><span class="tag tag-blue">QR</span></div>';
        html += '<p>굿즈 목록에서 상품을 담고 수령 시간을 고르면 이 데스크에서 바로 받아요. 창구 3개에서 40초씩 처리해 분당 4.5명이 빠져나가요. 마킹 상품은 접수 15분 뒤에 도착해요.</p>';
        html += '<a class="btn btn-primary btn-sm" href="pickup.html">픽업 예약하기</a>';
        html += '</div>';
      } else {
        html += '<ul class="zone-items">';
        zone.items.forEach(function (id) {
          var p = WON.productById(id);
          if (!p) return;
          var st = WON.stockFor(p, sc.id);
          var badge = st.state === 'out' ? '<span class="stock-tag out">품절</span>' :
            st.state === 'low' ? '<span class="stock-tag low">' + st.label + '</span>' :
              st.state === 'reserve' ? '<span class="stock-tag reserve">' + st.label + '</span>' :
                '<span class="stock-tag ok">' + st.label + '</span>';
          html += '<li class="zone-item">';
          html += '<span class="zone-item-art">' + WONArt.render(p) + '</span>';
          html += '<span class="zone-item-copy"><strong>' + p.name + '</strong><span class="zi-meta"><span class="zi-price">' + WON.formatPrice(p.price) + '</span>' + badge + '</span></span>';
          html += '<button class="btn btn-outline btn-sm" type="button" data-add="' + p.id + '">' + (st.state === 'out' ? '예약' : '담기') + '</button>';
          html += '</li>';
        });
        html += '</ul>';
        html += '<div class="zone-panel-foot"><a class="text-link" href="goods.html">이 존 상품 전체 보기 <span class="arrow">→</span></a></div>';
      }
      panelEl.innerHTML = html;
      panelEl.querySelectorAll('[data-add]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = WON.productById(btn.getAttribute('data-add'));
          if (p) WONOptions.open(p);
        });
      });
    }

    function labelFor(key) {
      var map = {
        fitting: '피팅룸', staff: '인력', prep: '준비 시간', shelf: '진열', printer: '출력기',
        counters: '창구'
      };
      return map[key] || key;
    }

    /* ----- selection, tour, reset ----- */
    function selectZone(id, opts) {
      opts = opts || {};
      if (!GEO[id]) return;
      state.selected = id;
      zoneButtons.concat(tabButtons).forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-zone') === id ? 'true' : 'false');
      });
      renderPanel(id);
      if (opts.pop !== false) renderPop(id);
      state.bubbleText = '';
      state._statusKey = '';
      syncChips();
      setStatus();
      state.guide.done = null;
      guideTo(id, function () {
        state.bubbleText = bubbleFor(id);
        syncBubble();
        if (opts.onArrive) opts.onArrive();
      });
      syncBubble();
      if (opts.instant) { /* reduced-motion path handled on next frame */ }
    }

    function reset() {
      state.tour = false;
      state.selected = null;
      closePop();
      zoneButtons.concat(tabButtons).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      state.bubbleText = '';
      state._statusKey = '';
      setStatus();
      var g = state.guide;
      var pts = nodePoints(routeNodes(g.node || 'door', 'door'));
      pts.push({ x: NODES.door.x, y: NODES.door.y + 0.4 });
      g.path = cleanPath(pts, g.x, g.y);
      g.moving = g.path.length > 0;
      g.node = 'door';
      g.done = function () {
        state.bubbleText = bubbleFor(null);
        syncBubble();
      };
      syncBubble();
    }

    function tour() {
      state.tour = true;
      var order = ['uniform', 'cheer', 'collab', 'pickup', 'photo'];
      var i = 0;
      function next() {
        if (!state.tour || i >= order.length) {
          state.tour = false;
          state.bubbleText = '';
          setStatus();
          syncBubble();
          return;
        }
        var id = order[i++];
        selectZone(id, {
          onArrive: function () {
            if (!state.tour) return;
            setTimeout(function () { next(); }, 1900);
          }
        });
      }
      next();
    }

    /* ----- hotspot pins & tabs ----- */
    function pinLabel(id) {
      if (id === 'photo') return 'P';
      return zoneInfo(id).no;
    }
    function pinShort(id) {
      if (id === 'photo') return '포토존';
      var z = zoneInfo(id);
      return z.short;
    }

    chips.innerHTML = '';
    tabsEl.innerHTML = '';
    ZONE_IDS.forEach(function (id) {
      var g = GEO[id];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'map-zone' + (id === 'photo' ? ' is-photo' : '');
      b.setAttribute('data-zone', id);
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', pinLabel(id) + ' ' + zoneInfo(id).name + ' 선택');
      b.innerHTML = '<span class="mz-pin">' + pinLabel(id) + '</span><span class="mz-name">' + pinShort(id) + '</span><i class="mz-wait"></i>';
      b.style.left = (iso(g.pin.x, g.pin.y).x / W * 100) + '%';
      b.style.top = ((iso(g.pin.x, g.pin.y).y - g.pin.z) / H * 100) + '%';
      b.addEventListener('click', function () {
        state.tour = false;
        selectZone(id);
      });
      b.addEventListener('pointerenter', function () { state.hover = id; });
      b.addEventListener('pointerleave', function () { if (state.hover === id) state.hover = null; });
      chips.appendChild(b);
      zoneButtons.push(b);

      if (id === 'photo') return;
      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'zone-tab';
      t.setAttribute('data-zone', id);
      t.setAttribute('aria-pressed', 'false');
      t.innerHTML = '<span class="zt-top"><i class="zone-dot" aria-hidden="true"></i>' + zoneInfo(id).no + '</span>' +
        '<span class="zt-name">' + pinShort(id) + '</span>' +
        '<span class="zt-wait"></span>';
      t.addEventListener('click', function () {
        state.tour = false;
        selectZone(id);
      });
      tabsEl.appendChild(t);
      tabButtons.push(t);
    });

    function syncChips() {
      var sc = WON.currentScenario();
      ZONE_IDS.forEach(function (id, i) {
        var b = zoneButtons[i];
        if (!b) return;
        var wait = b.querySelector('.mz-wait');
        if (id === 'photo') {
          b.setAttribute('data-level', sc.open ? 0 : -1);
          if (wait) wait.textContent = sc.open ? '무료' : '휴무';
          return;
        }
        var zs = WON.zoneState(id, sc);
        var alert = zoneInfo(id).items.some(function (pid) {
          var p = WON.productById(pid);
          return p && WON.stockFor(p, sc.id).state === 'out';
        });
        b.setAttribute('data-level', sc.open ? zs.level : -1);
        b.classList.toggle('is-alert', alert);
        if (wait) wait.textContent = sc.open ? zs.wait + '분' : '휴무';
        var ti = WON_ZONE_IDS.indexOf(id);
        var tab = tabButtons[ti];
        if (tab) {
          tab.setAttribute('data-level', sc.open ? zs.level : -1);
          var dot = tab.querySelector('.zone-dot');
          if (dot) { dot.classList.toggle('is-alert', alert); dot.classList.toggle('is-off', !sc.open); }
          var tw = tab.querySelector('.zt-wait');
          if (tw) tw.textContent = sc.open ? '대기 ' + zs.wait + '분' : '운영 전';
        }
      });
    }

    /* ----- canvas pointer: hover / click zones ----- */
    function canvasPoint(e) {
      var r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
    }
    function zoneAtPoint(p) {
      var dx = (p.x - OX) / 8, dy = (p.y - OY) / 4;
      var tx = (dx + dy) / 2, ty = (dy - dx) / 2;
      for (var i = ZONE_IDS.length - 1; i >= 0; i--) {
        var id = ZONE_IDS[i], t = GEO[id].tiles;
        if (tx >= t.x0 && tx <= t.x1 && ty >= t.y0 && ty <= t.y1) return id;
      }
      return null;
    }
    canvas.addEventListener('pointermove', function (e) {
      var z = zoneAtPoint(canvasPoint(e));
      state.hover = z;
      canvas.style.cursor = z ? 'pointer' : 'default';
    });
    canvas.addEventListener('pointerleave', function () {
      state.hover = null;
      canvas.style.cursor = 'default';
    });
    canvas.addEventListener('click', function (e) {
      var z = zoneAtPoint(canvasPoint(e));
      if (z) { state.tour = false; selectZone(z); }
    });

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-tour]')) { tour(); }
      if (e.target.closest('[data-reset]')) { reset(); }
      // clicking outside the popup card closes it (pins & canvas handle their own selection above)
      if (state.popOpen && !e.target.closest('.map-pop') && !e.target.closest('.map-zone') && !e.target.closest('canvas')) closePop();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.popOpen) closePop();
    });

    window.addEventListener('won:scenario', function () {
      var sc = WON.currentScenario();
      state.bubbleText = '';
      syncChips();
      if (state.selected) { renderPanel(state.selected); if (state.popOpen) renderPop(state.selected); }
      else if (state.lastPanel) renderPanel(state.lastPanel);
      state._statusKey = '';
      setStatus();
      if (reduced) snapshot(sc);
      else { drawScene(sc, state.t || 0); syncLive(); }
      syncBubble();
    });

    window.addEventListener('resize', function () {
      if (state.popOpen && state.selected) positionPop(state.selected);
    });

    // pause the loop when the map is scrolled out of view
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          state.visible = en.isIntersecting;
          if (state.visible && !reduced) start();
        });
      }, { rootMargin: '120px' });
      io.observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.visible && !reduced) start();
    });

    /* ----- boot ----- */
    syncChips();
    setStatus();
    state.selected = null;
    if (reduced) {
      snapshot(WON.currentScenario());
    } else {
      drawScene(WON.currentScenario(), 0);
      start();
    }
    state.bubbleText = bubbleFor(null);
    syncBubble();
    selectZone('uniform', { pop: false });
    if (reduced) snapshot(WON.currentScenario());

    return { select: selectZone, reset: reset, tour: tour };
  }

  window.WONZone = { mount: ZoneMap };
})();
