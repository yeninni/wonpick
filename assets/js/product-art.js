/* WONPICK product illustrations. Flat vector goods, drawn inline so nothing can break. */
(function () {
  'use strict';

  var uid = 0;
  var NS = 'http://www.w3.org/2000/svg';

  var PALETTE = {
    home: {
      body: '#ffffff', yoke: '#0067ac', sleeve: '#0067ac', cuff: '#6fd0bb',
      trim: '#003b73', dot: '#0067ac', number: '#003b73', line: '#cfd9e2', accent: '#6fd0bb'
    },
    away: {
      body: '#c9f2e6', yoke: '#ffffff', sleeve: '#d9483f', cuff: '#ffffff',
      trim: '#003b73', dot: '#0e7d6b', number: '#003b73', line: '#a9dccd', accent: '#ffffff'
    },
    third: {
      body: '#152a45', yoke: '#0067ac', sleeve: '#152a45', cuff: '#9fd3e8',
      trim: '#9fd3e8', dot: '#2f5f86', number: '#eaf4fb', line: '#0b1b2e', accent: '#9fd3e8'
    },
    xmas: {
      body: '#14483c', yoke: '#f2e7d4', sleeve: '#14483c', cuff: '#b7382f',
      trim: '#b7382f', dot: '#f2e7d4', number: '#f2e7d4', line: '#0d3229', accent: '#b7382f'
    }
  };

  function svg(inner, label) {
    return '<svg viewBox="0 0 240 240" role="img" aria-label="' + label + '" xmlns="' + NS + '" class="art-svg">' + inner + '</svg>';
  }

  function shadow(cx, cy, rx) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="7" fill="#e7ebef"/>';
  }

  function emblem(x, y, r, ring) {
    var s = '<g transform="translate(' + x + ' ' + y + ')">';
    s += '<circle r="' + r + '" fill="' + (ring || '#003b73') + '"/>';
    s += '<circle r="' + (r - 3) + '" fill="#ffffff"/>';
    s += '<path d="M' + (-r + 5) + ' ' + (-r * 0.25) + ' Q0 ' + (r * 0.45) + ' ' + (r - 5) + ' ' + (-r * 0.25) + '" fill="none" stroke="#0067ac" stroke-width="2.4"/>';
    s += '<path d="M' + (-r * 0.62) + ' ' + (r * 0.34) + ' Q0 ' + (-r * 0.5) + ' ' + (r * 0.62) + ' ' + (r * 0.34) + '" fill="none" stroke="#0067ac" stroke-width="2.4"/>';
    s += '<path d="M0 ' + (-r + 4) + ' L' + (r * 0.34) + ' ' + (r - 4) + ' M0 ' + (-r + 4) + ' L' + (-r * 0.34) + ' ' + (r - 4) + '" stroke="#0067ac" stroke-width="2.2" fill="none"/>';
    s += '<text x="0" y="' + (r * 0.18) + '" text-anchor="middle" font-size="' + (r * 0.52) + '" font-weight="800" fill="#003b73" font-family="NanumSquareNeo, sans-serif">W</text>';
    s += '</g>';
    return s;
  }

  function clubMark(x, y, size, dark, light) {
    var gap = Math.max(1, Math.round(size * 0.12));
    var unit = (size - gap) / 2;
    var out = '<g>';
    out += '<rect x="' + x + '" y="' + y + '" width="' + unit + '" height="' + unit + '" fill="' + (dark || '#003b73') + '"/>';
    out += '<rect x="' + (x + unit + gap) + '" y="' + y + '" width="' + unit + '" height="' + unit + '" fill="' + (light || '#6fd0bb') + '"/>';
    out += '<rect x="' + x + '" y="' + (y + unit + gap) + '" width="' + unit + '" height="' + unit + '" fill="' + (light || '#6fd0bb') + '"/>';
    out += '<rect x="' + (x + unit + gap) + '" y="' + (y + unit + gap) + '" width="' + unit + '" height="' + unit + '" fill="' + (dark || '#003b73') + '"/>';
    out += '</g>';
    return out;
  }

  function jersey(colorway, number, label) {
    var c = PALETTE[colorway] || PALETTE.home;
    var id = 'j' + (++uid);
    var body = 'M84 56 L106 56 Q120 73 134 56 L156 56 C162 56 166 60 166 66 L166 202 Q166 210 158 210 L82 210 Q74 210 74 202 L74 66 C74 60 78 56 84 56 Z';
    var s = shadow(120, 218, 64);
    s += '<path d="M80 62 L46 80 L62 118 L80 108 Z" fill="' + c.sleeve + '" stroke="' + c.line + '" stroke-width="2"/>';
    s += '<path d="M160 62 L194 80 L178 118 L160 108 Z" fill="' + c.sleeve + '" stroke="' + c.line + '" stroke-width="2"/>';
    s += '<path d="M46 80 L62 118 L72 113 L57 76 Z" fill="' + c.cuff + '"/>';
    s += '<path d="M194 80 L178 118 L168 113 L183 76 Z" fill="' + c.cuff + '"/>';
    s += '<clipPath id="' + id + '"><path d="' + body + '"/></clipPath>';
    s += '<path d="' + body + '" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2"/>';
    s += '<g clip-path="url(#' + id + ')">';
    s += '<path d="M64 56 L176 56 L176 92 Q120 108 64 92 Z" fill="' + c.yoke + '"/>';
    s += '<rect x="74" y="120" width="6" height="92" fill="' + c.accent + '"/>';
    s += '<rect x="160" y="120" width="6" height="92" fill="' + c.accent + '"/>';
    var dots = '';
    for (var row = 0; row < 10; row++) {
      for (var col = 0; col < 7; col++) {
        var x = 86 + col * 11 + (row % 2 ? 5 : 0);
        var y = 100 + row * 11;
        if (x > 158) continue;
        dots += '<circle cx="' + x + '" cy="' + y + '" r="1.1" fill="' + c.dot + '" opacity="0.26"/>';
      }
    }
    s += dots;
    s += '<rect x="74" y="200" width="92" height="10" fill="' + c.trim + '"/>';
    s += '</g>';
    s += '<path d="M106 56 Q120 73 134 56" fill="none" stroke="' + c.trim + '" stroke-width="5" stroke-linecap="round"/>';
    s += '<path d="M106 56 Q120 73 134 56" fill="none" stroke="' + c.body + '" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>';
    s += '<text x="121" y="164" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="52" font-weight="800" fill="' + c.number + '" letter-spacing="-2">' + number + '</text>';
    s += '<text x="121" y="187" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="9.5" font-weight="700" fill="' + c.number + '" opacity="0.8" letter-spacing="0.8">WOORI WON</text>';
    s += clubMark(88, 100, 14, c.trim === '#003b73' ? c.number : c.trim, c.accent);
    return svg(s, label || '우리카드 우리WON 유니폼');
  }

  function towel(kind, number, name, label) {
    var player = kind === 'player';
    var s = shadow(120, 208, 60);
    s += '<rect x="50" y="56" width="140" height="128" rx="4" fill="#ffffff" stroke="#d7dde4" stroke-width="2"/>';
    s += '<rect x="50" y="56" width="140" height="12" fill="#003b73"/>';
    s += '<rect x="50" y="68" width="140" height="4" fill="#6fd0bb"/>';
    s += '<rect x="50" y="168" width="140" height="8" fill="#0067ac"/>';
    if (player) {
      s += '<text x="120" y="130" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="46" font-weight="800" fill="#003b73">' + (number || '2') + '</text>';
      s += '<text x="120" y="152" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="15" font-weight="800" fill="#0067ac">' + (name || '한태준') + '</text>';
      s += '<text x="120" y="86" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="8" font-weight="700" fill="#5d6a78" letter-spacing="1.2">PLAYER TOWEL</text>';
    } else {
      s += emblem(120, 116, 34, '#003b73');
      s += '<text x="120" y="164" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="8" font-weight="700" fill="#5d6a78" letter-spacing="1.6">SEOUL JANGCHUNG</text>';
    }
    for (var i = 0; i < 12; i++) {
      s += '<rect x="' + (56 + i * 11) + '" y="184" width="5" height="10" fill="#eef2f5" stroke="#d7dde4" stroke-width="1"/>';
    }
    return svg(s, label || '응원타월');
  }

  function handTowel() {
    var s = shadow(120, 200, 50);
    s += '<rect x="66" y="76" width="108" height="106" rx="3" fill="#ffffff" stroke="#d7dde4" stroke-width="2"/>';
    s += '<rect x="66" y="76" width="108" height="8" fill="#0067ac"/>';
    s += emblem(120, 124, 24, '#003b73');
    s += '<text x="120" y="166" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="8" font-weight="700" fill="#7b8591" letter-spacing="1.4">HAND TOWEL</text>';
    return svg(s, '엠블럼 핸드타월');
  }

  function muffler() {
    var s = shadow(120, 210, 58);
    s += '<rect x="42" y="84" width="156" height="62" rx="10" fill="#f4f7fa" stroke="#cfd8e1" stroke-width="2"/>';
    s += '<rect x="42" y="102" width="156" height="8" fill="#003b73"/>';
    s += '<rect x="42" y="116" width="156" height="12" fill="#0067ac"/>';
    s += '<rect x="42" y="132" width="156" height="5" fill="#6fd0bb"/>';
    s += '<rect x="96" y="132" width="48" height="76" rx="4" fill="#eef3f8" stroke="#cfd8e1" stroke-width="2"/>';
    s += '<rect x="96" y="132" width="48" height="9" fill="#0067ac"/>';
    var st = '';
    for (var y = 92; y < 140; y += 8) {
      for (var x = 50; x < 190; x += 10) {
        st += '<path d="M' + x + ' ' + y + ' l2.5 3 l2.5 -3" fill="none" stroke="#b7c3cf" stroke-width="1" opacity="0.55"/>';
      }
    }
    s += st;
    s += '<text x="120" y="168" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="11" font-weight="800" fill="#003b73" letter-spacing="0.4">WOORI WON</text>';
    for (var i = 0; i < 5; i++) {
      s += '<rect x="' + (99 + i * 9) + '" y="208" width="5" height="14" fill="#dfe6ee"/>';
    }
    return svg(s, '니트머플러');
  }

  function stick() {
    var s = '<circle cx="120" cy="124" r="76" fill="#e9f4fb" opacity="0.7"/>';
    s += shadow(120, 214, 46);
    s += '<g transform="rotate(-18 120 128)">';
    s += '<rect x="105" y="42" width="30" height="122" rx="15" fill="#b9e3f6" stroke="#7fc4e6" stroke-width="2"/>';
    s += '<rect x="112" y="52" width="10" height="96" rx="5" fill="#ffffff" opacity="0.75"/>';
    s += '<rect x="105" y="150" width="30" height="34" rx="8" fill="#003b73"/>';
    s += '<rect x="111" y="158" width="18" height="5" rx="2.5" fill="#6fd0bb"/>';
    s += '</g>';
    s += '<g transform="rotate(18 120 128)">';
    s += '<rect x="105" y="42" width="30" height="122" rx="15" fill="#9ed5ef" stroke="#6fb8dd" stroke-width="2"/>';
    s += '<rect x="112" y="52" width="10" height="96" rx="5" fill="#ffffff" opacity="0.7"/>';
    s += '<rect x="105" y="150" width="30" height="34" rx="8" fill="#003b73"/>';
    s += '<rect x="111" y="158" width="18" height="5" rx="2.5" fill="#6fd0bb"/>';
    s += '</g>';
    s += '<g stroke="#8fc9e6" stroke-width="2" stroke-linecap="round" opacity="0.8">';
    s += '<path d="M56 66 l-12 -8"/><path d="M184 66 l12 -8"/><path d="M48 100 h-16"/><path d="M192 100 h16"/>';
    s += '</g>';
    return svg(s, '공식 응원봉');
  }

  function varsity() {
    var s = shadow(120, 218, 62);
    s += '<path d="M84 58 L64 66 L44 92 L64 112 L78 102 L78 206 Q78 212 84 212 L156 212 Q162 212 162 206 L162 102 L176 112 L196 92 L176 66 L156 58 Z" fill="#f3f0e8" stroke="#d9d4c7" stroke-width="2"/>';
    s += '<path d="M84 58 L64 66 L44 92 L60 104 L74 82 L84 76 Z" fill="#0d3a66"/>';
    s += '<path d="M156 58 L176 66 L196 92 L180 104 L166 82 L156 76 Z" fill="#0d3a66"/>';
    s += '<rect x="78" y="188" width="84" height="16" fill="#0d3a66"/>';
    s += '<rect x="44" y="86" width="16" height="12" fill="#6fd0bb" transform="rotate(-32 52 92)"/>';
    s += '<rect x="180" y="86" width="16" height="12" fill="#6fd0bb" transform="rotate(32 188 92)"/>';
    s += '<path d="M104 58 L120 86 L136 58" fill="#0d3a66"/>';
    s += '<path d="M104 58 L120 86 L136 58" fill="none" stroke="#6fd0bb" stroke-width="2"/>';
    s += '<text x="120" y="126" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="19" font-weight="800" fill="#0d3a66" letter-spacing="2">SEOUL</text>';
    s += '<text x="120" y="146" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="9" font-weight="700" fill="#8b8a80" letter-spacing="1.6">SPIKE THE SEOUL</text>';
    s += emblem(120, 172, 15, '#0d3a66');
    for (var i = 0; i < 4; i++) s += '<circle cx="120" cy="' + (92 + i * 0) + '" r="0" fill="none"/>';
    s += '<g fill="#c9c4b6">';
    for (var k = 0; k < 5; k++) s += '<circle cx="120" cy="' + (94 + k * 0) + '" r="0"/>';
    s += '</g>';
    s += '<g fill="#d9d4c7"><rect x="116" y="72" width="8" height="3"/><rect x="116" y="80" width="8" height="3"/><rect x="116" y="88" width="8" height="3"/></g>';
    return svg(s, '스파이크 더 서울 바시티 점퍼');
  }

  function phoneCase() {
    var s = shadow(120, 214, 46);
    s += '<rect x="76" y="34" width="88" height="176" rx="16" fill="#ffffff" stroke="#cfd8e1" stroke-width="2"/>';
    s += '<rect x="84" y="42" width="72" height="160" rx="11" fill="#eef5fb"/>';
    s += '<rect x="90" y="50" width="34" height="34" rx="8" fill="#ffffff" stroke="#b9c6d3" stroke-width="2"/>';
    s += '<circle cx="100" cy="60" r="5" fill="#003b73"/><circle cx="113" cy="60" r="5" fill="#0067ac"/><circle cx="100" cy="73" r="5" fill="#6fd0bb"/>';
    s += '<g fill="#0067ac" opacity="0.85">';
    for (var r = 0; r < 6; r++) {
      for (var c2 = 0; c2 < 5; c2++) {
        if ((r + c2) % 3 === 0) s += '<rect x="' + (92 + c2 * 12) + '" y="' + (98 + r * 12) + '" width="8" height="8"/>';
      }
    }
    s += '</g>';
    s += '<text x="120" y="188" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="9" font-weight="800" fill="#003b73" letter-spacing="2">WON</text>';
    s += '<text x="120" y="200" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="6" font-weight="700" fill="#8b949f" letter-spacing="1.2">PIXPOT</text>';
    return svg(s, '픽스팟 커스텀 폰케이스');
  }

  function markingSheet(number, name) {
    var s = shadow(120, 212, 54);
    s += '<rect x="58" y="38" width="124" height="166" rx="4" fill="#ffffff" stroke="#d7dde4" stroke-width="2" stroke-dasharray="6 4"/>';
    s += '<text x="120" y="62" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="8" font-weight="700" fill="#8b949f" letter-spacing="1.4">MARKING PACKAGE</text>';
    s += '<text x="120" y="142" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="66" font-weight="800" fill="#003b73" letter-spacing="-3">' + (number || '2') + '</text>';
    s += '<text x="120" y="168" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="16" font-weight="800" fill="#0067ac">' + (name || '한태준') + '</text>';
    s += '<rect x="82" y="182" width="76" height="3" fill="#e5e9ed"/>';
    s += '<text x="120" y="196" text-anchor="middle" font-family="NanumSquareNeo, sans-serif" font-size="7" font-weight="600" fill="#9aa4ae" letter-spacing="1">WOORI WON 2026-27</text>';
    return svg(s, '선수 마킹 패키지');
  }

  function render(product, opts) {
    opts = opts || {};
    if (!product) return svg(shadow(120, 210, 50), '상품');
    switch (product.art) {
      case 'jersey':
        return jersey(product.colorway, opts.number || '7', product.name);
      case 'towel':
        return towel('emblem', null, null, product.name);
      case 'towel-player':
        return towel('player', opts.number || '2', opts.name || '한태준', product.name);
      case 'handtowel':
        return handTowel();
      case 'muffler':
        return muffler();
      case 'stick':
        return stick();
      case 'varsity':
        return varsity();
      case 'case':
        return phoneCase();
      case 'number':
        return markingSheet(opts.number, opts.name);
      default:
        return svg(shadow(120, 210, 50), product.name);
    }
  }

  window.WONArt = { render: render };
})();
