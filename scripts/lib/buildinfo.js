"use strict";
// Builds the startup log line and the script that prints it. Pure, so it can be unit tested.

/** The one-line text logged when the game page loads. */
function buildLine({ version, commit, builtAt }) {
  return `[sandtris-sandiloader] build v${version} (upstream ${commit.slice(0, 7)}) built ${builtAt}`;
}

/** Source of build-info.js: a script that logs the build line to the browser console. */
function buildInfoScript(info) {
  return `console.log(${JSON.stringify(buildLine(info))});\n`;
}

module.exports = { buildLine, buildInfoScript };
