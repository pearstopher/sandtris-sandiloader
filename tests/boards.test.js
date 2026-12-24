"use strict";
// Tests the PHP board logic (#65) by running it with the php command; skipped where PHP is not installed.
const test = require("node:test");
const assert = require("node:assert");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const probe = spawnSync("php", ["-r", "exit(extension_loaded('pdo_sqlite') ? 0 : 1);"]);
const skip = probe.status !== 0 ? "php with pdo_sqlite not available" : false;

test("PHP boards: week start, weekly board and the week change", { skip }, () => {
  const res = spawnSync("php", [path.join(__dirname, "boards.check.php")], { encoding: "utf8" });
  assert.strictEqual(res.status, 0, res.stdout + res.stderr);
});
