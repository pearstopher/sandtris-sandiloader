"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const catalog = require("../site-files/mod-catalog.json");

test("the mod list includes our mods, matching their manifests (#33)", () => {
  const dir = path.join(__dirname, "..", "site-files", "mods");
  for (const file of fs.readdirSync(dir)) {
    const code = fs.readFileSync(path.join(dir, file), "utf8");
    const manifest = new Function("module", `${code}\nreturn GetManifest()`)(undefined);
    const item = catalog.find((m) => m.file === `mods/${file}`);
    assert.ok(item, file);
    assert.strictEqual(item.uuid, manifest.uuid);
    assert.strictEqual(item.name, manifest.name);
    // A version mismatch is what makes the list offer an update (#40).
    assert.deepStrictEqual(item.version, manifest.modVersion);
  }
});

test("updating the list leaves it open to further adds (#33)", () => {
  const patches = require("../patches").filter((p) => p.file === "loader/modloader.js");
  const sync = patches.find((p) => /interalApi\.mods = mods/.test(p.replace));
  const copy = patches.find((p) => p.find === "Object.freeze(mods)");
  const src = `let mods=[1]; const interalApi={mods}, ModApi={};
    function updateData(){\n ${sync.find}\n ModApi.mods = ${copy.find} }`;
  const { applyPatches } = require("../scripts/lib/patch");
  const patched = applyPatches({ "loader/modloader.js": src }, [sync, copy])["loader/modloader.js"];
  const api = new Function(patched + "; return {interalApi, updateData}")();
  api.updateData();
  api.interalApi.mods.push(2);
  api.updateData();
  assert.strictEqual(api.interalApi.mods.length, 2);
});

test("the list has every default mod, then link-added ones which alone can be deleted (#50)", () => {
  const { buildRows } = require("../site-files/mod-list.js");
  const items = [{ uuid: "a", name: "A", version: [1, 1, 0] }, { uuid: "b", name: "B" }];
  const rows = buildRows(items, [null, { uuid: "a", enabled: true, version: [1, 0, 0] }, { uuid: "z", name: "Z", enabled: false }]);
  assert.deepStrictEqual(rows.map((r) => [r.name, r.on, r.custom, r.outdated]), [
    ["A", true, false, true],
    ["B", false, false, false],
    ["Z", false, true, false],
  ]);
});

test("each row carries its author and link; only web links are kept (#60)", () => {
  const { buildRows } = require("../site-files/mod-list.js");
  const items = [{ uuid: "a", name: "A", author: "Ann", url: "https://example.com/a" }];
  const rows = buildRows(items, [
    { uuid: "z", name: "Z", author: "Zed", websiteURL: "javascript:alert(1)" },
    { uuid: "y", name: "Y", author: "Yan", websiteURL: "https://example.com/y" },
  ]);
  assert.deepStrictEqual(rows.map((r) => [r.author, r.url]), [
    ["Ann", "https://example.com/a"],
    ["Zed", ""],
    ["Yan", "https://example.com/y"],
  ]);
  for (const m of catalog) {
    assert.ok(m.author && /^https:\/\//.test(m.url), m.name);
  }
});
