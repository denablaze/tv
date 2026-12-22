/* The screens: channel menu, player and playback test. Channels live in services.js. */
var PAGE_VERSION = 5; /* keep equal to TV_VERSION in services.js */
var PER_PAGE = 12;
var PREVIEW_AFTER = 1500, PREVIEW_FOR = 30000; /* milliseconds */

var screenName = "", focus = null, list = 0, page = 0, shown = 0;
var all = [], playing = null, session = null, video = null, hideAt = 0, failedNow = false, savedAt = 0;
var testRun = 0, testAttempt = null, keysSeen = [], typed = "", typedAt = 0;
var preview = null, previewBox = null, restAt = 0, previewed = null;

function el(id) { return document.getElementById(id); }
function two(n) { return n < 10 ? "0" + n : "" + n; }
function now() { return new Date().getTime(); }
function text(id, t) { var e = el(id); e.innerHTML = ""; e.appendChild(document.createTextNode(t)); }
function clock(s) { s = Math.floor(s || 0); return Math.floor(s / 3600) + ":" + two(Math.floor(s / 60) % 60) + ":" + two(s % 60); }
function add(parent, tag, cls, t) {
  var e = document.createElement(tag);
  if (cls) { e.className = cls; }
  if (t) { e.appendChild(document.createTextNode(t)); }
  parent.appendChild(e);
  return e;
}

/* Everything is sized in rem, so the layout fits any page size without scrolling. */
function fit() {
  var w = window.innerWidth, h = window.innerHeight;
  document.documentElement.style.fontSize = Math.min(w / 96, h / 49.3) + "px";
}

/* Some remotes send both a key press and a click for OK. Only the first one counts. */
var okAt = 0, okNow = false;
function fromKey() { return !okNow && now() - okAt < 500; }
function pressOk() { if (focus && focus.onclick) { okAt = now(); okNow = true; try { focus.onclick(); } finally { okNow = false; } } }

/* ---- Focus: arrows move it, a pointer sets it ---- */
function mark(e) {
  if (focus) { focus.className = focus.className.replace(/ ?\bon\b/, ""); }
  if (e !== focus) { stopPreview(); restAt = now(); previewed = null; }
  focus = e;
  if (e) { e.className = e.className + (e.className ? " on" : "on"); }
}
function button(e, act) {
  e.onmouseover = function () { if (focus !== e) { mark(e); } };
  e.onclick = function () { if (fromKey()) { return false; } mark(e); goFull(); act(); return false; };
}
function choices() {
  var found = el(screenName).getElementsByTagName("a"), out = [], i;
  for (i = 0; i < found.length; i++) { if (found[i].offsetWidth) { out.push(found[i]); } }
  return out;
}
function move(dx, dy) {
  var c = choices(), best = null, score = 1e9, i, a, b, x, y, ahead, side, s;
  if (!focus || !focus.offsetWidth) { mark(c[0]); return true; }
  a = focus.getBoundingClientRect();
  for (i = 0; i < c.length; i++) {
    if (c[i] === focus) { continue; }
    b = c[i].getBoundingClientRect();
    if (dx) {
      ahead = dx > 0 ? b.left - a.right : a.left - b.right;
      side = Math.abs((b.top + b.bottom) - (a.top + a.bottom)) / 2;
    } else {
      ahead = dy > 0 ? b.top - a.bottom : a.top - b.bottom;
      x = Math.max(b.left - a.right, a.left - b.right, 0);
      y = Math.abs(b.left - a.left);
      side = x * 3 + y * 0.2;
    }
    if (ahead < -4) { continue; }
    s = ahead + side * 2;
    if (s < score) { score = s; best = c[i]; }
  }
  if (best) { mark(best); return true; }
  return false;
}

