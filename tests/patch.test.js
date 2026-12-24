"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { applyPatch, applyPatches } = require("../scripts/lib/patch");

test("replaces a single match", () => {
  const out = applyPatch("a b c", { file: "x.js", find: "b", replace: "B" });
  assert.strictEqual(out, "a B c");
});

test("throws a clear message when text is missing", () => {
  assert.throws(
    () => applyPatch("a b c", { file: "x.js", find: "z", replace: "Z", description: "my fix" }),
    /my fix.*no longer applies to x\.js/
  );
});

test("throws when text occurs more than once", () => {
  assert.throws(() => applyPatch("b b", { file: "x.js", find: "b", replace: "B" }), /more than once/);
});

test("replacement text containing $ is inserted literally", () => {
  assert.strictEqual(applyPatch("a b", { file: "x", find: "b", replace: "$& $1" }), "a $& $1");
});

test("applyPatches applies in order and does not modify input", () => {
  const files = { "x.js": "one two" };
  const out = applyPatches(files, [
    { file: "x.js", find: "one", replace: "1" },
    { file: "x.js", find: "1 two", replace: "done" },
  ]);
  assert.strictEqual(out["x.js"], "done");
  assert.strictEqual(files["x.js"], "one two");
});

test("applyPatches is repeatable from the same input", () => {
  const files = { "x.js": "one" };
  const p = [{ file: "x.js", find: "one", replace: "two" }];
  assert.deepStrictEqual(applyPatches(files, p), applyPatches(files, p));
});

test("applyPatches reports a missing file", () => {
  assert.throws(() => applyPatches({}, [{ file: "gone.js", find: "a", replace: "b" }]), /gone\.js not found/);
});
