/* Plays one film or live channel inside a box on the page.
   Live channels can be played three ways, because old TV browsers differ in what works:
     hls   hls.js in a background worker
     own   the TV's built-in player
     hls2  hls.js without a worker
   The way that last worked on this TV is remembered and tried first. */
var Player = (function () {
  var WAYS = ["hls", "own", "hls2"];
  var LABEL = { hls: "page player", own: "TV player", hls2: "page player, simple mode", file: "TV player" };
  var loading = null;

  function store(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }

  /* Some TVs refuse a stream only because its label claims a high H.264 level.
     If the exact label is refused, ask again with a common one. */
  function relabel(t) { return String(t).replace(/avc1\.[0-9a-fA-F]{6}/g, "avc1.4d401f"); }
  function patch() {
    var M = window.MediaSource;
    if (!M || M.tvPatched) { return; }
    M.tvPatched = true;
    var ask = M.isTypeSupported, add = M.prototype.addSourceBuffer;
    M.isTypeSupported = function (t) { return ask.call(M, t) || ask.call(M, relabel(t)); };
    M.prototype.addSourceBuffer = function (t) {
      return add.call(this, ask.call(M, t) ? t : relabel(t));
    };
  }

  function withHls(done) {
    if (window.Hls) { done(true); return; }
    if (loading) { loading.push(done); return; }
    loading = [done];
    var s = document.createElement("script");
    function finish(ok) { var w = loading, i; loading = null; for (i = 0; i < w.length; i++) { w[i](ok); } }
    s.src = "hls.min.js";
    s.onload = function () { patch(); finish(true); };
    s.onerror = function () { finish(false); };
    document.body.appendChild(s);
  }

  /* One attempt. Calls end(true) once the picture moves, or end(false, reason).
     small makes it a silent preview at the lowest quality. */
  function attempt(box, item, way, end, small) {
    var v = document.createElement("video"), hls = null, over = false, dead = false, from = -1, began = new Date().getTime(), heard = 0, timer;
    v.setAttribute("preload", "auto");
    if (small) { v.muted = true; v.setAttribute("muted", ""); v.volume = 0; }
    box.innerHTML = ""; box.appendChild(v);

    function finish(ok, why) {
      if (over || dead) { return; }
      over = true;
      /* Never call back before the caller has this attempt in hand. */
      setTimeout(function () { if (!dead) { end(ok, why); } }, 0);
    }
    function start() { var p = v.play(); if (p && p["catch"]) { p["catch"](function () {}); } }
    function stop() {
      if (dead) { return; }
      dead = true; clearInterval(timer);
      if (hls) { hls.destroy(); hls = null; }
      try { v.pause(); v.innerHTML = ""; v.removeAttribute("src"); v.load(); } catch (e) {}
      if (v.parentNode) { v.parentNode.removeChild(v); }
    }

    timer = setInterval(function () {
      var now = new Date().getTime(), wait = heard ? 40000 : 20000;
      if (over) { return; }
      if (v.currentTime > 0) {
        if (from < 0) { from = v.currentTime; }
        if (v.currentTime - from > 0.8) { finish(true); return; }
      }
      if (now - began > wait) { finish(false, heard ? "data arrived but no picture" : "nothing arrived"); }
    }, 300);

    v.onerror = function () {
      var c = v.error ? v.error.code : 0;
      if (!hls) { finish(false, "code " + c); }
    };

    if (way === "file") {
      v.src = item.film; start();
    } else if (way === "own") {
      if (!v.canPlayType("application/vnd.apple.mpegurl")) { finish(false, "not supported"); }
      else {
        var s = document.createElement("source");
        s.type = "application/vnd.apple.mpegurl"; s.src = item.live;
        s.onerror = function () { finish(false, "refused"); };
        v.appendChild(s); start();
      }
    } else {
      withHls(function (ok) {
        if (dead) { return; }
        if (!ok) { finish(false, "player did not load"); return; }
        if (!window.Hls.isSupported()) { finish(false, "not supported"); return; }
        hls = new window.Hls({ enableWorker: way === "hls", startLevel: 0, maxBufferLength: small ? 6 : 20, maxMaxBufferLength: small ? 10 : 40, backBufferLength: 10 });
        hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
          var j, cap = -1;
          for (j = 0; j < hls.levels.length; j++) { if (hls.levels[j].height && hls.levels[j].height <= 720) { cap = j; } }
          if (small) { cap = 0; }
          if (cap >= 0) { hls.autoLevelCapping = cap; }
          start();
        });
        hls.on(window.Hls.Events.FRAG_LOADED, function () { heard = 1; });
        hls.on(window.Hls.Events.ERROR, function (e, d) {
          if (!d.fatal) { return; }
          if (over && d.type === "mediaError") { hls.recoverMediaError(); return; }
          finish(false, d.details + (d.response && d.response.code ? " " + d.response.code : ""));
          if (over && api.lost) { api.lost(d.details); }
        });
        hls.loadSource(item.live); hls.attachMedia(v);
      });
    }
    var api = { video: v, stop: stop, way: way, lost: null };
    return api;
  }

  function order() {
    var best = read("tv-way"), out = [], i;
    if (best && LABEL[best]) { out.push(best); }
    for (i = 0; i < WAYS.length; i++) { if (WAYS[i] !== best) { out.push(WAYS[i]); } }
    return out;
  }

  /* Tries each way in turn. tell(text) reports progress, ready(attempt) and failed(text) end it. */
  function open(box, item, tell, ready, failed) {
    var ways = item.film ? ["file"] : order(), at = 0, now = null, closed = false, notes = [];
    function go() {
      tell(at === 0 ? "Loading. This can take 20 seconds." : "Trying another way to play it, " + (at + 1) + " of " + ways.length + ".");
      now = attempt(box, item, ways[at], function (ok, why) {
        if (closed) { return; }
        if (ok) { if (!item.film) { store("tv-way", ways[at]); } ready(now); return; }
        notes.push(ways[at] + ": " + why);
        now.stop(); at++;
        if (at < ways.length) { go(); } else { failed(notes.join(", ")); }
      });
    }
    go();
    return { stop: function () { closed = true; if (now) { now.stop(); } } };
  }

  return { open: open, attempt: attempt, withHls: withHls, label: LABEL, store: store, read: read };
})();