/* ---- Full screen ---- */
function isFull() { return document.fullscreenElement || document.webkitFullscreenElement || document.webkitIsFullScreen; }
function setFull(want) {
  var d = document, r = d.documentElement;
  var f = want ? (r.requestFullscreen || r.webkitRequestFullscreen || r.webkitRequestFullScreen) : (d.exitFullscreen || d.webkitExitFullscreen || d.webkitCancelFullScreen);
  if (!f) { return; }
  try { var p = f.call(want ? r : d); if (p && p["catch"]) { p["catch"](function () {}); } } catch (e) {}
}
function goFull() { if (!isFull() && Player.read("tv-window") !== "1") { setFull(true); } }
function fullLabel() { text("gofull", isFull() ? "Leave full screen" : "Full screen"); }

/* ---- Screens. The browser's Back button returns to the menu. ---- */
function screen(name) {
  var n = ["menu", "play", "test"], i;
  for (i = 0; i < n.length; i++) { el(n[i]).style.display = n[i] === name ? "block" : "none"; }
  screenName = name;
  stopPreview();
}
function enter(name) {
  if (screenName === "menu") { try { history.pushState({ tv: name }, ""); } catch (e) {} }
  screen(name);
}
function leave() { if (history.state && history.state.tv) { history.back(); } else { toMenu(); } }
function toMenu() {
  var i, tiles;
  closePlayer(); stopTest(); screen("menu");
  tiles = el("grid").getElementsByTagName("a");
  if (playing) {
    if (playing.list !== list || Math.floor(playing.place / PER_PAGE) !== page) { list = playing.list; page = Math.floor(playing.place / PER_PAGE); drawList(); }
    i = playing.place - page * PER_PAGE;
    playing = null;
    if (tiles[i]) { mark(tiles[i]); return; }
  }
  mark(tiles[0] || choices()[0]);
}
window.onpopstate = function () { if (screenName !== "menu" && screenName) { toMenu(); } };

/* ---- Menu ---- */
function openList(n) { list = n; page = 0; Player.store("tv-list", String(n)); drawMenu(); }
function drawMenu() {
  var box = el("lists"), i;
  box.innerHTML = "";
  for (i = 0; i < TV_LISTS.length; i++) {
    (function (n) {
      var a = add(box, "a", n === list ? "here" : "", TV_LISTS[n].title);
      button(a, function () { openList(n); mark(el("grid").getElementsByTagName("a")[0]); });
    })(i);
  }
  drawList();
}
function drawList() {
  var L = TV_LISTS[list], pages = Math.ceil(L.items.length / PER_PAGE), box = el("grid"), side = el("lists").getElementsByTagName("a"), i;
  for (i = 0; i < side.length; i++) { side[i].className = i === list ? "here" : ""; }
  stopPreview(); box.innerHTML = "";
  text("title", L.title);
  el("pager").style.display = pages > 1 ? "block" : "none";
  text("count", "Page " + (page + 1) + " of " + pages);
  text("foot", (L.note ? L.note + " " : "Rest on a channel to preview it. Press OK to play. ") + "Version " + TV_VERSION);
  for (i = page * PER_PAGE; i < Math.min(L.items.length, (page + 1) * PER_PAGE); i++) {
    (function (item, place) {
      var a = add(box, "a", "tile");
      a.style.left = (place % 4) * 18.2 + "rem"; a.style.top = Math.floor(place / 4) * 13.8 + "rem";
      a.tvItem = item;
      picture(a, item);
      add(a, "span", "name", (item.live ? item.number + "  " : "") + item.name); add(a, "span", "note", item.note);
      button(a, function () { if (item.url) { location.href = item.url; } else { playItem(item); } });
    })(L.items[i], i - page * PER_PAGE);
  }
}
function turn(n, col) {
  var pages = Math.ceil(TV_LISTS[list].items.length / PER_PAGE), t;
  if (page + n < 0 || page + n >= pages) { return false; }
  page += n; drawList();
  t = el("grid").getElementsByTagName("a");
  mark(t[n > 0 ? 0 : Math.min(t.length - 1, col || 0)]);
  return true;
}

