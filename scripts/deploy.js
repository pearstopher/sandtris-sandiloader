"use strict";
// Uploads build/site to the web host over SFTP, using a session saved in WinSCP.
// The password stays in WinSCP; the settings in deploy.config.json are not committed.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { splitRemoteDir, winscpScript, isPublished } = require("./lib/deploy");

const root = path.join(__dirname, "..");
const site = path.join(root, "build", "site");

function findWinScp(configured) {
  const env = process.env;
  const found = [
    configured,
    env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, "Programs", "WinSCP", "WinSCP.com"),
    env["ProgramFiles(x86)"] && path.join(env["ProgramFiles(x86)"], "WinSCP", "WinSCP.com"),
    env.ProgramFiles && path.join(env.ProgramFiles, "WinSCP", "WinSCP.com"),
  ].find((p) => p && fs.existsSync(p));
  if (!found) throw new Error('WinSCP.com not found. Install WinSCP or set "winscp" in deploy.config.json.');
  return found;
}

function main() {
  const configPath = path.join(root, "deploy.config.json");
  if (!fs.existsSync(configPath)) throw new Error("deploy.config.json is missing (see deploy.config.example.json).");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const { parent, name } = splitRemoteDir(config.remoteDir);
  if (!fs.existsSync(path.join(site, "build-info.js"))) throw new Error("build/site is missing; run npm run setup.");

  // Stage a copy named like the server folder, holding only what the site needs.
  const staging = path.join(root, "build", "deploy");
  const localDir = path.join(staging, name);
  fs.rmSync(staging, { recursive: true, force: true });
  fs.cpSync(site, localDir, {
    recursive: true,
    filter: (src) => src === site || isPublished(path.relative(site, src).split(path.sep).join("/")),
  });

  const script = path.join(staging, "winscp.txt");
  fs.writeFileSync(script, winscpScript({ session: config.session, localDir, parent }));
  execFileSync(findWinScp(config.winscp), [`/script=${script}`], { stdio: "inherit" });
  console.log(`Uploaded to ${config.remoteDir}.`);
}

try {
  main();
} catch (err) {
  console.error(`Deploy failed: ${err.message}`);
  process.exit(1);
}
