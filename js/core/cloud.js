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
    const CONFIGS = {
      live: null, // https://eddielysen.github.io/Dirtdog/
      dev: {
        // https://eddielysen.github.io/Dirtdog/dev/
        apiKey: 'AIzaSyCs-K65FYj4sPlhtAqQDpCOwB4OerwsW28',
        authDomain: 'gutter-glory-9fab9.firebaseapp.com',
        projectId: 'gutter-glory-9fab9',
        storageBucket: 'gutter-glory-9fab9.firebasestorage.app',
        messagingSenderId: '966997292001',
        appId: '1:966997292001:web:381ef1b65512ed55a718a0',
      },
    };
    const env = /\/dev\//.test(location.pathname) ? 'dev' : 'live';
    const cfg = CONFIGS[env];
    const served =
      location.protocol === 'https:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1';
    if (!cfg || !served) return { enabled: false, env };

    const device = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)) + '';
    let A,
      F,
      auth,
      db,
      user = null,
      rev = 0,
      locked = false,
      pending = 0,
      unsub = null;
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
      onStatus: null,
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
      me: F.doc(db, 'players', user.uid),
      main: F.doc(db, 'players', user.uid, 'saves', 'main'),
      prev: F.doc(db, 'players', user.uid, 'saves', 'prev'),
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
      try {
        await A.getRedirectResult(auth);
      } catch (e) {}
      user = await new Promise((r) => {
        const u = A.onAuthStateChanged(auth, (x) => {
          u();
          r(x);
        });
      });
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
    C.save = (text, day) => {
      if (locked || !user) return Promise.resolve(false);
      rev++;
      return track(
        F.setDoc(refs().main, { data: text, rev, day: day | 0, updatedAt: F.serverTimestamp() }),
      ).then(
        () => true,
        (e) => {
          if (e && e.code === 'permission-denied' && !locked) {
            locked = true;
            status();
            if (C.onConflict) C.onConflict();
          }
          return false;
        },
      );
    };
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
        F.setDoc(F.doc(db, 'players', user.uid, 'saves', 'sandbox'), {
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
      // A player's save, by Google email (as stored on their profile) or uid. Read-only.
      playerSave: async (who, which = 'main') => {
        let uid = who;
        if (String(who).includes('@')) {
          const q = await F.getDocs(
            F.query(F.collection(db, 'players'), F.where('email', '==', who), F.limit(1)),
          );
          if (q.empty) return null;
          uid = q.docs[0].id;
        }
        const d = await F.getDoc(F.doc(db, 'players', uid, 'saves', which));
        return d.exists() ? { uid, ...d.data() } : { uid, data: null };
      },
    };
    return C;
  })();
