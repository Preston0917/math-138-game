/* MATH 138 — Stewart (Calculus: Concepts and Contexts, 5e) syllabus exercises + Academic's "Extra practice" picks,
   rebuilt as step-by-step problems (teacher-style worked lines, table and graph steps where the problem has one).
   Source list: /workspace/game-lab/math138/source-materials/textbook-problems.md (transcribed by Academic from the eBook;
   no WebAssign / graded items). Every answer is re-derived here and checked by code:
     - each typed step has `verify` (+ `exact` for decimal answers), each multiple-choice option that is a formula has a check
       (`checks`: the right option must pass, the wrong options must fail);
     - test/textbook-test.js checks them numerically, tools/verify_sympy.py checks them exactly with sympy.
   Graph-reading problems (answers read off the eBook's graph description) carry verify {t:'read'} and are listed as such.
   UMD: browser global M138_TEXTBOOK, or require() in node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./steps.js'), require('./content.js'));
  else root.M138_TEXTBOOK = factory(root.M138, root.M138Steps, root.M138Content);
})(typeof self !== 'undefined' ? self : this, function (E, ST, CT) {
  'use strict';
  var H = CT.H, F = E.F, items = [], cur = null;
  var TOPIC = { '2.2': 'lim', '2.3': 'lim', '2.5': 'liminf', '2.6': 'power', '2.7': 'power', '3.1': 'power', '3.2': 'prodquot', '3.3': 'trig', '3.4': 'chain',
    '3.5': 'implicit', '3.7': 'logder', '3.8': 'posvel', '4.1': 'relrates', '4.2': 'maxmin', '4.3': 'shapes', '4.5': 'lhop', '4.6': 'optim', '4.8': 'antider',
    '5.1': 'riemann', '5.2': 'defint', '5.3': 'defint', '5.4': 'defint' };
  function seed(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return E.mulberry32(h >>> 0); }
  function frac(a) { if (typeof a === 'number') { if (Number.isInteger(a)) return F(a);
      for (var d = 2; d <= 1000; d++) if (Math.abs(a * d - Math.round(a * d)) < 1e-9 * d) return F(Math.round(a * d), d);
      for (d = 10; d <= 1e6; d *= 10) if (Math.abs(a * d - Math.round(a * d)) < 1e-6) return F(Math.round(a * d), d);
      throw new Error('textbook: ' + a + ' is not a simple fraction (' + cur + ')'); }
    var m = String(a).replace('−', '-').split('/'); return F(+m[0], m.length > 1 ? +m[1] : 1); }
  // ---- step builders ----
  // N: typed exact (rational) answer
  function N(prompt, ans, verify, o) { o = o || {}; var s = H.num(prompt, frac(ans), { verify: verify, work: o.work, hints: o.hints, traps: (o.traps || []).map(function (t) { return [frac(t[0]), t[1]]; }) }); s.pace = o.pace || 'compute'; return s; }
  // X: typed decimal / π / √ answer, tolerance `tol`; `exact` = python/JS expression of the exact value (what gets verified)
  function X(prompt, exact, text, tol, verify, o) { o = o || {}; var v = evalExpr(exact);
    return { kind: 'dec', prompt: prompt, answer: v, exact: exact, tol: tol, answerText: text, hints: o.hints || [], explain: '', work: o.work || '', verify: verify, pace: o.pace || 'compute',
      traps: (o.traps || []).map(function (t) { return { val: evalExpr(t[0]), note: t[1] }; }) }; }
  // M: multiple choice. opts = [[text, note?], ...] (first is right). o.checks: [{i, spec, ans?, pass}] per option
  function M(prompt, opts, o) { o = o || {}; var r = seed(cur + '|' + prompt), idx = opts.map(function (_, i) { return i; }), sh = E.shuffle(r, idx.slice());
    var s = { kind: 'mc', prompt: prompt, choices: sh.map(function (i) { return opts[i][0]; }), correct: sh.indexOf(0), notes: sh.map(function (i) { return i === 0 ? '' : (opts[i][1] || ''); }),
      answerText: opts[0][0], hints: o.hints || [], explain: '', work: o.work || '', pace: o.pace || 'recall' };
    if (o.checks) s.checks = o.checks; if (o.verify) { s.verify = o.verify; s.vans = o.vans; if (o.vtol) s.vtol = o.vtol; }
    return s; }
  // D: pick the derivative (or antiderivative / implicit y′ / FTC derivative). opts = [[text, py, note?], ...], first right.
  //    kind: 'deriv' (g = f′), 'deriv2' (g = f″), 'anti' (g′ = f), 'implx' (g = −F_x/F_y), 'ftcd' (g = d/dx ∫_lo^hi f)
  function D(prompt, kind, base, opts, o) { o = o || {};
    var checks = opts.map(function (op, i) { var spec = { t: kind, g: op[1] }; Object.keys(base).forEach(function (k) { spec[k] = base[k]; }); return { i: i, spec: spec, pass: i === 0 }; });
    var s = M(prompt, opts.map(function (op) { return [op[0], op[2]]; }), { work: o.work, hints: o.hints, pace: o.pace || 'compute', checks: checks });
    // map option index → shuffled index for the checks
    s.checks.forEach(function (c) { c.choice = s.choices.indexOf(opts[c.i][0]); });
    return s; }
  function T(prompt, headers, rows, o) { var s = H.table(prompt, headers, rows, o || {}); return s; }
  function P(prompt, spec, o) { return H.plot(prompt, spec, o || {}); }
  function cell(ans, verify, note) { var c = { in: 'num', ans: frac(ans), verify: verify, note: note }; if (verify && verify.t === 'valr') c.tol = verify.tol; return c; }
  function sign(ans, verify, note) { return { in: 'sign', ans: ans, verify: verify, note: note || 'plug a test point into the derivative' }; }
  function pick(opts, ans, note) { return { in: 'pick', opts: opts, ans: ans, note: note }; }
  function evalExpr(e) { /* exact-value strings use python syntax: **, sqrt, pi, log, exp, sin, cos, tan */
    // eslint-disable-next-line no-new-func
    return Function('var sqrt=Math.sqrt,pi=Math.PI,log=Math.log,exp=Math.exp,sin=Math.sin,cos=Math.cos,tan=Math.tan;return (' + String(e).replace(/\*\*/g, '**') + ');')(); }
  var READ = { t: 'read' };
  function add(id, stem, steps, explain, o) {
    o = o || {}; var sec = id.split(' ')[0], topic = o.topic || TOPIC[sec];
    steps.forEach(function (st) { if (!st.hints || !st.hints.length) st.hints = [autoHint(st, topic)]; });
    var it = { type: 'steps', guided: true, topic: topic, level: 2, source: 'textbook', official: false, textbook: true, extra: !!o.extra, id: 'tb-' + id.replace(/[ #]+/g, '-'),
      ref: 'Stewart ' + id + (o.extra ? ' (extra practice)' : ''), label: 'Practice set (unofficial) · Textbook ' + id + (o.extra ? ' · extra' : ''), prompt: stem, steps: steps,
      answerText: steps[steps.length - 1].answerText, explain: explain, hints: [], meta: { gen: 'textbook', note: o.note || '' } };
    items.push(it); return it;
  }
  function at(id) { cur = id; return id; }
  // one method hint per step that has none (never the answer itself)
  var TOPIC_HINT = { lim: 'Plug in first. 0/0 means simplify (factor, conjugate) before plugging in again.', liminf: 'Nonzero over zero blows up: find the SIGN of the top and bottom on that side.',
    power: 'Power rule: bring the exponent down, lower it by one. Rewrite roots and 1/x as powers first.', prodquot: 'Product: f′g + fg′. Quotient: (low·d-high − high·d-low) / low².',
    trig: '(sin x)′ = cos x, (cos x)′ = −sin x, (tan x)′ = sec² x, (sec x)′ = sec x tan x.', chain: 'Chain rule: outside′(inside) · inside′.', implicit: 'Differentiate both sides in x; every y-term picks up a y′. Then solve for y′.',
    logder: '(ln u)′ = u′/u and (eᵘ)′ = eᵘ·u′.', posvel: 'v = s′, a = v′. Speeding up when v and a have the same sign.', relrates: 'Write the equation, differentiate in t, THEN plug in the numbers.',
    maxmin: 'Closed interval: test f at the endpoints and at the critical numbers.', shapes: 'f′ sign → up/down; f″ sign → concavity. Use a sign chart.',
    lhop: 'Check the form first (0/0 or ∞/∞), then take top′ over bottom′.', optim: 'Write the quantity in ONE variable using the constraint, then set its derivative to 0.',
    antider: 'Reverse the power rule: raise the exponent by one, divide by the new exponent. Check by differentiating.', riemann: 'Δx = (b − a)/n; add f at the chosen points, then multiply by Δx.',
    defint: 'FTC: find an antiderivative F, then F(top) − F(bottom).' };
  function autoHint(s, topic) {
    var v = s.verify || {}, t = v.t;
    if (t === 'read') return 'Read it off the graph: an open dot is NOT a value of the function; a solid dot is.';
    if (s.kind === 'table') return 'Fill one box at a time (tap “next box”); each box is checked on its own.';
    if (s.kind === 'plot') return s.mode === 'regions' ? 'Between the cuts, test one x in the derivative: + means rising, − means falling.' : 'Tap the grid: points snap to the nearest crossing. Tap a point again to remove it.';
    if (s.checks && s.checks[0]) { var k = s.checks[0].spec.t;
      if (k === 'anti') return 'Differentiate each choice: the right one gives back the original function.';
      if (k === 'ftcd') return 'FTC 1: plug the upper limit into the integrand, then multiply by the derivative of that limit.';
      if (k === 'implx') return TOPIC_HINT.implicit; }
    var H2 = { val: 'Plug the x-value into the function.', d: 'Differentiate first, then plug in.', lim: v.x === 'oo' || v.x === '-oo' ? 'Divide top and bottom by the highest power of x in the bottom.' : TOPIC_HINT.lim,
      int: TOPIC_HINT.defint, rsum: TOPIC_HINT.riemann, dsum: 'Each rectangle: width × height from the table. Then add.', absint: 'Split where the inside is 0; it is just triangle areas.',
      crit: 'Set f′(x) = 0 and solve.', infl: 'Set f″(x) = 0 and check that the sign of f″ changes.', absmax: TOPIC_HINT.maxmin, absmin: TOPIC_HINT.maxmin, argmax: TOPIC_HINT.optim, argmin: TOPIC_HINT.optim,
      impt: TOPIC_HINT.relrates, impl: TOPIC_HINT.implicit, ivpC: 'Plug the given point into the antiderivative and solve for C.', valr: 'Use a calculator; keep about 4 decimals.' };
    return H2[t] || TOPIC_HINT[topic] || 'Write down what you know, then take one step.';
  }

  // =========================== 2.2 The Limit of a Function ===========================
  add(at('2.2 #4'), 'Use the graph of $f$ to find each value. (Graph: the left piece crosses the y-axis at (0, 3) and rises to an OPEN point at (3, 1). The right piece starts at an OPEN point (3, 4) and decreases. A SOLID point sits at (3, 3).)', [
    N('(a) $\\lim_{x \\to 0} f(x)$ = ?', 3, READ, { work: '$\\lim_{x \\to 0} f(x) = 3$ (the curve passes through (0, 3))' }),
    N('(b) $\\lim_{x \\to 3^-} f(x)$ = ? (follow the LEFT piece)', 1, READ, { traps: [[3, 'That is the solid dot f(3). The left piece heads to the open point (3, 1).'], [4, 'That is the right-hand piece.']], work: '$\\lim_{x \\to 3^-} f(x) = 1$' }),
    N('(c) $\\lim_{x \\to 3^+} f(x)$ = ?', 4, READ, { traps: [[1, 'That is the left piece.'], [3, 'That is f(3), the solid dot.']], work: '$\\lim_{x \\to 3^+} f(x) = 4$' }),
    M('(d) $\\lim_{x \\to 3} f(x)$ = ?', [['does not exist (left 1 ≠ right 4)'], ['3', 'f(3) does not decide the limit.'], ['4', 'The left-hand limit is 1, so the two sides disagree.'], ['5/2', 'Do not average the sides.']], { work: '$1 \\ne 4$, so $\\lim_{x \\to 3} f(x)$ does not exist' }),
    N('(e) $f(3)$ = ?', 3, READ, { traps: [[1, 'Open points are NOT values of f.'], [4, 'Open points are NOT values of f.']], work: '$f(3) = 3$ (solid dot)' })],
    '(a) 3 (b) 1 (c) 4 (d) DNE (e) 3.');
  add(at('2.2 #6'), 'Use the graph of $g$ to find each value. (Graph: the left piece ends at a SOLID point (0, −1). The middle piece starts at an OPEN point (0, −2) and rises to an OPEN point (2, 2). The right piece starts at an OPEN point (2, 0). A separate SOLID point at (2, 1).)', [
    N('(a) $\\lim_{x \\to 0^-} g(x)$ = ?', -1, READ, { work: '$\\lim_{x \\to 0^-} g(x) = -1$' }),
    N('(b) $\\lim_{x \\to 0^+} g(x)$ = ?', -2, READ, { traps: [[-1, 'That is the left side.']], work: '$\\lim_{x \\to 0^+} g(x) = -2$' }),
    M('(c) $\\lim_{x \\to 0} g(x)$ = ?', [['does not exist'], ['−1', 'The right side goes to −2.'], ['−2', 'The left side goes to −1.']], { work: '$-1 \\ne -2$: DNE' }),
    N('(d) $\\lim_{x \\to 2^-} g(x)$ = ?', 2, READ, { work: '$\\lim_{x \\to 2^-} g(x) = 2$' }),
    N('(e) $\\lim_{x \\to 2^+} g(x)$ = ?', 0, READ, { traps: [[1, 'That is g(2).']], work: '$\\lim_{x \\to 2^+} g(x) = 0$' }),
    M('(f) $\\lim_{x \\to 2} g(x)$ = ?', [['does not exist'], ['1', 'g(2) = 1 is the dot, not the limit.'], ['2', 'The right side goes to 0.']], { work: '$2 \\ne 0$: DNE' }),
    N('(g) $g(2)$ = ?', 1, READ, { traps: [[2, 'Open point.'], [0, 'Open point.']], work: '$g(2) = 1$' })],
    '(a) −1 (b) −2 (c) DNE (d) 2 (e) 0 (f) DNE (g) 1. (Part (h) needs the actual picture; it is left out.)', { note: 'part (h) omitted: the graph description does not give the value near x = 4' });
  add(at('2.2 #14'), 'Sketch the graph of a function $f$ with: $(0, 3)$ is on the graph and $\\lim_{x \\to 0} f(x) = 2$.', [
    M('What do the two conditions say?', [['f(0) = 3, but nearby values approach 2'], ['f(0) = 2 and the limit is 3', 'Swapped: (0, 3) on the graph means f(0) = 3.'], ['the graph must be continuous at 0', 'It CAN’T be: the limit (2) differs from f(0) (3).']]),
    P('Tap where the SOLID dot goes (the actual value f(0)).', { mode: 'points', grid: { x0: -3, x1: 3, y0: -1, y1: 5, dx: 1, dy: 1 }, curve: H.sampleCurve(function (x) { return 2 + 0.3 * x * x; }, -3, 3, 60), tol: 0.5,
      targets: [{ x: 0, y: 3, why: 'f(0) = 3', verify: READ }] }, { work: 'Solid dot at $(0, 3)$', answerText: '(0, 3)' }),
    P('Now tap where the HOLE (open circle) goes: the height the curve approaches.', { mode: 'points', grid: { x0: -3, x1: 3, y0: -1, y1: 5, dx: 1, dy: 1 }, curve: H.sampleCurve(function (x) { return 2 + 0.3 * x * x; }, -3, 3, 60), tol: 0.5,
      targets: [{ x: 0, y: 2, why: 'limit 2', verify: READ }] }, { work: 'Open circle at $(0, 2)$ on the curve', answerText: '(0, 2)' })],
    'Any curve that heads to height 2 at x = 0, with a hole at (0, 2) and a solid dot at (0, 3).');
  add(at('2.2 #16'), 'Sketch the graph of a function $f$ with: $\\lim_{x \\to 0^-} f(x) = -1$, $\\lim_{x \\to 0^+} f(x) = 2$, $f(0) = 1$.', [
    P('Tap the three key points at x = 0: where the LEFT piece ends, where the RIGHT piece starts, and the dot f(0).', { mode: 'points', grid: { x0: -3, x1: 3, y0: -3, y1: 4, dx: 1, dy: 1 },
      curves: [H.sampleCurve(function (x) { return -1 + 0.4 * x; }, -3, -0.02, 20), H.sampleCurve(function (x) { return 2 + 0.3 * x; }, 0.02, 3, 20)], tol: 0.5,
      targets: [{ x: 0, y: -1, why: 'left limit', verify: READ }, { x: 0, y: 2, why: 'right limit', verify: READ }, { x: 0, y: 1, why: 'f(0)', verify: READ }] }, { work: 'Points $(0, -1)$, $(0, 2)$, $(0, 1)$', answerText: '(0, −1), (0, 2), (0, 1)' }),
    M('Which of those points are OPEN circles?', [['(0, −1) and (0, 2)'], ['only (0, 1)', 'f(0) = 1 is the one value f actually takes: solid.'], ['all three', 'f(0) = 1 is solid.'], ['none', 'The pieces only APPROACH −1 and 2.']], { work: 'Open at $(0, -1)$ and $(0, 2)$, solid at $(0, 1)$' })],
    'Left piece ends in a hole at (0, −1), right piece starts in a hole at (0, 2), solid dot at (0, 1).');
  // extra practice 2.2
  add(at('2.2 #21'), 'Estimate (then find) $\\lim_{x \\to -3} \\frac{x^2 - 3x}{x^2 - 9}$.', [
    N('Plug in $x = -3$: numerator = ?', 18, { t: 'val', f: 'x**2 - 3*x', x: -3 }, { work: '$(-3)^2 - 3(-3) = 18$' }),
    N('Denominator at $x = -3$ = ?', 0, { t: 'val', f: 'x**2 - 9', x: -3 }, { work: '$(-3)^2 - 9 = 0$' }),
    M('Form 18/0 (nonzero over zero). As $x \\to -3^-$ the fraction goes to', [['+∞'], ['−∞', 'Left of −3: x + 3 < 0 and x − 3 < 0, so the bottom is positive.'], ['0', 'Nonzero over zero blows up.']], { verify: { t: 'lim', f: '(x**2 - 3*x)/(x**2 - 9)', x: -3, dir: '-' }, vans: 'oo', work: '$\\frac{18}{0^+} \\to +\\infty$ from the left' }),
    M('So $\\lim_{x \\to -3} \\frac{x^2-3x}{x^2-9}$', [['does not exist (left +∞, right −∞)'], ['= 0', 'Not 0/0: the top is 18.'], ['= 1/2', 'That is the limit at x = 3 (where it IS 0/0).']], { verify: { t: 'lim', f: '(x**2 - 3*x)/(x**2 - 9)', x: -3, dir: '+' }, vans: '-oo', work: 'Right side $\\to -\\infty$: the limit does not exist' })],
    'DNE (vertical asymptote x = −3).', { extra: true });
  add(at('2.2 #23'), 'Find $\\lim_{x \\to 1} \\ln x$.', [
    M('ln x is continuous at 1, so', [['plug in: ln 1'], ['use L’Hôpital', 'There is no fraction here.'], ['it does not exist', 'ln is continuous for x > 0.']]),
    N('$\\ln 1$ = ?', 0, { t: 'lim', f: 'log(x)', x: 1 }, { work: '$\\lim_{x \\to 1} \\ln x = \\ln 1 = 0$' })], '0.', { extra: true });
  add(at('2.2 #25'), 'Find $\\lim_{h \\to 0} \\frac{(2+h)^5 - 32}{h}$.', [
    M('This is a difference quotient. It equals', [['the derivative of $x^5$ at $x = 2$'], ['the derivative of $x^5$ at $x = 0$', 'The base point is 2 (32 = 2⁵).'], ['$(2+h)^4$', 'You cannot cancel h like that.']]),
    N('So the limit = $5 \\cdot 2^4$ = ?', 80, { t: 'lim', f: '((2 + x)**5 - 32)/x', x: 0 }, { traps: [[32, 'Differentiate x⁵ first: 5x⁴.']], work: '$\\frac{d}{dx}x^5\\Big|_{2} = 5(2)^4 = 80$' })], '80.', { extra: true });
  add(at('2.2 #27'), 'Find $\\lim_{p \\to -1} \\frac{1 + p^9}{1 + p^{15}}$.', [
    M('Plug in $p = -1$:', [['0/0'], ['2/2', '(−1)⁹ = −1, so the top is 0.'], ['1', 'Check: 1 + (−1)⁹ = 0.']], { work: 'Form $\\frac{0}{0}$' }),
    N('L’Hôpital: $\\frac{9p^8}{15p^{14}}$ at $p = -1$ = ?', '3/5', { t: 'lim', f: '(1 + x**9)/(1 + x**15)', x: -1 }, { traps: [['-3/5', 'Even powers: (−1)⁸ = (−1)¹⁴ = 1.']], work: '$\\frac{9(-1)^8}{15(-1)^{14}} = \\frac{3}{5} = 0.6$' })], '3/5 = 0.6.', { extra: true });
  add(at('2.2 #29'), 'Use a table of values to estimate $\\lim_{t \\to 0} \\frac{5^t - 1}{t}$.', [
    T('Fill the table (4 decimals is plenty).', ['t', '0.1', '0.01', '−0.01'], [['$\\frac{5^t-1}{t}$', cell(1.7462, { t: 'valr', f: '(5**x - 1)/x', x: 0.1, tol: 0.006 }), cell(1.6225, { t: 'valr', f: '(5**x - 1)/x', x: 0.01, tol: 0.006 }), cell(1.5966, { t: 'valr', f: '(5**x - 1)/x', x: -0.01, tol: 0.006 })]], { work: 'Values $1.7462,\\ 1.6225,\\ 1.5966$ (closing in from both sides)', answerText: '1.7462, 1.6225, 1.5966' }),
    X('Estimate of the limit (4 decimals):', 'log(5)', '≈ 1.6094 (= ln 5)', 0.002, { t: 'lim', f: '(5**x - 1)/x', x: 0 }, { work: '$\\lim = \\ln 5 \\approx 1.6094$' })], '≈ 1.6094 = ln 5.', { extra: true });
  add(at('2.2 #31'), 'Estimate $\\lim_{x \\to 0} \\frac{9^x - 5^x}{x}$.', [
    M('Split it: $\\frac{9^x - 1}{x} - \\frac{5^x - 1}{x}$ tends to', [['ln 9 − ln 5 = ln(9/5)'], ['ln 4', 'ln a − ln b = ln(a/b), not ln(a − b).'], ['4', 'The limit of (aˣ − 1)/x is ln a.']], { pace: 'compute' }),
    X('Value (2 decimals):', 'log(9/5)', '≈ 0.59', 0.006, { t: 'lim', f: '(9**x - 5**x)/x', x: 0 }, { work: '$\\ln\\frac{9}{5} \\approx 0.5878$' })], '≈ 0.59.', { extra: true });
  add(at('2.2 #33'), 'Find $\\lim_{x \\to 0^+} x^2 \\ln x$.', [
    M('Form as $x \\to 0^+$:', [['0 · (−∞)'], ['0 · 0', 'ln x → −∞ as x → 0⁺.'], ['∞/∞', 'It is a product, not a quotient (yet).']]),
    N('The power wins: limit = ?', 0, { t: 'lim', f: 'x**2*log(x)', x: 0, dir: '+' }, { work: '$x^2\\ln x = \\frac{\\ln x}{x^{-2}} \\to \\frac{1/x}{-2x^{-3}} = -\\frac{x^2}{2} \\to 0$' })], '0.', { extra: true });
  add(at('2.2 #35'), 'Let $f(x) = \\frac{\\sin x}{\\sin \\pi x}$. Estimate $\\lim_{x \\to 0} f(x)$.', [
    M('Near 0, $\\sin u \\approx u$, so $f(x) \\approx$', [['$\\frac{x}{\\pi x} = \\frac{1}{\\pi}$'], ['$\\pi$', 'Upside down: π x is on the bottom.'], ['1', 'The bottom is sin(πx), not sin x.']], { pace: 'compute' }),
    X('Value (2 decimals):', '1/pi', '≈ 0.32 (= 1/π)', 0.006, { t: 'lim', f: 'sin(x)/sin(pi*x)', x: 0 }, { work: '$\\lim = \\frac{1}{\\pi} \\approx 0.318$' })], '≈ 0.32.', { extra: true });
  add(at('2.2 #37'), 'The slope of $y = 2^x$ at $(0, 1)$ is $\\lim_{x \\to 0} \\frac{2^x - 1}{x}$. Estimate it.', [
    T('Table of values:', ['x', '0.1', '0.001', '−0.001'], [['$\\frac{2^x-1}{x}$', cell(0.7177, { t: 'valr', f: '(2**x - 1)/x', x: 0.1, tol: 0.006 }), cell(0.6934, { t: 'valr', f: '(2**x - 1)/x', x: 0.001, tol: 0.006 }), cell(0.6929, { t: 'valr', f: '(2**x - 1)/x', x: -0.001, tol: 0.006 })]], { work: '$0.7177,\\ 0.6934,\\ 0.6929$', answerText: '0.7177, 0.6934, 0.6929' }),
    X('Slope (3 decimals):', 'log(2)', '≈ 0.693 (= ln 2)', 0.002, { t: 'lim', f: '(2**x - 1)/x', x: 0 }, { work: 'slope $= \\ln 2 \\approx 0.693$' })], '≈ 0.693.', { extra: true });

  // =========================== 2.3 Limit Laws ===========================
  add(at('2.3 #12'), 'Find $\\lim_{x \\to 2} \\sqrt[3]{x + 6}$.', [
    M('First move:', [['plug in (cube root is continuous)'], ['factor', 'Nothing is 0/0 here.'], ['conjugate', 'Only for 0/0 with square roots.']]),
    N('$\\sqrt[3]{2 + 6}$ = ?', 2, { t: 'lim', f: '(x + 6)**(1/3)', x: 2 }, { work: '$\\sqrt[3]{8} = 2$' })], '2.');
  add(at('2.3 #16'), 'Find $\\lim_{x \\to 5} \\frac{x^2 - 6x + 5}{x - 5}$.', [
    M('Plug in x = 5:', [['0/0, so simplify'], ['the limit is 0', '0/0 is not 0; it means "do more work".'], ['DNE', '0/0 needs simplifying first.']]),
    M('Factor the top:', [['(x − 1)(x − 5)'], ['(x + 1)(x − 5)', '(x + 1)(x − 5) = x² − 4x − 5.'], ['(x − 1)(x + 5)', 'That gives +4x.']], { pace: 'compute', work: '$\\frac{(x-1)(x-5)}{x-5} = x - 1$' }),
    N('Limit = ?', 4, { t: 'lim', f: '(x**2 - 6*x + 5)/(x - 5)', x: 5 }, { work: '$\\lim_{x \\to 5}(x - 1) = 4$' })], '4.');
  add(at('2.3 #17'), 'Find $\\lim_{x \\to -3} \\frac{x^2 + 3x}{x^2 - x - 12}$.', [
    M('Factor top and bottom:', [['$\\frac{x(x+3)}{(x-4)(x+3)}$'], ['$\\frac{x(x+3)}{(x+4)(x-3)}$', '(x + 4)(x − 3) = x² + x − 12.'], ['$\\frac{x(x-3)}{(x-4)(x+3)}$', 'x² + 3x = x(x + 3).']], { pace: 'compute', work: '$\\frac{x(x+3)}{(x-4)(x+3)} = \\frac{x}{x-4}$' }),
    N('Limit = ?', '3/7', { t: 'lim', f: '(x**2 + 3*x)/(x**2 - x - 12)', x: -3 }, { traps: [['-3/7', 'Both −3 and −3 − 4 = −7 are negative.']], work: '$\\frac{-3}{-3-4} = \\frac{3}{7}$' })], '3/7.');
  add(at('2.3 #18'), 'Find $\\lim_{t \\to -3} \\frac{t^2 - 9}{2t^2 + 7t + 3}$.', [
    M('Factor:', [['$\\frac{(t-3)(t+3)}{(2t+1)(t+3)}$'], ['$\\frac{(t-3)(t+3)}{(2t+3)(t+1)}$', '(2t + 3)(t + 1) = 2t² + 5t + 3.'], ['$\\frac{(t-3)^2}{(2t+1)(t+3)}$', 't² − 9 is a difference of squares.']], { pace: 'compute', work: '$\\frac{t-3}{2t+1}$ after canceling $t + 3$' }),
    N('Limit = ?', '6/5', { t: 'lim', f: '(x**2 - 9)/(2*x**2 + 7*x + 3)', x: -3 }, { work: '$\\frac{-6}{-5} = \\frac{6}{5}$' })], '6/5.');
  add(at('2.3 #20'), 'Find $\\lim_{h \\to 0} \\frac{(-5 + h)^2 - 25}{h}$.', [
    M('Expand the top: $(-5+h)^2 - 25$ =', [['$-10h + h^2$'], ['$10h + h^2$', '(−5 + h)² = 25 − 10h + h².'], ['$h^2$', 'Keep the middle term −10h.']], { pace: 'compute', work: '$\\frac{-10h + h^2}{h} = -10 + h$' }),
    N('Limit = ?', -10, { t: 'lim', f: '((-5 + x)**2 - 25)/x', x: 0 }, { traps: [[10, 'Sign: the middle term is −10h.']], work: '$\\lim_{h \\to 0}(-10 + h) = -10$' })], '−10.');
  add(at('2.3 #24'), 'Find $\\lim_{h \\to 0} \\frac{\\sqrt{9 + h} - 3}{h}$.', [
    M('0/0 with a square root:', [['multiply by the conjugate $\\sqrt{9+h} + 3$'], ['factor h out of the root', 'You cannot pull h out of √(9 + h).'], ['plug in h = 0', 'That gives 0/0.']]),
    M('After multiplying, the fraction becomes', [['$\\frac{1}{\\sqrt{9+h} + 3}$'], ['$\\frac{h}{\\sqrt{9+h} + 3}$', 'The h on top cancels with the h below.'], ['$\\sqrt{9+h} + 3$', 'The conjugate goes in the denominator.']], { pace: 'compute', work: '$\\frac{(9+h) - 9}{h(\\sqrt{9+h}+3)} = \\frac{1}{\\sqrt{9+h}+3}$' }),
    N('Limit = ?', '1/6', { t: 'lim', f: '(sqrt(9 + x) - 3)/x', x: 0 }, { traps: [['1/3', 'The bottom is √9 + 3 = 6.']], work: '$\\frac{1}{3 + 3} = \\frac{1}{6}$' })], '1/6.');
  add(at('2.3 #26'), 'Find $\\lim_{x \\to 3} \\frac{\\frac{1}{x} - \\frac{1}{3}}{x - 3}$.', [
    M('Combine the top over a common denominator:', [['$\\frac{3 - x}{3x}$'], ['$\\frac{x - 3}{3x}$', '1/x − 1/3 = (3 − x)/(3x).'], ['$\\frac{1}{x - 3}$', 'Use the common denominator 3x.']], { pace: 'compute', work: '$\\frac{3-x}{3x(x-3)} = -\\frac{1}{3x}$' }),
    N('Limit = ?', '-1/9', { t: 'lim', f: '(1/x - 1/3)/(x - 3)', x: 3 }, { traps: [['1/9', '3 − x = −(x − 3): there is a minus sign.']], work: '$-\\frac{1}{3 \\cdot 3} = -\\frac{1}{9}$' })], '−1/9.');

  // =========================== 2.5 Limits involving infinity ===========================
  add(at('2.5 #4'), 'Use the graph of $g$ (vertical asymptotes where the curve runs off the top/bottom): the middle piece runs DOWN off the bottom just right of x = −2 and just left of x = 0; the next piece comes up from the bottom just right of x = 0; one piece goes off the TOP just left of x = 3 and the next comes down from the top just right of x = 3.', [
    M('(c) $\\lim_{x \\to 3} g(x)$', [['∞'], ['−∞', 'Both sides go off the TOP.'], ['does not exist (sides differ)', 'Both sides go to +∞, so we write ∞.']], { verify: READ }),
    M('(d) $\\lim_{x \\to 0} g(x)$', [['−∞'], ['∞', 'Both sides run off the bottom.'], ['0', 'The curve is not near 0 there.']], { verify: READ }),
    M('(e) $\\lim_{x \\to -2^+} g(x)$', [['−∞'], ['∞', 'Just right of −2 the curve comes from the bottom.'], ['1', 'That is the left side near −2.']], { verify: READ }),
    M('(f) The vertical asymptotes are', [['x = −2, x = 0, x = 3'], ['x = −1, x = 1.5', 'Those are x-intercepts.'], ['y = 2', 'Vertical asymptotes are x = c lines.']], { verify: READ })],
    '(c) ∞ (d) −∞ (e) −∞ (f) x = −2, 0, 3. (Parts (a), (b) and the horizontal asymptotes need the actual picture.)', { note: 'parts (a), (b) omitted: end behaviour not given in the description' });
  add(at('2.5 #16'), 'Find $\\lim_{x \\to -3^-} \\frac{x + 2}{x + 3}$.', [
    N('Top at $x = -3$:', -1, { t: 'val', f: 'x + 2', x: -3 }, { work: 'top $\\to -1$' }),
    M('Bottom as $x \\to -3^-$ (x a bit less than −3):', [['→ 0 through negatives (0⁻)'], ['→ 0 through positives (0⁺)', 'x = −3.1 gives x + 3 = −0.1.']], { work: 'bottom $\\to 0^-$' }),
    M('So the limit is', [['+∞'], ['−∞', '(−1)/(0⁻) is positive.'], ['−1', 'Dividing by something tiny blows up.']], { verify: { t: 'lim', f: '(x + 2)/(x + 3)', x: -3, dir: '-' }, vans: 'oo', work: '$\\frac{-1}{0^-} = +\\infty$' })], '+∞.');
  add(at('2.5 #20'), 'Find $\\lim_{x \\to 2^+} e^{3/(2 - x)}$.', [
    M('As $x \\to 2^+$, the exponent $\\frac{3}{2 - x}$ →', [['−∞'], ['+∞', 'x > 2 makes 2 − x negative.'], ['3/2', 'The bottom → 0.']], { verify: { t: 'lim', f: '3/(2 - x)', x: 2, dir: '+' }, vans: '-oo', work: '$\\frac{3}{0^-} \\to -\\infty$' }),
    N('So $e^{(\\to -\\infty)}$ → ?', 0, { t: 'lim', f: 'exp(3/(2 - x))', x: 2, dir: '+' }, { work: '$e^{-\\infty} = 0$' })], '0.');
  add(at('2.5 #26'), 'Find $\\lim_{x \\to 2^+} \\frac{x^2 - 2x - 8}{x^2 - 5x + 6}$.', [
    M('Factor:', [['$\\frac{(x-4)(x+2)}{(x-2)(x-3)}$'], ['$\\frac{(x+4)(x-2)}{(x-2)(x-3)}$', '(x + 4)(x − 2) = x² + 2x − 8.'], ['$\\frac{(x-4)(x+2)}{(x+2)(x+3)}$', 'x² − 5x + 6 = (x − 2)(x − 3).']], { pace: 'compute' }),
    N('Top at x = 2:', -8, { t: 'val', f: 'x**2 - 2*x - 8', x: 2 }, { work: 'top $\\to (2-4)(2+2) = -8$' }),
    M('Bottom as $x \\to 2^+$: $(x-2)(x-3)$ →', [['0⁻ (small positive × about −1)'], ['0⁺', 'x − 3 ≈ −1 is negative.']], { work: 'bottom $\\to (0^+)(-1) = 0^-$' }),
    M('Limit:', [['+∞'], ['−∞', '(−8)/(0⁻) is positive.'], ['−8', 'The bottom → 0.']], { verify: { t: 'lim', f: '(x**2 - 2*x - 8)/(x**2 - 5*x + 6)', x: 2, dir: '+' }, vans: 'oo', work: '$\\frac{-8}{0^-} = +\\infty$' })], '+∞.');
  add(at('2.5 #28'), 'Find $\\lim_{x \\to \\infty} \\frac{1 - x^2}{x^3 - x + 1}$.', [
    M('Compare degrees (top 2, bottom 3):', [['top < bottom, so the limit is 0'], ['equal: ratio −1', 'The degrees are 2 and 3.'], ['top > bottom: ∞', 'The bottom grows faster.']]),
    N('Limit = ?', 0, { t: 'lim', f: '(1 - x**2)/(x**3 - x + 1)', x: 'oo' }, { work: 'divide by $x^3$: $\\frac{1/x^3 - 1/x}{1 - 1/x^2 + 1/x^3} \\to 0$' })], '0.');
  add(at('2.5 #30'), 'Find $\\lim_{x \\to -\\infty} \\frac{4x^3 + 6x^2 - 2}{2x^3 - 4x + 5}$.', [
    M('Degrees are equal (3 and 3), so the limit is', [['the ratio of leading coefficients'], ['0', 'Equal degrees do not give 0.'], ['−∞', 'Equal degrees give a finite number.']]),
    N('Limit = ?', 2, { t: 'lim', f: '(4*x**3 + 6*x**2 - 2)/(2*x**3 - 4*x + 5)', x: '-oo' }, { traps: [[-2, 'x³/x³ = 1 even when x → −∞.']], work: '$\\frac{4}{2} = 2$' })], '2.');

  // =========================== 2.6 Derivatives and rates of change ===========================
  add(at('2.6 #6'), 'Find an equation of the tangent line to $f(x) = 4x - 3x^2$ at $(2, -4)$.', [
    D('Slope function: $f\'(x)$ =', 'deriv', { f: '4*x - 3*x**2' }, [['$4 - 6x$', '4 - 6*x'], ['$4 - 3x$', '4 - 3*x', '(3x²)′ = 6x.'], ['$4x - 6x$', '4*x - 6*x', '(4x)′ = 4.']], { work: '$f\'(x) = 4 - 6x$' }),
    N('Slope at x = 2:', -8, { t: 'd', f: '4*x - 3*x**2', x: 2 }, { work: '$m = 4 - 12 = -8$' }),
    N('Tangent line $y = -8x + b$. b = ?', 12, { t: 'expr', e: '-4 - (-8)*2' }, { traps: [[-20, 'y − (−4) = −8(x − 2) ⇒ y = −8x + 16 − 4.']], work: '$y + 4 = -8(x - 2) \\Rightarrow y = -8x + 12$' })], 'y = −8x + 12.');
  add(at('2.6 #8'), 'Find the tangent line to $f(x) = \\sqrt{x}$ at $(1, 1)$.', [
    N('Slope $f\'(1)$ = ? (use $f\'(x) = \\frac{1}{2\\sqrt{x}}$)', '1/2', { t: 'd', f: 'sqrt(x)', x: 1 }, { work: '$m = \\frac{1}{2\\sqrt{1}} = \\frac{1}{2}$' }),
    N('y-intercept b of $y = \\frac{1}{2}x + b$:', '1/2', { t: 'expr', e: '1 - (1/2)*1' }, { work: '$y = \\frac{1}{2}x + \\frac{1}{2}$' })], 'y = x/2 + 1/2.');
  add(at('2.6 #11'), 'Let $f(x) = \\frac{1}{\\sqrt{x}}$. (a) slope at x = a (b) tangent at (1, 1) (c) tangent at (4, 1/2).', [
    D('(a) Slope at $x = a$:', 'deriv', { f: 'x**(-1/2)' }, [['$-\\frac{1}{2a^{3/2}}$', '-1/(2*x**(3/2))'], ['$\\frac{1}{2a^{3/2}}$', '1/(2*x**(3/2))', '(x^(−1/2))′ = −½ x^(−3/2): negative.'], ['$-\\frac{1}{2a^{1/2}}$', '-1/(2*x**(1/2))', 'Subtract 1 from the power: −1/2 − 1 = −3/2.']], { work: '$f\'(a) = -\\frac{1}{2}a^{-3/2}$' }),
    N('(b) Slope at a = 1:', '-1/2', { t: 'd', f: 'x**(-1/2)', x: 1 }, { work: '$m = -\\frac{1}{2}$' }),
    N('Tangent at (1, 1): $y = -\\frac{1}{2}x + b$, b = ?', '3/2', { t: 'expr', e: '1 + 1/2' }, { work: '$y = -\\frac{1}{2}x + \\frac{3}{2}$' }),
    N('(c) Slope at a = 4:', '-1/16', { t: 'd', f: 'x**(-1/2)', x: 4 }, { traps: [['-1/4', '4^(3/2) = 8, so −1/(2·8).']], work: '$m = -\\frac{1}{2 \\cdot 8} = -\\frac{1}{16}$' }),
    N('Tangent at (4, 1/2): b = ?', '3/4', { t: 'expr', e: '1/2 + 4/16' }, { work: '$y = -\\frac{1}{16}x + \\frac{3}{4}$' })], '(a) −1/(2a^{3/2}) (b) y = −x/2 + 3/2 (c) y = −x/16 + 3/4.');
  add(at('2.6 #14'), 'A ball is thrown up at 40 ft/s; height $s(t) = 40t - 16t^2$. Find the velocity at $t = 2$.', [
    D('Velocity $v(t) = s\'(t)$:', 'deriv', { f: '40*x - 16*x**2' }, [['$40 - 32t$', '40 - 32*x'], ['$40 - 16t$', '40 - 16*x', '(16t²)′ = 32t.'], ['$40t - 32t$', '40*x - 32*x', '(40t)′ = 40.']], { work: '$v(t) = 40 - 32t$' }),
    N('$v(2)$ = ? (ft/s)', -24, { t: 'd', f: '40*x - 16*x**2', x: 2 }, { work: '$v(2) = 40 - 64 = -24$ ft/s (falling)' })], '−24 ft/s.');
  add(at('2.6 #7'), 'Find the tangent line to $f(x) = x^3 - 3x + 1$ at $(2, 3)$.', [
    N('$f\'(2)$ = ?', 9, { t: 'd', f: 'x**3 - 3*x + 1', x: 2 }, { work: '$f\'(x) = 3x^2 - 3,\\ f\'(2) = 9$' }),
    N('b in $y = 9x + b$:', -15, { t: 'expr', e: '3 - 9*2' }, { work: '$y = 9x - 15$' })], 'y = 9x − 15.', { extra: true });
  add(at('2.6 #9'), 'Find the tangent line to $f(x) = \\frac{2x+1}{x+2}$ at $(1, 1)$.', [
    D('Quotient rule: $f\'(x)$ =', 'deriv', { f: '(2*x + 1)/(x + 2)' }, [['$\\frac{3}{(x+2)^2}$', '3/(x + 2)**2'], ['$\\frac{2}{(x+2)^2}$', '2/(x + 2)**2', '2(x + 2) − (2x + 1) = 3.'], ['$\\frac{-3}{(x+2)^2}$', '-3/(x + 2)**2', 'Order: (top′·bottom − top·bottom′).']], { work: '$f\'(x) = \\frac{2(x+2) - (2x+1)}{(x+2)^2} = \\frac{3}{(x+2)^2}$' }),
    N('Slope at x = 1:', '1/3', { t: 'd', f: '(2*x + 1)/(x + 2)', x: 1 }, { work: '$m = \\frac{3}{9} = \\frac{1}{3}$' }),
    N('b = ?', '2/3', { t: 'expr', e: '1 - 1/3' }, { work: '$y = \\frac{1}{3}x + \\frac{2}{3}$' })], 'y = x/3 + 2/3.', { extra: true });
  add(at('2.6 #23'), 'Let $g(x) = 3x^2 - 7x + 2$. Find $a$ with $\\lim_{x \\to a}\\frac{g(x) - g(a)}{x - a} = 11$.', [
    M('That limit is', [['$g\'(a)$'], ['$g(a)$', 'It is the slope (difference quotient).'], ['$g\'(11)$', '11 is the value of the slope, not the point.']]),
    N('$g\'(a) = 6a - 7 = 11$, so a = ?', 3, { t: 'expr', e: '(11 + 7)/6' }, { work: '$6a - 7 = 11 \\Rightarrow a = 3$' })], 'a = 3.', { extra: true });
  add(at('2.6 #25'), 'Use $f\'(a) = \\lim_{x \\to a}\\frac{f(x) - f(a)}{x - a}$ ($k$ constant, $n$ a positive integer).', [
    D('(b) $f(x) = kx^2$: $f\'(a)$ =', 'deriv', { f: '2.5*x**2' }, [['$2ka$', '2*2.5*x'], ['$ka$', '2.5*x', 'x² − a² = (x − a)(x + a) → x + a → 2a.'], ['$2a$', '2*x', 'Keep the constant k.']], { work: '$\\frac{k(x^2 - a^2)}{x-a} = k(x + a) \\to 2ka$' }),
    D('(c) $f(x) = kx^3$: $f\'(a)$ =', 'deriv', { f: '2.5*x**3' }, [['$3ka^2$', '3*2.5*x**2'], ['$3ka^3$', '3*2.5*x**3', 'Lower the power by one.'], ['$ka^2$', '2.5*x**2', 'x³ − a³ = (x − a)(x² + ax + a²) → 3a².']], { work: '$k(x^2 + ax + a^2) \\to 3ka^2$' }),
    D('(e) $f(x) = kx^n$: $f\'(a)$ =', 'deriv', { f: '2.5*x**5' }, [['$nka^{n-1}$', '5*2.5*x**4'], ['$ka^{n-1}$', '2.5*x**4', 'There are n copies of aⁿ⁻¹ in the factored sum.'], ['$nka^n$', '5*2.5*x**5', 'The power drops by one.']], { work: '$f\'(a) = nka^{n-1}$ (checked here with $k = 2.5,\\ n = 5$)' })], '(a) k (b) 2ka (c) 3ka² (d) 4ka³ (e) nkaⁿ⁻¹.', { extra: true });
  add(at('2.6 #27'), 'The tangent line to $y = f(x)$ at $(4, 3)$ passes through $(0, 2)$. Find $f(4)$ and $f\'(4)$.', [
    N('$f(4)$ = ?', 3, { t: 'expr', e: '3' }, { work: '$f(4) = 3$ (the point is on the graph)' }),
    N('$f\'(4)$ = slope from (0, 2) to (4, 3) = ?', '1/4', { t: 'expr', e: '(3 - 2)/(4 - 0)' }, { traps: [[4, 'Rise over run: (3 − 2)/(4 − 0).']], work: '$f\'(4) = \\frac{3 - 2}{4 - 0} = \\frac{1}{4}$' })], 'f(4) = 3, f′(4) = 1/4.', { extra: true });
  add(at('2.6 #33'), 'Let $g(x) = x^4 - 2$. Find $g\'(1)$ and the tangent line at $(1, -1)$.', [
    N('$g\'(1)$ = ?', 4, { t: 'd', f: 'x**4 - 2', x: 1 }, { work: '$g\'(x) = 4x^3,\\ g\'(1) = 4$' }),
    N('b in $y = 4x + b$:', -5, { t: 'expr', e: '-1 - 4*1' }, { work: '$y = 4x - 5$' })], 'g′(1) = 4; y = 4x − 5.', { extra: true });
  add(at('2.6 #37'), 'Find $f\'(a)$ for $f(t) = 2t^3 + t$.', [
    D('$f\'(a)$ =', 'deriv', { f: '2*x**3 + x' }, [['$6a^2 + 1$', '6*x**2 + 1'], ['$6a^2$', '6*x**2', '(t)′ = 1.'], ['$2a^2 + 1$', '2*x**2 + 1', '(2t³)′ = 6t².']], { work: '$f\'(a) = 6a^2 + 1$' }),
    N('Check: $f\'(1)$ = ?', 7, { t: 'd', f: '2*x**3 + x', x: 1 }, { work: '$f\'(1) = 7$' })], '6a² + 1.', { extra: true });
  add(at('2.6 #39'), 'Find $f\'(a)$ for $f(x) = x^{-2}$.', [
    D('$f\'(a)$ =', 'deriv', { f: 'x**(-2)' }, [['$-\\frac{2}{a^3}$', '-2/x**3'], ['$-\\frac{2}{a}$', '-2/x', 'x^(−2) → −2x^(−3).'], ['$\\frac{2}{a^3}$', '2/x**3', 'The coefficient −2 keeps its sign.']], { work: '$f\'(a) = -2a^{-3} = -\\frac{2}{a^3}$' })], '−2/a³.', { extra: true });
  add(at('2.6 #41'), 'Find $f\'(a)$ for $f(x) = \\frac{4}{\\sqrt{1 - x}}$.', [
    D('$f\'(a)$ =', 'deriv', { f: '4*(1 - x)**(-1/2)' }, [['$\\frac{2}{(1-a)^{3/2}}$', '2*(1 - x)**(-3/2)'], ['$-\\frac{2}{(1-a)^{3/2}}$', '-2*(1 - x)**(-3/2)', 'Chain rule: (1 − x)′ = −1 flips the sign back to +.'], ['$\\frac{2}{(1-a)^{1/2}}$', '2*(1 - x)**(-1/2)', '−1/2 − 1 = −3/2.']], { work: '$4\\cdot(-\\frac{1}{2})(1-a)^{-3/2}\\cdot(-1) = \\frac{2}{(1-a)^{3/2}}$' }),
    N('$f\'(0)$ = ?', 2, { t: 'd', f: '4*(1 - x)**(-1/2)', x: 0 }, { work: '$f\'(0) = 2$' })], '2/(1 − a)^{3/2}.', { extra: true });
  add(at('2.6 #53'), 'Position $s = f(t) = 10 + \\frac{45}{t + 1}$ (m, s). Find the velocity and speed at $t = 4$.', [
    D('$f\'(t)$ =', 'deriv', { f: '10 + 45/(x + 1)' }, [['$-\\frac{45}{(t+1)^2}$', '-45/(x + 1)**2'], ['$\\frac{45}{(t+1)^2}$', '45/(x + 1)**2', '(1/u)′ = −u′/u².'], ['$-\\frac{45}{t+1}$', '-45/(x + 1)', 'Square the bottom.']], { work: '$v(t) = -\\frac{45}{(t+1)^2}$' }),
    N('Velocity at t = 4:', '-9/5', { t: 'd', f: '10 + 45/(x + 1)', x: 4 }, { work: '$v(4) = -\\frac{45}{25} = -\\frac{9}{5}$ m/s' }),
    N('Speed at t = 4:', '9/5', { t: 'expr', e: 'abs(-45/25)' }, { traps: [['-9/5', 'Speed = |velocity|, never negative.']], work: 'speed $= \\frac{9}{5}$ m/s' })], 'v(4) = −9/5 m/s, speed 9/5 m/s.', { extra: true });

  // =========================== 2.7 The derivative as a function ===========================
  add(at('2.7 #14'), 'Fuel economy F (mpg) vs speed v (mph): the curve rises steeply (concave down) from about (5, 11) through (15, 25) to (30, 29), is flat to about (55, 29), rises very slightly, then falls.', [
    M('(a) $F\'(v)$ means', [['the rate of change of mpg per 1 mph of speed'], ['the miles per gallon at speed v', 'That is F(v) itself.'], ['the speed that gives the best mileage', 'That is where F′ = 0.']]),
    M('(b) The graph of $F\'(v)$:', [['positive and decreasing until ~30, about 0 until ~55, briefly slightly +, then negative'], ['always positive', 'F decreases at the end, so F′ < 0 there.'], ['negative, then positive', 'F rises first.']], { verify: READ }),
    M('(c) Best fuel economy is where', [['F′ changes from + to − (the top of the curve, about 55–60 mph here)'], ['F′ is largest (around 5 mph)', 'Largest F′ = fastest INCREASE, not the max of F.'], ['F = 0', 'We want F largest.']], { verify: READ })],
    'F′ = mpg per mph; best economy where F′ goes from + to −.', { note: 'speed in (c) read from a described graph' });
  add(at('2.7 #22'), 'Use the definition of the derivative for $f(x) = 3x - 8$. State the domains.', [
    M('$f(x+h) - f(x)$ simplifies to', [['$3h$'], ['$3h - 16$', 'The −8s cancel.'], ['$3x + 3h$', 'Subtract f(x) = 3x − 8.']], { pace: 'compute', work: '$\\frac{3(x+h) - 8 - (3x - 8)}{h} = \\frac{3h}{h}$' }),
    N('$f\'(x)$ = ?', 3, { t: 'd', f: '3*x - 8', x: 1.7 }, { work: '$f\'(x) = 3$' }),
    M('Domains of f and f′:', [['both all real numbers'], ['f: all reals, f′: x ≠ 0', 'f′ = 3 is defined everywhere.']], { work: 'Domain of $f$ and $f\'$: $(-\\infty, \\infty)$' })], 'f′(x) = 3; both domains ℝ.');
  add(at('2.7 #24'), 'Use the definition of the derivative for $f(t) = 2.5t^2 + 6t$.', [
    M('$f(t+h) - f(t)$ =', [['$5th + 2.5h^2 + 6h$'], ['$2.5h^2 + 6h$', '(t + h)² = t² + 2th + h²: keep 2.5·2th = 5th.'], ['$5th + 6h$', 'Keep 2.5h².']], { pace: 'compute', work: '$\\frac{5th + 2.5h^2 + 6h}{h} = 5t + 2.5h + 6$' }),
    D('$f\'(t)$ =', 'deriv', { f: '2.5*x**2 + 6*x' }, [['$5t + 6$', '5*x + 6'], ['$2.5t + 6$', '2.5*x + 6', '(2.5t²)′ = 5t.'], ['$5t$', '5*x', '(6t)′ = 6.']], { work: '$f\'(t) = 5t + 6$; both domains $\\mathbb{R}$' })], 'f′(t) = 5t + 6.');
  add(at('2.7 #27'), 'Use the definition of the derivative for $g(t) = \\frac{1}{\\sqrt{t}}$, and state the domains.', [
    M('The useful algebra move in $\\frac{1/\\sqrt{t+h} - 1/\\sqrt{t}}{h}$ is', [['common denominator, then multiply by the conjugate $\\sqrt{t} + \\sqrt{t+h}$'], ['cancel the h right away', 'h is not a factor yet.'], ['L’Hôpital', 'We are BUILDING derivatives here.']]),
    D('$g\'(t)$ =', 'deriv', { f: 'x**(-1/2)' }, [['$-\\frac{1}{2t^{3/2}}$', '-1/(2*x**(3/2))'], ['$-\\frac{1}{2\\sqrt{t}}$', '-1/(2*sqrt(x))', 'Power −1/2 − 1 = −3/2.'], ['$\\frac{1}{2t^{3/2}}$', '1/(2*x**(3/2))', 'It is decreasing: negative slope.']], { work: '$g\'(t) = -\\frac{1}{2t^{3/2}}$' }),
    M('Domains:', [['g: (0, ∞), g′: (0, ∞)'], ['g: [0, ∞), g′: (0, ∞)', 'g(0) = 1/0 is undefined.'], ['both all reals', '√t needs t ≥ 0 and it is in a denominator.']], { work: 'Domains: $(0, \\infty)$ for both' })], 'g′(t) = −1/(2t^{3/2}); domains (0, ∞).');
  add(at('2.7 #33'), 'Let $f(x) = 2x^3 - 3x^2$. Find $f\'\'(x)$.', [
    D('$f\'(x)$ =', 'deriv', { f: '2*x**3 - 3*x**2' }, [['$6x^2 - 6x$', '6*x**2 - 6*x'], ['$6x^2 - 3x$', '6*x**2 - 3*x', '(3x²)′ = 6x.'], ['$6x^3 - 6x^2$', '6*x**3 - 6*x**2', 'Lower each power.']], { work: '$f\'(x) = 6x^2 - 6x$' }),
    D('$f\'\'(x)$ =', 'deriv2', { f: '2*x**3 - 3*x**2' }, [['$12x - 6$', '12*x - 6'], ['$12x$', '12*x', '(6x)′ = 6.'], ['$6x - 6$', '6*x - 6', '(6x²)′ = 12x.']], { work: '$f\'\'(x) = 12x - 6$' })], 'f″(x) = 12x − 6.');

  // =========================== 3.1 Polynomials and exponentials ===========================
  function dq(id, fTex, fpy, opts, x0, val, o) { return pq(id, fTex, fpy, opts, x0, val, o); }
  dq('3.1 #4', '$f(x) = e^5$', 'exp(5) + 0*x', [['$0$', '0*x'], ['$5e^4$', '5*exp(4) + 0*x', 'e⁵ is a constant (no x), not a power of x.'], ['$e^5$', 'exp(5) + 0*x', 'That is (eˣ)′ = eˣ, but here there is no x.']]);
  dq('3.1 #6', '$f(x) = \\frac{7}{4}x^2 - 3x + 12$', '7/4*x**2 - 3*x + 12', [['$\\frac{7}{2}x - 3$', '7/2*x - 3'], ['$\\frac{7}{4}x - 3$', '7/4*x - 3', 'Bring down the 2: (7/4)·2 = 7/2.'], ['$\\frac{7}{2}x - 3 + 12$', '7/2*x + 9', 'Constants differentiate to 0.']], 2, 4);
  dq('3.1 #9', '$g(x) = x^2(1 - 2x)$', 'x**2*(1 - 2*x)', [['$2x - 6x^2$', '2*x - 6*x**2'], ['$2x(-2)$', '-4*x', 'Not (f′)(g′). Expand first: x² − 2x³.'], ['$2x - 2x^2$', '2*x - 2*x**2', '(2x³)′ = 6x².']], 1, -4);
  dq('3.1 #12', '$B(y) = c\\,y^{-6}$ (c constant)', '1.7*x**(-6)', [['$-6c\\,y^{-7}$', '-6*1.7*x**(-7)'], ['$-6c\\,y^{-5}$', '-6*1.7*x**(-5)', '−6 − 1 = −7.'], ['$-6y^{-7}$', '-6*x**(-7)', 'Keep the constant c.']]);
  dq('3.1 #15', '$R(a) = (3a + 1)^2$', '(3*x + 1)**2', [['$18a + 6$', '18*x + 6'], ['$2(3a + 1)$', '2*(3*x + 1)', 'Expand (or chain rule): the inside derivative 3 is missing.'], ['$9a + 6$', '9*x + 6', '(9a²)′ = 18a.']], 1, 24);
  dq('3.1 #16', '$h(t) = \\sqrt[4]{t} - 4e^t$', 'x**(1/4) - 4*exp(x)', [['$\\frac{1}{4}t^{-3/4} - 4e^t$', '1/4*x**(-3/4) - 4*exp(x)'], ['$\\frac{1}{4}t^{-3/4} - 4te^{t-1}$', '1/4*x**(-3/4) - 4*x*exp(x - 1)', 'eᵗ is NOT a power function: (eᵗ)′ = eᵗ.'], ['$\\frac{1}{4}t^{3/4} - 4e^t$', '1/4*x**(3/4) - 4*exp(x)', '1/4 − 1 = −3/4.']], 1, 'exp(0)*0 + 1/4 - 4*exp(1)');
  dq('3.1 #19', '$y = 3e^x + \\frac{4}{\\sqrt[3]{x}}$', '3*exp(x) + 4*x**(-1/3)', [['$3e^x - \\frac{4}{3}x^{-4/3}$', '3*exp(x) - 4/3*x**(-4/3)'], ['$3e^x + \\frac{4}{3}x^{-2/3}$', '3*exp(x) + 4/3*x**(-2/3)', 'Rewrite 4/∛x as 4x^(−1/3) first.'], ['$3e^x - 4x^{-4/3}$', '3*exp(x) - 4*x**(-4/3)', 'Multiply by the power −1/3.']]);
  dq('3.1 #22', '$y = \\frac{\\sqrt{x} + x}{x^2}$', '(sqrt(x) + x)/x**2', [['$-\\frac{3}{2}x^{-5/2} - x^{-2}$', '-3/2*x**(-5/2) - x**(-2)'], ['$\\frac{\\frac{1}{2}x^{-1/2} + 1}{2x}$', '(1/2*x**(-1/2) + 1)/(2*x)', 'You cannot differentiate top and bottom separately. Split: x^(−3/2) + x^(−1).'], ['$-\\frac{3}{2}x^{-1/2} - x^{-2}$', '-3/2*x**(-1/2) - x**(-2)', '−3/2 − 1 = −5/2.']], 1, '-5/2');
  dq('3.1 #24', '$G(t) = \\sqrt{5t} + \\frac{\\sqrt{7}}{t}$', 'sqrt(5*x) + sqrt(7)/x', [['$\\frac{\\sqrt{5}}{2\\sqrt{t}} - \\frac{\\sqrt{7}}{t^2}$', 'sqrt(5)/(2*sqrt(x)) - sqrt(7)/x**2'], ['$\\frac{1}{2\\sqrt{5t}} - \\frac{\\sqrt{7}}{t^2}$', '1/(2*sqrt(5*x)) - sqrt(7)/x**2', '√(5t) = √5·t^(1/2): keep the √5 (or the chain factor 5).'], ['$\\frac{\\sqrt{5}}{2\\sqrt{t}} + \\frac{\\sqrt{7}}{t^2}$', 'sqrt(5)/(2*sqrt(x)) + sqrt(7)/x**2', '(1/t)′ = −1/t².']]);
  add(at('3.1 #38'), 'Find the tangent and normal lines to $f(x) = x^{3/2}$ at $(1, 1)$.', [
    N('Slope $f\'(1)$ = ?', '3/2', { t: 'd', f: 'x**(3/2)', x: 1 }, { work: '$f\'(x) = \\frac{3}{2}x^{1/2},\\ m = \\frac{3}{2}$' }),
    N('Tangent $y = \\frac{3}{2}x + b$: b = ?', '-1/2', { t: 'expr', e: '1 - 3/2' }, { work: 'Tangent: $y = \\frac{3}{2}x - \\frac{1}{2}$' }),
    N('Normal slope = ?', '-2/3', { t: 'expr', e: '-1/(3/2)' }, { traps: [['2/3', 'Negative reciprocal: −1/m.']], work: '$m_\\perp = -\\frac{2}{3}$' }),
    N('Normal $y = -\\frac{2}{3}x + b$: b = ?', '5/3', { t: 'expr', e: '1 + 2/3' }, { work: 'Normal: $y = -\\frac{2}{3}x + \\frac{5}{3}$' })], 'Tangent y = 1.5x − 0.5; normal y = −(2/3)x + 5/3.');

  // =========================== 3.2 Product and quotient rules ===========================
  add(at('3.2 #3'), 'Let $h(x) = \\frac{x^2}{x - 1}$. (a) Quotient Rule (b) Product Rule with negative exponents (c) compare.', [
    D('(a) Quotient rule: $h\'(x)$ =', 'deriv', { f: 'x**2/(x - 1)' }, [['$\\frac{2x(x-1) - x^2}{(x-1)^2}$', '(2*x*(x - 1) - x**2)/(x - 1)**2'], ['$\\frac{x^2 - 2x(x-1)}{(x-1)^2}$', '(x**2 - 2*x*(x - 1))/(x - 1)**2', 'Top′·bottom FIRST: (low d-high − high d-low).'], ['$\\frac{2x}{1}$', '2*x', 'Not top′/bottom′.']], { work: '$h\'(x) = \\frac{2x(x-1) - x^2}{(x-1)^2} = \\frac{x(x-2)}{(x-1)^2}$' }),
    D('(b) Product rule on $x^2(x-1)^{-1}$:', 'deriv', { f: 'x**2/(x - 1)' }, [['$2x(x-1)^{-1} - x^2(x-1)^{-2}$', '2*x/(x - 1) - x**2/(x - 1)**2'], ['$2x(x-1)^{-1} + x^2(x-1)^{-2}$', '2*x/(x - 1) + x**2/(x - 1)**2', '((x − 1)^(−1))′ = −(x − 1)^(−2).'], ['$-2x(x-1)^{-2}$', '-2*x/(x - 1)**2', 'Product rule has two terms.']], { work: '$2x(x-1)^{-1} - x^2(x-1)^{-2}$ (same thing)' }),
    N('(c) Both give the same value. $h\'(3)$ = ?', '3/4', { t: 'd', f: 'x**2/(x - 1)', x: 3 }, { work: '$h\'(3) = \\frac{3 \\cdot 1}{4} = \\frac{3}{4}$' })], 'h′(x) = x(x − 2)/(x − 1)².');
  function pq(id, fTex, fpy, opts, x0, val, o) {
    var name = fTex.replace(/^\$|\$$/g, '').split('=')[0].trim();
    var steps = [D('Differentiate: $' + name + '\'$ = ?', 'deriv', { f: fpy }, opts, { work: '$' + name + '\' = ' + opts[0][0].replace(/^\$|\$$/g, '') + '$' })];
    if (x0 !== undefined) steps.push(typeof val === 'string' && /[a-z]/.test(val) ? X('Evaluate at ' + x0 + ' (2 decimals):', val, '≈ ' + (+evalExpr(val).toFixed(3)), 0.006, { t: 'd', f: fpy, x: x0 }) : N('Evaluate the derivative at ' + x0 + ':', val, { t: 'd', f: fpy, x: x0 }));
    return add(at(id), (o && o.stem) || ('Differentiate ' + fTex + '.'), steps, opts[0][0].replace(/\$/g, ''), o);
  }
  pq('3.2 #5', '$g(x) = (2 + 2\\sqrt{x})e^x$', '(2 + 2*sqrt(x))*exp(x)', [['$e^x\\left(2 + 2\\sqrt{x} + \\frac{1}{\\sqrt{x}}\\right)$', 'exp(x)*(2 + 2*sqrt(x) + 1/sqrt(x))'], ['$\\frac{1}{\\sqrt{x}}e^x$', 'exp(x)/sqrt(x)', 'Product rule: you also need (2 + 2√x)eˣ.'], ['$e^x\\left(2 + 2\\sqrt{x} + \\frac{2}{\\sqrt{x}}\\right)$', 'exp(x)*(2 + 2*sqrt(x) + 2/sqrt(x))', '(2√x)′ = 1/√x.']], 1, 'exp(1)*5');
  pq('3.2 #6', '$y = \\frac{x}{e^x}$', 'x/exp(x)', [['$\\frac{1 - x}{e^x}$', '(1 - x)/exp(x)'], ['$\\frac{x - 1}{e^x}$', '(x - 1)/exp(x)', 'Low d-high minus high d-low: eˣ·1 − x·eˣ.'], ['$\\frac{1}{e^x}$', '1/exp(x)', 'Not top′ over bottom′.']], 0, 1);
  pq('3.2 #7', '$y = \\frac{e^x}{1 - e^x}$', 'exp(x)/(1 - exp(x))', [['$\\frac{e^x}{(1 - e^x)^2}$', 'exp(x)/(1 - exp(x))**2'], ['$\\frac{e^x - 2e^{2x}}{(1 - e^x)^2}$', '(exp(x) - 2*exp(2*x))/(1 - exp(x))**2', 'eˣ(1 − eˣ) − eˣ(−eˣ) = eˣ: the e²ˣ terms cancel.'], ['$-1$', '-1 + 0*x', 'Not top′ over bottom′.']]);
  pq('3.2 #8', '$g(x) = \\frac{1 + 2x}{3 - 4x}$', '(1 + 2*x)/(3 - 4*x)', [['$\\frac{10}{(3 - 4x)^2}$', '10/(3 - 4*x)**2'], ['$\\frac{-2}{(3 - 4x)^2}$', '-2/(3 - 4*x)**2', '2(3 − 4x) − (1 + 2x)(−4) = 6 − 8x + 4 + 8x = 10.'], ['$-\\frac{1}{2}$', '-1/2 + 0*x', 'Not top′ over bottom′.']], 0, '10/9', { stem: 'Differentiate $g(x) = \\frac{1 + 2x}{3 - 4x}$.  (The eBook text shows "1 + 2" on top; the printed book has $1 + 2x$.)', note: 'used the printed-book numerator 1 + 2x (eBook text shows "1+2")' });
  pq('3.2 #10', '$H(u) = (u - \\sqrt{u})(u + \\sqrt{u})$', '(x - sqrt(x))*(x + sqrt(x))', [['$2u - 1$', '2*x - 1'], ['$\\left(1 - \\frac{1}{2\\sqrt{u}}\\right)\\left(1 + \\frac{1}{2\\sqrt{u}}\\right)$', '(1 - 1/(2*sqrt(x)))*(1 + 1/(2*sqrt(x)))', 'Not the product of the derivatives. Multiply out first: u² − u.'], ['$2u$', '2*x', '(−u)′ = −1.']], 3, 5);
  pq('3.2 #15', '$y = \\frac{\\sqrt{x}}{2 + x}$', 'sqrt(x)/(2 + x)', [['$\\frac{2 - x}{2\\sqrt{x}(2 + x)^2}$', '(2 - x)/(2*sqrt(x)*(2 + x)**2)'], ['$\\frac{x - 2}{2\\sqrt{x}(2 + x)^2}$', '(x - 2)/(2*sqrt(x)*(2 + x)**2)', 'Order in the quotient rule.'], ['$\\frac{1}{2\\sqrt{x}}$', '1/(2*sqrt(x))', 'Not top′ over bottom′.']], 1, '1/18');
  pq('3.2 #20', '$y = \\frac{s - \\sqrt{s}}{s^2}$', '(x - sqrt(x))/x**2', [['$-s^{-2} + \\frac{3}{2}s^{-5/2}$', '-x**(-2) + 3/2*x**(-5/2)'], ['$-s^{-2} - \\frac{3}{2}s^{-5/2}$', '-x**(-2) - 3/2*x**(-5/2)', '(−s^(−3/2))′ = +(3/2)s^(−5/2).'], ['$\\frac{1 - \\frac{1}{2\\sqrt{s}}}{2s}$', '(1 - 1/(2*sqrt(x)))/(2*x)', 'Split the fraction first: s^(−1) − s^(−3/2).']], 1, '1/2');
  pq('3.2 #22', '$f(t) = \\frac{\\sqrt[3]{t}}{t - 3}$', 'x**(1/3)/(x - 3)', [['$\\frac{-2t - 3}{3t^{2/3}(t - 3)^2}$', '(-2*x - 3)/(3*x**(2/3)*(x - 3)**2)'], ['$\\frac{2t + 3}{3t^{2/3}(t - 3)^2}$', '(2*x + 3)/(3*x**(2/3)*(x - 3)**2)', '(t − 3) − 3t = −2t − 3.'], ['$\\frac{1}{3t^{2/3}}$', '1/(3*x**(2/3))', 'Not top′ over bottom′.']], 1, '-5/12');
  add(at('3.2 #34'), 'Find the tangent and normal lines to $f(x) = 2xe^x$ at $(0, 0)$.', [
    D('$f\'(x)$ =', 'deriv', { f: '2*x*exp(x)' }, [['$2e^x + 2xe^x$', '2*exp(x) + 2*x*exp(x)'], ['$2e^x$', '2*exp(x)', 'Product rule: two terms.'], ['$2xe^x$', '2*x*exp(x)', '(2x)′ = 2 gives the 2eˣ term.']], { work: '$f\'(x) = 2e^x + 2xe^x$' }),
    N('Slope at 0:', 2, { t: 'd', f: '2*x*exp(x)', x: 0 }, { work: 'Tangent: $y = 2x$' }),
    N('Normal line slope:', '-1/2', { t: 'expr', e: '-1/2' }, { work: 'Normal: $y = -\\frac{1}{2}x$' })], 'Tangent y = 2x; normal y = −x/2.');

  // =========================== 3.3 Trig derivatives ===========================
  pq('3.3 #2', '$f(x) = x\\cos x + 2\\tan x$', 'x*cos(x) + 2*tan(x)', [['$\\cos x - x\\sin x + 2\\sec^2 x$', 'cos(x) - x*sin(x) + 2/cos(x)**2'], ['$-x\\sin x + 2\\sec^2 x$', '-x*sin(x) + 2/cos(x)**2', 'Product rule: (x)′cos x = cos x too.'], ['$\\cos x + x\\sin x + 2\\sec^2 x$', 'cos(x) + x*sin(x) + 2/cos(x)**2', '(cos x)′ = −sin x.']], 0, 3);
  pq('3.3 #3', '$f(x) = e^x\\cos x$', 'exp(x)*cos(x)', [['$e^x(\\cos x - \\sin x)$', 'exp(x)*(cos(x) - sin(x))'], ['$-e^x\\sin x$', '-exp(x)*sin(x)', 'Product rule: two terms.'], ['$e^x(\\cos x + \\sin x)$', 'exp(x)*(cos(x) + sin(x))', '(cos x)′ = −sin x.']], 0, 1);
  pq('3.3 #5', '$g(x) = \\sec x\\tan x$', '1/cos(x)*tan(x)', [['$\\sec x(\\sec^2 x + \\tan^2 x)$', '1/cos(x)*(1/cos(x)**2 + tan(x)**2)'], ['$\\sec x\\tan x\\sec^2 x$', '1/cos(x)*tan(x)/cos(x)**2', 'Product rule is a SUM: (sec)′tan + sec(tan)′.'], ['$\\sec^3 x$', '1/cos(x)**3', 'Missing the sec x tan² x term.']], 0, 1);
  pq('3.3 #8', '$f(t) = \\frac{\\cot t}{e^t}$', 'cos(x)/sin(x)/exp(x)', [['$\\frac{-\\csc^2 t - \\cot t}{e^t}$', '(-1/sin(x)**2 - cos(x)/sin(x))/exp(x)'], ['$\\frac{\\csc^2 t - \\cot t}{e^t}$', '(1/sin(x)**2 - cos(x)/sin(x))/exp(x)', '(cot t)′ = −csc² t.'], ['$\\frac{-\\csc^2 t}{e^t}$', '-1/sin(x)**2/exp(x)', 'Quotient rule: also −cot t·eᵗ on top.']]);
  pq('3.3 #11', '$f(\\theta) = \\frac{\\sin\\theta}{1 + \\cos\\theta}$', 'sin(x)/(1 + cos(x))', [['$\\frac{1}{1 + \\cos\\theta}$', '1/(1 + cos(x))'], ['$\\frac{\\cos\\theta}{-\\sin\\theta}$', 'cos(x)/(-sin(x))', 'Not top′ over bottom′.'], ['$\\frac{\\cos\\theta - 1}{(1 + \\cos\\theta)^2}$', '(cos(x) - 1)/(1 + cos(x))**2', 'cos θ(1 + cos θ) + sin²θ = cos θ + 1.']], 0, '1/2');
  pq('3.3 #15', '$f(\\theta) = \\theta\\cos\\theta\\sin\\theta$', 'x*cos(x)*sin(x)', [['$\\frac{1}{2}\\sin 2\\theta + \\theta\\cos 2\\theta$', '1/2*sin(2*x) + x*cos(2*x)'], ['$\\frac{1}{2}\\sin 2\\theta + \\cos 2\\theta$', '1/2*sin(2*x) + cos(2*x)', 'The θ stays in front of cos 2θ (this is how the eBook printed it, but it is missing θ).'], ['$\\cos^2\\theta - \\sin^2\\theta$', 'cos(x)**2 - sin(x)**2', 'You dropped the θ factor’s product-rule terms.']], 0, 0, { stem: 'Differentiate $f(\\theta) = \\theta\\cos\\theta\\sin\\theta$.  (Hint: $\\cos\\theta\\sin\\theta = \\frac{1}{2}\\sin 2\\theta$.)', note: 'eBook answer omits the θ in θcos 2θ; verified answer used' });
  add(at('3.3 #26'), 'Find the tangent line to $f(x) = x + \\tan x$ at $(\\pi, \\pi)$.', [
    D('$f\'(x)$ =', 'deriv', { f: 'x + tan(x)' }, [['$1 + \\sec^2 x$', '1 + 1/cos(x)**2'], ['$1 + \\sec x\\tan x$', '1 + tan(x)/cos(x)', '(tan x)′ = sec² x; sec x tan x is (sec x)′.'], ['$\\sec^2 x$', '1/cos(x)**2', '(x)′ = 1.']], { work: '$f\'(x) = 1 + \\sec^2 x$' }),
    N('Slope at π:', 2, { t: 'd', f: 'x + tan(x)', x: 'pi' }, { work: '$m = 1 + \\sec^2\\pi = 2$' }),
    M('Tangent line:', [['$y = 2x - \\pi$'], ['$y = 2x + \\pi$', 'y − π = 2(x − π) ⇒ y = 2x − π.'], ['$y = 2x$', 'It must pass through (π, π).']], { pace: 'compute', work: '$y - \\pi = 2(x - \\pi) \\Rightarrow y = 2x - \\pi$' })], 'y = 2x − π.');
  add(at('3.3 #32'), 'Let $g(x) = x\\sin x$. Find $g\'(x)$ and $g\'\'(x)$.', [
    D('$g\'(x)$ =', 'deriv', { f: 'x*sin(x)' }, [['$\\sin x + x\\cos x$', 'sin(x) + x*cos(x)'], ['$x\\cos x$', 'x*cos(x)', 'Product rule: also (x)′sin x.'], ['$\\cos x$', 'cos(x)', 'Product rule needed.']], { work: '$g\'(x) = \\sin x + x\\cos x$' }),
    D('$g\'\'(x)$ =', 'deriv2', { f: 'x*sin(x)' }, [['$2\\cos x - x\\sin x$', '2*cos(x) - x*sin(x)'], ['$\\cos x - x\\sin x$', 'cos(x) - x*sin(x)', 'There are two cos x terms: from sin x and from x cos x.'], ['$2\\cos x + x\\sin x$', '2*cos(x) + x*sin(x)', '(cos x)′ = −sin x.']], { work: '$g\'\'(x) = 2\\cos x - x\\sin x$' })], 'g′ = sin x + x cos x; g″ = 2cos x − x sin x.');

  // =========================== 3.4 Chain rule ===========================
  add(at('3.4 #4'), 'For $y = \\sin(\\cot x)$ identify the inner and outer functions, then find $dy/dx$.', [
    M('Inner $u = g(x)$ and outer $y = f(u)$:', [['u = cot x, y = sin u'], ['u = sin x, y = cot u', 'Work inside out: cot x is inside the sine.'], ['u = x, y = sin(cot u)', 'That is not a decomposition.']]),
    D('$dy/dx$ =', 'deriv', { f: 'sin(cos(x)/sin(x))' }, [['$-\\cos(\\cot x)\\csc^2 x$', '-cos(cos(x)/sin(x))/sin(x)**2'], ['$\\cos(\\cot x)$', 'cos(cos(x)/sin(x))', 'Chain rule: multiply by (cot x)′ = −csc² x.'], ['$\\cos(-\\csc^2 x)$', 'cos(-1/sin(x)**2)', 'Outer derivative at the ORIGINAL inside, times the inside′.']], { work: '$\\frac{dy}{dx} = \\cos(\\cot x)\\cdot(-\\csc^2 x)$' })], 'dy/dx = −cos(cot x) csc² x.');
  add(at('3.4 #5'), 'For $y = e^{\\sqrt{x}}$ identify inner/outer, then find $dy/dx$.', [
    M('Inner and outer:', [['u = √x, y = eᵘ'], ['u = eˣ, y = √u', 'The square root is in the exponent.']]),
    D('$dy/dx$ =', 'deriv', { f: 'exp(sqrt(x))' }, [['$\\frac{e^{\\sqrt{x}}}{2\\sqrt{x}}$', 'exp(sqrt(x))/(2*sqrt(x))'], ['$e^{\\sqrt{x}}$', 'exp(sqrt(x))', 'Multiply by (√x)′.'], ['$\\sqrt{x}e^{\\sqrt{x} - 1}$', 'sqrt(x)*exp(sqrt(x) - 1)', 'e^u is not a power function.']], { work: '$e^{\\sqrt{x}}\\cdot\\frac{1}{2\\sqrt{x}}$' })], 'e^{√x}/(2√x).');
  pq('3.4 #7', '$F(x) = (5x^6 + 2x^3)^4$', '(5*x**6 + 2*x**3)**4', [['$4(5x^6 + 2x^3)^3(30x^5 + 6x^2)$', '4*(5*x**6 + 2*x**3)**3*(30*x**5 + 6*x**2)'], ['$4(5x^6 + 2x^3)^3$', '4*(5*x**6 + 2*x**3)**3', 'Chain factor (30x⁵ + 6x²) is missing.'], ['$4(30x^5 + 6x^2)^3$', '4*(30*x**5 + 6*x**2)**3', 'Keep the inside unchanged in the outer derivative.']], 1, 7*7*7*4*36);
  pq('3.4 #9', '$f(x) = \\sqrt{5x + 1}$', 'sqrt(5*x + 1)', [['$\\frac{5}{2\\sqrt{5x+1}}$', '5/(2*sqrt(5*x + 1))'], ['$\\frac{1}{2\\sqrt{5x+1}}$', '1/(2*sqrt(5*x + 1))', 'Multiply by (5x + 1)′ = 5.'], ['$\\frac{5}{\\sqrt{5x+1}}$', '5/sqrt(5*x + 1)', '(√u)′ = 1/(2√u).']], 3, '5/8');
  pq('3.4 #12', '$g(\\theta) = \\cos^2\\theta$', 'cos(x)**2', [['$-2\\cos\\theta\\sin\\theta$', '-2*cos(x)*sin(x)'], ['$2\\cos\\theta$', '2*cos(x)', 'Chain rule: times (cos θ)′ = −sin θ.'], ['$-\\sin^2\\theta$', '-sin(x)**2', 'Power rule on the outside first: 2 cos θ · (−sin θ).']]);
  pq('3.4 #13', '$y = x^2e^{-3x}$', 'x**2*exp(-3*x)', [['$xe^{-3x}(2 - 3x)$', 'x*exp(-3*x)*(2 - 3*x)'], ['$2xe^{-3x}$', '2*x*exp(-3*x)', 'Product rule: also x²·(−3e^(−3x)).'], ['$xe^{-3x}(2 + 3x)$', 'x*exp(-3*x)*(2 + 3*x)', '(e^(−3x))′ = −3e^(−3x).']]);
  pq('3.4 #16', '$g(x) = e^{x^2 - x}$', 'exp(x**2 - x)', [['$(2x - 1)e^{x^2 - x}$', '(2*x - 1)*exp(x**2 - x)'], ['$e^{x^2 - x}$', 'exp(x**2 - x)', 'Chain factor (2x − 1) missing.'], ['$(x^2 - x)e^{x^2 - x - 1}$', '(x**2 - x)*exp(x**2 - x - 1)', 'eᵘ is not a power function.']], 1, 1);
  pq('3.4 #23', '$y = e^{\\tan\\theta}$', 'exp(tan(x))', [['$\\sec^2\\theta\\, e^{\\tan\\theta}$', 'exp(tan(x))/cos(x)**2'], ['$e^{\\tan\\theta}$', 'exp(tan(x))', 'Times (tan θ)′ = sec² θ.'], ['$e^{\\sec^2\\theta}$', 'exp(1/cos(x)**2)', 'Keep tan θ in the exponent; multiply by sec² θ.']], 0, 1);
  pq('3.4 #38', '$y = \\sqrt{1 + xe^{-2x}}$', 'sqrt(1 + x*exp(-2*x))', [['$\\frac{e^{-2x}(1 - 2x)}{2\\sqrt{1 + xe^{-2x}}}$', 'exp(-2*x)*(1 - 2*x)/(2*sqrt(1 + x*exp(-2*x)))'], ['$\\frac{1}{2\\sqrt{1 + xe^{-2x}}}$', '1/(2*sqrt(1 + x*exp(-2*x)))', 'Times the derivative of the inside.'], ['$\\frac{-2e^{-2x}}{2\\sqrt{1 + xe^{-2x}}}$', '-2*exp(-2*x)/(2*sqrt(1 + x*exp(-2*x)))', 'The inside xe^(−2x) needs the product rule.']], 0, '1/2');
  add(at('3.4 #53'), 'Find the tangent line to $f(x) = \\sin(\\sin x)$ at $(\\pi, 0)$.', [
    D('$f\'(x)$ =', 'deriv', { f: 'sin(sin(x))' }, [['$\\cos(\\sin x)\\cos x$', 'cos(sin(x))*cos(x)'], ['$\\cos(\\cos x)$', 'cos(cos(x))', 'Outer′ at the ORIGINAL inside: cos(sin x), then × cos x.'], ['$\\cos(\\sin x)$', 'cos(sin(x))', 'Chain factor cos x missing.']], { work: '$f\'(x) = \\cos(\\sin x)\\cos x$' }),
    N('Slope at π:', -1, { t: 'd', f: 'sin(sin(x))', x: 'pi' }, { work: '$m = \\cos(0)\\cos\\pi = -1$' }),
    M('Tangent line:', [['$y = -x + \\pi$'], ['$y = -x$', 'Through (π, 0): 0 = −π + b.'], ['$y = x - \\pi$', 'The slope is −1.']], { pace: 'compute', work: '$y = -x + \\pi$' })], 'y = −x + π.');

  // =========================== 3.5 Implicit differentiation ===========================
  var IP = [[0.7, 1.3], [1.4, 0.6], [-0.8, 1.1], [0.5, -0.9]];
  function imp(id, eqTex, Fpy, opts, pts, extraSteps) {
    var steps = [D('Differentiate both sides and solve: $\\frac{dy}{dx}$ =', 'implx', { F: Fpy, pts: pts || IP }, opts, { work: '$y\' = ' + opts[0][0].replace(/^\$|\$$/g, '') + '$' })].concat(extraSteps || []);
    return add(at(id), 'Find $dy/dx$ by implicit differentiation: $' + eqTex + '$.', steps, 'y′ = ' + opts[0][0].replace(/\$/g, ''));
  }
  imp('3.5 #8', 'x^2 - 4xy + y^2 = 4', 'x**2 - 4*x*y + y**2 - 4', [['$\\frac{2y - x}{y - 2x}$', '(2*y - x)/(y - 2*x)'], ['$\\frac{x - 2y}{y - 2x}$', '(x - 2*y)/(y - 2*x)', 'Move the terms without y′ to the right with the right sign.'], ['$\\frac{2y - x}{y}$', '(2*y - x)/y', '−4xy needs the product rule: −4y − 4xy′.']]);
  imp('3.5 #10', 'x^4 + x^2y^2 + y^3 = 5', 'x**4 + x**2*y**2 + y**3 - 5', [['$-\\frac{4x^3 + 2xy^2}{2x^2y + 3y^2}$', '-(4*x**3 + 2*x*y**2)/(2*x**2*y + 3*y**2)'], ['$-\\frac{4x^3}{3y^2}$', '-(4*x**3)/(3*y**2)', 'x²y² needs the product rule.'], ['$\\frac{4x^3 + 2xy^2}{2x^2y + 3y^2}$', '(4*x**3 + 2*x*y**2)/(2*x**2*y + 3*y**2)', 'Sign: move the non-y′ terms across.']]);
  imp('3.5 #12', '\\frac{x^2}{x + y} = y^2 + 1', 'x**2 - (y**2 + 1)*(x + y)', [['$\\frac{2x - y^2 - 1}{2xy + 3y^2 + 1}$', '(2*x - y**2 - 1)/(2*x*y + 3*y**2 + 1)'], ['$\\frac{2x}{2y}$', 'x/y', 'Clear the fraction first: x² = (y² + 1)(x + y), then differentiate.'], ['$\\frac{2x - y^2 - 1}{2xy + 3y^2}$', '(2*x - y**2 - 1)/(2*x*y + 3*y**2)', 'The +y term gives +y′ (the +1 below).']], [[1.3, 0.4], [2.1, -0.3], [0.9, 1.2]]);
  imp('3.5 #14', 'y\\cos x = x^2 + y^2', 'y*cos(x) - x**2 - y**2', [['$\\frac{2x + y\\sin x}{\\cos x - 2y}$', '(2*x + y*sin(x))/(cos(x) - 2*y)'], ['$\\frac{2x}{\\cos x - 2y}$', '2*x/(cos(x) - 2*y)', '(y cos x)′ = y′cos x − y sin x: keep −y sin x.'], ['$\\frac{2x - y\\sin x}{\\cos x - 2y}$', '(2*x - y*sin(x))/(cos(x) - 2*y)', 'Moving −y sin x across makes it +.']]);
  imp('3.5 #17', 'e^y\\sin x = x + xy', 'exp(y)*sin(x) - x - x*y', [['$\\frac{1 + y - e^y\\cos x}{e^y\\sin x - x}$', '(1 + y - exp(y)*cos(x))/(exp(y)*sin(x) - x)'], ['$\\frac{1 + y}{e^y\\sin x - x}$', '(1 + y)/(exp(y)*sin(x) - x)', '(eʸ sin x)′ also has eʸ cos x.'], ['$\\frac{1 - e^y\\cos x}{e^y\\sin x}$', '(1 - exp(y)*cos(x))/(exp(y)*sin(x))', 'xy needs the product rule: y + xy′.']]);
  imp('3.5 #20', 'y\\sin(x^2) = x\\sin(y^2)', 'y*sin(x**2) - x*sin(y**2)', [['$\\frac{\\sin(y^2) - 2xy\\cos(x^2)}{\\sin(x^2) - 2xy\\cos(y^2)}$', '(sin(y**2) - 2*x*y*cos(x**2))/(sin(x**2) - 2*x*y*cos(y**2))'], ['$\\frac{\\sin(y^2)}{\\sin(x^2)}$', 'sin(y**2)/sin(x**2)', 'Both sides are products; each gives two terms.'], ['$\\frac{\\sin(y^2) - 2xy\\cos(x^2)}{\\sin(x^2) - 2y\\cos(y^2)}$', '(sin(y**2) - 2*x*y*cos(x**2))/(sin(x**2) - 2*y*cos(y**2))', 'd/dx sin(y²) = cos(y²)·2y·y′, then times x.']]);
  add(at('3.5 #33'), 'Use implicit differentiation to find the tangent line to $x^2 - xy - y^2 = 1$ at $(2, 1)$.', [
    M('Differentiate:', [['$2x - y - xy\' - 2yy\' = 0$'], ['$2x - y\' - 2yy\' = 0$', 'xy needs the product rule: y + xy′.'], ['$2x - y - xy\' - 2y = 0$', 'Every y-term gets a y′: (y²)′ = 2yy′.']], { pace: 'compute', work: '$2x - (y + xy\') - 2yy\' = 0$' }),
    N('Plug in (2, 1): slope y′ = ?', '3/4', { t: 'impl', F: 'x**2 - x*y - y**2 - 1', x: 2, y: 1 }, { work: '$4 - 1 - 2y\' - 2y\' = 0 \\Rightarrow y\' = \\frac{3}{4}$' }),
    N('Tangent $y = \\frac{3}{4}x + b$: b = ?', '-1/2', { t: 'expr', e: '1 - 3/4*2' }, { work: '$y = \\frac{3}{4}x - \\frac{1}{2}$' })], 'y = (3/4)x − 1/2.');

  // =========================== 3.7 Logarithmic derivatives ===========================
  pq('3.7 #4', '$f(x) = \\sin(\\ln x)$', 'sin(log(x))', [['$\\frac{\\cos(\\ln x)}{x}$', 'cos(log(x))/x'], ['$\\cos(\\ln x)$', 'cos(log(x))', 'Chain factor 1/x.'], ['$\\cos\\left(\\frac{1}{x}\\right)$', 'cos(1/x)', 'Outer′ at the original inside: cos(ln x).']], 1, 1);
  pq('3.7 #6', '$f(x) = \\ln\\frac{1}{x}$', 'log(1/x)', [['$-\\frac{1}{x}$', '-1/x'], ['$x$', 'x', '(ln u)′ = u′/u, and ln(1/x) = −ln x.'], ['$\\frac{1}{x}$', '1/x', 'ln(1/x) = −ln x.']], 2, '-1/2');
  pq('3.7 #7', '$g(x) = \\frac{1}{\\ln x}$', '1/log(x)', [['$-\\frac{1}{x(\\ln x)^2}$', '-1/(x*log(x)**2)'], ['$\\frac{1}{x}$', '1/x', '(1/u)′ = −u′/u².'], ['$-\\frac{1}{(\\ln x)^2}$', '-1/log(x)**2', 'Times (ln x)′ = 1/x.']]);
  pq('3.7 #10', '$g(x) = \\ln(xe^{-2x})$', 'log(x*exp(-2*x))', [['$\\frac{1}{x} - 2$', '1/x - 2'], ['$\\frac{1}{xe^{-2x}}$', '1/(x*exp(-2*x))', '(ln u)′ = u′/u. Easier: ln x − 2x.'], ['$\\frac{1}{x} + 2$', '1/x + 2', 'ln(e^(−2x)) = −2x.']], 1, -1);
  pq('3.7 #12', '$F(t) = (\\ln t)^2\\sin t$', 'log(x)**2*sin(x)', [['$\\frac{2\\ln t\\sin t}{t} + (\\ln t)^2\\cos t$', '2*log(x)*sin(x)/x + log(x)**2*cos(x)'], ['$\\frac{2\\ln t}{t}\\cos t$', '2*log(x)/x*cos(x)', 'Product rule: (u′v + uv′), not u′v′.'], ['$2\\ln t\\sin t + (\\ln t)^2\\cos t$', '2*log(x)*sin(x) + log(x)**2*cos(x)', '((ln t)²)′ = 2 ln t · (1/t).']]);
  pq('3.7 #14', '$G(y) = \\ln\\frac{(2y+1)^5}{\\sqrt{y^2+1}}$', 'log((2*x + 1)**5/sqrt(x**2 + 1))', [['$\\frac{10}{2y+1} - \\frac{y}{y^2+1}$', '10/(2*x + 1) - x/(x**2 + 1)'], ['$\\frac{5}{2y+1} - \\frac{y}{y^2+1}$', '5/(2*x + 1) - x/(x**2 + 1)', '5 ln(2y + 1) → 5·2/(2y + 1).'], ['$\\frac{10}{2y+1} - \\frac{2y}{y^2+1}$', '10/(2*x + 1) - 2*x/(x**2 + 1)', '½ ln(y² + 1) → ½ · 2y/(y² + 1).']], 0, 10, { stem: 'Differentiate $G(y) = \\ln\\frac{(2y+1)^5}{\\sqrt{y^2+1}}$. (Expand with log laws first: $5\\ln(2y+1) - \\frac{1}{2}\\ln(y^2+1)$.)' });
  add(at('3.7 #52'), 'Find the tangent line to $f(x) = \\ln(x^2 - 3x + 1)$ at $(3, 0)$.', [
    D('$f\'(x)$ =', 'deriv', { f: 'log(x**2 - 3*x + 1)' }, [['$\\frac{2x - 3}{x^2 - 3x + 1}$', '(2*x - 3)/(x**2 - 3*x + 1)'], ['$\\frac{1}{x^2 - 3x + 1}$', '1/(x**2 - 3*x + 1)', '(ln u)′ = u′/u.'], ['$\\frac{1}{2x - 3}$', '1/(2*x - 3)', 'u′ goes on TOP.']], { work: '$f\'(x) = \\frac{2x-3}{x^2-3x+1}$' }),
    N('Slope at 3:', 3, { t: 'd', f: 'log(x**2 - 3*x + 1)', x: 3 }, { work: '$m = \\frac{3}{1} = 3$' }),
    N('Tangent $y = 3x + b$: b = ?', -9, { t: 'expr', e: '0 - 3*3' }, { work: '$y = 3x - 9$' })], 'y = 3x − 9.');

  // =========================== 3.8 Rates of change ===========================
  add(at('3.8 #8'), 'A ball is thrown up at 80 ft/s: $s(t) = 80t - 16t^2$. (a) Max height? (b) Velocity at 96 ft on the way up and down?', [
    D('$v(t)$ =', 'deriv', { f: '80*x - 16*x**2' }, [['$80 - 32t$', '80 - 32*x'], ['$80 - 16t$', '80 - 16*x', '(16t²)′ = 32t.']], { work: '$v(t) = 80 - 32t$' }),
    N('Max height when v = 0: t = ?', '5/2', { t: 'crit', f: '80*x - 16*x**2', x: 2.5 }, { work: '$80 - 32t = 0 \\Rightarrow t = 2.5$' }),
    N('(a) Max height (ft):', 100, { t: 'absmax', f: '80*x - 16*x**2', a: 0, b: 5 }, { work: '$s(2.5) = 200 - 100 = 100$ ft' }),
    N('(b) $80t - 16t^2 = 96$ ⇒ $t^2 - 5t + 6 = 0$. Earlier time t = ?', 2, { t: 'val', f: '80*x - 16*x**2 - 96', zero: true }, { work: '$t = 2$ or $t = 3$' }),
    N('Velocity on the way up (t = 2):', 16, { t: 'd', f: '80*x - 16*x**2', x: 2 }, { work: '$v(2) = 16$ ft/s' }),
    N('Velocity on the way down (t = 3):', -16, { t: 'd', f: '80*x - 16*x**2', x: 3 }, { work: '$v(3) = -16$ ft/s' })], '(a) 100 ft (b) 16 ft/s up, −16 ft/s down.');
  add(at('3.8 #10'), 'A particle has $s(t) = t^4 - 4t^3 - 20t^2 + 20t$, $t \\ge 0$. (a) When is v = 20 m/s? (b) When is the acceleration 0?', [
    D('$v(t)$ =', 'deriv', { f: 'x**4 - 4*x**3 - 20*x**2 + 20*x' }, [['$4t^3 - 12t^2 - 40t + 20$', '4*x**3 - 12*x**2 - 40*x + 20'], ['$4t^3 - 12t^2 - 40t$', '4*x**3 - 12*x**2 - 40*x', '(20t)′ = 20.']], { work: '$v = 4t^3 - 12t^2 - 40t + 20$' }),
    N('(a) $v = 20$ ⇒ $4t(t^2 - 3t - 10) = 0$. The positive time t = ?', 5, { t: 'val', f: '4*x**3 - 12*x**2 - 40*x', zero: true }, { work: '$4t(t - 5)(t + 2) = 0 \\Rightarrow t = 0$ or $t = 5$ s' }),
    X('(b) $a = 12t^2 - 24t - 40 = 0$. t ≈ ? (3 decimals)', '1 + sqrt(13/3)', '≈ 3.082', 0.005, { t: 'val', f: '12*x**2 - 24*x - 40', zero: true }, { work: '$t = 1 + \\sqrt{13/3} \\approx 3.082$ s' }),
    M('Meaning of that time:', [['the velocity is at its minimum there (it stops decreasing)'], ['the particle is at rest', 'At rest means v = 0, not a = 0.'], ['the particle turns around', 'That needs v to change sign.']])], '(a) t = 5 s (b) t ≈ 3.08 s, where v is smallest.');
  add(at('3.8 #13'), 'Area of a circle $A = \\pi r^2$. (a) Average rate of change from r = 2 to 3, 2.5, 2.1. (b) Instantaneous rate at r = 2.', [
    T('Average rates (type the number in front of π, e.g. 5 for 5π):', ['interval', 'ΔA/Δr'], [['[2, 3]', cell(5, { t: 'expr', e: '(pi*3**2 - pi*2**2)/(3 - 2)/pi' })], ['[2, 2.5]', cell(4.5, { t: 'expr', e: '(pi*2.5**2 - pi*2**2)/(2.5 - 2)/pi' })], ['[2, 2.1]', cell(4.1, { t: 'expr', e: '(pi*2.1**2 - pi*2**2)/(2.1 - 2)/pi' })]], { work: '$\\frac{\\Delta A}{\\Delta r} = 5\\pi,\\ 4.5\\pi,\\ 4.1\\pi$', answerText: '5π, 4.5π, 4.1π' }),
    X('(b) $A\'(2)$ = ? (pi is fine)', '4*pi', '4π', 0.01, { t: 'd', f: 'pi*x**2', x: 2 }, { work: '$A\'(r) = 2\\pi r,\\ A\'(2) = 4\\pi$' })], '5π, 4.5π, 4.1π; A′(2) = 4π.', { note: 'table cells take the coefficient of π' });
  add(at('3.8 #14'), 'A ripple travels outward at 60 cm/s. Find the rate the area grows at (a) 1 s (b) 3 s (c) 5 s.', [
    M('With $r = 60t$, $\\frac{dA}{dt}$ =', [['$2\\pi r\\cdot 60 = 7200\\pi t$'], ['$2\\pi r$', 'Chain rule: times dr/dt = 60.'], ['$\\pi(60)^2$', 'Differentiate A = π(60t)².']], { pace: 'compute', work: '$\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt} = 2\\pi(60t)(60) = 7200\\pi t$' }),
    X('(a) at t = 1 (pi is fine):', '7200*pi', '7200π cm²/s', 1, { t: 'd', f: 'pi*(60*x)**2', x: 1 }, { work: '$7200\\pi$' }),
    X('(c) at t = 5:', '36000*pi', '36000π cm²/s', 1, { t: 'd', f: 'pi*(60*x)**2', x: 5 }, { work: '$(b)\\ 21600\\pi,\\ (c)\\ 36000\\pi$: the rate keeps increasing' })], '7200π, 21600π, 36000π cm²/s.');
  add(at('3.8 #7'), 'A projectile: $h(t) = 2 + 24.5t - 4.9t^2$ (m). (a) v(2), v(4) (b) time of max (c) max height (d) when it lands (e) landing speed.', [
    N('(a) $v(2)$ = ?', 4.9, { t: 'd', f: '2 + 24.5*x - 4.9*x**2', x: 2 }, { work: '$v = 24.5 - 9.8t,\\ v(2) = 4.9$' }),
    N('$v(4)$ = ?', -14.7, { t: 'd', f: '2 + 24.5*x - 4.9*x**2', x: 4 }, { work: '$v(4) = -14.7$ m/s' }),
    N('(b) Max height at t = ?', 2.5, { t: 'crit', f: '2 + 24.5*x - 4.9*x**2', x: 2.5 }, { work: '$t = 2.5$ s' }),
    N('(c) Max height = ?', 32.625, { t: 'absmax', f: '2 + 24.5*x - 4.9*x**2', a: 0, b: 5 }, { work: '$h(2.5) = 32.625$ m' }),
    X('(d) Lands at t ≈ ? (3 decimals)', '(24.5 + sqrt(24.5**2 + 4*4.9*2))/9.8', '≈ 5.080 s', 0.005, { t: 'val', f: '2 + 24.5*x - 4.9*x**2', zero: true }, { work: '$t = \\frac{24.5 + \\sqrt{639.45}}{9.8} \\approx 5.080$' }),
    X('(e) Velocity at landing ≈ ? (1 decimal)', '-sqrt(24.5**2 + 4*4.9*2)', '≈ −25.3 m/s', 0.06, { t: 'expr', e: '24.5 - 9.8*(24.5 + sqrt(24.5**2 + 4*4.9*2))/9.8' }, { work: '$v \\approx -25.3$ m/s' })], 'v(2) = 4.9, v(4) = −14.7; t = 2.5 s; 32.625 m; t ≈ 5.080 s; v ≈ −25.3 m/s.', { extra: true });
  add(at('3.8 #9'), 'On Mars: $h(t) = 15t - 1.86t^2$. (a) v(2) (b) velocity at height 25 m going up and coming down.', [
    N('(a) $v(2)$ = ?', 7.56, { t: 'd', f: '15*x - 1.86*x**2', x: 2 }, { work: '$v = 15 - 3.72t,\\ v(2) = 7.56$ m/s' }),
    X('(b) Going up at 25 m: v ≈ ? (3 decimals)', 'sqrt(39)', '≈ 6.245 m/s', 0.005, { t: 'expr', e: '15 - 3.72*(15 - sqrt(225 - 4*1.86*25))/3.72' }, { work: '$1.86t^2 - 15t + 25 = 0,\\ t = \\frac{15 \\pm \\sqrt{39}}{3.72},\\ v = \\pm\\sqrt{39}$' }),
    X('Coming down at 25 m: v ≈ ?', '-sqrt(39)', '≈ −6.245 m/s', 0.005, { t: 'expr', e: '15 - 3.72*(15 + sqrt(225 - 4*1.86*25))/3.72' }, { work: 'down: $v \\approx -6.245$ m/s' })], '7.56; ±6.245 m/s.', { extra: true });
  add(at('3.8 #11'), 'A square wafer of side x mm has area $A(x) = x^2$. (a) Find $A\'(15)$ and explain it.', [
    N('$A\'(15)$ = ?', 30, { t: 'd', f: 'x**2', x: 15 }, { work: '$A\'(x) = 2x,\\ A\'(15) = 30$ mm²/mm' }),
    M('Meaning:', [['the area grows about 30 mm² per extra mm of side, at x = 15'], ['the area is 30 mm²', 'The area is 225 mm².'], ['the side grows 30 mm per second', 'No time is involved.']], { work: '$\\Delta A \\approx 2x\\,\\Delta x$ (half the perimeter)' })], 'A′(15) = 30 mm²/mm.', { extra: true });
  add(at('3.8 #15'), 'A balloon’s surface area is $S = 4\\pi r^2$. Rate of change of S with respect to r at r = 1, 2, 3 ft?', [
    X('At r = 1 (pi is fine):', '8*pi', '8π', 0.01, { t: 'd', f: '4*pi*x**2', x: 1 }, { work: '$S\'(r) = 8\\pi r$: $8\\pi$' }),
    X('At r = 3:', '24*pi', '24π', 0.01, { t: 'd', f: '4*pi*x**2', x: 3 }, { work: '$16\\pi$ at 2, $24\\pi$ at 3: growing faster as r grows' })], '8π, 16π, 24π ft²/ft.', { extra: true });
  add(at('3.8 #17'), 'Rod mass from the left end to x is $3x^2$ kg. Linear density at x = 1, 2, 3 m?', [
    D('Density $\\rho(x) = m\'(x)$ =', 'deriv', { f: '3*x**2' }, [['$6x$', '6*x'], ['$3x$', '3*x', '(3x²)′ = 6x.']], { work: '$\\rho = 6x$' }),
    T('Densities (kg/m):', ['x', '1', '2', '3'], [['ρ(x)', cell(6, { t: 'd', f: '3*x**2', x: 1 }), cell(12, { t: 'd', f: '3*x**2', x: 2 }), cell(18, { t: 'd', f: '3*x**2', x: 3 })]], { work: '$6,\\ 12,\\ 18$; highest at the right end, lowest at the left', answerText: '6, 12, 18' })], '6, 12, 18 kg/m.', { extra: true });
  add(at('3.8 #19'), 'Charge $Q(t) = t^3 - 2t^2 + 6t + 2$. Current at t = 0.5 and 1 s; when is the current lowest?', [
    D('Current $I = Q\'(t)$ =', 'deriv', { f: 'x**3 - 2*x**2 + 6*x + 2' }, [['$3t^2 - 4t + 6$', '3*x**2 - 4*x + 6'], ['$3t^2 - 4t$', '3*x**2 - 4*x', '(6t)′ = 6.']], { work: '$I = 3t^2 - 4t + 6$' }),
    N('I(0.5) = ?', 4.75, { t: 'd', f: 'x**3 - 2*x**2 + 6*x + 2', x: 0.5 }, { work: '$I(0.5) = 4.75$ A' }),
    N('I(1) = ?', 5, { t: 'd', f: 'x**3 - 2*x**2 + 6*x + 2', x: 1 }, { work: '$I(1) = 5$ A' }),
    N('Lowest current at t = ? ($I\' = 6t - 4 = 0$)', '2/3', { t: 'infl', f: 'x**3 - 2*x**2 + 6*x + 2', x: 2 / 3 }, { work: '$t = \\frac{2}{3}$ s' })], '4.75 A, 5 A; lowest at t = 2/3 s.', { extra: true });
  add(at('3.8 #23'), 'Boyle’s Law: $PV = C$. (a) $dV/dP$ (b) Is V decreasing faster at the start or the end of a steady compression?', [
    D('(a) $V = C/P$, so $\\frac{dV}{dP}$ =', 'deriv', { f: '2.5/x' }, [['$-\\frac{C}{P^2}$', '-2.5/x**2'], ['$\\frac{C}{P^2}$', '2.5/x**2', '(1/P)′ = −1/P².'], ['$-\\frac{C}{P}$', '-2.5/x', 'Square P.']], { work: '$\\frac{dV}{dP} = -\\frac{C}{P^2}$ (checked with C = 2.5)' }),
    M('(b) P rises over time, so |dV/dP| = C/P² is largest', [['at the beginning (low pressure)'], ['at the end', 'C/P² shrinks as P grows.']], { work: 'faster at the beginning' })], 'dV/dP = −C/P²; faster at the beginning.', { extra: true });
  add(at('3.8 #25'), 'Bacteria triple every hour, starting at 400. Find n(t) and estimate the growth rate at 2.5 h.', [
    M('$n(t)$ =', [['$400\\cdot 3^t$'], ['$400 + 3t$', 'Tripling is multiplying by 3 each hour.'], ['$3\\cdot 400^t$', 'The base is the growth factor 3.']]),
    D('$n\'(t)$ =', 'deriv', { f: '400*3**x' }, [['$400\\cdot 3^t\\ln 3$', '400*3**x*log(3)'], ['$400t\\cdot 3^{t-1}$', '400*x*3**(x - 1)', '(aᵗ)′ = aᵗ ln a, not a power rule.'], ['$400\\cdot 3^t$', '400*3**x', 'Only eᵗ is its own derivative.']], { work: '$n\'(t) = 400\\cdot 3^t\\ln 3$' }),
    X('$n\'(2.5)$ ≈ ? (nearest whole number)', '400*3**2.5*log(3)', '≈ 6850 bacteria/h', 1, { t: 'd', f: '400*3**x', x: 2.5 }, { work: '$n\'(2.5) \\approx 6850$ per hour' })], 'n = 400·3ᵗ; n′(2.5) ≈ 6850/h.', { extra: true });

  // =========================== 4.1 Related rates ===========================
  add(at('4.1 #4'), 'A rectangle’s length grows 8 cm/s and its width 3 cm/s. When l = 20 cm and w = 10 cm, how fast is the area growing?', [
    T('Knowns at this instant:', ['quantity', 'value'], [['$l$', cell(20, { t: 'expr', e: '20' })], ['$w$', cell(10, { t: 'expr', e: '10' })], ['$\\frac{dl}{dt}$', cell(8, { t: 'expr', e: '8' })], ['$\\frac{dw}{dt}$', cell(3, { t: 'expr', e: '3' })]], { work: '$l = 20,\\ w = 10,\\ \\frac{dl}{dt} = 8,\\ \\frac{dw}{dt} = 3$', answerText: 'l = 20, w = 10, 8, 3' }),
    M('Differentiate $A = lw$:', [['$\\frac{dA}{dt} = \\frac{dl}{dt}w + l\\frac{dw}{dt}$'], ['$\\frac{dA}{dt} = \\frac{dl}{dt}\\cdot\\frac{dw}{dt}$', 'Product rule, not product of rates.'], ['$\\frac{dA}{dt} = l + w$', 'Differentiate with respect to t.']]),
    N('$\\frac{dA}{dt}$ = ? (cm²/s)', 140, { t: 'expr', e: '8*10 + 20*3' }, { traps: [[24, 'Product rule: (dl/dt)w + l(dw/dt).']], work: '$\\frac{dA}{dt} = 8(10) + 20(3) = 140$ cm²/s' })], '140 cm²/s.');
  add(at('4.1 #6'), 'A sphere’s radius grows 4 mm/s. How fast is the volume growing when the diameter is 80 mm?', [
    N('Radius at this instant:', 40, { t: 'expr', e: '80/2' }, { traps: [[80, 'Diameter 80 means radius 40.']], work: '$r = 40$ mm' }),
    M('Differentiate $V = \\frac{4}{3}\\pi r^3$:', [['$\\frac{dV}{dt} = 4\\pi r^2\\frac{dr}{dt}$'], ['$\\frac{dV}{dt} = 4\\pi r^2$', 'Chain rule: times dr/dt.'], ['$\\frac{dV}{dt} = \\frac{4}{3}\\pi\\cdot 3r^2$', 'Still need dr/dt.']], { pace: 'compute' }),
    X('$\\frac{dV}{dt}$ = ? (pi is fine)', '25600*pi', '25600π mm³/s', 1, { t: 'expr', e: '4*pi*40**2*4' }, { work: '$4\\pi(40)^2(4) = 25600\\pi$ mm³/s' })], '25600π mm³/s.');
  add(at('4.1 #11'), 'Suppose $4x^2 + 9y^2 = 36$, x and y functions of t. (a) If $\\frac{dy}{dt} = \\frac{1}{3}$, find $\\frac{dx}{dt}$ at $x = 2,\\ y = \\frac{2}{3}\\sqrt{5}$. (b) If $\\frac{dx}{dt} = 3$, find $\\frac{dy}{dt}$ at $x = -2,\\ y = \\frac{2}{3}\\sqrt{5}$.', [
    M('Differentiate in t:', [['$8x\\frac{dx}{dt} + 18y\\frac{dy}{dt} = 0$'], ['$8x + 18y = 0$', 'Every variable term picks up its rate.'], ['$8x\\frac{dx}{dt} + 18y = 0$', '(9y²)′ = 18y·dy/dt.']], { pace: 'compute' }),
    M('(a) $\\frac{dx}{dt}$ =', [['$-\\frac{\\sqrt{5}}{4}$'], ['$\\frac{\\sqrt{5}}{4}$', '16·dx/dt + 4√5 = 0 ⇒ negative.'], ['$-\\frac{1}{4}$', '18·(2√5/3)·(1/3) = 4√5.']], { pace: 'compute', verify: { t: 'impt', F: '4*x**2 + 9*y**2 - 36', x: 2, y: '2/3*sqrt(5)', dy: '1/3' }, vans: '-sqrt(5)/4', work: '$16\\frac{dx}{dt} + 4\\sqrt{5} = 0 \\Rightarrow \\frac{dx}{dt} = -\\frac{\\sqrt{5}}{4}$' }),
    M('(b) $\\frac{dy}{dt}$ =', [['$\\frac{4}{\\sqrt{5}}$'], ['$-\\frac{4}{\\sqrt{5}}$', 'x = −2 makes 8x·dx/dt = −48, so dy/dt > 0.'], ['$\\frac{\\sqrt{5}}{4}$', '12√5·dy/dt = 48.']], { pace: 'compute', verify: { t: 'impt', F: '4*x**2 + 9*y**2 - 36', x: -2, y: '2/3*sqrt(5)', dx: '3' }, vans: '4/sqrt(5)', work: '$-48 + 12\\sqrt{5}\\frac{dy}{dt} = 0 \\Rightarrow \\frac{dy}{dt} = \\frac{4}{\\sqrt{5}}$' })], '(a) −√5/4 (b) 4/√5.');
  add(at('4.1 #12'), 'Suppose $xy = 20$. Find $\\frac{dx}{dt}$ when $x = 4$ and $\\frac{dy}{dt} = -2$.', [
    N('y at this instant:', 5, { t: 'expr', e: '20/4' }, { work: '$y = 5$' }),
    M('Differentiate:', [['$\\frac{dx}{dt}y + x\\frac{dy}{dt} = 0$'], ['$\\frac{dx}{dt}\\frac{dy}{dt} = 0$', 'Product rule.']]),
    N('$\\frac{dx}{dt}$ = ?', '8/5', { t: 'impt', F: 'x*y - 20', x: 4, y: 5, dy: '-2' }, { traps: [['-8/5', '5·dx/dt + 4(−2) = 0 ⇒ dx/dt = +8/5.']], work: '$5\\frac{dx}{dt} - 8 = 0 \\Rightarrow \\frac{dx}{dt} = \\frac{8}{5}$' })], '8/5.');
  add(at('4.1 #40'), 'A ladder’s top slides down at 0.15 m/s. When the bottom is 3 m from the wall it slides away at 0.2 m/s. How long is the ladder?', [
    T('Knowns (signs matter):', ['quantity', 'value'], [['$x$', cell(3, { t: 'expr', e: '3' })], ['$\\frac{dx}{dt}$', cell(0.2, { t: 'expr', e: '0.2' })], ['$\\frac{dy}{dt}$', cell(-0.15, { t: 'expr', e: '-0.15' }, 'sliding DOWN means y is decreasing')]], { work: '$x = 3,\\ \\frac{dx}{dt} = 0.2,\\ \\frac{dy}{dt} = -0.15$', answerText: 'x = 3, 0.2, −0.15' }),
    N('$x\\frac{dx}{dt} + y\\frac{dy}{dt} = 0$ gives y = ?', 4, { t: 'expr', e: '3*0.2/0.15' }, { work: '$3(0.2) + y(-0.15) = 0 \\Rightarrow y = 4$' }),
    N('Ladder length = ?', 5, { t: 'expr', e: 'sqrt(3**2 + 4**2)' }, { work: '$L = \\sqrt{3^2 + 4^2} = 5$ m' })], '5 m.');

  // =========================== 4.2 Max and min ===========================
  add(at('4.2 #6'), 'Use the graph of g (x from 0 to 7): OPEN point (0, 5); down to an OPEN point (2, 3) with a SOLID point at (2, 2); up to a peak (3, 4); down to a valley (4, 1); up to a peak (6, 3); down to a CLOSED endpoint (7, 2).', [
    M('Absolute maximum:', [['g(3) = 4'], ['5 at x = 0', 'An open point is not attained.'], ['g(6) = 3', 'g(3) = 4 is higher.']], { verify: READ }),
    M('Absolute minimum:', [['g(4) = 1'], ['g(2) = 2', 'g(4) = 1 is lower.'], ['none', 'g(4) = 1 is attained.']], { verify: READ }),
    M('Local maximum values:', [['g(3) = 4 and g(6) = 3'], ['only g(3) = 4', 'x = 6 is a peak too.'], ['g(0) = 5', 'x = 0 is an (open) endpoint.']], { verify: READ }),
    M('Local minimum values:', [['g(2) = 2 and g(4) = 1'], ['only g(4) = 1', 'The solid dot (2, 2) sits below its neighbours.'], ['g(7) = 2', 'Endpoints are not local extrema here.']], { verify: READ })],
    'Abs max g(3) = 4, abs min g(4) = 1; local max g(3) = 4, g(6) = 3; local min g(2) = 2, g(4) = 1.');
  add(at('4.2 #24'), 'Sketch $f(x) = 1 - \\sqrt{x}$ and find its absolute and local extreme values.', [
    M('The graph starts at', [['(0, 1) and decreases forever'], ['(0, 0) and increases', 'f(0) = 1 − 0 = 1, and −√x pulls it down.'], ['(1, 0) and decreases', 'The domain starts at x = 0.']], { verify: { t: 'val', f: '1 - sqrt(x)', x: 0 }, vans: '1' }),
    M('Extreme values:', [['absolute max f(0) = 1; no minimum; no local extrema'], ['local max f(0) = 1', 'Endpoints are not local extrema (Stewart’s definition).'], ['absolute min f(0) = 1', 'It decreases from there.']])], 'Absolute max f(0) = 1; no min.');
  add(at('4.2 #26'), 'Sketch $f(x) = 2x + 1$ for $0 \\le x < 1$, $4 - 2x$ for $1 \\le x \\le 3$, and find its extreme values.', [
    N('Left piece heads toward height ? as x → 1⁻ (not reached)', 3, { t: 'lim', f: '2*x + 1', x: 1, dir: '-' }, { work: 'left piece $\\to 3$ (open)' }),
    N('$f(1)$ = ? (right piece)', 2, { t: 'val', f: '4 - 2*x', x: 1 }, { work: '$f(1) = 2$' }),
    N('$f(3)$ = ?', -2, { t: 'val', f: '4 - 2*x', x: 3 }, { work: '$f(3) = -2$' }),
    M('Extreme values:', [['absolute min f(3) = −2; no absolute or local maximum'], ['absolute max 3', '3 is never reached (open end).'], ['local max f(1) = 2', 'Just left of 1 the values are near 3.']])], 'Absolute min f(3) = −2; no maximum.');
  function closedInt(id, fTex, fpy, a, b, crits, d, extra) {
    var pts = [a].concat(crits, [b]);
    return add(at(id), 'Find the absolute maximum and minimum values of $' + fTex + '$ on $[' + a + ', ' + b + ']$.', [
      D('Differentiate:', 'deriv', { f: fpy }, d, { work: '$f\'(x) = ' + d[0][0].replace(/\$/g, '') + '$' }),
      T('Closed-interval method: f at the endpoints and the critical numbers.', ['x'].concat(pts.map(String)), [['f(x)'].concat(pts.map(function (x) { return cell(evalExpr(fpy.replace(/x/g, '(' + x + ')')), { t: 'val', f: fpy, x: x }); }))], { work: 'Candidates ' + pts.map(function (x) { return '$f(' + x + ') = ' + (+evalExpr(fpy.replace(/x/g, '(' + x + ')')).toFixed(4)) + '$'; }).join(', '), answerText: 'table of values' }),
      N('Absolute MAX value:', Math.max.apply(null, pts.map(function (x) { return evalExpr(fpy.replace(/x/g, '(' + x + ')')); })), { t: 'absmax', f: fpy, a: a, b: b }, { work: 'Abs. max = largest value' }),
      N('Absolute MIN value:', Math.min.apply(null, pts.map(function (x) { return evalExpr(fpy.replace(/x/g, '(' + x + ')')); })), { t: 'absmin', f: fpy, a: a, b: b }, { work: 'Abs. min = smallest value' })], 'Largest and smallest table values.', extra);
  }
  closedInt('4.2 #47', 'f(x) = 2x^3 - 3x^2 - 12x + 1', '2*x**3 - 3*x**2 - 12*x + 1', -2, 3, [-1, 2], [['$6x^2 - 6x - 12 = 6(x - 2)(x + 1)$', '6*x**2 - 6*x - 12'], ['$6x^2 - 6x$', '6*x**2 - 6*x', '(12x)′ = 12.'], ['$6x^2 - 3x - 12$', '6*x**2 - 3*x - 12', '(3x²)′ = 6x.']]);
  closedInt('4.2 #48', 'f(x) = x^3 - 6x^2 + 5', 'x**3 - 6*x**2 + 5', -3, 5, [0, 4], [['$3x^2 - 12x = 3x(x - 4)$', '3*x**2 - 12*x'], ['$3x^2 - 6x$', '3*x**2 - 6*x', '(6x²)′ = 12x.'], ['$3x^2 - 12x + 5$', '3*x**2 - 12*x + 5', 'The constant drops.']]);
  closedInt('4.2 #51', 'f(x) = x + \\frac{1}{x}', 'x + 1/x', 0.2, 4, [1], [['$1 - \\frac{1}{x^2}$', '1 - 1/x**2'], ['$1 + \\frac{1}{x^2}$', '1 + 1/x**2', '(1/x)′ = −1/x².'], ['$1 - \\frac{1}{x}$', '1 - 1/x', 'Square the x.']]);

  // =========================== 4.3 Shapes of curves ===========================
  add(at('4.3 #9'), 'Use the graph of f (0 ≤ x ≤ 7): up (concave down) from (0, 0) to (1, 3); down to (2, 2) (concave down); down to (3, 1) (concave up); up to (4, 3) (concave up); then concave down to (4.5, 4), level to (5.5, 4); then up, concave up, to (7, 6).', [
    M('(a) f is increasing on', [['[0, 1] and [3, 7]'], ['[0, 1] only', 'It rises again after x = 3.'], ['[1, 3]', 'That is where it falls.']], { verify: READ }),
    M('(b) f is decreasing on', [['[1, 3]'], ['[2, 4]', 'It turns upward at x = 3.']], { verify: READ }),
    M('(c) concave up on', [['(2, 4) and (5, 7)'], ['(3, 4)', 'The cup starts at x = 2.'], ['(0, 2)', 'That is concave down.']], { verify: READ }),
    M('(e) inflection points', [['(2, 2), (4, 3), (5, 4)'], ['(1, 3), (3, 1)', 'Those are a local max and min.'], ['(4.5, 4)', 'Concavity changes at x = 2, 4 and 5.']], { verify: READ })],
    '(a) [0,1], [3,7] (b) [1,3] (c) (2,4), (5,7) (d) (0,2), (4,5) (e) (2,2), (4,3), (5,4).');
  function curveFull(id, fTex, fpy, d1, c1, c2, sgn, ipX, o) {
    var f = function (x) { return evalExpr(fpy.replace(/x/g, '(' + x + ')')); }, ex = (o && o.exact) || {};
    var lo = Math.min(c1, c2), hi = Math.max(c1, c2), tp = [lo - 1, (lo + hi) / 2, hi + 1];
    var steps = [
      D('Differentiate:', 'deriv', { f: fpy }, d1, { work: '$f\'(x) = ' + d1[0][0].replace(/\$/g, '') + '$' }),
      T('Sign chart for $f\'$:', ['Interval', 'Test x', 'Sign of $f\'$', 'f is'], [
        [H.iv(-Infinity, frac(lo)), H.testCell(-Infinity, frac(lo)), sign(sgn[0], { t: 'dsign', f: fpy, x: tp[0] }), pick(H.INC, sgn[0] === '+' ? 0 : 1, 'f′ > 0 ↗, f′ < 0 ↘')],
        [H.iv(frac(lo), frac(hi)), H.testCell(frac(lo), frac(hi)), sign(sgn[1], { t: 'dsign', f: fpy, x: tp[1] }), pick(H.INC, sgn[1] === '+' ? 0 : 1, 'f′ > 0 ↗, f′ < 0 ↘')],
        [H.iv(frac(hi), Infinity), H.testCell(frac(hi), Infinity), sign(sgn[2], { t: 'dsign', f: fpy, x: tp[2] }), pick(H.INC, sgn[2] === '+' ? 0 : 1, 'f′ > 0 ↗, f′ < 0 ↘')]], { work: 'Increasing where $f\' > 0$, decreasing where $f\' < 0$', answerText: 'signs ' + sgn.join(' ') }),
      N('Local MAX value:', ex.max || f(sgn[0] === '+' ? lo : hi), { t: 'val', f: fpy, x: ex.xmax || (sgn[0] === '+' ? lo : hi) }, { work: 'Local max $f(' + (ex.xmax || (sgn[0] === '+' ? lo : hi)) + ')$' }),
      N('Local MIN value:', ex.min || f(sgn[0] === '+' ? hi : lo), { t: 'val', f: fpy, x: ex.xmin || (sgn[0] === '+' ? hi : lo) }, { work: 'Local min $f(' + (ex.xmin || (sgn[0] === '+' ? hi : lo)) + ')$' }),
      N('Inflection x (f″ = 0):', ex.ipx || ipX, { t: 'infl', f: fpy, x: ex.ipx || ipX }, { work: 'Inflection at $x = ' + ipX + '$' }),
      N('Inflection point y-value:', ex.ipy || f(ipX), { t: 'val', f: fpy, x: ex.ipx || ipX }, { work: 'IP $(' + (ex.ipx || ipX) + ', ' + (ex.ipy || +f(ipX).toFixed(4)) + ')$' })];
    return add(at(id), '$' + fTex + '$: (a) increasing/decreasing (b) local max/min values (c) concavity and inflection points.', steps, 'See the sign chart; IP at x = ' + ipX + '.', o);
  }
  curveFull('4.3 #20', 'f(x) = 2x^3 - 9x^2 + 12x - 3', '2*x**3 - 9*x**2 + 12*x - 3', [['$6x^2 - 18x + 12 = 6(x - 1)(x - 2)$', '6*x**2 - 18*x + 12'], ['$6x^2 - 9x + 12$', '6*x**2 - 9*x + 12', '(9x²)′ = 18x.'], ['$6x^2 - 18x$', '6*x**2 - 18*x', '(12x)′ = 12.']], 1, 2, ['+', '−', '+'], 1.5);
  curveFull('4.3 #22', 'f(x) = x^3 + 2x^2 - 4x + 1', 'x**3 + 2*x**2 - 4*x + 1', [['$3x^2 + 4x - 4 = (3x - 2)(x + 2)$', '3*x**2 + 4*x - 4'], ['$3x^2 + 2x - 4$', '3*x**2 + 2*x - 4', '(2x²)′ = 4x.'], ['$3x^2 + 4x$', '3*x**2 + 4*x', '(4x)′ = 4.']], -2, 2 / 3, ['+', '−', '+'], -2 / 3, { exact: { max: 9, xmax: -2, min: '-13/27', xmin: '2/3', ipx: '-2/3', ipy: '115/27' } });
  add(at('4.3 #24'), '$f(x) = \\sin x + \\cos x$, $0 \\le x \\le 2\\pi$: increasing/decreasing, local extrema, concavity and inflection points.', [
    D('$f\'(x)$ =', 'deriv', { f: 'sin(x) + cos(x)' }, [['$\\cos x - \\sin x$', 'cos(x) - sin(x)'], ['$\\cos x + \\sin x$', 'cos(x) + sin(x)', '(cos x)′ = −sin x.']], { work: '$f\'(x) = \\cos x - \\sin x$' }),
    M('$f\' = 0$ on $[0, 2\\pi]$ at', [['$\\frac{\\pi}{4},\\ \\frac{5\\pi}{4}$'], ['$\\frac{\\pi}{4},\\ \\frac{3\\pi}{4}$', 'cos = sin also in quadrant III: 5π/4.'], ['$\\frac{3\\pi}{4},\\ \\frac{7\\pi}{4}$', 'Those are where cos = −sin.']], { pace: 'compute', work: 'Critical numbers $\\frac{\\pi}{4},\\ \\frac{5\\pi}{4}$' }),
    P('Mark where f rises and falls on $[0, 2\\pi]$ (cuts at π/4 ≈ 0.79 and 5π/4 ≈ 3.93).', { mode: 'regions', grid: { x0: 0, x1: 7, y0: -2, y1: 2, dx: 1, dy: 1 }, curve: H.sampleCurve(function (x) { return Math.sin(x) + Math.cos(x); }, 0, 2 * Math.PI, 80), cuts: [Math.PI / 4, 5 * Math.PI / 4], opts: ['↗ increasing', '↘ decreasing'], ans: [0, 1, 0], why: 'check the sign of f′ there.',
      verify: [{ t: 'dsign', f: 'sin(x) + cos(x)', x: 0.3 }, { t: 'dsign', f: 'sin(x) + cos(x)', x: 2 }, { t: 'dsign', f: 'sin(x) + cos(x)', x: 5 }] }, { work: 'Increasing on $(0, \\frac{\\pi}{4}),\\ (\\frac{5\\pi}{4}, 2\\pi)$; decreasing on $(\\frac{\\pi}{4}, \\frac{5\\pi}{4})$', answerText: '↗ ↘ ↗' }),
    X('Local max value $f(\\frac{\\pi}{4})$ ≈ ? (it is √2)', 'sqrt(2)', '√2 ≈ 1.414', 0.005, { t: 'absmax', f: 'sin(x) + cos(x)', a: 0, b: '2*pi' }, { work: 'Local max $f(\\frac{\\pi}{4}) = \\sqrt{2}$, local min $f(\\frac{5\\pi}{4}) = -\\sqrt{2}$' }),
    M('Inflection points:', [['$(\\frac{3\\pi}{4}, 0)$ and $(\\frac{7\\pi}{4}, 0)$'], ['$(\\frac{\\pi}{4}, \\sqrt{2})$', 'That is the max; f″ = −sin x − cos x = 0 at 3π/4, 7π/4.'], ['$(\\pi, -1)$', 'f″(π) = 1 ≠ 0.']], { pace: 'compute', verify: { t: 'infl', f: 'sin(x) + cos(x)', x: '3*pi/4' }, vans: '3*pi/4', work: 'CU on $(\\frac{3\\pi}{4}, \\frac{7\\pi}{4})$, CD elsewhere; IPs $(\\frac{3\\pi}{4}, 0),\\ (\\frac{7\\pi}{4}, 0)$' })],
    'Inc (0, π/4) ∪ (5π/4, 2π); max √2, min −√2; IPs (3π/4, 0), (7π/4, 0).');
  curveFull('4.3 #50', 'f(x) = x^3 - 12x + 2', 'x**3 - 12*x + 2', [['$3x^2 - 12$', '3*x**2 - 12'], ['$3x^2 - 12x$', '3*x**2 - 12*x', '(12x)′ = 12.'], ['$x^2 - 12$', 'x**2 - 12', '(x³)′ = 3x².']], -2, 2, ['+', '−', '+'], 0);

  // =========================== 4.5 L'Hôpital ===========================
  function lh(id, limTex, fpy, x0, dir, form, rule, ans, o) {
    var lim = { t: 'lim', f: fpy, x: x0 }; if (dir) lim.dir = dir;
    var steps = [M('Plug in. Form:', form), M('After L’Hôpital (top′ over bottom′):', rule, { pace: 'compute', work: rule[0][0] })];
    if (typeof ans === 'string' && /oo/.test(ans)) steps.push(M('Limit:', [[ans === 'oo' ? '+∞' : '−∞'], [ans === 'oo' ? '−∞' : '+∞', 'Check the sign.'], ['0', 'It blows up.']], { verify: lim, vans: ans, work: '$= ' + (ans === 'oo' ? '+' : '-') + '\\infty$' }));
    else steps.push(N('Limit = ?', ans, lim, { work: '$= ' + (String(ans).indexOf('/') > 0 ? '\\frac{' + String(ans).replace('-', '').split('/')[0] + '}{' + String(ans).split('/')[1] + '}' : ans) + '$'.replace('\\frac', String(ans)[0] === '-' ? '-\\frac' : '\\frac') }));
    return add(at(id), 'Find $' + limTex + '$.', steps, 'Limit: ' + (ans === 'oo' ? '∞' : ans === '-oo' ? '−∞' : ans) + '.', o);
  }
  var Z = [['0/0'], ['1/0', 'Check the top too.'], ['∞/∞', 'Plug in carefully.']], I = [['∞/∞'], ['0/0', 'As x → ∞ both grow.'], ['∞ − ∞', 'It is a quotient.']];
  lh('4.5 #12', '\\lim_{x \\to 1}\\frac{x^3 - 2x^2 + 1}{x^3 - 1}', '(x**3 - 2*x**2 + 1)/(x**3 - 1)', 1, null, Z, [['$\\frac{3x^2 - 4x}{3x^2}$'], ['$\\frac{(3x^2-4x)(x^3-1) - (x^3-2x^2+1)3x^2}{(x^3-1)^2}$', 'That is the quotient rule. L’Hôpital: top′ / bottom′.'], ['$\\frac{3x^2 - 4x + 1}{3x^2}$', 'The constant 1 differentiates to 0.']], '-1/3');
  lh('4.5 #14', '\\lim_{x \\to (\\pi/2)^+}\\frac{\\cos x}{1 - \\sin x}', 'cos(x)/(1 - sin(x))', 'pi/2', '+', Z, [['$\\frac{-\\sin x}{-\\cos x} = \\tan x$'], ['$\\frac{\\sin x}{\\cos x}$ but with the sign flipped to −tan x', 'Two negatives: (−sin x)/(−cos x) = tan x.'], ['$\\frac{-\\sin x}{1 - \\cos x}$', 'Differentiate the bottom: (1 − sin x)′ = −cos x.']], '-oo');
  lh('4.5 #15', '\\lim_{x \\to 0}\\frac{\\tan 3x}{\\sin 2x}', 'tan(3*x)/sin(2*x)', 0, null, Z, [['$\\frac{3\\sec^2 3x}{2\\cos 2x}$'], ['$\\frac{\\sec^2 3x}{\\cos 2x}$', 'Chain factors 3 and 2.'], ['$\\frac{3\\sec 3x\\tan 3x}{2\\cos 2x}$', '(tan u)′ = sec² u · u′.']], '3/2');
  lh('4.5 #16', '\\lim_{t \\to 0}\\frac{e^{2t} - 1}{\\sin t}', '(exp(2*x) - 1)/sin(x)', 0, null, Z, [['$\\frac{2e^{2t}}{\\cos t}$'], ['$\\frac{e^{2t}}{\\cos t}$', 'Chain factor 2.'], ['$\\frac{2e^{2t}}{-\\cos t}$', '(sin t)′ = cos t.']], 2);
  lh('4.5 #18', '\\lim_{\\theta \\to \\pi/2}\\frac{1 - \\sin\\theta}{1 + \\cos 2\\theta}', '(1 - sin(x))/(1 + cos(2*x))', 'pi/2', null, Z, [['$\\frac{-\\cos\\theta}{-2\\sin 2\\theta}$, still 0/0, so again: $\\frac{\\sin\\theta}{-4\\cos 2\\theta} \\to \\frac{1}{4}$'], ['$\\frac{-\\cos\\theta}{-\\sin 2\\theta}$', '(cos 2θ)′ = −2 sin 2θ.'], ['$\\frac{\\cos\\theta}{2\\sin 2\\theta}$ = 0', 'Still 0/0 at π/2: apply L’Hôpital again.']], '1/4');
  lh('4.5 #20', '\\lim_{x \\to \\infty}\\frac{\\ln x}{\\sqrt{x}}', 'log(x)/sqrt(x)', 'oo', null, I, [['$\\frac{1/x}{1/(2\\sqrt{x})} = \\frac{2}{\\sqrt{x}}$'], ['$\\frac{1/x}{\\sqrt{x}}$', 'Differentiate the bottom too.'], ['$\\frac{x}{2\\sqrt{x}}$', '(ln x)′ = 1/x.']], 0);
  lh('4.5 #21', '\\lim_{x \\to \\infty}\\frac{x + x^2}{1 - 2x^2}', '(x + x**2)/(1 - 2*x**2)', 'oo', null, I, [['$\\frac{1 + 2x}{-4x}$, then again: $\\frac{2}{-4}$'], ['$\\frac{2x}{-4x}$ after one step only', 'Keep the 1: (x + x²)′ = 1 + 2x (it still tends to −1/2).'], ['$\\frac{1 + 2x}{4x}$', '(1 − 2x²)′ = −4x.']], '-1/2');
  lh('4.5 #23', '\\lim_{x \\to \\infty}\\frac{\\ln\\sqrt{x}}{x^2}', 'log(sqrt(x))/x**2', 'oo', null, I, [['$\\frac{1/(2x)}{2x} = \\frac{1}{4x^2}$'], ['$\\frac{1/\\sqrt{x}}{2x}$', 'ln√x = ½ ln x, whose derivative is 1/(2x).'], ['$\\frac{1/(2x)}{x}$', '(x²)′ = 2x.']], 0);
  lh('4.5 #31', '\\lim_{x \\to \\infty}\\frac{(\\ln x)^2}{x}', 'log(x)**2/x', 'oo', null, I, [['$\\frac{2\\ln x/x}{1}$, then again: $\\frac{2/x}{1} \\to 0$'], ['$\\frac{2\\ln x}{1}$', 'Chain rule: ((ln x)²)′ = 2 ln x · (1/x).'], ['$\\frac{2/x}{1}$ in one step', 'One application gives 2 ln x / x.']], 0);
  lh('4.5 #46', '\\lim_{x \\to \\infty}x^3e^{-x^2}', 'x**3*exp(-x**2)', 'oo', null, [['∞ · 0, so rewrite as $\\frac{x^3}{e^{x^2}}$'], ['0/0', 'x³ → ∞.'], ['∞', 'e^(−x²) → 0 very fast.']], [['$\\frac{3x^2}{2xe^{x^2}} = \\frac{3x}{2e^{x^2}}$, then $\\frac{3}{4xe^{x^2}}$'], ['$\\frac{3x^2}{e^{x^2}}$', '(e^(x²))′ = 2x e^(x²).'], ['$3x^2e^{-x^2}$', 'Rewrite as a quotient first.']], 0);

  // =========================== 4.6 Optimization ===========================
  add(at('4.6 #5'), 'Find the dimensions of a rectangle with perimeter 100 m whose area is as large as possible.', [
    M('Area as a function of the width x:', [['$A(x) = x(50 - x)$'], ['$A(x) = x(100 - x)$', '2x + 2y = 100 ⇒ y = 50 − x.'], ['$A(x) = 2x + 2(50 - x)$', 'That is the perimeter.']], { pace: 'compute', work: '$2x + 2y = 100 \\Rightarrow A = x(50 - x)$' }),
    N('$A\'(x) = 50 - 2x = 0$ ⇒ x = ?', 25, { t: 'argmax', f: 'x*(50 - x)', a: 0, b: 50 }, { work: '$x = 25$' }),
    N('Then y = ?', 25, { t: 'expr', e: '50 - 25' }, { work: '$y = 25$: a $25 \\times 25$ square (A″ = −2 < 0, so a max)' })], '25 m × 25 m.');
  add(at('4.6 #6'), 'Find the dimensions of a rectangle with area 1000 m² whose perimeter is as small as possible.', [
    M('Perimeter as a function of x:', [['$P(x) = 2x + \\frac{2000}{x}$'], ['$P(x) = 2x + \\frac{1000}{x}$', 'y = 1000/x, and P = 2x + 2y.'], ['$P(x) = x + \\frac{1000}{x}$', 'Two of each side.']], { pace: 'compute' }),
    X('$P\' = 2 - \\frac{2000}{x^2} = 0$ ⇒ x ≈ ? (2 decimals; it is √1000)', 'sqrt(1000)', '√1000 = 10√10 ≈ 31.62', 0.01, { t: 'argmin', f: '2*x + 2000/x', a: 1, b: 100 }, { work: '$x = \\sqrt{1000} = 10\\sqrt{10} \\approx 31.62$, $y = \\frac{1000}{x} = 10\\sqrt{10}$: a square' })], '10√10 m × 10√10 m.');
  add(at('4.6 #14'), 'An open-top box with a square base is made from 108 m² of cardboard. (a) V as a function of the base side x (b) dimensions for max volume.', [
    M('Surface: $x^2 + 4xh = 108$, so $h$ =', [['$\\frac{108 - x^2}{4x}$'], ['$\\frac{108 - x^2}{2x}$', 'Four sides of area xh.'], ['$\\frac{108}{4x}$', 'Subtract the base x² first.']], { pace: 'compute' }),
    M('(a) $V(x) = x^2h$ =', [['$\\frac{108x - x^3}{4}$'], ['$108x - x^3$', 'Divide by 4.'], ['$\\frac{108 - x^2}{4}$', 'Multiply by x² not x.']], { pace: 'compute', work: '$V(x) = \\frac{108x - x^3}{4}$' }),
    N('$V\'(x) = \\frac{108 - 3x^2}{4} = 0$ ⇒ x = ?', 6, { t: 'argmax', f: '(108*x - x**3)/4', a: 0, b: 10 }, { work: '$x = 6$ m' }),
    N('Height h = ?', 3, { t: 'expr', e: '(108 - 36)/(4*6)' }, { work: '$h = \\frac{108 - 36}{24} = 3$ m (V″ < 0: max)' })], '6 m × 6 m × 3 m.');
  add(at('4.6 #15'), 'Fence a 1.5-million-ft² rectangle and split it in half with a fence parallel to one side. Minimize the fencing.', [
    M('With x the side fenced twice and y the side fenced 3 times (outer two + divider):', [['$L = 2x + 3y,\\ xy = 1{,}500{,}000$'], ['$L = 2x + 2y$', 'The divider adds a third y.'], ['$L = 3x + 3y$', 'Only one extra fence.']], { pace: 'compute' }),
    N('$L(x) = 2x + \\frac{4{,}500{,}000}{x}$; $L\' = 0$ ⇒ x = ?', 1500, { t: 'argmin', f: '2*x + 4500000/x', a: 100, b: 5000 }, { work: '$2 = \\frac{4.5\\times10^6}{x^2} \\Rightarrow x = 1500$ ft' }),
    N('y = ?', 1000, { t: 'expr', e: '1500000/1500' }, { work: '$y = 1000$ ft: the divider (length 1000) is parallel to the SHORT side' })], '1500 ft by 1000 ft; middle fence 1000 ft, parallel to the short side.');
  add(at('4.6 #17'), 'An open box with a square base has volume 32,000 cm³. Minimize the material.', [
    M('Surface area in terms of the base side x:', [['$S = x^2 + \\frac{128{,}000}{x}$'], ['$S = 2x^2 + \\frac{128{,}000}{x}$', 'Open top: one x².'], ['$S = x^2 + \\frac{32{,}000}{x}$', '4xh with h = 32000/x² gives 128000/x.']], { pace: 'compute' }),
    N('$S\' = 2x - \\frac{128{,}000}{x^2} = 0$ ⇒ x = ?', 40, { t: 'argmin', f: 'x**2 + 128000/x', a: 1, b: 200 }, { work: '$x^3 = 64{,}000 \\Rightarrow x = 40$' }),
    N('h = ?', 20, { t: 'expr', e: '32000/40**2' }, { work: '$h = \\frac{32000}{1600} = 20$: box $40 \\times 40 \\times 20$ cm' })], '40 × 40 × 20 cm.');

  // =========================== 4.8 Antiderivatives ===========================
  function anti(id, fTex, fpy, opts, o) {
    return add(at(id), 'Find the most general antiderivative of $' + fTex + '$ (check by differentiating).', [
      D('Antiderivative (+ C):', 'anti', { f: fpy }, opts, { work: '$F = ' + opts[0][0].replace(/\$/g, '') + '$; check: $F\' = f$' })], opts[0][0].replace(/\$/g, ''), o);
  }
  anti('4.8 #2', 'f(x) = x^2 - 3x + 2', 'x**2 - 3*x + 2', [['$\\frac{x^3}{3} - \\frac{3x^2}{2} + 2x + C$', 'x**3/3 - 3*x**2/2 + 2*x'], ['$2x - 3 + C$', '2*x - 3', 'That differentiates.'], ['$\\frac{x^3}{3} - 3x^2 + 2x + C$', 'x**3/3 - 3*x**2 + 2*x', 'Divide by the new power: 3x → 3x²/2.']]);
  anti('4.8 #5', 'f(x) = x(12x + 8)', 'x*(12*x + 8)', [['$4x^3 + 4x^2 + C$', '4*x**3 + 4*x**2'], ['$\\frac{x^2}{2}(6x^2 + 8x) + C$', 'x**2/2*(6*x**2 + 8*x)', 'No product rule for integrals: expand first, 12x² + 8x.'], ['$12x^3 + 8x^2 + C$', '12*x**3 + 8*x**2', 'Divide by the new powers.']]);
  anti('4.8 #6', 'f(x) = (x - 5)^2', '(x - 5)**2', [['$\\frac{(x - 5)^3}{3} + C$', '(x - 5)**3/3'], ['$2(x - 5) + C$', '2*(x - 5)', 'That differentiates.'], ['$\\frac{x^3}{3} + 25x + C$', 'x**3/3 + 25*x', 'Expand first: (x − 5)² = x² − 10x + 25; the −10x term is missing.']]);
  anti('4.8 #11', 'f(x) = 3\\sqrt{x} - 2\\sqrt[3]{x}', '3*sqrt(x) - 2*x**(1/3)', [['$2x^{3/2} - \\frac{3}{2}x^{4/3} + C$', '2*x**(3/2) - 3/2*x**(4/3)'], ['$\\frac{3}{2}x^{-1/2} - \\frac{2}{3}x^{-2/3} + C$', '3/2*x**(-1/2) - 2/3*x**(-2/3)', 'That differentiates.'], ['$3x^{3/2} - 2x^{4/3} + C$', '3*x**(3/2) - 2*x**(4/3)', 'Divide by 3/2 and by 4/3.']]);
  anti('4.8 #13', 'f(x) = \\frac{1}{5} - \\frac{2}{x}', '1/5 - 2/x', [['$\\frac{x}{5} - 2\\ln|x| + C$', 'x/5 - 2*log(abs(x))'], ['$\\frac{x}{5} + \\frac{2}{x^2} + C$', 'x/5 + 2/x**2', '∫ 1/x dx = ln|x|, not a power rule.'], ['$\\frac{x}{5} - 2x\\ln x + C$', 'x/5 - 2*x*log(x)', '∫ 2/x dx = 2 ln|x|.']], { note: 'separate constants on x < 0 and x > 0' });
  anti('4.8 #14', 'f(t) = \\frac{3t^4 - t^3 + 6t^2}{t^4}', '(3*x**4 - x**3 + 6*x**2)/x**4', [['$3t - \\ln|t| - \\frac{6}{t} + C$', '3*x - log(abs(x)) - 6/x'], ['$3t - \\ln|t| + \\frac{6}{t} + C$', '3*x - log(abs(x)) + 6/x', '∫ 6t^(−2) dt = −6t^(−1).'], ['$3t - \\frac{t^2}{2} + 2t^3 + C$', '3*x - x**2/2 + 2*x**3', 'Divide by t⁴ first: 3 − 1/t + 6/t².']]);
  anti('4.8 #16', 'f(\\theta) = \\sec\\theta\\tan\\theta - 2e^\\theta', 'tan(x)/cos(x) - 2*exp(x)', [['$\\sec\\theta - 2e^\\theta + C$', '1/cos(x) - 2*exp(x)'], ['$\\tan\\theta - 2e^\\theta + C$', 'tan(x) - 2*exp(x)', '(tan θ)′ = sec² θ; (sec θ)′ = sec θ tan θ.'], ['$\\sec^2\\theta - 2e^\\theta + C$', '1/cos(x)**2 - 2*exp(x)', 'Which function has derivative sec θ tan θ?']]);
  function ivp(id, fTex, fpy, Ftex, F0py, x0, y0, C, o) {
    return add(at(id), 'Find $f$: $' + fTex + '$, $f(' + x0 + ') = ' + y0 + '$.', [
      D('General antiderivative (+ C):', 'anti', { f: fpy }, Ftex, { work: '$f(x) = ' + Ftex[0][0].replace(/\$/g, '') + ' + C$' }),
      N('Use $f(' + x0 + ') = ' + y0 + '$: C = ?', C, { t: 'ivpC', f: fpy, x0: x0, y0: y0, F0: F0py }, { traps: [[y0, 'Plug x = ' + x0 + ' into the antiderivative first.']], work: '$C = ' + C + '$' })], 'C = ' + C + '.', o);
  }
  ivp('4.8 #31', "f'(x) = 1 + 3\\sqrt{x}", '1 + 3*sqrt(x)', [['$x + 2x^{3/2}$', 'x + 2*x**(3/2)'], ['$x + \\frac{3}{2}x^{-1/2}$', 'x + 3/2*x**(-1/2)', 'That differentiates √x.'], ['$x + 3x^{3/2}$', 'x + 3*x**(3/2)', 'Divide 3 by 3/2: 2.']], 'x + 2*x**(3/2)', 4, 25, 5);
  ivp('4.8 #34', "f'(t) = t + \\frac{1}{t^3}", 'x + x**(-3)', [['$\\frac{t^2}{2} - \\frac{1}{2t^2}$', 'x**2/2 - 1/(2*x**2)'], ['$\\frac{t^2}{2} + \\frac{1}{2t^2}$', 'x**2/2 + 1/(2*x**2)', '∫ t^(−3) dt = t^(−2)/(−2).'], ['$\\frac{t^2}{2} - \\frac{3}{t^4}$', 'x**2/2 - 3/x**4', 'That differentiates.']], 'x**2/2 - 1/(2*x**2)', 1, 6, 6);
  ivp('4.8 #40', "f'(x) = \\cos x", 'cos(x)', [['$\\sin x$', 'sin(x)'], ['$-\\sin x$', '-sin(x)', '(sin x)′ = cos x.'], ['$-\\cos x$', '-cos(x)', 'That is ∫ sin x.']], 'sin(x)', 'pi/2', 0, -1, { stem: 'Find $f$: $f\'(x) = \\cos x$, $f(\\pi/2) = 0$.' });
  ivp('4.8 #41', "f'(x) = 2x - \\frac{1}{x}", '2*x - 1/x', [['$x^2 - \\ln|x|$', 'x**2 - log(abs(x))'], ['$x^2 + \\frac{1}{x^2}$', 'x**2 + 1/x**2', '∫ 1/x dx = ln|x|.'], ['$x^2 + \\ln|x|$', 'x**2 + log(abs(x))', 'Sign: ∫ −1/x dx = −ln|x|. (And keep the absolute value, since we need x = −1.)']], 'x**2 - log(abs(x))', -1, 1, 0);

  // =========================== 5.1 Areas and distances ===========================
  function rtab(xs, fpy, dec) { return xs.map(function (x) { var v = evalExpr(fpy.replace(/x/g, '(' + x + ')')); return cell(dec ? +v.toFixed(dec) : v, { t: 'valr', f: fpy, x: x, tol: dec ? 0.6 * Math.pow(10, -dec) + 0.005 : 1e-9 }); }); }
  add(at('5.1 #3'), 'Let $f(x) = \\frac{1}{x}$ on $[1, 2]$. (a) Estimate the area with 4 rectangles and right endpoints; under- or overestimate? (b) Repeat with left endpoints.', [
    N('$\\Delta x$ = ?', '1/4', { t: 'expr', e: '(2 - 1)/4' }, { work: '$\\Delta x = \\frac{2-1}{4} = 0.25$' }),
    T('Right endpoints $x_i$ and heights (4 decimals):', ['$x_i$', '1.25', '1.5', '1.75', '2'], [['$f(x_i)$'].concat(rtab([1.25, 1.5, 1.75, 2], '1/x', 4))], { work: '$f = 0.8,\\ 0.6667,\\ 0.5714,\\ 0.5$', answerText: '0.8, 0.6667, 0.5714, 0.5' }),
    X('(a) $R_4$ ≈ ? (4 decimals)', '0.25*(1/1.25 + 1/1.5 + 1/1.75 + 1/2)', '≈ 0.6345', 0.0006, { t: 'rsum', f: '1/x', a: 1, b: 2, n: 4, m: 'R' }, { work: '$R_4 = 0.25(2.5381) \\approx 0.6345$' }),
    M('Since f is decreasing, $R_4$ is', [['an underestimate'], ['an overestimate', 'Right endpoints of a decreasing function sit LOW.']], { work: 'underestimate ($f$ decreasing)' }),
    X('(b) $L_4$ ≈ ? (4 decimals)', '0.25*(1 + 1/1.25 + 1/1.5 + 1/1.75)', '≈ 0.7595', 0.0006, { t: 'rsum', f: '1/x', a: 1, b: 2, n: 4, m: 'L' }, { work: '$L_4 \\approx 0.7595$: an overestimate' })], 'R₄ ≈ 0.6345 (under), L₄ ≈ 0.7595 (over).');
  add(at('5.1 #6'), 'Let $f(x) = 1 + x^2$ on $[-1, 2]$. Estimate the area with right, left and midpoint sums for n = 3 and n = 6.', [
    T('n = 3 (Δx = 1): fill the heights.', ['x', '−1', '0', '1', '2'], [['$f(x)$'].concat(rtab([-1, 0, 1, 2], '1 + x**2'))], { work: '$f(-1) = 2,\\ f(0) = 1,\\ f(1) = 2,\\ f(2) = 5$', answerText: '2, 1, 2, 5' }),
    N('$R_3$ = ?', 8, { t: 'rsum', f: '1 + x**2', a: -1, b: 2, n: 3, m: 'R' }, { work: '$R_3 = 1(1 + 2 + 5) = 8$' }),
    N('$L_3$ = ?', 5, { t: 'rsum', f: '1 + x**2', a: -1, b: 2, n: 3, m: 'L' }, { work: '$L_3 = 1(2 + 1 + 2) = 5$' }),
    N('$M_3$ = ? (midpoints −0.5, 0.5, 1.5)', 5.75, { t: 'rsum', f: '1 + x**2', a: -1, b: 2, n: 3, m: 'M' }, { work: '$M_3 = 1.25 + 1.25 + 3.25 = 5.75$' }),
    N('$R_6$ = ? (Δx = 0.5)', 6.875, { t: 'rsum', f: '1 + x**2', a: -1, b: 2, n: 6, m: 'R' }, { work: '$R_6 = 0.5(13.75) = 6.875$' }),
    N('$L_6$ = ?', 5.375, { t: 'rsum', f: '1 + x**2', a: -1, b: 2, n: 6, m: 'L' }, { work: '$L_6 = 5.375$' }),
    N('$M_6$ = ?', 5.9375, { t: 'rsum', f: '1 + x**2', a: -1, b: 2, n: 6, m: 'M' }, { work: '$M_6 = 5.9375$' }),
    M('(d) Best estimate:', [['the midpoint sums (true area is 6)'], ['the right sums', 'R₆ = 6.875 overshoots; M₆ = 5.9375 is closest to 6.'], ['the left sums', 'L₆ = 5.375 undershoots.']], { verify: { t: 'int', f: '1 + x**2', a: -1, b: 2 }, vans: '6', work: 'Exact area $= 6$: midpoints win' })], 'R: 8, 6.875; L: 5, 5.375; M: 5.75, 5.9375; midpoints best.');
  add(at('5.1 #14'), 'Using the table, estimate the area under f on [2, 38] with 3 rectangles and midpoints.\n| x | 2 | 8 | 14 | 20 | 26 | 32 | 38 |\n| f(x) | 7 | 9 | 18 | 20 | 16 | 10 | 8 |', [
    N('Width of each rectangle:', 12, { t: 'expr', e: '(38 - 2)/3' }, { work: '$\\Delta x = \\frac{38 - 2}{3} = 12$' }),
    T('Midpoints and heights:', ['subinterval', '[2, 14]', '[14, 26]', '[26, 38]'], [['midpoint', cell(8, { t: 'expr', e: '(2 + 14)/2' }), cell(20, { t: 'expr', e: '(14 + 26)/2' }), cell(32, { t: 'expr', e: '(26 + 38)/2' })], ['f(midpoint)', cell(9, null, 'read it from the table'), cell(20, null, 'read it from the table'), cell(10, null, 'read it from the table')]], { work: 'midpoints $8, 20, 32$; heights $9, 20, 10$', answerText: '8, 20, 32 → 9, 20, 10' }),
    N('$M_3$ = ?', 468, { t: 'dsum', pts: '(2,9);(14,20);(26,10);(38,0)', m: 'L' }, { traps: [[39, 'Multiply by the width 12.']], work: '$M_3 = 12(9 + 20 + 10) = 468$' })], '468.');
  add(at('5.1 #5'), 'Let $f(x) = \\sin x$ on $[0, \\frac{\\pi}{2}]$. (a) $R_4$, under or over? (b) $L_4$.', [
    M('$\\Delta x$ =', [['$\\frac{\\pi}{8}$'], ['$\\frac{\\pi}{4}$', '(π/2)/4 = π/8.'], ['$\\frac{1}{4}$', 'The interval has length π/2.']], { pace: 'compute' }),
    X('(a) $R_4$ ≈ ? (4 decimals)', 'pi/8*(sin(pi/8) + sin(pi/4) + sin(3*pi/8) + 1)', '≈ 1.1835', 0.0006, { t: 'rsum', f: 'sin(x)', a: 0, b: 'pi/2', n: 4, m: 'R' }, { work: '$R_4 = \\frac{\\pi}{8}(0.3827 + 0.7071 + 0.9239 + 1) \\approx 1.1835$' }),
    M('sin is increasing here, so $R_4$ is', [['an overestimate'], ['an underestimate', 'Right endpoints of an increasing function sit HIGH.']]),
    X('(b) $L_4$ ≈ ?', 'pi/8*(0 + sin(pi/8) + sin(pi/4) + sin(3*pi/8))', '≈ 0.7908', 0.0006, { t: 'rsum', f: 'sin(x)', a: 0, b: 'pi/2', n: 4, m: 'L' }, { work: '$L_4 \\approx 0.7908$ (underestimate)' })], 'R₄ ≈ 1.1835 (over), L₄ ≈ 0.7908 (under).', { extra: true });
  add(at('5.1 #9'), 'Right-endpoint sums for the area under $y = \\cos x$ on $[0, \\frac{\\pi}{2}]$ with n = 10, 30, 50, 100; guess the exact area.', [
    X('$R_{10}$ ≈ ? (4 decimals)', 'pi/20*(' + [1,2,3,4,5,6,7,8,9,10].map(function (i) { return 'cos(' + i + '*pi/20)'; }).join(' + ') + ')', '≈ 0.9194', 0.0006, { t: 'rsum', f: 'cos(x)', a: 0, b: 'pi/2', n: 10, m: 'R' }, { work: '$R_{10} \\approx 0.9194,\\ R_{30} \\approx 0.9736,\\ R_{50} \\approx 0.9842,\\ R_{100} \\approx 0.9921$' }),
    N('The sums approach the exact area = ?', 1, { t: 'int', f: 'cos(x)', a: 0, b: 'pi/2' }, { work: 'Exact area $= 1$' })], 'R₁₀ ≈ 0.9194 … exact area 1.', { extra: true });
  add(at('5.1 #13'), '$\\sum_{i=1}^{6} f(x_i^*)\\Delta x$ approximates the area under $f(x) = x^2 + 2$ on $[2, 5]$ with midpoints. Find $f(x_3^*)$.', [
    N('$\\Delta x$ = ?', '1/2', { t: 'expr', e: '(5 - 2)/6' }, { work: '$\\Delta x = 0.5$' }),
    N('$x_3^*$ = midpoint of $[3, 3.5]$ = ?', 3.25, { t: 'expr', e: '2 + 2.5*0.5' }, { traps: [[3.75, 'That is x₄*. Subintervals: [2,2.5], [2.5,3], [3,3.5].']], work: '$x_3^* = 3.25$' }),
    N('$f(x_3^*)$ = ?', 12.5625, { t: 'val', f: 'x**2 + 2', x: 3.25 }, { work: '$f(3.25) = 10.5625 + 2 = 12.5625$' })], 'f(x₃*) = 12.5625.', { extra: true, note: 'eBook answer shows 16.0625 (= f(3.75), the 4th midpoint); the verified value for x₃* is 12.5625' });
  add(at('5.1 #15'), 'A runner’s speed (ft/s) every 0.5 s: t = 0, 0.5, …, 3 → v = 0, 6.2, 10.8, 14.9, 18.1, 19.4, 20.2. Find lower and upper distance estimates.', [
    M('Speed is increasing, so the LOWER estimate uses', [['left endpoints'], ['right endpoints', 'For an increasing function, right endpoints overestimate.']]),
    N('Lower estimate $L_6$ (ft):', 34.7, { t: 'dsum', pts: '(0,0);(0.5,6.2);(1,10.8);(1.5,14.9);(2,18.1);(2.5,19.4);(3,20.2)', m: 'L' }, { work: '$L_6 = 0.5(0 + 6.2 + 10.8 + 14.9 + 18.1 + 19.4) = 34.7$ ft' }),
    N('Upper estimate $R_6$ (ft):', 44.8, { t: 'dsum', pts: '(0,0);(0.5,6.2);(1,10.8);(1.5,14.9);(2,18.1);(2.5,19.4);(3,20.2)', m: 'R' }, { work: '$R_6 = 0.5(6.2 + \\cdots + 20.2) = 44.8$ ft' })], '34.7 ft ≤ distance ≤ 44.8 ft.', { extra: true });
  add(at('5.1 #17'), 'Oil leaks at r(t) L/h (decreasing): t = 0, 2, 4, 6, 8, 10 → r = 8.7, 7.6, 6.8, 6.2, 5.7, 5.3. Lower and upper estimates of the total leak?', [
    M('r is decreasing, so the LOWER estimate uses', [['right endpoints'], ['left endpoints', 'Decreasing: left endpoints are the high ones.']]),
    T('Fill the sums (Δt = 2):', ['estimate', 'value (L)'], [['lower ($R_5$)', cell(63.2, { t: 'dsum', pts: '(0,8.7);(2,7.6);(4,6.8);(6,6.2);(8,5.7);(10,5.3)', m: 'R' })], ['upper ($L_5$)', cell(70, { t: 'dsum', pts: '(0,8.7);(2,7.6);(4,6.8);(6,6.2);(8,5.7);(10,5.3)', m: 'L' })]], { work: '$R_5 = 2(31.6) = 63.2$ L, $L_5 = 2(35) = 70$ L', answerText: '63.2 L, 70 L' })], '63.2 L ≤ total ≤ 70 L.', { extra: true });
  add(at('5.1 #23'), 'Write the area under $f(x) = \\frac{2x}{x^2 + 1}$, $1 \\le x \\le 3$, as a limit of right sums (do not evaluate).', [
    M('$\\Delta x$ and $x_i$:', [['$\\Delta x = \\frac{2}{n},\\ x_i = 1 + \\frac{2i}{n}$'], ['$\\Delta x = \\frac{3}{n},\\ x_i = \\frac{3i}{n}$', 'The interval is [1, 3], length 2.'], ['$\\Delta x = \\frac{2}{n},\\ x_i = \\frac{2i}{n}$', 'Start at a = 1.']]),
    M('$A$ =', [['$\\lim_{n \\to \\infty}\\sum_{i=1}^{n}\\frac{2(1 + 2i/n)}{(1 + 2i/n)^2 + 1}\\cdot\\frac{2}{n}$'], ['$\\lim_{n \\to \\infty}\\sum_{i=1}^{n}\\frac{2(2i/n)}{(2i/n)^2 + 1}\\cdot\\frac{2}{n}$', 'x_i = 1 + 2i/n.'], ['$\\lim_{n \\to \\infty}\\sum_{i=1}^{n}\\frac{2(1 + 2i/n)}{(1 + 2i/n)^2 + 1}$', 'Multiply by Δx = 2/n.']], { pace: 'compute', verify: { t: 'rsum', f: '2*x/(x**2 + 1)', a: 1, b: 3, n: 40000, m: 'R' }, vans: 'log(10) - log(2)', vtol: 1e-3 })], 'A = lim Σ f(1 + 2i/n)·(2/n).', { extra: true });
  add(at('5.1 #25'), 'Write the area under $f(x) = x\\cos x$, $0 \\le x \\le \\frac{\\pi}{2}$, as a limit (do not evaluate).', [
    M('$A$ =', [['$\\lim_{n \\to \\infty}\\sum_{i=1}^{n}\\frac{i\\pi}{2n}\\cos\\left(\\frac{i\\pi}{2n}\\right)\\cdot\\frac{\\pi}{2n}$'], ['$\\lim_{n \\to \\infty}\\sum_{i=1}^{n}\\frac{i\\pi}{n}\\cos\\left(\\frac{i\\pi}{n}\\right)\\cdot\\frac{\\pi}{n}$', 'Δx = (π/2)/n.'], ['$\\lim_{n \\to \\infty}\\sum_{i=1}^{n}\\cos\\left(\\frac{i\\pi}{2n}\\right)\\cdot\\frac{\\pi}{2n}$', 'f(x_i) = x_i cos x_i: keep the x_i factor.']], { pace: 'compute', verify: { t: 'rsum', f: 'x*cos(x)', a: 0, b: 'pi/2', n: 40000, m: 'R' }, vans: 'pi/2 - 1', vtol: 1e-3 })], 'Δx = π/(2n), xᵢ = iπ/(2n).', { extra: true });
  add(at('5.1 #27'), 'Describe the region whose area is $\\lim_{n \\to \\infty}\\sum_{i=1}^{n}\\frac{\\pi}{4n}\\tan\\frac{i\\pi}{4n}$.', [
    M('Read off Δx and f:', [['$\\Delta x = \\frac{\\pi}{4n}$, $f = \\tan$, $x_i = \\frac{i\\pi}{4n}$ ⇒ under $y = \\tan x$ from 0 to $\\frac{\\pi}{4}$'], ['under $y = \\tan x$ from 0 to π', 'nΔx = π/4 is the length.'], ['under $y = \\frac{\\pi}{4}\\tan x$ from 0 to 1', 'π/(4n) is Δx.']], { verify: { t: 'rsum', f: 'tan(x)', a: 0, b: 'pi/4', n: 40000, m: 'R' }, vans: 'log(2)/2', vtol: 1e-3 })], 'The region under y = tan x on [0, π/4].', { extra: true });
  add(at('5.1 #33'), 'Area under $f(x) = x^2$ on $[4, 6]$ with 100 rectangles: find (right sum − left sum) without computing either.', [
    M('$R_n - L_n$ =', [['$\\Delta x\\,[f(6) - f(4)]$'], ['$\\Delta x\\,[f(6) + f(4)]$', 'All middle terms cancel; the last minus the first remain.'], ['$f(6) - f(4)$', 'Multiply by Δx.']], { pace: 'compute' }),
    N('Value:', 0.4, { t: 'expr', e: '(6 - 4)/100*(6**2 - 4**2)' }, { traps: [[20, 'Times Δx = 0.02.']], work: '$0.02(36 - 16) = 0.4$' })], '0.4.', { extra: true });

  // =========================== 5.2 The definite integral ===========================
  add(at('5.2 #48'), 'Evaluate $\\int_{-3}^{3}\\sqrt{9 - x^2}\\,dx$ by interpreting it as an area.', [
    M('The graph of $y = \\sqrt{9 - x^2}$ is', [['the upper half of the circle of radius 3'], ['a full circle of radius 9', 'x² + y² = 9: radius 3, and y ≥ 0 means the top half.'], ['a triangle', 'It is curved.']]),
    X('Area = ? (pi is fine)', '9*pi/2', '9π/2', 0.01, { t: 'int', f: 'sqrt(9 - x**2)', a: -3, b: 3 }, { traps: [['9*pi', 'Only half the circle.']], work: '$\\frac{1}{2}\\pi(3)^2 = \\frac{9\\pi}{2}$' })], '9π/2.');
  add(at('5.2 #52'), 'Evaluate $\\int_1^6 |x - 2|\\,dx$ by interpreting it as an area.', [
    N('Left triangle (1 ≤ x ≤ 2) area:', '1/2', { t: 'absint', f: 'x - 2', a: 1, b: 2 }, { work: '$\\frac{1}{2}(1)(1) = \\frac{1}{2}$' }),
    N('Right triangle (2 ≤ x ≤ 6) area:', 8, { t: 'absint', f: 'x - 2', a: 2, b: 6 }, { work: '$\\frac{1}{2}(4)(4) = 8$' }),
    N('Integral = ?', '17/2', { t: 'absint', f: 'x - 2', a: 1, b: 6 }, { work: '$\\frac{1}{2} + 8 = \\frac{17}{2}$' })], '17/2.');
  add(at('5.2 #56'), 'Given $\\int_0^{\\pi}\\sin^4 x\\,dx = \\frac{3\\pi}{8}$, find $\\int_{\\pi}^{0}\\sin^4 x\\,dx$.', [
    M('Swapping the limits', [['flips the sign'], ['does nothing', '∫ₐᵇ = −∫ᵇₐ.'], ['doubles it', 'Only the sign changes.']]),
    X('Value (pi is fine):', '-3*pi/8', '−3π/8', 0.005, { t: 'int', f: 'sin(x)**4', a: 'pi', b: 0 }, { traps: [['3*pi/8', 'Reversing the limits flips the sign.']], work: '$-\\frac{3\\pi}{8}$' })], '−3π/8.');
  function mid(id, Itex, fpy, a, b, ex, txt, o) {
    return add(at(id), 'Use the Midpoint Rule with n = 4 to approximate $' + Itex + '$ (4 decimals).', [
      M('The midpoints are', [['centers of the 4 equal subintervals'], ['the 5 endpoints', 'Midpoint Rule: one point per subinterval, at its center.']]),
      X('$M_4$ ≈ ?', ex, txt, 0.0006, { t: 'rsum', f: fpy, a: a, b: b, n: 4, m: 'M' }, { work: '$M_4 ' + txt.replace('≈', '\\approx') + '$' })], txt, { extra: true, note: (o || {}).note || '' });
  }
  mid('5.2 #9', '\\int_0^{10}\\sqrt{x^3 + 1}\\,dx', 'sqrt(x**3 + 1)', 0, 10, '2.5*(sqrt(1.25**3 + 1) + sqrt(3.75**3 + 1) + sqrt(6.25**3 + 1) + sqrt(8.75**3 + 1))', '≈ 126.5199', { note: 'the source list gives M₄ ≈ 124.1644, but the midpoints 1.25, 3.75, 6.25, 8.75 give 2.5·Σ√(m³+1) ≈ 126.5199 (verified)' });
  mid('5.2 #11', '\\int_0^{\\pi/2}\\cos^4 x\\,dx', 'cos(x)**4', 0, 'pi/2', 'pi/8*(cos(pi/16)**4 + cos(3*pi/16)**4 + cos(5*pi/16)**4 + cos(7*pi/16)**4)', '≈ 0.5890');
  mid('5.2 #13', '\\int_1^5 x^2e^{-x}\\,dx', 'x**2*exp(-x)', 1, 5, '1.5**2*exp(-1.5) + 2.5**2*exp(-2.5) + 3.5**2*exp(-3.5) + 4.5**2*exp(-4.5)', '≈ 1.6099');
  add(at('5.2 #25'), 'Write the definite integral equal to $\\lim_{n \\to \\infty}\\sum_{i=1}^{n}\\left(2 + \\frac{2i}{n}\\right)^2\\frac{2}{n}$.', [
    M('Integral:', [['$\\int_2^4 x^2\\,dx$'], ['$\\int_0^2 x^2\\,dx$', 'x_i = 2 + 2i/n starts at a = 2.'], ['$\\int_2^4 (2 + x)^2\\,dx$', 'x_i itself is 2 + 2i/n.']], { pace: 'compute', verify: { t: 'rsum', f: 'x**2', a: 2, b: 4, n: 40000, m: 'R' }, vans: '56/3', vtol: 1e-3 })], '∫₂⁴ x² dx.', { extra: true });
  add(at('5.2 #29'), 'Evaluate $\\int_1^4 (x^2 - 4x + 2)\\,dx$ (limit definition; check with an antiderivative).', [
    D('An antiderivative:', 'anti', { f: 'x**2 - 4*x + 2' }, [['$\\frac{x^3}{3} - 2x^2 + 2x$', 'x**3/3 - 2*x**2 + 2*x'], ['$\\frac{x^3}{3} - 4x^2 + 2x$', 'x**3/3 - 4*x**2 + 2*x', '4x → 2x².']]),
    N('Value:', -3, { t: 'int', f: 'x**2 - 4*x + 2', a: 1, b: 4 }, { work: '$(\\frac{64}{3} - 32 + 8) - (\\frac{1}{3} - 2 + 2) = -3$' })], '−3.', { extra: true });
  add(at('5.2 #31'), 'Evaluate $\\int_0^2 (2x - x^2)\\,dx$.', [
    N('Value:', '4/3', { t: 'int', f: '2*x - x**2', a: 0, b: 2 }, { work: '$[x^2 - \\frac{x^3}{3}]_0^2 = 4 - \\frac{8}{3} = \\frac{4}{3}$' })], '4/3.', { extra: true, note: 'the source list gives 0, but ∫₀²(2x − x²)dx = 4/3 (verified); Stewart’s #31 is likely 2x − x³, which does give 0 (transcription slip?)' });
  add(at('5.2 #45'), 'Evaluate $\\int_{-1}^{2}(1 - x)\\,dx$ using areas.', [
    N('Triangle above the axis (−1 ≤ x ≤ 1):', 2, { t: 'int', f: '1 - x', a: -1, b: 1 }, { work: 'base 2, height 2: area $2$' }),
    N('Triangle below the axis (1 ≤ x ≤ 2), counted negative:', '-1/2', { t: 'int', f: '1 - x', a: 1, b: 2 }, { work: '$-\\frac{1}{2}$' }),
    N('Integral:', '3/2', { t: 'int', f: '1 - x', a: -1, b: 2 }, { traps: [['5/2', 'Area below the axis counts negative.']], work: '$2 - \\frac{1}{2} = \\frac{3}{2}$' })], '3/2.', { extra: true });
  add(at('5.2 #47'), 'Evaluate $\\int_2^6 (2x - 5)\\,dx$ using areas.', [
    N('The line crosses 0 at x = ?', 2.5, { t: 'val', f: '2*x - 5', zero: true }, { work: '$x = 2.5$' }),
    N('Integral:', 12, { t: 'int', f: '2*x - 5', a: 2, b: 6 }, { work: '$-\\frac{1}{2}(0.5)(1) + \\frac{1}{2}(3.5)(7) = -0.25 + 12.25 = 12$' })], '12.', { extra: true });
  add(at('5.2 #49'), 'Evaluate $\\int_{-3}^{0}\\left(1 + \\sqrt{9 - x^2}\\right)dx$ using areas.', [
    M('Split it: a rectangle plus', [['a quarter circle of radius 3'], ['a half circle of radius 3', 'Only x from −3 to 0: a quarter.'], ['a triangle', 'It is circular.']]),
    X('Value (pi is fine):', '3 + 9*pi/4', '3 + 9π/4 ≈ 10.069', 0.01, { t: 'int', f: '1 + sqrt(9 - x**2)', a: -3, b: 0 }, { work: '$3(1) + \\frac{1}{4}\\pi(9) = 3 + \\frac{9\\pi}{4}$' })], '3 + 9π/4.', { extra: true });
  add(at('5.2 #51'), 'Evaluate $\\int_{-4}^{3}\\left|\\frac{1}{2}x\\right|dx$ using areas.', [
    N('Left triangle:', 4, { t: 'absint', f: 'x/2', a: -4, b: 0 }, { work: '$\\frac{1}{2}(4)(2) = 4$' }),
    N('Right triangle:', '9/4', { t: 'absint', f: 'x/2', a: 0, b: 3 }, { work: '$\\frac{1}{2}(3)(1.5) = \\frac{9}{4}$' }),
    N('Integral:', '25/4', { t: 'absint', f: 'x/2', a: -4, b: 3 }, { work: '$4 + \\frac{9}{4} = \\frac{25}{4}$' })], '25/4.', { extra: true });

  // =========================== 5.3 FTC part 2 ===========================
  function ftc2(id, Itex, fpy, a, b, Fopts, ans, o) {
    var last = typeof ans === 'string' && /[a-z]/.test(ans) ? X('Value (decimals fine; pi works):', ans, '≈ ' + (+evalExpr(ans).toFixed(4)), 0.002, { t: 'int', f: fpy, a: a, b: b }, { work: '$= ' + (o && o.tex || ans) + '$' })
      : N('$F(b) - F(a)$ = ?', ans, { t: 'int', f: fpy, a: a, b: b }, { traps: [[typeof ans === 'number' ? -ans : '-' + ans, 'Upper minus lower: F(b) − F(a).']], work: '$F(b) - F(a) = ' + ans + '$' });
    return add(at(id), 'Evaluate $' + Itex + '$.', [D('An antiderivative F:', 'anti', { f: fpy }, Fopts, { work: '$F = ' + Fopts[0][0].replace(/\$/g, '') + '$' }), last], 'Value: ' + ans + '.', o);
  }
  ftc2('5.3 #1', '\\int_{-2}^{3}(x^2 - 3)\\,dx', 'x**2 - 3', -2, 3, [['$\\frac{x^3}{3} - 3x$', 'x**3/3 - 3*x'], ['$2x$', '2*x', 'That differentiates.'], ['$\\frac{x^3}{3} - 3$', 'x**3/3 - 3', '∫ 3 dx = 3x.']], '-10/3');
  ftc2('5.3 #2', '\\int_1^2 (4x^3 - 3x^2 + 2x)\\,dx', '4*x**3 - 3*x**2 + 2*x', 1, 2, [['$x^4 - x^3 + x^2$', 'x**4 - x**3 + x**2'], ['$12x^2 - 6x + 2$', '12*x**2 - 6*x + 2', 'That differentiates.'], ['$4x^4 - 3x^3 + 2x^2$', '4*x**4 - 3*x**3 + 2*x**2', 'Divide by the new powers.']], 11);
  ftc2('5.3 #6', '\\int_{-1}^{1} t(1 - t)^2\\,dt', 'x*(1 - x)**2', -1, 1, [['$\\frac{t^2}{2} - \\frac{2t^3}{3} + \\frac{t^4}{4}$', 'x**2/2 - 2*x**3/3 + x**4/4'], ['$\\frac{t^2}{2}\\cdot\\frac{(1-t)^3}{-3}$', 'x**2/2*(1 - x)**3/(-3)', 'No product rule for integrals: expand to t − 2t² + t³.'], ['$\\frac{t^2}{2} - t^3 + \\frac{t^4}{4}$', 'x**2/2 - x**3 + x**4/4', '∫ 2t² dt = 2t³/3.']], '-4/3');
  ftc2('5.3 #8', '\\int_1^2 \\left(\\frac{1}{x^2} - \\frac{4}{x^3}\\right)dx', '1/x**2 - 4/x**3', 1, 2, [['$-\\frac{1}{x} + \\frac{2}{x^2}$', '-1/x + 2/x**2'], ['$\\frac{1}{x} - \\frac{2}{x^2}$', '1/x - 2/x**2', '∫ x^(−2) dx = −x^(−1).'], ['$\\ln x^2 - 4\\ln x^3$', 'log(x**2) - 4*log(x**3)', 'Only 1/x integrates to ln.']], -1);
  ftc2('5.3 #9', '\\int_1^4 \\frac{4 + 6u}{\\sqrt{u}}\\,du', '(4 + 6*x)/sqrt(x)', 1, 4, [['$8\\sqrt{u} + 4u^{3/2}$', '8*sqrt(x) + 4*x**(3/2)'], ['$\\frac{4u + 3u^2}{\\frac{2}{3}u^{3/2}}$', '(4*x + 3*x**2)/(2/3*x**(3/2))', 'Split first: 4u^(−1/2) + 6u^(1/2).'], ['$2\\sqrt{u} + 4u^{3/2}$', '2*sqrt(x) + 4*x**(3/2)', '∫ 4u^(−1/2) du = 8u^(1/2).']], 36);
  ftc2('5.3 #12', '\\int_1^4 \\frac{\\sqrt{y} - y}{y^2}\\,dy', '(sqrt(x) - x)/x**2', 1, 4, [['$-\\frac{2}{\\sqrt{y}} - \\ln y$', '-2/sqrt(x) - log(x)'], ['$\\frac{2}{\\sqrt{y}} - \\ln y$', '2/sqrt(x) - log(x)', '∫ y^(−3/2) dy = −2y^(−1/2).'], ['$-\\frac{2}{\\sqrt{y}} + \\frac{1}{y^2}$', '-2/sqrt(x) + 1/x**2', '∫ 1/y dy = ln y.']], '1 - log(4)', { tex: '1 - \\ln 4 \\approx -0.3863' });
  ftc2('5.3 #16', '\\int_0^{\\pi/4}\\sec\\theta\\tan\\theta\\,d\\theta', 'tan(x)/cos(x)', 0, 'pi/4', [['$\\sec\\theta$', '1/cos(x)'], ['$\\tan\\theta$', 'tan(x)', '(sec θ)′ = sec θ tan θ.'], ['$\\frac{\\sec^2\\theta}{2}$', '1/cos(x)**2/2', 'That is not it.']], 'sqrt(2) - 1', { tex: '\\sqrt{2} - 1 \\approx 0.4142' });
  ftc2('5.3 #20', '\\int_1^5 \\left(2e^x + \\frac{1}{x}\\right)dx', '2*exp(x) + 1/x', 1, 5, [['$2e^x + \\ln x$', '2*exp(x) + log(abs(x))'], ['$2e^x - \\frac{1}{x^2}$', '2*exp(x) - 1/x**2', 'That differentiates 1/x.'], ['$\\frac{2e^{x+1}}{x+1} + \\ln x$', '2*exp(x + 1)/(x + 1) + log(x)', '∫ eˣ dx = eˣ.']], '2*exp(5) - 2*exp(1) + log(5)', { tex: '2e^5 - 2e + \\ln 5 \\approx 292.99' });
  ftc2('5.3 #28', '\\int_0^{\\pi/4}(\\cos x - \\sin x)\\,dx', 'cos(x) - sin(x)', 0, 'pi/4', [['$\\sin x + \\cos x$', 'sin(x) + cos(x)'], ['$\\sin x - \\cos x$', 'sin(x) - cos(x)', '∫ −sin x dx = +cos x.'], ['$-\\sin x - \\cos x$', '-sin(x) - cos(x)', '∫ cos x dx = sin x.']], 'sqrt(2) - 1', { tex: '\\sqrt{2} - 1 \\approx 0.4142' });

  // =========================== 5.4 FTC part 1 ===========================
  function ftc1(id, gTex, fpy, lo, hi, opts, o) {
    return add(at(id), 'Use FTC Part 1 to differentiate $' + gTex + '$.', [
      M('FTC 1: $\\frac{d}{dx}\\int_a^{u(x)} f(t)\\,dt$ =', [['$f(u(x))\\cdot u\'(x)$'], ['$f(x)$ always', 'If the upper limit is u(x), multiply by u′(x).'], ['$F(u(x)) - F(a)$', 'That is Part 2 (the integral, not its derivative).']]),
      D('The derivative:', 'ftcd', { f: fpy, lo: lo, hi: hi }, opts, { work: opts[0][0] })], opts[0][0].replace(/\$/g, ''), o);
  }
  ftc1('5.4 #8', 'g(x) = \\int_0^x \\sqrt{t + t^3}\\,dt', 'sqrt(x + x**3)', '0', 'x', [['$g\'(x) = \\sqrt{x + x^3}$', 'sqrt(x + x**3)'], ['$g\'(x) = \\frac{1 + 3x^2}{2\\sqrt{x + x^3}}$', '(1 + 3*x**2)/(2*sqrt(x + x**3))', 'That differentiates the integrand; FTC 1 gives the integrand back.'], ['$g\'(x) = 2x\\sqrt{x + x^3}$', 'sqrt(x + x**3)*2*x', 'The upper limit is just x: no chain factor.']]);
  ftc1('5.4 #9', 'g(x) = \\int_1^x \\ln(1 + t^2)\\,dt', 'log(1 + x**2)', '1', 'x', [['$g\'(x) = \\ln(1 + x^2)$', 'log(1 + x**2)'], ['$g\'(x) = \\frac{2x}{1 + x^2}$', '2*x/(1 + x**2)', 'FTC 1 returns the integrand.'], ['$g\'(x) = \\ln(1 + x^2) - \\ln 2$', 'log(1 + x**2) - log(2)', 'The lower limit gives no term.']]);
  ftc1('5.4 #14', 'G(x) = \\int_x^1 \\cos\\sqrt{t}\\,dt', 'cos(sqrt(x))', 'x', '1', [['$G\'(x) = -\\cos\\sqrt{x}$', '-cos(sqrt(x))'], ['$G\'(x) = \\cos\\sqrt{x}$', 'cos(sqrt(x))', 'x is the LOWER limit: flip it, ∫ₓ¹ = −∫₁ˣ.'], ['$G\'(x) = \\frac{\\sin\\sqrt{x}}{2\\sqrt{x}}$', 'sin(sqrt(x))/(2*sqrt(x))', 'Do not differentiate the integrand.']]);
  ftc1('5.4 #16', 'h(x) = \\int_1^{e^x} \\ln t\\,dt', 'log(x)', '1', 'exp(x)', [['$h\'(x) = xe^x$', 'x*exp(x)'], ['$h\'(x) = \\ln(e^x) = x$', 'x', 'Chain rule: times (eˣ)′ = eˣ.'], ['$h\'(x) = \\ln x\\cdot e^x$', 'log(x)*exp(x)', 'Plug the upper limit into ln: ln(eˣ) = x.']]);
  ftc1('5.4 #19', 'g(x) = \\int_0^{x^4} \\cos^2\\theta\\,d\\theta', 'cos(x)**2', '0', 'x**4', [['$g\'(x) = 4x^3\\cos^2(x^4)$', '4*x**3*cos(x**4)**2'], ['$g\'(x) = \\cos^2(x^4)$', 'cos(x**4)**2', 'Times the derivative of x⁴.'], ['$g\'(x) = 4x^3\\cos^2 x$', '4*x**3*cos(x)**2', 'Plug x⁴ into cos².']]);
  ftc1('5.4 #22', 'g(x) = \\int_{\\sin x}^{1} \\sqrt{1 + t^2}\\,dt', 'sqrt(1 + x**2)', 'sin(x)', '1', [['$g\'(x) = -\\cos x\\sqrt{1 + \\sin^2 x}$', '-cos(x)*sqrt(1 + sin(x)**2)'], ['$g\'(x) = \\cos x\\sqrt{1 + \\sin^2 x}$', 'cos(x)*sqrt(1 + sin(x)**2)', 'sin x is the LOWER limit: a minus sign.'], ['$g\'(x) = -\\sqrt{1 + \\sin^2 x}$', '-sqrt(1 + sin(x)**2)', 'Chain rule: times (sin x)′ = cos x.']]);

  return { items: items };
});
