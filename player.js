/* Plays one film or live channel inside a box on the page.
   Live channels can be played three ways, because old TV browsers differ in what works:
     hls   hls.js in a background worker
     own   the TV's built-in player
     hls2  hls.js without a worker
     low   hls.js held at one low quality, for TVs that lose the picture when quality changes
   The way that last worked on this TV is remembered and tried first. A way chosen with
   the "No picture" button is remembered for that channel. */
var Player = (function () {
  var WAYS = ["hls", "own", "hls2", "low"];
  var LABEL = { hls: "page player", own: "TV player", hls2: "page player, simple mode", low: "page player, low quality", file: "TV player" };
  var loading = null;

  function store(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }

  /* Some TVs refuse a stream only because its label claims a high H.264 level.
     If the exact label is refused, ask again with a common one. */
  function relabel(t) { return String(t).replace(/avc1\.[0-9a-fA-F]{6}/g, "avc1.4d401f"); }

  /* Some channels, Real Madrid TV for one, claim level 5.1 for a small picture. A TV decoder
     that stops at 4.1 or 4.2 then plays the sound and shows nothing. The claim is written in
     the video data too, so it is lowered there: in the header (avcC) and wherever it is repeated. */
  var TOP = 42, SAFE = 40;
  function lowerLabel(t) {
    return String(t).replace(/(avc1\.[0-9a-fA-F]{4})([0-9a-fA-F]{2})/g, function (all, head, level) {
      return parseInt(level, 16) > TOP ? head + SAFE.toString(16) : all;
    });
  }
  function lowerData(data, memo) {
    var u = data instanceof Uint8Array ? data : new Uint8Array(data), i, at = -1, n, end = Math.min(u.length - 16, 4000), s;
    for (i = 4; i < end; i++) { if (u[i] === 97 && u[i + 1] === 118 && u[i + 2] === 99 && u[i + 3] === 67) { at = i + 4; break; } }
    if (at > 0) {
      memo.sps = null;
      if (u[at + 3] > TOP) {
        u = new Uint8Array(u); n = u[at + 5] & 31;
        memo.sps = { size: u[at + 6] * 256 + u[at + 7], head: u[at + 8], profile: u[at + 9], flags: u[at + 10], level: u[at + 11] };
        u[at + 3] = SAFE;
        for (i = at + 6; n > 0; n--) { u[i + 5] = SAFE; i += 2 + u[i] * 256 + u[i + 1]; }
      }
    }
    s = memo.sps;
    if (s) {
      for (i = 4, end = u.length - 4; i < end; i++) {
        if (u[i + 3] === s.level && u[i] === s.head && u[i + 1] === s.profile && u[i + 2] === s.flags && u[i - 1] + u[i - 2] * 256 === s.size && !u[i - 3] && !u[i - 4]) { u[i + 3] = SAFE; }
      }
    }
    return u;
  }
  function patch() {
    var M = window.MediaSource;
    if (!M || M.tvPatched) { return; }
    M.tvPatched = true;
    var ask = M.isTypeSupported, add = M.prototype.addSourceBuffer;
    M.isTypeSupported = function (t) { return ask.call(M, lowerLabel(t)) || ask.call(M, relabel(t)); };
    M.prototype.addSourceBuffer = function (t) {
      var low = lowerLabel(t), buffer = add.call(this, ask.call(M, low) ? low : relabel(t)), put = buffer.appendBuffer, memo = {};
      if (String(t).indexOf("video") === 0) {
        buffer.appendBuffer = function (data) { return put.call(buffer, lowerData(data, memo)); };
      }
      return buffer;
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

  /* The smallest picture that is still fit to watch, or the smallest there is. */
  function middle(levels) {
    for (var j = 0; j < levels.length; j++) { if (levels[j].height >= 360) { return j; } }
    return 0;
  }

  /* How many pictures were shown, or -1 if this browser does not count them. The count is
     trusted only after it has worked once on this TV. */
  function frames(v) {
    var q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality().totalVideoFrames : v.webkitDecodedFrameCount;
    if (q > 0) { if (read("tv-counts") !== "1") { store("tv-counts", "1"); } return q; }
    return read("tv-counts") === "1" ? 0 : -1;
  }
  function blind(v) { return !v.videoWidth || frames(v) === 0; }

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
        if (v.currentTime - from > 0.8 && (way === "file" || !blind(v))) { finish(true); return; }
        if (v.currentTime - from > 5) { finish(false, "sound but no picture"); return; }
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
          if (way === "low") { hls.startLevel = hls.loadLevel = middle(hls.levels); }
          else if (cap >= 0) { hls.autoLevelCapping = cap; }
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

  function order(item, after) {
    var out = [], i, first = [read("tv-way-" + item.name), read("tv-way")];
    if (after) { for (i = 1; i <= WAYS.length; i++) { out.push(WAYS[(WAYS.indexOf(after) + i) % WAYS.length]); } return out; }
    first = first.concat(WAYS);
    for (i = 0; i < first.length; i++) { if (LABEL[first[i]] && first[i] !== "file" && out.indexOf(first[i]) < 0) { out.push(first[i]); } }
    return out;
  }

  /* Tries each way in turn. tell(text) reports progress, ready(attempt) and failed(text) end it.
     after: the way that showed no picture, so start with the one that follows it.
     wait: time for the TV to let go of the video before this one. */
  function open(box, item, tell, ready, failed, after, wait) {
    var ways = item.film ? ["file"] : order(item, after), at = 0, now = null, closed = false, notes = [];
    function go() {
      if (closed) { return; }
      tell(at === 0 && !after ? "Loading. This can take 20 seconds." : "Trying another way to play it: " + LABEL[ways[at]] + ".");
      now = attempt(box, item, ways[at], function (ok, why) {
        if (closed) { return; }
        if (ok) {
          if (after) { store("tv-way-" + item.name, ways[at]); } else if (!item.film && !notes.length) { store("tv-way", ways[at]); }
          else if (!item.film) { store(read("tv-way") ? "tv-way-" + item.name : "tv-way", ways[at]); }
          ready(now); return;
        }
        notes.push(ways[at] + ": " + why);
        now.stop(); at++;
        if (at < ways.length) { setTimeout(go, 400); } else { failed(notes.join(", ")); }
      });
    }
    tell("Loading. This can take 20 seconds.");
    setTimeout(go, wait || 0);
    return { stop: function () { closed = true; if (now) { now.stop(); } } };
  }

  return { open: open, attempt: attempt, frames: frames, lowerData: lowerData, withHls: withHls, label: LABEL, store: store, read: read };
})();
