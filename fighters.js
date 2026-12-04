/* MATH 138 Fight mode — the 2D fighter roster (spec: specs/ANIMATION-AND-CHARACTERS.md).
   Nine original characters drawn as inline SVG on one shared rig, animated only by fighters.css.
   No image assets, no canvas, no libraries; works from file://. UMD: browser global M138Fighters, or require() in node.

   Rig (local units: feet at 0,0, facing +x; the opponent is mirrored by its placement transform):
     g.fighter.f-<id>[data-clip][data-wu][data-move]
       .fxs  stage-fixed effects (zero line, rectangles, arrows, rings…)   .wx  wind-up effects (Recall Steps only)
       .wu   wind-up layer (anticipation that builds over the timer) > .mv travel > .sq squash/stretch
             > .lgB .lgF legs · hips · .tor torso > .arB back arm · body · .hd head · .awF > .arF front arm · props
   Every animated group sits inside a static wrapper that puts its pivot (hip, shoulder, neck…) at its local origin,
   so CSS only rotates/scales about 0,0 and every rest pose is the identity transform.
   Clips: idle (loop) · punch (chapter signature) · dodge · hit · ko (holds the last frame). Each ≤ 0.9 s (FG.ANIM_MAX_MS). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.M138Fighters = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var IDS = ['player', 'chain', 'relrates', 'signchart', 'optim', 'lhop', 'limgraph', 'limits', 'integrals', 'mock'];
  var CLIPS = ['idle', 'punch', 'dodge', 'hit', 'ko'];
  var MOVES = ['jab', 'hook', 'upper', 'kick'];                     // player punch variants (equipped move anim)
  // The Survey mixes every chapter's signature in final-exam (textbook) order, 2.2 → 5.4: one chapter per punch.
  var EXAM_ORDER = ['limgraph', 'limits', 'chain', 'relrates', 'signchart', 'lhop', 'optim', 'integrals'];
  var SIGNATURE = {
    player: 'Jab-cross: lean back, jab, then a long cross that carries the whole body forward.',
    chain: 'Nested combo: a short inner hit (g) triggers the big outer wrap (f), so f(g(x)).',
    relrates: 'Accelerating charge: the ladder slides and its top drops faster and faster.',
    signchart: 'Sign flip: squashes onto the zero line, flips to the negative side, flips back positive and hooks.',
    optim: 'Climbs a parabola to the peak, holds where f′ = 0, and strikes from the extremum.',
    lhop: 'Frozen at 0/0, then d/dx: the pose differentiates into a double tap.',
    limgraph: 'Rides the curve in from the left and from the right toward the open hole, and lands at the limit, not at the filled dot.',
    limits: 'Approaches by halves (each step smaller), then snaps in to the limit.',
    integrals: 'Three rectangle-slice chops that refine: 1, 2, then 4 slices under the curve.',
    mock: 'Uses each chapter\'s signature in final-exam order, one per punch.'
  };

  // ---------- tiny SVG helpers ----------
  function a(x) { return x ? ' ' + x : ''; }
  function poly(pts, fill, x) { return '<polygon points="' + pts + '" fill="' + fill + '"' + a(x) + '/>'; }
  function circ(cx, cy, r, fill, x) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + a(x) + '/>'; }
  function ell(cx, cy, rx, ry, fill, x) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + a(x) + '/>'; }
  function rect(x, y, w, h, fill, ex) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + a(ex) + '/>'; }
  function path(d, fill, x) { return '<path d="' + d + '" fill="' + fill + '"' + a(x) + '/>'; }
  function line(x1, y1, x2, y2, stroke, w, x) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" stroke-width="' + w + '"' + a(x) + '/>'; }
  function at(x, y, inner, rot) { return '<g transform="translate(' + x + ',' + y + ')' + (rot ? ' rotate(' + rot + ')' : '') + '">' + inner + '</g>'; }
  // an animated part: static wrapper puts the pivot at 0,0, the inner group carries the CSS class
  function joint(cls, x, y, rot, inner) { return at(x, y, '<g class="' + cls + '">' + inner + '</g>', rot); }
  function fx(cls, x, y, inner) { return joint(cls + ' fx', x, y, 0, inner); }
  // upright text even when the fighter is mirrored
  function txt(x, y, s, size, fill, m, weight) {
    return '<g transform="translate(' + x + ',' + y + ')' + (m ? ' scale(-1,1)' : '') + '"><text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-family="ui-rounded,system-ui,-apple-system,Segoe UI,sans-serif" font-size="' + size + '" font-weight="' + (weight || 900) + '" fill="' + fill + '" stroke="rgba(0,0,0,.55)" stroke-width="' + (size > 12 ? 2.4 : 1.6) + '" paint-order="stroke">' + s + '</text></g>';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  var EDGE = 'stroke="rgba(0,0,0,.45)" stroke-width="1.2" stroke-linejoin="round"';
  // limb drawn along +x from its pivot; the glove / hand sits past the end so a scaleX stretch reads as reach
  function arm(len, w, sleeve, glove, gr, extra) {
    return poly('0,' + (-w / 2) + ' ' + len + ',' + (-w * 0.42) + ' ' + len + ',' + (w * 0.42) + ' 0,' + (w / 2), sleeve, EDGE) +
      circ(len + gr * 0.55, 0, gr, glove, EDGE) + (extra || '');
  }
  function leg(len, wt, wb, col, shoe) {
    return poly((-wt / 2) + ',0 ' + (wt / 2) + ',0 ' + (wb / 2) + ',' + len + ' ' + (-wb / 2) + ',' + len, col, EDGE) + ell(3, len - 1, wb / 2 + 4, 3.6, shoe, EDGE);
  }
  function star(r, fill) {
    var p = [], i, k;
    for (i = 0; i < 16; i++) { k = i % 2 ? r * 0.42 : r; p.push((Math.cos(i * Math.PI / 8) * k).toFixed(1) + ',' + (Math.sin(i * Math.PI / 8) * k).toFixed(1)); }
    return poly(p.join(' '), fill, 'stroke="#f97316" stroke-width="1.5"');
  }
  function arrowR(fill) { return poly('-16,-3.5 2,-3.5 2,-9 13,0 2,9 2,3.5 -16,3.5', fill, EDGE); }
  function arrowL(fill) { return poly('16,-3.5 -2,-3.5 -2,-9 -13,0 -2,9 -2,3.5 16,3.5', fill, EDGE); }

  // ---------- chapter effects (shared by each opponent and by The Survey, which mixes them) ----------
  var FX = {
    chain: function (m) {   // nested rings at the target: inner g, then outer f wraps it
      return { stage: fx('x1', 98, -72, circ(0, 0, 9, 'rgba(252,165,165,.25)', 'stroke="#fca5a5" stroke-width="3"') + txt(0, 0, 'g', 11, '#fff', m)) +
        fx('x2', 98, -72, circ(0, 0, 23, 'none', 'stroke="#ef4444" stroke-width="4.5"') + txt(17, -20, 'f', 13, '#fecaca', m) + txt(0, 33, 'f(g(x))', 10, '#fecaca', m, 800)) };
    },
    relrates: function (m) { // speed lines that grow as the charge accelerates
      return { moveB: fx('x2', -26, -52, rect(-26, -16, 22, 3, '#fde68a') + rect(-36, -2, 32, 3, '#fde68a') + rect(-24, 12, 20, 3, '#fde68a') + txt(-14, -28, 'dx/dt', 9, '#fde68a', m, 800)) };
    },
    signchart: function (m) { // the zero line, + above it, − below it
      return { stage: fx('x1', 0, -60, line(-34, 0, 118, 0, '#c4b5fd', 2.5, 'stroke-dasharray="7 5"') + txt(-42, 0, '0', 12, '#c4b5fd', m)) +
        fx('x2', 74, -88, txt(0, 0, '+', 26, '#a3e635', m)) + fx('x3', 74, -32, txt(0, 0, '−', 26, '#f87171', m)) };
    },
    optim: function (m) {    // parabola path and the f′ = 0 tangent at its peak
      return { stage: fx('x1', 0, 0, path('M -6 -50 Q 26 -146 64 -50', 'none', 'stroke="#6ee7b7" stroke-width="2.6" stroke-dasharray="2 5" stroke-linecap="round"')) +
        fx('x2', 27, -98, rect(-17, -1.2, 34, 2.4, '#facc15') + circ(0, 0, 4.5, '#facc15', EDGE) + txt(0, -13, 'f′=0', 11, '#facc15', m)) };
    },
    lhop: function (m) {     // 0/0 over the head, the d/dx flash, f′/g′ after, and the ice that holds the frozen pose
      return { moveF: fx('x3', 0, -56, poly('-21,-62 23,-62 29,-4 25,54 -25,54 -29,-4', 'rgba(125,211,252,.30)', 'stroke="#bae6fd" stroke-width="1.6"') +
          line(-10, -40, 4, -18, '#e0f2fe', 1.2) + line(4, -18, -2, 6, '#e0f2fe', 1.2) + line(12, 10, 20, 30, '#e0f2fe', 1.2)) +
        fx('x1', 6, -114, txt(0, 0, '0/0', 15, '#7dd3fc', m)) + fx('x2', 8, -114, txt(0, 0, 'f′/g′', 14, '#fde047', m)) + fx('x4', 40, -74, txt(0, 0, 'd/dx', 14, '#ffffff', m)) };
    },
    limgraph: function (m) { // a graph with a hole: tracers ride in from both sides; the filled dot f(a) is a decoy
      var cv = 'stroke="#fbcfe8" stroke-width="2.6" stroke-linecap="round"';
      return { stage: fx('x4', 0, 0, path('M 52 -36 Q 80 -40 100 -70', 'none', cv) + path('M 100 -70 Q 120 -100 148 -100', 'none', cv) +
          circ(100, -70, 5.5, '#0b1020', 'stroke="#fbcfe8" stroke-width="2.4"') + txt(118, -62, 'L', 12, '#fbcfe8', m)) +
        fx('x1', 52, -36, circ(0, 0, 4.5, '#f472b6', EDGE)) + fx('x2', 148, -100, circ(0, 0, 4.5, '#f472b6', EDGE)) +
        fx('x3', 100, -40, circ(0, 0, 4.5, '#fbcfe8', EDGE) + txt(14, 0, 'f(a)', 9, '#fbcfe8', m, 800) + line(-6, -6, 6, 6, '#ef4444', 2.4) + line(-6, 6, 6, -6, '#ef4444', 2.4)) +
        fx('x5', 100, -70, circ(0, 0, 13, 'none', 'stroke="#f9a8d4" stroke-width="3.5"') + txt(0, -22, 'lim', 11, '#fff', m)) };
    },
    limits: function (m) {   // arrows squeeze in from both sides of the limit point L
      return { stage: fx('x1', 58, -62, arrowR('#f9a8d4')) + fx('x2', 150, -62, arrowL('#f9a8d4')) + fx('x3', 104, -62, circ(0, 0, 4.5, '#fbcfe8', EDGE) + txt(0, -14, 'L', 12, '#fbcfe8', m)) };
    },
    integrals: function (m) { // the curve and its Riemann rectangles: n = 1, 2, 4 (midpoint heights)
      var b = 'fill="rgba(45,212,191,.35)" stroke="#5eead4" stroke-width="1.6"';
      return { stage: fx('x4', 0, 0, path('M 40 -40 Q 72 -100 104 -56', 'none', 'stroke="#ccfbf1" stroke-width="2.4" stroke-dasharray="5 4"')) +
        fx('x1', 0, 0, rect(40, -74, 64, 74, '', b).replace('fill=""', '') + txt(72, 9, 'n=1', 9, '#ccfbf1', m, 800)) +
        fx('x2', 0, 0, rect(40, -63.5, 32, 63.5, '', b).replace('fill=""', '') + rect(72, -71.5, 32, 71.5, '', b).replace('fill=""', '') + txt(72, 9, 'n=2', 9, '#ccfbf1', m, 800)) +
        fx('x3', 0, 0, [[40, 53.4], [56, 70.4], [72, 74.4], [88, 65.4]].map(function (r) { return rect(r[0], -r[1], 16, r[1], '', b).replace('fill=""', ''); }).join('') + txt(72, 9, 'n=4', 9, '#ccfbf1', m, 800)) };
    }
  };

  // ---------- the roster ----------
  // Each def: H (hip height), hip x for each leg + stance angle, legs, hips, torso back/body/front, shoulders [x,y,guard°],
  // arms, head {x,y,svg}, face/top (head-local, for the hit star and KO stars), fx groups, wind-up fx {x,y,svg}.
  var DEFS = {
    player: function (c, m) {
      var skin = '#f2c6a0', g = c.gloves || '#ef4444', t = c.trunks || '#2563eb', shirt = c.shirt || '#0f172a';
      return {
        H: 38, hipF: 5, hipB: -5, stF: -12, stB: 14,
        legF: leg(38, 11, 8, '#334155', '#e5e7eb'), legB: leg(38, 11, 8, '#1e293b', '#cbd5e1'),
        hips: poly('-13,-47 13,-47 15,-31 -15,-31', t, EDGE) + (c.belt ? rect(-14, -46, 28, 6, c.belt, 'stroke="#78350f" stroke-width="1"') + rect(-3, -45.5, 6, 5, '#fde68a') : ''),
        body: poly('-11,-5 11,-5 15,-36 -15,-36', shirt, EDGE) + poly('-3,-36 7,-36 3,-29', skin) + rect(-9, -22, 20, 2, 'rgba(255,255,255,.12)'),
        shF: [10, -32, -65], shB: [-8, -32, -50],
        armF: arm(16, 7, skin, g, 7.5, rect(14, -4.5, 3, 9, '#fff')), armB: arm(16, 7, skin, g, 7.5),
        head: { x: 1, y: -37, svg: rect(-3, -5, 8, 7, skin) + circ(2, -13, 10.5, skin, EDGE) + circ(-2, -12, 2.6, '#e0a982') +
          poly('-9,-15 -8,-23 -4,-20 -1,-26 3,-21 7,-25 9,-20 13,-18 11,-14 3,-18', '#1f2937') +
          rect(8, -15, 2.6, 3.6, '#111') + rect(9, -7, 4, 1.3, '#7f1d1d') + (c.band ? rect(-8.5, -20, 21.5, 4.5, c.band, EDGE) : '') },
        face: [13, -12], top: [2, -28], shadow: 20
      };
    },
    chain: function (c, m) {    // Knuckles Chainz: wide brawler, chain bandolier, chain-wrapped fists, red mohawk
      var skin = '#8d5a3b', red = c.color || '#ef4444', link = 'fill="none" stroke="#d4d4d8" stroke-width="1.9"', i, chainB = '', dangle = '';
      for (i = 0; i < 6; i++) chainB += ell(-21 + i * 6.2, -35 + i * 6, 3.6, 2.3, 'none', link + ' transform="rotate(45 ' + (-21 + i * 6.2) + ' ' + (-35 + i * 6) + ')"');
      for (i = 0; i < 4; i++) dangle += ell(0, 3 + i * 5.4, 2.2, 3.2, 'none', link);
      return {
        H: 33, hipF: 7, hipB: -7, stF: -14, stB: 16,
        legF: leg(33, 14, 11, '#27272a', '#111'), legB: leg(33, 14, 11, '#18181b', '#0a0a0a'),
        hips: poly('-17,-41 17,-41 19,-25 -19,-25', '#b91c1c', EDGE) + rect(-17, -42, 34, 4, '#111'),
        body: poly('-12,-4 12,-4 25,-38 -25,-38', skin, EDGE) + poly('-12,-4 -4,-4 -13,-38 -25,-38', '#7f1d1d') + poly('5,-4 12,-4 25,-38 14,-38', '#7f1d1d') + chainB,
        shF: [19, -33, -45], shB: [-18, -33, -62],
        armF: arm(18, 12, skin, red, 10.5, ell(17, 0, 3, 7, 'none', link) + joint('cd', 24, 6, 0, dangle)),
        armB: arm(16, 12, skin, '#b91c1c', 10, ell(15, 0, 3, 7, 'none', link)),
        head: { x: 2, y: -38, svg: rect(-5, -5, 11, 7, skin) + rect(-7, -20, 18, 20, skin, 'rx="5" ' + EDGE) + circ(-4, -10, 2.6, '#7a4a2f') +
          poly('-5,-19 -8,-28 -2,-22 0,-32 4,-22 8,-30 8,-19', red, EDGE) + poly('4,-15 12,-13 12,-11 4,-13', '#111') + rect(8, -11, 2.6, 2.2, '#111') + rect(6, -5, 5.5, 1.6, '#3f1d1d') },
        face: [13, -10], top: [2, -32], shadow: 26,
        fx: FX.chain(m),
        wx: { x: 14, y: -116, svg: circ(0, 0, 9, 'rgba(252,165,165,.2)', 'stroke="#fca5a5" stroke-width="3" stroke-dasharray="5 3"') + txt(0, 0, 'g', 11, '#fff', m) }
      };
    },
    relrates: function (c, m) { // Ladder Larry: tall and lanky, hard hat, a long ladder on his back
      var skin = '#e0ac69', denim = '#1e40af', lad = rect(0, -7, 80, 2.4, '#a16207', EDGE) + rect(0, 5, 80, 2.4, '#a16207', EDGE), i;
      for (i = 6; i < 80; i += 10) lad += rect(i, -5, 2.2, 10, '#ca8a04');
      return {
        H: 44, hipF: 5, hipB: -5, stF: -10, stB: 12,
        legF: leg(44, 10, 8, denim, '#78350f'), legB: leg(44, 10, 8, '#1e3a8a', '#713f12'),
        hips: poly('-11,-51 11,-51 12,-40 -12,-40', denim, EDGE),
        back: at(-2, -30, '<g class="wa"><g class="pr">' + lad + '</g></g>', -112),
        body: poly('-11,-4 11,-4 13,-38 -13,-38', '#b45309', EDGE) + rect(-11, -30, 24, 2, '#92400e') + rect(-11, -20, 24, 2, '#92400e') +
          poly('-8,-4 8,-4 8,-25 -8,-25', denim) + rect(-8, -38, 3, 13, denim) + rect(5, -38, 3, 13, denim) + rect(-4, -21, 8, 5, '#1e3a8a') + circ(-6.5, -25, 1.3, '#fde68a') + circ(6.5, -25, 1.3, '#fde68a'),
        shF: [9, -34, -50], shB: [-7, -34, -78],
        armF: arm(18, 6.5, '#b45309', '#a16207', 6.2), armB: arm(18, 6.5, '#92400e', '#854d0e', 6.2),
        head: { x: 1, y: -39, svg: rect(-3, -5, 7, 7, skin) + ell(2, -11, 8.5, 10.5, skin, EDGE) + poly('9,-13 15,-8 9,-7', '#c68642') + rect(5, -6, 8, 2.6, '#78350f') + rect(6, -15, 2.2, 3.2, '#111') +
          path('M -9 -16 Q 2 -33 13 -16 Z', '#f59e0b', EDGE) + rect(-11, -17.5, 28, 3.6, '#d97706', EDGE) + rect(0, -27, 3, 10, '#fbbf24') },
        face: [12, -10], top: [2, -30], shadow: 18,
        fx: FX.relrates(m),
        wx: { x: -16, y: 0, svg: circ(-6, -4, 5, 'rgba(214,211,209,.6)') + circ(-15, -7, 6.5, 'rgba(214,211,209,.45)') + circ(-26, -5, 5, 'rgba(214,211,209,.3)') + txt(-14, -22, 'dy/dt', 9, '#fde68a', m, 800) }
      };
    },
    signchart: function (c, m) { // Sgt. Sign: square drill sergeant, peaked cap, a ± badge on the chest
      var skin = '#c68642', vio = c.color || '#8b5cf6', dark = '#5b21b6';
      return {
        H: 38, hipF: 7, hipB: -7, stF: -6, stB: 6,
        legF: leg(38, 12, 11, '#4c1d95', '#111') + rect(-6, 22, 12, 15, '#111'), legB: leg(38, 12, 11, '#3b0764', '#0a0a0a') + rect(-6, 22, 12, 15, '#0a0a0a'),
        hips: rect(-16, -44, 32, 6, '#111') + rect(-3, -43, 6, 4, '#facc15'),
        body: poly('-15,-2 15,-2 16,-38 -16,-38', vio, EDGE) + poly('-15,-2 -9,-2 -10,-38 -16,-38', dark) + rect(-19, -40, 10, 4.5, '#facc15', EDGE) + rect(9, -40, 10, 4.5, '#facc15', EDGE) +
          rect(-11, -31, 3, 6, '#ef4444') + rect(-7, -31, 3, 6, '#22c55e') + circ(4, -19, 8.5, '#f8fafc', EDGE) +
          joint('sp', 4, -19, 0, txt(0, 0, '+', 15, dark, m)) + fx('sn', 4, -19, txt(0, 0, '−', 15, '#dc2626', m)),
        shF: [14, -34, -80], shB: [-13, -34, -28],
        armF: arm(17, 8, vio, '#f8fafc', 7.5), armB: arm(17, 8, dark, '#e2e8f0', 7.5),
        head: { x: 1, y: -39, svg: rect(-4, -5, 9, 7, skin) + rect(-8, -19, 19, 20, skin, 'rx="3" ' + EDGE) + poly('3,-7 15,-7 14,-3 4,-3', '#1f2937') + rect(7, -13, 3, 2.2, '#111') + rect(5, -16, 7, 1.6, '#1f2937') +
          poly('-11,-18 11,-18 15,-30 -9,-30', dark, EDGE) + rect(-11, -20, 22, 3, '#111') + poly('2,-20 23,-20 25,-15 3,-15', '#111') + circ(3, -25, 2.6, '#facc15') },
        face: [13, -10], top: [2, -33], shadow: 20,
        fx: FX.signchart(m),
        wx: { x: 46, y: -60, svg: line(-30, 0, 34, 0, '#c4b5fd', 2.5, 'stroke-dasharray="7 5"') + txt(0, -16, '±', 22, '#e9d5ff', m) }
      };
    },
    optim: function (c, m) {    // Max Apex: top-heavy V-torso strongman, short legs, tall flat-top
      var skin = '#f1c27d', em = c.color || '#10b981';
      return {
        H: 30, hipF: 7, hipB: -7, stF: -16, stB: 16,
        legF: leg(30, 13, 12, '#064e3b', '#111'), legB: leg(30, 13, 12, '#022c22', '#0a0a0a'),
        hips: poly('-14,-37 14,-37 15,-24 -15,-24', em, EDGE) + rect(-14, -38, 28, 3.5, '#facc15'),
        body: poly('-10,-4 10,-4 29,-44 -29,-44', skin, EDGE) + poly('-10,-4 10,-4 14,-22 -14,-22', em) + poly('-14,-22 -8,-22 -20,-44 -26,-44', em) + poly('8,-22 14,-22 26,-44 20,-44', em) +
          path('M -12 -34 Q 0 -28 12 -34', 'none', 'stroke="#c9975a" stroke-width="1.4"'),
        shF: [23, -41, -60], shB: [-23, -41, -72],
        armF: arm(18, 12, skin, em, 9.5, ell(7, -3, 7, 5.5, skin, EDGE)), armB: arm(18, 12, '#e2b06a', '#059669', 9.5, ell(7, -3, 7, 5.5, '#e2b06a'))
          ,
        head: { x: 0, y: -46, svg: rect(-6, -5, 12, 7, skin) + ell(2, -10, 8, 9.5, skin, EDGE) + rect(-7, -33, 17, 16, '#111', 'rx="1.5"') + rect(6, -12, 2.6, 2.6, '#111') + rect(5, -5, 6, 1.6, '#7c2d12') },
        face: [12, -10], top: [1, -36], shadow: 24,
        fx: FX.optim(m),
        wx: { x: 0, y: 0, svg: path('M -6 -50 Q 26 -146 64 -50', 'none', 'stroke="#6ee7b7" stroke-width="3" pathLength="100" stroke-dasharray="100 200"') }
      };
    },
    lhop: function (c, m) {     // Doc L'Hôpital: tall thin doctor, long lab coat, round glasses, frozen at 0/0
      var skin = '#ffe0bd', sky = c.color || '#0ea5e9', coat = '#f1f5f9';
      return {
        H: 42, hipF: 5, hipB: -5, stF: -8, stB: 8,
        legF: leg(42, 8, 7, '#334155', '#111'), legB: leg(42, 8, 7, '#1e293b', '#0a0a0a'),
        hips: '',
        body: joint('ct', 0, -4, 0, poly('-14,0 15,0 20,24 -20,24', coat, EDGE) + line(0, 2, 0, 23, '#cbd5e1', 1.2)) +
          poly('-11,-38 12,-38 15,-3 -14,-3', coat, EDGE) + poly('-2,-38 7,-38 2,-25', sky) + poly('1,-36 3,-36 4,-22 2,-19 0,-22', '#0369a1') +
          line(-2, -38, -4, -10, '#cbd5e1', 1.2) + rect(-9, -31, 6, 1.6, '#ef4444') + rect(-9, -28.5, 6, 1.6, '#2563eb'),
        shF: [9, -35, -70], shB: [-8, -35, -40],
        armF: arm(17, 6.5, coat, sky, 6.5, rect(15, -4, 2.5, 8, '#cbd5e1')), armB: arm(17, 6.5, '#e2e8f0', '#0284c7', 6.5),
        head: { x: 1, y: -39, svg: rect(-3, -5, 7, 7, skin) + ell(2, -14, 10, 12.5, skin, EDGE) + ell(-7, -12, 4, 5.5, '#e5e7eb') + ell(-5, -19, 3, 3, '#e5e7eb') +
          circ(8, -15, 4.3, 'rgba(186,230,253,.55)', 'stroke="#0f172a" stroke-width="1.7"') + rect(12, -16, 3, 1.4, '#0f172a') + circ(8.5, -15, 1.3, '#0f172a') +
          poly('6,-4 12,-4 9,4', '#e5e7eb') + rect(7, -7, 5, 1.3, '#9a3412') + rect(4, -21, 8, 1.6, '#9ca3af') },
        face: [13, -12], top: [2, -32], shadow: 18,
        fx: FX.lhop(m),
        wx: { x: 0, y: -56, svg: poly('-23,-64 25,-64 31,-4 27,56 -27,56 -31,-4', 'rgba(125,211,252,.45)', 'stroke="#e0f2fe" stroke-width="2"') + txt(6, -70, '0/0', 17, '#bae6fd', m) }
      };
    },
    limgraph: function (c, m) { // Holly Hole: an S-curve body with an open hole in it, a ring bun, and a filled dot that floats off the curve
      var skin = '#f5d0c5', pink = c.color || '#f472b6', dark = '#9d174d';
      return {
        H: 40, hipF: 5, hipB: -5, stF: -12, stB: 12,
        legF: leg(40, 9, 7, '#be185d', '#fdf2f8'), legB: leg(40, 9, 7, dark, '#f5d0fe'),
        hips: poly('-13,-47 13,-47 19,-33 -19,-33', pink, EDGE) + line(-16, -36, 16, -36, '#fbcfe8', 1.2),
        body: path('M 0 -2 C -20 -12, 18 -26, 0 -38', 'none', 'stroke="rgba(0,0,0,.45)" stroke-width="17" stroke-linecap="round"') +
          path('M 0 -2 C -20 -12, 18 -26, 0 -38', 'none', 'stroke="' + pink + '" stroke-width="14" stroke-linecap="round"') +
          path('M 0 -2 C -20 -12, 18 -26, 0 -38', 'none', 'stroke="#fbcfe8" stroke-width="2" stroke-dasharray="3 4"') +
          circ(0, -20, 6.5, '#0b1020', 'stroke="#fdf2f8" stroke-width="2.6"'),
        shF: [6, -34, -60], shB: [-6, -34, -42],
        armF: arm(18, 6, pink, '#fdf2f8', 6.5), armB: arm(18, 6, dark, '#fbcfe8', 6.5),
        head: { x: 0, y: -40, svg: rect(-3, -5, 7, 7, skin) + circ(2, -12, 9, skin, EDGE) + path('M -7 -12 Q -6 -22 4 -22 Q 12 -21 11 -15 Q 3 -18 -7 -12 Z', dark) +
          circ(-6, -25, 6.5, 'none', 'stroke="' + dark + '" stroke-width="4.2"') + rect(6, -14, 2.4, 3, '#111') + rect(6, -7, 5, 1.4, '#9f1239') },
        face: [12, -11], top: [-2, -34], shadow: 18,
        fx: { stage: FX.limgraph(m).stage, moveB: fx('x8', 26, -64, circ(0, 0, 4.5, '#fbcfe8', EDGE) + txt(0, -11, 'f(a)', 8, '#fbcfe8', m, 800)) },
        wx: { x: 0, y: 0, svg: path('M 52 -36 Q 80 -40 100 -70', 'none', 'stroke="#f9a8d4" stroke-width="3" pathLength="100" stroke-dasharray="100 200"') +
          path('M 148 -100 Q 120 -100 100 -70', 'none', 'stroke="#f9a8d4" stroke-width="3" pathLength="100" stroke-dasharray="100 200"') + circ(100, -70, 5.5, '#0b1020', 'stroke="#fbcfe8" stroke-width="2.4"') }
      };
    },
    limits: function (c, m) {   // The Squeeze: hunched masked grappler with very long arms
      var skin = '#a0522d', pink = c.color || '#ec4899', dark = '#9d174d';
      return {
        H: 40, hipF: 6, hipB: -6, stF: -16, stB: 18, lean: 16,
        legF: leg(40, 10, 8, dark, '#111'), legB: leg(40, 10, 8, '#831843', '#0a0a0a'),
        hips: poly('-12,-46 12,-46 13,-36 -13,-36', pink, EDGE),
        body: poly('-10,-3 10,-3 13,-36 -12,-36', pink, EDGE) + poly('-10,-3 -5,-3 -6,-36 -12,-36', dark) + poly('-5,-21 3,-21 3,-25 10,-19 3,-13 3,-17 -5,-17', '#fff'),
        shF: [10, -33, 24], shB: [-9, -33, 40],
        armF: arm(30, 6, skin, dark, 6.5), armB: arm(30, 6, '#8b4513', '#831843', 6.5),
        head: { x: 3, y: -37, svg: rect(-3, -4, 7, 6, skin) + circ(3, -11, 9.8, pink, EDGE) + poly('5,-16 14,-14 13,-10 6,-12', '#fff', EDGE) + rect(-7, -20, 3, 17, dark) + rect(6, -5, 6, 1.6, '#111') },
        face: [13, -11], top: [3, -24], shadow: 20,
        fx: FX.limits(m),
        wx: { x: 104, y: -62, svg: at(-46, 0, arrowR('#f9a8d4')) + at(46, 0, arrowL('#f9a8d4')) + circ(0, 0, 4, '#fbcfe8') }
      };
    },
    integrals: function (c, m) { // Riemann Rex: heavyweight dinosaur, rectangle ridge on his back, thick tail
      var teal = c.color || '#14b8a6', dark = '#0f766e', belly = '#99f6e4', ridge = '', R = [[-25, -28, 10], [-20, -38, 13], [-13, -46, 16], [-5, -51, 18]], i;
      for (i = 0; i < R.length; i++) ridge += joint('r' + (i + 1), R[i][0], R[i][1], 0, rect(-3.2, -R[i][2], 6.4, R[i][2] + 4, '#5eead4', 'stroke="#115e59" stroke-width="1.4"'));
      var claws = poly('6,36 9,40 3,40', '#f8fafc') + poly('11,35 14,39 8,40', '#f8fafc');
      return {
        H: 32, hipF: 9, hipB: -9, stF: -10, stB: 12,
        legF: leg(32, 17, 15, dark, '#134e4a') + claws, legB: leg(32, 17, 15, '#115e59', '#0f3f3a'),
        hips: joint('tl', -16, -36, 0, poly('0,-9 0,11 -52,16', dark, EDGE)) + poly('-20,-42 20,-42 21,-27 -21,-27', '#115e59', EDGE),
        back: ridge,
        body: path('M -22 0 L -27 -28 Q -24 -50 -6 -52 L 14 -50 Q 27 -40 22 0 Z', teal, EDGE) + path('M -4 -2 Q 17 -20 13 -46 Q 24 -30 19 -2 Z', belly) +
          line(8, -10, 18, -12, '#5eead4', 1.2) + line(10, -20, 19, -22, '#5eead4', 1.2) + line(11, -30, 18, -33, '#5eead4', 1.2),
        shF: [16, -40, -30], shB: [-8, -44, -42],
        armF: arm(11, 10, teal, '#115e59', 10.5), armB: arm(11, 10, dark, '#0f3f3a', 10.5),
        head: { x: 8, y: -50, svg: poly('-10,3 -10,-18 4,-27 25,-25 35,-17 35,-6 27,1 4,5', teal, EDGE) + poly('12,-6 15,-1 18,-6 21,-1 24,-6 27,-1 30,-6', '#fff') +
          circ(10, -16, 3.8, '#fff') + circ(11.2, -16, 1.9, '#111') + poly('5,-22 16,-21 15,-19 6,-20', dark) + circ(31, -15, 1.2, '#134e4a') },
        face: [26, -10], top: [8, -30], shadow: 30,
        fx: FX.integrals(m),
        wx: { x: -40, y: 0, svg: [[-30, 22], [-22, 31], [-14, 38], [-6, 43]].map(function (r) { return rect(r[0], -r[1], 8, r[1], 'rgba(45,212,191,.35)', 'stroke="#5eead4" stroke-width="1.4"'); }).join('') }
      };
    },
    mock: function (c, m) {     // The Survey: robed proctor with an exam-paper head, mortarboard and giant pencil
      var robe = '#334155', gold = '#facc15', paper = '#f8fafc', i, bubbles = '';
      for (i = 0; i < 5; i++) bubbles += circ(5, -31 + i * 6.5, 2.3, i === 2 ? '#111' : 'none', 'stroke="#cbd5e1" stroke-width="1.1"');
      var pencil = rect(0, -3.6, 58, 7.2, '#facc15', EDGE) + rect(-8, -3.6, 8, 7.2, '#f472b6', EDGE) + rect(-2, -3.6, 3, 7.2, '#94a3b8') + poly('58,-3.6 69,0 58,3.6', '#fde68a', EDGE) + poly('66,-1.1 69,0 66,1.1', '#111');
      var mix = '', mixB = '', mixF = '';
      EXAM_ORDER.forEach(function (ch) {
        var f = FX[ch](m);
        mix += '<g class="m-grp m-' + ch + '">' + (f.stage || '') + '</g>'; mixB += '<g class="m-grp m-' + ch + '">' + (f.moveB || '') + '</g>'; mixF += '<g class="m-grp m-' + ch + '">' + (f.moveF || '') + '</g>';
      });
      var papers = [['lim', -34, -8], ['d/dx', 34, -14], ['±', -30, 24], ['∫', 32, 20]].map(function (p) { return at(p[1], p[2], rect(-9, -6, 18, 12, paper, EDGE) + txt(0, 0, p[0], 8, '#334155', m, 800).replace('stroke="rgba(0,0,0,.55)"', 'stroke="none"')); }).join('');
      return {
        H: 36, hipF: 6, hipB: -6, stF: -8, stB: 8,
        legF: leg(36, 9, 8, '#1e293b', '#111'), legB: leg(36, 9, 8, '#0f172a', '#0a0a0a'),
        hips: '',
        body: poly('-14,-38 14,-38 26,34 -26,34', robe, EDGE) + poly('-14,-38 -6,-38 -14,34 -26,34', '#1e293b') + rect(-3, -38, 3, 72, gold) + bubbles + poly('-6,-38 6,-38 0,-31', '#64748b'),
        front: at(15, -28, '<g class="wa"><g class="pr">' + pencil + '</g></g>', -78),
        shF: [12, -34, -30], shB: [-11, -34, -62],
        armF: arm(15, 10, robe, '#e2e8f0', 6.5, rect(4, -5, 2, 10, gold) + rect(8, -5, 2, 10, gold)), armB: arm(15, 10, '#1e293b', '#cbd5e1', 6.5),
        head: { x: 1, y: -40, svg: rect(-10, -27, 22, 27, paper, 'rx="2" ' + EDGE) + rect(-7, -21, 16, 1.1, '#cbd5e1') + rect(-7, -9, 16, 1.1, '#cbd5e1') + rect(-7, -5, 12, 1.1, '#cbd5e1') +
          circ(4, -15, 1.9, '#111') + circ(9.5, -15, 1.9, '#111') + path('M 3 -11 Q 7 -13.5 11 -11', 'none', 'stroke="#111" stroke-width="1.4"') + txt(-5, -14, '?', 9, '#ef4444', m) +
          rect(-9, -31, 20, 5, '#111') + poly('-16,-32 3,-38 24,-32 5,-26', '#111', EDGE) + joint('ts', 22, -32, 0, rect(-0.7, 0, 1.4, 12, gold) + rect(-2, 11, 4, 5, gold)) },
        face: [11, -14], top: [3, -42], shadow: 28,
        fx: { stage: mix, moveB: fx('x8', 0, -64, papers) + mixB, moveF: mixF },
        wx: { x: 0, y: -64, svg: papers }
      };
    }
  };

  // ---------- assembly ----------
  function build(def, m) {
    var f = def.fx || {}, H = def.H, hx = def.head.x, hy = def.head.y;
    var gx = hx + def.face[0], gy = -H + hy + def.face[1];          // face position in rig space (dodge whoosh)
    var arF = '<g transform="translate(' + def.shF[0] + ',' + def.shF[1] + ') rotate(' + def.shF[2] + ')"><g class="awF"><g class="arF">' + def.armF + '</g></g></g>';
    var arB = joint('arB', def.shB[0], def.shB[1], def.shB[2], def.armB);
    var head = joint('hd', hx, hy, 0, def.head.svg + fx('gs', def.face[0], def.face[1], star(11, '#fde047')) +
      fx('gk', def.top[0], def.top[1], at(0, 0, star(4, '#fde047')) + at(-11, 3, star(3.4, '#fef08a')) + at(11, 3, star(3.4, '#fef08a')) + ell(0, 2, 13, 4, 'none', 'stroke="#fde68a" stroke-width="1" stroke-dasharray="2 2"')));
    var wx = def.wx ? at(def.wx.x, def.wx.y, '<g class="wx">' + def.wx.svg + '</g>') : '';
    return ell(0, 1, def.shadow || 20, 4, 'rgba(0,0,0,.45)') +
      '<g class="fxs">' + (f.stage || '') + fx('gw', gx - 6, gy, path('M 0 -16 Q -14 0 0 16', 'none', 'stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round"') + path('M 9 -12 Q -3 0 9 12', 'none', 'stroke="#e2e8f0" stroke-width="2" stroke-linecap="round" opacity=".7"')) + '</g>' + wx +
      '<g class="wu"><g class="mv">' + (f.moveB || '') + '<g class="sq">' +
        joint('lgB', def.hipB, -H, def.stB, def.legB) + joint('lgF', def.hipF, -H, def.stF, def.legF) + (def.hips || '') +
        joint('tor', 0, -H, def.lean || 0, (def.back || '') + arB + def.body + head + arF + (def.front || '')) +
      '</g>' + (f.moveF || '') + '</g></g>';
  }

  var mockSeq = 0;
  function resolve(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(DEFS, id) ? id : 'player'; }
  // one fighter group. o: { cls:'p1'|'p2', x, mirror, clip, wu, move, colors (player), color (opponent fallback) }
  function fighter(id, o) {
    o = o || {};
    var rid = resolve(id), clip = CLIPS.indexOf(o.clip) >= 0 ? o.clip : 'idle', move = o.move || '';
    if (rid === 'player' && clip === 'punch' && MOVES.indexOf(move) < 0) move = 'jab';
    if (rid === 'mock' && clip === 'punch' && EXAM_ORDER.indexOf(move) < 0) move = EXAM_ORDER[mockSeq++ % EXAM_ORDER.length];
    var colors = {}, k, src = o.colors || {};
    for (k in src) if (Object.prototype.hasOwnProperty.call(src, k)) colors[k] = src[k];
    if (o.color && !colors.color) colors.color = o.color;
    if (rid !== id) { colors.gloves = colors.gloves || o.color || '#94a3b8'; colors.shirt = o.color || '#475569'; colors.trunks = colors.trunks || '#1e293b'; }
    var m = !!o.mirror;
    return '<g class="fighter f-' + rid + (rid !== id ? ' f-x-' + esc(String(id).replace(/[^\w-]/g, '')) : '') + ' ' + (o.cls || '') + '" data-clip="' + clip + '"' + (o.wu ? ' data-wu="1"' : '') + (move ? ' data-move="' + move + '"' : '') +
      ' transform="translate(' + (o.x || 0) + ',' + (o.y == null ? 168 : o.y) + ')' + (m ? ' scale(-1,1)' : '') + '">' + build(DEFS[rid](colors, m), m) + '</g>';
  }

  // which clip each side plays for a .stage state class ('', 'intro', 'idle', 'dodge', 'hit', 'ko', 'counter-<move>', plus 'windup')
  function clipsFor(state) {
    var s = ' ' + String(state || '') + ' ', r = { p1: 'idle', p2: 'idle', move: '', wu: / windup /.test(s) };
    var c = s.match(/ counter-(\w+) /);
    if (c) { r.p1 = 'punch'; r.p2 = 'hit'; r.move = c[1]; }               // charge-up solved: your counterattack lands
    else if (/ ko /.test(s)) { r.p1 = 'punch'; r.p2 = 'ko'; r.move = 'upper'; } // round won: finisher, opponent falls
    else if (/ hit /.test(s)) { r.p1 = 'hit'; r.p2 = 'punch'; }              // wrong answer / timeout: their signature lands
    else if (/ dodge /.test(s)) { r.p1 = 'dodge'; r.p2 = 'punch'; }          // recall solved: you slip their signature
    return r;
  }

  var FLOOR = '<defs><linearGradient id="flr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#0b1020"/></linearGradient></defs>' +
    '<polygon points="0,150 360,150 360,180 0,180" fill="url(#flr)"/><polygon points="20,150 340,150 360,180 0,180" fill="none" stroke="#334155" stroke-width="1"/>' +
    '<line x1="10" y1="96" x2="350" y2="96" stroke="#475569" stroke-width="2"/><line x1="10" y1="118" x2="350" y2="118" stroke="#475569" stroke-width="2"/>';
  // the whole stage: you (p1, left) versus the opponent (p2, right, mirrored). look = FG.look(S.fight) cosmetics.
  function stage(opp, look, state) {
    opp = opp || {}; look = look || {};
    var c = clipsFor(state);
    var p1 = fighter('player', { cls: 'p1', x: 120, clip: c.p1, move: c.move, colors: { gloves: look.gloves, trunks: look.trunks, band: look.band, belt: look.belt, shirt: '#0f172a' } });
    var p2 = fighter(opp.id || 'mock', { cls: 'p2', x: 240, mirror: true, clip: c.p2, wu: c.wu, color: opp.color });
    return '<svg viewBox="0 0 360 180" class="stagesvg" role="img" aria-label="You versus ' + esc(opp.name || 'opponent') + '">' + FLOOR +
      (c.p2 === 'punch' ? p1 + p2 : p2 + p1) + '</svg>';                   // the attacker draws on top
  }

  return { IDS: IDS, CLIPS: CLIPS, MOVES: MOVES, EXAM_ORDER: EXAM_ORDER, SIGNATURE: SIGNATURE, fighter: fighter, stage: stage, clipsFor: clipsFor, has: function (id) { return !!DEFS[id]; } };
});
