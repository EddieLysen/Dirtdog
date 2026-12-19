# Cloud saves: Firebase setup

Saves live in Firestore under each player's Google account. A copy of the game with
no Firebase config keeps using localStorage. What a save contains: [save-format.md](save-format.md).

Live and dev share one Firebase project for now (`gutter-glory-9fab9`). The game picks its
config and its player collection by URL, so a dev build never reads or writes a live save:

| Copy | URL | Config in `js/core/cloud.js` | Player collection |
| --- | --- | --- | --- |
| Live | https://eddielysen.github.io/Dirtdog/ | `CONFIGS.live` | `players/` |
| Dev  | https://eddielysen.github.io/Dirtdog/dev/ | `CONFIGS.dev` | `dev_players/` |

Both slots point at the same `SHARED` config. To split them later, create a second project
(steps below), put its config in `CONFIGS.live`, and copy `players/` across.

Cloud saves turn on only over https (GitHub Pages), or on localhost when the emulators are
set up (`window.__fbEmu`), so local test runs never reach the real project.

## One-time setup (per project, about 10 minutes each)

1. https://console.firebase.google.com → **Create a project** (e.g. `gutter-glory-live`, `gutter-glory-dev`). Analytics is optional.
2. **Build → Authentication → Get started → Sign-in method → Google → Enable.** Pick a support email.
3. **Authentication → Settings → Authorized domains → Add domain:** `eddielysen.github.io`.
4. **Build → Firestore Database → Create database**, Standard edition, production mode, a US location (e.g. `nam5`).
5. **Project settings → General → Your apps → Web (`</>`)**, register an app (no Hosting). Copy the `firebaseConfig` object.
6. Paste it into `js/core/cloud.js` as `CONFIGS.live` or `CONFIGS.dev`. The web config is public by design; the rules below are what protect saves.
7. Deploy the rules and index settings from the repo root:

   ```
   npm i -g firebase-tools
   firebase login
   firebase deploy --only firestore --project <project-id>
   ```

   Rules aren't deployed by the site workflow. Deploy them whenever `firestore.rules`
   changes, before the game code that needs them reaches `dev` or `main`.

8. Optional: **Usage and billing → Details & settings** and set a budget alert if you ever move to the Blaze plan.

## Admins

Admins get the dev tools (`js/dev/`: the Dev panel and `window.__dev`) right after they
sign in on `/dev/` staging. On the live site admins play like everyone else (no DEV badge, no
panel, no sandbox) unless the address ends in `?dev=1`, e.g.
https://eddielysen.github.io/Dirtdog/?dev=1. The parameter only matters for whitelisted admins
(`devWanted()` in `js/test-hook.js`, checked in `afterSignIn` in `js/main.js`). Players never
download those files.

Whitelist a Google account in **Firestore Database → Data** of each project:

1. Start a collection named `admins` (first time only).
2. Add a document whose **Document ID** is the account's Gmail address in lowercase,
   for example `rusty@gmail.com`. Its fields don't matter; add `name: "Rusty"` to keep track.
