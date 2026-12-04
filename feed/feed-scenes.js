/* MATH 138 Feed — code-animated scenes. sceneSVG(clip) → an SVG string (pure; testable in node). UMD: global M138Scenes.
   Seven original Worlds, each with its own art style + palette; characters are simple original silhouettes with faces.
   Animation classes (feed.css) are applied by feed.js to #hero / #rival / #ally / the whole scene; all ≤ 1 s.
   Centre stage is a per-TOPIC motion machine (metaSVG / applyMotion below) that moves on every solved step. The topic → motion
   table lives in clip-lib.js (motionFor / SPEC_MOTION), so the validator and the scenes can never disagree. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./clip-lib.js'));
  else root.M138Scenes = factory(root.M138Clip);
})(typeof self !== 'undefined' ? self : this, function (CL) {
  'use strict';
  var VW = 390, VH = 300, GROUND = 250;
  function a(attrs) { return Object.keys(attrs).map(function (k) { return k + '="' + String(attrs[k]).replace(/"/g, '&quot;') + '"'; }).join(' '); }
  function el(tag, attrs, inner) { return '<' + tag + ' ' + a(attrs || {}) + (inner === undefined ? '/>' : '>' + inner + '</' + tag + '>'); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; }; }

  // ---------------- backgrounds ----------------
  var BG = {
    neon: function (r) {
      var out = el('defs', {}, el('linearGradient', { id: 'gNeon', x1: 0, y1: 0, x2: 0, y2: 1 }, el('stop', { offset: 0, 'stop-color': '#12002b' }) + el('stop', { offset: 0.7, 'stop-color': '#3a0a5e' }) + el('stop', { offset: 1, 'stop-color': '#ff3df0' })) +
        el('filter', { id: 'glow' }, el('feGaussianBlur', { stdDeviation: 2.2, result: 'b' }) + el('feMerge', {}, el('feMergeNode', { in: 'b' }) + el('feMergeNode', { in: 'SourceGraphic' }))));
      out += el('rect', { width: VW, height: VH, fill: 'url(#gNeon)' });
      out += el('circle', { cx: 300, cy: 120, r: 46, fill: '#ff9de6', opacity: 0.85 });
      for (var i = 0; i < 5; i++) out += el('rect', { x: 250, y: 108 + i * 12, width: 100, height: 3 + i, fill: '#3a0a5e' });
      for (var b = 0; b < 9; b++) { var w = 30 + r() * 30, h = 50 + r() * 110, x = b * 45 - 10; out += el('rect', { x: x, y: GROUND - h, width: w, height: h, fill: '#1a0636', stroke: '#39f3ff', 'stroke-width': 1.2, filter: 'url(#glow)' }); }
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#14002a' });
      for (var g = 0; g < 9; g++) out += el('line', { x1: 195, y1: GROUND, x2: -200 + g * 100, y2: VH, stroke: '#ff3df0', 'stroke-width': 1, opacity: 0.7 });
      for (var k = 0; k < 4; k++) out += el('line', { x1: 0, y1: GROUND + 6 + k * k * 4, x2: VW, y2: GROUND + 6 + k * k * 4, stroke: '#ff3df0', opacity: 0.6 });
      for (var q = 0; q < 26; q++) { var rx = r() * VW, ry = r() * GROUND; out += el('line', { x1: rx, y1: ry, x2: rx - 4, y2: ry + 14, stroke: '#9fe8ff', opacity: 0.35, class: 'rain' }); }
      return out;
    },
    ink: function (r) {
      var out = el('rect', { width: VW, height: VH, fill: '#f3ead8' });
      out += el('circle', { cx: 290, cy: 80, r: 34, fill: '#c81e1e', opacity: 0.9 });
      out += el('path', { d: 'M0 200 Q60 110 120 170 T240 150 T390 180 L390 300 L0 300Z', fill: '#2b2b2b', opacity: 0.18 });
      out += el('path', { d: 'M0 230 Q80 160 160 215 T320 200 T390 215 L390 300 L0 300Z', fill: '#2b2b2b', opacity: 0.35 });
      out += el('path', { d: 'M-10 ' + GROUND + ' C80 ' + (GROUND - 8) + ' 300 ' + (GROUND + 6) + ' 400 ' + (GROUND - 4), stroke: '#111', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round', opacity: 0.85 });
      for (var i = 0; i < 6; i++) out += el('path', { d: 'M' + (20 + r() * 350) + ' ' + (30 + r() * 60) + ' q 18 -6 36 0', stroke: '#111', 'stroke-width': 2, fill: 'none', opacity: 0.4 });
      return out;
    },
    reef: function (r) {
      var out = el('defs', {}, el('linearGradient', { id: 'gReef', x1: 0, y1: 0, x2: 0, y2: 1 }, el('stop', { offset: 0, 'stop-color': '#0a4f7a' }) + el('stop', { offset: 1, 'stop-color': '#02142b' })));
      out += el('rect', { width: VW, height: VH, fill: 'url(#gReef)' });
      for (var i = 0; i < 4; i++) out += el('polygon', { points: (40 + i * 90) + ',0 ' + (80 + i * 90) + ',0 ' + (20 + i * 110) + ',' + GROUND + ' ' + (-20 + i * 110) + ',' + GROUND, fill: '#7cf7d4', opacity: 0.06 });
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#0b2a3d' });
      for (var c = 0; c < 7; c++) { var x = 15 + c * 56; out += el('path', { d: 'M' + x + ' ' + GROUND + ' q -8 -30 4 -46 q 10 18 6 46 M' + (x + 10) + ' ' + GROUND + ' q 6 -22 18 -30', stroke: c % 2 ? '#ff6fa8' : '#7cf7d4', 'stroke-width': 4, fill: 'none', opacity: 0.8, 'stroke-linecap': 'round' }); }
      for (var b = 0; b < 14; b++) out += el('circle', { cx: r() * VW, cy: 30 + r() * 210, r: 2 + r() * 5, fill: 'none', stroke: '#bff', opacity: 0.5, class: 'bubble', style: 'animation-delay:' + (r() * 3).toFixed(2) + 's' });
      return out;
    },
    quill: function (r) {   // storybook kingdom in quill ink: parchment, hatched hills, inked towers, gold banners
      var out = el('rect', { width: VW, height: VH, fill: '#f4e6c4' });
      out += el('circle', { cx: 70, cy: 70, r: 28, fill: 'none', stroke: '#8a5a1a', 'stroke-width': 2, 'stroke-dasharray': '3 3' });
      for (var h = 0; h < 3; h++) out += el('path', { d: 'M' + (-20 + h * 140) + ' ' + GROUND + ' Q' + (50 + h * 140) + ' ' + (150 + h * 12) + ' ' + (120 + h * 140) + ' ' + GROUND, fill: '#e8d3a0', stroke: '#3b2a14', 'stroke-width': 2 });
      for (var k = 0; k < 18; k++) { var hx = 10 + r() * 370, hy = 200 + r() * 40; out += el('line', { x1: hx, y1: hy, x2: hx + 8, y2: hy - 8, stroke: '#3b2a14', 'stroke-width': 1, opacity: 0.5 }); }
      [[250, 70, 46], [300, 50, 40], [345, 85, 34]].forEach(function (t) {
        out += el('rect', { x: t[0], y: t[1], width: t[2], height: GROUND - t[1], fill: '#efe0b8', stroke: '#3b2a14', 'stroke-width': 2.5 });
        out += el('polygon', { points: (t[0] - 6) + ',' + t[1] + ' ' + (t[0] + t[2] / 2) + ',' + (t[1] - 34) + ' ' + (t[0] + t[2] + 6) + ',' + t[1], fill: '#7a3b2e', stroke: '#3b2a14', 'stroke-width': 2.5 });
        out += el('path', { d: 'M' + (t[0] + t[2] / 2) + ' ' + (t[1] - 34) + ' v-18 l16 6 l-16 6', fill: '#d4a72c', stroke: '#3b2a14', 'stroke-width': 1.5 });
        out += el('rect', { x: t[0] + t[2] / 2 - 6, y: t[1] + 20, width: 12, height: 18, rx: 6, fill: '#3b2a14' });
      });
      out += el('path', { d: 'M20 40 q 30 -14 60 0', stroke: '#3b2a14', 'stroke-width': 1.5, fill: 'none' }) + el('path', { d: 'M140 60 q 24 -10 48 0', stroke: '#3b2a14', 'stroke-width': 1.5, fill: 'none' });
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#d9c08a' }) + el('line', { x1: 0, y1: GROUND, x2: VW, y2: GROUND, stroke: '#3b2a14', 'stroke-width': 3 });
      return out;
    },
    mesa: function (r) {
      var cols = ['#ffcf6b', '#ffa45c', '#ff7a5c', '#d9577a', '#7a3f8a'], out = '';
      cols.forEach(function (c, i) { out += el('rect', { y: i * 38, width: VW, height: 40, fill: c }); });
      out += el('circle', { cx: 90, cy: 140, r: 30, fill: '#fff2b0', opacity: 0.9 });
      out += el('polygon', { points: '0,' + GROUND + ' 30,150 120,150 150,' + GROUND, fill: '#5b2a6e' });
      out += el('polygon', { points: '210,' + GROUND + ' 240,170 360,170 390,' + GROUND, fill: '#4a2259' });
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#e0a060' });
      out += el('line', { x1: 0, y1: GROUND + 20, x2: VW, y2: GROUND + 20, stroke: '#6b3b1f', 'stroke-width': 3 });
      for (var s = 0; s < 14; s++) out += el('rect', { x: s * 30, y: GROUND + 16, width: 6, height: 10, fill: '#6b3b1f' });
      out += el('path', { d: 'M180 ' + GROUND + ' v-48 M180 222 h-12 v-14 M180 214 h12 v-16', stroke: '#2f7a3a', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' });
      return out;
    },
    orbit: function (r) {
      var out = el('rect', { width: VW, height: VH, fill: '#eef3ff' });
      for (var i = 0; i < 30; i++) out += el('circle', { cx: r() * VW, cy: r() * 200, r: 1 + r(), fill: '#9db3e6' });
      out += el('circle', { cx: 300, cy: 80, r: 36, fill: 'none', stroke: '#2b6fff', 'stroke-width': 2 });
      out += el('ellipse', { cx: 300, cy: 80, rx: 62, ry: 14, fill: 'none', stroke: '#2b6fff', 'stroke-width': 2, transform: 'rotate(-18 300 80)' });
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#ffffff', stroke: '#c9d6f5' });
      for (var p = 0; p < 8; p++) out += el('rect', { x: p * 50 + 2, y: GROUND + 6, width: 46, height: 38, fill: 'none', stroke: '#c9d6f5' });
      out += el('path', { d: 'M0 70 h60 v40 h-60', fill: 'none', stroke: '#c9d6f5', 'stroke-width': 3 });
      return out;
    },
    fruit: function (r) {
      var out = el('defs', {}, el('radialGradient', { id: 'gSpot', cx: 0.5, cy: 0.2, r: 0.7 }, el('stop', { offset: 0, 'stop-color': '#fff4d6', 'stop-opacity': 0.9 }) + el('stop', { offset: 1, 'stop-color': '#fff4d6', 'stop-opacity': 0 })));
      out += el('rect', { width: VW, height: VH, fill: '#5a2e1c' });
      for (var i = 0; i < 8; i++) out += el('rect', { x: i * 50, y: 0, width: 46, height: GROUND, fill: '#6e3a24', stroke: '#4a2416' });
      out += el('rect', { x: 120, y: 120, width: 150, height: 70, fill: '#3b1e12', stroke: '#c79a4a', 'stroke-width': 3 });
      out += el('text', { x: 195, y: 162, 'text-anchor': 'middle', 'font-size': 18, fill: '#c79a4a', 'font-family': 'Georgia, serif' }, '⚖ FRUIT COURT');
      out += el('rect', { width: VW, height: VH, fill: 'url(#gSpot)' });
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#3b1e12' });
      return out;
    }
  };

  // ---------------- characters (original silhouettes, all with faces) ----------------
  function eyes(x, y, gap, col) { return el('circle', { cx: x - gap, cy: y, r: 2.6, fill: col || '#111' }) + el('circle', { cx: x + gap, cy: y, r: 2.6, fill: col || '#111' }); }
  var SHAPES = {
    runner: function (c) { return el('path', { d: 'M-12 0 L-6 -30 L6 -30 L12 0', fill: c }) + el('rect', { x: -10, y: -52, width: 20, height: 24, rx: 6, fill: c }) + el('circle', { cx: 0, cy: -62, r: 11, fill: '#ffe0c7' }) + eyes(0, -63, 4) + el('path', { d: 'M-10 -50 q-18 4 -26 14', stroke: '#39f3ff', 'stroke-width': 4, fill: 'none' }); },
    bot: function (c) { return el('rect', { x: -16, y: -40, width: 32, height: 28, rx: 6, fill: c }) + el('line', { x1: 0, y1: -40, x2: 0, y2: -50, stroke: c, 'stroke-width': 3 }) + el('circle', { cx: 0, cy: -52, r: 3, fill: '#fff' }) + eyes(0, -27, 6, '#12002b') + el('ellipse', { cx: 0, cy: -6, rx: 14, ry: 3, fill: c, opacity: 0.4 }); },
    brute: function (c) { return el('rect', { x: -26, y: -58, width: 52, height: 50, rx: 10, fill: c }) + el('rect', { x: -10, y: -76, width: 20, height: 20, rx: 5, fill: c }) + eyes(0, -68, 4) + el('rect', { x: -38, y: -40, width: 14, height: 14, rx: 4, fill: c }) + el('rect', { x: 24, y: -40, width: 14, height: 14, rx: 4, fill: c }) + el('rect', { x: -20, y: -8, width: 14, height: 8, fill: c }) + el('rect', { x: 6, y: -8, width: 14, height: 8, fill: c }); },
    ninja: function (c) { return el('path', { d: 'M-16 0 L0 -44 L16 0Z', fill: '#111' }) + el('circle', { cx: 0, cy: -52, r: 11, fill: '#111' }) + el('rect', { x: -11, y: -56, width: 22, height: 5, fill: c }) + el('path', { d: 'M11 -54 q12 2 18 10', stroke: c, 'stroke-width': 3, fill: 'none' }) + eyes(0, -50, 4, '#fff'); },
    sage: function (c) { return el('path', { d: 'M-18 0 L-8 -40 L8 -40 L18 0Z', fill: c }) + el('circle', { cx: 0, cy: -48, r: 10, fill: '#f1d9b5' }) + eyes(0, -49, 3.5) + el('path', { d: 'M-6 -42 q6 14 12 0', fill: '#eee' }) + el('line', { x1: 22, y1: 0, x2: 22, y2: -62, stroke: '#7a5a2a', 'stroke-width': 3 }); },
    beast: function (c) { return el('ellipse', { cx: 0, cy: -22, rx: 28, ry: 16, fill: c }) + el('circle', { cx: -26, cy: -38, r: 13, fill: c }) + el('path', { d: 'M-34 -48 l4 -14 l6 12 M-24 -50 l6 -12 l3 13', fill: c, stroke: c, 'stroke-width': 2 }) + eyes(-27, -40, 4, '#fff') + el('path', { d: 'M-2 -8 v8 M16 -8 v8 M24 -26 q14 -6 18 -18', stroke: c, 'stroke-width': 5, fill: 'none' }); },
    diver: function (c) { return el('rect', { x: -14, y: -40, width: 28, height: 38, rx: 8, fill: c }) + el('circle', { cx: 0, cy: -52, r: 15, fill: '#cfefff', stroke: '#8899aa', 'stroke-width': 3 }) + eyes(0, -52, 4) + el('rect', { x: 14, y: -38, width: 8, height: 22, rx: 3, fill: '#777' }); },
    octo: function (c) { var t = ''; for (var i = -2; i <= 2; i++) t += el('path', { d: 'M' + (i * 7) + ' -14 q ' + (i * 4) + ' 8 ' + (i * 3 + 4) + ' 14', stroke: c, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }); return el('path', { d: 'M-18 -14 Q-18 -46 0 -46 Q18 -46 18 -14Z', fill: c }) + t + eyes(0, -28, 6, '#02142b'); },
    serpent: function (c) { return el('path', { d: 'M30 -4 C10 -4 10 -26 -6 -26 S-20 -48 -2 -52', stroke: c, 'stroke-width': 12, fill: 'none', 'stroke-linecap': 'round' }) + el('ellipse', { cx: 2, cy: -56, rx: 13, ry: 9, fill: c }) + eyes(2, -58, 5, '#ffeb3b') + el('path', { d: 'M14 -54 l8 2 l-8 2', stroke: '#e33', 'stroke-width': 2, fill: 'none' }); },
    knight: function (c) { return el('rect', { x: -14, y: -36, width: 28, height: 34, fill: '#b9b9c9' }) + el('rect', { x: -12, y: -60, width: 24, height: 24, fill: '#b9b9c9' }) + el('rect', { x: -8, y: -52, width: 16, height: 4, fill: '#222' }) + el('rect', { x: -2, y: -70, width: 4, height: 10, fill: c }) + el('rect', { x: -28, y: -34, width: 14, height: 22, fill: c }) + el('rect', { x: -12, y: -2, width: 8, height: 4, fill: '#555' }) + el('rect', { x: 4, y: -2, width: 8, height: 4, fill: '#555' }); },
    dragon: function (c) { return el('ellipse', { cx: 0, cy: -26, rx: 30, ry: 18, fill: c }) + el('polygon', { points: '-6,-40 -30,-74 10,-46', fill: '#3b8f2a' }) + el('circle', { cx: -30, cy: -46, r: 13, fill: c }) + eyes(-32, -48, 4, '#fff') + el('path', { d: 'M28 -20 q18 6 24 -10', stroke: c, 'stroke-width': 7, fill: 'none' }) + el('rect', { x: -14, y: -10, width: 8, height: 10, fill: c }) + el('rect', { x: 8, y: -10, width: 8, height: 10, fill: c }); },
    cowboy: function (c) { return el('rect', { x: -12, y: -40, width: 24, height: 38, rx: 5, fill: c }) + el('circle', { cx: 0, cy: -50, r: 10, fill: '#f1c79a' }) + eyes(0, -50, 3.5) + el('ellipse', { cx: 0, cy: -59, rx: 20, ry: 4, fill: '#6b3b1f' }) + el('rect', { x: -9, y: -72, width: 18, height: 13, rx: 3, fill: '#6b3b1f' }) + el('path', { d: 'M-8 -38 l8 8 l8 -8', fill: '#ffd34d' }); },
    blob: function (c) { return el('ellipse', { cx: 0, cy: -20, rx: 26, ry: 18, fill: c }) + el('ellipse', { cx: -24, cy: -36, rx: 10, ry: 12, fill: c }) + el('path', { d: 'M-30 -46 l-3 -14 l7 10 M-22 -47 l1 -14 l4 12', fill: c, stroke: c, 'stroke-width': 3 }) + eyes(-25, -38, 3) + el('rect', { x: -16, y: -6, width: 6, height: 8, fill: c }) + el('rect', { x: 10, y: -6, width: 6, height: 8, fill: c }); },
    astronaut: function (c) { return el('rect', { x: -14, y: -40, width: 28, height: 38, rx: 9, fill: '#fff', stroke: c, 'stroke-width': 3 }) + el('circle', { cx: 0, cy: -54, r: 14, fill: '#fff', stroke: c, 'stroke-width': 3 }) + el('rect', { x: -9, y: -60, width: 18, height: 11, rx: 5, fill: c }) + el('circle', { cx: -3, cy: -55, r: 2, fill: '#fff' }) + el('rect', { x: -6, y: -30, width: 12, height: 6, fill: c }); },
    orb: function (c) { return el('circle', { cx: 0, cy: -40, r: 16, fill: c, opacity: 0.9 }) + el('ellipse', { cx: 0, cy: -40, rx: 26, ry: 6, fill: 'none', stroke: c, 'stroke-width': 2 }) + el('circle', { cx: 0, cy: -40, r: 5, fill: '#fff' }); },
    rock: function (c) { return el('polygon', { points: '-30,-10 -24,-44 0,-58 26,-46 34,-14 10,0 -16,0', fill: c }) + el('circle', { cx: 8, cy: -30, r: 5, fill: '#6c717a' }) + el('circle', { cx: -14, cy: -18, r: 3, fill: '#6c717a' }) + eyes(-2, -40, 6, '#ff5050'); },
    fruit: function (c) { return el('circle', { cx: 0, cy: -30, r: 24, fill: c }) + el('path', { d: 'M0 -54 q8 -12 18 -8 q-8 8 -18 8', fill: '#3faa3f' }) + eyes(0, -34, 7) + el('path', { d: 'M-7 -22 q7 6 14 0', stroke: '#111', 'stroke-width': 2, fill: 'none' }) + el('ellipse', { cx: -8, cy: -42, rx: 5, ry: 3, fill: '#fff', opacity: 0.5 }); },
    spiky: function (c) { var p = []; for (var i = 0; i < 18; i++) { var ang = i * Math.PI / 9, rr = i % 2 ? 22 : 30; p.push((Math.cos(ang) * rr).toFixed(1) + ',' + (-30 + Math.sin(ang) * rr).toFixed(1)); } return el('polygon', { points: p.join(' '), fill: c }) + eyes(0, -34, 7) + el('path', { d: 'M-8 -20 q8 -6 16 0', stroke: '#111', 'stroke-width': 2, fill: 'none' }) + el('path', { d: 'M-12 -42 l8 3 M12 -42 l-8 3', stroke: '#111', 'stroke-width': 2 }); }
  };
  function character(c, x, y, s, flip) {
    var body = (SHAPES[c.shape] || SHAPES.blob)(c.color);
    return el('g', { id: c.role, class: 'actor actor-' + c.role, transform: 'translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')' }, el('g', { class: 'actor-in' }, el('g', { class: 'actor-body' }, body))) +
      el('text', { x: x, y: y + 16, 'text-anchor': 'middle', class: 'nametag' }, esc(c.name));
  }

  // ---------------- topic props (the thing the math acts on) ----------------
  var PROPS = {
    vault: function () { return el('circle', { cx: 0, cy: 0, r: 34, fill: '#444a58', stroke: '#c9ced8', 'stroke-width': 4 }) + el('circle', { cx: 0, cy: 0, r: 18, fill: 'none', stroke: '#ffd34d', 'stroke-width': 4, 'stroke-dasharray': '6 4', class: 'spinme' }) + el('circle', { cx: 0, cy: 0, r: 6, fill: '#ffd34d' }); },
    bridge: function () { return el('rect', { x: -90, y: 30, width: 70, height: 10, fill: '#8a5a2b' }) + el('rect', { x: 20, y: 30, width: 70, height: 10, fill: '#8a5a2b' }) + el('circle', { cx: 0, cy: 35, r: 7, fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-dasharray': '3 3' }) + el('text', { x: 0, y: 20, 'text-anchor': 'middle', class: 'proptext' }, 'hole?'); },
    forge: function () { return el('circle', { cx: -20, cy: 0, r: 22, fill: 'none', stroke: '#ffb347', 'stroke-width': 8, 'stroke-dasharray': '7 5', class: 'spinme' }) + el('circle', { cx: 22, cy: 6, r: 16, fill: 'none', stroke: '#ffd34d', 'stroke-width': 7, 'stroke-dasharray': '6 4', class: 'spinme rev' }); },
    laser: function () { return el('line', { x1: 110, y1: -30, x2: -110, y2: 30, stroke: '#ff3030', 'stroke-width': 4, opacity: 0.85, class: 'beam' }) + el('path', { d: 'M-100 40 Q0 -60 100 30', stroke: '#fff', 'stroke-width': 2, fill: 'none', 'stroke-dasharray': '4 4' }); },
    ladder: function () { return el('g', { class: 'ladder', transform: 'rotate(-24)' }, el('line', { x1: -10, y1: 60, x2: -10, y2: -70, stroke: '#d9a44a', 'stroke-width': 5 }) + el('line', { x1: 14, y1: 60, x2: 14, y2: -70, stroke: '#d9a44a', 'stroke-width': 5 }) + [0, 1, 2, 3, 4, 5].map(function (i) { return el('line', { x1: -10, y1: 50 - i * 22, x2: 14, y2: 50 - i * 22, stroke: '#d9a44a', 'stroke-width': 4 }); }).join('')) + el('rect', { x: 40, y: -80, width: 12, height: 140, fill: '#777', opacity: 0.7 }); },
    mountain: function () { return el('path', { d: 'M-110 50 C-70 -60 -30 -60 0 0 S70 60 110 -40', stroke: '#fff', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }) + el('circle', { cx: -52, cy: -32, r: 5, fill: '#ffd34d' }) + el('circle', { cx: 52, cy: 32, r: 5, fill: '#39f3ff' }); },
    scale: function () { return el('circle', { cx: -40, cy: 0, r: 22, fill: 'none', stroke: '#fff', 'stroke-width': 4 }) + el('text', { x: -40, y: 8, 'text-anchor': 'middle', class: 'proptext big' }, '0') + el('line', { x1: -14, y1: 0, x2: 14, y2: 0, stroke: '#fff', 'stroke-width': 4 }) + el('circle', { cx: 40, cy: 0, r: 22, fill: 'none', stroke: '#fff', 'stroke-width': 4 }) + el('text', { x: 40, y: 8, 'text-anchor': 'middle', class: 'proptext big' }, '0'); },
    fence: function () { var o = ''; for (var i = 0; i < 7; i++) o += el('rect', { x: -90 + i * 30, y: -10, width: 8, height: 50, fill: '#c9a26b' }); return o + el('line', { x1: -92, y1: 0, x2: 98, y2: 0, stroke: '#c9a26b', 'stroke-width': 4 }) + el('line', { x1: -92, y1: 24, x2: 98, y2: 24, stroke: '#c9a26b', 'stroke-width': 4 }); },
    ball: function () { return el('circle', { cx: 0, cy: -60, r: 12, fill: '#ff6b6b', stroke: '#fff', 'stroke-width': 2, class: 'faller' }) + el('line', { x1: 0, y1: -40, x2: 0, y2: 40, stroke: '#fff', 'stroke-width': 2, 'stroke-dasharray': '4 6', opacity: 0.6 }); },
    tank: function () { return el('rect', { x: -40, y: -50, width: 80, height: 100, rx: 8, fill: 'none', stroke: '#fff', 'stroke-width': 4 }) + el('rect', { x: -36, y: 0, width: 72, height: 46, rx: 4, fill: '#39c0ff', opacity: 0.7, class: 'level' }) + [1, 2, 3].map(function (i) { return el('line', { x1: -40, y1: -50 + i * 25, x2: -28, y2: -50 + i * 25, stroke: '#fff', 'stroke-width': 2 }); }).join(''); }
  };

  // ---------------- topic motion: the math as a machine that visibly moves ----------------
  // Every clip gets a centre-stage metaphor for its chapter, in three readable phases (see feed.css "motion"):
  //   setup  (no steps solved): pops in with anticipation + overshoot, then an idle loop that SHOWS the problem (locked gears, frozen 0/0 …)
  //   build  (one beat per solved step): moving parts jump to the state for k solved steps (CSS transition: wind-up, travel, overshoot; ≤ 0.8 s)
  //   payoff (last step): one big finale (≤ 1 s), then it rests in its solved state.
  // States are plain data: a moving part carries data-ks = JSON [[tx, ty, rotDeg, sx, sy, opacity] for k = 0..n]; data-on / data-off = j
  // shows / hides a part once k ≥ j; data-beat = "1,3" re-triggers a pop on those steps. applyMotion() just picks state k. Input is never blocked.
  var META_OF = { chain: 'gears', logder: 'gears', trig: 'gears', power: 'slopes', prodquot: 'twin', maxmin: 'signs', shapes: 'signs', optim: 'climb', lhop: 'freeze',
    lim: 'approach', liminf: 'approach', riemann: 'rects', defint: 'rects', antider: 'slopes', implicit: 'beam', posvel: 'drop' };   // fallback only (clip-lib.js is the source)
  var META_LABEL = { gears: 'nested gears: the outer turns the inner', twin: 'twin gears: u turns, then v turns', ladder: 'sliding ladder: the top falls faster and faster',
    tank: 'cone tank: same flow, changing rate', signs: 'sign tokens flip above / below zero', climb: 'climb to the peak (or valley) and land',
    freeze: '0/0 freeze that cracks into motion', approach: 'closer … closer … snap', rects: 'rectangles stack under the curve and refine',
    slopes: 'slope ticks snap into the curve (+C)', beam: 'beam swings onto the tangent', drop: 'position over time, velocity arrow' };
  var PAL = { neon: { a: '#39f3ff', b: '#ff3df0', c: '#ffe14d', ink: '#ffffff', dark: '#1a0636' }, ink: { a: '#c81e1e', b: '#222222', c: '#f2b705', ink: '#111111', dark: '#f3ead8' },
    reef: { a: '#7cf7d4', b: '#ff6fa8', c: '#ffe66d', ink: '#e6fffb', dark: '#0b2a3d' }, quill: { a: '#d4a72c', b: '#7a3b2e', c: '#2f6f8f', ink: '#2a1c0c', dark: '#f4e6c4' },
    mesa: { a: '#fff2b0', b: '#5b2a6e', c: '#2f7a3a', ink: '#ffffff', dark: '#6b3b1f' }, orbit: { a: '#2b6fff', b: '#ff5a5a', c: '#00b894', ink: '#0f1e3d', dark: '#ffffff' },
    fruit: { a: '#ffcf4a', b: '#9be15d', c: '#ff7a5c', ink: '#fff4d6', dark: '#3b1e12' } };
  function metaKind(clip) {
    if (clip.beats && clip.beats.motion && META_KINDS_OK(clip.beats.motion)) return clip.beats.motion;
    if (CL && CL.motionFor) return CL.motionFor(clip.topic, clip.gen);
    if (clip.topic === 'relrates') return /ladder/.test(clip.gen || '') ? 'ladder' : 'tank';
    return META_OF[clip.topic] || 'approach';
  }
  function META_KINDS_OK(k) { return typeof META !== 'undefined' && !!META[k]; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function S_(tx, ty, rot, sx, sy, op) { return [r1(tx || 0), r1(ty || 0), r1(rot || 0), r1((sx === undefined ? 1 : sx) * 100) / 100, r1((sy === undefined ? (sx === undefined ? 1 : sx) : sy) * 100) / 100, op === undefined ? 1 : op]; }
  function tf(s) { return 'translate(' + s[0] + 'px,' + s[1] + 'px) rotate(' + s[2] + 'deg) scale(' + s[3] + ',' + s[4] + ')'; }
  function mk(cls, ks, inner, extra) {
    var at = { class: 'mk ' + cls, 'data-ks': JSON.stringify(ks), style: 'transform:' + tf(ks[0]) + ';opacity:' + ks[0][5] };
    Object.keys(extra || {}).forEach(function (k) { at[k] = extra[k]; });
    return el('g', at, inner);
  }
  function range(n, f) { var o = []; for (var i = 0; i <= n; i++) o.push(f(i)); return o; }
  function gearPath(r, teeth, depth, inward) {
    var pts = [], N = teeth * 4;
    for (var i = 0; i < N; i++) { var t = (i / N) * Math.PI * 2, up = (i % 4 === 1 || i % 4 === 2); var rr = inward ? (up ? r - depth : r) : (up ? r + depth : r); pts.push(r1(Math.cos(t) * rr) + ',' + r1(Math.sin(t) * rr)); }
    return 'M' + pts.join(' L') + 'Z';
  }
  function critter(col, r, ink) { return el('circle', { r: r, fill: col, stroke: ink || '#111', 'stroke-width': 2.5 }) + el('circle', { cx: -r * 0.35, cy: -r * 0.15, r: r * 0.16, fill: '#111' }) + el('circle', { cx: r * 0.35, cy: -r * 0.15, r: r * 0.16, fill: '#111' }) + el('path', { d: 'M' + (-r * 0.3) + ' ' + (r * 0.3) + ' q ' + (r * 0.3) + ' ' + (r * 0.25) + ' ' + (r * 0.6) + ' 0', stroke: '#111', 'stroke-width': 2, fill: 'none' }); }
  function label(x, y, t, col, size, extra) { return el('text', Object.assign({ x: x, y: y, 'text-anchor': 'middle', class: 'mlabel', fill: col, 'font-size': size || 14 }, extra || {}), esc(t)); }
  function burst(col, n, r) { var o = ''; for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; o += el('line', { x1: r1(Math.cos(t) * r * 0.45), y1: r1(Math.sin(t) * r * 0.45), x2: r1(Math.cos(t) * r), y2: r1(Math.sin(t) * r), stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round' }); } return el('g', { class: 'fx fx-burst' }, o); }
  function lastAnswer(clip) { var s = clip.problem.steps[clip.problem.steps.length - 1]; var t = s && s.answerText ? String(s.answerText) : ''; return t.length && t.length <= 10 ? t : ''; }
  var uid = 0;

  var META = {
    gears: function (clip, P, n) {   // chain rule: the big OUTER ring gear drives the small INNER gear nested inside it
      var R = 60, r = 24, off = R - r - 9, outer = clip.topic === 'logder' ? 'ln( )' : clip.topic === 'trig' ? 'sin( )' : 'outer', inner = 'u';
      var ring = el('path', { d: 'M' + (R + 12) + ' 0 A' + (R + 12) + ' ' + (R + 12) + ' 0 1 0 ' + (-R - 12) + ' 0 A' + (R + 12) + ' ' + (R + 12) + ' 0 1 0 ' + (R + 12) + ' 0 ' + gearPath(R, 14, 8, true), fill: P.a, 'fill-rule': 'evenodd', stroke: P.ink, 'stroke-width': 2.5 }) +
        el('circle', { cx: 0, cy: -(R + 6), r: 5, fill: P.b }) + el('circle', { cx: 0, cy: R + 6, r: 3, fill: P.ink, opacity: 0.6 });
      var pin = el('path', { d: gearPath(r, 9, 6), fill: P.b, stroke: P.ink, 'stroke-width': 2.5 }) + el('rect', { x: -3, y: -r + 2, width: 6, height: r - 4, fill: P.c }) + el('circle', { r: 5, fill: P.ink });
      var ringKs = range(n, function (k) { return S_(0, 0, -120 * k); }), pinKs = range(n, function (k) { return S_(0, 0, -120 * k * R / r); });
      var lock = el('g', { class: 'fx fx-lock' }, el('path', { d: 'M-8 -4 v-7 a8 8 0 0 1 16 0 v7', stroke: P.ink, 'stroke-width': 3.5, fill: 'none' }) + el('rect', { x: -11, y: -4, width: 22, height: 16, rx: 3, fill: P.c, stroke: P.ink, 'stroke-width': 2 }));
      return el('g', { class: 'pop', style: '--d:0ms' }, el('g', { class: 'fx fx-rattle' }, mk('m-ring', ringKs, el('g', { class: 'fx fx-spin1' }, ring)))) +
        el('g', { transform: 'translate(' + off + ' 0)' }, el('g', { class: 'pop', style: '--d:160ms' }, el('g', { class: 'fx fx-rattle2' }, mk('m-pin', pinKs, el('g', { class: 'fx fx-spin2' }, pin)))) +
          mk('m-lock', range(n, function (k) { return k < n ? S_(0, 0, 0) : S_(30, -150, 50, 0.6, 0.6, 0); }), lock) + el('g', { 'data-on': n }, burst(P.c, 10, 46)) + label(0, r + 24, inner, P.ink, 15)) +
        label(-R - 36, -R + 14, outer, P.ink, 15) + el('g', { 'data-on': n, class: 'm-show' }, label(0, R + 34, "outer′ × inner′", P.c, 15, { class: 'mlabel big' }));
    },
    twin: function (clip, P, n) {   // product / quotient rule: two meshed gears take turns (u′v, then uv′)
      var r1_ = 36, r2_ = 30, quot = /quot/.test(clip.gen || '');
      function g(r, col, teeth) { return el('path', { d: gearPath(r, teeth, 7), fill: col, stroke: P.ink, 'stroke-width': 2.5 }) + el('rect', { x: -3, y: -r + 2, width: 6, height: r - 6, fill: P.ink, opacity: 0.7 }) + el('circle', { r: 6, fill: P.ink }); }
      var uBeats = [], vBeats = []; for (var k = 1; k <= n; k++) (k % 2 ? uBeats : vBeats).push(k);
      return el('g', { transform: 'translate(-36 0)' }, el('g', { class: 'pop', style: '--d:0ms' }, el('g', { class: 'fx fx-nudge' }, mk('m-u', range(n, function (k) { return S_(0, 0, -120 * Math.ceil(k / 2)); }), el('g', { class: 'fx fx-spin1' }, g(r1_, P.a, 10)), { 'data-beat': uBeats.join(',') }))) + label(0, r1_ + 26, 'u', P.ink, 16)) +
        el('g', { transform: 'translate(' + r1(-36 + r1_ + r2_ + 4) + ' 0)' }, el('g', { class: 'pop', style: '--d:140ms' }, el('g', { class: 'fx fx-nudge2' }, mk('m-v', range(n, function (k) { return S_(0, 0, 120 * Math.floor(k / 2) * r1_ / r2_ + 18); }), el('g', { class: 'fx fx-spin2r' }, g(r2_, P.b, 8)), { 'data-beat': vBeats.join(',') }))) + label(0, r2_ + 32, 'v', P.ink, 16)) +
        el('g', { 'data-on': n, class: 'm-show' }, label(0, -58, quot ? "(u′v − uv′) / v²" : "u′v + uv′", P.c, 17, { class: 'mlabel big' })) + el('g', { 'data-on': n }, burst(P.c, 12, 70));
    },
    ladder: function (clip, P, n) {   // related rates: the base slides out at a steady rate, the top falls faster and faster
      var L = 132, wall = -105, floor = 62, x0 = 34, x1 = 118, ratios = [];
      var ks = range(n, function (k) { var xb = x0 + (x1 - x0) * k / n, yt = Math.sqrt(L * L - xb * xb); ratios.push(xb / yt); return { xb: xb, yt: yt, phi: Math.asin(xb / L) * 180 / Math.PI }; });
      var rmax = Math.max.apply(null, ratios);
      var rungs = ''; for (var i = 1; i < 6; i++) rungs += el('line', { x1: -9, y1: -i * 22, x2: 9, y2: -i * 22, stroke: P.a, 'stroke-width': 4 });
      var lad = el('line', { x1: -9, y1: 0, x2: -9, y2: -L, stroke: P.a, 'stroke-width': 5, 'stroke-linecap': 'round' }) + el('line', { x1: 9, y1: 0, x2: 9, y2: -L, stroke: P.a, 'stroke-width': 5, 'stroke-linecap': 'round' }) + rungs;
      var arrowD = el('path', { d: 'M0 0 v34 m-9 -10 l9 10 l9 -10', stroke: P.b, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      var arrowR = el('path', { d: 'M0 0 h30 m-10 -9 l10 9 l-10 9', stroke: P.c, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      return el('line', { x1: wall, y1: -90, x2: wall, y2: floor, stroke: P.ink, 'stroke-width': 6 }) + el('line', { x1: wall, y1: floor, x2: 140, y2: floor, stroke: P.ink, 'stroke-width': 6 }) +
        el('g', { class: 'pop', style: '--d:0ms' }, mk('m-ladder', ks.map(function (s) { return S_(wall + s.xb, floor, -s.phi); }), el('g', { class: 'fx fx-slip' }, lad))) +
        mk('m-top', ks.map(function (s, k) { return S_(wall + 12, floor - s.yt + 4, 0, 1, 0.45 + 1.25 * ratios[k] / rmax); }), arrowD) +
        mk('m-base', ks.map(function (s) { return S_(wall + s.xb + 14, floor - 14, 0); }), arrowR) +
        label(wall + 44, -92, 'dy/dt', P.b, 13) + el('g', { 'data-on': n }, el('g', { transform: 'translate(' + (wall + x1) + ' ' + floor + ')' }, burst(P.ink, 8, 26)));
    },
    tank: function (clip, P, n) {   // related rates: a cone fills (or drains) at a steady flow, so the LEVEL's rate keeps changing
      var drain = /decreas|drain|leak|shrink|lower/i.test(clip.problem.stem || ''), id = 'cone' + (++uid), H = 140, top = -70;
      function h(k) { var f = k / n; return drain ? H * Math.pow(1 - 0.93 * f, 1 / 3) : H * Math.max(0.08, Math.pow(f, 1 / 3)); }
      var hs = range(n, h), rates = hs.map(function (v) { return 1 / Math.max(28, v) / Math.max(28, v); }), rmax = Math.max.apply(null, rates);
      var cone = '-62,' + top + ' 62,' + top + ' 0,' + (top + H);
      var water = el('rect', { x: -70, y: 0, width: 140, height: H + 20, fill: P.a, opacity: 0.85 }) + el('path', { class: 'fx fx-slosh', d: 'M-80 0 q 10 -7 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0 v6 h-160z', fill: P.ink, opacity: 0.5 });
      return el('defs', {}, el('clipPath', { id: id }, el('polygon', { points: cone }))) +
        el('g', { class: 'pop', style: '--d:0ms' }, el('g', { 'clip-path': 'url(#' + id + ')' }, mk('m-water', hs.map(function (v) { return S_(0, top + H - v); }), el('g', { class: 'fx fx-surge' }, water))) +
          el('polygon', { points: cone, fill: 'none', stroke: P.ink, 'stroke-width': 4, 'stroke-linejoin': 'round' })) +
        (drain ? el('g', { class: 'fx fx-drip', transform: 'translate(0 ' + (top + H + 6) + ')' }, el('circle', { r: 5, fill: P.a })) : el('g', {}, el('rect', { x: -6, y: top - 30, width: 12, height: 14, fill: P.ink }) + el('g', { class: 'fx fx-drip' }, el('circle', { cx: 0, cy: top - 12, r: 5, fill: P.a })))) +
        el('g', { transform: 'translate(92 ' + (drain ? 10 : -10) + ')' }, mk('m-rate', rates.map(function (v) { return S_(0, 0, drain ? 0 : 0, 1, 0.3 + 1.5 * v / rmax); }), el('path', { d: drain ? 'M0 -20 v40 m-9 -10 l9 10 l9 -10' : 'M0 20 v-40 m-9 10 l9 -10 l9 10', stroke: P.b, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) + label(0, 46, 'dh/dt', P.b, 13)) +
        el('g', { 'data-on': n }, el('g', { transform: 'translate(0 ' + (top + H - hs[n]) + ')' }, burst(P.a, 10, 44)));
    },
    signs: function (clip, P, n) {   // sign charts: tokens flip ABOVE (+) or BELOW (−) the zero line, then the curve draws through them
      var signs = [];
      clip.problem.steps.forEach(function (s) { if (s.kind === 'table' && s.answer && s.answer.cells) s.answer.cells.forEach(function (c) { if (c === '+' || c === '−') signs.push(c); }); });
      if (signs.length < 2) signs = clip.topic === 'shapes' ? ['+', '−', '+'] : ['+', '−', '+'];
      signs = signs.slice(0, 4); var T = signs.length, o = '', pts = [];
      o += el('line', { x1: -158, y1: 0, x2: 158, y2: 0, stroke: P.ink, 'stroke-width': 3, 'stroke-dasharray': '10 6' }) + label(-170, 5, '0', P.ink, 14);
      signs.forEach(function (sg, i) {
        var x = -120 + 240 * (i + 0.5) / T, at = Math.max(1, Math.min(n, Math.ceil((i + 1) * n / T))), up = sg === '+';
        pts.push([x, up ? -52 : 52]);
        var ks = range(n, function (k) { return k < at ? S_(x, 0, 0, 1, 1) : S_(x, up ? -52 : 52, up ? 360 : 180, 1.15, 1.15); });
        o += el('g', { class: 'pop', style: '--d:' + (i * 110) + 'ms' }, mk('m-tok', ks, el('g', { class: 'fx fx-bob', style: '--i:' + i }, critter(up ? P.c : P.b, 18, P.ink) + label(0, up ? -24 : 34, sg, P.ink, 20, { class: 'mlabel big' })), { 'data-beat': String(at) }));
      });
      var d = 'M' + (-150) + ' ' + (pts[0][1] > 0 ? 20 : -20); pts.forEach(function (p) { d += ' S ' + r1(p[0] - 30) + ' ' + p[1] + ' ' + r1(p[0]) + ' ' + p[1]; }); d += ' S 150 ' + (pts[T - 1][1] > 0 ? 40 : -40) + ' 158 ' + (pts[T - 1][1] > 0 ? 30 : -30);
      return o + el('g', { 'data-on': n }, el('path', { class: 'fx fx-draw', d: d, stroke: P.a, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', pathLength: 100 }));
    },
    climb: function (clip, P, n) {   // optimization: climb to the peak (or down into the valley), land, plant the flag: A′ = 0
      var valley = /minimi|closest|least|smallest|shortest|cheapest/i.test(clip.problem.stem || '');
      function y(x) { var u = 1 - (x / 140) * (x / 140); return valley ? -40 + 110 * u : 60 - 125 * u; }
      function slope(x) { return (y(x + 1) - y(x - 1)) / 2; }
      var d = 'M-150 ' + r1(y(-150)); for (var x = -140; x <= 150; x += 10) d += ' L' + x + ' ' + r1(y(x));
      var ks = range(n, function (k) { var xx = -128 + 128 * k / n; return S_(xx, y(xx), Math.atan(slope(xx)) * 180 / Math.PI); });
      return el('path', { d: d, stroke: P.ink, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }) +
        el('g', { 'data-on': n }, el('g', { class: 'fx fx-flat', transform: 'translate(0 ' + r1(y(0)) + ')' }, el('line', { x1: -60, y1: 0, x2: 60, y2: 0, stroke: P.c, 'stroke-width': 4, 'stroke-dasharray': '8 5' }) + label(0, valley ? 24 : -40, "A′ = 0", P.c, 15, { class: 'mlabel big' }))) +
        el('g', { 'data-on': n }, el('g', { class: 'fx fx-flag', transform: 'translate(10 ' + r1(y(0) - 18) + ')' }, el('line', { x1: 0, y1: 0, x2: 0, y2: -44, stroke: P.ink, 'stroke-width': 4 }) + el('path', { d: 'M0 -44 l30 9 l-30 9z', fill: P.b }))) +
        el('g', { class: 'pop', style: '--d:120ms' }, mk('m-climber', ks, el('g', { class: 'fx fx-crouch' }, el('g', { transform: 'translate(0 -18)' }, critter(P.a, 17, P.ink))), { 'data-beat': range(n, function (k) { return k; }).slice(1).join(',') }));
    },
    freeze: function (clip, P, n) {   // L'Hôpital: a 0/0 standoff frozen in ice; each step cracks it, the last one shatters it into motion
      var o = '', ans = lastAnswer(clip), shards = '';
      function block(y, txt, txt2, col) { return el('rect', { x: -44, y: -22, width: 88, height: 44, rx: 8, fill: col, stroke: P.ink, 'stroke-width': 3 }) + el('g', { 'data-off': 1 }, label(0, 9, txt, P.ink, 28, { class: 'mlabel big' })) + el('g', { 'data-on': 1, class: 'm-show' }, label(0, 9, txt2, P.ink, 24, { class: 'mlabel big' })); }
      o += el('g', { class: 'pop', style: '--d:0ms' }, mk('m-top', range(n, function (k) { return k < n ? S_(0, -38) : S_(-70, -50, -14, 0.9); }), el('g', { class: 'fx fx-shiver' }, block(-38, '0', "f′", P.a))) +
        mk('m-bar', range(n, function (k) { return k < n ? S_(0, 0) : S_(0, 0, 0, 0.01, 1, 0); }), el('line', { x1: -56, y1: 0, x2: 56, y2: 0, stroke: P.ink, 'stroke-width': 5 })) +
        mk('m-bot', range(n, function (k) { return k < n ? S_(0, 38) : S_(-70, 36, 12, 0.9); }), el('g', { class: 'fx fx-shiver2' }, block(38, '0', "g′", P.b))));
      for (var i = 0; i < 7; i++) {
        var a0 = i / 7 * Math.PI * 2, cx = Math.cos(a0) * 46, cy = Math.sin(a0) * 46;
        shards += mk('m-shard', range(n, function (k) { return k < n ? S_(cx, cy, 0) : S_(cx * 4, cy * 4 - 30, 140 + i * 30, 0.4, 0.4, 0); }), el('polygon', { points: '-16,-12 18,-6 6,16 -12,10', fill: '#dff6ff', stroke: '#ffffff', 'stroke-width': 1.5, opacity: 0.8 }));
      }
      for (var c = 1; c < n; c++) o += el('g', { 'data-on': c }, el('path', { class: 'm-crack', d: 'M' + (-60 + c * 30) + ' -70 l14 30 l-10 22 l18 26 l-8 30', stroke: '#ffffff', 'stroke-width': 3, fill: 'none' }));
      return el('g', { class: 'fx fx-frost' }, el('rect', { x: -72, y: -78, width: 144, height: 156, rx: 14, fill: '#bfeaff', opacity: 0.35, 'data-off': n })) + shards + o +
        el('g', { 'data-on': n, class: 'm-show' }, el('g', { class: 'fx fx-result' }, label(70, 10, ans ? '→ ' + ans : '→ moves!', P.c, 30, { class: 'mlabel big' })));
    },
    approach: function (clip, P, n) {   // limits: hop closer, closer, closer (each hop half the last) … then SNAP into the hole
      var inf = clip.topic === 'liminf', o = '', ks, tgt = 104;
      if (inf) {
        ks = range(n, function (k) { if (k === n) return S_(128, -30); var f = Math.pow(0.5, k); return S_(-132 + 250 * (1 - f), -30 + 80 * f); });
        o += el('line', { x1: -160, y1: -30, x2: 160, y2: -30, stroke: P.ink, 'stroke-width': 3, 'stroke-dasharray': '10 7' }) + label(150, -44, 'y = L', P.ink, 13);
        var d = 'M-150 62'; for (var x = -140; x <= 150; x += 10) d += ' L' + x + ' ' + r1(-30 + 80 * Math.pow(0.5, (x + 132) / 250 * 5)); o += el('path', { d: d, stroke: P.a, 'stroke-width': 4, fill: 'none', opacity: 0.8 });
      } else {
        ks = range(n, function (k) { return k === n ? S_(tgt, 30, 0) : S_(tgt - 236 * Math.pow(0.5, k), 30, 0); });
        o += el('line', { x1: -160, y1: 50, x2: 160, y2: 50, stroke: P.ink, 'stroke-width': 5 }) +
          el('g', { transform: 'translate(' + tgt + ' 30)' }, el('g', { class: 'fx fx-hole' }, el('circle', { r: 16, fill: 'none', stroke: P.b, 'stroke-width': 4, 'stroke-dasharray': '5 4' }))) + label(tgt, 82, 'x → a', P.ink, 13);
      }
      for (var k = 0; k < n; k++) o += el('g', { 'data-on': k + 1 }, el('circle', { class: 'm-ghost', cx: ks[k][0], cy: ks[k][1], r: 7, fill: P.a, opacity: 0.45 }));
      o += el('g', { class: 'pop', style: '--d:100ms' }, mk('m-runner', ks, el('g', { class: 'fx fx-pace' }, critter(P.a, 15, P.ink)), { 'data-beat': range(n, function (k) { return k; }).slice(1).join(',') }));
      return o + el('g', { 'data-on': n }, el('g', { transform: 'translate(' + ks[n][0] + ' ' + ks[n][1] + ')' }, burst(P.c, 10, 40))) +
        el('g', { 'data-on': n, class: 'm-show' }, label(0, inf ? 40 : -30, 'SNAP!', P.c, 24, { class: 'mlabel big' }));
    },
    rects: function (clip, P, n) {   // Riemann sums / integrals: rectangles rise under the curve, then refine (2 → 4 → 8 → 16), then fill smooth
      var base = 62, W = 260, x0 = -130;
      function hgt(x) { var u = (x - x0) / W; return 46 + 62 * Math.sin(Math.PI * u) + 22 * u; }
      var layers = Math.min(n, 3) + 1, counts = [2, 4, 8, 16], o = '';
      for (var j = 0; j < layers; j++) {
        var c = counts[j], w = W / c, bars = '';
        for (var i = 0; i < c; i++) { var xl = x0 + i * w, hh = hgt(xl); bars += el('rect', { class: 'bar', x: r1(xl), y: r1(base - hh), width: r1(w - (c > 8 ? 0.6 : 1.5)), height: r1(hh), fill: i % 2 ? P.a : P.c, stroke: P.ink, 'stroke-width': c > 8 ? 0.6 : 1.5, style: '--i:' + i }); }
        var on = j === 0 ? 0 : (j === layers - 1 ? j : j), off = j === layers - 1 ? null : j + 1;
        var at = { class: 'lay' }; if (j > 0) at['data-on'] = on; if (off !== null) at['data-off'] = off;
        if (j === 0) at.class = 'lay on0';
        o += el('g', at, bars);
      }
      var d = 'M' + x0 + ' ' + r1(base - hgt(x0)); for (var x = x0; x <= x0 + W; x += 6.5) d += ' L' + r1(x) + ' ' + r1(base - hgt(x));
      return el('g', { 'data-on': n }, el('path', { class: 'fx fx-area', d: d + ' L' + (x0 + W) + ' ' + base + ' L' + x0 + ' ' + base + 'Z', fill: P.b, opacity: 0.75 })) + o +
        el('line', { x1: x0 - 10, y1: base, x2: x0 + W + 10, y2: base, stroke: P.ink, 'stroke-width': 4 }) +
        el('path', { class: 'fx fx-curve', d: d, stroke: P.ink, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round', pathLength: 100 }) +
        el('g', { 'data-on': n, class: 'm-show' }, label(0, -70, lastAnswer(clip) ? '≈ ' + lastAnswer(clip) : 'area!', P.c, 22, { class: 'mlabel big' }));
    },
    slopes: function (clip, P, n) {   // antiderivatives: slope ticks spin, snap to the tangent one third at a time, then the curve draws and slides (+C)
      var r = rng(clip.id.length * 977 + 3), o = '';
      function F(x) { return 30 * Math.sin(x / 48) - x * 0.25; }
      function dF(x) { return (F(x + 1) - F(x - 1)) / 2; }
      for (var i = 0; i < 9; i++) {
        var x = -128 + i * 32, at = Math.max(1, Math.min(n, Math.ceil((i % 3 + 1) * n / 3))), rand = (r() - 0.5) * 300, ang = Math.atan(dF(x)) * 180 / Math.PI;
        o += el('g', { transform: 'translate(' + x + ' ' + r1(F(x)) + ')' }, mk('m-tick', range(n, function (k) { return k < at ? S_(0, 0, rand, 1.3) : S_(0, 0, ang, 1); }), el('line', { x1: -14, y1: 0, x2: 14, y2: 0, stroke: P.a, 'stroke-width': 6, 'stroke-linecap': 'round' }), { 'data-beat': String(at) }));
      }
      var d = 'M-150 ' + r1(F(-150)); for (var xx = -140; xx <= 150; xx += 10) d += ' L' + xx + ' ' + r1(F(xx));
      return el('g', { class: 'pop', style: '--d:0ms' }, o) + el('g', { 'data-on': n }, el('g', { class: 'fx fx-plusc' }, el('path', { class: 'fx fx-draw', d: d, stroke: P.c, 'stroke-width': 5, fill: 'none', pathLength: 100 }))) +
        el('g', { 'data-on': n, class: 'm-show' }, label(110, -60, '+ C', P.c, 26, { class: 'mlabel big' }));
    },
    beam: function (clip, P, n) {   // implicit differentiation / tangent lines: the beam swings wide, homes in, LOCKS onto the tangent and fires
      var R = 62, ax = -45 * Math.PI / 180, px = r1(Math.cos(ax) * R), py = r1(Math.sin(ax) * R), tan = 45;
      var ks = range(n, function (k) { return k === n ? S_(0, 0, tan, 1) : S_(0, 0, tan + 75 * Math.pow(0.5, k) * (k % 2 ? -1 : 1), 0.85); });
      return el('g', { class: 'pop', style: '--d:0ms' }, el('circle', { r: R, fill: 'none', stroke: P.ink, 'stroke-width': 4 })) +
        el('g', { transform: 'translate(' + px + ' ' + py + ')' }, el('g', { class: 'fx fx-swing' }, mk('m-beam', ks, el('g', { class: 'fx fx-fire' }, el('line', { x1: -170, y1: 0, x2: 170, y2: 0, stroke: P.b, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.9 }) + el('circle', { class: 'fx fx-shot', cx: -150, cy: 0, r: 7, fill: P.c })), { 'data-beat': range(n, function (k) { return k; }).slice(1).join(',') })) +
          el('circle', { class: 'fx fx-point', r: 9, fill: P.c, stroke: P.ink, 'stroke-width': 2.5 })) +
        el('g', { 'data-on': n, class: 'm-show' }, label(-10, 98, 'LOCKED: dy/dx', P.c, 16, { class: 'mlabel big' }));
    },
    drop: function (clip, P, n) {   // position / velocity: the object moves by s(t); the arrow is v(t) and visibly grows, shrinks, flips
      var particle = /particle/.test(clip.gen || ''), ks, vs, o = '';
      if (particle) {
        ks = range(n, function (k) { var t = k / n; return S_(-10 + 115 * Math.sin(Math.PI * 1.5 * t), 24); });
        vs = range(n, function (k) { var t = k / n, v = Math.cos(Math.PI * 1.5 * t); return S_(ks[k][0], -8, v >= 0 ? 0 : 180, 0.35 + 1.3 * Math.abs(v), 1); });
        o += el('line', { x1: -150, y1: 44, x2: 150, y2: 44, stroke: P.ink, 'stroke-width': 4 }) + label(-140, 66, 's(t)', P.ink, 13);
      } else {
        ks = range(n, function (k) { var t = k / n; return S_(-110 + 200 * t, -88 - 110 * t + 250 * t * t); });
        vs = range(n, function (k) { var t = k / n, vx = 200, vy = -110 + 500 * t, sp = Math.sqrt(vx * vx + vy * vy); return S_(ks[k][0], ks[k][1], Math.atan2(vy, vx) * 180 / Math.PI, 0.3 + sp / 420, 1); });
        o += el('rect', { x: -150, y: -78, width: 70, height: 10, fill: P.ink }) + el('line', { x1: -160, y1: 62, x2: 160, y2: 62, stroke: P.ink, 'stroke-width': 5 });
        var d = 'M' + ks[0][0] + ' ' + ks[0][1]; for (var i = 1; i <= 20; i++) { var t = i / 20; d += ' L' + r1(-110 + 200 * t) + ' ' + r1(-88 - 110 * t + 250 * t * t); } o += el('path', { d: d, stroke: P.ink, 'stroke-width': 2, 'stroke-dasharray': '3 6', fill: 'none', opacity: 0.6 });
      }
      for (var k = 0; k < n; k++) o += el('g', { 'data-on': k + 1 }, el('circle', { class: 'm-ghost', cx: ks[k][0], cy: ks[k][1], r: 8, fill: P.a, opacity: 0.4 }));
      o += mk('m-vel', vs, el('path', { d: 'M0 0 h40 m-11 -10 l11 10 l-11 10', stroke: P.b, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      o += el('g', { class: 'pop', style: '--d:80ms' }, mk('m-ball', ks, el('g', { class: 'fx fx-teeter' }, el('g', { class: 'fx fx-impact' }, critter(P.a, 14, P.ink))), { 'data-beat': range(n, function (k) { return k; }).slice(1).join(',') }));
      return o + label(particle ? 120 : -60, particle ? -20 : -96, 'v(t)', P.b, 14) + el('g', { 'data-on': n }, el('g', { transform: 'translate(' + ks[n][0] + ' ' + (ks[n][1] + 10) + ')' }, burst(P.c, 9, 34)));
    }
  };
  function metaSVG(clip) {
    var kind = metaKind(clip), P = PAL[clip.world] || PAL.orbit, n = clip.problem.steps.length;
    return el('g', { id: 'prop', class: 'prop meta m-' + kind, 'data-kind': kind, 'data-n': n, 'data-phase': 'setup', transform: 'translate(195 150)' }, el('g', { class: 'prop-body' }, META[kind](clip, P, n)));
  }
  // DOM side (feed.js): move the machine to the state for k solved steps. beat: 'beat' | 'missbeat' | null.
  function applyMotion(root, k, phase, beat) {
    var m = root && root.querySelector('.meta'); if (!m) return null;
    var n = +m.getAttribute('data-n'); k = Math.max(0, Math.min(n, k));
    m.setAttribute('data-phase', phase || (k === 0 ? 'setup' : k >= n ? 'payoff' : 'build')); m.setAttribute('data-k', k);
    m.querySelectorAll('[data-ks]').forEach(function (g) { var ks = JSON.parse(g.getAttribute('data-ks')), s = ks[Math.min(k, ks.length - 1)]; g.style.transform = tf(s); g.style.opacity = s[5]; });
    m.querySelectorAll('[data-on]').forEach(function (g) { g.classList.toggle('on', k >= +g.getAttribute('data-on')); });
    m.querySelectorAll('[data-off]').forEach(function (g) { g.classList.toggle('off', k >= +g.getAttribute('data-off')); });
    if (beat) {
      var hits = beat === 'beat' ? [].filter.call(m.querySelectorAll('[data-beat]'), function (g) { return g.getAttribute('data-beat').split(',').indexOf(String(k)) >= 0; }) : [];
      [m].concat(hits).forEach(function (g) { var c = g === m ? beat : 'hit'; g.classList.remove(c); void g.getBoundingClientRect(); g.classList.add(c); });
    }
    return { kind: m.getAttribute('data-kind'), k: k, n: n, phase: m.getAttribute('data-phase') };
  }

  function sceneSVG(clip) {
    var r = rng((clip.seed || 7) ^ clip.id.length * 2654435761), bg = (BG[clip.world] || BG.orbit)(r);
    var hero = clip.cast.filter(function (c) { return c.role === 'hero'; })[0], ally = clip.cast.filter(function (c) { return c.role === 'ally'; })[0], rival = clip.cast.filter(function (c) { return c.role === 'rival'; })[0];

    return '<svg class="scene-svg w-' + clip.world + '" viewBox="0 0 ' + VW + ' ' + VH + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(clip.worldName) + '"' + '' + '>' +
      bg + metaSVG(clip) +
      (ally ? character(ally, 195, GROUND - 2, 0.6, false) : '') + character(hero, 70, GROUND, 1, false) + character(rival, 320, GROUND, 1, true) + '</svg>';
  }
  return { sceneSVG: sceneSVG, metaSVG: metaSVG, metaKind: metaKind, applyMotion: applyMotion, META_LABEL: META_LABEL, PAL: PAL, GROUND: GROUND, VW: VW, VH: VH, META_KINDS: Object.keys(META), SHAPES: Object.keys(SHAPES), PROPS: Object.keys(PROPS), WORLD_BG: Object.keys(BG) };
});
