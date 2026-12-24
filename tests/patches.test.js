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
