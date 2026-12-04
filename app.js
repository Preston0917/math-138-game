/* MATH 138 study game — UI. Local-first: state lives in localStorage only. No network, no telemetry. */
(function () {
  'use strict';
  var E = window.M138, C = window.M138Core, ST = window.M138Steps, FG = window.M138Fight;
  var KEY = 'm138game.v1';
  var $app = document.getElementById('app');

  // ---------- storage (falls back to memory if localStorage is blocked) ----------
  var memStore = null;
  function load() {
    try { var raw = localStorage.getItem(KEY); return C.migrate(raw ? JSON.parse(raw) : null); }
    catch (e) { return C.migrate(memStore); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { memStore = JSON.parse(JSON.stringify(S)); } }
  var S = load(); FG.ensure(S);

  // ---------- item pools ----------
  var OFFICIAL = [], HAND = [];
  (window.M138_OFFICIAL || []).forEach(function (o) { try { var it = o.type === 'steps' ? ST.fromOfficial(o) : E.fromHand(o, true); it.visual = null; OFFICIAL.push(it); } catch (e) { console.warn('skipping official item:', e.message); } });
  (window.M138_ITEMS || []).forEach(function (h) { HAND.push(E.fromHand(h, false)); });
  var TEXTBOOK = (window.M138_TEXTBOOK && window.M138_TEXTBOOK.items) || [];   // Stewart exercises as step-by-step items (textbook.js)
  var SCRIPTED = HAND.filter(function (i) { return i.scripted; });
  var POOL = HAND.filter(function (i) { return !i.scripted; }).concat(OFFICIAL);

  // ---------- tiny helpers ----------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else if (v !== false && v !== null && v !== undefined) el.setAttribute(k, v === true ? '' : v);
    });
    (function add(list) { for (var i = 0; i < list.length; i++) { var c = list[i]; if (c === null || c === undefined || c === false) continue; if (Array.isArray(c)) { add(c); continue; } el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); } })([].slice.call(arguments, 2));
    return el;
  }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function applyLook() {
    document.documentElement.setAttribute('data-theme', S.settings.theme);
    var unl = C.unlocked(C.THEMES, S.totals.correct).map(function (t) { return t.id; });
    if (unl.indexOf(S.settings.theme) < 0) { S.settings.theme = 'midnight'; document.documentElement.setAttribute('data-theme', 'midnight'); }
  }
  var toastT; function toast(msg) { var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 3200); }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- sound (off by default) ----------
  var actx = null;
  function beep(freqs, dur, type, vol) {
    if (!S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var t0 = actx.currentTime;
      freqs.forEach(function (f, i) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
        var s = t0 + i * dur; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol || 0.12, s + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, s + dur * 1.6);
        o.start(s); o.stop(s + dur * 1.8);
      });
    } catch (e) { /* audio unavailable: silently ignore */ }
  }
  var sfx = {
    good: function (combo) { var b = 523.25 * Math.pow(1.0595, Math.min(combo, 7)); beep([b, b * 1.25, b * 1.5], 0.08, 'triangle'); },
    soft: function () { beep([330, 392], 0.1, 'sine', 0.07); },       // gentle, not a buzzer
    level: function () { beep([523, 659, 784, 1047], 0.09, 'triangle', 0.14); },
    done: function () { beep([392, 523, 659, 784, 1047], 0.1, 'triangle', 0.14); }
  };

  // ---------- confetti ----------
  var fx = document.getElementById('fx'), fctx = fx.getContext && fx.getContext('2d'), parts = [], raf = 0;
  function sizeFx() { fx.width = innerWidth * devicePixelRatio; fx.height = innerHeight * devicePixelRatio; }
  addEventListener('resize', sizeFx); sizeFx();
  function burst(n, x, y) {
    if (reduceMotion || !fctx) return;
    var cols = ['#7c9cff', '#c27cff', '#4ade80', '#fbbf24', '#ff5d8f', '#38bdf8'];
    for (var i = 0; i < n; i++) parts.push({ x: x * devicePixelRatio, y: y * devicePixelRatio, vx: (Math.random() - 0.5) * 9 * devicePixelRatio, vy: (-Math.random() * 9 - 3) * devicePixelRatio, g: 0.32 * devicePixelRatio, life: 60 + Math.random() * 30, c: cols[i % cols.length], s: (3 + Math.random() * 4) * devicePixelRatio });
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    fctx.clearRect(0, 0, fx.width, fx.height);
    parts = parts.filter(function (p) { return p.life > 0; });
    parts.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--; fctx.globalAlpha = Math.min(1, p.life / 25); fctx.fillStyle = p.c; fctx.fillRect(p.x, p.y, p.s, p.s); });
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) fctx.clearRect(0, 0, fx.width, fx.height);
  }
  function floatText(text, el) {
    if (reduceMotion) return;
    var r = el.getBoundingClientRect(); var f = h('div', { class: 'sparkfloat', text: text });
    f.style.left = (r.left + r.width / 2 - 20) + 'px'; f.style.top = (r.top) + 'px'; document.body.appendChild(f);
    setTimeout(function () { f.remove(); }, 1000);
  }

  // ---------- session ----------
  var sess = null;
  function trackTopicList() { return C.trackTopics(S.settings.track); }
  function itemKey(it) { return it.prompt + '|' + (it.steps ? it.steps[0].prompt : ''); }
  function newCur(item, extra) {
    FG.annotate(item);
    var cur = { item: item, wrong: 0, hints: 0, usedHint: false, assist: false, assistChoices: null, solved: false, revealed: false, detour: false, msgs: [], tried: {}, startedMs: Date.now() };
    if (item.type === 'steps') {
      cur.si = 0; cur.xp = 0; cur.stepWrong = 0; cur.stepHints = 0; cur.maxWrong = 0; cur.revealedSteps = 0; cur.allClean = true;
      cur.ss = item.steps.map(function () { return { wrong: 0, hints: 0, assist: false, assistChoices: null, tried: {}, done: false, revealed: false }; });
    }
    if (extra) Object.keys(extra).forEach(function (k) { cur[k] = extra[k]; });
    return cur;
  }
  function startSession(opts) {
    opts = opts || {};
    var track = S.settings.track, today = todayStr();
    var intro = !S.introDone[track] && !opts.bonus && !opts.rehearsal && !opts.fight;
    var st = C.streakStatus(S, today);
    var len = opts.mock ? FG.MOCK_LEN : opts.fight ? FG.ROUND_LEN : opts.bonus ? 3 : opts.rehearsal ? 5 : (intro || track !== 'calc' ? C.SESSION_LEN : 6);
    sess = { track: track, len: len, bonus: !!opts.bonus, rehearsal: !!opts.rehearsal, rehSeq: [], done: 0, solved: 0, firstTry: 0, sparks: 0, combo: 0, bestCombo: 0, startMs: Date.now(), retry: [], cur: null,
      scripted: intro ? SCRIPTED.filter(function (i) { return E.topicById(i.topic).track === track; }) : [], seen: {}, touched: {}, events: [],
      startCorrect: S.totals.correct, answeredHere: 0, streakMsg: '', ended: false, unlocksShown: {}, moves: 0, streakNeed: C.streakNeed(S, today),
      mult: (st.broken && S.streak.count >= 3) ? 2 : 1 };
    if (opts.fight) { sess.track = 'calc'; sess.fight = { opp: opts.fight, cardIdx: typeof opts.cardIdx === 'number' ? opts.cardIdx : -1, anim: 'intro', fx: '', loot: [], unlocks: [], hits: 0, counters: 0, steps: 0, startSparks: S.totals.sparks, won: false }; }
    if (opts.mock) sess.mock = { seq: FG.mockTopics(Math.random), credit: 0, steps: 0, result: null };
    nextItem(); renderPlay();
  }
  function genItem(topicId, level) {
    // Fight and Survey serve multi-step problems only: Steps are the unit of the Daily Goal, and every wrong Step has a targeted note.
    var always = !!(ST.ALWAYS_GUIDED && ST.ALWAYS_GUIDED[topicId]) || !E.GENERATORS[topicId] || !!(sess.fight && ST.isGuided(topicId));
    var tbShare = sess.mock ? 0.6 : 0.35;
    var opp = sess.fight && !sess.mock ? sess.fight.opp : null, gens = FG.gensFor(opp, topicId);   // e.g. the two limits Opponents
    for (var tries = 0; tries < 12; tries++) {
      var useHand = false;
      var pool = POOL.filter(function (i) { return i.topic === topicId && i.level <= level && !sess.seen[i.id] && (!always || i.type === 'steps') && (!opp || !opp.tb || FG.itemFits(opp, i)); });
      var official = POOL.filter(function (i) { return i.official && i.topic === topicId && !sess.seen[i.id] && (!always || i.type === 'steps') && (!opp || !opp.tb || FG.itemFits(opp, i)); });   // exam/quiz/homework items: every level, rotated across sessions
      if (official.length && Math.random() < 0.6) { return take(ST.pickOfficial ? ST.pickOfficial(official, S, Math.random) : official[Math.floor(Math.random() * official.length)]); }
      var tb = TEXTBOOK.filter(function (i) { return !sess.seen[i.id] && (opp && opp.tb ? FG.itemFits(opp, i) : i.topic === topicId); });
      if (tb.length && Math.random() < tbShare) return take(tb[Math.floor(Math.random() * tb.length)]);
      if (ST.isGuided(topicId) && (always || sess.rehearsal || sess.mock || Math.random() < 0.8)) {
        var g = ST.make(topicId, level, Math.random, gens && gens.length ? gens[Math.floor(Math.random() * gens.length)] : undefined);
        if (!sess.seen[itemKey(g)]) { sess.seen[itemKey(g)] = 1; return g; }
        continue;
      }
      if (always) continue;
      if (pool.length && Math.random() < 0.4) useHand = true;
      var it = useHand ? take(pool[Math.floor(Math.random() * pool.length)]) : E.makeItem(topicId, level, Math.random);
      if (!sess.seen[it.prompt]) { sess.seen[it.prompt] = 1; return it; }
    }
    return ST.isGuided(topicId) ? ST.make(topicId, level, Math.random, gens && gens.length ? gens[0] : undefined) : E.makeItem(topicId, level, Math.random);
    function take(i) { sess.seen[i.id] = 1; sess.seen[i.prompt] = 1; return i; }
  }
  function nextItem() {
    var item;
    if (sess.retry.length) {               // back from an "Easier one first" warm-up: resume the problem where it was left (no Step lost)
      var back = sess.retry.pop();
      if (back.cur) { sess.cur = back.cur; sess.cur.msgs = []; var rs = sess.cur.ss && sess.cur.ss[sess.cur.si]; if (rs) rs.deadline = null; return; }
      item = back.item;
    }
    else if (sess.scripted.length) item = sess.scripted.shift();
    else if (sess.mock) { var mt = sess.mock.seq[Math.min(sess.done, sess.mock.seq.length - 1)]; item = genItem(mt, Math.max(2, C.levelFor(S, mt))); }
    else if (sess.fight) { var ft = FG.pickTopic(S, sess.fight.opp, Math.random, todayStr()); item = genItem(ft, C.levelFor(S, ft)); }
    else if (sess.rehearsal) { var rt = C.rehearsalTopic(Math.random, sess.done, sess.rehSeq); item = genItem(rt, Math.max(2, C.levelFor(S, rt))); }
    else { var tid = C.pickTopic(S, sess.track, Math.random, S.settings.focus, todayStr()); item = genItem(tid, C.levelFor(S, tid)); }
    sess.cur = newCur(item);
    if (item.autoHint && item.hints.length) sess.cur.msgs.push({ cls: '', text: '💡 ' + item.hints[0] });
  }
  function easierItem() {
    var cur = sess.cur, topic = cur.item.topic, lvl = cur.item.level, list = trackTopicList(), idx = list.map(function (t) { return t.id; }).indexOf(topic);
    var tid = topic, tl = Math.max(1, lvl - 1);
    if (lvl <= 1 && idx > 0) { tid = list[idx - 1].id; tl = 1; }
    sess.retry.push({ item: cur.item, cur: cur });
    var it = genItem(tid, tl);
    sess.cur = newCur(it, { detour: true, msgs: [{ cls: 'good', text: 'Here\'s a warm-up from just before this one. We\'ll come back to the other problem after.' }] });
    renderPlay();
  }

  // XP already earned on the finished Steps of an unfinished problem is kept when the session stops early
  // (leave the Fight, go home, or the session ends with a warm-up detour open). No XP is ever taken away.
  function bankPartial() {
    if (!sess) return 0;
    var curs = [sess.cur].concat(sess.retry.map(function (b) { return b.cur; })), got = 0;
    curs.forEach(function (c) {
      if (!c || c.banked || c.item.type !== 'steps' || c.si >= c.item.steps.length || !c.xp) return;
      var x = Math.round(c.xp * sess.mult); c.banked = true; S.totals.sparks += x; sess.sparks += x; got += x;
    });
    return got;
  }
  function leaveSession() { if (sess && !sess.ended) { bankPartial(); save(); } clearTimeout(windT); windT = 0; sess = null; if (window.M138Fighters3D) M138Fighters3D.detach(); }

  // streak days are counted in steps (a single problem = 1 step); a mend run needs more
  function bumpMoves(n) {
    sess.moves += n;
    if (!sess.streakDone && sess.moves >= sess.streakNeed.need) { sess.streakDone = true; var st = C.touchStreak(S, todayStr(), { mended: sess.streakNeed.mend }); sess.streakMsg = st.msg; }
  }
  // shared bookkeeping when a whole problem ends (single problem, or the last step of a guided one)
  function finishProblem(result, moves) {
    var cur = sess.cur, item = cur.item;
    result.today = todayStr(); result.mult = sess.mult;
    var res = C.recordResult(S, item.topic, result, sess.combo);
    sess.sparks += res.sparks; sess.answeredHere++;
    if (item.type !== 'steps') { sess.combo = C.nextCombo(sess.combo, res.clean); sess.bestCombo = Math.max(sess.bestCombo, sess.combo); S.bestCombo = Math.max(S.bestCombo || 0, sess.combo); }
    if (!cur.detour) { sess.done++; if (result.solved && !result.revealed) { sess.solved++; if (res.clean) sess.firstTry++; } }
    var t = sess.touched[item.topic] = sess.touched[item.topic] || { n: 0, ok: 0 }; t.n++; if (result.solved && !result.revealed) t.ok++;
    res.events.forEach(function (ev) { sess.events.push(ev); });
    cur.events = res.events; cur.sparks = res.sparks; cur.clean = res.clean;
    if (moves) bumpMoves(moves);
    // cosmetic unlocks: crossing a threshold announces it (never random, never gated on accuracy)
    var now = S.totals.correct;
    C.THEMES.concat(C.AVATARS).forEach(function (u) { if (u.need > 0 && u.need > now - (result.solved && !result.revealed ? 1 : 0) && u.need <= now && !sess.unlocksShown[u.id]) { sess.unlocksShown[u.id] = 1; sess.events.push({ type: 'unlock', name: u.name || u.id }); } });
    save(); applyLook();
  }
  // Dec 12+: half the daily goal is Survey. Only the Survey itself (the full mixed final in exam format) fills that half.
  function stepKind() { return sess && sess.mock ? 'survey' : 'practice'; }
  // the two halves of the daily goal on Survey days (Dec 12 → final): practice | Survey
  function splitBars(gl) {
    if (!gl.split) return null;
    var bar = function (label, n, need, id) { return h('div', { class: 'splitrow', id: id }, h('div', { class: 'row tight' }, h('span', { class: 'small grow', text: label }), h('span', { class: 'small', text: Math.min(n, need) + '/' + need + (n >= need ? ' ✅' : '') })), h('div', { class: 'goalbar thin' }, h('i', { style: 'width:' + Math.min(100, Math.round(100 * n / need)) + '%' }))); };
    return h('div', { class: 'split' }, bar('🥊 Practice half (Fights)', gl.practice, gl.practiceNeed, 'splitpractice'), bar('🎓 Survey half', gl.survey, gl.surveyNeed, 'splitsurvey'),
      h('div', { class: 'small muted', text: gl.done ? 'Both halves done. Everything past this is bonus reps.' : gl.next === 'survey' ? 'Practice half is full: fights now are bonus reps. Only Survey steps fill the rest of today\'s goal (' + gl.surveyLeft + ' to go).' : gl.next === 'practice' && gl.surveyDone ? 'Survey half is full: ' + gl.practiceLeft + ' practice steps finish today\'s goal.' : 'Exam stretch: half of today\'s ' + gl.goal + ' steps are Survey.' }));
  }
  function surveyCTA(gl) { return gl.split && gl.next === 'survey' ? h('button', { class: 'btn primary big', id: 'surveycta', text: '🎓 Survey half: ' + gl.surveyLeft + ' step' + (gl.surveyLeft === 1 ? '' : 's') + ' to go ▶', onclick: function () { startMock(); } }) : null; }
  function resolve(solved, revealed) {            // single (non-guided) problems
    var cur = sess.cur; cur.solved = solved; cur.revealed = revealed;
    if (solved && !revealed) { FG.countStep(S.fight, todayStr(), stepKind()); if (sess.fight) sess.fight.steps++; }
    if (sess.mock) { sess.mock.credit += FG.mockCredit({ revealed: revealed, wrong: cur.wrong, hints: cur.hints + (cur.assist ? 1 : 0) }); sess.mock.steps++; }
    var item = cur.item;
    var usedHint = (cur.usedHint || cur.assist) && !(item.autoHint && cur.hints === 0 && !cur.assist);
    finishProblem({ solved: solved, wrongCount: cur.wrong, usedHint: usedHint, revealed: revealed, hints: cur.hints + (cur.assist ? 1 : 0) }, 1);
  }
  // ----- guided problems: one step at a time -----
  function curStep() { var cur = sess && sess.cur; if (!cur || cur.item.type !== 'steps' || cur.si >= cur.item.steps.length) return null; return { step: cur.item.steps[cur.si], ss: cur.ss[cur.si] }; }
  function finishStep(revealed) {
    var cur = sess.cur, it = cur.item, cs = curStep(), ss = cs.ss;
    ss.done = true; ss.revealed = revealed;
    var hints = ss.hints + (ss.assist ? 1 : 0), clean = !revealed && !ss.wrong && !hints;
    var xp = C.stepXP({ revealed: revealed, hints: hints, wrong: ss.wrong }, sess.combo);
    cur.xp += xp; cur.lastXp = Math.round(xp * sess.mult); cur.stepWrong += ss.wrong; cur.stepHints += hints; cur.maxWrong = Math.max(cur.maxWrong, ss.wrong);
    if (revealed) cur.revealedSteps++; if (!clean) cur.allClean = false;
    if (sess.mock) { sess.mock.credit += FG.mockCredit({ revealed: revealed, wrong: ss.wrong, hints: hints }); sess.mock.steps++; }
    // Combo = consecutive correct Steps. A Hit (wrong answer or Wind-up timeout) breaks it, and so does a shown answer.
    // A hint only makes the Step worth less XP; it does not break the Combo.
    sess.combo = C.nextCombo(sess.combo, !revealed && !ss.wrong); sess.bestCombo = Math.max(sess.bestCombo, sess.combo); S.bestCombo = Math.max(S.bestCombo || 0, sess.combo);
    S.totals.steps = (S.totals.steps || 0) + 1;
    if (!revealed) { FG.countStep(S.fight, todayStr(), stepKind()); if (sess.fight) sess.fight.steps++; }
    bumpMoves(1);
    cur.msgs = []; cur.si++;
    if (cur.si >= it.steps.length) {
      var rev = cur.revealedSteps;
      cur.solved = rev < 2; cur.revealed = rev >= 2;
      finishProblem({ solved: cur.solved, wrongCount: cur.stepWrong, usedHint: cur.stepHints > 0 || rev > 0, revealed: cur.revealed, hints: cur.stepHints, stuckWrong: cur.maxWrong, xp: cur.xp + (cur.allClean ? 4 : 0) }, 0);
    } else save();
    return clean;
  }
  function mistakeEcho(step, ss, val) {
    if (step.kind === 'mc' || ss.assist) { var ch = step.kind === 'mc' ? step.choices : ss.assistChoices.choices, c = ch[Number(val)]; return c === undefined ? '' : 'You picked “' + MF.strip(String(c)) + '”: that is not it.'; }
    if (typeof val === 'string' || typeof val === 'number') return 'You entered ' + String(val).trim().replace(/^-/, '−') + ': that is not it.';
    return '';
  }
  function submitStep(val) {
    var cur = sess.cur, cs = curStep(); if (!cs) return;
    var step = cs.step, ss = cs.ss, mc = step.kind === 'mc' || ss.assist, rich = !!KD[step.kind];
    if (!mc && !rich && String(val).trim() === '') return;
    var ok = step.kind === 'mc' ? Number(val) === step.correct : (ss.assist ? Number(val) === ss.assistChoices.correct : ST.checkStep(step, val));
    if (ok) {
      if (rich) { ss.final = val; ss.marks = null; }
      var wasLast = cur.si === cur.item.steps.length - 1, pace = FG.classifyStep(cs.step);
      var clean = finishStep(false), combo = sess.combo;
      if (sess.fight) fightCorrect(pace, clean, wasLast);
      sfx.good(Math.max(0, combo - 1));
      var lvlEv = cur.events && cur.events.some(function (e) { return e.type === 'levelup' || e.type === 'advance'; });
      if (lvlEv) setTimeout(function () { sfx.level(); }, 350);
      renderPlay();
      var card = document.getElementById('qcard'); card.classList.add('pop');
      var r = card.getBoundingClientRect();
      burst(clean ? 14 + Math.min(combo, 6) * 5 : 8, r.left + r.width / 2, r.top + 60);
      if (wasLast) burst(clean ? 40 : 20, r.left + r.width / 2, r.top + 40);
      if (lvlEv) burst(60, innerWidth / 2, innerHeight / 3);
      floatText('+' + cur.lastXp, document.getElementById('nextbtn') || document.getElementById('stepbox') || card);
      (cur.events || []).forEach(function (ev) { if (ev.type === 'unlock') toast(evText(ev)); });
      var nb = document.getElementById('nextbtn'); if (nb) nb.focus();
    } else {
      ss.wrong++;
      if (mc) ss.tried[val] = true;
      if (step.kind === 'table') { var badCells = KD.table.bad(step, val); ss.marks = val.cells.map(function (_, i) { return badCells.indexOf(i) >= 0 ? 'bad' : 'ok'; }); KD.table.cells(step).forEach(function (_, i) { if (ss.marks[i] === undefined) ss.marks[i] = 'bad'; }); }
      if (step.kind === 'plot') ss.marks = KD.plot.bad(step, val);
      var note = step.kind === 'mc' ? (step.notes[Number(val)] || '') : (ss.assist ? '' : ST.stepNote(step, val));
      if (!note) note = mistakeEcho(step, ss, val);              // no targeted note: at least show exactly what was answered
      var gentle = ss.wrong === 1 ? 'Not quite — try again (nothing lost).' : 'Still not it. That\'s fine — grab a hint, an easier warm-up, or the step answer.';
      cur.msgs = cur.msgs.filter(function (m) { return !m.wrongNote; });
      cur.msgs.push({ cls: 'warn', text: (note ? note + '\n' : '') + gentle, wrongNote: true });
      if (sess.fight) fightHit(note, 'wrong');
      sfx.soft(); renderPlay();
      var c2 = document.getElementById('qcard'); if (c2) c2.classList.add('shake');
    }
  }

  // ---------- views ----------
  function topBar() {
    var ss = C.streakStatus(S, todayStr());
    return h('div', { class: 'top' },
      h('button', { class: 'iconbtn', title: 'Avatar', 'aria-label': 'Home', onclick: function () { leaveSession(); goHome(); }, text: S.settings.avatar }),
      h('div', { class: 'brand', text: S.settings.view === 'classic' ? 'MATH 138 Practice' : 'MATH 138 Fight Club' }),
      h('span', { class: 'chip hot', title: 'Days you showed up' + (ss.freezes ? ' · ' + ss.freezes + ' Streak Freeze(s) banked' : ''), text: '🔥 ' + ss.count + (ss.freezes ? ' 🧊' + ss.freezes : '') }),
      h('button', { class: 'iconbtn', title: 'Sound (off by default)', 'aria-pressed': String(S.settings.sound), 'aria-label': 'Toggle sound', text: S.settings.sound ? '🔊' : '🔇', onclick: function () { S.settings.sound = !S.settings.sound; save(); if (S.settings.sound) sfx.good(0); if (sess && !sess.ended) renderPlay(); else if (!sess) goHome(); else renderSummary(); } }),
      h('button', { class: 'iconbtn', title: 'Settings & cosmetics', 'aria-label': 'Settings', text: '⚙', onclick: function () { renderSettings(); } }));
  }
  function dots(lvl) { return '●'.repeat(lvl) + '○'.repeat(3 - lvl); }

  var RULES_SHEET = [
    'Limits: plug in first. 0/0 → factor and cancel, or multiply by the conjugate. x → ±∞: compare degrees (top < bottom → 0, equal → ratio of leading coefficients, top > bottom → ±∞). Two-sided limit exists only if left = right (and ignores f(c)).',
    'Power: (xⁿ)′ = n·xⁿ⁻¹   Sum/constant multiple: differentiate term by term.',
    'Product: (uv)′ = u′v + uv′   Quotient: (u/v)′ = (u′v − uv′)/v²',
    'Chain: d/dx f(g(x)) = f′(g(x))·g′(x)   Outermost operation first.',
    'sin′ = cos   cos′ = −sin   (eˣ)′ = eˣ   (ln x)′ = 1/x   so  (ln u)′ = u′/u   (e^u)′ = e^u·u′',
    'Implicit: differentiate both sides; every y gets a y′ (y² → 2y·y′); xy needs the product rule; then solve for y′.'];

  function setTrack(t) { S.settings.track = t; if (t === 'calc') { if (S.settings.focus === 'auto' || !S.settings.focus) S.settings.focus = 'ld'; } else S.settings.focus = 'auto'; save(); }
  function renderHome() {
    applyLook(); sess = null;
    var track = S.settings.track, list = trackTopicList(), front = Math.min(S.frontier[track] || 0, list.length - 1), today = todayStr();
    var nu = C.nextUnlock(S.totals.correct), ex = C.examInfo(today), ss = C.streakStatus(S, today);
    var restLine = C.restAvailable(S, today) ? 'Free rest day available this week 🛌 (skip a day without losing your streak).' : 'Rest day used this week.';
    var focus = h('select', { 'aria-label': 'Focus topic', onchange: function (e) { S.settings.focus = e.target.value; save(); renderHome(); } },
      track === 'calc' ? h('option', { value: 'ld', text: 'Limits & Differentiation — final prep (recommended)' }) : null,
      h('option', { value: 'auto', text: track === 'calc' ? 'Follow my class position (all topics)' : 'Auto mix (recommended)' }),
      list.map(function (t) { return h('option', { value: t.id, text: t.ch + ' · ' + t.name }); }));
    var validFocus = S.settings.focus === 'auto' || (track === 'calc' && S.settings.focus === 'ld') || list.some(function (t) { return t.id === S.settings.focus; });
    focus.value = validFocus ? S.settings.focus : (track === 'calc' ? 'ld' : 'auto');
    var place = h('select', { 'aria-label': 'Where my class is' }, list.map(function (t, i) { return h('option', { value: i, text: t.ch + ' · ' + t.name + ' (' + t.section + ')' }); }));
    place.value = String(front);
    var intro = !S.introDone[track];
    var examMsg = ex.done ? 'The final is behind you. Nice work.' : ex.today ? 'The final is TODAY. You have done the work. Go calm and careful.' : ex.readingDays ? 'Reading days: keep it light and sleep. One Survey is plenty.' : ex.examMode ? 'Exam week mode: more spaced review of old topics. From Dec 12, half of each day\'s goal is Survey steps.' : 'Steady beats cramming: Steps every day, then the Survey in the last week.';
    var sg = FG.goal(S.fight, today);
    if (sg.split && !ex.done) examMsg = (ex.examMode && !ex.readingDays && !ex.today ? 'Exam week mode: more spaced review of old topics.' : examMsg) + ' Today half of the ' + sg.goal + '-step goal is Survey (🎓 The Survey): ' + Math.min(sg.survey, sg.surveyNeed) + '/' + sg.surveyNeed + ' done' + (sg.surveyDone ? ' ✅' : '') + '.';
    var stLine = '🔥 ' + ss.count + '-day streak · best ' + S.streak.best + ' · 🧊 ' + ss.freezes + ' freeze' + (ss.freezes === 1 ? '' : 's') + ' (earned every 5 days, max 2). ' + restLine;
    var streakNote = ss.mend ? 'You missed a day. A mend run (' + C.MEND_MOVES + ' steps today, about 6 minutes) keeps your streak. No pressure; a break only halves it anyway.' : (ss.broken && S.streak.count >= 3 ? 'Welcome back! Your next session earns 2× XP (your streak will be halved, never wiped).' : (ss.doneToday ? 'Today counted. ✅' : 'A streak day = ' + C.STREAK_MOVES + ' steps (about 3–4 minutes).'));
    S.settings.view = 'classic';
    $app.replaceChildren(topBar(),
      h('button', { class: 'btn fightcta', onclick: function () { S.settings.view = 'fight'; save(); renderArena(); }, text: '🥊 Back to Fight mode' }),
      ex.done ? null : h('div', { class: 'card exam' },
        h('div', { class: 'row' }, h('b', { class: 'grow', text: ex.today ? '🎯 Final exam: today' : '🎯 Final exam in ' + ex.daysLeft + ' day' + (ex.daysLeft === 1 ? '' : 's') }), h('span', { class: 'chip', text: ex.date })),
        h('div', { class: 'small muted', text: ex.label + ' — the Registrar can change this, so recheck.' }),
        h('div', { class: 'small', style: 'margin-top:6px', text: examMsg })),
      h('div', { class: 'card' },
        h('h1', { text: 'Ready when you are.' }),
        h('p', { class: 'muted', text: intro ? 'Your first session opens with 4 quick warm-ups you can definitely solve. Then problems come as short guided steps (like WebAssign): you do each step, get an instant check, and hints cost a little XP, never progress.' : 'Guided problems, one step at a time. A session is about 6 problems (7–10 minutes) and then it ends. Wrong answers never cost you anything; hints cost ' + C.HINT_COST + ' XP each.' }),
        // the discrete bonus track adds no reps for the final, so its switch lives in ⚙ Settings; here only a way back
        track === 'disc' ? h('div', { class: 'row', style: 'margin:8px 0' }, h('span', { class: 'small muted grow', text: 'Bonus discrete pack (not on the final).' }),
          h('button', { class: 'btn', style: 'width:auto', onclick: function () { setTrack('calc'); renderHome(); }, text: 'Back to Calculus' })) : null,
        h('button', { class: 'btn primary', onclick: function () { startSession(); }, text: intro ? 'Start first session ▶' : 'Start session ▶' }),
        track === 'calc' ? h('button', { class: 'btn' + (ex.examMode ? ' pulse' : ''), id: 'classicsurvey', style: 'margin-top:8px', onclick: function () { startMock(); }, text: '🎓 The Survey — full mixed final, exam format' }) : null,
        track === 'calc' && !intro ? h('button', { class: 'btn', style: 'margin-top:8px', onclick: function () { startSession({ rehearsal: true }); }, text: '📝 Mixed limits & derivatives set — 5 problems' }) : null,
        h('p', { class: 'small muted', text: stLine }),
        h('p', { class: 'small muted', text: streakNote })),
      h('div', { class: 'card' },
        h('h2', { text: 'Focus' }), focus,
        h('div', { class: 'small muted', style: 'margin-top:8px', text: track === 'calc' ? 'Limits & Differentiation is the core of the final, so it gets the full guided treatment first. Topics you saw earlier come back on a 1 → 2 → 4 → 7 day review schedule.' : 'Pick a topic or let the game mix them.' }),
        track === 'calc' && S.settings.focus === 'auto' ? h('div', {},
          h('div', { class: 'small muted', style: 'margin-top:8px', text: 'Where is your class right now? Topics before it get light review.' }),
          h('div', { class: 'row', style: 'margin-top:6px' }, h('div', { class: 'grow' }, place),
            h('button', { class: 'btn', text: 'Set', onclick: function () { S.frontier[track] = +place.value; save(); toast('Starting from ' + list[+place.value].name); renderHome(); } }))) : null),
      h('div', { class: 'card' },
        h('h2', { text: track === 'calc' ? 'Topic path' : 'Bonus topics' }),
        h('ul', { class: 'topics' }, list.map(function (t, i) { var ts = C.topicState(S, t.id);
          var inLD = track === 'calc' && C.LD_TOPICS.indexOf(t.id) >= 0, dueNow = ts.seen > 0 && ts.due && ts.due <= today;
          return h('li', { class: (track === 'calc' && S.settings.focus === 'ld' ? (inLD ? 'here' : '') : (i === front ? 'here' : '')) }, h('span', { class: 'ch', text: t.ch }),
            h('span', { class: 'grow', text: t.name + (ST.isGuided(t.id) ? ' · guided' : '') + (dueNow ? ' · 🔁 review due' : '') + (i === front && S.settings.focus === 'auto' ? '  ← you are here' : '') }),
            h('span', { class: 'dots', title: 'Level ' + ts.lvl + ' of 3', text: ts.mastered ? '★★★' : dots(ts.lvl) })); })),
        h('p', { class: 'small muted', text: track === 'calc' ? 'Topics follow the section list on your MATH 138 Canvas (Ch 2–5). All problems here are an unofficial practice set.' : 'Sets, logic, counting, probability. Not what MATH 138 covers (that is calculus). Included as a bonus.' })),
      track === 'calc' ? h('details', { class: 'card' }, h('summary', { text: '📒 Rules sheet (limits and derivatives)' }), RULES_SHEET.map(function (t) { return h('p', { class: 'small', text: t }); })) : null,
      h('div', { class: 'card small muted' },
        h('div', { text: '✅ ' + S.totals.correct + ' problems · ' + (S.totals.steps || 0) + ' steps · ' + S.totals.sessions + ' sessions · ✨ ' + S.totals.sparks + ' XP' }),
        nu ? h('div', { text: '🎁 Next unlock: ' + nu.name + ' (' + nu.kind + ') in ' + nu.remaining + ' more correct answers.' }) : h('div', { text: '🎉 Everything unlocked.' }),
        h('div', { text: '📚 Official problems loaded: ' + OFFICIAL.length + ' (drop-in folder: problems/official/)' }),
        h('div', { text: '🔒 Stored only in this browser. No accounts, ads, tracking, or network.' })));
    maybeNudge();
  }

  // ----- guided problem body -----
  function guidedBody(card, cur, it) {
    var n = it.steps.length;
    card.appendChild(mh('div', 'prompt', it.prompt));
    var sd = h('div', { class: 'stepdots', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(cur.si) });
    it.steps.forEach(function (_, i) { sd.appendChild(h('i', { class: i < cur.si ? 'done' : (i === cur.si ? 'cur' : '') })); });
    card.appendChild(h('div', { class: 'small muted', text: cur.si < n ? 'Step ' + (cur.si + 1) + ' of ' + n : 'All ' + n + ' steps done' }));
    card.appendChild(sd);
    var ws = workSheet(it, cur, cur.si); if (ws) card.appendChild(ws);
    if (cur.si >= n) return;
    var step = it.steps[cur.si], ss = cur.ss[cur.si], box = h('div', { id: 'stepbox', class: 'stepbox' });
    box.appendChild(mh('div', 'prompt step', step.prompt));
    cur.msgs.forEach(function (m) { box.appendChild(mh('div', 'msg ' + m.cls, m.text)); });
    stepInput(box, step, ss, step.kind === 'table' || step.kind === 'plot');
    var stuck = ss.wrong >= 2;
    if (stuck) box.appendChild(h('div', { class: 'msg warn', text: 'No stress, nothing is lost. Pick whichever helps most:' }));
    var acts = h('div', { class: 'row' }), more = ss.hints < step.hints.length;
    acts.appendChild(h('button', { class: 'btn' + (stuck && more ? ' pulse' : ''), disabled: !more, title: 'Each hint costs ' + C.HINT_COST + ' XP on this step (no progress is lost)', text: more ? '💡 Hint ' + (ss.hints + 1) + '/' + step.hints.length + ' (−' + C.HINT_COST + ' XP on this step)' : '💡 No more hints',
      onclick: function () { ss.hints++; cur.msgs.push({ cls: '', text: '💡 ' + step.hints[ss.hints - 1] }); renderPlay(); } }));
    if (step.kind === 'num' && !ss.assist) acts.appendChild(h('button', { class: 'btn', text: '🔢 Show choices (−' + C.HINT_COST + ' XP)', onclick: function () { ss.assist = true; ss.assistChoices = ST.assistChoices(step, Math.random); renderPlay(); } }));
    acts.appendChild(h('button', { class: 'btn' + (stuck ? ' pulse' : ''), text: '🪜 Easier one first', onclick: easierItem }));
    acts.appendChild(h('button', { class: 'btn ghost', text: 'Show step answer', onclick: function () { revealStep(); } }));
    box.appendChild(acts);
    card.appendChild(box);
  }
  function revealStep() {
    var cur = sess.cur, cs = curStep(); if (!cs) return;
    cur.msgs = []; finishStep(true); sfx.soft(); renderPlay();
  }

  function renderPlay() {
    if (sess && sess.fight) return renderFight();
    applyLook();
    var cur = sess.cur, it = cur.item, topic = E.topicById(it.topic), guided = it.type === 'steps';
    var prog = h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(sess.len), 'aria-valuenow': String(sess.done) });
    for (var i = 0; i < sess.len; i++) prog.appendChild(h('i', { class: i < sess.done ? 'done' : (i === sess.done ? 'cur' : '') }));
    var segs = h('div', { class: 'segs' }); for (var s = 0; s < 5; s++) segs.appendChild(h('b', { class: s < Math.min(sess.combo, 5) ? 'on' : '' }));
    var live = guided && !(cur.solved || cur.revealed) ? Math.round(cur.xp * sess.mult) : 0;
    var combo = h('div', { class: 'combo' + (sess.combo >= 5 ? ' max' : '') }, h('span', { class: 'label', text: sess.combo >= 2 ? 'COMBO ×' + sess.combo : 'Combo' }), segs,
      h('span', { class: 'grow' }), h('span', { id: 'clock', text: '' }), h('span', { title: 'XP this session', text: '✨' + (sess.sparks + live) + (sess.mult > 1 ? ' ×2' : '') }));
    var card = h('div', { class: 'card', id: 'qcard' });
    var tags = h('div', { class: 'tags' }, h('span', { class: 'chip', text: topic.ch + ' · ' + topic.name }), h('span', { class: 'chip', text: 'Lv ' + it.level + (cur.detour ? ' · warm-up' : '') + (sess.rehearsal ? ' · mixed set' : '') }),
      h('span', { class: 'chip', title: it.official ? 'Supplied by you in problems/official/' : 'Written for this prototype; not an official course problem', text: it.label }));
    card.appendChild(tags);
    var foot = h('div', { class: 'row end', style: 'margin-top:6px' });
    if (guided) {
      guidedBody(card, cur, it);
      if (cur.si >= it.steps.length) {
        card.appendChild(h('div', { class: 'msg ' + (cur.revealed ? 'warn' : 'good'), text: (cur.revealed ? 'Answer: ' + it.answerText + '\n' : '') + it.explain }));
        card.appendChild(h('div', { class: 'small muted', text: '✨ +' + cur.sparks + ' XP for this problem' + (cur.allClean ? ' (incl. +4 clean-run bonus)' : '') + (sess.mult > 1 ? ' · welcome-back 2×' : '') }));
        (cur.events || []).forEach(function (ev) { var t = evText(ev); if (t) card.appendChild(h('div', { class: 'banner', text: t })); });
        var doneG = C.sessionOver(sess.done, Date.now() - sess.startMs) || sess.done >= sess.len;
        card.appendChild(h('button', { class: 'btn primary', id: 'nextbtn', text: doneG && !sess.retry.length ? 'Finish session ✓' : 'Next ▶', onclick: function () { advance(); } }));
      }
    } else {
      card.appendChild(h('div', { class: 'prompt', text: it.prompt }));
      if (it.visual && !it.official) card.appendChild(h('div', { html: it.visual }));
      cur.msgs.forEach(function (m) { card.appendChild(h('div', { class: 'msg ' + m.cls, text: m.text })); });

      var asMC = it.type === 'mc' || cur.assist;
      var choices = it.type === 'mc' ? it.choices : (cur.assist ? cur.assistChoices.choices : null);
      var correctIdx = it.type === 'mc' ? it.correct : (cur.assist ? cur.assistChoices.correct : -1);
      if (!cur.solved && !cur.revealed) {
        if (asMC) {
          var box = h('div', { class: 'choices', role: 'group', 'aria-label': 'Answer choices' });
          choices.forEach(function (c, ci) { box.appendChild(h('button', { class: cur.tried[ci] ? 'wrong' : '', disabled: !!cur.tried[ci], onclick: function () { submit(ci); }, text: (ci + 1) + '.  ' + c })); });
          card.appendChild(box);
        } else {
          var inp = h('input', { type: 'text', id: 'ans', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: 'text', placeholder: 'Your answer', 'aria-label': 'Your answer' });
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(inp.value); });
          card.appendChild(h('div', { class: 'answer' }, inp, h('button', { class: 'btn', text: 'Check', onclick: function () { submit(inp.value); } })));
          card.appendChild(h('div', { class: 'fmt', text: it.pi ? 'Type like 12π, 12pi, or 37.7' : 'Fractions like 3/4 or decimals like 0.75 both work. Use − or - for negatives.' }));
        }
        var stuck = cur.wrong >= 2;
        if (stuck) card.appendChild(h('div', { class: 'msg warn', text: 'No stress, nothing is lost. Pick whichever helps most:' }));
        var acts = h('div', { class: 'row' });
        var more = cur.hints < it.hints.length;
        acts.appendChild(h('button', { class: 'btn' + (stuck && more ? ' pulse' : ''), disabled: !more, title: 'Each hint costs ' + C.HINT_COST + ' XP (no progress is lost)', text: more ? '💡 Hint ' + (cur.hints + 1) + '/' + it.hints.length + (it.autoHint ? '' : ' (−' + C.HINT_COST + ' XP)') : '💡 No more hints', onclick: function () { cur.hints++; cur.usedHint = true; cur.msgs.push({ cls: '', text: '💡 ' + it.hints[cur.hints - 1] }); renderPlay(); } }));
        if (it.type === 'num' && !cur.assist) acts.appendChild(h('button', { class: 'btn', text: '🔢 Show choices', onclick: function () { cur.assist = true; cur.assistChoices = E.makeChoices(it, Math.random); renderPlay(); } }));
        acts.appendChild(h('button', { class: 'btn' + (stuck ? ' pulse' : ''), text: '🪜 Easier one first', onclick: easierItem }));
        acts.appendChild(h('button', { class: 'btn ghost', text: 'Show answer', onclick: function () { reveal(); } }));
        card.appendChild(acts);
      } else {
        if (it.type === 'mc' || cur.assist) {
          var box2 = h('div', { class: 'choices' }); choices.forEach(function (c, ci) { box2.appendChild(h('button', { class: ci === correctIdx ? 'right' : (cur.tried[ci] ? 'wrong' : ''), disabled: true, text: (ci + 1) + '.  ' + c })); }); card.appendChild(box2);
        }
        card.appendChild(h('div', { class: 'msg ' + (cur.revealed ? 'warn' : 'good'), text: (cur.revealed ? 'Answer: ' + it.answerText + '\n' : '') + (it.explain || '') }));
        (cur.events || []).forEach(function (ev) { var t = evText(ev); if (t) card.appendChild(h('div', { class: 'banner', text: t })); });
        var done = C.sessionOver(sess.done, Date.now() - sess.startMs) || sess.done >= sess.len;
        card.appendChild(h('button', { class: 'btn primary', id: 'nextbtn', text: done && !sess.retry.length ? 'Finish session ✓' : 'Next ▶', onclick: function () { advance(); } }));
      }
    }
    // late at night there is exactly one tap-through nudge (maybeNudge), not a line on every problem
    foot.appendChild(h('button', { class: 'btn ghost small', text: 'End session', onclick: function () { endSession(); } }));
    $app.replaceChildren(topBar(), prog, combo, card, foot);
    var input = document.getElementById('ans'); if (input) input.focus();
    updateClock(); maybeNudge();
  }
  function evText(ev) {
    var tn = ev.topic ? E.topicById(ev.topic).name : '';
    if (ev.type === 'levelup') return '⬆ Level up in ' + tn + '! Now level ' + ev.lvl + '.';
    if (ev.type === 'advance') return '🚀 You\'re cruising — next topic on your path: ' + E.topicById(ev.to).name + '.';
    if (ev.type === 'easier') return '🪜 Dropping ' + tn + ' to level ' + ev.lvl + ' for a bit — that\'s just practice pacing, nothing lost.';
    if (ev.type === 'unlock') return '🎁 Unlocked: ' + ev.name + ' (see ⚙)';
    return '';
  }
  var clockT;
  function updateClock() {
    clearInterval(clockT); var el = document.getElementById('clock'); if (!el || !sess) return;
    var f = function () { var el2 = document.getElementById('clock'); if (!el2 || !sess) { clearInterval(clockT); return; } var s = Math.floor((Date.now() - sess.startMs) / 1000); el2.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
    f(); clockT = setInterval(f, 1000);
  }

  function submit(val) {
    var cur = sess.cur, it = cur.item, mc = it.type === 'mc' || cur.assist;
    if (it.type === 'steps') return submitStep(val);
    if (!mc && String(val).trim() === '') return;
    var ok;
    if (it.type === 'mc') ok = E.checkAnswer(it, val);
    else if (cur.assist) ok = (Number(val) === cur.assistChoices.correct);
    else ok = E.checkAnswer(it, val);
    if (ok) {
      resolve(true, false);
      if (sess.fight) fightCorrect('compute', cur.clean, true);
      var combo = sess.combo;
      sfx.good(combo - 1);
      var lvlEv = cur.events.some(function (e) { return e.type === 'levelup' || e.type === 'advance'; });
      if (lvlEv) setTimeout(function () { sfx.level(); }, 350);
      renderPlay();
      var card = document.getElementById('qcard'); card.classList.add('pop');
      var r = card.getBoundingClientRect();
      burst(cur.clean ? 28 + Math.min(combo, 6) * 8 : 14, r.left + r.width / 2, r.top + 60);
      if (lvlEv) burst(60, innerWidth / 2, innerHeight / 3);
      floatText('+' + cur.sparks, document.getElementById('nextbtn') || card);
      cur.events.forEach(function (ev) { if (ev.type === 'unlock') toast(evText(ev)); });
      var nb = document.getElementById('nextbtn'); if (nb) nb.focus();
    } else {
      cur.wrong++;
      if (mc) cur.tried[val] = true;
      var gentle = cur.wrong === 1 ? 'Not quite — try again (nothing lost). A hint is one tap away if you want it.' : 'Still not it. That\'s fine — grab a hint, an easier warm-up, or the answer.';
      var echo = mc ? 'You picked “' + (it.type === 'mc' ? it.choices : cur.assistChoices.choices)[Number(val)] + '”: that is not it.' : 'You entered ' + String(val).trim() + ': that is not it.';
      cur.msgs = cur.msgs.filter(function (m) { return !m.wrongNote; }); cur.msgs.push({ cls: 'warn', text: echo + '\n' + gentle, wrongNote: true });
      if (sess.fight) fightHit(echo, 'wrong');
      sfx.soft(); renderPlay();
      var c2 = document.getElementById('qcard'); if (c2) c2.classList.add('shake');
    }
  }
  function reveal() {
    resolve(false, true); sfx.soft(); renderPlay();
  }
  function advance() {
    var over = C.sessionOver(sess.done, Date.now() - sess.startMs) || sess.done >= sess.len;
    if (over && !sess.retry.length) { endSession(); return; }
    if (over && sess.retry.length) { bankPartial(); sess.retry = []; endSession(); return; }
    nextItem(); renderPlay();
  }
  function endSession() {
    if (sess.ended) return renderSummary();
    sess.ended = true; clearInterval(clockT); clearTimeout(windT);
    bankPartial();
    if (sess.mock) { if (sess.done >= sess.len) { sess.fight.won = true; sess.mock.result = FG.recordMock(S.fight, FG.mockScore(sess.mock.credit, sess.mock.steps), todayStr()); } }
    else if (sess.fight && sess.done >= sess.len) { sess.fight.won = true; sess.fight.unlocks = FG.recordWin(S.fight, sess.fight.opp.id, sess.fight.cardIdx); }
    if (sess.answeredHere > 0) S.totals.sessions++;
    if (!S.introDone[sess.track] && !sess.bonus && !sess.rehearsal && sess.answeredHere >= 4) S.introDone[sess.track] = true;
    save(); sfx.done(); renderSummary(); burst(sess.solved >= sess.len - 2 ? 90 : 40, innerWidth / 2, innerHeight / 3);
  }
  function renderSummary() {
    if (sess && sess.fight) return renderFightSummary();
    applyLook();
    var list = trackTopicList(), front = Math.min(S.frontier[sess.track] || 0, list.length - 1);
    var touched = Object.keys(sess.touched);
    var nu = C.nextUnlock(S.totals.correct), today = todayStr(), ss = C.streakStatus(S, today), ex = C.examInfo(today);
    var due = C.dueTopics(S, sess.track, C.addDays(today, 1)).slice(0, 3).map(function (d) { return E.topicById(d.id).name; });
    var nextLine = S.settings.focus === 'ld' && sess.track === 'calc' ? 'Tomorrow: ' + (due.length ? 'review ' + due.join(', ') : 'new Limits & Differentiation problems') : 'Next up: ' + list[front].name;
    $app.replaceChildren(topBar(),
      h('div', { class: 'card pop' },
        h('h1', { text: sess.answeredHere === 0 ? 'No problem — come back anytime.' : (sess.solved >= sess.len * 0.7 ? (sess.rehearsal ? 'Mixed set done! 🎯' : 'Session complete! 🎉') : 'Session complete — nice work showing up. 🙌') }),
        h('div', { class: 'bigstat' }, h('div', {}, h('b', { text: sess.solved + '/' + sess.done }), 'solved'), h('div', {}, h('b', { text: String(sess.firstTry) }), 'clean first tries'), h('div', {}, h('b', { text: '×' + sess.bestCombo }), 'best combo')),
        h('p', { text: '✨ +' + sess.sparks + ' XP · ⏱ ' + Math.max(1, Math.round((Date.now() - sess.startMs) / 60000)) + ' min' + (sess.mult > 1 ? ' · welcome-back 2×' : '') }),
        sess.streakMsg ? h('div', { class: 'msg good', text: '🔥 ' + sess.streakMsg }) : (sess.answeredHere > 0 && !ss.doneToday ? h('div', { class: 'msg', text: '🔥 ' + Math.max(0, sess.streakNeed.need - sess.moves) + ' more step' + (sess.streakNeed.need - sess.moves === 1 ? '' : 's') + ' today would count for your streak' + (sess.streakNeed.mend ? ' (mend run)' : '') + '.' }) : null),
        sess.events.filter(function (e) { return e.type !== 'easier'; }).map(function (ev) { return h('div', { class: 'banner', text: evText(ev) }); }),
        touched.length ? h('p', { class: 'small muted', text: 'Practiced: ' + touched.map(function (id) { var t = sess.touched[id]; return E.topicById(id).name + ' (' + t.ok + '/' + t.n + ')'; }).join(' · ') }) : null,
        h('p', { class: 'small muted', text: nextLine + (nu ? ' · 🎁 ' + nu.remaining + ' more correct to unlock ' + nu.name : '') + (!ex.done && ex.daysLeft >= 0 ? ' · 🎯 ' + ex.daysLeft + ' day' + (ex.daysLeft === 1 ? '' : 's') + ' to the final' : '') }),
        h('button', { class: 'btn primary', text: 'Done for now', onclick: function () { sess = null; renderHome(); } }),
        sess.rehearsal ? null : h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn grow', text: '+ 3-problem bonus round (optional)', onclick: function () { startSession({ bonus: true }); } }))));
    maybeNudge();
  }

  function renderSettings() {
    applyLook();
    var n = S.totals.correct;
    var themes = h('div', { class: 'themes' }, C.THEMES.map(function (t) { var open = n >= t.need;
      return h('button', { class: S.settings.theme === t.id ? 'sel' : '', disabled: !open, onclick: function () { S.settings.theme = t.id; save(); applyLook(); renderSettings(); }, text: open ? t.name : '🔒 ' + t.name + ' · ' + (t.need - n) + ' more' }); }));
    var avs = h('div', { class: 'avatars' }, C.AVATARS.map(function (a) { var open = n >= a.need;
      return h('button', { class: S.settings.avatar === a.id ? 'sel' : '', disabled: !open, title: open ? 'Use this avatar' : (a.need - n) + ' more correct answers', onclick: function () { S.settings.avatar = a.id; save(); renderSettings(); }, text: open ? a.id : '🔒' }); }));
    var reduce = h('input', { type: 'checkbox', id: 'rm' }); reduce.checked = document.body.classList.contains('reduce');
    reduce.addEventListener('change', function () { document.body.classList.toggle('reduce', reduce.checked); reduceMotion = reduce.checked; });
    $app.replaceChildren(h('div', { class: 'top' }, h('button', { class: 'iconbtn', text: '←', 'aria-label': 'Back', onclick: function () { if (sess && !sess.ended) renderPlay(); else if (sess) renderSummary(); else goHome(); } }), h('div', { class: 'brand', text: 'Settings & cosmetics' })),
      h('div', { class: 'card' }, h('h2', { text: 'Themes' }), h('p', { class: 'small muted', text: 'Unlocked purely by practice — every correct answer counts, no luck involved.' }), themes),
      h('div', { class: 'card' }, h('h2', { text: 'Avatars' }), avs),
      h('div', { class: 'card' }, h('h2', { text: 'Bonus track' }), h('p', { class: 'small muted', text: 'The discrete pack (sets, logic, counting, probability) is not on the MATH 138 final. It only shows in Classic practice.' }),
        h('button', { class: 'btn', id: 'disctoggle', text: S.settings.track === 'disc' ? 'Switch Classic practice back to Calculus' : 'Bonus: discrete pack in Classic practice',
          onclick: function () { setTrack(S.settings.track === 'disc' ? 'calc' : 'disc'); S.settings.view = 'classic'; save(); leaveSession(); renderHome(); } })),
      h('div', { class: 'card' }, h('h2', { text: 'Feel' }),
        h('label', { class: 'row' }, h('input', { type: 'checkbox', id: 'snd', checked: S.settings.sound, onchange: function (e) { S.settings.sound = e.target.checked; save(); if (S.settings.sound) sfx.good(0); } }), h('span', { text: 'Sound effects (off by default)' })),
        h('label', { class: 'row' }, reduce, h('span', { text: 'Reduce motion (no confetti or shaking)' })),
        h('label', { class: 'row' }, h('input', { type: 'checkbox', id: 's3d', checked: !!S.settings.stage3d, onchange: function (e) { S.settings.stage3d = e.target.checked; save(); } }), h('span', { text: '3D fighters (beta)' })),
        h('p', { class: 'small muted', text: 'Shows the fight stage in 3D when this device can. Off: the 2D stage.' })),
      h('div', { class: 'card' }, h('h2', { text: 'Your data' }),
        h('p', { class: 'small muted', text: 'Everything is saved only in this browser (localStorage). Nothing is sent anywhere.' }),
        h('div', { class: 'row' },
          h('button', { class: 'btn', text: 'Export progress (.json)', onclick: function () { var a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })), download: 'math138-progress.json' }); document.body.appendChild(a); a.click(); a.remove(); } }),
          h('button', { class: 'btn', text: 'Reset all progress…', onclick: function () { if (confirm('Erase all progress, streak, and unlocks from this browser? This cannot be undone.')) { try { localStorage.removeItem(KEY); } catch (e) { } S = C.migrate(null); FG.ensure(S); memStore = null; sess = null; applyLook(); goHome(); } } }))),
      h('div', { class: 'card small muted' }, h('b', { text: 'About the problems. ' }), 'Everything here is an unofficial practice set written for this prototype, following the MATH 138 section list from your Canvas. It is not official course material and may not match your exams. Official problems you add under problems/official/ show an "Official:" label with their source.'));
  }

  // keyboard: 1-4 picks a choice
  document.addEventListener('keydown', function (e) {
    if (!sess || sess.ended || !sess.cur || sess.cur.solved || sess.cur.revealed || document.getElementById('nudge')) return;
    if (e.target && e.target.tagName === 'INPUT') return;
    var it = sess.cur.item;
    if (it.type === 'steps') {
      var cs = curStep(); if (!cs) return;
      var choices = cs.step.kind === 'mc' ? cs.step.choices : (cs.ss.assist ? cs.ss.assistChoices.choices : null);
      if (choices && /^[1-9]$/.test(e.key)) { var k = +e.key - 1; if (k < choices.length && !cs.ss.tried[k]) submitStep(k); }
      return;
    }
    var mc = it.type === 'mc' || sess.cur.assist;
    if (mc && /^[1-9]$/.test(e.key)) { var i = +e.key - 1, n = it.type === 'mc' ? it.choices.length : sess.cur.assistChoices.choices.length; if (i < n && !sess.cur.tried[i]) submit(i); }
  });

  // =====================================================================================
  // FIGHT MODE — a 2D fight skin over the same step engine (fight.js holds the pure rules)
  // =====================================================================================
  var windT = 0;
  function goHome() { if (S.settings.view === 'classic') renderHome(); else renderArena(); }
  function startFight(opp, cardIdx) { clearTimeout(windT); S.settings.view = 'fight'; save(); startSession({ fight: opp, cardIdx: cardIdx }); }

  // ----- stylized low-poly fighters (inline SVG, no assets) -----
  function fighterG(cls, colors, x, mirror, badge, id, clip) {   // the roster lives in fighters.js (M138Fighters) + fighters.css
    return window.M138Fighters.fighter(id || 'player', { cls: cls, colors: colors, x: x, mirror: mirror, clip: clip });
  }
  function stageSVG(opp, hp, state) {                                // state = the .stage classes ('windup dodge', 'counter-jab', 'ko', …)
    return window.M138Fighters.stage(opp, FG.look(S.fight), state);
  }

  // ----- events from the step engine -----
  function fightCorrect(pace, clean, problemDone) {
    var f = sess.fight, res = FG.onCorrect(S.fight, sess, { clean: clean, pace: pace }, Math.random);
    f.counters++;
    var mv = FG.moveById(S.fight.equip.move);
    var roundOver = problemDone && sess.done >= sess.len && !sess.cur.detour;
    f.anim = roundOver ? 'ko' : (pace === 'recall' ? 'dodge' : 'counter-' + mv.anim);
    f.fx = roundOver ? 'K.O.!' : (pace === 'recall' ? 'DODGE!' : mv.name + '!');
    if (res.loot) {
      f.loot.push(res.loot);
      if (res.loot.kind === 'xp') { S.totals.sparks += res.loot.xp; sess.sparks += res.loot.xp; }
      f.lootNew = res.loot;
    }
    save();
  }
  function fightHit(note, why) {
    var f = sess.fight; FG.onHit(S.fight, sess, why); f.hits++;
    var cs = curStep(); if (cs) cs.ss.untimed = true;            // after a hit the step is untimed: no double punishment
    f.anim = 'hit'; f.fx = why === 'timeout' ? 'TOO SLOW' : 'HIT';
    save();
  }
  function fightTimeout() {
    windT = 0;
    var cur = sess && sess.cur, cs = curStep(); if (!sess || !sess.fight || !cs || cs.ss.done) return;
    cs.ss.wrong++;
    var hint = cs.step.hints && cs.step.hints[0];
    cur.msgs = cur.msgs.filter(function (m) { return !m.wrongNote; });
    cur.msgs.push({ cls: 'warn', wrongNote: true, text: '⏱ The punch landed before you answered. This is a Recall Step: the fact to remember is below. The Wind-up is off for this Step now.' + (hint ? '\n💡 ' + hint : '') });
    fightHit('', 'timeout'); sfx.soft(); renderPlay();
  }

  // ----- teacher-style worked solution + table / plot steps (shared by classic and fight views) -----
  var MF = window.M138Math, KD = ST.KINDS || {};
  function mh(tag, cls, text, attrs) { var a = { class: cls, html: MF.render(text) }; if (attrs) Object.keys(attrs).forEach(function (k) { a[k] = attrs[k]; }); return h(tag, a); }
  function cellText(c, v) { if (c.in === 'pick') return v === '' || v === undefined || v === null ? '' : c.opts[v]; return v === undefined || v === null ? '' : String(v).replace(/^-/, '−'); }
  // read-only table (completed work, or the answer when revealed)
  function tableView(step, val) {
    var k = 0, cells = (val && val.cells) || [];
    return h('table', { class: 'ttab done' }, h('tr', {}, step.headers.map(function (hd) { return mh('th', '', hd); })),
      step.rows.map(function (row) { return h('tr', {}, row.map(function (c) { if (c && typeof c === 'object' && c.in) { var v = cells[k++]; return h('td', { class: 'filled', text: cellText(c, v) }); } return mh('td', '', c === null || c === undefined ? '' : String(c)); })); }));
  }
  // ---- plot geometry ----
  function plotGeom(step) {
    var g = step.grid, cols = Math.round((g.x1 - g.x0) / g.dx), rows = Math.round((g.y1 - g.y0) / g.dy), u = Math.min(300 / cols, 300 / rows), p = 20;
    return { g: g, cols: cols, rows: rows, u: u, p: p, W: cols * u + 2 * p, H: rows * u + 2 * p, X: function (x) { return p + (x - g.x0) / g.dx * u; }, Y: function (y) { return p + (g.y1 - y) / g.dy * u; } };
  }
  function plotSVG(step, val, marks, interactive) {
    var G = plotGeom(step), g = G.g, s = '', i, x, y;
    s += '<svg class="plotsvg" viewBox="0 0 ' + G.W.toFixed(1) + ' ' + G.H.toFixed(1) + '" role="img" aria-label="Graph of f on a grid">';
    s += '<defs><clipPath id="pclip"><rect x="' + G.p + '" y="' + G.p + '" width="' + (G.cols * G.u) + '" height="' + (G.rows * G.u) + '"/></clipPath></defs>';
    if (step.mode === 'regions') {                     // tint each stretch with the chosen label
      var cuts = [g.x0].concat(step.cuts, [g.x1]), segs = (val && val.segs) || [];
      for (i = 0; i + 1 < cuts.length; i++) { var sv = segs[i], bad = marks && marks.segs && marks.segs.indexOf(i) >= 0;
        if (sv !== undefined && sv !== null && sv !== '') s += '<rect class="seg s' + sv + (bad ? ' bad' : '') + '" x="' + G.X(cuts[i]) + '" y="' + G.p + '" width="' + (G.X(cuts[i + 1]) - G.X(cuts[i])) + '" height="' + (G.rows * G.u) + '"/>'; }
    }
    for (i = 0; i <= G.cols; i++) { x = g.x0 + i * g.dx; s += '<line class="gl' + (x === 0 ? ' ax' : '') + '" x1="' + G.X(x) + '" y1="' + G.p + '" x2="' + G.X(x) + '" y2="' + (G.H - G.p) + '"/>'; }
    for (i = 0; i <= G.rows; i++) { y = g.y0 + i * g.dy; s += '<line class="gl' + (y === 0 ? ' ax' : '') + '" x1="' + G.p + '" y1="' + G.Y(y) + '" x2="' + (G.W - G.p) + '" y2="' + G.Y(y) + '"/>'; }
    var ly = g.y0 <= 0 && g.y1 >= 0 ? G.Y(0) + 13 : G.H - 5, lx = g.x0 <= 0 && g.x1 >= 0 ? G.X(0) - 5 : G.p - 5;
    for (i = 0; i <= G.cols; i++) { x = g.x0 + i * g.dx; if (x !== 0) s += '<text class="tk" x="' + G.X(x) + '" y="' + Math.min(G.H - 3, ly) + '" text-anchor="middle">' + MF.esc(String(x).replace('-', '−')) + '</text>'; }
    for (i = 0; i <= G.rows; i++) { y = g.y0 + i * g.dy; if (y !== 0) s += '<text class="tk" x="' + Math.max(10, lx) + '" y="' + (G.Y(y) + 4) + '" text-anchor="end">' + MF.esc(String(y).replace('-', '−')) + '</text>'; }
    (step.curves || (step.curve && step.curve.length ? [step.curve] : [])).forEach(function (cv) { // `curves`: several pieces (piecewise graphs)
      s += '<polyline class="curve" clip-path="url(#pclip)" points="' + cv.map(function (pt) { return G.X(pt[0]).toFixed(1) + ',' + G.Y(pt[1]).toFixed(1); }).join(' ') + '"/>'; });
    if (step.mode === 'regions') step.cuts.forEach(function (c) { s += '<line class="cut" x1="' + G.X(c) + '" y1="' + G.p + '" x2="' + G.X(c) + '" y2="' + (G.H - G.p) + '"/>'; });
    if (step.mode === 'points') {
      var pts = (val && val.pts) || [], wrong = (marks && marks.wrong) || [], checked = !!marks;
      pts.forEach(function (pt, k) { s += '<circle class="pt' + (checked ? (wrong.indexOf(k) >= 0 ? ' bad' : ' ok') : '') + '" cx="' + G.X(pt[0]) + '" cy="' + G.Y(pt[1]) + '" r="7"/>'; });
      if (interactive) for (i = 0; i <= G.cols; i++) for (var j = 0; j <= G.rows; j++) {      // one invisible tap square per grid point = snap-to-grid
        x = g.x0 + i * g.dx; y = g.y0 + j * g.dy;
        s += '<rect class="hit" data-x="' + x + '" data-y="' + y + '" x="' + (G.X(x) - G.u / 2) + '" y="' + (G.Y(y) - G.u / 2) + '" width="' + G.u + '" height="' + G.u + '"><title>(' + x + ', ' + y + ')</title></rect>';
      }
    }
    return s + '</svg>';
  }
  function ptsText(pts) { return pts.length ? pts.map(function (p) { return '(' + String(p[0]).replace('-', '−') + ', ' + String(p[1]).replace('-', '−') + ')'; }).join('  ') : 'none yet'; }
  function regionLabel(step, i) { var lo = i === 0 ? '−∞' : String(step.cuts[i - 1]).replace('-', '−'), hi = i === step.cuts.length ? '∞' : String(step.cuts[i]).replace('-', '−'); return '(' + lo + ', ' + hi + ')'; }
  // the stacked, handwritten-style work: every finished step becomes a line of the solution
  function workSheet(it, cur, upto) {
    var n = Math.min(upto, it.steps.length); if (!n) return null;
    var sheet = h('div', { class: 'work', role: 'list', 'aria-label': 'Worked solution so far' });
    for (var i = 0; i < n; i++) {
      var st = it.steps[i], sx = cur.ss[i], body = h('div', { class: 'wb' });
      var val = sx.final || (KD[st.kind] ? KD[st.kind].solution(st) : null);
      if (st.kind === 'table') body.appendChild(h('div', { class: 'wtab' }, tableView(st, val)));
      if (st.kind === 'plot') body.appendChild(h('div', { class: 'wplot', html: plotSVG(st, val, null, false) }));
      if (st.work) body.appendChild(mh('div', 'wt', st.work));
      else if (st.kind !== 'table' && st.kind !== 'plot') body.appendChild(h('div', { class: 'wt' }, mh('span', 'wq', st.prompt.replace(/\s*[?:=]\s*$/, '') + ': '), mh('b', '', st.answerText)));
      sheet.appendChild(h('div', { class: 'wline' + (sx.revealed ? ' shown' : ''), role: 'listitem' }, h('span', { class: 'wn', text: (i + 1) + '.' }), body, sx.revealed ? h('span', { class: 'wshown', text: 'shown' }) : null));
    }
    return sheet;
  }
  function tableInput(step, ss) {
    var ics = KD.table.cells(step), inputs = [];
    if (!ss.draft) ss.draft = { cells: ics.map(function () { return ''; }) };
    if (!ss.marks) ss.marks = [];
    var firstNum = ics.map(function (ic) { return ic.cell.in; }).indexOf('num');
    if (ss.active === undefined || ss.active === null) ss.active = firstNum;
    function mark(k, el) { el.classList.remove('ok', 'bad'); if (ss.marks[k]) el.classList.add(ss.marks[k]); }
    function edited(k) { ss.marks[k] = null; mark(k, inputs[k]); }
    function setActive(k) { ss.active = k; inputs.forEach(function (el, j) { el.classList.toggle('active', j === k); }); }
    var k = 0, tbl = h('table', { class: 'ttab' }, h('tr', {}, step.headers.map(function (hd) { return mh('th', '', hd); })));
    step.rows.forEach(function (row, r) {
      var tr = h('tr', {});
      row.forEach(function (c, ci) {
        if (!(c && typeof c === 'object' && c.in)) { tr.appendChild(mh('td', '', c === null || c === undefined ? '' : String(c))); return; }
        var idx = k++, label = (typeof row[0] === 'string' ? MF.strip(row[0]) : 'row ' + (r + 1)) + ', ' + MF.strip(step.headers[ci]), el;
        if (c.in === 'num') {
          el = h('input', { class: 'tcell', type: 'text', inputmode: 'none', autocomplete: 'off', placeholder: '?', 'aria-label': label, 'data-cell': String(idx), value: ss.draft.cells[idx] || '' });
          el.addEventListener('focus', function () { setActive(idx); });
          el.addEventListener('input', function () { ss.draft.cells[idx] = el.value; edited(idx); });
          el.addEventListener('keydown', function (e) { if (e.key === 'Enter') checkTable(); });
        } else {
          el = h('button', { class: 'tcell ' + c.in, type: 'button', 'aria-label': label + ' (tap to change)', 'data-cell': String(idx) });
          var show = function () { var v = ss.draft.cells[idx]; el.textContent = v === '' || v === undefined || v === null ? (c.in === 'sign' ? '+ / −' : 'tap ▾') : cellText(c, v); el.classList.toggle('empty', v === '' || v === undefined || v === null); };
          el.addEventListener('click', function () {
            var v = ss.draft.cells[idx];
            ss.draft.cells[idx] = c.in === 'sign' ? (v === '+' ? '−' : '+') : (v === '' || v === undefined || v === null ? 0 : (Number(v) + 1) % c.opts.length);
            show(); edited(idx);
          });
          show();
        }
        inputs[idx] = el; mark(idx, el);
        tr.appendChild(h('td', {}, el));
      });
      tbl.appendChild(tr);
    });
    setActive(ss.active);
    function checkTable() { submitStep({ cells: ss.draft.cells.slice() }); }
    var nums = ics.map(function (ic, j) { return ic.cell.in === 'num' ? j : -1; }).filter(function (j) { return j >= 0; });
    var wrap = h('div', { class: 'tablestep' }, h('div', { class: 'tblscroll' }, tbl));
    if (nums.length) {
      var proxy = { get value() { return ss.active >= 0 ? (ss.draft.cells[ss.active] || '') : ''; },
        set value(v) { if (ss.active < 0) return; ss.draft.cells[ss.active] = v; inputs[ss.active].value = v; edited(ss.active); } };
      wrap.appendChild(h('div', { class: 'row tight' }, h('span', { class: 'small muted grow', text: 'Tap a ? box, then use the pad. Tap +/− and ▾ boxes to cycle.' }),
        nums.length > 1 ? h('button', { class: 'btn small', type: 'button', text: 'next box ▸', onclick: function () { var at = nums.indexOf(ss.active); setActive(nums[(at + 1) % nums.length]); } }) : null));
      wrap.appendChild(numpad(proxy, checkTable));
    } else wrap.appendChild(h('div', { class: 'small muted', text: 'Tap each box to cycle through the options.' }));
    wrap.appendChild(h('button', { class: 'btn primary big', id: 'checktable', type: 'button', style: 'margin-top:8px', text: 'Check table ✓', onclick: checkTable }));
    return wrap;
  }
  function plotInput(step, ss) {
    if (!ss.draft) ss.draft = step.mode === 'regions' ? { segs: step.cuts.concat([0]).map(function () { return ''; }) } : { pts: [] };
    var holder = h('div', { class: 'plotbox' }), info = h('div', { class: 'small plotinfo' }), segRow = h('div', { class: 'segrow' });
    function draw() {
      holder.innerHTML = plotSVG(step, ss.draft, ss.marks, step.mode === 'points');
      if (step.mode === 'points') info.textContent = 'Placed: ' + ptsText(ss.draft.pts);
      else { segRow.replaceChildren(); ss.draft.segs.forEach(function (v, i) { var bad = ss.marks && ss.marks.segs && ss.marks.segs.indexOf(i) >= 0;
        segRow.appendChild(h('button', { class: 'segbtn' + (v === '' ? ' empty' : ' s' + v) + (bad ? ' bad' : ''), type: 'button', 'data-seg': String(i), 'aria-label': 'On ' + regionLabel(step, i) + ' (tap to change)',
          onclick: function () { ss.draft.segs[i] = v === '' ? 0 : (v + 1) % step.opts.length; ss.marks = null; draw(); } }, h('span', { class: 'small', text: regionLabel(step, i) }), h('b', { text: v === '' ? 'tap ▾' : step.opts[v] }))); }); }
    }
    if (step.mode === 'points') holder.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.getAttribute || t.getAttribute('data-x') === null) { var cl = t && t.closest ? t.closest('[data-x]') : null; if (!cl) return; t = cl; }
      var x = +t.getAttribute('data-x'), y = +t.getAttribute('data-y'), pts = ss.draft.pts, at = -1;
      pts.forEach(function (p, i) { if (p[0] === x && p[1] === y) at = i; });
      if (at >= 0) pts.splice(at, 1); else pts.push([x, y]);
      ss.marks = null; draw();
    });
    draw();
    var acts = h('div', { class: 'row tight' },
      step.mode === 'points' ? h('button', { class: 'btn small', type: 'button', text: '↶ Undo', onclick: function () { ss.draft.pts.pop(); ss.marks = null; draw(); } }) : null,
      h('button', { class: 'btn small', type: 'button', text: 'Clear', onclick: function () { ss.draft = null; ss.marks = null; var fresh = plotInput(step, ss); wrap.replaceWith(fresh); } }),
      h('span', { class: 'grow' }));
    var wrap = h('div', { class: 'plotstep' }, holder, step.mode === 'points' ? info : segRow, acts,
      h('button', { class: 'btn primary big', id: 'checkplot', type: 'button', style: 'margin-top:8px', text: step.mode === 'points' ? 'Check points ✓' : 'Check marks ✓', onclick: function () { submitStep(JSON.parse(JSON.stringify(ss.draft))); } }));
    return wrap;
  }
  // one input area for any step kind; `tap` = fight mode (number pad instead of the system keyboard)
  function stepInput(box, step, ss, tap) {
    if (step.kind === 'table') return box.appendChild(tableInput(step, ss));
    if (step.kind === 'plot') return box.appendChild(plotInput(step, ss));
    var asMC = step.kind === 'mc' || ss.assist, choices = step.kind === 'mc' ? step.choices : (ss.assist ? ss.assistChoices.choices : null);
    if (asMC) {
      var cb = h('div', { class: 'choices' + (tap ? ' big' : ''), role: 'group', 'aria-label': 'Answer choices' });
      choices.forEach(function (c, ci) { cb.appendChild(h('button', { class: ss.tried[ci] ? 'wrong' : '', disabled: !!ss.tried[ci], onclick: function () { submitStep(ci); }, html: (ci + 1) + '.&nbsp; ' + MF.render(c) })); });
      return box.appendChild(cb);
    }
    var inp = h('input', { type: 'text', id: 'ans', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: tap ? 'none' : 'text', placeholder: tap ? 'Tap the pad (or type)' : 'Your answer', 'aria-label': 'Your answer' });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submitStep(inp.value); });
    var dec = step.kind === 'dec', fmt = dec ? 'A decimal is fine (' + (step.tol < 0.001 ? '4' : step.tol < 0.01 ? '3' : '2') + ' places is plenty). You can also type pi, e.g. 9pi/2.' : 'Whole numbers, fractions like 3/4, or decimals. Use − or - for negatives.';
    if (tap) { box.appendChild(h('div', { class: 'answer' }, inp)); box.appendChild(numpad(inp, function (v) { submitStep(v); }));
      if (dec) box.appendChild(h('div', { class: 'fmt' }, h('button', { class: 'btn ghost', type: 'button', id: 'pikey', text: 'π', 'aria-label': 'pi', onclick: function () { inp.value += 'pi'; } }), ' ' + fmt)); }
    else { box.appendChild(h('div', { class: 'answer' }, inp, h('button', { class: 'btn', text: 'Check', onclick: function () { submitStep(inp.value); } })));
      box.appendChild(h('div', { class: 'fmt', text: fmt })); }
  }

  // ----- the fight screen -----
  function numpad(inp, onCheck) {
    var keys = ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '−', '0', '.', 'C', '✓'];
    var pad = h('div', { class: 'numpad', role: 'group', 'aria-label': 'Number pad' });
    keys.forEach(function (k) {
      pad.appendChild(h('button', { class: 'k' + (k === '✓' ? ' go' : ''), type: 'button', 'aria-label': k === '✓' ? 'Check' : k === '⌫' ? 'Backspace' : k === 'C' ? 'Clear' : k, text: k === '✓' ? 'Check' : k,
        onclick: function () { if (k === '✓') return onCheck(inp.value); if (k === '⌫') inp.value = inp.value.slice(0, -1); else if (k === 'C') inp.value = ''; else inp.value += (k === '−' ? '-' : k); } }));
    });
    return pad;
  }
  function renderFight() {
    applyLook(); clearTimeout(windT); windT = 0;
    var f = sess.fight, opp = f.opp, cur = sess.cur, it = cur.item, guided = it.type === 'steps', today = todayStr();
    var topic = E.topicById(it.topic), finished = guided ? cur.si >= it.steps.length : (cur.solved || cur.revealed);
    var frac = cur.detour || finished ? 0 : (guided ? cur.si / it.steps.length : 0);
    var hp = Math.max(0, 1 - (sess.done + frac) / sess.len);
    var gl = FG.goal(S.fight, today), rank = FG.styleRank(S.fight.style || 0);
    var live = guided && !finished ? Math.round(cur.xp * sess.mult) : 0;
    var cs = !finished && guided ? curStep() : null;
    var timed = !!(cs && !sess.mock && FG.isTimed(cs.step) && !cs.ss.untimed && !cs.ss.assist);
    // HUD
    var hud = h('div', { class: 'fhud' },
      h('button', { class: 'iconbtn', 'aria-label': 'Leave fight', title: 'Leave (progress is kept)', text: '✕', onclick: function () { endSession(); } }),
      h('div', { class: 'grow' },
        h('div', { class: 'row tight' }, h('b', { class: 'grow', text: opp.badge + ' ' + opp.name }), h('span', { class: 'chip', text: (sess.mock ? 'Problem ' : 'Fight ') + Math.min(sess.done + 1, sess.len) + '/' + sess.len })),
        h('div', { class: 'hpbar', title: 'Opponent' }, h('i', { style: 'width:' + Math.round(hp * 100) + '%' }))),
      h('span', { class: 'chip', title: 'XP this round', text: '✨' + (sess.sparks + live) }));
    var meters = h('div', { class: 'meters' },
      h('span', { class: 'combo2' + (sess.combo >= 5 ? ' max' : ''), text: sess.combo >= 2 ? 'COMBO ×' + sess.combo : 'Combo ' + sess.combo }),
      h('span', { class: 'rank r' + rank, title: 'Style meter (resets on a hit)', text: rank }),
      h('div', { class: 'stylebar grow', title: 'Style ' + (S.fight.style || 0) }, h('i', { style: 'width:' + (S.fight.style || 0) + '%' })),
      h('span', { class: 'small', title: 'Daily goal: solved steps', text: '🎯 ' + gl.steps + '/' + gl.goal + (gl.split ? (sess.mock ? ' · 🎓 ' + Math.min(gl.survey, gl.surveyNeed) + '/' + gl.surveyNeed : ' · 🥊 ' + Math.min(gl.practice, gl.practiceNeed) + '/' + gl.practiceNeed) : '') }));
    var stage = h('div', { class: 'stage ' + (timed ? 'windup ' : '') + (f.anim || ''), html: stageSVG(opp, hp, (timed ? 'windup ' : '') + (f.anim || '')) });
    if (f.fx) stage.appendChild(h('div', { class: 'fxword ' + (f.anim === 'hit' ? 'bad' : ''), text: f.fx }));
    if (f.anim === 'intro') stage.appendChild(h('div', { class: 'introline', text: opp.intro[0] }));
    if (S.settings.stage3d && window.M138Fighters3D && M138Fighters3D.supported()) M138Fighters3D.attach(stage, { player: 'player', opp: opp.id, anim: f.anim, hp: hp, windup: timed, reduce: reduceMotion });
    var wind = null;
    if (timed) {
      var ms = FG.windupMs(cs.step); if (!cs.ss.deadline) cs.ss.deadline = Date.now() + ms;
      var left = Math.max(0, cs.ss.deadline - Date.now());
      stage.style.setProperty('--wu', ms + 'ms'); stage.style.setProperty('--wud', '-' + (ms - left) + 'ms');
      wind = h('div', { class: 'windbar', role: 'timer', 'aria-label': 'Incoming punch' }, h('i', {}), h('span', { text: '⚠ Wind-up: Recall Step, answer before the punch' }));
      windT = setTimeout(fightTimeout, left);
    } else if (cs) {
      var recallNoWind = FG.isTimed(cs.step);   // a Recall Step with its Wind-up off (Survey, after a Hit, or with choices shown)
      wind = h('div', { class: 'chargebar' }, h('span', { text: sess.mock ? '🎓 Survey: no Wind-up on any Step. Write it out like the exam.' : recallNoWind ? '⏱ Recall Step: the Wind-up is off now. Answer to dodge.' : '⚡ Charge-up Step: no Wind-up, take your time. Solve it to counterattack.' }));
    }
    f.anim = null; f.fx = '';
    // problem card
    var card = h('div', { class: 'card fcard', id: 'qcard' });
    card.appendChild(h('div', { class: 'tags' }, h('span', { class: 'chip', text: topic.name }), h('span', { class: 'chip', text: 'Lv ' + it.level + (cur.detour ? ' · warm-up' : '') }), h('span', { class: 'chip', text: it.label })));
    if (f.lootNew) { card.appendChild(h('div', { class: 'loot ' + f.lootNew.rarity, text: '🎁 Loot drop: ' + f.lootNew.name + (f.lootNew.kind === 'xp' ? '' : ' (equip it in the Locker)') })); f.lootNew = null; }
    if (guided) {
      card.appendChild(mh('div', 'prompt', it.prompt));
      var n = it.steps.length, sd = h('div', { class: 'stepdots' });
      it.steps.forEach(function (_, i) { sd.appendChild(h('i', { class: i < cur.si ? 'done' : (i === cur.si ? 'cur' : '') })); });
      card.appendChild(sd);
      var wsF = workSheet(it, cur, cur.si); if (wsF) card.appendChild(wsF);
      if (!finished) {
        var step = cs.step, ss = cs.ss, box = h('div', { id: 'stepbox', class: 'stepbox' });
        box.appendChild(h('div', { class: 'small muted', text: 'Step ' + (cur.si + 1) + ' of ' + n + (FG.isTimed(step) ? ' · ⏱ Recall Step' + (timed ? '' : ' (no Wind-up)') : ' · ⚡ Charge-up Step') }));
        box.appendChild(mh('div', 'prompt step', step.prompt));
        cur.msgs.forEach(function (m) { box.appendChild(mh('div', 'msg ' + m.cls, m.text)); });
        stepInput(box, step, ss, true);
        box.appendChild(fightActs(step.hints, ss, step.kind === 'num' && !ss.assist, function () { ss.hints++; cur.msgs.push({ cls: '', text: '💡 ' + step.hints[ss.hints - 1] }); renderPlay(); },
          function () { ss.assist = true; ss.assistChoices = ST.assistChoices(step, Math.random); renderPlay(); }, function () { revealStep(); }, ss.wrong >= 2));
        card.appendChild(box);
      } else {
        card.appendChild(mh('div', 'msg ' + (cur.revealed ? 'warn' : 'good'), (cur.revealed ? 'Answer: ' + it.answerText + '\n' : '') + it.explain));
      }
    } else {
      card.appendChild(h('div', { class: 'small muted', text: '⚡ Charge-up problem: no Wind-up. Solve it to counterattack.' }));
      card.appendChild(h('div', { class: 'prompt', text: it.prompt }));
      cur.msgs.forEach(function (m) { card.appendChild(h('div', { class: 'msg ' + m.cls, text: m.text })); });
      var smc = it.type === 'mc' || cur.assist, sch = it.type === 'mc' ? it.choices : (cur.assist ? cur.assistChoices.choices : null);
      if (!finished) {
        if (smc) {
          var cb2 = h('div', { class: 'choices big', role: 'group', 'aria-label': 'Answer choices' });
          sch.forEach(function (c, ci) { cb2.appendChild(h('button', { class: cur.tried[ci] ? 'wrong' : '', disabled: !!cur.tried[ci], onclick: function () { submit(ci); }, text: (ci + 1) + '.  ' + c })); });
          card.appendChild(cb2);
        } else {
          var inp2 = h('input', { type: 'text', id: 'ans', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: 'none', placeholder: 'Tap the pad (or type)', 'aria-label': 'Your answer' });
          inp2.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(inp2.value); });
          card.appendChild(h('div', { class: 'answer' }, inp2));
          card.appendChild(numpad(inp2, function (v) { submit(v); }));
        }
        card.appendChild(fightActs(it.hints, cur, it.type === 'num' && !cur.assist, function () { cur.hints++; cur.usedHint = true; cur.msgs.push({ cls: '', text: '💡 ' + it.hints[cur.hints - 1] }); renderPlay(); },
          function () { cur.assist = true; cur.assistChoices = E.makeChoices(it, Math.random); renderPlay(); }, function () { reveal(); }, cur.wrong >= 2, true));
      } else {
        card.appendChild(h('div', { class: 'msg ' + (cur.revealed ? 'warn' : 'good'), text: (cur.revealed ? 'Answer: ' + it.answerText + '\n' : '') + (it.explain || '') }));
      }
    }
    if (finished) {
      (cur.events || []).forEach(function (ev) { var t = evText(ev); if (t) card.appendChild(h('div', { class: 'banner', text: t })); });
      var last = sess.done >= sess.len && !sess.retry.length;
      card.appendChild(h('button', { class: 'btn primary big', id: 'nextbtn', text: last ? (sess.mock ? 'Hand in the Survey ✓' : 'Finish him ✓') : (sess.mock ? 'Next problem ▶' : 'Next Fight ▶'), onclick: function () { advance(); } }));
    }
    $app.replaceChildren(h('div', { class: 'fhead' }, [hud, meters, stage, wind].filter(Boolean)), card);
    if (f.lastItem !== cur) { f.lastItem = cur; var se = document.scrollingElement || document.documentElement; if (se) se.scrollTop = 0; }
    var input = document.getElementById('ans'); if (input && !('ontouchstart' in window)) input.focus({ preventScroll: true });
    maybeNudge();
  }
  function fightActs(hints, st, canAssist, onHint, onAssist, onReveal, stuck, single) {
    var acts = h('div', { class: 'row facts' }), more = st.hints < hints.length;
    acts.appendChild(h('button', { class: 'btn' + (stuck && more ? ' pulse' : ''), disabled: !more, title: 'A hint makes this Step pay ' + C.HINT_COST + ' XP less. XP you already have is never taken away.', text: more ? '💡 Hint (−' + C.HINT_COST + ' XP on this Step)' : '💡 No more hints', onclick: onHint }));
    if (canAssist) acts.appendChild(h('button', { class: 'btn', text: '🔢 Show choices (−' + C.HINT_COST + ' XP on this Step)', onclick: onAssist }));
    acts.appendChild(h('button', { class: 'btn' + (stuck ? ' pulse' : ''), text: '🪜 Easier one first', onclick: function () { clearTimeout(windT); easierItem(); } }));
    acts.appendChild(h('button', { class: 'btn ghost', text: single ? 'Show answer' : 'Show step answer', onclick: function () { clearTimeout(windT); onReveal(); } }));
    return acts;
  }

  // ----- 1 AM nudge: once per night, always tap-past -----
  function maybeNudge() {
    if (document.getElementById('nudge')) return;
    var now = new Date(), today = todayStr();
    if (!FG.shouldNudge(S.fight, now.getHours(), today)) return;
    clearTimeout(windT); windT = 0;                                         // no punch lands while the nudge is up
    var g = FG.goal(S.fight, today);
    var ov = h('div', { id: 'nudge', class: 'nudge', role: 'dialog', 'aria-label': 'Late-night check-in' },
      h('div', { class: 'card' },
        h('h2', { text: '🌙 It\'s past 1 AM' }),
        h('p', { text: 'You\'ve solved ' + g.steps + ' steps today. Sleep is when today\'s reps lock in, and the final is ' + Math.max(0, C.examInfo(today).daysLeft) + ' days out. Good place to stop?' }),
        h('button', { class: 'btn primary big', text: 'Stop for tonight', onclick: function () { FG.dismissNudge(S.fight, today); save(); ov.remove(); if (sess && !sess.ended) endSession(); else goHome(); } }),
        h('button', { class: 'btn', style: 'margin-top:8px', text: 'Keep going', onclick: function () { FG.dismissNudge(S.fight, today); save(); ov.remove(); var c = curStep(); if (c) c.ss.deadline = null; if (sess && !sess.ended && sess.fight) renderPlay(); } })));
    document.body.appendChild(ov);
  }

  // ----- after a round -----
  function renderFightSummary() {
    applyLook();
    if (sess.mock) return renderMockSummary();
    var f = sess.fight, opp = f.opp, today = todayStr(), gl = FG.goal(S.fight, today), card = FG.dailyCard(S, today), nx = FG.nextCardRound(S.fight);
    var nextOpp = nx >= 0 ? FG.opponentById(card.rounds[nx]) : null;
    $app.replaceChildren(topBar(),
      h('div', { class: 'card pop' },
        h('div', { class: 'stage ko mini', html: stageSVG(opp, 0, 'ko') }),
        h('h1', { text: f.won ? 'K.O.! ' + opp.name + ' is down.' : 'Round paused. Nothing lost.' }),
        h('p', { class: 'muted', text: f.won ? opp.intro[1] : 'Every step you solved still counts toward your goal and streak.' }),
        h('div', { class: 'bigstat' }, h('div', {}, h('b', { text: String(f.steps) }), 'steps solved'), h('div', {}, h('b', { text: '×' + sess.bestCombo }), 'best combo'), h('div', {}, h('b', { text: String(f.hits) }), 'hits taken (free)')),
        h('p', { text: '✨ +' + (S.totals.sparks - f.startSparks) + ' XP · 🎯 ' + gl.steps + '/' + gl.goal + ' steps today' }),
        h('div', { class: 'goalbar' }, h('i', { style: 'width:' + gl.pct + '%' })),
        splitBars(gl), surveyCTA(gl),
        sess.streakMsg ? h('div', { class: 'msg good', text: '🔥 ' + sess.streakMsg }) : null,
        f.unlocks.map(function (u) { return h('div', { class: 'banner', text: (u.kind === 'move' ? '🥋 New move: ' : u.kind === 'card' ? '🏆 ' : '🎽 New gear: ') + u.name }); }),
        f.loot.map(function (l) { return h('div', { class: 'loot ' + l.rarity, text: '🎁 ' + l.name }); }),
        sess.events.filter(function (e) { return e.type !== 'easier'; }).map(function (ev) { return h('div', { class: 'banner', text: evText(ev) }); }),
        nextOpp ? h('button', { class: 'btn' + (surveyCTA(gl) ? '' : ' primary big'), style: surveyCTA(gl) ? 'margin-top:8px' : '', text: 'Round ' + (nx + 1) + ': ' + nextOpp.badge + ' ' + nextOpp.name + ' ▶', onclick: function () { startFight(nextOpp, nx); } }) : null,
        h('button', { class: 'btn' + (nextOpp ? '' : ' primary big'), style: 'margin-top:8px', text: 'Fight ' + opp.name + ' again', onclick: function () { startFight(opp, -1); } }),
        h('button', { class: 'btn ghost', style: 'margin-top:8px', text: 'Back to the arena', onclick: function () { sess = null; renderArena(); } })));
    maybeNudge();
  }

  function renderMockSummary() {
    var m = sess.mock, res = m.result, pct = FG.mockScore(m.credit, m.steps), today = todayStr(), gl = FG.goal(S.fight, today);
    $app.replaceChildren(topBar(),
      h('div', { class: 'card pop' },
        h('div', { class: 'stage ko mini', html: stageSVG(FG.MOCK_FINAL, res ? 0 : 0.5, 'ko') }),
        h('h1', { text: res ? '🎓 Survey: ' + res.score + '%' : 'Survey paused at problem ' + Math.min(sess.done + 1, sess.len) + '. Nothing lost.' }),
        res ? h('div', { class: 'msg ' + (res.newBest ? 'good' : ''), text: res.newBest ? (res.prev === null ? '🏅 First Survey score recorded.' : '🏅 New personal best! (was ' + res.prev + '%)') : '🏅 Best so far: ' + res.best + '%' }) : h('p', { class: 'muted', text: 'Only a finished Survey counts toward your best score. So far: ' + pct + '% on ' + m.steps + ' steps.' }),
        res && res.unlocks ? res.unlocks.map(function (u) { return h('div', { class: 'banner', text: '🏆 Final boss down. New gear: ' + u.name }); }) : null,
        h('div', { class: 'bigstat' }, h('div', {}, h('b', { text: m.credit + '/' + m.steps }), 'step credit'), h('div', {}, h('b', { text: sess.done + '/' + sess.len }), 'problems'), h('div', {}, h('b', { text: '×' + sess.bestCombo }), 'best combo')),
        h('p', { class: 'small muted', text: 'Scoring: a clean step is 1 point, a step with a hint or a wrong try is ½, a shown step is 0. No Wind-up, like the real exam (plus your 1.5× time).' }),
        h('p', { text: '🎯 ' + gl.steps + '/' + gl.goal + ' steps today' }), splitBars(gl),
        h('button', { class: 'btn primary big', text: 'Take the Survey again ▶', onclick: function () { startMock(); } }),
        h('button', { class: 'btn ghost', style: 'margin-top:8px', text: 'Back to the arena', onclick: function () { sess = null; renderArena(); } })));
    maybeNudge();
  }
  function startMock() { clearTimeout(windT); S.settings.view = 'fight'; save(); startSession({ fight: FG.MOCK_FINAL, mock: true }); }

  // ----- arena (fight-mode home) -----
  function renderArena() {
    applyLook(); clearTimeout(windT); windT = 0; sess = null;
    var today = todayStr(), fs = S.fight, gl = FG.goal(fs, today), card = FG.dailyCard(S, today), nx = FG.nextCardRound(fs), ex = C.examInfo(today), ss = C.streakStatus(S, today);
    var bossDay = FG.isBossDay(today), lead = !!surveyCTA(gl) || bossDay;   // Dec 15: the Survey is the final boss and leads the arena
    save();
    var cardList = h('ol', { class: 'fcardlist' }, card.rounds.map(function (id, i) { var o = FG.opponentById(id);
      return h('li', { class: card.done[i] ? 'done' : (i === nx ? 'here' : '') }, h('span', { class: 'obadge', style: 'background:' + o.color, text: o.badge }), h('span', { class: 'grow', text: o.name + ' · ' + o.title }), h('span', { text: card.done[i] ? '✅' : (FG.dueCount(S, o, today) ? '🔁' : '') })); }));
    var roster = h('div', { class: 'roster' }, FG.OPPONENTS.map(function (o) {
      var st = FG.opponentStatus(o), due = FG.dueCount(S, o, today), w = fs.wins[o.id] || 0;
      return h('div', { class: 'opp' + (st.playable ? '' : ' locked') },
        h('div', { class: 'row tight' }, h('span', { class: 'obadge', style: 'background:' + o.color, text: o.badge }), h('div', { class: 'grow' }, h('b', { text: o.name }), h('div', { class: 'small muted', text: o.title })), due ? h('span', { class: 'chip', title: 'Spaced review due', text: '🔁 due' }) : null),
        h('div', { class: 'small muted', text: st.playable ? o.intro[0] : st.reason }),
        h('div', { class: 'row tight' }, h('span', { class: 'small grow', text: w ? '🏆 ' + w + ' win' + (w === 1 ? '' : 's') : '🎁 First win: ' + o.move.name }),
          st.playable ? h('button', { class: 'btn small', text: 'Fight', onclick: function () { startFight(o, -1); } }) : h('span', { class: 'chip', text: '🔒 coming soon' })));
    }), h('div', { class: 'opp boss' + (bossDay ? ' today' : ''), id: 'mockcard' },
      h('div', { class: 'row tight' }, h('span', { class: 'obadge', style: 'background:#64748b', text: FG.MOCK_FINAL.badge }), h('div', { class: 'grow' }, h('b', { text: FG.MOCK_FINAL.name }), h('div', { class: 'small muted', text: FG.MOCK_FINAL.title }))),
      h('div', { class: 'small' + (bossDay ? '' : ' muted'), text: (bossDay ? '🔥 FINAL BOSS TODAY. Finish it to earn the ' + FG.BOSS_BELT.name + '. ' : today < FG.BOSS_DAY ? 'The final boss on Dec 15; take it any day for practice. ' : '') + '10 mixed problems in final-exam order (limits → integrals), textbook-style, no Wind-up. ' + (gl.split ? 'Today: ' + Math.min(gl.survey, gl.surveyNeed) + '/' + gl.surveyNeed + ' Survey steps, half of today\'s goal.' : ex.examMode || ex.daysLeft <= 12 ? 'From Dec 12, half of each day\'s goal is Survey steps.' : '') }),
      h('div', { class: 'row tight' }, h('span', { class: 'small grow', text: '🏅 Best Survey score: ' + (fs.bestMock === null || fs.bestMock === undefined ? '—' : fs.bestMock + '%') + (fs.mockRuns ? ' · ' + fs.mockRuns + ' taken' : '') }),
        h('button', { class: 'btn small', id: 'mockbtn', text: 'Take it', onclick: function () { startMock(); } }))));
    // locker
    var moveSel = h('select', { 'aria-label': 'Finisher move', onchange: function (e) { fs.equip.move = e.target.value; save(); renderArena(); } }, fs.moves.map(function (id) { return h('option', { value: id, text: FG.moveById(id).name }); }));
    moveSel.value = fs.equip.move;
    var slots = ['gloves', 'trunks', 'band', 'belt'].map(function (slot) {
      var owned = fs.cosmetics.map(FG.cosmeticById).filter(function (c) { return c && c.slot === slot; });
      var sel = h('select', { 'aria-label': slot, onchange: function (e) { fs.equip[slot] = e.target.value || null; save(); renderArena(); } }, h('option', { value: '', text: slot === 'band' || slot === 'belt' ? 'none' : 'default' }), owned.map(function (c) { return h('option', { value: c.id, text: c.name }); }));
      sel.value = fs.equip[slot] || ''; return h('label', { class: 'slot' }, h('span', { class: 'small muted', text: slot }), sel);
    });
    var totalGear = FG.allCosmetics().length, totalMoves = FG.allMoves().length;
    var preview = FG.OPPONENTS[0];
    $app.replaceChildren(topBar(),
      h('div', { class: 'card hero' },
        h('div', { class: 'stage idle mini', html: stageSVG(nx >= 0 ? FG.opponentById(card.rounds[nx]) : preview, 1) }),
        h('h1', { text: '🥊 MATH 138 Fight Club' }),
        bossDay ? h('button', { class: 'btn primary big', id: 'bosscta', style: 'margin:6px 0', text: '🎓 Final boss today: The Survey ▶', onclick: function () { startMock(); } }) : null,
        ex.done ? null : h('div', { class: 'small', text: (ex.today ? '🎯 Final exam TODAY' : '🎯 Final in ' + ex.daysLeft + ' day' + (ex.daysLeft === 1 ? '' : 's')) + ' · ' + ex.label }),
        h('div', { class: 'row tight', style: 'margin-top:8px' }, h('b', { class: 'grow', text: '🎯 Daily goal: ' + gl.steps + ' / ' + gl.goal + ' solved steps' }), h('span', { class: 'chip hot', text: '🔥 ' + ss.count })),
        h('div', { class: 'goalbar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(gl.goal), 'aria-valuenow': String(gl.steps) }, h('i', { style: 'width:' + gl.pct + '%' })),
        splitBars(gl),
        gl.split ? null : h('div', { class: 'small muted', text: gl.done ? 'Goal hit. Everything past this is bonus reps.' : 'Steps count, not minutes. Wrong answers never cost XP or progress.' })),
      h('div', { class: 'card' },
        h('h2', { text: '📋 Today\'s Fight Card' }), cardList, bossDay ? null : surveyCTA(gl),
        nx >= 0 ? h('button', { class: 'btn' + (lead ? '' : ' primary big'), style: lead ? 'margin-top:8px' : '', text: (surveyCTA(gl) ? 'Bonus: Fight round ' : 'Fight round ') + (nx + 1) + ' ▶', onclick: function () { startFight(FG.opponentById(card.rounds[nx]), nx); } })
          : h('div', { class: 'msg good', text: '🏆 Card complete. Fight anyone below again for bonus reps.' }),
        h('p', { class: 'small muted', text: 'Each round is ' + FG.ROUND_LEN + ' Fights. ⏱ Recall Steps have a short Wind-up; ⚡ Charge-up Steps never do.' })),
      h('div', { class: 'card' }, h('h2', { text: '🥊 Opponents' }), roster),
      h('div', { class: 'card' }, h('h2', { text: '🎽 Locker' }),
        h('label', { class: 'slot' }, h('span', { class: 'small muted', text: 'finisher move' }), moveSel), h('div', { class: 'slots' }, slots),
        h('p', { class: 'small muted', text: 'Moves ' + fs.moves.length + '/' + totalMoves + ' · gear ' + fs.cosmetics.length + '/' + totalGear + '. First wins unlock signature moves; loot drops (only on correct steps) find the rest.' })),
      h('button', { class: 'btn ghost', text: '📚 Classic practice (focus picker, rules sheet)', onclick: function () { S.settings.view = 'classic'; save(); renderHome(); } }));
    maybeNudge();
  }

  applyLook(); S.settings.view = 'fight'; goHome();               // Fight mode is always the home screen on load
  window.__m138 = { state: function () { return S; }, current: function () { return sess && sess.cur ? sess.cur.item : null; },
    fight: function () { return sess && sess.fight ? { opp: sess.fight.opp.id, combo: sess.combo, style: S.fight.style, hits: sess.fight.hits, done: sess.done, len: sess.len, loot: sess.fight.loot.slice(), timed: !!windT, sparks: S.totals.sparks } : null; },
    forceTimeout: function () { if (windT) { clearTimeout(windT); windT = 0; fightTimeout(); return true; } return false; },
    currentStep: function () { var cs = curStep(); if (!cs) return null; var mc = cs.step.kind === 'mc' || cs.ss.assist; return { kind: cs.step.kind, pace: FG.classifyStep(cs.step), showingChoices: mc, correctIdx: cs.step.kind === 'mc' ? cs.step.correct : (cs.ss.assist ? cs.ss.assistChoices.correct : -1), answerText: cs.step.answerText, index: sess.cur.si,
      solution: KD[cs.step.kind] ? JSON.parse(JSON.stringify(KD[cs.step.kind].solution(cs.step))) : null, mode: cs.step.mode || null }; },
    mock: function () { return sess && sess.mock ? { credit: sess.mock.credit, steps: sess.mock.steps, seq: sess.mock.seq.slice(), result: sess.mock.result } : null; },
    submitStep: function (v) { submitStep(v); },
    progress: function () { return sess && sess.cur ? { id: sess.cur.item.id, prompt: sess.cur.item.prompt, si: sess.cur.si, xp: sess.cur.xp, combo: sess.combo, sessSparks: sess.sparks, detour: !!sess.cur.detour } : null; },
    loadItem: function (item) { if (!sess || sess.ended) return false; clearTimeout(windT); windT = 0; sess.cur = newCur(item); renderPlay(); return true; } }; // handles for the local smoke tests
  // ---- Feed tab bridge (feed/feed-tab.js). The feed shares this live save object, so both tabs count the same daily goal and
  //      streak and can't overwrite each other. Nothing here changes fight, Survey, or daily-goal rules. ----
  window.M138App = { state: function () { return S; }, save: save,
    pause: function () { clearTimeout(windT); windT = 0; },          // leaving for the feed: no wind-up punch lands while away
    refresh: function () { if (!sess) goHome(); },                   // back from the feed: redraw the arena/home with the new numbers
    busy: function () { return !!(sess && !sess.ended); } };
  window.addEventListener('storage', function (e) {                  // the game or the feed is open in another browser tab
    if (e.key !== KEY || !e.newValue) return;
    try { S = C.migrate(JSON.parse(e.newValue)); FG.ensure(S); } catch (err) { return; }
    if (!sess) goHome();
  });
})();
