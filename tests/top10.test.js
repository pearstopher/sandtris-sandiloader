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

// ---- Shared top 10 (#15), with a fake server ----
const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test("qualifies: any score while the list is short, otherwise it must beat the 10th", () => {
  const full = Array.from({ length: 10 }, (_, i) => ({ score: 100 - i }));
  assert.strictEqual(top10.qualifies([], 5), true);
  assert.strictEqual(top10.qualifies(full, 92), true);
  assert.strictEqual(top10.qualifies(full, 91), false);
  assert.strictEqual(top10.qualifies(full, 0), false);
});

test("cleanName trims, drops control characters and cuts to 16", () => {
  assert.strictEqual(top10.cleanName("  Ann\n\tLee "), "Ann Lee");
  assert.strictEqual(top10.cleanName("x".repeat(40)).length, 16);
  assert.strictEqual(top10.cleanName(" \n "), "");
  assert.strictEqual(top10.cleanName(null), "");
});

test("fetchShared returns the server's list", async () => {
  const fake = async () => reply(200, { scores: [{ name: "A", score: 9, lines: 1 }, null, { name: "B" }] });
  assert.deepStrictEqual(await top10.fetchShared(fake, "u"), { scores: [{ name: "A", score: 9, lines: 1 }], weekly: [], weeklyCurrent: true });
});

test("fetchShared rejects when the server is unreachable or answers badly", async () => {
  await assert.rejects(top10.fetchShared(async () => { throw new Error("offline"); }, "u"));
  await assert.rejects(top10.fetchShared(async () => reply(500, {}), "u"));
  await assert.rejects(top10.fetchShared(async () => reply(200, { nope: 1 }), "u"));
});

test("submitShared posts the cleaned name, score and lines", async () => {
  let seen;
  const fake = async (url, opts) => { seen = { url, opts }; return reply(200, { scores: [{ name: "Ann", score: 50, lines: 3 }] }); };
  const list = await top10.submitShared(fake, "api", { name: "  Ann ", score: 50, lines: 3 });
  assert.strictEqual(seen.opts.method, "POST");
  assert.deepStrictEqual(JSON.parse(seen.opts.body), { name: "Ann", score: 50, lines: 3 });
  assert.strictEqual(list.scores[0].name, "Ann");
});

test("submitShared refuses an empty name and reports server errors", async () => {
  let called = false;
  await assert.rejects(top10.submitShared(async () => { called = true; }, "api", { name: " ", score: 1, lines: 0 }));
  assert.strictEqual(called, false);
  await assert.rejects(top10.submitShared(async () => reply(429, {}), "api", { name: "A", score: 1, lines: 0 }));
});

test("the personal list is unaffected when the server fails", async () => {
  const s = memory();
  top10.record(s, 40, 2, "t");
  await assert.rejects(top10.fetchShared(async () => { throw new Error("offline"); }, "u"));
  assert.deepStrictEqual(top10.load(s).map((e) => e.score), [40]);
});

test("modsOn is true only when some saved mod is enabled", () => {
  const withMods = (v) => ({ getItem: () => v });
  assert.strictEqual(top10.modsOn(withMods(JSON.stringify([{ enabled: false }, null]))), false);
  assert.strictEqual(top10.modsOn(withMods(JSON.stringify([{ enabled: false }, { enabled: true }]))), true);
  assert.strictEqual(top10.modsOn(withMods(null)), false);
  assert.strictEqual(top10.modsOn(withMods("not json")), false);
});

// ---- Weekly board (#65) ----
test("fetchShared reads the weekly board and whether it is this week's", async () => {
  const body = { scores: [{ name: "A", score: 9, lines: 1 }], weekly: [{ name: "B", score: 3, lines: 1 }], weeklyCurrent: false };
  const data = await top10.fetchShared(async () => reply(200, body), "u");
  assert.deepStrictEqual(data.weekly, body.weekly);
  assert.strictEqual(data.weeklyCurrent, false);
});

test("qualifiesAny: a low score still makes this week's board, and any score makes a new week's", () => {
  const full = (top) => Array.from({ length: 10 }, (_, i) => ({ score: top - i }));
  const data = { scores: full(1000), weekly: full(100), weeklyCurrent: true };
  assert.strictEqual(top10.qualifiesAny(data, 91), false); // beats neither tenth place
  assert.strictEqual(top10.qualifiesAny(data, 92), true); // beats the weekly tenth only
  assert.strictEqual(top10.qualifiesAny({ ...data, weekly: full(1) }, 992), true); // all-time only
  assert.strictEqual(top10.qualifiesAny({ ...data, weekly: [], weeklyCurrent: true }, 5), true);
  // Last week's full board does not block a low score in a new week.
  assert.strictEqual(top10.qualifiesAny({ ...data, weekly: full(100000), weeklyCurrent: false }, 5), true);
  assert.strictEqual(top10.qualifiesAny({ ...data, weeklyCurrent: false }, 0), false);
  assert.strictEqual(top10.qualifiesAny(null, 50), false);
});
