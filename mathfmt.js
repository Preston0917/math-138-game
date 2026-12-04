/* Tiny offline math typesetter (no CDN, no fonts to download). render(text) → safe HTML string.
   Text outside $...$ is escaped; inside $...$ a LaTeX subset is drawn with HTML/CSS:
   \frac{a}{b} (stacked), \sqrt{x} (radical with bar), \int_{a}^{b} (big ∫ with stacked limits), \lim_{x \to c},
   ^{..} ^x ^(..)  _{..} _x, \to \infty \pi \cdot \Rightarrow \le \ge \ne \pm \Delta \theta \sin \cos \tan \ln \sec \left( \right) \, \  \\ (line break).
   ⟦graph:{json}⟧ draws a function graph (holes, jumps, asymptotes) as inline SVG; M138Math.graph evaluates the same data.
   UMD: browser global M138Math, or require() in node (tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.M138Math = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // plain text: escape, and make ASCII minus signs in front of numbers look like real minus signs
  function plain(s) { return esc(s).replace(/(^|[\s(\[,=:+])-(?=[\d.(√πx])/g, '$1−'); }
  var SYM = { to: '→', infty: '∞', pi: 'π', cdot: '·', Rightarrow: '⇒', rightarrow: '→', le: '≤', ge: '≥', leq: '≤', geq: '≥', ne: '≠', neq: '≠', pm: '±', times: '×',
    approx: '≈', Delta: 'Δ', theta: 'θ', alpha: 'α', beta: 'β', sum: 'Σ', prime: '′', quad: '\u2003', lt: '&lt;', gt: '&gt;', cup: '∪', cap: '∩' };
  var FUN = { sin: 1, cos: 1, tan: 1, sec: 1, csc: 1, cot: 1, ln: 1, log: 1, exp: 1, max: 1, min: 1 };
  function Parser(src) { this.s = src; this.i = 0; }
  Parser.prototype.peek = function () { return this.s[this.i]; };
  Parser.prototype.group = function () {          // {..} → html of the contents; otherwise one atom
    var s = this.s;
    while (s[this.i] === ' ') this.i++;
    if (s[this.i] === '{') { var depth = 0, start = this.i + 1; for (var j = this.i; j < s.length; j++) { if (s[j] === '{') depth++; else if (s[j] === '}') { depth--; if (!depth) break; } }
      var inner = s.slice(start, j); this.i = j + 1; return mathHtml(inner); }
    if (s[this.i] === '(') { var d = 0, st = this.i + 1; for (var k = this.i; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')') { d--; if (!d) break; } }
      var inn = s.slice(st, k); this.i = k + 1; return mathHtml(inn); }      // x^(3x) → superscript 3x (parens dropped, as written by hand)
    if (s[this.i] === '\\') { var m = /^\\([a-zA-Z]+)/.exec(s.slice(this.i)); if (m) { this.i += m[0].length; return SYM[m[1]] || m[1]; } }
    var c = s[this.i++] || ''; return atom(c);
  };
  function atom(c) { if (/[a-zA-Z]/.test(c)) return '<i>' + c + '</i>'; if (c === '-') return '−'; if (c === "'") return '′'; if (c === '*') return '·'; return esc(c); }
  function mathHtml(src) {
    var p = new Parser(src), out = '';
    while (p.i < src.length) {
      var c = src[p.i];
      if (c === '\\') {
        var m = /^\\([a-zA-Z]+|.)/.exec(src.slice(p.i)); if (!m) { p.i++; continue; } p.i += m[0].length; var cmd = m[1];
        if (cmd === 'frac') { var a = p.group(), b = p.group(); out += '<span class="mf"><span class="mfn">' + a + '</span><span class="mfd">' + b + '</span></span>'; }
        else if (cmd === 'sqrt') { var idx = ''; if (src[p.i] === '[') { var cl = src.indexOf(']', p.i); idx = '<sup class="msi">' + esc(src.slice(p.i + 1, cl)) + '</sup>'; p.i = cl + 1; }   // \sqrt[3]{x}: index before the radical
          out += '<span class="ms">' + idx + '<span class="msr">√</span><span class="msb">' + p.group() + '</span></span>'; }
        else if (cmd === 'int') { var lo = '', hi = ''; for (var t = 0; t < 2; t++) { if (src[p.i] === '_') { p.i++; lo = p.group(); } else if (src[p.i] === '^') { p.i++; hi = p.group(); } }
          out += lo || hi ? '<span class="mi"><span class="mis">∫</span><span class="mil"><span>' + hi + '</span><span>' + lo + '</span></span></span>' : '<span class="mis">∫</span>'; }
        else if (cmd === 'lim') { var under = ''; if (src[p.i] === '_') { p.i++; under = p.group(); } out += '<span class="ml"><span>lim</span><span class="mll">' + under + '</span></span>'; }
        else if (cmd === 'left' || cmd === 'right') { /* the next delimiter is printed as-is */ }
        else if (cmd === ',') out += '\u2009'; else if (cmd === ' ') out += ' '; else if (cmd === '\\') out += '<br>';
        else if (cmd === 'text') out += '<span class="mt">' + p.group().replace(/<\/?i>/g, '') + '</span>';
        else if (FUN[cmd]) out += '<span class="mt">' + cmd + '</span>';
        else if (SYM[cmd]) out += SYM[cmd];
        else out += esc(cmd);
      } else if (c === '^') { p.i++; out += '<sup>' + p.group() + '</sup>'; }
      else if (c === '_') { p.i++; out += '<sub>' + p.group() + '</sub>'; }
      else if (/[a-zA-Z]/.test(c)) {                   // letter runs: function names upright, single letters italic
        var run = /^[a-zA-Z]+/.exec(src.slice(p.i))[0];
        var fn = Object.keys(FUN).filter(function (f) { return run.indexOf(f) === 0; })[0];
        if (fn) { out += '<span class="mt">' + fn + '</span>'; p.i += fn.length; }
        else { out += '<i>' + c + '</i>'; p.i++; }
      } else { out += atom(c); p.i++; }
    }
    return out;
  }
  // =====================================================================================================
  // Graphs in a stem: the token ⟦graph:{json}⟧ is drawn as an inline SVG. The same data answers the
  // questions (value / one-sided limit / limit), so the picture and the answer key can never disagree.
  //   { x:[x0,x1], y:[y0,y1], dx:1, dy:1, lab:2 (label every 2 units), name:'f',
  //     p:[ {pts:[[x,y],...], lin?:true}            monotone cubic (or straight) through the anchor points
  //       | {f:'js expr in x', a:x|'-oo', b:x|'oo'} a formula piece (poles at its ends, tails to ±∞) ],
  //     c:[[x,y],...] solid dots (extra points), o:[[x,y],...] open circles (the curve does NOT take that value),
  //     va:[x,...], ha:[y,...] dashed asymptote lines, alt:'text for screen readers' }
  // A piece takes its end values unless an open circle sits there. Solid dots are drawn automatically at
  // a piece's finite ends (inside the window) unless another piece continues from the same point.
  // =====================================================================================================
  var GRAPH_RE = /⟦graph:([\s\S]*?)⟧/g;
  var fcache = {};
  function gfn(e) { if (fcache[e]) return fcache[e];
    // eslint-disable-next-line no-new-func
    return (fcache[e] = new Function('x', 'var sin=Math.sin,cos=Math.cos,tan=Math.tan,exp=Math.exp,log=Math.log,sqrt=Math.sqrt,abs=Math.abs,pi=Math.PI;return (' + e + ');')); }
  function gnum(v) { return v === 'oo' ? Infinity : v === '-oo' ? -Infinity : +v; }
  function pdom(p) { return p.pts ? [p.pts[0][0], p.pts[p.pts.length - 1][0]] : [gnum(p.a), gnum(p.b)]; }
  var slopeCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function monoSlopes(pts) {                      // Fritsch–Carlson: no overshoot, so the curve never invents a peak
    var n = pts.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return m;
  }
  function pval(p, x) {                            // value of one piece at x (inside its domain)
    if (p.f) return gfn(p.f)(x);
    var P = p.pts, n = P.length, i;
    if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1];
    for (i = 0; i < n - 2 && x > P[i + 1][0]; i++);
    var x0 = P[i][0], x1 = P[i + 1][0], y0 = P[i][1], y1 = P[i + 1][1], h = x1 - x0, t = (x - x0) / h;
    if (p.lin) return y0 + (y1 - y0) * t;
    var m = slopeCache && slopeCache.get(p); if (!m) { m = monoSlopes(P); if (slopeCache) slopeCache.set(p, m); }
    var t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m[i + 1];
  }
  function near(a, b) { return Math.abs(a - b) < 1e-7; }
  function isOpen(g, x, y) { return (g.o || []).some(function (q) { return near(q[0], x) && Math.abs(q[1] - y) < 1e-6; }); }
  // f(x): a solid dot, else a piece that covers x and is not an open circle there; undefined when nothing is drawn at x
  function gvalue(g, x) {
    var dots = (g.c || []).filter(function (q) { return near(q[0], x); }); if (dots.length) return dots[0][1];
    var vals = [];
    (g.p || []).forEach(function (p) { var D = pdom(p); if (x < D[0] - 1e-12 || x > D[1] + 1e-12) return; var y = pval(p, x);
      if (isFinite(y) && Math.abs(y) < 1e6 && !isOpen(g, x, y)) vals.push(y); });
    return vals.length ? vals[0] : undefined;
  }
  function gvalues(g, x) { var out = []; (g.c || []).forEach(function (q) { if (near(q[0], x)) out.push(q[1]); });
    (g.p || []).forEach(function (p) { var D = pdom(p); if (x < D[0] - 1e-12 || x > D[1] + 1e-12) return; var y = pval(p, x); if (isFinite(y) && Math.abs(y) < 1e6 && !isOpen(g, x, y)) out.push(y); });
    return out; }
  // one-sided limit: a number, ±Infinity, or NaN (nothing there / oscillates)
  function settle(f, at, sg) {                    // f(at + sg·h) for h → 0⁺ (or x → ±∞ when at is infinite)
    var hs = [1e-6, 1e-7, 1e-8, 1e-9], vs = hs.map(function (h) { return isFinite(at) ? f(at + sg * h) : f(at > 0 ? 1 / h : -1 / h); });
    var last = vs[vs.length - 1];
    if (vs.every(function (v) { return Math.abs(v) > 1e4 && Math.sign(v) === Math.sign(last); }) && Math.abs(last) > Math.abs(vs[0])) return last > 0 ? Infinity : -Infinity;
    var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    if (!vs.every(isFinite) || hi - lo > 1e-5 * Math.max(1, Math.abs(last))) return NaN;
    return Math.round(last * 1e6) / 1e6;
  }
  function glimit(g, a, dir) {                     // dir '-' (from the left) or '+'
    a = gnum(a);
    if (!isFinite(a)) { var tail = (g.p || []).filter(function (p) { var D = pdom(p); return a > 0 ? D[1] === Infinity : D[0] === -Infinity; })[0];
      return tail ? settle(gfn(tail.f), a, 0) : NaN; }
    var piece = (g.p || []).filter(function (p) { var D = pdom(p); return dir === '-' ? D[0] < a - 1e-12 && D[1] >= a - 1e-12 : D[0] <= a + 1e-12 && D[1] > a + 1e-12; })[0];
    if (!piece) return NaN;
    if (piece.pts) return Math.round(pval(piece, a) * 1e9) / 1e9;
    return settle(gfn(piece.f), a, dir === '-' ? -1 : 1);
  }
  // two-sided: the common value, ±Infinity, or 'dne'
  function glim2(g, a) { if (!isFinite(gnum(a))) return glimit(g, a);
    var L = glimit(g, a, '-'), R = glimit(g, a, '+');
    if (isNaN(L) || isNaN(R)) return 'dne'; if (L === R || (isFinite(L) && Math.abs(L - R) < 1e-6)) return L; return 'dne'; }
  var gid = 0;
  function gsvg(g) {
    var x0 = g.x[0], x1 = g.x[1], y0 = g.y[0], y1 = g.y[1], dx = g.dx || 1, dy = g.dy || 1, lab = g.lab || dx, laby = g.laby || lab;
    var cols = (x1 - x0) / dx, rows = (y1 - y0) / dy, u = Math.min(340 / cols, 300 / rows), pd = 22, W = cols * u + 2 * pd, H = rows * u + 2 * pd;
    var X = function (x) { return pd + (x - x0) / dx * u; }, Y = function (y) { return pd + (y1 - y) / dy * u; }, f1 = function (v) { return (+v).toFixed(1); };
    var id = 'gclip' + (++gid), s = '', i, x, y, C = '#2563eb';
    s += '<svg class="plotsvg stemgraph" viewBox="0 0 ' + f1(W) + ' ' + f1(H) + '" role="img" aria-label="' + esc(g.alt || ('Graph of ' + (g.name || 'f'))) + '">';
    s += '<defs><clipPath id="' + id + '"><rect x="' + pd + '" y="' + pd + '" width="' + f1(cols * u) + '" height="' + f1(rows * u) + '"/></clipPath></defs>';
    var GL = function (v) { return Math.abs(v) < 1e-9 ? ' stroke="#334155" stroke-width="1.6"' : ' stroke="#e2e8f0" stroke-width="1"'; };   // also styled by .plotsvg CSS
    var lbl = function (v) { return esc(String(+v.toFixed(4)).replace('-', '−')); }, isLab = function (v, L) { return Math.abs(v / L - Math.round(v / L)) < 1e-9; };
    for (i = 0; i <= cols; i++) { x = x0 + i * dx; s += '<line class="gl' + (Math.abs(x) < 1e-9 ? ' ax' : '') + '"' + GL(x) + ' x1="' + f1(X(x)) + '" y1="' + pd + '" x2="' + f1(X(x)) + '" y2="' + f1(H - pd) + '"/>'; }
    for (i = 0; i <= rows; i++) { y = y0 + i * dy; s += '<line class="gl' + (Math.abs(y) < 1e-9 ? ' ax' : '') + '"' + GL(y) + ' x1="' + pd + '" y1="' + f1(Y(y)) + '" x2="' + f1(W - pd) + '" y2="' + f1(Y(y)) + '"/>'; }
    var ly = y0 <= 0 && y1 >= 0 ? Y(0) + 12 : H - 6, lx = x0 <= 0 && x1 >= 0 ? X(0) - 4 : pd - 4;
    for (i = 0; i <= cols; i++) { x = x0 + i * dx; if (Math.abs(x) > 1e-9 && isLab(x, lab)) s += '<text class="tk" font-size="10" fill="#64748b" x="' + f1(X(x)) + '" y="' + f1(Math.min(H - 3, ly)) + '" text-anchor="middle">' + lbl(x) + '</text>'; }
    for (i = 0; i <= rows; i++) { y = y0 + i * dy; if (Math.abs(y) > 1e-9 && isLab(y, laby)) s += '<text class="tk" font-size="10" fill="#64748b" x="' + f1(Math.max(10, lx)) + '" y="' + f1(Y(y) + 3.5) + '" text-anchor="end">' + lbl(y) + '</text>'; }
    (g.va || []).forEach(function (a) { s += '<line x1="' + f1(X(a)) + '" y1="' + pd + '" x2="' + f1(X(a)) + '" y2="' + f1(H - pd) + '" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5 4"/>'; });
    (g.ha || []).forEach(function (b) { s += '<line x1="' + pd + '" y1="' + f1(Y(b)) + '" x2="' + f1(W - pd) + '" y2="' + f1(Y(b)) + '" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5 4"/>'; });
    var big = 3 * (y1 - y0), clampY = function (v) { return Math.max(y0 - big, Math.min(y1 + big, v)); };
    (g.p || []).forEach(function (p) {
      var D = pdom(p), a = Math.max(D[0], x0 - dx), b = Math.min(D[1], x1 + dx), xs = [], k;
      if (p.pts) { p.pts.forEach(function (q) { xs.push(q[0]); }); if (!p.lin) for (k = 0; k <= 240; k++) xs.push(a + (b - a) * k / 240); }
      else { for (k = 0; k <= 400; k++) xs.push(a + (b - a) * k / 400); for (k = 1; k <= 9; k++) { var e = (b - a) * Math.pow(10, -k / 1.5); xs.push(a + e, b - e); } }
      xs = xs.filter(function (v) { return v >= a && v <= b; }).sort(function (m, n) { return m - n; });
      var pts = [];
      xs.forEach(function (v) { var w = pval(p, v); if (isFinite(w)) pts.push(f1(X(v)) + ',' + f1(Y(clampY(w)))); });
      if (pts.length > 1) s += '<polyline class="curve" fill="none" stroke="' + C + '" stroke-width="2.4" clip-path="url(#' + id + ')" points="' + pts.join(' ') + '"/>';
    });
    var inWin = function (q) { return q[0] >= x0 - 1e-9 && q[0] <= x1 + 1e-9 && q[1] >= y0 - 1e-9 && q[1] <= y1 + 1e-9; };
    var solid = (g.c || []).slice();
    (g.p || []).forEach(function (p, pi) { var D = pdom(p); [D[0], D[1]].forEach(function (ex) {
      if (!isFinite(ex)) return; var w = pval(p, ex); if (!isFinite(w) || Math.abs(w) > 1e6) return; var q = [ex, w];
      if (isOpen(g, ex, w) || !inWin(q) || near(ex, x0) || near(ex, x1)) return;   // a piece that runs to the window edge just continues
      var joined = (g.p || []).some(function (p2, pj) { if (pj === pi) return false; var D2 = pdom(p2); return (near(D2[0], ex) || near(D2[1], ex)) && Math.abs(pval(p2, ex) - w) < 1e-6; });
      if (!joined) solid.push(q); }); });
    solid.forEach(function (q) { if (inWin(q)) s += '<circle cx="' + f1(X(q[0])) + '" cy="' + f1(Y(q[1])) + '" r="4.2" fill="' + C + '" stroke="#fff" stroke-width="1"/>'; });
    (g.o || []).forEach(function (q) { if (inWin(q)) s += '<circle cx="' + f1(X(q[0])) + '" cy="' + f1(Y(q[1])) + '" r="4.2" fill="#fff" stroke="' + C + '" stroke-width="2"/>'; });
    if (g.name) s += '<text class="tk" x="' + (pd + 4) + '" y="' + (pd + 12) + '" font-weight="700" fill="' + C + '">y = ' + esc(g.name) + '(x)</text>';
    return s + '</svg>';
  }
  function gtok(g) { return '⟦graph:' + JSON.stringify(g) + '⟧'; }
  function gparse(text) { var out = []; String(text || '').replace(GRAPH_RE, function (_, j) { out.push(JSON.parse(j)); return ''; }); return out; }
  var graph = { token: gtok, parse: gparse, value: gvalue, values: gvalues, limit: glimit, lim: glim2, svg: gsvg, piece: pval, domain: pdom };

  // small data tables written as markdown rows: "| x | 2 | 8 |" lines become a real <table class="mdt">
  function render(text) {
    var src = String(text === undefined || text === null ? '' : text);
    if (src.indexOf('⟦graph:') >= 0) {
      var out = '', last = 0; GRAPH_RE.lastIndex = 0; var m;
      while ((m = GRAPH_RE.exec(src))) { out += render(src.slice(last, m.index)); var g; try { g = JSON.parse(m[1]); } catch (e) { g = null; }
        out += g ? '<div class="stemgraph">' + gsvg(g) + '</div>' : ''; last = m.index + m[0].length; }
      return out + render(src.slice(last));
    }
    if (/(^|\n)\|/.test(src)) {
      var lines = src.split('\n'), html = '', rows = [];
      var flush = function () { if (!rows.length) return; html += '<table class="mdt">' + rows.map(function (r) { return '<tr>' + r.map(function (c, k) { return (k ? '<td>' : '<th>') + render1(c.trim()) + (k ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</table>'; rows = []; };
      lines.forEach(function (ln, k) { if (/^\s*\|/.test(ln)) { if (!/^\s*\|[\s|:-]+\|\s*$/.test(ln)) rows.push(ln.trim().replace(/^\||\|$/g, '').split('|')); } else { flush(); html += (k && html ? ' ' : '') + render1(ln); } });
      flush(); return html;
    }
    return render1(src);
  }
  function render1(text) {
    var s = String(text), out = '', i = 0;
    while (i < s.length) {
      var a = s.indexOf('$', i);
      if (a < 0) { out += plain(s.slice(i)); break; }
      var b = s.indexOf('$', a + 1);
      if (b < 0) { out += plain(s.slice(i)); break; }
      out += plain(s.slice(i, a)) + '<span class="m">' + mathHtml(s.slice(a + 1, b)) + '</span>';
      i = b + 1;
    }
    return out;
  }
  var SUPN = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function plainTex(m) {                          // brace-aware: \frac{a}{b} → (a)/(b), \sqrt[n]{a} → ⁿ√(a), other commands → symbols
    var out = '', i = 0;
    function grp() { while (m[i] === ' ') i++; if (m[i] !== '{') { var c = m[i++] || ''; if (c === '\\') { var w = /^[a-zA-Z]+/.exec(m.slice(i)); if (w) { i += w[0].length; return SYM[w[0]] || w[0]; } } return c; }
      var d = 0, st = i + 1; for (var k = i; k < m.length; k++) { if (m[k] === '{') d++; else if (m[k] === '}') { d--; if (!d) break; } } i = k + 1; return plainTex(m.slice(st, k)); }
    function wrap(t) { return /^[\w.′π∞θ−-]+$/.test(t) && !/^.+[−-]/.test(t) ? t : '(' + t + ')'; }
    while (i < m.length) {
      var c = m[i];
      if (c === '\\') { var w = /^\\([a-zA-Z]+|.)/.exec(m.slice(i)); if (!w) { i++; continue; } i += w[0].length; var cmd = w[1];
        if (cmd === 'frac') { var a = grp(), b = grp(); out += wrap(a) + '/' + wrap(b); }
        else if (cmd === 'sqrt') { var n = ''; if (m[i] === '[') { var cl = m.indexOf(']', i); n = m.slice(i + 1, cl).split('').map(function (d) { return SUPN[+d] || d; }).join(''); i = cl + 1; } out += n + '√' + wrap(grp()); }
        else if (cmd === 'left' || cmd === 'right') { /* delimiter follows */ }
        else if (cmd === ',' || cmd === ' ') out += ' '; else if (cmd === '\\') out += ' ';
        else if (cmd === 'text') out += grp();
        else out += SYM[cmd] || cmd; }
      else if (c === '^') { i++; out += '^' + wrap(grp()); }
      else if (c === '_') { i++; out += ' ' + grp() + ' '; }
      else if (c === '{' || c === '}') i++;
      else { out += c; i++; }
    }
    return out;
  }
  function strip(text) { return String(text || '').replace(GRAPH_RE, '[graph]').replace(/\$([^$]*)\$/g, function (_, m) { return plainTex(m); }); }
  return { render: render, strip: strip, esc: esc, graph: graph };
});
