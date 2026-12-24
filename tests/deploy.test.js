"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { splitRemoteDir, winscpScript, isPublished } = require("../scripts/lib/deploy");

test("remoteDir is split into parent and folder", () => {
  assert.deepStrictEqual(splitRemoteDir("example.com/sandtris/"), { parent: "example.com/", name: "sandtris" });
});

test("a database is never published", () => {
  assert.strictEqual(isPublished("api/scores.php"), true);
  assert.strictEqual(isPublished("api/data/scores.sqlite"), false);
  assert.strictEqual(isPublished("api/scores.sqlite"), false);
  assert.strictEqual(isPublished("other/leaders.db"), false);
});

test("remoteDir cannot be a site root, absolute or escape upwards", () => {
  for (const bad of ["", "example.com", "/home/sandtris", "example.com/..", "a/../b", 'a/b"c']) {
    assert.throws(() => splitRemoteDir(bad), /remoteDir/, bad);
  }
});

test("the upload script uploads and never deletes", () => {
  const s = winscpScript({ session: "my site", localDir: "C:\\x y\\sandtris", parent: "example.com/" });
  assert.match(s, /open "my site"/);
  assert.match(s, /put -transfer=binary "C:\\x y\\sandtris" "example.com\/"/);
  assert.doesNotMatch(s, /\b(rm|synchronize)\b|-delete/);
  assert.throws(() => winscpScript({ session: 'a"\nrm *', localDir: "d", parent: "p/" }));
});

test("hidden files and developer docs are not published", () => {
  assert.strictEqual(isPublished(".github/workflows/static.yml"), false);
  assert.strictEqual(isPublished(".gitignore"), false);
  assert.strictEqual(isPublished(".htaccess"), true);
  assert.strictEqual(isPublished("docs/todo.md"), false);
  assert.strictEqual(isPublished("loader/modloader.js"), true);
});
