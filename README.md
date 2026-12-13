# Emberfall Deck 🔥

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/rumengling91-art/deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/rumengling91-art/deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

An original roguelike deckbuilder built for the [make.fun bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

Climb 7 floors of a burning spire. Choose your path on the map — battles, elites,
rest sites, shops and treasure — then face the Pyre Tyrant.

## How to play

- **Combat:** you have 3 Energy per turn and draw 5 cards. Enemies telegraph their
  next move (intent) above their heads — plan your Block around it.
- **Cards:** 24 original cards — attacks, skills and powers. Poison ticks down,
  Vulnerable amplifies damage, Strength stacks. After each fight, draft 1 of 3
  new cards (or skip to keep your deck lean).
- **Relics:** 8 rule-bending relics from treasure rooms and the shop.
- **Run:** permadeath. Every run is seeded; the seed shows on the end screen.
- Keys: `E` / `Space` end turn, `M` mute, `R` new run. Mouse for everything else.

## Run it

Static files, no build step, no network requests. Serve `game/` with any static
server, or `node serve.ts` and open http://localhost:8080.

Sounds are synthesized with WebAudio; all art is emoji and CSS. MIT licensed.
