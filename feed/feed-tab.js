/* MATH 138 Feed — the "Feed" tab inside the fight-game site (index.html).
   Fight and Feed share ONE save: the feed is handed the game's live, in-memory save object (window.M138App.state(), or the
   test handle window.__m138.state() if the app hook is missing), so a solved step in either tab is the same 150-step daily goal
   and the same streak, and neither tab can overwrite the other's progress.
   The feed lives in a shadow root, so the site's style.css never reaches it and feed.css (scoped to .feed-tab) never leaks out.
   Tabs: index.html#feed opens the feed directly; the tab bar switches without reloading. */
(function () {
  'use strict';
  var bar = document.getElementById('tabbar'), host = document.getElementById('feedTab'), appEl = document.getElementById('app');
  if (!bar || !host || !appEl || !window.M138Feed) return;
  var C = window.M138Core, FG = window.M138Fight, FC = window.M138FeedCore;

  // the app side of the shared save (app.js exposes M138App; fall back to the smoke-test handle)
  function app() {
    if (window.M138App) return window.M138App;
    var t = window.__m138; if (!t || !t.state) return null;
    return { state: t.state, save: function () { try { localStorage.setItem(FC.KEY_GAME, JSON.stringify(t.state())); } catch (e) { } }, pause: function () { }, refresh: null, busy: function () { return !!(t.current && t.current()); } };
  }
  var dirty = false;   // the feed changed the save since the fight last drew it (only matters without the app hook)
  var shared = {
    load: function () { var a = app(); if (a) return a.state(); return FC.loadShared(localStorage, C, FG); },
    save: function (S) { dirty = true; var a = app(); if (a && a.state() === S) a.save(); else FC.saveShared(localStorage, S); }
  };

  var tab = 'fight', feed = null;
  function isFeed() { return tab === 'feed'; }
  function mountFeed() {
    var shadow = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    var link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'feed/feed.css';
    var root = document.createElement('main'); root.className = 'feed-tab in-site'; root.setAttribute('aria-live', 'polite');
    shadow.appendChild(link); shadow.appendChild(root);
    feed = window.M138Feed.mount(root, { shared: shared, active: isFeed, keyTarget: window, isolateKeys: true, host: host, deferStart: true });
    var started = false; function go() { if (!started) { started = true; if (isFeed()) feed.resume(); } }
    link.addEventListener('load', go); link.addEventListener('error', go); setTimeout(go, 700);
    return false;
  }
  function select(name, fromHash) {
    if (name !== 'feed') name = 'fight';
    if (name === tab && (feed || name === 'fight')) return;
    var a = app(), prev = tab; tab = name;
    bar.querySelectorAll('[role=tab]').forEach(function (b) { var on = b.getAttribute('data-tab') === name; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    if (name === 'feed') {
      if (a && a.pause) a.pause();                 // freeze any fight wind-up timer: no punches land while you're away
      appEl.style.display = 'none'; host.style.display = 'block'; document.body.classList.add('feed-on');
      if (!feed) mountFeed(); else feed.resume();
    } else {
      if (feed && prev === 'feed') feed.pause();
      host.style.display = 'none'; appEl.style.display = ''; document.body.classList.remove('feed-on');
      if (a && a.refresh) a.refresh();             // redraw the arena so the goal bar / streak show the feed's steps
      else if (dirty && a && a.busy && !a.busy()) { location.hash = ''; location.reload(); return; }   // no app hook: reload once to redraw
      dirty = false;
    }
    if (!fromHash) { try { history.replaceState(null, '', name === 'feed' ? '#feed' : location.pathname + location.search); } catch (e) { } }
  }
  bar.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tab]'); if (b) select(b.getAttribute('data-tab')); });
  window.addEventListener('hashchange', function () { select(location.hash === '#feed' ? 'feed' : 'fight', true); });
  document.body.classList.add('has-tabs');
  window.M138Tabs = { select: select, current: function () { return tab; }, feed: function () { return feed; } };
  if (location.hash === '#feed') select('feed', true);
})();
