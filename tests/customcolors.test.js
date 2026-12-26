"use strict";
const test = require("node:test");
const assert = require("node:assert");
const m = require("../site-files/mods/custom-colors.js");

function fakeStorage(initial) {
  const data = {};
  if (initial !== undefined) data[m.STORAGE_KEY] = initial;
  return { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
}

test("hexToHsv gives hue, saturation and brightness (#61, #90)", () => {
  const hue = c => m.hexToHsv(c).h;
  assert.strictEqual(hue("#ff0000"), 0);
  assert.strictEqual(hue("#00ff00"), 120);
  assert.strictEqual(hue("#0000ff"), 240);
  assert.strictEqual(hue("#ffff00"), 60);
  assert.strictEqual(hue("#ff00ff"), 300);
  assert.strictEqual(hue("#ff0080"), 330);
  assert.deepStrictEqual(m.hexToHsv("#ffffff"), { h: 0, s: 0, v: 1 });
  assert.deepStrictEqual(m.hexToHsv("#000000"), { h: 0, s: 0, v: 0 });
  assert.deepStrictEqual(m.hexToHsv("#800000"), { h: 0, s: 1, v: 128 / 255 });
});

test("applyColors keeps white white, and black visible (#90)", () => {
  const game = {};
  m.applyColors(game, ["#ffffff", "#000000", "#ff8080"]);
  assert.deepStrictEqual(game.customSaturations, [0, 0, 127 / 255]);
  assert.deepStrictEqual(game.customBrightnesses, [1, m.MIN_BRIGHTNESS, 1]);
});

test("the code patches change how the game draws a brick (#90)", () => {
  global.RegexCodePatch = function (regex, code) { this.regex = regex; this.code = code; };
  const patches = new Function("module", require("fs").readFileSync(require.resolve("../site-files/mods/custom-colors.js"), "utf8") + "\nreturn RegexCodePatches()")(undefined);
  delete global.RegexCodePatch;
  // The lines of AddSingleBrick these rely on.
  const src = [
    "return HSVtoRGB(",
    "  blockHueOptions[colorId] / 360,",
    "  0.9 - isStatic / 3,",
    "  map(theBrick[pixelY][pixelX], 0, 2, 0.6, 1)",
    ")",
  ].join("\n");
  const patched = patches.reduce((text, p) => text.replace(p.regex, p.code), src);
  const draw = new Function("window", "HSVtoRGB", "map", "blockHueOptions", "customSaturations", "customBrightnesses",
    "colorId", "isStatic", "const theBrick = [[2]], pixelX = 0, pixelY = 0;\n" + patched);
  const run = (win, isStatic) => draw(win, (h, s, v) => [s, v], () => 0.8, [0], win.customSaturations, win.customBrightnesses, 0, isStatic);
  assert.deepStrictEqual(run({}, false), [0.9, 0.8]); // before the tables exist
  assert.deepStrictEqual(run({ customSaturations: [0], customBrightnesses: [0.5] }, false), [0, 0.4]);
  // Static Powder fades a color in proportion, so a pastel does not turn white.
  assert.ok(Math.abs(run({ customSaturations: [0.3], customBrightnesses: [1] }, true)[0] - 0.3 * 0.63) < 0.001);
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
