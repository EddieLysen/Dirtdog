---
name: dirtdog-deploy
description: Use when shipping a Dirtdogs change - branching, opening a PR into dev, checking the staging copy at /Dirtdog/dev/, adding a changeset, cutting a versioned release with patch notes (merging the release PR ships it to main), redeploying, rolling back, or fixing a failed Pages deploy.
---

# Shipping Dirtdogs

```
feature branch ──PR──▶ dev ──auto──▶ staging  https://eddielysen.github.io/Dirtdog/dev/
                        │
                        └──merge release PR (version + patch notes, its tests green) ──▶ auto: dev → main ──▶ live  https://eddielysen.github.io/Dirtdog/
```

`dev` is the integration branch and is treated as deployed: anything merged there is public at
`/dev/` within a couple of minutes (not secret, just unlisted). `main` is what players get.
Never push or commit straight to `main` or `dev`; everything goes through a PR.

## 1. Make the change on a branch from dev

```bash
git fetch origin dev
git checkout -b <short-topic> origin/dev     # Claude cloud sessions use the claude/... branch they were given
```

Then follow "After every code change" in `CLAUDE.md`: Prettier, `npm run lint`, `python tests/run_all.py`,
rebuild the wiki if game data changed, and add a test for any new system. If players will
notice the change, add a changeset (step 4).

## 2. PR into dev, merge, check staging

1. Push and open a PR with **base `dev`** (never `main`):
   `gh pr create --base dev --title "..." --body "..."`
   Say what changed, how it was tested, and anything to check on staging.
2. The **Tests** workflow runs the full suite on the PR. Wait for it to pass. If a test flakes
   (`test_story_act2` has fixed waits), re-run the failed job once; if it fails again, it's real.
3. Merge into `dev`. Claude may merge its own PRs into `dev` once tests pass. If GitHub says
   the branch is out of date or has conflicts, merge `origin/dev` into the branch, fix, re-test, push.
4. The merge triggers **Deploy to GitHub Pages**. When it's green, open
   https://eddielysen.github.io/Dirtdog/dev/ (tab title starts with `[DEV]`), hard-refresh, and
   check the change. Staging has its own saves (`g2g_dev_*` keys) and uses Google sign-in;
   admins can jump straight to the right state with the Dev panel (`dirtdog-admin` skill).

## 3. Patch notes (changesets) and releases

Full details: `docs/releasing.md`. The version lives in `package.json` (`"version"`), the notes in
`CHANGELOG.md`, managed with Changesets. npm is only for the release tools and the lint check; the game has no build step.

**Every player-facing PR into dev** adds a changeset (one patch note). People run
`npm ci` once, then `npx changeset` and answer its prompts. Claude can't answer interactive
prompts, so it writes the file directly, named for the change:

```markdown
<!-- .changeset/night-fishing-eels.md -->
---
"dirtdogs": minor
---

Fishing at night now catches eels at the pier, and the Kingfisher rod lands them more often.
```

- The package name is always `"dirtdogs"`. Bump: **patch** for fixes and small tweaks,
  **minor** for new things to do (a system, a district, a side story), **major** only for a big
  release (a new act, a save reset) and only when a person asks for it.
- Write for players, in a sentence or two: what changed in the game, in game words. No file
  names, function names, PR numbers or "refactor". The text is copied word for word into
  `CHANGELOG.md`, the in-game patch notes and `/patch-notes/`.
- One changeset per player-visible change; a PR with two unrelated changes can add two files.
  Fixing a change that hasn't been released yet: edit its existing `.changeset/*.md` instead
  of adding another.
- No changeset for changes players won't see (tests, tools, docs, refactors). The **Changeset**
  check only warns; say in the PR body why there's none.
- Never edit `package.json`'s version, `CHANGELOG.md`'s new entries, `js/data/patch-notes.js` or
  `patch-notes/` by hand; the release PR does that. `tests/test_release_patch_notes.py` fails if the generated
  files don't match `CHANGELOG.md`. To reword an already-released note, edit `CHANGELOG.md` and
  run `npm run release:notes`.

**Cutting a release** (no manual version bump):

1. On every push to `dev`, `release-pr.yml` keeps a PR "Release the next version (patch notes)"
   open against `dev`. It bumps `package.json`, writes the dated `CHANGELOG.md` entry and
   regenerates `js/data/patch-notes.js` and `patch-notes/index.html`.
   The PR's branch is always `changeset-release/dev`. The bot updates whichever PR has that
   branch, including one a person opened by hand (PR 24 was), and rebuilds the branch from
   `dev` on every push to `dev`.
