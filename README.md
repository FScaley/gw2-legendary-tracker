# GW2 Legendary Tracker

A single-page Guild Wars 2 legendary planner (UI in Turkish, item names in English).

**Open it:** https://fscaley.github.io/gw2-legendary-tracker/

- **Bugün (Today):** daily and weekly tasks grouped by where you do them, with step-by-step "how", reset countdowns and the next timed events. Tasks the GW2 API can see tick themselves.
- **Hedefler (Targets):** one row per legendary: a bar segment per top-level part, progress, what is left (longest gate, trading post cost, open collections) and the earliest finish. Each target has its own page with the missing parts as an accordion (every level opens on its own and stays open after a refresh) and its remaining materials. Every legendary in the game is there; the ones that share a recipe (Obsidian, raid, WvW and PvP armor, the Gen 2 and Gen 3 weapons) are one target where you pick the pieces: shared materials are multiplied, owned pieces are subtracted. Targets are switched on, ordered and set to "buy finished" here.
- **Malzemeler (Materials):** what all targets together still need, inventory handed out in priority order: gated materials with days, collections, trading post items with prices, vendor and wallet items; plus the Mystic Clover plan and what is faster to buy with gold than to do.
- **Plan:** masteries and crafting disciplines the targets need, mode mismatches, long jobs worth starting now.
- **Koleksiyonlar (Collections):** the missing parts of the collections and mastery achievements behind each legendary, easiest first.
- **Ayarlar (Settings):** API key, game modes, gold per hour, JSON backup.

## Privacy

Your API key is stored only in your browser (`localStorage`) and sent only to `https://api.guildwars2.com`. There is no server. Needed permissions: `account`, `progression`, `inventories`, `wallet`, `unlocks`, `characters` (`tradingpost` optional).

## Data

All game data (recipes, item and achievement IDs, schedules) sits in the `const DATA` block at the top of `index.html`. Mystic Forge recipes are not in the API and come from the [GW2 Wiki](https://wiki.guildwars2.com); the rest was checked against the official API on 16 December 2026. Anything that could not be confirmed is marked "doğrulanmadı" in the page.

The default targets are one player's plan (heavy Obsidian armor, Aurora, Vision, Endless Summer, Coalescence, Ad Infinitum, Legendary Relic, Gen 1 weapons bought on the trading post); everything else is off until you add it (Hedefler → Hedefleri düzenle → Hedef ekle, with a search box). Settings also has game-mode preferences (open world, strike, raid, fractal, dungeon, WvW, PvP, buying with gold), each set to No / A little / As much as needed. "A little" accepts one-time work up to an hour budget (e.g. one or two WvW reward tracks) but not week-long grinds; targets that don't fit are flagged with the reason and a same-slot alternative, and daily/weekly tasks follow your modes.

Guild Wars 2 is a trademark of ArenaNet, LLC. This is a fan-made tool, not affiliated with ArenaNet.

## Checking the data

Node 18+ (no dependencies, no API key):

- `node tools/verify.js` checks every item, achievement, currency, map chest, daily craft and Wizard's Vault ID in `DATA` against the official API.
- `node tools/completeness.js` walks the tree of every legendary and fails when one in `/v2/legendaryarmory` has no target, or when a branch stops before something you can buy, a wallet currency, an achievement or a documented source (`end` in the data). It also fails when a collection piece is known only by the game's hint and that hint names something to craft, buy or hand in; `--hints` lists all pieces known only by their hint.
- A GitHub Action runs `tools/verify.js` and `tools/completeness.js` on every push and every Monday after the weekly reset; when an ID breaks it opens (or updates) a "Data check failed" issue.
- `node tools/recipecheck.js` compares every recipe in `DATA` with the API recipe or the wiki's `{{Recipe}}` template and lists the differences (vendor and achievement-reward items show up there by design).

## Regenerating the data

Five blocks in `index.html` are written by scripts in `tools/gen` (Node 18+, no API key) from the API and the wiki. Each owns the lines between `// <gen:NAME>` and `// </gen:NAME>`; do not edit those lines by hand.

| Script | Block | What it holds |
|---|---|---|
| `tools/gen/legendaries.js` | `LEGENDARIES` | the full material tree of every legendary that `DATA.parts` does not describe by hand, the pieces of the group targets, every collection's pieces and what each one costs, and recipe sheets (counted once, skipped when the account knows the recipe). Choices it cannot make by itself are in `tools/gen/legendaries.rules.js`; an item without a known source stops the run instead of being guessed. `--report` prints how each part was resolved |
| `tools/gen/vendorreqs.js` | `VENDOR_REQS` | what a vendor wants before it sells (an achievement, a mastery level, a heart) |
| `tools/gen/skins.js` | `PART_SKINS` | the skin each collection piece unlocks, so an unlocked skin counts as the piece |
| `tools/gen/mastery.js` | `MASTERY_OBJECTIVES` | the achievements each mastery meta counts (the wiki's list, not the whole category) |
| `tools/gen/achinfo.js` | `ACH_INFO` | for those achievements, the kind of page the wiki links them to (event, group event, adventure, NPC, jumping puzzle, place, story) and the wiki's notes; the hunter's difficulty guesses use it |

Run them in this order after a game patch: `legendaries`, `vendorreqs`, `skins`, `mastery`, `achinfo`. `--check` only compares and exits 1 when a block would change. Fixes by hand go into `DATA.parts`, which wins over the generated parts; a collection piece that needs its own wording goes into `DATA.parts[achievement].bitsExtra`. For faster repeated local runs set `GEN_CACHE=some-file.json` to cache the responses.

The GW2 Wiki refuses requests from GitHub's servers, so the weekly GitHub Action runs only `skins.js --check` (API only); run `legendaries`, `vendorreqs`, `mastery` and `achinfo` with `--check` locally after a game patch.
