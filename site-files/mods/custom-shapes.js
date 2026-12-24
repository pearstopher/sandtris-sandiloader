// Custom shapes mod (#13).
// Draw a shape on a 4x4 grid (exactly 4 cells), save it, and it spawns with the standard shapes.
// Shapes are kept in localStorage under STORAGE_KEY as lists of [col, row] cells (row 0 = top).

const STORAGE_KEY = "customShapes"
const GRID = 4
const CELLS = 4

// ---- Core logic (no browser needed, unit tested) ----

// Cells are [col, row] with row 0 at the top of the drawing. Returns an error string or null.
function validateShape(cells) {
    if (!Array.isArray(cells) || cells.length !== CELLS) return "Pick exactly " + CELLS + " cells."
    const seen = new Set()
    for (const c of cells) {
        if (!Array.isArray(c) || !Number.isInteger(c[0]) || !Number.isInteger(c[1])) return "Bad cell."
        if (c[0] < 0 || c[0] >= GRID || c[1] < 0 || c[1] >= GRID) return "Cell outside the grid."
        const key = c[0] + "," + c[1]
        if (seen.has(key)) return "Duplicate cell."
        seen.add(key)
    }
    return null
}

// Game coordinates: x to the right, y up, shifted so the smallest x and y are 0.
function normalize(points) {
    const minX = Math.min(...points.map(p => p[0]))
    const minY = Math.min(...points.map(p => p[1]))
    return points.map(p => [p[0] - minX, p[1] - minY])
}

// Turns drawn cells into what the game wants: 4 rotations of 8 numbers, plus widths and heights
// (the largest x / y of each rotation). Rotation order is clockwise, one step per spin.
function toGameShape(cells) {
    let pts = cells.map(([col, row]) => [col, GRID - 1 - row])
    const rotations = []
    const widths = []
    const heights = []
    for (let r = 0; r < 4; r++) {
        const n = normalize(pts)
        rotations.push(n.flat())
        widths.push(Math.max(...n.map(p => p[0])))
        heights.push(Math.max(...n.map(p => p[1])))
        pts = pts.map(([x, y]) => [y, -x]) // 90 degrees clockwise
    }
    return { rotations, widths, heights }
}

function loadShapes(storage) {
    try {
        const list = JSON.parse(storage.getItem(STORAGE_KEY) || "[]")
        return Array.isArray(list) ? list.filter(s => validateShape(s) === null) : []
    } catch (e) {
        return []
    }
}

function saveShapes(storage, shapes) {
    storage.setItem(STORAGE_KEY, JSON.stringify(shapes))
}

// Adds a shape to the list unless it is invalid or already saved. Returns { shapes, error }.
function addShape(shapes, cells) {
    const error = validateShape(cells)
    if (error) return { shapes, error }
    const key = s => s.map(c => c.join(",")).sort().join(";")
    if (shapes.some(s => key(s) === key(cells))) return { shapes, error: "Already saved." }
    return { shapes: shapes.concat([cells.map(c => [c[0], c[1]])]), error: null }
}

function removeShape(shapes, index) {
    return shapes.filter((_, i) => i !== index)
}

// Rebuilds the game's tables: base shapes followed by the custom ones. `game` has
// blockType, blockWidth, blockHeight and `baseCount` (the number of standard shapes).
function applyShapes(game, baseCount, shapes) {
    game.blockType.length = baseCount
    game.blockWidth.length = baseCount
    game.blockHeight.length = baseCount
    for (const cells of shapes) {
        const g = toGameShape(cells)
        game.blockType.push(g.rotations)
        game.blockWidth.push(g.widths)
        game.blockHeight.push(g.heights)
    }
}

// After removing custom shape number `removedIndex` (0-based among custom shapes), a block that
// used it becomes shape 0 and later shapes shift down by one. Returns the new type number.
function typeAfterRemoval(type, baseCount, removedIndex) {
    const removedType = baseCount + removedIndex
    if (type === removedType) return 0
    return type > removedType ? type - 1 : type
}

if (typeof module !== "undefined") {
    module.exports = {
        STORAGE_KEY, GRID, CELLS,
        validateShape, normalize, toGameShape, loadShapes, saveShapes, addShape, removeShape,
        applyShapes, typeAfterRemoval,
    }
}

// ---- Mod entry points ----

