// Mobile button pad (#85): four arrows and a fast button under the game box.
// Each button holds a key for as long as it is touched, by sending the game the same key events a keyboard would,
// so the game's own key checks (and mods that read them) work unchanged. The press/release logic is plain and
// unit tested; the part that touches the page runs only in a browser.
(function () {
    // Positions are from the top left of the 600px wide pad area.
    const BUTTONS = [
        { id: "fast", key: "Shift", keyCode: 16, top: 32, left: 64, label: "Fast" },
        { id: "rotate", key: "ArrowUp", keyCode: 38, top: 32, left: 192, label: "Rotate" },
        { id: "down", key: "ArrowDown", keyCode: 40, top: 128, left: 128, label: "Down" },
        { id: "left", key: "ArrowLeft", keyCode: 37, top: 96, left: 344, label: "Left" },
        { id: "right", key: "ArrowRight", keyCode: 39, top: 96, left: 472, label: "Right" },
    ]
    const BUTTON_SIZE = 64
    const PAD_WIDTH = 600
    const PAD_HEIGHT = 192

    // Tracks which touches hold which buttons. `send(type, button)` is called with "keydown" when a button
    // goes from not held to held, and "keyup" when its last touch lets go.
    function createPad(send) {
        const touches = new Map() // touch id -> button id
        const held = (id) => [...touches.values()].includes(id)
        function release(touch) {
            const id = touches.get(touch)
            if (id === undefined) return
            touches.delete(touch)
            if (!held(id)) send("keyup", BUTTONS.find(b => b.id === id))
        }
        return {
            press(touch, id) {
                release(touch)
                const button = BUTTONS.find(b => b.id === id)
                if (!button) return
                const wasHeld = held(id)
                touches.set(touch, id)
                if (!wasHeld) send("keydown", button)
            },
            release,
            releaseAll() { [...touches.keys()].forEach(release) },
            isHeld: held,
        }
    }

    if (typeof module !== "undefined" && module.exports) module.exports = { BUTTONS, BUTTON_SIZE, PAD_WIDTH, PAD_HEIGHT, createPad }
    if (typeof document === "undefined") return

    // The game reads keys through p5, which listens on the window and uses `which`/`keyCode`.
    function sendKey(type, button) {
        const e = new KeyboardEvent(type, { key: button.key, keyCode: button.keyCode, which: button.keyCode, bubbles: true, cancelable: true })
        window.dispatchEvent(e)
    }

    const ICONS = {
        fast: '<polygon points="8,12 30,32 8,52"/><polygon points="32,12 54,32 32,52"/>',
        rotate: '<polygon points="32,10 54,46 10,46"/>',
        down: '<polygon points="10,18 54,18 32,54"/>',
        left: '<polygon points="46,10 46,54 10,32"/>',
        right: '<polygon points="18,10 18,54 54,32"/>',
    }

    const pad = createPad(sendKey)
    const el = document.createElement("div")
    el.id = "mobilepad"
    const buttonEls = new Map() // button id -> element
    for (const b of BUTTONS) {
        const d = document.createElement("div")
        d.className = "padbutton"
        d.dataset.pad = b.id
        d.setAttribute("role", "button")
        d.setAttribute("aria-label", b.label)
        d.style.top = b.top + "px"
        d.style.left = b.left + "px"
        d.innerHTML = '<svg viewBox="0 0 64 64" width="64" height="64" fill="white">' + ICONS[b.id] + "</svg>"
        d.addEventListener("pointerdown", e => {
            e.preventDefault()
            pad.press(e.pointerId, b.id)
        })
        el.append(d)
        buttonEls.set(b.id, d)
    }

    // A touch that slides off its button lets go of it.
    function inside(id, x, y) {
        const r = buttonEls.get(id).getBoundingClientRect()
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
    }
    const touchedButton = new Map()
    el.addEventListener("pointerdown", e => {
        const d = e.target.closest && e.target.closest(".padbutton")
        if (d) touchedButton.set(e.pointerId, d.dataset.pad)
    })
    window.addEventListener("pointermove", e => {
        const id = touchedButton.get(e.pointerId)
        if (id && !inside(id, e.clientX, e.clientY)) {
            pad.release(e.pointerId)
            touchedButton.delete(e.pointerId)
        }
    })
    function end(e) {
        pad.release(e.pointerId)
        touchedButton.delete(e.pointerId)
    }
    window.addEventListener("pointerup", end)
    window.addEventListener("pointercancel", end)
    // Nothing may stay held if the page loses focus.
    function releaseAll() { pad.releaseAll(); touchedButton.clear() }
    window.addEventListener("blur", releaseAll)
    document.addEventListener("visibilitychange", () => { if (document.hidden) releaseAll() })
    el.addEventListener("contextmenu", e => e.preventDefault())

    // Inside the game box, so it is scaled together with it.
    const box = document.getElementById("cnv")
    if (box) box.append(el)
})()
