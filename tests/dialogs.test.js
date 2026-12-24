"use strict";
const test = require("node:test");
const assert = require("node:assert");
const patches = require("../patches");
const { applyPatch } = require("../scripts/lib/patch");

test("a range patch replaces from find through until (#32)", () => {
  const patch = { file: "f", find: "a(", until: ");", replace: "b();" };
  assert.strictEqual(applyPatch("x; a(\r\n 1); y;", patch), "x; b(); y;");
  assert.throws(() => applyPatch("x; a(1", patch), /end of the range/);
});

test("no dialog patch adds a browser popup (#32)", () => {
  for (const p of patches.filter((x) => /#32/.test(x.description))) {
    assert.doesNotMatch(p.replace, /(^|[^.\w])(alert|prompt|confirm)\(/, p.find);
  }
});
