# Manual tests

## Setup script (#1)
1. Run `npm run setup`. Expect "Built build/site from 712ec35 ...".
2. Run `npm run serve` and open http://localhost:8000/. The Sandiloader page loads.
3. Run `npm run setup` again; the output is the same.
4. `git status` shows no upstream files (build/ is ignored).

## Build log line (#6)
1. Run `npm run setup`, then `npm run serve`, and open http://localhost:8000/ with the browser console open.
2. Expect a line like `[sandtris-sandiloader] build v0.1.0 (upstream 712ec35) built <time>` (it comes from the game frame, so select the game frame in the console's context dropdown if it's not shown).
3. Run `npm run setup` again and refresh: the built time changes.
