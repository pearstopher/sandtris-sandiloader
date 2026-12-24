"use strict";
const test = require("node:test");
const assert = require("node:assert");
const mute = require("../site-files/mute");

const memory = (initial) => {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
};

test("sound is on when nothing was saved (#46)", () => {
  assert.strictEqual(mute.load(memory()), false);
});

test("the muted choice is remembered after a reload (#46)", () => {
  const storage = memory();
  mute.save(storage, true);
  assert.strictEqual(mute.load(storage), true);
  mute.save(storage, false);
  assert.strictEqual(mute.load(storage), false);
});

test("broken storage means sound on, and saving does not throw (#46)", () => {
  const broken = { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } };
  assert.strictEqual(mute.load(broken), false);
  assert.doesNotThrow(() => mute.save(broken, true));
});

test("muted sets master volume 0, unmuted 1 (#46)", () => {
  assert.strictEqual(mute.masterVolume(true), 0);
  assert.strictEqual(mute.masterVolume(false), 1);
});
