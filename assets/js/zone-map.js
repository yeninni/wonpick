/* WONPICK virtual goods zone: pixel floor plan, walking guide character, zone panel. */
(function () {
  'use strict';

  var W = 300, H = 200;
  var PAL = {
    floor: '#edf6ff', floorAlt: '#e7f1ff', grout: '#dceafb',
    wall: '#c9e1fa', wallEdge: '#a2c7ec', wallTop: '#e0efff',
    zone: ['#dbeeff', '#d8f3fa', '#e7eaff', '#dce9fb'],
    zoneEdge: ['#c7dcea', '#c4ded6', '#d0d4e8', '#c2d4e4'],
    white: '#ffffff', furniture: '#ffffff', furnitureEdge: '#b9c6d3',
    blue: '#006acc', navy: '#063671', sky: '#67d8ff', red: '#c0392b',
    steel: '#dbe4ec'
  };

  var CONGEST = ['#d6f1e4', '#d6ecff', '#ffe6c4', '#ffd7cf'];
  var CONGEST_EDGE = ['#a9d9c2', '#a9cdec', '#e2bc82', '#e2a295'];
  var QUEUE_COLORS = ['#0a4f95', '#1b6fb8', '#67c6ef', '#063671'];

  function drawQueue(ctx, z, count) {
    if (!count) return;
    var r = z.rect;
    var n = Math.min(5, count + 1);
    for (var k = 0; k < n; k++) {
      var qx = r.x + 8 + k * 8;
      var qy = r.y + r.h - 9;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(qx, qy, 5, 6);
      ctx.fillStyle = QUEUE_COLORS[k % QUEUE_COLORS.length];
      ctx.fillRect(qx, qy + 5, 5, 1);
      ctx.fillRect(qx + 1, qy + 1, 3, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(qx + 2, qy + 1, 1, 1);
    }
  }

  function rect(ctx, x, y, w, h, fill, stroke) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }

  function shirt(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 5, 6);
    ctx.fillRect(x - 1, y, 1, 3);
    ctx.fillRect(x + 5, y, 1, 3);
  }

  function drawFloor(ctx) {
    rect(ctx, 0, 0, W, H, PAL.floor);
    for (var y = 12; y < H; y += 10) {
      for (var x = 0; x < W; x += 10) {
        if (((x / 10) + (y / 10)) % 2 === 0) rect(ctx, x, y, 10, 10, PAL.floorAlt);
      }
    }
    ctx.strokeStyle = PAL.grout;
    ctx.lineWidth = 1;
    for (var yy = 12; yy <= H; yy += 10) {
      ctx.beginPath(); ctx.moveTo(0, yy + 0.5); ctx.lineTo(W, yy + 0.5); ctx.stroke();
    }
    for (var xx = 0; xx <= W; xx += 10) {
      ctx.beginPath(); ctx.moveTo(xx + 0.5, 12); ctx.lineTo(xx + 0.5, H); ctx.stroke();
    }
  }

  function drawWalls(ctx) {
    rect(ctx, 0, 0, W, 12, PAL.wall);
    rect(ctx, 0, 0, W, 2, PAL.wallTop);
    ctx.fillStyle = PAL.wallEdge;
    ctx.fillRect(0, 11, W, 1);
    rect(ctx, 0, 12, 4, H - 12, PAL.wall);
    rect(ctx, W - 4, 12, 4, H - 12, PAL.wall);
    ctx.fillStyle = PAL.wallEdge;
    ctx.fillRect(3, 12, 1, H - 12);
    ctx.fillRect(W - 4, 12, 1, H - 12);
    // Pixel club mark on the back wall
    ctx.fillStyle = PAL.navy;
    ctx.fillRect(138, 2, 6, 6);
    ctx.fillRect(146, 2, 6, 6);
    ctx.fillRect(138, 10, 6, 1);
    ctx.fillRect(146, 10, 6, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(140, 4, 2, 2);
    ctx.fillRect(148, 8, 2, 2);
    ctx.fillStyle = PAL.sky;
    ctx.fillRect(151, 4, 5, 3);
    ctx.fillRect(141, 8, 3, 2);
  }

  function drawZoneBase(ctx, z, i, level) {
    var r = z.rect;
    ctx.fillStyle = 'rgba(40, 96, 150, 0.10)';
    ctx.fillRect(r.x, r.y + 2, r.w, r.h);
    if (level === null || level === undefined || level < 0) {
      rect(ctx, r.x, r.y, r.w, r.h, PAL.zone[i], PAL.zoneEdge[i]);
    } else {
      rect(ctx, r.x, r.y, r.w, r.h, CONGEST[level], CONGEST_EDGE[level]);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.strokeRect(r.x + 2.5, r.y + 2.5, r.w - 5, r.h - 5);
  }

  function drawUniformZone(ctx, z) {
    var x = z.rect.x, y = z.rect.y;
    // two clothing racks with hanging jerseys
    for (var k = 0; k < 2; k++) {
      var rx = x + 8 + k * 54;
      rect(ctx, rx, y + 6, 46, 8, PAL.furniture, PAL.furnitureEdge);
      ctx.fillStyle = PAL.steel;
      ctx.fillRect(rx + 2, y + 14, 42, 1);
      for (var s = 0; s < 6; s++) {
        shirt(ctx, rx + 4 + s * 7, y + 15, s % 3 === 0 ? PAL.blue : s % 3 === 1 ? PAL.white : PAL.sky);
      }
    }
    // fitting rooms
    rect(ctx, x + 8, y + 28, 28, 18, '#f3f7fb', PAL.furnitureEdge);
    ctx.fillStyle = PAL.steel;
    ctx.fillRect(x + 22, y + 28, 1, 18);
    ctx.fillStyle = PAL.sky;
    ctx.fillRect(x + 9, y + 29, 12, 2);
    ctx.fillRect(x + 23, y + 29, 12, 2);
    // mirror
    rect(ctx, x + 40, y + 28, 6, 16, '#dceef8', PAL.furnitureEdge);
    // marking table
    rect(ctx, x + 78, y + 28, 32, 16, PAL.furniture, PAL.furnitureEdge);
    ctx.fillStyle = PAL.blue;
    ctx.fillRect(x + 82, y + 32, 8, 5);
    ctx.fillStyle = PAL.navy;
    ctx.fillRect(x + 94, y + 32, 12, 2);
    ctx.fillRect(x + 94, y + 36, 9, 2);
    ctx.fillStyle = PAL.sky;
    ctx.fillRect(x + 94, y + 40, 12, 2);
  }

  function drawCheerZone(ctx, z) {
    var x = z.rect.x, y = z.rect.y;
    // shelf A: folded towels
    rect(ctx, x + 8, y + 6, 46, 13, PAL.furniture, PAL.furnitureEdge);
    for (var i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? PAL.blue : PAL.sky;
      ctx.fillRect(x + 11 + i * 8, y + 9, 6, 3);
      ctx.fillStyle = PAL.navy;
      ctx.fillRect(x + 11 + i * 8, y + 13, 6, 3);
    }
    // shelf B: mufflers and hand towels
    rect(ctx, x + 8, y + 24, 46, 13, PAL.furniture, PAL.furnitureEdge);
    for (var j = 0; j < 4; j++) {
      ctx.fillStyle = j % 2 ? '#dceefb' : '#ffffff';
      ctx.fillRect(x + 11 + j * 11, y + 27, 9, 7);
      ctx.fillStyle = PAL.blue;
      ctx.fillRect(x + 11 + j * 11, y + 30, 9, 1);
    }
    // tall shelf: cheer sticks standing
    rect(ctx, x + 62, y + 6, 46, 31, PAL.furniture, PAL.furnitureEdge);
    for (var c = 0; c < 8; c++) {
      var bx = x + 66 + (c % 4) * 10, by = y + 9 + Math.floor(c / 4) * 14;
      ctx.fillStyle = '#bfe4f6';
      ctx.fillRect(bx, by, 4, 10);
      ctx.fillStyle = PAL.navy;
      ctx.fillRect(bx, by + 8, 4, 2);
    }
  }

  function drawCollabZone(ctx, z) {
    var x = z.rect.x, y = z.rect.y;
    // keyring and goods table
    rect(ctx, x + 8, y + 8, 44, 18, PAL.furniture, PAL.furnitureEdge);
    for (var i = 0; i < 8; i++) {
      var px = x + 11 + (i % 4) * 10, py = y + 11 + Math.floor(i / 4) * 8;
      ctx.fillStyle = i % 3 === 0 ? PAL.blue : i % 3 === 1 ? '#dceefb' : PAL.sky;
      ctx.fillRect(px, py, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 1, py + 1, 2, 2);
    }
    // folded hand-drawing goods stack
    rect(ctx, x + 8, y + 30, 22, 10, '#e8eef4', PAL.furnitureEdge);
    ctx.fillStyle = PAL.navy;
    ctx.fillRect(x + 11, y + 32, 16, 2);
    ctx.fillStyle = PAL.blue;
    ctx.fillRect(x + 11, y + 35, 16, 2);
    ctx.fillStyle = PAL.sky;
    ctx.fillRect(x + 11, y + 38, 16, 1);
    // jacket rack with three varsity jackets
    rect(ctx, x + 58, y + 4, 50, 30, PAL.furniture, PAL.furnitureEdge);
    ctx.fillStyle = PAL.steel;
    ctx.fillRect(x + 60, y + 7, 46, 1);
    for (var j = 0; j < 3; j++) {
      var jx = x + 62 + j * 15;
      ctx.fillStyle = PAL.furnitureEdge;
      ctx.fillRect(jx + 6, y + 7, 1, 2);
      ctx.fillRect(jx + 5, y + 8, 3, 1);
      ctx.fillStyle = j === 0 ? '#f3f0e8' : j === 1 ? '#dfe9f1' : '#f3f0e8';
      ctx.fillRect(jx + 2, y + 9, 10, 16);
      ctx.fillRect(jx, y + 9, 2, 9);
      ctx.fillRect(jx + 12, y + 9, 2, 9);
      ctx.fillStyle = PAL.navy;
      ctx.fillRect(jx + 5, y + 9, 4, 3);
      ctx.fillRect(jx + 5, y + 13, 4, 10);
      ctx.fillStyle = j === 1 ? PAL.sky : '#d9d4c7';
      ctx.fillRect(jx + 4, y + 22, 6, 1);
    }
  }

  function drawPickupZone(ctx, z) {
    var x = z.rect.x, y = z.rect.y;
    rect(ctx, x + 4, y + 6, 74, 16, PAL.furniture, PAL.furnitureEdge);
    ctx.fillStyle = PAL.blue;
    ctx.fillRect(x + 4, y + 6, 74, 3);
    for (var i = 0; i < 3; i++) {
      ctx.fillStyle = '#e9f2f8';
      ctx.fillRect(x + 10 + i * 22, y + 12, 8, 5);
      ctx.fillStyle = PAL.navy;
      ctx.fillRect(x + 11 + i * 22, y + 13, 6, 3);
    }
    // queue posts
    for (var p = 0; p < 4; p++) {
      ctx.fillStyle = PAL.navy;
      ctx.fillRect(x + 8 + p * 20, y + 26, 2, 6);
      ctx.fillStyle = PAL.steel;
      ctx.fillRect(x + 10 + p * 20, y + 19, 18, 1);
    }
  }

  function drawEntrance(ctx) {
    rect(ctx, 134, 188, 32, 10, '#dceaf5');
    ctx.fillStyle = PAL.blue;
    ctx.fillRect(148, 190, 4, 2);
    ctx.fillRect(146, 192, 8, 2);
    ctx.fillRect(144, 194, 12, 2);
    ctx.fillStyle = PAL.wallEdge;
    ctx.fillRect(134, 187, 32, 1);
  }

  function ZoneMap(root) {
    var canvas = root.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    // draw in 300x200 units on a 2x backing store so the pixel art stays sharp
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    var guide = root.querySelector('.map-guide');
    var chips = root.querySelector('.map-zones');
    var tabsEl = root.querySelector('.zone-tabs');
    var statusEl = root.querySelector('.map-status');
    var bubble = root.querySelector('.map-bubble');
    var panelEl = root.querySelector('.zone-panel');
    var zoneButtons = [];
    var tabButtons = [];

    var state = {
      x: 150, y: 194, facing: 'front', phase: 0, walking: false,
      path: [], targetZone: null, raf: 0, last: 0, bubbleText: '', tour: false
    };

    function currentZone() {
      for (var i = 0; i < WON.ZONES.length; i++) if (WON.ZONES[i].id === state.targetZone) return WON.ZONES[i];
      return null;
    }

    function bubbleFor(zone) {
      var sc = WON.currentScenario();
      if (!sc.open) return '오늘은 비경기일이에요. 다음 홈경기 수요일 17시에 열려요.';
      if (!zone) return '입구에서 기다리고 있어요. 구역을 눌러 주세요.';
      if (zone.id === 'pickup') {
        if (sc.id === 'pre30') return '픽업 데스크도 붐비네요. 예약하면 19:30 이후는 바로 받아요.';
        if (sc.id === 'after') return '종료 후 픽업이 몰려요. 21:30 슬롯을 쓰면 줄이 없어요.';
        return '픽업 데스크예요. 예약 주문은 QR로 40초면 받아요.';
      }
      if (zone.id === 'uniform') {
        if (sc.id === 'pre30') return '유니폼 존 대기 16분. 인기 사이즈는 1벌씩 남았어요.';
        if (sc.id === 'break') return '휴식 시간에는 마킹 접수가 밀려요. 온라인으로 미리 담아 두세요.';
        if (sc.id === 'after') return '종료 후에는 마킹 없이 바로 수령할 수 있어요.';
        return '유니폼 존이에요. 마킹은 15분이면 끝나요.';
      }
      if (zone.id === 'cheer') {
        if (sc.id === 'pre30') return '응원봉 재고 6개. 먼저 챙기는 편이 좋아요.';
        if (sc.id === 'break') return '휴식 시간에 응원용품이 잘 팔려요.';
        return '응원용품 존이에요. 선수 타월은 현장 수량만 있어요.';
      }
      if (zone.id === 'collab') {
        if (sc.id === 'pre30') return '손그림 후드집업은 오늘 품절이에요. 무신사 윈터 콜렉션은 1벌씩 남았어요.';
        if (sc.id === 'break') return '휴식 시간 콜라보 존 대기 12분이에요.';
        if (sc.id === 'after') return '직관가방과 윈터 콜렉션은 오늘 마감됐어요. 다음 경기로 예약할 수 있어요.';
        return '콜라보 존이에요. 무신사 윈터 콜렉션과 손그림 굿즈가 있어요.';
      }
      return '구경하고 싶은 구역을 눌러 주세요.';
    }

    function syncBubble() {
      if (!bubble) return;
      var text = state.bubbleText || bubbleFor(currentZone());
      bubble.textContent = text;
      var left = Math.max(14, Math.min(86, (state.x / W) * 100));
      var top = ((state.y - 49) / H) * 100;
      bubble.style.left = left + '%';
      bubble.style.top = top + '%';
      bubble.classList.toggle('is-hidden', !text);
    }

    function setStatus() {
      if (!statusEl) return;
      var sc = WON.currentScenario();
      var zone = currentZone();
      if (zone) {
        var zs = WON.zoneState(zone.id, sc);
        statusEl.innerHTML = '<span class="status-dot"></span>' + zone.no + ' ' + zone.name + ', ' +
          (sc.open ? '대기 ' + zs.wait + '분(' + WON.LEVELS[zs.level].label + ')' : '운영 전') + ', ' + sc.clock + ' 기준';
      } else {
        statusEl.innerHTML = '<span class="status-dot"></span>' + sc.summary;
      }
    }

    function draw() {
      var sc = WON.currentScenario();
      drawFloor(ctx);
      drawWalls(ctx);
      WON.ZONES.forEach(function (z, i) {
        var zs = WON.zoneState(z.id, sc);
        drawZoneBase(ctx, z, i, zs.level);
      });
      WON.ZONES.forEach(function (z) {
        var zs = WON.zoneState(z.id, sc);
        if (zs.level >= 0) drawQueue(ctx, z, zs.queue);
      });
      drawUniformZone(ctx, WON.ZONES[0]);
      drawCheerZone(ctx, WON.ZONES[1]);
      drawCollabZone(ctx, WON.ZONES[2]);
      drawPickupZone(ctx, WON.ZONES[3]);
      drawEntrance(ctx);

      if (state.walking && state.path.length) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0,103,172,0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(state.x, state.y - 1);
        state.path.forEach(function (p) { ctx.lineTo(p.x, p.y - 1); });
        ctx.stroke();
        ctx.restore();
        var end = state.path[state.path.length - 1];
        ctx.fillStyle = PAL.blue;
        ctx.fillRect(Math.round(end.x) - 3, Math.round(end.y) - 44, 6, 3);
        ctx.fillRect(Math.round(end.x) - 4, Math.round(end.y) - 41, 8, 4);
      }

      var x = Math.round(state.x);
      var y = Math.round(state.y);
      var bob = state.walking && state.phase % 2 ? -1 : 0;
      rect(ctx, x - 8, y, 16, 2, '#123a5e35');
      guide.dataset.facing = state.walking ? state.facing : 'front';
      guide.style.left = (x / W * 100) + '%';
      guide.style.top = ((y + bob) / H * 100) + '%';
    }

    // Aisle network. Every stand point connects to exactly one node.
    var NODES = {
      n1: { x: 150, y: 104 },
      n2: { x: 78, y: 104 },
      n3: { x: 222, y: 104 },
      n4: { x: 150, y: 176 },
      n5: { x: 237, y: 176 }
    };
    var ADJ = {
      n1: ['n2', 'n3', 'n4'],
      n2: ['n1'],
      n3: ['n1'],
      n4: ['n1', 'n5'],
      n5: ['n4']
    };
    var ZONE_NODE = { uniform: 'n2', cheer: 'n3', collab: 'n2', pickup: 'n5', entrance: 'n4' };

    function dist(a, b) {
      return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }

    function nearestNode(x, y) {
      var best = 'n1', bestD = Infinity;
      Object.keys(NODES).forEach(function (id) {
        var d = dist({ x: x, y: y }, NODES[id]);
        if (d < bestD) { bestD = d; best = id; }
      });
      return best;
    }

    function routeNodes(from, to) {
      if (from === to) return [from];
      var queue = [[from]];
      var seen = {};
      seen[from] = true;
      while (queue.length) {
        var path = queue.shift();
        var last = path[path.length - 1];
        var nexts = ADJ[last] || [];
        for (var i = 0; i < nexts.length; i++) {
          var n = nexts[i];
          if (seen[n]) continue;
          var np = path.concat(n);
          if (n === to) return np;
          seen[n] = true;
          queue.push(np);
        }
      }
      return [from, to];
    }

    function stepTo(zone, onArrive) {
      var target = { x: zone.stand.x, y: zone.stand.y };
      var endNode = ZONE_NODE[zone.id] || nearestNode(target.x, target.y);
      var startNode = nearestNode(state.x, state.y);
      var chain = routeNodes(startNode, endNode);
      var points = chain.map(function (id) { return { x: NODES[id].x, y: NODES[id].y }; });
      points.push(target);

      points = points.filter(function (p) {
        return Math.abs(p.x - state.x) > 1.2 || Math.abs(p.y - state.y) > 1.2;
      });
      if (!points.length) points.push(target);

      state.path = points;
      state.walking = true;
      state.phase = 0;
      state.last = 0;
      state.startAt = 0;
      state.onArrive = onArrive;
      if (!state.raf) state.raf = requestAnimationFrame(tick);
    }

    function tick(now) {
      if (!state.last) state.last = now;
      var dt = Math.min(0.05, (now - state.last) / 1000);
      state.last = now;
      var speed = 64;
      var remaining = speed * dt;
      var arrived = false;

      while (remaining > 0 && state.path.length) {
        var p = state.path[0];
        var dx = p.x - state.x, dy = p.y - state.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.6) { state.path.shift(); continue; }
        if (Math.abs(dx) > Math.abs(dy)) {
          state.facing = dx > 0 ? 'right' : 'left';
        } else {
          state.facing = dy > 0 ? 'front' : 'back';
        }
        if (dist <= remaining) {
          state.x = p.x; state.y = p.y;
          remaining -= dist;
          state.path.shift();
        } else {
          state.x += (dx / dist) * remaining;
          state.y += (dy / dist) * remaining;
          remaining = 0;
        }
      }
      state.phase = Math.floor((now - (state.startAt || now)) / 110) % 4;
      if (!state.startAt) state.startAt = now;
      if (!state.path.length) arrived = true;

      draw();
      syncBubble();

      if (arrived) {
        state.walking = false;
        state.startAt = 0;
        state.phase = 0;
        draw();
        syncBubble();
        var cb = state.onArrive;
        state.onArrive = null;
        if (cb) cb();
        state.raf = 0;
        return;
      }
      state.raf = requestAnimationFrame(tick);
    }

    function renderPanel(zone) {
      if (!panelEl || !zone) return;
      var sc = WON.currentScenario();
      var zs = WON.zoneState(zone.id, sc);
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
      html += '<div><dt>혼잡도</dt><dd class="cong-text" data-level="' + zs.level + '">' + levelLabel + '</dd></div>';
      Object.keys(zone.meta).slice(0, 1).forEach(function (k) {
        html += '<div><dt>' + labelFor(k) + '</dt><dd>' + zone.meta[k] + '</dd></div>';
      });
      html += '</dl>';

      html += '<div class="cong-meter" aria-hidden="true"><span data-level="' + zs.level + '" style="width:' + pct + '%"></span></div>';

      if (rec) {
        html += '<div class="zone-rec">';
        html += '<span class="zone-rec-label">' + (rec.next ? '다음 홈경기 추천 슬롯' : '지금 추천 픽업 슬롯') + '</span>';
        html += '<strong>' + rec.t + '</strong>';
        html += '<span class="zone-rec-left">잔여 ' + rec.left + '</span>';
        html += '<a class="text-link" href="pickup.html">예약 <span class="arrow">→</span></a>';
        html += '</div>';
      }

      if (zone.id === 'pickup') {
        html += '<div class="pickup-mini">';
        html += '<div class="pickup-mini-top"><span class="pickup-mini-code">예약 조회</span><span class="tag tag-blue">QR</span></div>';
        html += '<p>굿즈 목록에서 상품을 담고 수령 시간을 고르면 이 데스크에서 바로 받아요. 평균 40초면 끝나고, 마킹 상품은 접수 15분 뒤에 도착해요.</p>';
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

    function selectZone(id, opts) {
      opts = opts || {};
      var zone = null;
      WON.ZONES.forEach(function (z) { if (z.id === id) zone = z; });
      if (!zone) return;
      state.targetZone = id;
      zoneButtons.concat(tabButtons).forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-zone') === id ? 'true' : 'false');
      });
      renderPanel(zone);
      state.bubbleText = '';
      setStatus();
      stepTo(zone, function () {
        state.bubbleText = bubbleFor(zone);
        syncBubble();
        if (opts.onArrive) opts.onArrive();
      });
    }

    function reset() {
      state.tour = false;
      state.targetZone = null;
      zoneButtons.concat(tabButtons).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      var entrance = { id: 'entrance', stand: { x: 150, y: 194 } };
      state.bubbleText = '';
      setStatus();
      stepTo(entrance, function () {
        state.bubbleText = bubbleFor(null);
        syncBubble();
      });
    }

    function tour() {
      state.tour = true;
      var order = ['uniform', 'cheer', 'collab', 'pickup'];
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
            setTimeout(function () { next(); }, state.targetZone === 'pickup' ? 2200 : 1300);
          }
        });
      }
      next();
    }

    // build zone buttons and chips
    chips.innerHTML = '';
    WON.ZONES.forEach(function (z) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'map-zone';
      b.setAttribute('data-zone', z.id);
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', z.no + ' ' + z.name + '으로 캐릭터 이동');
      b.innerHTML = '<span class="mz-label"><b>' + z.no + '</b>' + z.short + '<i class="mz-wait"></i></span>';
      b.style.left = (z.rect.x / W) * 100 + '%';
      b.style.top = (z.rect.y / H) * 100 + '%';
      b.style.width = (z.rect.w / W) * 100 + '%';
      b.style.height = (z.rect.h / H) * 100 + '%';
      b.addEventListener('click', function () {
        state.tour = false;
        selectZone(z.id);
      });
      chips.appendChild(b);
      zoneButtons.push(b);

      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'zone-tab';
      t.setAttribute('data-zone', z.id);
      t.setAttribute('aria-pressed', 'false');
      t.innerHTML = '<span class="zt-top"><i class="zone-dot" aria-hidden="true"></i>' + z.no + '</span>' +
        '<span class="zt-name">' + z.short + '</span>' +
        '<span class="zt-wait"></span>';
      t.addEventListener('click', function () {
        state.tour = false;
        selectZone(z.id);
      });
      tabsEl.appendChild(t);
      tabButtons.push(t);
    });

    function syncChips() {
      var sc = WON.currentScenario();
      WON.ZONES.forEach(function (z, i) {
        var zs = WON.zoneState(z.id, sc);
        var alert = z.items.some(function (id) {
          var p = WON.productById(id);
          return p && WON.stockFor(p, sc.id).state === 'out';
        });
        [zoneButtons[i], tabButtons[i]].forEach(function (b) {
          if (!b) return;
          var dot = b.querySelector('.zone-dot');
          if (dot) {
            dot.classList.toggle('is-alert', alert);
            dot.classList.toggle('is-off', !sc.open);
          }
          b.setAttribute('data-level', sc.open ? zs.level : -1);
        });
        var wz = zoneButtons[i] && zoneButtons[i].querySelector('.mz-wait');
        if (wz) wz.textContent = sc.open ? zs.wait + '분' : '휴무';
        var t = tabButtons[i];
        if (t) {
          var wait = t.querySelector('.zt-wait');
          if (wait) wait.textContent = sc.open ? '대기 ' + zs.wait + '분' : '운영 전';
        }
      });
    }

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-tour]')) { tour(); }
      if (e.target.closest('[data-reset]')) { reset(); }
    });

    window.addEventListener('won:scenario', function () {
      state.bubbleText = '';
      syncChips();
      var zone = currentZone();
      if (zone) renderPanel(zone);
      setStatus();
      draw();
      syncBubble();
    });

    syncChips();
    setStatus();
    draw();
    state.bubbleText = bubbleFor(null);
    syncBubble();
    renderPanel(WON.ZONES[0]);
    state.targetZone = 'uniform';
    zoneButtons[0].setAttribute('aria-pressed', 'true');
    tabButtons[0].setAttribute('aria-pressed', 'true');

    return { select: selectZone, reset: reset, tour: tour };
  }

  window.WONZone = { mount: ZoneMap };
})();