3. That person reloads the game and signs in. The DEV badge appears in the bottom-left;
   press the backtick key (`` ` ``) to open the panel.

A document named with the account's uid (Authentication → Users) works too. Remove the
document to take access away. The rules check the whitelist on every admin read and write,
so the client can't fake it.

What admins can do, all enforced by `firestore.rules`:

- Play scenarios and edit state in `players/{uid}/saves/sandbox`. The real save (`main`) is never written while the tools are in use; reload the page to go back to it.
- Save and load shared snapshots in `devSnapshots/` (every admin sees them).
- Read, never write, any player's profile and saves, to load a player's game into the sandbox and reproduce a bug (Players tab, by email).
- Tune balance numbers without a deploy: the title screen shows admins an **Admin** button (on live and /dev/, no `?dev=1` needed) that opens the balance settings page (`js/ui/admin.js`). Each setting is a card that says what it changes in the game, how the number works, and previews what a value means for a player as you type (help text lives in `TUNE_INFO` in `js/ui/admin.js`; give any newly tunable number an entry there). The Dev panel's Balance tab shows the same editor. See below.

## Balance overrides (remote config)

Defaults for the balance numbers stay in code (`BAL` in `js/data/balance.js`, `STRAINS` in `js/data/items.js`). Firestore holds only the ones an admin changed, in `config/live` (the live game) and `config/dev` (staging): `{ overrides: { "BAL.casinoFee": 0.1, "STRAINS.kush.base": 40 }, rev, by, updatedAt, note }`. Keys are the same paths the sim's `--set` takes (`tools/sim`), so a change can be swept in the sim first.

- Anyone can read the two docs; only admins can write them, and `rev` must go up by exactly one, so a stale page can't undo another admin's save.
- Every save also writes `config/{env}/log/{rev}` (the full overrides, who, note and the changed keys). Log entries can't be changed or deleted. To roll back, load an old revision on the Admin page and save it as a new one.
- The game reads its copy's doc once in `Cloud.init()` (4 s timeout) and `applyTuning()` (`js/data/tuning.js`) applies it before any game starts. Nothing changes mid-session; players get a change on their next load. A missing doc, an unknown key, or a value that isn't a number (or list of numbers, where the default is one) is ignored and the default stays. Saves aren't affected: they store balances, not prices.
- Only numbers and lists of numbers under `BAL` and `STRAINS` can be overridden, and only where the default exists. To make something else tunable, move its number into `BAL`.

## How it works

Paths below are for live; dev uses `dev_players/` in their place.

- `save()` writes `players/{uid}/saves/main` (the save as a JSON string, `rev`, `day`, `updatedAt`). The rules only accept `rev` one higher than the stored one, so a device that missed a newer save can't overwrite it.
- When a save is refused, the game reads the stored `rev` to find out why. If another device saved first, saving pauses ("Game open somewhere else") and this device's progress is written to the backup save. If this device's `rev` had run ahead after an earlier failed write, it catches up and saves again. If the rules refused the save itself (for example over 900 KB), the player sees a message and play goes on.
- `players/{uid}/saves/prev` is the backup save (the old game on Start over or Continue, the one not picked during import, or the losing save in a conflict).
- `players/{uid}` holds email, name, UI settings and `activeDevice`. Opening the game on another device or tab claims it; the first one pauses saving and shows "Game open somewhere else".
- The Firestore SDK keeps an offline copy in the browser, so saves made without signal upload when the connection returns.
- On first sign-in, a save left in localStorage from before cloud saves is moved into the account (the player picks if both exist), then the localStorage keys are removed.

## Testing

- `tests/test_save_cloud.py` runs the cloud flow against a fake `Cloud` object; it's part of `tests/run_all.py`.
- `tests/cloud-emu/` runs the real `cloud.js` and `firestore.rules` against the Firebase emulators in Node (`npm install && npm test` there; needs Java 21+). It covers dev and live collections, conflicts, a drifted `rev`, a refused save and signed-out reads. Run it after changing `cloud.js` or the rules.
- In a browser against the emulators: `firebase emulators:start --only auth,firestore --project demo-g2g` (firebase-tools 15+ needs Java 25), then load the game on `http://localhost` with a `demo-g2g` config and `window.__fbEmu={auth:'http://127.0.0.1:9099',fs:8080}` set before the page loads.

## Guest play

On the hosted game a signed-out player sees "Play as guest" next to "Sign in with Google". A guest game is never written anywhere: `save()`, `storeBackup()` and `uiSave()` do nothing while `GUEST` is true (`js/state/state.js`, `js/ui/guest.js`). Signing in mid-game (the on-screen reminder) calls the same `Cloud.signIn()` and `Cloud.load()` as the title screen, then saves the running game; if the account already has a save the player picks one and the other goes to the backup slot. A redirect sign-in reloads the page, so the running game is parked in this tab's `sessionStorage` under `g2g_guest` and offered back after sign-in. Nothing in `js/core/cloud.js` or `firestore.rules` changed for this.
