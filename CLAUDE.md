# GTA Bermondsey: notes for Claude

Wholesome GTA III-style 3D game set in real Bermondsey, London. three.js (0.160, jsdelivr importmap), no build step. Plain static files.

## Layout
- `index.html`: page shell, styles, ordered `<script src="js/...">` tags.
- `js/` classic scripts sharing ONE global scope. Load order: core, perf, vehicles, busdata, buses, player, world, audio, life, radio, chute, jobs, crew, ui, render, main.
  - Top-level code must not use symbols from later files (functions are fine once called later). `node tools/hazard.mjs .` checks this (run from the repo root). `tools/tester.py` is the Playwright tester (`python3 tools/tester.py OUTDIR 6`, set CHROME inside; serve the repo with `python3 -m http.server 8768`).
  - 2D pixel units, 1.3 px = 1 m. r3d.js converts with K = 1/1.3.
- `r3d.js`: ES module three.js renderer. `r3dtiles.js`: after build, cuts the big static meshes into ~360 m pieces, squeezes them (CompressionStream, on a helper thread) and keeps only the pieces near the camera on the GPU (`?nostream` turns it off; readout shows "map pieces"). Static world meshes can come and go from the scene: don't hold references to them. `world3d.json`, `data.json`, `mly.json`, `grid.png`, `map.png`, `bg.jpg`: data.
- `ROADMAP.md`: phases, what is done, what is parked.

## Gotchas
- Global `G` is the game's grid. Never shadow it.
- `startGame()` opens an intro dialog that pauses the game; call `closeDlg()` in tests.
- Tile codes: 0 pavement, 1/7 road, 2 building, 3 water, 5/6 grass/plaza. Walkable = 0, 5, 6.
- Weather: see the Weather section. Tests: fix the Date, use `DBGWX`, `DBGRAIN`, `DBGH`, `DBGDOW`, `DBGCAM`.
- Sound effects are procedural Web Audio: sfx/amb buses with trims into a limiter. The only music is the radio (Greg asked for the generated jazz to be removed, 2026-11-30). Driving numbers sit in `DRV_TUNE` (vehicles.js). Keep new sounds quiet; measure with `sndRms()`.
- Headless swiftshader timings are not representative of phones.
- Memory: iPhones kill the tab around 1 GB. Geometry builders (`GB()`/`VB()` in r3d.js) store into growing Float32Arrays (`FA`), never plain JS arrays; pass them to three.js with `F32(x.p)`. Check load memory with CDP `Performance.getMetrics` (JSHeapTotalSize); it was 1312 MB peak with plain arrays and is about 109 MB now.
  - JSHeapTotalSize does NOT count typed arrays: the world is ~7.6M vertices (~250 MB of vertex data, CPU copy plus GPU copy). `mesh()` frees each static geometry's CPU array after upload (`onUpload`) and `R3.warm()` (called from core.js after build) draws one unculled frame so everything uploads. Never read `.attributes.*.array` of a `mesh()` geometry later. Context restore reloads the page. `FA.done()` trims to an exact-size array (a subarray kept the doubled spare room alive: ~225 MB of load peak). On phones (`pointer:coarse`) r3dtiles keeps fewer far pieces (OUT 110, prime radius 480). Phone-mode load peak, swiftshader renderer RSS: 1601 -> 1101 MB (2026-12-04); re-measure with phone emulation (`has_touch`, `is_mobile`) after adding geometry. Measure the renderer process RSS after a forced `HeapProfiler.collectGarbage` (about 976 -> 852 MB in swiftshader); swiftshader RSS is inflated, so this is a relative number only.

## Publish routine
1. Test with Playwright (chromium at /opt/pw-browsers/chromium-1243/chrome-linux64/chrome, flags `--use-gl=swiftshader --enable-unsafe-swiftshader`).
2. Publish the files to the public artifact (slug a15e26a9-0d68-4a14-a30d-1eaf42b5698c, title "GTA Bermondsey", must stay public).
3. Commit and `git -c push.negotiate=true push origin main` so the repo matches the artifact.

## Preferences
- Wholesome tone. Story missions and online crew/sharing are parked until Greg says otherwise.
- Greg judges sound and driving by ear and feel, so say plainly when something is measured but not heard.

## Weather
Live London weather from Open-Meteo is read in js/life.js (`WX`, `wxNow()`); it falls back to the old date rule if blocked. Test with `DBGWX`, `DBGH` (hour) and `DBGDOW` (day of week).
The sun is the real one for the date and time (`sunAt()` in r3d.js, London 51.5 N): its height picks the sky colours via `sunHour()` and the old `AMB` table, and its direction sets the shadows. `DBGH` is the London hour on today's date; to test a season, fix the Date.

## Buses
- `js/busdata.js` is generated: `python3 tools/bus/build.py` (route stop lists live in that script, matched to `data.json` stops). `js/buses.js` drives them; a bus is a traffic car with `rt` (route index) and `li` (leg).

## Radio and parachute
- `js/radio.js`: car radio from the Radio Browser directory (BAG menu, T = next station). Plays in a vehicle and as headphones on foot; the corner Radio button (or N) switches it.
- `js/chute.js`: freefall then automatic parachute (jump out of the helicopter, leap from a roof edge). Low fences (`FLOW` grid in r3d.js, `hitJ` in core.js) can be cleared with a jump.
- three.js hides an object only when `visible === false`: never set `.visible` to undefined.
