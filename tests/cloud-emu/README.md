# Cloud save test (Firebase emulators)

Runs the real `js/core/cloud.js` and `firestore.rules` against the Firebase emulators in Node:
dev/live collections, the `rev` guard, conflicts (the losing save goes to the backup), a device
whose `rev` drifted ahead, a save the rules refuse, and signed-out reads.

Not part of `tests/run_all.py`: it needs Java 21+ and npm packages.

```
cd tests/cloud-emu
npm install
npm test
```

firebase-tools 15+ needs Java 25; this pins 14.
