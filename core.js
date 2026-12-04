/* MATH 138 study game — pure game logic (no DOM). UMD: browser global M138Core or require().
   Design rules encoded here (see README "Design rules"):
   - a wrong answer never costs progress, lives, or access;
   - being stuck lowers the level / offers an easier item; cruising advances to the next real topic;
   - rewards are cosmetic and deterministic (unlock by practice count, no chance);
   - the streak only counts days you showed up. It is forgiving: a free rest day each week, Streak Freezes earned every 5 days,
     a "mend" option after one missed day, and a long break only HALVES the count (never a shaming reset to 0);
   - hints cost a little XP (never progress); spaced review (1/2/4/7 days) is scheduled per topic;
   - the Dec 16 final-exam countdown switches the game to exam mode in the last week. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.M138Core = factory(root.M138);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  var SESSION_LEN = 10;                 // problems per session
  var SESSION_MS = 10 * 60 * 1000;      // soft cap: session ends at the next problem boundary after 10 min
  var HINT_COST = 2;                    // XP a hint costs (same number the step builder shows on the button)
  var STREAK_MOVES = 6;                 // steps (or single problems) that make a streak day
  var MEND_MOVES = 12;                  // a "mend run" after one missed day with no rest day/freeze left
  var INTERVALS = [1, 2, 4, 7];         // spaced-review gaps in days (compressed for the finals horizon)
  var LD_TOPICS = ['lim', 'liminf', 'power', 'prodquot', 'trig', 'chain', 'implicit', 'logder']; // depth-first "Limits & Differentiation" focus
  var FINAL_EXAM = { date: '2026-12-16', examFrom: '2026-12-09', label: 'Wed Dec 16, 3:15–5:45 PM ET · KUPF 104 (MATH 138-009)' };

  var THEMES = [
    { id: 'midnight', name: 'Midnight', need: 0 },
    { id: 'paper',    name: 'Paper',    need: 15 },
    { id: 'sunrise',  name: 'Sunrise',  need: 40 },
    { id: 'forest',   name: 'Forest',   need: 80 },
    { id: 'ocean',    name: 'Ocean',    need: 130 },
    { id: 'neon',     name: 'Neon',     need: 200 }
  ];
  var AVATARS = [
    { id: '🧮', need: 0 }, { id: '🦊', need: 25 }, { id: '🐙', need: 60 }, { id: '🚀', need: 110 }, { id: '🐉', need: 170 }, { id: '🦉', need: 250 }
  ];

  function defaultState() {
    return { v: 1, ver: 2, frontier: { calc: 0, disc: 0 }, topics: {}, introDone: { calc: false, disc: false },
      totals: { correct: 0, answered: 0, sessions: 0, sparks: 0, steps: 0, hints: 0 }, bestCombo: 0,
      streak: { count: 0, best: 0, last: null, restUsedWeek: null, freezes: 0, comeback: false },
      settings: { sound: false, theme: 'midnight', avatar: '🧮', track: 'calc', focus: 'ld', stage3d: false } };
  }
  function migrate(s) {
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    function merge(a, b) { Object.keys(b).forEach(function (k) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) { a[k] = merge(a[k] && typeof a[k] === 'object' ? a[k] : {}, b[k]); } else a[k] = b[k]; }); return a; }
    var old = !s.ver;                                     // saves from the first prototype: 'Log derivatives' was inserted after Implicit
    var out = merge(d, s);
    if (old) { if ((out.frontier.calc || 0) >= 7) out.frontier.calc++; if (out.settings.focus === 'auto') out.settings.focus = 'ld'; }
    out.ver = 2;
    return out;
  }
  function topicState(state, id) {
    if (!state.topics[id]) state.topics[id] = { lvl: 1, clean: 0, wrong: 0, seen: 0, correct: 0, mastered: false, box: 0, due: null };
    return state.topics[id];
  }
  function trackTopics(track) { return E.TOPICS.filter(function (t) { return t.track === track; }); }

  // ---- dates ----
  function dayNum(s) { var p = s.split('-').map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); }
  function addDays(s, n) { var d = new Date((dayNum(s) + n) * 86400000); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }

  // topics seen before whose review date has arrived, most overdue first
  function dueTopics(state, track, today, onlyIds) {
    if (!today) return [];
    return trackTopics(track).filter(function (t) { var ts = state.topics[t.id]; return ts && ts.seen > 0 && ts.due && ts.due <= today && (!onlyIds || onlyIds.indexOf(t.id) >= 0); })
      .map(function (t) { return { id: t.id, late: dayNum(today) - dayNum(state.topics[t.id].due) }; }).sort(function (a, b) { return b.late - a.late; });
  }
  // Which topic to practice next. focus 'ld' = depth-first on Limits & Differentiation (the final-exam core);
  // 'auto' = follow the class frontier; any other id = that topic. Due reviews (1/2/4/7 days) are mixed in.
  function pickTopic(state, track, rnd, focus, today) {
    var list = trackTopics(track);
    if (focus && focus !== 'auto' && focus !== 'ld') { var f0 = list.filter(function (t) { return t.id === focus; })[0]; if (f0) return f0.id; }
    if (focus === 'ld' && track === 'calc') {
      var due = dueTopics(state, track, today, LD_TOPICS);
      if (due.length && rnd() < 0.45) return due[0].id;
      var open = LD_TOPICS.filter(function (id) { return !topicState(state, id).mastered; });
      if (!open.length) open = LD_TOPICS;
      if (open.length > 1 && rnd() < 0.3) { var weak = open.slice().sort(function (a, b) { var A = topicState(state, a), B = topicState(state, b); return (A.correct + 1) / (A.seen + 2) - (B.correct + 1) / (B.seen + 2) + (rnd() - 0.5) * 0.2; }); return weak[0]; }
      return open[0];
    }
    var f = Math.min(state.frontier[track] || 0, list.length - 1);
    var dueAuto = dueTopics(state, track, today).filter(function (d) { return d.id !== list[f].id; });
    if (dueAuto.length && rnd() < 0.3) return dueAuto[0].id;
    if (f > 0 && rnd() < 0.3) {
      var earlier = list.slice(0, f).map(function (t) { var ts = topicState(state, t.id); return { id: t.id, score: (ts.correct + 1) / (ts.seen + 2) + rnd() * 0.15 }; });
      earlier.sort(function (a, b) { return a.score - b.score; });
      return earlier[0].id;
    }
    return list[f].id;
  }
  // Survey Rehearsal (final-style mixed set): cycles the Limits & Differentiation topics in a shuffled order
  function rehearsalTopic(rnd, i, seq) {
    if (!seq.length) { var a = LD_TOPICS.slice(); for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)); var t = a[k]; a[k] = a[j]; a[j] = t; } a.forEach(function (x) { seq.push(x); }); }
    return seq[i % seq.length];
  }
  function levelFor(state, id) { return topicState(state, id).lvl; }

  // result: {solved, wrongCount, usedHint, revealed, hints?, stuckWrong?, xp?, mult?, today?}
  //   stuckWrong: wrong tries on the worst single step (guided problems); xp: XP already computed per step; mult: comeback multiplier
  function recordResult(state, topicId, result, combo) {
    var t = topicState(state, topicId), ev = [];
    var track = E.topicById(topicId).track, list = trackTopics(track);
    t.seen++; state.totals.answered++;
    var clean = result.solved && !result.revealed && result.wrongCount === 0 && !result.usedHint;
    var stuckWrong = result.stuckWrong !== undefined ? result.stuckWrong : result.wrongCount;
    if (result.solved && !result.revealed) { t.correct++; state.totals.correct++; }
    state.totals.hints = (state.totals.hints || 0) + (result.hints || 0);
    if (clean) {
      t.clean++; t.wrong = 0;
      if (t.clean >= 2) {
        t.clean = 0;
        if (t.lvl < 3) { t.lvl++; ev.push({ type: 'levelup', topic: topicId, lvl: t.lvl }); }
        else {
          t.mastered = true;
          var idx = list.map(function (x) { return x.id; }).indexOf(topicId);
          if (idx === (state.frontier[track] || 0) && idx < list.length - 1) { state.frontier[track] = idx + 1; ev.push({ type: 'advance', from: topicId, to: list[idx + 1].id }); }
        }
      }
    } else if (result.revealed || stuckWrong >= 2) {
      t.clean = 0; t.wrong++;
      if (t.wrong >= 2 && t.lvl > 1) { t.lvl--; t.wrong = 0; ev.push({ type: 'easier', topic: topicId, lvl: t.lvl }); }
    } else { t.clean = 0; }
    // spaced review: clean → longer gap; stuck → back to tomorrow; otherwise hold
    if (result.today) {
      if (clean) t.box = Math.min(INTERVALS.length - 1, (t.box || 0) + 1);
      else if (result.revealed || stuckWrong >= 2) t.box = 0;
      t.due = addDays(result.today, INTERVALS[t.box || 0]);
    }
    var sparks = Math.round((result.xp !== undefined ? result.xp : sparksFor(result, clean, combo)) * (result.mult || 1));
    state.totals.sparks += sparks;
    return { events: ev, sparks: sparks, clean: clean };
  }
  // XP for a single (non-guided) problem; hints cost HINT_COST each, wrong tries are free
  function sparksFor(result, clean, combo) {
    if (clean) return 10 + 2 * Math.min(combo || 0, 5);
    if (result.solved && !result.revealed) return Math.max(2, 6 - HINT_COST * (result.hints || 0));
    return 2; // showing up and trying always earns something
  }
  // XP for one step of a guided problem: {revealed, hints, wrong}; clean steps build combo; each hint costs HINT_COST (floor 2)
  function stepXP(res, combo) {
    if (res.revealed) return 1;
    if (!res.wrong && !res.hints) return 6 + Math.min(combo || 0, 5);
    return Math.max(2, 6 - HINT_COST * (res.hints || 0));
  }
  function nextCombo(combo, clean) { return clean ? combo + 1 : 0; }

  // ---- cosmetics (unlocked purely by practice count) ----
  function unlocked(list, correct) { return list.filter(function (x) { return correct >= x.need; }); }
  function nextUnlock(correct) {
    var all = THEMES.map(function (x) { return { kind: 'theme', name: x.name, need: x.need }; })
      .concat(AVATARS.map(function (x) { return { kind: 'avatar', name: x.id, need: x.need }; }))
      .filter(function (x) { return x.need > correct; }).sort(function (a, b) { return a.need - b.need; });
    return all[0] ? { kind: all[0].kind, name: all[0].name, remaining: all[0].need - correct } : null;
  }

  // ---- streak: forgiving. A day counts after STREAK_MOVES steps. Cover for a missed day, in order:
  //      1) the free weekly rest day, 2) a Streak Freeze (earned every 5 streak days, max 2), 3) a "mend run" (double steps that day).
  //      A longer break halves the count (min 1), keeps the best, and grants a 2x-XP comeback session. ----
  function weekKey(s) { var n = dayNum(s); var dow = ((n + 3) % 7); return String(n - dow); } // Monday-based week id
  function restAvailable(state, today) { return state.streak.restUsedWeek !== weekKey(today); }
  function gapOf(state, today) { return dayNum(today) - dayNum(state.streak.last); }
  function displayStreak(state, today) {
    var st = state.streak; if (!st.last) return 0;
    var gap = gapOf(state, today);
    if (gap <= 1) return st.count;
    if (gap === 2 && restAvailable(state, today)) return st.count;
    if (gap >= 2 && (st.freezes || 0) >= gap - 1) return st.count;
    return 0;
  }
  // how many steps today needs, and whether this would be a mend run
  function streakNeed(state, today) {
    var st = state.streak;
    if (!st.last || st.count < 3) return { need: STREAK_MOVES, mend: false };
    var gap = gapOf(state, today);
    if (gap === 2 && !restAvailable(state, today) && (st.freezes || 0) < 1) return { need: MEND_MOVES, mend: true };
    return { need: STREAK_MOVES, mend: false };
  }
  function streakStatus(state, today) {
    var st = state.streak, n = displayStreak(state, today), sn = streakNeed(state, today), gap = st.last ? gapOf(state, today) : 0;
    var covered = st.last && gap >= 2 && n > 0;
    return { count: n, best: st.best, freezes: st.freezes || 0, restAvail: restAvailable(state, today), mend: sn.mend, need: sn.need, covered: !!covered,
      broken: !!st.last && n === 0 && !sn.mend && gap >= 2, comeback: !!st.comeback, doneToday: st.last === today };
  }
  // call once when the player has done enough steps today (STREAK_MOVES, or MEND_MOVES for a mend run). opts.mended = the mend run was completed.
  function touchStreak(state, today, opts) {
    var st = state.streak, msg = '', before = st.count;
    st.freezes = st.freezes || 0;
    if (!st.last) { st.count = 1; msg = 'Streak started!'; }
    else {
      var gap = gapOf(state, today);
      if (gap <= 0) { return { msg: '', changed: false }; }
      if (gap === 1) { st.count++; msg = 'Streak: ' + st.count + ' days'; }
      else if (gap === 2 && restAvailable(state, today)) { st.count++; st.restUsedWeek = weekKey(today); msg = 'You skipped a day — your free rest day kept the streak going.'; }
      else if (gap >= 2 && st.freezes >= gap - 1) { st.freezes -= (gap - 1); st.count++; msg = 'A Streak Freeze covered ' + (gap - 1) + ' missed day' + (gap - 1 > 1 ? 's' : '') + '. Streak: ' + st.count + ' days.'; }
      else if (gap === 2 && opts && opts.mended) { st.count++; msg = 'Mend run complete — yesterday is covered. Streak: ' + st.count + ' days.'; }
      else {
        st.count = Math.max(1, Math.floor(before / 2));
        if (before >= 3) { st.comeback = true; msg = 'Welcome back! Your streak is now ' + st.count + ' (best ' + st.best + ' stays on the board). Your next session earns 2× XP.'; }
        else msg = 'Fresh start — welcome back! (Your best streak of ' + st.best + ' is still on the board.)';
      }
    }
    st.last = today; if (st.count > st.best) st.best = st.count;
    if (st.count > before && st.count % 5 === 0 && st.freezes < 2) { st.freezes++; msg += ' 🧊 You earned a Streak Freeze.'; }
    return { msg: msg, changed: true };
  }

  // ---- final exam countdown ----
  function examInfo(today) {
    var left = dayNum(FINAL_EXAM.date) - dayNum(today);
    return { daysLeft: left, done: left < 0, today: left === 0, examMode: left <= dayNum(FINAL_EXAM.date) - dayNum(FINAL_EXAM.examFrom) && left >= 0, label: FINAL_EXAM.label, date: FINAL_EXAM.date,
      readingDays: left === 1 || left === 2 };
  }

  // ---- session pacing ----
  function sessionOver(done, elapsedMs) { return done >= SESSION_LEN || (done >= 5 && elapsedMs >= SESSION_MS); }
  function isLate(hour) { return hour >= 23 || hour < 5; }

  return { SESSION_LEN: SESSION_LEN, SESSION_MS: SESSION_MS, THEMES: THEMES, AVATARS: AVATARS, defaultState: defaultState, migrate: migrate, topicState: topicState,
    trackTopics: trackTopics, pickTopic: pickTopic, levelFor: levelFor, recordResult: recordResult, sparksFor: sparksFor, nextCombo: nextCombo,
    unlocked: unlocked, nextUnlock: nextUnlock, dayNum: dayNum, addDays: addDays, weekKey: weekKey, restAvailable: restAvailable, displayStreak: displayStreak,
    touchStreak: touchStreak, streakNeed: streakNeed, streakStatus: streakStatus, sessionOver: sessionOver, isLate: isLate,
    HINT_COST: HINT_COST, STREAK_MOVES: STREAK_MOVES, MEND_MOVES: MEND_MOVES, INTERVALS: INTERVALS, LD_TOPICS: LD_TOPICS, FINAL_EXAM: FINAL_EXAM,
    stepXP: stepXP, dueTopics: dueTopics, rehearsalTopic: rehearsalTopic, examInfo: examInfo };
});
