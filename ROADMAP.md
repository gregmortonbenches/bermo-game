# GTA Bermondsey — Roadmap

The big pieces of work beyond small tweaks, in the order to do them. The scheduled play-test rounds keep handling bugs and polish. This file is for the larger work that needs dedicated sessions.

**Parked for now:** story missions, sharing with real players and the online crew. They're kept at the bottom of this file for later.

Sizes: **S** = one session, **M** = two or three, **L** = a week or more of sessions.

---

## 0. Foundations: split the code (M) — DONE 26 Nov 2026

**Why:** All the game logic is in one 124 KB `index.html`, with about 160 functions in a single script. Each later phase (audio, driving, routines, streaming) needs a clean place to live. Without that, every change risks breaking something else.

**What to do**
- Move the script out of `index.html` into ES modules: `audio.js`, `vehicles.js`, `peds.js`, `world.js` (time and weather), `crew.js` (link-up), `save.js`, `ui.js`, and `main.js` to wire them together.
- Keep the behaviour exactly the same. This is a move, not a redesign.
- Keep the debug hooks the tester relies on (`step`, `ctxAct`, `DBGCAM`, `DBGH`, `DBGFOV`, `R3DBG`, `ready`, `startGame`) on `window`.
- Make sure the game still runs both from GitHub Pages and as the claude.ai artifact (same files, no build step).

**Done when:** the tester and the core-play checks pass unchanged, and no single file is over about 40 KB apart from the data files and `r3d.js`.

**Result:** the script now lives in ten plain script files under `js/` (core, vehicles, player, world, audio, jobs, crew, ui, render, main), loaded in that order by `index.html`, with the biggest at about 22 KB. They are classic scripts sharing one global scope rather than ES modules, so every debug hook and function name works exactly as before. A deterministic before-and-after run (fixed random numbers and clock, scripted walking, running and a helicopter flight) gave identical positions for every car and pedestrian. Moving to real ES modules can wait until a later phase needs it.

**Scheduled rounds:** update their file list and rules to the new layout once this lands.

---

## 2. Sound (M) — DONE 26 Nov 2026 (first pass)

**Why:** Sound does more than graphics to make a low-poly world feel alive. Right now the game has synthesised jazz and two sound effects (a horn and a bump crunch), and nothing else.

**What to do**
- **Player:** footsteps that change with the surface (pavement, grass, cobbles at Maltby Street, wooden decking), jump and land, and a door sound for shops.
- **Vehicles:** engine pitch that follows speed for each type (hatchback, van, e-bike hum, helicopter rotor), indicators, gentle braking, and EVs that are nearly silent.
- **Ambient zones:** trains over the railway arches (timed to the trains you can see), market chatter at Maltby Street and the Blue Market, birds and ducks at the Southwark Park lake, river and gulls near the Thames, pub murmur in the evening, rain on roofs.
- **Mix:** a simple mixer (music, effects and ambience volume) in the pause menu, ducking the music during conversations, and distance falloff.
- Keep everything procedural (Web Audio) or in small self-hosted files in the repo. No new external hosts.

**Done when:** a blind listen tells you whether you're in the park, at the market, by the arches or driving.

**Result (all in `js/audio.js`, no audio files):** engine sounds that follow speed with gear changes (hatchback, black cab, van, bus; a quiet whirr for e-bikes and scooters), helicopter rotor that spools up and fades with distance, tyre squeal on hard braking, indicator ticks, footsteps that change on grass, paving, cobbles (Maltby Street, Shad Thames) and plaza, jump and landing thumps, car door thuds and the shop doorbell. Ambience beds for traffic, rain, the river and lake, market chatter on weekday daytime hours, pub murmur in the evening, birdsong and ducks in the park, gulls by the Thames and trains rumbling past the railway. A mixer (Bag, then Sound levels) sets music, effects and ambience separately and is remembered; music dips while a dialogue is open; everything goes quiet when the map is open. It was checked by measuring the output level in each place and situation, not by ear, so it needs a proper listen from you. Not done yet: wooden decking footsteps, real train timings (there are no visible trains to match), indicators only tick while steering, and market chatter doesn't follow real market days yet (that's phase 4).

**Idea parked, needs your decision:** real London radio in cars. Best done with a short hand-checked list of station streams baked into the game (jazz and community stations), not a live lookup of the Radio Browser directory, with the jazz trio as fallback and a radio-off option. It means the game contacting each station's own server, so it breaks the "no new external hosts" rule.

---

## 3. Driving and camera feel (S–M) — DONE 26 Nov 2026 (first pass)

**Why:** In a GTA III-style game, how the car handles and how the camera follows it make up a lot of the experience.

**What to do**
- One focused tuning session: acceleration curve, top speed per vehicle, grip and gentle drift, braking distance, and handbrake turns.
- Chase camera: lag and spring, looking ahead into turns, a wider field of view at speed, and auto-centring after you stop using the look stick.
- Make each vehicle feel different (hatchback, van, bus, e-bike, e-scooter, helicopter).
- Small touches: a body roll hint, wheel turn, light camera shake on kerbs.
- Expose the tuning numbers in one config object so they're easy to adjust later.

**Done when:** a lap of Jamaica Road → Tower Bridge Road → Southwark Park Road feels good on both keyboard and phone sticks.

**Result:** all the numbers are in one `DRV_TUNE` object at the top of the driving code in `js/vehicles.js`. Steering now eases in over about a tenth of a second (it used to snap instantly) and turns wider the faster you go (turning circle at top speed about 9 m instead of 6.5 m). Launch is snappier and the car eases into top speed instead of hitting a wall. The body leans out of turns and the nose lifts on launch and dips under braking. The camera pulls back, widens its view and looks ahead as speed rises, and lags a little more in fast turns. The sound mix was turned right down after the first version was too loud (effects and ambience now sit well under the music; Bag, then Sound levels, has headroom). It was checked by measurement and screenshots, not by feel, so it needs a proper drive from you. Left alone on purpose: braking is still very sharp (from top speed to a stop in about 2 m), and there is no sideways drift or handbrake turn.

