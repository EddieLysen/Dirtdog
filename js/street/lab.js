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
// how many batches you could cook right now with what you are carrying (0 before the lab opens)
const LAB_CHEM = { white: 0, tar: 2, blue: 3, pink: 4 };
function labCanCook() {
  return hardOpen()
    .filter((k) => lvl('chem') >= (LAB_CHEM[k] || 0))
    .reduce((a, k) => a + Math.min(...HARD[k].recipe.map(([it, nn]) => Math.floor(countItem(it) / nn))), 0);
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
      const bx = Math.max(
        1,
        Math.min(labBatch(remote), ...h.recipe.map(([it, nn]) => Math.floor(countItem(it) / nn))),
      );
      acts.push(() => {
        if (!h.recipe.every(([it, nn]) => countItem(it) >= nn)) return;
        if (!useEnergy(8 + 2 * (bx - 1))) return;
        for (const [it, nn] of h.recipe) removeItem(it, nn * bx);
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
            n *= bx;
            giveItem('hd_' + k, n, remote ? undefined : S.scene);
            S.min += 60 + 15 * (bx - 1);
            gainXP('chem', Math.round((25 + (q === 'Perfect' ? 10 : 0)) * (1 + 0.6 * (bx - 1))));
            if (bx > 1) S.stats.bigBatches = (S.stats.bigBatches || 0) + 1;
            S.stats.batches = (S.stats.batches || 0) + bx;
            S.stats.made = (S.stats.made || 0) + n;
            S.stats.madeBy = S.stats.madeBy || {};
            S.stats.madeBy[k] = (S.stats.madeBy[k] || 0) + bx;
            if (q === 'Perfect') S.stats.perfectCooks = (S.stats.perfectCooks || 0) + 1;
            let heat = h.fumes
              ? Math.round((remote ? 2 : 4) * (lvl('chem') >= 5 ? 0.5 : 1) * Math.sqrt(bx))
              : 0;
            if (heat) S.heat = clamp(S.heat + heat, 0, 100);
            toast(
              `${q} batch (${Math.round(sc * 100)}% steady): ${n} ${h.name}${remote ? " after Sly's cut" : ''}.${heat ? ` Fumes: heat +${heat}.` : ''}`,
              q === 'Sloppy' ? 'bad' : 'good',
            );
            labMenu(remote);
          },
        );
      });
      return `<div class="item"><img class="ic" src="${icon('hd_' + k)}" alt=""><div><b>${h.name}</b> <span class="k">× ${h.make}${remote ? ' (−1 for Sly)' : ''}</span><br><span class="k">Needs ${h.recipe.map(([it, nn]) => `${nn} ${ITEMS[it].name} (have ${countItem(it)})`).join(' + ')} per batch. A perfect cook adds +1 per batch.${bx > 1 ? ` <b>Cooks ${bx} batches at once</b> (${60 + 15 * (bx - 1)} min, ${8 + 2 * (bx - 1)} energy).` : ''}</span></div><button class="mini" data-a="${acts.length - 1}" ${can ? '' : 'disabled'}>${lockd ? `Chemist Lv ${need}` : bx > 1 ? `Cook ×${bx}` : 'Cook'}</button></div>`;
    })
    .join('');
  const tier = S.labTier || 0,
    up =
      !remote && tier < 2
        ? tier === 0
          ? {
              l: 'Install a lab rig: cook up to 5 batches at once ($8,000 clean, Chemist 3)',
              c: 8000,
              cred: 0,
              lv: 3,
            }
          : {
              l: 'Install an industrial still: up to 10 batches ($40,000 clean + 10 Cred, Chemist 6)',
              c: 40000,
              cred: 10,
              lv: 6,
            }
        : null;
  const lbtn = up
    ? [
        {
          l: up.l,
          dis: S.clean < up.c || S.cred < up.cred || lvl('chem') < up.lv,
          f: () => {
            S.clean -= up.c;
            S.cred -= up.cred;
            S.labTier = tier + 1;
            toast(
              tier === 0
                ? 'Lab rig installed. Up to 5 batches at once.'
                : 'Industrial still installed. Up to 10 batches at once.',
              'lvl',
            );
            labMenu(remote);
          },
        },
      ]
    : [];
  openModal(
    remote ? "Sly's back room" : 'Lab bench',
    `<p class="k"><b>Batch size: up to ${labBatch(remote)}.</b> ${remote ? "Sly's room only runs one batch at a time." : 'Chemist 2 unlocks 3 at once; a lab rig 5; an industrial still 10.'} One minigame covers the whole run, so a sloppy cook on a big batch hurts.</p><p class="k">Each batch is a short heat-control game. Hold to heat, release to cool, stay in the green. Cooking trains your Chemist skill, which unlocks harder recipes (Black Tar Lv 2, Blue Glass Lv 3, Pink Lace Lv 4).</p>${rows || '<p>Nothing to process yet.</p>'}`,
    [...lbtn, closeBtn],
    acts,
  );
}
