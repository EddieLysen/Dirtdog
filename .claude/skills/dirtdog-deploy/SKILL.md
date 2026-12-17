---
name: dirtdog-deploy
description: Use when shipping a Dirtdogs change - branching, opening a PR into dev, checking the staging copy at /Dirtdog/dev/, adding a changeset, cutting a versioned release with patch notes from dev to main, redeploying, rolling back, or fixing a failed Pages deploy.
---

# Shipping Dirtdogs

```
feature branch ──PR──▶ dev ──auto──▶ staging  https://eddielysen.github.io/Dirtdog/dev/
                        │
                        └──release PR (version + patch notes)──▶ main ──auto──▶ live  https://eddielysen.github.io/Dirtdog/
```

`dev` is the integration branch and is treated as deployed: anything merged there is public at
`/dev/` within a couple of minutes (not secret, just unlisted). `main` is what players get.
Never push or commit straight to `main` or `dev`; everything goes through a PR.

## 1. Make the change on a branch from dev

```bash
git fetch origin dev
git checkout -b <short-topic> origin/dev     # Claude cloud sessions use the claude/... branch they were given
```

Then follow "After every code change" in `CLAUDE.md`: Prettier, `python tests/run_all.py`,
rebuild the wiki if game data changed, and add a test for any new system. If players will
notice the change, add a changeset (step 3).

## 2. PR into dev, merge, check staging

1. Push and open a PR with **base `dev`** (never `main`):
   `gh pr create --base dev --title "..." --body "..."`
   Say what changed, how it was tested, and anything to check on staging.
2. The **Tests** workflow runs the full suite on the PR. Wait for it to pass. If a test flakes
   (t53 has fixed waits), re-run the failed job once; if it fails again, it's real.
3. Merge into `dev`. Claude may merge its own PRs into `dev` once tests pass. If GitHub says
   the branch is out of date or has conflicts, merge `origin/dev` into the branch, fix, re-test, push.
4. The merge triggers **Deploy to GitHub Pages**. When it's green, open
   https://eddielysen.github.io/Dirtdog/dev/ (tab title starts with `[DEV]`), hard-refresh, and
   check the change. Staging has its own saves (`g2g_dev_*` keys) and uses Google sign-in;
   admins can jump straight to the right state with the Dev panel (`dirtdog-admin` skill).

## 3. Release dev to main (versioned, with patch notes)

Full details: `docs/releasing.md`. The version lives in `package.json` (`"version"`), the notes in
`CHANGELOG.md`, managed with Changesets. npm is only for release tools; the game has no build step.

**Every player-facing PR into dev** adds a changeset:

```bash
npm ci                 # once per checkout
npx changeset          # pick patch / minor / major, write 1-2 sentences for players
git add .changeset && git commit -m "Changeset: ..."
```

Write it for players ("Fishing at night now ..."), not for developers. The **Changeset** check
warns (doesn't fail) when a PR has none; skip it only for changes players can't see
(tests, docs, tooling).

**Cutting a release** (no manual version bump):

1. On every push to `dev`, `release-pr.yml` keeps a PR "Release the next version (patch notes)"
   open against `dev`. It bumps `package.json`, writes the dated `CHANGELOG.md` entry and
   regenerates `js/data/patch-notes.js` and `patch-notes/index.html`.
2. Read its notes, fix wording in `CHANGELOG.md` if needed (then `npm run release:notes`), and
   merge it into `dev`. Check the version and Patch notes on https://eddielysen.github.io/Dirtdog/dev/
   (title screen and pause menu).
3. Open the release PR from `dev` to `main`, titled `Release vX.Y.Z`, with that version's notes in
   the body: `gh pr create --base main --head dev --title "Release vX.Y.Z"`. Only one at a time;
   if one is open, update it instead.
4. Tests must pass. A person (Rusty or Eddie) merges it; Claude never merges into `main`.
5. `deploy-pages.yml` deploys live and, if `vX.Y.Z` has no tag yet, tags it and creates the GitHub
   release with that version's notes. Open https://eddielysen.github.io/Dirtdog/ and check the game
   loads, an existing save continues, the version shows on the title screen, and /wiki/ and
   /patch-notes/ open.

Never hand-edit `js/data/patch-notes.js` or `patch-notes/`; `tests/trelease.py` checks they match
`CHANGELOG.md`. One-time repo setting: Settings → Actions → General → "Allow GitHub Actions to
create and approve pull requests".

## Redeploy, roll back, troubleshoot

- **Redeploy without a commit:** Actions → Deploy to GitHub Pages → Run workflow
  (`gh workflow run deploy-pages.yml`). Every deploy publishes both `main` and `dev`.
- **Roll back live:** revert the release merge on a branch and PR it into `main`
  (`git revert -m 1 <merge-sha>`), then bring the revert into `dev` too. Don't force-push `main`.
- **"Branch dev is not allowed to deploy to github-pages":** the repo setting in
  `docs/deploy-setup.md` step 2 is missing (repo admin only).
- **Dev build fails with "still uses the live save key":** a storage key isn't written as
  `'g2g_...'` in single quotes. Fix the key so the workflow can rename it.
- **Players see old files:** every css/js link gets `?v=<commit>` and `sw.js` gets the build
  stamp at deploy; check the new file is linked in `index.html` (`tlayout` test).

## Never

- Rename the repo, move the game out of the repo root, or change the save key: saves are tied to
  that address and every player would lose progress.
- Merge into `main`, or deploy `firestore.rules`, without the person's go-ahead. Rules hit the one
  shared Firebase project, dev and live together (`dirtdog-admin` skill).