2. Read its notes. **Don't commit to `changeset-release/dev`**: the next push to `dev` wipes it.
   To reword an unreleased note, edit its `.changeset/*.md` in a normal PR into `dev`; the
   bot then refreshes the release PR. If the release PR is missing after a push to `dev`, check
   the Release PR run in Actions ("not permitted to create or approve pull requests" means the
   repo setting below is off; re-run with `gh workflow run release-pr.yml --ref dev`).
3. **Merging the release PR is the go-live step**, so check staging first: everything in it is
   already on https://eddielysen.github.io/Dirtdog/dev/. A person (Rusty or Eddie) merges it.
   Claude merges it only when a person asks in so many words, because it ships to players.
   GitHub doesn't start workflows for bot-made PRs (their `pull_request` runs sit at "approval
   required"), so `release-pr.yml` starts **Tests** on `changeset-release/dev` itself; that
   check shows on the PR. The PR only touches the version, `CHANGELOG.md`, `.changeset/` and the
   generated notes.
4. After the merge it's automatic. Nobody opens a `dev` → `main` PR:
   - **Ship release** (`.github/workflows/ship.yml`, on the `dev` push that changes
     `package.json`) sees that `dev`'s version isn't live yet and that the release PR's Tests run
     passed. It doesn't wait for a second test run on `dev`. It merges `dev` into `main`
     ("Release vX.Y.Z") and runs
     **Deploy to GitHub Pages** (`gh workflow run`, because a push made with the workflow token
     doesn't start other workflows).
   - The deploy publishes live, tags `vX.Y.Z` and creates the GitHub release.
5. A couple of minutes later, check https://eddielysen.github.io/Dirtdog/: the game loads, an existing
   save continues, the new version shows on the title screen, and /wiki/ and /patch-notes/
   open. Also check that the release exists under GitHub → Releases.

If something goes wrong:
- **The release PR's tests fail (or are still running) at the merge:** nothing ships yet. If
  they were still running, it ships when they pass. If they failed, fix it with a normal PR
  into `dev`; the refreshed release PR's green run, or any green Tests run on `dev`, ships it
  (Ship release checks "is dev's version live?", not "was this the release merge?").
- **Ship release says dev doesn't merge cleanly into main:** someone changed `main` directly.
  Open a `dev` → `main` PR, fix the conflict, and have a person merge it. The deploy still tags
  and releases.
- **Deploy fails with an artifact error** ("No artifacts named github-pages" or "Multiple
  artifacts"): that's a GitHub hiccup. Start a fresh run with
  `gh workflow run deploy-pages.yml --ref main`. Don't use "Re-run failed jobs", because that
  leaves two artifacts and fails again.
- **Ship it again by hand:** Actions → Ship release → Run workflow
  (`gh workflow run ship.yml --ref dev`).

For an urgent fix, ship it as a patch release: a PR into `dev` with a patch changeset, then
merge the refreshed release PR. Don't push to `main` directly. One-time repo setting: Settings → Actions → General → "Allow GitHub Actions to
create and approve pull requests".

## Redeploy, roll back, troubleshoot

- **Redeploy without a commit:** Actions → Deploy to GitHub Pages → Run workflow
  (`gh workflow run deploy-pages.yml`). Every deploy publishes both `main` and `dev`.
- **Roll back live:** revert the release merge on a branch and PR it into `main`
  (`git revert -m 1 <merge-sha>`), then bring the revert into `dev` too. Don't force-push `main`.
- **/dev/ is a 404 but live works:** the last deploy published without staging. Its
  "Stage dev site at /dev/" step shows as skipped when "Check for dev branch" couldn't reach
  GitHub; that check now retries and fails the deploy instead. Redeploy (above) to bring /dev/ back.
- **"Branch dev is not allowed to deploy to github-pages":** the repo setting in
  `docs/deploy-setup.md` step 2 is missing (repo admin only).
- **Dev build fails with "still uses the live save key":** a storage key isn't written as
  `'g2g_...'` in single quotes. Fix the key so the workflow can rename it.
- **Players see old files:** every css/js link gets `?v=<commit>` and `sw.js` gets the build
  stamp at deploy; check the new file is linked in `index.html` (`test_file_layout` test).

## Never

- Rename the repo, move the game out of the repo root, or change the save key: saves are tied to
  that address and every player would lose progress.
- Merge the release PR, merge into `main`, or deploy `firestore.rules`, without the person's go-ahead. Rules hit the one
  shared Firebase project, dev and live together (`dirtdog-admin` skill).
