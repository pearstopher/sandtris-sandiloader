# Manual tests

Serve the game over HTTP (`npm run serve`, then open http://localhost:8000/, not main.html) and keep the browser console open. Each feature issue adds its own steps below.

To add one of the listed mods: Mods, Add Mod, then Add next to its name, then Reload to apply. Where a step below says to add a mod by URL, the list does the same job.

## Reporting results

Report each manual test like this, so the results can be checked against the logs:

```
Tested: <feature or issue number>
Window: <start time> – <end time>
Build line: <the startup log line, if there is one>
Results:
  Step 1: pass
  Step 2: fail – <what I saw, and when>
```

## Hosted copy (#14)
1. Run `npm run deploy`. It ends with "Uploaded to ...".
2. Open the live address (with the trailing slash) and hard refresh. Click Start: the game starts with sound.
3. Add the speed mod by its full URL (`<live address>mods/speed-scatter.js`) and refresh: it loads.
4. Open the mod browser from the game: the list and font load.
5. The top 10 keeps a score across a refresh.

## In-page dialogs (#32)
1. Delete a mod: an in-page Yes/No dialog appears. No keeps it, Yes removes it.
2. Add a mod you already have: an in-page dialog asks to replace it.
3. Finish a game and press share: the message appears in the page.
4. At no point does the browser show its own popup.

## Mod list (#33, #50)
This replaces older steps below that mention Add Mod, a checkbox, delete-all or disable-all.
1. Press Mods: four default mods are listed, each with an On/Off button, no pictures, no Delete.
2. Switch two on, press Reload to apply: both take effect and still show On.
3. Paste a mod link and press Add link: it appears with On and a Delete button.
4. Delete it, reload: it is gone. The default mods remain.
5. Each mod's text fits its box without its own scrollbar.

## Immediate mod changes (#52)
Ignore "Reload to apply" and refresh steps for mods elsewhere in this file.
1. Press Mods and switch a mod on: the game reloads by itself, the Mods screen is still open, and the mod works.
2. Add a mod by link: it is running without a manual reload.
3. Disable mods in the sidebar switches every mod off.

## Done button (#54)
1. The Mods screen closes with one Done button.
2. Open the game in two tabs. Switch a mod in one: the other shows the same On/Off.

## Sidebar layout (#58)
1. Every left sidebar button label is on one line.
2. The credits sit at the bottom of the sidebar.

## Credits sidebar (#34)
1. The left sidebar says Credits and shows no ads.
2. Each of the three links opens the right page in a new tab.

## Sidebar, scrolling and Discord (#38)
1. There is no header above the game and no Discord link.
2. Shrink the window until it can scroll, then play: the arrow keys do not scroll.
3. Fullscreen works from the left sidebar.
4. Open the address with ?disable-mods: every mod is switched off.

## Pause and restart (#39)
1. During a game, Pause pauses and Pause again (or Resume) continues.
2. Restart asks first. No carries on; Yes starts a new game.
3. After clicking either, space and arrows do not press the button again.

## Shapes of any size (#40)
1. Mods, Add Mod: Custom Shapes shows Update if you added it before. Press it, then Reload to apply.
2. Save a shape with 1 square and one with 7 or more. Both appear in play, move, spin, land and turn to sand.

## Setup script (#1)
1. Run `npm run setup`. Expect "Built build/site from 712ec35 ...".
2. Run `npm run serve` and open http://localhost:8000/. The Sandiloader page loads.
3. Run `npm run setup` again; the output is the same.
4. `git status` shows no upstream files (build/ is ignored).

## Build log line (#6)
1. Run `npm run setup`, then `npm run serve`, and open http://localhost:8000/ with the browser console open.
2. Expect a line like `[sandtris-sandiloader] build v0.1.0 (upstream 712ec35) built <time>` (it comes from the game frame, so select the game frame in the console's context dropdown if it's not shown).
3. Run `npm run setup` again and refresh: the built time changes.

## Game starts (#8)
1. Run `npm run setup`, `npm run serve`, open http://localhost:8000/ and click Start.
2. The game starts; "Please wait a bit for the game to load..." goes away.
3. Refresh (Ctrl+F5) at least 5 times, clicking Start each time. The game starts every time.

## Added mods are kept (#9)
1. Run `npm run setup`, `npm run serve`, open http://localhost:8000/. Use the delete-all button if mods are listed.
2. Add two mods in a row by URL (Add Mod) without refreshing, e.g. http://localhost:8000/mods/examplemod.js and a second mod. Both show in the list.
3. Refresh. Both are still listed and enabled mods take effect.
4. Delete the mods one by one, including the last. Refresh: none come back (Example Mod is not re-added).

## Personal top 10 (#10)
1. Run `npm run setup`, `npm run serve`, open http://localhost:8000/ and play.
2. The side panel heading says "Your Top 10" and is empty on a fresh browser.
3. Let a game end. The score appears in the list.
4. Play several more games with different scores. The list is sorted best first.
5. Refresh. The same scores are still listed.
6. After more than 10 games, only the best 10 are shown.

## Mod research probe (#11)
1. Run `npm run setup`, then copy `docs/research-probe-mod.js` to `build/site/mods/probe.js` (build/ is not committed). Run `npm run serve`.
2. Open http://localhost:8000/ with the console open (game frame selected). Add the mod by URL: http://localhost:8000/mods/probe.js.
3. Refresh, click Start. Expect `[probe] globals on game window:` with every name `=object`/`=function`/`=number`, and `[probe] start: grav= ...`.
4. After 1 second, expect `grav=0.1` still set and `y` increasing slowly.
5. Press and release the Up arrow. Say whether `[probe] keyReleased fired` (patched in) and `[probe] DOM keyup` both appear.
6. Play on: report whether the extra flat shape ever appears.
7. Report the results so they can be added to docs/research-notes.md, then delete the mod.

## Speed and scatter mod (#12)
1. Run `npm run setup`, `npm run serve`, open http://localhost:8000/ with the console open. Add the mod by URL: http://localhost:8000/mods/speed-scatter.js. Refresh and start a game. The console shows `[speed-scatter] loaded`.
2. Tap Up quickly (under 200 ms): the block spins once when you release, not when you press.
3. Hold Up for a second: the block falls slower while held; on release it does not spin.
4. Hold Down until a block lands: its sand splashes wide, then stops. Hold Up until one lands: it settles gently in a clump. At normal speed it behaves as without the mod.
5. Look closely at a fast splash: sand from both sides of the block should mix and spread as one splash, with no gap or split down the middle.
5. Left/Right still move, P still pauses. Switch tab/window while holding a key: speed returns to normal.
6. Delete the mod and refresh: Up spins on press and the game behaves as before.

## Custom shapes mod (#13)
1. Run `npm run setup`, `npm run serve`, open http://localhost:8000/ with the console open. Add the mod by URL: http://localhost:8000/mods/custom-shapes.js. Refresh and start a game. The console shows `[custom-shapes] loaded; 0 saved shape(s)` and a "Shapes" button appears top right.
2. Click Shapes. Click cells to pick 4 (clicking a picked cell un-picks it; a 5th click does nothing). Save with fewer or more than 4 cells shows an error.
3. Save a shape. It appears in the list below with a Remove button.
4. Play on: the new shape appears now and then, in play and in the "next" preview. It moves left/right, spins with Up (stays inside the field), falls, turns to sand and clears lines like the others.
5. Refresh and start a game: the shape is still saved (console shows 1 saved shape).
6. Remove the shape, also while one is falling. The game does not crash and it no longer spawns. Refresh: it stays removed.

## Shared top 10 (#15)
The PHP endpoint cannot run with `npm run serve`; test it on the live site after `npm run deploy` (or with `php -S localhost:8000 -t build/site` if PHP is installed).
1. Open the game. The side panel has the tabs Yours, All time and Weekly. All time shows the shared list (empty at first). There is no empty grey bar under the list (#80).
2. Open `<site>/api/scores.php` in the browser: it shows `{"scores":[...]}`. Open `<site>/api/data/scores.sqlite`: it must be refused (403/404), never downloaded.
3. Finish a game with a score above 0. The game-over screen has the SUBMIT YOUR SCORE name box and Submit button (the sidebar has no name form). Typing letters in the box, including P and space, does not move or pause anything (#80).
4. Enter a name and Submit: it says the score was submitted, and the All time and Weekly tabs list it straight away. Reload: it is still there. "Yours" also lists the score.
5. Press Submit again in the same game: nothing more is sent. Start a new game and submit within 15 seconds of the last one: it says "Too many scores sent".
6. Submit with an empty name: it says "Enter a name." Any score above 0 may be submitted; only the top 10 are listed.
7. Block the endpoint (rename `api/scores.php` on the server, or go offline), reload and finish a game: the boards say "Shared top 10 unavailable.", Submit says "Could not send your score", "Yours" still records the score. Restore the file.
8. Remove any test scores from the live database afterwards.
9. After another `npm run deploy`, the scores from step 4 are still there (deploy never touches the database).

## Weekly board (#65)
Test on the live site after `npm run deploy`. Remove any test scores afterwards.
1. The side panel has three tabs: Yours, All time, Weekly. Each shows a top 10; Yours is unchanged. `<site>/api/scores.php` shows `scores`, `weekly` and `weeklyCurrent`.
2. After deploying, the scores that were there before are still in All time.
3. Finish a game that makes the weekly top 10 but not the all-time one and submit it: it shows in Weekly.
4. In a new week (after Monday 00:00 UTC), the first submitted score, even a low one, is accepted, and Weekly then shows only it. All time keeps the old scores. If nobody plays for a week, Weekly keeps showing the last played week's board until someone submits.

## Custom colors mod (#61)
1. Run `npm run setup`, `npm run serve`, open http://localhost:8000/. Mods, Add Mod: add Custom Colors from the list, Reload, start a game. The console shows `[custom-colors] loaded; 4 color(s)` and a "Colors" button appears top right.
2. Open Colors. Press + up to 10 and - down to 1: the number of pickers follows. With 1 color all blocks are that color; next-block preview matches.
3. Pick a different color in a picker: new blocks use it. Falling sand keeps its old colors.
4. Lines of one color still clear as usual with 2, 7 and 10 colors.
5. Reload: the number and colors are kept.
6. With More Colors also added, Custom Colors' choice is what you see.
7. Delete Custom Colors, Reload: the original four colors are back.
8. Pick white, gray, a pastel and a dark color (#90): new blocks and the next-block preview match the swatches (white is not red). Black shows as a very dark gray that is still visible.
9. With Static Powder on too, white blocks stay white and a pastel is paler but still tinted.

## Mute button removed, leaderboard title (#70)
1. The left sidebar has Pause, Restart, Fullscreen and Disable mods, but no Mute button.
2. In the browser console run `localStorage.setItem("sandtris-muted","1")`, reload: music and effects play normally, and the key is gone from localStorage.
3. The MUS and SFX sliders still change the music and effect volumes.
4. The right-hand panel shows LEADERBOARD above the Yours / All time / Weekly tabs, and the tabs and the list still fit on screen.

## Mod attribution (#60)
1. Open the Mods screen. Static Powder and More Colors say "By minidogg" with a link to the Sandiloader repo.
2. Speed and Scatter and Custom Shapes say "By Christopher Snow" with a link to https://github.com/pearstopher.
3. Add a mod by link whose manifest has an author and a web link: it shows the author as a link. With no link it shows the name as plain text.
4. No box needs scrolling to read its text.

## Modded games stay off the leaderboards (#64)
1. With all mods off, finish a game: it is added to Yours, and the game-over form can submit it.
2. Press Mods: a note says playing with any mod on disables the leaderboards.
3. Switch a mod on (the game reloads) and finish a game: nothing is added to Yours, and Submit is not sent: the form says scores cannot be submitted when a mod is on.
4. Switch the mod off again (game reloads) and finish a game: scores are recorded again.

## Title is SANDTRIS+ (#67)
1. Open the game: the browser tab title and the big heading at the top both read SANDTRIS+.
2. The animated logo on the start and About screens still reads SANDTRIS.
3. The address, credits and your saved scores and mods are unchanged.

## Test mod added only by link (#68)
The mod is `extra-mods/dark-blue-field.js`, hosted with the game but not in the mod list. Link on the live site: `https://pearstopher.com/sandtris/extra-mods/dark-blue-field.js`. Locally: `http://localhost:8000/extra-mods/dark-blue-field.js`.
1. Open the Mods screen: Dark Blue Field is not in the list.
2. Paste the link in the add-by-link box and press Add link: it appears with a Delete button, author Christopher Snow linking to https://github.com/pearstopher, and the game reloads with the play field background dark blue (before the first block lands, and during play).
3. Reload the page: it is still there and still dark blue.
4. Press Delete: it disappears from the list and the background goes back to the normal dark brown after the game reloads.

## Mobile layout (#84)
On a phone (or a browser window 610px wide or less):
1. Open the game: the SANDTRIS+ title is centred at the top, and the whole game box (field, next block, time, lines, score, level) is visible and centred. You cannot scroll sideways, and there is no large empty area to scroll down into.
2. The credits/game buttons and the leaderboard are not shown.
3. Press START, ABOUT, then Pause (P or the keyboard): each screen fits inside the game box. Let a game end: the Game over screen fits too.
4. Turn the phone sideways and back: the box rescales to fit.
5. Open it in a wide desktop window: the three-column layout is unchanged.

## Mobile button pad (#85)
On a phone (or a browser window 610px wide or less, with touch):
1. Open the game: below the game box is a black area with five grey buttons: fast (double triangle) and up arrow in the top row, down arrow below them, left and right arrows on the right. On a wide desktop window there is no pad.
2. Press START. Hold left and right: the block moves while you hold. Tap up: it rotates once per tap. Hold down: it falls faster. Hold fast and left together: it moves sideways about twice as far.
3. Hold two buttons at once (for example left and down): both work together.
4. Hold left, then slide your finger off the button: the block stops. Switch to another app while holding a button and come back: nothing is stuck pressed.
5. Long-press, double-tap and drag on the pad: no text selection, menu, zoom or page scroll.
6. With the Speed and Scatter mod on: tap up rotates; holding up slows the block without rotating.
7. Tap pad buttons on the start, pause and game over screens: nothing breaks.

## Phone buttons, panels and dialogs (#86)
Use a phone (or desktop browser device mode at 390x844 and 375x550). Open the live page.
1. Under the arrow pad there are four buttons: Pause, Restart, Leaderboard, Credits. On a short screen, scroll down to reach them.
2. Start a game. Pause pauses and shows the pause screen; Pause again resumes. Restart asks Yes/No; the dialog fits and both buttons are tappable.
3. Leaderboard (during a game): the game pauses, a full-screen panel opens. Yours, All time and Weekly work, the list scrolls, Close returns to the game (still paused; press Resume).
4. Credits: full-screen panel with the three links and Disable mods. Fullscreen shows only where the browser supports it (not on iPhone Safari). Close returns.
5. Let the game end. Tap the name box: the keyboard opens and the page does not zoom. Enter a name, Submit. The result message is readable. Open Leaderboard > All time: the score is there.
6. Start screen > Mods: a full-screen scrollable list at normal text size. On/Off, Add link, Delete and Done all work. Done returns to the start screen.
7. Start screen > About: it says to use the buttons under the game, and no keyboard table.
8. With Custom Shapes and Custom Colors on: their Shapes and Colors buttons sit below the button row, not over the title or the game. Open each: it fits the screen width.
9. On a desktop browser at full width nothing looks different from before.
