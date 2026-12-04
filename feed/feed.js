/* MATH 138 Feed — UI. Vertical swipe feed of verified Clips. Local-only: state lives in localStorage; nothing leaves the device.
   window.M138Feed.mount(rootEl, opts) builds the feed inside rootEl (which gets class "feed-tab").
   feed.html (body.feed-standalone) mounts itself on #stage; the fight-game site mounts it from feed-tab.js with opts:
     shared:   { load() -> live save object, save(S) }   share the game's in-memory save instead of a private copy
     active(): is the feed on screen? (keys, signals and timers only act while it is)
     keyTarget / isolateKeys: listen on window in the capture phase so the fight's 1–4 shortcuts never fire behind the feed
   Returns { resume(), pause(), destroy?: none }. */
(function () {
  'use strict';
  function mount(stage, opts) {
  opts = opts || {};
  var active = opts.active || function () { return true; };
  stage.classList.add('feed-tab');
  var E = window.M138, ST = window.M138Steps, C = window.M138Core, FG = window.M138Fight, MF = window.M138Math, CL = window.M138Clip, SC = window.M138Scenes, FC = window.M138FeedCore;
  var KD = ST.KINDS || {};
  var CLIPS = (window.M138FeedClips || []).map(function (c) { return CL.normalizeClip(c); }).filter(function (c) { return !!c.verified; });
  var BY_ID = {}; CLIPS.forEach(function (c) { BY_ID[c.id] = c; });

  // ---------- storage (memory fallback when localStorage is blocked, e.g. some file:// setups) ----------
  var store = (function () { try { var k = '__m138feed_probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch (e) { var m = {}; return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; } })();
  var clock = { offset: 0, hour: null };
  function now() { return Date.now() + clock.offset; }
  function hour() { return clock.hour !== null ? clock.hour : new Date(now()).getHours(); }
  function todayStr() { var d = new Date(now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  var shared = opts.shared || { load: function () { return FC.loadShared(store, C, FG); }, save: function (s) { FC.saveShared(store, s); } };
  var fs = FC.loadFeed(store), S = shared.load(), sess = FC.resumeOrNew(fs, now());
  function persist() { fs.session = sess; FC.saveFeed(store, fs); shared.save(S); }
  // ---------- 3D scenes (feed3d.js + the one renderer in fighters3d.js). ON by default when WebGL works; the "3D" rail switch
  // turns it off (fs.settings.scene3d, saved in m138feed.v1). No WebGL / context lost / switch off: the 2D scene shows. ----------
  function scene3dOn() { return !(fs.settings && fs.settings.scene3d === false); }
  var F3 = window.M138FeedScene3D, s3 = F3 && window.M138Fighters3D ? F3.mount({ lite: function () { return stage.classList.contains('lite'); }, enabled: scene3dOn }) : null;
  function scene3d(card, clip) { if (s3 && active() && view && view.card === card) s3.show(card, clip); }
  function cue3d(kind) { if (s3) s3.cue(kind); }
  function btn3d(b) {
    b = b || (view && view.card.querySelector('.rail .b3d')); if (!b) return null;
    var on = scene3dOn(), ok = !!(F3 && F3.available());
    b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('on', on && ok); b.classList.toggle('na', !ok);
    b.title = '3D scenes: ' + (on ? 'on' : 'off') + (ok ? '' : ' (not available in this browser: the 2D scene shows)');
    return b;
  }
  function toggle3d() {
    if (!fs.settings) fs.settings = {};
    fs.settings.scene3d = !scene3dOn(); persist();
    if (s3) { s3.setEnabled(fs.settings.scene3d); if (view) scene3d(view.card, view.clip); }
    btn3d();
    toast(fs.settings.scene3d ? (F3 && F3.available() ? '3D scenes on' : '3D scenes on, but this browser has no WebGL: the 2D scene shows') : '3D scenes off: the 2D scene shows');
  }
  // another browser tab wrote a save: pick it up (the site's app.js adopts m138game.v1 first, so shared.load() returns the new object)
  window.addEventListener('storage', function (e) {
    if (e.key === FC.KEY_GAME) { S = shared.load(); if (view) refreshHud(); }
    else if (e.key === FC.KEY_FEED && !active()) { fs = FC.loadFeed(store); sess = FC.resumeOrNew(fs, now()); view = null; if (s3) s3.setEnabled(scene3dOn()); }
  });

  // ---------- tiny DOM helper ----------
  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v === undefined || v === null || v === false) return;
      if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  // the game's text writes some exponents as ^(…) (e.g. n·u^(n−1)): typeset them as superscripts
  function mh(text) { return MF.render(String(text || '')).replace(/\^\(([^()<>]{1,16})\)/g, '<sup>$1</sup>'); }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var toastEl = h('div', { class: 'feed-toast', role: 'status' });
  var toastT; function toast(t) { var el = toastEl; if (!el.parentNode) stage.appendChild(el); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 2200); }

  // ---------- signals ----------
  function ctx() { var em = FC.easyMode(sess, now(), hour()); return { easy: em.on, reasons: em.reasons, today: todayStr(), now: now(), rng: Math.random }; }
  // All signals stay on this device: they only switch easy mode / lite visuals. See feed-core.js for the feature detection.
  var orientOn = false, motionKind = FC.motionSupport(window);
  function startOrientation() {
    if (orientOn || motionKind === 'none') return; orientOn = true;
    window.addEventListener('deviceorientation', function (e) { if (FC.onOrientation(sess.sig, e, now())) refreshHud(); });
  }
  function askMotion(allow) {            // called from the banner's buttons (a user tap: iOS needs that for the prompt)
    fs.motion.asked = true;
    if (!allow) { fs.motion.allowed = false; persist(); renderBoard(); return; }
    FC.requestMotion(window).then(function (st) { fs.motion.allowed = st === 'granted'; fs.motion.result = st; if (fs.motion.allowed) startOrientation(); persist(); renderBoard(); });
  }
  if (fs.motion.allowed) startOrientation();
  var batteryState = 'pending';
  FC.watchBattery(navigator, function (b) { sess.sig.battery = b; stage.classList.toggle('lite', FC.lite(sess.sig)); refreshHud(); if (s3) s3.kick(); }).then(function (st) { batteryState = st; });

  // ---------- view state for the clip on screen ----------
  var view = null;   // { clip, card, buf, cells[], focus, pts[], segs[], msg, msgCls, bad }
  var events = [];   // test log
  function cur() { return view && view.clip; }
  function prog() { return FC.progressOf(sess, view.clip); }
  function curStep() { var p = prog(); return p.done ? null : view.clip.problem.steps[p.si]; }
  function freshInputs() {
    var s = curStep(); view.buf = ''; view.focus = 0; view.msg = ''; view.msgCls = ''; view.bad = null;
    view.cells = s && s.kind === 'table' ? KD.table.cells(s).map(function () { return ''; }) : [];
    view.pts = []; view.segs = s && s.kind === 'plot' && s.mode === 'regions' ? s.ans.map(function () { return null; }) : [];
  }

  // ---------- navigation (never gated) ----------
  var navLock = 0;
  function show(clipId, dir) {
    var clip = BY_ID[clipId]; if (!clip) return;
    var p = FC.progressOf(sess, clip), fresh = !p.startedAt;
    if (fresh) p.startedAt = now();
    p.shownAt = now();
    var old = view && view.card;
    view = { clip: clip }; freshInputs();
    var card = buildCard(clip, !fresh);
    if (old) {
      card.classList.add(dir > 0 ? 'from-below' : 'from-above'); stage.appendChild(card);
      void card.offsetWidth; card.classList.remove('from-below', 'from-above');
      old.classList.add(dir > 0 ? 'to-above' : 'to-below');
      setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 320);
    } else stage.appendChild(card);
    scene3d(card, clip);
    requestAnimationFrame(function () { if (view && view.card === card) { var bd = card.querySelector('.board'), pp = FC.progressOf(sess, clip); fitStep(bd, clip.id + ':' + pp.si); } });
    if (fresh) setTimeout(function () { if (view && view.card === card) card.classList.add('intro-done'); }, Math.max(1400, clip.beats.questionAt + 500));
    events.push({ t: now(), type: 'show', id: clipId, dir: dir });
    persist();
  }
  function goNext() { var info = FC.next(CLIPS, sess, fs, S, ctx()); events.push({ t: now(), type: 'next', id: info.id, reason: info.reason }); show(info.id, 1); return info; }
  function goBack() { if (sess.idx <= 0) { toast('This is the first clip of the session'); return null; } var id = FC.back(sess); show(id, -1); return id; }

  // ---------- card ----------
  function buildCard(clip, resumed) {
    var card = h('section', { class: 'card w-' + clip.world + (resumed ? ' intro-done' : ''), 'data-clip': clip.id, 'data-world': clip.world });
    view.card = card;
    var scene = h('div', { class: 'scene', html: SC.sceneSVG(clip) });
    scene.appendChild(h('div', { class: 'caption hook', text: clip.beats.hook.text }));
    scene.appendChild(h('div', { class: 'caption payoff' }));
    card.appendChild(scene);
    SC.applyMotion(scene, solvedCount(clip), null, null);
    card.appendChild(h('header', { class: 'hud' }));
    card.appendChild(h('nav', { class: 'rail' }, [
      h('button', { title: 'Back (↑)', 'aria-label': 'Previous clip', text: '▲', onclick: function (e) { e.stopPropagation(); goBack(); } }),
      h('button', { title: 'Next / skip (↓)', 'aria-label': 'Next clip', text: '▼', onclick: function (e) { e.stopPropagation(); goNext(); } }),
      h('button', { title: 'Why this Clip?', 'aria-label': 'Why this Clip', text: '?', onclick: function (e) { e.stopPropagation(); whyPanel(); } }),
      btn3d(h('button', { class: 'b3d', 'aria-label': '3D scenes', text: '3D', onclick: function (e) { e.stopPropagation(); toggle3d(); } }))]));
    var board = h('div', { class: 'board b-' + clip.board, style: '--qat:' + (resumed ? 0 : clip.beats.questionAt) + 'ms' });
    card.appendChild(board);
    card.appendChild(h('div', { class: 'keypad', hidden: 'hidden' }));
    if (!resumed) { var rv = scene.querySelector('#rival .actor-body'); if (rv) rv.classList.add('a-lunge'); }
    refreshHud(card); renderBoard(card);
    return card;
  }
  function solvedCount(clip) { var p = FC.progressOf(sess, clip); return p.done ? clip.problem.steps.length : p.si; }
  function motion(beat) { if (!view) return null; var st = SC.applyMotion(view.card.querySelector('.scene'), solvedCount(view.clip), null, beat); if (st && beat) events.push({ t: now(), type: 'motion', id: view.clip.id, kind: st.kind, k: st.k, phase: st.phase, beat: beat }); return st; }
  function refreshHud(card) {
    card = card || (view && view.card); if (!card) return;
    var hud = card.querySelector('.hud'), today = todayStr(), g = FG.goal(S.fight, today), st = C.streakStatus(S, today), em = FC.easyMode(sess, now(), hour());
    hud.innerHTML = '';
    hud.appendChild(h('div', { class: 'score', title: 'Session Score: solved steps this sitting (the number the feed tries to raise)' }, [h('b', { class: 'solved', text: String(sess.solvedSteps) }), h('span', { text: 'Session Score' })]));
    hud.appendChild(h('div', { class: 'grow' }));
    if (em.on) hud.appendChild(h('div', { class: 'pill easy', title: 'Easy mode (' + em.reasons.join(', ') + '): shorter clips, easier wins. Tap ? for details.', 'data-reasons': em.reasons.join(','), text: '🌙 Easy' }));
    if (FC.lite(sess.sig)) hud.appendChild(h('div', { class: 'pill lite', text: '🔋 lite' }));
    hud.appendChild(h('div', { class: 'pill', title: 'Streak (shared with the fight game)', text: '🔥 ' + st.count }));
    hud.appendChild(h('div', { class: 'pill', title: 'Solved steps today, shared daily goal', text: g.steps + '/' + FG.DAILY_GOAL }));
  }

  function renderBoard(card) {
    card = card || (view && view.card); if (!card || !view || card !== view.card) return;
    var clip = view.clip, p = prog(), board = card.querySelector('.board'), kp = card.querySelector('.keypad'), steps = clip.problem.steps;
    var keepScroll = board.scrollTop;
    board.innerHTML = '';
    board.appendChild(h('div', { class: 'tag' }, [h('b', { text: clip.worldName + ' · Part ' + clip.part }), h('span', { text: clip.topicName + ' · L' + clip.level }), h('span', { text: clip.problem.label || 'Practice set (unofficial)' })]));
    var mk = SC.metaKind(clip);    // the topic's motion, named under the tag (the scene above plays it)
    board.appendChild(h('div', { class: 'motionchip', 'data-motion': mk }, [h('b', { text: 'Motion: ' }), document.createTextNode(SC.META_LABEL[mk] || mk)]));
    var motionAsk = (!fs.motion.asked && motionKind !== 'none' && sess.history.length >= 2) ? h('div', { class: 'banner motion' }, [
      h('div', { text: 'Let the feed notice when you’re lying down (phone tilt only, never leaves this phone)? It switches to shorter clips and easier wins.' }),
      h('div', { class: 'actions' }, [h('button', { class: 'btn primary', text: 'Allow tilt', onclick: function () { askMotion(true); } }), h('button', { class: 'btn', text: 'No thanks', onclick: function () { askMotion(false); } })])]) : null;
    if (FG.shouldNudge(S.fight, hour(), todayStr())) board.appendChild(h('div', { class: 'banner nudge' }, [
      h('div', { text: 'It’s past 1 AM. Sleep helps the final more than one more hour tonight. Your call.' }),
      h('div', { class: 'actions' }, [h('button', { class: 'btn', text: 'Stop for tonight', onclick: function () { FG.dismissNudge(S.fight, todayStr()); persist(); toast('Saved. ' + sess.solvedSteps + ' steps tonight. See you tomorrow.'); renderBoard(); } }),
        h('button', { class: 'btn primary', text: 'Keep going', onclick: function () { FG.dismissNudge(S.fight, todayStr()); persist(); renderBoard(); } })])]));
    board.appendChild(h('div', { class: 'stem hand', html: mh(clip.problem.prompt) }));
    if (clip.problem.figure) board.appendChild(h('div', { class: 'figure', html: figureSVG(clip.problem.figure) }));
    var given = clip.problem.given || [];
    if (given.length) {
      var gl = h('ol', { class: 'work given hand' }, [h('li', { class: 'gh', text: 'Already worked for you (easy win):' })]);
      given.forEach(function (s) { gl.appendChild(h('li', { html: '<span class="gv">✓</span>' + (s.work ? mh(s.work) : mh(s.prompt) + ' → <b>' + MF.render(s.answerText || '') + '</b>') })); });
      board.appendChild(gl);
    }
    var done = h('ol', { class: 'work hand' });
    for (var i = 0; i < p.si; i++) {
      var s = steps[i], ss = p.ss[i];
      done.appendChild(h('li', { html: '<span class="' + (ss.revealed ? 'rv">↺' : 'ok">✓') + '</span>' + (s.work ? mh(s.work) : mh(s.prompt) + ' → <b>' + MF.render(s.answerText || '') + '</b>') }));
    }
    if (p.si) board.appendChild(done);
    kp.hidden = true; kp.innerHTML = '';
    if (p.done) { renderDone(board); }
    else {
      var step = steps[p.si], box = h('div', { class: 'step', 'data-kind': step.kind, 'data-step': String(p.si) });
      box.appendChild(h('div', { class: 'k', text: 'Step ' + (p.si + 1) + ' of ' + steps.length + (step.kind === 'table' ? ' · fill the table' : step.kind === 'plot' ? ' · plot it' : '') }));
      box.appendChild(h('div', { class: 'prompt hand', html: mh(step.prompt) }));
      if (step.kind === 'mc') box.appendChild(mcWidget(step));
      else if (typed(step)) { box.appendChild(numWidget(step)); showKeypad(kp, 'num'); }
      else if (step.kind === 'table') { box.appendChild(tableWidget(step)); if (step.rows.some(function (r) { return r.some(function (c) { return c && c.in === 'num' && !c.range; }) || r.some(function (c) { return c && c.in === 'num'; }); })) showKeypad(kp, 'table'); }
      else if (step.kind === 'plot') box.appendChild(plotWidget(step));
      if (view.msg) box.appendChild(h('div', { class: 'msg ' + view.msgCls, html: mh(view.msg) }));     // notes / hints may carry $…$ math
      var acts = [];
      if (step.kind !== 'mc' && !typed(step)) acts.push(h('button', { class: 'btn primary', text: step.kind === 'table' ? 'Check table' : 'Check', onclick: function () { submit(currentValue()); } }));
      if ((step.hints || []).length > p.ss[p.si].hints) acts.push(h('button', { class: 'btn', text: '💡 Hint', onclick: doHint }));
      acts.push(h('button', { class: 'btn ghost', text: 'Show this step', onclick: doReveal }));
      box.appendChild(h('div', { class: 'actions' }, acts));
      board.appendChild(box);
      board.appendChild(h('div', { class: 'swipehint', text: 'Swipe up or ▼ to skip (free) · ▲ to go back' }));
    }
    if (motionAsk) board.appendChild(motionAsk);
    board.scrollTop = keepScroll;
    fitStep(board, clip.id + ':' + p.si);
    var fc = board.querySelector('.cellnum.focus'); if (fc && fc.offsetTop + 40 > board.scrollTop + board.clientHeight) board.scrollTop = fc.offsetTop - board.clientHeight / 2;
  }
  // a new step: if its prompt is below the fold (e.g. under a graph, above the keypad), scroll just enough to show the prompt and its
  // answer row, keeping as much of the stem / graph in view as fits. Runs again once the card is on screen (a detached board has no size).
  function fitStep(board, key_) {
    var sb = board && board.querySelector('.step'); if (!sb || !view || view.scrolledFor === key_) return;
    if (!board.clientHeight) return;
    view.scrolledFor = key_;
    var pr = sb.querySelector('.prompt'), need = pr ? pr.offsetTop - sb.offsetTop + pr.offsetHeight + 64 : 120;
    var bottom = sb.offsetTop + Math.min(sb.offsetHeight, need);
    if (bottom > board.scrollTop + board.clientHeight) board.scrollTop = Math.min(Math.max(0, sb.offsetTop - 8), bottom - board.clientHeight + 8);
  }
  function renderDone(board) {
    var clip = view.clip, c = ctx(), nid = FC.peekNext(CLIPS, sess, fs, S, c), nx = BY_ID[nid];
    var d = h('div', { class: 'done' });
    d.appendChild(h('div', { class: 'finale', text: '★ ' + clip.beats.finale.text }));
    d.appendChild(h('div', { class: 'cliff' }, [document.createTextNode(clip.beats.cliffhanger.text), nx ? h('small', { class: 'teaser', 'data-next': nx.id, text: 'Next: ' + (nx.teaser || nx.worldName) }) : null]));
    d.appendChild(h('div', { class: 'actions' }, [h('button', { class: 'btn primary', text: 'Next clip ▼', onclick: goNext })]));
    d.appendChild(h('div', { class: 'swipehint', text: 'Swipe up for the next clip' }));
    board.appendChild(d);
  }

  // ---------- a graph drawn on the board (limits from graphs): pieces, open holes, the filled value dot ----------
  function figureSVG(fig) {
    var g = fig.grid, W = 340, H = 190, pad = 22, sx = (W - 2 * pad) / (g.x1 - g.x0), sy = (H - 2 * pad) / (g.y1 - g.y0);
    var X = function (x) { return +(pad + (x - g.x0) * sx).toFixed(1); }, Y = function (y) { return +(H - pad - (y - g.y0) * sy).toFixed(1); };
    var o = '<svg class="plot-svg fig" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="graph of f">';
    for (var x = g.x0; x <= g.x1 + 1e-9; x += g.dx) o += '<line class="gridl" x1="' + X(x) + '" y1="' + pad + '" x2="' + X(x) + '" y2="' + (H - pad) + '"/><text class="tick" x="' + X(x) + '" y="' + (H - 8) + '" text-anchor="middle">' + x + '</text>';
    for (var y = Math.ceil(g.y0 / g.dy) * g.dy; y <= g.y1 + 1e-9; y += g.dy) o += '<line class="gridl" x1="' + pad + '" y1="' + Y(y) + '" x2="' + (W - pad) + '" y2="' + Y(y) + '"/><text class="tick" x="4" y="' + (Y(y) + 3) + '">' + y + '</text>';
    if (g.x0 <= 0 && g.x1 >= 0) o += '<line class="axis" x1="' + X(0) + '" y1="' + pad + '" x2="' + X(0) + '" y2="' + (H - pad) + '"/>';
    if (g.y0 <= 0 && g.y1 >= 0) o += '<line class="axis" x1="' + pad + '" y1="' + Y(0) + '" x2="' + (W - pad) + '" y2="' + Y(0) + '"/>';
    (fig.pieces || []).forEach(function (pc) { var pts = pc.pts.filter(function (p) { return p[1] >= g.y0 - 1 && p[1] <= g.y1 + 1; }); if (pts.length > 1) o += '<polyline class="curve" points="' + pts.map(function (p) { return X(p[0]) + ',' + Y(Math.max(g.y0 - 0.5, Math.min(g.y1 + 0.5, p[1]))); }).join(' ') + '"/>'; });
    (fig.dots || []).forEach(function (d) { o += '<circle class="' + (d.open ? 'hole' : 'dotv') + '" cx="' + X(d.x) + '" cy="' + Y(d.y) + '" r="5.5"/>'; });
    return o + '</svg>';
  }

  // ---------- widgets ----------
  function mcWidget(step) {
    var wrap = h('div', { class: 'choices' });
    step.choices.forEach(function (c, i) {
      wrap.appendChild(h('button', { class: 'choice' + (view.bad === i ? ' bad' : ''), 'data-i': String(i), html: '<b>' + (i + 1) + '.</b> ' + mh(c), onclick: function () { submit(i); } }));
    });
    return wrap;
  }
  // typed answers: 'num' (exact: whole numbers or fractions) and 'dec' (a decimal, checked within its tolerance)
  function typed(s) { return !!s && (s.kind === 'num' || s.kind === 'dec'); }
  function numWidget(step) {
    var ph = step && step.kind === 'dec' ? 'type a decimal with the keypad (e.g. 2.45)' : 'type with the keypad (fractions like 3/4)';
    return h('div', { class: 'numfield', 'data-buf': view.buf, html: view.buf ? MF.render(view.buf.replace(/-/g, '−')) + '<span class="cur"></span>' : '<span class="ph">' + ph + '</span>' });
  }
  function showKeypad(kp, mode) {
    kp.hidden = false;
    ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '−', '0', '.', mode === 'table' ? '→' : 'C', '✓'].forEach(function (k) {
      kp.appendChild(h('button', { class: k === '✓' ? 'ok' : /[0-9.]/.test(k) ? '' : 'fn', 'data-k': k, text: k, onclick: function (e) { e.preventDefault(); key(k); } }));
    });
  }
  function key(k) {
    var s = curStep(); if (!s) return;
    var isTable = s.kind === 'table';
    var get = function () { return isTable ? String(view.cells[view.focus] || '') : view.buf; };
    var set = function (v) { if (isTable) view.cells[view.focus] = v; else view.buf = v; };
    if (k === '✓') { submit(currentValue()); return; }
    if (k === '⌫') set(get().slice(0, -1));
    else if (k === 'C') set('');
    else if (k === '→') { var ics = KD.table.cells(s); for (var j = 1; j <= ics.length; j++) { var n = (view.focus + j) % ics.length; if (ics[n].cell.in === 'num') { view.focus = n; break; } } }
    else if (k === '−') { var v = get(); set(v.charAt(0) === '-' ? v.slice(1) : '-' + v); }
    else if (get().length < 12) set(get() + k);
    renderBoard();
  }
  function tableWidget(step) {
    var ics = KD.table.cells(step), idx = 0, bad = view.bad || null;
    var t = h('table', { class: 'tbl hand' }), hr = h('tr');
    step.headers.forEach(function (x) { hr.appendChild(h('th', { html: mh(x) })); }); t.appendChild(hr);
    step.rows.forEach(function (row) {
      var tr = h('tr');
      row.forEach(function (c) {
        if (!(c && typeof c === 'object' && c.in)) { tr.appendChild(h('td', { html: mh(c) })); return; }
        var my = idx++, td = h('td', { class: bad ? (bad.indexOf(my) >= 0 ? 'bad' : 'good') : '' }), val = view.cells[my];
        if (c.in === 'num') td.appendChild(h('button', { class: 'cellnum' + (view.focus === my ? ' focus' : ''), 'data-cell': String(my), text: val ? String(val).replace(/-/g, '−') : (c.range ? 'test x' : '?'), onclick: function () { view.focus = my; renderBoard(); } }));
        else if (c.in === 'sign') td.appendChild(h('div', { class: 'seg' }, ['+', '−'].map(function (sg) { return h('button', { class: val === sg ? 'on' : '', 'data-cell': String(my), text: sg, onclick: function () { view.cells[my] = sg; view.focus = nextNumCell(step, my); renderBoard(); } }); })));
        else if (c.in === 'pick') td.appendChild(h('div', { class: 'seg' }, c.opts.map(function (o, oi) { return h('button', { class: String(val) === String(oi) ? 'on' : '', 'data-cell': String(my), text: o, onclick: function () { view.cells[my] = oi; renderBoard(); } }); })));
        tr.appendChild(td);
      });
      t.appendChild(tr);
    });
    if (ics[view.focus] && ics[view.focus].cell.in !== 'num') view.focus = nextNumCell(step, view.focus - 1);
    return t;
  }
  function nextNumCell(step, from) { var ics = KD.table.cells(step); for (var j = 1; j <= ics.length; j++) { var n = (from + j + ics.length) % ics.length; if (ics[n].cell.in === 'num' && !view.cells[n]) return n; } return Math.max(0, from); }
  function plotWidget(step) {
    var g = step.grid, W = 340, H = 240, pad = 22, sx = (W - 2 * pad) / (g.x1 - g.x0), sy = (H - 2 * pad) / (g.y1 - g.y0);
    var X = function (x) { return pad + (x - g.x0) * sx; }, Y = function (y) { return H - pad - (y - g.y0) * sy; };
    var o = '<svg class="plot-svg" viewBox="0 0 ' + W + ' ' + H + '">';
    for (var x = Math.ceil(g.x0 / g.dx) * g.dx; x <= g.x1 + 1e-9; x += g.dx) o += '<line class="gridl" x1="' + X(x) + '" y1="' + pad + '" x2="' + X(x) + '" y2="' + (H - pad) + '"/><text class="tick" x="' + X(x) + '" y="' + (H - 6) + '" text-anchor="middle">' + +x.toFixed(2) + '</text>';
    for (var y = Math.ceil(g.y0 / g.dy) * g.dy; y <= g.y1 + 1e-9; y += g.dy) o += '<line class="gridl" x1="' + pad + '" y1="' + Y(y) + '" x2="' + (W - pad) + '" y2="' + Y(y) + '"/><text class="tick" x="4" y="' + (Y(y) + 3) + '">' + +y.toFixed(2) + '</text>';
    if (g.x0 <= 0 && g.x1 >= 0) o += '<line class="axis" x1="' + X(0) + '" y1="' + pad + '" x2="' + X(0) + '" y2="' + (H - pad) + '"/>';
    if (g.y0 <= 0 && g.y1 >= 0) o += '<line class="axis" x1="' + pad + '" y1="' + Y(0) + '" x2="' + (W - pad) + '" y2="' + Y(0) + '"/>';
    var vis = (step.curve || []).filter(function (p) { return p[1] >= g.y0 - 0.5 && p[1] <= g.y1 + 0.5; });
    if (vis.length) o += '<polyline class="curve" points="' + vis.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(Math.max(g.y0 - 0.5, Math.min(g.y1 + 0.5, p[1]))).toFixed(1); }).join(' ') + '"/>';
    if (step.mode === 'regions') {
      var cuts = [g.x0].concat(step.cuts).concat([g.x1]);
      for (var i = 0; i + 1 < cuts.length; i++) {
        var v = view.segs[i], lbl = v === null || v === undefined ? 'tap' : step.opts[v];
        o += '<rect class="band' + (v === null || v === undefined ? '' : ' on' + v) + '" data-seg="' + i + '" x="' + X(cuts[i]) + '" y="' + pad + '" width="' + (X(cuts[i + 1]) - X(cuts[i])) + '" height="' + (H - 2 * pad) + '"/>';
        o += '<text class="bandlbl" x="' + ((X(cuts[i]) + X(cuts[i + 1])) / 2) + '" y="' + (pad + 16) + '" text-anchor="middle" pointer-events="none">' + lbl.replace(/</g, '&lt;') + '</text>';
      }
      step.cuts.forEach(function (c) { o += '<line x1="' + X(c) + '" y1="' + pad + '" x2="' + X(c) + '" y2="' + (H - pad) + '" stroke="#111" stroke-dasharray="4 3"/>'; });
    } else view.pts.forEach(function (p) { o += '<circle class="pt" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="7"/>'; });
    o += '</svg>';
    var wrap = h('div', { class: 'plotwrap', html: o });
    var svg = wrap.firstChild;
    svg.addEventListener('click', function (e) {
      var r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height;
      if (step.mode === 'regions') { var t = e.target.getAttribute && e.target.getAttribute('data-seg'); if (t === null) return; var k = +t, cv = view.segs[k]; view.segs[k] = cv === null || cv === undefined ? 0 : (cv + 1) % step.opts.length; renderBoard(); return; }
      var gx = g.x0 + (px - pad) / sx, gy = g.y0 + (H - pad - py) / sy, snx = g.dx / 2, sny = g.dy / 2;
      gx = Math.round(gx / snx) * snx; gy = Math.round(gy / sny) * sny;
      if (gx < g.x0 || gx > g.x1 || gy < g.y0 || gy > g.y1) return;
      var hit = -1; view.pts.forEach(function (p, i) { if (Math.abs(p[0] - gx) <= snx && Math.abs(p[1] - gy) <= sny) hit = i; });
      if (hit >= 0) view.pts.splice(hit, 1); else view.pts.push([+gx.toFixed(4), +gy.toFixed(4)]);
      renderBoard();
    });
    if (step.mode === 'points') wrap.appendChild(h('div', { class: 'tag', text: view.pts.length ? 'Placed: ' + view.pts.map(function (p) { return '(' + p[0] + ', ' + p[1] + ')'; }).join('  ') : 'Tap the grid to place points (tap again to remove).' }));
    return wrap;
  }
  function currentValue() {
    var s = curStep(); if (!s) return null;
    if (typed(s)) return view.buf;
    if (s.kind === 'table') return { cells: view.cells.slice() };
    if (s.kind === 'plot') return s.mode === 'regions' ? { segs: view.segs.slice() } : { pts: view.pts.slice() };
    return null;
  }

  // ---------- answering ----------
  function submit(input) {
    if (!view || prog().done) return;
    var s = curStep(); if (typed(s) && !String(input).trim()) { view.msg = 'Type an answer first (use the keypad).'; view.msgCls = 'hint'; renderBoard(); return; }
    var t0 = performance.now(), res = FC.answer(sess, fs, view.clip, input, { ST: ST }, now());
    if (res.already) return;
    if (!res.correct) {
      view.msg = (res.note ? res.note : 'Not quite. Try again, take a hint, or show this step.');
      view.msgCls = '';
      if (s.kind === 'mc') view.bad = Number(input);
      if (s.kind === 'table') view.bad = KD.table.bad(s, input);
      play(view.clip.beats.miss, true); motion('missbeat'); cue3d('miss');
      events.push({ t: now(), type: 'miss', id: view.clip.id, step: prog().si });
      persist(); renderBoard(); refreshHud();
      return;
    }
    afterStep(res, t0);
  }
  function afterStep(res, t0) {
    var today = todayStr(), clip = view.clip, p = prog();
    if (res.correct) { var r = FC.sharedStepSolved(S, today, C, FG); if (r.streakMsg) toast(r.streakMsg); }
    else FC.sharedStepRevealed(S);
    if (res.payoff) play(res.payoff, false);
    motion(res.correct ? 'beat' : null);
    cue3d(res.correct ? (res.finished ? 'final' : 'solve') : 'reveal');
    if (res.finished) { FC.sharedClipDone(S, clip, p, today, C, sess.combo); if (res.finale) setTimeout(function () { if (view && view.clip === clip) play(res.finale, false, true); }, res.payoff ? res.payoff.ms : 0); }
    events.push({ t: now(), type: res.correct ? 'solve' : 'reveal', id: clip.id, step: res.step, payoffMs: t0 ? +(performance.now() - t0).toFixed(1) : null });
    freshInputs(); persist(); renderBoard(); refreshHud();
  }
  function doHint() { var t = FC.hint(sess, view.clip); if (t) { view.msg = '💡 ' + t; view.msgCls = 'hint'; persist(); renderBoard(); } }
  function doReveal() { var s = curStep(); var res = FC.reveal(sess, fs, view.clip, now()); if (res.already) return; afterStep(res, 0); view.msg = 'Shown: ' + (s.answerText || ''); view.msgCls = 'hint'; renderBoard(); }

  // payoff beat: caption text immediately + one ≤ 0.8 s animation on the right actor. Input is never blocked.
  // the actors react on top of the topic motion (which feed-scenes.js applyMotion plays on the centre-stage machine)
  var TARGET = { dodge: '#hero .actor-body', jump: '#hero .actor-body', rise: '#hero .actor-body', zap: '#rival .actor-body', push: '#rival .actor-body', shake: '#hero .actor-body' };
  var lastPayoff = null;
  function play(beat, miss, finale) {
    if (!view || !beat) return;
    var card = view.card, cap = card.querySelector('.caption.payoff');
    cap.textContent = beat.text; cap.classList.remove('show', 'miss'); void cap.offsetWidth; cap.classList.add('show'); if (miss) cap.classList.add('miss');
    var sc = card.querySelector('.scene'); if (sc) sc.classList.add('paid');      // the payoff line takes the hook's place, so the machine stays in view
    var el = card.querySelector(TARGET[beat.anim] || '.scene-svg');
    if (el && !stage.classList.contains('lite')) { var cls = 'a-' + beat.anim; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, Math.min(1000, beat.ms || 600)); }
    lastPayoff = { text: beat.text, at: performance.now(), miss: !!miss, finale: !!finale, motion: beat.motion || null, ms: beat.ms || null };
  }

  // ---------- "why this clip?" (transparent personalization) ----------
  function whyPanel() {
    var old = stage.querySelector('.panel'); if (old) { old.remove(); return; }
    var c = ctx(), topics = []; CLIPS.forEach(function (x) { if (topics.indexOf(x.topic) < 0) topics.push(x.topic); });
    var ws = FC.topicWeights(fs, S, topics, { easy: c.easy, today: c.today }).sort(function (a, b) { return b.weight - a.weight; }), tot = ws.reduce(function (a, w) { return a + w.weight; }, 0);
    var sig = sess.sig, med = FC.median(sig.speeds.slice(-5));
    var tn = function (t) { return (E.topicById(t) || {}).name || t; }, here = cur(), pk = here ? FC.pickInfo(sess, here.id) : null;
    var REASON = { warmup: 'the first clip of a sitting is a short level-1 warm-up (an easy first win)', review: 'you skipped it earlier, so it came back for review', easy: 'easy mode is on, so it is a short level-1 clip', weak: 'its topic won the weighted draw below', forward: 'you swiped back and then forward again' };
    var pickHtml = '<p class="why-pick"><b>This clip:</b> ' + (here ? esc(here.worldName + ' Part ' + here.part + ' · ' + tn(here.topic) + ' L' + here.level) : '') + ' — ' + (pk ? REASON[pk.reason] || pk.reason : 'restored from your last sitting') + '.</p>';
    if (pk && pk.odds) pickHtml += '<table class="why-odds"><tr><th>Topic (clips left)</th><th>weight</th><th>chance</th></tr>' + pk.odds.slice().sort(function (a, b) { return b.share - a.share; }).map(function (o) { return '<tr' + (o.topic === pk.topic ? ' class="won"' : '') + '><td>' + esc(tn(o.topic)) + (o.topic === pk.topic ? ' ✓' : '') + '</td><td>' + o.weight.toFixed(2) + '</td><td><b>' + (100 * o.share).toFixed(0) + '%</b></td></tr>'; }).join('') + '</table>';
    var rows = ws.map(function (w) { return '<tr><td>' + esc(tn(w.topic)) + '</td><td>' + w.prior.toFixed(2) + '</td><td>' + w.misses + '/' + w.attempts + '</td><td>' + (100 * w.missRate).toFixed(0) + '%</td><td>' + (w.due ? '✓' : '') + '</td><td><b>' + (100 * w.weight / tot).toFixed(0) + '%</b></td></tr>'; }).join('');
    var p = h('div', { class: 'panel', html: '<h3>Why this Clip?</h3>' + pickHtml + '<h3 style="margin-top:10px">Weak Spot weights (all topics)</h3>' +
      '<p>Topic odds = <code>0.25 + prior + 4 × (miss rate)² (+0.5 if due for review)</code>, miss rate = (misses + 1) / (attempts + 2). Prior = your ranked weak spots from Exams 1–2 and Quizzes 2–9. Attempts mix this feed’s steps with the fight game’s problems.' + (c.easy ? ' Easy mode flattens the odds (√) and serves short level-1 clips.' : '') + '</p>' +
      '<table><tr><th>Topic</th><th>prior</th><th>miss</th><th>rate</th><th>due</th><th>odds</th></tr>' + rows + '</table>' +
      '<h3 style="margin-top:10px">Signals right now</h3><p>Easy mode: <b>' + (c.easy ? 'ON (' + c.reasons.join(', ') + ')' : 'off') + '</b><br>Hour: ' + hour() + ' · session ' + FC.sessionMinutes(sess, now()).toFixed(0) + ' min · miss streak ' + sig.missStreak +
      ' · recent answer time ' + (med ? (med / 1000).toFixed(1) + ' s' : '–') + '<br>Tilt: ' + (fs.motion.allowed ? (sig.lying ? 'lying down' : sig.motion === 'on' ? 'upright' : 'waiting for sensor') : 'off') + ' · battery: ' + (sig.battery ? Math.round(sig.battery.level * 100) + '%' + (sig.battery.charging ? ' charging' : '') : 'not available') +
      '<br>Session Score: ' + sess.solvedSteps + ' solved steps · best ' + fs.totals.bestSession + '</p><p>Nothing here leaves this phone. Battery: ' + batteryState + ' · tilt sensor: ' + motionKind + '.</p>' });
    p.appendChild(h('div', { class: 'actions' }, [h('button', { class: 'btn primary', text: 'Close', onclick: function () { p.remove(); } }), fs.motion.asked && !fs.motion.allowed ? h('button', { class: 'btn', text: 'Turn on tilt', onclick: function () { p.remove(); askMotion(true); } }) : null]));
    stage.appendChild(p);
  }

  // ---------- input: swipe, wheel, keyboard ----------
  var sw = null, suppressClick = false;
  function scrollerCanMove(board, dy) { if (!board) return false; if (dy < 0) return board.scrollTop + board.clientHeight < board.scrollHeight - 2; return board.scrollTop > 2; }
  stage.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || (e.target.closest && (e.target.closest('.plot-svg') || e.target.closest('.panel')))) { sw = null; return; }
    var t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, t: performance.now(), on: false, board: e.target.closest ? e.target.closest('.board') : null };
  }, { passive: true });
  stage.addEventListener('touchmove', function (e) {
    if (!sw || !view) return;
    var t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) < 12 || Math.abs(dy) < Math.abs(dx)) return; if (sw.board && scrollerCanMove(sw.board, dy)) { sw = null; return; } sw.on = true; view.card.classList.add('dragging'); }
    e.preventDefault(); sw.dy = dy; view.card.style.transform = 'translateY(' + (dy * 0.5) + 'px)';
  }, { passive: false });
  stage.addEventListener('touchend', function () {
    if (!sw || !sw.on || !view) { sw = null; return; }
    var dy = sw.dy || 0, v = Math.abs(dy) / Math.max(1, performance.now() - sw.t);
    view.card.classList.remove('dragging'); view.card.style.transform = '';
    suppressClick = true; setTimeout(function () { suppressClick = false; }, 350);
    if (Math.abs(dy) > 70 || (Math.abs(dy) > 30 && v > 0.5)) { if (dy < 0) goNext(); else goBack(); }
    sw = null;
  });
  stage.addEventListener('click', function (e) { if (suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);
  var wheelAcc = 0, wheelT = 0;
  stage.addEventListener('wheel', function (e) {
    var board = e.target.closest && e.target.closest('.board'); if (board && scrollerCanMove(board, -e.deltaY)) return;
    if (e.target.closest && e.target.closest('.panel')) return;
    wheelAcc += e.deltaY; var t = performance.now();
    if (t - wheelT > 700 && Math.abs(wheelAcc) > 60) { wheelT = t; if (wheelAcc > 0) goNext(); else goBack(); wheelAcc = 0; }
  }, { passive: true });
  (opts.keyTarget || document).addEventListener('keydown', function (e) {
    if (!active()) return;
    if (opts.isolateKeys) e.stopPropagation();   // in the site: the hidden fight never sees keys while the feed is on screen
    var tg = e.target;   // keys aimed at a control outside the feed (e.g. the site's tab bar) still do their default (Enter/Space click)
    if (tg && tg.nodeType === 1 && tg !== opts.host && !stage.contains(tg) && /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(tg.tagName)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key, s = view && curStep();
    if (k === 'ArrowDown' || k === 'PageDown' || k === 'j') { e.preventDefault(); goNext(); return; }
    if (k === 'ArrowUp' || k === 'PageUp' || k === 'k') { e.preventDefault(); goBack(); return; }
    if (k === 'Escape') { var pn = stage.querySelector('.panel'); if (pn) pn.remove(); return; }
    if (k === '?') { whyPanel(); return; }
    if (!s) { if (k === 'Enter' || k === ' ') { e.preventDefault(); goNext(); } return; }
    if (k === 'h') { doHint(); return; }
    if (s.kind === 'mc') { var n = parseInt(k, 10); if (n >= 1 && n <= s.choices.length) { e.preventDefault(); submit(n - 1); } return; }
    if (typed(s) || (s.kind === 'table' && KD.table.cells(s)[view.focus] && KD.table.cells(s)[view.focus].cell.in === 'num')) {
      if (/^[0-9.\/]$/.test(k)) { e.preventDefault(); key(k); } else if (k === '-') { e.preventDefault(); key('−'); } else if (k === 'Backspace') { e.preventDefault(); key('⌫'); }
      else if (k === 'Enter') { e.preventDefault(); key('✓'); } else if (k === 'Tab' && s.kind === 'table') { e.preventDefault(); key('→'); }
    } else if (k === 'Enter') { e.preventDefault(); submit(currentValue()); }
  }, !!opts.isolateKeys);

  // ---------- test hooks (used by test/smoke.js; harmless in normal use) ----------
  window.__feed = {
    clips: CLIPS, state: function () { return { sess: sess, fs: fs, S: S }; }, current: cur, progress: function () { return view ? prog() : null; },
    step: function () { return view ? curStep() : null; }, events: events, lastPayoff: function () { return lastPayoff; },
    solution: function () { var s = curStep(); if (!s) return null; if (s.kind === 'mc') return s.correct; if (s.kind === 'num') return s.answerText.replace(/−/g, '-'); if (s.kind === 'dec') return String(s.answer); return KD[s.kind].solution(s); },
    fill: function (v) { var s = curStep(); if (typed(s)) view.buf = String(v); else if (s.kind === 'table') view.cells = v.cells.slice(); else if (s.mode === 'regions') view.segs = v.segs.slice(); else view.pts = v.pts.slice(); renderBoard(); },
    submit: function (v) { submit(v === undefined ? currentValue() : v); }, next: goNext, back: goBack, show: function (id) { var i = sess.history.length; sess.history.push(id); sess.idx = i; show(id, 1); },
    setClock: function (o) { if (o.hour !== undefined) clock.hour = o.hour; if (o.offsetMs !== undefined) clock.offset = o.offsetMs; refreshHud(); },
    setSignals: function (o) { Object.keys(o).forEach(function (k) { sess.sig[k] = o[k]; }); stage.classList.toggle('lite', FC.lite(sess.sig)); refreshHud(); if (s3) s3.kick(); },
    easy: function () { return FC.easyMode(sess, now(), hour()); }, why: whyPanel,
    motion: function () { var m = view && view.card.querySelector('.scene .meta'); return m ? { kind: m.getAttribute('data-kind'), k: +m.getAttribute('data-k'), n: +m.getAttribute('data-n'), phase: m.getAttribute('data-phase'), beat: m.classList.contains('beat') ? 'beat' : m.classList.contains('missbeat') ? 'missbeat' : null } : null; },
    signals: function () { return { battery: batteryState, motion: motionKind, sig: sess.sig }; },
    scene3d: function () { var st = s3 ? s3.state() : { on: scene3dOn(), available: false, attached: false }; st.setting = scene3dOn(); st.s3dClass = !!(view && view.card.querySelector('.scene.s3d')); st.canvases = view ? view.card.querySelectorAll('canvas').length : 0; return st; },
    toggle3d: toggle3d
  };

  // ---------- start / tab visibility ----------
  // resume(): the tab came back on screen. Re-read the shared save (the fight may have changed or replaced it),
  // start a new session after 30 idle minutes, and restart the answer-speed clock so time spent in the fight never counts as "slow".
  function resume() {
    S = shared.load();
    var t = now(), stale = !view || t - (sess.last || 0) >= FC.IDLE_NEW_SESSION_MS;
    if (stale && view) { sess = FC.resumeOrNew(fs, t); if (sess.history.length === 0) { stage.querySelectorAll('.card,.panel').forEach(function (n) { n.remove(); }); view = null; } }
    if (!view) { if (sess.history.length && BY_ID[sess.history[sess.idx]]) show(sess.history[sess.idx], 1); else goNext(); }
    else { FC.progressOf(sess, view.clip).shownAt = t; refreshHud(); renderBoard(); scene3d(view.card, view.clip); btn3d(); }
  }
  function pause() { persist(); if (s3) s3.hide(); }      // the tab hides: give the WebGL canvas up (the Fight may take it)
  if (!CLIPS.length) { stage.textContent = 'No verified clips found (clips/bundle.js).'; return { resume: function () { }, pause: function () { } }; }
  if (opts.deferStart !== true) resume();
  return { resume: resume, pause: pause };
  }

  window.M138Feed = { mount: mount };
  // standalone page (feed.html): mount right away on #stage
  if (document.body && document.body.classList.contains('feed-standalone')) window.M138Feed.instance = mount(document.getElementById('stage'));
})();
