// In-page replacements for alert and confirm (#32).
// Each returns a promise, so callers must not expect an answer straight away.
(function () {
    function open(message, buttons) {
        return new Promise(resolve => {
            const dialog = document.createElement("dialog")
            dialog.className = "gameDialog"
            dialog.style.cssText = "max-width:420px;padding:20px;background:#433b32;color:#e6e6e6;border:4px solid #181511;font:18px pixelFont,sans-serif;text-align:center;"
            const text = document.createElement("p")
            text.textContent = message
            dialog.append(text)
            let answer = buttons[buttons.length - 1].value // Escape means the last choice
            const row = document.createElement("div")
            row.style.cssText = "display:flex;gap:16px;justify-content:center;margin-top:12px;"
            for (const b of buttons) {
                const button = document.createElement("button")
                button.type = "button"
                button.className = b.style + " shortButton"
                button.textContent = b.label
                button.onclick = () => { answer = b.value; dialog.close() }
                row.append(button)
            }
            dialog.append(row)
            // Keep typing in the dialog from moving or pausing the game.
            for (const type of ["keydown", "keyup", "keypress"]) {
                dialog.addEventListener(type, e => e.stopPropagation())
            }
            dialog.addEventListener("close", () => {
                dialog.remove()
                resolve(answer)
            })
            document.body.append(dialog)
            dialog.showModal()
        })
    }

    window.Dialogs = {
        info: message => open(message, [{ label: "OK", style: "greenbutton", value: undefined }]),
        confirm: message => open(message, [
            { label: "Yes", style: "greenbutton", value: true },
            { label: "No", style: "redbutton", value: false },
        ]),
    }
})()
