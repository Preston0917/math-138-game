/* MATH 138 study game — guided (WebAssign-style) step problems for Limits and Differentiation.
   UMD: browser global M138Steps, or require() in node. Needs engine.js (M138) loaded first.
   A guided item looks like { type:'steps', topic, level, prompt (the stem), steps:[step...], answerText, explain, meta:{gen,...} }.
   A step is either
     { kind:'num', prompt, ansFrac, answer, answerText, hints[], explain, traps:[{val, note}] }   (typed exact answer)
     { kind:'mc',  prompt, choices[], correct, notes[], answerText, hints[], explain }            (pick one)
   Everything is generated and verified by code (no AI, no copied course problems). Wrong answers that match a known
   mistake get a targeted note (traps / notes); nothing is ever locked or taken away. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.M138Steps = factory(root.M138);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  var F = E.F, ri = E.ri, pick = E.pick, poly = E.poly, lin = E.lin, sg = E.sg, sup = E.sup, wrap = E.wrap, root_ = E.root_, fracText = E.fracText;

  function nz(r, lo, hi) { var v; do { v = ri(r, lo, hi); } while (v === 0); return v; }
  function val(f) { return typeof f === 'number' ? f : f.n / f.d; }
  function asF(f) { return typeof f === 'number' ? F(f) : f; }
  var HINT_COST = 2;                                     // XP each hint costs (shown on the button)

  // ---------- step builders ----------
  function numStep(prompt, f, o) {
    o = o || {};
    f = asF(f); var ans = f.n / f.d, seen = {}, traps = [];
    (o.traps || []).forEach(function (t) {
      var v = val(t[0]); if (!isFinite(v) || Math.abs(v - ans) < 1e-9 || seen[v.toFixed(9)]) return;
      seen[v.toFixed(9)] = 1; traps.push({ val: v, note: t[1] });
    });
    return { kind: 'num', prompt: prompt, ansFrac: f, answer: ans, pi: false, answerText: fracText(f), hints: o.hints || [], explain: o.explain || '', traps: traps };
  }
  // options: [{t:'text', ok:true|false, note:'why wrong'}]  (exactly one ok)
  function mcStep(r, prompt, options, o) {
    o = o || {};
    var sh = E.shuffle(r, options), idx = -1;
    sh.forEach(function (x, i) { if (x.ok) idx = i; });
    return { kind: 'mc', prompt: prompt, choices: sh.map(function (x) { return x.t; }), correct: idx,
      notes: sh.map(function (x) { return x.ok ? '' : (x.note || ''); }), answerText: sh[idx].t, hints: o.hints || [], explain: o.explain || '' };
  }
  function item(topic, level, gen, stem, steps, explain, meta) {
    meta = meta || {}; meta.gen = gen;
    var last = steps[steps.length - 1];
    return { type: 'steps', guided: true, topic: topic, level: level, source: 'generator', official: false, label: 'Practice set (unofficial)',
      prompt: stem, steps: steps, answerText: last.answerText, explain: explain, hints: [], meta: meta };
  }
  function addT(n) { return n < 0 ? '− ' + (-n) : '+ ' + n; }          // "+ 3" / "− 3"
  function xPlus(a) { return 'x ' + addT(a); }                           // x + a
  function xMinus(a) { return 'x ' + addT(-a); }                         // x − a
  function par(n) { return n < 0 ? '(' + sg(n) + ')' : String(n); }
  function ok_(t) { return { t: t, ok: true }; }
  function bad_(t, note) { return { t: t, ok: false, note: note }; }

  // =====================================================================================
  // LIMITS
  // =====================================================================================
  var GEN = {};
  var ZERO_ZERO_OK = '0/0 — an indeterminate form, so there is more work to do';

  // --- factor and cancel (Stewart 2.3) ---
  GEN.gl_factor = function (L, r) {
    var rr = nz(r, -5, 5), s; do { s = ri(r, -5, 5); } while (s === rr);
    var k = L === 2 ? pick(r, [2, 3, -2]) : 1, kt = k === 1 ? '' : (k === -1 ? '−' : String(k));
    var numTxt = poly([[k, 2], [-k * (rr + s), 1], [k * rr * s, 0]]);
    var denTxt = L === 3 ? poly([[1, 2], [-rr * rr, 0]]) : root_(rr);
    var ans = L === 3 ? F(rr - s, 2 * rr) : F(k * (rr - s));
    var stem = 'Evaluate  lim (x→' + sg(rr) + ')  (' + numTxt + ') / (' + denTxt + ')';
    var remain = L === 3 ? '(x ' + (s < 0 ? '+ ' + (-s) : '− ' + s) + ')/(x + ' + (rr < 0 ? '(' + sg(rr) + ')' : rr) + ')' : kt + '(x ' + (s < 0 ? '+ ' + (-s) : '− ' + s) + ')';
    var steps = [];
    steps.push(mcStep(r, 'Substitute x = ' + sg(rr) + ' directly into the expression. What do you get?', [
      ok_(ZERO_ZERO_OK),
      bad_('0, so the limit is 0', 'Zero over zero is not 0. It is indeterminate, which tells you to factor and cancel, then try again.'),
      bad_('The limit does not exist', '0/0 does not mean “does not exist”. A common factor is hiding a hole in the graph; cancel it.'),
      bad_('∞, because the denominator is 0', 'Dividing by zero only suggests ∞ when the top is NOT zero. Here the top is 0 as well.')],
      { hints: ['Replace every x with ' + sg(rr) + ' in both the numerator and the denominator.'],
        explain: 'Top and bottom both become 0, so the form is 0/0 (indeterminate).' }));
    steps.push(numStep('The numerator factors as ' + (kt ? kt : '') + '(' + root_(rr) + ')(x − s) for some number s. What is s?', s, {
      traps: [[-s, 'Sign check: (x − s) is zero at x = s, so s is the other root of the numerator, not its negative.'], [rr, 'x = ' + sg(rr) + ' is the root you already have, (' + root_(rr) + '). Look for the other factor.']],
      hints: ['The numerator is 0 at x = ' + sg(rr) + ' (that is why you got 0/0), so (' + root_(rr) + ') is a factor.',
        'The two roots multiply to ' + (rr * s) + ' (the constant term' + (k === 1 ? '' : ' divided by ' + k) + '), and one root is ' + sg(rr) + '.'],
      explain: 'Numerator = ' + kt + '(' + root_(rr) + ')(' + root_(s) + '), so s = ' + sg(s) + '.' }));
    var traps3 = L === 3
      ? [[F(s - rr, 2 * rr), 'Sign slip: what is left is (x − s)/(x + r); at x = r the top is r − s.'], [F(rr - s, rr), 'The leftover denominator is (x + r), which is 2r at x = r (not r).'], [0, 'Cancel the common factor first. Substituting before cancelling gives 0/0 again.']]
      : [[k * (s - rr), 'Sign slip: what is left is ' + kt + '(x − s); at x = r that is ' + k + '(r − s).'], [0, 'Cancel the common factor first. Substituting before cancelling gives 0/0 again.']];
    steps.push(numStep('Cancel the common factor (' + root_(rr) + '), then substitute x = ' + sg(rr) + ' into what is left. What is the limit?', ans, {
      traps: traps3, hints: ['After cancelling, the expression is ' + remain + ' (for x ≠ ' + sg(rr) + ').', 'Now evaluate ' + remain + ' at x = ' + sg(rr) + '.'],
      explain: 'Cancelling gives ' + remain + '. At x = ' + sg(rr) + ' that is ' + fracText(ans) + '.' }));
    return item('lim', L, 'gl_factor', stem, steps, 'Direct substitution gives 0/0, so factor: numerator = ' + kt + '(' + root_(rr) + ')(' + root_(s) + '). Cancel, substitute, and the limit is ' + fracText(ans) + '.',
      { k: k, r: rr, s: s, den: L === 3 ? 'quad' : 'lin' });
  };

  // --- conjugate (Stewart 2.3) ---
  GEN.gl_conj = function (L, r) {
    var c = ri(r, 2, 5), a = L === 1 ? 0 : nz(r, -3, 6);
    if (L === 1) c = ri(r, 1, 6);
    var b = c * c - a;
    var rad = '√(' + lin(1, b) + ')';
    var denTxt = L === 3 ? poly([[1, 2], [-a * a, 0]]) : (a === 0 ? 'x' : root_(a));
    var denShow = a === 0 && L !== 3 ? 'x' : '(' + denTxt + ')';
    var ans = L === 3 ? F(1, 4 * a * c) : F(1, 2 * c);
    var stem = 'Evaluate  lim (x→' + sg(a) + ')  (' + rad + ' − ' + c + ') / ' + denShow;
    var steps = [];
    steps.push(mcStep(r, 'Substitute x = ' + sg(a) + '. What do you get?', [
      ok_(ZERO_ZERO_OK),
      bad_('0, so the limit is 0', 'Zero over zero is not 0; it is indeterminate and means “do more algebra”.'),
      bad_('The limit does not exist', '0/0 does not mean “does not exist”.'),
      bad_(String(c), 'You replaced the radical but forgot the −' + c + ' and the denominator: √' + (c * c) + ' − ' + c + ' = 0 on top, and the bottom is 0 as well.')],
      { hints: ['√(' + sg(a) + ' ' + addT(b) + ') = √' + (c * c) + ' = ' + c + ', so the top is ' + c + ' − ' + c + '.'], explain: 'Top: √' + (c * c) + ' − ' + c + ' = 0. Bottom is 0 too: 0/0.' }));
    steps.push(mcStep(r, 'A radical in the numerator: multiply top and bottom by which expression?', [
      ok_(rad + ' + ' + c),
      bad_(rad + ' − ' + c, 'That is the numerator itself. Use the conjugate: flip the sign between the terms.'),
      bad_(rad, 'Multiplying by the radical alone does not clear it. You need (√ − c)(√ + c) = (' + xPlus(b) + ') − ' + (c * c) + '.'),
      bad_(denTxt === 'x' ? 'x' : '(' + denTxt + ')', 'Multiplying by the denominator does not remove the radical. Use the conjugate of the numerator.')],
      { hints: ['(A − B)(A + B) = A² − B². Which choice makes the radical disappear that way?'], explain: 'The conjugate ' + rad + ' + ' + c + ' turns the numerator into (' + xPlus(b) + ') − ' + (c * c) + ' = ' + (a === 0 ? 'x' : root_(a)) + '.' }));
    steps.push(numStep('After multiplying, the numerator becomes ' + (a === 0 ? 'x' : root_(a)) + ', which cancels with the matching factor in the denominator. Evaluate the leftover factor ' + rad + ' + ' + c + ' at x = ' + sg(a) + '.', 2 * c, {
      traps: [[c, 'There are two terms: √' + (c * c) + ' = ' + c + ' and the + ' + c + '. They add to ' + (2 * c) + '.'], [c * c, 'Do not square: √' + (c * c) + ' = ' + c + '.'], [0, 'Both terms are positive here (' + c + ' + ' + c + '), they do not cancel.']],
      hints: ['At x = ' + sg(a) + ', the radical is √' + (c * c) + ' = ' + c + '.'], explain: rad + ' + ' + c + ' at x = ' + sg(a) + ' is ' + c + ' + ' + c + ' = ' + (2 * c) + '.' }));
    if (L === 3) {
      steps.push(numStep('The denominator was x² − ' + (a * a) + ' = (' + xMinus(a) + ')(' + xPlus(a) + '). After cancelling (' + xMinus(a) + '), what is the factor (' + xPlus(a) + ') at x = ' + sg(a) + '?', 2 * a, {
        traps: [[a, '(' + xPlus(a) + ') at x = ' + sg(a) + ' is ' + sg(a) + ' + ' + par(a) + ' = ' + sg(2 * a) + '.'], [0, 'Check the other factor: you want (' + xPlus(a) + '), not (' + xMinus(a) + ').']],
        hints: ['Substitute x = ' + sg(a) + ' into ' + xPlus(a) + '.'], explain: xPlus(a) + ' at x = ' + sg(a) + ' is ' + sg(2 * a) + '.' }));
    }
    steps.push(numStep('Cancel and put it together: what is the limit?', ans, {
      traps: L === 3 ? [[F(1, 2 * c), 'You dropped the 1/(x + a) factor. The limit is 1/(√ + c) times 1/(x + a) at the point.'], [4 * a * c, 'It is a reciprocal: 1/(' + (2 * c) + '·' + sg(2 * a) + ').']]
        : [[2 * c, 'The leftover factor is in the DENOMINATOR, so the limit is 1/' + (2 * c) + '.'], [F(1, c), 'The denominator factor is ' + (2 * c) + ' (two terms added), not ' + c + '.']],
      hints: [L === 3 ? 'The limit is  1 / [(' + (2 * c) + ')·(' + sg(2 * a) + ')].' : 'What is left is 1 / (' + rad + ' + ' + c + '). Use the value you just found.'],
      explain: L === 3 ? 'Limit = 1/(' + (2 * c) + ' · ' + sg(2 * a) + ') = ' + fracText(ans) + '.' : 'Limit = 1/' + (2 * c) + '.' }));
    return item('lim', L, 'gl_conj', stem, steps, 'Multiply by the conjugate ' + rad + ' + ' + c + ' so the radical cancels the problem factor; the limit is ' + fracText(ans) + '.', { a: a, b: b, c: c, den: L === 3 ? 'quad' : 'lin' });
  };

  // --- one-sided limits on a piecewise function (Stewart 2.2) ---
  GEN.gl_piece = function (L, r) {
    var c = ri(r, -3, 3), m1 = pick(r, [1, 2, -1, 3]), q1 = ri(r, -4, 4), LV = m1 * c + q1;
    var equal = L === 1 ? true : r() < 0.5, d = equal ? 0 : nz(r, -3, 3), RV = LV + d;
    var rightTxt, rightFn;
    if (L === 3) { var q2 = RV - c * c; rightTxt = poly([[1, 2], [q2, 0]]); rightFn = { kind: 'quad', q: q2 }; }
    else { var m2; do { m2 = pick(r, [1, 2, -1, -2, 3]); } while (m2 === m1); var q2l = RV - m2 * c; rightTxt = poly([[m2, 1], [q2l, 0]]); rightFn = { kind: 'lin', m: m2, q: q2l }; }
    var w = (L === 1 && equal) ? LV : (equal ? LV + nz(r, -3, 3) : pick(r, [LV, RV, LV + RV + 1]));
    if (L === 1 && equal) w = LV;
    var leftTxt = poly([[m1, 1], [q1, 0]]);
    var stem = 'f(x) = ' + leftTxt + '  if x < ' + sg(c) + '\n         ' + sg(w) + '  if x = ' + sg(c) + '\n         ' + rightTxt + '  if x > ' + sg(c) + '\nFind  lim (x→' + sg(c) + ') f(x).';
    var steps = [];
    steps.push(numStep('Left-hand limit: lim (x→' + sg(c) + '⁻) f(x). Use the piece for x < ' + sg(c) + '.', LV, {
      traps: [[w, 'f(' + sg(c) + ') = ' + w + ' is the value AT ' + sg(c) + '. A limit only looks at nearby x, not at x = ' + sg(c) + ' itself.'], [RV, 'That is the right-hand piece. For x < ' + sg(c) + ' use the first line.']],
      hints: ['For x slightly less than ' + sg(c) + ', f(x) = ' + leftTxt + '. This is continuous, so substitute x = ' + sg(c) + '.'], explain: 'Left piece at x = ' + sg(c) + ': ' + sg(LV) + '.' }));
    steps.push(numStep('Right-hand limit: lim (x→' + sg(c) + '⁺) f(x). Use the piece for x > ' + sg(c) + '.', RV, {
      traps: [[w, 'f(' + sg(c) + ') = ' + w + ' is the value AT ' + sg(c) + ', not a limit value.'], [LV, 'That is the left-hand piece. For x > ' + sg(c) + ' use the last line.']],
      hints: ['For x slightly more than ' + sg(c) + ', f(x) = ' + rightTxt + '. Substitute x = ' + sg(c) + '.'], explain: 'Right piece at x = ' + sg(c) + ': ' + sg(RV) + '.' }));
    var opts;
    if (equal) {
      opts = [ok_('The limit exists and equals ' + sg(LV)), bad_('The limit does not exist', 'Both one-sided limits are ' + sg(LV) + '. When they agree, the limit exists.')];
      if (w !== LV) opts.push(bad_('The limit equals f(' + sg(c) + ') = ' + w, 'A limit ignores the value at x = ' + sg(c) + ' itself. Only the nearby values matter, and they head to ' + sg(LV) + '.'));
      else opts.push(bad_('The limit equals ' + sg(LV + 1), 'The limit is the common value of the one-sided limits.'));
      opts.push(bad_('Cannot tell without a graph', 'You have enough: compare the two one-sided limits.'));
    } else {
      opts = [ok_('The limit does not exist (the one-sided limits differ)'), bad_('The limit equals ' + sg(LV), 'That is only the left-hand limit. The right side heads to ' + sg(RV) + ', so the two sides disagree.'),
        bad_('The limit equals ' + sg(RV), 'That is only the right-hand limit. The left side heads to ' + sg(LV) + '.')];
      if (w !== LV && w !== RV) opts.push(bad_('The limit equals f(' + sg(c) + ') = ' + w, 'A limit ignores the value at x = ' + sg(c) + ' itself.'));
      else { var fill = [LV + RV, LV - RV, 0, LV + 1, RV + 1, LV + 2].filter(function (v) { return v !== LV && v !== RV; })[0]; opts.push(bad_('The limit equals ' + sg(fill), 'Limits are not sums or averages of the two sides. If the sides differ, the limit does not exist.')); }
    }
    steps.push(mcStep(r, 'What is  lim (x→' + sg(c) + ') f(x)?', opts, { hints: ['The two-sided limit exists only when the left and right limits are equal.'],
      explain: equal ? 'Left = right = ' + sg(LV) + ', so the limit is ' + sg(LV) + (w !== LV ? ' (even though f(' + sg(c) + ') = ' + w + ').' : '.') : 'Left = ' + sg(LV) + ' but right = ' + sg(RV) + ', so the limit does not exist.' }));
    return item('lim', L, 'gl_piece', stem, steps, equal ? 'The one-sided limits agree (' + sg(LV) + '), so the limit is ' + sg(LV) + '.' : 'The one-sided limits differ (' + sg(LV) + ' vs ' + sg(RV) + '), so the limit does not exist.',
      { c: c, m1: m1, q1: q1, w: w, right: rightFn, LV: LV, RV: RV, equal: equal });
  };

  // --- limits at infinity (Stewart 2.5) ---
  function polyOf(r, deg) { // random polynomial coefficients, leading nonzero: [lead, ..., const]
    var cs = [nz(r, 1, 6) * (r() < 0.25 ? -1 : 1)]; for (var i = 1; i <= deg; i++) cs.push(ri(r, -5, 5)); return cs;
  }
  function polyTxt(cs) { var deg = cs.length - 1; return poly(cs.map(function (c, i) { return [c, deg - i]; })); }
  GEN.gl_inf = function (L, r) {
    var steps = [], stem, ans, meta, expl;
    if (L === 1) {
      var A = polyOf(r, 2), B = polyOf(r, 2); A[0] = Math.abs(A[0]); B[0] = Math.abs(B[0]);
      ans = F(A[0], B[0]);
      stem = 'Evaluate  lim (x→∞)  (' + polyTxt(A) + ') / (' + polyTxt(B) + ')';
      steps.push(mcStep(r, 'What is the highest power of x in the denominator?', [ok_('x²'), bad_('x', 'Look for the largest exponent: the leading term is ' + B[0] + 'x².'), bad_('x³', 'There is no x³ term in the denominator.'), bad_('the constant ' + B[2], 'The constant is the lowest power. Divide by the highest.')],
        { hints: ['Find the term with the largest exponent in ' + polyTxt(B) + '.'], explain: 'Highest power in the denominator: x².' }));
      steps.push(mcStep(r, 'Divide top and bottom by x². What happens to terms like ' + (A[1] ? sg(A[1]) + '/x' : '5/x') + ' and ' + (A[2] ? sg(A[2]) + '/x²' : '5/x²') + ' as x → ∞?', [ok_('They go to 0'), bad_('They go to ∞', 'A fixed number over a huge number is tiny, not huge.'), bad_('They stay the same', 'Dividing by x or x² makes them shrink as x grows.'), bad_('They go to 1', 'They shrink toward 0.')],
        { hints: ['(constant)/(very large number) is very small.'], explain: 'c/x and c/x² both → 0 as x → ∞.' }));
      steps.push(numStep('With those terms gone, what is the limit?', ans, {
        traps: [[F(B[0], A[0]), 'Flipped: the limit is (top leading coefficient)/(bottom leading coefficient) = ' + A[0] + '/' + B[0] + '.'], [0, 'The x² terms do not vanish: they leave ' + A[0] + '/' + B[0] + '.'], [A[0], 'Do not forget the denominator’s leading coefficient ' + B[0] + '.']],
        hints: ['What remains is  ' + A[0] + ' / ' + B[0] + '.'], explain: 'The limit is the ratio of leading coefficients, ' + A[0] + '/' + B[0] + ' = ' + fracText(ans) + '.' }));
      expl = 'Same degree top and bottom: the limit is the ratio of leading coefficients, ' + fracText(ans) + '.';
      meta = { A: A, B: B, case: 'equal' };
    } else if (L === 2) {
      var cs = pick(r, ['less', 'equal', 'greater']), nd, dd;
      if (cs === 'less') { nd = ri(r, 1, 2); dd = nd + ri(r, 1, 3 - nd); } else if (cs === 'equal') { nd = dd = ri(r, 1, 3); } else { dd = ri(r, 1, 2); nd = dd + ri(r, 1, 3 - dd); }
      var A2 = polyOf(r, nd), B2 = polyOf(r, dd);
      var good = cs === 'less' ? '0' : cs === 'equal' ? fracText(F(A2[0], B2[0])) : (A2[0] * B2[0] > 0 ? '+∞' : '−∞');
      stem = 'Evaluate  lim (x→∞)  (' + polyTxt(A2) + ') / (' + polyTxt(B2) + ')';
      steps.push(mcStep(r, 'Compare the highest powers: x' + (nd === 1 ? '' : sup(nd)) + ' on top, x' + (dd === 1 ? '' : sup(dd)) + ' on the bottom. Which is true?', [
        ok_(cs === 'less' ? 'The denominator grows faster' : cs === 'equal' ? 'They grow at the same rate' : 'The numerator grows faster'),
        bad_(cs === 'less' ? 'The numerator grows faster' : 'The denominator grows faster', 'Compare the exponents: top degree ' + nd + ', bottom degree ' + dd + '.'),
        bad_(cs === 'equal' ? 'The numerator grows faster' : 'They grow at the same rate', 'Compare the exponents: top degree ' + nd + ', bottom degree ' + dd + '.')],
        { hints: ['Higher degree wins as x → ∞.'], explain: 'Top degree ' + nd + ', bottom degree ' + dd + '.' }));
      var o2 = [ok_(good)];
      ['0', fracText(F(A2[0], B2[0])), '+∞', '−∞'].forEach(function (t) { if (t !== good && o2.length < 4) o2.push(bad_(t, t === '0' ? 'It goes to 0 only when the denominator’s degree is higher.' : t === '+∞' || t === '−∞' ? 'Infinite limits need the numerator to grow faster; also check the sign of A/B.' : 'The ratio of leading coefficients is the answer only when the degrees match.')); });
      steps.push(mcStep(r, 'So  lim (x→∞)  of this expression is:', o2, { hints: ['Same degree → ratio of leading coefficients. Bottom higher → 0. Top higher → ±∞ with the sign of (top lead)/(bottom lead).'],
        explain: cs === 'less' ? 'Denominator wins: limit 0.' : cs === 'equal' ? 'Same degree: ' + good + '.' : 'Numerator wins: ' + good + ' (sign of ' + A2[0] + '/' + B2[0] + ').' }));
      expl = cs === 'less' ? 'The bottom has the higher degree, so the limit is 0.' : cs === 'equal' ? 'Equal degrees: ratio of leading coefficients, ' + good + '.' : 'The top has the higher degree, so the limit is ' + good + '.';
      meta = { A: A2, B: B2, case: cs };
    } else {
      var a3 = nz(r, -7, 7), k3 = ri(r, 2, 4), c3 = ri(r, 1, 9), b3 = ri(r, -5, 5), neg = r() < 0.5, sgn = neg ? -1 : 1;
      ans = F(a3, sgn * k3);
      var rad3 = '√(' + poly([[k3 * k3, 2], [c3, 0]]) + ')';
      stem = 'Evaluate  lim (x→' + (neg ? '−∞' : '∞') + ')  (' + lin(a3, b3) + ') / ' + rad3;
      steps.push(mcStep(r, 'For very large |x|, the radical ' + rad3 + ' behaves like:', [ok_(k3 + '|x|'), bad_((k3 * k3) + '|x|', '√(' + (k3 * k3) + 'x²) = ' + k3 + '|x|; take the square root of ' + (k3 * k3) + '.'), bad_(k3 + 'x²', 'A square root of x² is |x|, not x².'), bad_('√' + c3, 'The constant ' + c3 + ' is negligible next to ' + (k3 * k3) + 'x² for huge x.')],
        { hints: ['√(k²x²) = k|x|. The +' + c3 + ' barely matters when x is huge.'], explain: rad3 + ' ≈ ' + k3 + '|x|.' }));
      steps.push(numStep('Divide the denominator by x: what does ' + rad3 + ' / x approach as x → ' + (neg ? '−∞' : '∞') + '?', sgn * k3, {
        traps: [[-sgn * k3, neg ? 'For x → −∞, x is negative, so |x| = −x and the quotient is −' + k3 + '.' : 'For large POSITIVE x, |x| = x, so the quotient is +' + k3 + '.'], [k3 * k3, 'It is ' + k3 + ' (a square root), not ' + (k3 * k3) + '.']],
        hints: [neg ? 'x < 0 here, so |x| = −x. That flips the sign.' : 'x > 0 here, so |x| = x.'], explain: rad3 + '/x → ' + sg(sgn * k3) + '.' }));
      steps.push(numStep('The numerator (' + lin(a3, b3) + ')/x → ' + a3 + '. What is the limit of the whole expression?', ans, {
        traps: [[F(a3, -sgn * k3), neg ? 'For x → −∞ the denominator behaves like −' + k3 + '·(x) per unit x; the sign flips.' : 'Here x → +∞, so no sign flip.'], [a3 * sgn, 'Do not forget to divide by ' + k3 + ' too.']],
        hints: ['Limit = ' + a3 + ' / (' + sg(sgn * k3) + ').'], explain: 'Limit = ' + a3 + '/' + sg(sgn * k3) + ' = ' + fracText(ans) + '.' }));
      expl = 'Divide by x. The radical over x tends to ' + sg(sgn * k3) + ', so the limit is ' + fracText(ans) + '.';
      meta = { a: a3, b: b3, k: k3, c: c3, neg: neg };
    }
    return item('liminf', L, 'gl_inf', stem, steps, expl, meta);
  };

  // =====================================================================================
  // DIFFERENTIATION
  // =====================================================================================
  function ev1(cs, x) { var v = 0, n = cs.length - 1; cs.forEach(function (c, i) { v += c * Math.pow(x, n - i); }); return v; }   // polynomial [lead..const]
  function dv(cs, x) { var v = 0, n = cs.length - 1; cs.forEach(function (c, i) { if (n - i > 0) v += c * (n - i) * Math.pow(x, n - i - 1); }); return v; }
  function dcs(cs) { var n = cs.length - 1; return cs.slice(0, n).map(function (c, i) { return c * (n - i); }); }

  // --- polynomial / power rule (Stewart 3.1) ---
  GEN.gp_poly = function (L, r) {
    var steps = [], stem, ans, expl, meta;
    if (L === 1) {
      var a = nz(r, -5, 5), b = ri(r, -6, 6), c = ri(r, -5, 5), x0 = ri(r, -3, 4);
      ans = F(2 * a * x0 + b);
      stem = 'f(x) = ' + poly([[a, 2], [b, 1], [c, 0]]) + '.  Find f′(' + sg(x0) + ').';
      steps.push(numStep('Power rule on the x² term: f′(x) has the form  ?·x ' + addT(b) + '.  What is the coefficient of x in f′(x)?', 2 * a, {
        traps: [[a, 'Power rule: d/dx (' + a + 'x²) = ' + a + '·2x = ' + (2 * a) + 'x. Bring the 2 down.']], hints: ['d/dx xⁿ = n·xⁿ⁻¹, so d/dx (' + a + 'x²) = ' + a + '·2·x.'], explain: 'd/dx (' + a + 'x²) = ' + (2 * a) + 'x.' }));
      steps.push(numStep('Now evaluate f′(' + sg(x0) + ') = ' + poly([[2 * a, 1], [b, 0]]) + ' at x = ' + sg(x0) + '.', ans, {
        traps: [[2 * a * x0, 'The −/+' + Math.abs(b) + 'x term also contributes its derivative, ' + sg(b) + '.'], [a * x0 + b, 'Use the coefficient ' + (2 * a) + ' you just found, not ' + a + '.']],
        hints: ['Replace x with ' + sg(x0) + ' in ' + poly([[2 * a, 1], [b, 0]]) + '.'], explain: 'f′(' + sg(x0) + ') = ' + sg(2 * a) + '·' + par(x0) + ' ' + addT(b) + ' = ' + fracText(ans) + '.' }));
      expl = 'f′(x) = ' + poly([[2 * a, 1], [b, 0]]) + ', so f′(' + sg(x0) + ') = ' + fracText(ans) + '.';
      meta = { a: a, b: b, c: c, x0: x0, kind: 'quad' };
    } else if (L === 2) {
      var a2 = nz(r, -4, 4), b2 = ri(r, -4, 4), c2 = ri(r, -6, 6), d2 = ri(r, -5, 5), x1 = ri(r, -2, 3);
      ans = F(3 * a2 * x1 * x1 + 2 * b2 * x1 + c2);
      stem = 'f(x) = ' + poly([[a2, 3], [b2, 2], [c2, 1], [d2, 0]]) + '.  Find f′(' + sg(x1) + ').';
      steps.push(numStep('What is the coefficient of x² in f′(x)?', 3 * a2, { traps: [[a2, 'Bring the 3 down: d/dx (' + a2 + 'x³) = ' + (3 * a2) + 'x².']], hints: ['d/dx xⁿ = n·xⁿ⁻¹ applied to ' + a2 + 'x³.'], explain: 'd/dx (' + a2 + 'x³) = ' + (3 * a2) + 'x².' }));
      steps.push(numStep('What is the coefficient of x in f′(x)?', 2 * b2, { traps: [[b2, 'd/dx (' + b2 + 'x²) = ' + (2 * b2) + 'x. Bring the 2 down.'], [c2, 'That is the coefficient of x in f, from the ' + sg(c2) + 'x term (whose derivative is the constant).']],
        hints: ['Differentiate the x² term: ' + b2 + '·2·x.'], explain: 'd/dx (' + b2 + 'x²) = ' + (2 * b2) + 'x.' }));
      steps.push(numStep('f′(x) = ' + poly([[3 * a2, 2], [2 * b2, 1], [c2, 0]]) + '. Evaluate f′(' + sg(x1) + ').', ans, {
        traps: [[3 * a2 * x1 * x1 + 2 * b2 * x1, 'The ' + sg(c2) + 'x term contributes the constant ' + sg(c2) + ' to f′.'], [3 * a2 * x1 * x1 + 2 * b2 * x1 + c2 + d2, 'The constant ' + sg(d2) + ' in f differentiates to 0; it does not appear in f′.']],
        hints: ['Substitute x = ' + sg(x1) + ' carefully (watch the signs when squaring).'], explain: 'f′(' + sg(x1) + ') = ' + fracText(ans) + '.' }));
      expl = 'f′(x) = ' + poly([[3 * a2, 2], [2 * b2, 1], [c2, 0]]) + '; at x = ' + sg(x1) + ' it equals ' + fracText(ans) + '.';
      meta = { a: a2, b: b2, c: c2, d: d2, x0: x1, kind: 'cubic' };
    } else {
      var a3 = nz(r, -3, 3), b3 = nz(r, -7, 7), x2 = pick(r, [1, 4, 9]), s = Math.sqrt(x2);
      ans = F(3 * a3 * x2 * x2 * 2 * s + b3, 2 * s);
      stem = 'f(x) = ' + poly([[a3, 3]]) + ' + ' + (b3 < 0 ? '(' + sg(b3) + ')' : (b3 === 1 ? '' : b3)) + '√x.  Find f′(' + x2 + ').';
      steps.push(numStep('What is the coefficient of x² in f′(x)?', 3 * a3, { traps: [[a3, 'Bring the exponent down: d/dx (' + a3 + 'x³) = ' + (3 * a3) + 'x².']], hints: ['d/dx xⁿ = n·xⁿ⁻¹.'], explain: 'd/dx (' + a3 + 'x³) = ' + (3 * a3) + 'x².' }));
      var bt = b3 === 1 ? '' : (b3 === -1 ? '−' : String(b3));
      steps.push(mcStep(r, 'Rewrite √x as x^(1/2). What is d/dx (' + bt + '√x)?', [
        ok_(b3 + '/(2√x)'),
        bad_(b3 + '/(2x)', 'x^(−1/2) is 1/√x, not 1/x. The root stays in the denominator.'),
        bad_(bt + '√x / 2', 'The exponent drops to −1/2, so √x moves to the denominator.'),
        bad_((2 * b3) + '/√x', 'The 1/2 from the power rule multiplies; it does not turn into a 2.')],
        { hints: ['d/dx x^(1/2) = (1/2) x^(−1/2) = 1/(2√x).'], explain: 'd/dx (' + bt + '√x) = ' + b3 + '/(2√x).' }));
      steps.push(numStep('Evaluate f′(' + x2 + ') = ' + poly([[3 * a3, 2]]) + ' ' + addT(b3).replace(' ', ' ') + '/(2√x) at x = ' + x2 + '.', ans, {
        traps: [[3 * a3 * x2 * x2, 'Do not forget the ' + b3 + '/(2√x) term: at x = ' + x2 + ' it is ' + b3 + '/' + (2 * s) + '.'], [F(3 * a3 * x2 * x2 * x2 + b3, 2 * x2), 'At x = ' + x2 + ', √x = ' + s + ' (denominator 2·' + s + ' = ' + (2 * s) + ').']],
        hints: ['√' + x2 + ' = ' + s + ', so the second term is ' + sg(b3) + '/' + (2 * s) + '.'], explain: 'f′(' + x2 + ') = ' + (3 * a3 * x2 * x2) + ' ' + addT(b3) + '/' + (2 * s) + ' = ' + fracText(ans) + '.' }));
      expl = 'f′(x) = ' + poly([[3 * a3, 2]]) + ' ' + addT(b3) + '/(2√x). At x = ' + x2 + ': ' + fracText(ans) + '.';
      meta = { a: a3, b: b3, x0: x2, kind: 'sqrt' };
    }
    return item('power', L, 'gp_poly', stem, steps, expl, meta);
  };

  // --- product rule (Stewart 3.2) ---
  GEN.gp_prod = function (L, r) {
    var u, v, x0 = ri(r, -3, 3), steps = [];
    if (L === 1) { u = [nz(r, -4, 4), ri(r, -5, 5)]; v = [nz(r, -4, 4), ri(r, -5, 5)]; }
    else if (L === 2) { u = [nz(r, -4, 4), ri(r, -5, 5)]; v = [nz(r, -3, 3), 0, ri(r, -5, 5)]; }
    else { u = [nz(r, -3, 3), 0, ri(r, -4, 4)]; v = [nz(r, -2, 2), 0, nz(r, -4, 4), 0]; }
    var U = ev1(u, x0), V = ev1(v, x0), dU = dv(u, x0), dV = dv(v, x0), ans = F(dU * V + U * dV);
    var stem = 'f(x) = (' + polyTxt(u) + ')(' + polyTxt(v) + ').  Find f′(' + sg(x0) + ').';
    steps.push(mcStep(r, 'Let u = ' + polyTxt(u) + ' and v = ' + polyTxt(v) + '. Which is the product rule?', [
      ok_('(uv)′ = u′v + uv′'), bad_('(uv)′ = u′v′', 'The derivative of a product is NOT the product of the derivatives. Both factors take a turn.'),
      bad_('(uv)′ = u′v − uv′', 'The minus sign belongs to the quotient rule. For a product, both terms add.'), bad_('(uv)′ = uv′', 'You need both terms: differentiate each factor in turn.')],
      { hints: ['Differentiate the first, keep the second; then keep the first, differentiate the second; add.'], explain: '(uv)′ = u′v + uv′.' }));
    if (L === 3) {
      steps.push(numStep('Evaluate u′(' + sg(x0) + '), where u = ' + polyTxt(u) + '.', dU, { traps: [[U, 'That is u(' + sg(x0) + ') itself. You need the derivative.']], hints: ['u′(x) = ' + polyTxt(dcs(u)) + '.'], explain: 'u′(x) = ' + polyTxt(dcs(u)) + ', so u′(' + sg(x0) + ') = ' + sg(dU) + '.' }));
    }
    steps.push(numStep('Evaluate v′(' + sg(x0) + '), where v = ' + polyTxt(v) + '.', dV, { traps: [[V, 'That is v(' + sg(x0) + ') itself. You need the derivative.']], hints: ['v′(x) = ' + polyTxt(dcs(v)) + '.'], explain: 'v′(x) = ' + polyTxt(dcs(v)) + ', so v′(' + sg(x0) + ') = ' + sg(dV) + '.' }));
    steps.push(numStep('Put it together: f′(' + sg(x0) + ') = u′v + uv′ at x = ' + sg(x0) + '.', ans, {
      traps: [[dU * dV, 'That multiplies the two derivatives (u′v′). The product rule adds two terms: u′v + uv′.'], [dU * V, 'You have the first term u′v only. Add the second, u·v′.'], [dU * V - U * dV, 'Both terms add for a product: u′v + uv′.']],
      hints: ['u(' + sg(x0) + ') = ' + sg(U) + ',  v(' + sg(x0) + ') = ' + sg(V) + ',  u′(' + sg(x0) + ') = ' + sg(dU) + ',  v′(' + sg(x0) + ') = ' + sg(dV) + '.',
        'f′(' + sg(x0) + ') = (' + sg(dU) + ')(' + sg(V) + ') + (' + sg(U) + ')(' + sg(dV) + ').'],
      explain: 'f′(' + sg(x0) + ') = (' + sg(dU) + ')(' + sg(V) + ') + (' + sg(U) + ')(' + sg(dV) + ') = ' + fracText(ans) + '.' }));
    return item('prodquot', L, 'gp_prod', stem, steps, 'Product rule: f′ = u′v + uv′ = ' + fracText(ans) + ' at x = ' + sg(x0) + '.', { u: u, v: v, x0: x0 });
  };

  // --- quotient rule (Stewart 3.2) ---
  GEN.gp_quot = function (L, r) {
    var u, v, x0, steps = [], guard = 0;
    do {
      if (L === 1) { u = [nz(r, -4, 4), ri(r, -5, 5)]; v = [nz(r, -3, 3), ri(r, -5, 5)]; }
      else if (L === 2) { u = [1, 0, ri(r, -5, 5)]; v = [1, nz(r, -4, 4)]; }
      else { u = [nz(r, -4, 4), ri(r, -5, 5)]; v = [1, 0, ri(r, 1, 6)]; }
      x0 = ri(r, -3, 3); guard++;
    } while (ev1(v, x0) === 0 && guard < 50);
    var U = ev1(u, x0), V = ev1(v, x0), dU = dv(u, x0), dV = dv(v, x0), N = dU * V - U * dV, ans = F(N, V * V);
    var stem = 'f(x) = (' + polyTxt(u) + ') / (' + polyTxt(v) + ').  Find f′(' + sg(x0) + ').';
    steps.push(mcStep(r, 'Let u = ' + polyTxt(u) + ' (top) and v = ' + polyTxt(v) + ' (bottom). Which is the quotient rule?', [
      ok_('(u/v)′ = (u′v − uv′) / v²'), bad_('(u/v)′ = u′ / v′', 'Do not differentiate top and bottom separately and divide.'),
      bad_('(u/v)′ = (uv′ − u′v) / v²', 'Order matters: it is u′v − uv′ ("low d-high minus high d-low"), so the top function is differentiated first.'),
      bad_('(u/v)′ = (u′v + uv′) / v²', 'The numerator has a minus sign.')],
      { hints: ['“Low d-high minus high d-low, over low squared.”'], explain: '(u/v)′ = (u′v − uv′)/v².' }));
    steps.push(numStep('Evaluate the numerator u′v − uv′ at x = ' + sg(x0) + '.', N, {
      traps: [[-N, 'Check the order: it is u′v − uv′, not uv′ − u′v.'], [dU * V + U * dV, 'The quotient rule has a MINUS: u′v − uv′.']],
      hints: ['Compute four numbers at x = ' + sg(x0) + ': u, u′, v, v′.', 'u = ' + sg(U) + ', u′ = ' + sg(dU) + ', v = ' + sg(V) + ', v′ = ' + sg(dV) + '.'],
      explain: 'u′v − uv′ = (' + sg(dU) + ')(' + sg(V) + ') − (' + sg(U) + ')(' + sg(dV) + ') = ' + sg(N) + '.' }));
    steps.push(numStep('Divide by v² (v at x = ' + sg(x0) + ' is ' + sg(V) + '). What is f′(' + sg(x0) + ')?', ans, {
      traps: [[F(N, V), 'The denominator is v SQUARED: ' + sg(V) + '² = ' + (V * V) + '.'], [F(-N, V * V), 'Keep the sign of the numerator you found: ' + sg(N) + '.']],
      hints: ['f′(' + sg(x0) + ') = ' + sg(N) + ' / (' + sg(V) + ')².'], explain: 'f′(' + sg(x0) + ') = ' + sg(N) + '/' + (V * V) + ' = ' + fracText(ans) + '.' }));
    return item('prodquot', L, 'gp_quot', stem, steps, 'Quotient rule: f′ = (u′v − uv′)/v² = ' + fracText(ans) + ' at x = ' + sg(x0) + '.', { u: u, v: v, x0: x0 });
  };

  // --- chain rule, numeric (Stewart 3.4) ---
  GEN.gp_chain = function (L, r) {
    var inner, n, x0, i0, guard = 0, bound;
    do {
      if (L === 1) { inner = [pick(r, [1, 2, 3, 4, -1, -2, -3]), ri(r, -5, 5)]; n = ri(r, 2, 3); bound = 3; }
      else if (L === 2) { inner = [pick(r, [1, 2, 3, -1, -2, -3]), ri(r, -5, 5)]; n = ri(r, 3, 5); bound = 2; }
      else { inner = [nz(r, -3, 3), 0, ri(r, -4, 4)]; n = ri(r, 2, 4); bound = 4; }
      x0 = ri(r, -3, 3); i0 = ev1(inner, x0); guard++;
    } while ((i0 === 0 || (inner.length === 2 && inner[0] === 1 && inner[1] === 0) || Math.abs(i0) > bound) && guard < 200);
    var d0 = dv(inner, x0), outer = n * Math.pow(i0, n - 1), ans = F(outer * d0), uTxt = polyTxt(inner);
    var stem = 'f(x) = (' + uTxt + ')' + sup(n) + '.  Find f′(' + sg(x0) + ').';
    var steps = [];
    steps.push(mcStep(r, 'Chain rule: what is the INNER function u(x)?', [ok_(uTxt), bad_('(' + uTxt + ')' + sup(n), 'That is the whole function. The inner function is what sits inside the power.'), bad_(String(n), 'The exponent is part of the outer function uⁿ, not the inner function.'), bad_('x', 'The inside is the whole expression in parentheses, not just x.')],
      { hints: ['f is “something” raised to the ' + n + 'th power. The something is the inner function.'], explain: 'Outer: uⁿ with n = ' + n + '. Inner: u = ' + uTxt + '.' }));
    steps.push(numStep('The outer derivative is n·u^(n−1) = ' + n + 'u' + (n - 1 === 1 ? '' : sup(n - 1)) + '. Evaluate it at x = ' + sg(x0) + ' (use u(' + sg(x0) + ')).', outer, {
      traps: [[Math.pow(i0, n), 'That is u(' + sg(x0) + ')ⁿ, the function value. Differentiate first: bring the ' + n + ' down and lower the exponent to ' + (n - 1) + '.'], [n * i0, 'The exponent must drop by 1: ' + n + '·u' + sup(n - 1) + ', not ' + n + 'u.']],
      hints: ['u(' + sg(x0) + ') = ' + sg(i0) + '.', 'Compute ' + n + '·(' + sg(i0) + ')' + sup(n - 1) + '.'], explain: n + '·(' + sg(i0) + ')' + sup(n - 1) + ' = ' + sg(outer) + '.' }));
    steps.push(numStep('Now the inner derivative: evaluate u′(' + sg(x0) + ') where u = ' + uTxt + '.', d0, {
      traps: L === 3 ? [[2 * inner[0], 'u′(x) = ' + (2 * inner[0]) + 'x, so plug in x = ' + sg(x0) + '.'], [i0, 'That is u(' + sg(x0) + '). You need u′.']] : [[i0, 'That is u(' + sg(x0) + '). You need u′, the slope of the inside.']],
      hints: ['u′(x) = ' + polyTxt(dcs(inner)) + '.'], explain: 'u′(x) = ' + polyTxt(dcs(inner)) + ', so u′(' + sg(x0) + ') = ' + sg(d0) + '.' }));
    steps.push(numStep('Chain rule: f′(' + sg(x0) + ') = (outer derivative) × (inner derivative). What is it?', ans, {
      traps: [[outer, 'You forgot the chain-rule factor u′(' + sg(x0) + ') = ' + sg(d0) + '. Multiply by it.'], [d0, 'You also need the outer derivative factor ' + sg(outer) + '.']],
      hints: ['Multiply the two numbers you found: ' + sg(outer) + ' × ' + sg(d0) + '.'], explain: 'f′(' + sg(x0) + ') = ' + sg(outer) + ' × ' + sg(d0) + ' = ' + fracText(ans) + '.' }));
    return item('chain', L, 'gp_chain', stem, steps, 'f′(x) = ' + n + '(' + uTxt + ')' + sup(n - 1) + '·(' + polyTxt(dcs(inner)) + '); at x = ' + sg(x0) + ' that is ' + fracText(ans) + '.', { inner: inner, n: n, x0: x0 });
  };

  // --- chain rule, symbolic multiple choice (Stewart 3.3 / 3.4) ---
  function coefTxt(c) { return c === 1 ? '' : (c === -1 ? '−' : String(c)); }
  function mulTxt(gp, fn) { // gp is a poly text ("6x", "−3", "2x"); fn like "cos(3x²)"
    if (gp === '1') return fn; if (gp === '−1') return '−' + fn;
    return gp + ' ' + fn;
  }
  GEN.gp_chain_sym = function (L, r) {
    var steps = [], stem, kind, g, gp, gTxt, gpTxt, correct, wrongs, a, p, b, n, expl, meta;
    var mode = L === 3 ? (r() < 0.5 ? 'pow' : 'poly2') : (L === 1 ? 'lin' : 'mono');
    if (mode === 'pow') {
      kind = pick(r, ['psin', 'pcos']); n = ri(r, 2, 4); var fn = kind === 'psin' ? 'sin' : 'cos', dn = kind === 'psin' ? 'cos' : 'sin', sgn = kind === 'psin' ? 1 : -1;
      stem = 'Differentiate  f(x) = (' + fn + '(x))' + sup(n) + '.';
      var innerD = sgn === 1 ? 'cos(x)' : '−sin(x)';
      steps.push(mcStep(r, 'Chain rule: the inner function is u = ' + fn + '(x). What is u′?', [ok_(innerD), bad_(sgn === 1 ? '−cos(x)' : 'sin(x)', 'Recall: d/dx sin x = cos x, and d/dx cos x = −sin x.'), bad_(fn + '(x)', 'The derivative of ' + fn + ' is not ' + fn + ' again.'), bad_(sgn === 1 ? '−sin(x)' : '−cos(x)', 'Check the table: d/dx ' + fn + ' x = ' + innerD + '.')],
        { hints: ['d/dx sin x = cos x;  d/dx cos x = −sin x.'], explain: 'u′ = ' + innerD + '.' }));
      var base = '(' + fn + '(x))' + (n - 1 === 1 ? '' : sup(n - 1));
      var main = (sgn === -1 ? '−' : '') + n + base + ' ' + dn + '(x)';
      steps.push(mcStep(r, 'Differentiate: f′(x) = ?', [ok_(main),
        bad_(n + base, 'You forgot the chain-rule factor u′ = ' + innerD + '.'),
        bad_(n + '(' + dn + '(x))' + (n - 1 === 1 ? '' : sup(n - 1)), 'The outer power rule keeps the inner function ' + fn + '(x); u′ comes in as a separate factor.'),
        bad_((sgn === 1 ? '−' : '') + n + base + ' ' + dn + '(x)', 'Check the sign of u′: d/dx ' + fn + ' x = ' + innerD + '.')],
        { hints: ['f′ = n·u^(n−1)·u′.'], explain: 'f′ = ' + n + '·(' + fn + '(x))' + sup(n - 1) + '·(' + innerD + ') = ' + main + '.' }));
      expl = 'f′ = n·u^(n−1)·u′ = ' + main + '.'; meta = { kind: kind, n: n };
    } else {
      kind = pick(r, L === 1 ? ['sin', 'cos', 'exp'] : ['sin', 'cos', 'exp']);
      if (mode === 'lin') { a = pick(r, [2, 3, 4, 5, 6, 7, -2, -3, -4]); g = [a, 0]; gTxt = poly([[a, 1]]); gpTxt = poly([[a, 0]]); b = 0; p = 1; }
      else if (mode === 'mono') { a = ri(r, 1, 5); p = pick(r, [2, 3]); gTxt = poly([[a, p]]); gpTxt = poly([[a * p, p - 1]]); b = 0; }
      else { a = nz(r, -4, 4); b = nz(r, -5, 5); p = 2; gTxt = poly([[a, 2], [b, 0]]); gpTxt = poly([[2 * a, 1]]); }
      var gneg = function (t) { return t.charAt(0) === '−' ? t.slice(1) : '−' + t; };
      var fname = kind === 'exp' ? 'e^(' + gTxt + ')' : kind + '(' + gTxt + ')';
      stem = 'Differentiate  f(x) = ' + fname + '.';
      steps.push(mcStep(r, 'Chain rule: the inner function is u = ' + gTxt + '. What is u′?', [ok_(gpTxt),
        bad_(mode === 'lin' ? gTxt : (mode === 'poly2' ? poly([[a, 1]]) : poly([[a, p - 1]])), 'Use the power rule on the inside: bring the exponent down.'),
        bad_(gTxt, 'That is u itself. You need its derivative.'),
        bad_(mode === 'lin' ? '1' : poly([[a * p, p]]), 'Lower the exponent by 1 after bringing it down.')].filter(function (o, i, arr) { return o.ok || arr.findIndex(function (q) { return q.t === o.t; }) === i; }),
        { hints: ['Differentiate ' + gTxt + ' with the power rule.'], explain: 'u′ = ' + gpTxt + '.' }));
      var rightT, w1, w2, w3;
      if (kind === 'sin') { rightT = mulTxt(gpTxt, 'cos(' + gTxt + ')'); w1 = ['cos(' + gTxt + ')', 'You forgot the chain-rule factor u′ = ' + gpTxt + '.']; w2 = [mulTxt(gneg(gpTxt), 'cos(' + gTxt + ')'), 'd/dx sin = +cos, with no minus sign.']; w3 = ['cos(' + gpTxt + ')', 'u′ multiplies the cosine; it does not replace the inside of the cosine.']; }
      else if (kind === 'cos') { rightT = mulTxt(gneg(gpTxt), 'sin(' + gTxt + ')'); w1 = ['−sin(' + gTxt + ')', 'You forgot the chain-rule factor u′ = ' + gpTxt + '.']; w2 = [mulTxt(gpTxt, 'sin(' + gTxt + ')'), 'd/dx cos = −sin: the minus sign is part of the answer.']; w3 = [mulTxt(gpTxt, 'cos(' + gTxt + ')'), 'The derivative of cos is −sin, not cos.']; }
      else { rightT = mulTxt(gpTxt, 'e^(' + gTxt + ')'); w1 = ['e^(' + gTxt + ')', 'You forgot the chain-rule factor u′ = ' + gpTxt + '.']; w2 = [mulTxt(gpTxt, 'e^(' + gpTxt + ')'), 'Only the factor u′ changes; the exponent of e stays u.']; w3 = [mulTxt(gTxt, 'e^(' + gTxt + ')') , 'The factor is u′ (' + gpTxt + '), not u.']; }
      var opts = [ok_(rightT), bad_(w1[0], w1[1]), bad_(w2[0], w2[1]), bad_(w3[0], w3[1])];
      var uniq = []; opts.forEach(function (o) { if (!uniq.some(function (q) { return q.t === o.t; })) uniq.push(o); });
      steps.push(mcStep(r, 'Differentiate: f′(x) = ?', uniq, { hints: [kind === 'sin' ? 'f′ = cos(u)·u′.' : kind === 'cos' ? 'f′ = −sin(u)·u′.' : 'f′ = e^u·u′.'], explain: 'f′ = ' + rightT + '.' }));
      expl = 'Outer derivative at u, times u′ = ' + gpTxt + ': f′(x) = ' + rightT + '.'; meta = { kind: kind, a: a, b: b, p: p, mode: mode };
    }
    return item('trig', L, 'gp_chain_sym', stem, steps, expl, meta);
  };

  // --- which rule applies? (Stewart 3.1–3.4 strategy) ---
  var RULES = ['Power rule', 'Product rule', 'Quotient rule', 'Chain rule'];
  GEN.gp_rule = function (L, r) {
    var a = ri(r, 2, 6), b = nz(r, -5, 5), n = ri(r, 2, 5), cases;
    var simple = [
      { f: poly([[a, n + 1], [b, 1], [7, 0]]), rule: 0, why: 'A sum of powers of x: differentiate term by term with the power rule.' },
      { f: 'x' + sup(n) + ' sin(x)', rule: 1, why: 'Two non-constant factors multiplied: product rule.' },
      { f: 'x' + sup(n) + ' e^x', rule: 1, why: 'Two non-constant factors multiplied: product rule.' },
      { f: '(x² + ' + a + ') / (x − ' + Math.abs(b) + ')', rule: 2, why: 'A function divided by a function: quotient rule.' },
      { f: 'sin(x) / x' + sup(n), rule: 2, why: 'A function divided by a function: quotient rule.' },
      { f: '(' + lin(a, b) + ')' + sup(n + 1), rule: 3, why: 'A function raised to a power (inside is not just x): chain rule.' },
      { f: '√(x² + ' + a + ')', rule: 3, why: 'A square root of a function of x: chain rule.' },
      { f: 'sin(' + a + 'x)', rule: 3, why: 'sin of something other than x: chain rule.' }];
    var composite = [
      { f: 'x² sin(' + a + 'x)', rule: 1, why: 'The outermost operation is a product of x² and sin(' + a + 'x) (then the chain rule for the second factor).' },
      { f: 'sin(x² + ' + a + ') / x', rule: 2, why: 'The outermost operation is a quotient (the chain rule appears inside, for the top).' },
      { f: '(x² sin x)' + sup(3), rule: 3, why: 'The outermost operation is the cube: chain rule first, then the product rule inside.' },
      { f: '√x (x + ' + a + ')' + sup(3), rule: 1, why: 'The outermost operation is a product of √x and (x + ' + a + ')³.' },
      { f: 'e^x / (x² + 1)' + sup(2), rule: 2, why: 'The outermost operation is a quotient of e^x and (x² + 1)².' },
      { f: 'sin(x² + 1)', rule: 3, why: 'sin of a function: chain rule (and then the power rule inside).' },
      { f: '(x³ + ' + a + 'x) e^(' + a + 'x)', rule: 1, why: 'The outermost operation is a product of two factors.' },
      { f: '(' + a + 'x² − x)' + sup(n), rule: 3, why: 'A function raised to a power: chain rule first.' }];
    cases = L === 1 ? simple : composite;
    var c = pick(r, cases);
    var outer = ['a sum of powers', 'a product', 'a quotient', 'a function raised to a power or inside another function'][c.rule];
    var opts = RULES.map(function (nm, i) { return i === c.rule ? ok_(nm) : bad_(nm, 'The outermost structure is ' + outer + ', which calls for the ' + RULES[c.rule].toLowerCase() + ' first.'); });
    var steps = [mcStep(r, 'Which rule do you use ' + (L === 1 ? '' : 'FIRST ') + 'to differentiate  f(x) = ' + c.f + ' ?', opts, { hints: ['Look at the outermost operation: is it +, ×, ÷, or something inside a function/power?'], explain: c.why })];
    return item(L === 1 ? 'prodquot' : 'chain', L, 'gp_rule', 'Choose the rule (no need to differentiate).', steps, c.why, { f: c.f, rule: c.rule });
  };

  // --- implicit differentiation (Stewart 3.5) ---
  var PYTH = [[3, 4], [4, 3], [5, 12], [12, 5], [6, 8], [8, 6]];
  GEN.gp_implicit = function (L, r) {
    var x0, y0, eq, A, B, k, eqOk, wr, expl, steps = [], kindName;
    if (L === 1) {
      var pt = pick(r, PYTH); x0 = pt[0] * pick(r, [1, -1]); y0 = pt[1] * pick(r, [1, -1]); k = x0 * x0 + y0 * y0;
      eq = 'x² + y² = ' + k; A = 2 * x0; B = 2 * y0; kindName = 'circle';
      eqOk = '2x + 2y·y′ = 0'; wr = [['2x + 2y = 0', 'y depends on x, so d/dx (y²) = 2y·y′ (chain rule). Do not forget the y′.'], ['2x·y′ + 2y = 0', 'x² differentiates to 2x with no y′; only the y terms get a y′.'], ['x + y·y′ = 0', 'Power rule: d/dx x² = 2x and d/dx y² = 2y·y′ (the 2s stay).']];
    } else if (L === 2) {
      do { x0 = nz(r, -6, 6); y0 = nz(r, -6, 6); } while (Math.abs(x0) === Math.abs(y0));
      k = x0 * y0; eq = 'x·y = ' + sg(k); A = y0; B = x0; kindName = 'xy';
      eqOk = 'y + x·y′ = 0'; wr = [['y′ = 0', 'The left side is a product x·y; use the product rule: d/dx (xy) = y + x·y′.'], ['x·y′ = 0', 'The product rule gives two terms: x·y′ AND y·1.'], ['y + x = 0', 'The y term gets a y′: d/dx (xy) = 1·y + x·y′.']];
    } else {
      do { x0 = nz(r, -4, 4); y0 = nz(r, -4, 4); } while (x0 + 2 * y0 === 0);
      k = x0 * x0 + x0 * y0 + y0 * y0; eq = 'x² + xy + y² = ' + k; A = 2 * x0 + y0; B = x0 + 2 * y0; kindName = 'conic';
      eqOk = '2x + y + x·y′ + 2y·y′ = 0'; wr = [['2x + y′ + 2y·y′ = 0', 'Product rule on xy: d/dx (xy) = y + x·y′ (two terms).'], ['2x + x·y′ + 2y = 0', 'd/dx (y²) = 2y·y′, and the xy term also gives a y.'], ['2x + y + 2y·y′ = 0', 'The xy term gives both y and x·y′; you dropped x·y′.']];
    }
    var ans = F(-A, B), pTxt = '(' + sg(x0) + ', ' + sg(y0) + ')';
    var stem = 'Find dy/dx at the point ' + pTxt + ' on  ' + eq + '.';
    steps.push(mcStep(r, 'Differentiate both sides with respect to x. Which equation do you get?', [ok_(eqOk)].concat(wr.map(function (w) { return bad_(w[0], w[1]); })), { hints: ['Treat y as a function of x: d/dx(y²) = 2y·y′. For a product like xy, use the product rule.'], explain: 'Differentiating: ' + eqOk + '.' }));
    steps.push(numStep('Evaluate the terms WITHOUT y′ at ' + pTxt + '. Call the sum A.', A, {
      traps: [[B, 'Those are the terms that contain y′ (they make B). A is the rest.']], hints: [kindName === 'circle' ? 'The term without y′ is 2x.' : kindName === 'xy' ? 'The term without y′ is y.' : 'The terms without y′ are 2x + y.'],
      explain: 'A = ' + sg(A) + '.' }));
    steps.push(numStep('Now the coefficient of y′ at ' + pTxt + '. Call it B.', B, {
      traps: [[A, 'That is the part without y′. B multiplies y′.']], hints: [kindName === 'circle' ? 'The coefficient of y′ is 2y.' : kindName === 'xy' ? 'The coefficient of y′ is x.' : 'The coefficient of y′ is x + 2y.'], explain: 'B = ' + sg(B) + '.' }));
    steps.push(numStep('A + B·y′ = 0, so y′ = −A/B. What is dy/dx at ' + pTxt + '?', ans, {
      traps: [[F(A, B), 'Move A to the other side: B·y′ = −A, so y′ = −A/B.'], [F(-B, A), 'y′ = −A/B, with A on top (not B).']],
      hints: ['y′ = −(' + sg(A) + ')/(' + sg(B) + ').'], explain: 'dy/dx = −' + sg(A) + '/' + sg(B) + ' = ' + fracText(ans) + '.' }));
    return item('implicit', L, 'gp_implicit', stem, steps, 'Differentiate implicitly: ' + eqOk + '. At ' + pTxt + ', y′ = −A/B = ' + fracText(ans) + '.', { kind: kindName, x0: x0, y0: y0, k: k });
  };

  // --- derivatives of ln (Stewart 3.7) ---
  GEN.gp_log = function (L, r) {
    var u, x0, guard = 0;
    do {
      if (L === 1) { u = [nz(r, -4, 4), ri(r, -6, 6)]; x0 = ri(r, -3, 4); }
      else if (L === 2) { u = [nz(r, 1, 4), 0, ri(r, 1, 6)]; x0 = pick(r, [-3, -2, -1, 1, 2, 3]); }
      else { u = [nz(r, -3, 3), 0, ri(r, -3, 4), ri(r, -5, 9)]; x0 = ri(r, 1, 3); }
      guard++;
    } while (ev1(u, x0) <= 0 && guard < 300);
    var U = ev1(u, x0), dU = dv(u, x0), ans = F(dU, U), uTxt = polyTxt(u), steps = [];
    var stem = 'f(x) = ln(' + uTxt + ').  Find f′(' + sg(x0) + ').';
    steps.push(mcStep(r, 'If u is a function of x, what is d/dx ln(u)?', [ok_('u′ / u'), bad_('1 / u', 'Chain rule: you must also multiply by u′, the derivative of the inside.'), bad_('u′·u', 'The derivative of ln is a reciprocal, so u goes in the denominator.'), bad_('ln(u′)', 'Differentiating ln(u) does not take the log of u′.')],
      { hints: ['d/dx ln x = 1/x. With a function inside, the chain rule multiplies by u′.'], explain: 'd/dx ln(u) = u′/u.' }));
    steps.push(numStep('Here u = ' + uTxt + '. Evaluate u′(' + sg(x0) + ').', dU, { traps: [[U, 'That is u(' + sg(x0) + '). You need the derivative u′.']], hints: ['u′(x) = ' + polyTxt(dcs(u)) + '.'], explain: 'u′(x) = ' + polyTxt(dcs(u)) + '; u′(' + sg(x0) + ') = ' + sg(dU) + '.' }));
    steps.push(numStep('u(' + sg(x0) + ') = ' + sg(U) + '. What is f′(' + sg(x0) + ') = u′/u?', ans, {
      traps: [[F(U, dU), 'It is u′/u (derivative over the function), not the other way round.'], [dU, 'Divide by u(' + sg(x0) + ') = ' + sg(U) + '.']],
      hints: ['f′(' + sg(x0) + ') = ' + sg(dU) + ' / ' + sg(U) + '.'], explain: 'f′(' + sg(x0) + ') = ' + sg(dU) + '/' + sg(U) + ' = ' + fracText(ans) + '.' }));
    return item('logder', L, 'gp_log', stem, steps, 'f′(x) = u′/u = (' + polyTxt(dcs(u)) + ')/(' + uTxt + '); at x = ' + sg(x0) + ' that is ' + fracText(ans) + '.', { u: u, x0: x0 });
  };

  // --- limits read off a DRAWN graph (holes, jumps, asymptotes). The stem carries the graph data as a
  //     ⟦graph:{…}⟧ token that mathfmt.js draws; every answer has a verify spec that re-reads the SAME data
  //     (test/official-test.js). Exam 1 #2 / Quiz 2: a hole still has a limit; an open circle is not a value. ---
  function gq(v) { return '(' + v + ')'; }
  GEN.gl_graph = function (L, r) {
    var a = ri(r, -2, 2), kinds = L === 1 ? ['hole', 'jump', 'cont', 'holeDot'] : ['hole', 'holeDot', 'jump', 'jumpDot', 'asym', 'asym', 'cont'];
    var kind = pick(r, kinds), LV = ri(r, -3, 3), RV = LV, D = null, inf = 0, side = '';
    if (kind === 'jump' || kind === 'jumpDot') RV = LV + nz(r, -3, 3);
    if (kind === 'holeDot' || kind === 'jumpDot') { do { D = ri(r, -4, 4); } while (D === LV || D === RV); }
    var m1 = pick(r, [-0.75, -0.5, 0.5, 0.75]), m2 = pick(r, [-0.75, -0.5, 0.5, 0.75]), q1 = pick(r, [0, 0.125, -0.125]), q2 = pick(r, [0, 0.125, -0.125]);
    var left = gq(LV) + ' + ' + gq(m1) + '*(x - ' + gq(a) + ') + ' + gq(q1) + '*(x - ' + gq(a) + ')**2', right = gq(RV) + ' + ' + gq(m2) + '*(x - ' + gq(a) + ') + ' + gq(q2) + '*(x - ' + gq(a) + ')**2';
    var o = [], c = [], va = [];
    if (kind === 'asym') {                                      // one side runs off to ±∞; the other ends at a value
      inf = pick(r, [1, -1]); side = pick(r, ['-', '+']); var k = inf * pick(r, [1, 2]), base = ri(r, -2, 2);
      if (side === '-') { left = gq(base) + ' + ' + gq(k) + '/(' + gq(a) + ' - x) + ' + gq(m1 / 2) + '*(x - ' + gq(a) + ')'; LV = inf * Infinity; }
      else { right = gq(base) + ' + ' + gq(k) + '/(x - ' + gq(a) + ') + ' + gq(m2 / 2) + '*(x - ' + gq(a) + ')'; RV = inf * Infinity; }
      va.push(a); var fin = side === '-' ? RV : LV; if (r() < 0.5) o.push([a, fin]);       // the finite side: solid end or open circle
    } else if (kind === 'hole') o.push([a, LV]);
    else if (kind === 'holeDot') { o.push([a, LV]); c.push([a, D]); }
    else if (kind === 'jump') o.push(r() < 0.5 ? [a, RV] : [a, LV]);
    else if (kind === 'jumpDot') { o.push([a, LV], [a, RV]); c.push([a, D]); }
    var g = { x: [-6, 6], y: [-6, 6], lab: 2, name: 'f', p: [{ f: left, a: -6, b: a }, { f: right, a: a, b: 6 }], alt: 'Graph of f near x = ' + a };
    if (o.length) g.o = o; if (c.length) g.c = c; if (va.length) g.va = va;
    // the value f(a): a solid dot, else the end of a piece that is not an open circle
    var openL = o.some(function (q) { return q[1] === LV; }), openR = o.some(function (q) { return q[1] === RV; });
    var FA = D !== null ? D : (isFinite(LV) && !openL ? LV : (isFinite(RV) && !openR ? RV : null));
    var A = sg(a), two = isFinite(LV) && LV === RV ? LV : (LV === RV ? LV : 'dne');
    var infT = function (v) { return v > 0 ? '+∞' : '−∞'; }, steps = [];
    function sideStep(dirTxt, V, other, who) {
      var p = 'From the graph: lim (x→' + A + dirTxt + ') f(x) = ?  (follow the ' + who + ' piece toward x = ' + A + ')';
      var st;
      if (isFinite(V)) st = numStep(p, V, { traps: [[other, 'That is the other side. Follow only the ' + who + ' piece.']].concat(D !== null ? [[D, 'That is the solid dot f(' + A + '). A limit looks at the curve NEAR x = ' + A + ', not at the dot.']] : []),
        hints: ['Put your finger on the ' + who + ' piece and slide it toward x = ' + A + '. What height does it head to? An open circle still counts as the height it approaches.'], explain: 'The ' + who + ' piece heads to height ' + sg(V) + '.' });
      else st = mcStep(r, p, [ok_(infT(V)), bad_(infT(-V), 'Look at which way the curve shoots: up is +∞, down is −∞.'), bad_('it does not exist, so there is no answer', 'When the curve shoots off along an asymptote, write ±∞ (the limit is infinite).'), bad_(String(isFinite(other) ? sg(other) : '0'), 'That is not where this piece goes. Near the dashed asymptote it runs off the grid.')],
        { hints: ['Near the dashed line the ' + who + ' piece runs off the grid. Up or down?'], explain: 'The ' + who + ' piece runs off to ' + infT(V) + '.' });
      st.verify = { t: 'glim', g: g, x: a, dir: dirTxt === '⁻' ? '-' : '+' }; st.vans = isFinite(V) ? V : (V > 0 ? 'oo' : '-oo');
      st.work = '$\\lim_{x \\to ' + a + '^' + (dirTxt === '⁻' ? '-' : '+') + '} f(x) = ' + (isFinite(V) ? V : (V > 0 ? '\\infty' : '-\\infty')) + '$';
      return st;
    }
    steps.push(sideStep('⁻', LV, RV, 'LEFT'));
    steps.push(sideStep('⁺', RV, LV, 'RIGHT'));
    var opts;
    if (two === 'dne') opts = [ok_('does not exist (the two sides disagree)'), bad_(isFinite(LV) ? sg(LV) : infT(LV), 'That is only the left side; the right side goes somewhere else.'), bad_(isFinite(RV) ? sg(RV) : infT(RV), 'That is only the right side; the left side goes somewhere else.')]
      .concat(FA !== null && FA !== LV && FA !== RV ? [bad_(sg(FA), 'f(' + A + ') is the dot. The limit ignores the value AT x = ' + A + '.')] : []);
    else opts = [ok_(sg(LV)), bad_('does not exist', o.length ? 'A hole (open circle) does NOT stop a limit: both sides head to the same height ' + sg(LV) + ', so the limit exists.' : 'Both sides head to ' + sg(LV) + ', so the limit exists.')]
      .concat(D !== null ? [bad_(sg(D), 'That is f(' + A + '), the dot. The limit is where the curve heads, not the dot.')] : [bad_(sg(LV + 1), 'Read the height where both sides meet.')]);
    var s3 = mcStep(r, 'So lim (x→' + A + ') f(x) = ?', opts, { hints: ['The two-sided limit exists only when the left and right limits are the same number.'], explain: two === 'dne' ? 'Left and right differ, so the limit does not exist.' : 'Both sides head to ' + sg(LV) + ', so the limit is ' + sg(LV) + '.' });
    s3.verify = { t: 'glim', g: g, x: a }; s3.vans = two; s3.work = two === 'dne' ? 'Left $\\ne$ right, so $\\lim_{x \\to ' + a + '} f(x)$ does not exist' : '$\\lim_{x \\to ' + a + '} f(x) = ' + LV + '$';
    steps.push(s3);
    var vo = [], seen = {};
    function addV(o2) { if (!seen[o2.t]) { seen[o2.t] = 1; vo.push(o2); } }
    if (FA === null) addV(ok_('not defined (nothing is drawn AT x = ' + A + ')')); else addV(ok_(sg(FA)));
    [LV, RV].forEach(function (v) { if (isFinite(v) && v !== FA) addV(bad_(sg(v), o.some(function (q) { return q[1] === v; }) ? 'That height is an OPEN circle: the curve does not take that value. Look for a solid dot.' : 'Look for the solid dot exactly above x = ' + A + '.')); });
    if (FA !== null) addV(bad_('not defined', 'There IS a solid point above x = ' + A + '; its height is f(' + A + ').'));
    [2, -2, 3, -3].forEach(function (k) { if (vo.length < 3) addV(bad_(sg((FA === null ? 0 : FA) + k), 'Read the solid dot above x = ' + A + '.')); });
    var s4 = mcStep(r, 'And the value f(' + A + ') = ?', vo, { hints: ['Only a SOLID dot (or a solid end of a piece) gives a value. An open circle is a hole.'], explain: FA === null ? 'Nothing solid sits above x = ' + A + ': f(' + A + ') is not defined.' : 'The solid point above x = ' + A + ' is at height ' + sg(FA) + '.' });
    s4.verify = { t: 'gval', g: g, x: a }; s4.vans = FA === null ? 'undef' : FA; s4.work = FA === null ? '$f(' + a + ')$ is not defined' : '$f(' + a + ') = ' + FA + '$';
    steps.push(s4);
    var stem = 'Use the graph of f to find the limits at x = ' + A + '. (Solid dot = a value of f; open circle = a hole; dashed line = asymptote.)\n⟦graph:' + JSON.stringify(g) + '⟧';
    return item('lim', L, 'gl_graph', stem, steps, (two === 'dne' ? 'The one-sided limits differ, so the limit does not exist.' : 'Both sides head to ' + sg(LV) + '.') + ' f(' + A + ') ' + (FA === null ? 'is not defined.' : '= ' + sg(FA) + '.'),
      { a: a, kind: kind, LV: LV, RV: RV, D: D, graph: g });
  };

  // ---------- which guided generators serve which topic ----------
  var BY_TOPIC = {
    lim: ['gl_factor', 'gl_conj', 'gl_piece', 'gl_graph'],
    liminf: ['gl_inf'],
    power: ['gp_poly'],
    prodquot: ['gp_prod', 'gp_quot', 'gp_prod', 'gp_quot', 'gp_rule'],
    trig: ['gp_chain_sym'],
    chain: ['gp_chain', 'gp_chain', 'gp_chain_sym', 'gp_rule'],
    implicit: ['gp_implicit'],
    logder: ['gp_log']
  };
  var GUIDED_TOPICS = Object.keys(BY_TOPIC);
  var id = 0;
  // ---------- the authored bank: graded exam/quiz problems (official.js) and past-due WebAssign (webassign.js) ----------
  // Fixed, verified step problems. ST.make(topic, level, r, 'bank:<id>') returns one by id (same interface the feed uses);
  // ST.bankFor(topic) lists a topic's items; pickOfficial rotates them (least recently served first, never the same twice in a row).
  var BANK = [], BANK_BY_ID = {};
  function addBank(items) { (items || []).forEach(function (it) { if (it && it.id && !BANK_BY_ID[it.id]) { BANK_BY_ID[it.id] = it; BANK.push(it); } }); return BANK.length; }
  function bankFor(topicId) { return BANK.filter(function (it) { return it.topic === topicId; }); }
  function pickOfficial(list, state, r) {
    r = r || Math.random; if (!list || !list.length) return null;
    var rot = state ? (state.offRot = state.offRot && typeof state.offRot === 'object' ? state.offRot : { n: 0, last: {} }) : { n: 0, last: {} };
    if (!rot.last || typeof rot.last !== 'object') rot.last = {};
    var stamp = function (it) { var v = rot.last[it.id]; return typeof v === 'number' ? v : -1; };
    var sorted = list.slice().sort(function (p, q) { return stamp(p) - stamp(q); });
    var k = Math.max(1, Math.ceil(sorted.length / 3)), oldest = sorted.slice(0, k);   // pick among the least recently served third
    var it = oldest[Math.floor(r() * oldest.length)];
    rot.n = (rot.n || 0) + 1; rot.last[it.id] = rot.n;
    return it;
  }
  function make(topicId, level, r, genName) {
    r = r || Math.random; level = Math.max(1, Math.min(3, level | 0 || 1));
    if (genName && String(genName).indexOf('bank:') === 0) return BANK_BY_ID[String(genName).slice(5)] || null;
    var names = BY_TOPIC[topicId]; if (!names) return null;
    var g = genName || pick(r, names);
    if (g === 'gp_rule' && level === 3) level = 2;
    var it = GEN[g](level, r); it.id = it.topic + '-s' + level + '-' + (++id);
    return it;
  }

  // ---------- step checking ----------
  var KINDS = {};                                        // extra step kinds (table, plot) registered by content.js
  function checkStep(step, input) {
    if (KINDS[step.kind]) return KINDS[step.kind].check(step, input);
    if (step.kind === 'mc') return Number(input) === step.correct;
    return E.checkAnswer({ type: 'num', answer: step.answer, pi: false }, input);
  }
  // targeted note for a wrong answer ('' when we have nothing specific)
  function stepNote(step, input) {
    if (KINDS[step.kind]) return KINDS[step.kind].note(step, input);
    if (step.kind === 'mc') return step.notes[Number(input)] || '';
    var v = E.parseAnswer(input); if (isNaN(v)) return 'I could not read that. Use whole numbers, fractions like 3/4, or decimals.';
    for (var i = 0; i < step.traps.length; i++) if (Math.abs(step.traps[i].val - v) < 1e-9 || (step.ansFrac.d !== 1 && Math.abs(step.traps[i].val - v) <= 0.005 && !/[\/]/.test(String(input)) && step.traps[i].val !== Math.round(step.traps[i].val) )) return step.traps[i].note;
    return '';
  }
  function assistChoices(step, r) { return E.makeChoices({ ansFrac: step.ansFrac, pi: false, answer: step.answer }, r || Math.random); }

  // ---------- official guided problems (typed in from the student's quiz photos / common exams as JSON) ----------
  // { id, topic, level, type:'steps', prompt:'stem', source:'Quiz 2 #3, Fall 2026', explain?,
  //   steps:[ {kind:'num', prompt, ans:[n,d] | answer:'3/4', hints?, explain?, traps?:[{val:3,note:'...'}]} |
  //           {kind:'mc',  prompt, choices[], correct, notes?:[...per choice], hints?, explain?} ] }
  //   Also allowed (same shapes as content.js / textbook.js): {kind:'dec', prompt, answer, tol, exact?}, {kind:'table', prompt, headers, rows},
  //   {kind:'plot', prompt, mode:'points'|'regions', grid, …}; any step may carry `verify` (a test/verify-lib.js spec), `vans`, `checks`, `pace`, `work`.
  //   A problem authored in JS (official.js / webassign.js) arrives already built as {type:'steps', prebuilt: item}.
  function validateBuilt(it) {
    if (!it || typeof it !== 'object' || it.type !== 'steps' || !Array.isArray(it.steps) || it.steps.length < 2) return 'prebuilt item needs type "steps" and 2+ steps';
    if (typeof it.id !== 'string' || !it.id || !E.topicById(it.topic)) return 'prebuilt item needs an id and a known topic';
    for (var i = 0; i < it.steps.length; i++) { var s = it.steps[i];
      if (!s || typeof s.prompt !== 'string' || ['num', 'mc', 'dec', 'table', 'plot'].indexOf(s.kind) < 0) return 'step ' + (i + 1) + ': bad kind';
      if (s.kind === 'num' && !(s.ansFrac && isFinite(s.answer))) return 'step ' + (i + 1) + ': num needs ansFrac';
      if (s.kind === 'mc' && !(Array.isArray(s.choices) && s.correct >= 0 && s.correct < s.choices.length)) return 'step ' + (i + 1) + ': mc needs choices/correct'; }
    return null;
  }
  function validateOfficial(p) {
    if (p && p.prebuilt) return validateBuilt(p.prebuilt);
    if (!p || typeof p !== 'object') return 'not an object';
    if (typeof p.id !== 'string' || !p.id) return 'missing id';
    if (!E.topicById(p.topic)) return 'unknown topic "' + p.topic + '"';
    if (typeof p.prompt !== 'string' || !p.prompt) return 'missing prompt (the problem stem)';
    if (!Array.isArray(p.steps) || p.steps.length < 2) return 'steps needs 2 or more steps (use type "num"/"mc" for a one-step problem)';
    for (var i = 0; i < p.steps.length; i++) {
      var s = p.steps[i], w = 'step ' + (i + 1) + ': ';
      if (!s || typeof s.prompt !== 'string' || !s.prompt) return w + 'missing prompt';
      if (s.kind === 'mc') {
        if (!Array.isArray(s.choices) || s.choices.length < 2) return w + 'mc needs choices[] (2+)';
        if (!Number.isInteger(s.correct) || s.correct < 0 || s.correct >= s.choices.length) return w + 'mc needs correct = index into choices';
        if (s.notes && (!Array.isArray(s.notes) || s.notes.length !== s.choices.length)) return w + 'notes must have one entry per choice (use "" for the right one)';
      } else if (s.kind === 'num') {
        var fr = Array.isArray(s.ans) ? (s.ans.length === 2 && s.ans[1] !== 0 && Number.isInteger(s.ans[0]) && Number.isInteger(s.ans[1]) ? F(s.ans[0], s.ans[1]) : null) : parseFrac(s.answer);
        if (!fr) return w + 'num needs ans:[n,d] or answer:"3/4" (whole number or fraction; use mc for anything else)';
      } else if (s.kind === 'dec') {
        if (typeof s.answer !== 'number' || !isFinite(s.answer) || !(s.tol > 0)) return w + 'dec needs a numeric answer and tol > 0';
      } else if (s.kind === 'table') {
        if (!Array.isArray(s.headers) || !Array.isArray(s.rows) || !s.rows.some(function (row) { return row.some(function (c) { return c && typeof c === 'object' && c.in; }); })) return w + 'table needs headers, rows and at least one input cell ({in:"num"|"sign"|"pick", …})';
      } else if (s.kind === 'plot') {
        if (!s.grid || (s.mode === 'points' ? !Array.isArray(s.targets) : !(s.mode === 'regions' && Array.isArray(s.cuts) && Array.isArray(s.ans)))) return w + 'plot needs grid and targets (points) or cuts/ans (regions)';
      } else return w + 'kind must be "num", "mc", "dec", "table" or "plot"';
      if (s.pace && s.pace !== 'recall' && s.pace !== 'compute') return w + 'pace must be "recall" or "compute"';
    }
    return null;
  }
  function parseFrac(a) {
    var m = /^\s*(-?\d+)\s*\/\s*(\d+)\s*$/.exec(String(a)); if (m && +m[2] !== 0) return F(+m[1], +m[2]);
    return /^\s*-?\d+\s*$/.test(String(a)) ? F(parseInt(a, 10)) : null;
  }
  function fromOfficial(p) {
    var err = validateOfficial(p); if (err) throw new Error('item ' + (p && (p.id || (p.prebuilt && p.prebuilt.id))) + ': ' + err);
    if (p.prebuilt) return p.prebuilt;
    var steps = p.steps.map(function (s) {
      var o = { hints: s.hints || [], explain: s.explain || '' }, st;
      if (s.kind === 'mc') {
        st = { kind: 'mc', prompt: s.prompt, choices: s.choices.slice(), correct: s.correct, notes: s.choices.map(function (c, i) { return i === s.correct ? '' : ((s.notes && s.notes[i]) || ''); }),
          answerText: s.choices[s.correct], hints: o.hints, explain: o.explain };
      } else if (s.kind === 'num') {
        var fr = Array.isArray(s.ans) ? F(s.ans[0], s.ans[1]) : parseFrac(s.answer);
        st = numStep(s.prompt, fr, { hints: o.hints, explain: o.explain, traps: (s.traps || []).map(function (t) { return [t.val, t.note || '']; }) });
      } else {                                           // dec / table / plot: already in the runtime shape (content.js KINDS check them)
        st = JSON.parse(JSON.stringify(s)); st.hints = o.hints; st.explain = o.explain;
        if (st.kind === 'dec') { st.answerText = st.answerText || String(st.answer); st.traps = st.traps || []; }
        if (st.kind === 'table') st.rows.forEach(function (row) { row.forEach(function (c) { if (c && c.in === 'num' && c.ans && !c.range) c.ans = Array.isArray(c.ans) ? F(c.ans[0], c.ans[1]) : (typeof c.ans === 'object' ? F(c.ans.n, c.ans.d) : parseFrac(c.ans)); }); });
        st.answerText = st.answerText || 'done';
      }
      ['verify', 'vans', 'checks', 'pace', 'work'].forEach(function (k) { if (s[k] !== undefined && st[k] === undefined) st[k] = s[k]; });
      return st;
    });
    var it = item(p.topic, Math.max(1, Math.min(3, p.level || 1)), 'official', p.prompt, steps, p.explain || '', {});
    it.id = 'official-' + String(p.id).replace(/[^A-Za-z0-9_.-]/g, '_'); it.source = p.source; it.official = true; it.label = 'Official: ' + (p.source || 'user-supplied');
    return it;
  }

  return { BANK: BANK, addBank: addBank, bankFor: bankFor, pickOfficial: pickOfficial,
    KINDS: KINDS, GEN: GEN, validateOfficial: validateOfficial, fromOfficial: fromOfficial, BY_TOPIC: BY_TOPIC, GUIDED_TOPICS: GUIDED_TOPICS, HINT_COST: HINT_COST, make: make, checkStep: checkStep, stepNote: stepNote, assistChoices: assistChoices,
    isGuided: function (topicId) { return !!BY_TOPIC[topicId]; } };
});
