/* The screens: channel rows, side menu, player and playback test. Channels live in services.js. */
var PAGE_VERSION = 9; /* keep equal to TV_VERSION in services.js */
var PREVIEW_AFTER = 1300, PREVIEW_FOR = 30000; /* milliseconds */
var CARD = 15.7, ROW = 13.8, WIDE = 89.2; /* rem: card step, row step, visible width */

var screenName = "", focus = null, shown = 0, all = [], rows = [], row = 0, open = false;
var playing = null, playRow = 0, playCol = 0, session = null, video = null, hideAt = 0, barUp = true, failedNow = false, savedAt = 0;
var testRun = 0, testAttempt = null, keysSeen = [], typed = "", typedAt = 0;
var preview = null, previewBox = null, restAt = 0, previewed = null, faceTimer = 0;
var speed = 0, slow = 0, measuring = false;

function el(id) { return document.getElementById(id); }
function two(n) { return n < 10 ? "0" + n : "" + n; }
function now() { return new Date().getTime(); }
function text(id, t) { var e = el(id); e.innerHTML = ""; e.appendChild(document.createTextNode(t)); }
function clock(s) { s = Math.floor(s || 0); return Math.floor(s / 3600) + ":" + two(Math.floor(s / 60) % 60) + ":" + two(s % 60); }
function slide(e, x, y) { e.style.webkitTransform = e.style.transform = "translate3d(" + x + "rem," + y + "rem,0)"; }
function has(e, c) { return (" " + e.className + " ").indexOf(" " + c + " ") >= 0; }
function flag(e, c, want) {
  if (has(e, c) === want) { return; }
  e.className = want ? (e.className ? e.className + " " : "") + c : (" " + e.className + " ").replace(" " + c + " ", " ").replace(/^ | $/g, "");
}
function add(parent, tag, cls, t) {
  var e = document.createElement(tag);
  if (cls) { e.className = cls; }
  if (t) { e.appendChild(document.createTextNode(t)); }
  parent.appendChild(e);
  return e;
}

/* Everything is sized in rem, so the layout fits any page size without scrolling. */
function fit() {
  document.documentElement.style.fontSize = Math.min(window.innerWidth / 96, window.innerHeight / 49.3) + "px";
  WIDE = window.innerWidth / parseFloat(document.documentElement.style.fontSize) - 6.8;
}

/* If this TV cannot keep movement smooth, switch the movement off. A plain jump looks better than a stutter. */
function measure() {
  var n = 0, t0 = now();
  if (measuring || !window.requestAnimationFrame || has(document.body, "calm")) { return; }
  measuring = true;
  window.requestAnimationFrame(function step() {
    n++;
    if (now() - t0 < 240) { window.requestAnimationFrame(step); return; }
    measuring = false;
    speed = n * 1000 / (now() - t0);
    slow = speed < 16 ? slow + 1 : 0;
    if (slow >= 4) { flag(document.body, "calm", true); }
  });
}

/* Some remotes send both a key press and a click for OK. Only the first one counts. */
var okAt = 0, okNow = false;
function fromKey() { return !okNow && now() - okAt < 500; }
function pressOk() { if (focus && focus.onclick) { okAt = now(); okNow = true; try { focus.onclick(); } finally { okNow = false; } } }

/* ---- Focus ---- */
function mark(e) {
  if (e === focus) { return; }
  if (focus) { flag(focus, "on", false); }
  focus = e;
  if (e) { flag(e, "on", true); }
}
function button(e, act) {
  e.tvButton = true;
  e.onclick = function () { if (fromKey()) { return false; } mark(e); goFull(); act(); return false; };
}
/* Left, right, up and down between the buttons of the player, the test and the side menu. */
function step(n) {
  var found = (open ? el("drawer") : screenName === "play" ? el("bar") : el("lab")).getElementsByTagName("a"), i, at = -1;
  for (i = 0; i < found.length; i++) { if (found[i] === focus) { at = i; } }
  while (found[at + n] && found[at + n].style.display === "none") { n += n > 0 ? 1 : -1; }
  mark(found[Math.max(0, Math.min(found.length - 1, at + n))]);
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
  drawer(false);
  screen(name);
}
function leave() { if (history.state && history.state.tv) { history.back(); } else { toMenu(); } }
function toMenu() {
  closePlayer(); stopTest(); screen("menu");
  if (playing) { rows[playRow].col = playCol; row = playRow; playing = null; }
  show();
}
window.onpopstate = function () { if (screenName !== "menu" && screenName) { toMenu(); } };

