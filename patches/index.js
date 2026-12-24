"use strict";
// Changes applied to upstream files by `npm run setup`.
// Each entry: { file, find, replace, description }. `find` must match exactly once.
// Keep `find` short so as little upstream code as possible is quoted here.
module.exports = [
  {
    file: "main.html",
    find: '<script src="hammer.min.js"></script>',
    replace: '<script src="build-info.js"></script>\n\t<script src="hammer.min.js"></script>',
    description: "Log the build on startup (#6)",
  },
  {
    file: "loader/modloader.js",
    find: "OutsideContextEval(sketchJs)",
    replace:
      'OutsideContextEval(sketchJs);\nif (document.readyState === "complete" && !p5.instance) new p5()',
    description: "Start p5 if sketch.js loaded after p5 looked for setup/draw (#8)",
  },
  {
    file: "loader/modloader.js",
    find: "mods = mods.filter(e => e != null||e!=undefined)",
    replace: "mods = mods.filter(e => e != null||e!=undefined)\n    interalApi.mods = mods",
    description: "Keep interalApi.mods pointing at the current list so every added mod is saved (#9)",
  },
  {
    file: "loader/addModEl.js",
    find: "let modIndex =  mods.findIndex(e=>e.uuid==mod.uuid)",
    replace: "const mods = interalApi.mods\n        let modIndex =  mods.findIndex(e=>e.uuid==mod.uuid)",
    description: "Delete handler reads the current mod list, not a stale one (#9)",
  },
  {
    file: "loader/isdev.js",
    find: 'typeof(localStorage.getItem("dev"))!="undefined"',
    replace: 'localStorage.getItem("dev")!==null',
    description: "Only auto-install the example mod in dev mode, so deleted mods stay deleted (#9)",
  },
  {
    file: "main.html",
    find: '<script src="loader/modloader.js" type="module"></script>',
    replace: '<script src="top10.js"></script>\n\t<script src="loader/modloader.js" type="module"></script>',
    description: "Load the personal top 10 script (#10)",
  },
  {
    file: "main.html",
    find: "Weekly Leaderboard",
    replace: "Your Top 10",
    description: "Leaderboard heading says Your Top 10 (#10)",
  },
  {
    file: "main.html",
    find: "Your Rank",
    replace: "",
    description: "Remove the unused Your Rank label (#10)",
  },
  {
    file: "sketch.js",
    find: "function gameOverScore() {",
    replace: "function gameOverScore() {\n  Top10.onGameOver(score, linesCleared)",
    description: "Save the score when a game ends (#10)",
  },
  {
    file: "index.html",
    find: "src=\"/main.html\"",
    replace: "src=\"main.html\"",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "loader/modloader.js",
    find: "window.open(\"/modBrowser\")",
    replace: "window.open(\"modBrowser/\")",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "loader/modloader.js",
    find: "fetch(\"/mods/examplemod.js\")",
    replace: "fetch(\"mods/examplemod.js\")",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "loader/modloader.js",
    find: "fetch(\"/mods/temp.js\")",
    replace: "fetch(\"mods/temp.js\")",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "loader/modloader.js",
    find: "fetch(\"/sketch.js\")",
    replace: "fetch(\"sketch.js\")",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "modBrowser/index.html",
    find: "href=\"/modBrowser/style.css\"",
    replace: "href=\"style.css\"",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "modBrowser/index.html",
    find: "src=\"/modBrowser/script.js\"",
    replace: "src=\"script.js\"",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "modBrowser/script.js",
    find: "fetch(\"/modBrowser/data/_mods.json\")",
    replace: "fetch(\"data/_mods.json\")",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "modBrowser/script.js",
    find: "window.location.protocol+\"//\"+window.location.host+\"/modBrowser/data/\"",
    replace: "new URL(\"data/\", window.location.href).href",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
  {
    file: "modBrowser/style.css",
    find: "url(\"/fonts/retroFont.ttf\")",
    replace: "url(\"../fonts/retroFont.ttf\")",
    description: "Relative path, so the game works from a subfolder (#14)",
  },
];
