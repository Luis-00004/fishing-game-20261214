[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Luis-00004/fishing-game-20261214/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Luis-00004/fishing-game-20261214/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

# Tide Shadow

Entry for the make.fun bounty: https://make.fun/c/best-fishing-game-20261213-1200

A dawn-estuary fishing game with a twist: **the fish strike the lure's
shadow, not the lure.** Cast into the current, drift the lure until its long
shadow covers a fish *and* lines up with the tidal flow running through that
lane — then hold the alignment, strike fast, and reel it in without snapping
the line.

The tide clock turns all day — **FLOOD → SLACK → EBB** — flipping the current
arrows in all three depth lanes and swinging the sun, which stretches and
rotates the lure's shadow. Each tide phase feeds different species, so the
eight-fish log (Dawn Mullet, Glass Anchovy, Copper Bream, Slackwater Eel,
Moon Tide Carp, Ebb Runner, Shadowfin, and the Old Current King) can only be
filled by fishing the whole cycle. Coins buy a longer-shadow lure, a stronger
line, and a tide lens that draws the alignment guide. Beat the day's coin goal
before your casts — or the daylight — run out.

## How to play

- **Aim** with the mouse; **hold + release** (mouse or Space) to cast.
- **A/D** or **←/→** drift the lure; **W/S** or **↑/↓** change depth lane.
- Cover a fish with the shadow, aligned with the current arrows, and keep it
  there until the alignment meter fills gold.
- **Space / click** the instant it strikes, then **hold to reel** — release
  while the fish surges or the tension bar will snap your line.
- **B** shop (keys **1/2/3** buy) · **H** help · **P** pause · **M** mute ·
  **R** restart.

## Run it

Static, dependency-free, no network requests — everything is drawn and
synthesized in code (canvas 2D + WebAudio, no assets).

```sh
node serve.ts 8080        # then open http://localhost:8080/
```

Or open `game/index.html` in a desktop browser. Staged views for screenshots:
`?shot=start|play|catch|shop&seed=1` (deterministic seeded RNG).

Packaging for make.fun: `node main.ts` copies `game/` + `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json`.
