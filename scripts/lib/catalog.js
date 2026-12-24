"use strict";
// Builds the mod list the game reads from each default mod's own manifest.
// No file or network access here, so it can be unit tested on its own.

function readManifest(code) {
  // `module` is left undefined, so a mod's test-only exports are skipped.
  return new Function("module", `${code}\nreturn GetManifest()`)(undefined);
}

/**
 * `list` is [{ file, ...overrides }] and `readCode(file)` returns a mod's source.
 * Anything set in the list wins over the manifest (used for Sandiloader's own mods).
 */
function buildCatalog(list, readCode) {
  return list.map(({ file, ...overrides }) => {
    const m = readManifest(readCode(file));
    return {
      file, uuid: m.uuid, name: m.name, description: m.description, version: m.modVersion,
      author: m.author, url: m.websiteURL, ...overrides,
    };
  });
}

module.exports = { readManifest, buildCatalog };
