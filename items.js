/* Hand-written PRACTICE items (UNOFFICIAL). Written for this prototype; not copied from any course material.
   Topics follow the Canvas assignment list for MATH 138-009 (see README "Sources").
   Shapes:
     num: {topic, level, type:'num', prompt, ans:[n,d], pi?, hints:[], explain}
     mc : {topic, level, type:'mc',  prompt, choices:[], correct:index, hints:[], explain} */
(function (root) {
  'use strict';
  var TRI = '<svg viewBox="0 0 220 130" role="img" aria-label="Triangle under the line y = x from 0 to 2" class="vis">' +
    '<line x1="20" y1="110" x2="210" y2="110" stroke="currentColor" stroke-width="1.5"/>' +
    '<line x1="20" y1="110" x2="20" y2="10" stroke="currentColor" stroke-width="1.5"/>' +
    '<polygon points="20,110 180,110 180,30" fill="currentColor" opacity=".25"/>' +
    '<line x1="20" y1="110" x2="190" y2="20" stroke="currentColor" stroke-width="2.5"/>' +
    '<text x="176" y="126" font-size="12" fill="currentColor">2</text><text x="190" y="18" font-size="12" fill="currentColor">y = x</text>' +
    '<text x="2" y="34" font-size="12" fill="currentColor">2</text></svg>';

  var ITEMS = [
    // ---- scripted first-session items (calculus). Short, guided, genuinely solvable. ----
    { id: 'intro-calc-1', scripted: true, topic: 'lim', level: 1, type: 'num', ans: [5, 1],
      prompt: 'Warm-up: evaluate  lim (x→2)  (x² + 1).', autoHint: true,
      hints: ['Nice and easy: for a polynomial you can just substitute x = 2. What is 2² + 1?'],
      explain: 'Substitute x = 2: 2² + 1 = 4 + 1 = 5.' },
    { id: 'intro-calc-2', scripted: true, topic: 'power', level: 1, type: 'mc', correct: 2, choices: ['3', '5', '6', '9'],
      prompt: 'The slope of the tangent line to f(x) = x² at x = 3 is f′(3). Power rule: (x²)′ = 2x. What is f′(3)?', autoHint: true,
      hints: ['Plug x = 3 into 2x.'], explain: 'f′(x) = 2x, so f′(3) = 6.' },
    { id: 'intro-calc-3', scripted: true, topic: 'power', level: 1, type: 'num', ans: [12, 1],
      prompt: 'Power rule again: if f(x) = x³, find f′(2).', autoHint: true,
      hints: ['Bring the exponent down and lower it by one: (x³)′ = 3x². Now plug in x = 2.'], explain: 'f′(x) = 3x², f′(2) = 3·4 = 12.' },
    { id: 'intro-calc-4', scripted: true, topic: 'defint', level: 1, type: 'num', ans: [2, 1], visual: TRI,
      prompt: 'Area problem: what is the area under y = x from x = 0 to x = 2? (The shaded shape is a triangle.)', autoHint: true,
      hints: ['Triangle area = ½ · base · height. Base = 2, height = 2.'], explain: '½·2·2 = 2. (This is also ∫ from 0 to 2 of x dx = 2.)' },
    // ---- scripted first-session items (bonus discrete pack) ----
    { id: 'intro-disc-1', scripted: true, topic: 'sets', level: 1, type: 'num', ans: [4, 1],
      prompt: 'Warm-up: how many elements are in {1, 2, 3} ∪ {3, 4}?', autoHint: true,
      hints: ['Union: list everything that appears in either set, writing shared elements only once.'], explain: '{1, 2, 3, 4} has 4 elements.' },
    { id: 'intro-disc-2', scripted: true, topic: 'logic', level: 1, type: 'mc', correct: 1,
      choices: ['p is false and q is true', 'p is true and q is false', 'p and q are both true', 'p and q are both false'],
      prompt: 'The statement p → q ("if p then q") is FALSE in exactly one situation. Which one?', autoHint: true,
      hints: ['A promise is only broken when the "if" happens but the "then" doesn\'t.'], explain: 'p → q is false only when p is true and q is false.' },
    { id: 'intro-disc-3', scripted: true, topic: 'sets', level: 1, type: 'num', ans: [8, 1],
      prompt: 'How many subsets does {a, b, c} have (including the empty set and the set itself)?', autoHint: true,
      hints: ['Each element is either in or out of a subset: 2 choices × 2 × 2.'], explain: '2³ = 8.' },
    { id: 'intro-disc-4', scripted: true, topic: 'prob', level: 1, type: 'num', ans: [1, 2],
      prompt: 'A fair coin is flipped once. What is the probability of heads? (fraction or decimal)', autoHint: true,
      hints: ['One favorable outcome out of two equally likely outcomes.'], explain: '1/2 = 0.5.' },

    // ---- hand-written calculus items ----
    { id: 'h-lim-1', topic: 'lim', level: 1, type: 'num', ans: [0, 1], prompt: 'Evaluate  lim (x→∞)  1/x.',
      hints: ['As x gets huge, 1/x gets tiny.'], explain: 'The limit is 0.' },
    { id: 'h-lim-2', topic: 'lim', level: 2, type: 'mc', correct: 0, prompt: 'If the limit of f(x) as x→a is 0/0 after direct substitution, what should you do first?',
      choices: ['Try algebra (factor/cancel or conjugate) or L\'Hôpital', 'Conclude the limit does not exist', 'Conclude the limit equals 0', 'Conclude the limit equals 1'],
      hints: ['0/0 is an indeterminate form — it tells you nothing yet.'], explain: '0/0 is indeterminate: simplify or use L\'Hôpital before deciding.' },
    { id: 'h-power-1', topic: 'power', level: 1, type: 'num', ans: [0, 1], prompt: 'If f(x) = 7, what is f′(x)?',
      hints: ['The slope of a horizontal line.'], explain: 'The derivative of a constant is 0.' },
    { id: 'h-pq-1', topic: 'prodquot', level: 1, type: 'mc', correct: 1, prompt: 'Which is the product rule?',
      choices: ['(fg)′ = f′g′', '(fg)′ = f′g + fg′', '(fg)′ = f′g − fg′', '(fg)′ = fg′'],
      hints: ['Each factor takes a turn being differentiated.'], explain: '(fg)′ = f′g + fg′.' },
    { id: 'h-pq-2', topic: 'prodquot', level: 2, type: 'mc', correct: 3, prompt: 'Which is the quotient rule for (f/g)′ ?',
      choices: ['(f′g + fg′)/g²', 'f′/g′', '(fg′ − f′g)/g²', '(f′g − fg′)/g²'],
      hints: ['"Low d-high minus high d-low, over low squared."'], explain: '(f/g)′ = (f′g − fg′)/g².' },
    { id: 'h-chain-1', topic: 'chain', level: 1, type: 'mc', correct: 0, prompt: 'Chain rule: d/dx [ f(g(x)) ] = ?',
      choices: ['f′(g(x))·g′(x)', 'f′(x)·g′(x)', 'f′(g′(x))', 'f(g′(x))'],
      hints: ['Outside derivative (inside unchanged) times inside derivative.'], explain: 'd/dx f(g(x)) = f′(g(x))·g′(x).' },
    { id: 'h-trig-1', topic: 'trig', level: 1, type: 'mc', correct: 2, prompt: 'What is d/dx [ ln x ] ?',
      choices: ['x', 'ln x', '1/x', 'e^x'], hints: ['A famous one to memorize.'], explain: '(ln x)′ = 1/x.' },
    { id: 'h-trig-2', topic: 'trig', level: 1, type: 'mc', correct: 3, prompt: 'What is d/dx [ eˣ ] ?',
      choices: ['x·eˣ⁻¹', 'ln x', '1/eˣ', 'eˣ'], hints: ['This function is its own derivative.'], explain: '(eˣ)′ = eˣ.' },
    { id: 'h-imp-1', topic: 'implicit', level: 1, type: 'mc', correct: 1, prompt: 'When you differentiate y² with respect to x (y depends on x), you get…',
      choices: ['2y', '2y·(dy/dx)', 'y·(dy/dx)', '2'], hints: ['y is a function of x, so the chain rule applies.'], explain: 'd/dx y² = 2y·dy/dx.' },
    { id: 'h-rr-1', topic: 'relrates', level: 1, type: 'mc', correct: 0, prompt: 'In a related-rates problem, what should you do before differentiating with respect to t?',
      choices: ['Write an equation linking the variables, and only plug in the specific numbers AFTER differentiating', 'Plug in all the given numbers first, then differentiate', 'Differentiate each given number separately', 'Always convert to degrees'],
      hints: ['Constants lose their rate information if you substitute numbers for changing quantities too early.'], explain: 'Relate the variables, differentiate in t, then substitute the instant\'s values.' },
    { id: 'h-mm-1', topic: 'maxmin', level: 1, type: 'mc', correct: 2, prompt: 'x = c is a critical number of f when…',
      choices: ['f(c) = 0', 'f″(c) = 0', 'f′(c) = 0 or f′(c) does not exist', 'f is increasing at c'],
      hints: ['It\'s a condition on the first derivative.'], explain: 'Critical numbers: f′(c) = 0 or f′(c) undefined (with c in the domain of f).' },
    { id: 'h-shapes-1', topic: 'shapes', level: 1, type: 'mc', correct: 1, prompt: 'If f′(x) > 0 on an interval, then f is…',
      choices: ['decreasing there', 'increasing there', 'concave up there', 'constant there'],
      hints: ['f′ is the slope.'], explain: 'Positive slope means increasing.' },
    { id: 'h-shapes-2', topic: 'shapes', level: 2, type: 'mc', correct: 0, prompt: 'If f′(c) = 0 and f″(c) < 0, then at x = c, f has a…',
      choices: ['local maximum', 'local minimum', 'inflection point only', 'vertical tangent'],
      hints: ['Negative f″ means concave down.'], explain: 'Second derivative test: f″(c) < 0 ⇒ local max.' },
    { id: 'h-lhop-1', topic: 'lhop', level: 1, type: 'mc', correct: 2, prompt: 'Which limit is an indeterminate form where L\'Hôpital\'s rule can be tried?',
      choices: ['lim (x→0) (x + 1)/(x + 2)', 'lim (x→1) (x + 1)/(x − 1)', 'lim (x→0) sin(x)/x', 'lim (x→2) x²'],
      hints: ['You need 0/0 or ∞/∞.'], explain: 'sin(x)/x → 0/0 as x→0.' },
    { id: 'h-optim-1', topic: 'optim', level: 1, type: 'mc', correct: 0, prompt: 'To maximize a quantity Q(x) on an interval, a standard first step is to…',
      choices: ['Find where Q′(x) = 0 and compare with endpoint values', 'Set Q(x) = 0', 'Set Q″(x) = 0 only', 'Choose the largest x'],
      hints: ['Closed interval method.'], explain: 'Find critical numbers and compare Q at those and at the endpoints.' },
    { id: 'h-anti-1', topic: 'antider', level: 1, type: 'mc', correct: 1, prompt: 'Which is the general antiderivative of 3x² ?',
      choices: ['6x + C', 'x³ + C', '3x³ + C', 'x² + C'], hints: ['Differentiate each choice to check.'], explain: '(x³ + C)′ = 3x².' },
    { id: 'h-riem-1', topic: 'riemann', level: 1, type: 'mc', correct: 3, prompt: 'As the number of rectangles n → ∞, a Riemann sum approaches…',
      choices: ['the derivative', 'zero', 'the average slope', 'the definite integral'], hints: ['That is the definition of the integral.'], explain: 'The limit of Riemann sums is the definite integral.' },
    { id: 'h-defint-1', topic: 'defint', level: 1, type: 'mc', correct: 2, prompt: 'Fundamental Theorem of Calculus (part 2): ∫ from a to b of f′(x) dx = ?',
      choices: ['f′(b) − f′(a)', 'f(a) − f(b)', 'f(b) − f(a)', 'f(b)·f(a)'], hints: ['Net change of f.'], explain: 'The integral of a rate is the net change: f(b) − f(a).' },
    { id: 'h-defint-2', topic: 'defint', level: 1, type: 'num', ans: [0, 1], prompt: 'Evaluate ∫ from −1 to 1 of x³ dx. (Think about symmetry.)',
      hints: ['x³ is odd: the area left of 0 cancels the area right of 0.'], explain: 'An odd function over a symmetric interval integrates to 0.' },

    // ---- hand-written discrete items (bonus pack) ----
    { id: 'h-logic-1', topic: 'logic', level: 1, type: 'mc', correct: 0, prompt: 'The contrapositive of "p → q" is…',
      choices: ['¬q → ¬p', 'q → p', '¬p → ¬q', 'p ∧ ¬q'], hints: ['Flip and negate both.'], explain: 'p → q ≡ ¬q → ¬p.' },
    { id: 'h-count-1', topic: 'counting', level: 1, type: 'num', ans: [120, 1], prompt: 'In how many orders can 5 different books be arranged on a shelf?',
      hints: ['5 choices for the first spot, 4 for the next…'], explain: '5! = 120.' },
    { id: 'h-prob-1', topic: 'prob', level: 1, type: 'num', ans: [1, 4], prompt: 'Two fair coins are flipped. What is the probability both are heads? (fraction or decimal)',
      hints: ['Multiply the independent probabilities.'], explain: '(1/2)(1/2) = 1/4.' }
  ];

  if (typeof module === 'object' && module.exports) module.exports = ITEMS;
  else root.M138_ITEMS = ITEMS;
})(typeof self !== 'undefined' ? self : this);
