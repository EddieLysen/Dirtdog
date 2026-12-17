# Cloud saves: Firebase setup

Saves live in Firestore under each player's Google account. Until a copy of the
game has a Firebase config, it keeps using localStorage exactly as before, so
nothing changes for players until the steps below are done.

The game picks its config by URL:

| Copy | URL | Config slot in `index.html` |
| --- | --- | --- |
| Live | https://eddielysen.github.io/Dirtdog/ | `CONFIGS.live` |
| Dev  | https://eddielysen.github.io/Dirtdog/dev/ | `CONFIGS.dev` |

For now one Firebase project, `gutter-glory-9fab9`, serves both copies (Rusty's choice). It is in `CONFIGS.dev`; `CONFIGS.live` is still empty, so the live site has no sign-in yet. When live gets the same config, dev and live share the same `players/{uid}` saves, so a dev build can overwrite a live save. Two projects would remove that risk.

## One-time setup (per project, about 10 minutes each)

1. https://console.firebase.google.com → **Create a project** (e.g. `gutter-glory-live`, `gutter-glory-dev`). Analytics is optional.
2. **Build → Authentication → Get started → Sign-in method → Google → Enable.** Pick a support email.
3. **Authentication → Settings → Authorized domains → Add domain:** `eddielysen.github.io`.
4. **Build → Firestore Database → Create database**, Standard edition, production mode, a US location (e.g. `nam5`).
5. **Project settings → General → Your apps → Web (`</>`)**, register an app (no Hosting). Copy the `firebaseConfig` object.
6. Paste it into `index.html`, in the CLOUD SAVES script, as `CONFIGS.live` or `CONFIGS.dev`. The web config is public by design; the rules below are what protect saves.
7. Deploy the rules and index settings from the repo root:

   ```
   npm i -g firebase-tools
   firebase login
   firebase deploy --only firestore --project <project-id>
   ```

8. Optional: **Usage and billing → Details & settings** and set a budget alert if you ever move to the Blaze plan.

## Admins

Admins get the dev tools (`js/dev/`: the Dev panel and `window.__dev`) right after they
sign in, on the live site and on `/dev/`. Players never download those files.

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

## How it works

- `save()` writes `players/{uid}/saves/main` (the save as a JSON string, `rev`, `day`, `updatedAt`). The rules only accept `rev` one higher than the stored one, so a device that missed a newer save can't overwrite it.
- `players/{uid}/saves/prev` is the backup save (the old game on Start over or Continue, or the one not picked during import).
- `players/{uid}` holds email, name, UI settings and `activeDevice`. Opening the game on another device or tab claims it; the first one pauses saving and shows "Game open somewhere else".
- The Firestore SDK keeps an offline copy in the browser, so saves made without signal upload when the connection returns.
- On first sign-in, a save left in localStorage from before cloud saves is moved into the account (the player picks if both exist), then the localStorage keys are removed.

## Testing

- `tests/test_save_cloud.py` runs the cloud flow against a fake `Cloud` object; it's part of `tests/run_all.py`.
- End to end against the Firebase emulators: `firebase emulators:start --only auth,firestore --project demo-g2g` (needs Java 21+; firebase-tools 15+ needs Java 25), then load the game on `http://localhost` with a `demo-g2g` config and `window.__fbEmu={auth:'http://127.0.0.1:9099',fs:8080}` set before the page loads.
