# Changesets

Each file in this folder is one line of patch notes waiting for the next release.

Add one with every pull request that changes the game for players:

```bash
npx changeset        # pick patch / minor / major, then write the note
```

Write the note for players, not developers: say what changed in the game, in a sentence or two
("Fishing at night now catches eels at the pier"). The note is copied word for word into
`CHANGELOG.md`, the in-game patch notes and the `/patch-notes/` page.

- **patch**: fixes and small tweaks
- **minor**: new things to do (a system, a district, a side story)
- **major**: a big release (a new act, a save reset)

A change players won't notice (tests, tools, docs) needs no note. See `docs/releasing.md` for the whole flow.
