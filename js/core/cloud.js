// =================== CLOUD SAVES (Firebase Auth + Firestore) ===================
// Saves live in Firestore under the player's Google account, so a game carries
// across devices. The game only talks to window.Cloud. When there is no Firebase
// config for this copy of the game, or the page is opened from file:// (tests,
// wiki export), Cloud.enabled is false and the game keeps its old localStorage saves.
// Setup and the web configs: docs/firebase-setup.md.
window.Cloud =
  window.Cloud ||
  (() => {
    const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
    // Firebase web configs are public by design: access is controlled by firestore.rules.
    // Live and dev share one Firebase project for now. Their players are kept apart by
    // collection (players/ for live, dev_players/ for dev), so a dev build never touches a
    // live save. To split them later, give live its own project here.
    const SHARED = {
      apiKey: 'AIzaSyCs-K65FYj4sPlhtAqQDpCOwB4OerwsW28',
      authDomain: 'gutter-glory-9fab9.firebaseapp.com',
      projectId: 'gutter-glory-9fab9',
      storageBucket: 'gutter-glory-9fab9.firebasestorage.app',
      messagingSenderId: '966997292001',
      appId: '1:966997292001:web:381ef1b65512ed55a718a0',
    };
    const CONFIGS = {
      live: SHARED, // https://eddielysen.github.io/Dirtdog/
      dev: SHARED, // https://eddielysen.github.io/Dirtdog/dev/
    };
    const env = /\/dev\//.test(location.pathname) ? 'dev' : 'live';
    const cfg = CONFIGS[env];
    // localhost only with the Firebase emulators, so local test runs never reach the real project.
    const served =
      location.protocol === 'https:' ||
      (!!window.__fbEmu && (location.hostname === 'localhost' || location.hostname === '127.0.0.1'));
    if (!cfg || !served) return { enabled: false, env };

    const PLAYERS = env === 'dev' ? 'dev_players' : 'players';
    const device = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)) + '';
    let A,
      F,
      auth,
      db,
      user = null,
      rev = 0,
      locked = false,
      pending = 0,
      unsub = null,
      last = null, // the newest save handed to save(), kept for a retry or the backup
      checking = null,
      gen = 0; // goes up whenever rev is reset, so refusals of writes sent before that are ignored
    const C = {
      enabled: true,
      env,
      get user() {
        return user;
      },
      get locked() {
        return locked;
      },
      onTakeover: null,
      onConflict: null,
      onError: null,
      onStatus: null,
      config: null, // this copy's balance overrides doc, read at init (see js/data/tuning.js)
    };
    const status = () => {
      if (C.onStatus)
        C.onStatus(
          locked ? 'paused' : pending ? (navigator.onLine === false ? 'offline' : 'saving') : 'saved',
        );
    };
    addEventListener('online', status);
    addEventListener('offline', status);
    const refs = () => ({
      me: F.doc(db, PLAYERS, user.uid),
      main: F.doc(db, PLAYERS, user.uid, 'saves', 'main'),
      prev: F.doc(db, PLAYERS, user.uid, 'saves', 'prev'),
    });
    const track = (p) => {
      pending++;
      status();
      return p.then(
        () => {
          pending--;
          status();
        },
        (e) => {
          pending--;
          status();
          throw e;
        },
      );
    };

    // Load the SDK, finish any sign-in redirect, and resolve with the signed-in user (or null).
    C.init = async () => {
      const [app, a, f] = await Promise.all([
        import(SDK + 'firebase-app.js'),
        import(SDK + 'firebase-auth.js'),
        import(SDK + 'firebase-firestore.js'),
      ]);
      A = a;
      F = f;
      const fa = app.initializeApp(cfg);
      auth = A.getAuth(fa);
      // The SDK keeps its own offline copy (IndexedDB), so saves made without signal sync later.
      db = F.initializeFirestore(fa, {
        localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
      });
      if (window.__fbEmu) {
        A.connectAuthEmulator(auth, window.__fbEmu.auth, { disableWarnings: true });
        F.connectFirestoreEmulator(db, '127.0.0.1', window.__fbEmu.fs);
      }
      // Balance overrides for this copy (config/live or config/dev), read once while sign-in finishes.
      // Public read; give up after a few seconds so a slow server never holds up the title screen.
      const cfgP = Promise.race([
        F.getDoc(F.doc(db, 'config', env)).then((d) => (d.exists() ? d.data() : null)),
        new Promise((r) => setTimeout(() => r(null), 4000)),
      ]).catch(() => null);
      try {
        await A.getRedirectResult(auth);
      } catch (e) {}
      user = await new Promise((r) => {
        const u = A.onAuthStateChanged(auth, (x) => {
          u();
          r(x);
        });
      });
      C.config = await cfgP;
      return user;
    };
    // Popup first; phones that block popups fall back to a full-page redirect.
    C.signIn = async () => {
      const p = new A.GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account' });
      // Emulator tests sign in with a fake Google token (the popup needs apis.google.com).
      if (window.__fbEmu && window.__fbEmu.google) {
        await A.signInWithCredential(
          auth,
          A.GoogleAuthProvider.credential(JSON.stringify(window.__fbEmu.google)),
        );
        user = auth.currentUser;
        return user;
      }
      try {
        await A.signInWithPopup(auth, p);
      } catch (e) {
        if (
          e &&
          (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')
        )
          return A.signInWithRedirect(auth, p);
        throw e;
      }
      user = auth.currentUser;
      return user;
    };
    C.signOut = async () => {
      if (unsub) unsub();
      await A.signOut(auth);
      user = null;
    };
    // Read the save and settings, then claim this device as the one playing.
    C.load = async () => {
      const r = refs();
      const get = async (d) => {
        try {
          return await F.getDocFromServer(d);
        } catch (e) {
          return await F.getDoc(d);
        }
      };
      const [ms, me] = await Promise.all([get(r.main), get(r.me)]);
      const m = ms.exists() ? ms.data() : null;
      rev = (m && m.rev) || 0;
      gen++;
      track(
        F.setDoc(
          r.me,
          {
            email: user.email || null,
            name: user.displayName || null,
            lastSeen: F.serverTimestamp(),
            activeDevice: device,
          },
          { merge: true },
        ),
      ).catch(() => {});
      if (unsub) unsub();
      unsub = F.onSnapshot(r.me, (d) => {
        const a = d.data() && d.data().activeDevice;
        if (a && a !== device && !d.metadata.hasPendingWrites && !locked) {
          locked = true;
          status();
          if (C.onTakeover) C.onTakeover();
        }
      });
      return {
        save: m && typeof m.data === 'string' ? m.data : null,
        day: (m && m.day) || 0,
        ui: (me.exists() && me.data().ui) || null,
      };
    };
    // One write per save. rev must go up by one (firestore.rules), so a device that
    // missed a newer save from elsewhere is refused instead of overwriting it.
    // rev counts ahead of the server so saves queued offline go up in order.
    const saveMain = (text, day) => {
      if (locked || !user) return Promise.resolve(false);
      last = { text, day: day | 0 };
      const r = ++rev,
        g = gen;
      return track(
        F.setDoc(refs().main, { data: text, rev: r, day: day | 0, updatedAt: F.serverTimestamp() }),
      ).then(
        () => true,
        (e) => (e && e.code === 'permission-denied' && g === gen ? refused(r) : false),
      );
    };
    // A write was refused. Ask the server why: either another device saved first
    // (a real conflict), or this write broke a rule and rev drifted ahead of the server.
    const refused = (r) => {
      if (locked) return Promise.resolve(false);
      if (!checking)
        // Let the other queued saves finish first: until then the SDK shows them in what it reads.
        checking = F.waitForPendingWrites(db)
          .catch(() => {})
          .then(() => F.getDocFromServer(refs().main))
          .then(
            (d) => (d.metadata.hasPendingWrites ? null : d.exists() ? d.data().rev || 0 : 0),
            () => null,
          )
          .then((srv) => {
            checking = null;
            if (locked) return false;
            // Another device's save is newer than ours, or we can't tell: stop saving here,
            // and keep this device's progress as the backup save so nothing is thrown away.
            if (srv === null || srv >= r) {
              const keep = last;
              const b = keep ? C.backup(keep.text, keep.day) : Promise.resolve();
              locked = true;
              status();
              if (C.onConflict) C.onConflict();
              return b.then(() => false);
            }
            const drifted = srv < r - 1;
            rev = srv;
            gen++;
            // This exact save was refused (too big, or a bad field): report it and carry on.
            if (!drifted) {
              if (C.onError) C.onError('refused');
              return false;
            }
            // rev had run ahead after an earlier failed write: save the newest state again.
            return last ? saveMain(last.text, last.day) : false;
          });
      return checking;
    };
    C.save = saveMain;
    C.backup = (text, day) =>
      user && !locked
        ? track(F.setDoc(refs().prev, { data: text, day: day | 0, updatedAt: F.serverTimestamp() })).catch(
            () => {},
          )
        : Promise.resolve();
    C.saveUI = (ui) => {
      if (user && !locked) track(F.setDoc(refs().me, { ui }, { merge: true })).catch(() => {});
    };
    C.deleteAll = async () => {
      const r = refs();
      if (unsub) unsub();
      await Promise.all([F.deleteDoc(r.main), F.deleteDoc(r.prev)]);
      await F.deleteDoc(r.me);
    };

    // ---- Admin tools (js/dev/dev.js). Admins are whitelisted by Google account in Firestore:
    // admins/{email} (lowercase) or admins/{uid}. firestore.rules enforce everything below; the
    // client check only decides whether to load the tools.
    let admin = null,
      slot = 'main';
    C.isAdmin = async () => {
      if (admin !== null) return admin;
      if (!user) return false;
      const ids = [user.uid];
      if (user.email && user.emailVerified !== false) ids.push(user.email.toLowerCase());
      for (const id of ids) {
        try {
          if ((await F.getDoc(F.doc(db, 'admins', id))).exists()) return (admin = true);
        } catch (e) {}
      }
      return (admin = false);
    };
    // Dev-tool games save to players/{uid}/saves/sandbox instead of main, so an admin's real
    // character is never touched. Reloading the page goes back to the real save.
    C.useSandbox = () => {
      if (!admin) return false;
      slot = 'sandbox';
      return true;
    };
    Object.defineProperty(C, 'slot', { get: () => slot });
    const mainSave = C.save;
    C.save = (text, day) => {
      if (slot === 'main') return mainSave(text, day);
      if (!user || locked) return Promise.resolve(false);
      return track(
        F.setDoc(F.doc(db, PLAYERS, user.uid, 'saves', 'sandbox'), {
          data: text,
          day: day | 0,
          updatedAt: F.serverTimestamp(),
        }),
      ).then(
        () => true,
        () => false,
      );
    };
    C.dev = {
      snapList: async () => {
        const q = await F.getDocs(
          F.query(F.collection(db, 'devSnapshots'), F.orderBy('updatedAt', 'desc'), F.limit(100)),
        );
        return q.docs.map((d) => ({ id: d.id, ...d.data(), data: undefined }));
      },
      snapGet: async (id) => {
        const d = await F.getDoc(F.doc(db, 'devSnapshots', id));
        return d.exists() ? d.data() : null;
      },
      snapPut: (id, o) =>
        track(
          F.setDoc(F.doc(db, 'devSnapshots', id), {
            name: o.name,
            data: o.data,
            day: o.day | 0,
            where: o.where || '',
            by: user.email,
            updatedAt: F.serverTimestamp(),
          }),
        ),
      snapDel: (id) => F.deleteDoc(F.doc(db, 'devSnapshots', id)),
      // Balance overrides (js/data/tuning.js): config/{live|dev} holds { overrides, rev, by, updatedAt,
      // note }, and every change is also written to config/{env}/log/{rev} for history and rollback.
      configGet: async (which = env) => {
        const d = await F.getDoc(F.doc(db, 'config', which));
        return d.exists() ? d.data() : { overrides: {}, rev: 0 };
      },
      // Writes the whole overrides map as revision rev (the doc's current rev + 1). The rules refuse
      // it if someone else saved in between, so a stale page can't undo another admin's change.
      configPut: async (which, overrides, rev, note, changed) => {
        const b = F.writeBatch(db),
          at = F.serverTimestamp(),
          by = user.email;
        note = String(note || '').slice(0, 300);
        b.set(F.doc(db, 'config', which), { overrides, rev, by, updatedAt: at, note });
        b.set(F.doc(db, 'config', which, 'log', String(rev).padStart(6, '0')), {
          overrides,
          rev,
          by,
          at,
          note,
          changed: changed || [],
        });
        await track(b.commit());
      },
      configLog: async (which = env, n = 30) => {
        const q = await F.getDocs(
          F.query(F.collection(db, 'config', which, 'log'), F.orderBy('rev', 'desc'), F.limit(n)),
        );
        return q.docs.map((d) => d.data());
      },
      // A player's save, by Google email (as stored on their profile) or uid. Read-only.
      // Looks at live players first, then dev testers (dev_players), from either copy.
      playerSave: async (who, which = 'main') => {
        for (const col of ['players', 'dev_players']) {
          let uid = who;
          if (String(who).includes('@')) {
            const q = await F.getDocs(
              F.query(F.collection(db, col), F.where('email', '==', who), F.limit(1)),
            );
            if (q.empty) continue;
            uid = q.docs[0].id;
          }
          const d = await F.getDoc(F.doc(db, col, uid, 'saves', which));
          // An email match settles which copy it is; a bare uid falls through to dev if live has none.
          if (d.exists() || String(who).includes('@') || col === 'dev_players')
            return d.exists() ? { uid, ...d.data() } : { uid, data: null };
        }
        return null;
      },
    };
    return C;
  })();
