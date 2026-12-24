"use strict";
const test = require("node:test");
const assert = require("node:assert");
const m = require("../site-files/mods/speed-scatter.js");

test("quick up press spins on release", () => {
  const s = m.createKeyState();
  m.keyDown(s, "ArrowUp", 1000);
  assert.strictEqual(m.speedMode(s, 1100), "normal");
  assert.strictEqual(m.keyUp(s, "ArrowUp", 1100), "spin");
});

test("long up press slows and does not spin", () => {
  const s = m.createKeyState();
  m.keyDown(s, "ArrowUp", 1000);
  m.keyDown(s, "ArrowUp", 1100); // key repeat does not restart the timer
  assert.strictEqual(m.speedMode(s, 1100), "normal");
  assert.strictEqual(m.speedMode(s, 1200), "slow");
  assert.strictEqual(m.keyUp(s, "ArrowUp", 1500), null);
  assert.strictEqual(m.speedMode(s, 1500), "normal");
});

test("down speeds up and wins over up", () => {
  const s = m.createKeyState();
  m.keyDown(s, "ArrowDown", 0);
  assert.strictEqual(m.speedMode(s, 0), "fast");
  m.keyDown(s, "ArrowUp", 0);
  assert.strictEqual(m.speedMode(s, 500), "fast");
  m.keyUp(s, "ArrowDown", 600);
  assert.strictEqual(m.speedMode(s, 600), "slow");
  m.releaseAll(s);
  assert.strictEqual(m.speedMode(s, 700), "normal");
});

test("speed and scatter rise together", () => {
  assert.ok(m.fallFactor("slow") < m.fallFactor("normal"));
  assert.ok(m.fallFactor("normal") < m.fallFactor("fast"));
  assert.ok(m.scatterChance("slow") < m.scatterChance("normal"));
  assert.ok(m.scatterChance("normal") < m.scatterChance("fast"));
});

test("scatterGrain slides loose grains only", () => {
  const mk = () => [[null, [1], null], [null, null, null]];
  let g = mk();
  assert.strictEqual(m.scatterGrain(g, 1, 0, 3, 0.5, () => 0.1), true);
  assert.ok(g[0][0] && !g[0][1]); // rand 0.1 < 0.5 picks left
  g = mk();
  assert.strictEqual(m.scatterGrain(g, 1, 0, 3, 0.5, () => 0.9), false); // chance not hit
  g = mk();
  g[0][1] = [1, 1, 1, 1, 0, true];
  assert.strictEqual(m.scatterGrain(g, 1, 0, 3, 1, () => 0), false); // static
  g = [[[1], [2], [3]]];
  assert.strictEqual(m.scatterGrain(g, 1, 0, 3, 1, () => 0), false); // boxed in
  g = [[[1], null]];
  assert.strictEqual(m.scatterGrain(g, 0, 0, 2, 1, () => 0), true); // edge: only right
  assert.ok(g[0][1]);
  assert.strictEqual(m.scatterGrain([[null]], 0, 0, 1, 1, () => 0), false); // empty cell
});

test("mod patches apply to the game's sketch", () => {
  const fs = require("fs");
  const src = fs.readFileSync(__dirname + "/../site-files/mods/speed-scatter.js", "utf8");
  class RegexCodePatch { constructor(regex, code) { this.regex = regex; this.code = code; } }
  const patches = new Function("RegexCodePatch", src + "\nreturn RegexCodePatches()")(RegexCodePatch);
  const sketch =
    "function updateLogic(_0xa, _0xb) {\n if (x) {}\n}\nthis.pos.y += this.grav\nkeyIsDown(UP_ARROW) || k == 8";
  let out = sketch;
  for (const p of patches) {
    const before = out;
    out = out.replace(p.regex, p.code);
    assert.notStrictEqual(out, before, String(p.regex));
  }
  assert.match(out, /scatter\(_0xa, _0xb\)/);
  assert.doesNotThrow(() => new Function(out.replace("keyIsDown(UP_ARROW) || k == 8", "1").replace(/function updateLogic/, "function updateLogic")));
});
