"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const patches = require("../patches");
const { scaleFor, isMobile } = require("../site-files/mobile.js");

test("the game box scales to the screen width and never grows (#84)", () => {
  assert.strictEqual(scaleFor(390), 390 / 615);
  assert.strictEqual(scaleFor(615), 1);
  assert.strictEqual(scaleFor(1400), 1);
  assert.strictEqual(scaleFor(0), 1);
  assert.strictEqual(scaleFor(NaN), 1);
});

test("mobile layout applies at 610px wide or less (#84)", () => {
  assert.ok(isMobile(390));
  assert.ok(isMobile(610));
  assert.ok(!isMobile(611));
  assert.ok(!isMobile(1400));
});

test("the pages have the phone viewport and dynamic height (#84)", () => {
  const index = fs.readFileSync(path.join(__dirname, "..", "site-files", "index.html"), "utf8");
  assert.match(index, /maximum-scale=1\.0, user-scalable=no/);
  assert.match(index, /height: 100vh; height: 100dvh/);
  const mine = patches.filter((x) => /#84/.test(x.description));
  assert.ok(mine.some((p) => /name="viewport"/.test(p.replace) && /mobile\.css/.test(p.replace)));
  assert.ok(mine.some((p) => /mobile\.js/.test(p.replace)));
});