/* ---- Side menu ---- */
function drawer(want) {
  if (open === want) { return; }
  open = want;
  flag(el("menu"), "menuopen", want);
  stopPreview();
  if (want) { mark(el("lists").getElementsByTagName("a")[row]); } else if (screenName === "menu") { show(); }
}

/* ---- Rows of channels ----
   The chosen card stays in place and the row glides under it. Rows and pictures are
   made only when they are about to be seen, to spare the TV's memory. */
function build() {
  var track = el("track"), lists = el("lists"), i;
  track.innerHTML = ""; lists.innerHTML = "";
  for (i = 0; i < rows.length; i++) {
    (function (r, n) {
      r.box = add(track, "div", "row"); r.box.style.top = n * ROW + "rem";
      add(r.box, "div", "rowname", r.title);
      r.strip = add(r.box, "div", "strip");
      r.left = add(r.box, "a", "go l", "<"); r.right = add(r.box, "a", "go r", ">");
      button(r.left, function () { page(-4); }); button(r.right, function () { page(4); });
      r.cards = []; r.col = 0; r.x = 0;
      button(add(lists, "a", "", r.title), function () { row = n; r.col = 0; Player.store("tv-row", r.title); drawer(false); });
    })(rows[i], i);
  }
}
function fill(r, n) {
  var last = Math.min(r.items.length, r.col + 9);
  while (r.cards.length < last) {
    (function (item, c) {
      var a = add(r.strip, "a", "card");
      a.style.left = c * CARD + "rem";
      a.tvRow = n; a.tvCol = c; a.tvItem = item;
      picture(a, item);
      add(a, "div", "label", (item.live ? item.number + "  " : "") + item.name);
      button(a, function () { row = n; r.col = c; if (item.url) { location.href = item.url; } else { playItem(n, c); } });
      r.cards.push(a);
    })(r.items[r.cards.length], r.cards.length);
  }
}
/* still: a pointer chose the card, so do not move the rows under the pointer. */
function show(still) {
  var r = rows[row], i, far;
  for (i = Math.max(0, row - 1); i <= Math.min(rows.length - 1, row + 2); i++) { fill(rows[i], i); }
  if (!still) {
    far = Math.max(0, r.items.length * CARD - WIDE);
    r.x = Math.min(far, Math.max(0, (r.col - 1) * CARD));
    slide(r.strip, -r.x, 0);
    slide(el("track"), 0, -row * ROW);
  }
  for (i = 0; i < rows.length; i++) {
    flag(rows[i].box, "here", i === row);
    if (!still) { flag(rows[i].box, "gone", i < row); rows[i].box.style.visibility = i < row - 1 || i > row + 2 ? "hidden" : "visible"; }
  }
  r.left.style.visibility = r.x > 0 ? "inherit" : "hidden";
  r.right.style.visibility = r.x < r.items.length * CARD - WIDE - 0.1 ? "inherit" : "hidden";
  if (!open && focus !== r.cards[r.col]) { mark(r.cards[r.col]); }
  describe(r.items[r.col], r);
  measure();
}
function describe(item, r) {
  if (item === describe.item) { return; }
  describe.item = item;
  stopPreview(); restAt = now(); previewed = null;
  text("big", item.name);
  text("under", (item.live ? "Channel " + item.number + ". " : "") + item.note + (item.url ? ". Opens in the browser and may not work on this TV." : ""));
  clearTimeout(faceTimer);
  faceTimer = setTimeout(function () { el("face").innerHTML = ""; picture(el("face"), item); }, 120);
}
function across(n) {
  var r = rows[row], c = r.col + n;
  if (c < 0) { drawer(true); return; }
  if (c < r.items.length) { r.col = c; show(); }
}
function down(n) { if (row + n >= 0 && row + n < rows.length) { row += n; Player.store("tv-row", rows[row].title); show(); } }
function page(n) { var r = rows[row]; r.col = Math.max(0, Math.min(r.items.length - 1, r.col + n)); show(); }

