// Mobile buttons and full-screen panels (#86): Pause, Restart, Leaderboard and Credits under the pad.
// Leaderboard and Credits show the existing side columns as full-screen panels, so top10.js and controls.js
// keep working on the same elements. The open/close logic is plain and unit tested; the part that touches
// the page runs only in a browser.
(function () {
    const PANELS = { board: "Leaderboard", credits: "Credits" }

    // One panel is open at a time. `onChange(name or null)` shows it; `pauseGame()` is called when one opens.
    function createPanels(onChange, pauseGame) {
        let current = null
        return {
            open(name) {
                if (!PANELS[name] || name === current) return
                pauseGame()
                current = name
                onChange(current)
            },
            close() {
                if (current === null) return
                current = null
                onChange(null)
            },
            current: () => current,
        }
    }

    if (typeof module !== "undefined" && module.exports) module.exports = { createPanels, PANELS }
    if (typeof document === "undefined") return

    const root = document.documentElement
    const wrap = document.getElementById("main2")
    const credits = document.querySelector(".credits")
    const board = document.getElementById("adsbox")
    if (!wrap || !credits || !board) return

    const controls = window.SandtrisControls
    const panels = createPanels(name => {
        root.classList.toggle("panel-credits", name === "credits")
        root.classList.toggle("panel-board", name === "board")
        const scroller = name === "credits" ? credits : board
        if (name) scroller.scrollTop = 0
    }, () => { if (controls && controls.inGame()) controls.setPaused(true) })

    function make(className, text, onClick) {
        const b = document.createElement("button")
        b.type = "button"
        b.className = className
        b.textContent = text
        b.onclick = () => { b.blur(); onClick() }
        return b
    }

    // Close button at the top of each panel; hidden unless a phone panel is open.
    for (const panel of [credits, board]) {
        panel.prepend(make("redbutton shortButton panelclose", "Close", () => panels.close()))
    }

    const click = id => () => { const b = document.getElementById(id); if (b) b.click() }
    const bar = document.createElement("div")
    bar.id = "mobilebar"
    bar.append(
        make("greenbutton", "Pause", click("pausebutton")),
        make("redbutton", "Restart", click("restartbutton")),
        make("bluebutton", "Leaderboard", () => panels.open("board")),
        make("bluebutton", "Credits", () => panels.open("credits")),
    )
    wrap.append(bar)

    // Hide the Fullscreen button where the browser cannot do it (iPhone Safari).
    if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) root.classList.add("nofullscreen")

    // The Mods screen sits inside the scaled game box. Out here it can be full screen at normal size.
    const modpage = document.getElementById("modpage")
    const box = document.getElementById("cnv")
    function place() {
        if (!modpage || !box) return
        const mobile = root.classList.contains("mobile")
        if (mobile && modpage.parentNode !== document.body) document.body.append(modpage)
        else if (!mobile && modpage.parentNode !== box) box.prepend(modpage)
    }
    place()
    window.addEventListener("resize", place)
    window.addEventListener("load", place)
})()
