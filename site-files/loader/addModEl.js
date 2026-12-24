// Replaces Sandiloader's mod element: mod-list.js draws the list (#50).
import { interalApi } from "./modloader.js"

// The loader calls this for every mod it has or adds.
export function AddModElement() {
    window.dispatchEvent(new Event("modschanged"))
}

// What the list needs to change the loader's mods.
window.ModStore = {
    setEnabled(uuid, enabled) {
        const mod = interalApi.mods.find(m => m && m.uuid === uuid)
        if (!mod) return
        mod.enabled = enabled
        interalApi.updateData()
    },
    remove(uuid) {
        const index = interalApi.mods.findIndex(m => m && m.uuid === uuid)
        if (index < 0) return
        interalApi.mods.splice(index, 1)
        interalApi.updateData()
    },
}
