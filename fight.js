/* MATH 138 Fight mode — pure logic (no DOM). UMD: browser global M138Fight, or require() in node.
   A 2D fight skin over the existing step engine. Rules (settled with the student, Dec 4 2026):
   - every feature adds practice reps; opponents map to problem generators (steps.js + content.js) and the textbook set;
   - the Wind-up timer runs ONLY on Recall Steps; computation steps are untimed Charge-up Steps;
   - a wrong answer or a timeout is a Hit: combo + style break, the exact mistake is shown. No lives, no XP loss, no lockout;
   - loot drops are random but rolled ONLY on correct steps; wins unlock moves + cosmetics deterministically;
   - daily goal is counted in solved steps (150), not minutes; after 1 AM one tap-past nudge per night, never a hard stop. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), (require('./content.js'), require('./steps.js')));
  else root.M138Fight = factory(root.M138, root.M138Steps);
})(typeof self !== 'undefined' ? self : this, function (E, ST) {
  'use strict';

  var DAILY_GOAL = 150;           // solved steps per day
  var ROUND_LEN = 3;              // problems (Fights) per round on the Fight Card
  var CARD_ROUNDS = 3;            // rounds on the daily Fight Card
  var NUDGE_FROM = 1, NUDGE_TO = 5; // 1:00–4:59 AM local = "late"
  var ANIM_MAX_MS = 900;          // no animation ever holds input longer than this

  // ---------- opponents (one per weak-topic area; order = the student's ranked weak topics) ----------
  var OPPONENTS = [
    { id: 'chain', name: 'Knuckles Chainz', title: 'Chain Rule Brawler', color: '#ef4444', badge: '⛓',
      topics: ['chain', 'trig', 'logder', 'implicit', 'prodquot', 'power'], weights: [4, 2, 2, 2, 1, 1],
      intro: ['"Inside, outside, I hit you from BOTH sides."', 'Forget one chain factor and he lands it. Peel the layers.'],
      move: { id: 'chainupper', name: 'Chain Uppercut', anim: 'upper' }, cosmetic: { id: 'gl-crimson', slot: 'gloves', name: 'Crimson Gloves', color: '#dc2626' } },
    { id: 'relrates', name: 'Ladder Larry', title: 'Related Rates Ladder Fighter', color: '#f59e0b', badge: '🪜',
      topics: ['relrates', 'posvel'], weights: [3, 1],
      intro: ['"My ladder slides 2 ft/s. How fast does the top drop? Too slow."', 'Write the equation, differentiate in t, THEN plug in.'],
      move: { id: 'ladderkick', name: 'Ladder Kick', anim: 'kick' }, cosmetic: { id: 'hb-amber', slot: 'band', name: 'Amber Headband', color: '#f59e0b' } },
    { id: 'signchart', name: 'Sgt. Sign', title: 'Sign Chart Brawler', color: '#8b5cf6', badge: '±',
      topics: ['maxmin', 'shapes'], weights: [1, 1],
      intro: ['"Plus, minus, plus. You never see it coming."', 'Critical numbers, test points, signs. Every region.'],
      move: { id: 'signflip', name: 'Sign-Flip Hook', anim: 'hook' }, cosmetic: { id: 'tr-violet', slot: 'trunks', name: 'Violet Trunks', color: '#7c3aed' } },
    { id: 'optim', name: 'Max Apex', title: 'The Optimizer', color: '#10b981', badge: '📦',
      topics: ['optim'], weights: [1],
      intro: ['"I only throw the BEST possible punch."', 'Constraint, objective, derivative = 0. Then check it is a max.'],
      move: { id: 'haymaker', name: 'Max-Power Haymaker', anim: 'upper' }, cosmetic: { id: 'gl-emerald', slot: 'gloves', name: 'Emerald Gloves', color: '#059669' } },
    { id: 'lhop', name: 'Doc L\'Hôpital', title: '0/0 Specialist', color: '#0ea5e9', badge: '⁰⁄₀',
      topics: ['lhop'], weights: [1],
      intro: ['"Zero over zero? I just differentiate and hit again."', 'Check the form first. Top′ over bottom′, not the quotient rule.'],
      move: { id: 'doubletap', name: 'L\'Hôpital Double Tap', anim: 'hook' }, cosmetic: { id: 'hb-sky', slot: 'band', name: 'Sky Headband', color: '#0284c7' } },
    // Spec #8 lists "limits from graphs" and "algebra under limits" as two weak topics, so they are two Opponents.
    // `gens` limits which step generators an Opponent uses for a topic; `tb` filters the textbook set ('graph' / 'nograph').
    { id: 'limgraph', name: 'Holly Hole', title: 'Limits-from-Graphs Grappler', color: '#f472b6', badge: '◌',
      topics: ['lim'], weights: [1], gens: { lim: ['gl_graph', 'gl_graph', 'gl_piece'] }, tb: 'graph', tbTopics: ['lim', 'liminf'],
      intro: ['"An open circle? The limit is still there. Look again."', 'Left side, right side, then the point itself. A hole does not stop a limit.'],
      move: { id: 'holeshot', name: 'Open-Circle Hook', anim: 'hook' }, cosmetic: { id: 'hb-pink', slot: 'band', name: 'Pink Headband', color: '#ec4899' } },
    { id: 'limits', name: 'The Squeeze', title: 'Algebra-under-Limits Grappler', color: '#ec4899', badge: '→',
      topics: ['lim', 'liminf'], weights: [2, 1], gens: { lim: ['gl_factor', 'gl_conj'], liminf: ['gl_inf'] }, tb: 'nograph',
      intro: ['"I get closer... and closer... and closer."', 'Plug in first. 0/0 means factor, cancel or conjugate.'],
      move: { id: 'squeeze', name: 'Squeeze Clinch', anim: 'kick' }, cosmetic: { id: 'tr-rose', slot: 'trunks', name: 'Rose Trunks', color: '#db2777' } },
    { id: 'integrals', name: 'Riemann Rex', title: 'Integrals Heavyweight (5.1–5.4)', color: '#14b8a6', badge: '∫',
      topics: ['riemann', 'defint', 'antider'], weights: [1, 2, 1],
      intro: ['"I stack rectangles until you drown in area."', 'Δx first, the right endpoints, then add. Upper minus lower: F(b) − F(a).'],
      move: { id: 'areaslam', name: 'Area-Under Slam', anim: 'upper' }, cosmetic: { id: 'gl-teal', slot: 'gloves', name: 'Teal Gloves', color: '#0d9488' } }
  ];
  // Mock final: 10 mixed exam-style questions, one per blueprint slot, untimed, scored by step (clean 1, helped ½, shown 0).
  var MOCK_LEN = 10;
  var MOCK_BLUEPRINT = [['lim', 'liminf'], ['chain', 'prodquot', 'trig', 'logder', 'power'], ['implicit'], ['relrates'], ['lhop'], ['maxmin'], ['shapes'], ['optim'], ['riemann', 'posvel'], ['defint', 'antider']];
  var MOCK_FINAL = { id: 'mock', name: 'The Survey', title: 'Final boss · full mixed final', badge: '🎓', color: '#64748b', locked: false, mock: true,
    topics: MOCK_BLUEPRINT.reduce(function (a, b) { return a.concat(b); }, []), weights: MOCK_BLUEPRINT.reduce(function (a, b) { return a.concat(b.map(function () { return 1; })); }, []),
    intro: ['"Ten problems. Every chapter. No Wind-up."', 'Exam format: mixed topics in final-exam order, no Wind-up, partial credit per Step.'],
    lockReason: '', move: { id: 'jab', name: 'Jab-Cross', anim: 'jab' }, cosmetic: null };
  // Dates (local YYYY-MM-DD). Spec #5: the Survey is the final boss on Dec 15; the final is Wed Dec 16, 3:15 PM ET.
  var BOSS_DAY = '2026-12-15', FINAL_DAY = '2026-12-16', INTEGRALS_BY = '2026-12-12', INTEGRALS_GUARD = '2026-12-10';
  var BOSS_BELT = { id: 'belt-survey', slot: 'belt', name: 'Survey Title Belt', color: '#a78bfa' };
  function isBossDay(today) { return today === BOSS_DAY; }
  function mockTopics(rng) { rng = rng || Math.random; return MOCK_BLUEPRINT.map(function (slot) { return slot[Math.floor(rng() * slot.length)]; }); }
  function mockCredit(stepResult) { if (stepResult.revealed) return 0; return stepResult.wrong || stepResult.hints ? 0.5 : 1; }
  function mockScore(credit, steps) { return steps ? Math.round(100 * credit / steps) : 0; }
  // `today` is optional: a finished Survey on the final-boss day (Dec 15) earns the Survey Title Belt once.
  function recordMock(fs, score, today) {
    var prev = fs.bestMock === null || fs.bestMock === undefined ? null : fs.bestMock;
    fs.mockRuns = (fs.mockRuns || 0) + 1; fs.mockLast = score;
    fs.bestMock = prev === null ? score : Math.max(prev, score);
    var out = { score: score, best: fs.bestMock, newBest: prev === null || score > prev, prev: prev, unlocks: [] };
    if (isBossDay(today) && fs.cosmetics && fs.cosmetics.indexOf(BOSS_BELT.id) < 0) { fs.cosmetics.push(BOSS_BELT.id); out.unlocks.push({ kind: 'cosmetic', name: BOSS_BELT.name }); }
    return out;
  }

  // Opponents are playable only when every topic they cover already has a problem generator. No new content is written here.
  function hasContent(topicId) { return !!(ST.isGuided(topicId) || (E.GENERATORS && E.GENERATORS[topicId])); }
  function opponentStatus(opp) {
    var missing = opp.topics.filter(function (t) { return !hasContent(t); });
    return missing.length ? { playable: false, reason: 'Coming soon (no problems yet for: ' + missing.join(', ') + ')' } : { playable: true, reason: '' };
  }
  function opponentById(id) { return OPPONENTS.filter(function (o) { return o.id === id; })[0] || null; }
  function playable() { return OPPONENTS.filter(function (o) { return opponentStatus(o).playable; }); }
  // Does a textbook item belong to this Opponent? (the two limits Opponents split the same topics by graph / no graph)
  var GRAPH_RX = /graph/i;
  function itemFits(opp, item) {
    if (!opp || !item) return false;
    if ((opp.tbTopics || opp.topics).indexOf(item.topic) < 0) return false;
    if (opp.tb === 'graph') return GRAPH_RX.test(String(item.prompt || ''));
    if (opp.tb === 'nograph') return !GRAPH_RX.test(String(item.prompt || ''));
    return true;
  }
  function gensFor(opp, topicId) { return opp && opp.gens && opp.gens[topicId] ? opp.gens[topicId] : null; }

  // ---------- moves + cosmetics ----------
  var BASE_MOVE = { id: 'jab', name: 'Jab-Cross', anim: 'jab' };
  var LOOT_MOVES = [{ id: 'spinfist', name: 'Spinning Backfist', anim: 'hook' }, { id: 'superman', name: 'Superman Punch', anim: 'upper' }, { id: 'tangent', name: 'Tangent-Line Elbow', anim: 'jab' }];
  var LOOT_COSMETICS = [
    { id: 'gl-neon', slot: 'gloves', name: 'Neon Gloves', color: '#a3e635' }, { id: 'gl-chrome', slot: 'gloves', name: 'Chrome Gloves', color: '#cbd5e1' },
    { id: 'tr-flame', slot: 'trunks', name: 'Flame Trunks', color: '#f97316' }, { id: 'hb-ink', slot: 'band', name: 'Ink Headband', color: '#111827' },
    { id: 'tr-ice', slot: 'trunks', name: 'Ice Trunks', color: '#67e8f9' }];
  var MILESTONES = [ // deterministic, from total wins / cards
    { id: 'gl-gold', slot: 'gloves', name: 'Gold Gloves', color: '#eab308', wins: 5 },
    { id: 'belt', slot: 'belt', name: 'Champion Belt', color: '#facc15', cards: 1 },
    { id: 'hb-royal', slot: 'band', name: 'Royal Headband', color: '#4f46e5', wins: 12 }];
  var DEFAULT_LOOK = { gloves: '#e11d48', trunks: '#2563eb', band: '', belt: '' };
  function allCosmetics() { return OPPONENTS.map(function (o) { return o.cosmetic; }).filter(Boolean).concat(LOOT_COSMETICS, MILESTONES, [BOSS_BELT]); }
  function allMoves() { return [BASE_MOVE].concat(OPPONENTS.map(function (o) { return o.move; }), LOOT_MOVES); }
  function moveById(id) { return allMoves().filter(function (m) { return m.id === id; })[0] || BASE_MOVE; }
  function cosmeticById(id) { return allCosmetics().filter(function (c) { return c.id === id; })[0] || null; }

  // ---------- persisted state (lives at S.fight; older saves simply get it added) ----------
  function defaultFight() {
    return { v: 1, day: { date: null, steps: 0, survey: 0 }, nudgeNight: null, style: 0, bestCombo: 0, wins: {}, totalWins: 0, cards: 0,
      card: { date: null, rounds: [], done: [] }, moves: ['jab'], cosmetics: [], equip: { move: 'jab', gloves: null, trunks: null, band: null, belt: null },
      loot: { drops: 0, last: null }, bestMock: null, mockRuns: 0, mockLast: null, hits: 0, counters: 0, cardCursor: 0 };
  }
  function ensure(S) {
    var d = defaultFight();
    if (!S.fight || typeof S.fight !== 'object') { S.fight = d; return S.fight; }
    Object.keys(d).forEach(function (k) { if (S.fight[k] === undefined) S.fight[k] = d[k]; });
    ['day', 'card', 'equip', 'loot'].forEach(function (k) { Object.keys(d[k]).forEach(function (j) { if (S.fight[k][j] === undefined) S.fight[k][j] = d[k][j]; }); });
    return S.fight;
  }
  function look(fs) {
    var o = { gloves: DEFAULT_LOOK.gloves, trunks: DEFAULT_LOOK.trunks, band: DEFAULT_LOOK.band, belt: DEFAULT_LOOK.belt };
    ['gloves', 'trunks', 'band', 'belt'].forEach(function (slot) { var c = fs.equip[slot] && cosmeticById(fs.equip[slot]); if (c) o[slot] = c.color; });
    return o;
  }

  // ---------- step pace: recall (timed) vs computation (untimed charge-up) ----------
  // Recall = answerable from memory: which rule applies, a basic derivative, the sign/form at a point.
  // Every typed (num) step is computation; multiple-choice steps are recall unless they ask for a whole derivative
  // or a differentiated equation. Single-answer (non-guided) problems are always computation.
  // A multiple-choice step is computation (untimed) when it asks you to work something out rather than remember it:
  // differentiate (also "(c) Differentiate again"), a derivative / slope value or expression ("f″(x) = ?", "y′(π/6) = ?",
  // "the chain rule gives g′(x) ="), an antiderivative or indefinite integral, a second round of L'Hôpital, or an
  // optimization / tangent-line set-up. This check also overrides a 'recall' tag: the Wind-up never times computation.
  var COMPUTE_MC = [/^\s*(\([a-z]\)\s*)?differentiate\b/i, /[′″'`]\s*(\$\s*)?\([^)]*\)\s*\$?\s*=\s*\??\s*:?\s*$/, /[′″']\s*\$?\s*=\s*\?\s*$/, /antiderivative|indefinite integral/i,
    /apply the rule again/i, /constraint is|as a function of|D²\s*\(x\)|closest point is|tangent line/i];
  function looksComputed(prompt) { var p = String(prompt || '').trim(); return COMPUTE_MC.some(function (rx) { return rx.test(p); }); }
  function classifyStep(step) {
    if (!step) return 'compute';
    if (step.kind !== 'mc') return 'compute';                                   // typed, table and plot steps are never timed
    if (step.pace === 'compute') return 'compute';                              // explicit tag on authored items wins
    if (looksComputed(step.prompt)) return 'compute';
    return 'recall';
  }
  function annotate(item) {
    if (!item) return item;
    if (item.type === 'steps') item.steps.forEach(function (s) { if (!s.paceSrc) s.paceSrc = s.pace || 'auto'; s.pace = classifyStep({ kind: s.kind, prompt: s.prompt, pace: s.paceSrc }); });
    else item.pace = 'compute';
    return item;
  }
  function isTimed(stepOrItem) { return !!stepOrItem && stepOrItem.pace === 'recall'; }
  // a few seconds, scaled a little by how much there is to read (taps only; recall steps are all multiple choice)
  function windupMs(step) {
    var chars = String(step.prompt || '').length + (step.choices || []).join('').length;
    return Math.max(5000, Math.min(9000, 3500 + chars * 25));
  }

  // ---------- combo / style / hits ----------
  function styleRank(style) { return style >= 90 ? 'SS' : style >= 70 ? 'S' : style >= 50 ? 'A' : style >= 30 ? 'B' : style >= 12 ? 'C' : 'D'; }
  // A Hit: combo + style break, nothing else. Never touches XP, totals, unlocks, or access.
  function onHit(fs, sess, why) {
    sess.combo = 0; fs.style = 0; fs.hits = (fs.hits || 0) + 1;
    return { type: 'hit', why: why || 'wrong' };
  }
  // A correct step: style up, counter-attack, maybe a loot roll (the ONLY place loot is rolled).
  function onCorrect(fs, sess, ctx, rng) {
    var gain = ctx.clean ? 12 + Math.min(sess.combo || 0, 8) * 2 : 5;
    fs.style = Math.min(100, (fs.style || 0) + gain); fs.counters = (fs.counters || 0) + 1;
    fs.bestCombo = Math.max(fs.bestCombo || 0, sess.combo || 0);
    var drop = rollLoot(fs, { correct: true, clean: !!ctx.clean, combo: sess.combo || 0 }, rng);
    return { type: ctx.pace === 'recall' ? 'dodge' : 'counter', style: fs.style, loot: drop };
  }
  // Variable reward. Returns null unless the step was answered correctly.
  function lootChance(combo, clean) { return Math.min(0.35, 0.10 + 0.02 * Math.min(combo || 0, 10) + (clean ? 0.03 : 0)); }
  function rollLoot(fs, ctx, rng) {
    if (!ctx || ctx.correct !== true) return null;
    rng = rng || Math.random;
    if (rng() >= lootChance(ctx.combo, ctx.clean)) return null;
    var tier = rng(), drop;
    var moves = LOOT_MOVES.filter(function (m) { return fs.moves.indexOf(m.id) < 0; });
    var cos = LOOT_COSMETICS.filter(function (c) { return fs.cosmetics.indexOf(c.id) < 0; });
    if (tier < 0.06 && moves.length) { var m = moves[Math.floor(rng() * moves.length)]; fs.moves.push(m.id); drop = { kind: 'move', id: m.id, name: m.name, rarity: 'epic' }; }
    else if (tier < 0.30 && cos.length) { var c = cos[Math.floor(rng() * cos.length)]; fs.cosmetics.push(c.id); drop = { kind: 'cosmetic', id: c.id, name: c.name, rarity: 'rare' }; }
    else { var xp = 5 + Math.floor(rng() * 11); drop = { kind: 'xp', xp: xp, name: '+' + xp + ' XP crate', rarity: 'common' }; }
    fs.loot.drops = (fs.loot.drops || 0) + 1; fs.loot.last = drop;
    return drop;
  }

  // ---------- daily goal (solved steps) ----------
  // Survey split (settled spec #9): from Dec 12 (America/New_York; `today` is the local YYYY-MM-DD) through the final,
  // half of the daily goal is reserved for the Survey (Mock Final or classic Survey Rehearsal) and half for regular practice.
  // Steps beyond a half's quota still count as solved reps, but they don't fill the other half, so the goal needs both.
  var SURVEY_FROM = '2026-12-12', SURVEY_UNTIL = '2026-12-16', SURVEY_SHARE = 0.5;
  function surveySplit(today) { return !!today && today >= SURVEY_FROM && today <= SURVEY_UNTIL; }
  // kind: 'survey' for steps solved in the Mock Final / Survey Rehearsal, anything else = practice
  function countStep(fs, today, kind) {
    if (fs.day.date !== today) { fs.day.date = today; fs.day.steps = 0; fs.day.survey = 0; }
    fs.day.steps++;
    if (kind === 'survey') fs.day.survey = (fs.day.survey || 0) + 1;
    return fs.day.steps;
  }
  function goal(fs, today) {
    var same = fs.day.date === today, n = same ? fs.day.steps : 0, sv = same ? Math.min(fs.day.survey || 0, n) : 0;
    if (!surveySplit(today)) return { steps: n, solved: n, goal: DAILY_GOAL, pct: Math.min(100, Math.round(100 * n / DAILY_GOAL)), done: n >= DAILY_GOAL, split: false, survey: sv, practice: n - sv };
    var sNeed = Math.round(DAILY_GOAL * SURVEY_SHARE), pNeed = DAILY_GOAL - sNeed, pr = n - sv;
    var counted = Math.min(sv, sNeed) + Math.min(pr, pNeed);
    return { steps: counted, solved: n, goal: DAILY_GOAL, pct: Math.min(100, Math.round(100 * counted / DAILY_GOAL)), done: sv >= sNeed && pr >= pNeed, split: true,
      survey: sv, surveyNeed: sNeed, surveyLeft: Math.max(0, sNeed - sv), surveyDone: sv >= sNeed,
      practice: pr, practiceNeed: pNeed, practiceLeft: Math.max(0, pNeed - pr), practiceDone: pr >= pNeed,
      // where the next counted step has to come from: once practice's half is full, only Survey steps move the goal
      next: sv >= sNeed && pr >= pNeed ? 'bonus' : pr >= pNeed ? 'survey' : sv >= sNeed ? 'practice' : (sv < pr ? 'survey' : 'practice') };
  }

  // ---------- 1 AM nudge (one per night, tap past it) ----------
  function nightKey(today) { return today; } // 1–5 AM belongs to the calendar day it falls on
  function shouldNudge(fs, hour, today) { return hour >= NUDGE_FROM && hour < NUDGE_TO && fs.nudgeNight !== nightKey(today); }
  function dismissNudge(fs, today) { fs.nudgeNight = nightKey(today); }

  // ---------- topic choice inside a fight (spaced review first, then weakest) ----------
  function pickTopic(S, opp, rng, today) {
    rng = rng || Math.random;
    var due = opp.topics.filter(function (t) { var ts = S.topics[t]; return ts && ts.seen > 0 && ts.due && ts.due <= today; });
    if (due.length && rng() < 0.5) return due[Math.floor(rng() * due.length)];
    var total = opp.weights.reduce(function (a, b) { return a + b; }, 0), x = rng() * total;
    for (var i = 0; i < opp.topics.length; i++) { x -= opp.weights[i]; if (x < 0) return opp.topics[i]; }
    return opp.topics[0];
  }
  function dueCount(S, opp, today) { return opp.topics.filter(function (t) { var ts = S.topics[t]; return ts && ts.seen > 0 && ts.due && ts.due <= today; }).length; }

  // ---------- daily Fight Card: 3 rounds ----------
  // Order (spec #8): chain rule, related rates, sign charts, optimization, L'Hôpital, limits from graphs, algebra under limits,
  // then integrals 5.1–5.4. The card walks a weighted cycle of that order (the four weakest topics come twice per cycle), with a
  // persisted cursor so each day picks up where the last card stopped. Spaced-review-due Opponents jump to the front.
  // Integrals arrive on the third card; from Dec 10 a card that still has no integrals win includes Riemann Rex (so 5.1–5.4 are
  // fought by Dec 12).
  var CARD_CYCLE = ['chain', 'relrates', 'signchart', 'optim', 'lhop', 'limgraph', 'limits', 'integrals', 'chain', 'relrates', 'signchart', 'optim'];
  function dayIndex(today) { var p = today.split('-').map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); }
  // the "next up" list used by the card and the arena: due first (in roster order), then the cycle from the cursor
  function recommend(S, today, n) {
    var fs = ensure(S), ok = playable().map(function (o) { return o.id; }), out = [];
    playable().forEach(function (o) { if (out.length < n && dueCount(S, o, today) > 0) out.push(o.id); });
    var cyc = CARD_CYCLE.filter(function (id) { return ok.indexOf(id) >= 0; }), used = 0, c = (fs.cardCursor || 0) % (cyc.length || 1);
    for (var k = 0; k < cyc.length && out.length < n; k++) { var id = cyc[(c + k) % cyc.length]; used = k + 1; if (out.indexOf(id) < 0) out.push(id); }
    if (today >= INTEGRALS_GUARD && today <= INTEGRALS_BY && !(fs.wins && fs.wins.integrals) && ok.indexOf('integrals') >= 0 && out.indexOf('integrals') < 0) out[n - 1] = 'integrals';
    return { ids: out, advance: used };
  }
  function dailyCard(S, today) {
    var fs = ensure(S);
    var valid = fs.card.rounds.length && fs.card.rounds.every(function (id) { return !!opponentById(id); });   // a save with a retired id gets a fresh card
    if (fs.card.date === today && valid) return fs.card;
    var rec = recommend(S, today, CARD_ROUNDS);
    fs.cardCursor = ((fs.cardCursor || 0) + rec.advance) % CARD_CYCLE.length;
    fs.card = { date: today, rounds: rec.ids, done: rec.ids.map(function () { return false; }) };
    return fs.card;
  }
  function nextCardRound(fs) { for (var i = 0; i < fs.card.rounds.length; i++) if (!fs.card.done[i]) return i; return -1; }

  // ---------- winning a round (you can't lose one; finishing it is the win) ----------
  function recordWin(fs, oppId, cardIdx) {
    var opp = opponentById(oppId), out = [];
    fs.wins[oppId] = (fs.wins[oppId] || 0) + 1; fs.totalWins = (fs.totalWins || 0) + 1;
    if (opp && fs.wins[oppId] === 1) {
      if (fs.moves.indexOf(opp.move.id) < 0) { fs.moves.push(opp.move.id); out.push({ kind: 'move', name: opp.move.name }); }
      if (fs.cosmetics.indexOf(opp.cosmetic.id) < 0) { fs.cosmetics.push(opp.cosmetic.id); out.push({ kind: 'cosmetic', name: opp.cosmetic.name }); }
    }
    if (typeof cardIdx === 'number' && cardIdx >= 0 && fs.card.rounds[cardIdx] === oppId && !fs.card.done[cardIdx]) {
      fs.card.done[cardIdx] = true;
      if (fs.card.done.every(Boolean)) { fs.cards = (fs.cards || 0) + 1; out.push({ kind: 'card', name: 'Fight Card complete' }); }
    }
    MILESTONES.forEach(function (m) {
      var hit = (m.wins && fs.totalWins >= m.wins) || (m.cards && fs.cards >= m.cards);
      if (hit && fs.cosmetics.indexOf(m.id) < 0) { fs.cosmetics.push(m.id); out.push({ kind: 'cosmetic', name: m.name }); }
    });
    return out;
  }

  return { DAILY_GOAL: DAILY_GOAL, ROUND_LEN: ROUND_LEN, CARD_ROUNDS: CARD_ROUNDS, ANIM_MAX_MS: ANIM_MAX_MS, OPPONENTS: OPPONENTS, MOCK_FINAL: MOCK_FINAL, MOCK_LEN: MOCK_LEN, MOCK_BLUEPRINT: MOCK_BLUEPRINT, mockTopics: mockTopics, mockCredit: mockCredit, mockScore: mockScore, recordMock: recordMock,
    BASE_MOVE: BASE_MOVE, LOOT_MOVES: LOOT_MOVES, LOOT_COSMETICS: LOOT_COSMETICS, MILESTONES: MILESTONES,
    hasContent: hasContent, opponentStatus: opponentStatus, opponentById: opponentById, playable: playable, allMoves: allMoves, allCosmetics: allCosmetics, moveById: moveById, cosmeticById: cosmeticById,
    defaultFight: defaultFight, ensure: ensure, look: look, classifyStep: classifyStep, looksComputed: looksComputed, annotate: annotate, isTimed: isTimed, windupMs: windupMs,
    itemFits: itemFits, gensFor: gensFor, CARD_CYCLE: CARD_CYCLE, recommend: recommend, BOSS_DAY: BOSS_DAY, FINAL_DAY: FINAL_DAY, INTEGRALS_BY: INTEGRALS_BY, BOSS_BELT: BOSS_BELT, isBossDay: isBossDay,
    styleRank: styleRank, onHit: onHit, onCorrect: onCorrect, lootChance: lootChance, rollLoot: rollLoot, countStep: countStep, goal: goal, surveySplit: surveySplit, SURVEY_FROM: SURVEY_FROM, SURVEY_SHARE: SURVEY_SHARE,
    shouldNudge: shouldNudge, dismissNudge: dismissNudge, pickTopic: pickTopic, dueCount: dueCount, dailyCard: dailyCard, nextCardRound: nextCardRound, recordWin: recordWin };
});
