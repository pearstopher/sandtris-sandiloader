"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { buildLine, buildInfoScript } = require("../scripts/lib/buildinfo");

const info = { version: "1.2.3", commit: "712ec355833251b6042dd8bf6f72e201bb6751b2", builtAt: "2026-12-24T12:00:00.000Z" };

test("build line has version, short commit and build time", () => {
  const line = buildLine(info);
  assert.match(line, /v1\.2\.3/);
  assert.match(line, /712ec35\b/);
  assert.ok(!line.includes("712ec355"));
  assert.match(line, /2026-12-24T12:00:00\.000Z/);
});

test("script logs the build line and is valid JS", () => {
  const src = buildInfoScript(info);
  const logged = [];
  new Function("console", src)({ log: (s) => logged.push(s) });
  assert.deepStrictEqual(logged, [buildLine(info)]);
});
