/* WONPICK goods zone simulator: isometric pixel store, walking fans, pixel guide, zone panel. */
(function () {
  'use strict';

  /* ---------- canvas & 2:1 isometric grid ---------- */
  var W = 320, H = 220;
  var OX = 140, OY = 54;        // screen position of tile (0, 0)
  var COLS = 20, ROWS = 15;
  var WALL_H = 44;

  function iso(tx, ty) { return { x: OX + (tx - ty) * 8, y: OY + (tx + ty) * 4 }; }
  function R(v) { return Math.round(v); }

  /* ---------- palette: cool white / sky blue / navy + goods accents ---------- */
  var C = {
    bgA: '#f5faff', bgB: '#e4f0fd',
    slab: 'rgba(12,35,64,0.12)',
    rimA: '#b8d3eb', rimB: '#9dc0df',
    walkA: '#fbfdff', walkB: '#e9f2fd',
    matOff: ['#e9eef5', '#e0e8f1'],
    mat: {
      0: ['#cdf0e2', '#bde8d6'],
      1: ['#cfe6ff', '#bedcfb'],
      2: ['#ffe4bd', '#f9d6a0'],
      3: ['#ffd5ca', '#f5bfb2']
    },
    wall: '#f7fbff', wallSide: '#e9f2fb', wallLow: '#d9e8f6',
    band: '#0d2a4d', band2: '#143660', stripe: '#2f8fe0', stripe2: '#67d8ff', skirt: '#16385f',
    navy: '#0c2340', navy2: '#173a63', navy3: '#24507f',
    blue: '#006acc', blue2: '#2f8fe0', blue3: '#67b8f5', sky: '#a9d8ff', ice: '#e2f0ff', white: '#ffffff',
    steel: '#cddbea', steel2: '#a9bfd6', dark: '#0a1a2e', line: '#d6e5f5',
    royal: '#1c44c8', royal2: '#315fe0', cyan: '#58cfe8', mint: '#64c7b6', pink: '#e6387c', green: '#2f8b57',
    yellow: '#f6c635', cream: '#f2ecdf', leafA: '#5aa985', leafB: '#2f8b6a',
    skin: ['#ffd9c2', '#f7c4a5', '#eeb28f', '#ffe2d1'],
    hair: ['#2a2438', '#3d2f36', '#5a3d30', '#1f2a44', '#4b3a4a', '#6a5140', '#8a6548'],
    coat: ['#2f6fd0', '#1d3d78', '#e9f2fb', '#8fc4f0', '#5f9fe0', '#f1f7fd', '#3f7fc0', '#2b4d80', '#c9d5e4', '#d7e6f7', '#64c7b6', '#e6387c'],
    pants: ['#24324c', '#33415c', '#3d4d69', '#1d2a42', '#56617a'],
    hat: ['#67d8ff', '#ffffff', '#ff8fb1', '#f6c635', '#2f8fe0', '#1c44c8', '#e6387c'],
    shadow: 'rgba(12,35,64,0.13)'
  };

  /* ---------- zone geometry in tile space ---------- */
  var GEO = {
    uniform: {
      tiles: { x0: 1, y0: 1, x1: 6, y1: 6 },
      pin: { x: 3.5, y: 1.0 },
      queue: { y: 6.62, x0: 3.8, step: 0.95, approach: 7.18, node: 'uIn', face: 'R' },
      guide: { x: 8.6, y: 8.2 },
      serve: 4.2
    },
    cheer: {
      tiles: { x0: 10, y0: 1, x1: 18, y1: 4 },
      pin: { x: 14, y: 1.0 },
      queue: { y: 5.12, x0: 11.8, step: 0.95, approach: 5.68, node: 'sIn', face: 'R' },
      guide: { x: 16.8, y: 6.2 },
      serve: 2.8
    },
    collab: {
      tiles: { x0: 1, y0: 9, x1: 7, y1: 12 },
      pin: { x: 4, y: 9.0 },
      queue: { y: 8.55, x0: 2.6, step: 0.95, approach: 8.02, node: 'cIn', face: 'L' },
      guide: { x: 7.8, y: 8.8 },
      serve: 3.6
    },
    pickup: {
      tiles: { x0: 11, y0: 8, x1: 17, y1: 11 },
      pin: { x: 16.9, y: 8.0 },
      queue: { y: 11.65, x0: 11.6, step: 0.95, approach: 12.22, node: 'pIn', face: 'R' },
      guide: { x: 17.5, y: 12.6 },
      serve: 2.4
    },
    photo: {
      tiles: { x0: 7, y0: 12, x1: 10, y1: 15 },
      pin: { x: 8.5, y: 12.0 },
      queue: { y: 13.55, x0: 8.0, step: 1.1, approach: 12.95, node: 'photoN', face: 'L', parallel: true },
      guide: { x: 10.7, y: 12.5 },
      serve: 3.4
    }
  };
  var ZONE_IDS = ['uniform', 'cheer', 'collab', 'pickup', 'photo'];
  var WON_ZONE_IDS = ['uniform', 'cheer', 'collab', 'pickup'];

  var PHOTO_ZONE = {
    id: 'photo', no: 'P', short: '포토존', name: '포토존',
    desc: '12.31 현대캐피탈전 포토 프레임과 링라이트가 준비된 포토존이에요. 경기 시작 전에 들러서 사진 남기고 가세요.',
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
      { x: 12.4, y: 3.0, face: 'R', node: 'sIn' },
      { x: 15.0, y: 3.0, face: 'R', node: 'sIn' },
      { x: 17.2, y: 2.4, face: 'R', node: 'sIn' }
    ],
    collab: [
      { x: 2.5, y: 10.6, face: 'L', node: 'cIn' },
      { x: 3.6, y: 11.9, face: 'L', node: 'cIn' },
      { x: 5.6, y: 11.8, face: 'L', node: 'cIn' },
      { x: 6.6, y: 10.2, face: 'L', node: 'cIn' }
    ],
    pickup: [
      { x: 15.6, y: 9.6, face: 'R', node: 'pIn' }
    ]
  };

  var WANDER_SPOTS = [
    { x: 8.2, y: 6.3, node: 'hub' }, { x: 5.4, y: 7.6, node: 'uIn' }, { x: 9.0, y: 9.4, node: 'hub' },
    { x: 12.6, y: 6.4, node: 'hub' }, { x: 16.4, y: 6.8, node: 'hub' }, { x: 14.6, y: 12.1, node: 'front' },
    { x: 10.9, y: 11.9, node: 'photoN' }, { x: 17.6, y: 10.6, node: 'front' }, { x: 8.6, y: 8.2, node: 'hub' },
    { x: 12.2, y: 9.6, node: 'pIn' }, { x: 13.6, y: 6.2, node: 'hub' }, { x: 6.4, y: 8.0, node: 'cIn' }
  ];

  /* ---------- bitmap 5x7 font for store signs ---------- */
  var FONT = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    '.': ['00000', '00000', '00000', '00000', '00000', '00000', '00100'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
  };

  function textW(str, s) { s = s || 1; return (str.length * 6 - 1) * s; }

  function drawText(ctx, str, x, y, color, s) {
    s = s || 1;
    ctx.fillStyle = color;
    for (var i = 0; i < str.length; i++) {
      var g = FONT[str.charAt(i)];
      if (!g) continue;
      for (var r = 0; r < 7; r++) {
        var row = g[r];
        for (var c = 0; c < 5; c++) if (row.charAt(c) === '1') ctx.fillRect(R(x + (i * 6 + c) * s), R(y + r * s), s, s);
      }
    }
  }

  /* ---------- pixel primitives ---------- */
  function rect(ctx, x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(R(x), R(y), R(w), R(h));
  }

  function poly(ctx, pts, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(R(pts[0].x), R(pts[0].y));
    for (var i = 1; i < pts.length; i++) ctx.lineTo(R(pts[i].x), R(pts[i].y));
    ctx.closePath();
    ctx.fill();
  }

  /* filled quad between two base points on a vertical face */
  function faceBand(ctx, p1, p2, top1, bot1, color) {
    poly(ctx, [
      { x: p1.x, y: p1.y - top1 }, { x: p2.x, y: p2.y - top1 },
      { x: p2.x, y: p2.y - bot1 }, { x: p1.x, y: p1.y - bot1 }
    ], color);
  }

  function groundShadow(ctx, x0, y0, x1, y1, a) {
    var m = 0.12;
    poly(ctx, [iso(x0 - m, y0 - m), iso(x1 + m, y0 - m), iso(x1 + m, y1 + m), iso(x0 - m, y1 + m)].map(function (p) {
      return { x: p.x, y: p.y + 1.5 };
    }), 'rgba(12,35,64,' + (a == null ? 0.11 : a) + ')');
  }

  /* a 3D box on the floor: top, left face (x = x1 edge), front face (y = y1 edge) */
  function block(ctx, x0, y0, x1, y1, h, top, side, front, noShadow) {
    if (!noShadow) groundShadow(ctx, x0, y0, x1, y1);
    var a = iso(x0, y0), b = iso(x1, y0), c = iso(x1, y1), d = iso(x0, y1);
    poly(ctx, [{ x: b.x, y: b.y - h }, { x: c.x, y: c.y - h }, { x: c.x, y: c.y }, { x: b.x, y: b.y }], side);
    poly(ctx, [{ x: d.x, y: d.y - h }, { x: c.x, y: c.y - h }, { x: c.x, y: c.y }, { x: d.x, y: d.y }], front);
    poly(ctx, [{ x: a.x, y: a.y - h }, { x: b.x, y: b.y - h }, { x: c.x, y: c.y - h }, { x: d.x, y: d.y - h }], top);
    // 1px light rim on the top front edges
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(R(d.x), R(d.y - h), R(c.x - d.x), 1);
    ctx.fillRect(R(c.x), R(c.y - h), R(b.x - c.x), 1);
  }

  function plant(ctx, tx, ty, big) {
    var p = iso(tx, ty);
    groundShadow(ctx, tx - 0.25, ty - 0.2, tx + 0.25, ty + 0.2, 0.1);
    rect(ctx, p.x - 3, p.y - 5, 6, 5, C.white);
    rect(ctx, p.x - 3, p.y - 5, 6, 1, C.sky);
    rect(ctx, p.x - 3, p.y - 1, 6, 1, C.steel);
    var h = big ? 9 : 7;
    rect(ctx, p.x - 1, p.y - 5 - h + 2, 2, h - 2, C.leafB);
    rect(ctx, p.x - 4, p.y - 6 - h + 2, 3, 3, C.leafA);
    rect(ctx, p.x + 2, p.y - 6 - h + 2, 3, 3, C.leafA);
    rect(ctx, p.x - 2, p.y - 8 - h + 3, 4, 3, C.leafB);
    rect(ctx, p.x - 1, p.y - 7 - h + 2, 2, 2, C.leafA);
  }

  function jersey(ctx, x, y, main, accent, dark, num) {
    // 9 x 10 hanging shirt, top-left at (x, y)
    rect(ctx, x + 1, y, 7, 1, main);
    rect(ctx, x, y + 1, 2, 3, main);
    rect(ctx, x + 7, y + 1, 2, 3, main);
    rect(ctx, x + 1, y + 1, 7, 9, main);
    rect(ctx, x + 2, y + 1, 5, 1, dark);
    rect(ctx, x + 4, y + 2, 1, 1, accent);
    rect(ctx, x + 3, y + 4, 3, 1, accent);
    rect(ctx, x + 3, y + 5, 1, 2, accent);
    rect(ctx, x + 5, y + 5, 1, 2, accent);
    rect(ctx, x, y + 4, 2, 1, accent);
    rect(ctx, x + 7, y + 4, 2, 1, accent);
    rect(ctx, x + 1, y + 9, 7, 1, dark);
    if (num) rect(ctx, x + 4, y + 7, 1, 1, accent);
  }

  var JERSEYS = {
    home: [C.royal, C.cyan, '#122a7a'],
    home2: [C.royal2, C.cyan, '#17317f'],
    away: [C.mint, C.pink, '#2f8577'],
    third: ['#1d3fc0', '#b9d8ff', '#12257f'],
    libero: ['#f0629c', C.mint, '#a82d66'],
    replica: ['#3a7fe0', C.cyan, '#1a3f8a']
  };

  /* ---------- props (static furniture, depth sorted with fans) ---------- */
  var PROPS = [];
  function prop(d, fn) { PROPS.push({ d: d, draw: fn }); }

  function buildProps() {
    /* ===== 01 유니폼 & 마킹 존 ===== */
    // fitting booths
    prop(3.6, function (ctx) {
      var x0 = 2.4, y0 = 1.15, x1 = 4.4, y1 = 2.05, h = 20;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, '#dfeaf6');
      var d = iso(x0, y1), c = iso(x1, y1), b = iso(x1, y0);
      // navy header on both faces
      faceBand(ctx, d, c, h, h - 3, C.navy);
      faceBand(ctx, b, c, h, h - 3, C.navy2);
      // two curtains on the front face
      var m1 = { x: d.x + (c.x - d.x) * 0.08, y: d.y + (c.y - d.y) * 0.08 };
      var m2 = { x: d.x + (c.x - d.x) * 0.52, y: d.y + (c.y - d.y) * 0.52 };
      var m3 = { x: d.x + (c.x - d.x) * 0.92, y: d.y + (c.y - d.y) * 0.92 };
      faceBand(ctx, m1, m2, h - 4, 2, '#bfe4fb');
      faceBand(ctx, m2, m3, h - 4, 2, '#d9f0fe');
      faceBand(ctx, { x: m2.x, y: m2.y }, { x: m2.x, y: m2.y }, 0, 0, C.sky);
      ctx.fillStyle = C.blue3;
      ctx.fillRect(R(m2.x), R(m2.y - (h - 4)), 2, h - 6);
      // hanger pegs
      rect(ctx, c.x - 3, c.y - h + 3, 2, 2, C.cyan);
      // curtain top rail
      faceBand(ctx, m1, m3, h - 4, h - 5, C.steel2);
    });
    // rack A along the left wall
    prop(4.0, function (ctx) {
      rackAlongY(ctx, 1.6, 1.35, 3.25, ['home', 'home', 'away', 'third']);
    });
    // rack B
    prop(6.5, function (ctx) {
      rackAlongY(ctx, 1.6, 3.7, 5.85, ['third', 'replica', 'libero', 'home', 'replica']);
    });
    // mannequin
    prop(6.3, function (ctx) {
      var p = iso(2.35, 4.55);
      groundShadow(ctx, 2.15, 4.35, 2.55, 4.75, 0.1);
      rect(ctx, p.x - 3, p.y - 1, 6, 1, C.steel2);
      rect(ctx, p.x, p.y - 8, 1, 7, C.steel2);
      jersey(ctx, p.x - 4, p.y - 19, JERSEYS.replica[0], JERSEYS.replica[1], JERSEYS.replica[2], true);
      rect(ctx, p.x - 1, p.y - 22, 3, 3, C.skin[0]);
      rect(ctx, p.x - 1, p.y - 23, 3, 1, C.hair[0]);
    });
    // marking counter
    prop(9.9, function (ctx) {
      var x0 = 3.1, y0 = 5.1, x1 = 5.5, y1 = 5.95, h = 9;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, C.navy);
      var d = iso(x0, y1), c = iso(x1, y1);
      faceBand(ctx, d, c, h, h - 2, C.stripe);
      faceBand(ctx, d, c, 3, 2, C.stripe2);
      // small screen panels on the front
      var f = { x: d.x + (c.x - d.x) * 0.16, y: d.y + (c.y - d.y) * 0.16 };
      var g = { x: d.x + (c.x - d.x) * 0.42, y: d.y + (c.y - d.y) * 0.42 };
      faceBand(ctx, f, g, h - 3, h - 7, '#bfe9fb');
      var f2 = { x: d.x + (c.x - d.x) * 0.58, y: d.y + (c.y - d.y) * 0.58 };
      var g2 = { x: d.x + (c.x - d.x) * 0.86, y: d.y + (c.y - d.y) * 0.86 };
      faceBand(ctx, f2, g2, h - 3, h - 7, '#e9f6ff');
      // printer + paper on the counter top
      var t = iso(3.6, 5.4);
      rect(ctx, t.x - 4, t.y - h - 6, 8, 6, C.navy);
      rect(ctx, t.x - 3, t.y - h - 5, 6, 2, C.cyan);
      rect(ctx, t.x - 2, t.y - h - 2, 4, 1, C.white);
      var t2 = iso(4.7, 5.45);
      rect(ctx, t2.x - 2, t2.y - h - 1, 5, 1, C.white);
      rect(ctx, t2.x - 1, t2.y - h - 2, 3, 1, C.sky);
      // small marking sign
      var s = iso(5.2, 5.2);
      rect(ctx, s.x - 1, s.y - h - 10, 1, 10, C.steel2);
      rect(ctx, s.x - 7, s.y - h - 17, 14, 8, C.navy);
      drawText(ctx, '99', s.x - 2, s.y - h - 15, C.cyan);
    });

    /* ===== 02 응원용품 존 ===== */
    // wall shelves on the right wall
    prop(14.6, function (ctx) {
      wallShelf(ctx, 11.3, 0, 'towel');
      wallShelf(ctx, 13.4, 0, 'stick');
      wallShelf(ctx, 15.4, 0, 'muffler');
      wallShelf(ctx, 17.4, 0, 'towel');
    });
    // gondola A: folded towels
    prop(11.6 + 2.2, function (ctx) {
      var x0 = 11.5, y0 = 1.75, x1 = 13.6, y1 = 2.55, h = 13;
      block(ctx, x0, y0, x1, y1, h, C.white, '#e6eff9', '#d2e2f2');
      var a = iso(x0, y0), b = iso(x1, y0), c = iso(x1, y1), d = iso(x0, y1);
      // towel stacks on top
      var cols = [C.cyan, C.royal2, C.white, C.mint, C.sky, C.navy3];
      for (var i = 0; i < 6; i++) {
        var t = 0.12 + i * 0.255;
        var px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        rect(ctx, px - 2, py - h - 3, 5, 3, cols[i]);
        rect(ctx, px - 2, py - h - 3, 5, 1, i % 2 ? C.white : C.ice);
        rect(ctx, px - 2, py - h - 1, 5, 1, C.steel);
      }
      // front face: two shelf niches with folded colors
      faceBand(ctx, d, c, h - 3, h - 8, '#e8f3fd');
      faceBand(ctx, d, c, h - 9, h - 12, '#dfeefa');
      rect(ctx, (d.x + c.x) / 2 - 1, d.y - h + 3, 12, 1, C.cyan);
      rect(ctx, (d.x + c.x) / 2 + 4, d.y - h + 5, 6, 2, C.mint);
      rect(ctx, (d.x + c.x) / 2 - 4, d.y - h + 5, 6, 2, C.royal2);
    });
    // gondola B: lightstick boxes + mufflers
    prop(14.6 + 2.2, function (ctx) {
      var x0 = 14.6, y0 = 1.75, x1 = 16.8, y1 = 2.55, h = 13;
      block(ctx, x0, y0, x1, y1, h, C.white, '#e6eff9', '#d2e2f2');
      var a = iso(x0, y0), b = iso(x1, y0), c = iso(x1, y1), d = iso(x0, y1);
      for (var i = 0; i < 5; i++) {
        var t = 0.12 + i * 0.3;
        var px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        rect(ctx, px - 3, py - h - 5, 7, 5, C.white);
        rect(ctx, px - 3, py - h - 5, 7, 1, C.steel);
        rect(ctx, px - 1, py - h - 3, 3, 3, i % 2 ? C.yellow : C.blue2);
        rect(ctx, px - 1, py - h - 3, 3, 1, C.blue3);
        if (i % 2) { rect(ctx, px - 3, py - h - 1, 7, 1, C.mint); rect(ctx, px - 1, py - h - 5, 3, 1, C.mint); }
      }
      faceBand(ctx, d, c, h - 3, h - 8, '#e8f3fd');
      rect(ctx, (d.x + c.x) / 2 - 6, d.y - h + 4, 3, 5, C.navy3);
      rect(ctx, (d.x + c.x) / 2, d.y - h + 4, 3, 5, C.pink);
      rect(ctx, (d.x + c.x) / 2 + 6, d.y - h + 4, 3, 5, C.mint);
    });
    // towel table near the front
    prop(15.4 + 3.6, function (ctx) {
      var x0 = 15.4, y0 = 3.25, x1 = 17.2, y1 = 3.9, h = 7;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, '#d3e3f3');
      var a = iso(x0, y0), b = iso(x1, y0);
      var cols = [C.sky, C.white, C.cyan, C.royal2];
      for (var i = 0; i < 4; i++) {
        var t = 0.14 + i * 0.24;
        var px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        rect(ctx, px - 3, py - h - 5, 7, 5, cols[i]);
        rect(ctx, px - 3, py - h - 5, 7, 1, C.white);
        rect(ctx, px - 3, py - h - 3, 7, 1, cols[(i + 1) % 4]);
        rect(ctx, px - 3, py - h - 1, 7, 1, '#c6d8ea');
      }
      var d = iso(x0, y1), c = iso(x1, y1);
      faceBand(ctx, d, c, h - 2, h - 4, C.stripe);
    });
    // lightstick stand (glow is animated)
    prop(12.1 + 3.65, function (ctx) {
      var x0 = 12.1, y0 = 3.35, x1 = 12.9, y1 = 3.95, h = 5;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, C.navy2);
      var a = iso(x0, y0), b = iso(x1, y0);
      for (var i = 0; i < 6; i++) {
        var t = 0.12 + i * 0.155;
        var px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        var ox = (i % 2) * 3;
        rect(ctx, R(px) - 1 + ox, R(py) - h - 7, 2, 7, C.white);
        rect(ctx, R(px) - 2 + ox, R(py) - h - 10, 4, 3, '#dff4ff');
        rect(ctx, R(px) - 1 + ox, R(py) - h - 9, 2, 1, C.blue2);
        rect(ctx, R(px) - 1 + ox, R(py) - h - 8, 2, 1, C.yellow);
      }
    });

    /* ===== 03 콜라보 & 손그림 굿즈 존 ===== */
    // keyring table + pegboard
    prop(1.7 + 10.3, function (ctx) {
      var x0 = 1.7, y0 = 9.5, x1 = 3.3, y1 = 10.3, h = 8;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, '#d3e3f3');
      var a = iso(x0, y0), b = iso(x1, y0), c = iso(x1, y1), d = iso(x0, y1);
      // pegboard on the back edge
      var pg = iso(x0 + 0.06, y0 + 0.06), pg2 = iso(x1 - 0.06, y0 + 0.06);
      faceBand(ctx, pg, pg2, h + 10, h, C.white);
      faceBand(ctx, pg, pg2, h + 10, h + 9, C.sky);
      var dot = [C.green, C.pink, C.cyan, C.yellow, C.blue2, C.mint];
      for (var i = 0; i < 6; i++) {
        var t = 0.1 + i * 0.16;
        var px = pg.x + (pg2.x - pg.x) * t, py = pg.y + (pg2.y - pg.y) * t;
        rect(ctx, px - 1, py - h - 6, 3, 3, dot[i]);
        rect(ctx, px, py - h - 8, 1, 1, C.steel2);
      }
      // keyrings laid on the table
      for (var j = 0; j < 6; j++) {
        var u = 0.1 + (j % 3) * 0.28, v = 0.24 + Math.floor(j / 3) * 0.42;
        var kx = a.x + (b.x - a.x) * u + (d.x - a.x) * v;
        var ky = a.y + (b.y - a.y) * u + (d.y - a.y) * v;
        rect(ctx, kx, ky - h - 2, 3, 2, dot[j]);
        rect(ctx, kx + 1, ky - h - 3, 1, 1, C.white);
      }
      faceBand(ctx, d, c, h - 2, h - 4, C.navy2);
    });
    // varsity jacket rack (along x)
    prop(4.3 + 9.55, function (ctx) {
      rackAlongX(ctx, 4.35, 6.6, 9.5, ['varsity', 'varsityNavy', 'varsityW']);
    });
    // hand-drawn goods table
    prop(2.5 + 11.3, function (ctx) {
      var x0 = 2.5, y0 = 10.9, x1 = 4.7, y1 = 11.7, h = 7;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, '#d3e3f3');
      var a = iso(x0, y0), b = iso(x1, y0);
      var cols = [C.sky, C.blue2, C.white, C.navy3, C.mint];
      for (var i = 0; i < 5; i++) {
        var t = 0.12 + i * 0.185;
        var px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        rect(ctx, px - 3, py - h - 3, 7, 3, cols[i]);
        rect(ctx, px - 3, py - h - 3, 7, 1, C.white);
        rect(ctx, px - 3, py - h - 1, 7, 1, '#c6d8ea');
      }
      var d = iso(x0, y1), c = iso(x1, y1);
      faceBand(ctx, d, c, h - 2, h - 4, C.stripe);
      faceBand(ctx, d, c, h - 5, h - 6, '#e6f1fb');
    });
    // bag shelf
    prop(5.3 + 11.1, function (ctx) {
      var x0 = 5.3, y0 = 10.7, x1 = 6.6, y1 = 11.45, h = 10;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, '#d3e3f3');
      var d = iso(x0, y1), c = iso(x1, y1);
      faceBand(ctx, d, c, h - 2, h - 3, C.sky);
      // two bags on the front face
      var f1 = { x: d.x + (c.x - d.x) * 0.14, y: d.y + (c.y - d.y) * 0.14 };
      faceBand(ctx, f1, { x: f1.x + 5, y: f1.y + 2.5 }, h - 4, 2, C.navy3);
      var f2 = { x: d.x + (c.x - d.x) * 0.56, y: d.y + (c.y - d.y) * 0.56 };
      faceBand(ctx, f2, { x: f2.x + 5, y: f2.y + 2.5 }, h - 4, 2, C.blue2);
      rect(ctx, R(f1.x) + 1, R(f1.y) - h + 2, 3, 1, C.sky);
      rect(ctx, R(f2.x) + 1, R(f2.y) - h + 2, 3, 1, C.white);
    });
    // sale a-frame beside the entrance
    prop(15.9 + 13.8, function (ctx) {
      var p = iso(15.9, 13.8);
      groundShadow(ctx, 15.75, 13.65, 16.05, 13.95, 0.1);
      rect(ctx, p.x - 5, p.y - 10, 11, 10, C.navy);
      rect(ctx, p.x - 5, p.y - 10, 11, 1, C.stripe);
      drawText(ctx, 'SALE', R(p.x) - 11, R(p.y) - 8, C.white);
      rect(ctx, p.x - 5, p.y - 1, 11, 1, C.navy3);
    });

    /* ===== 04 장충 픽업 데스크 ===== */
    // parcel shelf (back, low)
    prop(11.4 + 8.6, function (ctx) {
      var x0 = 11.4, y0 = 8.3, x1 = 15.0, y1 = 8.85, h = 10;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, '#d9e7f4');
      var d = iso(x0, y1), c = iso(x1, y1);
      faceBand(ctx, d, c, h - 2, h - 3, C.sky);
      var cols = [C.white, C.ice, C.sky];
      for (var i = 0; i < 5; i++) {
        var t = 0.05 + i * 0.195;
        var bx = d.x + (c.x - d.x) * t;
        var by = d.y + (c.y - d.y) * t;
        rect(ctx, bx, by - h + 2, 6, 5 - (i % 2), cols[i % 3]);
        rect(ctx, bx + 1, by - h + 3, 3, 1, i % 2 ? C.navy3 : C.stripe);
      }
      // a few parcels on top
      rect(ctx, iso(12.0, 8.55).x - 3, iso(12.0, 8.55).y - h - 4, 6, 4, C.white);
      rect(ctx, iso(12.0, 8.55).x - 3, iso(12.0, 8.55).y - h - 4, 6, 1, C.sky);
      rect(ctx, iso(13.8, 8.55).x - 2, iso(13.8, 8.55).y - h - 3, 5, 3, C.ice);
    });
    // pickup counter (three windows) — drawn before its queue so customers stand in front of it
    prop(22.05, function (ctx) {
      var x0 = 11.7, y0 = 10.2, x1 = 16.6, y1 = 11.0, h = 9;
      block(ctx, x0, y0, x1, y1, h, C.white, C.wallSide, C.navy);
      var d = iso(x0, y1), c = iso(x1, y1);
      faceBand(ctx, d, c, h, h - 2, C.stripe);
      faceBand(ctx, d, c, 3, 1, C.stripe2);
      // three service windows on the front face
      var wCols = ['#d6effc', '#ffffff', '#d6effc'];
      for (var i = 0; i < 3; i++) {
        var t0 = 0.07 + i * 0.3, t1 = t0 + 0.2;
        var p0 = { x: d.x + (c.x - d.x) * t0, y: d.y + (c.y - d.y) * t0 };
        var p1 = { x: d.x + (c.x - d.x) * t1, y: d.y + (c.y - d.y) * t1 };
        faceBand(ctx, p0, p1, h - 3, h - 7, wCols[i]);
        rect(ctx, R(p0.x) + 2, R(p0.y) - h + 4, 5, 2, i === 1 ? C.cyan : C.blue2);
      }
      // monitors on the counter top
      var tops = [iso(12.35, 10.55), iso(13.7, 10.55), iso(15.05, 10.55)];
      tops.forEach(function (t, i) {
        rect(ctx, t.x - 3, t.y - h - 5, 6, 5, C.navy);
        rect(ctx, t.x - 2, t.y - h - 4, 4, 3, i % 2 ? C.cyan : C.sky);
      });
    });
    // QR flag sign on the desk
    prop(22.12, function (ctx) {
      var m = iso(14.8, 10.2);
      var top = m.y - 9;
      rect(ctx, m.x - 1, top - 10, 2, 10, C.steel2);
      rect(ctx, m.x - 6, top - 24, 13, 15, C.white);
      ctx.strokeStyle = C.navy; ctx.lineWidth = 1;
      ctx.strokeRect(R(m.x - 6) + 0.5, R(top - 24) + 0.5, 12, 14);
      // pixel QR blocks
      rect(ctx, m.x - 4, top - 22, 3, 3, C.navy);
      rect(ctx, m.x + 1, top - 22, 3, 3, C.navy);
      rect(ctx, m.x - 4, top - 17, 3, 3, C.navy);
      rect(ctx, m.x - 1, top - 19, 2, 2, C.cyan);
      rect(ctx, m.x, top - 16, 2, 2, C.blue2);
      rect(ctx, m.x + 2, top - 16, 2, 2, C.navy);
      rect(ctx, m.x - 2, top - 14, 2, 2, C.blue2);
    });
    // stanchions + rope in front of the counter
    prop(15.9 + 11.28, function (ctx) {
      var xs = [13.2, 14.55, 15.9];
      var tops = [];
      xs.forEach(function (x) {
        var p = iso(x, 11.28);
        rect(ctx, p.x - 2, p.y - 2, 5, 2, C.steel2);
        rect(ctx, p.x, p.y - 8, 1, 7, C.navy3);
        rect(ctx, p.x - 1, p.y - 10, 3, 2, C.sky);
        tops.push(p);
      });
      ctx.strokeStyle = C.blue3;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(R(tops[0].x), R(tops[0].y) - 8);
      ctx.quadraticCurveTo(R((tops[0].x + tops[1].x) / 2), R((tops[0].y + tops[1].y) / 2) - 5, R(tops[1].x), R(tops[1].y) - 8);
      ctx.quadraticCurveTo(R((tops[1].x + tops[2].x) / 2), R((tops[1].y + tops[2].y) / 2) - 5, R(tops[2].x), R(tops[2].y) - 8);
      ctx.stroke();
    });

    /* ===== 포토존 ===== */
    // backdrop frame
    prop(8.6 + 14.2, function (ctx) {
      var p1 = iso(7.55, 14.15), p2 = iso(9.65, 14.15), h = 24;
      groundShadow(ctx, 7.5, 14.0, 9.7, 14.3, 0.1);
      faceBand(ctx, p1, p2, h, 0, C.navy);
      faceBand(ctx, { x: p1.x + 2, y: p1.y + 1 }, { x: p2.x - 2, y: p2.y - 1 }, h - 2, 3, C.white);
      faceBand(ctx, { x: p1.x + 4, y: p1.y + 2 }, { x: p2.x - 4, y: p2.y - 2 }, h - 5, 5, C.sky);
      // little pattern on the backdrop: stripes + WON
      rect(ctx, R(p1.x) + 6, R(p1.y) - h + 8, R(p2.x - p1.x) - 12, 1, C.white);
      rect(ctx, R(p1.x) + 6, R(p2.y) - 8, R(p2.x - p1.x) - 12, 1, C.white);
      drawText(ctx, 'WON', R((p1.x + p2.x) / 2) - 8, R((p1.y + p2.y) / 2) - h + 11, C.white);
      // side legs
      rect(ctx, p1.x - 1, p1.y - h, 2, h, C.navy2);
      rect(ctx, p2.x, p2.y - h, 2, h, C.navy2);
      rect(ctx, p1.x - 2, p1.y - 1, 4, 1, C.steel2);
      rect(ctx, p2.x - 1, p2.y - 1, 4, 1, C.steel2);
    });
    // ring light & tripod
    prop(10.45 + 13.45, function (ctx) {
      var p = iso(10.45, 13.45);
      groundShadow(ctx, 10.25, 13.25, 10.65, 13.65, 0.1);
      rect(ctx, p.x - 3, p.y - 1, 7, 1, C.steel2);
      rect(ctx, p.x, p.y - 13, 1, 12, C.steel2);
      rect(ctx, p.x - 1, p.y - 2, 3, 1, C.navy3);
      // ring
      rect(ctx, p.x - 6, p.y - 22, 11, 10, '#bfe9fb');
      rect(ctx, p.x - 4, p.y - 20, 7, 6, C.bgA);
      rect(ctx, p.x - 5, p.y - 21, 9, 1, C.white);
      rect(ctx, p.x - 5, p.y - 12, 9, 1, C.white);
      rect(ctx, p.x - 3, p.y - 16, 2, 2, C.blue2);
    });

    /* ===== entrance, corridor & decor ===== */
    prop(19.2 + 12.95, function (ctx) { plant(ctx, 19.2, 12.95, true); });
    prop(6.75 + 14.0, function (ctx) { plant(ctx, 6.75, 14.0, false); });
    prop(1.6 + 13.2, function (ctx) { plant(ctx, 1.5, 13.2, false); });
    // bench near the left corner
    prop(2.8 + 13.75, function (ctx) {
      var x0 = 2.1, y0 = 13.45, x1 = 3.9, y1 = 14.05, h = 5;
      block(ctx, x0, y0, x1, y1, h, C.sky, '#e6eff9', '#cfdfef');
      var a = iso(x0, y0), b = iso(x1, y0), c = iso(x1, y1), d = iso(x0, y1);
      faceBand(ctx, d, c, h - 1, h - 3, C.navy2);
      var p1 = iso(x0 + 0.2, y1), p2 = iso(x1 - 0.2, y1);
      faceBand(ctx, p1, p2, h - 4, h - 4, C.blue3);
      rect(ctx, R(a.x) + 4, R(a.y) - h - 3, R(b.x - a.x) - 8, 3, C.navy2);
    });
    // promo banner stand between the two back zones
    prop(8.3 + 2.35, function (ctx) {
      var p = iso(8.3, 2.35);
      groundShadow(ctx, 8.1, 2.2, 8.5, 2.5, 0.1);
      rect(ctx, p.x - 1, p.y - 2, 3, 2, C.steel2);
      rect(ctx, p.x - 16, p.y - 24, 33, 22, C.white);
      rect(ctx, p.x - 16, p.y - 24, 33, 6, C.blue);
      rect(ctx, p.x - 16, p.y - 18, 33, 1, C.sky);
      drawText(ctx, '26/27', R(p.x) - 15, R(p.y) - 16, C.blue);
      jersey(ctx, p.x - 5, p.y - 15, JERSEYS.home[0], JERSEYS.home[1], JERSEYS.home[2], true);
      rect(ctx, p.x - 16, p.y - 3, 33, 1, C.steel);
    });
  }

  function rackAlongY(ctx, x, y0, y1, kinds) {
    var a = iso(x, y0), b = iso(x, y1);
    groundShadow(ctx, x - 0.2, y0, x + 0.2, y1, 0.1);
    var top = 15;
    // posts
    rect(ctx, a.x, a.y - top, 1, top, C.steel2);
    rect(ctx, b.x, b.y - top, 1, top, C.steel2);
    rect(ctx, a.x - 2, a.y - 1, 5, 1, C.steel2);
    rect(ctx, b.x - 2, b.y - 1, 5, 1, C.steel2);
    // rail
    ctx.strokeStyle = C.steel2;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - top); ctx.lineTo(b.x, b.y - top); ctx.stroke();
    // jerseys
    var n = kinds.length;
    kinds.forEach(function (k, i) {
      var t = n === 1 ? 0.5 : 0.16 + i * (0.68 / (n - 1));
      var px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
      var jc = JERSEYS[k];
      rect(ctx, px, py - top + 1, 1, 2, C.steel2);
      jersey(ctx, px - 4, py - top + 2, jc[0], jc[1], jc[2], true);
    });
  }

  function rackAlongX(ctx, x0, x1, y, kinds) {
    var a = iso(x0, y), b = iso(x1, y);
    groundShadow(ctx, x0, y - 0.2, x1, y + 0.2, 0.1);
    var top = 15;
    rect(ctx, a.x, a.y - top, 1, top, C.steel2);
    rect(ctx, b.x, b.y - top, 1, top, C.steel2);
    rect(ctx, a.x - 1, a.y - 1, 4, 1, C.steel2);
    rect(ctx, b.x - 1, b.y - 1, 4, 1, C.steel2);
    ctx.strokeStyle = C.steel2;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - top); ctx.lineTo(b.x, b.y - top); ctx.stroke();
    var n = kinds.length;
    kinds.forEach(function (k, i) {
      var t = n === 1 ? 0.5 : 0.16 + i * (0.68 / (n - 1));
      var px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
      rect(ctx, px, py - top + 1, 1, 2, C.steel2);
      if (k === 'varsity') varsity(ctx, px - 4, py - top + 2, C.cream, C.sky, C.navy);
      else if (k === 'varsityNavy') varsity(ctx, px - 4, py - top + 2, C.navy2, C.sky, C.white);
      else varsity(ctx, px - 4, py - top + 2, C.white, C.blue3, C.navy);
    });
  }

  function varsity(ctx, x, y, body, sleeve, trim) {
    // 10 x 11 varsity jacket
    rect(ctx, x + 1, y, 8, 1, sleeve);
    rect(ctx, x, y + 1, 3, 4, sleeve);
    rect(ctx, x + 7, y + 1, 3, 4, sleeve);
    rect(ctx, x + 2, y + 1, 6, 10, body);
    rect(ctx, x + 1, y + 1, 2, 10, body);
    rect(ctx, x + 7, y + 1, 2, 10, body);
    rect(ctx, x + 4, y + 2, 2, 9, trim);
    rect(ctx, x + 3, y + 4, 4, 2, trim);
    rect(ctx, x, y + 4, 3, 1, trim);
    rect(ctx, x + 7, y + 4, 3, 1, trim);
    rect(ctx, x + 2, y + 10, 6, 1, C.steel);
  }

  function wallShelf(ctx, tx, ty, kind) {
    var p = iso(tx, ty);
    var x = p.x - 10, y = p.y - 27, w = 20, h = 22;
    rect(ctx, x, y, w, h, C.white);
    rect(ctx, x, y, w, 3, C.navy);
    rect(ctx, x, y + 3, w, 1, C.sky);
    rect(ctx, x, y + h - 2, w, 2, C.steel);
    rect(ctx, x, y, 1, h, C.line);
    rect(ctx, x + w - 1, y, 1, h, C.line);
    if (kind === 'towel') {
      var cols = [C.cyan, C.royal2, C.mint, C.white, C.sky];
      for (var r = 0; r < 2; r++) for (var c = 0; c < 4; c++) {
        rect(ctx, x + 2 + c * 4.5, y + 6 + r * 7, 4, 5, cols[(c + r * 2) % 5]);
        rect(ctx, x + 2 + c * 4.5, y + 6 + r * 7, 4, 1, C.white);
      }
    } else if (kind === 'stick') {
      for (var i = 0; i < 3; i++) {
        rect(ctx, x + 2 + i * 6, y + 6, 5, 14, C.ice);
        rect(ctx, x + 4 + i * 6, y + 9, 2, 6, C.white);
        rect(ctx, x + 3 + i * 6, y + 7, 4, 3, i === 1 ? C.yellow : C.blue2);
        rect(ctx, x + 4 + i * 6, y + 8, 2, 1, C.blue3);
      }
    } else {
      for (var k = 0; k < 4; k++) {
        rect(ctx, x + 2 + k * 4.5, y + 6, 3, 13, [C.royal2, C.mint, C.navy3, C.pink][k]);
        rect(ctx, x + 2 + k * 4.5, y + 6, 3, 1, C.white);
        rect(ctx, x + 2 + k * 4.5, y + 18, 3, 1, C.white);
      }
    }
  }

  /* ---------- scene: background, floor, walls, wall decor ---------- */
  function paintBackdrop(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.bgA);
    g.addColorStop(1, C.bgB);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // soft grid dots for texture
    ctx.fillStyle = 'rgba(0,106,204,0.06)';
    for (var y = 8; y < H; y += 16) for (var x = 8 + ((y / 16) % 2 ? 8 : 0); x < W; x += 16) ctx.fillRect(x, y, 2, 2);
  }

  function zoneAtTile(tx, ty) {
    for (var i = 0; i < ZONE_IDS.length; i++) {
      var id = ZONE_IDS[i], t = GEO[id].tiles;
      if (tx >= t.x0 && tx <= t.x1 && ty >= t.y0 && ty <= t.y1) return id;
    }
    return null;
  }

  function floorColor(tx, ty, sc) {
    var zid = zoneAtTile(tx, ty);
    var alt = (tx + ty) % 2;
    if (!zid) return alt ? C.walkB : C.walkA;
    if (zid === 'photo') {
      return alt ? '#e6f2ff' : '#f2f9ff';
    }
    var zs = WON.zoneState(zid, sc);
    var pal = zs.level < 0 ? C.matOff : C.mat[zs.level];
    return pal[alt];
  }

  function paintFloor(ctx, sc) {
    // slab shadow + rim under the floor diamond
    var fl = iso(0, ROWS), fr = iso(COLS, ROWS), fr2 = iso(COLS, 0), bk = iso(0, 0);
    poly(ctx, [{ x: bk.x + 2, y: bk.y + 8 }, { x: fr2.x + 4, y: fr2.y + 8 }, { x: fr.x + 2, y: fr.y + 10 }, { x: fl.x - 2, y: fl.y + 8 }], C.slab);
    poly(ctx, [{ x: fl.x, y: fl.y }, { x: fr.x, y: fr.y }, { x: fr.x, y: fr.y + 4 }, { x: fl.x, y: fl.y + 4 }], C.rimA);
    poly(ctx, [{ x: fr.x, y: fr.y }, { x: fr2.x, y: fr2.y }, { x: fr2.x, y: fr2.y + 4 }, { x: fr.x, y: fr.y + 4 }], C.rimB);

    for (var ty = 0; ty < ROWS; ty++) {
      for (var tx = 0; tx < COLS; tx++) {
        var p0 = iso(tx, ty), p1 = iso(tx + 1, ty), p2 = iso(tx + 1, ty + 1), p3 = iso(tx, ty + 1);
        ctx.fillStyle = floorColor(tx, ty, sc);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
        ctx.closePath(); ctx.fill();
      }
    }
    // zone mats: soft white inner outline
    ZONE_IDS.forEach(function (id) {
      var t = GEO[id].tiles;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      var a = iso(t.x0, t.y0), b = iso(t.x1, t.y0), c = iso(t.x1, t.y1), d = iso(t.x0, t.y1);
      ctx.moveTo(a.x + 0.5, a.y + 0.5); ctx.lineTo(b.x + 0.5, b.y + 0.5); ctx.lineTo(c.x + 0.5, c.y + 0.5); ctx.lineTo(d.x + 0.5, d.y + 0.5);
      ctx.closePath(); ctx.stroke();
      // floor shadow gutter along the front edges of the mat
      ctx.strokeStyle = 'rgba(12,35,64,0.06)';
      ctx.beginPath(); ctx.moveTo(d.x + 0.5, d.y + 1.5); ctx.lineTo(c.x + 0.5, c.y + 1.5); ctx.lineTo(b.x + 0.5, b.y + 1.5); ctx.stroke();
    });

    // photo pose spots
    [[8.0, 13.55], [9.1, 13.55]].forEach(function (s) {
      var p = iso(s[0], s[1]);
      rect(ctx, p.x - 3, p.y - 1, 6, 2, 'rgba(0,106,204,0.22)');
      rect(ctx, p.x - 2, p.y - 2, 4, 4, 'rgba(0,106,204,0.16)');
    });

    // welcome mat at the entrance
    var m0 = iso(17.25, 13.95), m1 = iso(19.35, 13.95), m2 = iso(19.35, 14.95), m3 = iso(17.25, 14.95);
    poly(ctx, [m0, m1, m2, m3], C.navy);
    var i0 = iso(17.55, 14.1), i1 = iso(19.05, 14.1), i2 = iso(19.05, 14.8), i3 = iso(17.55, 14.8);
    poly(ctx, [i0, i1, i2, i3], C.blue);
    var c = iso(18.3, 14.45);
    rect(ctx, c.x - 1, c.y - 3, 2, 2, C.white);
    rect(ctx, c.x - 2, c.y - 1, 4, 1, C.white);
    rect(ctx, c.x - 3, c.y, 6, 1, C.white);
  }

  function paintWalls(ctx) {
    var bl = iso(0, 0), ll = iso(0, ROWS), rr = iso(COLS, 0);
    // left wall face
    poly(ctx, [{ x: bl.x, y: bl.y - WALL_H }, { x: ll.x, y: ll.y - WALL_H }, { x: ll.x, y: ll.y }, { x: bl.x, y: bl.y }], C.wall);
    // right wall face (slightly shaded)
    poly(ctx, [{ x: bl.x, y: bl.y - WALL_H }, { x: rr.x, y: rr.y - WALL_H }, { x: rr.x, y: rr.y }, { x: bl.x, y: bl.y }], '#eef5fd');

    // panel lines on walls
    ctx.strokeStyle = 'rgba(154,192,228,0.35)';
    ctx.lineWidth = 1;
    for (var i = 1; i < ROWS; i++) {
      var a = iso(0, i);
      ctx.beginPath(); ctx.moveTo(a.x + 0.5, a.y - WALL_H + 12); ctx.lineTo(a.x + 0.5, a.y - 3); ctx.stroke();
    }
    for (var j = 1; j < COLS; j++) {
      var b = iso(j, 0);
      ctx.beginPath(); ctx.moveTo(b.x + 0.5, b.y - WALL_H + 12); ctx.lineTo(b.x + 0.5, b.y - 3); ctx.stroke();
    }

    // navy top band + sky stripe on both walls
    faceBand(ctx, { x: bl.x, y: bl.y }, { x: ll.x, y: ll.y }, WALL_H, WALL_H - 10, C.band);
    faceBand(ctx, { x: bl.x, y: bl.y }, { x: rr.x, y: rr.y }, WALL_H, WALL_H - 10, C.band2);
    faceBand(ctx, { x: bl.x, y: bl.y }, { x: ll.x, y: ll.y }, WALL_H - 10, WALL_H - 12, C.stripe);
    faceBand(ctx, { x: bl.x, y: bl.y }, { x: rr.x, y: rr.y }, WALL_H - 10, WALL_H - 12, C.stripe2);
    // skirting
    faceBand(ctx, { x: bl.x, y: bl.y }, { x: ll.x, y: ll.y }, 4, 0, C.skirt);
    faceBand(ctx, { x: bl.x, y: bl.y }, { x: rr.x, y: rr.y }, 4, 0, C.skirt);
    // top rim highlight
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bl.x, bl.y - WALL_H); ctx.lineTo(ll.x, ll.y - WALL_H); ctx.lineTo(ll.x, ll.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bl.x, bl.y - WALL_H); ctx.lineTo(rr.x, rr.y - WALL_H); ctx.lineTo(rr.x, rr.y); ctx.stroke();
    // back corner edge highlight
    rect(ctx, bl.x - 1, bl.y - WALL_H, 2, WALL_H, '#ffffff');
  }

  function paintWallDecor(ctx, sc) {
    // --- left wall: hanging jerseys + banner ---
    var hang = [
      { ty: 1.85, k: 'home' }, { ty: 3.25, k: 'away' }, { ty: 4.7, k: 'third' }, { ty: 6.05, k: 'libero' }
    ];
    hang.forEach(function (h) {
      var p = iso(0, h.ty);
      var jc = JERSEYS[h.k];
      rect(ctx, p.x - 1, p.y - 36, 4, 1, C.steel2);
      rect(ctx, p.x, p.y - 35, 1, 2, C.steel2);
      jersey(ctx, p.x - 5, p.y - 33, jc[0], jc[1], jc[2], true);
    });
    // left wall posters (past the uniform zone)
    [[9.6, 'clover'], [11.6, 'spike']].forEach(function (it) {
      var p = iso(0, it[0]);
      rect(ctx, p.x - 9, p.y - 34, 18, 24, C.white);
      rect(ctx, p.x - 9, p.y - 34, 18, 1, C.steel);
      rect(ctx, p.x - 9, p.y - 11, 18, 1, C.steel);
      rect(ctx, p.x - 8, p.y - 33, 1, 22, C.steel);
      rect(ctx, p.x + 7, p.y - 33, 1, 22, C.steel);
      if (it[1] === 'clover') {
        rect(ctx, p.x - 3, p.y - 29, 5, 5, C.green);
        rect(ctx, p.x + 1, p.y - 26, 4, 4, C.green);
        rect(ctx, p.x - 1, p.y - 19, 3, 4, C.leafB);
      } else {
        rect(ctx, p.x - 6, p.y - 30, 12, 2, C.sky);
        rect(ctx, p.x - 6, p.y - 26, 12, 2, C.blue2);
        rect(ctx, p.x - 6, p.y - 22, 12, 2, C.navy3);
        rect(ctx, p.x - 6, p.y - 18, 8, 2, C.sky);
      }
    });

    // --- right wall: big WONPICK sign board + crest ---
    var s = iso(7.2, 0);
    rect(ctx, s.x - 2, s.y - 38, 1, 6, C.steel2);
    rect(ctx, s.x + 48, s.y + 23, 1, 6, C.steel2);
    rect(ctx, s.x - 8, s.y - 48, 68, 19, C.navy);
    rect(ctx, s.x - 8, s.y - 48, 68, 2, C.stripe2);
    rect(ctx, s.x - 6, s.y - 45, 64, 14, C.navy2);
    drawText(ctx, 'WONPICK', s.x - 2, s.y - 42, C.white);
    rect(ctx, s.x + 46, s.y - 43, 3, 3, C.cyan);
    rect(ctx, s.x + 46, s.y - 38, 3, 3, C.sky);
    rect(ctx, s.x + 51, s.y - 43, 3, 3, C.stripe2);
    rect(ctx, s.x + 51, s.y - 38, 3, 3, C.mint);
    // small crest between WONPICK board and shelves
    var k = iso(9.4, 0);
    rect(ctx, k.x - 7, k.y - 34, 15, 16, C.white);
    rect(ctx, k.x - 7, k.y - 34, 15, 1, C.sky);
    rect(ctx, k.x - 7, k.y - 19, 15, 1, C.steel);
    rect(ctx, k.x - 3, k.y - 30, 7, 3, C.royal);
    rect(ctx, k.x - 4, k.y - 27, 9, 2, C.royal2);
    rect(ctx, k.x - 1, k.y - 31, 3, 2, C.sky);
    rect(ctx, k.x - 4, k.y - 24, 3, 2, C.navy3);
    rect(ctx, k.x + 2, k.y - 24, 3, 2, C.navy3);
  }

  function paintOverhead(ctx, sc, t) {
    // entrance posts, beam & OPEN sign
    var pA = iso(COLS, 13.2), pB = iso(COLS, ROWS);
    rect(ctx, pA.x - 1, pA.y - 20, 3, 20, C.navy);
    rect(ctx, pA.x - 1, pA.y - 20, 3, 2, C.sky);
    rect(ctx, pB.x - 1, pB.y - 20, 3, 20, C.navy);
    rect(ctx, pB.x - 1, pB.y - 20, 3, 2, C.sky);
    poly(ctx, [
      { x: pA.x, y: pA.y - 20 }, { x: pB.x, y: pB.y - 20 },
      { x: pB.x, y: pB.y - 17 }, { x: pA.x, y: pA.y - 17 }
    ], C.navy);
    ctx.strokeStyle = C.stripe2;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pA.x + 0.5, pA.y - 17.5); ctx.lineTo(pB.x + 0.5, pB.y - 17.5); ctx.stroke();

    // OPEN / CLOSED sign
    var label = sc.open ? 'OPEN' : 'CLOSED';
    var tw = textW(label, 1);
    var bw = tw + 8;
    var bx = 185 - bw / 2, by = 137;
    rect(ctx, bx, by, bw, 13, C.white);
    ctx.strokeStyle = C.navy; ctx.lineWidth = 1;
    ctx.strokeRect(R(bx) + 0.5, R(by) + 0.5, R(bw) - 1, 12);
    drawText(ctx, label, R(bx) + 4, R(by) + 3, sc.open ? C.blue : '#8496a9');
    // hanging wires down to the entrance beam
    rect(ctx, bx + 4, by + 13, 1, 15, C.steel2);
    rect(ctx, bx + bw - 5, by + 13, 1, 12, C.steel2);
  }

  function paintDots(ctx, pts, color) {
    // dashed guide route along a polyline of tile points
    ctx.fillStyle = color;
    var acc = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var dx = b.x - a.x, dy = b.y - a.y;
      var len = Math.sqrt(dx * dx + dy * dy);
      for (var d = 0; d < len; d += 0.34) {
        var s = iso(a.x + dx / len * d, a.y + dy / len * d);
        ctx.fillRect(R(s.x), R(s.y) - 1, 1, 1);
      }
    }
  }

  function paintZoneOutline(ctx, id, color, t) {
    var tt = GEO[id].tiles;
    var a = iso(tt.x0, tt.y0), b = iso(tt.x1, tt.y0), c = iso(tt.x1, tt.y1), d = iso(tt.x0, tt.y1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x + 0.5, a.y + 0.5); ctx.lineTo(b.x + 0.5, b.y + 0.5); ctx.lineTo(c.x + 0.5, c.y + 0.5); ctx.lineTo(d.x + 0.5, d.y + 0.5);
    ctx.closePath(); ctx.stroke();
  }

  /* ---------- sprites: fans, staff, guide ---------- */
  function rand01(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function makeLook(id, kind) {
    var r1 = rand01(id * 1.13), r2 = rand01(id * 2.71 + 5), r3 = rand01(id * 3.37 + 11), r4 = rand01(id * 4.91 + 2), r5 = rand01(id * 5.53 + 7);
    return {
      skin: C.skin[Math.floor(r1 * C.skin.length)],
      hair: C.hair[Math.floor(r2 * C.hair.length)],
      coat: C.coat[Math.floor(r3 * C.coat.length)],
      pants: C.pants[Math.floor(r4 * C.pants.length)],
      hat: r5 < 0.34 ? C.hat[Math.floor(r1 * C.hat.length)] : null,
      scarf: r2 < 0.4 ? C.hat[Math.floor(r4 * C.hat.length)] : null,
      bag: r3 < 0.72,
      kind: kind || 'fan'
    };
  }

  /* draws a pixel person. anchor = feet center. profile:
     S front, N back, R facing screen right, L facing screen left.
     opts: hat, bag, scarf, pass (QR phone), stick, staff, guide */
  function drawPerson(ctx, sx, sy, look, dir, frame, moving, opts) {
    opts = opts || {};
    var h = opts.tall ? 1 : 0;
    var footY = sy;
    // shadow
    ctx.fillStyle = 'rgba(12,35,64,0.16)';
    ctx.fillRect(sx - 3, footY - 1, 7, 2);
    ctx.fillRect(sx - 2, footY - 2, 5, 1);

    var legTop = footY - 4 - h * 0;
    // legs
    var lp = look.pants;
    if (moving && frame) {
      rect(ctx, sx - 3, footY - 3, 2, 2, lp);
      rect(ctx, sx + 1, footY - 4, 2, 3, lp);
    } else {
      rect(ctx, sx - 2, footY - 4, 2, 3, lp);
      rect(ctx, sx + 1, footY - 4, 2, 3, lp);
    }
    rect(ctx, sx - 3, footY - 1, 2, 1, C.dark);
    rect(ctx, sx + 1, footY - 1, 2, 1, C.dark);

    // body
    var bodyTop = footY - 9;
    rect(ctx, sx - 3, bodyTop, 7, 5, look.coat);
    rect(ctx, sx - 4, bodyTop + 1, 1, 3, look.coat);
    rect(ctx, sx + 4, bodyTop + 1, 1, 3, look.coat);
    // sleeves cuffs / shade
    rect(ctx, sx - 3, bodyTop + 4, 7, 1, shade(look.coat));
    if (look.scarf) rect(ctx, sx - 3, bodyTop, 7, 1, look.scarf);
    if (opts.staff) {
      rect(ctx, sx - 3, bodyTop + 1, 7, 3, C.navy2);
      rect(ctx, sx, bodyTop + 1, 1, 3, C.sky);
      rect(ctx, sx + 2, bodyTop + 2, 2, 1, C.yellow);
    }
    if (opts.guide) {
      rect(ctx, sx - 3, bodyTop + 1, 7, 3, C.blue);
      rect(ctx, sx - 3, bodyTop + 4, 7, 1, C.navy);
      rect(ctx, sx + 1, bodyTop + 1, 2, 2, C.white);
    }
    if (opts.player) {
      // team jersey: accent sleeve bands and a 3x5 pixel squad number
      var pj = opts.player;
      rect(ctx, sx - 4, bodyTop + 1, 1, 2, pj.accent);
      rect(ctx, sx + 4, bodyTop + 1, 1, 2, pj.accent);
      if (dir === 'S' || dir === 'N') {
        rect(ctx, sx - 3, bodyTop + 4, 7, 1, shade(pj.main));
        drawSquadNumber(ctx, String(pj.no), sx, bodyTop, C.white);
      } else {
        rect(ctx, sx + (dir === 'R' ? 1 : -2), bodyTop, 1, 5, pj.accent);
        rect(ctx, sx - 3, bodyTop + 4, 7, 1, shade(pj.main));
      }
    }
    if (dir === 'N') {
      // back of the coat: shoulder seam
      rect(ctx, sx - 1, bodyTop + 1, 1, 3, shade(look.coat));
    }

    // head
    var headTop = footY - 13;
    if (dir === 'N') {
      rect(ctx, sx - 2, headTop, 5, 5, look.hair);
      rect(ctx, sx - 2, headTop + 4, 5, 1, look.skin);
    } else {
      rect(ctx, sx - 2, headTop, 5, 4, look.skin);
      if (dir === 'S') {
        rect(ctx, sx - 2, headTop - 1, 5, 2, look.hair);
        rect(ctx, sx - 3, headTop, 1, 2, look.hair);
        rect(ctx, sx + 2, headTop, 1, 2, look.hair);
        rect(ctx, sx - 1, headTop + 2, 1, 1, C.dark);
        rect(ctx, sx + 1, headTop + 2, 1, 1, C.dark);
      } else if (dir === 'R') {
        rect(ctx, sx - 2, headTop - 1, 5, 2, look.hair);
        rect(ctx, sx - 2, headTop, 2, 3, look.hair);
        rect(ctx, sx + 1, headTop + 2, 1, 1, C.dark);
      } else {
        rect(ctx, sx - 2, headTop - 1, 5, 2, look.hair);
        rect(ctx, sx + 1, headTop, 2, 3, look.hair);
        rect(ctx, sx - 1, headTop + 2, 1, 1, C.dark);
      }
    }
    // hat / beret
    if (look.hat) {
      rect(ctx, sx - 3, headTop - 2, 7, 2, look.hat);
      rect(ctx, sx - 2, headTop - 3, 5, 1, shade(look.hat));
    }
    if (opts.guide) {
      // sky beret + hair
      rect(ctx, sx - 3, headTop - 2, 7, 2, C.blue3);
      rect(ctx, sx - 2, headTop - 3, 5, 1, C.sky);
      rect(ctx, sx - 2, headTop, 1, 3, '#8fd0f4');
      rect(ctx, sx + 2, headTop, 1, 3, '#8fd0f4');
      if (dir === 'N') { rect(ctx, sx - 2, headTop, 5, 3, '#8fd0f4'); }
    }
    if (opts.player && dir !== 'N') {
      // player headband in the position accent colour
      rect(ctx, sx - 2, headTop - 1, 5, 1, opts.player.accent);
      rect(ctx, sx - 3, headTop - 1, 1, 1, opts.player.dark);
      rect(ctx, sx + 2, headTop - 2, 1, 2, opts.player.dark);
    }

    // held items
    if (opts.stick && dir !== 'L') {
      rect(ctx, sx + 5, footY - 13, 1, 6, C.white);
      rect(ctx, sx + 4, footY - 15, 3, 2, '#dff4ff');
      rect(ctx, sx + 5, footY - 14, 1, 1, C.blue2);
    }
    if (opts.pass) {
      rect(ctx, sx + 5, footY - 9, 3, 4, C.white);
      rect(ctx, sx + 6, footY - 8, 1, 2, C.cyan);
    }
    if (opts.bag && dir !== 'R') {
      rect(ctx, sx - 7, footY - 6, 3, 4, C.white);
      rect(ctx, sx - 7, footY - 6, 3, 1, C.sky);
      rect(ctx, sx - 6, footY - 4, 1, 1, C.blue2);
    } else if (opts.bag && dir === 'R') {
      rect(ctx, sx - 7, footY - 6, 3, 4, C.white);
      rect(ctx, sx - 7, footY - 6, 3, 1, C.sky);
      rect(ctx, sx - 6, footY - 4, 1, 1, C.blue2);
    }
    if (opts.guide) {
      // little flag with "i"
      rect(ctx, sx + 5, footY - 16, 1, 12, C.steel2);
      rect(ctx, sx + 5, footY - 17, 6, 5, C.blue);
      rect(ctx, sx + 7, footY - 16, 1, 1, C.white);
      rect(ctx, sx + 7, footY - 14, 1, 2, C.white);
    }
  }

  var guideLook = { skin: '#ffd9c2', hair: '#8fd0f4', coat: '#eef6ff', pants: '#1d3a6b', hat: null, scarf: null, bag: false, kind: 'guide' };

  function shade(hex) {
    // simple darken for 1px shading
    if (hex.charAt(0) !== '#' || hex.length !== 7) return '#c9d5e4';
    var r = Math.max(0, Math.round(parseInt(hex.substr(1, 2), 16) * 0.82));
    var g = Math.max(0, Math.round(parseInt(hex.substr(3, 2), 16) * 0.82));
    var b = Math.max(0, Math.round(parseInt(hex.substr(5, 2), 16) * 0.82));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ---------- player pixel dolls: 3x5 squad numbers, jersey styles, card preview ---------- */

  var SQUAD_NUM = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111']
  };

  function drawSquadNumber(ctx, str, sx, y, color) {
    var w = str.length * 4 - 1;
    var x0 = sx - Math.floor(w / 2);
    ctx.fillStyle = color;
    for (var i = 0; i < str.length; i++) {
      var g = SQUAD_NUM[str.charAt(i)];
      if (!g) continue;
      for (var r = 0; r < 5; r++) {
        for (var c = 0; c < 3; c++) {
          if (g[r].charAt(c) === '1') ctx.fillRect(R(x0 + i * 4 + c), R(y + r), 1, 1);
        }
      }
    }
  }

  var DOLL_POS = {
    '세터': { accent: '#58cfe8', dark: '#12257f' },
    '아웃사이드 히터': { accent: '#64c7b6', dark: '#12257f' },
    '아포짓': { accent: '#8fd0f4', dark: '#12257f' },
    '미들블로커': { accent: '#dff4ff', dark: '#12257f' },
    '리베로': { accent: '#64c7b6', dark: '#a82d66' }
  };
  var DOLL_MAINS = ['#1c44c8', '#2a55d8', '#1a3fb8', '#2f5fe0', '#1d3fc0', '#2448cc', '#2b52d6', '#1c44c8', '#2f5fe0'];

  function dollStyle(player) {
    var idx = 0;
    for (var i = 0; i < WON.PLAYERS.length; i++) if (WON.PLAYERS[i].name === player.name) idx = i;
    var pal = DOLL_POS[player.pos] || DOLL_POS['아웃사이드 히터'];
    var main = player.pos === '리베로' ? '#f0629c' : DOLL_MAINS[idx % DOLL_MAINS.length];
    return {
      no: player.no, name: player.name, main: main, accent: pal.accent, dark: pal.dark,
      band: pal.accent, skin: C.skin[idx % C.skin.length], hair: C.hair[(idx * 2 + 1) % C.hair.length],
      pants: '#1b2f5c'
    };
  }

  function dollLook(st) {
    return { skin: st.skin, hair: st.hair, coat: st.main, pants: st.pants, hat: null, scarf: null, bag: false, kind: 'player' };
  }

  function drawDollPedestal(ctx, sil) {
    var outer = sil ? '#d3e2f3' : '#b9d7f8';
    var mid = sil ? '#e3eef9' : '#dcecfd';
    var inner = sil ? '#eef5fc' : '#f3f9ff';
    var r1 = [[-3, 4], [-2, 6], [-1, 7], [0, 7], [1, 7], [2, 6], [3, 4]];
    var r2 = [[-2, 4], [-1, 5], [0, 5], [1, 5], [2, 4]];
    var r3 = [[-1, 3], [0, 4], [1, 3]];
    r1.forEach(function (r) { rect(ctx, -r[1], r[0], r[1] * 2, 1, outer); });
    r2.forEach(function (r) { rect(ctx, -r[1], r[0], r[1] * 2, 1, mid); });
    r3.forEach(function (r) { rect(ctx, -r[1], r[0], r[1] * 2, 1, inner); });
  }

  /* renders the same pixel sprite big on a card canvas (integer-scaled, crisp edges) */
  function renderDollCard(canvas, player, opts) {
    opts = opts || {};
    var c = canvas.getContext('2d');
    var Wc = canvas.width, Hc = canvas.height;
    c.clearRect(0, 0, Wc, Hc);
    c.imageSmoothingEnabled = false;
    var st = dollStyle(player);
    var sil = !!opts.silhouette;
    var scale = Math.max(3, Math.floor(Math.min(Wc / 17, Hc / 20)));
    var bob = opts.bob ? 1 : 0;
    var cx = Math.round(Wc / 2 / scale) * scale;
    var baseY = Math.min(Math.round(Hc * 0.8 / scale) * scale, Hc - 4 * scale);
    c.save();
    c.translate(cx, baseY);
    c.scale(scale, scale);
    drawDollPedestal(c, sil);
    var look = sil
      ? { skin: '#dbe7f5', hair: '#9ab5d6', coat: '#b4cde9', pants: '#8aa7cb', hat: null, scarf: null, bag: false }
      : dollLook(st);
    drawPerson(c, 0, -bob, look, opts.dir || 'S', 0, false, sil ? {} : { player: st });
    c.restore();
    if (!sil && opts.sparkle !== false) {
      // little gold pixel star floating beside the head
      var sx0 = cx + 8 * scale, sy0 = baseY - 17 * scale;
      c.fillStyle = '#f6c635';
      c.fillRect(sx0 - scale, sy0, scale * 3, scale);
      c.fillRect(sx0, sy0 - scale, scale, scale * 3);
      c.fillStyle = '#ffffff';
      c.fillRect(sx0, sy0, scale, scale);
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
      { x: 4.45, y: 4.82, dir: 'S', id: 904, look: staffLook(904) }
    ];
    function staffLook(id) {
      var l = makeLook(id, 'staff');
      l.coat = ['#2f6fd0', '#1d3d78', '#5f9fe0'][id % 3];
      l.hat = null; l.bag = false; l.scarf = null;
      return l;
    }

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
    function newFan(kind, zoneId) {
      var id = state.nextId++;
      var f = {
        id: id, kind: kind, zone: zoneId || null, x: NODES.door.x, y: NODES.door.y,
        dir: 'S', moving: false, path: [], done: null, timer: 0, state: 'walk', node: 'door',
        look: makeLook(id, kind), serving: false, pass: false, bag: false, stopLeft: 0, phase: Math.floor(rand01(id) * 4),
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
        if (Math.abs(dx) > Math.abs(dy)) ent.dir = dx > 0 ? 'S' : 'N';
        else ent.dir = dy > 0 ? 'L' : 'R';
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
      f.dir = q.face;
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
      f.bag = f.bag || rand01(f.id * 3.3) < 0.75;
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
      f.kind = 'wander'; f.state = 'wander';
      var from = f.node || nearestNode(f.x, f.y);
      var pts = nodePoints(routeNodes(from, spot.node));
      pts.push({ x: spot.x, y: spot.y });
      f.path = cleanPath(pts, f.x, f.y);
      f.node = spot.node;
      f.moving = f.path.length > 0;
      f.done = function () {
        f.timer = 1.4 + rand01(f.id * 2.2 + f.stopLeft) * 1.8;
        f.dir = ['S', 'N', 'R', 'L'][Math.floor(rand01(f.id + f.stopLeft * 5) * 4)];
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
        f.dir = 'L';
        state.flash = { x: s.x, y: s.y, t: 0.16 };
        f.done = function () {
          if (photoSpots[f.spot] === f) photoSpots[f.spot] = null;
          f.state = 'serve';
          leaveFan(f);
        };
      };
    }

    /* ----- WONPICK player dolls walking the store ----- */
    var playerEnts = [];
    var playerTags = {};
    var playersLayer = root.querySelector('.map-players');

    function newPlayerEnt(player, idx) {
      var st = dollStyle(player);
      return {
        id: 500 + idx, name: player.name, player: player, style: st, look: dollLook(st),
        x: NODES.door.x, y: NODES.door.y, dir: 'S', path: [], node: 'door', timer: 0.4 + idx * 0.16,
        moving: false, hops: idx, seed: idx + 1, phase: idx % 4, leaving: false, dead: false
      };
    }

    function pickPlayerSpot(p) {
      var idx = p.hops === 0
        ? (p.seed * 4 + 2) % WANDER_SPOTS.length
        : Math.floor(rand01(p.seed * 3.7 + p.hops * 5.3) * WANDER_SPOTS.length) % WANDER_SPOTS.length;
      var spot = WANDER_SPOTS[idx];
      p.hops += 1;
      var from = p.node || nearestNode(p.x, p.y);
      var pts = nodePoints(routeNodes(from, spot.node));
      pts.push({ x: spot.x, y: spot.y });
      p.path = cleanPath(pts, p.x, p.y);
      p.node = spot.node;
      p.moving = p.path.length > 0;
      if (!p.moving) p.timer = 1.4 + rand01(p.id + p.hops) * 1.6;
    }

    function placePlayersStatic() {
      playerEnts.forEach(function (p) {
        var spot = WANDER_SPOTS[(p.seed * 2 + p.hops) % WANDER_SPOTS.length];
        p.x = spot.x; p.y = spot.y; p.node = spot.node; p.dir = 'S';
        p.path = []; p.moving = false; p.timer = 0; p.leaving = false;
      });
    }

    function reconcilePlayers(sc) {
      var active = (window.WON && WON.collection) ? WON.collection.active() : [];
      playerEnts.forEach(function (p) {
        if (active.indexOf(p.name) < 0 && !p.leaving) {
          p.leaving = true;
          var from = p.node || nearestNode(p.x, p.y);
          var pts = nodePoints(routeNodes(from, 'door'));
          pts.push({ x: NODES.door.x, y: NODES.door.y + 0.4 });
          p.path = cleanPath(pts, p.x, p.y);
          p.node = 'door'; p.moving = p.path.length > 0; p.timer = 0;
        }
      });
      active.forEach(function (name, idx) {
        var player = WON.playerByName(name);
        if (!player) return;
        var found = null;
        for (var i = 0; i < playerEnts.length; i++) if (playerEnts[i].name === name) { found = playerEnts[i]; break; }
        if (found) {
          if (found.leaving) { found.leaving = false; found.timer = 0.3; }
          return;
        }
        var ent = newPlayerEnt(player, idx);
        if (reduced) {
          var spot = WANDER_SPOTS[(idx * 2 + 1) % WANDER_SPOTS.length];
          ent.x = spot.x; ent.y = spot.y; ent.node = spot.node; ent.dir = 'S';
          ent.timer = 0; ent.path = []; ent.moving = false;
        }
        playerEnts.push(ent);
      });
    }

    function updatePlayers(dt, sc) {
      reconcilePlayers(sc);
      if (!sc.open) return;
      for (var i = playerEnts.length - 1; i >= 0; i--) {
        var p = playerEnts[i];
        if (p.dead) { playerEnts.splice(i, 1); continue; }
        if (p.path.length) {
          moveAlong(p, dt, p.leaving ? 2.1 : 1.5, function (ent) {
            if (ent.leaving) { ent.dead = true; return; }
            ent.timer = 1.5 + rand01(ent.id * 2.9 + ent.hops) * 2.2;
            ent.dir = ['S', 'S', 'R', 'L', 'S', 'R'][Math.floor(rand01(ent.id + ent.hops * 3.3) * 6)];
          });
        } else if (!p.leaving && p.timer > 0) {
          p.timer -= dt;
          if (p.timer <= 0) { p.timer = 0; pickPlayerSpot(p); }
        }
      }
    }

    function syncPlayerTags() {
      if (!playersLayer) return;
      var sc = WON.currentScenario();
      var seen = {};
      playerEnts.forEach(function (p) {
        if (p.leaving) return;
        seen[p.name] = true;
        var el = playerTags[p.name];
        if (!el) {
          el = document.createElement('span');
          el.className = 'map-player-tag';
          el.innerHTML = '<b>' + p.player.no + '</b>' + p.player.name;
          playersLayer.appendChild(el);
          playerTags[p.name] = el;
        }
        if (!sc.open) { el.style.display = 'none'; return; }
        el.style.display = '';
        var pos = iso(p.x, p.y);
        el.style.left = Math.max(9, Math.min(91, pos.x / W * 100)).toFixed(2) + '%';
        el.style.top = Math.max(5, (pos.y - 21) / H * 100).toFixed(2) + '%';
      });
      Object.keys(playerTags).forEach(function (name) {
        if (!seen[name]) { playerTags[name].remove(); delete playerTags[name]; }
      });
      var cnt = root.querySelector('[data-map-players-count]');
      if (cnt) cnt.textContent = sc.open ? playerEnts.filter(function (p) { return !p.leaving; }).length : 0;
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
    function drawScene(sc, now) {
      ctx.imageSmoothingEnabled = false;
      paintBackdrop(ctx);
      paintFloor(ctx, sc);
      paintWalls(ctx);
      paintWallDecor(ctx, sc);

      if (state.hover && state.hover !== state.selected) {
        paintZoneOutline(ctx, state.hover, 'rgba(0,106,204,0.35)', now);
      }
      if (state.selected) {
        var pulse = reduced ? 0.75 : 0.55 + 0.35 * Math.abs(Math.sin(now / 520));
        paintZoneOutline(ctx, state.selected, 'rgba(0,106,204,' + pulse.toFixed(2) + ')', now);
      }
      if (state.guide.path.length) {
        paintDots(ctx, [{ x: state.guide.x, y: state.guide.y }].concat(state.guide.path), 'rgba(0,106,204,0.55)');
      }

      // depth-sorted dynamic list: props + staff + fans + guide
      var items = [];
      for (var p = 0; p < PROPS.length; p++) items.push(PROPS[p]);
      staffSeeds.forEach(function (s) {
        items.push({
          d: s.x + s.y - 1.2, draw: function (c) {
            var bob = reduced ? 0 : (Math.sin(now / 420 + s.id) > 0.86 ? 1 : 0);
            var pos = iso(s.x, s.y);
            drawPerson(c, R(pos.x), R(pos.y) - bob, s.look, s.dir, 0, false, { staff: true });
          }
        });
      });
      state.fans.forEach(function (f) {
        items.push({
          d: f.x + f.y, draw: function (c) {
            var pos = iso(f.x, f.y);
            var frame = (!reduced && f.moving) ? Math.floor(now / 140 + f.phase) % 2 : 0;
            drawPerson(c, R(pos.x), R(pos.y), f.look, f.dir, frame, f.moving, {
              bag: f.bag, pass: f.pass, stick: f.kind === 'browse' && f.zone === 'cheer'
            });
          }
        });
      });
      playerEnts.forEach(function (p) {
        if (p.dead) return;
        items.push({
          d: p.x + p.y + 0.02, draw: function (c) {
            if (!sc.open) return;
            var pos = iso(p.x, p.y);
            var px = R(pos.x), py = R(pos.y);
            var frame = (!reduced && p.moving) ? Math.floor(now / 140 + p.phase) % 2 : 0;
            // team-blue ring under the player doll
            c.fillStyle = 'rgba(47,124,246,0.20)';
            c.fillRect(px - 4, py - 1, 9, 3);
            c.fillStyle = 'rgba(47,124,246,0.45)';
            c.fillRect(px - 2, py + 1, 5, 1);
            drawPerson(c, px, py, p.look, p.dir, frame, p.moving, { player: p.style });
            // twinkling pixel star above the head
            var tw = reduced ? true : (Math.sin(now / 260 + p.id * 1.7) > -0.1);
            if (tw) {
              var sy = py - 19 - (reduced ? 0 : (Math.sin(now / 480 + p.id) > 0.4 ? 1 : 0));
              rect(c, px + 3, sy, 1, 3, C.yellow);
              rect(c, px + 2, sy + 1, 3, 1, C.yellow);
              rect(c, px + 3, sy + 1, 1, 1, C.white);
            }
          }
        });
      });
      // guide
      items.push({
        d: state.guide.x + state.guide.y, draw: function (c) {
          var pos = iso(state.guide.x, state.guide.y);
          var frame = (!reduced && state.guide.moving) ? Math.floor(now / 130) % 2 : 0;
          // selection ring
          c.fillStyle = 'rgba(0,106,204,0.18)';
          c.fillRect(R(pos.x) - 4, R(pos.y) - 1, 9, 3);
          drawPerson(c, R(pos.x), R(pos.y), guideLook, state.guide.dir, frame, state.guide.moving, { guide: true });
        }
      });
      items.sort(function (a, b) { return a.d - b.d; });
      for (var i = 0; i < items.length; i++) items[i].draw(ctx);

      // sparkles after service
      state.sparks.forEach(function (s) {
        var pos = iso(s.x, s.y);
        var k = s.t / 0.9;
        var y = R(pos.y - 18 - k * 10);
        var x = R(pos.x);
        ctx.globalAlpha = Math.max(0, 1 - k);
        if (s.kind === 'pass') {
          rect(ctx, x - 2, y - 2, 5, 5, C.white);
          rect(ctx, x - 1, y - 1, 3, 1, C.cyan);
          rect(ctx, x - 1, y, 1, 1, C.cyan);
          rect(ctx, x + 1, y + 1, 1, 1, C.cyan);
        } else {
          rect(ctx, x - 2, y, 5, 1, C.yellow);
          rect(ctx, x, y - 2, 1, 5, C.yellow);
          rect(ctx, x - 1, y - 1, 3, 3, C.white);
        }
        ctx.globalAlpha = 1;
      });

      // photo flash
      if (state.flash) {
        var fp = iso(state.flash.x, state.flash.y);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(R(fp.x) - 7, R(fp.y) - 17, 15, 15);
        rect(ctx, R(fp.x) - 1, R(fp.y) - 24, 3, 14, C.white);
        rect(ctx, R(fp.x) - 4, R(fp.y) - 10, 9, 3, C.white);
      }

      // lightstick glow & counter glow pulse
      if (sc.open) {
        var gl = 0.2 + 0.22 * Math.abs(Math.sin(now / 600));
        ctx.fillStyle = 'rgba(103,216,255,' + (gl * 0.8).toFixed(2) + ')';
        var ls = iso(12.5, 3.6);
        ctx.fillRect(R(ls.x) - 8, R(ls.y) - 19, 18, 3);
        ctx.fillRect(R(ls.x) - 4, R(ls.y) - 22, 12, 3);
        var pk = iso(14.15, 10.6);
        ctx.fillStyle = 'rgba(103,216,255,' + (gl * 0.55).toFixed(2) + ')';
        ctx.fillRect(R(pk.x) - 12, R(pk.y) - 12, 24, 2);
      }

      paintOverhead(ctx, sc, now);

      if (!sc.open) {
        ctx.fillStyle = 'rgba(12,35,64,0.42)';
        ctx.fillRect(0, 0, W, H);
      }
    }

    function frame(now) {
      if (!state.last) state.last = now;
      var dt = Math.min(0.05, (now - state.last) / 1000);
      state.last = now;
      var sc = WON.currentScenario();
      updateFans(dt, sc);
      updateGuide(dt);
      updatePlayers(dt, sc);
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
        ps.x = ppos.x; ps.y = ppos.y; ps.dir = 'L'; ps.path = []; ps.state = 'serve'; ps.zone = 'photo'; ps.spot = ph; ps.done = null;
      }
      // place guide at selected zone
      if (state.selected) {
        var g = GEO[state.selected].guide;
        state.guide.x = g.x; state.guide.y = g.y; state.guide.path = []; state.guide.moving = false;
        state.guide.node = GEO[state.selected].queue.node;
        state.guide.dir = 'S';
      }
      placePlayersStatic();
      drawScene(sc, 0);
      syncLive();
    }

    /* ----- UI ----- */
    function bubbleFor(zoneId) {
      var sc = WON.currentScenario();
      if (!sc.open) return '오늘은 비경기일이에요. 다음 홈경기 수요일 17시에 열려요.';
      if (!zoneId) return '입구에서 기다리고 있어요. 구역을 눌러 주세요.';
      if (zoneId === 'pickup') {
        if (sc.id === 'pre30') return '픽업 카운터도 붐비네요. 예약하면 19:30 이후는 바로 받아요.';
        if (sc.id === 'after') return '종료 후 픽업이 몰려요. 21:30 슬롯을 쓰면 줄이 없어요.';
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
      if (zoneId === 'photo') return '포토존이에요. 12.31 현대캐피탈전 프레임에서 사진 남기고 가세요.';
      return '구경하고 싶은 구역을 눌러 주세요.';
    }

    function syncBubble() {
      if (!bubble) return;
      var text = state.bubbleText || bubbleFor(state.selected);
      bubble.textContent = text;
      var pos = iso(state.guide.x, state.guide.y);
      var left = Math.max(16, Math.min(84, (pos.x / W) * 100));
      bubble.style.left = left + '%';
      bubble.style.top = ((pos.y - 22) / H * 100) + '%';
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
      syncPlayerTags();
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
          '<div class="pickup-mini"><div class="pickup-mini-top"><span class="pickup-mini-code">12.31 포토 프레임</span><span class="tag tag-blue">FREE</span></div>' +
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
      b.style.top = (iso(g.pin.x, g.pin.y).y / H * 100) + '%';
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

    window.addEventListener('won:collection', function () {
      var sc = WON.currentScenario();
      reconcilePlayers(sc);
      if (reduced) placePlayersStatic();
      drawScene(sc, state.t || 0);
      syncPlayerTags();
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
    reconcilePlayers(WON.currentScenario());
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

  window.WONZone = { mount: ZoneMap, renderPlayerCard: renderDollCard, playerStyle: dollStyle };
})();
