// Speed and scatter mod (#12).
// Up arrow: a quick press spins on release; holding it (LONG_PRESS_MS or more) slows the fall
// and releasing it does not spin. Down arrow speeds the fall (the game's own down handling
// still applies). How a landed block's sand spreads depends on the speed it landed at: fast splashes
// it wide and then stops, slow slides it gently into a clump, normal is the game's own behaviour.

const LONG_PRESS_MS = 200
const SLOW_FACTOR = 0.4 // fall speed multiplier while up is held
const FAST_FACTOR = 2 // fall speed multiplier while down is held
// Fast landing: each grain is thrown outward this many cells, a few cells per frame.
const SPLASH = { min: 6, max: 24, step: 3, frames: 20 }
// Slow landing: each grain may slide this many times, and skips turns so it moves gently.
const CLUMP = { slides: 3, skip: 0.6 }

// ---- Core logic (no browser needed, unit tested) ----

function createKeyState() {
    return { upSince: null, downHeld: false, spin: false }
}

// Returns true if the key event was handled. `now` is a ms timestamp.
function keyDown(state, key, now) {
    if (key === "ArrowUp") {
        if (state.upSince === null) state.upSince = now // ignore key repeat
        return true
    }
    if (key === "ArrowDown") {
        state.downHeld = true
        return true
    }
    return false
}

// Returns "spin" when a quick up press ended, otherwise null.
function keyUp(state, key, now) {
    if (key === "ArrowDown") {
        state.downHeld = false
        return null
    }
    if (key === "ArrowUp" && state.upSince !== null) {
        const held = now - state.upSince
        state.upSince = null
        return held < LONG_PRESS_MS ? "spin" : null
    }
    return null
}

function releaseAll(state) {
    state.upSince = null
    state.downHeld = false
}

// "slow" | "normal" | "fast". Down wins if both are held.
function speedMode(state, now) {
    if (state.downHeld) return "fast"
    if (state.upSince !== null && now - state.upSince >= LONG_PRESS_MS) return "slow"
    return "normal"
}

function fallFactor(mode) {
    return mode === "slow" ? SLOW_FACTOR : mode === "fast" ? FAST_FACTOR : 1
}

// The grains of a block that has just landed, as {cell, x, y}. `shape` is x, y brick pairs and
// (x, y) the block's bottom-left pixel, as the game's AddBlock takes them.
function landedGrains(grid, x, y, shape) {
    const grains = []
    for (let i = 0; i < shape.length; i += 2) {
        const left = x + shape[i] * 8, bottom = y - shape[i + 1] * 8
        for (let dy = 0; dy < 8; dy++) {
            for (let dx = 0; dx < 8; dx++) {
                const cell = grid[bottom - dy] && grid[bottom - dy][left + dx]
                if (cell) grains.push({ cell, x: left + dx, y: bottom - dy })
            }
        }
    }
    return grains
}

// Grain format as in the game grid: cell [4] = line-check flag, [5] = static.
function startSplash(grains, rand) {
    if (!grains.length) return []
    // Each grain is thrown either way at random, so the sand is mixed, not split into two halves.
    const thrown = grains
        .filter(g => !g.cell[5])
        .map(g => ({
            cell: g.cell, x: g.x, y: g.y,
            dir: rand() < 0.5 ? -1 : 1,
            left: SPLASH.min + Math.floor(rand() * (SPLASH.max - SPLASH.min + 1)),
            frames: SPLASH.frames,
        }))
    // Outermost first in each direction, so grains are out of the way of the ones behind them.
    const right = thrown.filter(g => g.dir > 0).sort((a, b) => b.x - a.x)
    const left = thrown.filter(g => g.dir < 0).sort((a, b) => a.x - b.x)
    return right.concat(left)
}

// Moves the thrown grains one frame on. Returns those still moving; once a grain's distance or
// time is used up it is ordinary sand again.
function stepSplash(grid, splash, columns) {
    return splash.filter(g => {
        // The game may have dropped the grain a row or two since the last frame.
        const y = [g.y, g.y + 1, g.y + 2].find(row => grid[row] && grid[row][g.x] === g.cell)
        if (y === undefined) return false
        g.y = y
        for (let i = 0; i < SPLASH.step && g.left > 0; i++) {
            // Thrown grains fly over sand in their way and land in the next free cell.
            let next = g.x + g.dir
            while (next >= 0 && next < columns && grid[y][next] != null) next += g.dir
            if (next < 0 || next >= columns) return false
            grid[y][next] = g.cell
            grid[y][g.x] = null
            g.left -= Math.abs(next - g.x)
            g.x = next
        }
        return --g.frames > 0 && g.left > 0
    })
}

