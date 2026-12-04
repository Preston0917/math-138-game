/* MATH 138 — the past-due WebAssign homework (sections 2.2–4.8, Fall 2026) rebuilt as step-by-step practice problems.
   Labelled "Practice set (unofficial) · WebAssign HW x.y #n (past due)". Sections 5.1–5.4 are still open on WebAssign and are
   deliberately NOT here. Where the homework page showed a correct (✓) response it was re-derived here and agrees; every other
   answer was derived here. Every typed answer, table cell and formula option carries a `verify` spec that
   test/official-test.js re-checks numerically. Uses the authoring kit of official.js.
   UMD: browser global M138_WEBASSIGN_BANK (items are also appended to window.M138_OFFICIAL), or require() in node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./steps.js'), require('./official.js'));
  else {
    root.M138_WEBASSIGN_BANK = factory(root.M138, root.M138Steps, root.M138_OFFICIAL_BANK);
    root.M138_OFFICIAL = (root.M138_OFFICIAL || []).concat(root.M138_WEBASSIGN_BANK.items.map(function (it) { return { type: 'steps', prebuilt: it }; }));
  }
})(typeof self !== 'undefined' ? self : this, function (E, ST, OB) {
  'use strict';
  var K = OB.makeKit({ prefix: 'webassign-', gen: 'webassign', flag: 'wa', label: function (src) { return 'Practice set (unofficial) · ' + src + ' (past due)'; } });
  var N = K.N, X = K.X, M = K.M, D = K.D, chart = K.chart, GR = K.GR, at = K.at, H = K.H;
  function WA(sec, q) { return 'WebAssign HW ' + sec + ' #' + q; }
  function add(sec, q, topic, level, stem, steps, explain, idx) {
    var id = sec + '-' + String(q).replace('–', '-') + (idx ? '-' + idx.replace(/[^a-z0-9]/g, '') : ''); at(id);
    return K.add({ id: id, topic: topic, level: level, src: WA(sec, q) + (idx ? ' ' + idx : '') }, stem, steps, explain);
  }
  // value of a formula at a point, as an exact fraction (N) when it is one, else a decimal step (X) with the exact expression
  function sub(py, x) { return py.replace(/\bx\b/g, '(' + x + ')'); }
  function tryFrac(v) { if (Number.isInteger(v)) return v; for (var d = 2; d <= 400; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-9 * d) return Math.round(v * d) + '/' + d; return null; }
  function valStep(prompt, expr, verify, o) { o = o || {}; var v = K.evalExpr(expr), q = tryFrac(v);
    if (q !== null) return N(prompt, q, verify, o);
    var tol = o.tol || Math.max(0.0006, 0.0005 * Math.abs(v)); return X(prompt, expr, '≈ ' + v.toFixed(o.dp || 4), tol, verify, o); }
  // f′ at a point, from the right formula gpy (its claim is re-derived numerically from f)
  function dAt(fpy, gpy, x, o) { o = o || {}; return valStep(o.prompt || ('Check: the derivative at $x = ' + String(x).replace('pi', '\\pi') + '$ = ?'), sub(gpy, x), { t: 'd', f: fpy, x: x }, o); }

  // ================================================ 4.8 Antiderivatives ================================================
  var AH = ['Raise each exponent by one and divide by the new exponent. Check by differentiating.'];
  add('4.8', 1, 'antider', 1, 'Find the most general antiderivative: $f(x) = \\frac{2}{3} + \\frac{4}{5}x^2 - \\frac{6}{7}x^3$.', [
    M('Antiderivative of $x^n$ ($n \\ne -1$):', [['$\\frac{x^{n+1}}{n+1} + C$'], ['$nx^{n-1}$', 'That is the derivative.'], ['$\\frac{x^{n+1}}{n}$', 'Divide by the NEW exponent n + 1.']], { pace: 'recall' }),
    D('$F(x)$ =', 'anti', { f: '2/3 + 4/5*x**2 - 6/7*x**3' }, [['$\\frac{2}{3}x + \\frac{4}{15}x^3 - \\frac{3}{14}x^4 + C$', '2/3*x + 4/15*x**3 - 3/14*x**4'], ['$\\frac{2}{3}x + \\frac{4}{5}x^3 - \\frac{6}{7}x^4 + C$', '2/3*x + 4/5*x**3 - 6/7*x**4', 'Divide each coefficient by the new exponent: 4/5 ÷ 3 and 6/7 ÷ 4.'], ['$\\frac{8}{5}x - \\frac{18}{7}x^2 + C$', '8/5*x - 18/7*x**2', 'That is the derivative, not the antiderivative.'], ['$\\frac{2}{3}x + \\frac{4}{15}x^3 + \\frac{3}{14}x^4 + C$', '2/3*x + 4/15*x**3 + 3/14*x**4', 'Keep the minus sign.']], { hints: AH, work: '$F(x) = \\frac{2}{3}x + \\frac{4}{15}x^3 - \\frac{3}{14}x^4 + C$' })],
    'F(x) = 2x/3 + 4x³/15 − 3x⁴/14 + C.');
  add('4.8', 2, 'antider', 1, 'Find the most general antiderivative: $f(x) = 9x^9 - 2x^6 + 12x^3$.', [
    D('$F(x)$ =', 'anti', { f: '9*x**9 - 2*x**6 + 12*x**3' }, [['$\\frac{9}{10}x^{10} - \\frac{2}{7}x^7 + 3x^4 + C$', '9/10*x**10 - 2/7*x**7 + 3*x**4'], ['$x^{10} - \\frac{1}{3}x^7 + 4x^4 + C$', 'x**10 - 1/3*x**7 + 4*x**4', 'Divide by the NEW exponent (10, 7, 4), not the old one.'], ['$81x^8 - 12x^5 + 36x^2 + C$', '81*x**8 - 12*x**5 + 36*x**2', 'That is the derivative.']], { hints: AH, work: '$F = \\frac{9}{10}x^{10} - \\frac{2}{7}x^7 + 3x^4 + C$' }),
    N('Check: $F\'(1)$ should equal $f(1)$ = ?', 19, { t: 'val', f: '9*x**9 - 2*x**6 + 12*x**3', x: 1 }, { work: '$f(1) = 9 - 2 + 12 = 19$' })],
    'F(x) = 9x¹⁰/10 − 2x⁷/7 + 3x⁴ + C.');
  add('4.8', 3, 'antider', 2, 'Find the most general antiderivative: $f(x) = (x + 3)(4x - 6)$.', [
    D('Expand first: $f(x)$ =', 'same', { f: '(x + 3)*(4*x - 6)' }, [['$4x^2 + 6x - 18$', '4*x**2 + 6*x - 18'], ['$4x^2 - 6x - 18$', '4*x**2 - 6*x - 18', 'Middle term: 12x − 6x = +6x.'], ['$4x^2 - 18$', '4*x**2 - 18', 'Do not drop the middle term.']], { work: '$f(x) = 4x^2 + 6x - 18$' }),
    D('$F(x)$ =', 'anti', { f: '(x + 3)*(4*x - 6)' }, [['$\\frac{4}{3}x^3 + 3x^2 - 18x + C$', '4/3*x**3 + 3*x**2 - 18*x'], ['$\\left(\\frac{x^2}{2} + 3x\\right)\\left(2x^2 - 6x\\right) + C$', '(x**2/2 + 3*x)*(2*x**2 - 6*x)', 'You cannot antidifferentiate a product factor by factor: expand first.'], ['$\\frac{4}{3}x^3 + 6x^2 - 18x + C$', '4/3*x**3 + 6*x**2 - 18*x', '∫6x dx = 3x².']], { hints: AH, work: '$F = \\frac{4}{3}x^3 + 3x^2 - 18x + C$' })],
    'F(x) = 4x³/3 + 3x² − 18x + C.');
  add('4.8', 4, 'antider', 2, 'Find the most general antiderivative: $f(x) = 7x^{1/4} - 3x^{3/4}$.', [
    D('$F(x)$ =', 'anti', { f: '7*x**(1/4) - 3*x**(3/4)' }, [['$\\frac{28}{5}x^{5/4} - \\frac{12}{7}x^{7/4} + C$', '28/5*x**(5/4) - 12/7*x**(7/4)'], ['$\\frac{35}{4}x^{5/4} - \\frac{21}{4}x^{7/4} + C$', '35/4*x**(5/4) - 21/4*x**(7/4)', 'Dividing by 5/4 means multiplying by 4/5.'], ['$\\frac{7}{4}x^{-3/4} - \\frac{9}{4}x^{-1/4} + C$', '7/4*x**(-3/4) - 9/4*x**(-1/4)', 'That is the derivative.']], { hints: AH, work: '$7\\cdot\\frac{4}{5}x^{5/4} - 3\\cdot\\frac{4}{7}x^{7/4} + C$' }),
    N('Take $C = 0$ (so $F(0) = 0$). Then $F(1)$ = ?', '136/35', { t: 'int', f: '7*x**(1/4) - 3*x**(3/4)', a: 0, b: 1 }, { traps: [[4, 'That is f(1) = 7 − 3, not F(1).']], work: '$\\frac{196 - 60}{35} = \\frac{136}{35}$' })],
    'F(x) = (28/5)x^(5/4) − (12/7)x^(7/4) + C.');
  add('4.8', 6, 'antider', 2, 'Find the most general antiderivative: $g(x) = \\frac{7 - 6x^3 + 2x^6}{x^6}$.', [
    D('Divide first: $g(x)$ =', 'same', { f: '(7 - 6*x**3 + 2*x**6)/x**6' }, [['$7x^{-6} - 6x^{-3} + 2$', '7*x**(-6) - 6*x**(-3) + 2'], ['$7x^{-6} - 6x^{-2} + 2$', '7*x**(-6) - 6*x**(-2) + 2', 'x³/x⁶ = x^(−3).'], ['$7 - 6x^{-3} + 2$', '7 - 6*x**(-3) + 2', 'Every term is divided by x⁶.']], { work: '$g = 7x^{-6} - 6x^{-3} + 2$' }),
    D('$G(x)$ =', 'anti', { f: '(7 - 6*x**3 + 2*x**6)/x**6' }, [['$-\\frac{7}{5x^5} + \\frac{3}{x^2} + 2x + C$', '-7/(5*x**5) + 3/x**2 + 2*x'], ['$\\frac{7}{5x^5} - \\frac{3}{x^2} + 2x + C$', '7/(5*x**5) - 3/x**2 + 2*x', 'Dividing by the negative exponents −5 and −2 flips the signs.'], ['$-\\frac{7}{7x^7} + \\frac{6}{4x^4} + 2x + C$', '-1/x**7 + 3/(2*x**4) + 2*x', 'Raise the exponent by one: −6 → −5, not −7.']], { hints: AH, work: '$\\frac{7x^{-5}}{-5} - \\frac{6x^{-2}}{-2} + 2x + C$' })],
    'G(x) = −7/(5x⁵) + 3/x² + 2x + C.');
  add('4.8', 7, 'antider', 1, 'Find the most general antiderivative: $f(x) = 3e^x + 8\\sec^2 x$.', [
    D('$F(x)$ =', 'anti', { f: '3*exp(x) + 8/cos(x)**2', xs: [-1.2, -0.7, -0.2, 0.3, 0.8, 1.3] }, [['$3e^x + 8\\tan x + C$', '3*exp(x) + 8*tan(x)'], ['$3e^x + 8\\sec x\\tan x + C$', '3*exp(x) + 8*tan(x)/cos(x)', '(tan x)′ = sec² x, so ∫sec² x dx = tan x.'], ['$3xe^{x-1} + 8\\tan x + C$', '3*x*exp(x - 1) + 8*tan(x)', 'eˣ is its own antiderivative; the power rule does not apply to eˣ.']], { hints: ['Which function has derivative sec² x? Which has derivative eˣ?'], work: '$F = 3e^x + 8\\tan x + C$' }),
    N('The antiderivative with $F(0) = 0$ has $C$ = ?', -3, { t: 'ivpC', F0: '3*exp(x) + 8*tan(x)', f: '3*exp(x) + 8/cos(x)**2', x0: 0, y0: 0 }, { traps: [[0, '3e⁰ + 8 tan 0 = 3, so C = −3.'], [3, 'F(0) = 3 + C = 0 gives C = −3.']], work: '$3e^0 + 8\\tan 0 + C = 0 \\Rightarrow C = -3$' })],
    'F(x) = 3eˣ + 8 tan x + C.');
  add('4.8', 8, 'antider', 1, 'Find the most general antiderivative: $f(x) = 5e^x + 6\\sec^2 x$.', [
    M('$\\sec^2 x$ is the derivative of', [['$\\tan x$'], ['$\\sec x$', '(sec x)′ = sec x tan x.'], ['$\\frac{\\sec^3 x}{3}$', 'The power rule does not work on trig functions this way.']], { pace: 'recall', work: '$(\\tan x)\' = \\sec^2 x$' }),
    D('$F(x)$ =', 'anti', { f: '5*exp(x) + 6/cos(x)**2', xs: [-1.2, -0.7, -0.2, 0.3, 0.8, 1.3] }, [['$5e^x + 6\\tan x + C$', '5*exp(x) + 6*tan(x)'], ['$5e^x + 6\\sec x + C$', '5*exp(x) + 6/cos(x)', '∫sec² x dx = tan x.'], ['$5e^x + 12\\sec^2 x\\tan x + C$', '5*exp(x) + 12*tan(x)/cos(x)**2', 'That differentiates sec² x.']], { work: '$F = 5e^x + 6\\tan x + C$' })],
    'F(x) = 5eˣ + 6 tan x + C.');

  // ================================================ 4.6 Optimization ================================================
  add('4.6', 1, 'optim', 1, 'Find the dimensions of a rectangle with perimeter 64 m whose area is as large as possible.', [
    M('Use the constraint $2l + 2w = 64$ to write the area in one variable:', [['$A = w(32 - w) = 32w - w^2$'], ['$A = w(64 - w)$', '2l + 2w = 64 gives l = 32 − w.'], ['$A = 2l + 2w$', 'That is the perimeter.']], { work: '$l = 32 - w,\\ A = 32w - w^2$' }),
    N('$A\'(w) = 32 - 2w = 0$: $w$ = ? (m)', 16, { t: 'argmax', f: 'x*(32 - x)', a: 0, b: 32 }, { traps: [[32, 'Solve 32 − 2w = 0.']], work: '$w = 16$' }),
    N('$l = 32 - w$ = ? (m)', 16, { t: 'expr', e: '32 - 16' }, { work: '$l = 16$: a 16 m by 16 m square' }),
    M('$A\'\' = -2 < 0$, so $w = 16$ gives', [['the absolute maximum'], ['a minimum', 'A″ < 0: concave down, a maximum.']], { verify: { t: 'd2sign', f: 'x*(32 - x)', x: 16 }, vans: '−', work: '$A\'\' = -2 < 0$' })],
    '16 m by 16 m.');
  add('4.6', 2, 'optim', 2, 'An open box is made from a 3 ft by 3 ft square of cardboard by cutting a square of side $x$ from each corner and folding up the sides. Find the largest volume.', [
    M('With base side $y$, the volume is $V = xy^2$. The cardboard gives', [['$y = 3 - 2x$'], ['$y = 3 - x$', 'A square is cut from BOTH ends of each side.'], ['$y = 3 - 4x$', 'Each side loses two squares, 2x in all.']], { work: '$y = 3 - 2x$' }),
    D('$V(x)$ =', 'same', { f: 'x*(3 - 2*x)**2' }, [['$x(3 - 2x)^2$', 'x*(3 - 2*x)**2'], ['$x^2(3 - 2x)$', 'x**2*(3 - 2*x)', 'V = (height)(base side)² = x·y².'], ['$(3 - 2x)^3$', '(3 - 2*x)**3', 'The height is x.']], { work: '$V = x(3 - 2x)^2$' }),
    N('$V\'(x) = (3 - 2x)(3 - 6x) = 0$ inside $(0, \\frac{3}{2})$: $x$ = ? (ft)', '1/2', { t: 'argmax', f: 'x*(3 - 2*x)**2', a: 0, b: 1.5 }, { traps: [['3/2', 'x = 3/2 gives a box with no base (V = 0).']], work: '$x = \\frac{1}{2}$' }),
    N('Largest volume = ? (ft³)', 2, { t: 'absmax', f: 'x*(3 - 2*x)**2', a: 0, b: 1.5 }, { work: '$V = \\frac{1}{2}(2)^2 = 2$ ft³' })],
    '2 ft³ (cut x = 1/2 ft).');
  add('4.6', 3, 'optim', 3, 'A rectangular container without a lid must hold 10 m³. The base is twice as long as it is wide. Base material costs 15 dollars per m², side material 9 dollars per m². Find the cost of the cheapest container.', [
    M('Width $w$, length $2w$, height $h$: volume gives', [['$h = \\frac{5}{w^2}$'], ['$h = \\frac{10}{w^2}$', 'The base area is w·2w = 2w².'], ['$h = \\frac{10}{3w}$', 'Volume = length × width × height = 2w²h.']], { work: '$2w^2h = 10 \\Rightarrow h = \\frac{5}{w^2}$' }),
    D('Cost $C(w)$ =', 'same', { f: '15*2*x**2 + 9*(2*(2*x*5/x**2) + 2*(x*5/x**2))' }, [['$30w^2 + \\frac{270}{w}$', '30*x**2 + 270/x'], ['$30w^2 + \\frac{180}{w}$', '30*x**2 + 180/x', 'Four sides: two are 2w by h and two are w by h: area 6wh.'], ['$45w^2 + \\frac{270}{w}$', '45*x**2 + 270/x', 'No lid: only the base costs 15 dollars per m².']], { work: '$C = 15(2w^2) + 9(6wh) = 30w^2 + \\frac{270}{w}$' }),
    X('$C\'(w) = 60w - \\frac{270}{w^2} = 0$: $w$ ≈ ? (m)', 'Math.cbrt(4.5)', '≈ 1.651', 0.002, { t: 'argmin', f: '30*x**2 + 270/x', a: 0.5, b: 5 }, { work: '$w^3 = 4.5,\\ w \\approx 1.651$' }),
    X('Least cost ≈ ? (dollars, to the cent)', '30*Math.cbrt(4.5)**2 + 270/Math.cbrt(4.5)', '≈ 245.31', 0.011, { t: 'absmin', f: '30*x**2 + 270/x', a: 0.5, b: 5 }, { work: 'Least cost $C(\\sqrt[3]{4.5}) \\approx 245.31$ dollars (WebAssign also took 245.32)' })],
    'About 245.31 dollars.');
  add('4.6', 4, 'optim', 2, 'At which points on $y = 1 + 40x^3 - 3x^5$ does the tangent line have the largest slope?', [
    D('The slope is $m(x) = y\'$ =', 'deriv', { f: '1 + 40*x**3 - 3*x**5' }, [['$120x^2 - 15x^4$', '120*x**2 - 15*x**4'], ['$120x^2 - 15x^4 + 1$', '120*x**2 - 15*x**4 + 1', 'The 1 differentiates to 0.'], ['$40x^2 - 3x^4$', '40*x**2 - 3*x**4', 'Bring the exponents down.']], { work: '$m(x) = 120x^2 - 15x^4$' }),
    M('Maximise $m$: $m\'(x) = 240x - 60x^3 = 60x(4 - x^2) = 0$. The maxima of $m$ are at', [['$x = \\pm 2$'], ['$x = 0$', 'm(0) = 0 is a minimum of the slope.'], ['$x = \\pm 4$', '4 − x² = 0 gives x = ±2.']], { vall: [[{ t: 'argmax', f: '120*x**2 - 15*x**4', a: 0, b: 4 }, 2], [{ t: 'argmax', f: '120*x**2 - 15*x**4', a: -4, b: 0 }, -2]], work: '$x = \\pm 2$ (slope 240)' }),
    N('$y(-2)$ = ?', -223, { t: 'val', f: '1 + 40*x**3 - 3*x**5', x: -2 }, { work: '$y(-2) = 1 - 320 + 96 = -223$' }),
    N('$y(2)$ = ?', 225, { t: 'val', f: '1 + 40*x**3 - 3*x**5', x: 2 }, { work: '$y(2) = 1 + 320 - 96 = 225$' })],
    '(−2, −223) and (2, 225).');

  // ================================================ 4.5 L'Hôpital ================================================
  add('4.5', 1, 'lhop', 1, 'Given $f, g \\to 0$, $h \\to 1$, $p, q \\to \\infty$ as $x \\to a$: which of these are indeterminate forms?', [
    M('$\\lim \\frac{f(x)}{g(x)}$ (form 0/0):', [['indeterminate'], ['0', '0/0 can be anything: indeterminate.'], ['1', '0/0 can be anything.']], { pace: 'recall' }),
    M('$\\lim \\frac{f(x)}{p(x)}$ (form 0/∞):', [['0'], ['indeterminate', '0/∞ is not indeterminate: a tiny number over a huge one goes to 0.']], { pace: 'recall' }),
    M('$\\lim \\frac{h(x)}{p(x)}$ (form 1/∞):', [['0'], ['indeterminate', '1/∞ → 0.'], ['1', 'The bottom grows without bound.']], { pace: 'recall' }),
    M('$\\lim \\frac{p(x)}{q(x)}$ (form ∞/∞):', [['indeterminate'], ['1', '∞/∞ can be anything.'], ['0', '∞/∞ can be anything.']], { pace: 'recall' })],
    '(a) indeterminate (b) 0 (c) 0 (d) indeterminate.');
  add('4.5', 2, 'lhop', 1, 'Evaluate $\\lim_{x \\to 3}\\frac{x^2 - 9}{x^2 - 3x}$.', [
    M('Form at $x = 3$:', [['0/0'], ['18/0', '9 − 9 = 0 on top.']], { work: '$\\frac{0}{0}$' }),
    N('L’Hôpital: $\\frac{2x}{2x - 3}$ at $x = 3$ = ?', 2, { t: 'lim', f: '(x**2 - 9)/(x**2 - 3*x)', x: 3 }, { work: '$\\frac{6}{3} = 2$' })],
    '2.');
  add('4.5', 3, 'lhop', 1, 'Evaluate $\\lim_{x \\to 6}\\frac{x^2 - 36}{x^2 - 6x}$.', [
    M('Form at $x = 6$:', [['0/0'], ['72/0', '36 − 36 = 0 on top.']], { work: '$\\frac{0}{0}$' }),
    M('Factor (or use L’Hôpital):', [['$\\frac{(x - 6)(x + 6)}{x(x - 6)} = \\frac{x + 6}{x}$'], ['$\\frac{(x - 6)^2}{x(x - 6)}$', 'x² − 36 = (x − 6)(x + 6).']], { work: '$\\frac{x + 6}{x}$' }),
    N('Limit = ?', 2, { t: 'lim', f: '(x**2 - 36)/(x**2 - 6*x)', x: 6 }, { work: '$\\frac{12}{6} = 2$' })],
    '2.');
  add('4.5', 4, 'lhop', 2, 'Find $\\lim_{x \\to (\\pi/2)^+}\\frac{\\cos x}{1 - \\sin x}$.', [
    M('Form:', [['0/0'], ['1/0', 'cos(π/2) = 0.']], { work: '$\\frac{0}{0}$' }),
    D('L’Hôpital: top′ over bottom′ =', 'same', { f: '(-sin(x))/(-cos(x))' }, [['$\\frac{-\\sin x}{-\\cos x} = \\tan x$', 'tan(x)'], ['$\\frac{-\\sin x}{\\cos x}$', '-sin(x)/cos(x)', '(1 − sin x)′ = −cos x.'], ['$\\cot x$', '1/tan(x)', 'sin/cos = tan.']], { work: '$\\frac{-\\sin x}{-\\cos x} = \\tan x$' }),
    M('As $x \\to (\\pi/2)^+$, $\\tan x \\to$', [['$-\\infty$'], ['$+\\infty$', 'Just past π/2 (2nd quadrant) tan x is negative.'], ['1', 'tan blows up at π/2.']], { verify: { t: 'lim', f: 'cos(x)/(1 - sin(x))', x: 'pi/2', dir: '+' }, vans: '-oo', work: 'Just past $\\frac{\\pi}{2}$, $\\tan x \\to -\\infty$, so the limit is $-\\infty$' })],
    '−∞.');
  add('4.5', 5, 'lhop', 2, 'Evaluate $\\lim_{x \\to 0}\\frac{\\sin 5x}{\\tan 6x}$.', [
    M('Form at $x = 0$:', [['0/0'], ['5/6 already', 'Plug in: sin 0 / tan 0 = 0/0.']], { work: '$\\frac{0}{0}$' }),
    D('L’Hôpital: top′ over bottom′ =', 'same', { f: '5*cos(5*x)*cos(6*x)**2/6' }, [['$\\frac{5\\cos 5x}{6\\sec^2 6x}$', '5*cos(5*x)/(6/cos(6*x)**2)'], ['$\\frac{\\cos 5x}{\\sec^2 6x}$', 'cos(5*x)/(1/cos(6*x)**2)', 'Chain rule: the 5 and the 6 come out.'], ['$\\frac{5\\cos 5x}{6\\sec 6x\\tan 6x}$', '5*cos(5*x)/(6*tan(6*x)/cos(6*x))', '(tan u)′ = sec² u.']], { work: '$\\frac{5\\cos 5x}{6\\sec^2 6x}$' }),
    N('Limit = ?', '5/6', { t: 'lim', f: 'sin(5*x)/tan(6*x)', x: 0 }, { traps: [['6/5', 'Top over bottom: 5/6.']], work: '$\\frac{5 \\cdot 1}{6 \\cdot 1} = \\frac{5}{6}$' })],
    '5/6.');
  add('4.5', 6, 'lhop', 1, 'Evaluate $\\lim_{t \\to 0}\\frac{e^{2t} - 1}{t}$.', [
    M('Form at $t = 0$:', [['0/0'], ['1/0', 'e⁰ − 1 = 0.']], { work: '$\\frac{0}{0}$' }),
    N('L’Hôpital: $\\frac{2e^{2t}}{1}$ at $t = 0$ = ?', 2, { t: 'lim', f: '(exp(2*x) - 1)/x', x: 0 }, { traps: [[1, 'Chain rule: (e^(2t))′ = 2e^(2t).']], work: '$2e^0 = 2$' })],
    '2.');
  add('4.5', 7, 'lhop', 2, 'Find $\\lim_{x \\to \\infty}\\frac{\\ln(3x)}{\\sqrt{3x}}$.', [
    M('Form:', [['∞/∞'], ['0/0', 'Both grow without bound.']], { work: '$\\frac{\\infty}{\\infty}$' }),
    D('L’Hôpital: top′ over bottom′ simplifies to', 'same', { f: '(1/x)/(3/(2*sqrt(3*x)))' }, [['$\\frac{2}{\\sqrt{3x}}$', '2/sqrt(3*x)'], ['$\\frac{2\\sqrt{3x}}{3}$', '2*sqrt(3*x)/3', '(1/x) ÷ (3/(2√(3x))) = 2√(3x)/(3x) = 2/√(3x).'], ['$\\frac{1}{3x}$', '1/(3*x)', '(√(3x))′ = 3/(2√(3x)).']], { work: '$\\frac{1/x}{3/(2\\sqrt{3x})} = \\frac{2}{\\sqrt{3x}}$' }),
    N('Limit = ?', 0, { t: 'lim', f: 'log(3*x)/sqrt(3*x)', x: 'oo' }, { work: '$\\frac{2}{\\sqrt{3x}} \\to 0$' })],
    '0.');
  add('4.5', 8, 'lhop', 2, 'Find $\\lim_{x \\to \\infty}\\frac{(\\ln x)^2}{6x}$.', [
    D('First L’Hôpital step: $\\frac{2\\ln x \\cdot \\frac{1}{x}}{6}$ =', 'same', { f: '2*log(x)*(1/x)/6' }, [['$\\frac{\\ln x}{3x}$', 'log(x)/(3*x)'], ['$\\frac{\\ln x}{3}$', 'log(x)/3', 'Keep the 1/x from the chain rule.'], ['$\\frac{2\\ln x}{6}$', '2*log(x)/6', 'Chain rule: (ln x)′ = 1/x.']], { work: '$\\frac{\\ln x}{3x}$: still ∞/∞' }),
    M('Second step: $\\frac{1/x}{3} = \\frac{1}{3x}$. So the limit is', [['0'], ['∞', '1/(3x) → 0.'], ['1/3', '1/(3x), not 1/3.']], { verify: { t: 'lim', f: 'log(x)**2/(6*x)', x: 'oo' }, vans: 0, work: '$\\frac{1}{3x} \\to 0$' })],
    '0.');
  add('4.5', 9, 'lhop', 2, 'Find $\\lim_{x \\to 0}\\frac{\\sqrt{1 + 2x} - \\sqrt{1 - 10x}}{x}$.', [
    M('Form at $x = 0$:', [['0/0'], ['2/0', '√1 − √1 = 0.']], { work: '$\\frac{0}{0}$' }),
    D('L’Hôpital: top′ =', 'deriv', { f: 'sqrt(1 + 2*x) - sqrt(1 - 10*x)', xs: [-0.08, -0.04, 0.01, 0.05, 0.09] }, [['$\\frac{1}{\\sqrt{1 + 2x}} + \\frac{5}{\\sqrt{1 - 10x}}$', '1/sqrt(1 + 2*x) + 5/sqrt(1 - 10*x)'], ['$\\frac{1}{\\sqrt{1 + 2x}} - \\frac{5}{\\sqrt{1 - 10x}}$', '1/sqrt(1 + 2*x) - 5/sqrt(1 - 10*x)', 'The chain factor −10 turns − into +.'], ['$\\frac{1}{2\\sqrt{1 + 2x}} + \\frac{1}{2\\sqrt{1 - 10x}}$', '1/(2*sqrt(1 + 2*x)) + 1/(2*sqrt(1 - 10*x))', 'Chain rule: times 2 and times −10.']], { work: '$\\frac{2}{2\\sqrt{1+2x}} + \\frac{10}{2\\sqrt{1-10x}}$' }),
    N('Limit = ?', 6, { t: 'lim', f: '(sqrt(1 + 2*x) - sqrt(1 - 10*x))/x', x: 0 }, { traps: [[-4, 'That drops the chain-rule sign: −(−10) = +10.']], work: '$1 + 5 = 6$' })],
    '6.');

  // ================================================ 4.3 Shapes of curves ================================================
  var f431 = '4*x**3 + 9*x**2 - 54*x + 4';
  add('4.3', 1, 'shapes', 2, 'For $f(x) = 4x^3 + 9x^2 - 54x + 4$: where is $f$ increasing/decreasing, what are its local extreme values, and where is it concave up/down?', [
    D('$f\'(x)$ =', 'deriv', { f: f431 }, [['$12x^2 + 18x - 54 = 6(2x - 3)(x + 3)$', '12*x**2 + 18*x - 54'], ['$12x^2 + 9x - 54$', '12*x**2 + 9*x - 54', '(9x²)′ = 18x.'], ['$4x^2 + 18x - 54$', '4*x**2 + 18*x - 54', '(4x³)′ = 12x².']], { work: '$f\'(x) = 6(2x - 3)(x + 3)$: CN $-3, \\frac{3}{2}$' }),
    chart('Sign chart for $f\'$:', f431, [-3, 1.5], ['+', '−', '+'], { work: 'Increasing $(-\\infty, -3) \\cup (\\frac{3}{2}, \\infty)$; decreasing $(-3, \\frac{3}{2})$' }),
    N('Local MAX value $f(-3)$ = ?', 139, { t: 'val', f: f431, x: -3 }, { work: 'Local max $139$' }),
    N('Local MIN value $f(\\frac{3}{2})$ = ?', '-173/4', { t: 'val', f: f431, x: 1.5 }, { work: 'Local min $-\\frac{173}{4}$' }),
    N('$f\'\'(x) = 24x + 18 = 0$: inflection x = ?', '-3/4', { t: 'infl', f: f431, x: -0.75 }, { work: 'IP x $= -\\frac{3}{4}$' }),
    N('Inflection y $= f(-\\frac{3}{4})$ = ?', '383/8', { t: 'val', f: f431, x: -0.75 }, { work: 'IP $\\left(-\\frac{3}{4}, \\frac{383}{8}\\right)$; concave down $(-\\infty, -\\frac{3}{4})$, up $(-\\frac{3}{4}, \\infty)$' })],
    'Inc (−∞, −3) ∪ (3/2, ∞), dec (−3, 3/2); max 139, min −173/4; IP (−3/4, 383/8).');
  var f432 = '3*cos(x)**2 - 6*sin(x)';
  add('4.3', 2, 'shapes', 3, 'For $f(x) = 3\\cos^2 x - 6\\sin x$ on $[0, 2\\pi]$: increasing/decreasing, local extreme values, inflection points, concavity.', [
    D('$f\'(x)$ =', 'deriv', { f: f432 }, [['$-6\\cos x(\\sin x + 1)$', '-6*cos(x)*(sin(x) + 1)'], ['$6\\cos x\\sin x - 6\\cos x$', '6*cos(x)*sin(x) - 6*cos(x)', '(cos² x)′ = 2cos x·(−sin x): a minus sign.'], ['$-6\\sin x - 6\\cos x$', '-6*sin(x) - 6*cos(x)', 'Chain rule on cos² x: 2cos x·(−sin x).']], { work: '$f\' = -6\\cos x\\sin x - 6\\cos x = -6\\cos x(\\sin x + 1)$: zero at $\\frac{\\pi}{2}, \\frac{3\\pi}{2}$' }),
    M('$f$ is increasing on', [['$\\left(\\frac{\\pi}{2}, \\frac{3\\pi}{2}\\right)$'], ['$\\left(0, \\frac{\\pi}{2}\\right) \\cup \\left(\\frac{3\\pi}{2}, 2\\pi\\right)$', 'There cos x > 0, so f′ = −6cos x(sin x + 1) < 0: decreasing.'], ['$(0, \\pi)$', 'Test x = π/4: f′ < 0.']], { vall: [[{ t: 'dsign', f: f432, x: 'pi' }, '+'], [{ t: 'dsign', f: f432, x: 'pi/4' }, '−'], [{ t: 'dsign', f: f432, x: '7*pi/4' }, '−']], work: 'Increasing $\\left(\\frac{\\pi}{2}, \\frac{3\\pi}{2}\\right)$, decreasing on the rest' }),
    N('Local MIN value $f(\\frac{\\pi}{2})$ = ?', -6, { t: 'val', f: f432, x: 'pi/2' }, { work: 'Local min $f(\\frac{\\pi}{2}) = -6$' }),
    N('Local MAX value $f(\\frac{3\\pi}{2})$ = ?', 6, { t: 'val', f: f432, x: '3*pi/2' }, { work: 'Local max $f(\\frac{3\\pi}{2}) = 6$' }),
    M('$f\'\' = 6(2\\sin x - 1)(\\sin x + 1)$. Inflection points at', [['$x = \\frac{\\pi}{6}$ and $x = \\frac{5\\pi}{6}$'], ['$x = \\frac{\\pi}{6}, \\frac{5\\pi}{6}, \\frac{3\\pi}{2}$', 'At 3π/2, sin x + 1 ≥ 0 does not change sign: no inflection.'], ['$x = \\frac{\\pi}{3}, \\frac{2\\pi}{3}$', 'sin x = 1/2 at π/6 and 5π/6.']], { vall: [[{ t: 'infl', f: f432, x: 'pi/6' }, Math.PI / 6], [{ t: 'infl', f: f432, x: '5*pi/6' }, 5 * Math.PI / 6]], work: 'IPs at $\\frac{\\pi}{6}, \\frac{5\\pi}{6}$' }),
    N('$f(\\frac{\\pi}{6})$ (the y of both inflection points) = ?', '-3/4', { t: 'val', f: f432, x: 'pi/6' }, { work: '$3 \\cdot \\frac{3}{4} - 6 \\cdot \\frac{1}{2} = -\\frac{3}{4}$; concave up $\\left(\\frac{\\pi}{6}, \\frac{5\\pi}{6}\\right)$' })],
    'Inc (π/2, 3π/2); min −6, max 6; IPs (π/6, −3/4), (5π/6, −3/4); CU (π/6, 5π/6).');
  var f433 = '5 + 3*x - x**3';
  add('4.3', 3, 'shapes', 2, 'For $f(x) = 5 + 3x - x^3$: intervals of increase/decrease, local extreme values, concavity and inflection point.', [
    D('$f\'(x)$ =', 'deriv', { f: f433 }, [['$3 - 3x^2 = 3(1 - x)(1 + x)$', '3 - 3*x**2'], ['$5 + 3 - 3x^2$', '8 - 3*x**2', 'The 5 differentiates to 0.'], ['$3 - x^2$', '3 - x**2', '(x³)′ = 3x².']], { work: '$f\' = 3(1 - x)(1 + x)$' }),
    chart('Sign chart for $f\'$:', f433, [-1, 1], ['−', '+', '−'], { work: 'Increasing $(-1, 1)$; decreasing $(-\\infty, -1) \\cup (1, \\infty)$' }),
    N('Local MAX value = ?', 7, { t: 'val', f: f433, x: 1 }, { work: 'Local max $f(1) = 7$' }),
    N('Local MIN value = ?', 3, { t: 'val', f: f433, x: -1 }, { work: 'Local min $f(-1) = 3$' }),
    chart('$f\'\'(x) = -6x$. Concavity chart:', f433, [0], ['+', '−'], { second: true, work: 'Concave up $(-\\infty, 0)$, down $(0, \\infty)$; IP $(0, 5)$' }),
    N('Inflection point y $= f(0)$ = ?', 5, { t: 'val', f: f433, x: 0 }, { work: 'IP $(0, 5)$' })],
    'Inc (−1, 1); max 7, min 3; CU (−∞, 0), CD (0, ∞); IP (0, 5).');
  var g434 = '220 + 8*x**3 + x**4';
  add('4.3', 4, 'shapes', 3, 'For $g(x) = 220 + 8x^3 + x^4$: intervals of increase/decrease, local extreme values, inflection points, concavity.', [
    D('$g\'(x)$ =', 'deriv', { f: g434 }, [['$4x^2(x + 6)$', '4*x**2*(x + 6)'], ['$24x^2 + 4x^3 + 220$', '24*x**2 + 4*x**3 + 220', 'The constant 220 differentiates to 0.'], ['$8x^2 + 4x^3$', '8*x**2 + 4*x**3', '(8x³)′ = 24x².']], { work: '$g\' = 4x^3 + 24x^2 = 4x^2(x + 6)$: CN $-6, 0$' }),
    chart('Sign chart for $g\'$:', g434, [-6, 0], ['−', '+', '+'], { notes: [null, null, 'g′ is + on both sides of 0: x = 0 is a critical number but not an extreme'], work: 'Decreasing $(-\\infty, -6)$; increasing $(-6, \\infty)$' }),
    N('Local MIN value $g(-6)$ = ?', -212, { t: 'val', f: g434, x: -6 }, { work: 'Local min $-212$; no local max' }),
    chart('$g\'\'(x) = 12x(x + 4)$. Concavity chart:', g434, [-4, 0], ['+', '−', '+'], { second: true, work: 'CU $(-\\infty, -4) \\cup (0, \\infty)$; CD $(-4, 0)$' }),
    N('Inflection point at $x = -4$: $g(-4)$ = ?', -36, { t: 'val', f: g434, x: -4 }, { work: 'IPs $(-4, -36)$ and $(0, 220)$' }),
    N('Inflection point at $x = 0$: $g(0)$ = ?', 220, { t: 'val', f: g434, x: 0 }, { work: '$g(0) = 220$' })],
    'Dec (−∞, −6), inc (−6, ∞); local min −212; IPs (−4, −36), (0, 220); CU (−∞, −4) ∪ (0, ∞).');

  // ================================================ 4.2 Max and min ================================================
  var g421 = { x: [-1, 8], y: [-1, 6], name: 'f', alt: 'Graph: from a solid point (0, 2) up to an open circle (1, 4), down to (2, 2), up to (4, 5), down to (5, 3), up to a solid point (6, 4); a solid dot (1, 3); a second piece from an open circle (6, 3) down to an open circle (7, 1).',
    p: [{ pts: [[0, 2], [1, 4], [2, 2], [4, 5], [5, 3], [6, 4]] }, { pts: [[6, 3], [7, 1]] }], o: [[1, 4], [6, 3], [7, 1]], c: [[1, 3]] };
  add('4.2', 1, 'maxmin', 2, 'Use the graph to state the absolute and local maximum and minimum VALUES of the function. ' + GR(g421), [
    M('Absolute maximum value:', [['5'], ['does not exist', 'f(4) = 5 is attained and nothing is higher.'], ['4', 'f(4) = 5 is higher.']], { verify: { t: 'gext', g: g421, kind: 'absmax' }, vans: [5], work: 'Abs max $5$ (at $x = 4$)' }),
    M('Absolute minimum value:', [['does not exist'], ['1', 'The point (7, 1) is an open circle: the function never takes the value 1.'], ['2', 'Near x = 7 the values drop below 2.']], { verify: { t: 'gext', g: g421, kind: 'absmin' }, vans: 'dne', work: 'Abs min: none (the open circle at $(7, 1)$)' }),
    M('Local maximum values:', [['5 and 4'], ['5 only', 'f(6) = 4 is higher than the values next to it: a local max too.'], ['5, 4 and 4 (at x = 1)', 'At x = 1 the value is the dot, 3: lower than its neighbours.']], { verify: { t: 'gext', g: g421, kind: 'locmax' }, vans: [4, 5], work: 'Local max values $5$ (x = 4) and $4$ (x = 6)' }),
    M('Local minimum values:', [['2 and 3'], ['2 only', 'f(5) = 3 is lower than its neighbours.'], ['1 and 2', '1 is never attained.']], { verify: { t: 'gext', g: g421, kind: 'locmin' }, vans: [2, 3], work: 'Local min values $2$ (x = 2) and $3$ (x = 5, and the dot at x = 1)' })],
    'Abs max 5; abs min none; local max 5, 4; local min 2, 3.');
  add('4.2', 2, 'maxmin', 1, 'Find the critical numbers of $f(x) = x^3 + 6x^2 - 135x$.', [
    D('$f\'(x)$ =', 'deriv', { f: 'x**3 + 6*x**2 - 135*x' }, [['$3x^2 + 12x - 135 = 3(x + 9)(x - 5)$', '3*x**2 + 12*x - 135'], ['$3x^2 + 6x - 135$', '3*x**2 + 6*x - 135', '(6x²)′ = 12x.']], { work: '$f\' = 3(x + 9)(x - 5)$' }),
    N('Smaller critical number:', -9, { t: 'crit', f: 'x**3 + 6*x**2 - 135*x', x: -9 }, { traps: [[9, 'x + 9 = 0 gives x = −9.']], work: '$x = -9$' }),
    N('Larger critical number:', 5, { t: 'crit', f: 'x**3 + 6*x**2 - 135*x', x: 5 }, { work: '$x = 5$' })],
    'x = −9, 5.');
  add('4.2', 3, 'maxmin', 1, 'Find the critical numbers of $f(x) = x^3 + 6x^2 - 63x$.', [
    D('$f\'(x)$ =', 'deriv', { f: 'x**3 + 6*x**2 - 63*x' }, [['$3x^2 + 12x - 63 = 3(x + 7)(x - 3)$', '3*x**2 + 12*x - 63'], ['$3x^2 + 12x$', '3*x**2 + 12*x', '(63x)′ = 63.']], { work: '$f\' = 3(x + 7)(x - 3)$' }),
    N('Smaller critical number:', -7, { t: 'crit', f: 'x**3 + 6*x**2 - 63*x', x: -7 }, { work: '$x = -7$' }),
    N('Larger critical number:', 3, { t: 'crit', f: 'x**3 + 6*x**2 - 63*x', x: 3 }, { work: '$x = 3$' })],
    'x = −7, 3.');
  add('4.2', 4, 'maxmin', 1, 'Find the critical number of $f(x) = 3x^3 + 3x^2 + x$.', [
    D('$f\'(x)$ =', 'deriv', { f: '3*x**3 + 3*x**2 + x' }, [['$9x^2 + 6x + 1 = (3x + 1)^2$', '9*x**2 + 6*x + 1'], ['$9x^2 + 6x$', '9*x**2 + 6*x', '(x)′ = 1.']], { work: '$f\' = (3x + 1)^2$' }),
    N('Critical number:', '-1/3', { t: 'crit', f: '3*x**3 + 3*x**2 + x', x: -1 / 3 }, { work: '$x = -\\frac{1}{3}$' })],
    'x = −1/3.');
  add('4.2', 5, 'maxmin', 1, 'Find the open intervals on which $g(x) = x^2 - 2x - 168$ is increasing or decreasing.', [
    D('$g\'(x)$ =', 'deriv', { f: 'x**2 - 2*x - 168' }, [['$2x - 2$', '2*x - 2'], ['$2x - 170$', '2*x - 170', 'The constant drops.']], { work: '$g\' = 2x - 2 = 0$ at $x = 1$' }),
    chart('Sign chart for $g\'$:', 'x**2 - 2*x - 168', [1], ['−', '+'], { work: 'Decreasing $(-\\infty, 1)$; increasing $(1, \\infty)$' })],
    'Dec (−∞, 1), inc (1, ∞).');
  add('4.2', 6, 'maxmin', 2, 'Find the open intervals on which $f(x) = x + 2\\sin x$, $0 < x < 2\\pi$, is increasing or decreasing.', [
    D('$f\'(x)$ =', 'deriv', { f: 'x + 2*sin(x)' }, [['$1 + 2\\cos x$', '1 + 2*cos(x)'], ['$1 - 2\\cos x$', '1 - 2*cos(x)', '(sin x)′ = +cos x.']], { work: '$f\' = 1 + 2\\cos x = 0 \\Rightarrow \\cos x = -\\frac{1}{2}$' }),
    X('First critical number (decimals or pi fine):', '2*pi/3', '≈ 2.0944 (= 2π/3)', 0.002, { t: 'crit', f: 'x + 2*sin(x)', x: '2*pi/3' }, { work: '$x = \\frac{2\\pi}{3}$' }),
    X('Second critical number:', '4*pi/3', '≈ 4.1888 (= 4π/3)', 0.002, { t: 'crit', f: 'x + 2*sin(x)', x: '4*pi/3' }, { work: '$x = \\frac{4\\pi}{3}$' }),
    M('$f$ is decreasing on', [['$\\left(\\frac{2\\pi}{3}, \\frac{4\\pi}{3}\\right)$'], ['$\\left(0, \\frac{2\\pi}{3}\\right) \\cup \\left(\\frac{4\\pi}{3}, 2\\pi\\right)$', 'Test x = π/2: f′ = 1 > 0 there, increasing.']], { vall: [[{ t: 'dsign', f: 'x + 2*sin(x)', x: 'pi' }, '−'], [{ t: 'dsign', f: 'x + 2*sin(x)', x: 'pi/2' }, '+'], [{ t: 'dsign', f: 'x + 2*sin(x)', x: '3*pi/2' }, '+']], work: 'Decreasing $\\left(\\frac{2\\pi}{3}, \\frac{4\\pi}{3}\\right)$; increasing on the rest' })],
    'Inc (0, 2π/3) ∪ (4π/3, 2π), dec (2π/3, 4π/3).');
  add('4.2', 7, 'maxmin', 1, 'For $f(x) = -2x^2 + 4x + 9$: critical number, increasing/decreasing, relative extrema (First Derivative Test).', [
    N('$f\'(x) = -4x + 4 = 0$: critical number = ?', 1, { t: 'crit', f: '-2*x**2 + 4*x + 9', x: 1 }, { work: '$x = 1$' }),
    chart('Sign chart for $f\'$:', '-2*x**2 + 4*x + 9', [1], ['+', '−'], { work: 'Increasing $(-\\infty, 1)$, decreasing $(1, \\infty)$' }),
    N('Relative MAX value $f(1)$ = ?', 11, { t: 'val', f: '-2*x**2 + 4*x + 9', x: 1 }, { work: 'Relative max $(1, 11)$; relative min: none' })],
    'CN 1; inc (−∞, 1), dec (1, ∞); relative max (1, 11).');
  add('4.2', 8, 'maxmin', 1, 'For $f(x) = -5x^2 + 10x + 8$: critical number, increasing/decreasing, relative extrema.', [
    D('$f\'(x)$ =', 'deriv', { f: '-5*x**2 + 10*x + 8' }, [['$-10x + 10$', '-10*x + 10'], ['$-10x + 18$', '-10*x + 18', 'The 8 differentiates to 0.']], { work: '$f\' = -10x + 10$' }),
    N('Critical number:', 1, { t: 'crit', f: '-5*x**2 + 10*x + 8', x: 1 }, { work: '$x = 1$' }),
    chart('Sign chart for $f\'$:', '-5*x**2 + 10*x + 8', [1], ['+', '−'], { work: 'Increasing $(-\\infty, 1)$, decreasing $(1, \\infty)$' }),
    N('Relative MAX value $f(1)$ = ?', 13, { t: 'val', f: '-5*x**2 + 10*x + 8', x: 1 }, { work: 'Relative max $(1, 13)$' })],
    'CN 1; relative max (1, 13).');

  // ================================================ 4.1 Related rates ================================================
  add('4.1', 1, 'relrates', 1, 'Each side of a square grows at 6 cm/s. How fast is the area growing when the area is 25 cm²?', [
    N('Side length when $A = 25$:', 5, { t: 'expr', e: 'sqrt(25)' }, { work: '$s = 5$' }),
    N('$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$ = ? (cm²/s)', 60, { t: 'd', f: '(5 + 6*x)**2', x: 0 }, { traps: [[300, 'Use s = 5, not A = 25.'], [12, 'Multiply by s too: 2·5·6.']], work: '$2(5)(6) = 60$ cm²/s' })],
    '60 cm²/s.');
  add('4.1', 2, 'relrates', 1, 'A rectangle\'s length grows at 8 cm/s and its width at 5 cm/s. How fast is the area growing when the length is 8 cm and the width is 6 cm?', [
    M('$\\frac{dA}{dt}$ =', [['$L\\frac{dW}{dt} + W\\frac{dL}{dt}$'], ['$\\frac{dL}{dt}\\cdot\\frac{dW}{dt}$', 'Product rule.']], { work: '$\\frac{dA}{dt} = L\\frac{dW}{dt} + W\\frac{dL}{dt}$' }),
    N('$\\frac{dA}{dt}$ = ? (cm²/s)', 88, { t: 'd', f: '(8 + 8*x)*(6 + 5*x)', x: 0 }, { traps: [[40, 'That multiplies the rates.'], [94, 'Pair each side with the OTHER rate: 8·5 + 6·8.']], work: '$8(5) + 6(8) = 88$ cm²/s' })],
    '88 cm²/s.');
  add('4.1', 3, 'relrates', 1, 'A cylindrical tank of radius 4 m fills with water at 3 m³/min. How fast does the water level rise?', [
    M('$V = \\pi r^2h$ with $r = 4$ fixed:', [['$\\frac{dV}{dt} = 16\\pi\\frac{dh}{dt}$'], ['$\\frac{dV}{dt} = 8\\pi h\\frac{dh}{dt}$', 'r is constant here; only h changes.']], { work: '$V = 16\\pi h$' }),
    X('$\\frac{dh}{dt}$ ≈ ? (m/min)', '3/(16*pi)', '≈ 0.0597', 0.0006, { t: 'd', f: '3*x/(16*pi)', x: 0 }, { work: '$\\frac{dh}{dt} = \\frac{3}{16\\pi} \\approx 0.0597$ m/min' })],
    '3/(16π) ≈ 0.0597 m/min.');
  add('4.1', 4, 'relrates', 1, 'If $x^2 + y^2 = 25$ and $\\frac{dy}{dt} = 8$, find $\\frac{dx}{dt}$ when $y = 3$ (take $x > 0$).', [
    N('$x$ when $y = 3$:', 4, { t: 'expr', e: 'sqrt(25 - 9)' }, { work: '$x = 4$' }),
    N('$2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$: $\\frac{dx}{dt}$ = ?', -6, { t: 'impt', F: 'x**2 + y**2 - 25', x: 4, y: 3, dy: '8' }, { traps: [[6, 'dx/dt = −y(dy/dt)/x: negative.'], ['-32/3', 'Swapped x and y.']], work: '$\\frac{dx}{dt} = -\\frac{3 \\cdot 8}{4} = -6$' })],
    'dx/dt = −6.');
  add('4.1', 5, 'relrates', 2, 'A snowball melts so its surface area decreases at 6 cm²/min. How fast does the diameter decrease when it is 10 cm?', [
    M('Surface area in terms of the diameter $D$:', [['$S = \\pi D^2$'], ['$S = 4\\pi D^2$', 'S = 4πr² with r = D/2 gives πD².'], ['$S = \\frac{4}{3}\\pi D^3$', 'That is a volume formula.']], { work: '$S = 4\\pi(D/2)^2 = \\pi D^2$' }),
    X('Rate the diameter decreases ≈ ? (cm/min)', '3/(10*pi)', '≈ 0.0955', 0.0006, { t: 'd', f: '-sqrt((100*pi - 6*x)/pi)', x: 0 }, { traps: [['3/(40*pi)', 'With S = 4πD² you get 4 times too small: S = πD².']], work: '$-6 = 2\\pi(10)\\frac{dD}{dt} \\Rightarrow \\frac{dD}{dt} = -\\frac{3}{10\\pi}$: decreasing at $\\approx 0.095$ cm/min' })],
    '3/(10π) ≈ 0.095 cm/min.');

  // ================================================ 3.8 Rates of change in the sciences ================================================
  add('3.8', 1, 'posvel', 1, 'A ball rolls down a ramp: $s(t) = 3t + 2t^2$ (m, s). (a) Velocity after 2 s? (b) When is the velocity 45 m/s?', [
    D('$v(t)$ =', 'deriv', { f: '3*x + 2*x**2' }, [['$3 + 4t$', '3 + 4*x'], ['$3 + 2t$', '3 + 2*x', '(2t²)′ = 4t.']], { work: '$v = 3 + 4t$' }),
    N('(a) $v(2)$ = ? (m/s)', 11, { t: 'd', f: '3*x + 2*x**2', x: 2 }, { traps: [[14, 'That is s(2).']], work: '(a) $11$ m/s' }),
    N('(b) $3 + 4t = 45$: $t$ = ? (s)', '21/2', { t: 'val', f: '3 + 4*x - 45', zero: true }, { work: '(b) $t = 10.5$ s' })],
    '(a) 11 m/s (b) 10.5 s.');
  add('3.8', 2, 'power', 1, 'A cube crystal of side $x$ mm has volume $V = x^3$. Find $\\frac{dV}{dx}$ when $x = 4$ mm and say what it means.', [
    N('$V\'(4)$ = ? (mm³/mm)', 48, { t: 'd', f: 'x**3', x: 4 }, { traps: [[64, 'That is V(4).'], [12, '3x² = 3·16.']], work: '$V\'(4) = 3(16) = 48$' }),
    M('$V\'(4)$ is', [['the rate the volume grows with respect to the side length when $x = 4$ mm'], ['the volume when the side is 4 mm', 'That is V(4) = 64.'], ['the rate the side grows with respect to the volume', 'dV/dx is volume per unit of side length.']], { pace: 'recall' })],
    "V′(4) = 48 mm³/mm.");
  add('3.8', 3, 'relrates', 1, 'A ripple spreads at 50 cm/s. How fast is the area inside it growing after 1 s, 4 s and 6 s?', [
    D('With $r = 50t$, $\\frac{dA}{dt}$ =', 'deriv', { f: 'pi*(50*x)**2' }, [['$5000\\pi t$', '5000*pi*x'], ['$100\\pi t$', '100*pi*x', 'Chain rule: 2πr·dr/dt = 2π(50t)(50).'], ['$2500\\pi t^2$', '2500*pi*x**2', 'That is the area itself.']], { work: '$\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt} = 5000\\pi t$' }),
    X('After 1 s (cm²/s; pi fine):', '5000*pi', '≈ 15707.96 (= 5000π)', 1, { t: 'd', f: 'pi*(50*x)**2', x: 1 }, { work: '$5000\\pi$' }),
    X('After 4 s:', '20000*pi', '≈ 62831.85 (= 20000π)', 1, { t: 'd', f: 'pi*(50*x)**2', x: 4 }, { work: '$20000\\pi$' }),
    X('After 6 s:', '30000*pi', '≈ 94247.78 (= 30000π)', 1, { t: 'd', f: 'pi*(50*x)**2', x: 6 }, { work: '$30000\\pi$' })],
    '5000π, 20000π, 30000π cm²/s.');
  add('3.8', 4, 'power', 2, 'A spherical cell has volume $V = \\frac{4}{3}\\pi r^3$ (r in µm). Find the average rate of change of $V$ from $r = 5$ to 8, to 6, and to 5.1, and the instantaneous rate at $r = 5$.', [
    X('Average rate, $r$ from 5 to 8 (one decimal):', '4/3*pi*(512 - 125)/3', '≈ 540.4', 0.06, { t: 'expr', e: '(4/3*pi*8**3 - 4/3*pi*5**3)/3' }, { work: '$\\frac{V(8) - V(5)}{3} \\approx 540.4$' }),
    X('From 5 to 6:', '4/3*pi*(216 - 125)', '≈ 381.2', 0.06, { t: 'expr', e: '(4/3*pi*6**3 - 4/3*pi*5**3)/1' }, { work: '$\\approx 381.2$' }),
    X('From 5 to 5.1:', '4/3*pi*(5.1**3 - 125)/0.1', '≈ 320.5', 0.06, { t: 'expr', e: '(4/3*pi*5.1**3 - 4/3*pi*5**3)/0.1' }, { work: '$\\approx 320.5$' }),
    X('Instantaneous: $V\'(5) = 4\\pi r^2$ ≈ ?', '100*pi', '≈ 314.2 (= 100π)', 0.06, { t: 'd', f: '4/3*pi*x**3', x: 5 }, { work: '$V\'(5) = 100\\pi \\approx 314.2$' })],
    '540.4, 381.2, 320.5; V′(5) = 100π ≈ 314.2 µm³/µm.');
  var V385 = '5500*(1 - x/50)**2';
  add('3.8', 5, 'power', 2, 'A tank drains in 50 min: $V = 5500\\left(1 - \\frac{t}{50}\\right)^2$ gallons. Find the draining rate at 5, 10, 20 and 50 min, and when the flow is fastest and slowest.', [
    D('$V\'(t)$ =', 'deriv', { f: V385 }, [['$-220\\left(1 - \\frac{t}{50}\\right)$', '-220*(1 - x/50)'], ['$11000\\left(1 - \\frac{t}{50}\\right)$', '11000*(1 - x/50)', 'Chain rule: times (1 − t/50)′ = −1/50.']], { work: '$V\' = 5500 \\cdot 2\\left(1 - \\frac{t}{50}\\right)\\left(-\\frac{1}{50}\\right) = -220\\left(1 - \\frac{t}{50}\\right)$' }),
    N('$V\'(5)$ = ? (gal/min)', -198, { t: 'd', f: V385, x: 5 }, { work: '$-198$' }),
    N('$V\'(10)$ = ?', -176, { t: 'd', f: V385, x: 10 }, { work: '$-176$' }),
    N('$V\'(20)$ = ?', -132, { t: 'd', f: V385, x: 20 }, { work: '$-132$' }),
    N('$V\'(50)$ = ?', 0, { t: 'd', f: V385, x: 50 }, { work: 'At $t = 50$ the tank is empty: $V\'(50) = 0$' }),
    M('The water flows out fastest at', [['$t = 0$ (slowest at $t = 50$)'], ['$t = 50$', 'At t = 50 the rate is 0: slowest.'], ['$t = 25$', '|V′| = 220(1 − t/50) is largest at t = 0.']], { vall: [[{ t: 'argmax', f: '220*(1 - x/50)', a: 0, b: 50 }, 0], [{ t: 'argmin', f: '220*(1 - x/50)', a: 0, b: 50 }, 50]], work: 'Fastest at $t = 0$, slowest at $t = 50$' })],
    '−198, −176, −132, 0 gal/min; fastest at t = 0, slowest at t = 50.');

  // ================================================ 3.7 Log derivatives ================================================
  add('3.7', 1, 'logder', 2, 'Differentiate $f(x) = \\ln(361\\sin^2 x)$.', [
    M('Simplify first with log rules:', [['$\\ln 361 + 2\\ln|\\sin x|$'], ['$361\\ln(\\sin^2 x)$', 'ln(ab) = ln a + ln b, not a·ln b.'], ['$2\\ln(361\\sin x)$', 'Only sin x is squared.']], { work: '$f = \\ln 361 + 2\\ln|\\sin x|$' }),
    D('$f\'(x)$ =', 'deriv', { f: 'log(361*sin(x)**2)' }, [['$2\\cot x$', '2/tan(x)'], ['$\\frac{1}{361\\sin^2 x}$', '1/(361*sin(x)**2)', 'Chain rule: times the derivative of the inside.'], ['$2\\tan x$', '2*tan(x)', '(sin x)′/sin x = cos x/sin x = cot x.']], { work: '$f\' = \\frac{2\\cos x}{\\sin x} = 2\\cot x$' })],
    "f′(x) = 2 cot x.");
  add('3.7', 2, 'logder', 1, 'Differentiate $f(x) = \\sin(6\\ln x)$.', [
    D('$f\'(x)$ =', 'deriv', { f: 'sin(6*log(x))' }, [['$\\frac{6\\cos(6\\ln x)}{x}$', '6*cos(6*log(x))/x'], ['$\\cos(6\\ln x)$', 'cos(6*log(x))', 'Chain rule: times (6 ln x)′ = 6/x.'], ['$\\frac{\\cos(6\\ln x)}{x}$', 'cos(6*log(x))/x', 'Keep the 6.']], { work: '$f\' = \\cos(6\\ln x)\\cdot\\frac{6}{x}$' }),
    dAt('sin(6*log(x))', '6*cos(6*log(x))/x', 1, { prompt: 'Check: $f\'(1)$ = ?' })],
    "f′(x) = 6cos(6 ln x)/x.");
  add('3.7', 3, 'logder', 2, 'Differentiate $h(x) = \\ln\\left(x + \\sqrt{x^2 - 12}\\right)$.', [
    D('Chain rule: $h\'(x) = \\frac{1}{x + \\sqrt{x^2 - 12}}\\cdot\\left(\\dots\\right)$ where $(\\dots)$ =', 'deriv', { f: 'x + sqrt(x**2 - 12)', xs: [3.6, 4, 5, 6.5, 9] }, [['$1 + \\frac{x}{\\sqrt{x^2 - 12}}$', '1 + x/sqrt(x**2 - 12)'], ['$1 + \\frac{1}{2\\sqrt{x^2 - 12}}$', '1 + 1/(2*sqrt(x**2 - 12))', 'Chain rule inside the root: times 2x.']], { work: '$\\left(x + \\sqrt{x^2 - 12}\\right)\' = 1 + \\frac{x}{\\sqrt{x^2 - 12}} = \\frac{\\sqrt{x^2-12} + x}{\\sqrt{x^2-12}}$' }),
    D('Simplified: $h\'(x)$ =', 'deriv', { f: 'log(x + sqrt(x**2 - 12))', xs: [3.6, 4, 5, 6.5, 9] }, [['$\\frac{1}{\\sqrt{x^2 - 12}}$', '1/sqrt(x**2 - 12)'], ['$\\frac{1}{x + \\sqrt{x^2 - 12}}$', '1/(x + sqrt(x**2 - 12))', 'Multiply by the inside′; the (x + √(x² − 12)) then cancels.'], ['$\\frac{x}{\\sqrt{x^2 - 12}}$', 'x/sqrt(x**2 - 12)', 'The factor x + √(x² − 12) cancels top and bottom.']], { work: '$h\' = \\frac{1}{\\sqrt{x^2 - 12}}$' })],
    "h′(x) = 1/√(x² − 12).");
  add('3.7', 4, 'logder', 2, 'Differentiate $g(x) = \\ln\\left(x\\sqrt{x^2 - 4}\\right)$ (read as $x$ times $\\sqrt{x^2 - 4}$).', [
    M('Split with log rules:', [['$\\ln x + \\frac{1}{2}\\ln(x^2 - 4)$'], ['$\\ln x \\cdot \\frac{1}{2}\\ln(x^2 - 4)$', 'ln(ab) = ln a + ln b.'], ['$\\ln x + 2\\ln(x^2 - 4)$', '√ is the power 1/2.']], { work: '$g = \\ln x + \\frac{1}{2}\\ln(x^2 - 4)$' }),
    D('$g\'(x)$ =', 'deriv', { f: 'log(x*sqrt(x**2 - 4))', xs: [2.3, 3, 4, 6] }, [['$\\frac{1}{x} + \\frac{x}{x^2 - 4}$', '1/x + x/(x**2 - 4)'], ['$\\frac{1}{x} + \\frac{1}{2(x^2 - 4)}$', '1/x + 1/(2*(x**2 - 4))', 'Chain rule: times 2x.'], ['$\\frac{1}{x\\sqrt{x^2 - 4}}$', '1/(x*sqrt(x**2 - 4))', 'Multiply by the inside′.']], { work: '$g\' = \\frac{1}{x} + \\frac{1}{2}\\cdot\\frac{2x}{x^2 - 4}$' })],
    "g′(x) = 1/x + x/(x² − 4).");
  add('3.7', 5, 'logder', 2, 'Differentiate $F(y) = y\\ln(7 + e^y)$.', [
    D('$F\'(y)$ =', 'deriv', { f: 'x*log(7 + exp(x))' }, [['$\\ln(7 + e^y) + \\frac{ye^y}{7 + e^y}$', 'log(7 + exp(x)) + x*exp(x)/(7 + exp(x))'], ['$\\frac{e^y}{7 + e^y}$', 'exp(x)/(7 + exp(x))', 'Product rule: y′·ln(…) + y·(ln …)′.'], ['$\\ln(7 + e^y) + \\frac{y}{7 + e^y}$', 'log(7 + exp(x)) + x/(7 + exp(x))', 'Chain rule: (7 + eʸ)′ = eʸ.']], { work: '$F\' = \\ln(7 + e^y) + y\\cdot\\frac{e^y}{7 + e^y}$' }),
    dAt('x*log(7 + exp(x))', 'log(7 + exp(x)) + x*exp(x)/(7 + exp(x))', 0, { prompt: 'Check: $F\'(0) = \\ln 8$ ≈ ?' })],
    "F′(y) = ln(7 + eʸ) + yeʸ/(7 + eʸ).");
  add('3.7', 6, 'logder', 3, 'Differentiate $H(z) = \\ln\\sqrt{\\frac{a^2 - z^2}{a^2 + z^2}}$ (checked with $a = 2$).', [
    M('Log rules first:', [['$\\frac{1}{2}\\left[\\ln(a^2 - z^2) - \\ln(a^2 + z^2)\\right]$'], ['$\\frac{\\ln(a^2 - z^2)}{2\\ln(a^2 + z^2)}$', 'ln(a/b) = ln a − ln b.']], { work: '$H = \\frac{1}{2}\\ln(a^2 - z^2) - \\frac{1}{2}\\ln(a^2 + z^2)$' }),
    D('$H\'(z)$ =', 'deriv', { f: 'log(sqrt((4 - x**2)/(4 + x**2)))' }, [['$-\\frac{2a^2z}{a^4 - z^4}$', '-2*4*x/(16 - x**4)'], ['$\\frac{2a^2z}{a^4 - z^4}$', '2*4*x/(16 - x**4)', 'Both pieces are negative: −z/(a² − z²) − z/(a² + z²).'], ['$-\\frac{z}{a^2 - z^2}$', '-x/(4 - x**2)', 'Do not drop the second log.']], { work: '$H\' = \\frac{1}{2}\\left[\\frac{-2z}{a^2 - z^2} - \\frac{2z}{a^2 + z^2}\\right] = -\\frac{2a^2z}{a^4 - z^4}$' })],
    "H′(z) = −2a²z/(a⁴ − z⁴).");
  add('3.7', 7, 'logder', 2, 'Find $y\'$ and $y\'\'$ for $y = x^2\\ln(2x)$.', [
    D('$y\'$ =', 'deriv', { f: 'x**2*log(2*x)' }, [['$2x\\ln(2x) + x$', '2*x*log(2*x) + x'], ['$2x\\ln(2x) + 2x$', '2*x*log(2*x) + 2*x', '(ln 2x)′ = 2/(2x) = 1/x; x²·(1/x) = x.'], ['$\\frac{2x}{2x}$', '1 + 0*x', 'Product rule.']], { work: '$y\' = 2x\\ln(2x) + x^2\\cdot\\frac{1}{x}$' }),
    D('$y\'\'$ =', 'deriv2', { f: 'x**2*log(2*x)' }, [['$2\\ln(2x) + 3$', '2*log(2*x) + 3'], ['$2\\ln(2x) + 1$', '2*log(2*x) + 1', '(2x ln 2x)′ = 2 ln 2x + 2, then + 1.'], ['$\\frac{2}{x} + 1$', '2/x + 1', 'Product rule on 2x·ln(2x).']], { work: '$y\'\' = 2\\ln(2x) + 2 + 1$' })],
    "y′ = 2x ln(2x) + x, y″ = 2 ln(2x) + 3.");

  // ================================================ 3.5 Implicit ================================================
  add('3.5', 1, 'implicit', 1, 'Find $\\frac{dy}{dx}$: $x^4 + y^3 = 1$.', [
    M('Differentiate:', [['$4x^3 + 3y^2y\' = 0$'], ['$4x^3 + 3y^2 = 0$', 'y-terms pick up y′.']], { work: '$4x^3 + 3y^2y\' = 0$' }),
    D('$y\'$ =', 'implx', { F: 'x**4 + y**3 - 1', pts: [[1, 0.5], [0.5, 1], [-1, 2], [2, -1]] }, [['$-\\frac{4x^3}{3y^2}$', '-4*x**3/(3*y**2)'], ['$\\frac{4x^3}{3y^2}$', '4*x**3/(3*y**2)', 'Move 4x³ across: minus.'], ['$-\\frac{3y^2}{4x^3}$', '-3*y**2/(4*x**3)', 'Upside down.']], { work: '$y\' = -\\frac{4x^3}{3y^2}$' })],
    "y′ = −4x³/(3y²).");
  add('3.5', 2, 'implicit', 3, 'Find $\\frac{dy}{dx}$: $x^3(x + y) = y^2(2x - y)$.', [
    M('Expand: $x^4 + x^3y = 2xy^2 - y^3$. Differentiate:', [['$4x^3 + 3x^2y + x^3y\' = 2y^2 + 4xyy\' - 3y^2y\'$'], ['$4x^3 + x^3y\' = 4xyy\' - 3y^2y\'$', 'Product rule on x³y and 2xy²: each gives two terms.']], { work: '$4x^3 + 3x^2y + x^3y\' = 2y^2 + 4xyy\' - 3y^2y\'$' }),
    D('$y\'$ =', 'implx', { F: 'x**3*(x + y) - y**2*(2*x - y)', pts: [[1, 2], [2, 0.5], [-1, 1.5], [0.7, -1.2]] }, [['$\\frac{2y^2 - 4x^3 - 3x^2y}{x^3 - 4xy + 3y^2}$', '(2*y**2 - 4*x**3 - 3*x**2*y)/(x**3 - 4*x*y + 3*y**2)'], ['$\\frac{2y^2 - 4x^3}{x^3 - 4xy + 3y^2}$', '(2*y**2 - 4*x**3)/(x**3 - 4*x*y + 3*y**2)', 'The 3x²y from (x³y)′ is missing.'], ['$\\frac{4x^3 + 3x^2y - 2y^2}{x^3 - 4xy + 3y^2}$', '(4*x**3 + 3*x**2*y - 2*y**2)/(x**3 - 4*x*y + 3*y**2)', 'Sign: collect y′ on one side carefully.']], { work: '$y\'(x^3 - 4xy + 3y^2) = 2y^2 - 4x^3 - 3x^2y$' })],
    "y′ = (2y² − 4x³ − 3x²y)/(x³ − 4xy + 3y²).");
  add('3.5', 3, 'implicit', 3, 'Find $\\frac{dy}{dx}$: $8\\sin x + \\cos y = \\sin x\\cos y$.', [
    M('Differentiate:', [['$8\\cos x - \\sin y\\,y\' = \\cos x\\cos y - \\sin x\\sin y\\,y\'$'], ['$8\\cos x - \\sin y = \\cos x\\cos y - \\sin x\\sin y$', 'Each cos y term picks up y′.'], ['$8\\cos x - \\sin y\\,y\' = -\\cos x\\sin y\\,y\'$', 'Product rule on sin x cos y.']], { work: '$8\\cos x - \\sin y\\,y\' = \\cos x\\cos y - \\sin x\\sin y\\,y\'$' }),
    D('$y\'$ =', 'implx', { F: '8*sin(x) + cos(y) - sin(x)*cos(y)', pts: [[0.3, 1], [1, 2], [-0.5, 0.7], [2, -1]] }, [['$\\frac{\\cos x(\\cos y - 8)}{\\sin y(\\sin x - 1)}$', 'cos(x)*(cos(y) - 8)/(sin(y)*(sin(x) - 1))'], ['$\\frac{\\cos x(8 - \\cos y)}{\\sin y(\\sin x - 1)}$', 'cos(x)*(8 - cos(y))/(sin(y)*(sin(x) - 1))', 'Sign slip when moving 8cos x across.'], ['$\\frac{\\cos x\\cos y - 8\\cos x}{\\sin y}$', '(cos(x)*cos(y) - 8*cos(x))/sin(y)', 'Collect BOTH y′ terms: y′(sin x sin y − sin y).']], { work: '$y\'\\sin y(\\sin x - 1) = \\cos x(\\cos y - 8)$' })],
    "y′ = cos x (cos y − 8)/(sin y (sin x − 1)).");
  add('3.5', 4, 'implicit', 2, 'Find the tangent line to $x^2 + 2xy - y^2 + x = 6$ at $(2, 4)$.', [
    M('Differentiate:', [['$2x + 2y + 2xy\' - 2yy\' + 1 = 0$'], ['$2x + 2xy\' - 2yy\' + 1 = 0$', 'Product rule on 2xy: 2y + 2xy′.']], { work: '$2x + 2y + 2xy\' - 2yy\' + 1 = 0$' }),
    N('Slope at $(2, 4)$ = ?', '13/4', { t: 'impl', F: 'x**2 + 2*x*y - y**2 + x - 6', x: 2, y: 4 }, { traps: [['5/4', 'The 2y from (2xy)′ is missing.']], work: '$4 + 8 + 4y\' - 8y\' + 1 = 0 \\Rightarrow y\' = \\frac{13}{4}$' }),
    N('Tangent line $y = \\frac{13}{4}x + b$: $b$ = ?', '-5/2', { t: 'expr', e: '4 - 13/4*2' }, { work: '$y = 4 + \\frac{13}{4}(x - 2) = \\frac{13}{4}x - \\frac{5}{2}$' })],
    'y = 13x/4 − 5/2.');

  // ================================================ 3.3 Trig derivatives ================================================
  function trigItem(q, stem, fpy, opts, x, ex) {
    add('3.3', q, 'trig', 1, stem, [D('Derivative =', 'deriv', { f: fpy }, opts, { work: 'Derivative: ' + opts[0][0] }), dAt(fpy, opts[0][1], x)], ex);
  }
  trigItem(1, 'Differentiate $f(x) = x^2\\sin x$.', 'x**2*sin(x)', [['$2x\\sin x + x^2\\cos x$', '2*x*sin(x) + x**2*cos(x)'], ['$2x\\cos x$', '2*x*cos(x)', 'Product rule: f′g + fg′.'], ['$2x\\sin x - x^2\\cos x$', '2*x*sin(x) - x**2*cos(x)', '(sin x)′ = +cos x.']], 'pi/2', 'f′(x) = 2x sin x + x² cos x.');
  trigItem(2, 'Differentiate $f(x) = x\\cos x + 2\\tan x$.', 'x*cos(x) + 2*tan(x)', [['$\\cos x - x\\sin x + 2\\sec^2 x$', 'cos(x) - x*sin(x) + 2/cos(x)**2'], ['$-\\sin x + 2\\sec^2 x$', '-sin(x) + 2/cos(x)**2', 'Product rule on x cos x.'], ['$\\cos x + x\\sin x + 2\\sec^2 x$', 'cos(x) + x*sin(x) + 2/cos(x)**2', '(cos x)′ = −sin x.']], 0, 'f′(x) = cos x − x sin x + 2sec² x.');
  trigItem(3, 'Differentiate $y = 8\\sec x - \\csc x$.', '8/cos(x) - 1/sin(x)', [['$8\\sec x\\tan x + \\csc x\\cot x$', '8*tan(x)/cos(x) + 1/(sin(x)*tan(x))'], ['$8\\sec x\\tan x - \\csc x\\cot x$', '8*tan(x)/cos(x) - 1/(sin(x)*tan(x))', '(csc x)′ = −csc x cot x, so −csc x gives +csc x cot x.'], ['$8\\sec^2 x + \\csc^2 x$', '8/cos(x)**2 + 1/sin(x)**2', '(sec x)′ = sec x tan x.']], 'pi/4', 'y′ = 8 sec x tan x + csc x cot x.');
  trigItem(4, 'Differentiate $g(x) = \\sec x\\tan x$.', 'tan(x)/cos(x)', [['$\\sec x\\tan^2 x + \\sec^3 x$', 'tan(x)**2/cos(x) + 1/cos(x)**3'], ['$\\sec x\\tan x\\sec^2 x$', 'tan(x)/cos(x)**3', 'Product rule: (sec x)′tan x + sec x(tan x)′.'], ['$\\sec x\\tan^2 x - \\sec^3 x$', 'tan(x)**2/cos(x) - 1/cos(x)**3', 'Product rule adds.']], 0, 'g′(x) = sec x tan² x + sec³ x.');
  trigItem(5, 'Differentiate $f(t) = \\frac{\\cot t}{e^t}$.', '1/(tan(x)*exp(x))', [['$\\frac{-\\csc^2 t - \\cot t}{e^t}$', '(-1/sin(x)**2 - 1/tan(x))/exp(x)'], ['$\\frac{-\\csc^2 t + \\cot t}{e^t}$', '(-1/sin(x)**2 + 1/tan(x))/exp(x)', 'Quotient rule: (cot t)′eᵗ − cot t·eᵗ, over e^(2t).'], ['$\\frac{-\\csc^2 t}{e^t}$', '(-1/sin(x)**2)/exp(x)', 'The bottom eᵗ also changes.']], 'pi/2', 'f′(t) = (−csc² t − cot t)/eᵗ.');
  trigItem(6, 'Differentiate $f(\\theta) = \\frac{\\sin\\theta}{1 + \\cos\\theta}$.', 'sin(x)/(1 + cos(x))', [['$\\frac{1}{1 + \\cos\\theta}$', '1/(1 + cos(x))'], ['$\\frac{\\cos\\theta}{-\\sin\\theta}$', '-cos(x)/sin(x)', 'Top′ over bottom′ is not the quotient rule.'], ['$\\frac{\\cos\\theta - 1}{(1 + \\cos\\theta)^2}$', '(cos(x) - 1)/(1 + cos(x))**2', 'cos θ(1 + cos θ) + sin²θ = cos θ + 1.']], 0, 'f′(θ) = 1/(1 + cos θ).');
  add('3.3', 7, 'trig', 2, 'Let $f(t) = t\\sin t$ and $g(t) = 1 + t$. Find $f\'$, $g\'$, then differentiate $y = \\frac{t\\sin t}{1 + t}$.', [
    D('$f\'(t)$ =', 'deriv', { f: 'x*sin(x)' }, [['$\\sin t + t\\cos t$', 'sin(x) + x*cos(x)'], ['$\\cos t$', 'cos(x)', 'Product rule.']], { work: '$f\' = \\sin t + t\\cos t,\\ g\' = 1$' }),
    D('$y\'$ =', 'deriv', { f: 'x*sin(x)/(1 + x)' }, [['$\\frac{(\\sin t + t\\cos t)(1 + t) - t\\sin t}{(1 + t)^2}$', '((sin(x) + x*cos(x))*(1 + x) - x*sin(x))/(1 + x)**2'], ['$\\frac{t\\sin t - (\\sin t + t\\cos t)(1 + t)}{(1 + t)^2}$', '(x*sin(x) - (sin(x) + x*cos(x))*(1 + x))/(1 + x)**2', 'Order: f′g − fg′.'], ['$\\sin t + t\\cos t$', 'sin(x) + x*cos(x)', 'That is only f′; use the quotient rule.']], { work: '$y\' = \\frac{f\'g - fg\'}{g^2}$' }),
    dAt('x*sin(x)/(1 + x)', '((sin(x) + x*cos(x))*(1 + x) - x*sin(x))/(1 + x)**2', 0, { prompt: 'Check: $y\'(0)$ = ?' })],
    "y′ = [(sin t + t cos t)(1 + t) − t sin t]/(1 + t)².");
  add('3.3', 8, 'trig', 1, 'Find the tangent line to $y = \\sin x + \\cos x$ at $(0, 1)$.', [
    D('$y\'$ =', 'deriv', { f: 'sin(x) + cos(x)' }, [['$\\cos x - \\sin x$', 'cos(x) - sin(x)'], ['$\\cos x + \\sin x$', 'cos(x) + sin(x)', '(cos x)′ = −sin x.']], { work: '$y\' = \\cos x - \\sin x$' }),
    N('Slope at $x = 0$:', 1, { t: 'd', f: 'sin(x) + cos(x)', x: 0 }, { work: '$m = 1$' }),
    M('Tangent line:', [['$y = x + 1$'], ['$y = x$', 'It passes through (0, 1).'], ['$y = -x + 1$', 'm = cos 0 − sin 0 = 1.']], { verify: { t: 'tanline', f: 'sin(x) + cos(x)', x: 0 }, vans: [1, 1], work: '$y = x + 1$' })],
    'y = x + 1.');
  add('3.3', 9, 'trig', 1, 'Find the tangent line to $f(x) = 3e^x\\cos x$ at $(0, 3)$.', [
    D('$f\'(x)$ =', 'deriv', { f: '3*exp(x)*cos(x)' }, [['$3e^x(\\cos x - \\sin x)$', '3*exp(x)*(cos(x) - sin(x))'], ['$-3e^x\\sin x$', '-3*exp(x)*sin(x)', 'Product rule.']], { work: '$f\' = 3e^x\\cos x - 3e^x\\sin x$' }),
    N('Slope at $x = 0$:', 3, { t: 'd', f: '3*exp(x)*cos(x)', x: 0 }, { work: '$m = 3$' }),
    M('Tangent line:', [['$y = 3x + 3$'], ['$y = 3x$', 'Through (0, 3).']], { verify: { t: 'tanline', f: '3*exp(x)*cos(x)', x: 0 }, vans: [3, 3], work: '$y = 3x + 3$' })],
    'y = 3x + 3.');

  // ================================================ 3.2 Product and quotient ================================================
  function pqItem(q, stem, fpy, opts, x, ex) {
    add('3.2', q, 'prodquot', 1, stem, [D('Derivative =', 'deriv', { f: fpy }, opts, { work: 'Derivative: ' + opts[0][0] }), dAt(fpy, opts[0][1], x)], ex);
  }
  pqItem(1, 'Differentiate $y = \\frac{e^x}{7x^2}$.', 'exp(x)/(7*x**2)', [['$\\frac{e^x(x - 2)}{7x^3}$', 'exp(x)*(x - 2)/(7*x**3)'], ['$\\frac{e^x}{14x}$', 'exp(x)/(14*x)', 'Top′ over bottom′ is not the quotient rule.'], ['$\\frac{e^x(x + 2)}{7x^3}$', 'exp(x)*(x + 2)/(7*x**3)', 'Quotient rule subtracts: 7x²eˣ − eˣ·14x.']], 1, 'y′ = eˣ(x − 2)/(7x³).');
  pqItem(2, 'Differentiate $g(x) = 9e^x\\sqrt{x}$.', '9*exp(x)*sqrt(x)', [['$9e^x\\sqrt{x} + \\frac{9e^x}{2\\sqrt{x}}$', '9*exp(x)*sqrt(x) + 9*exp(x)/(2*sqrt(x))'], ['$\\frac{9e^x}{2\\sqrt{x}}$', '9*exp(x)/(2*sqrt(x))', 'Product rule: two terms.'], ['$9e^x\\sqrt{x} + \\frac{9e^x}{\\sqrt{x}}$', '9*exp(x)*sqrt(x) + 9*exp(x)/sqrt(x)', '(√x)′ = 1/(2√x).']], 1, 'g′(x) = 9eˣ√x + 9eˣ/(2√x).');
  pqItem(3, 'Differentiate $y = \\frac{e^x}{1 + x}$.', 'exp(x)/(1 + x)', [['$\\frac{xe^x}{(1 + x)^2}$', 'x*exp(x)/(1 + x)**2'], ['$e^x$', 'exp(x)', 'Top′ over bottom′ is not the quotient rule.'], ['$\\frac{(2 + x)e^x}{(1 + x)^2}$', '(2 + x)*exp(x)/(1 + x)**2', 'Subtract: eˣ(1 + x) − eˣ = xeˣ.']], 1, 'y′ = xeˣ/(1 + x)².');
  pqItem(4, 'Differentiate $g(x) = \\frac{7x - 1}{4x + 1}$.', '(7*x - 1)/(4*x + 1)', [['$\\frac{11}{(4x + 1)^2}$', '11/(4*x + 1)**2'], ['$\\frac{7}{4}$', '7/4 + 0*x', 'Top′ over bottom′ is not the quotient rule.'], ['$\\frac{-11}{(4x + 1)^2}$', '-11/(4*x + 1)**2', '7(4x + 1) − 4(7x − 1) = 11.']], 0, 'g′(x) = 11/(4x + 1)².');
  add('3.2', 5, 'prodquot', 2, 'Differentiate $F(y) = \\left(\\frac{1}{y^2} - \\frac{6}{y^4}\\right)(y + 8y^3)$.', [
    D('Multiply out first: $F(y)$ =', 'same', { f: '(1/x**2 - 6/x**4)*(x + 8*x**3)' }, [['$8y - \\frac{47}{y} - \\frac{6}{y^3}$', '8*x - 47/x - 6/x**3'], ['$8y + \\frac{1}{y} - \\frac{6}{y^3}$', '8*x + 1/x - 6/x**3', '1/y − 48/y = −47/y.']], { work: '$F = \\frac{1}{y} + 8y - \\frac{6}{y^3} - \\frac{48}{y} = 8y - \\frac{47}{y} - \\frac{6}{y^3}$' }),
    D('$F\'(y)$ =', 'deriv', { f: '(1/x**2 - 6/x**4)*(x + 8*x**3)' }, [['$8 + \\frac{47}{y^2} + \\frac{18}{y^4}$', '8 + 47/x**2 + 18/x**4'], ['$8 - \\frac{47}{y^2} - \\frac{18}{y^4}$', '8 - 47/x**2 - 18/x**4', '(−47y^(−1))′ = +47y^(−2).']], { work: '$F\' = 8 + \\frac{47}{y^2} + \\frac{18}{y^4}$' }),
    dAt('(1/x**2 - 6/x**4)*(x + 8*x**3)', '8 + 47/x**2 + 18/x**4', 1, { prompt: 'Check: $F\'(1)$ = ?' })],
    "F′(y) = 8 + 47/y² + 18/y⁴.");
  pqItem(6, 'Differentiate $R(t) = (t + e^t)(2 - \\sqrt{t})$.', '(x + exp(x))*(2 - sqrt(x))', [['$(1 + e^t)(2 - \\sqrt{t}) - \\frac{t + e^t}{2\\sqrt{t}}$', '(1 + exp(x))*(2 - sqrt(x)) - (x + exp(x))/(2*sqrt(x))'], ['$-\\frac{1 + e^t}{2\\sqrt{t}}$', '-(1 + exp(x))/(2*sqrt(x))', 'Product rule: two terms.'], ['$(1 + e^t)(2 - \\sqrt{t}) + \\frac{t + e^t}{2\\sqrt{t}}$', '(1 + exp(x))*(2 - sqrt(x)) + (x + exp(x))/(2*sqrt(x))', '(2 − √t)′ = −1/(2√t).']], 1, 'R′(t) = (1 + eᵗ)(2 − √t) − (t + eᵗ)/(2√t).');
  pqItem(7, 'Differentiate $y = (r^2 - 6r)e^r$.', '(x**2 - 6*x)*exp(x)', [['$e^r(r^2 - 4r - 6)$', 'exp(x)*(x**2 - 4*x - 6)'], ['$(2r - 6)e^r$', '(2*x - 6)*exp(x)', 'Product rule: two terms.'], ['$e^r(r^2 - 8r - 6)$', 'exp(x)*(x**2 - 8*x - 6)', '(2r − 6) + (r² − 6r) = r² − 4r − 6.']], 0, 'y′ = eʳ(r² − 4r − 6).');

  // ================================================ 3.1 Polynomials ================================================
  add('3.1', '1–2', 'power', 1, 'Differentiate $f(t) = 9 - \\frac{1}{3}t$ and $f(t) = \\frac{7}{9}t^6 - 9t^4 + 3t$.', [
    D('$\\frac{d}{dt}\\left(9 - \\frac{1}{3}t\\right)$ =', 'deriv', { f: '9 - x/3' }, [['$-\\frac{1}{3}$', '-1/3 + 0*x'], ['$9 - \\frac{1}{3}$', '9 - 1/3 + 0*x', 'The 9 differentiates to 0.']], { pace: 'recall', work: '$-\\frac{1}{3}$' }),
    D('$\\frac{d}{dt}\\left(\\frac{7}{9}t^6 - 9t^4 + 3t\\right)$ =', 'deriv', { f: '7/9*x**6 - 9*x**4 + 3*x' }, [['$\\frac{14}{3}t^5 - 36t^3 + 3$', '14/3*x**5 - 36*x**3 + 3'], ['$\\frac{7}{9}t^5 - 9t^3 + 3$', '7/9*x**5 - 9*x**3 + 3', 'Bring the exponent down as a factor.'], ['$\\frac{14}{3}t^5 - 36t^3$', '14/3*x**5 - 36*x**3', '(3t)′ = 3.']], { work: '$\\frac{42}{9}t^5 - 36t^3 + 3 = \\frac{14}{3}t^5 - 36t^3 + 3$' })],
    '−1/3; (14/3)t⁵ − 36t³ + 3.');
  add('3.1', 3, 'power', 1, 'Differentiate $B(y) = cy^{-7}$ (c a constant; checked with c = 2).', [
    D('$B\'(y)$ =', 'deriv', { f: '2*x**(-7)' }, [['$-7cy^{-8}$', '-14*x**(-8)'], ['$-7cy^{-6}$', '-14*x**(-6)', '−7 − 1 = −8.'], ['$-7y^{-8}$', '-7*x**(-8)', 'The constant c stays.']], { work: '$B\' = -7cy^{-8}$' }),
    N('With $c = 2$: $B\'(1)$ = ?', -14, { t: 'd', f: '2*x**(-7)', x: 1 }, { traps: [[-7, 'Keep the constant: −7·2.']], work: '$B\'(1) = -14$' })],
    "B′(y) = −7cy⁻⁸.");
  add('3.1', 4, 'power', 2, 'For what $x$ does $f(x) = 4x^3 + 9x^2 + 2x + 6$ have a horizontal tangent? (3 decimals)', [
    D('$f\'(x)$ =', 'deriv', { f: '4*x**3 + 9*x**2 + 2*x + 6' }, [['$12x^2 + 18x + 2$', '12*x**2 + 18*x + 2'], ['$12x^2 + 9x + 2$', '12*x**2 + 9*x + 2', '(9x²)′ = 18x.']], { work: '$12x^2 + 18x + 2 = 0 \\Rightarrow x = \\frac{-18 \\pm \\sqrt{228}}{24}$' }),
    X('Smaller $x$:', '(-18 - sqrt(228))/24', '≈ -1.379', 0.0015, { t: 'crit', f: '4*x**3 + 9*x**2 + 2*x + 6', x: '(-18 - sqrt(228))/24' }, { work: '$x \\approx -1.379$' }),
    X('Larger $x$:', '(-18 + sqrt(228))/24', '≈ -0.121', 0.0015, { t: 'crit', f: '4*x**3 + 9*x**2 + 2*x + 6', x: '(-18 + sqrt(228))/24' }, { work: '$x \\approx -0.121$' })],
    'x ≈ −1.379, −0.121.');
  add('3.1', 5, 'power', 2, 'For what $x$ does $f(x) = 3x^3 + 9x^2 + 2x + 8$ have a horizontal tangent? (3 decimals)', [
    D('$f\'(x)$ =', 'deriv', { f: '3*x**3 + 9*x**2 + 2*x + 8' }, [['$9x^2 + 18x + 2$', '9*x**2 + 18*x + 2'], ['$9x^2 + 18x + 10$', '9*x**2 + 18*x + 10', 'The 8 differentiates to 0.']], { work: '$9x^2 + 18x + 2 = 0 \\Rightarrow x = \\frac{-18 \\pm \\sqrt{252}}{18}$' }),
    X('Smaller $x$:', '(-18 - sqrt(252))/18', '≈ -1.882', 0.0015, { t: 'crit', f: '3*x**3 + 9*x**2 + 2*x + 8', x: '(-18 - sqrt(252))/18' }, { work: '$x \\approx -1.882$' }),
    X('Larger $x$:', '(-18 + sqrt(252))/18', '≈ -0.118', 0.0015, { t: 'crit', f: '3*x**3 + 9*x**2 + 2*x + 8', x: '(-18 + sqrt(252))/18' }, { work: '$x \\approx -0.118$' })],
    'x ≈ −1.882, −0.118.');

  // ================================================ 3.4 Chain rule ================================================
  var XS34 = [-1.2, -0.8, -0.4, 0.3, 0.7, 1.1, 1.3];
  function chItem(q, stem, fpy, opts, x, xs, ex) {
    add('3.4', q, 'chain', 2, stem, [D('Derivative =', 'deriv', { f: fpy, xs: xs || XS34 }, opts, { work: 'Derivative: ' + opts[0][0] }), dAt(fpy, opts[0][1], x)], ex);
  }
  chItem(1, 'Differentiate $F(x) = (x^4 + 7x^2 - 9)^6$.', '(x**4 + 7*x**2 - 9)**6', [['$6(x^4 + 7x^2 - 9)^5(4x^3 + 14x)$', '6*(x**4 + 7*x**2 - 9)**5*(4*x**3 + 14*x)'], ['$6(x^4 + 7x^2 - 9)^5$', '6*(x**4 + 7*x**2 - 9)**5', 'Chain rule: times the inside′, 4x³ + 14x.'], ['$6(4x^3 + 14x)^5$', '6*(4*x**3 + 14*x)**5', 'Keep the inside; multiply by its derivative.']], 1, null, 'F′(x) = 6(x⁴ + 7x² − 9)⁵(4x³ + 14x).');
  chItem(2, 'Differentiate $f(t) = \\sqrt[4]{2 + \\tan t}$.', '(2 + tan(x))**(1/4)', [['$\\frac{\\sec^2 t}{4(2 + \\tan t)^{3/4}}$', '1/cos(x)**2/(4*(2 + tan(x))**(3/4))'], ['$\\frac{1}{4(2 + \\tan t)^{3/4}}$', '1/(4*(2 + tan(x))**(3/4))', 'Chain rule: times sec² t.'], ['$\\frac{\\sec^2 t}{4(2 + \\tan t)^{-3/4}}$', '(2 + tan(x))**(3/4)/(4*cos(x)**2)', '1/4 − 1 = −3/4: it goes in the denominator as +3/4.']], 0, [-0.9, -0.5, -0.1, 0.3, 0.7, 1.1], 'f′(t) = sec² t / (4(2 + tan t)^(3/4)).');
  chItem(3, 'Differentiate $y = \\cos(a^8 + x^8)$ (checked with $a = 1.1$).', 'cos(1.1**8 + x**8)', [['$-8x^7\\sin(a^8 + x^8)$', '-8*x**7*sin(1.1**8 + x**8)'], ['$-\\sin(a^8 + x^8)$', '-sin(1.1**8 + x**8)', 'Chain rule: times 8x⁷ (a is a constant).'], ['$-(8a^7 + 8x^7)\\sin(a^8 + x^8)$', '-(8*1.1**7 + 8*x**7)*sin(1.1**8 + x**8)', 'a is a constant: (a⁸)′ = 0.']], 1, null, 'y′ = −8x⁷ sin(a⁸ + x⁸).');
  chItem(4, 'Differentiate $y = 3\\cot 4\\theta$.', '3/tan(4*x)', [['$-12\\csc^2 4\\theta$', '-12/sin(4*x)**2'], ['$-3\\csc^2 4\\theta$', '-3/sin(4*x)**2', 'Chain rule: times 4.'], ['$12\\csc^2 4\\theta$', '12/sin(4*x)**2', '(cot u)′ = −csc² u.']], 'pi/8', [-0.6, -0.3, 0.2, 0.5, 0.65, 1.1], 'y′ = −12 csc² 4θ.');
  chItem(5, 'Differentiate $y = (5x - 1)^4(8x^2 - 5)^{-3}$.', '(5*x - 1)**4*(8*x**2 - 5)**(-3)', [['$20(5x - 1)^3(8x^2 - 5)^{-3} - 48x(5x - 1)^4(8x^2 - 5)^{-4}$', '20*(5*x - 1)**3*(8*x**2 - 5)**(-3) - 48*x*(5*x - 1)**4*(8*x**2 - 5)**(-4)'], ['$4(5x - 1)^3(8x^2 - 5)^{-3} - 3(5x - 1)^4(8x^2 - 5)^{-4}$', '4*(5*x - 1)**3*(8*x**2 - 5)**(-3) - 3*(5*x - 1)**4*(8*x**2 - 5)**(-4)', 'Chain factors 5 and 16x are missing.'], ['$20(5x - 1)^3 \\cdot (-48x)(8x^2 - 5)^{-4}$', '20*(5*x - 1)**3*(-48*x)*(8*x**2 - 5)**(-4)', 'Product rule ADDS two terms.']], 0, [-1.2, -0.5, 0.2, 0.5, 1.1, 1.5, 2], 'y′ = 20(5x − 1)³(8x² − 5)⁻³ − 48x(5x − 1)⁴(8x² − 5)⁻⁴.');
  chItem(6, 'Differentiate $h(t) = (t^4 - 1)^9(t^3 + 1)^8$.', '(x**4 - 1)**9*(x**3 + 1)**8', [['$36t^3(t^4 - 1)^8(t^3 + 1)^8 + 24t^2(t^4 - 1)^9(t^3 + 1)^7$', '36*x**3*(x**4 - 1)**8*(x**3 + 1)**8 + 24*x**2*(x**4 - 1)**9*(x**3 + 1)**7'], ['$9(t^4 - 1)^8 \\cdot 8(t^3 + 1)^7$', '9*(x**4 - 1)**8*8*(x**3 + 1)**7', 'Product rule (two terms), each with a chain factor.'], ['$9(t^4 - 1)^8(t^3 + 1)^8 + 8(t^4 - 1)^9(t^3 + 1)^7$', '9*(x**4 - 1)**8*(x**3 + 1)**8 + 8*(x**4 - 1)**9*(x**3 + 1)**7', 'Chain factors 4t³ and 3t² are missing.']], 0, null, 'h′(t) = 36t³(t⁴ − 1)⁸(t³ + 1)⁸ + 24t²(t⁴ − 1)⁹(t³ + 1)⁷.');

  // ================================================ 2.7 Derivative by definition ================================================
  add('2.7', 3, 'power', 1, 'Given $f(x) = \\frac{1}{5}x - \\frac{1}{10}$: find $f\'$ from the definition, and the domains of $f$ and $f\'$.', [
    D('$\\frac{f(x + h) - f(x)}{h}$ simplifies to', 'same2', { f: '((x + y)/5 - 1/10 - (x/5 - 1/10))/y' }, [['$\\frac{1}{5}$', '1/5 + 0*x*y'], ['$\\frac{1}{5}x$', 'x/5 + 0*y', 'The x-terms cancel.'], ['$\\frac{1}{5} - \\frac{1}{10}$', '1/10 + 0*x*y', 'The constants cancel.']], { work: '$\\frac{\\frac{h}{5}}{h} = \\frac{1}{5}$' }),
    N('$f\'(x)$ = ?', '1/5', { t: 'd', f: 'x/5 - 1/10', x: 3 }, { work: '$f\'(x) = \\frac{1}{5}$' }),
    M('Domain of $f$ and of $f\'$:', [['both $(-\\infty, \\infty)$'], ['$f$: $(-\\infty, \\infty)$; $f\'$: $(0, \\infty)$', 'f′ = 1/5 is defined everywhere.']], { pace: 'recall' })],
    "f′(x) = 1/5; both domains (−∞, ∞).");
  add('2.7', 4, 'power', 1, 'Given $f(x) = \\frac{1}{5}x - \\frac{1}{7}$: find $f\'$ from the definition.', [
    D('$\\frac{f(x + h) - f(x)}{h}$ simplifies to', 'same2', { f: '((x + y)/5 - 1/7 - (x/5 - 1/7))/y' }, [['$\\frac{1}{5}$', '1/5 + 0*x*y'], ['$\\frac{1}{5} - \\frac{1}{7}$', '2/35 + 0*x*y', 'The −1/7 terms cancel.']], { work: '$\\frac{h/5}{h} = \\frac{1}{5}$' }),
    N('$f\'(x)$ = ?', '1/5', { t: 'd', f: 'x/5 - 1/7', x: 2 }, { work: '$f\'(x) = \\frac{1}{5}$' })],
    "f′(x) = 1/5.");
  add('2.7', 5, 'power', 2, 'Given $f(t) = 8t - 8t^2$: find $f\'$ from the definition, and the domains.', [
    D('$\\frac{f(t + h) - f(t)}{h}$ simplifies to', 'same2', { f: '(8*(x + y) - 8*(x + y)**2 - (8*x - 8*x**2))/y' }, [['$8 - 16t - 8h$', '8 - 16*x - 8*y'], ['$8 - 16t$', '8 - 16*x + 0*y', 'The −8h term only disappears when h → 0.'], ['$8 - 8h$', '8 - 8*y + 0*x', '(t + h)² = t² + 2th + h².']], { work: '$\\frac{8h - 16th - 8h^2}{h} = 8 - 16t - 8h$' }),
    D('Let $h \\to 0$: $f\'(t)$ =', 'deriv', { f: '8*x - 8*x**2' }, [['$8 - 16t$', '8 - 16*x'], ['$8 - 8t$', '8 - 8*x', '(8t²)′ = 16t.']], { work: '$f\'(t) = 8 - 16t$; both domains $(-\\infty, \\infty)$' })],
    "f′(t) = 8 − 16t.");
  add('2.7', 6, 'chain', 2, 'Given $g(x) = \\sqrt{9 + 10x}$: find $g\'$ from the definition, and the domains of $g$ and $g\'$.', [
    D('After multiplying by the conjugate, $\\frac{g(x + h) - g(x)}{h}$ =', 'same2', { f: '(sqrt(9 + 10*(x + y)) - sqrt(9 + 10*x))/y' }, [['$\\frac{10}{\\sqrt{9 + 10(x + h)} + \\sqrt{9 + 10x}}$', '10/(sqrt(9 + 10*(x + y)) + sqrt(9 + 10*x))'], ['$\\frac{1}{\\sqrt{9 + 10(x + h)} + \\sqrt{9 + 10x}}$', '1/(sqrt(9 + 10*(x + y)) + sqrt(9 + 10*x))', 'The top is 10h; dividing by h leaves 10.'], ['$\\frac{10h}{\\sqrt{9 + 10(x + h)} - \\sqrt{9 + 10x}}$', '10*y/(sqrt(9 + 10*(x + y)) - sqrt(9 + 10*x))', 'The conjugate has a + sign.']], { work: '$\\frac{(9 + 10x + 10h) - (9 + 10x)}{h(\\sqrt{\\dots} + \\sqrt{\\dots})}$' }),
    D('Let $h \\to 0$: $g\'(x)$ =', 'deriv', { f: 'sqrt(9 + 10*x)' }, [['$\\frac{5}{\\sqrt{9 + 10x}}$', '5/sqrt(9 + 10*x)'], ['$\\frac{10}{\\sqrt{9 + 10x}}$', '10/sqrt(9 + 10*x)', '10/(2√(…)) = 5/√(…).'], ['$\\frac{1}{2\\sqrt{9 + 10x}}$', '1/(2*sqrt(9 + 10*x))', 'Chain factor 10.']], { work: '$g\'(x) = \\frac{10}{2\\sqrt{9 + 10x}} = \\frac{5}{\\sqrt{9 + 10x}}$' }),
    M('Domains:', [['$g$: $[-\\frac{9}{10}, \\infty)$; $g\'$: $(-\\frac{9}{10}, \\infty)$'], ['both $[-\\frac{9}{10}, \\infty)$', 'At x = −9/10, g′ divides by 0.'], ['both $(-\\infty, \\infty)$', 'The root needs 9 + 10x ≥ 0.']], { pace: 'recall', work: '$g$: $9 + 10x \\ge 0$; $g\'$ needs $> 0$' })],
    "g′(x) = 5/√(9 + 10x); domains [−9/10, ∞) and (−9/10, ∞).");

  // ================================================ 2.6 Rates of change ================================================
  add('2.6', 1, 'power', 1, 'Find the tangent line to $f(x) = \\sqrt{x}$ at $(64, 8)$.', [
    N('Slope $f\'(64) = \\frac{1}{2\\sqrt{64}}$ = ?', '1/16', { t: 'd', f: 'sqrt(x)', x: 64 }, { traps: [['1/8', '2√64 = 16.']], work: '$m = \\frac{1}{16}$' }),
    M('Tangent line:', [['$y = \\frac{1}{16}x + 4$'], ['$y = \\frac{1}{16}x + 8$', 'y − 8 = (x − 64)/16 gives y = x/16 + 4.']], { verify: { t: 'tanline', f: 'sqrt(x)', x: 64 }, vans: [1 / 16, 4], work: '$y = \\frac{x}{16} + 4$' })],
    'y = x/16 + 4.');
  var g262 = { x: [0, 6], y: [0, 4], name: 's', alt: 'Position s (m) against time t (s): straight segments (0, 0) to (1, 3), flat to (2, 3), down to (3, 1), flat to (4, 1), up to (6, 3).',
    p: [{ pts: [[0, 0], [1, 3], [2, 3], [3, 1], [4, 1], [6, 3]], lin: true }] };
  add('2.6', 2, 'posvel', 1, 'A particle moves along a line; its position $s$ (m) against time $t$ (s, horizontal axis) is graphed. ' + GR(g262), [
    M('It moves to the RIGHT (s increasing) during', [['$(0, 1)$ and $(4, 6)$'], ['$(0, 1)$ only', 'On (4, 6) s rises again.'], ['$(1, 2)$ and $(3, 4)$', 'There s is flat: standing still.']], { vall: [[{ t: 'gslope', g: g262, x: 0.5 }, '+'], [{ t: 'gslope', g: g262, x: 5 }, '+']], work: 'Right: $(0, 1)$, $(4, 6)$' }),
    M('It moves to the LEFT during', [['$(2, 3)$'], ['$(3, 4)$', 'Flat: still.'], ['$(1, 2)$', 'Flat: still.']], { vall: [[{ t: 'gslope', g: g262, x: 2.5 }, '−']], work: 'Left: $(2, 3)$' }),
    M('It stands still during', [['$(1, 2)$ and $(3, 4)$'], ['$(2, 3)$', 'There s falls: moving left.']], { vall: [[{ t: 'gslope', g: g262, x: 1.5 }, '0'], [{ t: 'gslope', g: g262, x: 3.5 }, '0']], work: 'Still: $(1, 2)$, $(3, 4)$' })],
    'Right (0, 1) ∪ (4, 6); left (2, 3); still (1, 2) ∪ (3, 4).');
  var H263 = '11*x - 1.86*x**2';
  add('2.6', 3, 'posvel', 2, 'A rock thrown up on Mars: $H = 11t - 1.86t^2$ (m). (a) Velocity after 1 s? (b) Velocity at $t = a$? (c) When does it hit the surface? (d) With what velocity?', [
    N('(a) $v(1)$ = ? (m/s)', '182/25', { t: 'd', f: H263, x: 1 }, { work: '(a) $11 - 3.72 = 7.28$ m/s' }),
    D('(b) $v(a)$ =', 'deriv', { f: H263 }, [['$11 - 3.72a$', '11 - 3.72*x'], ['$11 - 1.86a$', '11 - 1.86*x', '(1.86t²)′ = 3.72t.']], { work: '(b) $v(a) = 11 - 3.72a$' }),
    X('(c) $H = 0$, $t > 0$: $t$ ≈ ? (s, 1 decimal)', '11/1.86', '≈ 5.9', 0.05, { t: 'val', f: H263, zero: true }, { work: '(c) $t = \\frac{11}{1.86} \\approx 5.9$ s' }),
    N('(d) Velocity at impact = ? (m/s)', -11, { t: 'd', f: H263, x: 11 / 1.86 }, { traps: [[11, 'It is falling: negative.']], work: '(d) $11 - 3.72 \\cdot \\frac{11}{1.86} = -11$ m/s' })],
    '(a) 7.28 m/s (b) 11 − 3.72a (c) ≈ 5.9 s (d) −11 m/s.');
  add('2.6', 4, 'posvel', 1, 'A ball is thrown up: $s(t) = 44t - 16t^2$ (ft). Find the velocity at $t = 2$ s.', [
    D('$v(t)$ =', 'deriv', { f: '44*x - 16*x**2' }, [['$44 - 32t$', '44 - 32*x'], ['$44 - 16t$', '44 - 16*x', '(16t²)′ = 32t.']], { work: '$v = 44 - 32t$' }),
    N('$v(2)$ = ? (ft/s)', -20, { t: 'd', f: '44*x - 16*x**2', x: 2 }, { traps: [[24, 'That is s(2).']], work: '$44 - 64 = -20$ ft/s (falling)' })],
    '−20 ft/s.');

  // ================================================ 2.5 Limits at infinity ================================================
  var g251 = { x: [-8, 8], y: [-5, 5], name: 'g', alt: 'Graph of g: vertical asymptotes x = −2, 0, 3; horizontal asymptotes y = −2 (left) and y = 2 (right).',
    p: [{ f: '-2 + (3 + 3.25*(x + 2))*exp(0.7*(x + 2))', a: '-oo', b: -2 }, { f: '-(x + 1)*(x + 0.3)/((x + 2)*(-x))', a: -2, b: 0 }, { f: '(x - 1.5)/(x*(3 - x))', a: 0, b: 3 }, { f: '2 + 0.74*(x - 3.15)*(x - 3.86)/(x - 3)**3', a: 3, b: 'oo' }],
    va: [-2, 0, 3], ha: [-2, 2] };
  add('2.5', 1, 'liminf', 2, 'For the function $g$ whose graph is given (dashed lines are asymptotes), state each limit. ' + GR(g251), [
    N('(a) $\\lim_{x \\to \\infty} g(x)$ = ?', 2, { t: 'glim', g: g251, x: 'oo' }, { work: '(a) $2$' }),
    N('(b) $\\lim_{x \\to -\\infty} g(x)$ = ?', -2, { t: 'glim', g: g251, x: '-oo' }, { work: '(b) $-2$' }),
    M('(c) $\\lim_{x \\to 3} g(x)$ = ?', [['∞'], ['−∞', 'Both sides of x = 3 go UP.'], ['does not exist', 'Both sides go to +∞: write ∞.']], { verify: { t: 'glim', g: g251, x: 3 }, vans: 'oo', work: '(c) $\\infty$' }),
    M('(d) $\\lim_{x \\to 0} g(x)$ = ?', [['−∞'], ['∞', 'Both sides of 0 go DOWN.'], ['0', 'x = 0 is an asymptote.']], { verify: { t: 'glim', g: g251, x: 0 }, vans: '-oo', work: '(d) $-\\infty$' }),
    M('(e) $\\lim_{x \\to -2^+} g(x)$ = ?', [['−∞'], ['1', 'That is the left side, where the curve stops at (−2, 1).'], ['∞', 'Just right of −2 the curve comes up from the bottom.']], { verify: { t: 'glim', g: g251, x: -2, dir: '+' }, vans: '-oo', work: '(e) $-\\infty$' }),
    M('(f) Asymptotes:', [['vertical $x = -2, 0, 3$; horizontal $y = 2, -2$'], ['vertical $x = 0, 3$; horizontal $y = 2$', 'Also x = −2 and y = −2.']], { vall: [[{ t: 'glim', g: g251, x: -2, dir: '+' }, '-oo'], [{ t: 'glim', g: g251, x: 0 }, '-oo'], [{ t: 'glim', g: g251, x: 3 }, 'oo'], [{ t: 'glim', g: g251, x: 'oo' }, 2], [{ t: 'glim', g: g251, x: '-oo' }, -2]], work: '(f) VA $x = -2, 0, 3$; HA $y = \\pm 2$' })],
    '(a) 2 (b) −2 (c) ∞ (d) −∞ (e) −∞ (f) VA x = −2, 0, 3; HA y = ±2.');
  add('2.5', 2, 'liminf', 1, 'Find $\\lim_{x \\to -7^-}\\frac{x + 8}{x + 7}$.', [
    M('As $x \\to -7^-$: the top → 1 and the bottom $x + 7 \\to$', [['$0^-$ (small negative)'], ['$0^+$', 'Left of −7, x + 7 < 0.']], { verify: { t: 'lim', f: 'x + 7', x: -7, dir: '-' }, vans: 0, work: 'top $\\to 1$, bottom $\\to 0^-$' }),
    M('So the limit is', [['−∞'], ['∞', '1 over a tiny negative number is very negative.'], ['1', 'The bottom goes to 0.']], { verify: { t: 'lim', f: '(x + 8)/(x + 7)', x: -7, dir: '-' }, vans: '-oo', work: '$\\frac{1}{0^-} \\to -\\infty$' })],
    '−∞.');
  add('2.5', 3, 'liminf', 2, 'Find $\\lim_{x \\to 8^-}\\frac{x^2 - 8x}{x^2 - 16x + 64}$.', [
    D('Simplify:', 'same', { f: '(x**2 - 8*x)/(x**2 - 16*x + 64)' }, [['$\\frac{x}{x - 8}$', 'x/(x - 8)'], ['$\\frac{x}{x + 8}$', 'x/(x + 8)', 'x² − 16x + 64 = (x − 8)².'], ['$x$', 'x', 'One factor (x − 8) is left on the bottom.']], { work: '$\\frac{x(x - 8)}{(x - 8)^2} = \\frac{x}{x - 8}$' }),
    M('As $x \\to 8^-$:', [['−∞'], ['∞', 'x − 8 < 0 left of 8.'], ['1', 'The bottom goes to 0.']], { verify: { t: 'lim', f: '(x**2 - 8*x)/(x**2 - 16*x + 64)', x: 8, dir: '-' }, vans: '-oo', work: '$\\frac{8}{0^-} \\to -\\infty$' })],
    '−∞.');
  add('2.5', '4–5', 'liminf', 1, 'Find $\\lim_{x \\to \\infty}\\frac{9x + 8}{x - 6}$ and $\\lim_{t \\to -\\infty}\\frac{t^2 + 2}{t^3 + t^2 - 1}$.', [
    N('$\\lim_{x \\to \\infty}\\frac{9x + 8}{x - 6}$ = ?', 9, { t: 'lim', f: '(9*x + 8)/(x - 6)', x: 'oo' }, { traps: [['-4/3', 'Only the leading terms matter: 9x/x.']], work: '$\\frac{9}{1} = 9$' }),
    N('$\\lim_{t \\to -\\infty}\\frac{t^2 + 2}{t^3 + t^2 - 1}$ = ?', 0, { t: 'lim', f: '(x**2 + 2)/(x**3 + x**2 - 1)', x: '-oo' }, { traps: [[1, 'The bottom has the higher power: → 0.']], work: '$\\frac{t^2}{t^3} = \\frac{1}{t} \\to 0$' })],
    '9 and 0.');
  add('2.5', '6–7', 'liminf', 2, 'Find $\\lim_{x \\to 2\\pi^+} x\\csc x$ and $\\lim_{x \\to 6^+}\\ln(x^2 - 36)$.', [
    M('$\\lim_{x \\to 2\\pi^+}\\frac{x}{\\sin x}$:', [['∞'], ['−∞', 'Just past 2π, sin x is small and POSITIVE.'], ['2π', 'sin(2π) = 0: the fraction blows up.']], { verify: { t: 'lim', f: 'x/sin(x)', x: '2*pi', dir: '+' }, vans: 'oo', work: '$\\frac{2\\pi}{0^+} \\to \\infty$' }),
    M('$\\lim_{x \\to 6^+}\\ln(x^2 - 36)$:', [['−∞'], ['0', 'The inside → 0⁺, and ln(0⁺) → −∞.'], ['∞', 'ln of a tiny positive number is very negative.']], { verify: { t: 'lim', f: 'log(x**2 - 36)', x: 6, dir: '+', slow: true }, vans: '-oo', work: '$\\ln(0^+) \\to -\\infty$' })],
    '∞ and −∞.');

  // ================================================ 2.3 Limit laws ================================================
  add('2.3', 2, 'lim', 1, 'Evaluate $\\lim_{x \\to 8}\\frac{x^2 - 8x}{x^2 - 7x - 8}$.', [
    D('Factor:', 'same', { f: '(x**2 - 8*x)/(x**2 - 7*x - 8)' }, [['$\\frac{x(x - 8)}{(x - 8)(x + 1)}$', 'x*(x - 8)/((x - 8)*(x + 1))'], ['$\\frac{x(x - 8)}{(x + 8)(x - 1)}$', 'x*(x - 8)/((x + 8)*(x - 1))', '(x − 8)(x + 1) = x² − 7x − 8.']], { work: '$\\frac{x}{x + 1}$' }),
    N('Limit = ?', '8/9', { t: 'lim', f: '(x**2 - 8*x)/(x**2 - 7*x - 8)', x: 8 }, { work: '$\\frac{8}{9}$' })],
    '8/9.');
  add('2.3', 3, 'lim', 1, 'Evaluate $\\lim_{x \\to 5}\\frac{x^2 - 5x + 4}{x - 5}$, if it exists.', [
    N('The top at $x = 5$ = ?', 4, { t: 'val', f: 'x**2 - 5*x + 4', x: 5 }, { work: '$25 - 25 + 4 = 4$' }),
    M('Nonzero over 0, so the limit', [['does not exist (left −∞, right +∞)'], ['= 0', 'The top is 4, not 0.'], ['= 4', 'Dividing by something → 0 blows up.']], { vall: [[{ t: 'lim', f: '(x**2 - 5*x + 4)/(x - 5)', x: 5, dir: '-' }, '-oo'], [{ t: 'lim', f: '(x**2 - 5*x + 4)/(x - 5)', x: 5, dir: '+' }, 'oo']], work: '$\\frac{4}{0^\\pm}$: does not exist' })],
    'Does not exist.');
  add('2.3', 4, 'lim', 2, 'Find $\\lim_{h \\to 0}\\frac{(9 + h)^3 - 729}{h}$.', [
    D('Expand and simplify:', 'same', { f: '((9 + x)**3 - 729)/x' }, [['$243 + 27h + h^2$', '243 + 27*x + x**2'], ['$243 + 27h + h^3$', '243 + 27*x + x**3', '(9 + h)³ = 729 + 243h + 27h² + h³; divide by h.'], ['$81 + 27h + h^2$', '81 + 27*x + x**2', '3·9² = 243.']], { work: '$\\frac{243h + 27h^2 + h^3}{h} = 243 + 27h + h^2$' }),
    N('Limit = ?', 243, { t: 'lim', f: '((9 + x)**3 - 729)/x', x: 0 }, { work: '$\\lim_{h \\to 0}(243 + 27h + h^2) = 243$' })],
    '243.');
  add('2.3', 5, 'lim', 2, 'Find $\\lim_{h \\to 0}\\frac{(4 + h)^3 - 64}{h}$.', [
    D('Expand and simplify:', 'same', { f: '((4 + x)**3 - 64)/x' }, [['$48 + 12h + h^2$', '48 + 12*x + x**2'], ['$16 + 12h + h^2$', '16 + 12*x + x**2', '3·4² = 48.'], ['$48 + 12h + h^2 - \\frac{64}{h}$', '48 + 12*x + x**2 - 64/x', 'The 64s cancel.']], { work: '$48 + 12h + h^2$' }),
    N('Limit = ?', 48, { t: 'lim', f: '((4 + x)**3 - 64)/x', x: 0 }, { work: '$\\lim_{h \\to 0}(48 + 12h + h^2) = 48$' })],
    '48.');
  add('2.3', 6, 'lim', 1, 'Evaluate $\\lim_{h \\to 0}\\frac{\\sqrt{9 + h} - 3}{h}$.', [
    M('Multiply by the conjugate. The fraction becomes', [['$\\frac{1}{\\sqrt{9 + h} + 3}$'], ['$\\frac{h}{\\sqrt{9 + h} + 3}$', 'The h cancels.']], { work: '$\\frac{h}{h(\\sqrt{9 + h} + 3)}$' }),
    N('Limit = ?', '1/6', { t: 'lim', f: '(sqrt(9 + x) - 3)/x', x: 0 }, { traps: [[6, 'Reciprocal: 1/(3 + 3).']], work: '$\\frac{1}{6}$' })],
    '1/6.');
  add('2.3', 7, 'lim', 2, 'Evaluate $\\lim_{x \\to -3}\\frac{x^2 + 6x + 9}{x^4 - 81}$.', [
    D('Factor and cancel $(x + 3)$:', 'same', { f: '(x**2 + 6*x + 9)/(x**4 - 81)' }, [['$\\frac{x + 3}{(x - 3)(x^2 + 9)}$', '(x + 3)/((x - 3)*(x**2 + 9))'], ['$\\frac{x + 3}{(x - 3)(x^2 - 9)}$', '(x + 3)/((x - 3)*(x**2 - 9))', 'x⁴ − 81 = (x² − 9)(x² + 9).']], { work: '$\\frac{(x + 3)^2}{(x - 3)(x + 3)(x^2 + 9)}$' }),
    N('Limit = ?', 0, { t: 'lim', f: '(x**2 + 6*x + 9)/(x**4 - 81)', x: -3 }, { work: '$\\frac{0}{(-6)(18)} = 0$' })],
    '0.');

  // ================================================ 2.2 Limit of a function ================================================
  var g223 = { x: [-2, 5], y: [-1, 5], name: 'f', alt: 'Graph of f: falling from the upper left through (0, 3) and (1, 2), turning near (2.3, 0.7), up to an open circle (3, 1); a solid dot (3, 3); a new piece from an open circle (3, 4) falling to the right.',
    p: [{ pts: [[-2, 3.6], [0, 3], [1, 2], [2.3, 0.7], [3, 1]] }, { pts: [[3, 4], [4, 3.4], [5, 1.5]] }], o: [[3, 1], [3, 4]], c: [[3, 3]] };
  add('2.2', 3, 'lim', 1, 'For the function $f$ whose graph is given, state each value if it exists. ' + GR(g223), [
    N('(a) $\\lim_{x \\to 1} f(x)$ = ?', 2, { t: 'glim', g: g223, x: 1 }, { work: '(a) $2$' }),
    N('(b) $\\lim_{x \\to 3^-} f(x)$ = ?', 1, { t: 'glim', g: g223, x: 3, dir: '-' }, { traps: [[3, 'That is f(3), the dot.']], work: '(b) $1$' }),
    N('(c) $\\lim_{x \\to 3^+} f(x)$ = ?', 4, { t: 'glim', g: g223, x: 3, dir: '+' }, { work: '(c) $4$' }),
    M('(d) $\\lim_{x \\to 3} f(x)$ = ?', [['does not exist'], ['3', 'That is f(3); the sides go to 1 and 4.'], ['1', 'The right side goes to 4.']], { verify: { t: 'glim', g: g223, x: 3 }, vans: 'dne', work: '(d) does not exist' }),
    N('(e) $f(3)$ = ?', 3, { t: 'gval', g: g223, x: 3 }, { traps: [[1, 'Open circle.'], [4, 'Open circle.']], work: '(e) $3$' })],
    '(a) 2 (b) 1 (c) 4 (d) DNE (e) 3.');
  var g224 = { x: [-5, 10], y: [-2, 6], name: 'h', alt: 'Graph of h: from (−5, 0) up to an open circle (−3, 4), down to a solid point (0, 1); from an open circle (0, −1) up to an open circle (2, 2); then oscillating faster and faster between y = 2 and y = 4 until x = 5; from a solid point (5, 3) up to about (7, 4.8) and down to the right.',
    p: [{ pts: [[-5, 0], [-3, 4], [0, 1]] }, { pts: [[0, -1], [2, 2]] }, { f: '3 - cos(6/(5 - x) - 2)', a: 2, b: 5 }, { pts: [[5, 3], [7, 4.8], [10, 2.5]] }], o: [[-3, 4], [0, -1], [2, 2]] };
  add('2.2', 4, 'lim', 2, 'For the function $h$ whose graph is given, state each value if it exists. ' + GR(g224), [
    N('(a)–(c) $\\lim_{x \\to -3} h(x)$ (both sides agree) = ?', 4, { t: 'glim', g: g224, x: -3 }, { work: '(a) $4$ (b) $4$ (c) $4$' }),
    M('(d) $h(-3)$ = ?', [['does not exist (open circle, no dot)'], ['4', OB_OPEN()]], { verify: { t: 'gval', g: g224, x: -3 }, vans: 'undef', work: '(d) $h(-3)$ does not exist' }),
    N('(e) $\\lim_{x \\to 0^-} h(x)$ = ?', 1, { t: 'glim', g: g224, x: 0, dir: '-' }, { work: '(e) $1$' }),
    N('(f) $\\lim_{x \\to 0^+} h(x)$ = ?', -1, { t: 'glim', g: g224, x: 0, dir: '+' }, { work: '(f) $-1$' }),
    M('(g) $\\lim_{x \\to 0} h(x)$ and (h) $h(0)$:', [['the limit does not exist; $h(0) = 1$'], ['the limit is 1; $h(0) = 1$', 'From the right h goes to −1.'], ['the limit does not exist; $h(0) = -1$', '(0, −1) is an open circle.']], { vall: [[{ t: 'glim', g: g224, x: 0 }, 'dne'], [{ t: 'gval', g: g224, x: 0 }, 1]], work: '(g) does not exist (h) $h(0) = 1$' })],
    '(a)–(c) 4 (d) DNE (e) 1 (f) −1 (g) DNE (h) 1.', '(a)–(h)');
  add('2.2', 4, 'lim', 2, 'For the function $h$ whose graph is given, state each value if it exists. ' + GR(g224), [
    N('(i) $\\lim_{x \\to 2} h(x)$ = ?', 2, { t: 'glim', g: g224, x: 2 }, { work: '(i) $2$' }),
    M('(j) $h(2)$ = ?', [['does not exist'], ['2', OB_OPEN()]], { verify: { t: 'gval', g: g224, x: 2 }, vans: 'undef', work: '(j) does not exist' }),
    N('(k) $\\lim_{x \\to 5^+} h(x)$ = ?', 3, { t: 'glim', g: g224, x: 5, dir: '+' }, { work: '(k) $3$' }),
    M('(l) $\\lim_{x \\to 5^-} h(x)$ = ?', [['does not exist (it keeps oscillating between 2 and 4)'], ['3', 'Left of 5 the curve never settles: it swings between 2 and 4.'], ['4', 'It swings: no single value.']], { verify: { t: 'glim', g: g224, x: 5, dir: '-' }, vans: 'dne', work: '(l) does not exist' })],
    '(i) 2 (j) DNE (k) 3 (l) DNE.', '(i)–(l)');
  add('2.2', 5, 'lim', 2, 'For $f(x) = \\frac{1}{1 + e^{1/x}}$ find the one-sided limits at 0 and the limit.', [
    M('As $x \\to 0^-$, $\\frac{1}{x} \\to -\\infty$ and $e^{1/x} \\to$', [['0'], ['∞', 'That is the right side.']], { verify: { t: 'lim', f: 'exp(1/x)', x: 0, dir: '-' }, vans: 0, work: '$e^{1/x} \\to 0$' }),
    N('(a) $\\lim_{x \\to 0^-} f(x)$ = ?', 1, { t: 'lim', f: '1/(1 + exp(1/x))', x: 0, dir: '-' }, { work: '(a) $\\frac{1}{1 + 0} = 1$' }),
    N('(b) $\\lim_{x \\to 0^+} f(x)$ = ?', 0, { t: 'lim', f: '1/(1 + exp(1/x))', x: 0, dir: '+' }, { work: '(b) $\\frac{1}{1 + \\infty} \\to 0$' }),
    M('(c) $\\lim_{x \\to 0} f(x)$:', [['does not exist'], ['1/2', '1/(1 + e⁰) is f near nothing: the sides differ.'], ['0', 'Left side is 1.']], { vall: [[{ t: 'lim', f: '1/(1 + exp(1/x))', x: 0, dir: '-' }, 1], [{ t: 'lim', f: '1/(1 + exp(1/x))', x: 0, dir: '+' }, 0]], work: '(c) $1 \\ne 0$: does not exist' })],
    '(a) 1 (b) 0 (c) DNE.');
  function OB_OPEN() { return 'An open circle is a hole: the function does not take that value there.'; }

  ST.addBank(K.items);
  return { items: K.items, graphs: { g421: g421, g262: g262, g251: g251, g223: g223, g224: g224 } };
});
