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

    function changeMods(change) {
        const mods = JSON.parse(localStorage.getItem("mods")) || []
        localStorage.setItem("mods", JSON.stringify(change(mods.filter(Boolean))))
        location.reload()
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

    const note = document.createElement("p")
    note.textContent = "If a mod breaks the game, disable all, or add ?disable-mods to the address."

    const fullscreen = button("bluebutton", "Fullscreen", () => {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen()
    })
    const disable = button("bluebutton", "Disable all", () =>
        changeMods(mods => mods.map(m => ({ ...m, enabled: false }))))
    const remove = button("redbutton", "Delete all", async () => {
        if (await Dialogs.confirm("Delete all mods?")) changeMods(() => [])
    })

    // Mute (#46): p5's master volume, so the sliders' own volumes are untouched and come back on unmute.
    let muted = Mute.load(localStorage)
    const applyMute = () => {
        if (typeof window.masterVolume === "function") window.masterVolume(Mute.masterVolume(muted))
        muteButton.textContent = muted ? "Unmute" : "Mute"
    }
    const muteButton = button("bluebutton", "Mute", () => {
        muted = !muted
        Mute.save(localStorage, muted)
        applyMute()
    })
    // The sound library may not be ready yet at load; apply the saved choice once it is.
    const waitForSound = setInterval(() => {
        if (typeof window.masterVolume === "function") { clearInterval(waitForSound); applyMute() }
    }, 200)
    applyMute()

    sidebar.prepend(section("GAME", pause, restart, muteButton, fullscreen), section("MODS", disable, remove, note))
})()
