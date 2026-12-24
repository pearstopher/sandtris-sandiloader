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

  function render(doc, list) {
    var box = doc.getElementById("leaderboard-list");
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
      lines.textContent = e.lines + " lines";
      var score = doc.createElement("p");
      score.textContent = e.score;
      wrap.appendChild(lines);
      wrap.appendChild(score);
      row.appendChild(rank);
      row.appendChild(wrap);
      box.appendChild(row);
    });
  }

  var api = { KEY: KEY, MAX: MAX, addScore: addScore, load: load, record: record, render: render };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") {
    root.Top10 = {
      // Called by the game when it ends.
      onGameOver: function (score, lines) {
        render(document, record(localStorage, score, lines, new Date().toISOString()));
      },
      show: function () { render(document, load(localStorage)); },
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", root.Top10.show);
    else root.Top10.show();
  }
})(typeof window !== "undefined" ? window : this);
