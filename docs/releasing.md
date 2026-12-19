# Versions, patch notes and releases

The game has a version number (`package.json`), patch notes players can read
(`CHANGELOG.md`, shown on the title screen, in the pause menu and at
`/patch-notes/`), and a GitHub release for every version that reaches players.
[Changesets](https://github.com/changesets/changesets) does the bookkeeping.
The game itself has no build step: npm is only used by the release tools and the lint check.

## The flow

1. **Every PR into `dev` that players will notice adds a patch note:**
   `npx changeset`, pick patch / minor / major, write one or two sentences for
   players, and commit the new `.changeset/*.md` file. (Run `npm ci` once first.)
   The "Changeset" check warns on PRs that have none.
2. **A release PR keeps itself up to date.** On every push to `dev`,
   `.github/workflows/release-pr.yml` opens or updates a PR into `dev` called
   "Release the next version (patch notes)". It bumps the version, writes the
   new `CHANGELOG.md` entry (dated today) and rebuilds `js/data/patch-notes.js`
   and `patch-notes/index.html`. The PR's branch is always `changeset-release/dev`:
   the bot updates that PR whether it opened it or a person did, and rebuilds the
   branch from `dev` on every push, so don't commit to it. To change a note's
   wording, edit its `.changeset/*.md` file on `dev` (in a normal PR) and the
   bot picks it up. The workflow also starts **Tests** on that branch (the
   PR shows the result); the Changeset check doesn't run on it (see below).
3. **Check staging, then merge the release PR. That's the go-live button.**
   Everything in the release is already on https://eddielysen.github.io/Dirtdog/dev/,
   so check it there first. Merging the release PR into `dev` is the only step a
   person takes. Wait for the PR's Tests check to go green first (merging
   early is fine too: it then ships when they pass). After that it's automatic:
   - **Ship release** (`.github/workflows/ship.yml`) sees that `dev` has a
     version that isn't live yet and that the release PR's own Tests run
     passed. It merges `dev` into `main` ("Release vX.Y.Z") and starts
     **Deploy to GitHub Pages**. It doesn't wait for a second test run on
     `dev`: every feature PR was already tested, and the release PR only
     changes the version and the notes.
   - The deploy publishes the live site, tags `vX.Y.Z` and creates the GitHub
     release with that version's patch notes.

   Players have it a minute or two after the merge. If the release PR's tests
   fail, nothing ships. Fix it on `dev` with a normal PR; the release PR
   refreshes, its tests run again, and a green run ships it (so does a later
   green Tests run on `dev`).

Ordinary pushes to `dev` don't change the version, so they never reach `main`
on their own. Nobody needs to open a `dev` → `main` PR. If Ship release fails
because `main` has a commit that conflicts with `dev` (someone changed `main`
directly), open a `dev` → `main` PR, fix the conflict and merge it. The deploy
still tags and releases. Pushes to `main` that don't change the version still
deploy, but make no new release. To ship again without a new commit, run
Actions → Ship release → Run workflow.

## Version numbers

- **patch** (0.2.0 → 0.2.1): fixes and small tweaks
- **minor** (0.2.0 → 0.3.0): new things to do
- **major** (0.x → 1.0.0): a big release

The game shows `v0.2.0` on the title screen; the deployed copies add the commit
they were built from (`v0.2.0 · build 1a2b3c4`), so a screenshot tells you
exactly which build a player had.

## Files

| File | What it is |
|---|---|
| `.changeset/*.md` | Patch notes waiting for the next release |
| `.changeset/config.json` | Changesets settings (base branch `dev`) |
| `CHANGELOG.md` | Every release's notes. Changesets writes new entries; older ones can be edited by hand |
| `.github/workflows/release-pr.yml` | Keeps the release PR up to date and starts its Tests run |
| `.github/workflows/ship.yml` | When the release PR is merged and its tests passed, merges the new version into `main` and starts the deploy |
| `tools/release/changelog.mjs` | Keeps commit hashes out of the notes |
| `tools/release/sync.mjs` | Builds `js/data/patch-notes.js` and `patch-notes/index.html` from `CHANGELOG.md`. Run it after editing `CHANGELOG.md` by hand (`npm run release:notes`) |
| `tools/pages/` | The header and styles the patch notes page shares with the wiki. After changing them, regenerate both pages (`tools/pages/README.md`) |
| `js/ui/patch-notes.js` | The title screen version line and the in-game patch notes |
| `tests/test_release_patch_notes.py` | Fails if the generated files don't match `CHANGELOG.md` |

## One-time repo setting

Settings → Actions → General → Workflow permissions → tick **Allow GitHub
Actions to create and approve pull requests** → Save. Without it the release
PR workflow fails with "GitHub Actions is not permitted to create or approve
pull requests".

PRs opened by a workflow don't start other workflows, so the PR's own
`pull_request` runs sit at "approval required"; ignore them. The release PR
workflow starts Tests on the branch with `gh workflow run` instead, and that's
the check Ship release looks for. For the same reason Ship release starts the
deploy with `gh workflow run`: its push to `main` wouldn't start it by itself.
If you protect `main` with a ruleset, add GitHub Actions to its bypass list, or
Ship release can't push. It only touches the version, the notes and the
generated patch notes files.
