/* MATH 138 Feed — clip script rules + math validation. UMD: browser global M138Clip (normalize only), or require() in node.
   A Clip is a pre-generated JSON script: { id, world, worldName, part, cast[], topic, gen, level, variant, teaser,
     beats{hook, questionAt, question, stakes, motion, payoffs[{step, text, anim, motion, ms}], miss, finale, cliffhanger},
     problem{prompt, given[] (worked steps shown on the board in a short variant), steps[], figure?}, verified }.
   validateClip() is the gate: tools/gen-clips.js refuses to write a bundle if any clip fails, tools/validate-clips.js re-checks committed clips,
   and the feed only plays clips that carry a `verified` stamp. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.M138Clip = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LIMITS = { questionAtMax: 3000, payoffMsMax: 1000, minCast: 2, maxCast: 4, maxSteps: 8, shortSteps: 3, stemMax: 360, promptMax: 260, hookMax: 110, teaserMax: 90 };
  // licensed characters / franchises / catchphrases that must never appear in a clip (case-insensitive, whole words)
  var BANNED_IP = ['batman', 'gotham', 'superman', 'spider-?man', 'marvel comics', 'avengers', 'iron man', 'hulk', 'wolverine', 'deadpool', 'groot',
    'mario', 'luigi', 'bowser', 'koopa', 'princess peach', 'nintendo', 'zelda', 'pokemon', 'pok[eé]mon', 'pikachu', 'kirby', 'sonic the hedgehog', 'knuckles the echidna',
    'minecraft', 'fortnite', 'roblox', 'disney', 'pixar', 'mickey', 'star wars', 'jedi', 'darth', 'mandalorian', 'harry potter', 'hogwarts', 'naruto', 'goku', 'dragon ball',
    'kaito kid', 'phoenix wright', 'ace attorney', 'max payne', 'master chief', 'blade runner', 'spongebob', 'finding nemo', 'shrek', 'barbie', 'transformers',
    'love island', 'fruit love island', 'fruit paternity court', 'plumero', 'watermelina', 'strawberina', 'bananito', 'cherrita'];
  var BANNED_RE = new RegExp('\\b(' + BANNED_IP.join('|') + ')\\b', 'i');
  // titles that are ordinary words in lower case ("one piece of the graph"): matched only as written titles
  var BANNED_CASED = ['One Piece', 'ONE PIECE', 'Tron', 'TRON'], BANNED_CASED_RE = new RegExp('\\b(' + BANNED_CASED.join('|') + ')\\b');
  // the spec's motion grammar (specs/ANIMATION-AND-CHARACTERS.md "Feed"): the payoff motion follows the PROBLEM'S TOPIC
  var SPEC_MOTION = { chain: ['gears'], relrates: ['ladder', 'tank'], maxmin: ['signs'], shapes: ['signs'], optim: ['climb'], lhop: ['freeze'], lim: ['approach'], liminf: ['approach'], riemann: ['rects'], defint: ['rects'] };
  var MOTION_MS = { gears: 850, twin: 800, ladder: 900, tank: 900, signs: 850, climb: 900, freeze: 900, approach: 850, rects: 900, slopes: 800, beam: 800, drop: 850 };
  function motionFor(topic, gen) {
    if (topic === 'relrates') return gen === 'rr_ladder' ? 'ladder' : 'tank';
    if (topic === 'antider') return gen === 'ad_net' ? 'rects' : 'slopes';
    return { chain: 'gears', logder: 'gears', trig: 'gears', power: 'slopes', prodquot: 'twin', implicit: 'beam', maxmin: 'signs', shapes: 'signs', optim: 'climb', lhop: 'freeze',
      lim: 'approach', liminf: 'approach', riemann: 'rects', defint: 'rects', posvel: 'drop' }[topic] || 'approach';
  }
  // "the math is the plot beat": every payoff names a math move (a symbol or a math word), not just "nice!"
  var MATH_RE = /[′″=×÷√∫∞Δⁿ²³⁻]|0\/0|\b(d\w*\/d[tx]|increasing|decreasing|derivatives?|limits?|rules?|slope|rates?|signs?|critical|max|min|maximum|minimum|area|integrals?|antiderivative|factor(ed)?|conjugate|tangent|velocity|concav\w*|inflection|formula|constraint|powers?|coefficients?|inner|outer|differentiat\w*|one-sided|sum|value|form|chart|equation|radical|endpoints?|turnaround|interval|knowns|volume|distance|position|exponent|quotient|product|chain|indeterminate|intercept|point|width|heights|estimate|property|change|top′|bottom′)\b/i;
  var LESSON_RE = /\b(today we|we will learn|let'?s learn|lesson|chapter \d|section \d|math 138|in this clip|welcome to)\b/i;
  var RECAP_RE = /\b(great job|well done|you learned|recap|in summary|that'?s all|the end|good work)\b/i;

  // JSON cannot hold ±Infinity (sign-chart test-point ranges use them); clips store 'inf' / '-inf'.
  function packInf(v) { return v === Infinity ? 'inf' : v === -Infinity ? '-inf' : v; }
  function unpackInf(v) { return v === 'inf' ? Infinity : v === '-inf' ? -Infinity : v; }
  function eachCell(step, fn) { (step.rows || []).forEach(function (row) { row.forEach(function (c) { if (c && typeof c === 'object' && c.in) fn(c); }); }); }
  function allSteps(clip) { return (clip.problem.given || []).concat(clip.problem.steps); }
  function packClip(clip) {      // in place, before JSON.stringify
    allSteps(clip).forEach(function (s) { if (s.kind === 'table') eachCell(s, function (c) { if (c.range) c.range = c.range.map(packInf); }); });
    return clip;
  }
  function normalizeClip(clip) { // in place, after JSON.parse / when loading the bundle
    allSteps(clip).forEach(function (s) { if (s.kind === 'table') eachCell(s, function (c) { if (c.range) c.range = c.range.map(unpackInf); }); });
    clip.short = clip.problem.steps.length <= LIMITS.shortSteps;
    return clip;
  }
  function allText(clip) {
    var out = [];
    (function walk(v) { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { if (k !== 'curve' && k !== 'pts') walk(v[k]); }); })(clip);
    return out.join('\n');
  }
  function fracText(f) { return (f.d === 1 ? String(f.n) : f.n + '/' + f.d); }
  function numTokens(text) { return (String(text).replace(/−/g, '-').match(/-?\d+(\.\d+)?/g) || []).map(Number); }
  function names(clip) { return (clip.cast || []).map(function (c) { return c.name; }); }
  function mentions(text, list) { return list.some(function (n) { return n && String(text).indexOf(n) >= 0; }); }

  // ---------- script rules (research-ai-fruit-videos.md §9; HANDOFF Product 2) ----------
  // worlds: optional [{id, name, threat, cast[]}] (worlds.js WORLDS) — enables the recurring-cast check. worldIds: legacy id list.
  function scriptErrors(clip, worldIds, worlds) {
    var e = [], b = clip.beats || {}, n = clip.problem && clip.problem.steps ? clip.problem.steps.length : 0, cast = names(clip);
    if (!worlds && Array.isArray(worldIds) && worldIds.length && typeof worldIds[0] === 'object') { worlds = worldIds; worldIds = null; }
    var w = null; if (worlds) { worlds.forEach(function (x) { if (x.id === clip.world) w = x; }); worldIds = worlds.map(function (x) { return x.id; }); }
    var who = cast.concat(w ? [w.threat] : []);
    if (!clip.id) e.push('missing id');
    if (worldIds && worldIds.indexOf(clip.world) < 0) e.push('unknown world ' + clip.world);
    if (!Array.isArray(clip.cast) || clip.cast.length < LIMITS.minCast || clip.cast.length > LIMITS.maxCast) e.push('cast must have 2–4 named characters');
    else clip.cast.forEach(function (c) { if (!c.name || !c.shape || !c.color || !c.role) e.push('cast member needs name, role, shape, color'); });
    // recurring characters: the World's own cast, every time
    if (w && JSON.stringify((clip.cast || []).map(function (c) { return [c.id, c.name, c.role]; })) !== JSON.stringify(w.cast.map(function (c) { return [c.id, c.name, c.role]; }))) e.push('cast is not ' + w.name + '’s recurring cast');
    if (w && clip.worldName !== w.name) e.push('worldName "' + clip.worldName + '" ≠ ' + w.name);
    if (!(clip.part >= 1)) e.push('needs a Part number in its World’s series');
    // 1. open on the conflict: t = 0, on-screen text, a named character mid-stakes, never a lesson opener
    if (!b.hook || b.hook.t !== 0 || !b.hook.text) e.push('hook must open on the conflict at t = 0 with on-screen text');
    else {
      if (!mentions(b.hook.text, who)) e.push('hook must put a named character (or the World’s threat) in the conflict');
      if (LESSON_RE.test(b.hook.text)) e.push('hook opens on a lesson, not a conflict');
      if (!/[!—]/.test(b.hook.text)) e.push('hook must be loud (an exclamation or a cut-off line)');
      if (b.hook.text.length > LIMITS.hookMax) e.push('hook too long to read at a glance (' + b.hook.text.length + ' chars)');
    }
    // 2. the question on screen within 3 s, in teacher writing (the exact step, board style)
    if (!(b.questionAt >= 0 && b.questionAt <= LIMITS.questionAtMax)) e.push('question must be on screen within ' + LIMITS.questionAtMax + ' ms (got ' + b.questionAt + ')');
    var first = n ? clip.problem.steps[0] : null;
    if (!b.question || b.question.style !== 'teacher' || !first || b.question.text !== first.prompt) e.push('the first step must be shown as the on-screen question in teacher writing');
    var stem = clip.problem && clip.problem.prompt || '';
    if (!stem || !/[0-9=′√∫→]/.test(stem)) e.push('problem stem must be written math (numbers or symbols)');
    if (plainLen(stem) > LIMITS.stemMax) e.push('problem stem too long for the board (' + plainLen(stem) + ' chars)');
    // ⟦…⟧ tokens: only ⟦graph:…⟧, and only in the stem (any other text would show the raw token on screen)
    var tokAll = (JSON.stringify(clip).match(/⟦/g) || []).length, tokStem = (stem.match(/⟦/g) || []).length;
    if (/⟦(?!graph:)/.test(stem) || tokAll !== tokStem) e.push('only the stem may carry a ⟦graph:…⟧ token');
    (clip.problem && clip.problem.steps || []).forEach(function (s, i) { if (s.prompt && plainLen(s.prompt) > LIMITS.promptMax) e.push('step ' + (i + 1) + ' prompt too long for the board'); });
    if (b.stakes && !MATH_RE.test(b.stakes)) e.push('stakes line names no math');
    // captions are plain text over the scene (no TeX typesetting there): raw ^ _ \ { } $ would show as code
    [b.hook, b.stakes && { text: b.stakes }, b.cliffhanger].concat(b.payoffs || [], [{ text: clip.teaser || '' }]).forEach(function (x) {
      if (x && /[\^_\\{}$⟦]/.test(x.text || '')) e.push('caption shows raw TeX: "' + String(x.text).slice(0, 40) + '"'); });
    // 3/4. the math is the plot beat: one payoff per step, each names its math move and plays the topic's motion
    var motion = motionFor(clip.topic, clip.gen);
    if (b.motion !== motion) e.push('motion must follow the topic (' + clip.topic + ' → ' + motion + ', got ' + b.motion + ')');
    if (SPEC_MOTION[clip.topic] && SPEC_MOTION[clip.topic].indexOf(b.motion) < 0) e.push('motion breaks the spec grammar for ' + clip.topic);
    if (!Array.isArray(b.payoffs) || b.payoffs.length !== n) e.push('need exactly one payoff beat per step (' + n + ')');
    else b.payoffs.forEach(function (p, i) {
      if (!p.text) e.push('payoff ' + (i + 1) + ' has no text');
      else if (!MATH_RE.test(p.text)) e.push('payoff ' + (i + 1) + ' names no math move: "' + p.text + '"');
      if (p.step !== i) e.push('payoff ' + (i + 1) + ' is not tied to step ' + (i + 1));
      if (p.motion !== b.motion) e.push('payoff ' + (i + 1) + ' plays the wrong motion');
      // 5. payoff under 1 s
      if (!(p.ms > 0 && p.ms <= LIMITS.payoffMsMax)) e.push('payoff ' + (i + 1) + ' animation must be ≤ ' + LIMITS.payoffMsMax + ' ms');
    });
    if (!(MOTION_MS[b.motion] > 0 && MOTION_MS[b.motion] <= LIMITS.payoffMsMax)) e.push('motion ' + b.motion + ' is longer than 1 s');
    if (!b.finale || !b.finale.text || !(b.finale.ms > 0 && b.finale.ms <= LIMITS.payoffMsMax)) e.push('finale needs text and ≤ 1 s animation');
    if (!b.miss || !b.miss.text) e.push('needs a miss beat (story continues after a wrong answer)');
    // 6. cliffhanger: an open ending, never a recap, and a teaser the previous clip's cliffhanger can name
    if (!b.cliffhanger || !b.cliffhanger.text) e.push('must end on a cliffhanger');
    else {
      if (RECAP_RE.test(b.cliffhanger.text)) e.push('cliffhanger is a recap, not a question');
      if (!/[?↓…]\s*$|→\s*$/.test(b.cliffhanger.text)) e.push('cliffhanger must end open (a question or ↓)');
    }
    if (!clip.teaser || clip.teaser.length > LIMITS.teaserMax || (clip.worldName && clip.teaser.indexOf(clip.worldName + ':') !== 0) || !mentions(clip.teaser, who)) e.push('needs a short teaser that starts with its World and names a character (the previous clip’s cliffhanger shows it)');
    if (n < 1 || n > LIMITS.maxSteps) e.push('one short problem: 1–' + LIMITS.maxSteps + ' steps (got ' + n + ')');
    if (clip.variant === 'short' && n > LIMITS.shortSteps) e.push('a short variant must have ≤ ' + LIMITS.shortSteps + ' steps');
    var m = BANNED_RE.exec(allText(clip)) || BANNED_CASED_RE.exec(allText(clip)); if (m) e.push('licensed IP word "' + m[1] + '"');
    return e;
  }
  // bank-level rules: recurring casts across the Clips of a World, Parts numbered 1..n, unique ids
  function bankErrors(clips) {
    var e = [], ids = {}, parts = {};
    clips.forEach(function (c) { if (ids[c.id]) e.push('duplicate id ' + c.id); ids[c.id] = 1; (parts[c.world] = parts[c.world] || []).push(c); });
    Object.keys(parts).forEach(function (w) {
      var list = parts[w], cast0 = JSON.stringify(names(list[0])), nums = list.map(function (c) { return c.part; }).sort(function (a, b) { return a - b; });
      if (list.length < 2) e.push(w + ': a World needs ≥ 2 Clips so its cast recurs');
      list.forEach(function (c) { if (JSON.stringify(names(c)) !== cast0) e.push(c.id + ': cast differs from the rest of ' + w); });
      nums.forEach(function (p, i) { if (p !== i + 1) e.push(w + ': Parts must run 1..' + list.length + ' (got ' + nums.join(',') + ')'); });
    });
    return e.filter(function (x, i, a) { return a.indexOf(x) === i; });
  }

  // ---------- math checks (node: needs the step engine + numeric verifier) ----------
  // deps: { ST (steps.js with content.js registered), check(spec, ans) -> '' | message }
  // A graph spec must read the graph that is DRAWN in the stem (⟦graph:{…}⟧), not some other data.
  var GRAPH_TOKEN = /⟦graph:([\s\S]*?)⟧/g;
  function stemGraphKeys(text) { var out = []; String(text || '').replace(GRAPH_TOKEN, function (_, j) { try { out.push(JSON.stringify(JSON.parse(j))); } catch (e) { out.push('bad'); } return ''; }); return out; }
  function plainLen(text) { return String(text || '').replace(GRAPH_TOKEN, '').replace(/\\[a-zA-Z]+/g, ' ').replace(/[${}]/g, '').length; }
  // does an option's text state this answer? true / false, or null when the text is not a plain value we can read
  function optionSays(text, ans) {
    var t = String(text).replace(/\$/g, '').replace(/[−–]/g, '-').trim().toLowerCase();
    if (ans === 'dne') return /does not exist|\bdne\b/.test(t);
    if (ans === 'undef') return /not defined|undefined|does not exist|\bdne\b/.test(t);     // "f(2) does not exist" = no value
    if (ans === 'oo' || ans === Infinity || ans === 'inf') return /^\+?\s*(∞|\\infty|infinity)$/.test(t) ? true : /^-\s*(∞|\\infty|infinity)$/.test(t) || /does not exist|not defined|^-?\d/.test(t) ? false : null;
    if (ans === '-oo' || ans === -Infinity || ans === '-inf') return /^-\s*(∞|\\infty|infinity)$/.test(t) ? true : /^\+?\s*(∞|\\infty|infinity)$/.test(t) || /does not exist|not defined|^-?\d/.test(t) ? false : null;
    if (typeof ans === 'number') {
      var m = /^(-?\d+(?:\.\d+)?)(?:\s*\/\s*(\d+))?$/.exec(t.replace(/\s+/g, ' ').replace(/^\\frac\{(-?\d+)\}\{(\d+)\}$/, '$1/$2'));
      if (m) return Math.abs((+m[1]) / (m[2] ? +m[2] : 1) - ans) < 1e-9;
      return /does not exist|not defined|∞|infinity/.test(t) ? false : null;
    }
    return null;
  }
  function mathReport(clip, deps) {
    var ST = deps.ST, check = deps.check, errors = [], checks = 0, structural = 0, stem = clip.problem.prompt || '', drawn = stemGraphKeys(stem);
    function graphsOf(sp) { if (!sp || typeof sp !== 'object' || !/^g(lim|val|comb|slope|ext)$/.test(sp.t)) return []; return sp.g ? [sp.g] : sp.gs ? Object.keys(sp.gs).map(function (k) { return sp.gs[k]; }) : []; }
    function spec(where, sp, ans) {
      if (!sp) { errors.push(where + ': no verify spec'); return; }
      var gs = graphsOf(sp);
      if (gs.some(function (g) { return drawn.indexOf(JSON.stringify(g)) < 0; })) { errors.push(where + ': its graph spec reads a graph that is not the one drawn in the stem'); return; }
      var m = check(sp, ans); checks++; if (m) errors.push(where + ': WRONG ANSWER KEY (' + m + ')');
    }
    if (drawn.indexOf('bad') >= 0) errors.push('a ⟦graph:…⟧ token in the stem is not valid JSON');
    var given = clip.problem.given || [];
    given.concat(clip.problem.steps).forEach(function (s, j) {
      var i = j - given.length, w = (i < 0 ? 'given step ' + (j + 1) : 'step ' + (i + 1)) + ' (' + s.kind + ')';
      if (!s.prompt) errors.push(w + ': no prompt');
      if (s.kind === 'num') {
        var a = s.ansFrac.n / s.ansFrac.d;
        if (Math.abs(a - s.answer) > 1e-12) errors.push(w + ': answer ≠ ansFrac');
        spec(w, s.verify, a);
        var typed = fracText(s.ansFrac);
        if (!ST.checkStep(s, typed)) errors.push(w + ': checker rejects its own answer ' + typed);
        if (ST.checkStep(s, String(a + 1))) errors.push(w + ': checker accepts a wrong answer');
        (s.traps || []).forEach(function (t) { if (Math.abs(t.val - a) < 1e-9) errors.push(w + ': a trap equals the answer'); });
      } else if (s.kind === 'dec') {
        // a decimal answer: the exact value is checked against the spec, and the typed decimal must be within tol of it
        if (s.exact === undefined) errors.push(w + ': a decimal step needs its exact value');
        else { spec(w, s.verify, { e: s.exact }); var nm = check({ t: 'near', e: String(s.exact), tol: s.tol }, s.answer); checks++; if (nm) errors.push(w + ': WRONG ANSWER KEY (' + nm + ')'); }
        if (!ST.checkStep(s, String(s.answer))) errors.push(w + ': checker rejects its own answer ' + s.answer);
        if (ST.checkStep(s, String(s.answer + 1 + 10 * (s.tol || 0)))) errors.push(w + ': checker accepts a wrong answer');
      } else if (s.kind === 'mc') {
        var ch = s.choices || [], uniq = {};
        ch.forEach(function (c) { uniq[c] = 1; });
        if (ch.length < 2 || Object.keys(uniq).length !== ch.length) errors.push(w + ': needs 2+ distinct choices');
        if (!(s.correct >= 0 && s.correct < ch.length)) errors.push(w + ': correct index out of range');
        else if (ch[s.correct] !== s.answerText) errors.push(w + ': correct choice ≠ answerText');
        ch.forEach(function (c, k) { if (ST.checkStep(s, k) !== (k === s.correct)) errors.push(w + ': checker disagrees on choice ' + k); });
        var any = false;
        // game-bank forms: `checks` (every option's formula re-checked: the right one must PASS, each wrong one must FAIL),
        // `vall` (several claims for the right option), `verify` + `vans` (one claim)
        if (Array.isArray(s.checks) && s.checks.length) {
          any = true;
          if (!s.checks.some(function (c) { return c.pass && c.choice === s.correct; })) errors.push(w + ': no formula check for the correct option');
          s.checks.forEach(function (c, k) {
            if (!(c.choice >= 0 && c.choice < ch.length)) { errors.push(w + ' check ' + (k + 1) + ': names no option'); return; }
            if (c.pass !== (c.choice === s.correct)) { errors.push(w + ' check ' + (k + 1) + ': WRONG ANSWER KEY (pass flag disagrees with the correct option)'); return; }
            var gs = graphsOf(c.spec); if (gs.some(function (g) { return drawn.indexOf(JSON.stringify(g)) < 0; })) { errors.push(w + ' check ' + (k + 1) + ': graph is not the drawn one'); return; }
            var m = check(c.spec, null); checks++;
            if ((m === '') !== !!c.pass) errors.push(w + ' option ' + (c.choice + 1) + ': WRONG ANSWER KEY (' + (c.pass ? 'the right option fails its check: ' + m : 'a wrong option passes its check') + ')');
          });
        }
        if (Array.isArray(s.vall) && s.vall.length) { any = true; s.vall.forEach(function (v, k) { spec(w + ' claim ' + (k + 1), v[0], v[1]); }); }
        if (s.verify && s.verify.t) {
          any = true; spec(w, s.verify, s.vans);
          // the verified claim must also be what the correct option SAYS (and no other option may say it)
          var says = ch.map(function (c) { return optionSays(c, s.vans); });
          if (says[s.correct] === false) errors.push(w + ': WRONG ANSWER KEY (the correct option "' + ch[s.correct] + '" does not state the verified answer ' + s.vans + ')');
          says.forEach(function (v, k) { if (k !== s.correct && v === true) errors.push(w + ': distractor "' + ch[k] + '" ALSO states the verified answer'); });
        }
        if (!any && s.verify) {
          spec(w, s.verify.spec, s.verify.ans);
          // a symbolic key read back from the board text: the right choice must match, and no distractor may also match
          if (s.verify.spec && (s.verify.spec.t === 'dexpr' || s.verify.spec.t === 'eexpr')) {
            if (s.verify.ans !== ch[s.correct]) errors.push(w + ': verified text is not the correct choice');
            ch.forEach(function (c, k) { if (k !== s.correct && !check(s.verify.spec, c)) errors.push(w + ': distractor "' + c + '" is ALSO correct'); });
          }
        } else structural++;
      } else if (s.kind === 'table') {
        var K = ST.KINDS.table, ics = K.cells(s), sol = K.solution(s);
        ics.forEach(function (ic, k) {
          var c = ic.cell, cw = w + ' cell ' + (k + 1);
          if (c.in === 'num' && c.range) {
            if (!(c.range[0] < c.range[1]) || !(c.example > c.range[0] && c.example < c.range[1])) errors.push(cw + ': bad test-point range');
            checks++;
          } else if (c.in === 'num') {
            var v = c.ans.n / c.ans.d;
            if (c.verify) spec(cw, c.verify, v);
            else if (numTokens(stem).some(function (t) { return Math.abs(t - v) < 1e-9; })) checks++;    // a given read straight off the problem text
            else if (v !== 0 && numTokens(stem).some(function (t) { return Math.abs(Math.abs(t) - Math.abs(v)) < 1e-9; }) && /decreas|shrink|toward|down|falls|drain|leak/i.test(stem)) structural++;   // given, sign from the wording
            else errors.push(cw + ': no verify spec and the value ' + v + ' is not given in the problem');
          } else if (c.in === 'sign') spec(cw, c.verify, c.ans);
          else if (c.in === 'pick') {
            if (!(c.ans >= 0 && c.ans < c.opts.length)) errors.push(cw + ': pick answer out of range');
            // a row's ↗/↘ or ∪/∩ pick must agree with the verified sign in the same row (option 0 ⇔ '+')
            var row = s.rows[ic.r], sign = row.filter(function (x) { return x && x.in === 'sign'; })[0];
            if (sign) { checks++; if ((sign.ans === '+') !== (c.ans === 0)) errors.push(cw + ': pick disagrees with the sign in its row'); }
            else structural++;
          }
        });
        if (!ST.checkStep(s, sol)) errors.push(w + ': checker rejects the full solution');
        if (ST.checkStep(s, { cells: [] })) errors.push(w + ': checker accepts a blank table');
      } else if (s.kind === 'plot') {
        var P = ST.KINDS.plot;
        if (s.mode === 'points') {
          (s.targets || []).forEach(function (t, k) { var sp = t.verify; spec(w + ' point ' + (k + 1), sp, sp && sp.t === 'val' ? t.y : t.x); });
          if (sp2(s)) errors.push(w + ': target outside the grid');
        } else {
          (s.verify || []).forEach(function (sp, k) { spec(w + ' region ' + (k + 1), sp, s.ans[k] === 0 ? '+' : '−'); });
          if (!s.verify || s.verify.length !== s.ans.length) errors.push(w + ': every region needs a verify spec');
        }
        if (!ST.checkStep(s, P.solution(s))) errors.push(w + ': checker rejects the full solution');
        if (ST.checkStep(s, s.mode === 'points' ? { pts: [] } : { segs: [] })) errors.push(w + ': checker accepts an empty plot');
      } else errors.push(w + ': unknown step kind');
    });
    // a graph shown on the board (limits read from a graph): the drawn curve must be the verified function
    var fig = clip.problem.figure;
    if (fig) {
      (fig.pieces || []).forEach(function (pc, k) {
        if (!pc.f || !Array.isArray(pc.pts) || pc.pts.length < 2) { errors.push('figure piece ' + (k + 1) + ': no function / points'); return; }
        var bad = pc.pts.filter(function (pt) { return check({ t: 'val', f: pc.f, x: pt[0] }, pt[1]); });
        checks++; if (bad.length) errors.push('figure piece ' + (k + 1) + ': drawn points do not match its function');
      });
      (fig.dots || []).forEach(function (d, k) { var pc = d.piece !== undefined ? fig.pieces[d.piece] : null; if (pc) { checks++; if (check({ t: 'side', f: pc.f, x: d.x, side: d.side || 'L' }, d.y)) errors.push('figure dot ' + (k + 1) + ' is not where its piece ends'); } });
    }
    function sp2(s) { var g = s.grid; return (s.targets || []).some(function (t) { return t.x < g.x0 || t.x > g.x1 || t.y < g.y0 || t.y > g.y1; }); }
    if (!checks) errors.push('no numerically verified step');
    var last = clip.problem.steps[clip.problem.steps.length - 1];
    var mcChecked = function (s) { return !!(s.verify || (s.checks && s.checks.length) || (s.vall && s.vall.length)); };
    if (last && last.kind === 'mc' && !mcChecked(last) && !clip.problem.steps.some(function (s) { return s.kind !== 'mc' || mcChecked(s); })) errors.push('mc-only clip has no verified math');
    return { errors: errors, checks: checks, structural: structural };
  }
  function validateClip(clip, deps) {
    var se = scriptErrors(clip, deps && deps.worldIds, deps && deps.worlds), mr = deps && deps.ST ? mathReport(clip, deps) : { errors: [], checks: 0, structural: 0 };
    var errors = se.concat(mr.errors);
    return { ok: !errors.length, errors: errors, checks: mr.checks, structural: mr.structural };
  }
  return { LIMITS: LIMITS, BANNED_IP: BANNED_IP, SPEC_MOTION: SPEC_MOTION, MOTION_MS: MOTION_MS, MATH_RE: MATH_RE, motionFor: motionFor, packClip: packClip, normalizeClip: normalizeClip,
    scriptErrors: scriptErrors, bankErrors: bankErrors, mathReport: mathReport, validateClip: validateClip, allText: allText };
});
