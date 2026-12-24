"use strict";
const test = require("node:test");
const assert = require("node:assert");
const m = require("../site-files/mods/custom-shapes.js");

// Standard "J"-like sample: three in a row plus one above the left end.
const L = [[0, 1], [0, 2], [1, 2], [2, 2]];

test("validateShape takes 1 to 16 distinct cells inside the grid (#40)", () => {
  assert.strictEqual(m.validateShape(L), null);
  assert.strictEqual(m.validateShape([[0, 0]]), null);
  const all = Array.from({ length: 16 }, (_, i) => [i % 4, Math.floor(i / 4)]);
  assert.strictEqual(m.validateShape(all), null);
  assert.strictEqual(m.toGameShape(all).rotations[1].length, 32);
  assert.ok(m.validateShape([]));
  assert.ok(m.validateShape([[0, 0], [0, 0], [1, 0], [2, 0]]));
  assert.ok(m.validateShape([[0, 0], [1, 0], [2, 0], [4, 0]]));
  assert.ok(m.validateShape("nope"));
});

test("toGameShape gives 4 rotations of 8 numbers starting at 0,0", () => {
  const g = m.toGameShape(L);
  assert.strictEqual(g.rotations.length, 4);
  for (let r = 0; r < 4; r++) {
    assert.strictEqual(g.rotations[r].length, 8);
    const xs = g.rotations[r].filter((_, i) => i % 2 === 0);
    const ys = g.rotations[r].filter((_, i) => i % 2 === 1);
    assert.strictEqual(Math.min(...xs), 0);
    assert.strictEqual(Math.min(...ys), 0);
    assert.strictEqual(g.widths[r], Math.max(...xs));
    assert.strictEqual(g.heights[r], Math.max(...ys));
  }
  // Drawn: the long bar is above the single cell, so y is up: bar at y=0, single cell at y=1.
  assert.deepStrictEqual(g.rotations[0], [0, 1, 0, 0, 1, 0, 2, 0]);
  assert.strictEqual(g.widths[0], 2);
  assert.strictEqual(g.heights[0], 1);
  assert.strictEqual(g.widths[1], 1);
  assert.strictEqual(g.heights[1], 2);
});

test("a straight bar rotates like the standard I shape", () => {
  const g = m.toGameShape([[0, 0], [1, 0], [2, 0], [3, 0]]);
  assert.deepStrictEqual(g.widths, [3, 0, 3, 0]);
  assert.deepStrictEqual(g.heights, [0, 3, 0, 3]);
});

test("addShape rejects invalid and duplicate shapes", () => {
  let r = m.addShape([], L);
  assert.strictEqual(r.error, null);
  assert.strictEqual(r.shapes.length, 1);
  r = m.addShape(r.shapes, [...L].reverse());
  assert.strictEqual(r.error, "Already saved.");
  assert.strictEqual(r.shapes.length, 1);
  assert.ok(m.addShape(r.shapes, []).error);
});

test("save, load and remove through storage", () => {
  const data = {};
  const storage = { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
  assert.deepStrictEqual(m.loadShapes(storage), []);
  m.saveShapes(storage, [L, [[0, 0], [1, 0], [2, 0], [3, 0]]]);
  let shapes = m.loadShapes(storage);
  assert.strictEqual(shapes.length, 2);
  shapes = m.removeShape(shapes, 0);
  assert.strictEqual(shapes.length, 1);
  data[m.STORAGE_KEY] = "not json";
  assert.deepStrictEqual(m.loadShapes(storage), []);
  data[m.STORAGE_KEY] = JSON.stringify([L, [[9, 9]]]);
  assert.strictEqual(m.loadShapes(storage).length, 1); // invalid entry dropped
});

test("applyShapes keeps the standard shapes and replaces the custom ones", () => {
  const game = { blockType: [[1]], blockWidth: [[1]], blockHeight: [[1]] };
  m.applyShapes(game, 1, [L]);
  assert.strictEqual(game.blockType.length, 2);
  assert.strictEqual(game.blockWidth[1].length, 4);
  m.applyShapes(game, 1, []);
  assert.strictEqual(game.blockType.length, 1);
  assert.strictEqual(game.blockHeight.length, 1);
});

test("typeAfterRemoval fixes the type of a block in play", () => {
  assert.strictEqual(m.typeAfterRemoval(3, 7, 0), 3); // standard shape unchanged
  assert.strictEqual(m.typeAfterRemoval(7, 7, 0), 0); // the removed shape
  assert.strictEqual(m.typeAfterRemoval(8, 7, 0), 7); // later custom shape shifts down
  assert.strictEqual(m.typeAfterRemoval(7, 7, 1), 7); // earlier custom shape unchanged
});