/* A logo if there is one that loads, otherwise the name in large letters. */
function picture(parent, item) {
  var box = add(parent, "div", "pic" + (item.dark ? " dark" : "")), img;
  function word() { box.className = "pic"; box.innerHTML = ""; add(box, "div", "word", item.name); }
  if (!item.logo) { word(); return; }
  img = document.createElement("img");
  if (item.film) { img.className = "still"; }
  img.alt = ""; img.onerror = word; img.src = item.logo;
  box.appendChild(img);
}

/* ---- Preview: rest on a channel and it plays, silent, in the large panel ----
   Only one at a time, at the lowest quality, and it stops by itself to save data.
   The old one is hidden at once but closed a moment later, so that moving stays smooth. */
function previewsOn() { return Player.read("tv-previews") !== "0"; }
function stopPreview(atOnce) {
  var p = preview, b = previewBox;
  preview = previewBox = null;
  el("tag").style.opacity = 0;
  if (!p) { return; }
  b.style.visibility = "hidden";
  freedAt = now();
  function close() { p.stop(); if (b.parentNode) { b.parentNode.removeChild(b); } }
  if (atOnce || screenName !== "menu") { close(); } else { setTimeout(close, 300); }
}
function startPreview() {
  var item = previewed = describe.item, way = Player.read("tv-way"), mine, box;
  box = previewBox = document.createElement("div");
  box.className = "pre"; box.style.visibility = "hidden";
  el("stage").insertBefore(box, el("tag"));
  mine = preview = Player.attempt(box, item, way && Player.label[way] ? way : "hls", function (ok) {
    if (preview !== mine) { return; }
    if (ok) { box.style.visibility = "visible"; el("tag").style.opacity = 1; restAt = now(); } else { stopPreview(); }
  }, true);
}
function checkPreview() {
  var item = describe.item;
  if (preview) { if (previewBox.style.visibility === "visible" && now() - restAt > PREVIEW_FOR) { stopPreview(); } return; }
  if (screenName === "menu" && !open && previewsOn() && item && item !== previewed && item.live && now() - restAt > PREVIEW_AFTER) { startPreview(); }
}
function previewLabel() { text("goprev", "Previews: " + (previewsOn() ? "on" : "off")); }

/* ---- Player ---- */
/* A TV has few video decoders, often one. If the old video still holds it, the next one has
   sound but no picture, so the old one is closed first and the next one waits a moment. */
