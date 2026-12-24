"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const patches = require("../patches");

test("the heading and tab title read SANDTRIS+ (#67)", () => {
  const mine = patches.filter((x) => /#67/.test(x.description));
  assert.ok(mine.some((p) => p.replace === ">SANDTRIS+</h1>"));
  assert.ok(mine.some((p) => p.replace === "<title>SANDTRIS+</title>"));
  const index = fs.readFileSync(path.join(__dirname, "..", "site-files", "index.html"), "utf8");
  assert.match(index, /<title>SANDTRIS\+<\/title>/);
});
