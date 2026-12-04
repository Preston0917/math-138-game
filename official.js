/* MATH 138 — the problems from the graded Exam 1, Exam 2 and Quizzes 2, 3, 4, 6, 7, 8, 9 (Fall 2026), rebuilt as
   step-by-step problems. Only the math is here (no names, no scores, no photos). The solutions are derived here, not
   copied from the papers: where the paper answer was wrong, the step carries a note that names the exact slip.
   Every typed answer, table cell, plot target and formula option carries a `verify` spec; test/official-test.js re-derives
   each one numerically (wrong formula options must FAIL their check). Graphs are drawn from data in the stem
   (⟦graph:{…}⟧, see mathfmt.js) and the graph answers are re-read from that same data.
   Also exports `makeKit`, the authoring kit that webassign.js uses.
   UMD: browser global M138_OFFICIAL_BANK (items are also appended to window.M138_OFFICIAL), or require() in node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./steps.js'), require('./content.js'), require('./mathfmt.js'));
  else {
    root.M138_OFFICIAL_BANK = factory(root.M138, root.M138Steps, root.M138Content, root.M138Math);
    root.M138_OFFICIAL = (root.M138_OFFICIAL || []).concat(root.M138_OFFICIAL_BANK.items.map(function (it) { return { type: 'steps', prebuilt: it }; }));
  }
})(typeof self !== 'undefined' ? self : this, function (E, ST, CT, MF) {
  'use strict';
  var H = CT.H, F = E.F;

  // =============================== authoring kit (shared with webassign.js) ===============================
  function makeKit(cfg) {
    var items = [], cur = null;
    function seed(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return E.mulberry32(h >>> 0); }
    function frac(a) { if (typeof a === 'number') { if (Number.isInteger(a)) return F(a);
        for (var d = 2; d <= 1000; d++) if (Math.abs(a * d - Math.round(a * d)) < 1e-9 * d) return F(Math.round(a * d), d);
        throw new Error('kit: ' + a + ' is not a simple fraction (' + cur + ')'); }
      var m = String(a).replace('−', '-').split('/'); return F(+m[0], m.length > 1 ? +m[1] : 1); }
    function evalExpr(e) { // eslint-disable-next-line no-new-func
      return Function('var sqrt=Math.sqrt,pi=Math.PI,log=Math.log,exp=Math.exp,sin=Math.sin,cos=Math.cos,tan=Math.tan;return (' + String(e) + ');')(); }
    // N: typed exact (rational) answer.  traps: [[value, note], …]
    function N(prompt, ans, verify, o) { o = o || {}; var s = H.num(prompt, frac(ans), { verify: verify, work: o.work, hints: o.hints, traps: (o.traps || []).map(function (t) { return [frac(t[0]), t[1]]; }) }); s.pace = o.pace || 'compute'; if (o.explain) s.explain = o.explain; return s; }
    // X: typed decimal / π / √ answer within `tol`; `exact` = expression of the exact value (what gets verified)
    function X(prompt, exact, text, tol, verify, o) { o = o || {}; var v = evalExpr(exact);
      return { kind: 'dec', prompt: prompt, answer: v, exact: exact, tol: tol, answerText: text, hints: o.hints || [], explain: o.explain || '', work: o.work || '', verify: verify, pace: o.pace || 'compute',
        traps: (o.traps || []).map(function (t) { return { val: typeof t[0] === 'number' ? t[0] : evalExpr(t[0]), note: t[1] }; }) }; }
    // M: multiple choice. opts = [[text, note?], …] (the first is right; they are shuffled per problem).
    //    o.verify + o.vans: the right option's claim;  o.vall: [[spec, ans], …] several claims;  o.checks (D builds these)
    function M(prompt, opts, o) { o = o || {}; var r = seed(cur + '|' + prompt), idx = opts.map(function (_, i) { return i; }), sh = E.shuffle(r, idx.slice());
      var s = { kind: 'mc', prompt: prompt, choices: sh.map(function (i) { return opts[i][0]; }), correct: sh.indexOf(0), notes: sh.map(function (i) { return i === 0 ? '' : (opts[i][1] || ''); }),
        answerText: opts[0][0], hints: o.hints || [], explain: o.explain || '', work: o.work || '', pace: o.pace || 'recall' };
      if (o.checks) s.checks = o.checks; if (o.verify) { s.verify = o.verify; s.vans = o.vans; } if (o.vall) s.vall = o.vall;
      return s; }
    // D: pick the formula. opts = [[tex, js-expr, note?], …], first right. kind: deriv | deriv2 | anti | implx | same | same2
    function D(prompt, kind, base, opts, o) { o = o || {};
      var checks = opts.map(function (op, i) { var spec = { t: kind, g: op[1] }; Object.keys(base).forEach(function (k) { spec[k] = base[k]; }); return { i: i, spec: spec, pass: i === 0 }; });
      var s = M(prompt, opts.map(function (op) { return [op[0], op[2]]; }), { work: o.work, hints: o.hints, explain: o.explain, pace: o.pace || 'compute', checks: checks });
      s.checks.forEach(function (c) { c.choice = s.choices.indexOf(opts[c.i][0]); });
      return s; }
    function T(prompt, headers, rows, o) { var s = H.table(prompt, headers, rows, o || {}); if (o && o.explain) s.explain = o.explain; return s; }
    function P(prompt, spec, o) { var s = H.plot(prompt, spec, o || {}); if (o && o.explain) s.explain = o.explain; return s; }
    function cell(ans, verify, note) { var c = { in: 'num', ans: frac(ans), verify: verify, note: note }; if (verify && verify.t === 'valr') c.tol = verify.tol; return c; }
    function sign(ans, verify, note) { return { in: 'sign', ans: ans, verify: verify, note: note || 'plug the test point into the derivative' }; }
    function pick(opts, ans, note) { return { in: 'pick', opts: opts, ans: ans, note: note }; }
    // sign chart of f′ (or f″ with second = true): intervals between the cut points, a test x, the sign, and ↗/↘ (∪/∩)
    function chart(prompt, fpy, cuts, signs, o) { o = o || {}; var second = !!o.second, ends = [-Infinity].concat(cuts, [Infinity]), rows = [];
      for (var i = 0; i + 1 < ends.length; i++) { var lo = ends[i], hi = ends[i + 1], tp = lo === -Infinity ? hi - 1 : hi === Infinity ? lo + 1 : (lo + hi) / 2;
        rows.push([H.iv(lo === -Infinity ? lo : frac(lo), hi === Infinity ? hi : frac(hi)), H.testCell(lo === -Infinity ? lo : frac(lo), hi === Infinity ? hi : frac(hi)),
          sign(signs[i], { t: second ? 'd2sign' : 'dsign', f: fpy, x: tp }, (o.notes && o.notes[i]) || (second ? 'plug the test point into f″' : 'plug the test point into f′')),
          pick(second ? H.CONC : H.INC, signs[i] === '+' ? 0 : 1, second ? 'f″ > 0 ∪, f″ < 0 ∩' : 'f′ > 0 ↗, f′ < 0 ↘')]); }
      return T(prompt, ['Interval', 'Test x', second ? 'Sign of $f\'\'$' : 'Sign of $f\'$', 'f is'], rows, { work: o.work, answerText: 'signs ' + signs.join(' '), explain: o.explain }); }
    // closed-interval table: f at each candidate x
    function valTable(prompt, fpy, xs, o) { o = o || {};
      return T(prompt, ['x'].concat(xs.map(function (x) { return String(x).replace('-', '−'); })), [['f(x)'].concat(xs.map(function (x) { return cell(evalExpr(fpy.replace(/x/g, '(' + x + ')')), { t: 'val', f: fpy, x: x }, o.note); }))],
        { work: o.work, answerText: 'f at ' + xs.join(', '), explain: o.explain }); }
    function GR(g) { return MF.graph.token(g); }
    var READ = { t: 'read' };
    var TOPIC_HINT = { lim: 'Plug in first. 0/0 means simplify (factor, conjugate) before plugging in again.', liminf: 'Nonzero over zero blows up: find the SIGN of the top and bottom on that side.',
      power: 'Power rule: bring the exponent down, lower it by one. Rewrite roots and 1/x as powers first.', prodquot: 'Product: f′g + fg′. Quotient: (low·d-high − high·d-low) / low².',
      trig: '(sin x)′ = cos x, (cos x)′ = −sin x, (tan x)′ = sec² x, (sec x)′ = sec x tan x.', chain: 'Chain rule: outside′(inside) · inside′.', implicit: 'Differentiate both sides in x; every y-term picks up a y′. Then solve for y′.',
      logder: '(ln u)′ = u′/u and (eᵘ)′ = eᵘ·u′.', posvel: 'v = s′, a = v′.', relrates: 'Write the equation, differentiate in t, THEN plug in the numbers.',
      maxmin: 'Closed interval: test f at the endpoints and at the critical numbers.', shapes: 'f′ sign → up/down; f″ sign → concavity. Use a sign chart.',
      lhop: 'Check the form first (0/0 or ∞/∞), then take top′ over bottom′ (separately — not the quotient rule).', optim: 'Write the quantity in ONE variable using the constraint, then set its derivative to 0.',
      antider: 'Reverse the power rule: raise the exponent by one, divide by the new exponent. Check by differentiating.', riemann: 'Δx = (b − a)/n.', defint: 'FTC: F(top) − F(bottom).' };
    function autoHint(s, topic) {
      var v = s.verify || {}, t = v.t;
      if (t === 'glim' || t === 'gval' || t === 'gcomb') return 'Read it off the graph: an open circle is NOT a value of the function; a solid dot is. A limit only cares where the curve is heading.';
      if (s.kind === 'table') return 'Fill one box at a time; each box is checked on its own.';
      if (s.kind === 'plot') return s.mode === 'regions' ? 'Between the cuts, test one x in the derivative: + means rising, − means falling.' : 'Tap the grid: points snap to the nearest crossing. Tap a point again to remove it.';
      if (s.checks && s.checks[0]) { var k = s.checks[0].spec.t;
        if (k === 'anti') return 'Differentiate each choice: the right one gives back the original function.';
        if (k === 'implx') return TOPIC_HINT.implicit; if (k === 'same' || k === 'same2') return 'Expand or factor carefully; check one choice by plugging in a number.'; }
      var H2 = { val: 'Plug the x-value into the function.', d: 'Differentiate first, then plug in.', lim: v.x === 'oo' || v.x === '-oo' ? 'Divide top and bottom by the highest power of x in the bottom.' : TOPIC_HINT.lim,
        crit: 'Set f′(x) = 0 and solve.', infl: 'Set f″(x) = 0 and check that the sign of f″ changes.', absmax: TOPIC_HINT.maxmin, absmin: TOPIC_HINT.maxmin, argmax: TOPIC_HINT.optim, argmin: TOPIC_HINT.optim,
        impt: TOPIC_HINT.relrates, impl: TOPIC_HINT.implicit, tanline: 'Point-slope: y − f(a) = f′(a)(x − a).', tanb: 'Point-slope: y − f(a) = f′(a)(x − a); then solve for y.' };
      return H2[t] || TOPIC_HINT[topic] || 'Write down what you know, then take one step.';
    }
    function plainOf(w) { return MF.strip(w || '').replace(/\\\\/g, ' ').replace(/\s+/g, ' ').trim(); }
    // add({id, topic, level, src}, stem, steps, explain)
    function add(o, stem, steps, explain) {
      cur = o.id;
      steps.forEach(function (st) {
        if (!st.hints || !st.hints.length) st.hints = [autoHint(st, o.topic)];
        if (!st.explain) { var pw = plainOf(st.work); st.explain = !pw ? 'Answer: ' + st.answerText : pw.length < 12 ? plainOf(st.prompt).replace(/[\s?:=]+$/, '') + ': ' + pw : pw; }   // a bare result gets its question in front
        if (!st.pace) st.pace = 'compute';
      });
      var it = { type: 'steps', guided: true, topic: o.topic, level: o.level || 2, source: o.src, official: true, id: cfg.prefix + o.id, ref: o.src, label: cfg.label(o.src),
        prompt: stem, steps: steps, answerText: steps[steps.length - 1].answerText, explain: explain, hints: [], meta: { gen: cfg.gen, src: o.src, note: o.note || '' } };
      it[cfg.flag] = true;
      items.push(it); return it;
    }
    function at(id) { cur = id; return id; }
    return { items: items, N: N, X: X, M: M, D: D, T: T, P: P, cell: cell, sign: sign, pick: pick, chart: chart, valTable: valTable, GR: GR, READ: READ, add: add, at: at, frac: frac, evalExpr: evalExpr, H: H };
  }

  // =============================== Exams and quizzes ===============================
  var K = makeKit({ prefix: 'official-', gen: 'official', flag: 'exam', label: function (src) { return 'Official: ' + src; } });
  var N = K.N, X = K.X, M = K.M, D = K.D, T = K.T, P = K.P, cell = K.cell, chart = K.chart, valTable = K.valTable, GR = K.GR, at = K.at;
  function add(id, topic, level, src, stem, steps, explain) { at(id); return K.add({ id: id, topic: topic, level: level, src: src }, stem, steps, explain); }
  var E1 = function (n) { return 'Exam 1 #' + n + ', Fall 2026'; }, E2 = function (n) { return 'Exam 2 #' + n + ', Fall 2026'; }, QZ = function (q, n) { return 'Quiz ' + q + ' #' + n + ', Fall 2026'; };
  var OPEN = 'An open circle is a hole: the curve does not take that value.';

  // ------------------------------------------------ EXAM 1 ------------------------------------------------
  add('e1-1', 'lim', 1, E1('1'), 'Find each limit. (a) $\\lim_{x \\to 2}(x^2 + 3x - 1)$  (b) $\\lim_{x \\to 3}\\frac{x^2 - 9}{x - 3}$  (c) $\\lim_{x \\to 4}\\frac{\\sqrt{x + 5} - 3}{x - 4}$', [
    N('(a) A polynomial: plug in. $2^2 + 3(2) - 1$ = ?', 9, { t: 'lim', f: 'x**2 + 3*x - 1', x: 2 }, { work: '(a) $4 + 6 - 1 = 9$' }),
    M('(b) Plug in $x = 3$. What do you get?', [['0/0: factor and cancel'], ['0, so the limit is 0', '0/0 is not 0. It means: do more algebra.'], ['the limit does not exist', '0/0 does not mean "does not exist".']], { work: '(b) $\\frac{0}{0}$: factor $x^2 - 9 = (x - 3)(x + 3)$' }),
    N('(b) Cancel $(x - 3)$: $x + 3$ at $x = 3$ = ?', 6, { t: 'lim', f: '(x**2 - 9)/(x - 3)', x: 3 }, { work: '$\\lim_{x \\to 3}(x + 3) = 6$' }),
    M('(c) Plug in $x = 4$: $\\frac{\\sqrt{9} - 3}{0} = \\frac{0}{0}$. Multiply top and bottom by', [['$\\sqrt{x + 5} + 3$ (the conjugate)'], ['$\\sqrt{x + 5} - 3$', 'Flip the sign in the middle: the conjugate.'], ['$x - 4$', 'That does not clear the root.']], { work: '(c) multiply by $\\frac{\\sqrt{x+5}+3}{\\sqrt{x+5}+3}$: top becomes $x - 4$' }),
    N('(c) After cancelling, $\\frac{1}{\\sqrt{x + 5} + 3}$ at $x = 4$ = ?', '1/6', { t: 'lim', f: '(sqrt(x + 5) - 3)/(x - 4)', x: 4 }, { traps: [[6, 'It is the reciprocal: 1/(3 + 3).'], ['1/3', 'Both terms: √9 + 3 = 6, not 3.']], work: '$\\frac{1}{3 + 3} = \\frac{1}{6}$' })],
    '(a) 9 (b) 6 (c) 1/6.');

  var gE1 = { x: [-12, 12], y: [-8, 8], lab: 2, name: 'f', alt: 'Graph of f: a valley with a hole at (−8, −6) and a solid dot at (−8, −3); solid point (−2, 3); a vertical asymptote at x = −2 going up on the right; an open circle at (6, 2); a solid dot at (6, 5).',
    p: [{ pts: [[-12, 4], [-8, -6], [-4, 0], [-2, 3]] }, { f: '3.2 + 0.3*(1/(x + 2) - 1/0.3)', a: -2, b: -1.7 }, { pts: [[-1.7, 3.2], [-1, 1.8], [0.3, 1.2], [2, 3], [2.5, 3.1], [4, 2.6], [6, 2]] }, { pts: [[6, 5], [7, 5.4], [10, 0], [12, -4]] }],
    o: [[-8, -6], [6, 2]], c: [[-8, -3]], va: [-2] };
  add('e1-2', 'lim', 2, E1('2'), 'Use the graph of $f$ to find each limit or value (grid squares are 1 unit). ' + GR(gE1), [
    M('(a) $\\lim_{x \\to -8} f(x)$ = ?', [['−6'], ['does not exist', 'That was the Exam 1 answer. A HOLE does not stop a limit: from both sides the curve heads to −6, so the limit is −6.'], ['−3', 'That is the solid dot f(−8). The limit is where the curve heads, not the dot.']], { verify: { t: 'glim', g: gE1, x: -8 }, vans: -6, work: '(a) both sides head to the hole: $\\lim_{x \\to -8} f(x) = -6$' }),
    M('(b) $\\lim_{x \\to -2^+} f(x)$ = ?', [['+∞'], ['3', 'That is the LEFT piece (and f(−2)). Right of −2 the curve shoots up the asymptote.'], ['−∞', 'Right of x = −2 it goes UP.']], { verify: { t: 'glim', g: gE1, x: -2, dir: '+' }, vans: 'oo', work: '(b) $\\lim_{x \\to -2^+} f(x) = \\infty$' }),
    M('(c) $\\lim_{x \\to 6} f(x)$ = ?', [['does not exist (left 2, right 5)'], ['5', 'That is only the right side (and f(6)).'], ['2', 'That is only the left side.']], { verify: { t: 'glim', g: gE1, x: 6 }, vans: 'dne', work: '(c) left $\\to 2$, right $\\to 5$: does not exist' }),
    N('(d) $\\lim_{x \\to 2^-} f(x)$ = ?', 3, { t: 'glim', g: gE1, x: 2, dir: '-' }, { work: '(d) $\\lim_{x \\to 2^-} f(x) = 3$' }),
    N('(e) $f(-8)$ = ?', -3, { t: 'gval', g: gE1, x: -8 }, { traps: [[-6, OPEN + ' f(−8) is the solid dot.']], work: '(e) $f(-8) = -3$ (solid dot)' }),
    N('(f) $f(6)$ = ?', 5, { t: 'gval', g: gE1, x: 6 }, { traps: [[2, OPEN + ' f(6) is the solid dot at height 5.']], work: '(f) $f(6) = 5$' })],
    '(a) −6 (b) ∞ (c) DNE (d) 3 (e) −3 (f) 5. A hole has a limit; an open circle is not a value.');

  add('e1-3', 'lim', 2, E1('3'), 'Find $\\lim_{x \\to 3}\\frac{x^2 - 9}{x^2 - 5x + 6}$.', [
    M('Plug in $x = 3$:', [['0/0: factor top and bottom'], ['18/0, so ±∞', 'The bottom is 9 − 15 + 6 = 0, and the top is 9 − 9 = 0 too.'], ['0', '0/0 is not 0.']], { work: '$\\frac{9 - 9}{9 - 15 + 6} = \\frac{0}{0}$' }),
    D('Factor the denominator $x^2 - 5x + 6$:', 'same', { f: 'x**2 - 5*x + 6' }, [['$(x - 2)(x - 3)$', '(x - 2)*(x - 3)'], ['$(x + 3)(x + 2)$', '(x + 3)*(x + 2)', 'That was the Exam 1 slip: (x + 3)(x + 2) = x² + 5x + 6. The middle term is −5x, so both signs are minus.'], ['$(x - 6)(x + 1)$', '(x - 6)*(x + 1)', 'That multiplies to −6, not +6.']], { work: '$\\frac{(x - 3)(x + 3)}{(x - 3)(x - 2)}$' }),
    N('Cancel $(x - 3)$: $\\frac{x + 3}{x - 2}$ at $x = 3$ = ?', 6, { t: 'lim', f: '(x**2 - 9)/(x**2 - 5*x + 6)', x: 3 }, { traps: [[-6, 'Check the signs: (3 + 3)/(3 − 2) = 6.']], work: '$\\frac{3 + 3}{3 - 2} = 6$' })],
    'Factor, cancel (x − 3): the limit is 6.');

  add('e1-4', 'power', 2, E1('4'), 'Use the definition of the derivative to find the slope of the tangent line to $f(x) = x^2 + 2x - 2$ at $x = 2$.', [
    N('$f(2)$ = ?', 6, { t: 'val', f: 'x**2 + 2*x - 2', x: 2 }, { work: '$f(2) = 4 + 4 - 2 = 6$' }),
    D('$f(2 + h) - f(2)$ simplifies to', 'same', { f: '(2 + x)**2 + 2*(2 + x) - 2 - 6' }, [['$h^2 + 6h$', 'x**2 + 6*x'], ['$h^2 + 4h$', 'x**2 + 4*x', 'That drops the 2h from 2(2 + h) — the Exam 1 slip that gave slope 4.'], ['$h^2 + 6h + 6$', 'x**2 + 6*x + 6', 'Subtract f(2) = 6: the constants cancel.']], { work: '$(4 + 4h + h^2) + (4 + 2h) - 2 - 6 = h^2 + 6h$' }),
    N('Divide by $h$ and let $h \\to 0$: slope = ?', 6, { t: 'd', f: 'x**2 + 2*x - 2', x: 2 }, { traps: [[4, 'That loses the 2h/h = 2 term (the Exam 1 answer was 4).']], work: '$\\lim_{h \\to 0}(h + 6) = 6$' })],
    'Slope 6.');

  add('e1-5', 'power', 2, E1('5'), 'Use the definition of the derivative to find the tangent line to $f(x) = 2x^3 - 3x^2 + 4x - 1$ at $x = 0$.', [
    N('$f(0)$ = ?', -1, { t: 'val', f: '2*x**3 - 3*x**2 + 4*x - 1', x: 0 }, { work: '$f(0) = -1$' }),
    D('In general, $(x + h)^3$ =', 'same2', { f: '(x + y)**3' }, [['$x^3 + 3x^2h + 3xh^2 + h^3$', 'x**3 + 3*x**2*y + 3*x*y**2 + y**3'], ['$x^3 + 2x^2h + 2xh^2 + h^3$', 'x**3 + 2*x**2*y + 2*x*y**2 + y**3', 'That was the Exam 1 expansion: the coefficients of a cube are 1, 3, 3, 1.'], ['$x^3 + h^3$', 'x**3 + y**3', 'You cannot cube term by term.']], { work: '$(x + h)^3 = x^3 + 3x^2h + 3xh^2 + h^3$' }),
    D('At $x = 0$: $\\frac{f(h) - f(0)}{h}$ =', 'same', { f: '(2*x**3 - 3*x**2 + 4*x - 1 + 1)/x' }, [['$2h^2 - 3h + 4$', '2*x**2 - 3*x + 4'], ['$2h^2 - 3h + 4 - \\frac{1}{h}$', '2*x**2 - 3*x + 4 - 1/x', 'Subtract f(0) = −1: the −1 and +1 cancel.'], ['$2h^3 - 3h^2 + 4h$', '2*x**3 - 3*x**2 + 4*x', 'Divide by h.']], { work: '$\\frac{2h^3 - 3h^2 + 4h}{h} = 2h^2 - 3h + 4$' }),
    N('Let $h \\to 0$: slope $m$ = ?', 4, { t: 'd', f: '2*x**3 - 3*x**2 + 4*x - 1', x: 0 }, { work: '$m = 4$' }),
    M('Tangent line:', [['$y = 4x - 1$'], ['$y = 4x + 1$', 'It passes through (0, f(0)) = (0, −1).'], ['$y = -x + 4$', 'Slope 4, intercept −1.']], { verify: { t: 'tanline', f: '2*x**3 - 3*x**2 + 4*x - 1', x: 0 }, vans: [4, -1], work: '$y - (-1) = 4(x - 0) \\Rightarrow y = 4x - 1$' })],
    'y = 4x − 1.');

  add('e1-6a', 'prodquot', 2, E1('6a'), 'Differentiate $y = \\frac{4x^3 + 2x^2 + 5}{x^2}$.', [
    M('Easiest route:', [['divide first: $y = 4x + 2 + 5x^{-2}$'], ['derivative of the top over derivative of the bottom', 'That is not a rule. Use the quotient rule or simplify first.'], ['the product rule', 'There is no product; it is a quotient (or simplify first).']], { work: '$y = 4x + 2 + 5x^{-2}$' }),
    D('$y\'$ =', 'deriv', { f: '(4*x**3 + 2*x**2 + 5)/x**2' }, [['$4 - \\frac{10}{x^3}$', '4 - 10/x**3'], ['$\\frac{12x^2 + 4x - 2x(4x^3 + 2x^2 + 5)}{x^4}$', '(12*x**2 + 4*x - 2*x*(4*x**3 + 2*x**2 + 5))/x**4', 'That forgets to multiply f′ by g = x² (the Exam 1 slip): low·d-high is x²(12x² + 4x).'], ['$\\frac{12x^2 + 4x}{2x}$', '(12*x**2 + 4*x)/(2*x)', 'Top′ over bottom′ is not the quotient rule.'], ['$4 + \\frac{10}{x^3}$', '4 + 10/x**3', '(5x^(−2))′ = −10x^(−3).']], { work: '$y\' = 4 - 10x^{-3} = 4 - \\frac{10}{x^3}$' }),
    N('Check: $y\'(1)$ = ?', -6, { t: 'd', f: '(4*x**3 + 2*x**2 + 5)/x**2', x: 1 }, { work: '$y\'(1) = 4 - 10 = -6$' })],
    'y′ = 4 − 10/x³.');

  add('e1-6b', 'prodquot', 2, E1('6b'), 'Differentiate $y = (x^2 - 3x + 1)(2x^3 + x)$.', [
    D('Product rule: $y\'$ =', 'deriv', { f: '(x**2 - 3*x + 1)*(2*x**3 + x)' }, [['$(2x - 3)(2x^3 + x) + (x^2 - 3x + 1)(6x^2 + 1)$', '(2*x - 3)*(2*x**3 + x) + (x**2 - 3*x + 1)*(6*x**2 + 1)'], ['$(2x - 3)(6x^2 + 1)$', '(2*x - 3)*(6*x**2 + 1)', 'The derivative of a product is not the product of the derivatives.'], ['$(2x - 3)(2x^3 + x) - (x^2 - 3x + 1)(6x^2 + 1)$', '(2*x - 3)*(2*x**3 + x) - (x**2 - 3*x + 1)*(6*x**2 + 1)', 'Product rule ADDS: f′g + fg′.']], { work: '$y\' = (2x - 3)(2x^3 + x) + (x^2 - 3x + 1)(6x^2 + 1)$' }),
    D('Expanded:', 'deriv', { f: '(x**2 - 3*x + 1)*(2*x**3 + x)' }, [['$10x^4 - 24x^3 + 9x^2 - 6x + 1$', '10*x**4 - 24*x**3 + 9*x**2 - 6*x + 1'], ['$10x^4 - 24x^3 + 7x^2 - 6x + 1$', '10*x**4 - 24*x**3 + 7*x**2 - 6*x + 1', 'x² terms: 2x² + x² + 6x² = 9x².'], ['$12x^4 - 24x^3 + 9x^2 - 6x + 1$', '12*x**4 - 24*x**3 + 9*x**2 - 6*x + 1', 'x⁴ terms: 4x⁴ + 6x⁴ = 10x⁴.']], { work: '$= 10x^4 - 24x^3 + 9x^2 - 6x + 1$' }),
    N('$y\'(1)$ = ?', -10, { t: 'd', f: '(x**2 - 3*x + 1)*(2*x**3 + x)', x: 1 }, { work: '$y\'(1) = 10 - 24 + 9 - 6 + 1 = -10$' })],
    'y′ = 10x⁴ − 24x³ + 9x² − 6x + 1.');

  add('e1-7', 'prodquot', 2, E1('7'), 'Differentiate $y = \\frac{3x^2 + 3}{x^4 + 3}$.', [
    M('Quotient rule:', [['$\\frac{u\'v - uv\'}{v^2}$ (low·d-high − high·d-low over low²)'], ['$\\frac{uv\' - u\'v}{v^2}$', 'Order matters: u′v comes first.'], ['$\\frac{u\'}{v\'}$', 'That is not the quotient rule.']]),
    D('$y\'$ =', 'deriv', { f: '(3*x**2 + 3)/(x**4 + 3)' }, [['$\\frac{-6x^5 - 12x^3 + 18x}{(x^4 + 3)^2}$', '(-6*x**5 - 12*x**3 + 18*x)/(x**4 + 3)**2'], ['$\\frac{6x^5 + 12x^3 - 18x}{(x^4 + 3)^2}$', '(6*x**5 + 12*x**3 - 18*x)/(x**4 + 3)**2', 'The order is swapped: it is 6x(x⁴ + 3) − (3x² + 3)(4x³).'], ['$\\frac{6x}{4x^3}$', '6*x/(4*x**3)', 'Top′ over bottom′ is not the quotient rule.']], { work: '$y\' = \\frac{6x(x^4 + 3) - (3x^2 + 3)(4x^3)}{(x^4 + 3)^2} = \\frac{-6x^5 - 12x^3 + 18x}{(x^4 + 3)^2}$' }),
    N('$y\'(2)$ = ?', '-252/361', { t: 'd', f: '(3*x**2 + 3)/(x**4 + 3)', x: 2 }, { work: '$\\frac{-192 - 96 + 36}{19^2} = -\\frac{252}{361}$' })],
    'y′ = (−6x⁵ − 12x³ + 18x)/(x⁴ + 3)².');

  add('e1-8', 'liminf', 1, E1('8'), 'Find $\\lim_{x \\to \\infty}\\frac{3x^6 - 2x^2 + 5}{4x^6 + 4x - 1}$.', [
    M('Divide top and bottom by', [['$x^6$ (the highest power in the bottom)'], ['$x$', 'Divide by the highest power, x⁶.'], ['nothing: plug in ∞', '∞/∞ is indeterminate.']], { work: 'Divide by $x^6$' }),
    N('Limit = ?', '3/4', { t: 'lim', f: '(3*x**6 - 2*x**2 + 5)/(4*x**6 + 4*x - 1)', x: 'oo' }, { traps: [['-5', 'Only the leading terms matter as x → ∞.']], work: '$\\frac{3 - 0 + 0}{4 + 0 - 0} = \\frac{3}{4}$' })],
    '3/4.');

  add('e1-9', 'lim', 2, E1('9'), 'Find $\\lim_{x \\to 0}\\frac{\\sqrt{x + 2} - \\sqrt{2}}{x}$.', [
    M('Plug in $x = 0$:', [['0/0: do algebra first'], ['−∞', 'That was the Exam 1 answer: it comes from plugging in 0 BEFORE cancelling. 0/0 means rationalise first.'], ['0', '0/0 is not 0.']], { work: '$\\frac{\\sqrt{2} - \\sqrt{2}}{0} = \\frac{0}{0}$' }),
    M('Multiply by the conjugate. The new numerator is', [['$x$ (because $(x + 2) - 2 = x$)'], ['$x + 4$', '(√(x+2))² − (√2)² = x + 2 − 2.'], ['$\\sqrt{x}$', 'Square each root: (x + 2) − 2.']], { work: '$\\frac{(x + 2) - 2}{x(\\sqrt{x + 2} + \\sqrt{2})} = \\frac{1}{\\sqrt{x + 2} + \\sqrt{2}}$' }),
    X('Limit (decimals fine) = ?', '1/(2*sqrt(2))', '≈ 0.3536 (= √2/4)', 0.0006, { t: 'lim', f: '(sqrt(x + 2) - sqrt(2))/x', x: 0 }, { work: '$\\frac{1}{2\\sqrt{2}} = \\frac{\\sqrt{2}}{4} \\approx 0.3536$' })],
    '1/(2√2) = √2/4 ≈ 0.354.');

  add('e1-10', 'posvel', 2, E1('10'), 'A ball is thrown down from 256 ft: its height is $s(t) = 256 - 8t - 16t^2$ (feet, seconds). (a) Find the velocity at $t = 3$. (b) When does it hit the ground, and how fast is it going then?', [
    D('$v(t) = s\'(t)$ =', 'deriv', { f: '256 - 8*x - 16*x**2' }, [['$-8 - 32t$', '-8 - 32*x'], ['$-8 - 16t$', '-8 - 16*x', '(16t²)′ = 32t.'], ['$256 - 8 - 32t$', '256 - 8 - 32*x', 'The constant 256 differentiates to 0.']], { work: '$v(t) = -8 - 32t$' }),
    N('(a) $v(3)$ = ? (ft/s)', -104, { t: 'd', f: '256 - 8*x - 16*x**2', x: 3 }, { traps: [[104, 'It is moving DOWN: the velocity is negative.']], work: '(a) $v(3) = -8 - 96 = -104$ ft/s' }),
    X('(b) $s(t) = 0$: $16t^2 + 8t - 256 = 0$. Time (s) = ?', '(-1 + sqrt(257))/4', '≈ 3.758 s', 0.002, { t: 'val', f: '256 - 8*x - 16*x**2', zero: true }, { work: '(b) $2t^2 + t - 32 = 0 \\Rightarrow t = \\frac{-1 + \\sqrt{257}}{4} \\approx 3.758$ s' }),
    X('(b) Speed at impact (ft/s) = ?', '8*sqrt(257)', '≈ 128.25 ft/s (= 8√257)', 0.05, { t: 'expr', e: '-(-8 - 32*(-1 + sqrt(257))/4)' }, { traps: [[37.4, 'That was the Exam 1 answer: it used g = 9.8 (metres). The height formula is given in feet: just evaluate |v(t)| at the landing time.']], work: '$|v| = |-8 - 32t| = 8\\sqrt{257} \\approx 128.25$ ft/s' })],
    '(a) −104 ft/s (b) t = (−1 + √257)/4 ≈ 3.76 s, speed 8√257 ≈ 128.25 ft/s.');

  // ------------------------------------------------ EXAM 2 ------------------------------------------------
  add('e2-1', 'implicit', 2, E2('1'), 'Find $\\frac{dy}{dx}$ by implicit differentiation: $x^2 + xy + y^2 = 7$.', [
    M('Differentiate both sides with respect to $x$:', [['$2x + (y + xy\') + 2yy\' = 0$'], ['$2x + xy\' + 2yy\' = 0$', 'That drops the product rule on xy (the Exam 2 slip): d/dx(xy) = 1·y + x·y′.'], ['$2x + y + 2y = 0$', 'Every y-term picks up a y′.']], { work: '$2x + y + xy\' + 2yy\' = 0$' }),
    D('Solve for $y\'$:', 'implx', { F: 'x**2 + x*y + y**2 - 7', pts: [[1, 2], [2, 1], [-1, 3], [0.5, -2]] }, [['$y\' = -\\frac{2x + y}{x + 2y}$', '-(2*x + y)/(x + 2*y)'], ['$y\' = -\\frac{2x}{x + 2y}$', '-2*x/(x + 2*y)', 'That is the Exam 2 answer: the y from (xy)′ = y + xy′ is missing on top.'], ['$y\' = \\frac{2x + y}{x + 2y}$', '(2*x + y)/(x + 2*y)', 'Move the terms across: a minus sign.']], { work: '$y\'(x + 2y) = -(2x + y) \\Rightarrow y\' = -\\frac{2x + y}{x + 2y}$' }),
    N('Slope at $(1, 2)$ (it is on the curve: $1 + 2 + 4 = 7$) = ?', '-4/5', { t: 'impl', F: 'x**2 + x*y + y**2 - 7', x: 1, y: 2 }, { traps: [['-2/5', 'That uses the formula without the product rule.']], work: '$y\' = -\\frac{2 + 2}{1 + 4} = -\\frac{4}{5}$' })],
    "y′ = −(2x + y)/(x + 2y).");

  add('e2-2', 'trig', 2, E2('2'), 'Find the tangent line to $f(x) = 2\\sin x$ at $\\left(\\frac{\\pi}{6}, 1\\right)$.', [
    D('$f\'(x)$ =', 'deriv', { f: '2*sin(x)' }, [['$2\\cos x$', '2*cos(x)'], ['$-2\\cos x$', '-2*cos(x)', '(sin x)′ = +cos x.'], ['$2\\sin x$', '2*sin(x)', 'Differentiate.']], { work: '$f\'(x) = 2\\cos x$' }),
    X('Slope $m = 2\\cos\\frac{\\pi}{6}$ = ? (decimals or sqrt fine)', 'sqrt(3)', '√3 ≈ 1.732', 0.002, { t: 'd', f: '2*sin(x)', x: 'pi/6' }, { work: '$m = 2 \\cdot \\frac{\\sqrt{3}}{2} = \\sqrt{3}$' }),
    M('Tangent line:', [['$y = \\sqrt{3}x + 1 - \\frac{\\sqrt{3}\\pi}{6}$'], ['$y = 2\\cos\\left(\\frac{\\pi}{6}\\right)x + 1$', 'That was the Exam 2 answer: point-slope is y − 1 = √3(x − π/6), so the −√3·π/6 shift is missing.'], ['$y = \\sqrt{3}x + \\frac{\\pi}{6}$', 'Use the point (π/6, 1): y − 1 = √3(x − π/6).']], { verify: { t: 'tanline', f: '2*sin(x)', x: 'pi/6' }, vans: [Math.sqrt(3), 1 - Math.sqrt(3) * Math.PI / 6], work: '$y - 1 = \\sqrt{3}\\left(x - \\frac{\\pi}{6}\\right)$' }),
    X('Its y-intercept $1 - \\frac{\\sqrt{3}\\pi}{6}$ ≈ ?', '1 - sqrt(3)*pi/6', '≈ 0.0931', 0.0006, { t: 'tanb', f: '2*sin(x)', x: 'pi/6' }, { traps: [[1, 'Expand y − 1 = √3(x − π/6): the intercept is 1 − √3π/6.']], work: '$y = \\sqrt{3}x + 1 - \\frac{\\sqrt{3}\\pi}{6} \\approx 1.732x + 0.093$' })],
    'y = √3 x + 1 − √3π/6.');

  add('e2-3a', 'trig', 2, E2('3a'), 'Differentiate $y = \\tan x \\sin x$.', [
    M('Which rule?', [['product rule'], ['chain rule', 'tan x · sin x is a product of two functions, not one inside another.'], ['quotient rule', 'Nothing is divided.']]),
    D('$y\'$ =', 'deriv', { f: 'tan(x)*sin(x)' }, [['$\\sec^2 x\\sin x + \\tan x\\cos x$', 'sin(x)/cos(x)**2 + tan(x)*cos(x)'], ['$\\sec^2 x\\cos x$', 'cos(x)/cos(x)**2', 'Product rule: f′g + fg′, not f′·g′.'], ['$\\sec^2 x\\sin x - \\tan x\\cos x$', 'sin(x)/cos(x)**2 - tan(x)*cos(x)', 'The product rule adds.']], { work: '$y\' = \\sec^2 x\\sin x + \\tan x\\cos x$' }),
    X('$y\'\\left(\\frac{\\pi}{4}\\right)$ ≈ ?', '3*sqrt(2)/2', '≈ 2.1213 (= 3√2/2)', 0.002, { t: 'd', f: 'tan(x)*sin(x)', x: 'pi/4' }, { work: '$2\\cdot\\frac{\\sqrt{2}}{2} + 1\\cdot\\frac{\\sqrt{2}}{2} = \\frac{3\\sqrt{2}}{2}$' })],
    'y′ = sec²x sin x + tan x cos x.');

  add('e2-3b', 'trig', 2, E2('3b'), 'Differentiate $y = \\frac{\\cos x}{\\csc x}$.', [
    D('First, a fact: $(\\cot x)\'$ =', 'deriv', { f: '1/tan(x)' }, [['$-\\csc^2 x$', '-1/sin(x)**2'], ['$-\\sec^2 x$', '-1/cos(x)**2', 'That was the side note on Exam 2. −sec² x is the derivative of −tan x; (cot x)′ = −csc² x.'], ['$\\csc^2 x$', '1/sin(x)**2', 'There is a minus sign.']], { pace: 'recall', work: '$(\\cot x)\' = -\\csc^2 x$' }),
    M('Simplify $y$ first:', [['$y = \\cos x\\sin x$ (since $\\frac{1}{\\csc x} = \\sin x$)'], ['$y = \\cot x$', 'cos x / csc x = cos x · sin x, not cos x / sin x.'], ['$y = \\cos x\\csc x$', 'Dividing by csc x multiplies by sin x.']], { work: '$y = \\cos x\\sin x$' }),
    D('$y\'$ =', 'deriv', { f: 'cos(x)*sin(x)' }, [['$\\cos^2 x - \\sin^2 x$', 'cos(x)**2 - sin(x)**2'], ['$\\frac{-\\sin x}{-\\csc x\\cot x}$', '(-sin(x))/(-(1/sin(x))*(1/tan(x)))', 'Top′ over bottom′ is not the quotient rule.'], ['$-2\\sin x\\cos x$', '-2*sin(x)*cos(x)', 'Product rule: (cos x)′ sin x + cos x (sin x)′ = −sin²x + cos²x.']], { work: '$y\' = -\\sin^2 x + \\cos^2 x$' })],
    'y′ = cos²x − sin²x (= cos 2x).');

  add('e2-4', 'relrates', 2, E2('4'), 'A 10 ft ladder leans against a wall. The bottom slides away at 2 ft/s. How fast is the top sliding down when the bottom is 6 ft from the wall?', [
    M('Equation relating $x$ (bottom) and $y$ (top):', [['$x^2 + y^2 = 100$'], ['$x + y = 10$', 'Right triangle: Pythagoras.'], ['$x^2 - y^2 = 100$', 'The legs add.']], { work: '$x^2 + y^2 = 100$' }),
    N('$y$ when $x = 6$ = ?', 8, { t: 'expr', e: 'sqrt(100 - 36)' }, { traps: [[4, 'Pythagoras, not subtraction: √(100 − 36).']], work: '$y = \\sqrt{100 - 36} = 8$' }),
    M('Differentiate in $t$:', [['$2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$'], ['$2x + 2y = 0$', 'Each term picks up its rate (chain rule).'], ['$2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 100$', 'The 100 is constant: its derivative is 0.']], { work: '$2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$' }),
    N('$\\frac{dy}{dt}$ = ? (ft/s)', '-3/2', { t: 'impt', F: 'x**2 + y**2 - 100', x: 6, y: 8, dx: '2' }, { traps: [['3/2', 'The top slides DOWN: negative.'], ['-8/3', 'Swapped x and y: dy/dt = −x(dx/dt)/y.']], work: '$2(6)(2) + 2(8)\\frac{dy}{dt} = 0 \\Rightarrow \\frac{dy}{dt} = -\\frac{3}{2}$ ft/s' })],
    'dy/dt = −3/2 ft/s (sliding down at 1.5 ft/s).');

  add('e2-5', 'logder', 1, E2('5'), 'Differentiate $y = \\ln(3x^2 + 2x + 5)$.', [
    D('$y\'$ =', 'deriv', { f: 'log(3*x**2 + 2*x + 5)' }, [['$\\frac{6x + 2}{3x^2 + 2x + 5}$', '(6*x + 2)/(3*x**2 + 2*x + 5)'], ['$\\frac{1}{3x^2 + 2x + 5}$', '1/(3*x**2 + 2*x + 5)', 'Chain rule: times the inside′, 6x + 2.'], ['$\\frac{6x + 2}{x}$', '(6*x + 2)/x', '(ln u)′ = u′/u with u = 3x² + 2x + 5.']], { work: '$y\' = \\frac{6x + 2}{3x^2 + 2x + 5}$' }),
    N('$y\'(1)$ = ?', '4/5', { t: 'd', f: 'log(3*x**2 + 2*x + 5)', x: 1 }, { work: '$\\frac{8}{10} = \\frac{4}{5}$' })],
    "y′ = (6x + 2)/(3x² + 2x + 5).");

  add('e2-6', 'logder', 2, E2('6'), 'Differentiate $y = \\frac{\\ln(x^2 + 1)}{x^2 + 1}$.', [
    D('First: $\\frac{d}{dx}\\ln(x^2 + 1)$ =', 'deriv', { f: 'log(x**2 + 1)' }, [['$\\frac{2x}{x^2 + 1}$', '2*x/(x**2 + 1)'], ['$\\frac{1}{x^2 + 1}$', '1/(x**2 + 1)', 'Chain rule: times 2x.']], { pace: 'recall', work: '$(\\ln(x^2+1))\' = \\frac{2x}{x^2 + 1}$' }),
    D('Quotient rule, simplified: $y\'$ =', 'deriv', { f: 'log(x**2 + 1)/(x**2 + 1)' }, [['$\\frac{2x\\left(1 - \\ln(x^2 + 1)\\right)}{(x^2 + 1)^2}$', '2*x*(1 - log(x**2 + 1))/(x**2 + 1)**2'], ['$\\frac{2x\\left(1 - \\ln(x^2 + 1)\\right)}{x^2 + 2x + 1}$', '2*x*(1 - log(x**2 + 1))/(x**2 + 2*x + 1)', 'That was the Exam 2 denominator: (x² + 1)² = x⁴ + 2x² + 1, not x² + 2x + 1.'], ['$\\frac{2x\\left(1 + \\ln(x^2 + 1)\\right)}{(x^2 + 1)^2}$', '2*x*(1 + log(x**2 + 1))/(x**2 + 1)**2', 'Quotient rule SUBTRACTS high·d-low.'], ['$\\frac{2x}{(x^2 + 1)^2}$', '2*x/(x**2 + 1)**2', 'The term ln(x² + 1)·2x does not vanish.']], { work: '$y\' = \\frac{\\frac{2x}{x^2+1}(x^2 + 1) - \\ln(x^2 + 1)\\cdot 2x}{(x^2 + 1)^2} = \\frac{2x(1 - \\ln(x^2+1))}{(x^2+1)^2}$' }),
    X('$y\'(1)$ ≈ ?', '(1 - log(2))/2', '≈ 0.1534', 0.0006, { t: 'd', f: 'log(x**2 + 1)/(x**2 + 1)', x: 1 }, { work: '$\\frac{2(1 - \\ln 2)}{4} \\approx 0.1534$' })],
    'y′ = 2x(1 − ln(x² + 1))/(x² + 1)².');

  add('e2-7', 'maxmin', 2, E2('7'), 'Find the absolute maximum and minimum of $f(x) = -2x^3 - 15x^2 - 24x - 3$ on $[-2, 0]$.', [
    D('$f\'(x)$ =', 'deriv', { f: '-2*x**3 - 15*x**2 - 24*x - 3' }, [['$-6x^2 - 30x - 24 = -6(x + 1)(x + 4)$', '-6*x**2 - 30*x - 24'], ['$-6x^2 - 3x - 24$', '-6*x**2 - 3*x - 24', 'That was the Exam 2 derivative: (15x²)′ = 30x, not 3x.'], ['$-6x^2 - 30x - 27$', '-6*x**2 - 30*x - 27', 'The constant −3 differentiates to 0.']], { work: '$f\'(x) = -6(x + 1)(x + 4)$' }),
    M('Critical numbers inside $[-2, 0]$:', [['$x = -1$ only ($x = -4$ is outside)'], ['$x = -1$ and $x = -4$', 'x = −4 is not in [−2, 0].'], ['$x = 1$ and $x = 4$', 'Solve x + 1 = 0 and x + 4 = 0: −1 and −4.']], { vall: [[{ t: 'crit', f: '-2*x**3 - 15*x**2 - 24*x - 3', x: -1 }, -1], [{ t: 'crit', f: '-2*x**3 - 15*x**2 - 24*x - 3', x: -4 }, -4]], work: 'Critical numbers $-1, -4$; only $-1$ is in $[-2, 0]$' }),
    valTable('Closed-interval method: evaluate $f$ (not $f\'$) at the endpoints and the critical number.', '-2*x**3 - 15*x**2 - 24*x - 3', [-2, -1, 0], { note: 'plug into f itself; the Exam 2 work plugged into f′', work: '$f(-2) = 1,\\ f(-1) = 8,\\ f(0) = -3$' }),
    N('Absolute MAX value:', 8, { t: 'absmax', f: '-2*x**3 - 15*x**2 - 24*x - 3', a: -2, b: 0 }, { work: 'Abs max $f(-1) = 8$' }),
    N('Absolute MIN value:', -3, { t: 'absmin', f: '-2*x**3 - 15*x**2 - 24*x - 3', a: -2, b: 0 }, { work: 'Abs min $f(0) = -3$' })],
    'Abs max f(−1) = 8; abs min f(0) = −3.');

  add('e2-8', 'power', 2, E2('8'), 'Find $y\'$ and $y\'\'$ for $y = (x - 2)(x + 1)(x + 3)$.', [
    D('Expand first:', 'same', { f: '(x - 2)*(x + 1)*(x + 3)' }, [['$x^3 + 2x^2 - 5x - 6$', 'x**3 + 2*x**2 - 5*x - 6'], ['$x^3 - 4x^2 - 5x - 6$', 'x**3 - 4*x**2 - 5*x - 6', 'That is what the Exam 2 work led to (y′ = 3x² − 8x − 5). Expand slowly: (x + 1)(x + 3) = x² + 4x + 3, then times (x − 2).'], ['$x^3 + 2x^2 + 5x - 6$', 'x**3 + 2*x**2 + 5*x - 6', 'x-terms: 3x − 8x = −5x.']], { work: '$(x^2 + 4x + 3)(x - 2) = x^3 + 2x^2 - 5x - 6$' }),
    D('$y\'$ =', 'deriv', { f: '(x - 2)*(x + 1)*(x + 3)' }, [['$3x^2 + 4x - 5$', '3*x**2 + 4*x - 5'], ['$3x^2 - 8x - 5$', '3*x**2 - 8*x - 5', 'That was the Exam 2 answer (from the wrong expansion).'], ['$3x^2 + 2x - 5$', '3*x**2 + 2*x - 5', '(2x²)′ = 4x.']], { work: '$y\' = 3x^2 + 4x - 5$' }),
    D('$y\'\'$ =', 'deriv2', { f: '(x - 2)*(x + 1)*(x + 3)' }, [['$6x + 4$', '6*x + 4'], ['$6x - 8$', '6*x - 8', 'That was the Exam 2 answer (from y′ = 3x² − 8x − 5).'], ['$6x$', '6*x', '(4x)′ = 4.']], { work: '$y\'\' = 6x + 4$' })],
    "y′ = 3x² + 4x − 5, y″ = 6x + 4.");

  var f9 = 'x**3 - 6*x**2 + 9*x + 1';
  add('e2-9', 'maxmin', 1, E2('9'), 'Find the critical numbers of $f(x) = x^3 - 6x^2 + 9x + 1$.', [
    D('$f\'(x)$ =', 'deriv', { f: f9 }, [['$3x^2 - 12x + 9 = 3(x - 1)(x - 3)$', '3*x**2 - 12*x + 9'], ['$3x^2 - 6x + 9$', '3*x**2 - 6*x + 9', '(6x²)′ = 12x.'], ['$3x^2 - 12x + 10$', '3*x**2 - 12*x + 10', 'The constant drops.']], { work: '$f\'(x) = 3(x - 1)(x - 3)$' }),
    N('Smaller critical number:', 1, { t: 'crit', f: f9, x: 1 }, { traps: [[-1, 'x − 1 = 0 gives x = +1.']], work: '$x = 1$' }),
    N('Larger critical number:', 3, { t: 'crit', f: f9, x: 3 }, { traps: [[-3, 'x − 3 = 0 gives x = +3.']], work: '$x = 3$' })],
    'Critical numbers 1 and 3.');

  add('e2-10', 'maxmin', 2, E2('10'), 'For $f(x) = x^3 - 6x^2 + 9x + 1$ (critical numbers 1 and 3): where is $f$ increasing or decreasing, and what are its local extrema?', [
    chart('Sign chart for $f\'(x) = 3(x - 1)(x - 3)$:', f9, [1, 3], ['+', '−', '+'], { notes: [null, 'f′(2) = 12 − 24 + 9 = −3: negative (the Exam 2 chart had + here)', null], work: 'Increasing on $(-\\infty, 1)$ and $(3, \\infty)$; decreasing on $(1, 3)$' }),
    N('Local MAX value $f(1)$ = ?', 5, { t: 'val', f: f9, x: 1 }, { work: 'Local max $f(1) = 5$' }),
    N('Local MIN value $f(3)$ = ?', 1, { t: 'val', f: f9, x: 3 }, { work: 'Local min $f(3) = 1$' })],
    'Inc (−∞, 1) ∪ (3, ∞), dec (1, 3); local max f(1) = 5, local min f(3) = 1.');

  add('e2-11', 'shapes', 2, E2('11'), 'For $f(x) = x^3 - 6x^2 + 9x + 1$: find the inflection point and where $f$ is concave up or down.', [
    D('$f\'\'(x)$ =', 'deriv2', { f: f9 }, [['$6x - 12$', '6*x - 12'], ['$6x - 6$', '6*x - 6', '(12x)′ = 12.'], ['$3x^2 - 12x + 9$', '3*x**2 - 12*x + 9', 'That is f′. Differentiate again.']], { work: '$f\'\'(x) = 6x - 12$' }),
    N('Inflection x:', 2, { t: 'infl', f: f9, x: 2 }, { work: '$6x - 12 = 0 \\Rightarrow x = 2$' }),
    N('Inflection y $= f(2)$:', 3, { t: 'val', f: f9, x: 2 }, { traps: [[-1, 'Arithmetic: f(2) = 8 − 24 + 18 + 1 = 3 (the Exam 2 work got −1).']], work: 'IP $(2, 3)$' }),
    chart('Concavity chart for $f\'\'(x) = 6x - 12$:', f9, [2], ['−', '+'], { second: true, work: 'Concave down on $(-\\infty, 2)$, concave up on $(2, \\infty)$' })],
    'IP (2, 3); concave down (−∞, 2), concave up (2, ∞).');

  // ------------------------------------------------ QUIZ 2 ------------------------------------------------
  var gQ2 = { x: [-2, 6], y: [-3, 6], name: 'g', alt: 'Graph of g: decreasing to a solid point (0, −1); a middle piece from an open circle (0, −2) up to an open circle (2, 2); a solid dot (2, 1); a right piece from an open circle (2, 0) rising.',
    p: [{ pts: [[-2, 1.6], [-1, 0], [0, -1]] }, { pts: [[0, -2], [0.95, 0], [2, 2]] }, { pts: [[2, 0], [3, 1], [4, 3], [6, 5.5]] }], o: [[0, -2], [2, 2], [2, 0]], c: [[2, 1]] };
  add('q2-1a', 'lim', 1, QZ(2, '1 (a)–(d)'), 'Use the graph of $g$ (grid squares are 1 unit). ' + GR(gQ2), [
    N('(a) $\\lim_{x \\to 2^-} g(x)$ = ?', 2, { t: 'glim', g: gQ2, x: 2, dir: '-' }, { traps: [[1, 'That is g(2), the solid dot. The left piece heads to the open circle at height 2.'], [0, 'That is the right piece.']], hints: ['Quiz 2 answered "DNE" here. A one-sided limit exists when one piece heads to one height — even into an open circle.'], work: '(a) $\\lim_{x \\to 2^-} g(x) = 2$' }),
    N('(b) $\\lim_{x \\to 2^+} g(x)$ = ?', 0, { t: 'glim', g: gQ2, x: 2, dir: '+' }, { traps: [[2, 'That is the left piece.'], [1, 'That is g(2), the dot.']], work: '(b) $\\lim_{x \\to 2^+} g(x) = 0$' }),
    M('(c) $\\lim_{x \\to 2} g(x)$ = ?', [['does not exist (2 ≠ 0)'], ['1', 'g(2) = 1 is the dot; the limit ignores it.'], ['2', 'The right side goes to 0.']], { verify: { t: 'glim', g: gQ2, x: 2 }, vans: 'dne', work: '(c) $2 \\ne 0$: does not exist' }),
    N('(d) $g(2)$ = ?', 1, { t: 'gval', g: gQ2, x: 2 }, { traps: [[2, OPEN], [0, OPEN]], work: '(d) $g(2) = 1$' })],
    '(a) 2 (b) 0 (c) DNE (d) 1.');
  add('q2-1e', 'lim', 1, QZ(2, '1 (e)–(h)'), 'Use the graph of $g$ (grid squares are 1 unit). ' + GR(gQ2), [
    N('(e) $\\lim_{x \\to 0^-} g(x)$ = ?', -1, { t: 'glim', g: gQ2, x: 0, dir: '-' }, { traps: [[-2, 'That is the right side of 0.']], work: '(e) $\\lim_{x \\to 0^-} g(x) = -1$' }),
    N('(f) $\\lim_{x \\to 0^+} g(x)$ = ?', -2, { t: 'glim', g: gQ2, x: 0, dir: '+' }, { traps: [[-1, 'That is the left side.']], work: '(f) $\\lim_{x \\to 0^+} g(x) = -2$' }),
    M('(g) $\\lim_{x \\to 0} g(x)$ = ?', [['does not exist (−1 ≠ −2)'], ['−1', 'The right side goes to −2.'], ['−2', 'The left side goes to −1.']], { verify: { t: 'glim', g: gQ2, x: 0 }, vans: 'dne', work: '(g) does not exist' }),
    N('(h) $g(0)$ = ?', -1, { t: 'gval', g: gQ2, x: 0 }, { traps: [[-2, OPEN]], work: '(h) $g(0) = -1$ (the solid end of the left piece)' })],
    '(e) −1 (f) −2 (g) DNE (h) −1.');

  var gQ2f = { x: [-2, 4], y: [-2, 4], name: 'f', alt: 'Graph of f: rising through an open circle (−1, 1) to a peak (0, 2), down to an open circle (2, −1), up through (3, 1) to (4, 2); a solid dot at (−1, 3).',
    p: [{ pts: [[-2, -1], [-1, 1], [0, 2], [2, -1], [3, 1], [4, 2]] }], o: [[-1, 1], [2, -1]], c: [[-1, 3]] };
  var gQ2g = { x: [-2, 4], y: [-2, 4], name: 'g', alt: 'Graph of g: rising from (−2, 0) to a solid point (0, 3); a piece from an open circle (0, 1) curving up to a corner (2, 2); a line down through (3, 0) to (4, −2).',
    p: [{ pts: [[-2, 0], [-1, 1.2], [0, 3]] }, { pts: [[0, 1], [1, 1.3], [2, 2]] }, { pts: [[2, 2], [3, 0], [4, -2]], lin: true }], o: [[0, 1]] };
  add('q2-2', 'lim', 2, QZ(2, '2'), 'The graphs of $f$ and $g$ are given. Evaluate each limit with the limit laws. ' + GR(gQ2f) + GR(gQ2g), [
    N('$\\lim_{x \\to 2} f(x)$ = ?', -1, { t: 'glim', g: gQ2f, x: 2 }, { hints: ['f(2) is an open circle, so f(2) is undefined — but the limit is still the height the curve heads to.'], work: '$\\lim_{x \\to 2} f(x) = -1$ (f(2) itself is undefined)' }),
    N('$\\lim_{x \\to 2} g(x)$ = ?', 2, { t: 'glim', g: gQ2g, x: 2 }, { work: '$\\lim_{x \\to 2} g(x) = 2$' }),
    N('(a) $\\lim_{x \\to 2}[3f(x) + 5g(x)]$ = ?', 7, { t: 'gcomb', gs: { f: gQ2f, g: gQ2g }, e: '3*f + 5*g', x: 2 }, { traps: [[13, '3(−1) + 5(2) = −3 + 10 = 7.']], work: '(a) $3(-1) + 5(2) = 7$. Write it with limits: $3\\lim f + 5\\lim g$, not $3f(2) + 5g(2)$ (Quiz 2 lost the marks for this).' }),
    N('(b) $\\lim_{x \\to 3}[2f(x) - 4g(x)]$ = ?', 2, { t: 'gcomb', gs: { f: gQ2f, g: gQ2g }, e: '2*f - 4*g', x: 3 }, { work: '(b) $2(1) - 4(0) = 2$' }),
    N('(c) $\\lim_{x \\to 0^-}[g(x)]^2$ = ?', 9, { t: 'gcomb', gs: { g: gQ2g }, e: 'g*g', x: 0, dir: '-' }, { traps: [[1, 'Left of 0, g heads to 3 (the solid point); 1 is the right side.']], work: '(c) $\\left(\\lim_{x \\to 0^-} g\\right)^2 = 3^2 = 9$' }),
    N('(d) $\\lim_{x \\to 0} 4f(x)$ = ?', 8, { t: 'gcomb', gs: { f: gQ2f }, e: '4*f', x: 0 }, { work: '(d) $4 \\cdot 2 = 8$' })],
    '(a) 7 (b) 2 (c) 9 (d) 8. Use lim f, not f(a): f(2) does not even exist.');

  add('q2-3ab', 'lim', 1, QZ(2, '3 (a), (b)'), 'Evaluate (a) $\\lim_{x \\to 2}\\frac{2x^3 - x + 6}{5x}$  (b) $\\lim_{x \\to 0}\\frac{\\sqrt{15x + 1} - 1}{x}$.', [
    N('(a) The bottom is not 0 at $x = 2$: plug in. Limit = ?', 2, { t: 'lim', f: '(2*x**3 - x + 6)/(5*x)', x: 2 }, { work: '(a) $\\frac{16 - 2 + 6}{10} = 2$' }),
    M('(b) Plug in $x = 0$:', [['0/0: multiply by the conjugate'], ['0', '0/0 is not 0.'], ['15', 'You cannot drop the root.']], { work: '(b) $\\frac{1 - 1}{0} = \\frac{0}{0}$' }),
    M('(b) After multiplying by $\\sqrt{15x + 1} + 1$, the fraction becomes', [['$\\frac{15}{\\sqrt{15x + 1} + 1}$'], ['$\\frac{15x}{\\sqrt{15x + 1} + 1}$', 'The x on top cancels the x on the bottom.'], ['$\\frac{1}{\\sqrt{15x + 1} + 1}$', '(15x + 1) − 1 = 15x: a 15 is left.']], { work: '$\\frac{15x}{x(\\sqrt{15x+1} + 1)} = \\frac{15}{\\sqrt{15x+1} + 1}$' }),
    N('(b) Limit = ?', '15/2', { t: 'lim', f: '(sqrt(15*x + 1) - 1)/x', x: 0 }, { traps: [[15, 'The bottom is √1 + 1 = 2.']], work: '$\\frac{15}{2}$' })],
    '(a) 2 (b) 15/2.');
  add('q2-3cd', 'lim', 2, QZ(2, '3 (c), (d)'), 'Evaluate (c) $\\lim_{x \\to 1}\\frac{x^2 - 1}{2x^2 - 2x}$  (d) $\\lim_{x \\to 0}\\sin\\frac{\\pi}{x}$.', [
    M('(c) Factor:', [['$\\frac{(x - 1)(x + 1)}{2x(x - 1)}$'], ['$\\frac{(x - 1)^2}{2x(x - 1)}$', 'x² − 1 = (x − 1)(x + 1).'], ['$\\frac{(x - 1)(x + 1)}{2(x - 1)}$', '2x² − 2x = 2x(x − 1).']], { work: '(c) $\\frac{(x-1)(x+1)}{2x(x-1)} = \\frac{x + 1}{2x}$' }),
    N('(c) Limit = ?', 1, { t: 'lim', f: '(x**2 - 1)/(2*x**2 - 2*x)', x: 1 }, { work: '$\\frac{2}{2} = 1$' }),
    N('(d) $\\sin\\frac{\\pi}{x}$ at $x = \\frac{1}{2}$ (that is $\\sin 2\\pi$) = ?', 0, { t: 'val', f: 'sin(pi/x)', x: 0.5 }, { work: '(d) at $x = \\frac{1}{2}, \\frac{1}{4}, \\dots$ the value is $0$' }),
    N('(d) $\\sin\\frac{\\pi}{x}$ at $x = \\frac{2}{5}$ (that is $\\sin\\frac{5\\pi}{2}$) = ?', 1, { t: 'val', f: 'sin(pi/x)', x: 0.4 }, { work: 'at $x = \\frac{2}{5}, \\frac{2}{9}, \\dots$ the value is $1$' }),
    M('(d) So $\\lim_{x \\to 0}\\sin\\frac{\\pi}{x}$', [['does not exist (it keeps swinging between −1 and 1)'], ['= 0', 'Some points near 0 give 0, others give 1: no single value.'], ['= 1', 'Others give 0 (and −1).']], { verify: { t: 'osc', f: 'sin(pi/x)', x: 0 }, vans: 'dne', work: 'Values 0 and 1 arbitrarily close to 0: the limit does not exist' })],
    '(c) 1 (d) does not exist.');

  add('q2-4', 'liminf', 1, QZ(2, '4'), 'Sketch the basic graphs $y = x^2$, $y = e^x$, $y = \\frac{1}{x}$, $y = \\ln x$: key points and asymptotes.', [
    P('$y = x^2$: tap the vertex and the two points at $x = \\pm 1$.', { mode: 'points', grid: { x0: -3, x1: 3, y0: -1, y1: 5, dx: 1, dy: 1 }, curve: H.sampleCurve(function (x) { return x * x; }, -2.2, 2.2, 60), tol: 0.5,
      targets: [{ x: 0, y: 0, why: 'vertex', verify: { t: 'val', f: 'x**2', x: 0 } }, { x: 1, y: 1, why: '(1, 1)', verify: { t: 'val', f: 'x**2', x: 1 } }, { x: -1, y: 1, why: '(−1, 1)', verify: { t: 'val', f: 'x**2', x: -1 } }] }, { work: '$x^2$: vertex $(0, 0)$, through $(\\pm 1, 1)$', answerText: '(0, 0), (1, 1), (−1, 1)' }),
    P('$y = e^x$: tap its y-intercept.', { mode: 'points', grid: { x0: -3, x1: 3, y0: -1, y1: 5, dx: 1, dy: 1 }, curve: H.sampleCurve(Math.exp, -3, 1.6, 60), tol: 0.5, targets: [{ x: 0, y: 1, why: 'e⁰ = 1', verify: { t: 'val', f: 'exp(x)', x: 0 } }] }, { work: '$e^x$: through $(0, 1)$', answerText: '(0, 1)' }),
    M('$y = e^x$ has which asymptote?', [['$y = 0$ as $x \\to -\\infty$'], ['$x = 0$', 'eˣ is defined for every x; it flattens toward y = 0 on the left.'], ['none', 'On the left it approaches 0.']], { verify: { t: 'lim', f: 'exp(x)', x: '-oo' }, vans: 0, work: '$\\lim_{x \\to -\\infty} e^x = 0$: horizontal asymptote $y = 0$' }),
    M('$y = \\frac{1}{x}$ has asymptotes', [['$x = 0$ and $y = 0$'], ['only $x = 0$', 'As x → ∞, 1/x → 0: y = 0 too.'], ['$y = 1$', '1/x → 0, not 1.']], { vall: [[{ t: 'lim', f: '1/x', x: 0, dir: '+' }, 'oo'], [{ t: 'lim', f: '1/x', x: 'oo' }, 0]], work: '$\\frac{1}{x}$: VA $x = 0$, HA $y = 0$' }),
    P('$y = \\ln x$: tap its x-intercept.', { mode: 'points', grid: { x0: -1, x1: 5, y0: -3, y1: 3, dx: 1, dy: 1 }, curve: H.sampleCurve(Math.log, 0.06, 5, 60), tol: 0.5, targets: [{ x: 1, y: 0, why: 'ln 1 = 0', verify: { t: 'val', f: 'log(x)', x: 1 } }] }, { work: '$\\ln x$: through $(1, 0)$', answerText: '(1, 0)' }),
    M('$y = \\ln x$ has which asymptote?', [['$x = 0$ (it drops to −∞ as $x \\to 0^+$)'], ['$y = 0$', 'ln x grows without bound; it has no horizontal asymptote.'], ['$x = 1$', 'At x = 1 it crosses the axis.']], { verify: { t: 'lim', f: 'log(x)', x: 0, dir: '+', slow: true }, vans: '-oo', work: '$\\lim_{x \\to 0^+}\\ln x = -\\infty$: VA $x = 0$' })],
    'x²: vertex (0, 0). eˣ: (0, 1), HA y = 0. 1/x: VA x = 0, HA y = 0. ln x: (1, 0), VA x = 0.');

  // ------------------------------------------------ QUIZ 3 ------------------------------------------------
  var gQ3 = { x: [-8, 8], y: [-5, 5], name: 'f', alt: 'Graph of f with vertical asymptotes x = −2, 0, 3 and horizontal asymptotes y = −2 (left) and y = 2 (right).',
    p: [{ f: '-2 + 3*(x + 3)*exp(x + 2)', a: '-oo', b: -2 }, { f: '-((x + 1)**2)/((x + 2)*(-x))', a: -2, b: 0 }, { f: '(x - 1)/(x*(3 - x))', a: 0, b: 3 }, { f: '2 - 0.4*(x - 3.5)/(x - 3)**2', a: 3, b: 'oo' }],
    va: [-2, 0, 3], ha: [-2, 2] };
  add('q3-1a', 'liminf', 2, QZ(3, '1 (a)–(d)'), 'Use the graph of $f$ (dashed lines are asymptotes). ' + GR(gQ3), [
    M('(a) $\\lim_{x \\to 3^-} f(x)$ = ?', [['+∞'], ['−∞', 'Just left of 3 the curve shoots UP.'], ['2', 'That is the horizontal asymptote, far to the right.']], { verify: { t: 'glim', g: gQ3, x: 3, dir: '-' }, vans: 'oo', work: '(a) $+\\infty$' }),
    M('(b) $\\lim_{x \\to -2^+} f(x)$ = ?', [['−∞'], ['1', 'That is the left side of −2.'], ['+∞', 'Just right of −2 the curve comes up from the bottom: −∞.']], { verify: { t: 'glim', g: gQ3, x: -2, dir: '+' }, vans: '-oo', work: '(b) $-\\infty$' }),
    N('(c) $\\lim_{x \\to -2^-} f(x)$ = ?', 1, { t: 'glim', g: gQ3, x: -2, dir: '-' }, { work: '(c) $1$' }),
    M('(d) $\\lim_{x \\to 0^+} f(x)$ = ?', [['−∞'], ['+∞', 'Right of 0 the curve starts at the bottom.'], ['0', 'It runs along the asymptote x = 0.']], { verify: { t: 'glim', g: gQ3, x: 0, dir: '+' }, vans: '-oo', work: '(d) $-\\infty$' })],
    '(a) ∞ (b) −∞ (c) 1 (d) −∞.');
  add('q3-1e', 'liminf', 2, QZ(3, '1 (e)–(h)'), 'Use the graph of $f$ (dashed lines are asymptotes). ' + GR(gQ3), [
    N('(e) $\\lim_{x \\to \\infty} f(x)$ = ?', 2, { t: 'glim', g: gQ3, x: 'oo' }, { work: '(e) $2$' }),
    N('(f) $\\lim_{x \\to -\\infty} f(x)$ = ?', -2, { t: 'glim', g: gQ3, x: '-oo' }, { work: '(f) $-2$' }),
    M('(g) Horizontal asymptotes:', [['$y = -2$ and $y = 2$'], ['$y = 2$ only', 'On the far left f approaches −2.'], ['$x = -2, 0, 3$', 'Those are vertical.']], { vall: [[{ t: 'glim', g: gQ3, x: 'oo' }, 2], [{ t: 'glim', g: gQ3, x: '-oo' }, -2]], work: '(g) HA $y = -2,\\ y = 2$' }),
    M('(h) Vertical asymptotes:', [['$x = -2,\\ x = 0,\\ x = 3$'], ['$x = 0,\\ x = 3$', 'At x = −2 the right side drops to −∞.'], ['$y = 2$', 'That is horizontal.']], { vall: [[{ t: 'glim', g: gQ3, x: -2, dir: '+' }, '-oo'], [{ t: 'glim', g: gQ3, x: 0, dir: '-' }, '-oo'], [{ t: 'glim', g: gQ3, x: 3, dir: '+' }, 'oo']], work: '(h) VA $x = -2,\\ 0,\\ 3$' })],
    '(e) 2 (f) −2 (g) y = ±2 (h) x = −2, 0, 3.');

  add('q3-2ab', 'liminf', 2, QZ(3, '2 (a), (b)'), 'Evaluate (a) $\\lim_{x \\to 2}\\frac{x^2 + 4x - 12}{x^2 - 4}$  (b) $\\lim_{x \\to 4^+}\\frac{x^2 + 4x}{x^2 - 4x}$.', [
    M('(a) Factor and cancel:', [['$\\frac{(x + 6)(x - 2)}{(x + 2)(x - 2)} = \\frac{x + 6}{x + 2}$'], ['$\\frac{(x - 6)(x + 2)}{(x + 2)(x - 2)}$', '(x − 6)(x + 2) = x² − 4x − 12.']], { work: '(a) $\\frac{x + 6}{x + 2}$' }),
    N('(a) Limit = ?', 2, { t: 'lim', f: '(x**2 + 4*x - 12)/(x**2 - 4)', x: 2 }, { work: '$\\frac{8}{4} = 2$' }),
    M('(b) Simplify: $\\frac{x(x + 4)}{x(x - 4)} = \\frac{x + 4}{x - 4}$. As $x \\to 4^+$:', [['$\\frac{8}{0^+} \\to +\\infty$'], ['$-\\infty$', 'Right of 4, x − 4 > 0.'], ['does not exist', 'One-sided: it goes to +∞.']], { verify: { t: 'lim', f: '(x**2 + 4*x)/(x**2 - 4*x)', x: 4, dir: '+' }, vans: 'oo', work: '(b) $\\frac{8}{0^+} \\to \\infty$' })],
    '(a) 2 (b) +∞.');
  add('q3-2cd', 'liminf', 1, QZ(3, '2 (c), (d)'), 'Evaluate (c) $\\lim_{x \\to \\infty}\\frac{9x^2 - 5x + 2}{3x^2 - 4x + 1}$  (d) $\\lim_{h \\to 0}\\frac{\\sqrt{1 + h} - 1}{h}$.', [
    N('(c) Leading terms: limit = ?', 3, { t: 'lim', f: '(9*x**2 - 5*x + 2)/(3*x**2 - 4*x + 1)', x: 'oo' }, { traps: [[2, 'Only the x² terms matter: 9/3.']], work: '(c) $\\frac{9}{3} = 3$' }),
    M('(d) Plug in $h = 0$ gives 0/0. Multiply by', [['$\\sqrt{1 + h} + 1$'], ['$h$', 'Use the conjugate.'], ['$\\sqrt{1 + h} - 1$', 'Flip the middle sign.']], { work: '(d) $\\frac{h}{h(\\sqrt{1+h} + 1)}$' }),
    N('(d) Limit = ?', '1/2', { t: 'lim', f: '(sqrt(1 + x) - 1)/x', x: 0 }, { work: '$\\frac{1}{1 + 1} = \\frac{1}{2}$' })],
    '(c) 3 (d) 1/2.');
  add('q3-2ef', 'liminf', 2, QZ(3, '2 (e), (f)'), 'Evaluate (e) $\\lim_{x \\to 3^+}\\ln(x^2 - 9)$  (f) $\\lim_{x \\to 0^-}\\frac{2 - x}{4 + e^{1/x}}$.', [
    M('(e) As $x \\to 3^+$, $x^2 - 9 \\to 0^+$, so $\\ln(x^2 - 9) \\to$', [['$-\\infty$'], ['0', 'ln 1 = 0, but here the inside goes to 0.'], ['$+\\infty$', 'ln of a tiny positive number is very negative.']], { verify: { t: 'lim', f: 'log(x**2 - 9)', x: 3, dir: '+', slow: true }, vans: '-oo', work: '(e) $\\ln(0^+) \\to -\\infty$' }),
    M('(f) As $x \\to 0^-$, $\\frac{1}{x} \\to -\\infty$, so $e^{1/x} \\to$', [['0'], ['$+\\infty$', 'That is the right side (x → 0⁺).'], ['1', 'e⁰ = 1, but the exponent goes to −∞.']], { verify: { t: 'lim', f: 'exp(1/x)', x: 0, dir: '-' }, vans: 0, work: '(f) $e^{1/x} \\to 0$' }),
    N('(f) Limit = ?', '1/2', { t: 'lim', f: '(2 - x)/(4 + exp(1/x))', x: 0, dir: '-' }, { work: '$\\frac{2 - 0}{4 + 0} = \\frac{1}{2}$' })],
    '(e) −∞ (f) 1/2.');

  add('q3-3', 'power', 2, QZ(3, '3'), 'Use the definition of the derivative to find the tangent line to $f(x) = \\frac{6}{x}$ at $x = 2$.', [
    N('$f(2)$ = ?', 3, { t: 'val', f: '6/x', x: 2 }, { work: '$f(2) = 3$' }),
    D('$\\frac{f(2 + h) - f(2)}{h}$ simplifies to', 'same', { f: '(6/(2 + x) - 3)/x' }, [['$\\frac{-3}{2 + h}$', '-3/(2 + x)'], ['$\\frac{3}{2 + h}$', '3/(2 + x)', '6 − 3(2 + h) = −3h: negative.'], ['$\\frac{-3h}{2 + h}$', '-3*x/(2 + x)', 'Divide by h.']], { work: '$\\frac{\\frac{6 - 6 - 3h}{2 + h}}{h} = \\frac{-3}{2 + h}$' }),
    N('Slope (let $h \\to 0$) = ?', '-3/2', { t: 'd', f: '6/x', x: 2 }, { work: '$m = -\\frac{3}{2}$' }),
    M('Tangent line:', [['$y = -\\frac{3}{2}x + 6$'], ['$y = -\\frac{3}{2}x + 3$', 'Point-slope: y − 3 = −3/2(x − 2).'], ['$y = \\frac{3}{2}x$', 'The slope is negative.']], { verify: { t: 'tanline', f: '6/x', x: 2 }, vans: [-1.5, 6], work: '$y - 3 = -\\frac{3}{2}(x - 2) \\Rightarrow y = -\\frac{3}{2}x + 6$' })],
    'y = −(3/2)x + 6.');

  // ------------------------------------------------ QUIZ 4 ------------------------------------------------
  add('q4-1', 'power', 1, QZ(4, '1'), 'Find $y\'$: (a) $y = 5$  (b) $y = x^{100}$  (c) $y = \\frac{1}{x^5}$  (d) $y = \\sqrt[3]{x^5}$.', [
    D('(a) $y = 5$: $y\'$ =', 'deriv', { f: '5 + 0*x' }, [['$0$', '0*x'], ['$5$', '5 + 0*x', 'A constant does not change: its derivative is 0.'], ['$5x$', '5*x', 'That is an antiderivative.']], { pace: 'recall', work: '(a) $y\' = 0$' }),
    D('(b) $y = x^{100}$: $y\'$ =', 'deriv', { f: 'x**100', xs: [0.3, 0.5, 0.7, 0.9, -0.8] }, [['$100x^{99}$', '100*x**99'], ['$x^{100}$', 'x**100', 'Quiz 4 wrote "y = x¹⁰⁰" again. Write y′ = and bring the 100 down.'], ['$100x^{101}$', '100*x**101', 'Lower the exponent by one.']], { pace: 'recall', work: '(b) $y\' = 100x^{99}$' }),
    D('(c) $y = \\frac{1}{x^5} = x^{-5}$: $y\'$ =', 'deriv', { f: '1/x**5' }, [['$-\\frac{5}{x^6}$', '-5/x**6'], ['$-\\frac{5x^4}{x^7}$', '-5*x**4/x**7', 'That was the Quiz 4 answer: it used (x⁵)² = x⁷. Powers multiply: (x⁵)² = x¹⁰. Easier: x^(−5) → −5x^(−6).'], ['$-\\frac{5}{x^4}$', '-5/x**4', '−5 − 1 = −6.']], { work: '(c) $y\' = -5x^{-6} = -\\frac{5}{x^6}$' }),
    D('(d) $y = x^{5/3}$: $y\'$ =', 'deriv', { f: 'x**(5/3)' }, [['$\\frac{5}{3}x^{2/3}$', '5/3*x**(2/3)'], ['$\\frac{5}{3}x^{8/3}$', '5/3*x**(8/3)', '5/3 − 1 = 2/3.'], ['$\\frac{3}{5}x^{-2/5}$', '3/5*x**(-2/5)', 'The cube root of x⁵ is x^(5/3), not x^(3/5).']], { work: '(d) $y = x^{5/3},\\ y\' = \\frac{5}{3}x^{2/3}$' })],
    '(a) 0 (b) 100x⁹⁹ (c) −5/x⁶ (d) (5/3)x^(2/3).');

  add('q4-2', 'chain', 2, QZ(4, '2'), 'Differentiate: (a) $y = (\\ln x)^7$  (b) $y = x^5\\tan x$  (c) $y = \\sec(\\tan x)$  (d) $y = e^x\\sin x$.', [
    D('(a) $y\'$ =', 'deriv', { f: 'log(x)**7' }, [['$\\frac{7(\\ln x)^6}{x}$', '7*log(x)**6/x'], ['$7(\\ln x)^6$', '7*log(x)**6', 'Chain rule: times the derivative of the inside, (ln x)′ = 1/x.'], ['$\\frac{7}{x^7}$', '7/x**7', 'The outside is u⁷ with u = ln x.']], { work: '(a) $7(\\ln x)^6 \\cdot \\frac{1}{x}$' }),
    D('(b) $y\'$ =', 'deriv', { f: 'x**5*tan(x)' }, [['$5x^4\\tan x + x^5\\sec^2 x$', '5*x**4*tan(x) + x**5/cos(x)**2'], ['$5x^4\\sec^2 x$', '5*x**4/cos(x)**2', 'Product rule: f′g + fg′.'], ['$5x^4\\tan x + x^5\\sec x\\tan x$', '5*x**4*tan(x) + x**5*tan(x)/cos(x)', '(tan x)′ = sec² x.']], { work: '(b) $5x^4\\tan x + x^5\\sec^2 x$' }),
    D('(c) $y\'$ =', 'deriv', { f: '1/cos(tan(x))', xs: [-1, -0.6, -0.2, 0.3, 0.7, 1.1] }, [['$\\sec(\\tan x)\\tan(\\tan x)\\sec^2 x$', 'tan(tan(x))/cos(tan(x))/cos(x)**2'], ['$\\sec(\\tan x)\\tan(\\tan x)$', 'tan(tan(x))/cos(tan(x))', 'Chain rule: times (tan x)′ = sec² x.'], ['$\\sec(\\sec^2 x)\\tan(\\sec^2 x)$', 'tan(1/cos(x)**2)/cos(1/cos(x)**2)', 'Keep the inside tan x; multiply by its derivative.']], { work: '(c) $\\sec(\\tan x)\\tan(\\tan x)\\cdot\\sec^2 x$' }),
    D('(d) $y\'$ =', 'deriv', { f: 'exp(x)*sin(x)' }, [['$e^x(\\sin x + \\cos x)$', 'exp(x)*(sin(x) + cos(x))'], ['$e^x\\cos x$', 'exp(x)*cos(x)', 'Product rule: (eˣ)′ sin x + eˣ (sin x)′.'], ['$e^x(\\sin x - \\cos x)$', 'exp(x)*(sin(x) - cos(x))', '(sin x)′ = +cos x.']], { work: '(d) $e^x\\sin x + e^x\\cos x$' })],
    '(a) 7(ln x)⁶/x (b) 5x⁴tan x + x⁵sec²x (c) sec(tan x)tan(tan x)sec²x (d) eˣ(sin x + cos x).');

  var XS4 = [-1.1, -0.7, -0.3, 0.2, 0.45, 0.8, 1.02];
  add('q4-3', 'chain', 3, QZ(4, '3'), 'Differentiate: (a) $y = \\cos(x^2)\\tan(3x^4)$  (b) $y = \\frac{\\sin(x^4)}{\\sec(x^2)}$.', [
    D('(a) First piece: $\\frac{d}{dx}\\cos(x^2)$ =', 'deriv', { f: 'cos(x**2)' }, [['$-2x\\sin(x^2)$', '-2*x*sin(x**2)'], ['$\\sin(x^2)$', 'sin(x**2)', 'That was the Quiz 4 line: (cos u)′ = −sin u (minus sign), and the chain rule multiplies by (x²)′ = 2x.'], ['$-\\sin(2x)$', '-sin(2*x)', 'Keep x² inside; multiply by 2x outside.']], { work: '(a) $(\\cos x^2)\' = -2x\\sin(x^2)$' }),
    D('(a) Second piece: $\\frac{d}{dx}\\tan(3x^4)$ =', 'deriv', { f: 'tan(3*x**4)', xs: XS4 }, [['$12x^3\\sec^2(3x^4)$', '12*x**3/cos(3*x**4)**2'], ['$\\sec^2(3x^4)$', '1/cos(3*x**4)**2', 'Chain rule: times (3x⁴)′ = 12x³ (Quiz 4 left this as "?").'], ['$\\sec^2(12x^3)$', '1/cos(12*x**3)**2', 'The inside stays 3x⁴; its derivative multiplies outside.']], { work: '$(\\tan 3x^4)\' = 12x^3\\sec^2(3x^4)$' }),
    D('(a) $y\'$ =', 'deriv', { f: 'cos(x**2)*tan(3*x**4)', xs: XS4 }, [['$-2x\\sin(x^2)\\tan(3x^4) + 12x^3\\cos(x^2)\\sec^2(3x^4)$', '-2*x*sin(x**2)*tan(3*x**4) + 12*x**3*cos(x**2)/cos(3*x**4)**2'], ['$\\sin(x^2)\\tan(3x^4) + \\cos(x^2)\\sec^2(3x^4)$', 'sin(x**2)*tan(3*x**4) + cos(x**2)/cos(3*x**4)**2', 'Both chain factors (−2x and 12x³) are missing.'], ['$-2x\\sin(x^2)\\cdot 12x^3\\sec^2(3x^4)$', '-2*x*sin(x**2)*12*x**3/cos(3*x**4)**2', 'Product rule ADDS f′g + fg′.']], { work: '$y\' = -2x\\sin(x^2)\\tan(3x^4) + 12x^3\\cos(x^2)\\sec^2(3x^4)$' }),
    D('(b) Rewrite $\\frac{1}{\\sec(x^2)} = \\cos(x^2)$, so $y = \\sin(x^4)\\cos(x^2)$ and $y\'$ =', 'deriv', { f: 'sin(x**4)*cos(x**2)', xs: XS4 }, [['$4x^3\\cos(x^4)\\cos(x^2) - 2x\\sin(x^4)\\sin(x^2)$', '4*x**3*cos(x**4)*cos(x**2) - 2*x*sin(x**4)*sin(x**2)'],
      ['$\\frac{\\cos(x^4)\\sec(x^2) - \\sin(x^4)\\sec(x^2)\\tan(x^2)}{\\sec^2(x^2)}$', '(cos(x**4)/cos(x**2) - sin(x**4)*tan(x**2)/cos(x**2))*cos(x**2)**2', 'That is the Quiz 4 quotient: both chain factors are missing — (sin x⁴)′ = 4x³cos x⁴ and (sec x²)′ = 2x·sec x² tan x².'],
      ['$4x^3\\cos(x^4)\\cos(x^2) + 2x\\sin(x^4)\\sin(x^2)$', '4*x**3*cos(x**4)*cos(x**2) + 2*x*sin(x**4)*sin(x**2)', '(cos u)′ = −sin u·u′: a minus sign.']], { work: '(b) $y\' = 4x^3\\cos(x^4)\\cos(x^2) - 2x\\sin(x^4)\\sin(x^2)$' })],
    '(a) −2x sin(x²)tan(3x⁴) + 12x³cos(x²)sec²(3x⁴) (b) 4x³cos(x⁴)cos(x²) − 2x sin(x⁴)sin(x²).');

  add('q4-4', 'trig', 2, QZ(4, '4'), 'Find the tangent line to $y = e^x\\cos x$ at $x = 0$.', [
    N('$y(0)$ = ?', 1, { t: 'val', f: 'exp(x)*cos(x)', x: 0 }, { work: '$y(0) = e^0\\cos 0 = 1$' }),
    D('$y\'$ =', 'deriv', { f: 'exp(x)*cos(x)' }, [['$e^x(\\cos x - \\sin x)$', 'exp(x)*(cos(x) - sin(x))'], ['$-e^x\\sin x$', '-exp(x)*sin(x)', 'Product rule: both terms.'], ['$e^x(\\cos x + \\sin x)$', 'exp(x)*(cos(x) + sin(x))', '(cos x)′ = −sin x.']], { work: '$y\' = e^x\\cos x - e^x\\sin x$' }),
    N('Slope $y\'(0)$ = ?', 1, { t: 'd', f: 'exp(x)*cos(x)', x: 0 }, { work: '$m = 1(1 - 0) = 1$' }),
    M('Tangent line:', [['$y = x + 1$'], ['$y = x$', 'It passes through (0, 1).'], ['$y = 1$', 'The slope is 1, not 0.']], { verify: { t: 'tanline', f: 'exp(x)*cos(x)', x: 0 }, vans: [1, 1], work: '$y - 1 = 1(x - 0) \\Rightarrow y = x + 1$' })],
    'y = x + 1.');

  // ------------------------------------------------ QUIZ 6 ------------------------------------------------
  add('q6-1', 'posvel', 1, QZ(6, '1'), 'A ball rolls down a ramp: $s(t) = 2t + 3t^2$ (metres, seconds). (a) Find the velocity after 2 s. (b) When is the velocity 32 m/s?', [
    D('$v(t)$ =', 'deriv', { f: '2*x + 3*x**2' }, [['$2 + 6t$', '2 + 6*x'], ['$2 + 3t$', '2 + 3*x', '(3t²)′ = 6t.'], ['$2t + 6t$', '2*x + 6*x', '(2t)′ = 2.']], { work: '$v(t) = 2 + 6t$' }),
    N('(a) $v(2)$ = ? (m/s)', 14, { t: 'd', f: '2*x + 3*x**2', x: 2 }, { traps: [[16, 'That is s(2), the distance. Velocity is s′(2).']], work: '(a) $v(2) = 14$ m/s' }),
    N('(b) $2 + 6t = 32$: $t$ = ? (s)', 5, { t: 'val', f: '2 + 6*x - 32', zero: true }, { work: '(b) $6t = 30 \\Rightarrow t = 5$ s' })],
    '(a) 14 m/s (b) 5 s.');
  var f62 = '3*x**4 + 4*x**3 - 12*x**2';
  add('q6-2', 'maxmin', 2, QZ(6, '2'), 'Find all critical points of $y = 3x^4 + 4x^3 - 12x^2$.', [
    D('$y\'$ =', 'deriv', { f: f62 }, [['$12x^3 + 12x^2 - 24x = 12x(x + 2)(x - 1)$', '12*x**3 + 12*x**2 - 24*x'], ['$12x^3 + 12x^2 - 12x$', '12*x**3 + 12*x**2 - 12*x', '(12x²)′ = 24x.'], ['$12x^3 + 4x^2 - 24x$', '12*x**3 + 4*x**2 - 24*x', '(4x³)′ = 12x².']], { work: '$y\' = 12x(x + 2)(x - 1)$' }),
    T('Critical points (x and y):', ['', 'smallest x', 'middle', 'largest x'], [['x', cell(-2, { t: 'crit', f: f62, x: -2 }), cell(0, { t: 'crit', f: f62, x: 0 }), cell(1, { t: 'crit', f: f62, x: 1 })], ['y', cell(-32, { t: 'val', f: f62, x: -2 }), cell(0, { t: 'val', f: f62, x: 0 }), cell(-5, { t: 'val', f: f62, x: 1 })]],
      { work: 'Critical points $(-2, -32),\\ (0, 0),\\ (1, -5)$', answerText: '(−2, −32), (0, 0), (1, −5)' })],
    'Critical points (−2, −32), (0, 0), (1, −5).');
  add('q6-3', 'relrates', 1, QZ(6, '3'), 'Each side of a square grows at 3 cm/s. How fast is the area growing when the area is 25 cm²?', [
    M('Differentiate $A = s^2$:', [['$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$'], ['$\\frac{dA}{dt} = 2s$', 'Chain rule: times ds/dt.'], ['$\\frac{dA}{dt} = \\left(\\frac{ds}{dt}\\right)^2$', 'Differentiate s², do not square the rate.']], { work: '$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$' }),
    N('Side length when $A = 25$:', 5, { t: 'expr', e: 'sqrt(25)' }, { traps: [[25, 'That is the area; the side is √25.']], work: '$s = 5$' }),
    N('$\\frac{dA}{dt}$ = ? (cm²/s)', 30, { t: 'd', f: '(5 + 3*x)**2', x: 0 }, { traps: [[150, 'Use s = 5, not A = 25.'], [6, 'Multiply by s too: 2·5·3.']], work: '$2(5)(3) = 30$ cm²/s' })],
    '30 cm²/s.');
  add('q6-4', 'relrates', 1, QZ(6, '4'), 'A rectangle\'s length grows at 4 cm/s and its width at 3 cm/s. How fast is the area growing when the length is 10 cm and the width is 5 cm?', [
    M('$A = LW$, so $\\frac{dA}{dt}$ =', [['$L\\frac{dW}{dt} + W\\frac{dL}{dt}$ (product rule)'], ['$\\frac{dL}{dt}\\cdot\\frac{dW}{dt}$', 'Product rule, not product of rates.'], ['$L\\frac{dW}{dt}$', 'Both sides change: two terms.']], { work: '$\\frac{dA}{dt} = L\\frac{dW}{dt} + W\\frac{dL}{dt}$' }),
    N('$\\frac{dA}{dt}$ = ? (cm²/s)', 50, { t: 'd', f: '(10 + 4*x)*(5 + 3*x)', x: 0 }, { traps: [[12, 'That multiplies the two rates (4·3).'], [35, 'Pair each side with the OTHER rate: 10·3 + 5·4.']], work: '$10(3) + 5(4) = 50$ cm²/s' })],
    '50 cm²/s.');

  // ------------------------------------------------ QUIZ 7 ------------------------------------------------
  var f71 = 'x**4 - 2*x**2';
  add('q7-1', 'maxmin', 2, QZ(7, '1'), 'Find the critical numbers of $f(x) = x^4 - 2x^2$ and its absolute max and min on $[0, 2]$.', [
    D('$f\'(x)$ =', 'deriv', { f: f71 }, [['$4x^3 - 4x = 4x(x + 1)(x - 1)$', '4*x**3 - 4*x'], ['$4x^3 - 2x$', '4*x**3 - 2*x', '(2x²)′ = 4x.'], ['$4x^3 - 4$', '4*x**3 - 4', '(2x²)′ = 4x, not 4.']], { work: '$f\'(x) = 4x(x + 1)(x - 1)$' }),
    M('Critical numbers:', [['$-1, 0, 1$ (only $0$ and $1$ are in $[0, 2]$)'], ['$0, 1$', 'x = −1 is a critical number too (Quiz 7 lost it); it is just outside [0, 2].'], ['$1$ only', 'x = 0 also makes f′ = 0.']], { vall: [[{ t: 'crit', f: f71, x: -1 }, -1], [{ t: 'crit', f: f71, x: 0 }, 0], [{ t: 'crit', f: f71, x: 1 }, 1]], work: 'Critical numbers $-1, 0, 1$' }),
    valTable('On a closed interval, a sign chart is not enough: evaluate $f$ at the endpoints and the critical numbers inside.', f71, [0, 1, 2], { work: '$f(0) = 0,\\ f(1) = -1,\\ f(2) = 8$' }),
    N('Absolute MAX value:', 8, { t: 'absmax', f: f71, a: 0, b: 2 }, { work: 'Abs max $f(2) = 8$' }),
    N('Absolute MIN value:', -1, { t: 'absmin', f: f71, a: 0, b: 2 }, { traps: [[0, 'f(1) = −1 is lower than f(0) = 0.']], work: 'Abs min $f(1) = -1$' })],
    'CN −1, 0, 1; abs max f(2) = 8, abs min f(1) = −1.');
  var f72 = 'x**3 - 12*x - 5';
  add('q7-2a', 'maxmin', 2, QZ(7, '2 (a)–(c)'), 'For $f(x) = x^3 - 12x - 5$: (a) critical numbers (b) increasing/decreasing (c) local max and min values.', [
    D('$f\'(x)$ =', 'deriv', { f: f72 }, [['$3x^2 - 12 = 3(x - 2)(x + 2)$', '3*x**2 - 12'], ['$3x^2 - 12x$', '3*x**2 - 12*x', '(12x)′ = 12.'], ['$x^2 - 12$', 'x**2 - 12', '(x³)′ = 3x².']], { work: '(a) $f\'(x) = 3(x - 2)(x + 2)$: CN $\\pm 2$' }),
    chart('(b) Sign chart for $f\'$:', f72, [-2, 2], ['+', '−', '+'], { work: '(b) Increasing on $(-\\infty, -2),\\ (2, \\infty)$; decreasing on $(-2, 2)$' }),
    N('(c) Local MAX value $f(-2)$ = ?', 11, { t: 'val', f: f72, x: -2 }, { work: '(c) Local max $f(-2) = 11$' }),
    N('(c) Local MIN value $f(2)$ = ?', -21, { t: 'val', f: f72, x: 2 }, { work: 'Local min $f(2) = -21$' })],
    'CN ±2; inc (−∞, −2) ∪ (2, ∞), dec (−2, 2); local max 11, local min −21.');
  add('q7-2d', 'shapes', 2, QZ(7, '2 (d), (e)'), 'For $f(x) = x^3 - 12x - 5$: (d) inflection points (e) concave up / down.', [
    D('$f\'\'(x)$ =', 'deriv2', { f: f72 }, [['$6x$', '6*x'], ['$6x - 12$', '6*x - 12', 'The −12 in f′ is constant: it differentiates to 0.'], ['$3x^2 - 12$', '3*x**2 - 12', 'That is f′.']], { work: '$f\'\'(x) = 6x$' }),
    N('(d) Inflection x ($f\'\' = 0$):', 0, { t: 'infl', f: f72, x: 0 }, { traps: [[-2, 'That is a critical number of f. Quiz 7 plugged the critical numbers into f″; instead SOLVE f″(x) = 6x = 0.'], [2, 'That is a critical number of f; solve 6x = 0.']], work: '(d) $6x = 0 \\Rightarrow x = 0$' }),
    N('(d) Inflection y $= f(0)$:', -5, { t: 'val', f: f72, x: 0 }, { traps: [[-12, 'That is f″(−2), not a y-value of f.'], [12, 'That is f″(2), not a y-value of f.']], work: 'IP $(0, -5)$' }),
    chart('(e) Concavity chart for $f\'\'(x) = 6x$:', f72, [0], ['−', '+'], { second: true, notes: ['f″(−1) = −6 < 0', 'f″(1) = 6 > 0'], work: '(e) Concave down $(-\\infty, 0)$, concave up $(0, \\infty)$' })],
    'IP (0, −5); concave down (−∞, 0), up (0, ∞).');

  // ------------------------------------------------ QUIZ 8 ------------------------------------------------
  var f81 = 'x**3 - 3/2*x**2 + 5';
  add('q8-1', 'maxmin', 2, QZ(8, '1'), 'Find the critical numbers of $f(x) = x^3 - \\frac{3}{2}x^2 + 5$ and its absolute max and min on $[0, 2]$.', [
    D('$f\'(x)$ =', 'deriv', { f: f81 }, [['$3x^2 - 3x = 3x(x - 1)$', '3*x**2 - 3*x'], ['$2x^2 - 3x$', '2*x**2 - 3*x', 'That was the Quiz 8 derivative: (x³)′ = 3x², not 2x².'], ['$3x^2 - \\frac{3}{2}x$', '3*x**2 - 3/2*x', '(3/2 x²)′ = 3x.']], { work: '$f\'(x) = 3x(x - 1)$' }),
    M('Critical numbers:', [['$0$ and $1$'], ['$0$ and $\\frac{3}{2}$', 'Those come from the wrong derivative 2x² − 3x.'], ['$1$ only', 'x = 0 also gives f′ = 0.']], { vall: [[{ t: 'crit', f: f81, x: 0 }, 0], [{ t: 'crit', f: f81, x: 1 }, 1]], work: 'CN $0, 1$' }),
    valTable('Evaluate $f$ at the endpoints and critical numbers:', f81, [0, 1, 2], { work: '$f(0) = 5,\\ f(1) = \\frac{9}{2},\\ f(2) = 7$' }),
    N('Absolute MAX value:', 7, { t: 'absmax', f: f81, a: 0, b: 2 }, { work: 'Abs max $f(2) = 7$' }),
    N('Absolute MIN value:', '9/2', { t: 'absmin', f: f81, a: 0, b: 2 }, { traps: [[5, 'That was the Quiz 8 answer: f(1) = 1 − 3/2 + 5 = 9/2 is lower than 5.']], work: 'Abs min $f(1) = \\frac{9}{2}$' })],
    'CN 0, 1; abs max 7, abs min 9/2.');
  var f82 = '2*x**3 - 3*x**2 - 12*x + 1';
  add('q8-2a', 'maxmin', 2, QZ(8, '2 (a)–(c)'), 'For $f(x) = 2x^3 - 3x^2 - 12x + 1$: (a) critical numbers (b) increasing/decreasing (c) local max and min values.', [
    D('$f\'(x)$ =', 'deriv', { f: f82 }, [['$6x^2 - 6x - 12 = 6(x - 2)(x + 1)$', '6*x**2 - 6*x - 12'], ['$6x^2 - 3x - 12$', '6*x**2 - 3*x - 12', '(3x²)′ = 6x.'], ['$6x^2 - 6x$', '6*x**2 - 6*x', '(12x)′ = 12.']], { work: '(a) $f\'(x) = 6(x - 2)(x + 1)$: CN $-1, 2$' }),
    chart('(b) Sign chart for $f\'$:', f82, [-1, 2], ['+', '−', '+'], { notes: [null, null, 'f′(3) = 54 − 18 − 12 > 0: increasing on (2, ∞) too (Quiz 8 left this interval out)'], work: '(b) Increasing on $(-\\infty, -1),\\ (2, \\infty)$; decreasing on $(-1, 2)$' }),
    N('(c) Local MAX value = ?', 8, { t: 'val', f: f82, x: -1 }, { traps: [[-3, 'That is f(−2). Quiz 8 evaluated at x = −2; the critical number is x = −1.'], [27, 'Evaluate at the critical number x = −1: 2(−1) − 3(1) − 12(−1) + 1 = 8.']], work: '(c) Local max $f(-1) = 8$' }),
    N('(c) Local MIN value = ?', -19, { t: 'val', f: f82, x: 2 }, { work: 'Local min $f(2) = -19$' })],
    'CN −1, 2; inc (−∞, −1) ∪ (2, ∞), dec (−1, 2); local max 8, local min −19.');
  add('q8-2d', 'shapes', 2, QZ(8, '2 (d), (e)'), 'For $f(x) = 2x^3 - 3x^2 - 12x + 1$: (d) inflection points (e) concave up / down.', [
    D('$f\'\'(x)$ =', 'deriv2', { f: f82 }, [['$12x - 6$', '12*x - 6'], ['$12x - 12$', '12*x - 12', '(6x²)′ = 12x and (6x)′ = 6.'], ['$6x - 6$', '6*x - 6', '(6x²)′ = 12x.']], { work: '$f\'\'(x) = 12x - 6$' }),
    N('(d) Inflection x:', '1/2', { t: 'infl', f: f82, x: 0.5 }, { work: '(d) $12x - 6 = 0 \\Rightarrow x = \\frac{1}{2}$' }),
    N('(d) Inflection y $= f(\\frac{1}{2})$:', '-11/2', { t: 'val', f: f82, x: 0.5 }, { work: 'IP $\\left(\\frac{1}{2}, -\\frac{11}{2}\\right)$' }),
    chart('(e) Concavity chart for $f\'\'$:', f82, [0.5], ['−', '+'], { second: true, work: '(e) Concave down $(-\\infty, \\frac{1}{2})$, concave up $(\\frac{1}{2}, \\infty)$' })],
    'IP (1/2, −11/2); concave down (−∞, 1/2), up (1/2, ∞).');

  // ------------------------------------------------ QUIZ 9 ------------------------------------------------
  add('q9-1a', 'lhop', 2, QZ(9, '1 (a)'), 'Use L’Hôpital’s Rule: $\\lim_{x \\to 0}\\frac{3x^2}{e^x - x - 1}$.', [
    M('Form at $x = 0$:', [['0/0'], ['0/1', 'e⁰ − 0 − 1 = 0: the bottom is 0 too.'], ['∞/∞', 'Both go to 0.']], { work: '$\\frac{0}{1 - 0 - 1} = \\frac{0}{0}$' }),
    M('After one L’Hôpital step: $\\frac{6x}{e^x - 1}$. Form now:', [['still 0/0: apply it again'], ['6', 'Plug in: 0/(1 − 1) = 0/0. Not done yet.'], ['0', 'The bottom is 0 too.']], { work: '$\\frac{6x}{e^x - 1} \\to \\frac{0}{0}$' }),
    N('Second step: $\\frac{6}{e^x}$ at $x = 0$ = ?', 6, { t: 'lim', f: '3*x**2/(exp(x) - x - 1)', x: 0 }, { work: '$\\frac{6}{e^0} = 6$' })],
    '6 (L’Hôpital twice).');
  add('q9-1b', 'lhop', 2, QZ(9, '1 (b)'), 'Use L’Hôpital’s Rule: $\\lim_{x \\to 0}\\frac{\\frac{1}{1 + x} - 1}{x}$.', [
    M('Form at $x = 0$:', [['0/0'], ['1/0', '1/(1 + 0) − 1 = 0.']], { work: '$\\frac{0}{0}$' }),
    M('L’Hôpital means', [['differentiate the top and the bottom SEPARATELY: $\\frac{-(1 + x)^{-2}}{1}$'], ['apply the quotient rule to the whole fraction', 'That was the Quiz 9 work (it gave −3/2). L’Hôpital is top′ over bottom′, two separate derivatives.'], ['differentiate only the top', 'The bottom x becomes 1.']], { work: '$\\frac{-\\frac{1}{(1 + x)^2}}{1}$' }),
    N('Limit = ?', -1, { t: 'lim', f: '(1/(1 + x) - 1)/x', x: 0 }, { traps: [['-3/2', 'That is the Quiz 9 answer from the quotient rule. Top′ = −1/(1 + x)², bottom′ = 1: the limit is −1.']], work: '$-\\frac{1}{(1 + 0)^2} = -1$' })],
    '−1.');
  add('q9-1c', 'lhop', 2, QZ(9, '1 (c)'), 'Use L’Hôpital’s Rule: $\\lim_{x \\to 0}\\frac{\\cos\\left(\\frac{\\pi}{2} - x\\right)}{x}$.', [
    M('Form at $x = 0$:', [['0/0'], ['1/0', 'cos(π/2) = 0.']], { work: '$\\frac{\\cos(\\pi/2)}{0} = \\frac{0}{0}$' }),
    D('Top′: $\\frac{d}{dx}\\cos\\left(\\frac{\\pi}{2} - x\\right)$ =', 'deriv', { f: 'cos(pi/2 - x)' }, [['$\\sin\\left(\\frac{\\pi}{2} - x\\right)$', 'sin(pi/2 - x)'], ['$-\\sin\\left(\\frac{\\pi}{2} - x\\right)$', '-sin(pi/2 - x)', 'Quiz 9 stopped here: the chain factor (π/2 − x)′ = −1 turns −sin into +sin.'], ['$\\sin x$', 'sin(x)', 'Keep the inside π/2 − x.']], { work: '$-\\sin\\left(\\frac{\\pi}{2} - x\\right)\\cdot(-1)$' }),
    N('Limit = ?', 1, { t: 'lim', f: 'cos(pi/2 - x)/x', x: 0 }, { traps: [[-1, 'That drops the chain factor −1.']], work: '$\\frac{\\sin(\\pi/2)}{1} = 1$' })],
    '1.');
  add('q9-2', 'optim', 2, QZ(9, '2'), 'Which point on $y = \\sqrt{x}$ is closest to $(3, 0)$? (Verify with a derivative test.)', [
    M('Minimise the squared distance from $(x, \\sqrt{x})$ to $(3, 0)$:', [['$D(x) = (x - 3)^2 + x$'], ['$D(x) = (x - 3)^2 + \\sqrt{x}$', 'The y-part is (√x − 0)² = x.'], ['$D(x) = x - 3 + \\sqrt{x}$', 'Distance squared adds the SQUARES.']], { work: '$D = (x - 3)^2 + (\\sqrt{x})^2 = (x - 3)^2 + x$' }),
    D('$D\'(x)$ =', 'deriv', { f: '(x - 3)**2 + x' }, [['$2x - 5$', '2*x - 5'], ['$2(x - 3)$', '2*(x - 3)', 'Do not drop the + x: its derivative is 1.'], ['$2x - 6$', '2*x - 6', '2(x − 3) + 1 = 2x − 5.']], { work: '$D\'(x) = 2(x - 3) + 1 = 2x - 5$' }),
    N('$D\' = 0$ at $x$ = ?', '5/2', { t: 'argmin', f: '(x - 3)**2 + x', a: 0, b: 10 }, { traps: [[3, 'That ignores the +x term.']], work: '$x = \\frac{5}{2}$' }),
    X('The point’s y-value $\\sqrt{5/2}$ ≈ ?', 'sqrt(5/2)', '≈ 1.581', 0.002, { t: 'val', f: 'sqrt(x)', x: 2.5 }, { work: 'Point $\\left(\\frac{5}{2}, \\sqrt{\\frac{5}{2}}\\right) \\approx (2.5, 1.581)$' }),
    M('Derivative test: $D\'\' = 2 > 0$, so $x = \\frac{5}{2}$ gives', [['a minimum (closest point)'], ['a maximum', 'D″ > 0 means concave up: a minimum.'], ['no conclusion', 'D″ = 2 ≠ 0 decides it.']], { verify: { t: 'd2sign', f: '(x - 3)**2 + x', x: 2.5 }, vans: '+', work: '$D\'\' = 2 > 0$: minimum' })],
    'Closest point (5/2, √(5/2)) ≈ (2.5, 1.58).');
  add('q9-3', 'optim', 2, QZ(9, '3'), 'A rectangular field is bounded by a river on one side and 800 m of fence on the other three. What is the largest area, and what are the dimensions? (Verify with a derivative test.)', [
    M('With $x$ along the river and $y$ for each side perpendicular to it, the fence gives', [['$x + 2y = 800$'], ['$2x + 2y = 800$', 'No fence along the river: only ONE x side.'], ['$x + y = 800$', 'There are two y sides.']], { work: '$x + 2y = 800 \\Rightarrow x = 800 - 2y$' }),
    D('Area as a function of $y$:', 'same', { f: '(800 - 2*x)*x' }, [['$A(y) = 800y - 2y^2$', '800*x - 2*x**2'], ['$A(y) = 800y - y^2$', '800*x - x**2', 'x = 800 − 2y, so A = (800 − 2y)y.'], ['$A(y) = 400y - y^2$', '400*x - x**2', 'That uses the wrong constraint 2x + 2y = 800.']], { work: '$A = xy = (800 - 2y)y = 800y - 2y^2$' }),
    N('$A\'(y) = 800 - 4y = 0$: $y$ = ? (m)', 200, { t: 'argmax', f: '(800 - 2*x)*x', a: 0, b: 400 }, { work: '$y = 200$ m' }),
    N('$x = 800 - 2y$ = ? (m)', 400, { t: 'expr', e: '800 - 2*200' }, { work: '$x = 400$ m' }),
    N('Largest area = ? (m²)', 80000, { t: 'absmax', f: '(800 - 2*x)*x', a: 0, b: 400 }, { work: '$A = 400 \\cdot 200 = 80000$ m²' }),
    M('Derivative test: $A\'\'(y) = -4$, so $y = 200$ gives', [['a maximum'], ['a minimum', 'A″ < 0 means concave down: a maximum.']], { verify: { t: 'd2sign', f: '(800 - 2*x)*x', x: 200 }, vans: '−', work: '$A\'\' = -4 < 0$: maximum' })],
    '400 m along the river by 200 m: 80 000 m².');

  ST.addBank(K.items);
  return { items: K.items, makeKit: makeKit, graphs: { e1: gE1, q2: gQ2, q2f: gQ2f, q2g: gQ2g, q3: gQ3 } };
});
