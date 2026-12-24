# Development

This repo holds only a setup script and patches. It never contains Sandiloader or Sandtris files; `npm run setup` fetches Sandiloader and builds a local copy with our changes applied. Everything under `build/` is generated and git-ignored. Never commit it.

## One-time setup
1. Install Node.js (`winget install OpenJS.NodeJS.LTS`), Git and Python (Python is only used for the local web server).
2. Clone the repo and open a terminal in its folder. There are no dependencies, so no `npm install` is needed.
3. Check the install works: `npm test` (all tests should pass).

## Build
`npm run setup`
- Clones Sandiloader at a pinned commit (712ec35) into `build/upstream`.
- Copies it to `build/site` and applies the patches from `patches/index.js`.
- Safe to re-run; it gives the same result each time.
- Ends with a line like `Built build/site from 712ec35 (40 files, 0 patches).`

## Run locally
`npm run serve`, then open http://localhost:8000/ (not `main.html`). Stop it with Ctrl+C.

## Deploy
The live copy runs on a shared web host (SFTP with a password; PHP 8.3 with SQLite, checked 2026-12-24).

One-time: install WinSCP (`winget install WinSCP.WinSCP`), save a session with its password, then copy `deploy.config.example.json` to `deploy.config.json` (git-ignored) and fill in the session name and server folder.

Each time: `npm run deploy`. It rebuilds, then uploads to that folder, overwriting files. It never deletes anything on the server, so a removed or renamed file has to be deleted by hand.

The shared top 10 (#15) is `api/scores.php` (PHP 8 with pdo_sqlite). It creates its own database in `api/data/` on first use, with a deny-all `.htaccess` beside it. Deploy skips hidden files and any database, so it never overwrites or publishes the live scores. The weekly board is the week (Monday 00:00 UTC) of the most recent score in the table, so only a new run starts a new week; the logic is in `api/boards.php` and tested by `tests/boards.test.js` (needs php with pdo_sqlite; skipped without it, run in CI). To remove test scores, delete rows from `scores` in `api/data/scores.sqlite` on the server.

## Mods in the default list
`default-mods.json` lists them. Setup builds the list the game shows from each mod's `GetManifest()`, so edit a mod's name, description or author in the mod file only. Raise `modVersion` when the mod's behaviour changes, so copies already added get updated.

## Edit-and-test loop
1. Add or change an entry in `patches/index.js`. Each is `{ file, find, replace, description }`. `find` must match exactly once in the upstream file, and should quote as little upstream code as possible.
2. `npm test` for the logic (patch engine in `scripts/lib/patch.js`, tests in `tests/`).
3. `npm run setup`, then refresh the browser (hard refresh, Ctrl+F5, if it looks unchanged).
4. For anything only the browser can show, follow the steps in `docs/manual-tests.md`.

## Layout
| Path | What it is |
|---|---|
| `scripts/setup.js` | Fetches upstream, copies it, applies patches. |
| `scripts/lib/patch.js` | Patch logic, unit tested without network. |
| `patches/index.js` | The list of changes to Sandiloader. |
| `site-files/` | Our own browser files (e.g. `top10.js`), copied into `build/site` by setup. |
| `tests/` | Unit tests (`node --test`). |
| `docs/` | Research notes and manual tests. |
| `build/` | Generated output (git-ignored). |

## Troubleshooting
| Problem | Fix |
|---|---|
| `Setup failed: Patch "..." no longer applies` | Upstream text differs from `find`; update the patch. |
| `Setup failed` from git | Check your network, or delete `build/upstream` and re-run. |
| `npm run serve` says `python` not found | Install Python, or use another static server on `build/site` (e.g. `npx http-server build/site -p 8000`). |
| Live site still shows old behaviour after a deploy | `site-files/.htaccess` makes browsers check for updates. A copy cached before that needs "Cached images and files" cleared once (not site data, which holds scores and mods). |
| Port 8000 already in use | Stop the other server, or run `python -m http.server 8001 --directory build/site`. |
| A mod fails to add with a "maliformed manifest" alert | Every manifest field, including `websiteURL` and `imageURL`, must be non-empty. |
| Browser shows old behaviour after a change | You didn't re-run `npm run setup`, or the page is cached: hard refresh. |
| Game page is blank or 404 | Open http://localhost:8000/, not a `main.html` URL, and check `build/site` exists. |
