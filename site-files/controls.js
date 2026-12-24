// Sidebar controls (#38). Loaded before the mod loader, so a broken mod cannot stop these.
(function () {
    // Arrow keys and space steer the game, so they must not also scroll the page.
    const scrollKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]
    window.addEventListener("keydown", e => {
        if (scrollKeys.includes(e.key) && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) e.preventDefault()
    })

    const sidebar = document.querySelector(".credits")

    function button(style, text, onClick) {
        const b = document.createElement("button")
        b.type = "button"
        b.className = style + " shortButton sidebarButton"
        b.textContent = text
        // Drop focus, so a later space or Enter does not press the button again.
        b.onclick = () => { b.blur(); onClick() }
        return b
    }

    function section(title, ...children) {
        const div = document.createElement("div")
        div.className = "sidebarSection"
        const heading = document.createElement("div")
        heading.textContent = title
        div.append(heading, ...children)
        return div
    }

    // Pause and restart (#39). `paused`, `gameOver` and the screens are the game's own globals.
    const inGame = () => window.startScreen && !window.startScreen.open && !window.gameOver

    function setPaused(value) {
        if (value === window.paused) return
        window.lpfilter.freq(value ? 200 : 10000)
        window.paused = value
        window.pauseScreen.open = value
    }

    const pause = button("greenbutton", "Pause", () => { if (inGame()) setPaused(!window.paused) })
    const restart = button("redbutton", "Restart", async () => {
        if (!window.startScreen || window.startScreen.open) return
        if (inGame()) {
            const wasPaused = window.paused
            setPaused(true)
            if (!await Dialogs.confirm("Restart? This game's score is lost.")) return setPaused(wasPaused)
        }
        setPaused(false)
        window.gameoverScreen.open = false
        window.gameMusic.stop()
        window.fullLine = false
        window.cleartime = 0
        window.startGame()
    })

    pause.id = "pausebutton"
    restart.id = "restartbutton"
    // The phone buttons and panels (#86) use these.
    window.SandtrisControls = { inGame, setPaused }

    // A plain link (#52): index.html switches every mod off before loading the game, so it works
    // even when a mod has broken this page.
    const disable = document.createElement("a")
    disable.href = "./?disable-mods"
    disable.target = "_top"
    disable.className = "bluebutton shortButton sidebarButton sidebarLink"
    disable.textContent = "Disable mods"

    const fullscreen = button("bluebutton", "Fullscreen", () => {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen()
    })
    // The old Mute button (#46) is gone (#70); forget its saved choice so nobody stays muted by it.
    try { localStorage.removeItem("sandtris-muted") } catch (e) { /* storage unavailable */ }

    sidebar.prepend(section("GAME", pause, restart, fullscreen, disable))
})()
