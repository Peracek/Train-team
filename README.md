# Train Team

A co-op browser game for two players on one screen, made for a parent and a 5–6-year-old.

A little train drives itself along the track. The two builders run ahead of it and get the track ready: they lay missing rails, build bridges, smash rocks and logs, chase cows away, flip switches and pick up animals that want to go home. Nobody can lose. The only question is how many stars you get.

**Play it:** open `two-builders.html` in a browser (Chrome works best with gamepads). No install and no build step.

## Why it works with a small kid

- Nothing punishes slow reactions. If the track is not ready, the train simply waits.
- There is always something easy to do (carry a rail, shoo a cow) and something harder (plan the switches, split up, race for three stars).
- Some jobs need both players: big rocks, drawbridges held by a button, bridges with two buttons.

## Controls

| | Gamepad | Keyboard, builder 1 | Keyboard, builder 2 |
|---|---|---|---|
| Move | stick or D-pad | W A S D | arrows |
| Take / place / smash | A (tap fast to smash faster) | E | Enter or Space |
| Drop | B | Q | Backspace |
| Run | X, RB or RT | left Shift | right Shift |
| Flip the next switch | Y | T | Y |

- Two gamepads: one each.
- One gamepad: it is builder 1, the whole keyboard is builder 2.
- No gamepad: both players share the keyboard.
- Stand on a switch and press the action button to flip it.
- `Esc` or Start pauses, `M` turns the music on or off, double-click for full screen.

## What is in the 42 levels

Rails and bridges, rocks and logs, cows, switches, stations, night levels, drawbridges, snow, coal for the engine, falling rocks, fire and water buckets, ice, rideable unicorns that fly over water, and passengers: a bunny, a chick and a cat wait at stations and want to get to their own house, so the switches decide who gets home. Every animal left behind costs a star.

## Files

- `two-builders.html` – the game (everything in one file).
- `index.html` – the first version: one player drives the train, the other builds.
- `sounds/` – sound effects and music. The game falls back to simple synth sounds if a file is missing.
- `dev/bot.js`, `dev/bot2.js` – test bots. Open the game with `?bot` and run `TT.runAll()` in the console to check that every level can be finished.
- `dev/gen-sounds.sh`, `dev/level-sounds.sh` – regenerate the sounds with the ElevenLabs API (needs `ELEVENLABS_API_KEY` in `.env`) and level their volume with ffmpeg.

## Running locally

Opening the file directly works. A local server works too:

```bash
python3 -m http.server 8765
```
