# pinball-entry-v2

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Abkhas/pinball-entry-v2/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Abkhas/pinball-entry-v2/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

TIDELIGHT — The Abyss Table: a 2D top-down bioluminescent deep-sea pinball
game for the make.fun bounty `best-pinball-game-20261208-1600`
("Make the best pinball game").

## The table

TIDELIGHT is a spiral whirlpool table: dive the four depth zones, each paying
a DISTINCT lit reward — SHALLOWS pays ball-save time, TWILIGHT pays a
multiplier step, MIDNIGHT lights a PEARL lock, ABYSS arms the jackpot. Two
named ramps (SPIRAL feeds the PEARL JACKPOT, CURRENT builds the multiplier),
an A-B-Y-S-S drop-target bank, three GLOW JELLY pop bumpers, a WHIRLPOOL
spinner, top rollover lanes, slingshots, outlanes, a plunger skill shot
(62–72% power pays 25,000), ball save, nudge, a streak multiplier you can
lose, and BLOOM multiball via three PEARL locks (two extra balls, jackpot
live at 5x). Three balls per game, bonus countdown, high-score table.

## Controls

- **Z / ←** left flipper, **/ / →** right flipper (mouse: click either half)
- **Space** hold to charge the plunger, release to launch (skill band 62–72% pays 25,000)
- **N** nudge

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Screenshots are staged deterministically (`?shot=1|2|3|4`) from one
consistent save state: 96,300 → 271,000 → 468,000 → 769,500.

## Layout

```
game/
  index.html
  src/
    main.js        boot, game loop, wiring only
    game.js        the game itself: state, flow, three balls, bonus, end
    table.js       playfield geometry
    physics.js     fixed timestep, substeps, circle/capsule collision
    flippers.js    snap timing, rotating-capsule collision
    plunger.js     launch, skill-shot band
    bumpers.js     three GLOW JELLY pop bumpers, flash, scoring
    ramps.js       SPIRAL / CURRENT named shots
    targets.js     A-B-Y-S-S drop-target bank, rollover lanes
    spinner.js     WHIRLPOOL rotating bar
    scoring.js     score economy, multiplier ladder
    modes.js       depth ladder, PEARL locks, BLOOM multiball
    ballSave.js    ball save, nudge, tilt
    hud.js         scoreboard, proof screen, beside the table
    audio.js       synthesised WebAudio sounds
    input.js       keyboard + mouse
    render.js      the table, the lights, the frozen feel
```

## License

MIT — see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?ref=Abkhas&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
