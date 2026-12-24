// Throwaway research mod for issue #11. Logs what a mod can reach; changes nothing permanent.
function GetManifest() {
    return {
        name: "Research Probe",
        description: "Logs what mods can reach (issue 11). Delete after use.",
        author: "me",
        websiteURL: "",
        takeToWebsite: false,
        imageURL: "",
        modVersion: [1, 0, 0],
        uuid: "5b0a6a54-6a3e-4c53-9d0a-0d7f6a2f8e11",
    }
}

function RegexCodePatches() {
    return [
        // Defined before p5 starts: does p5 pick up a keyReleased added by a patch?
        new RegexCodePatch(/function keyPressed\(\) \{/, "function keyReleased() { console.log('[probe] keyReleased fired', keyCode) }\nfunction keyPressed() {"),
    ]
}

function RunMod() {
    const w = ModApi.window
    console.log("[probe] globals on game window:",
        ["speedf", "level", "blockType", "blockWidth", "blockHeight", "playerBlock", "Block", "updateLogic"]
            .map(n => n + "=" + typeof w[n]).join(" "))
    // Late handler: is it called by p5?
    w.keyReleased2 = function () {}
    w.addEventListener("keyup", e => console.log("[probe] DOM keyup", e.key))
    ModApi.addEventListener("start", () => {
        console.log("[probe] start: grav=", w.playerBlock.grav, "speedf=", w.speedf)
        w.playerBlock.grav = 0.1
        setTimeout(() => console.log("[probe] after 1s: grav=", w.playerBlock.grav, "y=", w.playerBlock.pos.y), 1000)
        // Pushing a 4-brick shape: a 2x2... use an L-ish shape in all 4 rotations.
        const shape = [0, 0, 1, 0, 2, 0, 2, 1]
        w.blockType.push([shape, shape, shape, shape])
        w.blockWidth.push([2, 2, 2, 2])
        w.blockHeight.push([1, 1, 1, 1])
        console.log("[probe] shapes now:", w.blockType.length, "(play a few blocks and watch for the new one)")
    })
}
