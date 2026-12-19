'use strict';
// ---------- ADMIN PAGE ----------
// A full-screen page for whitelisted admins, opened from the title screen's Admin button (shown once
// Cloud.isAdmin() says yes, on live and /dev/ alike). For now it edits the balance overrides in Firestore
// (config/dev and config/live; see js/data/tuning.js and docs/firebase-setup.md). The Dev panel's Balance
// tab shows the same editor.

// Renders the balance editor into root. say(text, isError) reports results (defaults to a line in root).
function balanceEditor(root, say) {
  const C = window.Cloud;
  if (!(C && C.enabled && C.user && C.dev && C.dev.configGet)) {
    root.innerHTML =
      '<p class="k">Sign in with an admin Google account (on the live site or /dev/) to tune balance values.</p>';
    return;
  }
  const esc = (t) =>
    String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const st = { env: C.env === 'live' ? 'live' : 'dev', doc: null, log: [], stale: {} };
  const list = tuneList();
  const q = (s) => root.querySelector(s);
  say =
    say ||
    ((t, err) => {
      const el = q('.adm-say');
      el.textContent = t;
      el.classList.toggle('err', !!err);
    });
  const run = async (f) => {
    try {
      say(await f());
    } catch (e) {
      say(e.message || String(e), true);
    }
  };

  // Box values -> overrides map (only values that differ from the default). Throws listing bad boxes.
  const read = () => {
    const out = {},
      errs = [];
    for (const r of list) {
      const t = q(`[data-p="${r.path}"]`).value.trim();
      if (t === '') continue;
      let v;
      try {
        v = JSON.parse(t);
      } catch (e) {
        v = t;
      }
      const why = tuneProblem(r.path, v);
      if (why) errs.push(`${r.path}: ${why}`);
      else if (JSON.stringify(v) !== JSON.stringify(r.def)) out[r.path] = v;
    }
    if (errs.length) throw new Error(errs.join('\n'));
    return out;
  };
  const fill = (ov) => {
    for (const el of root.querySelectorAll('[data-p]')) {
      const v = ov[el.dataset.p];
      el.value = v === undefined ? '' : JSON.stringify(v);
      el.closest('.adm-row').classList.toggle('set', v !== undefined);
      el.classList.toggle('bad', v !== undefined && !!tuneProblem(el.dataset.p, v));
    }
  };

  function paint() {
    const applied = Object.keys(TUNE.applied).length,
      refused = Object.keys(TUNE.refused);
    let grp = '';
    root.innerHTML = `<p class="k">Overrides for the game's balance numbers, stored in Firestore. Defaults stay in code; leave a box blank for the default. Names match the sim's --set paths (hover or long-press a name). Players get a change the next time they load the game.</p>
    <p class="k">This page loaded rev ${TUNE.rev} of config/${esc(C.env)} with ${applied} override${applied === 1 ? '' : 's'}${refused.length ? ', refused: ' + esc(refused.join(', ')) : ''}.</p>
    <div class="adm-bar"><label>Editing</label><select class="adm-env">${[
      ['dev', 'config/dev (staging)'],
      ['live', 'config/live (players!)'],
    ]
      .map(([v, l]) => `<option value="${v}"${v === st.env ? ' selected' : ''}>${l}</option>`)
      .join('')}</select>${st.env === 'live' ? '<button data-a="copy">Fill from dev</button>' : ''}</div>
    <div class="adm-head k">Loading…</div>
    <div class="adm-rows">${list
      .map((r) => {
        const h = r.group !== grp ? `<h4>${esc((grp = r.group))}</h4>` : '';
        const name = r.path
          .split('.')
          .slice(r.group === 'Balance' ? 1 : 2)
          .join('.');
        return `${h}<div class="adm-row"><label title="${esc(r.path)}">${esc(name)}</label><input data-p="${esc(r.path)}" inputmode="${Array.isArray(r.def) ? 'text' : 'decimal'}" autocomplete="off" placeholder="${esc(JSON.stringify(r.def))}"><span class="k">default ${esc(JSON.stringify(r.def))}</span></div>`;
      })
      .join('')}</div>
    <h4>Save</h4>
    <input class="adm-note" placeholder="what and why, e.g. kush 35 to 40 per sim sweep">
    <div class="adm-bar"><button data-a="save" class="${st.env === 'live' ? 'live' : ''}">Save to config/${st.env}</button><button data-a="clear">Clear all boxes</button></div>
    <div class="adm-say k"></div>
    <h4>History</h4><p class="k">Load an old revision into the boxes, then Save to roll back to it.</p><div class="adm-log k">Loading…</div>`;
    q('.adm-env').onchange = (e) => {
      st.env = e.target.value;
      paint();
    };
    load().catch((e) => {
      q('.adm-head').textContent = e.message;
    });
  }

  async function load() {
    st.doc = await C.dev.configGet(st.env);
    const ov = st.doc.overrides || {},
      known = new Set(list.map((r) => r.path)),
      stale = Object.keys(ov).filter((k) => !known.has(k));
    st.stale = Object.fromEntries(stale.map((k) => [k, ov[k]]));
    q('.adm-head').innerHTML =
      `config/${st.env}: rev ${st.doc.rev || 0}${st.doc.by ? ' by ' + esc(st.doc.by) : ''}${st.doc.note ? ' · ' + esc(st.doc.note) : ''}` +
      (stale.length
        ? `<br><span class="bad">Not in this build (kept, but ignored): ${esc(stale.join(', '))}</span>`
        : '');
    fill(ov);
    try {
      st.log = await C.dev.configLog(st.env);
      q('.adm-log').innerHTML = st.log.length
        ? st.log
            .map(
              (x, i) =>
                `<div class="adm-row"><span class="adm-grow"><b>rev ${x.rev}</b> ${esc(x.by || '')}${x.note ? ': ' + esc(x.note) : ''}<br><span class="k">${esc((x.changed || []).join(', ') || 'no changes listed')}</span></span><button data-a="rev:${i}">Load</button></div>`,
            )
            .join('')
        : 'No changes yet.';
    } catch (e) {
      q('.adm-log').textContent = e.message;
    }
  }

  const acts = {
    clear: () => (fill({}), say('Cleared. Save to go back to the defaults.')),
    copy: () =>
      run(async () => {
        const d = await C.dev.configGet('dev');
        fill(d.overrides || {});
        return `Filled with config/dev rev ${d.rev || 0}. Check it, then Save to push it to live.`;
      }),
    rev: (i) =>
      run(() => {
        const x = st.log[+i];
        fill(x.overrides || {});
        q('.adm-note').value = 'Roll back to rev ' + x.rev;
        return `Loaded rev ${x.rev} into the boxes. Save to make it current.`;
      }),
    save: () =>
      run(async () => {
        const ov = { ...st.stale, ...read() },
          old = (st.doc && st.doc.overrides) || {};
        const changed = [...new Set([...Object.keys(ov), ...Object.keys(old)])].filter(
          (k) => JSON.stringify(ov[k]) !== JSON.stringify(old[k]),
        );
        if (!changed.length) return 'Nothing changed.';
        const rev = ((st.doc && st.doc.rev) || 0) + 1;
        await C.dev.configPut(st.env, ov, rev, q('.adm-note').value, changed);
        q('.adm-note').value = '';
        await load();
        return `Saved config/${st.env} rev ${rev}: ${changed.join(', ')}. Reload to play with it.`;
      }),
  };
  root.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const [k, arg] = b.dataset.a.split(':');
    if (acts[k]) acts[k](arg);
  };
  paint();
}

// The full-screen page. Keys typed in it never reach the game.
function adminOpen() {
  if ($('adminPage')) return;
  const p = document.createElement('div');
  p.id = 'adminPage';
  p.innerHTML = `<header><b>Admin</b><span>Balance settings</span><button data-close>Close</button></header><main></main>`;
  for (const t of ['keydown', 'keyup', 'keypress']) p.addEventListener(t, (e) => e.stopPropagation());
  p.querySelector('[data-close]').onclick = () => p.remove();
  document.body.appendChild(p);
  balanceEditor(p.querySelector('main'));
}
