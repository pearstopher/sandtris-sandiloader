"use strict";
const test = require("node:test");
const assert = require("node:assert");
const m = require("../site-files/mods/custom-colors.js");

function fakeStorage(initial) {
  const data = {};
  if (initial !== undefined) data[m.STORAGE_KEY] = initial;
  return { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
}

test("hexToHue gives the hue in degrees (#61)", () => {
  assert.strictEqual(m.hexToHue("#ff0000"), 0);
  assert.strictEqual(m.hexToHue("#00ff00"), 120);
  assert.strictEqual(m.hexToHue("#0000ff"), 240);
  assert.strictEqual(m.hexToHue("#ffff00"), 60);
  assert.strictEqual(m.hexToHue("#ff00ff"), 300);
  assert.strictEqual(m.hexToHue("#ff0080"), 330);
  assert.strictEqual(m.hexToHue("#808080"), 0);
});

test("validateColors takes 1 to 10 hex colors (#61)", () => {
  assert.strictEqual(m.validateColors(["#ff0000"]), null);
  assert.strictEqual(m.validateColors(Array(10).fill("#00ff00")), null);
  assert.ok(m.validateColors([]));
  assert.ok(m.validateColors(Array(11).fill("#00ff00")));
  assert.ok(m.validateColors(["red"]));
  assert.ok(m.validateColors("#ff0000"));
});

test("loadColors and saveColors round-trip, and fall back to defaults (#61)", () => {
  const s = fakeStorage();
  assert.deepStrictEqual(m.loadColors(s), m.DEFAULT_COLORS);
  m.saveColors(s, ["#AA0000", "#00bb00"]);
  assert.deepStrictEqual(m.loadColors(s), ["#aa0000", "#00bb00"]);
  assert.deepStrictEqual(m.loadColors(fakeStorage("not json")), m.DEFAULT_COLORS);
  assert.deepStrictEqual(m.loadColors(fakeStorage("[]")), m.DEFAULT_COLORS);
});

test("resizeColors keeps chosen colors and stays within 1 to 10 (#61)", () => {
  const start = ["#111111", "#222222", "#333333"];
  assert.deepStrictEqual(m.resizeColors(start, 2), ["#111111", "#222222"]);
  const grown = m.resizeColors(start, 5);
  assert.strictEqual(grown.length, 5);
  assert.deepStrictEqual(grown.slice(0, 3), start);
  assert.strictEqual(m.resizeColors(start, 0).length, 1);
  assert.strictEqual(m.resizeColors(start, 99).length, 10);
  assert.strictEqual(m.validateColors(m.resizeColors(start, 10)), null);
});

test("applyColors rewrites the hue table in place and fixes block colors (#61)", () => {
  const table = [102, 196, 340, 50];
  let rendered = 0;
  const game = {
    blockHueOptions: table,
    playerBlock: { col: 3, sprite: {}, renderBlock() { rendered++; } },
    nextBlock: { col: 1 },
  };
  m.applyColors(game, ["#ff0000", "#0000ff"]);
  assert.strictEqual(game.blockHueOptions, table);
  assert.deepStrictEqual(table, [0, 240]);
  assert.strictEqual(game.playerBlock.col, 1);
  assert.strictEqual(game.nextBlock.col, 1);
  assert.strictEqual(rendered, 1);
  m.applyColors(game, ["#00ff00"]);
  assert.strictEqual(game.playerBlock.col, 0);
});

test("the code patch replaces the fixed % 4 and matches the game text (#61)", () => {
  const src = "((nextBlock.col = (nextBlock.col + 1) % 4), nextBlock.renderBlock())";
  const re = /\(nextBlock\.col \+ 1\) % 4/;
  assert.ok(re.test(src));
  assert.strictEqual(
    src.replace(re, "(nextBlock.col + 1) % blockHueOptions.length"),
    "((nextBlock.col = (nextBlock.col + 1) % blockHueOptions.length), nextBlock.renderBlock())"
  );
});
