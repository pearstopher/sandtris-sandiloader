// The one list of mods (#50): the default mods for everyone, then any added by link.
(function () {
    // ---- Core logic (unit tested) ----
    // Only web links, so a mod can't put a script link in the list.
    function safeUrl(url) {
        return /^https?:\/\//i.test(String(url || "")) ? String(url) : ""
    }

    function buildRows(catalog, installed) {
        const saved = new Map(installed.filter(Boolean).map(m => [m.uuid, m]))
        const rows = catalog.map(item => {
            const mod = saved.get(item.uuid)
            saved.delete(item.uuid)
            return {
                uuid: item.uuid, name: item.name, description: item.description, file: item.file,
                author: item.author, url: safeUrl(item.url),
                on: !!(mod && mod.enabled), custom: false,
                // Added mods are saved copies, which can fall behind the hosted file.
                outdated: !!(mod && item.version && String(mod.version) !== String(item.version)),
            }
        })
        for (const mod of saved.values()) {
            rows.push({
                uuid: mod.uuid, name: mod.name, description: mod.description,
                author: mod.author, url: safeUrl(mod.websiteURL),
                on: !!mod.enabled, custom: true, outdated: false,
            })
        }
        return rows
    }

    if (typeof module !== "undefined") {
        module.exports = { buildRows }
        return
    }

    // ---- The page ----
    const list = document.getElementById("modlist")
    let catalog = null // until it loads, a default mod can't be told from an added one
    let busy = false

    const installed = () => JSON.parse(localStorage.getItem("mods")) || []
    const ready = () => window.ModStore && window.addModFromUrl

    function make(tag, css, text) {
        const e = document.createElement(tag)
        if (css) e.style.cssText = css
        if (text) e.textContent = text
        return e
    }

    function button(style, text, onClick) {
        const b = make("button", "", text)
        b.type = "button"
        b.className = style + " shortButton"
        b.onclick = () => { b.blur(); onClick() }
        return b
    }

    // Mods patch the game before it starts, so applying a change means reloading the game frame (#52).
    function apply(reopen) {
        if (reopen) sessionStorage.setItem("reopenMods", "1")
        location.reload()
    }

    function reopenMenu() {
        if (!sessionStorage.getItem("reopenMods")) return
        if (!window.modMenuPage || !window.startScreen) return setTimeout(reopenMenu, 100) // game not set up yet
        sessionStorage.removeItem("reopenMods")
        if (!window.modMenuPage.open) window.toggleModMenu()
    }

    // One change at a time, and not before the mod loader has started.
    async function run(action) {
        if (busy || !ready()) return
        busy = true
        try { await action() } finally { busy = false; render() }
    }

    const toggle = row => run(async () => {
        const have = installed().some(m => m && m.uuid === row.uuid)
        if (have) window.ModStore.setEnabled(row.uuid, !row.on)
        else {
            await window.addModFromUrl(row.file) // a default mod is fetched when first switched on
            if (!installed().some(m => m && m.uuid === row.uuid)) return
        }
        apply(true)
    })

    const remove = row => run(async () => {
        if (!await Dialogs.confirm("Delete " + row.name + " from your list?")) return
        window.ModStore.remove(row.uuid)
        apply(true)
    })

    function render() {
        if (!catalog) return
        list.textContent = ""
        for (const row of buildRows(catalog, installed())) {
            const item = make("div", "display:flex;align-items:center;gap:8px;background:#2e2e2e;border-radius:5px;padding:8px;margin:6px 0;text-align:left;")
            item.className = "_MODITEM_" + row.uuid
            const info = make("div", "flex:1;min-width:0;overflow-wrap:anywhere;")
            info.append(make("div", "font-size:16px;", row.name), make("div", "font-size:11px;color:#aaa;", row.description))
            const onOff = button(row.on ? "greenbutton" : "redbutton", row.on ? "On" : "Off", () => toggle(row))
            onOff.style.width = "64px"
            if (row.author) {
                const by = make("div", "font-size:11px;color:#aaa;margin-top:2px;", "By ")
                if (row.url) {
                    const a = make("a", "color:#8cf;", row.author)
                    a.href = row.url
                    a.target = "_blank"
                    a.rel = "noopener"
                    by.append(a)
                } else by.append(row.author)
                info.append(by)
            }
            item.append(info, onOff)
            if (row.custom) item.append(button("bluebutton", "Delete", () => remove(row)))
            list.append(item)
        }
    }

    const link = make("input", "width:300px;height:32px;")
    link.type = "url"
    link.className = "namebox"
    link.placeholder = "Paste a mod link"
    const addLink = () => run(async () => {
        const url = link.value.trim()
        if (!url) return
        const before = localStorage.getItem("mods")
        await window.addModFromUrl(url)
        if (localStorage.getItem("mods") !== before) {
            apply(true)
        }
    })
    // Typing here must not pause or steer the game.
    for (const type of ["keydown", "keyup", "keypress"]) {
        link.addEventListener(type, e => {
            e.stopPropagation()
            if (type === "keydown" && e.key === "Enter") addLink()
        })
    }
    const linkRow = make("div", "display:flex;gap:10px;justify-content:center;align-items:center;margin:8px 0;")
    linkRow.append(link, button("greenbutton", "Add link", addLink))

    list.before(make("div", "font-size:12px;color:#fc6;margin:6px 0;", "Playing with any mod on disables the leaderboards."))
    list.style.cssText = "max-height:420px;height:auto;overflow-y:auto;"
    list.after(linkRow)
    document.querySelector("#modpage .refreshWarning").style.display = "none"
    window.addEventListener("modschanged", render)
    // Another tab changed the mods. The loader here still holds the old list, so start over
    // to match it; never in the middle of a game.
    window.addEventListener("storage", e => {
        if (e.key !== "mods") return
        render()
        if (window.startScreen && window.startScreen.open) apply(false)
        else if (window.modMenuPage && window.modMenuPage.open) apply(true)
    })

    // Bring saved copies of default mods up to date, keeping each on or off.
    async function updateOutdated() {
        if (!ready()) return setTimeout(updateOutdated, 200)
        for (const row of buildRows(catalog, installed()).filter(r => r.outdated)) {
            await run(async () => {
                await window.addModFromUrl(row.file)
                window.ModStore.setEnabled(row.uuid, row.on)
                // Reload once at most per version, and never in the middle of a game.
                const key = "updated " + row.uuid + " " + installed().find(m => m && m.uuid === row.uuid).version
                if (row.on && window.startScreen && window.startScreen.open && !sessionStorage.getItem(key)) {
                    sessionStorage.setItem(key, "1")
                    apply(false)
                }
            })
        }
    }

    reopenMenu()
    fetch("mod-catalog.json", { cache: "no-cache" })
        .then(response => response.json())
        .then(items => { catalog = items; render(); updateOutdated() })
        .catch(err => { console.warn(err); catalog = []; render() })
})()
