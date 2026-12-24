"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const catalog = require("../site-files/mod-catalog.json");

const dir = path.join(__dirname, "..", "site-files", "extra-mods");

// Extra mods are hosted but never listed: they are only added by link (#68).
for (const file of fs.readdirSync(dir)) {
  test(`${file} has a full manifest and is not in the mod list (#68)`, () => {
    const code = fs.readFileSync(path.join(dir, file), "utf8");
    const manifest = new Function("module", `${code}\nreturn GetManifest()`)(undefined);
    for (const key of ["name", "description", "author", "websiteURL", "imageURL", "uuid", "modVersion"]) {
      assert.ok(manifest[key], key);
    }
    assert.ok(!catalog.some((m) => m.file.includes(file) || m.uuid === manifest.uuid));
  });

  test(`${file} sets the field color`, () => {
    const code = fs.readFileSync(path.join(dir, file), "utf8");
    const win = {};
    new Function("ModApi", `${code}\nRunMod()`)({ window: win });
    assert.strictEqual(win.gridBG.length, 3);
  });
}
