/* MATH 138 Feed — pure logic (no DOM). UMD: browser global M138FeedCore, or require() in node (tests).
   Settled with the student (Idea Grill, Dec 4 2026): one short problem per Clip; Skip is free and you can swipe back; the next swipe is
   NEVER locked behind a right answer; serve more of the problem types he misses most; maximise solved steps per session (Session Score),
   not minutes; when it is late, he is lying down, or he is on a miss streak, switch to shorter clips and easier wins.
   Progress and the streak are shared with the fight game through its own save (localStorage 'm138game.v1') and its own rule code (core.js, fight.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.M138FeedCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KEY_FEED = 'm138feed.v1', KEY_GAME = 'm138game.v1';
  // Weak-spot prior from weakness-summary.md (ranked by points lost on Exams 1–2 and Quizzes 2–9). 1 = weakest.
  var PRIOR = { chain: 1.0, relrates: 0.95, maxmin: 0.9, logder: 0.85, optim: 0.85, shapes: 0.8, lhop: 0.8, lim: 0.7, prodquot: 0.6, posvel: 0.55, implicit: 0.55,
    liminf: 0.45, trig: 0.5, riemann: 0.5, defint: 0.5, antider: 0.45 };
  var W = { base: 0.25, miss: 4, due: 0.5 };                 // weight = base + prior + 4·missRate² (+0.5 if due for spaced review)
  var EASY = { lateFrom: 23, lateTo: 5, missStreak: 3, recover: 2, slowAfterMin: 45, slowFactor: 1.6, lyingHoldMs: 4000 };
  var REVIEW_GAP = 4;                                       // a skipped clip comes back after 4 other clips
  var IDLE_NEW_SESSION_MS = 30 * 60000;
  var LOW_BATTERY = 0.2;

  // ---------------- feed save ----------------
  // settings.scene3d: the "3D scenes" switch (on by default; the scene falls back to 2D by itself when WebGL is missing or fails)
  function defaultFeed() { return { v: 1, topics: {}, seen: {}, motion: { asked: false, allowed: false }, totals: { solvedSteps: 0, clips: 0, skips: 0, bestSession: 0 }, settings: { scene3d: true }, session: null }; }
  function migrateFeed(x) {
    var d = defaultFeed(); if (!x || typeof x !== 'object' || x.v !== 1) return d;
    Object.keys(d).forEach(function (k) { if (x[k] === undefined) x[k] = d[k]; });
    Object.keys(d.totals).forEach(function (k) { if (x.totals[k] === undefined) x.totals[k] = 0; });
    if (!x.settings || typeof x.settings !== 'object') x.settings = { scene3d: true };
    if (typeof x.settings.scene3d !== 'boolean') x.settings.scene3d = true;
    return x;
  }
  function topicStat(fs, t) { return fs.topics[t] || (fs.topics[t] = { steps: 0, misses: 0, skips: 0, done: 0 }); }

  // ---------------- personalization: transparent topic weights ----------------
  // attempts/misses blend the feed's own step log with the shared game save (S.topics[t].seen / correct, counted in problems).
  function topicWeights(fs, S, topics, opts) {
    opts = opts || {}; var today = opts.today;
    return topics.map(function (t) {
      var f = fs.topics[t] || { steps: 0, misses: 0 }, g = (S && S.topics && S.topics[t]) || null;
      var attempts = f.steps + (g ? g.seen : 0), misses = f.misses + (g ? Math.max(0, g.seen - g.correct) : 0);
      var missRate = (misses + 1) / (attempts + 2);       // Laplace: a topic you have never tried starts at 0.5
      var due = !!(g && g.seen > 0 && g.due && today && g.due <= today);
      var prior = PRIOR[t] !== undefined ? PRIOR[t] : 0.4;
      var raw = W.base + prior + W.miss * missRate * missRate + (due ? W.due : 0);
      return { topic: t, prior: prior, attempts: attempts, misses: misses, missRate: missRate, due: due, raw: raw, weight: opts.easy ? Math.sqrt(raw) : raw };
    });
  }
  function weightedPick(items, rng) {
    var tot = items.reduce(function (a, x) { return a + x.weight; }, 0), r = rng() * tot;
    for (var i = 0; i < items.length; i++) { r -= items[i].weight; if (r < 0) return items[i]; }
    return items[items.length - 1];
  }

  // ---------------- signals → easy mode ----------------
  function isLate(hour) { return hour >= EASY.lateFrom || hour < EASY.lateTo; }
  // Phone upright in a hand while sitting: beta ≈ 30–80°. Lying on your back holding it overhead: |beta| small. On your side: |gamma| large.
  function lyingPose(beta, gamma) {
    if (typeof beta !== 'number' || typeof gamma !== 'number') return false;
    return Math.abs(beta) < 20 || (Math.abs(gamma) > 55 && Math.abs(beta) < 50);
  }
  function newSignals() { return { missStreak: 0, correctStreak: 0, rescue: false, speeds: [], lying: false, lyingSince: null, battery: null, motion: 'unknown' }; }
  function noteOrientation(sig, beta, gamma, now) {
    var pose = lyingPose(beta, gamma);
    if (!pose) { sig.lyingSince = null; sig.lying = false; return sig.lying; }
    if (sig.lyingSince === null) sig.lyingSince = now;
    sig.lying = now - sig.lyingSince >= EASY.lyingHoldMs;     // must hold the pose a few seconds (ignores a quick tilt)
    return sig.lying;
  }
  function median(a) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function slowing(sig, sessMin) {
    if (sessMin < EASY.slowAfterMin || sig.speeds.length < 15) return false;
    return median(sig.speeds.slice(-5)) > EASY.slowFactor * median(sig.speeds.slice(0, 10));
  }
  function easyMode(sess, now, hour) {
    var sig = sess.sig, why = [];
    if (isLate(hour)) why.push('late night');
    if (sig.lying) why.push('lying down');
    if (sig.rescue) why.push('miss streak');
    if (slowing(sig, sessionMinutes(sess, now))) why.push('answers slowing down');
    return { on: why.length > 0, reasons: why };
  }
  function lite(sig) { return !!(sig.battery && typeof sig.battery.level === 'number' && sig.battery.level <= LOW_BATTERY && !sig.battery.charging); }

  // ---------------- device signals: feature-detected, injectable for tests, never sent anywhere ----------------
  // Battery: navigator.getBattery() exists in Chrome/Android, NOT in iOS Safari or Firefox → 'unsupported', and the feed just
  // never goes "lite". A rejected promise (permissions policy) is also 'unsupported'. onChange gets {level, charging}.
  function watchBattery(nav, onChange) {
    if (!nav || typeof nav.getBattery !== 'function') return Promise.resolve('unsupported');
    var p; try { p = nav.getBattery(); } catch (e) { return Promise.resolve('unsupported'); }
    if (!p || typeof p.then !== 'function') return Promise.resolve('unsupported');
    return p.then(function (b) {
      if (!b || typeof b.level !== 'number') return 'unsupported';
      function up() { onChange({ level: b.level, charging: !!b.charging }); }
      up(); if (b.addEventListener) { b.addEventListener('levelchange', up); b.addEventListener('chargingchange', up); }
      return 'on';
    }, function () { return 'unsupported'; });
  }
  // Tilt (lying down): 'none' = no DeviceOrientationEvent (desktop Firefox, old browsers): never ask.
  // 'prompt' = iOS 13+ Safari: DeviceOrientationEvent.requestPermission() must run inside a user tap. 'auto' = Android/Chrome: no prompt.
  function motionSupport(win) {
    var D = win && win.DeviceOrientationEvent;
    if (!D) return 'none';
    return typeof D.requestPermission === 'function' ? 'prompt' : 'auto';
  }
  // Call ONLY from a tap handler (iOS rejects a prompt that is not a user gesture). Resolves 'granted' | 'denied' | 'unsupported'.
  function requestMotion(win) {
    var kind = motionSupport(win);
    if (kind === 'none') return Promise.resolve('unsupported');
    if (kind === 'auto') return Promise.resolve('granted');
    var p; try { p = win.DeviceOrientationEvent.requestPermission(); } catch (e) { return Promise.resolve('denied'); }
    return Promise.resolve(p).then(function (st) { return st === 'granted' ? 'granted' : 'denied'; }, function () { return 'denied'; });
  }
  // Feed one orientation reading in; ignores events with no sensor data (desktop Chrome fires beta = null).
  function onOrientation(sig, e, now) {
    if (!e || typeof e.beta !== 'number' || typeof e.gamma !== 'number') return null;
    sig.motion = 'on'; var was = sig.lying; noteOrientation(sig, e.beta, e.gamma, now); return was !== sig.lying;
  }
  // Everything the "Why this Clip?" panel shows about the signals right now.
  function signalSummary(sess, fs, now, hour) {
    var sig = sess.sig, em = easyMode(sess, now, hour);
    return { hour: hour, late: isLate(hour), sessionMin: sessionMinutes(sess, now), missStreak: sig.missStreak, rescue: !!sig.rescue,
      recentMs: median(sig.speeds.slice(-5)), firstMs: median(sig.speeds.slice(0, 10)), slowing: slowing(sig, sessionMinutes(sess, now)),
      tilt: !fs.motion.allowed ? 'off' : sig.lying ? 'lying down' : sig.motion === 'on' ? 'upright' : 'waiting for sensor',
      battery: sig.battery ? Math.round(sig.battery.level * 100) + '%' + (sig.battery.charging ? ' charging' : '') : 'not available', lite: lite(sig), easy: em };
  }

  // ---------------- session + feed navigation ----------------
  function newSession(now) { return { start: now, last: now, history: [], idx: -1, progress: {}, skipped: [], solvedSteps: 0, combo: 0, bestCombo: 0, clipsDone: 0, picks: {}, sig: newSignals() }; }
  function resumeOrNew(fs, now) {
    var s = fs.session;
    if (s && s.history && now - (s.last || 0) < IDLE_NEW_SESSION_MS) { s.sig = Object.assign(newSignals(), s.sig || {}); s.sig.lying = false; s.sig.lyingSince = null; return s; }
    if (s && s.solvedSteps > (fs.totals.bestSession || 0)) fs.totals.bestSession = s.solvedSteps;
    return (fs.session = newSession(now));
  }
  function sessionMinutes(sess, now) { return (now - sess.start) / 60000; }
  function progressOf(sess, clip) {
    var p = sess.progress[clip.id];
    if (!p) p = sess.progress[clip.id] = { si: 0, ss: clip.problem.steps.map(function () { return { wrong: 0, hints: 0, revealed: false, done: false, input: null }; }), done: false, startedAt: null, shownAt: null, xp: 0 };
    return p;
  }
  var OFFICIAL_BONUS = 0.75;
  function played(sess, id) { return sess.history.indexOf(id) >= 0; }
  function currentId(sess) { return sess.idx >= 0 ? sess.history[sess.idx] : null; }
  function candidatePool(clips, sess, easy) {
    var played = {}; sess.history.forEach(function (id) { played[id] = 1; });
    var pool = clips.filter(function (c) { return c.verified && !played[c.id]; });
    if (!pool.length) { var recent = {}; sess.history.slice(-6).forEach(function (id) { recent[id] = 1; }); pool = clips.filter(function (c) { return c.verified && !recent[c.id]; }); }
    if (!pool.length) pool = clips.filter(function (c) { return c.verified; });
    if (easy) {
      var e1 = pool.filter(function (c) { return c.short && c.level === 1; });
      if (e1.length >= 3) return e1;
      var e2 = pool.filter(function (c) { return c.short; });
      if (e2.length >= 3) return e2;
      var byLen = pool.slice().sort(function (a, b) { return a.problem.steps.length - b.problem.steps.length || a.level - b.level; });
      return byLen.slice(0, Math.max(3, Math.ceil(byLen.length / 3)));
    }
    return pool;
  }
  // ctx: { easy: bool, today, rng }
  function pickNext(clips, sess, fs, S, ctx) {
    var rng = ctx.rng || Math.random, byId = indexClips(clips);
    // 1) a skipped clip comes back for review once a few others have gone by
    for (var i = 0; i < sess.skipped.length; i++) {
      var sk = sess.skipped[i], c0 = byId[sk.id], p0 = sess.progress[sk.id];
      if (c0 && !(p0 && p0.done) && sess.history.length - sk.at >= REVIEW_GAP && (!ctx.easy || c0.short)) { sess.skipped.splice(i, 1); return { id: sk.id, reason: 'review', weights: null }; }
    }
    // scripted first success: every session opens on a short level-1 clip (patterns.md "Use": first wins are solvable)
    var warm = sess.history.length === 0;
    var pool = candidatePool(clips, sess, ctx.easy || warm), cur = byId[currentId(sess)];
    if (cur) {                                                     // vary the World every swipe
      var other = pool.filter(function (c) { return c.world !== cur.world; });
      // every unplayed clip left is in this World: take one from another World again (not one of the last 6)
      if (!other.length) other = candidatePool(clips, { history: sess.history.slice(-6) }, ctx.easy || warm).filter(function (c) { return c.world !== cur.world; });
      if (other.length) pool = other;
      // near the end of the bank one World can hold half of the clips still unplayed: serve that World now, so the
      // last clips never have to repeat a World (only kicks in when it is needed; the topic weights decide otherwise)
      var cnt = {}, R = 0; pool.forEach(function (c) { if (!played(sess, c.id)) { cnt[c.world] = (cnt[c.world] || 0) + 1; R++; } });
      var big = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
      if (big && R > 1 && 2 * cnt[big] >= R) pool = pool.filter(function (c) { return c.world === big; });
    }
    var topics = []; pool.forEach(function (c) { if (topics.indexOf(c.topic) < 0) topics.push(c.topic); });
    var ws = topicWeights(fs, S, topics, { easy: ctx.easy, today: ctx.today }), t = weightedPick(ws, rng).topic;
    var target = ctx.easy || warm ? 1 : Math.max(1, Math.min(3, (S && S.topics && S.topics[t] && S.topics[t].lvl) || 1));
    var inT = pool.filter(function (c) { return c.topic === t; }), best = null, bs = Infinity;
    // inside the topic: the right level, not seen yet, and his own graded exam / quiz problems first (they name his real slips)
    inT.forEach(function (c) { var sc = Math.abs(c.level - target) * 2 + ((fs.seen[c.id] && fs.seen[c.id].n) || 0) + rng() * 0.5 - (c.bank && c.bank.source === 'official' ? OFFICIAL_BONUS : 0); if (sc < bs) { bs = sc; best = c; } });
    return { id: best.id, reason: warm ? 'warmup' : ctx.easy ? 'easy' : 'weak', weights: ws, topic: t };
  }
  var idxCache = { clips: null, map: null };
  function indexClips(clips) { if (idxCache.clips !== clips) { var m = {}; clips.forEach(function (c) { m[c.id] = c; }); idxCache = { clips: clips, map: m }; } return idxCache.map; }
  // Swipe forward. NEVER checks whether the current clip is solved: an unfinished clip just becomes a free Skip.
  function next(clips, sess, fs, S, ctx) {
    var byId = indexClips(clips), curId = currentId(sess), info = null;
    if (curId) {
      var p = sess.progress[curId];
      if (!p || !p.done) {
        if (!sess.skipped.some(function (s) { return s.id === curId; })) { sess.skipped.push({ id: curId, at: sess.history.length }); fs.totals.skips++; topicStat(fs, byId[curId] ? byId[curId].topic : 'x').skips++; }
      }
    }
    if (sess.idx < sess.history.length - 1) { sess.idx++; info = { id: sess.history[sess.idx], reason: 'forward' }; }
    else { info = pickNext(clips, sess, fs, S, ctx); sess.history.push(info.id); sess.idx = sess.history.length - 1; logPick(sess, info); }
    var sn = fs.seen[info.id] = fs.seen[info.id] || { n: 0, last: 0, solved: 0 }; sn.n++; sn.last = ctx.now || 0;
    sess.last = ctx.now || sess.last;
    return info;
  }
  // Swipe back: always allowed, restores the clip exactly where you left it (its progress lives in sess.progress).
  function back(sess) { if (sess.idx > 0) sess.idx--; return currentId(sess); }
  // Lock in what comes next while the cliffhanger is on screen (so the teaser names the real next clip).
  function peekNext(clips, sess, fs, S, ctx) {
    if (sess.idx < sess.history.length - 1) return sess.history[sess.idx + 1];
    var info = pickNext(clips, sess, fs, S, ctx); sess.history.push(info.id); logPick(sess, info); return info.id;
  }
  // Keep the real odds behind each pick, so "Why this Clip?" shows the weights that chose THIS clip (not a recomputation).
  function logPick(sess, info) {
    var odds = null;
    if (info.weights) { var tot = info.weights.reduce(function (a, w) { return a + w.weight; }, 0); odds = info.weights.map(function (w) { return { topic: w.topic, weight: +w.weight.toFixed(4), share: +(w.weight / tot).toFixed(4), missRate: +w.missRate.toFixed(4), attempts: w.attempts, misses: w.misses, prior: w.prior, due: w.due }; }); }
    sess.picks = sess.picks || {};
    sess.picks[info.id] = { reason: info.reason, topic: info.topic || null, odds: odds };
    var keys = Object.keys(sess.picks); if (keys.length > 30) keys.slice(0, keys.length - 30).forEach(function (k) { delete sess.picks[k]; });
  }
  function pickInfo(sess, id) { return (sess.picks && sess.picks[id]) || null; }

  // ---------------- answering inside a clip ----------------
  // deps.ST: the step engine (checkStep / stepNote). Returns what the UI needs; never blocks anything.
  function answer(sess, fs, clip, input, deps, now) {
    var p = progressOf(sess, clip); if (p.done) return { already: true };
    var step = clip.problem.steps[p.si], ss = p.ss[p.si], sig = sess.sig;
    var ok = deps.ST.checkStep(step, input);
    ss.input = input; sess.last = now;
    if (!ok) {
      ss.wrong++; sig.missStreak++; sig.correctStreak = 0; sess.combo = 0;
      if (sig.missStreak >= EASY.missStreak) sig.rescue = true;
      return { correct: false, note: deps.ST.stepNote(step, input) || '', missStreak: sig.missStreak };
    }
    var ms = p.shownAt ? now - p.shownAt : 0; if (ms > 0 && ms < 15 * 60000) sig.speeds.push(ms);
    sig.missStreak = 0; sig.correctStreak++; if (sig.rescue && sig.correctStreak >= EASY.recover) sig.rescue = false;
    return finishStep(sess, fs, clip, p, false, now);
  }
  function reveal(sess, fs, clip, now) {
    var p = progressOf(sess, clip); if (p.done) return { already: true };
    sess.sig.correctStreak = 0; sess.combo = 0;
    return finishStep(sess, fs, clip, p, true, now);
  }
  function hint(sess, clip) {
    var p = progressOf(sess, clip); if (p.done) return null;
    var step = clip.problem.steps[p.si], ss = p.ss[p.si], hs = step.hints || [];
    if (ss.hints >= hs.length) return null;
    return hs[ss.hints++];
  }
  function finishStep(sess, fs, clip, p, revealed, now) {
    var ss = p.ss[p.si], ts = topicStat(fs, clip.topic), clean = !revealed && !ss.wrong && !ss.hints;
    ss.done = true; ss.revealed = revealed;
    ts.steps++; if (revealed || ss.wrong) ts.misses++;
    if (!revealed) { sess.solvedSteps++; fs.totals.solvedSteps++; if (sess.solvedSteps > fs.totals.bestSession) fs.totals.bestSession = sess.solvedSteps; }
    if (clean) { sess.combo++; sess.bestCombo = Math.max(sess.bestCombo, sess.combo); } else sess.combo = 0;
    var payoff = clip.beats.payoffs[p.si], stepIndex = p.si;
    p.si++; p.shownAt = now;
    var finished = p.si >= clip.problem.steps.length;
    if (finished) { p.done = true; sess.clipsDone++; fs.totals.clips++; ts.done++; var sn = fs.seen[clip.id]; if (sn) sn.solved++; }
    return { correct: !revealed, revealed: revealed, clean: clean, step: stepIndex, payoff: revealed ? null : payoff, finished: finished, finale: finished ? clip.beats.finale : null };
  }
  function problemResult(clip, p, C) {        // the game's recordResult() shape, from per-step state
    var rev = 0, wrong = 0, hints = 0, maxWrong = 0, xp = 0, combo = 0;
    p.ss.forEach(function (s) { if (s.revealed) rev++; wrong += s.wrong; hints += s.hints; maxWrong = Math.max(maxWrong, s.wrong);
      xp += C ? C.stepXP({ revealed: s.revealed, hints: s.hints, wrong: s.wrong }, combo) : 0; combo = (!s.revealed && !s.wrong && !s.hints) ? combo + 1 : 0; });
    return { solved: rev < 2, revealed: rev >= 2, wrongCount: wrong, usedHint: hints > 0, hints: hints, stuckWrong: maxWrong, xp: xp };
  }

  // ---------------- shared save (the fight game's state + rules) ----------------
  function readJSON(storage, key) { try { var raw = storage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  function loadShared(storage, C, FG) { var S = C.migrate(readJSON(storage, KEY_GAME)); FG.ensure(S); return S; }
  function saveShared(storage, S) { try { storage.setItem(KEY_GAME, JSON.stringify(S)); return true; } catch (e) { return false; } }
  function loadFeed(storage) { return migrateFeed(readJSON(storage, KEY_FEED)); }
  function saveFeed(storage, fs) { try { storage.setItem(KEY_FEED, JSON.stringify(fs)); return true; } catch (e) { return false; } }
  // one solved step: same bookkeeping as the game's finishStep() (totals.steps, the 150-step daily goal, the forgiving streak)
  function sharedStepSolved(S, today, C, FG) {
    S.totals.steps = (S.totals.steps || 0) + 1;
    FG.countStep(S.fight, today);
    var g = FG.goal(S.fight, today), need = C.streakNeed(S, today), msg = '';
    if (S.streak.last !== today && g.steps >= need.need) msg = C.touchStreak(S, today, { mended: need.mend }).msg;
    return { goal: g, streakMsg: msg };
  }
  function sharedStepRevealed(S) { S.totals.steps = (S.totals.steps || 0) + 1; }
  function sharedClipDone(S, clip, p, today, C, combo) {
    var r = problemResult(clip, p, C); r.today = today;
    return C.recordResult(S, clip.topic, r, combo || 0);
  }

  return { KEY_FEED: KEY_FEED, KEY_GAME: KEY_GAME, IDLE_NEW_SESSION_MS: IDLE_NEW_SESSION_MS, PRIOR: PRIOR, WEIGHTS: W, EASY: EASY, REVIEW_GAP: REVIEW_GAP, LOW_BATTERY: LOW_BATTERY,
    defaultFeed: defaultFeed, migrateFeed: migrateFeed, topicWeights: topicWeights, weightedPick: weightedPick,
    isLate: isLate, lyingPose: lyingPose, newSignals: newSignals, noteOrientation: noteOrientation, easyMode: easyMode, lite: lite, median: median,
    watchBattery: watchBattery, motionSupport: motionSupport, requestMotion: requestMotion, onOrientation: onOrientation, signalSummary: signalSummary, pickInfo: pickInfo, slowing: slowing,
    newSession: newSession, resumeOrNew: resumeOrNew, sessionMinutes: sessionMinutes, progressOf: progressOf, currentId: currentId, candidatePool: candidatePool,
    pickNext: pickNext, next: next, back: back, peekNext: peekNext, answer: answer, reveal: reveal, hint: hint, problemResult: problemResult,
    loadShared: loadShared, saveShared: saveShared, loadFeed: loadFeed, saveFeed: saveFeed, sharedStepSolved: sharedStepSolved, sharedStepRevealed: sharedStepRevealed, sharedClipDone: sharedClipDone };
});
