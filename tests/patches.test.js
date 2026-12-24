"use strict";
const test = require("node:test");
const assert = require("node:assert");
const patches = require("../patches/index");

test("every patch has file, find, replace and description", () => {
  for (const p of patches) {
    assert.ok(p.file && p.find && typeof p.replace === "string" && p.description, p.description);
  }
});

test("the start fix runs right after sketch.js is evaluated (#8)", () => {
  const p = patches.find((x) => /#8/.test(x.description));
  assert.ok(p);
  assert.strictEqual(p.file, "loader/modloader.js");
  assert.ok(p.replace.startsWith(p.find));
  assert.match(p.replace, /readyState === "complete" && !p5\.instance\) new p5\(\)/);
});

const { applyPatch } = require("../scripts/lib/patch");
const forFile = (file) => patches.find((x) => x.file === file && /#9/.test(x.description));

test("updateData keeps interalApi.mods in sync after filtering (#9)", () => {
  const p = forFile("loader/modloader.js");
  const src = `let mods=[1,undefined]; const interalApi={mods}; function updateData(){\n ${p.find}\n return mods }`;
  const patched = applyPatch(src, p);
  const interalApi = new Function(patched + "; return interalApi.mods = interalApi.mods, {interalApi, updateData}")();
  interalApi.updateData();
  assert.deepStrictEqual(interalApi.interalApi.mods, [1]);
});

test("delete handler reads the current list so the last mod can be removed (#9)", () => {
  const p = forFile("loader/addModEl.js");
  const patched = applyPatch(`const interalApi={mods:[]}; let {mods}=interalApi; function del(mod){ ${p.find}; return modIndex }`, p);
  const fn = new Function(patched + "; return {interalApi, del}")();
  fn.interalApi.mods = [{ uuid: "a" }, { uuid: "b" }];
  assert.strictEqual(fn.del({ uuid: "b" }), 1);
});

test("dev mode is off unless 'dev' is set (#9)", () => {
  const p = forFile("loader/isdev.js");
  const src = `const isDev = ${p.find};`;
  const run = (v) => new Function("localStorage", applyPatch(src, p) + "; return isDev")({ getItem: () => v });
  assert.strictEqual(run(null), false);
  assert.strictEqual(run("1"), true);
});
