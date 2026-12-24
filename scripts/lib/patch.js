"use strict";
// Core logic for applying this repo's changes to fetched upstream files.
// No file or network access here, so it can be unit tested on its own.

/**
 * Apply one patch to a file's text.
 * A patch is { file, find, until?, replace, description? }. `find` must occur exactly once.
 * With `until`, everything from `find` through the next `until` is replaced.
 * Throws a clear Error if it does not (upstream changed, or the patch was already applied).
 */
function applyPatch(text, patch) {
  const label = patch.description || patch.file;
  const first = text.indexOf(patch.find);
  if (first === -1) {
    throw new Error(`Patch "${label}" no longer applies to ${patch.file}: text to replace not found.`);
  }
  if (text.indexOf(patch.find, first + 1) !== -1) {
    throw new Error(`Patch "${label}" is ambiguous in ${patch.file}: text to replace occurs more than once.`);
  }
  let end = first + patch.find.length;
  if (patch.until !== undefined) {
    const stop = text.indexOf(patch.until, end);
    if (stop === -1) {
      throw new Error(`Patch "${label}" no longer applies to ${patch.file}: end of the range not found.`);
    }
    end = stop + patch.until.length;
  }
  return text.slice(0, first) + patch.replace + text.slice(end);
}

/**
 * Apply all patches in order. `files` is a map of relative path -> text.
 * Returns a new map; the input is not modified.
 */
function applyPatches(files, patches) {
  const out = { ...files };
  for (const patch of patches) {
    if (!(patch.file in out)) {
      throw new Error(`Patch "${patch.description || patch.file}": file ${patch.file} not found in upstream.`);
    }
    out[patch.file] = applyPatch(out[patch.file], patch);
  }
  return out;
}

module.exports = { applyPatch, applyPatches };
