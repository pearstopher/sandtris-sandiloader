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

test("fall speed rises from slow to fast", () => {
  assert.ok(m.fallFactor("slow") < m.fallFactor("normal"));
  assert.ok(m.fallFactor("normal") < m.fallFactor("fast"));
});

const sand = () => [1, 0, 0, 0, 0, false];
const empty = (rows, cols) => Array.from({ length: rows }, () => new Array(cols).fill(null));
const where = (grid) => grid.flatMap((row) => row.map((c, x) => (c ? x : null)).filter((x) => x !== null));

test("only the landed block's grains are picked up", () => {
  const grid = empty(10, 30);
  grid[9][20] = sand(); // older sand elsewhere
  for (let y = 2; y < 10; y++) for (let x = 0; x < 8; x++) grid[y][x] = sand();
  assert.strictEqual(m.landedGrains(grid, 0, 9, [0, 0]).length, 64);
});

test("a fast landing throws sand wide and then stops", () => {
  const grid = empty(1, 100);
  for (let x = 46; x < 54; x++) grid[0][x] = sand();
  let n = 0;
  const rand = () => (n++ % 4 < 2 ? 0.99 : 0.1); // alternate: right/far, left/near...
  let splash = m.startSplash(m.landedGrains(grid, 46, 0, [0, 0]), rand);
  let frames = 0;
  while (splash.length) {
    splash = m.stepSplash(grid, splash, 100);
    assert.ok(++frames <= m.SPLASH.frames);
  }
  const xs = where(grid);
  assert.strictEqual(xs.length, 8); // none lost or doubled
  assert.ok(Math.max(...xs) - Math.min(...xs) >= 8 + 2 * m.SPLASH.min);
});

test("a fast splash mixes directions across the whole block, with no split at the centre", () => {
  const grid = empty(1, 100);
  for (let x = 46; x < 54; x++) grid[0][x] = sand();
  const splash = m.startSplash(m.landedGrains(grid, 46, 0, [0, 0]), Math.random);
  for (let i = 0; i < 200; i++) {
    const s = m.startSplash(m.landedGrains(grid, 46, 0, [0, 0]), Math.random);
    splash.push(...s);
  }
  // Grains from the left half go right, and grains from the right half go left, about half the time.
  const leftHalfRight = splash.filter((g) => g.x < 50 && g.dir > 0).length;
  const leftHalf = splash.filter((g) => g.x < 50).length;
  assert.ok(leftHalfRight / leftHalf > 0.35 && leftHalfRight / leftHalf < 0.65);
});

test("splash leaves static sand alone and stays on the grid", () => {
  const grid = [[sand(), null]];
  grid[0][0][5] = true;
  assert.deepStrictEqual(m.startSplash([{ cell: grid[0][0], x: 0, y: 0 }], () => 0), []);
  grid[0][0][5] = false;
  const splash = m.startSplash([{ cell: grid[0][0], x: 0, y: 0 }], () => 0.1); // thrown left, off the edge
  assert.deepStrictEqual(m.stepSplash(grid, splash, 2), []);
  assert.ok(grid[0][0]);
});

test("a slow grain waits, slides a few times, then stays put", () => {
  const grid = [[null, sand(), null], [null, sand(), null]];
  const cell = grid[0][1];
  m.startClump([{ cell }]);
  cell[4] = 1;
  assert.strictEqual(m.holdGrain(grid, 1, 0, () => 0), true); // waits
  assert.strictEqual(cell[4], 0);
  for (let i = 0; i < m.CLUMP.slides; i++) assert.strictEqual(m.holdGrain(grid, 1, 0, () => 0.99), false);
  assert.strictEqual(cell[5], false);
  m.holdGrain(grid, 1, 0, () => 0.99);
  assert.strictEqual(cell[5], true);
  assert.strictEqual(m.holdGrain(grid, 1, 1, () => 0), false); // ordinary grain, never held
});

test("mod patches apply to the game's sketch", () => {
  const fs = require("fs");
  const src = fs.readFileSync(__dirname + "/../site-files/mods/speed-scatter.js", "utf8");
  class RegexCodePatch { constructor(regex, code) { this.regex = regex; this.code = code; } }
  const patches = new Function("RegexCodePatch", src + "\nreturn RegexCodePatches()")(RegexCodePatch);
  const sketch =
    "function updateLogic(_0xa, _0xb) {\n if (x) {}\n}\nfunction updateGrid() {\n}\nthis.pos.y += this.grav\nkeyIsDown(UP_ARROW) || k == 8";
  let out = sketch;
  for (const p of patches) {
    const before = out;
    out = out.replace(p.regex, p.code);
    assert.notStrictEqual(out, before, String(p.regex));
  }
  assert.match(out, /hold\(_0xa, _0xb\)/);
  assert.doesNotThrow(() => new Function(out.replace("keyIsDown(UP_ARROW) || k == 8", "1").replace(/function updateLogic/, "function updateLogic")));
});
