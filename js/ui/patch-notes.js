'use strict';
// ---------- Version number and patch notes ----------
// GAME_VERSION and PATCH_NOTES come from js/data/patch-notes.js, which
// tools/release/sync.mjs builds from CHANGELOG.md. Shown on the title screen
// and from the pause menu.
function versionLabel() {
  return 'v' + GAME_VERSION + (GAME_BUILD === 'local' ? '' : ' · build ' + GAME_BUILD.slice(0, 7));
}
function patchNotesHTML() {
  return PATCH_NOTES.map(
    (r) =>
      `<div class="pn"><h3>v${r.v}${r.date ? ` <span class="k">${r.date}</span>` : ''}</h3>${r.sections
        .map(
          (s) =>
            `${s.t ? `<div class="lbl">${s.t}</div>` : ''}<ul>${s.items.map((i) => `<li>${i}</li>`).join('')}</ul>`,
        )
        .join('')}</div>`,
  ).join('');
}
function patchNotes(back) {
  openModal(`Patch notes · ${versionLabel()}`, patchNotesHTML(), [
    back ? { l: 'Back', f: back } : { l: 'Close', f: closeModal },
    { l: 'Open as a page', f: () => window.open('patch-notes/', '_blank', 'noopener') },
  ]);
}
function showVersion() {
  const el = $('ver');
  if (!el) return;
  el.innerHTML = '';
  const a = document.createElement('a');
  a.href = '#';
  a.textContent = 'Patch notes';
  a.onclick = (e) => {
    e.preventDefault();
    patchNotes();
  };
  el.append(versionLabel() + ' · ', a);
}
