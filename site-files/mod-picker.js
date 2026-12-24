// The "Add Mod" list (#33): our mods and Sandiloader's, plus a box for any other link.
(function () {
    const installed = () => new Map((JSON.parse(localStorage.getItem("mods")) || []).filter(Boolean).map(m => [m.uuid, String(m.version)]))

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
        b.onclick = onClick
        return b
    }

    async function openPicker() {
        const dialog = make("dialog", "width:520px;max-height:80vh;overflow-y:auto;padding:16px;background:#433b32;color:#e6e6e6;border:4px solid #181511;font:16px pixelFont,sans-serif;text-align:center;")
        for (const type of ["keydown", "keyup", "keypress"]) dialog.addEventListener(type, e => e.stopPropagation())
        dialog.addEventListener("close", () => dialog.remove())

        const list = make("div")
        const status = make("p", "font-size:12px;min-height:1em;")
        const reload = button("bluebutton", "Reload to apply", () => location.reload())
        reload.style.display = "none"
        let catalog = []

        function paint() {
            const have = installed()
            list.textContent = ""
            for (const mod of catalog) {
                const row = make("div", "display:flex;align-items:center;gap:10px;background:#2e2e2e;padding:8px;margin:6px 0;text-align:left;")
                const info = make("div", "flex:1;")
                info.append(make("div", "", mod.name), make("div", "font-size:11px;color:#aaa;", mod.description))
                // Installed mods are saved copies, so offer to replace one that is out of date.
                const outdated = have.has(mod.uuid) && mod.version && have.get(mod.uuid) !== String(mod.version)
                const label = outdated ? "Update" : have.has(mod.uuid) ? "Added" : "Add"
                const add = button("greenbutton", label, () => addFrom(mod.file))
                add.disabled = label === "Added"
                if (add.disabled) add.style.opacity = "0.5"
                row.append(info, add)
                list.append(row)
            }
        }

        async function addFrom(url) {
            const before = localStorage.getItem("mods")
            status.textContent = "Adding..."
            await window.addModFromUrl(url)
            const changed = localStorage.getItem("mods") !== before
            status.textContent = changed ? "Added. Reload to apply it." : "Nothing was added."
            if (changed) reload.style.display = ""
            paint()
        }

        const link = make("input", "width:300px;")
        link.type = "url"
        link.className = "namebox"
        link.placeholder = "Or paste a mod link"
        const addLink = () => { if (link.value.trim()) addFrom(link.value.trim()) }
        link.addEventListener("keydown", e => { if (e.key === "Enter") addLink() })
        const linkRow = make("div", "display:flex;gap:10px;justify-content:center;align-items:center;margin:12px 0;")
        linkRow.append(link, button("greenbutton", "Add link", addLink))

        const actions = make("div", "display:flex;gap:12px;justify-content:center;")
        actions.append(reload, button("redbutton", "Close", () => dialog.close()))
        dialog.append(make("div", "font-size:24px;", "ADD MODS"), list, linkRow, status, actions)
        document.body.append(dialog)
        dialog.showModal()

        try {
            catalog = await (await fetch("mod-catalog.json", { cache: "no-cache" })).json()
            paint()
        } catch (err) {
            console.warn(err)
            status.textContent = "Could not load the mod list. You can still add by link."
        }
    }

    document.getElementById("addModButton").addEventListener("click", openPicker)
})()
