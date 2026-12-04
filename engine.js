/* MATH 138 study game — problem engine (UMD: browser global M138, or require() in node).
   Everything here is practice material (UNOFFICIAL) unless it arrives via problems/official/. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.M138 = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- rng + small helpers ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ri(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function shuffle(r, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function F(n, d) { // normalized fraction {n,d}
    d = d === undefined ? 1 : d;
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d) || 1;
    return { n: n / g, d: d / g };
  }
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function sup(n) { return String(n).split('').map(function (c) { return SUP[c] || c; }).join(''); }
  function sg(n) { return n < 0 ? '−' + (-n) : String(n); }          // signed int with real minus
  function fracText(f, pi) {
    var n = f.n, d = f.d;
    var s;
    if (pi) { // integer multiple of pi only
      var a = Math.abs(n);
      s = (a === 1 ? '' : String(a)) + 'π';
      return (n < 0 ? '−' : '') + s;
    }
    s = d === 1 ? String(Math.abs(n)) : Math.abs(n) + '/' + d;
    return (n < 0 ? '−' : '') + s;
  }
  // polynomial text from [[coef, exp], ...] (descending exp)
  function poly(terms, v) {
    v = v || 'x';
    var out = '';
    terms.forEach(function (t) {
      var c = t[0], e = t[1];
      if (c === 0) return;
      var sign = c < 0 ? '−' : '+';
      var a = Math.abs(c);
      var body;
      if (e === 0) body = String(a);
      else body = (a === 1 ? '' : String(a)) + v + (e === 1 ? '' : sup(e));
      if (out === '') out = (c < 0 ? '−' : '') + body;
      else out += ' ' + sign + ' ' + body;
    });
    return out === '' ? '0' : out;
  }
  function lin(m, p, v) { return poly([[m, 1], [p, 0]], v); }          // m x + p
  function root_(r) { return r === 0 ? 'x' : (r > 0 ? 'x − ' + r : 'x + ' + (-r)); } // x − r
  function wrap(s) { return '(' + s + ')'; }
  function cf(a) { return a === 1 ? '' : String(a); }

  // ---------- topic registry ----------
  var TOPICS = [
    { id: 'lim',      track: 'calc', ch: 'Ch 2', name: 'Limits',                    section: '2.2–2.3' },
    { id: 'liminf',   track: 'calc', ch: 'Ch 2', name: 'Limits at infinity',        section: '2.5' },
    { id: 'power',    track: 'calc', ch: 'Ch 3', name: 'Derivatives of polynomials', section: '2.7, 3.1' },
    { id: 'prodquot', track: 'calc', ch: 'Ch 3', name: 'Product & quotient rules',  section: '3.2' },
    { id: 'trig',     track: 'calc', ch: 'Ch 3', name: 'Trig derivatives',          section: '3.3' },
    { id: 'chain',    track: 'calc', ch: 'Ch 3', name: 'Chain rule',                section: '3.4' },
    { id: 'implicit', track: 'calc', ch: 'Ch 3', name: 'Implicit differentiation',  section: '3.5' },
    { id: 'logder',   track: 'calc', ch: 'Ch 3', name: 'Log derivatives',          section: '3.7' },
    { id: 'relrates', track: 'calc', ch: 'Ch 4', name: 'Related rates',             section: '4.1' },
    { id: 'maxmin',   track: 'calc', ch: 'Ch 4', name: 'Max & min values',          section: '4.2' },
    { id: 'shapes',   track: 'calc', ch: 'Ch 4', name: 'Shapes of curves',          section: '4.3' },
    { id: 'lhop',     track: 'calc', ch: 'Ch 4', name: "L'Hôpital's rule",          section: '4.5' },
    { id: 'optim',    track: 'calc', ch: 'Ch 4', name: 'Optimization',              section: '4.6' },
    { id: 'antider',  track: 'calc', ch: 'Ch 4', name: 'Antiderivatives',           section: '4.8' },
    { id: 'riemann',  track: 'calc', ch: 'Ch 5', name: 'Areas & Riemann sums',      section: '5.1–5.2' },
    { id: 'defint',   track: 'calc', ch: 'Ch 5', name: 'Definite integrals & FTC',  section: '5.3–5.4' },
    // Bonus discrete pack: NOT what Canvas shows for MATH 138 (calculus) — included because it was requested.
    { id: 'sets',     track: 'disc', ch: 'Bonus', name: 'Sets',                     section: 'discrete' },
    { id: 'logic',    track: 'disc', ch: 'Bonus', name: 'Logic & truth tables',     section: 'discrete' },
    { id: 'counting', track: 'disc', ch: 'Bonus', name: 'Counting',                 section: 'discrete' },
    { id: 'prob',     track: 'disc', ch: 'Bonus', name: 'Probability',              section: 'discrete' }
  ];

  var G = {}; // generators: G[topic](level, r) -> raw item

  // Common shape returned by generators:
  // { prompt, ansFrac:{n,d}, pi?:bool, hints:[..], explain, meta }
  // or MC: { prompt, choices:[text..], correct:index, hints, explain, meta }

  // ===== CALCULUS =====
  G.lim = function (L, r) {
    if (L === 1) {
      var m = ri(r, 1, 3), n = ri(r, -5, 5), k = ri(r, -6, 6), a = ri(r, -3, 3);
      var ans = m * a * a + n * a + k;
      return { prompt: 'Evaluate  lim (x→' + sg(a) + ')  (' + poly([[m, 2], [n, 1], [k, 0]]) + ')',
        ansFrac: F(ans), hints: ['Polynomials are continuous, so you can just substitute x = ' + sg(a) + '.',
          'Compute ' + m + '·(' + sg(a) + ')² + (' + n + ')·(' + sg(a) + ') + (' + k + ').'],
        explain: 'Direct substitution: ' + m + '(' + sg(a) + ')² + ' + sg(n) + '(' + sg(a) + ') + ' + sg(k) + ' = ' + ans + '.',
        meta: { gen: 'lim1', m: m, n: n, k: k, a: a } };
    }
    if (L === 2) {
      var rr = ri(r, -4, 4), s; do { s = ri(r, -4, 4); } while (s === rr);
      return { prompt: 'Evaluate  lim (x→' + sg(rr) + ')  (' + poly([[1, 2], [-(rr + s), 1], [rr * s, 0]]) + ') / (' + root_(rr) + ')',
        ansFrac: F(rr - s), hints: ['Substituting gives 0/0, so factor the numerator.',
          'The numerator factors as (' + root_(rr) + ')(' + root_(s) + '). Cancel (' + root_(rr) + '), then substitute x = ' + sg(rr) + '.'],
        explain: 'Numerator = (' + root_(rr) + ')(' + root_(s) + '). After cancelling, the limit is (x ' + (s < 0 ? '+ ' + (-s) : '− ' + s) + ') at x = ' + sg(rr) + ', i.e. ' + sg(rr - s) + '.',
        meta: { gen: 'lim2', r: rr, s: s } };
    }
    var k2 = ri(r, 1, 6);
    return { prompt: 'Evaluate  lim (x→0)  (√(x + ' + (k2 * k2) + ') − ' + k2 + ') / x',
      ansFrac: F(1, 2 * k2), hints: ['0/0 with a square root: multiply top and bottom by the conjugate, √(x + ' + (k2 * k2) + ') + ' + k2 + '.',
        'The numerator becomes x, which cancels with the denominator x. Then substitute x = 0 into 1/(√(x+' + (k2 * k2) + ') + ' + k2 + ').'],
      explain: 'Multiply by the conjugate: top = (x + ' + (k2 * k2) + ') − ' + (k2 * k2) + ' = x. So the limit is 1/(√' + (k2 * k2) + ' + ' + k2 + ') = 1/' + (2 * k2) + '.',
      meta: { gen: 'lim3', k: k2 } };
  };

  G.liminf = function (L, r) {
    if (L === 1) {
      var a = ri(r, 1, 5), d = ri(r, 1, 5), b = ri(r, -5, 5), c = ri(r, -5, 5), e = ri(r, -5, 5), f = ri(r, -5, 5);
      return { prompt: 'Evaluate  lim (x→∞)  (' + poly([[a, 2], [b, 1], [c, 0]]) + ') / (' + poly([[d, 2], [e, 1], [f, 0]]) + ')',
        ansFrac: F(a, d), hints: ['Divide every term by the highest power of x in the denominator (x²).',
          'Terms like b/x and c/x² go to 0, leaving ' + a + '/' + d + '.'],
        explain: 'Same degree on top and bottom, so the limit is the ratio of leading coefficients: ' + a + '/' + d + ' = ' + fracText(F(a, d)) + '.',
        meta: { gen: 'liminf1', a: a, b: b, c: c, d: d, e: e, f: f } };
    }
    if (L === 2) {
      var a2 = ri(r, 1, 7), b2 = ri(r, -5, 5), k = ri(r, 1, 4), c2 = ri(r, 1, 9);
      return { prompt: 'Evaluate  lim (x→∞)  (' + lin(a2, b2) + ') / √(' + poly([[k * k, 2], [c2, 0]]) + ')',
        ansFrac: F(a2, k), hints: ['For large positive x, √(' + (k * k) + 'x² + ' + c2 + ') behaves like √(' + (k * k) + 'x²) = ' + k + 'x.',
          'So the ratio behaves like ' + a2 + 'x / ' + k + 'x = ' + a2 + '/' + k + '.'],
        explain: 'Divide top and bottom by x (x > 0, so x = √x²). Denominator → √' + (k * k) + ' = ' + k + '. Top → ' + a2 + '. Limit = ' + fracText(F(a2, k)) + '.',
        meta: { gen: 'liminf2', a: a2, b: b2, k: k, c: c2 } };
    }
    var a3 = ri(r, 2, 10);
    return { prompt: 'Evaluate  lim (x→∞)  (√(x² + ' + a3 + 'x) − x)',
      ansFrac: F(a3, 2), hints: ['∞ − ∞: multiply by the conjugate (√(x² + ' + a3 + 'x) + x) over itself.',
        'The numerator becomes ' + a3 + 'x. Divide top and bottom by x: ' + a3 + '/(√(1 + ' + a3 + '/x) + 1).'],
      explain: 'Conjugate gives ' + a3 + 'x / (√(x²+' + a3 + 'x) + x) = ' + a3 + '/(√(1+' + a3 + '/x) + 1) → ' + a3 + '/2.',
      meta: { gen: 'liminf3', a: a3 } };
  };

  G.power = function (L, r) {
    if (L === 1) {
      var a = ri(r, 1, 5), b = ri(r, -6, 6), c = ri(r, -5, 5), x0 = ri(r, -3, 4);
      return { prompt: 'f(x) = ' + poly([[a, 2], [b, 1], [c, 0]]) + '.  Find f′(' + sg(x0) + ').',
        ansFrac: F(2 * a * x0 + b), hints: ['Power rule: d/dx xⁿ = n·xⁿ⁻¹. Constants differentiate to 0.',
          'f′(x) = ' + poly([[2 * a, 1], [b, 0]]) + '. Now plug in x = ' + sg(x0) + '.'],
        explain: 'f′(x) = ' + poly([[2 * a, 1], [b, 0]]) + ', so f′(' + sg(x0) + ') = ' + (2 * a * x0 + b) + '.',
        meta: { gen: 'power1', a: a, b: b, c: c, x0: x0 } };
    }
    if (L === 2) {
      var a2 = ri(r, 1, 4), b2 = ri(r, -4, 4), c2 = ri(r, -6, 6), d2 = ri(r, -5, 5), x1 = ri(r, -2, 3);
      var v = 3 * a2 * x1 * x1 + 2 * b2 * x1 + c2;
      return { prompt: 'f(x) = ' + poly([[a2, 3], [b2, 2], [c2, 1], [d2, 0]]) + '.  Find f′(' + sg(x1) + ').',
        ansFrac: F(v), hints: ['Differentiate each term with the power rule.',
          'f′(x) = ' + poly([[3 * a2, 2], [2 * b2, 1], [c2, 0]]) + '.'],
        explain: 'f′(x) = ' + poly([[3 * a2, 2], [2 * b2, 1], [c2, 0]]) + ', and at x = ' + sg(x1) + ' that is ' + v + '.',
        meta: { gen: 'power2', a: a2, b: b2, c: c2, d: d2, x0: x1 } };
    }
    var a3 = ri(r, 1, 3), b3 = ri(r, 1, 7), x2 = pick(r, [1, 4, 9]), s = Math.sqrt(x2);
    var fr = F(3 * a3 * x2 * x2 * 2 * s + b3, 2 * s); // (3a·x0²·2s + b)/(2s)
    return { prompt: 'f(x) = ' + cf(a3) + 'x³ + ' + cf(b3) + '√x.  Find f′(' + x2 + ').',
      ansFrac: fr, hints: ['Rewrite √x as x^(1/2). Then d/dx x^(1/2) = (1/2)x^(−1/2) = 1/(2√x).',
        'f′(x) = ' + (3 * a3) + 'x² + ' + b3 + '/(2√x). Plug in x = ' + x2 + '.'],
      explain: 'f′(x) = ' + (3 * a3) + 'x² + ' + b3 + '/(2√x). At x = ' + x2 + ': ' + (3 * a3 * x2 * x2) + ' + ' + b3 + '/' + (2 * s) + ' = ' + fracText(fr) + '.',
      meta: { gen: 'power3', a: a3, b: b3, x0: x2 } };
  };


  G.logder = function (L, r) {
    if (L === 1) {
      var a = ri(r, 1, 4), x0 = ri(r, 1, 4), b = ri(r, -a * x0 + 1, 6), u = a * x0 + b;
      return { prompt: 'f(x) = ln(' + lin(a, b) + ').  Find f′(' + x0 + ').',
        ansFrac: F(a, u), hints: ['d/dx ln(u) = u′/u. Here u = ' + lin(a, b) + ' and u′ = ' + a + '.',
          'At x = ' + x0 + ', u = ' + u + ', so f′(' + x0 + ') = ' + a + '/' + u + '.'],
        explain: 'f′(x) = ' + a + '/(' + lin(a, b) + '). At x = ' + x0 + ' that is ' + a + '/' + u + ' = ' + fracText(F(a, u)) + '.',
        meta: { gen: 'ld1', a: a, b: b, x0: x0 } };
    }
    if (L === 2) {
      var a2 = ri(r, 1, 4), b2 = ri(r, 1, 6), x1 = pick(r, [-3, -2, -1, 1, 2, 3]), u2 = a2 * x1 * x1 + b2;
      return { prompt: 'f(x) = ln(' + poly([[a2, 2], [b2, 0]]) + ').  Find f′(' + sg(x1) + ').',
        ansFrac: F(2 * a2 * x1, u2), hints: ['d/dx ln(u) = u′/u, with u = ' + poly([[a2, 2], [b2, 0]]) + ' and u′ = ' + (2 * a2) + 'x.',
          'At x = ' + sg(x1) + ': u′ = ' + (2 * a2 * x1) + ' and u = ' + u2 + '.'],
        explain: 'f′(x) = ' + (2 * a2) + 'x/(' + poly([[a2, 2], [b2, 0]]) + '). At x = ' + sg(x1) + ': ' + sg(2 * a2 * x1) + '/' + u2 + ' = ' + fracText(F(2 * a2 * x1, u2)) + '.',
        meta: { gen: 'ld2', a: a2, b: b2, x0: x1 } };
    }
    var a3 = ri(r, 1, 3), b3 = ri(r, -3, 4), x2 = ri(r, 1, 3), c3, u3;
    do { c3 = ri(r, -5, 9); u3 = a3 * x2 * x2 * x2 + b3 * x2 + c3; } while (u3 <= 0);
    var up = 3 * a3 * x2 * x2 + b3;
    return { prompt: 'f(x) = ln(' + poly([[a3, 3], [b3, 1], [c3, 0]]) + ').  Find f′(' + x2 + ').',
      ansFrac: F(up, u3), hints: ['d/dx ln(u) = u′/u. First differentiate u = ' + poly([[a3, 3], [b3, 1], [c3, 0]]) + '.',
        'u′ = ' + poly([[3 * a3, 2], [b3, 0]]) + ' = ' + up + ' at x = ' + x2 + ', and u(' + x2 + ') = ' + u3 + '.'],
      explain: 'f′(x) = u′/u = (' + poly([[3 * a3, 2], [b3, 0]]) + ')/(' + poly([[a3, 3], [b3, 1], [c3, 0]]) + '). At x = ' + x2 + ': ' + sg(up) + '/' + u3 + ' = ' + fracText(F(up, u3)) + '.',
      meta: { gen: 'ld3', a: a3, b: b3, c: c3, x0: x2 } };
  };

  G.prodquot = function (L, r) {
    if (L === 1) {
      var m = ri(r, 1, 3), p = ri(r, -4, 4), n = ri(r, 1, 3), q = ri(r, -4, 4), x0 = ri(r, -2, 3);
      var v = m * (n * x0 + q) + n * (m * x0 + p);
      return { prompt: 'f(x) = (' + lin(m, p) + ')(' + lin(n, q) + ').  Find f′(' + sg(x0) + ').',
        ansFrac: F(v), hints: ["Product rule: (uv)′ = u′v + uv′.",
          'u = ' + lin(m, p) + ', u′ = ' + m + ';  v = ' + lin(n, q) + ', v′ = ' + n + '. Evaluate each piece at x = ' + sg(x0) + '.'],
        explain: 'f′ = ' + m + '(' + lin(n, q) + ') + (' + lin(m, p) + ')·' + n + '. At x = ' + sg(x0) + ': ' + m + '·' + (n * x0 + q) + ' + ' + (m * x0 + p) + '·' + n + ' = ' + v + '.',
        meta: { gen: 'pq1', m: m, p: p, n: n, q: q, x0: x0 } };
    }
    if (L === 2) {
      var a, b, c, d, x1, den;
      do { a = ri(r, 1, 4); b = ri(r, -4, 4); c = ri(r, 1, 3); d = ri(r, -4, 4); x1 = ri(r, -2, 3); den = c * x1 + d; } while (den === 0);
      var fr = F(a * d - b * c, den * den);
      return { prompt: 'f(x) = (' + lin(a, b) + ') / (' + lin(c, d) + ').  Find f′(' + sg(x1) + ').',
        ansFrac: fr, hints: ["Quotient rule: (u/v)′ = (u′v − uv′) / v².",
          'u′ = ' + a + ', v′ = ' + c + '. The numerator simplifies to ' + a + '·' + d + ' − ' + sg(b) + '·' + c + ' = ' + (a * d - b * c) + ' (a constant).'],
        explain: 'f′(x) = (' + a + '(' + lin(c, d) + ') − ' + c + '(' + lin(a, b) + ')) / (' + lin(c, d) + ')² = ' + (a * d - b * c) + ' / (' + lin(c, d) + ')². At x = ' + sg(x1) + ' the denominator is ' + den + '² = ' + (den * den) + '.',
        meta: { gen: 'pq2', a: a, b: b, c: c, d: d, x0: x1 } };
    }
    var p3 = ri(r, -4, 4), k = ri(r, -3, 3), x2;
    do { x2 = ri(r, -3, 4); } while (x2 === k);
    var num = 2 * x2 * (x2 - k) - (x2 * x2 + p3), dd = (x2 - k) * (x2 - k);
    return { prompt: 'f(x) = (' + poly([[1, 2], [p3, 0]]) + ') / (' + root_(k) + ').  Find f′(' + sg(x2) + ').',
      ansFrac: F(num, dd), hints: ['Quotient rule with u = ' + poly([[1, 2], [p3, 0]]) + ' and v = ' + root_(k) + '.',
        'f′ = (2x·(' + root_(k) + ') − (' + poly([[1, 2], [p3, 0]]) + ')·1) / (' + root_(k) + ')². Plug in x = ' + sg(x2) + '.'],
      explain: 'Numerator at x = ' + sg(x2) + ': 2·' + sg(x2) + '·' + (x2 - k) + ' − ' + (x2 * x2 + p3) + ' = ' + num + '. Denominator: ' + (x2 - k) + '² = ' + dd + '. So f′ = ' + fracText(F(num, dd)) + '.',
      meta: { gen: 'pq3', p: p3, k: k, x0: x2 } };
  };

  G.trig = function (L, r) {
    var base = pick(r, ['sin', 'cos', 'tan']);
    var innerTxt, coef, innerF, coefF, innerDeriv;
    if (L === 1) { innerTxt = 'x'; coef = ''; innerF = function (x) { return x; }; coefF = function () { return 1; }; }
    else if (L === 2) { var a = ri(r, 2, 5); innerTxt = a + 'x'; coef = String(a); innerF = function (x) { return a * x; }; coefF = function () { return a; }; }
    else { innerTxt = 'x²'; coef = '2x'; innerF = function (x) { return x * x; }; coefF = function (x) { return 2 * x; }; }
    var fnB = { sin: Math.sin, cos: Math.cos, tan: Math.tan };
    var templ = [
      { t: coef + 'cos(' + innerTxt + ')', f: function (x) { return coefF(x) * Math.cos(innerF(x)); }, k: 'cos' },
      { t: '−' + coef + 'cos(' + innerTxt + ')', f: function (x) { return -coefF(x) * Math.cos(innerF(x)); }, k: '-cos' },
      { t: coef + 'sin(' + innerTxt + ')', f: function (x) { return coefF(x) * Math.sin(innerF(x)); }, k: 'sin' },
      { t: '−' + coef + 'sin(' + innerTxt + ')', f: function (x) { return -coefF(x) * Math.sin(innerF(x)); }, k: '-sin' },
      { t: coef + 'sec²(' + innerTxt + ')', f: function (x) { var c = Math.cos(innerF(x)); return coefF(x) / (c * c); }, k: 'sec2' }
    ];
    if (coef !== '') {
      templ.push({ t: 'cos(' + innerTxt + ')', f: function (x) { return Math.cos(innerF(x)); }, k: 'cos0' });
      templ.push({ t: '−sin(' + innerTxt + ')', f: function (x) { return -Math.sin(innerF(x)); }, k: '-sin0' });
      templ.push({ t: 'sec²(' + innerTxt + ')', f: function (x) { var c = Math.cos(innerF(x)); return 1 / (c * c); }, k: 'sec20' });
    }
    var correctKey = { sin: 'cos', cos: '-sin', tan: 'sec2' }[base];
    var correct = templ.filter(function (t) { return t.k === correctKey; })[0];
    var others = shuffle(r, templ.filter(function (t) { return t.k !== correctKey; })).slice(0, 3);
    var all = shuffle(r, [correct].concat(others));
    var chainNote = L === 1 ? 'Recall: (sin x)′ = cos x, (cos x)′ = −sin x, (tan x)′ = sec² x.'
      : 'Differentiate the outer trig function, keep the inside, then multiply by the derivative of the inside (' + innerTxt + ')′ = ' + coef + '.';
    return { prompt: 'Which is  d/dx [ ' + base + '(' + innerTxt + ') ] ?',
      choices: all.map(function (t) { return t.t; }), correct: all.indexOf(correct),
      hints: [chainNote, 'Outer derivative: ' + (base === 'sin' ? 'cos' : base === 'cos' ? '−sin' : 'sec²') + '(' + innerTxt + ')' + (coef ? '; inner derivative: ' + coef : '') + '.'],
      explain: 'd/dx ' + base + '(' + innerTxt + ') = ' + correct.t + '.',
      meta: { gen: 'trig', base: base, inner: innerF, fns: all.map(function (t) { return t.f; }), f: function (x) { return fnB[base](innerF(x)); }, correctIndex: all.indexOf(correct) } };
  };

  G.chain = function (L, r) {
    if (L === 1) {
      var m = ri(r, 1, 3), q = ri(r, -3, 3), n = ri(r, 2, 4), x0 = ri(r, -2, 2);
      var inner = m * x0 + q;
      return { prompt: 'f(x) = (' + lin(m, q) + ')' + sup(n) + '.  Find f′(' + sg(x0) + ').',
        ansFrac: F(n * m * Math.pow(inner, n - 1)), hints: ['Chain rule: d/dx [g(x)ⁿ] = n·g(x)ⁿ⁻¹·g′(x).',
          'Here g = ' + lin(m, q) + ', g′ = ' + m + '. At x = ' + sg(x0) + ', g = ' + inner + '.'],
        explain: 'f′(x) = ' + n + '(' + lin(m, q) + ')' + sup(n - 1) + '·' + m + '. At x = ' + sg(x0) + ': ' + n + '·' + sg(inner) + sup(n - 1) + '·' + m + ' = ' + (n * m * Math.pow(inner, n - 1)) + '.',
        meta: { gen: 'chain1', m: m, q: q, n: n, x0: x0 } };
    }
    if (L === 2) {
      var a = ri(r, 1, 3), x1 = ri(r, 1, 4), k = ri(r, 1, 6), b = k * k - a * x1 * x1;
      return { prompt: 'f(x) = √(' + poly([[a, 2], [b, 0]]) + ').  Find f′(' + x1 + ').',
        ansFrac: F(a * x1, k), hints: ['Write f = (inside)^(1/2): f′ = (1/2)(inside)^(−1/2)·(inside)′ = (inside)′ / (2√inside).',
          'inside = ' + poly([[a, 2], [b, 0]]) + ', which equals ' + (k * k) + ' at x = ' + x1 + '; (inside)′ = ' + (2 * a) + 'x.'],
        explain: 'f′(x) = ' + (2 * a) + 'x / (2√(' + poly([[a, 2], [b, 0]]) + ')) = ' + a + 'x/√(…). At x = ' + x1 + ': ' + (a * x1) + '/√' + (k * k) + ' = ' + fracText(F(a * x1, k)) + '.',
        meta: { gen: 'chain2', a: a, b: b, x0: x1 } };
    }
    var p, n3 = ri(r, 2, 3), x2 = pick(r, [-2, -1, 1, 2]), g;
    do { p = ri(r, -3, 3); g = x2 * x2 + p; } while (g === 0);
    return { prompt: 'f(x) = (' + poly([[1, 2], [p, 0]]) + ')' + sup(n3) + '.  Find f′(' + sg(x2) + ').',
      ansFrac: F(n3 * Math.pow(g, n3 - 1) * 2 * x2), hints: ['Outer: power n. Inner: ' + poly([[1, 2], [p, 0]]) + ', whose derivative is 2x.',
        'f′(x) = ' + n3 + '(' + poly([[1, 2], [p, 0]]) + ')' + sup(n3 - 1) + '·2x. At x = ' + sg(x2) + ', the inside equals ' + g + '.'],
      explain: 'f′ = ' + n3 + '·' + sg(g) + sup(n3 - 1) + '·(2·' + sg(x2) + ') = ' + (n3 * Math.pow(g, n3 - 1) * 2 * x2) + '.',
      meta: { gen: 'chain3', p: p, n: n3, x0: x2 } };
  };

  G.implicit = function (L, r) {
    if (L === 1) {
      var pts = [[3, 4], [4, 3], [-3, 4], [3, -4], [5, 12], [-5, 12], [12, 5], [6, 8], [8, 6], [-8, 6], [8, 15], [15, 8], [-4, -3]];
      var pt = pick(r, pts), x0 = pt[0], y0 = pt[1], R2 = x0 * x0 + y0 * y0;
      return { prompt: 'x² + y² = ' + R2 + '.  Find dy/dx at the point (' + sg(x0) + ', ' + sg(y0) + ').',
        ansFrac: F(-x0, y0), hints: ['Differentiate both sides with respect to x: 2x + 2y·(dy/dx) = 0.',
          'Solve: dy/dx = −x/y. Then plug in x = ' + sg(x0) + ', y = ' + sg(y0) + '.'],
        explain: '2x + 2y y′ = 0 ⇒ y′ = −x/y = −(' + sg(x0) + ')/(' + sg(y0) + ') = ' + fracText(F(-x0, y0)) + '.',
        meta: { gen: 'imp1', x0: x0, y0: y0 } };
    }
    if (L === 2) {
      var x1 = pick(r, [-4, -3, -2, -1, 1, 2, 3, 4]), y1 = pick(r, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6]);
      return { prompt: 'xy = ' + sg(x1 * y1) + '.  Find dy/dx at the point (' + sg(x1) + ', ' + sg(y1) + ').',
        ansFrac: F(-y1, x1), hints: ['Product rule on xy: d/dx[xy] = 1·y + x·(dy/dx). The right side is a constant.',
          'y + x·y′ = 0 ⇒ y′ = −y/x.'],
        explain: 'y + x y′ = 0 ⇒ y′ = −y/x = −(' + sg(y1) + ')/(' + sg(x1) + ') = ' + fracText(F(-y1, x1)) + '.',
        meta: { gen: 'imp2', x0: x1, y0: y1 } };
    }
    var x2 = pick(r, [-3, -2, -1, 1, 2, 3]), y2 = ri(r, -4, 4), c = x2 * x2 + x2 * y2;
    return { prompt: 'x² + xy = ' + c + '.  Find dy/dx at the point (' + sg(x2) + ', ' + sg(y2) + ').',
      ansFrac: F(-(2 * x2 + y2), x2), hints: ['Differentiate: 2x + (y + x·y′) = 0 (product rule on xy).',
        'Solve for y′: y′ = −(2x + y)/x. Then substitute.'],
      explain: '2x + y + x y′ = 0 ⇒ y′ = −(2x + y)/x = −(' + (2 * x2 + y2) + ')/(' + sg(x2) + ') = ' + fracText(F(-(2 * x2 + y2), x2)) + '.',
      meta: { gen: 'imp3', x0: x2, y0: y2, c: c } };
  };

  G.relrates = function (L, r) {
    if (L === 1) {
      var Lg = ri(r, 4, 15), W = ri(r, 2, 9), v = ri(r, 1, 5);
      return { prompt: 'A rectangle has a fixed width of ' + W + ' cm. Its length (currently ' + Lg + ' cm) is increasing at ' + v + ' cm/s. How fast is its area increasing, in cm²/s?',
        ansFrac: F(W * v), hints: ['A = L·W. Differentiate with respect to time t.',
          'W is constant, so dA/dt = W·(dL/dt) = ' + W + '·' + v + '. (The current length doesn\'t matter here.)'],
        explain: 'A = LW ⇒ dA/dt = W·dL/dt = ' + W + '·' + v + ' = ' + (W * v) + ' cm²/s.',
        meta: { gen: 'rr1', L: Lg, W: W, v: v } };
    }
    if (L === 2) {
      var L2 = ri(r, 4, 15), W2 = ri(r, 3, 12), v2 = ri(r, 1, 5), w2 = ri(r, 1, 4), dec = r() < 0.5 ? -1 : 1;
      var wv = dec * w2, ans = W2 * v2 + L2 * wv;
      return { prompt: 'A rectangle\'s length is ' + L2 + ' cm and increasing at ' + v2 + ' cm/s. Its width is ' + W2 + ' cm and ' + (dec < 0 ? 'decreasing' : 'increasing') + ' at ' + w2 + ' cm/s. How fast is the area changing, in cm²/s? (Use a negative number if it\'s shrinking.)',
        ansFrac: F(ans), hints: ['A = L·W, so dA/dt = (dL/dt)·W + L·(dW/dt) (product rule).',
          'dL/dt = ' + v2 + ', dW/dt = ' + sg(wv) + '. So dA/dt = ' + v2 + '·' + W2 + ' + ' + L2 + '·(' + sg(wv) + ').'],
        explain: 'dA/dt = ' + v2 + '·' + W2 + ' + ' + L2 + '·(' + sg(wv) + ') = ' + ans + ' cm²/s.',
        meta: { gen: 'rr2', L: L2, W: W2, v: v2, w: wv } };
    }
    if (r() < 0.5) {
      var R = ri(r, 2, 12), vr = ri(r, 1, 4);
      return { prompt: 'The radius of a circle grows at ' + vr + ' cm/s. How fast is the area growing when r = ' + R + ' cm? Give your answer as a multiple of π (e.g. 12π).',
        ansFrac: F(2 * R * vr), pi: true, hints: ['A = πr², so dA/dt = 2πr·(dr/dt).',
          'Plug in r = ' + R + ', dr/dt = ' + vr + ': 2π·' + R + '·' + vr + '.'],
        explain: 'dA/dt = 2πr·dr/dt = 2π·' + R + '·' + vr + ' = ' + (2 * R * vr) + 'π cm²/s.',
        meta: { gen: 'rr3c', R: R, v: vr } };
    }
    var tri = pick(r, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]);
    var vx = ri(r, 1, 4);
    return { prompt: 'A ' + tri[2] + '-ft ladder leans against a vertical wall. The bottom slides away from the wall at ' + vx + ' ft/s. How fast is the top sliding down the wall (ft/s) at the moment the bottom is ' + tri[0] + ' ft from the wall? Give dy/dt (negative means moving down).',
      ansFrac: F(-tri[0] * vx, tri[1]), hints: ['x² + y² = ' + (tri[2] * tri[2]) + '. Differentiate with respect to t: 2x·x′ + 2y·y′ = 0.',
        'At that moment y = √(' + (tri[2] * tri[2]) + ' − ' + (tri[0] * tri[0]) + ') = ' + tri[1] + '. Then y′ = −x·x′/y.'],
      explain: 'y′ = −(x/y)·x′ = −(' + tri[0] + '/' + tri[1] + ')·' + vx + ' = ' + fracText(F(-tri[0] * vx, tri[1])) + ' ft/s.',
      meta: { gen: 'rr3l', Lg: tri[2], x: tri[0], v: vx } };
  };

  function cubicCoeffs(r_, s_, sigma) { // sigma*(2x³ − 3(r+s)x² + 6rs x)
    return [[2 * sigma, 3], [-3 * (r_ + s_) * sigma, 2], [6 * r_ * s_ * sigma, 1]];
  }
  function distinctPair(r, lo, hi) {
    var a = ri(r, lo, hi), b; do { b = ri(r, lo, hi); } while (b === a);
    return a < b ? [a, b] : [b, a];
  }

  G.maxmin = function (L, r) {
    if (L === 1) {
      var a = ri(r, 1, 4), xc = ri(r, -4, 4), c = ri(r, -6, 6);
      return { prompt: 'Find the critical number of f(x) = ' + poly([[a, 2], [-2 * a * xc, 1], [c, 0]]) + '.',
        ansFrac: F(xc), hints: ['A critical number is where f′(x) = 0 (or f′ doesn\'t exist).',
          'f′(x) = ' + poly([[2 * a, 1], [-2 * a * xc, 0]]) + '. Set it equal to 0 and solve.'],
        explain: 'f′(x) = ' + poly([[2 * a, 1], [-2 * a * xc, 0]]) + ' = 0 ⇒ x = ' + xc + '.',
        meta: { gen: 'mm1', a: a, b: -2 * a * xc, c: c, xc: xc } };
    }
    var pr = distinctPair(r, -3, 4), rr = pr[0], s = pr[1];
    if (L === 2) {
      return { prompt: 'f(x) = ' + poly(cubicCoeffs(rr, s, 1)) + '.  What is the LARGER of the two critical numbers?',
        ansFrac: F(s), hints: ['Find f′(x) and set it to 0.',
          'f′(x) = ' + poly([[6, 2], [-6 * (rr + s), 1], [6 * rr * s, 0]]) + ' = 6(' + root_(rr) + ')(' + root_(s) + ').'],
        explain: 'f′(x) = 6(' + root_(rr) + ')(' + root_(s) + ') = 0 ⇒ x = ' + rr + ' or x = ' + s + '. The larger is ' + s + '.',
        meta: { gen: 'mm2', r: rr, s: s } };
    }
    var lo, hi; do { lo = ri(r, -3, 4); hi = ri(r, -2, 6); } while (hi - lo < 3);
    var f = function (x) { return 2 * x * x * x - 3 * (rr + s) * x * x + 6 * rr * s * x; };
    var cands = [lo, hi]; if (rr > lo && rr < hi) cands.push(rr); if (s > lo && s < hi) cands.push(s);
    var best = Math.max.apply(null, cands.map(f));
    var crit = cands.slice(2);
    return { prompt: 'Find the absolute MAXIMUM value of f(x) = ' + poly(cubicCoeffs(rr, s, 1)) + ' on the closed interval [' + sg(lo) + ', ' + sg(hi) + '].',
      ansFrac: F(best), hints: ['Closed interval method: evaluate f at the endpoints and at critical numbers inside the interval. The biggest value wins.',
        'f′(x) = 6(' + root_(rr) + ')(' + root_(s) + '), so the critical numbers are ' + rr + ' and ' + s + '. Candidates: ' + [lo, hi].concat(crit).map(sg).join(', ') + '.'],
      explain: 'Candidates x = ' + cands.map(sg).join(', ') + ' give f = ' + cands.map(function (x) { return sg(f(x)); }).join(', ') + '. Max = ' + best + '.',
      meta: { gen: 'mm3', r: rr, s: s, lo: lo, hi: hi } };
  };

  function intervalTxt(lo, hi) {
    return '(' + (lo === -Infinity ? '−∞' : sg(lo)) + ', ' + (hi === Infinity ? '∞' : sg(hi)) + ')';
  }

  G.shapes = function (L, r) {
    var pr = distinctPair(r, -3, 4), rr = pr[0], s = pr[1];
    if (L === 1) {
      return { prompt: 'f(x) = ' + poly(cubicCoeffs(rr, s, 1)) + '.  At what x does the graph change concavity (inflection point)?',
        ansFrac: F(rr + s, 2), hints: ['Concavity changes where f″(x) = 0 (and the sign of f″ flips).',
          'f′(x) = ' + poly([[6, 2], [-6 * (rr + s), 1], [6 * rr * s, 0]]) + ', so f″(x) = ' + poly([[12, 1], [-6 * (rr + s), 0]]) + '. Solve f″ = 0.'],
        explain: 'f″(x) = ' + poly([[12, 1], [-6 * (rr + s), 0]]) + ' = 0 ⇒ x = ' + fracText(F(rr + s, 2)) + '.',
        meta: { gen: 'sh1', r: rr, s: s } };
    }
    var sigma = r() < 0.5 ? 1 : -1;
    if (L === 2) {
      var inc = sigma === 1 ? [[-Infinity, rr], [s, Infinity]] : [[rr, s]];
      var opts = [
        { t: intervalTxt(-Infinity, rr) + ' and ' + intervalTxt(s, Infinity), iv: [[-Infinity, rr], [s, Infinity]] },
        { t: intervalTxt(rr, s), iv: [[rr, s]] },
        { t: intervalTxt(-Infinity, s), iv: [[-Infinity, s]] },
        { t: intervalTxt(rr, Infinity), iv: [[rr, Infinity]] }
      ];
      var corrIdx = sigma === 1 ? 0 : 1;
      var order = shuffle(r, [0, 1, 2, 3]);
      var ch = order.map(function (i) { return opts[i]; });
      return { prompt: 'f(x) = ' + poly(cubicCoeffs(rr, s, sigma)) + '.  On which interval(s) is f increasing?',
        choices: ch.map(function (o) { return o.t; }), correct: order.indexOf(corrIdx),
        hints: ['f is increasing where f′(x) > 0. Find the critical numbers first.',
          'f′(x) = ' + sg(6 * sigma) + '(' + root_(rr) + ')(' + root_(s) + '), critical numbers ' + rr + ' and ' + s + '. Test the sign of f′ in each region (a sign chart).'],
        explain: 'f′(x) = ' + sg(6 * sigma) + '(' + root_(rr) + ')(' + root_(s) + ') is ' + (sigma === 1 ? 'positive outside [' + rr + ', ' + s + ']' : 'positive between ' + rr + ' and ' + s) + ', so f increases on ' + opts[corrIdx].t + '.',
        meta: { gen: 'sh2', r: rr, s: s, sigma: sigma, choiceIntervals: ch.map(function (o) { return o.iv; }), correctIndex: order.indexOf(corrIdx) } };
    }
    var locMax = sigma === 1 ? rr : s;
    return { prompt: 'f(x) = ' + poly(cubicCoeffs(rr, s, sigma)) + '.  At what x does f have a local MAXIMUM?',
      ansFrac: F(locMax), hints: ['Critical numbers are where f′ = 0. A local max is where f′ changes from + to −.',
        'f′(x) = ' + sg(6 * sigma) + '(' + root_(rr) + ')(' + root_(s) + '). Critical numbers: ' + rr + ' and ' + s + '. Use f″(x) = ' + poly([[12 * sigma, 1], [-6 * (rr + s) * sigma, 0]]) + ' at each: negative means local max.'],
      explain: 'f″(' + rr + ') = ' + sg(12 * sigma * rr - 6 * (rr + s) * sigma) + ' and f″(' + s + ') = ' + sg(12 * sigma * s - 6 * (rr + s) * sigma) + '. The negative one is the local max: x = ' + locMax + '.',
      meta: { gen: 'sh3', r: rr, s: s, sigma: sigma } };
  };

  G.lhop = function (L, r) {
    var a = ri(r, 1, 6), b = ri(r, 1, 6);
    if (L === 1 || (L === 2 && r() < 0.5)) {
      var kind = L === 1 ? 'sin' : pick(r, ['tan', 'exp']);
      var top = kind === 'sin' ? 'sin(' + (a === 1 ? '' : a) + 'x)' : kind === 'tan' ? 'tan(' + (a === 1 ? '' : a) + 'x)' : 'e^(' + (a === 1 ? '' : a) + 'x) − 1';
      var dtop = kind === 'sin' ? a + 'cos(' + (a === 1 ? '' : a) + 'x)' : kind === 'tan' ? a + 'sec²(' + (a === 1 ? '' : a) + 'x)' : a + 'e^(' + (a === 1 ? '' : a) + 'x)';
      return { prompt: 'Evaluate  lim (x→0)  (' + top + ') / (' + (b === 1 ? '' : b) + 'x)',
        ansFrac: F(a, b), hints: ['Plugging in x = 0 gives 0/0, so L\'Hôpital\'s rule applies: differentiate the top and the bottom separately.',
          'Top′ = ' + dtop + ', bottom′ = ' + b + '. Now plug in x = 0.'],
        explain: 'L\'Hôpital: ' + dtop + ' / ' + b + ' → ' + a + '/' + b + ' at x = 0, which is ' + fracText(F(a, b)) + '.',
        meta: { gen: 'lh1', kind: kind, a: a, b: b } };
    }
    var kind2 = L === 2 ? 'cos' : pick(r, ['cos', 'exp2']);
    if (kind2 === 'cos' || kind2 === 'exp2') {
      var av = a;
      var txt = kind2 === 'cos' ? '(1 − cos(' + (av === 1 ? '' : av) + 'x)) / x²' : '(e^(' + (av === 1 ? '' : av) + 'x) − 1 − ' + (av === 1 ? '' : av) + 'x) / x²';
      return { prompt: 'Evaluate  lim (x→0)  ' + txt,
        ansFrac: F(av * av, 2), hints: ['0/0 form. Apply L\'Hôpital — you may need to apply it twice.',
          kind2 === 'cos' ? 'First pass: ' + av + 'sin(' + av + 'x) / (2x), still 0/0. Second pass: ' + av + '²cos(' + av + 'x) / 2.' : 'First pass: (' + av + 'e^(' + av + 'x) − ' + av + ') / (2x), still 0/0. Second pass: ' + av + '²e^(' + av + 'x) / 2.'],
        explain: 'Applying L\'Hôpital twice gives ' + av + '²/2 = ' + fracText(F(av * av, 2)) + '.',
        meta: { gen: 'lh2', kind: kind2, a: av } };
    }
  };

  G.optim = function (L, r) {
    if (L === 1) {
      var S = ri(r, 6, 40);
      return { prompt: 'Two numbers add up to ' + S + '. What is the largest possible value of their product?',
        ansFrac: F(S * S, 4), hints: ['Call the numbers x and ' + S + ' − x. Maximize P(x) = x(' + S + ' − x).',
          'P′(x) = ' + S + ' − 2x = 0 ⇒ x = ' + fracText(F(S, 2)) + '. Evaluate P there.'],
        explain: 'P(x) = x(' + S + ' − x), P′ = ' + S + ' − 2x = 0 ⇒ x = ' + fracText(F(S, 2)) + ', so the max product is ' + fracText(F(S * S, 4)) + '.',
        meta: { gen: 'op1', S: S } };
    }
    if (L === 2) {
      var P = 4 * ri(r, 3, 20);
      return { prompt: 'A rectangle has perimeter ' + P + ' m. What is the largest possible area, in m²?',
        ansFrac: F(P * P, 16), hints: ['2x + 2y = ' + P + ', so y = ' + (P / 2) + ' − x. Maximize A = x(' + (P / 2) + ' − x).',
          'A′ = ' + (P / 2) + ' − 2x = 0 ⇒ x = ' + (P / 4) + ' (a square).'],
        explain: 'Max area occurs at x = y = ' + (P / 4) + ' (a square): A = ' + (P / 4) + '² = ' + (P * P / 16) + ' m².',
        meta: { gen: 'op2', P: P } };
    }
    var Lf = ri(r, 4, 20) * 10;
    return { prompt: 'A farmer has ' + Lf + ' m of fencing for a rectangular pen that borders a long barn wall (no fence needed along the wall, so the fence covers 3 sides). What is the largest possible area, in m²?',
      ansFrac: F(Lf * Lf, 8), hints: ['Let x be the length of each of the two sides perpendicular to the wall. The side parallel to the wall is ' + Lf + ' − 2x.',
        'A(x) = x(' + Lf + ' − 2x). A′(x) = ' + Lf + ' − 4x = 0 ⇒ x = ' + (Lf / 4) + '.'],
      explain: 'x = ' + (Lf / 4) + ', parallel side = ' + (Lf / 2) + ', area = ' + (Lf / 4) + '·' + (Lf / 2) + ' = ' + fracText(F(Lf * Lf, 8)) + ' m².',
      meta: { gen: 'op3', L: Lf } };
  };

  G.antider = function (L, r) {
    if (L === 1) {
      var a = 2 * ri(r, 1, 3), b = ri(r, -4, 4), c = ri(r, -5, 5), k = ri(r, 1, 4);
      var v = (a / 2) * k * k + b * k + c;
      return { prompt: 'f′(x) = ' + lin(a, b) + ' and f(0) = ' + sg(c) + '.  Find f(' + k + ').',
        ansFrac: F(v), hints: ['Antidifferentiate: ∫(ax + b)dx = (a/2)x² + bx + C. Use f(0) to find C.',
          'f(x) = ' + poly([[a / 2, 2], [b, 1], [c, 0]]) + '  (C = f(0) = ' + c + ').'],
        explain: 'f(x) = ' + poly([[a / 2, 2], [b, 1], [c, 0]]) + ', so f(' + k + ') = ' + v + '.',
        meta: { gen: 'an1', a: a, b: b, c: c, k: k } };
    }
    if (L === 2) {
      var a2 = ri(r, 1, 6), b2 = ri(r, -4, 4), e = ri(r, -5, 5), c2 = ri(r, -4, 4), k2 = ri(r, 1, 3);
      var fr = F(2 * a2 * k2 * k2 * k2 + 3 * b2 * k2 * k2 + 6 * e * k2 + 6 * c2, 6);
      return { prompt: 'f′(x) = ' + poly([[a2, 2], [b2, 1], [e, 0]]) + ' and f(0) = ' + sg(c2) + '.  Find f(' + k2 + ').',
        ansFrac: fr, hints: ['Antidifferentiate each term: ∫xⁿ dx = xⁿ⁺¹/(n+1). Then use f(0) to pin down C.',
          'f(x) = (' + a2 + '/3)x³ + (' + b2 + '/2)x² + ' + sg(e) + 'x + ' + sg(c2) + '.'],
        explain: 'f(' + k2 + ') = ' + a2 + '·' + (k2 * k2 * k2) + '/3 + ' + b2 + '·' + (k2 * k2) + '/2 + ' + e + '·' + k2 + ' + ' + c2 + ' = ' + fracText(fr) + '.',
        meta: { gen: 'an2', a: a2, b: b2, e: e, c: c2, k: k2 } };
    }
    var a3 = ri(r, 1, 6), b3 = ri(r, -4, 4), p = ri(r, -4, 4), q = ri(r, -4, 4), k3 = ri(r, 1, 3);
    var fr3 = F(a3 * k3 * k3 * k3 + 3 * b3 * k3 * k3 + 6 * p * k3 + 6 * q, 6);
    return { prompt: 'f″(x) = ' + lin(a3, b3) + ', f′(0) = ' + sg(p) + ', f(0) = ' + sg(q) + '.  Find f(' + k3 + ').',
      ansFrac: fr3, hints: ['Antidifferentiate twice. First f′(x) = (' + a3 + '/2)x² + ' + sg(b3) + 'x + C₁, and f′(0) = ' + sg(p) + ' gives C₁.',
        'f′(x) = (' + a3 + '/2)x² + ' + sg(b3) + 'x + ' + sg(p) + '. Antidifferentiate again; f(0) = ' + sg(q) + ' gives C₂.'],
      explain: 'f(x) = (' + a3 + '/6)x³ + (' + b3 + '/2)x² + ' + sg(p) + 'x + ' + sg(q) + '. At x = ' + k3 + ': ' + fracText(fr3) + '.',
      meta: { gen: 'an3', a: a3, b: b3, p: p, q: q, k: k3 } };
  };

  G.riemann = function (L, r) {
    if (L === 1) {
      var a = ri(r, 1, 4), b = ri(r, 0, 3), n = pick(r, [3, 4]), right = r() < 0.5;
      var idx = []; for (var i = right ? 1 : 0; i < (right ? n + 1 : n); i++) idx.push(i);
      var v = idx.reduce(function (s, i) { return s + a * i + b; }, 0);
      return { prompt: 'Estimate the area under f(x) = ' + lin(a, b) + ' on [0, ' + n + '] using ' + n + ' rectangles of equal width and ' + (right ? 'RIGHT' : 'LEFT') + ' endpoints.',
        ansFrac: F(v), hints: ['Width Δx = ' + n + '/' + n + ' = 1. The sum is Δx·[f(x₁) + … + f(x' + n + ')] using ' + (right ? 'x = ' + idx.join(', ') : 'x = ' + idx.join(', ')) + '.',
          'Values: ' + idx.map(function (i) { return 'f(' + i + ') = ' + (a * i + b); }).join(', ') + '.'],
        explain: 'Sum = ' + idx.map(function (i) { return a * i + b; }).join(' + ') + ' = ' + v + ' (since Δx = 1).',
        meta: { gen: 'rm1', a: a, b: b, n: n, right: right } };
    }
    if (L === 2) {
      var c = ri(r, 0, 3), right2 = r() < 0.5;
      var idx2 = right2 ? [1, 2, 3, 4] : [0, 1, 2, 3];
      var sumsq = idx2.reduce(function (s, i) { return s + i * i; }, 0);
      var fr = F(sumsq + 16 * c, 8);
      return { prompt: 'Estimate the area under f(x) = ' + poly([[1, 2], [c, 0]]) + ' on [0, 2] using 4 rectangles and ' + (right2 ? 'RIGHT' : 'LEFT') + ' endpoints.',
        ansFrac: fr, hints: ['Δx = (2 − 0)/4 = 1/2. The ' + (right2 ? 'right' : 'left') + ' endpoints are x = ' + idx2.map(function (i) { return i === 0 ? '0' : i + '/2'; }).join(', ') + '.',
          'Area ≈ (1/2)·[' + idx2.map(function (i) { return 'f(' + i + '/2)'; }).join(' + ') + '].'],
        explain: 'f values: ' + idx2.map(function (i) { return fracText(F(i * i + 4 * c, 4)); }).join(', ') + '. Times Δx = 1/2: ' + fracText(fr) + '.',
        meta: { gen: 'rm2', c: c, right: right2 } };
    }
    var a3 = ri(r, 1, 3), c3 = ri(r, 0, 4);
    var v3 = 21 * a3 + 4 * c3;
    return { prompt: 'Estimate the area under f(x) = ' + poly([[a3, 2], [c3, 0]]) + ' on [0, 4] using 4 rectangles and MIDPOINTS (x = 0.5, 1.5, 2.5, 3.5).',
      ansFrac: F(v3), hints: ['Δx = 1. Midpoint sum = f(0.5) + f(1.5) + f(2.5) + f(3.5).',
        'The squares are 0.25, 2.25, 6.25, 12.25 — they add up to 21. Then multiply by ' + a3 + ' and add ' + c3 + ' four times.'],
      explain: 'Sum = ' + a3 + '(0.25 + 2.25 + 6.25 + 12.25) + 4·' + c3 + ' = ' + a3 + '·21 + ' + (4 * c3) + ' = ' + v3 + '.',
      meta: { gen: 'rm3', a: a3, c: c3 } };
  };

  G.defint = function (L, r) {
    if (L === 1) {
      var lo = ri(r, -2, 2), hi = lo + ri(r, 1, 4), p = ri(r, 1, 4), q = ri(r, -4, 4);
      var fr = F(p * (hi * hi - lo * lo) + 2 * q * (hi - lo), 2);
      return { prompt: 'Evaluate  ∫ from ' + sg(lo) + ' to ' + sg(hi) + '  of (' + lin(p, q) + ') dx.',
        ansFrac: fr, hints: ['Fundamental Theorem: find an antiderivative F, then compute F(upper) − F(lower).',
          'F(x) = (' + p + '/2)x² + ' + sg(q) + 'x.'],
        explain: 'F(x) = (' + p + '/2)x² + ' + sg(q) + 'x. F(' + sg(hi) + ') − F(' + sg(lo) + ') = ' + fracText(fr) + '.',
        meta: { gen: 'di1', lo: lo, hi: hi, p: p, q: q } };
    }
    if (L === 2) {
      var lo2 = ri(r, -1, 2), hi2 = lo2 + ri(r, 1, 3), c = ri(r, 1, 3), d = ri(r, -3, 3), e = ri(r, -3, 3);
      var fr2 = F(2 * c * (hi2 * hi2 * hi2 - lo2 * lo2 * lo2) + 3 * d * (hi2 * hi2 - lo2 * lo2) + 6 * e * (hi2 - lo2), 6);
      return { prompt: 'Evaluate  ∫ from ' + sg(lo2) + ' to ' + sg(hi2) + '  of (' + poly([[c, 2], [d, 1], [e, 0]]) + ') dx.',
        ansFrac: fr2, hints: ['Antiderivative: F(x) = (' + c + '/3)x³ + (' + d + '/2)x² + ' + sg(e) + 'x.',
          'Compute F(' + sg(hi2) + ') − F(' + sg(lo2) + ').'],
        explain: 'F(' + sg(hi2) + ') − F(' + sg(lo2) + ') = ' + fracText(fr2) + '.',
        meta: { gen: 'di2', lo: lo2, hi: hi2, c: c, d: d, e: e } };
    }
    var a = ri(r, -3, 3), k = ri(r, -4, 4), x0 = pick(r, [-3, -2, -1, 1, 2, 3]);
    return { prompt: 'Let g(x) = ∫ from ' + sg(a) + ' to x²  of (' + poly([[1, 1], [k, 0]], 't') + ') dt. Find g′(' + sg(x0) + ').',
      ansFrac: F((x0 * x0 + k) * 2 * x0), hints: ['FTC Part 1 plus the chain rule: d/dx ∫ from a to u(x) of h(t)dt = h(u(x))·u′(x).',
        'Here h(t) = ' + poly([[1, 1], [k, 0]], 't') + ', u(x) = x², u′(x) = 2x. So g′(x) = (' + poly([[1, 2], [k, 0]]) + ')·2x.'],
      explain: 'g′(x) = (' + poly([[1, 2], [k, 0]]) + ')·2x. At x = ' + sg(x0) + ': (' + (x0 * x0 + k) + ')·' + sg(2 * x0) + ' = ' + ((x0 * x0 + k) * 2 * x0) + '.',
      meta: { gen: 'di3', a: a, k: k, x0: x0 } };
  };

  // ===== DISCRETE (bonus pack; not Canvas-listed for MATH 138) =====
  function setTxt(a) { return '{' + a.join(', ') + '}'; }
  function randSet(r, U, lo, hi) { return shuffle(r, U).slice(0, ri(r, lo, hi)).sort(function (x, y) { return x - y; }); }
  var UNIV = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  G.sets = function (L, r) {
    if (L === 1) {
      var A = randSet(r, UNIV, 3, 5), B = randSet(r, UNIV, 3, 5), op = pick(r, ['union', 'inter']);
      var ans = op === 'union' ? new Set(A.concat(B)).size : A.filter(function (x) { return B.indexOf(x) >= 0; }).length;
      return { prompt: 'A = ' + setTxt(A) + ', B = ' + setTxt(B) + '.  Find |' + (op === 'union' ? 'A ∪ B' : 'A ∩ B') + '|.',
        ansFrac: F(ans), hints: [op === 'union' ? 'Union = everything in A or B (count shared elements once).' : 'Intersection = elements that appear in BOTH sets.',
          'List the ' + (op === 'union' ? 'union' : 'common elements') + ', then count them.'],
        explain: (op === 'union' ? 'A ∪ B' : 'A ∩ B') + ' has ' + ans + ' elements.', meta: { gen: 'set1', A: A, B: B, op: op } };
    }
    if (L === 2) {
      var A2 = randSet(r, UNIV, 3, 5), B2 = randSet(r, UNIV, 3, 5), op2 = pick(r, ['diff', 'sym', 'prod', 'pow']);
      var txt, a2;
      if (op2 === 'diff') { txt = '|A − B|'; a2 = A2.filter(function (x) { return B2.indexOf(x) < 0; }).length; }
      else if (op2 === 'sym') { txt = '|A Δ B| (symmetric difference: in exactly one of A, B)'; a2 = A2.filter(function (x) { return B2.indexOf(x) < 0; }).length + B2.filter(function (x) { return A2.indexOf(x) < 0; }).length; }
      else if (op2 === 'prod') { txt = '|A × B|'; a2 = A2.length * B2.length; }
      else { txt = '|P(A)| (the number of subsets of A)'; a2 = Math.pow(2, A2.length); }
      return { prompt: 'A = ' + setTxt(A2) + ', B = ' + setTxt(B2) + '.  Find ' + txt + '.',
        ansFrac: F(a2), hints: [{ diff: 'A − B keeps the elements of A that are not in B.', sym: 'Count elements in A only plus elements in B only.', prod: '|A × B| = |A|·|B|.', pow: 'A set with n elements has 2ⁿ subsets.' }[op2],
          'Here |A| = ' + A2.length + ' and |B| = ' + B2.length + '.'],
        explain: 'Answer: ' + a2 + '.', meta: { gen: 'set2', A: A2, B: B2, op: op2 } };
    }
    var Aa = randSet(r, UNIV, 4, 6), Bb = randSet(r, UNIV, 4, 6), Cc = randSet(r, UNIV, 4, 6);
    var inter = function () { var args = [].slice.call(arguments); return args[0].filter(function (x) { return args.every(function (s) { return s.indexOf(x) >= 0; }); }).length; };
    var cards = { a: Aa.length, b: Bb.length, c: Cc.length, ab: inter(Aa, Bb), ac: inter(Aa, Cc), bc: inter(Bb, Cc), abc: inter(Aa, Bb, Cc) };
    var u = cards.a + cards.b + cards.c - cards.ab - cards.ac - cards.bc + cards.abc;
    return { prompt: '|A| = ' + cards.a + ', |B| = ' + cards.b + ', |C| = ' + cards.c + ', |A∩B| = ' + cards.ab + ', |A∩C| = ' + cards.ac + ', |B∩C| = ' + cards.bc + ', |A∩B∩C| = ' + cards.abc + '.  Find |A ∪ B ∪ C|.',
      ansFrac: F(u), hints: ['Inclusion–exclusion: add singles, subtract pairs, add the triple.',
        '|A∪B∪C| = |A|+|B|+|C| − |A∩B| − |A∩C| − |B∩C| + |A∩B∩C|.'],
      explain: cards.a + ' + ' + cards.b + ' + ' + cards.c + ' − ' + cards.ab + ' − ' + cards.ac + ' − ' + cards.bc + ' + ' + cards.abc + ' = ' + u + '.',
      meta: { gen: 'set3', A: Aa, B: Bb, C: Cc, cards: cards } };
  };

  var E2 = [ // two-variable expressions: text + eval
    ['p → q', function (p, q) { return !p || q; }], ['q → p', function (p, q) { return !q || p; }],
    ['¬p ∨ q', function (p, q) { return !p || q; }], ['p ∨ ¬q', function (p, q) { return p || !q; }],
    ['p ∧ ¬q', function (p, q) { return p && !q; }], ['¬p ∧ q', function (p, q) { return !p && q; }],
    ['¬p ∧ ¬q', function (p, q) { return !p && !q; }], ['¬p ∨ ¬q', function (p, q) { return !p || !q; }],
    ['¬q → ¬p', function (p, q) { return q || !p; }], ['¬p → ¬q', function (p, q) { return p || !q; }],
    ['p ↔ q', function (p, q) { return p === q; }], ['p ⊕ q', function (p, q) { return p !== q; }],
    ['¬(p → q)', function (p, q) { return !(!p || q); }], ['¬(p ∧ q)', function (p, q) { return !(p && q); }],
    ['¬(p ∨ q)', function (p, q) { return !(p || q); }], ['¬(p ↔ q)', function (p, q) { return !(p === q); }],
    ['(p → q) ∧ (q → p)', function (p, q) { return (!p || q) && (!q || p); }],
    ['(p ∨ q) ∧ ¬(p ∧ q)', function (p, q) { return (p || q) && !(p && q); }],
    ['p ∨ q', function (p, q) { return p || q; }], ['p ∧ q', function (p, q) { return p && q; }]
  ];
  var E3 = [
    ['(p → q) ∧ r', function (p, q, r) { return (!p || q) && r; }], ['(p ∨ q) → r', function (p, q, r) { return !(p || q) || r; }],
    ['p ∧ (q ∨ r)', function (p, q, r) { return p && (q || r); }], ['(p ↔ q) ∨ r', function (p, q, r) { return (p === q) || r; }],
    ['p → (q → r)', function (p, q, r) { return !p || !q || r; }], ['(p ∧ q) → r', function (p, q, r) { return !(p && q) || r; }],
    ['(p ∨ q) ∧ ¬r', function (p, q, r) { return (p || q) && !r; }], ['¬p ∨ (q ∧ r)', function (p, q, r) { return !p || (q && r); }],
    ['p ⊕ (q ∧ r)', function (p, q, r) { return p !== (q && r); }], ['(p → q) → r', function (p, q, r) { return !(!p || q) || r; }]
  ];
  function rows(n) { var out = []; for (var i = 0; i < (1 << n); i++) { var row = []; for (var j = n - 1; j >= 0; j--) row.push(!!((i >> j) & 1)); out.push(row); } return out; }

  G.logic = function (L, r) {
    if (L <= 2) {
      var list = L === 1 ? E2 : E3, n = L === 1 ? 2 : 3, e = pick(r, list);
      var cnt = rows(n).filter(function (row) { return e[1].apply(null, row); }).length;
      return { prompt: 'In the truth table for  ' + e[0] + '  (' + (1 << n) + ' rows), how many rows are TRUE?',
        ansFrac: F(cnt), hints: ['Write out all ' + (1 << n) + ' combinations of ' + (n === 2 ? 'p and q' : 'p, q and r') + ' and evaluate each row.',
          L === 1 ? 'Reminders: p → q is false only when p is T and q is F. p ↔ q is true when p and q match. p ⊕ q is true when they differ.' : 'Evaluate the innermost parentheses first, column by column.'],
        explain: 'Evaluating all ' + (1 << n) + ' rows gives ' + cnt + ' true.', meta: { gen: 'lg' + L, expr: e[0], n: n } };
    }
    var tgts = E2.filter(function (t) { return E2.some(function (u) { return u !== t && sameTable(t[1], u[1]); }); });
    var t = pick(r, tgts);
    var equivs = E2.filter(function (u) { return u !== t && sameTable(t[1], u[1]) && u[0] !== t[0]; });
    var non = E2.filter(function (u) { return !sameTable(t[1], u[1]); });
    var correct = pick(r, equivs), dis = shuffle(r, non).slice(0, 3);
    var all = shuffle(r, [correct].concat(dis));
    return { prompt: 'Which statement is logically EQUIVALENT to  ' + t[0] + ' ?',
      choices: all.map(function (x) { return x[0]; }), correct: all.indexOf(correct),
      hints: ['Two statements are equivalent when their truth tables match row for row.',
        'Try rewriting ' + t[0] + ' with De Morgan\'s laws or "p → q ≡ ¬p ∨ q" — or just compare the four rows (TT, TF, FT, FF).'],
      explain: t[0] + ' has the same truth table as ' + correct[0] + '.', meta: { gen: 'lg3', target: t[0], choices: all.map(function (x) { return x[0]; }), correctIndex: all.indexOf(correct) } };
  };
  function sameTable(f, g) { return rows(2).every(function (row) { return f(row[0], row[1]) === g(row[0], row[1]); }); }

  function fact(n) { return n <= 1 ? 1 : n * fact(n - 1); }
  function C_(n, k) { if (k < 0 || k > n) return 0; var v = 1; for (var i = 1; i <= k; i++) v = v * (n - k + i) / i; return Math.round(v); }
  function P_(n, k) { var v = 1; for (var i = 0; i < k; i++) v *= (n - i); return v; }
  var WORDS = ['BANANA', 'LEVEL', 'PEPPER', 'TOOTH', 'BOOK', 'SEEDS', 'ALOHA', 'COOKIE', 'MOON', 'APPLE'];

  G.counting = function (L, r) {
    if (L === 1) {
      var n = ri(r, 5, 9), k = ri(r, 2, 4), perm = r() < 0.5;
      var v = perm ? P_(n, k) : C_(n, k);
      return perm ? { prompt: 'How many ways can you arrange ' + k + ' books in order, picking from ' + n + ' different books on a shelf? (order matters)', ansFrac: F(v),
        hints: ['Order matters, so use permutations P(n, k) = n·(n−1)·…', 'Multiply ' + k + ' descending factors starting at ' + n + '.'], explain: 'P(' + n + ',' + k + ') = ' + v + '.', meta: { gen: 'ct1p', n: n, k: k } }
        : { prompt: 'How many ways can you choose ' + k + ' people from a group of ' + n + ' for a team? (order does not matter)', ansFrac: F(v),
        hints: ['Order doesn\'t matter, so use combinations C(n, k) = n! / (k!(n−k)!).', 'C(' + n + ',' + k + ') = P(' + n + ',' + k + ')/' + k + '!.'], explain: 'C(' + n + ',' + k + ') = ' + v + '.', meta: { gen: 'ct1c', n: n, k: k } };
    }
    if (L === 2) {
      var w = pick(r, WORDS), cnt = {};
      w.split('').forEach(function (c) { cnt[c] = (cnt[c] || 0) + 1; });
      var den = 1; Object.keys(cnt).forEach(function (c) { den *= fact(cnt[c]); });
      var v2 = fact(w.length) / den;
      return { prompt: 'How many distinct arrangements are there of the letters in "' + w + '"?', ansFrac: F(v2),
        hints: ['If all letters were different there would be ' + w.length + '! orderings. Repeated letters make some orderings identical.',
          'Divide by the factorial of each letter\'s count: ' + Object.keys(cnt).filter(function (c) { return cnt[c] > 1; }).map(function (c) { return c + ' appears ' + cnt[c] + '×'; }).join(', ') + '.'],
        explain: w.length + '! / (' + Object.keys(cnt).map(function (c) { return cnt[c] + '!'; }).join('·') + ') = ' + v2 + '.', meta: { gen: 'ct2', word: w } };
    }
    if (r() < 0.5) {
      var m = ri(r, 3, 6), wm = ri(r, 2, 5), kk = ri(r, 2, 4), v3 = C_(m + wm, kk) - C_(m, kk);
      return { prompt: 'A club has ' + m + ' men and ' + wm + ' women. How many committees of ' + kk + ' people include at least one woman?', ansFrac: F(v3),
        hints: ['Use the complement: (all committees) − (committees with NO women).', 'Total = C(' + (m + wm) + ',' + kk + '). No women means all ' + kk + ' come from the ' + m + ' men: C(' + m + ',' + kk + ').'],
        explain: 'C(' + (m + wm) + ',' + kk + ') − C(' + m + ',' + kk + ') = ' + C_(m + wm, kk) + ' − ' + C_(m, kk) + ' = ' + v3 + '.', meta: { gen: 'ct3a', m: m, w: wm, k: kk } };
    }
    var np = ri(r, 4, 7), v4 = 2 * fact(np - 1);
    return { prompt: np + ' people stand in a row. Two of them, Alex and Sam, insist on standing next to each other. How many arrangements are possible?', ansFrac: F(v4),
      hints: ['Glue Alex and Sam into one block. Now you are arranging ' + (np - 1) + ' objects.', 'Don\'t forget the block can be ordered 2 ways (Alex-Sam or Sam-Alex).'],
      explain: '(' + (np - 1) + ')!·2 = ' + v4 + '.', meta: { gen: 'ct3b', n: np } };
  };

  G.prob = function (L, r) {
    if (L === 1) {
      var s = ri(r, 2, 12), c = 0;
      for (var a = 1; a <= 6; a++) for (var b = 1; b <= 6; b++) if (a + b === s) c++;
      return { prompt: 'Two fair six-sided dice are rolled. What is the probability that the sum is ' + s + '? (fraction or decimal)', ansFrac: F(c, 36),
        hints: ['There are 6 × 6 = 36 equally likely outcomes.', 'Count the pairs (a, b) with a + b = ' + s + '.'],
        explain: c + ' favorable pairs out of 36: ' + fracText(F(c, 36)) + '.', meta: { gen: 'pr1', s: s } };
    }
    if (L === 2 && r() < 0.5) {
      var n = ri(r, 2, 6);
      return { prompt: 'A fair coin is flipped ' + n + ' times. What is the probability of at least one head?', ansFrac: F((1 << n) - 1, 1 << n),
        hints: ['Use the complement: P(at least one head) = 1 − P(no heads).', 'P(all tails) = (1/2)^' + n + '.'],
        explain: '1 − 1/' + (1 << n) + ' = ' + fracText(F((1 << n) - 1, 1 << n)) + '.', meta: { gen: 'pr2a', n: n } };
    }
    if (L === 2) {
      var red = ri(r, 3, 7), blue = ri(r, 2, 6);
      return { prompt: 'A bag has ' + red + ' red and ' + blue + ' blue marbles. You draw 2 without replacement. What is the probability both are red?', ansFrac: F(red * (red - 1), (red + blue) * (red + blue - 1)),
        hints: ['P(first red) = ' + red + '/' + (red + blue) + '. After removing one red, the bag has ' + (red - 1) + ' red out of ' + (red + blue - 1) + '.',
          'Multiply: (' + red + '/' + (red + blue) + ')·(' + (red - 1) + '/' + (red + blue - 1) + ').'],
        explain: 'C(' + red + ',2)/C(' + (red + blue) + ',2) = ' + fracText(F(red * (red - 1), (red + blue) * (red + blue - 1))) + '.', meta: { gen: 'pr2b', red: red, blue: blue } };
    }
    var k, t, cond, both;
    do {
      k = ri(r, 2, 6); t = ri(r, 7, 11); cond = 0; both = 0;
      for (var x = 1; x <= 6; x++) for (var y = 1; y <= 6; y++) if (x === k || y === k) { cond++; if (x + y >= t) both++; }
    } while (both === 0);
    return { prompt: 'Two fair dice are rolled. Given that at least one die shows ' + k + ', what is the probability the sum is at least ' + t + '?', ansFrac: F(both, cond),
      hints: ['Conditional probability: restrict the sample space to outcomes where at least one die shows ' + k + '.',
        'List the outcomes where a die shows ' + k + ' (there are 11: 6 + 6 − 1 overlap). Count how many have sum ≥ ' + t + '.'],
      explain: 'Of the ' + cond + ' outcomes with a ' + k + ', ' + both + ' have sum ≥ ' + t + ': ' + fracText(F(both, cond)) + '.', meta: { gen: 'pr3', k: k, t: t } };
  };

  // ---------- answer parsing / checking ----------
  function parseAnswer(str) {
    if (str === null || str === undefined) return NaN;
    var s = String(str).toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/π/g, 'pi');
    if (s === '') return NaN;
    if (/^-?\d+(\.\d+)?$/.test(s)) return parseFloat(s);
    s = s.replace(/(\d|\))pi/g, '$1*pi').replace(/pi(\d|\()/g, 'pi*$1');
    s = s.replace(/pi/g, '#');
    if (!/^[0-9+\-*/().#]+$/.test(s) || s.length > 40) return NaN;
    try {
      var v = Function('"use strict";return (' + s.replace(/#/g, String(Math.PI)) + ');')();
      return typeof v === 'number' && isFinite(v) ? v : NaN;
    } catch (e) { return NaN; }
  }
  function checkAnswer(item, input) {
    if (item.type === 'mc') return Number(input) === item.correct;
    var v = parseAnswer(input);
    if (isNaN(v)) return false;
    var ans = item.answer;
    var typed = String(input).toLowerCase();
    var exactForm = /[\/*]|pi|π/.test(typed);
    if (Math.abs(v - ans) < 1e-9) return true;
    if (exactForm && !item.pi) return Math.abs(v - ans) < 1e-9;
    if (item.pi) return Math.abs(v - ans) <= 0.011;               // decimal for a π-multiple
    if (Number.isInteger(ans)) return false;                       // integers must match exactly
    return !exactForm && Math.abs(v - ans) <= 0.005;               // decimal for a fraction
  }

  // distractors for numeric items (used when we turn a numeric item into multiple choice as an assist)
  function makeChoices(item, r) {
    if (!item.ansFrac) { // decimal answer from an official item: simple numeric distractors
      var v = item.answer, rd = function (x) { return String(Math.round(x * 1000) / 1000); };
      var ds = [rd(-v), rd(v + 1), rd(v - 1), rd(v * 2)].filter(function (t, i, a) { return t !== rd(v) && a.indexOf(t) === i; }).slice(0, 3);
      var al = shuffle(r, [rd(v)].concat(ds));
      return { choices: al, correct: al.indexOf(rd(v)) };
    }
    var f = item.ansFrac, pi = !!item.pi, cands = [];
    var seen = {}; seen[fracText(f, pi)] = true;
    function add(n, d) {
      if (d === 0) return;
      var g = F(n, d);
      if (pi && g.d !== 1) return;
      var t = fracText(g, pi);
      if (!seen[t]) { seen[t] = true; cands.push(t); }
    }
    add(-f.n, f.d); add(f.n + f.d, f.d); add(f.n - f.d, f.d); add(2 * f.n, f.d); add(f.n, 2 * f.d);
    if (f.n !== 0) add(f.d, f.n);
    add(f.n + 2 * f.d, f.d); add(f.n - 2 * f.d, f.d); add(f.n + 1, f.d); add(f.n - 1, f.d); add(f.n * 3, f.d);
    var extra = 10; while (cands.length < 3 && extra--) add(f.n + ri(r, -5, 5) * f.d, f.d);
    var chosen = shuffle(r, cands).slice(0, 3);
    var all = shuffle(r, [fracText(f, pi)].concat(chosen));
    return { choices: all, correct: all.indexOf(fracText(f, pi)) };
  }

  var __uid = 0;
  function finalize(raw, topicId, level, source) {
    var item = {
      id: topicId + '-g' + level + '-' + (++__uid),
      topic: topicId, level: level, source: source || 'generator',
      official: false, label: 'Practice set (unofficial)',
      prompt: raw.prompt, hints: raw.hints || [], explain: raw.explain || '', meta: raw.meta || {}
    };
    if (raw.choices) { item.type = 'mc'; item.choices = raw.choices; item.correct = raw.correct; item.answerText = raw.choices[raw.correct]; }
    else {
      item.type = 'num'; item.ansFrac = raw.ansFrac; item.pi = !!raw.pi;
      item.answer = (raw.ansFrac.n / raw.ansFrac.d) * (raw.pi ? Math.PI : 1);
      item.answerText = fracText(raw.ansFrac, raw.pi);
    }
    return item;
  }
  function makeItem(topicId, level, r) {
    level = Math.max(1, Math.min(3, level | 0 || 1));
    r = r || Math.random;
    var raw = G[topicId](level, r);
    return finalize(raw, topicId, level);
  }
  // ---- hand-written / official items -> runtime items ----
  function validateItem(h) {
    if (!h || typeof h !== 'object') return 'not an object';
    if (typeof h.id !== 'string' || !h.id) return 'missing id';
    if (!topicById(h.topic)) return 'unknown topic "' + h.topic + '"';
    if (h.type !== 'num' && h.type !== 'mc') return 'type must be "num" or "mc"';
    if (typeof h.prompt !== 'string' || !h.prompt) return 'missing prompt';
    if (h.type === 'mc') {
      if (!Array.isArray(h.choices) || h.choices.length < 2) return 'mc needs choices[] (2+)';
      if (!Number.isInteger(h.correct) || h.correct < 0 || h.correct >= h.choices.length) return 'mc needs correct = index into choices';
    } else if (!(Array.isArray(h.ans) && h.ans.length === 2 && h.ans[1] !== 0) && typeof h.answer === 'undefined') return 'num needs ans:[n,d] or answer:"3/4"';
    return null;
  }
  function parseFracString(a) {
    var m = /^\s*(-?\d+)\s*\/\s*(\d+)\s*$/.exec(String(a));
    if (m && +m[2] !== 0) return F(+m[1], +m[2]);
    if (/^\s*-?\d+\s*$/.test(String(a))) return F(parseInt(a, 10));
    return null;
  }
  function fromHand(h, official) {
    var err = validateItem(h);
    if (err) throw new Error('item ' + (h && h.id) + ': ' + err);
    var item = { id: h.id, topic: h.topic, level: h.level || 1, source: h.source || 'hand-written', official: !!official,
      label: official ? ('Official: ' + (h.source || 'user-supplied')) : 'Practice set (unofficial)',
      prompt: h.prompt, hints: h.hints || [], explain: h.explain || '', visual: h.visual || null, scripted: !!h.scripted, autoHint: !!h.autoHint, meta: { gen: 'hand' } };
    if (h.type === 'mc') { item.type = 'mc'; item.choices = h.choices.slice(); item.correct = h.correct; item.answerText = h.choices[h.correct]; }
    else {
      item.type = 'num'; item.pi = !!h.pi;
      var fr = Array.isArray(h.ans) ? F(h.ans[0], h.ans[1]) : parseFracString(h.answer);
      if (fr) { item.ansFrac = fr; item.answer = (fr.n / fr.d) * (h.pi ? Math.PI : 1); item.answerText = fracText(fr, h.pi); }
      else { item.ansFrac = null; item.answer = parseAnswer(h.answer); item.answerText = String(h.answer); }
    }
    return item;
  }
  function topicById(id) { return TOPICS.filter(function (t) { return t.id === id; })[0]; }

  return { TOPICS: TOPICS, GENERATORS: G, makeItem: makeItem, fromHand: fromHand, validateItem: validateItem, finalize: finalize, parseAnswer: parseAnswer, checkAnswer: checkAnswer,
    makeChoices: makeChoices, mulberry32: mulberry32, F: F, gcd: gcd, poly: poly, lin: lin, sg: sg, sup: sup, wrap: wrap, root_: root_, topicById: topicById, fracText: fracText, shuffle: shuffle, ri: ri, pick: pick };
});