/* A logo if there is one that loads, otherwise the name in large letters. */
function picture(tile, item) {
  var box = add(tile, "span", "pic" + (item.dark ? " dark" : "")), img;
  function word() { box.className = "pic"; box.innerHTML = ""; add(box, "span", "word", item.name); }
  if (!item.logo) { word(); return; }
  img = document.createElement("img");
  if (item.film) { img.className = "still"; }
  img.alt = ""; img.onerror = word; img.src = item.logo;
  box.appendChild(img);
}

/* ---- Preview: rest on a channel and it plays, silent, inside its own tile ----
   Only one at a time, at the lowest quality, and it stops by itself to save data. */
function previewsOn() { return Player.read("tv-previews") !== "0"; }
function stopPreview() {
  if (preview) { preview.stop(); preview = null; }
  if (previewBox) { if (previewBox.parentNode) { previewBox.parentNode.removeChild(previewBox); } previewBox = null; }
}
function startPreview() {
  var item = focus.tvItem, way = Player.read("tv-way"), mine, box;
  previewed = focus;
  box = previewBox = document.createElement("span");
  box.className = "pre"; box.style.visibility = "hidden";
  focus.insertBefore(box, focus.childNodes[1]);
  mine = preview = Player.attempt(box, item, way && Player.label[way] ? way : "hls", function (ok) {
    if (preview !== mine) { return; }
    if (ok) { box.style.visibility = "visible"; restAt = now(); } else { stopPreview(); }
  }, true);
}
function checkPreview() {
  if (preview) { if (previewBox.style.visibility === "visible" && now() - restAt > PREVIEW_FOR) { stopPreview(); } return; }
  if (screenName === "menu" && previewsOn() && focus && focus !== previewed && focus.tvItem && focus.tvItem.live && now() - restAt > PREVIEW_AFTER) { startPreview(); }
}
function previewLabel() { text("goprev", "Previews: " + (previewsOn() ? "on" : "off")); }

/* ---- Player ---- */
function closePlayer() { if (session) { session.stop(); session = null; } video = null; }
function showBar() { el("bar").style.display = "block"; hideAt = now() + 6000; }
function playItem(item) {
  closePlayer();
  playing = item; failedNow = false; savedAt = 0;
  enter("play");
  text("info", item.number + "  " + item.name);
  text("b0", "Pause");
  text("b1", item.live ? "Previous channel" : "Back 30 s");
  text("b2", item.live ? "Next channel" : "Forward 30 s");
  mark(el(item.live ? "b2" : "b0")); showBar();
  session = Player.open(el("hold"), item, function (t) { text("say", t); showBar(); }, function (a) {
    video = a.video;
    if (item.film) {
      var t = parseInt(Player.read("tv-at-" + item.name), 10) || 0;
      if (t > 60 && t < video.duration - 120) { video.currentTime = t; }
      video.onended = function () { Player.store("tv-at-" + item.name, "0"); leave(); };
    }
    a.lost = function (why) { video = null; failedNow = true; text("say", "The channel stopped. Press OK on Next channel, or try it again later. (" + why + ")"); showBar(); };
    text("say", item.live ? "Live, " + Player.label[a.way] : ""); showBar();
  }, function (why) {
    failedNow = true;
    text("say", "This will not play right now. It may be off air or blocked here. (" + why + ")");
    showBar();
  });
}
function step(n) {
  var L = TV_LISTS[playing.list].items;
  playItem(L[(playing.place + n + L.length) % L.length]);
}
function pressBar(n) {
  if (n === 3) { leave(); return; }
  if (playing.live && n) { step(n === 1 ? -1 : 1); return; }
  if (!video) { return; }
  if (n === 0) { if (video.paused) { video.play(); } else { video.pause(); } text("b0", video.paused ? "Play" : "Pause"); }
  else if (video.duration) { video.currentTime = Math.max(0, Math.min(video.duration - 5, video.currentTime + (n === 1 ? -30 : 30))); }
  showBar();
}

