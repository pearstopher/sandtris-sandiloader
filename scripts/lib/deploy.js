"use strict";
// Deploy logic with no file or network access, so it can be unit tested.

/** Split "site/folder" into the parent on the server and the folder to upload. */
function splitRemoteDir(remoteDir) {
  const parts = String(remoteDir || "").replace(/\/+$/, "").split("/");
  // At least two parts, so a deploy can never write straight into a site's root or the home folder.
  if (parts.length < 2 || parts.some((p) => !/^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(p))) {
    throw new Error(`remoteDir must be a relative "site/folder" path, got "${remoteDir}".`);
  }
  return { parent: parts.slice(0, -1).join("/") + "/", name: parts[parts.length - 1] };
}

/** The WinSCP script that uploads localDir into parent. Nothing on the server is deleted. */
function winscpScript({ session, localDir, parent }) {
  for (const value of [session, localDir, parent]) {
    if (!value || /["\r\n]/.test(value)) throw new Error(`Unsafe or empty value in deploy settings: "${value}"`);
  }
  return [
    "option batch abort",
    "option confirm off",
    `open "${session}"`,
    `put -transfer=binary "${localDir}" "${parent}"`,
    "exit",
    "",
  ].join("\n");
}

/**
 * Skips hidden files and developer docs, but keeps our own top-level .htaccess.
 * Never publishes a database, so a deploy cannot overwrite the live leaderboard (#15).
 */
function isPublished(relativePath) {
  if (relativePath === ".htaccess") return true;
  const parts = relativePath.split("/");
  if (/\.(sqlite3?|db)$/i.test(parts[parts.length - 1]) || relativePath.startsWith("api/data")) return false;
  return !parts.some((p) => p.startsWith(".")) && parts[0] !== "docs";
}

module.exports = { splitRemoteDir, winscpScript, isPublished };
