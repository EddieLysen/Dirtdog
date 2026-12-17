// Changesets changelog format for Dirtdogs.
// Patch notes are for players, so each line is just the note: no commit hashes
// or package names (the default format adds "abc1234: " in front of every line).
export default {
  getReleaseLine(changeset) {
    const [first, ...rest] = changeset.summary.trim().split('\n').map((l) => l.trimEnd());
    return `- ${first}` + (rest.length ? '\n' + rest.map((l) => `  ${l}`).join('\n') : '');
  },
  getDependencyReleaseLine() {
    return '';
  },
};