---

## 4. A neighbourhood that lives (M–L) — first pass DONE 26 Nov 2026

**Why:** Locals will recognise the rhythm of the place, and it suits the wholesome tone better than chaos. Time of day already follows the real clock. Rain is currently faked (every third day of the month).

**What to do**
- **Opening hours:** cafés, shops and pubs open and close, with lights on and off, shutters, and staff arriving.
- **Market days:** Maltby Street and the Blue Market are busy on their real trading days and quiet otherwise.
- **Daily routines:** a few named locals with simple schedules (the postie's round, the school run, dog walkers in the park at dawn and dusk, the evening pub crowd) whom players start to recognise.
- **Traffic and crowds that follow the clock:** rush hours, quiet nights, and busier weekends around the markets.
- **Better weather:** replace the "every third day" rule with a proper weather cycle (dry, overcast, drizzle, downpour, fog by the river) that changes during a play session. Optional: real London weather. That would need a new external host (for example Open-Meteo, which needs no key), so it's Greg's call.
- **Seasons:** Christmas lights in December and similar touches.

**Done when:** playing at 8am on a Saturday feels noticeably different from 10pm on a Tuesday.

**First pass (js/life.js):** real hours per shop type (locked door and "Opens at 9am" when shut, dimmed name tags, favours only from open shops); real market days (Maltby Street Fri 5.30–9pm / Sat 10–5 / Sun 11–4, Blue Market Mon–Sat 9–5, Bermondsey Square antiques Fri 6am–2pm, Spa Terminus Sat) with stalls only built on trading days and market chatter only then; pedestrian and traffic numbers follow the clock (quiet nights, rush hours, weekends); weekday school run (kids with parents walking to the real schools at 8–9am and out again at 3pm, skipping school holidays) and commuters to and from the tube and rail stations (7–9.30am, 5–7pm). Test with DBGH (hour) and DBGDOW (0=Sun). **Weather (live London, Open-Meteo, no key):** rain, drizzle, cloud, fog and the sound of rain follow the real conditions (refreshed every 15 minutes, cached, with the old date-based rain as a fallback if the request fails). The menu shows the current conditions. Wet road surfaces and puddles are built at load, so a session that sees rain start needs a reload for those. Tests can fake it with `DBGWX={rain,cloud,fog,wet}`. **Also done:** Friday antiques stalls in Bermondsey Square (6am–2pm), Christmas lights strung across the main streets from 1 Dec to 5 Jan (test with `DBGXMAS=1`), more dog walkers at dawn and teatime. Not yet: shop lights and shutters, thunder and snow looks, a Christmas tree. Stalls are built at page load, so a session that crosses opening time needs a reload.

---

## 5. Phones and loading (M)

**Why:** The game downloads about 2.4 MB up front, 1.6 MB of it `world3d.json`, before anything appears. On a mid-range phone, slow loading and low frame rates are where most players will give up.

**What to do**
- Measure first: load time and frame rate on a mid-range Android phone and an older iPhone, so there's a baseline.
- Split `world3d.json` into map tiles and load the tiles around the player first, the rest in the background.
- Show something playable early (a "nearly there" screen with the area around the starting point) instead of waiting for everything.
- Add a quality setting (auto, low, high) for draw distance, shadows, pixel ratio and crowd density. Auto-detect phones and pick a sensible default.
- Make it installable as a PWA (manifest and service worker) so repeat visits load from cache and it can sit on a home screen.

**Done when:** a mid-range phone is playable within 5 seconds on 4G and holds a steady 30 fps.

---

## Suggested order

| When | Work |
|---|---|
| Next | 0. Split the code |
| Then | 2. Sound and 3. Driving feel (either order, both quick wins) |
| After | 5. Phones and loading |
| After | 4. Living neighbourhood |
| Later | Real players, online crew everywhere, story missions (parked) |

## How the scheduled play-test rounds fit in

The 6-hourly rounds stay small: bugs, polish and the art backlog. Once a phase is finished, they should include it in their checks. For example, after phase 2 they flag missing or wrong sounds, and after phase 5 they flag frame-rate drops. They don't start roadmap phases on their own.

---

# Parked for later

## 1. Real players (parked)

**Why:** The automated tester finds bugs and ugly spots, but it can't tell if the game is fun.

**What to do**
- Send the GitHub Pages link to about five friends, ideally some who know Bermondsey.
- Watch one or two play without helping. Note where they get lost, bored, confused or delighted.
- Add a small "Send feedback" link in the pause menu that opens a GitHub issue form or an email. No new backend needed.
- Feed findings into this file and the play-test log's "Still open" list.

**Done when:** the finished phases above have each been seen by at least two real players.

---

## 6. Online crew everywhere (L, parked, needs a decision)

**Why:** The crew link-up (up to 8 players, gifts, seeing each other) only works in the claude.ai version, because it uses claude.ai's built-in storage and rooms. Players on GitHub Pages miss it.

**Decision for Greg:** which backend to use outside claude.ai. Options:
- **Firebase (free tier):** closest to how the current code works (collections and live updates). Needs a Google account and a public config. It's not a secret, but it does need security rules.
- **Supabase (free tier):** similar, with Postgres and realtime channels.
- **PartyKit / Cloudflare Durable Objects:** best for live "see each other move", with more setup.

**What to do**
- Put the link-up behind a small interface in `crew.js` with two implementations: claude.ai (current) and the chosen backend. Pick one automatically based on where the game is running.
- Start with what already exists (joining a crew, members, gifts), then add live positions so you see other players' Sams walk around.
- Add a few small wholesome extras: leave a note at a landmark for crew-mates, a shared fund for the coffee cart, and a wave emote.
- Keep it safe and kind: no free-text chat with strangers (only preset messages), crews by code only, and easy leave or block.

**Done when:** two players, one on GitHub Pages and one on claude.ai, can join the same crew and see each other.

---

# Ongoing (from Greg, 26 Nov 2026)
Keep improving design, accuracy to the local area, building design, physics and the engine, round by round (the scheduled play-test rounds cover this). Done recently: car radio (Radio Browser, js/radio.js), parachute jumps from the helicopter and rooftops (js/chute.js), jumping over low garden fences, and the fix for the player's avatar staying on the ground when getting into a vehicle (three.js only hides an object when `visible === false`, so always set it with a real boolean).


## LiDAR building heights (27 Nov 2026)
Building heights in `world3d.json` now come from Environment Agency open LiDAR (1 m composite first-return DSM minus DTM, via the Defra WCS) for 3,516 of 4,309 buildings: the 85th-percentile height inside each eroded footprint, capped at median+4 m so tree overhang and rooftop plant do not inflate it. Kept the old OSM height where LiDAR reads under 2.2 m, is wildly different (ratio outside 0.45-2.2), the footprint is under 15 m2, or it is a landmark or the viaduct. Scripts and method in `tools/lidar/` (fetch.py, heights.py, apply.py). Result: 2,283 buildings changed by 0.3 m or more, mean absolute change 1.5 m. Original file kept in git history.

## LiDAR alignment and roof shapes (27 Nov 2026)
- Footprint-vs-LiDAR overlap showed the game map drifts from the BNG grid: north-south shift runs from about -8 m (south edge) to +3 m (north edge), east-west is a steady +1 m. The pipeline now applies `row' = row + 0.0055*row - 9.4`, `E + 1` (see tools/lidar/heights.py, roofs.py). Overlap 0.330 -> 0.381, peaking at zero shift. Heights re-run: 4,166 buildings now take a LiDAR height (was 3,516), LiDAR vs OSM r = 0.92.
- Roof shapes: world3d.json building tuples gain element 11 (`rf`): -1 = flat in LiDAR (2,016), >0 = measured ridge rise in m (478 pitched), 0 = not measured (old guess). r3d.js uses it for hip roofs. Conservative on purpose; ambiguous roofs keep the old rule.
- Measured, not seen: how it looks street by street on a phone.

## Street View spot checks (27 Nov 2026)
Reference-only visits (West Lane / Bermondsey Wall East, Webb Street, Old Kent Road). Done: dark cast-iron wall-tie plates in rows on warehouse walls (`TIES` in r3d.js). Noted, not yet done: Thames Path fingerposts, white-on-black street name plates on poles, double yellow lines at kerbs, tactile paving at crossings, steep-gabled modern infill housing (Webb St).

## Thorburn Square (27 Nov 2026)
OSM had the whole estate as one solid 8,800 m2 "apartments" slab, so the courtyard and St Anne's Church were buried under a flat roof and unreachable. Now: four blocks (13 m deep, LiDAR height about 10.4 m) around an open green courtyard with 16 trees, church and hall as before, and a gateway through the north block. `grid.png` opened inside (653 cells grass, 13 cells gate). Gate position is a guess; the aerial view did not show where the real entrances are. Pre-edit copies were /tmp only; git history has the originals.

## Thorburn Square, St Anne's (5 Dec 2026, Greg: "sort out Thorburn square")
- The church had been drawn as a grey clad block of flats and the hall as a red terraced house. Both are now hand-built (`stAnnes` in r3d.js): yellow stock brick with red bands and stone-dressed lancets, slate roofs, aisles, chancel, west porch and round window, stone tower and small spire at the south-west corner, hall with south and east doors.
- The 1968 blocks are three storeys of pale calcium silicate brick with concrete bands and courtyard doors (`csb` wall kind, set in `build()`). Guessed fences are left out of the courtyard.
- Sources: Southwark's Thorburn Square Conservation Area Appraisal (2012) and the parish history on godlovesbermondsey.co.uk. Heights, window layout and porch are estimates (no exterior photo was seen; the LiDAR server refused the request as too busy).
- Still open: the appraisal mentions openings at the Longley, Welsford and Fort Road ends; only the north gateway exists in the game.

## Memory, round two (27 Nov 2026)
Phone reported memory trouble again. Headless JS heap was unchanged (about 102 MB) but that metric excludes typed arrays. Measured 7.6M vertices, about 250 MB of vertex data held twice (CPU and GPU). Today's LiDAR roofs and detail added about 3% (+208k vertices). Fix: release CPU copies after upload plus a one-off warm-up frame. Not fixed: peak during build (arrays all exist before first upload). Next ideas if it still fails: Int8 normals, Float16 uv, merge or reduce per-window geometry, lower draw detail on phones.

## Oversized-building scan, street details (27 Nov 2026)
- LiDAR scan for large footprints with bare ground inside found one real error besides Thorburn: a paved yard beside the St James's Road football pitch (building 2672) drawn as a 3.8 m block. Shrunk to a sub-pixel stub (indices are used by `WD.fronts` and `RIDX`, so never delete entries) and grid cells opened. The rest checked against satellite were real: Dock Shed (new Canada Water Leisure Centre), the Clements Road site, View Studios, the L-shaped block off Hawkstone Road, the Spa Road courtyard block. The LiDAR predates new builds, so "bare ground" there is not an error. The grid has no ghost walls (tile 2 with no building).
- Street-name plates: white plate on a black post at the end of each named street (about 1,350). Pooled: 14 live meshes relabelled as you move (`platesUpdate`), so no texture per street.
- Double yellow lines for the first ~10 m at each end of residential and unclassified streets (about +270k vertices, +8 MB).
- 2026-11-27: red blister tactile paving at both kerbs of every zebra crossing; small white fingerposts at the ends of the Thames Path and Shad Thames pedestrian ways (only 3 Thames Path ways exist in the data, at the map's north edge). Still on the Street View list: steep-gabled modern infill. Idea: real terrain heights from the EA LiDAR DTM (needs a shared ground-height function; start visual-only).

## Visual terrain (2026-11-27)
Ground heights from the EA LiDAR bare-earth model (tools/lidar/terrain.py -> `terrain` key in world3d.json: 8 m cells, median + 40 m blur, about 0.15 to 5 m above the river, most land 0.3 to 3 m). A global vertex-shader patch (`THREE.Material.prototype.onBeforeCompile` in r3d.js) lifts every mesh by `TH(x,z)`, including cars, people and shadows; the ground is now a tessellated grid; the camera and sun are lifted by `TH`. Physics stays flat. The Thames material is flagged `userData.noTerrain` so the river stays level; docks and ponds follow the local ground. Append `?flat` to the URL to switch it off. Known limits: normals are not changed (no slope shading), decals on big flat polygons could clip where the terrain bends, points/rain are not lifted, glass skyline materials are not lifted. Next steps if wanted: real physics heights (a shared ground-height function in core.js), slope-aware car tilt, a stronger bank/quay profile along the Thames.
- Parked 2026-11-27 (Greg): real terrain physics. Cheap middle option if revisited: put cars, people and camera at true ground height (y only, no tilt) via a shared ground-height function; full slope physics only if the terrain is strengthened (e.g. deeper Thames bank).
- 2026-11-27: radio now plays on foot as headphones (quieter than car speakers); T skips stations anywhere.

## Ground decals on terrain (2026-11-28)
The terrain shader only lifts vertices, so big flat triangles (park grass, ponds, paths, long road pieces) sank under the tessellated ground: the Southwark Park lake and its paths were invisible. `drape()` in r3d.js now splits any ground triangle that strays from the terrain by more than its layer tolerance (about +150k vertices, +1.8%). Footpaths moved up from y .03 to .044 so grass cannot poke through. New flat ground geometry should go through the `flatm` buckets. Still open: small ground slabs in `landmarks()` across the river and docks at the north edge may still clip.

## Terrain lift: world space (2026-11-28)
The first terrain shader added the height to each mesh's local y, so rotated parts (pedestrians' limbs, tree branches, other tilted meshes) flew sideways, and `litWindows` replaced the patch altogether, so textured walls stayed at river level while roofs and doors rose (floating roofs, sunk ground floors). `terrPatch(sh)` now lifts in world space after the view transform (shadows and sprites too). Any material with its own `onBeforeCompile` must call `terrPatch(sh)` first, unless it is meant to stay level (the skyline glass).

## 5. Phones and loading: first step (2026-11-28)
`js/perf.js`: Bag menu has `Quality` (auto, high, low) and `Speed readout` (also `?perf` in the URL). Low: pixel ratio 1, no shadows, fog 65% so view is shorter, about half the people and traffic, and static chunks and instanced props beyond the fog are not drawn. Auto starts full and steps down after 5 s under 24 fps; next visit it tries one level higher. The readout notes when the last visit ended without closing properly (a likely memory kill). None of this lowers geometry memory. Still to do: Greg's real-phone numbers, slimmer geometry, map tiles, earlier playable start.

## 5. Phones and loading: map in pieces (2026-11-28)
- `r3dtiles.js`: once the world is built, the big static meshes are cut into ~360 m pieces (1257), packed smaller (normals 4 bytes, colours 16-bit) and squeezed in the background on a helper thread. Only the pieces within view distance are on the graphics card; pieces well behind you are dropped and unpacked again when you come back.
- Measured in the test browser (not on a phone): graphics memory about 770 -> 600 MB, page memory about 840 -> 770 MB once squeezing has finished; the first minute is about the same as before. Screenshots match the old renderer. Squeezing took 3 minutes in the slow test browser; a quick timing outside the game suggests seconds on a normal device.
- Low quality now also holds fewer pieces (shorter view distance).
- Still to do: build the world itself in pieces (load time is unchanged, about 6 s of building in the test browser), and Greg's real-phone numbers.

## Birthday biplane (2026-11-28, removed 2026-12-05)
- The "Happy Birthday Sam!" biplane flew from 28 Nov until Greg asked for it to be removed on 5 Dec. The code (`biplaneStep`, `biplaneMesh`, `bannerMesh` in r3d.js) is in git history if it is wanted again.

## Light and shadow (2026-11-28)
- The sun is now where the real sun is over Bermondsey for the date and time: shadows point north at midday, run long in winter and in the evening, and the sky goes golden and dark at the real sunset (about 3:55 pm in late November, 9:20 pm at midsummer) instead of a fixed clock.
- The shadow area sits a little ahead of where the camera looks, and moves in whole shadow-map steps so its edges don't shimmer.
- Exposure opens up part of the way when the sun is low, so winter days aren't gloomy.
- Contact shadows: a soft dark band on the ground round the foot of every building, and walls a little darker at the foot. About 210k extra vertices (~7 MB packed), loaded in pieces like the rest.
- Next ideas: soft-edged shadow fade at the edge of the shadow area; darker undersides of trees; building shadows beyond the shadow area from the helicopter.

## Parachute camera and road markings (2026-11-28)
- Under the parachute the camera now comes down with you (it used to stay at street level), a little further back so the canopy is in view.
- Dual carriageways (Jamaica Road, Old Kent Road, Tower Bridge Road...) are detected from OpenStreetMap one-way pairs: red or yellow lines only on the kerb side, a solid white line by the central reservation, and a dashed lane line on two-lane one-way roads.
- Zebra crossings are snapped to where the crossing is on the road and both Belisha beacons stand on the pavement (several used to sit in the middle of junctions); white zigzags either side, and centre and yellow lines stop there. 3 of 52 still could not be placed and stay where they were.

## Road paint, pins and horizon (2026-11-28, play-test round 25)
- Lines on one-way carriageways now stop where they run into a neighbouring one-way carriageway (`inPar` in r3d.js), which removes the crossed white lines on Tower Bridge Road, Jamaica Road and elsewhere.
- Personal pins ('?', hearts, notes) show only near by, ordinary place pins within 250 px (giver pins unchanged at 420): far ones were specks showing through walls.
- The lowest few degrees of the sky are now exactly the fog colour, so fully fogged tall blocks no longer stand out as pale slabs.

2026-11-28 Real bus routes (asked for by Greg): routes 1, 42, 47, 78, 188, 381, C10 and P12 follow their stop order (bustimes.org, read that day), wait about 4 s at each stop and show number and destination blinds; the driver says the next stop. Approximations: only stops the game has are used; the 1 and 381 hop between Rotherhithe New Road and Canada Water (the real way is just off the map); roads between stops are the shortest way on the game's streets. Three buses are about at a time. Rebuild data with `python3 tools/bus/build.py`.

## Daylight bounce and zebra zigzags (2026-11-28, play-test round 26)
- By day the hemisphere light's ground colour is now a pale bounce colour (most with a low winter sun), so shaded brick, parked cars and trunks read instead of going near black. Night and flat ground are unchanged.
- Zebra zigzags (and the solid white line by dual-carriageway central reservations) were painted with the dashed 'line' material, which broke them into fragments. They use the solid pale paint now, and zigzags follow the road round bends.

## Lawn seams, bare trees and Bell's (2026-11-29, play-test round 27)
- Grass and lawn triangles are grown by about 9 cm about their incentre (on their own plane), so pieces that meet edge to edge no longer leave hairline gaps showing paving (`lap` argument of `drape()`).
- Bare winter trees with dark bark are lifted to brown instead of black.
- Bell's: two neighbours having breakfast, warm bulb strings on two posts, a lit hatch (bulbs use the Christmas-light material, so they brighten at night).
- Noticed, not fixed: a diamond of ground about 2 m across pokes through the grass near the Southwark Park lake bank (about [2735, 1987]).

## Lake islands and low-block windows (2026-11-29, play-test round 28)
- `lakeLife()` in r3d.js: low islands under the trees that stand in Southwark Park lake, and reed clumps round the islands and banks (about 4k vertices). `window.ISLES` (px) lets the ducks swim round them.
- Walls of brick and rendered blocks under 8 m no longer slice through the top row of windows (`vFit`), and parapets use a window-free band of the wall texture.

## Bell's sign and Maltby shutter (2026-11-29, play-test round 29)
- Bell's bulb-string posts moved wider (v = ±5), so they no longer cut through the "BELL'S BREAKFAST" lettering from the front.
- The shuttered railway-arch bay (`arches` texture in r3d.js) is now a painted "FRUIT & VEG" shutter with a sunrise mural and crates. Texture only.

## Signs, winter lawns and leaves (2026-11-29, play-test round 30)
- Street-name plates have a face on each side of the post (one double-sided plane showed mirror writing from behind).
- Lawns are lifted by day when the sun is low (grass and lawn material colour, by sun height).
- Instanced fallen leaves under trees on grass in autumn and winter.
- Borrowed-car `unstick` samples the nose more closely.

## Junction lines and clouds (2026-11-30, play-test round 31)
- Where the two halves of a dual carriageway squeeze together or overlap (junction approaches such as Grange Road / Dunton Road), only one central line is drawn and no kerb strip lies on the other half's tarmac (`medTwin` in r3d.js).
- Soft drifting clouds in the sky shader (`SKYU.cc`, `cv`): more with cloudy weather, peach when the sun is low, faint at night. No geometry or textures; the lowest degrees of sky stay the fog colour. Not checked on a phone.

## Puddles, window plants, lawns (2026-11-30, play-test round 32)
- Rain puddles have soft edges: the alpha-map canvas needs a black ground, or every painted pixel reads as solid.
- Window-sill plants find the real sill (glazing bars are skipped; no sill in reach, no plant).
- `grass` and `lawn` have their own shader hook (`lawnPatches`, calls `terrPatch` first): broad world-space patches of deeper and drier green. No geometry or textures. Not checked on a phone.

## Real shopfronts (2026-11-30)
- The random generic shopfronts on every wall near a shop are gone. Each real shop from the map data (`data.json`, OpenStreetMap-derived) gets one front on its street wall, dressed for its trade, with its name painted on the fascia (440 placed; `R3DBG.shopList`). Hand-modelled fronts are kept; shops with no suitable wall or a non-shop type get none. Floating name tags hide while a painted shop is open.
- One cafe name is toned down in `data.json` (shown as "F-Coffee").
- Plant sill search samples at mip level 0. Not checked on a phone.

## Shopfronts, park lamps, loading-door windows (2026-11-30, play-test round 33)
- A painted shopfront is no longer placed where the walking grid is solid just in front of it (a wall tucked inside a block). Such spots went from 19 to 5 of 440; a few of those shops still cannot be seen.
- Short park lamp columns (81) beside footpaths inside the bigger greens; `LAMPS` entries may carry a height factor as a fourth value.
- Warehouse loading doors have a glazed light across the top, in place of a lone lit sliver at night.
- Asked for by Greg, waiting: perimeter fences from OpenStreetMap barrier lines. Needs an Overpass export of fences, walls and gates attached to a session.

## See-through trees and posts (2026-11-30, play-test round 34)
- A tree or lamp post between the chase or walking camera and you (or your car) is dithered away there (`seeThru` shader hook and `SEE.uSee` in r3d.js; off in the helicopter and with `DBGCAM`). Visual only, shadows unchanged. Uses `discard` on the tree and post materials: not checked on a phone.

## More lifelike people (2026-11-30, asked for by Greg)
`personMesh`: softer eyes under lids, a mouth that follows the face, natural hairlines and more styles (side part, bob, ponytail, curls, bald), narrower sloping shoulders, jointed hands, hoodies, collars, stripes, winter scarves, older neighbours, bigger-headed kids; height and build variety now really apply (a per-frame `setScalar` used to wipe them). `animPerson`: per-person gait and arm swing, weight shift, changing idle poses, a separate head that looks about and at you, talking and listening gestures, a seated pose. Behaviour (`socialStep`/`socialMove` in js/life.js): neighbours stop to chat, sit on benches (not in rain), check phones. People are now tested against the screen as a whole at ground height (`inView`), which fixes bodies vanishing near the screen edges on higher ground.

## 5. Phones and loading: slow steps fixed (2026-11-30, asked for by Greg)
- Load in the test browser fell from about 11.5 s to 8.6 s (world build 7.4 s to 4.2 s) with byte-identical world geometry, collision grids and shop positions (seeded comparison). Not timed on a phone.
- The wins: a bounding-box test before the underpass check (`inUnd`, about 1.7 s), a grid of road pieces for placing shop fronts, geometry collectors that write numbers directly (`p2`, `p3`), and no per-shader error report on first use (`?shaderlog` turns it back on).
- Held for later (Greg chose the safe fixes first): building the world area by area. Estimated further saving about 2 s, at the price of distant streets appearing after the start and possible stutter.

## Radio only (2026-11-30, asked for by Greg)
- The generated jazz trio is removed. The corner button is now Radio: on and off, back to the last station; the first time it opens the station list. The "Music" level in Sound levels is now "Radio". Offline there is no music.

## Building colours (30 Nov 2026)
- Street View check of 14 random buildings: most blocks of flats are yellow London stock brick, not the brown brick the game gave every block; red-brick houses were being drawn dull brown.
- New `flatsY` wall (yellow stock version of the flats facade); about 60% of blocks of flats use it (by building hash), the rest keep brown.
- Photo colour tint (`rgb` from Mapillary) now ignored when the sample is dark (sum < 210) and pulls only half as hard (clamped 0.78-1.3). The old tint darkened ~800 buildings by over 30%.
- Not fixed: per-building truth. Which blocks are yellow vs brown is a hash split, not measured.

## Christmas light wires, houseboats, parked cars (2026-12-01, play-test round 35)
- Christmas light strings hang on dark wires, fixed to the nearest house front within about 11 m, else to a slim pole on the pavement (`R3DBG.xmasPoles`).
- Buildings tagged `houseboat` (25 on the moorings) are built as boats by `houseboat()` in r3d.js instead of brick houses standing in the river. Collision grid and building list unchanged.
- Parked-car paints have no near-black any more and carry a faint sky sheen.

## River banks and tree bark (2026-12-01, play-test round 36)
- `riverBanks()` in r3d.js: LiDAR heights rose through the Thames as pale square slabs (round boats, along both banks, over the Tower Bridge roadway). Height cells well out in the water drop to river level, the ground is cut along the river edge by a discard shader used only on the cells that touch it, and a stone embankment wall closes the gap. Visual only. Not checked on a phone.
- `bark()` in r3d.js: patched bark on pale London planes, dark dashes on silver birches (shader only, fades with distance).


## Driving rework (2026-12-01, asked for by Greg)
- Collisions use real vehicle footprints (`BODY`, `carOverlap` in js/vehicles.js) instead of large circles; walls are felt at the bumper.
- Grip and sideways slip (`c.lat`), handbrake turns, angled wall hits slide along, shunted cars skid, heavier vehicles push harder (`DRV_TUNE`).
- Traffic about 20 mph (buses 17, two-wheelers 14); player top speed about 35 mph (buses 26). Narrow two-way streets have two separate lanes.
- Not done: road widening. Judge by feel first. Measured in scripts only, not felt on a phone.

## Tower Bridge cleared, traffic paints (2026-12-01, play-test round 37)
- Six map footprints standing over the Tower Bridge carriageway (the towers' upper parts, 62-64 m, and the gatehouse vaults under both approaches) were drawn as flats inside the towers and across the road. `build()` in r3d.js now empties them in place (`R3DBG.tbCut`). The painted front of "The Vault" bar sat on one of them and is no longer drawn.
- The darkest moving-car paints are drawn lighter (`CARLIFT`) and moving vehicles carry the same faint sheen as parked ones (`MAT.car`).

## Pylon stonework, Christmas bulbs (2026-12-01, play-test round 38)
- Tower Bridge approach pylons have string courses, arrow slits and corner turrets; the shop pass can hang a front on them (The Vault).
- Christmas bulbs are small 8-triangle drops instead of cubes.

## Footpaths, diagonal lawns (2026-12-02, play-test round 42)
- Footpaths carry a soft gravel texture (`pathT` in r3d.js) instead of one flat colour.
- Lawn row smoothing now joins rows that only touch at a corner, so steep diagonal lawn edges are no longer saw-toothed.

## Rain puddles, haze follows the sky (2026-12-03, play-test round 43)
- Rain puddles reflect much less (they read as white discs lying on the road).
- `THREE.ShaderChunk.fog_*` is extended in r3d.js so fogged things take the sky's colour above the horizon (far towers no longer stand as pale boxes). If the sky shader's gradient changes, change this to match.

## Car camera by walls, road tone (2026-12-03, play-test round 44)
- When a wall behind pulls the chase camera in close to a car, it now rises over the roof and aims a little past the car (`camLift` in r3d.js); before, it could end up inside the bodywork. Two-wheelers, helicopter and on foot unchanged.
- Asphalt base lightened (#46484e to #5e6066) so roads no longer read as black.

## Jay the Fisher FC footballer (2026-12-03, asked for by Greg)
- A `footballer` special outside The Old Justice (Farncombe Street): keepy-uppies, a chat, and a kind act. Wavy black and white shirt (`kitShirt` in r3d.js) from Greg's photo; the crest, adidas mark and sponsor are plain shapes, not copied.
- Greg confirmed the pub is the one between Bevington Street and Farncombe Street: its painted front in `world3d.json` moved there from The Old Bank's spot on Southwark Park Road (which now gets its own named front).

## River below street level (2026-12-03, asked for by Greg: "looks the same level as the road")
- Thames and docks drawn at `RIVL` (-3.2 m) with an embankment wall, coping and railings (`riverBanks()` in r3d.js); houseboats, HMS Belfast and Tower Bridge brought down or given piers to match. Visual only; `?flat` keeps level water. The foreshore beaches are not modelled.

## Estimated fences (2026-12-03, asked for by Greg instead of open fence data)
- `estFences()` in r3d.js guesses boundaries from the map's lawns, small greens and houses: timber fences and dividers for back gardens, low railings elsewhere. Not surveyed, and no Street View was used. All jumpable, with gate gaps; people and errands are not spawned in back gardens. About 250k vertices.
- This replaces the waiting item about OpenStreetMap barrier lines. Correct individual streets from Greg's screenshots.

## Pitch turf, Thames colour (2026-12-03, play-test round 45)
- The Harris Academy pitch had the lawn drawn over most of it at a distance (the grass layer's depth offset beat the turf). Turf and markings are now their own mesh with a stronger offset, in tiles of at most 3 m. New flat surfaces laid over a lawn need the same.
- River and dock water recoloured from deep blue (read as black-navy) to a slate grey-green (`waterT` in r3d.js). Ponds unchanged.

## Fences from Street View (2026-12-03, asked for by Greg)
- Checked 18 of the estimated fence spots in Google Street View (Webster Rd, Parker's Row, Macks Rd, Rowcross St, Lynton Rd, Swan Rd, Brunswick Ct, George Row, Willow Walk, West Lane, Druid St, Abbey St, Dundee St, Renforth St, Lime Close, Webb St, Scott Lidgett Cres; Holyrood St was blocked by a van). Findings: back-garden boundaries seen from the street are tall brick walls (mostly yellow stock, some red), not timber; estate lawns on the street sit behind low brick walls with a coping, sometimes with a low rail on top; close-boarded timber is about 1.8 m and stands between and behind gardens; low black railings fit lawns away from the street.
- `estFences()` now picks the style per piece by whether a road is within about 7 m: tall brick wall with coping and piers (1.8 m), timber raised to 1.8 m, low brick estate wall (0.8 m, a third with a rail), or the old low railings. About 350k vertices (was 250k).
- Tall walls and timber are FLOW 2: the ordinary jump no longer clears them; jumping with one just ahead (`tallAhead()` in vehicles.js) gives a higher vault jump, and `solPJ` lets FLOW 2 through near its top. Headless test: 38 of 40 vaults cleared, 0 of 40 walk-throughs. Measured, not felt on a phone.
- Not matched yet: tall railings round some playgrounds and greens (Druid St, Webster Rd), industrial palisade and hoardings (Willow Walk), green mesh round ball courts (Scott Lidgett Cres).

## Lifelike helicopter (2026-12-03, asked for by Greg)
- Model reshaped after the H135 the police fly over London: rounded cabin with sloping glass nose and side windows, engine cowling with intakes and exhausts, slim tail boom, endplate tailplane, shrouded tail fan (fenestron) with a spinning fan inside, skids with cross tubes, nose camera ball and searchlight. Livery re-fitted to the new body.
- Four-blade main rotor (10.2 m) with white tips: blades droop at rest and cone up when spooled; a faint blur disc fades in as it spins up. Red anti-collision strobes (fin top and belly), red/green/white navigation lights. At night a searchlight beam reaches the ground when flying.
- Handling (`heliFly` in main.js): the stick tilts the rotor disc with a short lag, so speed builds and bleeds off smoothly; nose dips to speed up and flares up to slow; turns at speed carve round with a lean (sideslip about 5%, was about 30%); yaw is quicker in the hover than at speed; live London wind (Open-Meteo) adds buffeting. Descent is cushioned in the last 7 m (ground effect). Rotor downwash blows dust out under it below about 14 m. Spool-up takes about 1.7 s.
- Sound: a quiet turbine whine rising with the rotor (`SND.tw` in audio.js). Measured, not heard.

## Fence detail, tiered conifers (2026-12-03, play-test round 46)
- Timber fences show boards and a rail, and garden and estate walls show brick courses, drawn in the shader (`fenceDetail` in r3d.js; no extra vertices or textures). Timber faces are marked by `normal.y = .03`.
- Conifers are three tiers instead of one cone.

## Railway tidy (2026-12-03, asked for by Greg)
- Deck is loose stones only (the painted tracks that crossed the real ones are gone); sleepers and rails are continuous along each line and follow the deck height (`deckH`/`onDeck` in r3d.js).
- Trains run routes joined from the short map pieces (`trainRoutes`), one train per route, and reverse at the end without jumping.
- Not done: points/crossovers are not modelled, so two trains can pass through each other where routes cross.

## No guessed fences in Southwark Park, park cycle track (2026-12-04, play-test round 47)
- `estFences()` now skips greens of 100,000 m² or more (Southwark Park): loose railing pieces stood across the lawns and by the lake.
- Cycle-track surfacing is picked stretch by stretch, so the track through Spa Gardens past Bell's is park tarmac, not dark road tarmac.

## City haze, low-block front doors (2026-12-04, play-test round 48)
- The Shard and City haze colour is now given in sRGB (it is mixed in after tone mapping, where fog goes). With the linear colour the towers hung in the sky as dark orange shapes at dusk and slate ones by day.
- Single-storey blocks have a front door, canopy, lit fanlight and porch lamp (143 doors, `LOWD` in r3d.js), placed in the brick pier between windows on the wall nearest a road; front-garden walls leave their gate there.

## Hire-bike docks and zebra zigzags (2026-12-04, play-test round 49)
- Santander docking stations were five solid red slabs each. They are now docked bikes with posts and a terminal, and step sideways (up to 6 m) off the carriageway where they can. Some (Bermondsey Station, Reardon Street among them) still stand partly in the road.
- Zebra zigzags have mitred joints (`zigLine()` in r3d.js) and are a touch wider.

## Scaffolding, arch brickwork, night lawns (2026-12-04, play-test round 50)
- House scaffolding (`r3d.js`, bin-day block; `R3DBG.scaf`) is built in whole bays that stop at the ends of the wall and under the eaves, with decks, toe boards and guard rails. It used to run up to 2.4 m past the house and above low roofs.
- Railway arch brickwork has 48 courses instead of 30 (about house-brick size).
- Lawns are a little darker and less saturated after dark.

## Play-test round 2026-12-05 (shopfronts, Maltby, lake)
- Shopfronts now try walls with 2.4 m of open space in front first (24 of 440 moved a few metres; none lost). One Maltby arch bay is repainted as a lit wine bar; 16 benches round the Southwark Park lake (also usable by people sitting down).

## Warehouse parapets and lone fence stubs (2026-12-05, play-test round 52)
- Warehouse (`ware`) walls end in a plain brick band and parapets use one, so window rows are no longer sliced along the roofline.
- `estFences()` draws pieces after all lines are laid and drops short lengths (under 8 px in all) with nothing joined and no building at either end (`R3DBG.estFence.stubs` lists them). About 149 pieces went.

## Thorburn Square passages (2026-12-05, play-test round 53)
- The ways into Thorburn Square from the west and south now run through open ground-floor passages under the 1968 blocks (`underWay()` and `PASS` in r3d.js; `R3DBG.passages`), paved instead of tarmac. They were drawn as solid wall that you walked through.
- Two `grid.png` cells (508,814 and 509,814) are now road: the south way stopped one cell short of the street, so it could not be walked through.
- Only the Thorburn blocks are handled. Other mapped ways that run under buildings may still look like solid wall.

## Hire-bike docks off the road, bike sheds (2026-12-05, play-test round 54)
- Docking stations now try other headings and small moves (up to 8 m) to stay clear of the carriageway, walls and the park railing (`R3DBG.docks` lists [x, y, angle, blocked samples, metres moved]). Estate sheds keep clear of them.
- Estate bike sheds hold bikes (`shedBike()` in r3d.js; `R3DBG.sheds`) instead of one coloured disc each.

## Traffic waits for Sam, balcony ends (2026-12-06, play-test round 55)
- Traffic no longer "ghosts" through a car Sam is sitting in: it waits, and cars behind queue (`passClip()`, `c.held`/`c.hop` in vehicles.js). It used to shove his car up to 16 px along. A car Sam has got out of can still be driven through after a wait.
- Balconies have glass ends and flat ribbon rails (r3d.js), using slightly less vertex memory than the box rail did.

## Benches by Bell's Cafe (2026-12-06, play-test round 56)
- `lakeLife()` in r3d.js also puts up to three benches on open grass 7 to 12 m from Bell's Cafe, facing the tables (`R3DBG.bellBenches`).

## Play-test round 2026-12-07 (night paving patch)
- An unnamed 6.5 m service road (world3d `r[1253]`, ends in the paved court by Yalding Road, about [1498, 2098]) is now drawn as paving, not tarmac: it was a dark blob with a round end at night (`pv` flag in the `roads` map in r3d.js). Other short service stubs ending in plazas were not touched.

## Play-test round 2026-12-07 (Blue Market benches)
- The six red slabs ringed round the Blue clock tower are now slatted benches facing it (seat, back, legs) and are registered in `BENCHES` so people can sit (`R3DBG.blueBenches`).

## Play-test round 2026-12-07 (service road kerbs)
- Service roads and car park aisles now have a thin kerb round the outside of their tarmac, with round ends at dead ends (`R3DBG.svcKerb`, about 52k vertices, +0.5% GPU buffers). On paving they read as flat black puddles before.

## Fox player and fox followers (2026-12-07, Greg's request)
- You play as a fox: `foxM` in r3d.js (a 1.7x `foxMesh()`) stands in for Danny's body, which stays hidden in the scene because the parachute and tests read its position.
- Every 30 s of play one more fox joins and follows you (`followStep`, `FOXF`, `R3DBG.foxes`; capped at 40). `window.DBGFOXEVERY` shortens the interval for tests.

## Shop tags and water (2026-12-08, play-test round 63)
- Shop name tags shrink within 14 m of the camera, so they no longer fill the view (Maltby Street).
- Lake and river mirror the horizon colour at low viewing angles, with a faint glint on the ripple dashes (`skyOnWater` in r3d.js). No geometry or textures. Not checked on a phone.

## Service-road kerbs and clad colours (2026-12-08)
- The kerbs added on 7 Dec crossed the tarmac on sharp bends (e.g. the service road at about [1190,835] off Gainsford Street): they are now mitred and never drawn inside their own road.
- Unnamed clad blocks get one of four wall tints (warm stone, buff, plain grey, soft blue-green) instead of one cold grey. These are art choices, not surveyed colours.

## Golden-hour sky and Maltby arch front (2026-12-08, play-test round 65)
- With a low sun the sky has a gold band above the rooftops (strongest on the sun side) under a bluer zenith (`SKYU.sg`/`gc`); it fades out just after sunset and under heavy cloud. Shader only.
- The plain green arch bay is now a painted "COFFEE ROASTERS" front (invented name, texture only).

## Bandstand railing and zebra zigzags (2026-12-08, play-test round 66)
- The Southwark Park bandstand's railing was solid panels centred on the posts, reading as a black box: now open railings along each side, brighter green, and a painted ceiling under the roof (r3d.js).
- Zebra zigzags are separate strokes with small gaps instead of one continuous wobbly line.

## Foxes behind the car, park paths (2026-12-09, play-test round 67)
- Fox followers used to teleport into view every few seconds while driving, sometimes inside the car. They now run in a pack behind the vehicle and, if left behind, rejoin from off screen (`followStep`, `foxSeen`, `foxPath` in r3d.js). Measured in scripts, not played on a phone.
- Park cycle and shared paths (`cycp`) use the gritty footpath texture in a warmer tone. No new geometry.

2026-12-09 (play-test round): CARLIFT in r3d.js lifted a little further (dark navy, charcoal and black-cab paints) so cars stop sinking into wet tarmac.

2026-12-09 (play-test round 69): plane-tree bark patches in r3d.js `bark()` are smaller and softer (were big hard-edged camouflage blotches close up). Shader only, no geometry.
