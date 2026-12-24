# Development

## One-time setup
- Node.js (`winget install OpenJS.NodeJS.LTS`), Git and Python (for the local server).

## Build and run
1. `npm run setup` fetches Sandiloader (pinned commit 712ec35) into `build/upstream`, copies it to `build/site` and applies `patches/index.js`. Safe to re-run; it gives the same result.
2. `npm run serve`, then open http://localhost:8000/ (not `main.html`).

## Edit-and-test loop
- Add or change a change in `patches/index.js` (`{ file, find, replace, description }`; `find` must match exactly once and should quote as little upstream code as possible).
- `npm test`, `npm run setup`, refresh the browser.

## Troubleshooting
| Problem | Fix |
|---|---|
| `Setup failed: Patch "..." no longer applies` | Upstream text differs from `find`; update the patch. |
| `Setup failed` from git | Check your network, or delete `build/upstream` and re-run. |
