"use strict";
// Builds a runnable local copy: fetches Sandiloader at a pinned commit into
// build/upstream, copies it to build/site and applies patches/index.js.
// Re-running gives the same result. Nothing from upstream is committed (build/ is ignored).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { applyPatches } = require("./lib/patch");
const { buildInfoScript } = require("./lib/buildinfo");
const { buildCatalog } = require("./lib/catalog");
const defaultMods = require("../default-mods.json");
const patches = require("../patches");

const REPO = "https://github.com/minidogg/sandtris-sandiloader.git";
const COMMIT = "712ec355833251b6042dd8bf6f72e201bb6751b2";
const root = path.join(__dirname, "..");
const cache = path.join(root, "build", "upstream");
const site = path.join(root, "build", "site");

function git(args, cwd) {
  execFileSync("git", args, { cwd, stdio: "inherit" });
}

function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return out;
}

function main() {
  fs.mkdirSync(path.join(root, "build"), { recursive: true });
  if (!fs.existsSync(path.join(cache, ".git"))) {
    git(["clone", "-q", REPO, cache]);
  }
  try {
    git(["checkout", "-q", "-f", COMMIT], cache);
  } catch {
    git(["fetch", "-q", "origin"], cache);
    git(["checkout", "-q", "-f", COMMIT], cache);
  }

  // Only read the files that patches touch; copy everything else as-is.
  fs.rmSync(site, { recursive: true, force: true });
  fs.cpSync(cache, site, { recursive: true, filter: (src) => path.basename(src) !== ".git" });

  const touched = [...new Set(patches.map((p) => p.file))];
  const files = {};
  for (const f of touched) {
    const p = path.join(site, f);
    if (fs.existsSync(p)) files[f] = fs.readFileSync(p, "utf8");
  }
  const patched = applyPatches(files, patches);
  for (const f of touched) fs.writeFileSync(path.join(site, f), patched[f]);

  // Our own files (site-files/) are copied in as-is.
  const own = path.join(root, "site-files");
  if (fs.existsSync(own)) fs.cpSync(own, site, { recursive: true });

  // The mod list is generated, so a mod's manifest is the only place to edit its details.
  const catalog = buildCatalog(defaultMods, (file) => fs.readFileSync(path.join(site, file), "utf8"));
  fs.writeFileSync(path.join(site, "mod-catalog.json"), JSON.stringify(catalog, null, 2) + "\n");

  const version = require("../package.json").version || "0.0.0";
  const builtAt = new Date().toISOString();
  fs.writeFileSync(path.join(site, "build-info.js"), buildInfoScript({ version, commit: COMMIT, builtAt }));

  console.log(`Built build/site from ${COMMIT.slice(0, 7)} (${listFiles(site).length} files, ${patches.length} patches).`);
  console.log("Serve it with: npm run serve   (then open http://localhost:8000/)");
}

try {
  main();
} catch (err) {
  console.error(`Setup failed: ${err.message}`);
  process.exit(1);
}
