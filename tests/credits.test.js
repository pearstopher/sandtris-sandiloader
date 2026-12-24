"use strict";
const test = require("node:test");
const assert = require("node:assert");
const patches = require("../patches");

test("the sidebar credits the game, the loader and this version, with no ads (#34)", () => {
  const p = patches.find((x) => /#34/.test(x.description));
  for (const url of ["https://sandtris.com", "https://github.com/minidogg/sandtris-sandiloader", "https://github.com/pearstopher"]) {
    assert.ok(p.replace.includes(`href="${url}"`), url);
  }
  assert.doesNotMatch(p.replace, /adsbygoogle|<script/);
});
