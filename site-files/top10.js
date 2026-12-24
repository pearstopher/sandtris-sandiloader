"use strict";
// Personal top 10: scores saved in localStorage, shown in the leaderboard panel (#10).
// Plain functions are pure so they can be unit tested in Node; the browser part is at the bottom.
(function (root) {
  var KEY = "sandtris-top10";
  var MAX = 10;

  /** Add a score to a list: best first, ties keep the older one first, at most MAX. */
  function addScore(list, entry) {
    var next = (Array.isArray(list) ? list : []).concat([entry]);
    // Array.prototype.sort is stable, so equal scores keep their order.
    next.sort(function (a, b) { return b.score - a.score; });
    return next.slice(0, MAX);
  }

  /** Read the saved list; anything unreadable gives an empty list. */
  function load(storage) {
    try {
      var list = JSON.parse(storage.getItem(KEY));
      if (!Array.isArray(list)) return [];
      return list.filter(function (e) { return e && typeof e.score === "number"; }).slice(0, MAX);
    } catch (e) {
      return [];
    }
  }

  /** Save a finished game and return the new list. */
  function record(storage, score, lines, now) {
    var list = addScore(load(storage), { score: score, lines: lines, date: now });
    try { storage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage full or blocked */ }
    return list;
  }

  /** Is any mod switched on in the saved mod list? Unreadable counts as none. */
  function modsOn(storage) {
    try {
      var mods = JSON.parse(storage.getItem("mods"));
      return Array.isArray(mods) && mods.some(function (m) { return m && m.enabled; });
    } catch (e) {
      return false;
    }
  }

  // ---- Shared top 10 (#15): a server list; every failure leaves the personal list alone. ----
  var API = "api/scores.php";
  var MAX_NAME = 16;

  /** The name as the server will see it: control characters out, trimmed, cut to length; "" if empty. */
  function cleanName(name) {
    return String(name == null ? "" : name).replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim().slice(0, MAX_NAME);
  }

  /** Why a finished game cannot be submitted, or "" if it can. */
  function blockedReason(modded, score) {
    if (modded) return "Scores cannot be submitted when a mod is on.";
    if (!(score > 0)) return "A score of 0 cannot be submitted.";
    return "";
  }

  /** What to tell the player when a submit failed. */
  function failureMessage(err, name) {
    if (!cleanName(name)) return "Enter a name.";
    if (err && err.status === 429) return "Too many scores sent. Wait a minute and try again.";
    return "Could not send your score. Try again.";
  }

  function cleanList(list) {
    return (Array.isArray(list) ? list : []).filter(function (e) { return e && typeof e.score === "number"; }).slice(0, MAX);
  }

  function readScores(res) {
    if (!res || !res.ok) { var e = new Error("server said " + (res && res.status)); e.status = res && res.status; throw e; }
    return res.json().then(function (body) {
      if (!body || !Array.isArray(body.scores)) throw new Error("unreadable reply");
      return { scores: cleanList(body.scores), weekly: cleanList(body.weekly), weeklyCurrent: body.weeklyCurrent !== false };
    });
  }

  /** Fetch the shared boards. fetchFn is the browser's fetch (or a fake in tests); rejects on any failure. */
  function fetchShared(fetchFn, url) {
    return Promise.resolve().then(function () { return fetchFn(url, { cache: "no-store" }); }).then(readScores);
  }

  /** Send one score; resolves to the new boards. */
  function submitShared(fetchFn, url, entry) {
    var name = cleanName(entry.name);
    if (!name) return Promise.reject(new Error("name is empty"));
    return Promise.resolve().then(function () {
      return fetchFn(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name, score: entry.score, lines: entry.lines }),
      });
    }).then(readScores);
  }

  function render(doc, list, boxId, label) {
    var box = doc.getElementById(boxId || "leaderboard-list");
    if (!box) return;
    box.textContent = "";
    list.forEach(function (e, i) {
      var row = doc.createElement("div");
      row.className = "leaderboard " + ((i + 1) % 2 ? "leaderboard--gray" : "leaderboard--black");
      var rank = doc.createElement("p");
      rank.textContent = i + 1 + ".";
      var wrap = doc.createElement("div");
      wrap.className = "namescore";
      var lines = doc.createElement("p");
      lines.textContent = label ? label(e) : e.lines + " lines";
      var score = doc.createElement("p");
      score.textContent = e.score;
      wrap.appendChild(lines);
      wrap.appendChild(score);
      row.appendChild(rank);
      row.appendChild(wrap);
      box.appendChild(row);
    });
  }

  var api = {
    KEY: KEY, MAX: MAX, API: API, addScore: addScore, load: load, record: record, render: render,
    modsOn: modsOn, blockedReason: blockedReason, failureMessage: failureMessage, cleanName: cleanName, fetchShared: fetchShared, submitShared: submitShared,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") {
    var shared = null; // last reply from the server ({scores, weekly, weeklyCurrent}); null = not loaded or unreachable
    var tabs = {};
    var submitted = false; // one submit per game
    var sending = false;
    var lastGame = null; // { score, lines } of the game that just ended
    // Mods only take effect when the game starts, so what was on at load is what ran (#64).
    var modded = modsOn(localStorage);

    function el(tag, props, children) {
      var node = document.createElement(tag);
      Object.keys(props || {}).forEach(function (k) { node[k] = props[k]; });
      (children || []).forEach(function (c) { node.appendChild(c); });
      return node;
    }

    function select(which) {
      document.getElementById("leaderboard-list").style.display = which === "mine" ? "" : "none";
      document.getElementById("shared-list").style.display = which === "all" ? "" : "none";
      document.getElementById("weekly-list").style.display = which === "week" ? "" : "none";
      ["mine", "all", "week"].forEach(function (k) {
        tabs[k].className = "shortButton " + (k === which ? "greenbutton" : "bluebutton");
      });
    }

    function showShared(note) {
      var name = function (e) { return e.name; };
      if (shared) {
        render(document, shared.scores, "shared-list", name);
        // After a quiet week the old board is still stored, but it is not this week's.
        render(document, shared.weeklyCurrent ? shared.weekly : [], "weekly-list", name);
        return;
      }
      ["shared-list", "weekly-list"].forEach(function (id) {
        var box = document.getElementById(id);
        if (!box) return;
        box.textContent = "";
        box.appendChild(el("p", { textContent: note || "Loading..." }));
      });
    }

    function refreshShared() {
      return fetchShared(fetch.bind(window), API).then(function (list) {
        shared = list;
        showShared();
      }, function (err) {
        shared = null;
        console.warn("Shared leaderboard unavailable:", err && err.message);
        showShared("Shared top 10 unavailable.");
      });
    }

    function say(text) {
      var box = document.getElementById("responseBox");
      if (box) box.textContent = text;
    }

    function build() {
      var box = document.getElementById("leaderboard-list");
      if (!box || document.getElementById("shared-list")) return;
      tabs.mine = el("button", { type: "button", textContent: "Yours", onclick: function () { this.blur(); select("mine"); } });
      tabs.all = el("button", { type: "button", textContent: "All time", onclick: function () { this.blur(); select("all"); } });
      tabs.week = el("button", { type: "button", textContent: "Weekly", onclick: function () { this.blur(); select("week"); } });
      var bar = document.getElementById("top10-tabs");
      if (bar) bar.append(tabs.mine, tabs.all, tabs.week);
      var list = el("div", { id: "shared-list" });
      var weekly = el("div", { id: "weekly-list" });
      box.parentNode.insertBefore(list, box.nextSibling);
      list.parentNode.insertBefore(weekly, list.nextSibling);
      // Typing a name in the game-over form must not move or pause the game.
      var nameBox = document.getElementById("name");
      if (nameBox) ["keydown", "keyup", "keypress"].forEach(function (t) { nameBox.addEventListener(t, function (e) { e.stopPropagation(); }); });
      select("mine");
      showShared();
    }

    // Called by the game's Submit button on the game-over screen.
    function submitFromGameOver() {
      if (submitted || sending || !lastGame) return;
      var why = blockedReason(modded, lastGame.score);
      if (why) { say(why); return; }
      var nameBox = document.getElementById("name");
      var name = nameBox ? nameBox.value : "";
      if (!cleanName(name)) { say("Enter a name."); return; }
      sending = true;
      say("Sending...");
      submitShared(fetch.bind(window), API, { name: name, score: lastGame.score, lines: lastGame.lines }).then(function (data) {
        submitted = true;
        shared = data;
        showShared();
        say("Score submitted to the leaderboard!");
        select("all");
      }, function (err) {
        say(failureMessage(err, name));
        console.warn("Shared leaderboard submit failed:", err && err.message);
      }).then(function () { sending = false; });
    }

    root.Top10 = {
      // Called by the game when it ends.
      onGameOver: function (score, lines) {
        lastGame = { score: score, lines: lines };
        submitted = false;
        say(blockedReason(modded, score));
        if (modded) return; // modded games are never recorded
        render(document, record(localStorage, score, lines, new Date().toISOString()));
      },
      submit: submitFromGameOver,
      show: function () { build(); render(document, load(localStorage)); refreshShared(); },
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", root.Top10.show);
    else root.Top10.show();
  }
})(typeof window !== "undefined" ? window : this);
