# Make the best soccer game

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/real-aminmaghfuri/soccer-game-realmcfury/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/real-aminmaghfuri/soccer-game-realmcfury/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

This is my entry for [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) on make.fun.

## The game

Singa Utara meets Elang Selatan in a full browser football match. Two teams of outfield players chase the ball across a green pitch, aiming at opposite goals while the scoreboard and the match clock keep track of everything. Play it with the keyboard and the mouse: steer your side, time your tackles, and shoot before the whistle.

A match runs its course and can end — the full-time screen tells you who took it, and the screenshots in this repo show the cover, a goal, a strike, and the final whistle.

## How it works

`main.ts` at the root hands the game in. It copies `game/` and `screenshots/` to the output directory and writes `dossier.json` there with the kit's `buildDossier` helper from `vendor/makefun-game.ts`. Run it yourself:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The game itself is plain files under `game/` — open `game/index.html` in a desktop browser to play. No build step, no server, nothing to install.

## License

MIT — see `LICENSE`.
