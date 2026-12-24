"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "site-files", "mods");

// The loader rejects a mod if any of these is missing or empty.
for (const file of fs.readdirSync(dir)) {
  test(`${file} has a manifest the loader accepts (#30)`, () => {
    const code = fs.readFileSync(path.join(dir, file), "utf8");
    const manifest = new Function("module", `${code}\nreturn GetManifest()`)(undefined);
    for (const key of ["name", "description", "author", "websiteURL", "imageURL", "uuid", "modVersion"]) {
      assert.ok(manifest[key], key);
    }
  });
}

