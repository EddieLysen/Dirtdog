# Deploy setup: live and staging

One GitHub Pages site serves two copies of the game. This works on a free GitHub account as long as the repo stays public (free accounts can only publish Pages from public repos).

| Branch | URL | Who it's for |
|---|---|---|
| `main` | https://eddielysen.github.io/Dirtdog/ | Players |
| `dev` | https://eddielysen.github.io/Dirtdog/dev/ | Testing before release |

Every push to either branch rebuilds the whole site from the latest `main` and `dev`. The staging copy has `[DEV]` in its tab title and keeps its saves under separate keys (`g2g_dev_save`), so testing never touches a player's save, including your own.

Staging is not private: anyone who guesses `/dev/` can open it. Pages on a free account can't be password-protected.

## One-time repo settings

You need admin access to the repo for these.

1. **Create the `dev` branch** from `main` (after this change is merged):
   on GitHub, open the branch dropdown on the Code tab, type `dev`, and pick "Create branch dev from main".
2. **Let `dev` deploy to Pages.** Settings → Environments → `github-pages` → Deployment branches and tags → Add deployment branch or tag rule → type `dev` → Add rule. Keep the existing `main` rule.
   Without this, pushes to `dev` fail with "Branch dev is not allowed to deploy to github-pages due to environment protection rules".
3. **Check the Pages source.** Settings → Pages → Build and deployment → Source should be **GitHub Actions**.
4. **Let workflows open the release PR.** Settings → Actions → General → Workflow permissions → tick "Allow GitHub Actions to create and approve pull requests". See `releasing.md`.
5. **Optional, recommended: protect `main`.** Settings → Rules → Rulesets → New branch ruleset, target the default branch, turn on "Block force pushes", and add **GitHub Actions** to the bypass list if you also turn on "Require a pull request before merging" (the Ship release workflow pushes the release to `main` itself). Free for public repos.

## Day-to-day flow

1. Work on `dev` (or a feature branch merged into `dev`), run the tests, rebuild the wiki, push.
2. Open https://eddielysen.github.io/Dirtdog/dev/ and check the change.
3. When it all looks right, merge the open release PR ("Release the next version (patch notes)") into `dev`. That ships it: once the release PR's tests have passed, a workflow merges `dev` into `main`, deploys live and creates the GitHub release, a couple of minutes after the merge (see `releasing.md`).

To redeploy without a new commit, use Actions → Deploy to GitHub Pages → Run workflow.
