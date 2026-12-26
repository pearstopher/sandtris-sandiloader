// Custom colors mod (#61).
// The player picks 1 to 10 block colors. The game stores colors as hues only (blockHueOptions)
// and draws them all with one saturation and brightness, so this mod also keeps those two per
// color and patches the game to use them (#90).
// The choice is kept in localStorage under STORAGE_KEY as a list of "#rrggbb" strings.

const STORAGE_KEY = "customColors"
const MIN_COLORS = 1
const MAX_COLORS = 10
const MIN_BRIGHTNESS = 0.25 // black would vanish into the dark field
const DEFAULT_COLORS = ["#66ff00", "#00aaff", "#ff0066", "#ffaa00"] // close to the game's own four

// ---- Core logic (no browser needed, unit tested) ----

function isHex(c) {
    return typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)
}

// Returns an error string or null.
function validateColors(colors) {
    if (!Array.isArray(colors) || colors.length < MIN_COLORS || colors.length > MAX_COLORS) {
        return "Choose " + MIN_COLORS + " to " + MAX_COLORS + " colors."
    }
    if (!colors.every(isHex)) return "Bad color."
    return null
}

// "#rrggbb" -> { h: hue in degrees, 0 to 359, s: saturation 0 to 1, v: brightness 0 to 1 }.
// Grays have no hue: h and s are 0.
function hexToHsv(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255
    const g = parseInt(hex.slice(3, 5), 16) / 255
    const b = parseInt(hex.slice(5, 7), 16) / 255
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    const d = max - min
    let h = 0
    if (d === 0) h = 0
    else if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    return { h: Math.round(h * 60 + 360) % 360, s: max === 0 ? 0 : d / max, v: max }
}

function loadColors(storage) {
    try {
        const list = JSON.parse(storage.getItem(STORAGE_KEY) || "null")
        return validateColors(list) === null ? list.map(c => c.toLowerCase()) : DEFAULT_COLORS.slice()
    } catch (e) {
        return DEFAULT_COLORS.slice()
    }
}

function saveColors(storage, colors) {
    storage.setItem(STORAGE_KEY, JSON.stringify(colors))
}

// Changes the number of colors, keeping the ones already chosen. New ones start as the next
// default (or white-ish gray if the defaults run out). Returns a new list.
function resizeColors(colors, count) {
    const n = Math.max(MIN_COLORS, Math.min(MAX_COLORS, Math.round(count) || MIN_COLORS))
    const fill = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff", "#ff8800", "#8800ff", "#88ff00", "#0088ff"]
    const out = colors.slice(0, n)
    while (out.length < n) out.push(fill[out.length % fill.length])
    return out
}

// Writes the hues into the game's table in place (the game keeps the same array), and the
// saturation and brightness into the tables the code patches read.
// Blocks that already exist keep a valid color index.
function applyColors(game, colors) {
    const hsv = colors.map(hexToHsv)
    const hues = hsv.map(c => c.h)
    game.customSaturations = hsv.map(c => c.s)
    game.customBrightnesses = hsv.map(c => Math.max(c.v, MIN_BRIGHTNESS))
    if (Array.isArray(game.blockHueOptions)) {
        game.blockHueOptions.length = 0
        game.blockHueOptions.push(...hues)
    } else {
        game.blockHueOptions = hues
    }
    for (const b of [game.playerBlock, game.nextBlock]) {
        if (!b || typeof b.col !== "number") continue
        b.col = b.col % hues.length
        if (b.sprite && b.renderBlock) b.renderBlock()
    }
}

if (typeof module !== "undefined") {
    module.exports = {
        STORAGE_KEY, MIN_COLORS, MAX_COLORS, DEFAULT_COLORS,
        MIN_BRIGHTNESS, isHex, validateColors, hexToHsv, loadColors, saveColors, resizeColors, applyColors,
    }
}

// ---- Mod entry points ----

function GetManifest() {
    return {
        name: "Custom Colors",
        description: "Add and edit block colors.",
        author: "Pearstopher",
        websiteURL: "https://github.com/pearstopher",
        takeToWebsite: false,
        imageURL: "favicon.png",
        modVersion: [1, 1, 0],
        uuid: "a7f3d915-2c68-4e0b-b1d4-9c5e83a60f27",
    }
}

function RegexCodePatches() {
    // The game picks the "different color" for the next block with a fixed % 4, and draws every
    // color with saturation 0.9 and brightness 0.6 to 1 (the brick's shading). Until RunMod has
    // filled the tables, the game's own values are used.
    return [
        new RegexCodePatch(/0\.9 - isStatic \/ 3/,
            "(window.customSaturations ? customSaturations[colorId] * (1 - isStatic / 2.7) : 0.9 - isStatic / 3)"),
        new RegexCodePatch(/map\(theBrick\[pixelY\]\[pixelX\], 0, 2, 0\.6, 1\)/,
            "(window.customBrightnesses ? customBrightnesses[colorId] : 1) * $&"),
        new RegexCodePatch(/\(nextBlock\.col \+ 1\) % 4/, "(nextBlock.col + 1) % blockHueOptions.length"),
    ]
}

function RunMod() {
    const w = ModApi.window
    const doc = w.document
    const storage = w.localStorage
    let colors = loadColors(storage)
    applyColors(w, colors) // runs after More Colors' patch, so this mod wins if both are on

    const el = (tag, css, text) => {
        const e = doc.createElement(tag)
        // The site styles every button for the game's menus, so set ours explicitly.
        const base = tag === "button" ? "background:#444;color:#fff;font:12px sans-serif;text-shadow:none;border:1px solid #888;border-radius:3px;padding:4px 8px;margin:2px;width:auto;height:auto;cursor:pointer;" : ""
        if (base || css) e.style.cssText = base + (css || "")
        if (text) e.textContent = text
        return e
    }
    const panel = el("div", "position:fixed;top:44px;right:8px;z-index:9999;background:#222;color:#eee;font:12px sans-serif;padding:6px;border:1px solid #666;")
    panel.className = "modpanel" // phones lay it out in the page (#86)
    const toggle = el("button", "display:block;", "Colors")
    const body = el("div", "display:none;margin-top:6px;")
    const countRow = el("div", "margin-bottom:4px;")
    const countLabel = el("span", "", "")
    const minus = el("button", "", "-")
    const plus = el("button", "", "+")
    const pickers = el("div", "display:grid;grid-template-columns:repeat(5,32px);gap:4px;")
    countRow.append(el("span", "", "Colors: "), minus, countLabel, plus)
    body.append(countRow, pickers)
    panel.append(toggle, body)
    toggle.onclick = () => { body.style.display = body.style.display === "none" ? "block" : "none"; toggle.blur() }

    function update(next) {
        colors = next
        saveColors(storage, colors)
        applyColors(w, colors)
        paint()
    }
    minus.onclick = () => { update(resizeColors(colors, colors.length - 1)); minus.blur() }
    plus.onclick = () => { update(resizeColors(colors, colors.length + 1)); plus.blur() }

    function paint() {
        countLabel.textContent = " " + colors.length + " "
        pickers.textContent = ""
        colors.forEach((c, i) => {
            const p = el("input", "width:32px;height:28px;padding:0;border:1px solid #888;background:none;cursor:pointer;")
            p.type = "color"
            p.value = c
            p.onchange = () => {
                const next = colors.slice()
                next[i] = p.value.toLowerCase()
                colors = next
                saveColors(storage, colors)
                applyColors(w, colors)
                p.blur()
            }
            pickers.append(p)
        })
    }

    doc.body.append(panel)
    paint()
    console.log("[custom-colors] loaded;", colors.length, "color(s)")
}
