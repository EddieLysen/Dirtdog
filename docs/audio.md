# Sound and music

All of the game's recorded sound lives in `audio/`. The code that plays it is `js/core/audio.js`
(the mixer, settings, sound effects and the old synthesized music) and `js/core/audio-scape.js`
(ambience, distant events, footsteps and the recorded music).

## How it fits together

- **Mixer.** Every sound goes through a group bus (music, ambience, weather, effects, player,
  UI) into the master volume and a limiter, so nothing clips. Music ducks under big moments
  (level up, busted). Players set music, effects, ambience and weather volume in Settings; the
  levels are saved in `g2g_audio`.
- **Ambience beds.** `bedTargets()` looks at what's around the player (roads, grass, trees,
  water, the district), the hour, the season and the weather, and fades loops in and out: city
  by day or night, birds, the cozy neighborhood bed, winter quiet, surf, harbor, river, rain,
  heavy rain, rain on the roof when you're inside, the casino and the bar. Indoors, outdoor
  sound is muffled.
- **Events.** Now and then a one-off plays somewhere off-screen, panned to where it is: a siren,
  a dog, a passing car, a train horn, a foghorn, gulls, an owl, thunder in a storm.
- **Footsteps.** `stepSurface()` reads the tile under the player (concrete, grass, dirt, wood,
  sand, gravel, carpet; puddles when it rains on pavement) and plays one of that surface's takes.
- **Music.** `musicWant()` picks a theme for the place and hour; `songList()` turns it into a
  playlist that fits the season (spring, summer, fall and winter songs), home, the boardwalk,
  the canyon, the evening and the night. One song plays at a time for a couple of passes, then
  the next one crossfades in, and every few songs the music rests on a soft pad. Days stay
  relaxed everywhere; only the night turns dark.
- **Music tone.** Every song is levelled to the same loudness (`gain`, plus a per-take `trim`
  in `files` when one take came out louder than the others). A song's optional `eq` is
  `[low shelf dB at 140 Hz, high shelf dB at 5.5 kHz]`, used to take the boom and sizzle off
  the busier recordings so they all sit warm and soft under one 4.2 kHz top cut. Night
  playlists lean on the jazzy songs (Midnight drift, Golden hour, the lounge); the synth and
  trap songs only come around some of the time. The jazz songs: Smoke and rain (noir, city and
  harbor nights), Easy street (cozy, days and home) and Who did it (detective, evenings and the
  rough side at night).
- **Fallback.** Recordings load only over http(s). Opened straight from disk, or before a file
  arrives, the game falls back to its synthesized sounds and music.

## The manifest

`audio/manifest.json` lists every sound: `id`, `group` (also its folder), `kind` (`loop` or
`oneshot`), `seconds`, `gain` (its level in the mix), `priority` and the `prompt` it was made from.
`files` lists what's recorded: `variants` (files `<id>-1.mp3` … `<id>-N.mp3`), `rev` (bumped when
the files change, so browsers fetch the new ones), `dir`, and for loops `len`: the exact length
of each loop in seconds, which the game uses as its loop point. `tests/test_audio_assets.py`
checks that every listed file exists and nothing in `audio/` is left out.

In the installed app, `sw.js` keeps recorded sounds in a cache of their own that survives new builds
(the page, scripts and styles are cached per build). A sound is fetched again only when its `rev`
changes, so always bump `rev` when you replace a file; the old copy is dropped at the same time.

## Making new sounds

The sounds were made with ElevenLabs' sound effects model (`eleven_text_to_sound_v3`; loops made
with its loop setting), several takes per prompt. Each take was then trimmed, levelled and, for
loops, given an equal-power crossfade from its tail into its head so the loop is seamless, then
encoded as MP3. To add or redo a sound:

1. Add or edit its entry in `assets` (keep one asset per line).
2. Generate takes from its prompt in ElevenLabs.
3. Trim, level and encode them into `audio/<group>/<id>-<n>.mp3`; for a loop, record each
   file's length in `len`. Bump `rev`.
4. Add it where it plays (a bed in `BEDS`/`bedTargets`, an event in `EVENTS`, a song in
   `songList`, or `sfx('<name>')` for `sfx_<name>`), and run the tests.

Three jazz songs (`song_noir`, `song_cozyjazz`, `song_detective`) were made with the music model
(`eleven_music_v2_5`, on the paid Creator plan), then cut into whole-bar loops with a 1.5 s
equal-power crossfade; their `model` field says so.

Keep the license in mind: use the sound effects model on a paid plan, which allows commercial
use. Don't add music made with a plan that doesn't allow it in a game.
