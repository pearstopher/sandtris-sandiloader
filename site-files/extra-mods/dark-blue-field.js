// Dark Blue Field: a tiny test mod (#68). It is NOT in default-mods.json, so it is only ever
// added by pasting its link in the Mods screen. Used to test adding by link and deleting.
// Effect: the play-field background (the game's gridBG color) becomes dark blue.

const FIELD_COLOR = [10, 25, 90]

function GetManifest() {
    return {
        name: "Dark Blue Field",
        description: "Test mod: turns the play-field background dark blue. Only added by link.",
        author: "Christopher Snow",
        websiteURL: "https://github.com/pearstopher",
        takeToWebsite: false,
        imageURL: "favicon.png",
        modVersion: [1, 0, 0],
        uuid: "e4b7c1d8-6a52-4f39-b0e7-2d9a5c8f1b63",
    }
}

function RunMod() {
    ModApi.window.gridBG = FIELD_COLOR.slice()
    console.log("[dark-blue-field] loaded")
}
