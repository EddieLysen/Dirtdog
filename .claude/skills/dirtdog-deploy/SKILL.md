---
name: dirtdog-deploy
description: Use when shipping a Dirtdogs change - branching, opening a PR into dev, checking the staging copy at /Dirtdog/dev/, cutting a versioned release with patch notes from dev to main, redeploying, rolling back, or fixing a failed Pages deploy.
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
rebuild the wiki if game data changed, and add a test for any new system. If the change is
player-visible, add its patch-notes entry (step 3).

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

Only release what has been checked on staging. Players see a `main` merge in a minute or two.

> **Placeholder:** the version number and patch-notes format are being built in a separate
> change ("Add versioning and patch notes"). Until it lands, a release is: open a PR from `dev`
> to `main` titled `Release: <summary>` and list the player-facing changes in its body. When
> that change lands, replace this block with its exact steps (where the version lives, where
> changeset / patch-notes files go, and how to bump and publish them).

1. Open (or update) the release PR: `gh pr create --base main --head dev --title "Release vX.Y.Z"`.
   Only one release PR at a time; if one is open, update its title and body instead.
2. Body: the version, the patch notes for players, and the list of PRs it includes.
3. Tests must pass on the release PR. A person (Rusty or Eddie) merges it; Claude never merges
   into `main`.
4. After the deploy run is green, open https://eddielysen.github.io/Dirtdog/ and check the game
   loads, an existing save continues, and the wiki at /wiki/ opens.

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
