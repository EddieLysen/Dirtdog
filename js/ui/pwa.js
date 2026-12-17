'use strict';
// ---------- INSTALLABLE APP (PWA) ----------
// Registers sw.js (offline + install) when served over http(s); does nothing
// from file://. On the title screen, offers "Install app" where the browser
// supports it (Android Chrome), or a one-line Add to Home Screen hint on iPhone.
const standalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  matchMedia('(display-mode: fullscreen)').matches ||
  navigator.standalone === true;
let installEvt = null;
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol))
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  const b = $('btnInstall');
  if (b) b.style.display = '';
});
addEventListener('appinstalled', () => {
  installEvt = null;
  const b = $('btnInstall');
  if (b) b.style.display = 'none';
});
(function () {
  const row = $('btnNew').parentElement;
  const b = document.createElement('button');
  b.id = 'btnInstall';
  b.textContent = 'Install app';
  b.style.display = 'none';
  b.onclick = () => {
    if (!installEvt) return;
    installEvt.prompt();
    installEvt.userChoice.finally(() => (installEvt = null));
  };
  row.appendChild(b);
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (TOUCH && ios && !standalone()) {
    const p = document.createElement('p');
    p.id = 'iosHint';
    p.className = 'k';
    p.innerHTML = 'Play full screen: tap <b>Share</b>, then <b>Add to Home Screen</b>.';
    row.after(p);
  }
})();
