/* MATH 138 study game — v4 content: step-by-step generators for Ch 3.7–5.4 plus two new step kinds.
   UMD: browser global M138Content (registers into M138Steps), or require() in node.
   New step kinds (besides 'num' and 'mc'):
     { kind:'table', prompt, headers[], rows:[[cell...]], answerText, hints[], explain, work }
        cell = 'given text' | { in:'num', ans:{n,d}, verify? } | { in:'num', range:[lo,hi] }   (any number strictly inside: a test point)
             | { in:'sign', ans:'+'|'−', verify? } | { in:'pick', opts:[..], ans:i, vmap? }
        answer value = { cells:[...] } in row-major order of input cells; checked per cell.
     { kind:'plot', mode:'points'|'regions', prompt, grid:{x0,x1,y0,y1,dx,dy}, curve:[[x,y]...],
        points: targets:[{x,y,why}], tol   ·  regions: cuts:[x...], opts:[..], ans:[i...] }
        answer value = { pts:[[x,y]...] } or { segs:[i...] }.
   Every numeric answer carries a `verify` spec ({t:'d', f:'2*x**3-...', x:1} ...) that test/content-test.js checks numerically
   and tools/verify_sympy.py checks exactly with sympy. Problem styles follow the student's Exams 1–2 and Quizzes 2–9
   (game-lab/math138/source-materials/weakness-summary.md). Everything is labelled "Practice set (unofficial)". */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./steps.js'));
  else root.M138Content = factory(root.M138, root.M138Steps);
})(typeof self !== 'undefined' ? self : this, function (E, ST) {
  'use strict';
  var F = E.F, ri = E.ri, pick = E.pick, shuffle = E.shuffle, fracText = E.fracText, sg = E.sg;

  // ---------------- exact fractions ----------------
  function q(x) { return typeof x === 'number' ? F(x) : x; }
  function add(a, b) { a = q(a); b = q(b); return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { b = q(b); return add(a, F(-b.n, b.d)); }
  function mul(a, b) { a = q(a); b = q(b); return F(a.n * b.n, a.d * b.d); }
  function dvd(a, b) { a = q(a); b = q(b); return F(a.n * b.d, a.d * b.n); }
  function qv(a) { a = q(a); return a.n / a.d; }
  function qt(a) { return fracText(q(a)); }
  function nz(r, lo, hi) { var v; do { v = ri(r, lo, hi); } while (v === 0); return v; }
  // polynomials as coefficient arrays [lead, ..., const]
  function ptxt(cs, v) { var n = cs.length - 1; return E.poly(cs.map(function (c, i) { return [c, n - i]; }), v || 'x'); }
  function ppy(cs, v) { v = v || 'x'; var n = cs.length - 1, out = []; cs.forEach(function (c, i) { if (c) out.push('(' + c + ')*' + v + '**' + (n - i)); }); return out.length ? out.join(' + ') : '0'; }
  function pev(cs, x) { var v = F(0); cs.forEach(function (c) { v = add(mul(v, x), c); }); return v; }
  function pder(cs) { var n = cs.length - 1; return cs.slice(0, n).map(function (c, i) { return c * (n - i); }); }
  function fmtX(x) { return qt(x); }
  function iv(lo, hi) { return '(' + (lo === -Infinity ? '−∞' : qt(lo)) + ', ' + (hi === Infinity ? '∞' : qt(hi)) + ')'; }

  // ---------------- step builders ----------------
  function num(prompt, ans, o) {
    o = o || {}; var f = q(ans), a = f.n / f.d, seen = {}, traps = [];
    (o.traps || []).forEach(function (t) { var v = qv(t[0]); if (!isFinite(v) || Math.abs(v - a) < 1e-9 || seen[v.toFixed(9)]) return; seen[v.toFixed(9)] = 1; traps.push({ val: v, note: t[1] }); });
    return { kind: 'num', prompt: prompt, ansFrac: f, answer: a, pi: false, answerText: fracText(f), hints: o.hints || [], explain: o.explain || '', traps: traps, work: o.work || '', verify: o.verify || null, pace: o.pace };
  }
  function mc(r, prompt, okText, bads, o) {
    o = o || {}; var seen = {}, opts = [{ t: okText, ok: true }]; seen[okText] = 1;
    bads.forEach(function (b) { if (opts.length < 4 && !seen[b[0]]) { seen[b[0]] = 1; opts.push({ t: b[0], ok: false, note: b[1] || '' }); } });
    var sh = shuffle(r, opts), idx = -1; sh.forEach(function (x, i) { if (x.ok) idx = i; });
    return { kind: 'mc', prompt: prompt, choices: sh.map(function (x) { return x.t; }), correct: idx, notes: sh.map(function (x) { return x.ok ? '' : x.note; }),
      answerText: okText, hints: o.hints || [], explain: o.explain || '', work: o.work || '', pace: o.pace };
  }
  function table(prompt, headers, rows, o) {
    o = o || {};
    return { kind: 'table', prompt: prompt, headers: headers, rows: rows, answerText: o.answerText || 'Table complete', hints: o.hints || [], explain: o.explain || '', work: o.work || '', pace: 'compute' };
  }
  function plot(prompt, spec, o) {
    o = o || {}; var s = { kind: 'plot', prompt: prompt, hints: o.hints || [], explain: o.explain || '', work: o.work || '', answerText: o.answerText || '', pace: 'compute' };
    Object.keys(spec).forEach(function (k) { s[k] = spec[k]; }); return s;
  }
  function item(topic, level, gen, stem, steps, explain, meta) {
    meta = meta || {}; meta.gen = gen;
    var last = steps[steps.length - 1];
    return { type: 'steps', guided: true, topic: topic, level: level, source: 'generator', official: false, label: 'Practice set (unofficial)',
      prompt: stem, steps: steps, answerText: last.answerText, explain: explain, hints: [], meta: meta };
  }
  var SIGN_OPTS = ['+', '−'];
  var INC = ['increasing ↗', 'decreasing ↘'], CONC = ['concave up ∪', 'concave down ∩'], DIR = ['forward (right)', 'backward (left)'];
  function sampleCurve(fn, x0, x1, n) { var pts = []; for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n; pts.push([+x.toFixed(4), +fn(x).toFixed(4)]); } return pts; }

  // ---------------- checking for the new kinds ----------------
  function inputCells(step) { var out = []; step.rows.forEach(function (row, ri_) { row.forEach(function (c, ci) { if (c && typeof c === 'object' && c.in) out.push({ cell: c, r: ri_, c: ci }); }); }); return out; }
  function cellOk(c, v) {
    if (v === undefined || v === null || v === '') return false;
    if (c.in === 'num') {
      if (c.range) { var x = E.parseAnswer(v); return !isNaN(x) && x > c.range[0] && x < c.range[1]; }
      if (c.tol) { var y = E.parseAnswer(v); return !isNaN(y) && Math.abs(y - c.ans.n / c.ans.d) <= c.tol; } // rounded decimal readings
      return E.checkAnswer({ type: 'num', answer: c.ans.n / c.ans.d, pi: false }, v);
    }
    if (c.in === 'sign') return String(v) === c.ans;
    if (c.in === 'pick') return Number(v) === c.ans;
    return false;
  }
  function tableBad(step, val) {
    var cells = (val && val.cells) || [], bad = [];
    inputCells(step).forEach(function (ic, i) { if (!cellOk(ic.cell, cells[i])) bad.push(i); });
    return bad;
  }
  function cellName(step, ic) { var rowLabel = step.rows[ic.r][0]; return (typeof rowLabel === 'string' ? rowLabel : 'row ' + (ic.r + 1)) + ' · ' + step.headers[ic.c]; }
  function tableNote(step, val) {
    var ics = inputCells(step), bad = tableBad(step, val), cells = (val && val.cells) || [];
    if (!bad.length) return '';
    var lines = bad.slice(0, 3).map(function (i) {
      var ic = ics[i], v = cells[i], blank = v === undefined || v === null || v === '';
      var why = blank ? 'still empty' : (ic.cell.note || (ic.cell.in === 'num' && ic.cell.range ? 'pick a number strictly inside ' + iv(ic.cell.range[0], ic.cell.range[1]) : 'not right'));
      return '✗ ' + cellName(step, ic) + ': ' + (blank ? '' : '"' + (ic.cell.in === 'pick' ? ic.cell.opts[v] : v) + '" ') + why;
    });
    return lines.join('\n') + (bad.length > 3 ? '\n… and ' + (bad.length - 3) + ' more cell(s) marked in red.' : '') + '\nGreen cells are already right.';
  }
  function plotBad(step, val) {
    if (step.mode === 'regions') { var segs = (val && val.segs) || [], b = []; step.ans.forEach(function (a, i) { if (Number(segs[i]) !== a) b.push(i); }); return { segs: b, ok: !b.length }; }
    var pts = ((val && val.pts) || []).slice(), tol = step.tol || 0.5, used = {}, wrong = [], missing = [];
    step.targets.forEach(function (t, ti) {
      var k = -1; pts.forEach(function (p, pi) { if (!used[pi] && k < 0 && Math.abs(p[0] - t.x) <= tol && Math.abs(p[1] - t.y) <= tol) k = pi; });
      if (k >= 0) used[k] = 1; else missing.push(ti);
    });
    pts.forEach(function (p, pi) { if (!used[pi]) wrong.push(pi); });
    return { wrong: wrong, missing: missing, ok: !wrong.length && !missing.length };
  }
  function plotNote(step, val) {
    var b = plotBad(step, val);
    if (b.ok) return '';
    if (step.mode === 'regions') return b.segs.slice(0, 3).map(function (i) { var lo = i === 0 ? -Infinity : step.cuts[i - 1], hi = i === step.cuts.length ? Infinity : step.cuts[i];
      var v = val && val.segs && val.segs[i]; return '✗ On ' + iv(lo, hi) + ': ' + (v === undefined || v === null || v === '' ? 'still unmarked' : '"' + step.opts[v] + '" is backwards. ' + (step.why || '')); }).join('\n');
    var pts = (val && val.pts) || [], out = [];
    b.wrong.slice(0, 2).forEach(function (pi) { var p = pts[pi], near = step.targets.filter(function (t) { return Math.abs(t.x - p[0]) <= (step.tol || 0.5); })[0];
      out.push('✗ (' + p[0] + ', ' + p[1] + ') ' + (near ? 'has the right x, but the y-value should be f(' + qt(near.x) + ').' : 'is not one of them: nothing special happens at x = ' + p[0] + '.')); });
    if (b.missing.length) out.push('Still missing ' + b.missing.length + ' point' + (b.missing.length === 1 ? '' : 's') + '.');
    return out.join('\n');
  }
  // 'dec': a typed number with an absolute tolerance (decimal answers, π-multiples, √ values). Exact forms like 9pi/2 parse exactly.
  function decOk(step, v) { var x = E.parseAnswer(v); return !isNaN(x) && Math.abs(x - step.answer) <= step.tol; }
  var KINDS = {
    dec: { check: decOk, note: function (step, v) { var x = E.parseAnswer(v); if (isNaN(x)) return 'Type a number (decimals are fine; pi works too, e.g. 9pi/2).';
        var t = (step.traps || []).filter(function (tr) { return Math.abs(tr.val - x) <= step.tol; })[0]; return t ? t.note : ''; },
      solution: function (step) { return String(+step.answer.toFixed(6)); } },
    table: { check: function (s, v) { return tableBad(s, v).length === 0; }, note: tableNote, bad: tableBad, cells: inputCells,
      solution: function (s) { return { cells: inputCells(s).map(function (ic) { var c = ic.cell; return c.in === 'num' ? (c.range ? String(c.example) : fracText(c.ans).replace('−', '-')) : c.ans; }) }; } },
    plot: { check: function (s, v) { return plotBad(s, v).ok; }, note: plotNote, bad: plotBad,
      solution: function (s) { return s.mode === 'regions' ? { segs: s.ans.slice() } : { pts: s.targets.map(function (t) { return [qv(t.x), qv(t.y)]; }) }; } }
  };
  // test point cell: any x strictly inside the interval; `example` is the midpoint-ish value we show on reveal
  function testCell(lo, hi) { var ex = lo === -Infinity ? Math.floor(qv(hi)) - 1 : hi === Infinity ? Math.ceil(qv(lo)) + 1 : (Math.floor(qv(lo)) + 1 < qv(hi) ? Math.floor(qv(lo)) + 1 : (qv(lo) + qv(hi)) / 2);
    return { in: 'num', range: [lo === -Infinity ? -Infinity : qv(lo), hi === Infinity ? Infinity : qv(hi)], example: ex }; }
  function midOf(lo, hi) { return lo === -Infinity ? qv(hi) - 1 : hi === Infinity ? qv(lo) + 1 : (qv(lo) + qv(hi)) / 2; }

  var GEN = {}, BY = {};
  function reg(topic, names) { BY[topic] = (BY[topic] || []).concat(names); }

  // =====================================================================================
  // RELATED RATES (Exam 2 #4 ladder; Quiz 6 square area, rectangle area)
  // =====================================================================================
  GEN.rr_ladder = function (L, r) {
    var tri = pick(r, L === 1 ? [[3, 4, 5], [6, 8, 10]] : [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20]]);
    var sw = r() < 0.5, a = sw ? tri[1] : tri[0], b = sw ? tri[0] : tri[1], c = tri[2], rate = pick(r, L === 1 ? [1, 2] : [1, 2, 3, 4]);
    var dy = F(-a * rate, b), fexpr = 'sqrt(' + c + '**2 - (' + a + ' + ' + rate + '*x)**2)';
    var stem = 'A ' + c + ' ft ladder leans against a vertical wall. The bottom slides away from the wall at ' + rate + ' ft/s. How fast is the top sliding down the wall when the bottom is ' + a + ' ft from the wall?';
    var steps = [
      table('Write down what you know at this instant (x = bottom-to-wall distance, y = height of the top).', ['Quantity', 'Value'],
        [['ladder length', { in: 'num', ans: F(c), note: 'it is in the first sentence' }], ['x', { in: 'num', ans: F(a), note: 'the bottom is ' + a + ' ft from the wall' }],
         ['dx/dt', { in: 'num', ans: F(rate), note: 'the bottom moves AWAY, so x is growing: positive' }], ['dy/dt', '? (find this)']],
        { work: 'Known: $x = ' + a + '$, $\\frac{dx}{dt} = ' + rate + '$, ladder $= ' + c + '$. Find $\\frac{dy}{dt}$.', answerText: 'x = ' + a + ', dx/dt = ' + rate + ', length ' + c }),
      mc(r, 'Which equation relates x and y at every moment?', 'x² + y² = ' + (c * c), [['x + y = ' + c, 'The wall, ground and ladder form a right triangle: use Pythagoras.'], ['x² − y² = ' + (c * c), 'Legs ADD: x² + y² = (hypotenuse)².'], ['xy = ' + (c * c), 'That is not Pythagoras.']],
        { work: '$x^2 + y^2 = ' + (c * c) + '$', pace: 'recall' }),
      mc(r, 'Differentiate both sides with respect to t:', '2x·dx/dt + 2y·dy/dt = 0', [['2x + 2y = 0', 'Each term needs its rate: d/dt(x²) = 2x·dx/dt (chain rule).'], ['2x·dx/dt + 2y·dy/dt = ' + (2 * c), 'The ladder length is constant, so the right side becomes 0.'], ['2x·dx/dt − 2y·dy/dt = 0', 'Sign slip: both terms are added.']],
        { work: '$2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$' }),
      num('Before plugging in, find y at this instant: y = ?', F(b), { traps: [[c - a, 'Use Pythagoras, not subtraction: y = √(' + c + '² − ' + a + '²).'], [c * c - a * a, 'Take the square root.']], hints: ['y = √(' + c + '² − ' + a + '²).'],
        work: '$y = \\sqrt{' + c + '^2 - ' + a + '^2} = ' + b + '$', verify: { t: 'expr', e: 'sqrt(' + c + '**2 - ' + a + '**2)' } }),
      num('Now solve for dy/dt (ft/s). Negative means the top is sliding down.', dy, { traps: [[F(a * rate, b), 'Sign: the top is moving DOWN, so dy/dt < 0.'], [F(-b * rate, a), 'You swapped x and y: dy/dt = −x·(dx/dt)/y.'], [F(-a, b), 'Multiply by dx/dt = ' + rate + '.']],
        hints: ['2·' + a + '·' + rate + ' + 2·' + b + '·dy/dt = 0.'], work: '$2(' + a + ')(' + rate + ') + 2(' + b + ')\\frac{dy}{dt} = 0 \\Rightarrow \\frac{dy}{dt} = ' + tex(dy) + '$ ft/s',
        verify: { t: 'd', f: fexpr, x: 0 } })];
    return item('relrates', L, 'rr_ladder', stem, steps, 'The top slides down at ' + qt(F(a * rate, b)) + ' ft/s (dy/dt = ' + qt(dy) + ').', { a: a, b: b, c: c, rate: rate });
  };
  GEN.rr_square = function (L, r) {
    var variant = L === 1 ? 'A' : pick(r, ['A', 'B']);
    if (variant === 'A') {
      var s0 = ri(r, 3, 12), k = pick(r, [1, 2, 3, 4, 5]);
      return item('relrates', L, 'rr_square', 'Each side of a square is increasing at ' + k + ' cm/s. How fast is the AREA increasing when the side is ' + s0 + ' cm?', [
        mc(r, 'Area of a square with side s:', 'A = s²', [['A = 4s', 'That is the perimeter.'], ['A = 2s', 'Area is side times side.'], ['A = s³', 'That is a cube’s volume.']], { work: '$A = s^2$', pace: 'recall' }),
        mc(r, 'Differentiate with respect to t:', 'dA/dt = 2s·ds/dt', [['dA/dt = 2s', 'Chain rule: s depends on t, so multiply by ds/dt.'], ['dA/dt = s²·ds/dt', 'Differentiate s² first: 2s.'], ['dA/dt = 4·ds/dt', 'That is the perimeter’s rate.']], { work: '$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$' }),
        num('Plug in s = ' + s0 + ' and ds/dt = ' + k + ': dA/dt = ? (cm²/s)', F(2 * s0 * k), { traps: [[2 * s0, 'Multiply by ds/dt = ' + k + '.'], [s0 * s0 * k, 'Use 2s, not s².'], [4 * k, 'That is the perimeter rate.']], work: '$\\frac{dA}{dt} = 2(' + s0 + ')(' + k + ') = ' + (2 * s0 * k) + '$ cm²/s',
          verify: { t: 'd', f: '(' + s0 + ' + ' + k + '*x)**2', x: 0 } })], 'dA/dt = 2s·ds/dt = ' + (2 * s0 * k) + ' cm²/s.', { s0: s0, k: k, v: 'A' });
    }
    var s1 = ri(r, 2, 10), kk = pick(r, [4, 6, 8, 10, 12, 20]), ds = F(kk, 2 * s1);
    return item('relrates', L, 'rr_square', 'The area of a square is increasing at ' + kk + ' cm²/s. How fast is the SIDE increasing when the area is ' + (s1 * s1) + ' cm²?', [
      mc(r, 'Area of a square with side s:', 'A = s²', [['A = 4s', 'That is the perimeter.'], ['A = 2s', 'Area is side times side.'], ['A = s³', 'That is a cube’s volume.']], { work: '$A = s^2$', pace: 'recall' }),
      mc(r, 'Differentiate with respect to t:', 'dA/dt = 2s·ds/dt', [['dA/dt = 2s', 'Chain rule: multiply by ds/dt.'], ['ds/dt = 2s·dA/dt', 'Solve the right way round: dA/dt = 2s·ds/dt.'], ['dA/dt = 4·ds/dt', 'That is the perimeter’s rate.']], { work: '$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$' }),
      num('Side length when A = ' + (s1 * s1) + ': s = ?', F(s1), { traps: [[s1 * s1, 'A = s², so s = √A.']], work: '$s = \\sqrt{' + (s1 * s1) + '} = ' + s1 + '$', verify: { t: 'expr', e: 'sqrt(' + (s1 * s1) + ')' } }),
      num('So ds/dt = ? (cm/s)', ds, { traps: [[F(kk * 2 * s1), 'Divide by 2s, don’t multiply.'], [F(kk, s1), 'It is 2s in the denominator.'], [F(kk, 2 * s1 * s1), 'Use s, not A.']], work: '$' + kk + ' = 2(' + s1 + ')\\frac{ds}{dt} \\Rightarrow \\frac{ds}{dt} = ' + tex(ds) + '$ cm/s',
        verify: { t: 'd', f: 'sqrt(' + (s1 * s1) + ' + ' + kk + '*x)', x: 0 } })], 'ds/dt = (dA/dt)/(2s) = ' + qt(ds) + ' cm/s.', { s1: s1, kk: kk, v: 'B' });
  };
  GEN.rr_rect = function (L, r) {
    var l0 = ri(r, 4, 15), w0 = ri(r, 3, 12), a = ri(r, 1, 5), b = ri(r, 1, 4), dA = a * w0 - l0 * b;
    var stem = 'The length of a rectangle is increasing at ' + a + ' cm/s while its width is DECREASING at ' + b + ' cm/s. How fast is the area changing when the length is ' + l0 + ' cm and the width is ' + w0 + ' cm?';
    return item('relrates', L, 'rr_rect', stem, [
      table('Knowns at this instant (careful with signs):', ['Quantity', 'Value'],
        [['l', { in: 'num', ans: F(l0) }], ['w', { in: 'num', ans: F(w0) }], ['dl/dt', { in: 'num', ans: F(a), note: 'increasing: positive' }], ['dw/dt', { in: 'num', ans: F(-b), note: 'DECREASING means the rate is negative' }], ['dA/dt', '? (find)']],
        { work: 'Known: $l = ' + l0 + '$, $w = ' + w0 + '$, $\\frac{dl}{dt} = ' + a + '$, $\\frac{dw}{dt} = ' + sg(-b) + '$', answerText: 'dw/dt = ' + sg(-b) }),
      mc(r, 'Differentiate A = l·w with respect to t:', 'dA/dt = (dl/dt)·w + l·(dw/dt)', [['dA/dt = (dl/dt)·(dw/dt)', 'Product rule: l′w + lw′, not l′w′.'], ['dA/dt = l·w·(dl/dt)', 'Each factor gets differentiated in turn.'], ['dA/dt = (dl/dt)·w − l·(dw/dt)', 'It is a sum; the minus comes from dw/dt being negative.']], { work: '$\\frac{dA}{dt} = \\frac{dl}{dt}w + l\\frac{dw}{dt}$' }),
      num('dA/dt = ? (cm²/s; negative means shrinking)', F(dA), { traps: [[a * w0 + l0 * b, 'dw/dt is NEGATIVE (the width is decreasing).'], [-a * b, 'Product rule, not (dl/dt)(dw/dt).'], [l0 * a - w0 * b, 'Pair each rate with the OTHER side: (dl/dt)·w + l·(dw/dt).']],
        work: '$\\frac{dA}{dt} = (' + a + ')(' + w0 + ') + (' + l0 + ')(' + sg(-b) + ') = ' + sg(dA) + '$ cm²/s', verify: { t: 'd', f: '(' + l0 + ' + ' + a + '*x)*(' + w0 + ' - ' + b + '*x)', x: 0 } })],
      'dA/dt = ' + a + '·' + w0 + ' + ' + l0 + '·(' + sg(-b) + ') = ' + sg(dA) + ' cm²/s.', { l0: l0, w0: w0, a: a, b: b });
  };
  GEN.rr_circle = function (L, r) {
    var sphere = L === 3 && r() < 0.6;
    if (!sphere) {
      var R = ri(r, 2, 12), k = ri(r, 1, 5), co = 2 * R * k;
      return item('relrates', L, 'rr_circle', 'A stone is dropped in a pond. The radius of the circular ripple grows at ' + k + ' m/s. How fast is the area inside the ripple growing when the radius is ' + R + ' m? Give the answer as a multiple of π.', [
        mc(r, 'Area of a circle of radius r:', 'A = πr²', [['A = 2πr', 'That is the circumference.'], ['A = πr', 'r is squared.'], ['A = (4/3)πr³', 'That is a sphere’s volume.']], { work: '$A = \\pi r^2$', pace: 'recall' }),
        mc(r, 'Differentiate with respect to t:', 'dA/dt = 2πr·dr/dt', [['dA/dt = 2πr', 'Chain rule: times dr/dt.'], ['dA/dt = πr²·dr/dt', 'Differentiate r² first.'], ['dA/dt = 2π·dr/dt', 'Keep the r from 2r.']], { work: '$\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}$' }),
        num('dA/dt = ?·π m²/s. What number goes in front of π?', F(co), { traps: [[2 * R, 'Multiply by dr/dt = ' + k + '.'], [R * R * k, 'Use 2r, not r².'], [R * k, 'Keep the 2 from d/dr(r²) = 2r.']], work: '$\\frac{dA}{dt} = 2\\pi(' + R + ')(' + k + ') = ' + co + '\\pi$ m²/s',
          verify: { t: 'd', f: '(' + R + ' + ' + k + '*x)**2', x: 0 } })], 'dA/dt = 2π·' + R + '·' + k + ' = ' + co + 'π m²/s.', { R: R, k: k });
    }
    var R2 = ri(r, 1, 5), kv = pick(r, [8, 12, 16, 36, 100]), dr = F(kv, 4 * R2 * R2);
    return item('relrates', L, 'rr_circle', 'Air is pumped into a spherical balloon so its volume grows at ' + kv + 'π cm³/s. How fast is the radius growing when r = ' + R2 + ' cm?', [
      mc(r, 'Volume of a sphere:', 'V = (4/3)πr³', [['V = 4πr²', 'That is the surface area.'], ['V = πr²', 'That is a circle’s area.'], ['V = (4/3)πr²', 'The radius is cubed.']], { work: '$V = \\frac{4}{3}\\pi r^3$', pace: 'recall' }),
      mc(r, 'Differentiate with respect to t:', 'dV/dt = 4πr²·dr/dt', [['dV/dt = 4πr²', 'Chain rule: times dr/dt.'], ['dV/dt = (4/3)πr²·dr/dt', 'Bring the 3 down: (4/3)·3 = 4.'], ['dV/dt = 4πr·dr/dt', 'd/dr(r³) = 3r².']], { work: '$\\frac{dV}{dt} = 4\\pi r^2 \\frac{dr}{dt}$' }),
      num('dr/dt = ? cm/s', dr, { traps: [[F(kv, 4 * R2), 'r is squared: divide by 4r² = ' + (4 * R2 * R2) + '.'], [F(kv * 4 * R2 * R2), 'Divide, don’t multiply.']], work: '$' + kv + '\\pi = 4\\pi(' + R2 + ')^2\\frac{dr}{dt} \\Rightarrow \\frac{dr}{dt} = ' + tex(dr) + '$ cm/s',
        verify: { t: 'd', f: '(' + R2 + '**3 + 3*' + kv + '*x/4)**(1/3)', x: 0 } })], 'dr/dt = ' + kv + '/(4·' + R2 + '²) = ' + qt(dr) + ' cm/s.', { R2: R2, kv: kv });
  };
  reg('relrates', ['rr_ladder', 'rr_ladder', 'rr_square', 'rr_rect', 'rr_circle']);

  function tex(f) { f = q(f); return f.d === 1 ? sg(f.n) : (f.n < 0 ? '-' : '') + '\\frac{' + Math.abs(f.n) + '}{' + f.d + '}'; }
  // cubic with f′ = 6k(x − p)(x − q): f = k(2x³ − 3(p+q)x² + 6pq·x) + c   (Exam 2 #7/#10, Quiz 7/8 style)
  function cubicK(k, p, qq, c) { return [2 * k, -3 * k * (p + qq), 6 * k * p * qq, c]; }
  function derivChoices(cs) { // wrong f′ options that match his real slips
    var d = pder(cs), n = cs.length - 1;
    var slip = cs.slice(0, n).map(function (c, i) { var e = n - i; return e === 3 ? 2 * c : c * e; });       // (x³)′ written as 2x²  (Quiz 8)
    var keepC = d.concat([cs[n]]);                                                                     // kept the constant
    var signSlip = d.map(function (c, i) { return i === d.length - 1 ? -c : c; });
    return { ok: ptxt(d), bad: [[ptxt(slip), 'Power rule: (x³)′ = 3x², not 2x².'], [ptxt(keepC), 'The derivative of a constant is 0.'], [ptxt(signSlip), 'Check the sign of the last term.']] };
  }
  function pairPQ(r, lo, hi) { var p, qq; do { p = ri(r, lo, hi); qq = ri(r, lo, hi); } while (p >= qq); return [p, qq]; }
  function signChartRows(cs, cuts, k, labels) { // rows for f′ sign chart; k = sign of the leading factor of f′
    var d = pder(cs), py = ppy(cs), rows = [], b = [-Infinity].concat(cuts, [Infinity]);
    for (var i = 0; i + 1 < b.length; i++) {
      var m = midOf(b[i], b[i + 1]), sgn = qv(pev(d, F(Math.round(m * 1000), 1000))) > 0 ? '+' : '−';
      rows.push([iv(b[i], b[i + 1]), testCell(b[i], b[i + 1]), { in: 'sign', ans: sgn, verify: { t: 'dsign', f: py, x: m }, note: 'plug your test point into f′(x) and check its sign' },
        { in: 'pick', opts: labels || INC, ans: sgn === '+' ? 0 : 1, note: 'f′ > 0 means increasing, f′ < 0 means decreasing' }]);
    }
    return rows;
  }

  // =====================================================================================
  // SIGN CHARTS & EXTREMA (maxmin): first-derivative test, closed-interval method, second-derivative test
  // =====================================================================================
  GEN.sc_signchart = function (L, r) {
    var pq = pairPQ(r, -3, 4), p = pq[0], qq = pq[1], k = L === 1 ? 1 : pick(r, [1, -1]), c = ri(r, -6, 6);
    var cs = cubicK(k, p, qq, c), py = ppy(cs), d = pder(cs), dc = derivChoices(cs);
    var maxAt = k > 0 ? p : qq, minAt = k > 0 ? qq : p, fmax = pev(cs, maxAt), fmin = pev(cs, minAt);
    var stem = 'f(x) = ' + ptxt(cs) + '.  Find the intervals where f is increasing or decreasing, and the relative extrema.';
    var steps = [
      mc(r, 'Differentiate: f′(x) = ?', dc.ok, dc.bad, { work: '$f\'(x) = ' + ptxt(d) + ' = ' + sg(6 * k) + '(' + E.root_(p) + ')(' + E.root_(qq) + ')$' }),
      num('Critical numbers: solve f′(x) = 0. The SMALLER one is x = ?', F(p), { traps: [[qq, 'That is the larger one.'], [-p, 'Sign slip: (' + E.root_(p) + ') = 0 at x = ' + p + '.']], hints: ['Factor out ' + sg(6 * k) + ': f′(x) = ' + sg(6 * k) + '(x² ' + (-(p + qq) >= 0 ? '+ ' : '− ') + Math.abs(p + qq) + 'x ' + (p * qq >= 0 ? '+ ' : '− ') + Math.abs(p * qq) + ').'],
        work: 'Critical numbers: $x = ' + p + '$', verify: { t: 'crit', f: py, x: p } }),
      num('The LARGER critical number is x = ?', F(qq), { traps: [[-qq, 'Sign slip: (' + E.root_(qq) + ') = 0 at x = ' + qq + '.']], work: 'and $x = ' + qq + '$', verify: { t: 'crit', f: py, x: qq } }),
      table('Sign chart for f′(x): pick any test point in each interval, then the sign of f′ there, then what f does.', ['Interval', 'Test x', 'Sign of f′', 'f is'], signChartRows(cs, [p, qq], k),
        { work: 'f is ' + (k > 0 ? 'increasing on ' + iv(-Infinity, p) + ' and ' + iv(qq, Infinity) + ', decreasing on ' + iv(p, qq) : 'decreasing on ' + iv(-Infinity, p) + ' and ' + iv(qq, Infinity) + ', increasing on ' + iv(p, qq)),
          answerText: 'signs ' + (k > 0 ? '+ − +' : '− + −') }),
      mc(r, 'Reading the chart: f has a relative MAXIMUM at', 'x = ' + maxAt, [['x = ' + minAt, 'f′ goes − to + there: that is a minimum.'], ['both critical numbers', 'Only where f′ changes from + to −.'], ['no relative maximum', 'f′ does change from + to − at one of them.']], { work: 'rel. max at $x = ' + maxAt + '$, rel. min at $x = ' + minAt + '$', pace: 'recall' }),
      num('Relative maximum VALUE: f(' + maxAt + ') = ?', fmax, { traps: [[0, 'That is f′(' + maxAt + '). Plug into f itself.'], [maxAt, 'That is the x-value; the question asks for f(x).']], work: '$f(' + maxAt + ') = ' + qt(fmax) + '$', verify: { t: 'val', f: py, x: maxAt } }),
      num('Relative minimum VALUE: f(' + minAt + ') = ?', fmin, { traps: [[0, 'That is f′(' + minAt + '). Plug into f itself.'], [minAt, 'That is the x-value.']], work: '$f(' + minAt + ') = ' + qt(fmin) + '$', verify: { t: 'val', f: py, x: minAt } })];
    if (L === 1) steps.splice(5, 2);
    return item('maxmin', L, 'sc_signchart', stem, steps, 'f′ = ' + sg(6 * k) + '(' + E.root_(p) + ')(' + E.root_(qq) + '). Rel. max at x = ' + maxAt + (L > 1 ? ' (f = ' + qt(fmax) + ')' : '') + ', rel. min at x = ' + minAt + (L > 1 ? ' (f = ' + qt(fmin) + ')' : '') + '.', { cs: cs, p: p, q: qq });
  };
  GEN.sc_absext = function (L, r) {
    var pq, p, qq, lo, hi, k, guard = 0;
    do { pq = pairPQ(r, -4, 3); p = pq[0]; qq = pq[1]; lo = ri(r, -4, 2); hi = lo + ri(r, 2, 4); guard++; }
    while (guard < 200 && !((p > lo && p < hi) || (qq > lo && qq < hi)));
    k = pick(r, [1, -1]); var c = ri(r, -5, 8), cs = cubicK(k, p, qq, c), py = ppy(cs), d = pder(cs), dc = derivChoices(cs);
    var inside = [p, qq].filter(function (x) { return x > lo && x < hi; });
    var cands = [lo].concat(inside, [hi]).sort(function (a, b) { return a - b; });
    var vals = cands.map(function (x) { return pev(cs, x); }), mx = vals.reduce(function (a, b) { return qv(a) >= qv(b) ? a : b; }), mn = vals.reduce(function (a, b) { return qv(a) <= qv(b) ? a : b; });
    var inTxt = inside.length === 2 ? 'both x = ' + p + ' and x = ' + qq : 'only x = ' + inside[0];
    var stem = 'Find the absolute maximum and absolute minimum values of f(x) = ' + ptxt(cs) + ' on the interval [' + lo + ', ' + hi + '].';
    var steps = [
      mc(r, 'Differentiate: f′(x) = ?', dc.ok, dc.bad, { work: '$f\'(x) = ' + ptxt(d) + ' = ' + sg(6 * k) + '(' + E.root_(p) + ')(' + E.root_(qq) + ')$' }),
      mc(r, 'f′(x) = 0 at x = ' + p + ' and x = ' + qq + '. Which critical numbers are INSIDE [' + lo + ', ' + hi + ']?', inTxt,
        [['both x = ' + p + ' and x = ' + qq, 'Only keep the ones inside the interval.'], ['only x = ' + (inside.length === 1 && inside[0] === p ? qq : p), 'Check which one lies between ' + lo + ' and ' + hi + '.'], ['neither', 'At least one is inside.'], ['only x = ' + p, ''], ['only x = ' + qq, '']],
        { work: 'Critical numbers in $[' + lo + ', ' + hi + ']$: ' + inTxt.replace('only ', '').replace('both ', ''), pace: 'compute' }),
      table('Closed-interval method: evaluate f at the endpoints AND the critical numbers inside.', ['x', 'f(x)'],
        cands.map(function (x, i) { return ['x = ' + x + (x === lo || x === hi ? ' (endpoint)' : ' (critical)'), { in: 'num', ans: vals[i], verify: { t: 'val', f: py, x: x }, note: 'plug x = ' + x + ' into f (not f′)' }]; }),
        { work: cands.map(function (x, i) { return '$f(' + x + ') = ' + qt(vals[i]) + '$'; }).join(', '), answerText: cands.map(function (x, i) { return 'f(' + x + ') = ' + qt(vals[i]); }).join(', ') }),
      num('Absolute MAXIMUM value on [' + lo + ', ' + hi + '] = ?', mx, { traps: [[cands[vals.indexOf(mx)], 'That is where it happens; give the VALUE f(x).']], work: 'Abs. max $= ' + qt(mx) + '$ at $x = ' + cands[vals.indexOf(mx)] + '$', verify: { t: 'absmax', f: py, a: lo, b: hi } }),
      num('Absolute MINIMUM value on [' + lo + ', ' + hi + '] = ?', mn, { traps: [[cands[vals.indexOf(mn)], 'Give the VALUE f(x).']], work: 'Abs. min $= ' + qt(mn) + '$ at $x = ' + cands[vals.indexOf(mn)] + '$', verify: { t: 'absmin', f: py, a: lo, b: hi } })];
    return item('maxmin', L, 'sc_absext', stem, steps, 'Candidates ' + cands.join(', ') + ' give ' + vals.map(qt).join(', ') + '. Abs max ' + qt(mx) + ', abs min ' + qt(mn) + '.', { cs: cs, lo: lo, hi: hi });
  };
  GEN.sc_2ndtest = function (L, r) {
    var pq = pairPQ(r, -3, 4), p = pq[0], qq = pq[1], k = pick(r, [1, -1]), cs = cubicK(k, p, qq, ri(r, -5, 5)), py = ppy(cs), d = pder(cs), d2 = pder(d);
    var s1 = pev(d2, p), s2 = pev(d2, qq);
    function concl(v) { return qv(v) < 0 ? 'a local maximum' : qv(v) > 0 ? 'a local minimum' : 'no conclusion'; }
    var opt = [['a local maximum', ''], ['a local minimum', ''], ['no conclusion (test fails)', 'f″ is not 0 here.']];
    return item('maxmin', L, 'sc_2ndtest', 'f(x) = ' + ptxt(cs) + ' has critical numbers x = ' + p + ' and x = ' + qq + '. Use the Second Derivative Test to classify them.', [
      mc(r, 'Differentiate twice: f″(x) = ?', ptxt(d2), [[ptxt(d), 'That is f′(x). Differentiate once more.'], [ptxt([d2[0], -d2[1]]), 'Sign slip on the constant.'], [ptxt([d2[0] / 2, d2[1]]), 'Power rule: bring the 2 down.']], { work: '$f\'\'(x) = ' + ptxt(d2) + '$' }),
      num('f″(' + p + ') = ?', s1, { work: '$f\'\'(' + p + ') = ' + qt(s1) + '$', verify: { t: 'd2', f: py, x: p } }),
      mc(r, 'f″(' + p + ') = ' + qt(s1) + '. So at x = ' + p + ', f has', concl(s1), opt.filter(function (o) { return o[0] !== concl(s1); }).map(function (o) { return [o[0], o[1] || 'f″ < 0 means concave down: a max; f″ > 0: a min.']; }), { work: '$\\Rightarrow$ ' + concl(s1) + ' at $x = ' + p + '$', pace: 'recall' }),
      num('f″(' + qq + ') = ?', s2, { work: '$f\'\'(' + qq + ') = ' + qt(s2) + '$', verify: { t: 'd2', f: py, x: qq } }),
      mc(r, 'So at x = ' + qq + ', f has', concl(s2), opt.filter(function (o) { return o[0] !== concl(s2); }).map(function (o) { return [o[0], o[1] || 'f″ > 0 means concave up: a min; f″ < 0: a max.']; }), { work: '$\\Rightarrow$ ' + concl(s2) + ' at $x = ' + qq + '$', pace: 'recall' })],
      'f″ = ' + ptxt(d2) + ': f″(' + p + ') = ' + qt(s1) + ' → ' + concl(s1) + '; f″(' + qq + ') = ' + qt(s2) + ' → ' + concl(s2) + '.', { cs: cs });
  };
  reg('maxmin', ['sc_signchart', 'sc_signchart', 'sc_absext', 'sc_absext', 'sc_2ndtest']);

  // =====================================================================================
  // OPTIMIZATION (Quiz 9: fence 800 m, closest point on y = √x)
  // =====================================================================================
  GEN.op_fence = function (L, r) {
    var river = L === 1 || r() < 0.5;
    if (river) {
      var Lf = r() < 0.25 ? 800 : 40 * ri(r, 5, 50), x = Lf / 4, y = Lf / 2, A = x * y;
      var stem = 'A farmer has ' + Lf + ' m of fencing to enclose a rectangular field along a straight river. No fence is needed along the river. What dimensions give the largest area, and what is that area?';
      return item('optim', L, 'op_fence', stem, [
        mc(r, 'Let x = each side perpendicular to the river, y = the side parallel to it. The constraint is:', '2x + y = ' + Lf, [['2x + 2y = ' + Lf, 'No fence along the river: only ONE side of length y.'], ['x + y = ' + Lf, 'There are two sides of length x.'], ['xy = ' + Lf, 'That is the area, not the fence length.']], { work: 'Constraint: $2x + y = ' + Lf + '$, so $y = ' + Lf + ' - 2x$', pace: 'compute' }),
        mc(r, 'So the area as a function of x is:', 'A(x) = x(' + Lf + ' − 2x)', [['A(x) = x(' + Lf + ' − x)', 'Substitute y = ' + Lf + ' − 2x.'], ['A(x) = 2x + (' + Lf + ' − 2x)', 'Area multiplies the sides.'], ['A(x) = x(' + (Lf / 2) + ' − x)', 'y = ' + Lf + ' − 2x, not half of it.']], { work: '$A(x) = x(' + Lf + ' - 2x) = ' + Lf + 'x - 2x^2$', pace: 'compute' }),
        num('A′(x) = ' + Lf + ' − 4x. Set it to 0: x = ? (m)', F(x), { traps: [[Lf / 2, 'A′ = ' + Lf + ' − 4x (the derivative of 2x² is 4x).'], [Lf / 3, 'Solve ' + Lf + ' − 4x = 0.']], work: '$A\'(x) = ' + Lf + ' - 4x = 0 \\Rightarrow x = ' + x + '$', verify: { t: 'argmax', f: 'x*(' + Lf + ' - 2*x)', a: 0, b: Lf / 2 } }),
        num('Then y = ' + Lf + ' − 2x = ? (m)', F(y), { work: '$y = ' + Lf + ' - 2(' + x + ') = ' + y + '$', verify: { t: 'expr', e: Lf + ' - 2*' + x } }),
        num('Maximum area = ? (m²)', F(A), { traps: [[x * x, 'Area is x·y, not x².']], work: '$A = ' + x + '\\cdot ' + y + ' = ' + A + '$ m²', verify: { t: 'absmax', f: 'x*(' + Lf + ' - 2*x)', a: 0, b: Lf / 2 } }),
        mc(r, 'Why is this a MAXIMUM?', 'A″(x) = −4 < 0 (concave down)', [['A″(x) = 4 > 0', 'A″ = −4: the parabola opens down.'], ['A′(x) = 0 is enough', 'A′ = 0 only finds candidates; check A″ or the endpoints.'], ['because x > 0', 'That is the domain, not the test.']], { work: '$A\'\'(x) = -4 < 0$, so it is a max.', pace: 'recall' })],
        x + ' m by ' + y + ' m, area ' + A + ' m².', { L: Lf, v: 'river' });
    }
    var Lb = 12 * ri(r, 10, 100), xb = Lb / 6, yb = Lb / 4, Ab = xb * yb;
    return item('optim', L, 'op_fence', 'A rancher has ' + Lb + ' m of fencing to build a rectangular pen split into two equal halves by one extra fence parallel to two of the sides. What is the largest total area?', [
      mc(r, 'Let x = length of each of the 3 parallel fences, y = the other two sides. The constraint is:', '3x + 2y = ' + Lb, [['2x + 2y = ' + Lb, 'Count the divider too: three fences of length x.'], ['3x + 3y = ' + Lb, 'Only two sides have length y.'], ['x + y = ' + Lb, 'Count every piece of fence.']], { work: '$3x + 2y = ' + Lb + '$, so $y = \\frac{' + Lb + ' - 3x}{2}$', pace: 'compute' }),
      mc(r, 'So the area as a function of x is:', 'A(x) = x(' + Lb + ' − 3x)/2', [['A(x) = x(' + Lb + ' − 3x)', 'y = (' + Lb + ' − 3x)/2: keep the /2.'], ['A(x) = x(' + Lb + ' − 2x)/3', 'Solve 3x + 2y = ' + Lb + ' for y.'], ['A(x) = 3x·2y', 'Area of the whole pen is x·y.']], { work: '$A(x) = \\frac{' + Lb + 'x - 3x^2}{2}$', pace: 'compute' }),
      num('A′(x) = (' + Lb + ' − 6x)/2 = 0 ⇒ x = ? (m)', F(xb), { traps: [[Lb / 3, 'd/dx(3x²) = 6x.'], [Lb / 4, 'Solve ' + Lb + ' − 6x = 0.']], work: '$A\'(x) = \\frac{' + Lb + ' - 6x}{2} = 0 \\Rightarrow x = ' + xb + '$', verify: { t: 'argmax', f: 'x*(' + Lb + ' - 3*x)/2', a: 0, b: Lb / 3 } }),
      num('Then y = ? (m)', F(yb), { work: '$y = \\frac{' + Lb + ' - 3(' + xb + ')}{2} = ' + yb + '$', verify: { t: 'expr', e: '(' + Lb + ' - 3*' + xb + ')/2' } }),
      num('Maximum total area = ? (m²)', F(Ab), { work: '$A = ' + xb + '\\cdot ' + yb + ' = ' + Ab + '$ m²', verify: { t: 'absmax', f: 'x*(' + Lb + ' - 3*x)/2', a: 0, b: Lb / 3 } })],
      xb + ' m by ' + yb + ' m, total area ' + Ab + ' m².', { L: Lb, v: 'split' });
  };
  GEN.op_closest = function (L, r) {
    var a = ri(r, 1, L === 1 ? 6 : 15), xs = sub(a, F(1, 2)), d2 = sub(a, F(1, 4));
    var stem = 'Find the point on the curve y = √x that is closest to the point (' + a + ', 0).';
    return item('optim', L, 'op_closest', stem, [
      mc(r, 'Why is it OK to minimize D² instead of the distance D?', 'D ≥ 0, so D and D² are smallest at the same x', [['D² is always smaller than D', 'Not true (e.g. D = 3).'], ['the square root has no derivative', 'It does; D² is just easier.'], ['D² = D for distances', 'No: they differ, but they are minimized at the same point.']], { work: 'Minimize $D^2$ (same minimizer as $D$).', pace: 'recall' }),
      mc(r, 'A point on the curve is (x, √x). Then D²(x) = ?', '(x − ' + a + ')² + x', [['(x − ' + a + ')² + x²', 'y² = (√x)² = x, not x².'], ['(x − ' + a + ') + √x', 'Distance squared: square both differences.'], ['(x − ' + a + ')² + (√x − ' + a + ')²', 'The target point has y = 0.']], { work: '$D^2(x) = (x - ' + a + ')^2 + (\\sqrt{x})^2 = (x - ' + a + ')^2 + x$', pace: 'compute' }),
      num('d/dx[D²] = 2(x − ' + a + ') + 1 = 0 ⇒ x = ?', xs, { traps: [[a, 'Solve 2(x − ' + a + ') + 1 = 0.'], [add(a, F(1, 2)), 'Sign: 2x − ' + (2 * a) + ' + 1 = 0 ⇒ x = ' + qt(xs) + '.']], work: '$2(x - ' + a + ') + 1 = 0 \\Rightarrow x = ' + tex(xs) + '$', verify: { t: 'argmin', f: '(x - ' + a + ')**2 + x', a: 0, b: a + 5 } }),
      num('The minimum value of D² is ?', d2, { traps: [[xs, 'That is x; plug it into D²(x).']], work: '$D^2 = (' + tex(sub(xs, a)) + ')^2 + ' + tex(xs) + ' = ' + tex(d2) + '$', verify: { t: 'absmin', f: '(x - ' + a + ')**2 + x', a: 0, b: a + 5 } }),
      mc(r, 'So the closest point is:', '(' + qt(xs) + ', √(' + qt(xs) + '))', [['(' + qt(xs) + ', 0)', 'The point is ON the curve: y = √x.'], ['(' + a + ', √' + a + ')', 'Use the x you found, not ' + a + '.'], ['(' + qt(xs) + ', ' + qt(d2) + ')', 'y = √x, not D².']], { work: 'Closest point: $(' + tex(xs) + ', \\sqrt{' + tex(xs) + '})$', pace: 'recall' })],
      'Minimize D² = (x − ' + a + ')² + x: x = ' + qt(xs) + ', point (' + qt(xs) + ', √(' + qt(xs) + ')), D² = ' + qt(d2) + '.', { a: a });
  };
  GEN.op_box = function (L, r) {
    var S = 6 * ri(r, 2, 10), x = S / 6, V = x * (S - 2 * x) * (S - 2 * x);
    return item('optim', L, 'op_box', 'An open-top box is made from a ' + S + ' in by ' + S + ' in square of cardboard by cutting equal squares of side x from each corner and folding up the sides. What x gives the largest volume, and what is that volume?', [
      mc(r, 'Volume as a function of x:', 'V(x) = x(' + S + ' − 2x)²', [['V(x) = x(' + S + ' − x)²', 'A square is cut from BOTH ends of each side: ' + S + ' − 2x.'], ['V(x) = (' + S + ' − 2x)²', 'Multiply by the height x.'], ['V(x) = x²(' + S + ' − 2x)', 'Height x times base (' + S + ' − 2x)².']], { work: '$V(x) = x(' + S + ' - 2x)^2$, $0 < x < ' + (S / 2) + '$', pace: 'compute' }),
      mc(r, 'V′(x) = (' + S + ' − 2x)(' + S + ' − 6x), so V′ = 0 at x = ' + (S / 2) + ' or x = ' + x + '. Which one is the max?', 'x = ' + x, [['x = ' + (S / 2), 'At x = ' + (S / 2) + ' the box has no base: V = 0.'], ['both', 'Only one is inside 0 < x < ' + (S / 2) + ' with V > 0.'], ['neither', 'One of them is the max.']], { work: '$V\'(x) = (' + S + ' - 2x)(' + S + ' - 6x) = 0 \\Rightarrow x = ' + x + '$', pace: 'recall' }),
      num('x = ? (in)', F(x), { work: '$x = ' + x + '$ in', verify: { t: 'argmax', f: 'x*(' + S + ' - 2*x)**2', a: 0, b: S / 2 } }),
      num('Maximum volume V(' + x + ') = ? (in³)', F(V), { traps: [[x * (S - x) * (S - x), 'Use ' + S + ' − 2x.']], work: '$V = ' + x + '(' + (S - 2 * x) + ')^2 = ' + V + '$ in³', verify: { t: 'absmax', f: 'x*(' + S + ' - 2*x)**2', a: 0, b: S / 2 } })],
      'x = ' + x + ' in, V = ' + V + ' in³.', { S: S });
  };
  reg('optim', ['op_fence', 'op_fence', 'op_closest', 'op_box']);

  // =====================================================================================
  // L'HÔPITAL (Quiz 9: (b) quotient-rule misuse, (c) missed chain factor)
  // =====================================================================================
  GEN.lh_rule = function (L, r) {
    var fam = pick(r, L === 1 ? ['sin', 'exp', 'poly'] : L === 2 ? ['sin', 'exp', 'ln', 'pow', 'tan', 'inf'] : ['cos2', 'ln', 'tan', 'inf', 'exp', 'lnx']);
    var a = ri(r, 2, 6), b = ri(r, 1, 5), c, top, bot, topD, botD, ans, at = '0', form = '0/0', py, chainSlip = null, twice = false, d2t = '', d2b = '';
    function ax(v) { return (v === 1 ? '' : v) + 'x'; }
    if (fam === 'sin') { top = 'sin(' + ax(a) + ')'; bot = ax(b); topD = a + 'cos(' + ax(a) + ')'; botD = String(b); ans = F(a, b); py = 'sin(' + a + '*x)/(' + b + '*x)'; chainSlip = F(1, b); }
    else if (fam === 'tan') { top = 'tan(' + ax(a) + ')'; bot = ax(b); topD = a + 'sec²(' + ax(a) + ')'; botD = String(b); ans = F(a, b); py = 'tan(' + a + '*x)/(' + b + '*x)'; chainSlip = F(1, b); }
    else if (fam === 'exp') { top = 'e^(' + ax(a) + ') − 1'; bot = ax(b); topD = a + 'e^(' + ax(a) + ')'; botD = String(b); ans = F(a, b); py = '(exp(' + a + '*x) - 1)/(' + b + '*x)'; chainSlip = F(1, b); }
    else if (fam === 'ln') { top = 'ln(1 + ' + ax(a) + ')'; bot = ax(b); topD = a + '/(1 + ' + ax(a) + ')'; botD = String(b); ans = F(a, b); py = 'log(1 + ' + a + '*x)/(' + b + '*x)'; chainSlip = F(1, b); }
    else if (fam === 'poly') { c = ri(r, 1, 5); top = 'x² − ' + (c * c); bot = 'x − ' + c; at = String(c); topD = '2x'; botD = '1'; ans = F(2 * c); py = '(x**2 - ' + (c * c) + ')/(x - ' + c + ')'; }
    else if (fam === 'pow') { var n = ri(r, 3, 7); top = 'x' + E.sup(n) + ' − 1'; bot = 'x − 1'; at = '1'; topD = n + 'x' + E.sup(n - 1); botD = '1'; ans = F(n); py = '(x**' + n + ' - 1)/(x - 1)'; }
    else if (fam === 'lnx') { top = 'ln(x)'; bot = 'x − 1'; at = '1'; topD = '1/x'; botD = '1'; ans = F(1); py = 'log(x)/(x - 1)'; }
    else if (fam === 'inf') { var p1 = ri(r, 1, 6), p2 = ri(r, 1, 6), k1 = ri(r, 1, 9); top = p1 + 'x² + ' + k1 + 'x'; bot = p2 + 'x² + 1'; at = '∞'; form = '∞/∞'; topD = (2 * p1) + 'x + ' + k1; botD = (2 * p2) + 'x'; ans = F(p1, p2); py = '(' + p1 + '*x**2 + ' + k1 + '*x)/(' + p2 + '*x**2 + 1)'; twice = true; d2t = String(2 * p1); d2b = String(2 * p2); }
    else { top = '1 − cos(' + ax(a) + ')'; bot = 'x²'; topD = a + 'sin(' + ax(a) + ')'; botD = '2x'; ans = F(a * a, 2); py = '(1 - cos(' + a + '*x))/x**2'; twice = true; d2t = (a * a) + 'cos(' + ax(a) + ')'; d2b = '2'; chainSlip = F(a, 2); }
    var limTex = '\\lim_{x \\to ' + (at === '∞' ? '\\infty' : at) + '}';
    var stem = 'Evaluate  $' + limTex + ' \\frac{' + top + '}{' + bot + '}$';
    var steps = [
      mc(r, 'Plug in x → ' + at + '. What form do you get?', form, [[form === '0/0' ? '∞/∞' : '0/0', 'Check the top and bottom separately.'], ['a number (no extra work)', 'Plugging in gives an indeterminate form.'], ['1/0', 'The top also goes to ' + (form === '0/0' ? '0' : '∞') + '.']], { work: 'Form $' + (form === '0/0' ? '\\frac{0}{0}' : '\\frac{\\infty}{\\infty}') + '$: L\'Hôpital applies.', pace: 'recall' }),
      mc(r, 'L\'Hôpital\'s rule says the limit equals the limit of:', 'f′(x) / g′(x)  (top′ over bottom′)', [['(f/g)′  (quotient rule)', 'Quiz 9 slip: do NOT use the quotient rule. Differentiate top and bottom separately.'], ['f′(x) · g′(x)', 'It is a ratio of derivatives.'], ['f(x) / g′(x)', 'Differentiate the top too.']], { pace: 'recall' }),
      mc(r, 'Differentiate top and bottom separately: the new fraction is', topD + '  over  ' + botD, [[(fam === 'poly' || fam === 'pow' || fam === 'lnx' || fam === 'inf') ? topD.replace(/^\d+/, '') + '  over  ' + botD + ' + 1' : topD.replace(/^\d+/, '') + '  over  ' + botD, 'Chain rule: the inside derivative ' + a + ' multiplies (Quiz 9 (c) slip).'], [botD + '  over  ' + topD, 'Top′ goes on top.'], [topD + '  over  ' + bot, 'Differentiate the bottom too.']],
        { work: '$= ' + limTex + ' \\frac{' + topD + '}{' + botD + '}$' })];
    if (twice) steps.push(mc(r, 'Plugging in still gives ' + (fam === 'inf' ? '∞/∞' : '0/0') + '. Apply the rule again:', d2t + '  over  ' + d2b, [[d2b + '  over  ' + d2t, 'Top′ over bottom′.'], [d2t + '  over  ' + botD, 'Differentiate the bottom again too.']], { work: '$= ' + limTex + ' \\frac{' + d2t + '}{' + d2b + '}$' }));
    steps.push(num('Now evaluate the limit:', ans, { traps: chainSlip ? [[chainSlip, 'You dropped the chain-rule factor ' + a + '.'], [0, 'Plug in after differentiating; it is not 0.']] : [[0, 'Not 0: differentiate first, then plug in.']],
      work: '$= ' + tex(ans) + '$', verify: { t: 'lim', f: py, x: at === '∞' ? 'oo' : Number(at) } }));
    return item('lhop', L, 'lh_rule', stem, steps, 'L\'Hôpital: ' + topD + ' over ' + botD + (twice ? ', then again' : '') + ' → ' + qt(ans) + '.', { fam: fam });
  };
  reg('lhop', ['lh_rule']);

  // =====================================================================================
  // FULL CURVE ANALYSIS (shapes): Quiz 7 x³ − 12x − 5, Quiz 8 2x³ − 3x² − 12x + 1; plot steps on a grid
  // =====================================================================================
  GEN.cv_full = function (L, r) {
    var cs, p, qq, k;
    if (r() < 0.4) { var m = ri(r, 1, 3); p = -m; qq = m; k = 1; cs = [1, 0, -3 * m * m, ri(r, -8, 8)]; }
    else { var pq = pairPQ(r, -3, 3); p = pq[0]; qq = pq[1]; k = pick(r, [1, 1, -1]); cs = cubicK(k, p, qq, ri(r, -6, 6)); }
    var py = ppy(cs), d = pder(cs), d2 = pder(d), dc = derivChoices(cs), lead = cs[0] * 3;
    var maxAt = lead > 0 ? p : qq, minAt = lead > 0 ? qq : p, xi = F(-d2[1], d2[0]), yi = pev(cs, xi), fppAtXi = pev(d, xi);
    var stem = 'f(x) = ' + ptxt(cs) + '.  (a) Where is f increasing / decreasing? (b) Local max and min values. (c) Concavity and the inflection point.';
    var concRows = [[iv(-Infinity, xi), testCell(-Infinity, xi), { in: 'sign', ans: d2[0] > 0 ? '−' : '+', verify: { t: 'd2sign', f: py, x: qv(xi) - 1 }, note: 'plug your test point into f″(x)' }, { in: 'pick', opts: CONC, ans: d2[0] > 0 ? 1 : 0, note: 'f″ > 0 is concave up, f″ < 0 is concave down (Quiz 7 had these backwards)' }],
      [iv(xi, Infinity), testCell(xi, Infinity), { in: 'sign', ans: d2[0] > 0 ? '+' : '−', verify: { t: 'd2sign', f: py, x: qv(xi) + 1 }, note: 'plug your test point into f″(x)' }, { in: 'pick', opts: CONC, ans: d2[0] > 0 ? 0 : 1, note: 'f″ > 0 is concave up, f″ < 0 is concave down' }]];
    var steps = [
      mc(r, 'Differentiate: f′(x) = ?', dc.ok, dc.bad, { work: '$f\'(x) = ' + ptxt(d) + '$' }),
      num('Critical numbers (f′ = 0): the smaller one is x = ?', F(p), { traps: [[qq, 'That is the larger one.'], [-p, 'Sign slip.']], work: 'Critical numbers $x = ' + p + '$', verify: { t: 'crit', f: py, x: p } }),
      num('The larger critical number is x = ?', F(qq), { work: 'and $x = ' + qq + '$', verify: { t: 'crit', f: py, x: qq } }),
      table('(a) Sign chart for f′:', ['Interval', 'Test x', 'Sign of f′', 'f is'], signChartRows(cs, [p, qq], lead), { work: 'Increasing where $f\' > 0$, decreasing where $f\' < 0$ (chart above).', answerText: 'signs ' + (lead > 0 ? '+ − +' : '− + −') }),
      num('(b) Local MAX value f(' + maxAt + ') = ?', pev(cs, maxAt), { traps: [[0, 'Plug into f, not f′.']], work: 'Local max $f(' + maxAt + ') = ' + qt(pev(cs, maxAt)) + '$', verify: { t: 'val', f: py, x: maxAt } }),
      num('Local MIN value f(' + minAt + ') = ?', pev(cs, minAt), { traps: [[0, 'Plug into f, not f′.']], work: 'Local min $f(' + minAt + ') = ' + qt(pev(cs, minAt)) + '$', verify: { t: 'val', f: py, x: minAt } }),
      mc(r, '(c) Differentiate again: f″(x) = ?', ptxt(d2), [[ptxt(d), 'That is f′. Differentiate once more.'], [ptxt([d2[0], -d2[1]]), 'Sign slip on the constant.'], [ptxt([d2[0] / 2, d2[1]]), 'Bring the power down: (x²)′ = 2x.']], { work: '$f\'\'(x) = ' + ptxt(d2) + '$' }),
      num('f″(x) = 0 at x = ? (the inflection x-value)', xi, { traps: [[-qv(xi), 'Sign slip solving f″ = 0.']], work: '$f\'\'(x) = 0 \\Rightarrow x = ' + tex(xi) + '$', verify: { t: 'infl', f: py, x: qv(xi) } }),
      table('Concavity chart for f″:', ['Interval', 'Test x', 'Sign of f″', 'f is'], concRows, { work: 'Concave ' + (d2[0] > 0 ? 'down on ' + iv(-Infinity, xi) + ', up on ' + iv(xi, Infinity) : 'up on ' + iv(-Infinity, xi) + ', down on ' + iv(xi, Infinity)), answerText: 'concavity changes at x = ' + qt(xi) }),
      num('The inflection point is (' + qt(xi) + ', y). y = f(' + qt(xi) + ') = ?', yi, { traps: [[0, 'That is f″(' + qt(xi) + '). The y-value comes from f itself (Quiz 7 slip).'], [fppAtXi, 'That is f′(' + qt(xi) + '). Plug into f.']], work: 'Inflection point $(' + tex(xi) + ', ' + tex(yi) + ')$', verify: { t: 'val', f: py, x: qv(xi) } })];
    if (L === 1) steps = steps.slice(0, 6);
    return item('shapes', L, 'cv_full', stem, steps, 'Critical numbers ' + p + ', ' + qq + '; local max f(' + maxAt + ') = ' + qt(pev(cs, maxAt)) + ', local min f(' + minAt + ') = ' + qt(pev(cs, minAt)) + (L > 1 ? '; inflection (' + qt(xi) + ', ' + qt(yi) + ')' : '') + '.', { cs: cs });
  };
  // f(x) = s·[(x − h)³ − 3(x − h)] + k: every key point lands on the integer grid, so he can plot them by tapping
  GEN.cv_plot = function (L, r) {
    var h = ri(r, -2, 2), k = ri(r, -2, 2), s = pick(r, [1, -1]);
    var cs = [s, -3 * s * h, 3 * s * h * h - 3 * s, s * (-h * h * h + 3 * h) + k], py = ppy(cs), d = pder(cs);
    var fn = function (x) { var u = x - h; return s * (u * u * u - 3 * u) + k; };
    var maxX = s > 0 ? h - 1 : h + 1, minX = s > 0 ? h + 1 : h - 1;
    var grid = { x0: h - 3, x1: h + 3, y0: k - 4, y1: k + 4, dx: 1, dy: 1 };
    var curve = sampleCurve(fn, h - 2.6, h + 2.6, 80).filter(function (pt) { return pt[1] >= grid.y0 - 0.5 && pt[1] <= grid.y1 + 0.5; });
    var stem = 'f(x) = ' + ptxt(cs) + '.  Find and PLOT the local max, local min and inflection point, then mark where f rises/falls and its concavity.';
    var steps = [
      mc(r, 'Differentiate: f′(x) = ?', ptxt(d), derivChoices(cs).bad, { work: '$f\'(x) = ' + ptxt(d) + ' = ' + sg(3 * s) + '(' + E.root_(h - 1) + ')(' + E.root_(h + 1) + ')$' }),
      num('f′(x) = 0 at two x-values. The smaller is x = ?', F(h - 1), { traps: [[h + 1, 'That is the larger one.']], work: 'Critical numbers $x = ' + (h - 1) + ',\\ ' + (h + 1) + '$', verify: { t: 'crit', f: py, x: h - 1 } }),
      plot('Tap the graph to place the LOCAL MAX, the LOCAL MIN and the INFLECTION POINT (3 points). Tap a point again to remove it.', { mode: 'points', grid: grid, curve: curve, tol: 0.5,
        targets: [{ x: maxX, y: fn(maxX), why: 'local max', verify: { t: 'val', f: py, x: maxX } }, { x: minX, y: fn(minX), why: 'local min', verify: { t: 'val', f: py, x: minX } }, { x: h, y: k, why: 'inflection', verify: { t: 'infl', f: py, x: h } }] },
        { work: 'Local max $(' + maxX + ', ' + fn(maxX) + ')$, local min $(' + minX + ', ' + fn(minX) + ')$, inflection $(' + h + ', ' + k + ')$', answerText: 'max (' + maxX + ', ' + fn(maxX) + '), min (' + minX + ', ' + fn(minX) + '), inflection (' + h + ', ' + k + ')',
          hints: ['Local max/min: f′ = 0 at x = ' + (h - 1) + ' and ' + (h + 1) + '; find f there. Inflection: f″ = ' + sg(6 * s) + '(' + E.root_(h) + ') = 0.'] }),
      plot('Tap each stretch of the x-axis to mark where f is increasing ↗ or decreasing ↘.', { mode: 'regions', grid: grid, curve: curve, cuts: [h - 1, h + 1], opts: ['↗ increasing', '↘ decreasing'], ans: s > 0 ? [0, 1, 0] : [1, 0, 1], why: 'check the sign of f′ there.',
        verify: [-1, 0, 1].map(function (o) { return { t: 'dsign', f: py, x: h + 2 * o }; }) }, { work: 'Increasing on ' + (s > 0 ? iv(-Infinity, h - 1) + ' ∪ ' + iv(h + 1, Infinity) : iv(h - 1, h + 1)), answerText: s > 0 ? '↗ ↘ ↗' : '↘ ↗ ↘' }),
      plot('Now mark the concavity on each side of the inflection point.', { mode: 'regions', grid: grid, curve: curve, cuts: [h], opts: ['∪ concave up', '∩ concave down'], ans: s > 0 ? [1, 0] : [0, 1], why: 'f″ > 0 means concave up.',
        verify: [{ t: 'd2sign', f: py, x: h - 1 }, { t: 'd2sign', f: py, x: h + 1 }] }, { work: 'Concave ' + (s > 0 ? 'down on ' + iv(-Infinity, h) + ', up on ' + iv(h, Infinity) : 'up on ' + iv(-Infinity, h) + ', down on ' + iv(h, Infinity)), answerText: s > 0 ? '∩ then ∪' : '∪ then ∩' })];
    if (L === 1) steps.splice(4, 1);
    return item('shapes', L, 'cv_plot', stem, steps, 'Max (' + maxX + ', ' + fn(maxX) + '), min (' + minX + ', ' + fn(minX) + '), inflection (' + h + ', ' + k + ').', { cs: cs, h: h, k: k, s: s });
  };
  reg('shapes', ['cv_full', 'cv_full', 'cv_plot', 'cv_plot']);

  // =====================================================================================
  // IMPLICIT DIFFERENTIATION & TANGENT LINES (Exam 2 #1 xy product rule, #2 tangent to 2 sin x; Quiz 4 e^x cos x at 0)
  // =====================================================================================
  GEN.im_tangent = function (L, r) {
    var a, b, c, x0, y0, den, num_, guard = 0;
    do { a = ri(r, 1, 3); b = nz(r, -3, 3); c = ri(r, 1, 3); x0 = nz(r, -2, 2); y0 = nz(r, -2, 2); den = b * x0 + 2 * c * y0; num_ = 2 * a * x0 + b * y0; guard++; } while ((den === 0 || num_ === 0) && guard < 100);
    var K = a * x0 * x0 + b * x0 * y0 + c * y0 * y0, m = F(-num_, den), bInt = sub(y0, mul(m, x0));
    function co(v, s) { return (v === 1 ? '' : v === -1 ? '−' : sg(v)) + s; }
    var bk = b === 1 ? '' : b === -1 ? '−' : sg(b), bAbs = Math.abs(b) === 1 ? '' : Math.abs(b), bTerm = (b < 0 ? ' − ' : ' + ') + bAbs;
    var eq = co(a, 'x²') + ' ' + (b < 0 ? '− ' : '+ ') + co(Math.abs(b), 'xy') + ' + ' + co(c, 'y²') + ' = ' + K;
    var Fpy = '(' + a + ')*x**2 + (' + b + ')*x*y + (' + c + ')*y**2';
    var stem = 'Find the tangent line to the curve  ' + eq + '  at the point (' + x0 + ', ' + y0 + ').';
    return item('implicit', L, 'im_tangent', stem, [
      mc(r, 'd/dx of the xy-term ' + co(b, 'xy') + ' is:', bk + '(y + x·y′)', [[(bk || '1') + '·y′', 'Exam 2 slip: xy is a PRODUCT, so use the product rule: (xy)′ = y + x·y′.'], [bk + 'x·y′', 'Product rule: you also need the y·1 term.'], [bk + '(y + y′)', 'The y′ gets multiplied by x.']], { work: '$\\frac{d}{dx}(' + bk + 'xy) = ' + bk + '(y + xy\')$', pace: 'recall' }),
      num('Plug in (' + x0 + ', ' + y0 + ') and solve for y′. Slope m = ?', m, { traps: [[F(num_, den), 'Sign: y′ = −(terms without y′)/(coefficient of y′).'], [F(-2 * a * x0, 2 * c * y0), 'Do not drop the xy-term (product rule).']],
        hints: ['Differentiate: ' + (2 * a) + 'x' + bTerm + '(y + x·y′) + ' + (2 * c) + 'y·y′ = 0.', 'At the point: ' + num_ + ' + (' + den + ')·y′ = 0.'], work: '$' + (2 * a) + 'x' + bTerm + '(y + xy\') + ' + (2 * c) + 'y\\,y\' = 0 \\Rightarrow y\' = ' + tex(m) + '$',
        verify: { t: 'impl', F: Fpy, x: x0, y: y0 } }),
      num('Tangent line y = m·x + b through (' + x0 + ', ' + y0 + '). b = ?', bInt, { traps: [[add(y0, mul(m, x0)), 'b = y₀ − m·x₀ (sign).']], work: '$y = ' + tex(m) + 'x ' + (qv(bInt) < 0 ? '' : '+ ') + tex(bInt) + '$', verify: { t: 'expr', e: '(' + y0 + ') - (' + m.n + '/' + m.d + ')*(' + x0 + ')' } })],
      'y′ = ' + qt(m) + ' at (' + x0 + ', ' + y0 + '); tangent line y = ' + qt(m) + 'x + ' + qt(bInt) + '.', { a: a, b: b, c: c, x0: x0, y0: y0 });
  };
  GEN.tl_exp = function (L, r) {
    var fam = pick(r, ['ecos', 'esin', 'line']), a = nz(r, -3, 3), bb = ri(r, 1, 4), p = nz(r, -4, 4), qq = nz(r, -4, 4), f, fd, y0, s0, py, wrongD;
    var eax = 'e^(' + (a === 1 ? '' : a === -1 ? '−' : a) + 'x)', bx = (bb === 1 ? '' : bb) + 'x';
    if (fam === 'ecos') { f = eax + '·cos(' + bx + ')'; fd = (a === 1 ? '' : sg(a)) + eax + 'cos(' + bx + ') − ' + (bb === 1 ? '' : bb) + eax + 'sin(' + bx + ')'; y0 = 1; s0 = a; py = 'exp(' + a + '*x)*cos(' + bb + '*x)'; wrongD = '−' + (bb === 1 ? '' : bb) + eax + 'sin(' + bx + ')'; }
    else if (fam === 'esin') { f = eax + '·sin(' + bx + ')'; fd = (a === 1 ? '' : sg(a)) + eax + 'sin(' + bx + ') + ' + (bb === 1 ? '' : bb) + eax + 'cos(' + bx + ')'; y0 = 0; s0 = bb; py = 'exp(' + a + '*x)*sin(' + bb + '*x)'; wrongD = (bb === 1 ? '' : bb) + eax + 'cos(' + bx + ')'; }
    else { f = '(' + E.lin(p, qq) + ')' + eax; fd = p + eax + ' + ' + (a === 1 ? '' : sg(a)) + '(' + E.lin(p, qq) + ')' + eax; y0 = qq; s0 = p + a * qq; py = '(' + p + '*x + ' + qq + ')*exp(' + a + '*x)'; wrongD = p + eax; }
    return item('implicit', L, 'tl_exp', 'Find the equation of the tangent line to y = ' + f + ' at x = 0.', [
      mc(r, 'Differentiate (product rule): y′ = ?', fd, [[wrongD, 'Product rule: u′v + uv′. You only kept one term.'], [fd.replace(/ [−+] /, ' · '), 'It is a SUM of two products.']], { work: '$y\' = ' + fd + '$' }),
      num('y(0) = ?', F(y0), { traps: [[1 - y0, 'e⁰ = 1, cos 0 = 1, sin 0 = 0.']], work: '$y(0) = ' + y0 + '$', verify: { t: 'val', f: py, x: 0 } }),
      num('Slope y′(0) = ?', F(s0), { traps: [[y0, 'That is y(0); plug into y′.']], work: '$y\'(0) = ' + s0 + '$', verify: { t: 'd', f: py, x: 0 } }),
      num('Tangent line y = m·x + b. b = ?', F(y0), { work: 'Tangent line: $y = ' + (s0 === 1 ? '' : s0 === -1 ? '-' : s0) + 'x ' + (y0 < 0 ? '- ' + (-y0) : '+ ' + y0) + '$', verify: { t: 'val', f: py, x: 0 } })],
      'y(0) = ' + y0 + ', y′(0) = ' + s0 + ', so y = ' + s0 + 'x + ' + y0 + '.', { fam: fam });
  };
  GEN.tl_trig = function (L, r) {
    var A = ri(r, 2, 5), useSin = r() < 0.6;
    var f = A + (useSin ? 'sin x' : 'cos x'), at = useSin ? 'π/6' : 'π/3', y0 = F(A, 2), r3 = A % 2 ? A + '√3/2' : (A === 2 ? '' : A / 2) + '√3', slope = (useSin ? '' : '−') + r3;
    var py = A + '*' + (useSin ? 'sin' : 'cos') + '(x)', xv = useSin ? 'pi/6' : 'pi/3';
    var yTex = tex(y0), mTex = (useSin ? '' : '-') + (A % 2 ? '\\frac{' + A + '\\sqrt{3}}{2}' : (A === 2 ? '' : A / 2) + '\\sqrt{3}');
    return item('implicit', L, 'tl_trig', 'Find the tangent line to y = ' + f + ' at x = ' + at + '.', [
      num('Point first: y(' + at + ') = ?', y0, { traps: [[A, (useSin ? 'sin(π/6)' : 'cos(π/3)') + ' = 1/2.']], work: '$y(' + at + ') = ' + yTex + '$', verify: { t: 'expr', e: py.replace('(x)', '(' + xv + ')') } }),
      mc(r, 'Slope: y′(' + at + ') = ?', slope, [[(useSin ? '' : '−') + qt(F(A, 2)), (useSin ? 'cos(π/6) = √3/2' : 'sin(π/3) = √3/2') + '.'], [useSin ? '−' + r3 : r3, useSin ? 'd/dx sin = +cos.' : 'd/dx cos = −sin.'], [A + '√3', 'cos(π/6) = √3/2, not √3.']], { work: '$y\' = ' + A + (useSin ? '\\cos x' : '(-\\sin x)') + ',\\ m = ' + mTex + '$' }),
      mc(r, 'So the tangent line (point-slope form) is:', 'y − ' + qt(y0) + ' = ' + slope + '·(x − ' + at + ')', [['y = ' + slope + '·x', 'The line must pass through (' + at + ', ' + qt(y0) + ').'], ['y − ' + qt(y0) + ' = ' + slope + '·x', 'Use (x − ' + at + ').'], ['y − ' + at + ' = ' + slope + '·(x − ' + qt(y0) + ')', 'x and y are swapped.']], { work: '$y - ' + yTex + ' = ' + mTex + '\\left(x - ' + (useSin ? '\\frac{\\pi}{6}' : '\\frac{\\pi}{3}') + '\\right)$', pace: 'compute' })],
      'Point (' + at + ', ' + qt(y0) + '), slope ' + slope + '.', { A: A, sin: useSin });
  };
  reg('implicit', ['im_tangent', 'tl_exp', 'tl_trig']);

  // =====================================================================================
  // POSITION & VELOCITY (Exam 1 #10: s(t) = H − 8t − 16t², v = s′; Quiz 6)
  // =====================================================================================
  GEN.pv_thrown = function (L, r) {
    var T = ri(r, 1, 4), v0 = pick(r, [8, 16, 24, 32]), H = v0 * T + 16 * T * T, py = H + ' - ' + v0 + '*x - 16*x**2';
    return item('posvel', L, 'pv_thrown', 'A ball is thrown DOWN from a ' + H + ' ft roof. Its height after t seconds is s(t) = ' + H + ' − ' + v0 + 't − 16t² (ft).', [
      mc(r, 'Differentiate to get the velocity: v(t) = s′(t) = ?', '−' + v0 + ' − 32t', [['−9.8t', 'Exam 1 slip: use THIS s(t). g = 9.8 is metres; here the model already includes gravity.'], ['−32', 'That is the acceleration s″(t).'], [H + ' − ' + v0 + ' − 32t', 'The constant ' + H + ' differentiates to 0.']], { work: '$v(t) = s\'(t) = -' + v0 + ' - 32t$' }),
      num('Velocity after 1 second: v(1) = ? (ft/s)', F(-v0 - 32), { traps: [[v0 + 32, 'It is moving DOWN: negative.'], [-v0 - 16, 'd/dt(16t²) = 32t.']], work: '$v(1) = ' + (-v0 - 32) + '$ ft/s', verify: { t: 'd', f: py, x: 1 } }),
      num('When does it hit the ground (s(t) = 0)? t = ? (s)', F(T), { traps: [[-T - v0 / 16, 'Time must be positive.']], hints: ['Solve 16t² + ' + v0 + 't − ' + H + ' = 0 (factor out 8 or 16 first).'], work: '$' + H + ' - ' + v0 + 't - 16t^2 = 0 \\Rightarrow t = ' + T + '$ s', verify: { t: 'val', f: py, x: T, zero: true } }),
      num('Velocity at impact: v(' + T + ') = ? (ft/s)', F(-v0 - 32 * T), { traps: [[v0 + 32 * T, 'Downward is negative.']], work: '$v(' + T + ') = ' + (-v0 - 32 * T) + '$ ft/s', verify: { t: 'd', f: py, x: T } })],
      'v(t) = −' + v0 + ' − 32t; it lands at t = ' + T + ' s with v = ' + (-v0 - 32 * T) + ' ft/s.', { H: H, v0: v0, T: T });
  };
  GEN.pv_particle = function (L, r) {
    var pq = pairPQ(r, 1, 4), p = pq[0], qq = pq[1], cs = [2, -3 * (p + qq), 6 * p * qq, 0], py = ppy(cs, 'x'), v = pder(cs), a = pder(v), t0 = ri(r, 0, 5), t1 = ri(r, 0, 5), T = qq + 1;
    var dist = Math.abs(qv(pev(cs, p)) - 0) + Math.abs(qv(pev(cs, qq)) - qv(pev(cs, p))) + Math.abs(qv(pev(cs, T)) - qv(pev(cs, qq)));
    var rows = [[iv(0, p), testCell(0, p), { in: 'sign', ans: '+', verify: { t: 'dsign', f: py, x: p / 2 } }, { in: 'pick', opts: DIR, ans: 0, note: 'v > 0 means moving forward' }],
      [iv(p, qq), testCell(p, qq), { in: 'sign', ans: '−', verify: { t: 'dsign', f: py, x: (p + qq) / 2 } }, { in: 'pick', opts: DIR, ans: 1, note: 'v < 0 means moving backward' }],
      [iv(qq, Infinity), testCell(qq, Infinity), { in: 'sign', ans: '+', verify: { t: 'dsign', f: py, x: qq + 1 } }, { in: 'pick', opts: DIR, ans: 0, note: 'v > 0 means moving forward' }]];
    return item('posvel', L, 'pv_particle', 'A particle moves on a line with position s(t) = ' + ptxt(cs, 't') + ' (metres, t ≥ 0 seconds).', [
      mc(r, 'Differentiate: v(t) = s′(t) = ?', ptxt(v, 't'), [[ptxt([4, v[1], v[2]], 't'), '(t³)′ = 3t², so 2t³ → 6t².'], [ptxt(a, 't'), 'That is the acceleration.'], [ptxt([6, -v[1], v[2]], 't'), 'Check the sign of the middle term.']], { work: '$v(t) = ' + ptxt(v, 't') + ' = 6(t - ' + p + ')(t - ' + qq + ')$' }),
      num('v(' + t0 + ') = ? (m/s)', pev(v, t0), { work: '$v(' + t0 + ') = ' + qt(pev(v, t0)) + '$', verify: { t: 'd', f: py, x: t0 } }),
      num('The particle is at rest (v = 0) first at t = ?', F(p), { traps: [[qq, 'That is the second time.']], work: 'At rest at $t = ' + p + '$', verify: { t: 'crit', f: py, x: p } }),
      num('…and again at t = ?', F(qq), { work: 'and $t = ' + qq + '$', verify: { t: 'crit', f: py, x: qq } }),
      table('Direction of motion: test point, sign of v, direction.', ['Interval', 'Test t', 'Sign of v', 'Moving'], rows, { work: 'Forward on ' + iv(0, p) + ' and ' + iv(qq, Infinity) + ', backward on ' + iv(p, qq), answerText: 'forward, backward, forward' }),
      num('Acceleration a(' + t1 + ') = s″(' + t1 + ') = ?', pev(a, t1), { work: '$a(t) = ' + ptxt(a, 't') + ',\\ a(' + t1 + ') = ' + qt(pev(a, t1)) + '$', verify: { t: 'd2', f: py, x: t1 } }),
      num('Total distance travelled from t = 0 to t = ' + T + ' = ? (m)', F(dist), { traps: [[qv(pev(cs, T)), 'That is the DISPLACEMENT. Add the distance of each leg (it turns around at t = ' + p + ' and ' + qq + ').']],
        hints: ['|s(' + p + ') − s(0)| + |s(' + qq + ') − s(' + p + ')| + |s(' + T + ') − s(' + qq + ')|.'], work: 'Distance $= ' + dist + '$ m', verify: { t: 'absint', f: ppy(v, 'x'), a: 0, b: T } })],
      'v = 6(t − ' + p + ')(t − ' + qq + '); total distance on [0, ' + T + '] is ' + dist + ' m.', { cs: cs });
  };
  reg('posvel', ['pv_thrown', 'pv_particle']);

  // =====================================================================================
  // INTEGRALS 5.1–5.4
  // =====================================================================================
  GEN.rs_table = function (L, r) {
    var n = L === 1 ? 4 : pick(r, [4, 5, 6]), a = ri(r, 0, 2), dx = L === 3 ? F(1, 2) : F(1), b = add(a, mul(dx, n));
    var c2 = ri(r, 1, 2), c1 = ri(r, -3, 3), c0 = ri(r, 0, 6), cs = [c2, c1, c0], m = L === 1 ? pick(r, ['R', 'L']) : pick(r, ['R', 'L', 'M']);
    var name = m === 'R' ? 'right endpoints' : m === 'L' ? 'left endpoints' : 'midpoints';
    var xs = [], fs = [], sum = F(0);
    for (var i = 1; i <= n; i++) { var x = m === 'R' ? add(a, mul(dx, i)) : m === 'L' ? add(a, mul(dx, i - 1)) : add(a, mul(dx, F(2 * i - 1, 2))); xs.push(x); fs.push(pev(cs, x)); sum = add(sum, pev(cs, x)); }
    var R = mul(sum, dx), py = ppy(cs);
    var stem = 'Estimate the area under f(x) = ' + ptxt(cs) + ' from x = ' + a + ' to x = ' + qt(b) + ' using ' + n + ' rectangles and ' + name + ' (' + m + '_' + n + ').';
    return item('riemann', L, 'rs_table', stem, [
      num('Width of each rectangle: Δx = (b − a)/n = ?', dx, { traps: [[mul(dx, n), 'Divide by n = ' + n + '.']], work: '$\\Delta x = \\frac{' + qt(b) + ' - ' + a + '}{' + n + '} = ' + tex(dx) + '$', verify: { t: 'expr', e: '(' + qv(b) + ' - ' + a + ')/' + n } }),
      table('Fill in the sample points (' + name + ') and the heights f(xᵢ).', ['i', 'xᵢ', 'f(xᵢ)'],
        xs.map(function (x, i) { return [String(i + 1), { in: 'num', ans: x, verify: { t: 'expr', e: String(qv(x)) }, note: m === 'R' ? 'right endpoint: a + i·Δx' : m === 'L' ? 'left endpoint: a + (i − 1)·Δx' : 'midpoint of the i-th subinterval' }, { in: 'num', ans: fs[i], verify: { t: 'val', f: py, x: qv(x) }, note: 'plug xᵢ into f' }]; }),
        { work: xs.map(function (x, i) { return '$f(' + tex(x) + ') = ' + tex(fs[i]) + '$'; }).join(', '), answerText: 'heights ' + fs.map(qt).join(', ') }),
      num(m + '_' + n + ' = Δx·[f(x₁) + … + f(x' + E.sup(n).replace(/./g, function (ch) { return { '⁴': '₄', '⁵': '₅', '⁶': '₆' }[ch] || ch; }) + ')] = ?', R, { traps: [[sum, 'Multiply the sum of heights by Δx = ' + qt(dx) + '.']], work: '$' + m + '_' + n + ' = ' + tex(dx) + '(' + fs.map(qt).join(' + ') + ') = ' + tex(R) + '$', verify: { t: 'rsum', f: py, a: a, b: qv(b), n: n, m: m } })],
      m + '_' + n + ' = ' + qt(R) + '.', { cs: cs, n: n, m: m });
  };
  GEN.rs_data = function (L, r) {
    var dt = pick(r, [2, 5, 10]), n = 4, v = [], start = ri(r, 0, 10), inc = r() < 0.5;
    for (var i = 0; i <= n; i++) v.push(inc ? start + i * ri(r, 2, 8) + i * i : 60 - (start + i * ri(r, 2, 8)));
    if (!inc) v = v.map(function (x, i) { return Math.max(1, x - i); });
    for (var j = 1; j <= n; j++) if (inc ? v[j] <= v[j - 1] : v[j] >= v[j - 1]) v[j] = v[j - 1] + (inc ? 1 : -1);
    var ts = v.map(function (_, i) { return i * dt; }), left = 0, right = 0;
    for (var k = 0; k < n; k++) { left += v[k] * dt; right += v[k + 1] * dt; }
    var pts = v.map(function (y, i) { return '(' + ts[i] + ',' + y + ')'; }).join(';');
    return item('riemann', L, 'rs_data', 'A car’s speed (ft/s) is recorded every ' + dt + ' s:\n t: ' + ts.join(',  ') + '\n v: ' + v.join(',  ') + '\nEstimate the distance travelled from t = 0 to t = ' + (n * dt) + '.', [
      num('Δt = ?', F(dt), { work: '$\\Delta t = ' + dt + '$', verify: { t: 'expr', e: String(dt) } }),
      num('Left-endpoint estimate L₄ = Δt·(v₀ + v₁ + v₂ + v₃) = ?', F(left), { traps: [[right, 'That uses the RIGHT endpoints (v₁ … v₄).'], [left / dt, 'Multiply by Δt = ' + dt + '.']], work: '$L_4 = ' + dt + '(' + v.slice(0, n).join(' + ') + ') = ' + left + '$ ft', verify: { t: 'dsum', pts: pts, m: 'L' } }),
      num('Right-endpoint estimate R₄ = ?', F(right), { traps: [[left, 'That is L₄. Use v₁ … v₄.']], work: '$R_4 = ' + dt + '(' + v.slice(1).join(' + ') + ') = ' + right + '$ ft', verify: { t: 'dsum', pts: pts, m: 'R' } }),
      mc(r, 'The speed is ' + (inc ? 'increasing' : 'decreasing') + '. So L₄ is', inc ? 'an underestimate' : 'an overestimate', [[inc ? 'an overestimate' : 'an underestimate', inc ? 'Increasing: the left height is the lowest on each piece.' : 'Decreasing: the left height is the highest on each piece.'], ['exact', 'Rectangles only approximate the curve.']], { work: '$L_4$ is ' + (inc ? 'an under' : 'an over') + 'estimate.', pace: 'recall' })],
      'L₄ = ' + left + ' ft, R₄ = ' + right + ' ft.', { v: v, dt: dt });
  };
  reg('riemann', ['rs_table', 'rs_table', 'rs_data']);

  function antiTerms(cs) { var n = cs.length - 1; return cs.map(function (c, i) { return F(c, n - i + 1); }).concat([F(0)]); }          // ∫ poly (C = 0)
  function qpolyTxt(qs, v) { var n = qs.length - 1, out = ''; qs.forEach(function (c, i) { if (!c.n) return; var e = n - i, a = F(Math.abs(c.n), c.d), xp = e === 0 ? '' : (v || 'x') + (e === 1 ? '' : E.sup(e)), body = e === 0 ? qt(a) : a.d === 1 ? (a.n === 1 ? '' : a.n) + xp : (a.n === 1 ? '' : a.n) + xp + '/' + a.d; out += out === '' ? (c.n < 0 ? '−' : '') + body : (c.n < 0 ? ' − ' : ' + ') + body; }); return out || '0'; }
  function qpev(qs, x) { var v = F(0); qs.forEach(function (c) { v = add(mul(v, x), c); }); return v; }
  GEN.di_ftc2 = function (L, r) {
    var deg = L === 1 ? 1 : 2, cs = [], i; for (i = 0; i <= deg; i++) cs.push(i === 0 ? nz(r, 1, 4) * (r() < 0.3 ? -1 : 1) : ri(r, -5, 5));
    if (L === 3) cs = [3 * nz(r, -2, 2), ri(r, -4, 4), ri(r, -6, 6)];
    var a = ri(r, -2, 1), b = a + ri(r, 1, 3), Fq = antiTerms(cs), Fb = qpev(Fq, b), Fa = qpev(Fq, a), res = sub(Fb, Fa), py = ppy(cs);
    var wrongF = cs.map(function (c, j) { return F(c * (cs.length - 1 - j)); }); wrongF.pop();
    return item('defint', L, 'di_ftc2', 'Evaluate  $\\int_{' + a + '}^{' + b + '} (' + ptxt(cs) + ')\\,dx$', [
      mc(r, 'An antiderivative F(x) is:', qpolyTxt(Fq), [[qpolyTxt(wrongF.length ? wrongF : [F(0)]), 'That is the DERIVATIVE. Integrate: raise the power by 1 and divide by the new power.'], [qpolyTxt(cs.map(function (c, j) { return F(c); }).concat([F(0)])), 'Divide each term by its new power.'], [qpolyTxt(Fq.map(function (c, j) { return j === Fq.length - 2 ? F(-c.n, c.d) : c; })), 'Check the sign of the x-term.']], { work: '$F(x) = ' + qpolyTxt(Fq) + '$', pace: 'compute' }),
      num('F(' + b + ') = ?', Fb, { work: '$F(' + b + ') = ' + tex(Fb) + '$', verify: { t: 'int', f: py, a: 0, b: b } }),
      num('F(' + a + ') = ?', Fa, { work: '$F(' + a + ') = ' + tex(Fa) + '$', verify: { t: 'int', f: py, a: 0, b: a } }),
      num('FTC part 2: the integral = F(' + b + ') − F(' + a + ') = ?', res, { traps: [[sub(Fa, Fb), 'Upper minus lower: F(b) − F(a).'], [add(Fb, Fa), 'Subtract F(a).']], work: '$\\int_{' + a + '}^{' + b + '} = ' + tex(Fb) + ' - (' + tex(Fa) + ') = ' + tex(res) + '$', verify: { t: 'int', f: py, a: a, b: b } })],
      'F(' + b + ') − F(' + a + ') = ' + qt(res) + '.', { cs: cs, a: a, b: b });
  };
  GEN.di_ftc1 = function (L, r) {
    var c = ri(r, 1, 5), uPow = L === 1 ? 1 : pick(r, [2, 3]), k = ri(r, 1, 3), a = ri(r, 0, 2), x0 = ri(r, 1, 2);
    var fT = 't² + ' + c, fpy = '(x**2 + ' + c + ')', uT = uPow === 1 ? (k === 1 ? 'x' : k + 'x') : 'x' + E.sup(uPow), upy = uPow === 1 ? k + '*x' : 'x**' + uPow, uD = uPow === 1 ? String(k) : (uPow === 2 ? '2x' : '3x²');
    var u0 = uPow === 1 ? k * x0 : Math.pow(x0, uPow), uD0 = uPow === 1 ? k : uPow * Math.pow(x0, uPow - 1), ans = F((u0 * u0 + c) * uD0);
    return item('defint', L, 'di_ftc1', 'Let g(x) = $\\int_{' + a + '}^{' + uT + '} (' + fT + ')\\,dt$.  Find g′(' + x0 + ').', [
      mc(r, 'FTC part 1: d/dx of ∫ₐˣ f(t) dt equals', 'f(x)', [['F(x) − F(a)', 'That is part 2. Part 1: differentiating the integral gives back f(x).'], ['f(x) − f(a)', 'The lower limit is a constant: no f(a) term.'], ['f′(x)', 'You get f itself, not its derivative.']], { work: 'FTC 1: $\\frac{d}{dx}\\int_a^{x} f(t)\\,dt = f(x)$', pace: 'recall' }),
      mc(r, 'With the upper limit ' + uT + ', the chain rule gives g′(x) = ', '((' + uT + ')² + ' + c + ')·' + uD, [['(' + uT + ')² + ' + c, 'Chain rule: multiply by the derivative of the upper limit, ' + uD + '.'], ['x² + ' + c, 'Plug the upper limit into f, then multiply by its derivative.'], ['((' + uT + ')² + ' + c + ')·' + uT, 'Multiply by the DERIVATIVE of ' + uT + '.']], { work: '$g\'(x) = f(' + uT + ')\\cdot ' + uD + '$' }),
      num('g′(' + x0 + ') = ?', ans, { traps: [[u0 * u0 + c, 'Multiply by ' + uD + ' at x = ' + x0 + ' (= ' + uD0 + ').'], [x0 * x0 + c, 'Plug ' + uT + ' into f, not x.']], work: '$g\'(' + x0 + ') = (' + u0 + '^2 + ' + c + ')(' + uD0 + ') = ' + qt(ans) + '$', verify: { t: 'ftc1', f: fpy, u: upy, a: a, x: x0 } })],
      'g′(x) = f(' + uT + ')·' + uD + '; g′(' + x0 + ') = ' + qt(ans) + '.', { c: c, uPow: uPow, k: k });
  };
  GEN.di_props = function (L, r) {
    var a = ri(r, 0, 2), b = a + ri(r, 1, 3), c = b + ri(r, 1, 3), al = nz(r, -3, 3), be = ri(r, -4, 4);   // hidden f(x) = al·x + be makes every number consistent
    var fpy = '(' + al + '*x + ' + be + ')', P = F(al * (b * b - a * a), 2), P2 = add(P, F(be * (b - a))), Q = add(F(al * (c * c - a * a), 2), F(be * (c - a))), m = nz(r, -3, 3), kk = ri(r, 1, 5);
    var bc = sub(Q, P2), ba = F(-P2.n, P2.d), lin = add(mul(m, P2), F(kk * (b - a)));
    function I(lo, hi) { return '$\\int_{' + lo + '}^{' + hi + '} f(x)\\,dx$'; }
    return item('defint', L, 'di_props', 'Given ' + I(a, b) + ' = ' + qt(P2) + ' and ' + I(a, c) + ' = ' + qt(Q) + ', find the following.', [
      mc(r, 'Which property gives ' + I(b, c) + '?', '∫ₐᶜ − ∫ₐᵇ  (split the interval)', [['∫ₐᶜ + ∫ₐᵇ', 'Splitting: ∫ₐᵇ + ∫ᵇᶜ = ∫ₐᶜ, so subtract.'], ['∫ₐᶜ · ∫ₐᵇ', 'Integrals over adjacent pieces add; they don’t multiply.'], ['it cannot be found', 'Use the additivity property.']], { pace: 'recall' }),
      num(I(b, c) + ' = ?', bc, { traps: [[add(Q, P2), 'Subtract: ∫ᵇᶜ = ∫ₐᶜ − ∫ₐᵇ.'], [sub(P2, Q), 'Order: ∫ₐᶜ − ∫ₐᵇ.']], work: I(b, c) + ' $= ' + tex(Q) + ' - (' + tex(P2) + ') = ' + tex(bc) + '$', verify: { t: 'int', f: fpy, a: b, b: c } }),
      num(I(b, a) + ' = ? (limits reversed)', ba, { traps: [[P2, 'Reversing the limits flips the sign.']], work: I(b, a) + ' $= ' + tex(ba) + '$', verify: { t: 'int', f: fpy, a: b, b: a } }),
      num('$\\int_{' + a + '}^{' + b + '} (' + (m === 1 ? '' : m === -1 ? '-' : m) + 'f(x) + ' + kk + ')\\,dx$ = ?', lin, { traps: [[add(mul(m, P2), F(kk)), '∫ of the constant ' + kk + ' over [' + a + ', ' + b + '] is ' + kk + '·(' + b + ' − ' + a + ').'], [mul(m, P2), 'Don’t forget the ∫ ' + kk + ' dx part.']],
        work: '$= ' + m + '(' + tex(P2) + ') + ' + kk + '(' + b + ' - ' + a + ') = ' + tex(lin) + '$', verify: { t: 'int', f: m + '*' + fpy + ' + ' + kk, a: a, b: b } })],
      '∫ᵇᶜ = ' + qt(bc) + ', ∫ᵇᵃ = ' + qt(ba) + ', and the combination = ' + qt(lin) + '.', { al: al, be: be });
  };
  reg('defint', ['di_ftc2', 'di_ftc2', 'di_ftc1', 'di_props']);

  GEN.ad_indef = function (L, r) {
    var cs = [nz(r, -3, 3) * 3, nz(r, -4, 4) * 2, ri(r, -6, 6)]; if (L === 1) cs = [nz(r, -3, 3) * 2, ri(r, -6, 6)];
    var Fq = antiTerms(cs), x0 = ri(r, 0, 2), y0 = ri(r, -8, 8), C = sub(y0, qpev(Fq, x0)), Ffull = Fq.slice(0, -1).concat([C]), py = ppy(cs);
    return item('antider', L, 'ad_indef', 'Find f(x) if f′(x) = ' + ptxt(cs) + ' and f(' + x0 + ') = ' + y0 + '.', [
      mc(r, 'Indefinite integral: ∫(' + ptxt(cs) + ') dx = ?', qpolyTxt(Fq) + ' + C', [[qpolyTxt(Fq), 'Don’t forget + C.'], [qpolyTxt(pder(cs).map(function (c) { return F(c); })) + ' + C', 'That differentiates. Integrate instead.'], [qpolyTxt(cs.map(function (c) { return F(c); }).concat([F(0)])) + ' + C', 'Divide each term by its new power.']], { work: '$f(x) = ' + qpolyTxt(Fq) + ' + C$', pace: 'compute' }),
      num('Use f(' + x0 + ') = ' + y0 + ' to find C. C = ?', C, { traps: [[y0, 'Plug x = ' + x0 + ' into the antiderivative first.']], work: '$C = ' + tex(C) + '$', verify: { t: 'ivpC', f: py, x0: x0, y0: y0, F0: Fq.map(function (c, i) { return '(' + c.n + '/' + c.d + ')*x**' + (Fq.length - 1 - i); }).join(' + ') } }),
      num('So f(' + (x0 + 1) + ') = ?', qpev(Ffull, x0 + 1), { work: '$f(x) = ' + qpolyTxt(Ffull) + ',\\ f(' + (x0 + 1) + ') = ' + tex(qpev(Ffull, x0 + 1)) + '$', verify: { t: 'ivp', f: py, x0: x0, y0: y0, x: x0 + 1 } })],
      'f(x) = ' + qpolyTxt(Ffull) + '.', { cs: cs });
  };
  GEN.ad_net = function (L, r) {
    var car = r() < 0.5;
    if (car) {
      var c = ri(r, 1, 4), T = c + ri(r, 1, 4), disp = T * T - 2 * c * T, dist = c * c + (T - c) * (T - c), vpy = '2*x - ' + (2 * c);
      return item('antider', L, 'ad_net', 'A particle has velocity v(t) = 2t − ' + (2 * c) + ' m/s on 0 ≤ t ≤ ' + T + '. Find the displacement and the total distance travelled.', [
        num('Displacement = ∫₀^' + T + ' v(t) dt = ?', F(disp), { traps: [[dist, 'That is the total DISTANCE (absolute value).']], work: '$\\int_0^{' + T + '} (2t - ' + (2 * c) + ')\\,dt = ' + disp + '$ m', verify: { t: 'int', f: vpy, a: 0, b: T } }),
        mc(r, 'v(t) changes sign at t = ' + c + '. Total distance is:', '∫₀^' + c + ' (−v) dt + ∫_' + c + '^' + T + ' v dt', [['∫₀^' + T + ' v dt', 'That is displacement; distance uses |v|.'], ['|∫₀^' + T + ' v dt|', 'Take absolute value of v on each piece, not of the total.']], { pace: 'recall' }),
        num('Total distance = ? (m)', F(dist), { traps: [[disp, 'That is the displacement.']], work: 'Distance $= ' + (c * c) + ' + ' + ((T - c) * (T - c)) + ' = ' + dist + '$ m', verify: { t: 'absint', f: vpy, a: 0, b: T } })],
        'Displacement ' + disp + ' m, distance ' + dist + ' m.', { c: c, T: T });
    }
    var a = ri(r, 1, 4), b = ri(r, 2, 10), t1 = ri(r, 2, 6), net = a * t1 * t1 / 2 + b * t1, netF = F(a * t1 * t1 + 2 * b * t1, 2);
    return item('antider', L, 'ad_net', 'Water flows into a tank at r(t) = ' + E.lin(a, b, 't') + ' litres/min. How much water enters during the first ' + t1 + ' minutes?', [
      mc(r, 'Net change theorem: the amount added is', '∫₀^' + t1 + ' r(t) dt', [['r(' + t1 + ')', 'That is a rate at one instant, not an amount.'], ['r′(' + t1 + ')', 'Integrate the rate; don’t differentiate.'], ['r(' + t1 + ') − r(0)', 'That is how much the RATE changed.']], { work: 'Amount $= \\int_0^{' + t1 + '} r(t)\\,dt$', pace: 'recall' }),
      num('∫₀^' + t1 + ' (' + E.lin(a, b, 't') + ') dt = ? litres', netF, { traps: [[a * t1 + b, 'That is r(' + t1 + ').'], [a * t1 * t1 + b * t1, '∫ ' + a + 't dt = (' + a + '/2)t².']], work: '$\\left[\\frac{' + a + '}{2}t^2 + ' + b + 't\\right]_0^{' + t1 + '} = ' + tex(netF) + '$ L', verify: { t: 'int', f: a + '*x + ' + b, a: 0, b: t1 } })],
      'Amount = ' + qt(netF) + ' L.', { a: a, b: b, t1: t1 });
  };
  reg('antider', ['ad_indef', 'ad_net']);

  // ---------------- register into the step engine ----------------
  var NEW_TOPICS = [{ id: 'posvel', track: 'calc', ch: 'Ch 3', name: 'Position & velocity', section: '3.7' }];
  NEW_TOPICS.forEach(function (t) { if (!E.topicById(t.id)) E.TOPICS.push(t); });     // appended, so saved "frontier" indices stay valid
  var RENAME = { implicit: 'Implicit diff & tangent lines', antider: 'Antiderivatives & net change', maxmin: 'Sign charts & extrema', shapes: 'Full curve analysis' };
  Object.keys(RENAME).forEach(function (id) { var t = E.topicById(id); if (t) t.name = RENAME[id]; });
  Object.keys(GEN).forEach(function (g) { ST.GEN[g] = GEN[g]; });
  Object.keys(BY).forEach(function (t) { ST.BY_TOPIC[t] = (t === 'implicit' ? ST.BY_TOPIC[t] || [] : []).concat(BY[t]); });
  var ALWAYS = {}; Object.keys(BY).forEach(function (t) { ALWAYS[t] = true; });              // converted topics: always multi-step
  ST.ALWAYS_GUIDED = ALWAYS;
  Object.keys(KINDS).forEach(function (k) { ST.KINDS[k] = KINDS[k]; });
  return { H: { num: num, mc: mc, table: table, plot: plot, testCell: testCell, F: F, q: q, iv: iv, sampleCurve: sampleCurve, INC: INC, CONC: CONC }, GEN: GEN, BY_TOPIC: BY, KINDS: KINDS, NEW_TOPICS: NEW_TOPICS, ALWAYS_GUIDED: ALWAYS, tableBad: tableBad, plotBad: plotBad, inputCells: inputCells, solution: function (s) { return KINDS[s.kind] ? KINDS[s.kind].solution(s) : null; } };
});
