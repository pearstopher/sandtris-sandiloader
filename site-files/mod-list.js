// The one list of mods (#50): the default mods for everyone, then any added by link.
(function () {
    // ---- Core logic (unit tested) ----
    function buildRows(catalog, installed) {
        const saved = new Map(installed.filter(Boolean).map(m => [m.uuid, m]))
        const rows = catalog.map(item => {
            const mod = saved.get(item.uuid)
            saved.delete(item.uuid)
            return {
                uuid: item.uuid, name: item.name, description: item.description, file: item.file,
                on: !!(mod && mod.enabled), custom: false,
                // Added mods are saved copies, which can fall behind the hosted file.
                outdated: !!(mod && item.version && String(mod.version) !== String(item.version)),
            }
        })
        for (const mod of saved.values()) {
            rows.push({
                uuid: mod.uuid, name: mod.name, description: mod.description,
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
    const closeButton = document.querySelector("#modpage .redbutton.shortButton")
    let catalog = []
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

    const reload = button("bluebutton", "Reload to apply", () => location.reload())
    reload.style.display = "none"
    const changed = () => { reload.style.display = "" }

    // One change at a time, and not before the mod loader has started.
    async function run(action) {
        if (busy || !ready()) return
        busy = true
        try { await action() } finally { busy = false; render() }
    }

    const toggle = row => run(async () => {
        const have = installed().some(m => m && m.uuid === row.uuid)
        if (have) window.ModStore.setEnabled(row.uuid, !row.on)
        else await window.addModFromUrl(row.file) // a default mod is fetched when first switched on
        changed()
    })

    const remove = row => run(async () => {
        if (!await Dialogs.confirm("Delete " + row.name + " from your list?")) return
        window.ModStore.remove(row.uuid)
        changed()
    })

    function render() {
        list.textContent = ""
        for (const row of buildRows(catalog, installed())) {
            const item = make("div", "display:flex;align-items:center;gap:8px;background:#2e2e2e;border-radius:5px;padding:8px;margin:6px 0;text-align:left;")
            item.className = "_MODITEM_" + row.uuid
            const info = make("div", "flex:1;min-width:0;overflow-wrap:anywhere;")
            info.append(make("div", "font-size:16px;", row.name), make("div", "font-size:11px;color:#aaa;", row.description))
            const onOff = button(row.on ? "greenbutton" : "redbutton", row.on ? "On" : "Off", () => toggle(row))
            onOff.style.width = "64px"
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
            link.value = ""
            changed()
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

    list.style.cssText = "max-height:420px;height:auto;overflow-y:auto;"
    list.after(linkRow)
    closeButton.before(reload)
    window.addEventListener("modschanged", render)

    // Bring saved copies of default mods up to date, keeping each on or off.
    async function updateOutdated() {
        if (!ready()) return setTimeout(updateOutdated, 200)
        for (const row of buildRows(catalog, installed()).filter(r => r.outdated)) {
            await run(async () => {
                await window.addModFromUrl(row.file)
                window.ModStore.setEnabled(row.uuid, row.on)
                if (row.on) changed()
            })
        }
    }

    fetch("mod-catalog.json", { cache: "no-cache" })
        .then(response => response.json())
        .then(items => { catalog = items; render(); updateOutdated() })
        .catch(err => { console.warn(err); render() })
})()