/* ---- Playback test: one screen to photograph ---- */
function find(name) { for (var i = 0; i < all.length; i++) { if (all[i].name === name) { return all[i]; } } return null; }
function stopTest() { testRun++; if (testAttempt) { testAttempt.stop(); testAttempt = null; } }
function facts() {
  var M = window.MediaSource, ask = function (t) { try { return M && M.isTypeSupported('video/mp4; codecs="' + t + '"') ? "yes" : "no"; } catch (e) { return "no"; } };
  text("facts", "Page " + window.innerWidth + " x " + window.innerHeight + ". Page player formats: " + ask("avc1.42e01e,mp4a.40.2") + ", " + ask("avc1.4d401f,mp4a.40.2") + ", " + ask("avc1.640028,mp4a.40.2") + ", " + ask("avc1.640033,mp4a.40.2") + ". Full screen: " + (isFull() ? "on" : "off") + ". Keys: " + (keysSeen.join(" ") || "none"));
  text("ua", navigator.userAgent);
}
function runTest() {
  stopTest();
  var run = testRun, table = el("results"), good = "", jobs = [], i = 0, live = ["Al Jazeera", "Real Madrid TV"], ways = ["hls", "own", "hls2"], a, b, it;
  it = find("His Girl Friday"); if (it) { jobs.push([it, "file"]); }
  for (a = 0; a < live.length; a++) { it = find(live[a]); for (b = 0; it && b < ways.length; b++) { jobs.push([it, ways[b]]); } }
  table.innerHTML = ""; facts();
  mark(el("t1"));
  function next() {
    if (run !== testRun) { return; }
    if (i >= jobs.length) {
      if (good) { Player.store("tv-way", good); }
      text("testsay", "Finished. Please take a photo of this screen."); facts(); return;
    }
    var job = jobs[i], t0 = now(), row = add(table, "tr"), cell;
    add(row, "td", "", (i + 1) + ". " + job[0].name); add(row, "td", "", Player.label[job[1]]);
    cell = add(row, "td", "", "testing");
    text("testsay", "Testing " + (i + 1) + " of " + jobs.length + ". This takes up to 3 minutes. Leave it running.");
    testAttempt = Player.attempt(el("mini"), job[0], job[1], function (ok, why) {
      if (run !== testRun) { return; }
      cell.innerHTML = "";
      cell.appendChild(document.createTextNode(ok ? "PLAYS, after " + Math.round((now() - t0) / 1000) + " s" : "no: " + why));
      if (ok && !good && job[1] !== "file") { good = job[1]; }
      testAttempt.stop(); testAttempt = null; i++;
      setTimeout(next, 500);
    });
  }
  next();
}

/* ---- Remote ---- */
function digit(d) {
  typed = (typed + d).slice(-3); typedAt = now();
  text("digits", typed); el("digits").style.display = "block";
}
function digitsDone() {
  var n = parseInt(typed, 10); typed = ""; el("digits").style.display = "none";
  if (all[n - 1] && screenName !== "test") { playItem(all[n - 1]); }
}
document.onkeydown = function (e) {
  e = e || window.event;
  var k = e.keyCode, dx = k === 37 ? -1 : k === 39 ? 1 : 0, dy = k === 38 ? -1 : k === 40 ? 1 : 0, used = true, col;
  keysSeen.push(k); if (keysSeen.length > 10) { keysSeen.shift(); }
  if (!shown) { return true; }
  if (k >= 48 && k <= 57) { digit(k - 48); }
  else if (k >= 96 && k <= 105) { digit(k - 96); }
  else if (k === 8 || k === 27 || k === 461 || k === 10009) { if (screenName === "menu") { used = k === 8; } else { leave(); } }
  else if (screenName === "play" && (k === 33 || k === 427) && playing.live) { step(1); }
  else if (screenName === "play" && (k === 34 || k === 428) && playing.live) { step(-1); }
  else if (screenName === "play" && dy) { if (playing.live) { step(dy); } else { showBar(); } }
  else if (screenName === "play" && (dx || k === 13) && el("bar").style.display === "none") { goFull(); showBar(); }
  else if (dx || dy) {
    if (screenName === "play") { showBar(); }
    col = focus && focus.parentNode === el("grid");
    if (!move(dx, dy) && col && (dx > 0 || dy > 0)) { turn(1); }
  }
  else if (k === 13) { pressOk(); }
  else { used = false; }
  if (used && e.preventDefault) { e.preventDefault(); }
  return !used;
};
document.onmousemove = function () { if (screenName === "play") { showBar(); } };
el("hold").onclick = function () { if (fromKey()) { return; } showBar(); goFull(); };
window.onresize = fit;
document.onfullscreenchange = document.onwebkitfullscreenchange = function () { fit(); fullLabel(); };

