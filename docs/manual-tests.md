# Manual tests

## Setup script (#1)
1. Run `npm run setup`. Expect "Built build/site from 712ec35 ...".
2. Run `npm run serve` and open http://localhost:8000/. The Sandiloader page loads.
3. Run `npm run setup` again; the output is the same.
4. `git status` shows no upstream files (build/ is ignored).
