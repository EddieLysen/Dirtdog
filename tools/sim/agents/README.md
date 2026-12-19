# Minigame agents (M2)

Node agents that play the game's minigames inside the headless sim (`tools/sim/harness.js`), in fake-timer
time, at a chosen skill. They replace the minigame code in `tools/playbot/playbot.py` (fishing, the hold
bar, pickpockets) and port `fightAgent` from `tools/playbot/playbot.js`.

They press keys through the game's own handlers, exactly like a person, and never change a minigame's
numbers. To make a minigame easier or harder, change the game; the agents show what that does to weak,
median and strong players.

## Use

```js
const { boot } = require('../harness');
const G = require('./agents');
const sim = await boot({ seed: 1 });
G.realFights(sim); // fights are played, not skipped (see quickFights)
// ... start a new game, walk to the pier with a rod in hand ...
G.playFishing(sim, { skill: 'median', seed: 7 }); // {outcome: 'caught', diff, perfect, sec}
sim.ev('pickpocket(npcs[4])');
G.playLock(sim, { skill: 'weak' }); // {ok, hits, pins, presses, sec}
G.playActive(sim, { skill: 'strong' }); // whatever minigame is on screen, or null
```

| Agent | Minigame | Starts it? | Returns |
| --- | --- | --- | --- |
| `playLock` | lock bar (`lockGame`): pickpockets, car doors, houses, catch with Nathan | no | `ok`, `hits`, `pins`, `presses` |
| `playHold` | hold bar (`holdGame`): lab bench, Rook's run | no | `score` 0-1 like the game's |
| `playFishing` | casting, the bite and the reel bar | casts with `interact()` if you stand at the water (`cast: false` to skip) | `outcome`: caught, escaped, snapped, missed, other or interrupted |
| `playFight` | fights (`brawl`) | no | `result` (win, lose, ran or timeout), `dodges`, `wrong`, `punches`, `hpLeft` |
| `playCrates` | crate reels | opens all crates, or `type` | `opened`, `pulls` |

Every result also has `sec`, the sim time the minigame took. `active(sim)` names the minigame on screen.
Pass `log: true` to get the agent's decisions in `log`.

Two things to know: never close a lock or hold bar with `closeModal()` from outside (its key handler stays
on and eats every later E press; let an agent finish it), and fishing hands back `interrupted` if a menu
opens mid-cast, because the game pauses `update()` while a menu is up.

## Skill bands

`skill` is `'weak'`, `'median'`, `'strong'` or an object that overrides some knobs (missing ones come from
median). The numbers live in `skill.js`:

| Knob | Meaning | weak | median | strong |
| --- | --- | --- | --- | --- |
| `react` | seconds before the agent acts on what it sees | 0.30 | 0.22 | 0.16 |
| `jitter` | spread of a planned press, seconds | 0.06 | 0.035 | 0.018 |
| `err` | chance of a plain mistake per decision | 0.10 | 0.04 | 0.01 |
| `noise` | how far off its read of a bar is | 0.04 | 0.02 | 0.01 |
| `lead` | how much it allows for its own delay (0-1) | 0 | 0.5 | 1 |
| `tension` | fishing: how red the line gets before it eases off | 0.92 | 0.78 | 0.62 |

They are a first guess from human reaction-time ranges. Tune them against real players before reading too
much into the absolute numbers; the spread between bands is the useful part.

`seed` seeds the agent's own dice, kept apart from the game's, so the same seeds give the same run.

## Check them

```bash
node tools/sim/agents/selftest.js           # 8 trials per minigame per band
node tools/sim/agents/selftest.js --n 30 --json bands.json
```

It plays every minigame at every band on a new game and prints each band's win rate. It fails on a crash, a
page error, a minigame left on screen or a strong agent doing worse than a weak one.
