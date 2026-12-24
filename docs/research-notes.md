# Research notes

Upstream: minidogg/sandtris-sandiloader at commit 712ec35.

## Game never starts (fix tested)
Symptom: Start shows "Please wait a bit for the game to load...".
Likely cause: `loader/modloader.js` loads `sketch.js` asynchronously, after p5 has already looked for `setup`/`draw`.
Fix: in `loader/modloader.js`, directly after `OutsideContextEval(sketchJs)`:

    if (document.readyState === "complete" && !p5.instance) new p5()

Worked in a short local test; without it the game failed locally and on the hosted site.

## Only the first mod added per page load is saved (fix applied in #9, manual test pending)
Cause: `updateData()` in `loader/modloader.js` reassigns `mods` with `mods.filter(...)`, but `interalApi.mods` still points to the old array.
Suggested fix: add `interalApi.mods = mods` after the filter line.
Also check `loader/addModEl.js`: it takes `mods` from `interalApi` when the element is created, so its delete handler can hold a stale array. Read `interalApi.mods` inside the handler.
Related: `loader/isdev.js` is always true (`typeof null` is "object"), so Example Mod is auto-installed whenever the list is empty.
Workaround until fixed: refresh between adding mods.

## Leaderboard
- `sketch.js`: `loadLeaderboard()` returns immediately and `submitScore()` is a stub. The original rendering code is still in `loadLeaderboard()`.
- Game end is handled in `gameOverScore()`. Render into `#leaderboard-list` and `#bestScoreEntry` in `main.html`.
- `handleReturnMessage()` uses an undefined variable; it should be `reponseBoxEl`.
- The old server, fanrco.pythonanywhere.com, shows a "Coming Soon" placeholder.

## Controls (original game)
Left/Right move, Up spins, Down moves faster, Shift/Ctrl move sideways faster, P pauses.
