"use strict";
const test = require("node:test");
const assert = require("node:assert");
const top10 = require("../site-files/top10");

const memory = (initial) => {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
};

test("scores are sorted best first", () => {
  let list = [];
  for (const s of [5, 50, 20]) list = top10.addScore(list, { score: s });
  assert.deepStrictEqual(list.map((e) => e.score), [50, 20, 5]);
});

test("only the best 10 are kept", () => {
  let list = [];
  for (let s = 1; s <= 15; s++) list = top10.addScore(list, { score: s });
  assert.strictEqual(list.length, 10);
  assert.strictEqual(list[0].score, 15);
  assert.strictEqual(list[9].score, 6);
});

test("a tie keeps the older score first", () => {
  const list = top10.addScore([{ score: 10, id: "old" }], { score: 10, id: "new" });
  assert.deepStrictEqual(list.map((e) => e.id), ["old", "new"]);
});

test("record saves and a later load (a refresh) gets it back", () => {
  const s = memory();
  top10.record(s, 100, 4, "t1");
  top10.record(s, 300, 9, "t2");
  assert.deepStrictEqual(top10.load(s).map((e) => e.score), [300, 100]);
});

test("load copes with missing or broken data", () => {
  assert.deepStrictEqual(top10.load(memory()), []);
  assert.deepStrictEqual(top10.load(memory({ [top10.KEY]: "{not json" })), []);
  assert.deepStrictEqual(top10.load(memory({ [top10.KEY]: '{"a":1}' })), []);
});
