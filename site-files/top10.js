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

  /** Would this score make a shared list (as last fetched)? */
  function qualifies(list, score) {
    if (!(score > 0)) return false;
    return !Array.isArray(list) || list.length < MAX || score > list[list.length - 1].score;
  }

  /** The name as the server will see it: control characters out, trimmed, cut to length; "" if empty. */
  function cleanName(name) {
    return String(name == null ? "" : name).replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim().slice(0, MAX_NAME);
  }

  function cleanList(list) {
    return (Array.isArray(list) ? list : []).filter(function (e) { return e && typeof e.score === "number"; }).slice(0, MAX);
  }

  /** Would this score make a board? Needs the server's reply: { scores, weekly, weeklyCurrent }. */
  function qualifiesAny(data, score) {
    if (!data) return false;
    // A weekly board left over from an earlier week is replaced by the first new run, so any score fits.
    var weekly = score > 0 && (!data.weeklyCurrent || qualifies(data.weekly, score));
    return weekly || qualifies(data.scores, score);
  }

  function readScores(res) {
    if (!res || !res.ok) throw new Error("server said " + (res && res.status));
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
    modsOn: modsOn, qualifies: qualifies, qualifiesAny: qualifiesAny, cleanName: cleanName, fetchShared: fetchShared, submitShared: submitShared,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") {
    var shared = null; // last reply from the server ({scores, weekly, weeklyCurrent}); null = not loaded or unreachable
    var pending = null; // the finished game waiting for a name
    var tabs = {};
    // Mods only take effect when the game starts, so what was on at load is what ran (#64).
    var modded = modsOn(localStorage);

    function el(tag, props, children) {
      var node = document.createElement(tag);
      Object.keys(props || {}).forEach(function (k) { node[k] = props[k]; });
      (children || []).forEach(function (c) { node.appendChild(c); });
      return node;
    }

    function select(which) {
      // While a name is wanted, the form takes the place of the shared list.
      var asking = which !== "mine" && pending;
      document.getElementById("leaderboard-list").style.display = which === "mine" ? "" : "none";
      document.getElementById("shared-list").style.display = which === "all" && !asking ? "" : "none";
      document.getElementById("weekly-list").style.display = which === "week" && !asking ? "" : "none";
      document.getElementById("shared-form").style.display = asking ? "" : "none";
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
      var name = el("input", { type: "text", id: "shared-name", maxLength: MAX_NAME, placeholder: "your name" });
      var status = el("p", { id: "shared-status" });
      var send = el("button", { type: "button", className: "greenbutton shortButton", textContent: "Submit" });
      var skip = el("button", { type: "button", className: "redbutton shortButton", textContent: "Skip" });
      var form = el("div", { id: "shared-form" }, [el("p", { textContent: "Top 10 score! Add your name:" }), name, status, send, skip]);
      form.style.display = "none";
      // Typing a name must not move or pause the game.
      ["keydown", "keyup", "keypress"].forEach(function (t) { form.addEventListener(t, function (e) { e.stopPropagation(); }); });
      box.parentNode.insertBefore(list, box.nextSibling);
      list.parentNode.insertBefore(weekly, list.nextSibling);
      list.parentNode.insertBefore(form, weekly.nextSibling);

      function done() { pending = null; select("all"); }
      skip.onclick = done;
      send.onclick = function () {
        if (!pending) return;
        status.textContent = "Sending...";
        send.disabled = true;
        submitShared(fetch.bind(window), API, { name: name.value, score: pending.score, lines: pending.lines }).then(function (data) {
          shared = data;
          status.textContent = "";
          done();
          showShared();
        }, function (err) {
          status.textContent = cleanName(name.value) ? "Could not send. Try again." : "Enter a name.";
          console.warn("Shared leaderboard submit failed:", err && err.message);
        }).then(function () { send.disabled = false; });
      };
      select("mine");
      showShared();
    }

    root.Top10 = {
      // Called by the game when it ends.
      onGameOver: function (score, lines) {
        if (modded) return; // modded games are never recorded
        render(document, record(localStorage, score, lines, new Date().toISOString()));
        // Ask the server for its list, so we know whether this score belongs on it.
        refreshShared().then(function () {
          if (!qualifiesAny(shared, score)) return;
          pending = { score: score, lines: lines };
          document.getElementById("shared-status").textContent = "";
          select("all");
        });
      },
      show: function () { build(); render(document, load(localStorage)); refreshShared(); },
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", root.Top10.show);
    else root.Top10.show();
  }
})(typeof window !== "undefined" ? window : this);