function GetManifest() {
    return {
        name: "Custom Shapes",
        description: "Draw your own 4-cell shapes on a 4x4 grid. They spawn alongside the standard shapes.",
        author: "me",
        websiteURL: "https://github.com/pearstopher/sandtris-sandiloader",
        takeToWebsite: false,
        imageURL: "favicon.png",
        modVersion: [1, 0, 0],
        uuid: "5b8e2c71-3d94-4a0f-8c16-e7a4b9d20f35",
    }
}

function RegexCodePatches() {
    return []
}

function RunMod() {
    const w = ModApi.window
    const doc = w.document
    const storage = w.localStorage
    const baseCount = w.blockType.length
    let shapes = loadShapes(storage)
    let draft = []
    applyShapes(w, baseCount, shapes)

    const el = (tag, css, text) => {
        const e = doc.createElement(tag)
        // The site styles every button for the game's menus, so set ours explicitly.
        const base = tag === "button" ? "background:#444;color:#fff;font:12px sans-serif;text-shadow:none;border:1px solid #888;border-radius:3px;padding:4px 8px;margin:2px;width:auto;height:auto;cursor:pointer;" : ""
        if (base || css) e.style.cssText = base + (css || "")
        if (text) e.textContent = text
        return e
    }
    const panel = el("div", "position:fixed;top:8px;right:8px;z-index:9999;background:#222;color:#eee;font:12px sans-serif;padding:6px;border:1px solid #666;")
    const toggle = el("button", "display:block;", "Shapes")
    const body = el("div", "display:none;margin-top:6px;")
    const message = el("div", "min-height:1.2em;color:#fc6;")
    const drawing = el("div", "display:grid;grid-template-columns:repeat(" + GRID + ",24px);gap:2px;margin:4px 0;")
    const list = el("div", "")
    const saveBtn = el("button", "", "Save shape")
    const clearBtn = el("button", "", "Clear")
    panel.append(toggle, body)
    body.append(el("div", "", "Pick " + CELLS + " cells:"), drawing, saveBtn, clearBtn, message, list)
    toggle.onclick = () => { body.style.display = body.style.display === "none" ? "block" : "none"; toggle.blur() }

    const cellEls = []
    for (let row = 0; row < GRID; row++) {
        for (let col = 0; col < GRID; col++) {
            const c = el("div", "width:24px;height:24px;background:#444;cursor:pointer;")
            c.onclick = () => {
                const i = draft.findIndex(d => d[0] === col && d[1] === row)
                if (i >= 0) draft.splice(i, 1)
                else if (draft.length < CELLS) draft.push([col, row])
                paint()
            }
            cellEls.push(c)
            drawing.append(c)
        }
    }

    function miniature(cells) {
        const m = el("div", "display:grid;grid-template-columns:repeat(" + GRID + ",6px);gap:1px;")
        for (let row = 0; row < GRID; row++) {
            for (let col = 0; col < GRID; col++) {
                const on = cells.some(c => c[0] === col && c[1] === row)
                m.append(el("div", "width:6px;height:6px;background:" + (on ? "#8f8" : "#444") + ";"))
            }
        }
        return m
    }

    function paint() {
        cellEls.forEach((c, i) => {
            const col = i % GRID, row = Math.floor(i / GRID)
            c.style.background = draft.some(d => d[0] === col && d[1] === row) ? "#8f8" : "#444"
        })
        list.textContent = ""
        shapes.forEach((cells, index) => {
            const item = el("div", "display:flex;align-items:center;gap:6px;margin-top:4px;")
            const rm = el("button", "", "Remove")
            rm.onclick = () => remove(index)
            item.append(miniature(cells), rm)
            list.append(item)
        })
    }

    function remove(index) {
        shapes = removeShape(shapes, index)
        saveShapes(storage, shapes)
        applyShapes(w, baseCount, shapes)
        for (const b of [w.playerBlock, w.nextBlock]) {
            if (!b) continue
            b.type = typeAfterRemoval(b.type, baseCount, index)
            if (b.sprite && b.renderBlock) b.renderBlock()
        }
        paint()
    }

    saveBtn.onclick = () => {
        const r = addShape(shapes, draft)
        message.textContent = r.error || "Saved."
        if (r.error) return
        shapes = r.shapes
        saveShapes(storage, shapes)
        applyShapes(w, baseCount, shapes)
        draft = []
        paint()
    }
    clearBtn.onclick = () => { draft = []; message.textContent = ""; paint() }

    doc.body.append(panel)
    paint()
    console.log("[custom-shapes] loaded;", shapes.length, "saved shape(s)")
}
