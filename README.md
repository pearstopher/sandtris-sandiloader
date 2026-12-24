# sandtris-sandiloader

Personal fixes and mods for [Sandiloader](https://github.com/minidogg/sandtris-sandiloader), a mod loader for [Sandtris](https://sandtris.com) by [Franco Miranda](https://francomiranda.com/).

Play it at https://pearstopher.com/sandtris/

This repo contains only its own code and notes, not the game or the loader. To build or run it yourself, see [DEVELOPMENT.md](DEVELOPMENT.md).

## How to play

Sandtris is Tetris where landed blocks turn into sand that piles up and slides. Clear lines of one colour to score.

1. Open the page and press Start.
2. Left and right arrows move the block. Up spins it. Down makes it fall faster.
3. P (or the Pause button in the left sidebar) pauses. Restart asks first, then begins a new game.
4. The left sidebar also has Fullscreen and the credits.

It works on phones too. Buttons under the game steer the block and pause or restart it, and the Leaderboard and Credits buttons open them full screen.

## Mods

Mods change the game. Press **Mods** on the start screen to see the list.

- Each mod has one button showing **On** or **Off**. Click it to switch.
- To use a mod from elsewhere, paste its link into the box and press **Add link**. It appears in your list only, with a **Delete** button.
- Changes take effect straight away. Your choices are kept between visits.
- **Disable mods** in the left sidebar switches every mod off. If the page is too broken for that, add `?disable-mods` to the address.

Default mods:

- **Speed and Scatter**: Up and Down arrows change how fast blocks fall. A quick tap of Up still spins the block (when you let go). Holding Up slows the fall and does not spin. Holding Down speeds it up. A block that lands fast splashes its sand wide; one that lands slowly settles in a clump.
- **Custom Colors**: adds a Colors button. Choose 1 to 10 block colors and pick each one with a color picker. Your choice is remembered. If More Colors is also on, Custom Colors wins. Only the hue of a picked color is used (the game keeps its own brightness), so grays come out red.
- **Custom Shapes**: adds a Shapes button. Click cells on a 4x4 grid to draw a shape of any size (1 to 16 squares), then Save. Your shapes turn up among the normal ones and can be removed from the same dialog.

## Leaderboards

The side panel has two tabs.

- **Yours** is your personal top 10. It's saved in your browser, best score first, and keeps up to 10 games. It works offline, but clearing your browser's site data erases it.
- **All time** and **Weekly** are the shared top 10s from all players. The weekly board starts over on the first game played after Monday 00:00 UTC. When a game ends with a score that makes the list, you're asked for a name and can Submit it. You can submit once every 15 seconds. If the shared list can't be reached, it says so, and your personal top 10 still records the score.

## License

This repo's own code is licensed under the [AGPL-3.0](LICENSE), the same as Sandiloader. The license covers only the code in this repo. It does not cover Sandtris or Sandiloader, which belong to their authors.