button(el("gofull"), function () { });
el("gofull").onclick = function () { if (fromKey()) { return false; } var f = isFull(); mark(el("gofull")); Player.store("tv-window", f ? "1" : "0"); setFull(!f); return false; };
button(el("goprev"), function () { Player.store("tv-previews", previewsOn() ? "0" : "1"); previewLabel(); });
button(el("gotest"), function () { enter("test"); runTest(); });
button(el("prev"), function () { turn(-1); });
button(el("next"), function () { turn(1); });
button(el("t0"), runTest);
button(el("t1"), leave);
(function () { for (var i = 0; i < 4; i++) { (function (n) { button(el("b" + n), function () { pressBar(n); }); })(i); } })();

function tick() {
  var d = new Date();
  text("clock", two(d.getHours()) + ":" + two(d.getMinutes()));
  text("day", ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]);
  if (typed && now() - typedAt > 1500) { digitsDone(); }
  if (screenName !== "play" || !video) { return; }
  if (playing.film) {
    text("say", clock(video.currentTime) + " / " + clock(video.duration) + (video.readyState < 3 && !video.paused ? "  Loading" : ""));
    if (Math.abs(video.currentTime - savedAt) > 10) { savedAt = video.currentTime; Player.store("tv-at-" + playing.name, String(Math.floor(savedAt))); }
  }
  if (!failedNow && !video.paused && now() > hideAt) { el("bar").style.display = "none"; }
}

/* Always asks the host for a fresh menu, so a change reaches the TV without clearing anything. */
function load() {
  var s = document.createElement("script");
  s.src = "services.js?t=" + now();
  s.onload = function () {
    var i, j, n = 0;
    if (screenName && screenName !== "menu") { return; }
    if (TV_VERSION !== PAGE_VERSION && location.search !== "?v=" + TV_VERSION) { location.replace(location.pathname + "?v=" + TV_VERSION); return; }
    if (shown === TV_VERSION) { return; }
    all = [];
    for (i = 0; i < TV_LISTS.length; i++) {
      for (j = 0; j < TV_LISTS[i].items.length; j++) {
        TV_LISTS[i].items[j].list = i; TV_LISTS[i].items[j].place = j;
        if (!TV_LISTS[i].items[j].url) { all.push(TV_LISTS[i].items[j]); TV_LISTS[i].items[j].number = ++n; }
      }
    }
    shown = TV_VERSION;
    list = parseInt(Player.read("tv-list"), 10) || 0;
    if (!TV_LISTS[list]) { list = 0; }
    page = 0; screen("menu"); drawMenu(); mark(el("grid").getElementsByTagName("a")[0]);
  };
  s.onerror = function () { if (!shown) { screen("menu"); text("title", "Could not load. Check the Wi-Fi."); setTimeout(load, 8000); } };
  document.body.appendChild(s);
}

fit(); fullLabel(); previewLabel(); tick(); setInterval(tick, 1000); setInterval(checkPreview, 300);
load(); setInterval(load, 15 * 60 * 1000);