var freedAt = 0, wayUsed = "";
function closePlayer() { if (session) { session.stop(); session = null; freedAt = now(); } video = null; }
function showBar() { barUp = true; flag(el("bar"), "down", false); hideAt = now() + 5000; }
function busy(want) { el("spin").style.display = want ? "block" : "none"; }
function recent(item) {
  var names = [item.name], old = (Player.read("tv-recent") || "").split("|"), i;
  for (i = 0; i < old.length && names.length < 8; i++) { if (old[i] && old[i] !== item.name) { names.push(old[i]); } }
  Player.store("tv-recent", names.join("|"));
}
function playItem(n, c, after) {
  var item = rows[n].items[c];
  stopPreview(true); closePlayer();
  playing = item; playRow = n; playCol = c; failedNow = false; savedAt = 0;
  enter("play"); busy(true);
  text("info", (item.live ? item.number + "  " : "") + item.name);
  text("b0", "Pause");
  text("b1", item.live ? "Previous channel" : "Back 30 s");
  text("b2", item.live ? "Next channel" : "Forward 30 s");
  el("line").style.display = item.film ? "block" : "none"; el("done").style.width = 0;
  el("b4").style.display = item.live ? "" : "none";
  mark(el(after ? "b4" : item.live ? "b2" : "b0")); showBar();
  session = Player.open(el("hold"), item, function (t) { text("say", t); showBar(); }, function (a) {
    video = a.video; wayUsed = a.way; busy(false); recent(item);
    if (item.film) {
      var t = parseInt(Player.read("tv-at-" + item.name), 10) || 0;
      if (t > 60 && t < video.duration - 120) { video.currentTime = t; }
      video.onended = function () { Player.store("tv-at-" + item.name, "0"); leave(); };
    }
    a.lost = function (why) { video = null; failedNow = true; text("say", "The channel stopped. Press OK on Next channel, or try it again later. (" + why + ")"); showBar(); };
    text("say", !item.live ? "" : after ? "Now using the " + Player.label[a.way] + ", " + video.videoWidth + " x " + video.videoHeight + ". Still no picture? Press the button again." : "Live. Up and down change the channel."); showBar();
  }, function (why) {
    failedNow = true; busy(false); wayUsed = "";
    text("say", "This will not play right now. It may be off air or blocked here. (" + why + ")");
    showBar();
  }, after, now() - freedAt < 700 ? 700 : 0);
}
function hop(n) { var L = rows[playRow].items; playItem(playRow, (playCol + n + L.length) % L.length); }
function pressBar(n) {
  if (!barUp) { showBar(); return; }
  if (n === 3) { leave(); return; }
  if (n === 4) { playItem(playRow, playCol, wayUsed || "low"); return; }
  if (playing.live && n) { hop(n === 1 ? -1 : 1); return; }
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
  text("facts", "Page " + window.innerWidth + " x " + window.innerHeight + ". Page player formats: " + ask("avc1.42e01e,mp4a.40.2") + ", " + ask("avc1.4d401f,mp4a.40.2") + ", " + ask("avc1.640028,mp4a.40.2") + ", " + ask("avc1.640033,mp4a.40.2") + ". Full screen: " + (isFull() ? "on" : "off") + ". Movement: " + (speed ? Math.round(speed) + " frames a second" : "not measured") + ". Keys: " + (keysSeen.join(" ") || "none"));
  text("ua", navigator.userAgent);
}
function runTest() {
  stopTest();
  var run = testRun, table = el("results"), good = "", jobs = [], i = 0, live = ["Al Jazeera", "Real Madrid TV"], ways = ["hls", "own", "low"], a, b, it;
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
  var n = parseInt(typed, 10), i, j; typed = ""; el("digits").style.display = "none";
  if (screenName === "test") { return; }
  for (i = 0; i < rows.length; i++) {
    for (j = 0; j < rows[i].items.length; j++) { if (!rows[i].recent && rows[i].items[j].number === n) { playItem(i, j); return; } }
  }
}
function back() {
  if (open) { drawer(false); } else if (screenName !== "menu") { leave(); } else if (row) { row = 0; show(); } else { return false; }
  return true;
}
var keyAt = 0;
document.onkeydown = function (e) {
  e = e || window.event;
  var k = e.keyCode, dx = k === 37 ? -1 : k === 39 ? 1 : 0, dy = k === 38 ? -1 : k === 40 ? 1 : 0, used = true;
  keysSeen.push(k); if (keysSeen.length > 10) { keysSeen.shift(); }
  if (!shown) { return true; }
  flag(document.body, "mouse", false);
  if ((dx || dy) && e.repeat && now() - keyAt < 100) { if (e.preventDefault) { e.preventDefault(); } return false; }
  keyAt = now();
  if (k >= 48 && k <= 57) { digit(k - 48); }
  else if (k >= 96 && k <= 105) { digit(k - 96); }
  else if (k === 8 || k === 27 || k === 461 || k === 10009) { used = back() || k === 8; }
  else if (k === 13) { if (screenName === "play" && !barUp) { goFull(); showBar(); } else { pressOk(); } }
  else if (screenName === "menu" && !open) { if (dx) { across(dx); } else if (dy) { down(dy); } else { used = false; } }
  else if (open) { if (dy) { step(dy); } else if (dx > 0) { drawer(false); } else { used = !!dx; } }
  else if (screenName === "play" && playing.live && (dy || k === 33 || k === 34 || k === 427 || k === 428)) { hop(dy || (k === 33 || k === 427 ? 1 : -1)); }
  else if (screenName === "play" && (dx || dy)) { if (barUp && dx) { step(dx); } showBar(); }
  else if (dx || dy) { step(dx || dy); }
  else { used = false; }
  if (used && e.preventDefault) { e.preventDefault(); }
  return !used;
};

/* ---- Pointer. Only a real movement counts, not a card sliding under a resting arrow. ---- */
var px = -1, py = -1;
document.onmousemove = function (e) {
  var t = e.target;
  if (px === e.clientX && py === e.clientY) { return; }
  if (px < 0) { px = e.clientX; py = e.clientY; return; }
  px = e.clientX; py = e.clientY;
  if (!shown) { return; }
  flag(document.body, "mouse", true);
  if (screenName === "play") { showBar(); }
  while (t && t !== document && !t.tvButton) { t = t.parentNode; }
  if (!t || !t.tvButton || t === focus) { return; }
  if (t.tvItem) { if (!open) { row = t.tvRow; rows[row].col = t.tvCol; show(true); } } else { mark(t); }
};
var wheelAt = 0;
document.onwheel = function (e) { if (screenName === "menu" && !open && shown && now() - wheelAt > 250) { wheelAt = now(); down(e.deltaY > 0 ? 1 : -1); } };
el("hold").onclick = function () { if (fromKey()) { return; } showBar(); goFull(); };
el("shade").onclick = function () { drawer(false); };
window.onresize = function () { fit(); if (shown && screenName === "menu") { show(); } };
document.onfullscreenchange = document.onwebkitfullscreenchange = function () { fit(); fullLabel(); };

