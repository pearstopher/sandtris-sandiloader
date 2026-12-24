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

## What mods can change (research for #12 and #13)
Source: reading the loader and `sketch.js` as built by the setup script. Marked **(unconfirmed)** where only the probe mod (below) can settle it.

### How a mod runs
- Two ways in, both from the mod file: `RegexCodePatches()` returns `new RegexCodePatch(regex, replacement)` items, applied with `String.replace` to the text of `sketch.js` before it runs (first match only unless the regex has `g`; `$1`, `$&` etc. in the replacement are special). `RunMod()` runs after the game has started, inside a hidden iframe.
- In `RunMod`, `window` is the iframe. The game's window is `ModApi.window`.
- Hooks: only `start` exists (fires in `startGame()`, no arguments). There is no per-frame, key, spawn or game-over hook. Anything else needs a code patch that calls `ModApi.dispatchEventToHook(...)`, but that needs the hook registered first (`ModApi.registerHook`), or it throws on `this.hooks[name].forEach`.
- Patches run in mod order, on the sketch as already patched by our own patches, so regexes must not depend on upstream text we change.

### Game internals that matter
- Top-level game state is declared with `var`, so it is on `ModApi.window`: `speedf`, `level`, `blockType`, `blockWidth`, `blockHeight`, `blockHueOptions`, `playerBlock`, `grid`, `score`, `t`, `paused`, `gameOver`, `cssExportOptions`. Functions (`Block`, `AddBlock`, `updateLogic`, ...) are also window properties and are looked up at call time, so they can be replaced at runtime. **(unconfirmed)**
- **Speed:** `GameLogic()` sets `speedf = 0.5 + level * 0.1` every frame. `Block` copies it once into `this.grav` when the block is created, and `update()` adds `this.grav` to `pos.y` each frame. So a mod changes the fall speed of the current block through `ModApi.window.playerBlock.grav`; changing `speedf` only affects the next block and is overwritten each frame.
- **Down arrow:** `controls()` adds 1 to `pos.y` (and 1 to score) every frame while down is held. It is separate from `grav`.
- **Up arrow:** `controls()` calls `rotate()` as soon as `keyIsDown(UP_ARROW)` is true (guarded by `rotReset`), i.e. on press, not release. The "spin on quick release, slow while held" behaviour therefore needs a patch of that line in `controls()`. `keyPressed()` exists for `P` only; there is no `keyReleased()`. A mod can add its own `keydown`/`keyup` listeners on `ModApi.window` (works after start), or define `keyReleased` in a patch so p5 picks it up at startup (p5 global mode binds user handlers when it starts; a function added later may be missed **(unconfirmed)**).
- **Scatter:** there is no scatter setting. Sand moves in `updateLogic()`: a grain falls if the cell below is free; otherwise it slides diagonally down-left/right (a coin flip if both are free), unless the grain is `static`. The only random-looking knob, `cssExportOptions`, is a misleadingly named chance that the next block gets a different colour than the current one; it is unrelated. A scatter mod must patch `updateLogic` (for example a chance to skip the fall, or to slide a few cells) using a variable the mod owns, e.g. `window.scatter`. Sand updates only on frames where `t % 4` is 0 or 2.
- **Shapes:** `blockType[type][rot]` is 8 numbers: 4 bricks as (x, y) pairs, in 8-pixel units, y pointing up from the origin. `AddBlock`, `Block.update()` collision and `blockWidth`/`blockHeight` all assume exactly 4 bricks, and `blockWidth[type][rot]` / `blockHeight[type][rot]` are the largest x / y of that rotation. New spawns pick `int(random(blockType.length))`, so pushing onto `blockType`, `blockWidth` and `blockHeight` (4 rotations each) is enough for a 4-brick shape; the "next" preview uses the same arrays. A shape with a different number of cells (a 4x4 grid allows 1 to 16) needs patches to the `4` loops in `AddBlock` and `Block.update()`, or a mod that only accepts exactly 4 cells. The grid area is 32x32 pixels, so a 4x4 grid of 8px bricks just fits, but the existing spawn x uses `blockWidth[type][0]`.
- Block colour is an index into `blockHueOptions` (4 entries); the colour for a block is picked at spawn.

### What hooks can and can't do
- Can: run code at game start; read and write game globals; replace game functions at runtime; rewrite any part of the sketch text.
- Can't: get a per-frame, key, spawn, line-clear or game-over callback without patching the sketch to add one; add UI to the page without DOM code (the sandbox iframe is hidden, so use `ModApi.window.document`); depend on another mod (dependencies are not implemented in the loader).
- Mods persist as source text in localStorage (`mods`), so a mod that stores its own settings (e.g. custom shapes) should use its own localStorage key.

### Probe mod
`docs/research-probe-mod.js` is a throwaway mod that logs the facts marked unconfirmed (see the file). Steps and expected output are in `docs/manual-tests.md` under "Mod research probe". Update this section with the results.

## Controls (original game)
Left/Right move, Up spins, Down moves faster, Shift/Ctrl move sideways faster, P pauses.

## Mobile layout (#84)
Measured on sandtris.com on 2026-12-24 and reproduced with our own CSS/JS (`site-files/mobile.css`, `site-files/mobile.js`).
- The original's home page uses a viewport of `width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no`. At 610px or less it shows one column, hides both side columns, and scales the game box (and the title) by `min(1, window.innerWidth / 615)`. We do the same.
- Our page is the game in an iframe (`index.html`), so the viewport meta goes on both the wrapper and `main.html`. The iframe's width is the phone's width, so `window.innerWidth` inside it is the scale input.
- The scaled box keeps its full unscaled size in the page layout. We scale from its top left and centre it with a left margin of `(100vw - 610px * scale) / 2`; the script sets the wrapper height to the scaled height, so there is no big empty scroll area.
- Centring with `left: 50%` plus a negative margin on the unscaled box came out about 40px off; the margin approach above does not.
- The dialogs (Start, About, Pause, Game over, Mods) are absolutely placed inside the game box, which the scale transform makes their containing block, so they shrink with it. All of them fit at 390x844 and 375x550.
- Checked in headless Edge over the DevTools protocol (mobile emulation + touch): at 390 wide the box is at x=1.6, 387x425; at 1400x900 the desktop layout is unchanged (box 610x670 at x=395).

## Mobile button pad (#85)
- The pad sends synthetic `keydown`/`keyup` events (with `key`, `keyCode` and `which`) to the game window. p5's `keyIsDown` sees them (checked in headless Edge with touch emulation), so rotate-once-per-press, Shift for fast and the Speed and Scatter mod all work unchanged.
- Pointer events track each finger; a finger that slides off its button, a cancelled touch, window blur and the page being hidden all release the key.
- The pad is a child of the game box (`#cnv`, absolutely placed at `top: 100%`), so it scales with the box. `mobile.js` adds its 192px to the page height.
- At 375x550 the pad is below the fold, so the page scrolls to reach it, as on the original.
