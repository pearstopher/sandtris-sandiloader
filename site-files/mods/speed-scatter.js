// Speed and scatter mod (#12).
// Up arrow: a quick press spins on release; holding it (LONG_PRESS_MS or more) slows the fall
// and releasing it does not spin. Down arrow speeds the fall (the game's own down handling
// still applies). Faster fall = more sand scatter. Defaults: normal speed is the middle.

const LONG_PRESS_MS = 200
const SLOW_FACTOR = 0.4 // fall speed multiplier while up is held
const FAST_FACTOR = 2 // fall speed multiplier while down is held
// Chance per sand update that a grain slides one cell sideways, by speed.
const SCATTER = { slow: 0, normal: 0.02, fast: 0.08 }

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

function scatterChance(mode) {
    return SCATTER[mode] || 0
}

// Slide a loose grain one cell sideways. Grain format as in the game grid: cell [5] = static.
// Returns true if the grain moved. `rand` is a function returning 0..1.
function scatterGrain(grid, x, y, columns, chance, rand) {
    const cell = grid[y] && grid[y][x]
    if (!cell || cell[5] || chance <= 0 || rand() >= chance) return false
    const left = x > 0 && grid[y][x - 1] == null
    const right = x < columns - 1 && grid[y][x + 1] == null
    if (!left && !right) return false
    const dir = left && right ? (rand() < 0.5 ? -1 : 1) : left ? -1 : 1
    grid[y][x + dir] = cell
    grid[y][x] = null
    return true
}

if (typeof module !== "undefined") {
    module.exports = {
        LONG_PRESS_MS, SLOW_FACTOR, FAST_FACTOR, SCATTER,
        createKeyState, keyDown, keyUp, releaseAll, speedMode, fallFactor, scatterChance, scatterGrain,
    }
}

// ---- Mod entry points ----

function GetManifest() {
    return {
        name: "Speed and Scatter",
        description: "Hold up to slow the fall, tap up to spin, down to speed up. Faster means more scatter.",
        author: "me",
        websiteURL: "https://github.com/pearstopher/sandtris-sandiloader",
        takeToWebsite: false,
        imageURL: "favicon.png",
        modVersion: [1, 0, 0],
        uuid: "c2d1f0a4-7a3e-4f6b-9b52-5e8a1d3c7f90",
    }
}

function RegexCodePatches() {
    return [
        // Up no longer spins on press; this mod spins on release instead.
        new RegexCodePatch(/keyIsDown\(UP_ARROW\)/, "(keyIsDown(UP_ARROW) && !window.speedScatterMod)"),
        // Scale the fall speed of the block.
        new RegexCodePatch(/this\.pos\.y \+= this\.grav/, "this.pos.y += this.grav * (window.speedScatterMod ? window.speedScatterMod.fall() : 1)"),
        // Let the mod scatter a grain before the normal sand rules.
        new RegexCodePatch(/function updateLogic\((\w+), (\w+)\) \{/, "$&\n  if (window.speedScatterMod && window.speedScatterMod.scatter($1, $2)) { return }"),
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
    w.speedScatterMod = {
        fall: () => fallFactor(mode()),
        scatter: (x, y) => scatterGrain(w.grid, x, y, w.columns, scatterChance(mode()), Math.random),
        mode,
    }
    console.log("[speed-scatter] loaded; long press =", LONG_PRESS_MS, "ms")
}