button(el("openmenu"), function () { drawer(true); });
button(el("rowup"), function () { down(-1); });
button(el("rowdown"), function () { down(1); });
button(el("gofull"), function () { });
el("gofull").onclick = function () { if (fromKey()) { return false; } var f = isFull(); mark(el("gofull")); Player.store("tv-window", f ? "1" : "0"); setFull(!f); return false; };
button(el("goprev"), function () { Player.store("tv-previews", previewsOn() ? "0" : "1"); previewLabel(); });
button(el("gotest"), function () { enter("test"); runTest(); });
button(el("t0"), runTest);
button(el("t1"), leave);
(function () { for (var i = 0; i < 5; i++) { (function (n) { button(el("b" + n), function () { pressBar(n); }); })(i); } })();

function tick() {
  var d = new Date();
  text("clock", two(d.getHours()) + ":" + two(d.getMinutes()));
  text("day", ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]);
  if (typed && now() - typedAt > 1500) { digitsDone(); }
  if (screenName !== "play" || !video) { return; }
  if (playing.film) {
    text("say", clock(video.currentTime) + " / " + clock(video.duration) + (video.readyState < 3 && !video.paused ? "  Loading" : ""));
    if (video.duration) { el("done").style.width = 100 * video.currentTime / video.duration + "%"; }
    if (Math.abs(video.currentTime - savedAt) > 10) { savedAt = video.currentTime; Player.store("tv-at-" + playing.name, String(Math.floor(savedAt))); }
  }
  if (!failedNow && !video.paused && now() > hideAt) { barUp = false; flag(el("bar"), "down", true); }
}

/* Turns the lists into rows, with the last watched channels first. */
function prepare() {
  var i, j, n = 0, seen = {}, item, names = (Player.read("tv-recent") || "").split("|"), last = Player.read("tv-row"), mine = [];
  rows = []; all = []; row = 0;
  for (i = 0; i < TV_LISTS.length; i++) {
    for (j = 0; j < TV_LISTS[i].items.length; j++) {
      item = TV_LISTS[i].items[j];
      if (item.live) { if (!seen[item.live]) { seen[item.live] = ++n; all.push(item); } item.number = seen[item.live]; }
      if (item.film) { all.push(item); }
    }
    rows.push({ title: TV_LISTS[i].title, items: TV_LISTS[i].items });
  }
  for (i = 0; i < names.length; i++) { if (names[i] && find(names[i])) { mine.push(find(names[i])); } }
  if (mine.length) { rows.unshift({ title: "Watched recently", items: mine, recent: true }); }
  for (i = 0; i < rows.length; i++) { if (rows[i].title === last && !mine.length) { row = i; } }
}

/* Always asks the host for a fresh menu, so a change reaches the TV without clearing anything. */
function load() {
  var s = document.createElement("script");
  s.src = "services.js?t=" + now();
  s.onload = function () {
    if (screenName && screenName !== "menu") { return; }
    if (TV_VERSION !== PAGE_VERSION && location.search !== "?v=" + TV_VERSION) { location.replace(location.pathname + "?v=" + TV_VERSION); return; }
    if (shown === TV_VERSION) { return; }
    prepare(); shown = TV_VERSION;
    describe.item = null; open = false; flag(el("menu"), "menuopen", false);
    screen("menu"); build(); show();
  };
  s.onerror = function () { if (!shown) { screen("menu"); text("big", "Could not load"); text("under", "Check the Wi-Fi. Trying again by itself."); setTimeout(load, 8000); } };
  document.body.appendChild(s);
}

fit(); fullLabel(); previewLabel(); tick(); setInterval(tick, 1000); setInterval(checkPreview, 300);
load(); setInterval(load, 15 * 60 * 1000);
