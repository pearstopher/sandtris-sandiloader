"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { buildCatalog } = require("../scripts/lib/catalog");
const defaults = require("../default-mods.json");

test("the mod list takes each mod's details from its manifest (#33)", () => {
  const dir = path.join(__dirname, "..", "site-files", "mods");
  const ours = buildCatalog(
    defaults.filter((d) => d.file.startsWith("mods/")),
    (file) => fs.readFileSync(path.join(__dirname, "..", "site-files", file), "utf8"),
  );
  assert.strictEqual(ours.length, fs.readdirSync(dir).length); // every one of our mods is listed
  for (const m of ours) {
    assert.ok(m.uuid && m.name && m.description && m.author && m.version, m.file);
    assert.match(m.url, /^https:\/\//);
  }
});

test("settings in the default list win over the manifest", () => {
  const code = `function GetManifest() { return { uuid: "u", name: "N", description: "d", author: "a", websiteURL: "w", modVersion: [1, 0, 0] } }`;
  const [m] = buildCatalog([{ file: "x.js", url: "https://example.com" }], () => code);
  assert.deepStrictEqual([m.name, m.author, m.url], ["N", "a", "https://example.com"]);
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
});
