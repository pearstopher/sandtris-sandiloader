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

const { BUTTONS, createPad } = require("../site-files/mobile-pad.js");

function recorder() {
  const events = [];
  return { events, send: (type, b) => events.push(type + ":" + b.key) };
}

test("pad buttons map to the arrow keys and Shift (#85)", () => {
  const keys = Object.fromEntries(BUTTONS.map((b) => [b.id, b.keyCode]));
  assert.deepStrictEqual(keys, { fast: 16, rotate: 38, down: 40, left: 37, right: 39 });
  assert.strictEqual(BUTTONS.length, 5);
});

test("a pad button is held while touched and released on lift (#85)", () => {
  const r = recorder();
  const pad = createPad(r.send);
  pad.press(1, "left");
  assert.ok(pad.isHeld("left"));
  pad.release(1);
  assert.ok(!pad.isHeld("left"));
  assert.deepStrictEqual(r.events, ["keydown:ArrowLeft", "keyup:ArrowLeft"]);
});

test("several buttons can be held at once (#85)", () => {
  const r = recorder();
  const pad = createPad(r.send);
  pad.press(1, "fast");
  pad.press(2, "left");
  pad.release(1);
  assert.ok(pad.isHeld("left") && !pad.isHeld("fast"));
  assert.deepStrictEqual(r.events, ["keydown:Shift", "keydown:ArrowLeft", "keyup:Shift"]);
});

test("a button stays down until its last touch lets go (#85)", () => {
  const r = recorder();
  const pad = createPad(r.send);
  pad.press(1, "down");
  pad.press(2, "down");
  pad.release(1);
  assert.deepStrictEqual(r.events, ["keydown:ArrowDown"]);
  pad.release(2);
  assert.deepStrictEqual(r.events, ["keydown:ArrowDown", "keyup:ArrowDown"]);
});

test("releaseAll lets go of everything and ignores unknown touches (#85)", () => {
  const r = recorder();
  const pad = createPad(r.send);
  pad.press(1, "rotate");
  pad.press(2, "right");
  pad.release(99);
  pad.releaseAll();
  assert.ok(!pad.isHeld("rotate") && !pad.isHeld("right"));
  assert.strictEqual(r.events.filter((e) => e.startsWith("keyup")).length, 2);
});

test("the pad script is added to the game page (#85)", () => {
  assert.ok(patches.some((p) => /#85/.test(p.description) && /mobile-pad\.js/.test(p.replace)));
});

const { createPanels, PANELS } = require("../site-files/mobile-panels.js");
const { pageHeight, BAR_HEIGHT } = require("../site-files/mobile.js");

test("page height is the scaled box and pad plus the unscaled button row (#86)", () => {
  assert.strictEqual(pageHeight(650, 1), 650 + 192 + BAR_HEIGHT);
  assert.strictEqual(pageHeight(650, 0.5), (650 + 192) * 0.5 + BAR_HEIGHT);
});

test("opening a panel pauses the game and shows it; Close hides it (#86)", () => {
  const shown = [];
  let pauses = 0;
  const panels = createPanels((n) => shown.push(n), () => pauses++);
  panels.open("board");
  assert.strictEqual(panels.current(), "board");
  assert.strictEqual(pauses, 1);
  panels.close();
  assert.strictEqual(panels.current(), null);
  panels.close();
  assert.deepStrictEqual(shown, ["board", null]);
});

test("only known panels open, and one at a time (#86)", () => {
  const shown = [];
  const panels = createPanels((n) => shown.push(n), () => {});
  panels.open("nonsense");
  assert.strictEqual(panels.current(), null);
  panels.open("credits");
  panels.open("credits");
  panels.open("board");
  assert.deepStrictEqual(shown, ["credits", "board"]);
  assert.deepStrictEqual(Object.keys(PANELS).sort(), ["board", "credits"]);
});

test("mobile panels, About hint and phone mod panels are wired up (#86)", () => {
  const mine = patches.filter((p) => /#86/.test(p.description));
  assert.ok(mine.some((p) => /mobile-panels\.js/.test(p.replace)));
  assert.ok(mine.some((p) => /phonehint/.test(p.replace) && /kbtable/.test(p.replace)));
  const css = fs.readFileSync(path.join(__dirname, "..", "site-files", "mobile.css"), "utf8");
  assert.match(css, /#mobilebar/);
  assert.match(css, /\.modpanel/);
  for (const f of ["custom-shapes", "custom-colors"]) {
    const src = fs.readFileSync(path.join(__dirname, "..", "site-files", "mods", f + ".js"), "utf8");
    assert.match(src, /className = "modpanel"/);
  }
});
