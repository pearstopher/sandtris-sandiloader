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

    const note = document.createElement("p")
    note.textContent = "Mods are a work in progress. If one breaks the game, disable them all, or add ?disable-mods to the address."

    const fullscreen = button("bluebutton", "Fullscreen", () => {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen()
    })
    const disable = button("bluebutton", "Disable all", () =>
        changeMods(mods => mods.map(m => ({ ...m, enabled: false }))))
    const remove = button("redbutton", "Delete all", async () => {
        if (await Dialogs.confirm("Delete all mods?")) changeMods(() => [])
    })

    sidebar.prepend(section("SCREEN", fullscreen), section("MODS", disable, remove, note))
})()
