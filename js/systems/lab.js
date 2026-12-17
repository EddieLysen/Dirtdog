'use strict';
// ---------- MINIGAMES: HOLD (LAB) ----------
let holdKH = null,
  holdKU = null;
function holdGame(o, done) {
  let v = 0.25,
    t = 0,
    inb = 0,
    hold = false,
    over = false,
    lastT = performance.now(),
    ph = rnd() * 6;
  const dur = o.dur || 7,
    w = (o.w || 0.24) + (lvl('chem') >= 7 && !o.noChem ? 0.06 : 0);
  openModal(
    o.title,
    `<p>${o.text}</p>
    <div class="lockbar" id="hg"><div id="hgz" class="lkzone" style="background:linear-gradient(#a8f07a,#4fa832)"></div><div id="hgm" class="lkmark"></div></div>
    <div class="lkinfo"><span><b id="hgp">0%</b> <span class="k">steady</span></span><span class="k" id="hgt">${dur.toFixed(1)}s</span></div>
    <p class="k" style="text-align:center">${TOUCH ? 'Press and hold the button' : 'Hold <kbd>E</kbd> / <kbd>Space</kbd> (or the button)'} to raise the heat. Let go to cool it. Keep the marker in the green.</p>`,
    [{ l: 'Hold to heat', f: () => {} }],
  );
  lockModal = true;
  const btn = document.querySelector('#foot button');
  if (btn) {
    btn.onmousedown = btn.ontouchstart = (e) => {
      e.preventDefault();
      hold = true;
    };
    btn.onmouseup =
      btn.onmouseleave =
      btn.ontouchend =
        () => {
          hold = false;
        };
    btn.onclick = null;
  }
  holdKH = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'e' || k === ' ') {
      e.preventDefault();
      e.stopImmediatePropagation();
      hold = true;
    } else if (/^[0-9]$/.test(k) || k === 'escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };
  holdKU = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'e' || k === ' ') {
      e.preventDefault();
      e.stopImmediatePropagation();
      hold = false;
    }
  };
  addEventListener('keydown', holdKH, true);
  addEventListener('keyup', holdKU, true);
  const fin = () => {
    over = true;
    removeEventListener('keydown', holdKH, true);
    removeEventListener('keyup', holdKU, true);
    lockModal = false;
    closeModal();
    done(inb / dur);
  };
  (function tick(now) {
    if (over) return;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    t += dt;
    v += ((hold ? 0.62 : -0.5) + Math.sin(t * 3.1 + ph) * 0.18) * dt;
    v = clamp(v, 0, 1);
    const c = 0.5 + 0.28 * Math.sin(t * 0.7 + ph);
    const a = c - w / 2,
      b = c + w / 2;
    if (v >= a && v <= b) inb += dt;
    const z = $('hgz'),
      m = $('hgm');
    if (!z || !m) {
      over = true;
      removeEventListener('keydown', holdKH, true);
      removeEventListener('keyup', holdKU, true);
      return;
    }
    z.style.left = a * 100 + '%';
    z.style.width = w * 100 + '%';
    m.style.left = v * 100 + '%';
    $('hg').classList.toggle('good', v >= a && v <= b);
    $('hgp').textContent = Math.round((inb / Math.max(t, 0.01)) * 100) + '%';
    $('hgt').textContent = Math.max(0, dur - t).toFixed(1) + 's';
    if (t >= dur) return fin();
    requestAnimationFrame(tick);
  })(lastT);
}
// lab bench (own bench or Sly's back room)
function labMenu(remote) {
  if (famBlock()) return;
  if (!remote && !S.lab) {
    openModal(
      'Workbench',
      '<p>An empty workbench. Good ventilation, no neighbors.</p><p class="k">Sly in the Flats can set you up with lab gear, or rent you his back-room bench.</p>',
      [closeBtn],
    );
    return;
  }
  const acts = [],
    ks = hardOpen();
  const CHEM = { white: 0, tar: 2, blue: 3, pink: 4 };
  const rows = ks
    .map((k) => {
      const h = HARD[k];
      const need = CHEM[k] || 0,
        lockd = lvl('chem') < need;
      const can = !lockd && h.recipe.every(([it, nn]) => countItem(it) >= nn);
      acts.push(() => {
        if (!h.recipe.every(([it, nn]) => countItem(it) >= nn)) return;
        if (!useEnergy(8)) return;
        for (const [it, nn] of h.recipe) removeItem(it, nn);
        holdGame(
          {
            title: `Cooking ${h.name}`,
            text: h.fumes
              ? 'Fumes rising. Keep the heat steady and it comes out clean.'
              : 'Low and steady. Too hot ruins it, too cold and it never sets.',
            dur: 7,
          },
          (sc) => {
            let n = h.make + (lvl('chem') >= 6 ? 1 : 0) + (lvl('chem') >= 9 ? 1 : 0),
              q = 'Good';
            if (sc >= 0.7) {
              n += lvl('chem') >= 10 ? 2 : 1;
              q = 'Perfect';
            } else if (sc < 0.4) {
              n = Math.max(1, n - 1);
              q = 'Sloppy';
            }
            if (remote) n = Math.max(1, n - 1);
            giveItem('hd_' + k, n, remote ? undefined : S.scene);
            S.min += 60;
            gainXP('chem', 25 + (q === 'Perfect' ? 10 : 0));
            S.stats.made = (S.stats.made || 0) + n;
            S.stats.madeBy = S.stats.madeBy || {};
            S.stats.madeBy[k] = (S.stats.madeBy[k] || 0) + 1;
            if (q === 'Perfect') S.stats.perfectCooks = (S.stats.perfectCooks || 0) + 1;
            let heat = h.fumes ? Math.round((remote ? 2 : 4) * (lvl('chem') >= 5 ? 0.5 : 1)) : 0;
            if (heat) S.heat = clamp(S.heat + heat, 0, 100);
            toast(
              `${q} batch (${Math.round(sc * 100)}% steady): ${n} ${h.name}${remote ? " after Sly's cut" : ''}.${heat ? ` Fumes: heat +${heat}.` : ''}`,
              q === 'Sloppy' ? 'bad' : 'good',
            );
            labMenu(remote);
          },
        );
      });
      return `<div class="item"><img class="ic" src="${icon('hd_' + k)}" alt=""><div><b>${h.name}</b> <span class="k">× ${h.make}${remote ? ' (−1 for Sly)' : ''}</span><br><span class="k">Needs ${h.recipe.map(([it, nn]) => `${nn} ${ITEMS[it].name} (have ${countItem(it)})`).join(' + ')}. 1 hour, 8 energy. A perfect cook adds +1.</span></div><button class="mini" data-a="${acts.length - 1}" ${can ? '' : 'disabled'}>${lockd ? `Chemist Lv ${need}` : 'Cook'}</button></div>`;
    })
    .join('');
  openModal(
    remote ? "Sly's back room" : 'Lab bench',
    `<p class="k">Each batch is a short heat-control game. Hold to heat, release to cool, stay in the green. Cooking trains your Chemist skill, which unlocks harder recipes (Black Tar Lv 2, Blue Glass Lv 3, Pink Lace Lv 4).</p>${rows || '<p>Nothing to process yet.</p>'}`,
    [closeBtn],
    acts,
  );
}