function startClump(grains) {
    for (const g of grains) g.cell.slides = CLUMP.slides
}

// Called before the game's own rule for a grain. Returns true to make it wait this turn.
// A grain that has used up its slides turns static, so it can only fall straight down.
function holdGrain(grid, x, y, rand) {
    const cell = grid[y] && grid[y][x]
    if (!cell || cell.slides === undefined || cell[5]) return false
    const below = grid[y + 1]
    if (!below || below[x] == null) return false // falling, or on the floor
    if (below[x - 1] !== null && below[x + 1] !== null) return false // nowhere to slide
    if (rand() < CLUMP.skip) {
        cell[4] = 0 // the game's rule clears this; line checks need it cleared
        return true
    }
    if (cell.slides > 0) cell.slides--
    else cell[5] = true
    return false
}

if (typeof module !== "undefined") {
    module.exports = {
        LONG_PRESS_MS, SLOW_FACTOR, FAST_FACTOR, SPLASH, CLUMP,
        createKeyState, keyDown, keyUp, releaseAll, speedMode, fallFactor,
        landedGrains, startSplash, stepSplash, startClump, holdGrain,
    }
}

// ---- Mod entry points ----

function GetManifest() {
    return {
        name: "Speed and Scatter",
        description: "Hold up to slow the fall, tap up to spin, down to speed up. Fast blocks splash, slow ones clump.",
        author: "Christopher Snow",
        websiteURL: "https://github.com/pearstopher",
        takeToWebsite: false,
        imageURL: "favicon.png",
        modVersion: [1, 1, 1],
        uuid: "c2d1f0a4-7a3e-4f6b-9b52-5e8a1d3c7f90",
    }
}

function RegexCodePatches() {
    return [
        // Up no longer spins on press; this mod spins on release instead.
        new RegexCodePatch(/keyIsDown\(UP_ARROW\)/, "(keyIsDown(UP_ARROW) && !window.speedScatterMod)"),
        // Scale the fall speed of the block.
        new RegexCodePatch(/this\.pos\.y \+= this\.grav/, "this.pos.y += this.grav * (window.speedScatterMod ? window.speedScatterMod.fall() : 1)"),
        // Let the mod hold back a clumping grain before the normal sand rules.
        new RegexCodePatch(/function updateLogic\((\w+), (\w+)\) \{/, "$&\n  if (window.speedScatterMod && window.speedScatterMod.hold($1, $2)) { return }"),
        // Move splashing grains each frame, along with the rest of the sand.
        new RegexCodePatch(/function updateGrid\(\) \{/, "$&\n  if (window.speedScatterMod) window.speedScatterMod.tick()"),
    ]
}

function RunMod() {
    const w = ModApi.window
    const state = createKeyState()
    const mode = () => speedMode(state, Date.now())
    w.addEventListener("keydown", e => { if (keyDown(state, e.key, Date.now())) e.preventDefault() })
    w.addEventListener("keyup", e => {
        if (keyUp(state, e.key, Date.now()) === "spin" && w.playerBlock && !w.paused && !w.gameOver) {
            w.playerBlock.rotate()
        }
    })
    w.addEventListener("blur", () => releaseAll(state))
    let splash = []
    // A block lands when the game draws it into the sand grid.
    const addBlock = w.AddBlock
    w.AddBlock = function (pixels, x, y, shape, ...rest) {
        addBlock.call(this, pixels, x, y, shape, ...rest)
        if (pixels !== w.grid) return
        const landed = mode()
        if (landed === "normal") return
        const grains = landedGrains(w.grid, x, y, shape)
        if (landed === "fast") splash = splash.concat(startSplash(grains, Math.random))
        else startClump(grains)
    }
    w.speedScatterMod = {
        fall: () => fallFactor(mode()),
        hold: (x, y) => holdGrain(w.grid, x, y, Math.random),
        tick: () => { splash = stepSplash(w.grid, splash, w.columns) },
        mode,
    }
    console.log("[speed-scatter] loaded; long press =", LONG_PRESS_MS, "ms")
}
