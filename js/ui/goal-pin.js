'use strict';
// ---------- PINNED GOAL ----------
// Pin one thing you're saving for. A small bar under the objective shows how close you are,
// lights up when you can afford it, and celebrates when you own it.
const goalMoney = (g) => {
  if (g.k === 'prop' && PROPS[g.id] && PROPS[g.id].dirtyShare) {
    const sp = propSplit(g.id);
    return S.clean >= sp.clean ? g.cost : S.clean + sp.dirty;
  }
  return g.clean ? S.clean : S.clean + S.dirty;
};
function goalTargets() {
  const out = [];
  Object.keys(PROPS).forEach((k) => {
    if (!S.props[k])
      out.push({ k: 'prop', id: k, name: PROPS[k].name, cost: PROPS[k].cost, clean: true, grp: 'Property' });
  });
  [...new Set(GEAR.map((g) => g.id))].forEach((id) => {
    const g = GEAR.find((x) => x.id === id && x.lv === (S.gear[id] || 0) + 1);
    if (g) out.push({ k: 'gear', id, name: g.name, cost: g.cost, clean: false, grp: "Gear at Logan's" });
  });
  CARS.forEach((c) => {
    if (c.cost && !(S.garage || []).includes(c.id))
      out.push({ k: 'car', id: c.id, name: c.name, cost: c.cost, clean: true, grp: 'Cars' });
  });
  return out;
}
const goalOwned = (p) =>
  p.k === 'prop'
    ? !!S.props[p.id]
    : p.k === 'car'
      ? (S.garage || []).includes(p.id)
      : (S.gear[p.id] || 0) >= p.lv;
function goalCur() {
  const p = S.pin;
  if (!p) return null;
  if (p.k === 'gear') {
    const g = GEAR.find((x) => x.id === p.id && x.lv === p.lv);
    return g ? { ...p, name: g.name, cost: g.cost, clean: false } : null;
  }
  const src = p.k === 'prop' ? PROPS[p.id] : carDef(p.id);
  return src ? { ...p, name: src.name, cost: src.cost, clean: true } : null;
}
function goalSet(t) {
  S.pin = t ? { k: t.k, id: t.id, lv: t.k === 'gear' ? (S.gear[t.id] || 0) + 1 : 0, ready: false } : null;
  // pinned for you during the first-day lessons: the bar shows up when they are done
  if (t && !lsnQuiet()) toast(`Pinned: ${t.name}. Watch the bar under your objective.`, 'good');
}
function goalMenu() {
  const T = goalTargets(),
    acts = [];
  let grp = '',
    html = `<p class="k">Pin one thing you're saving for. A bar on screen tracks it and tells you the moment you can afford it.</p>`;
  T.forEach((t) => {
    if (t.grp !== grp) {
      grp = t.grp;
      html += `<div class="lbl" style="margin-top:10px">${grp}</div>`;
    }
    const on = S.pin && S.pin.k === t.k && S.pin.id === t.id;
    acts.push(() => {
      goalSet(on ? null : t);
      goalMenu();
    });
    const pct = Math.min(100, (goalMoney(t) / t.cost) * 100);
    html += `<div class="item"><div style="flex:1"><b>${t.name}</b> <span class="k">· ${fmt(t.cost)}${t.clean ? ' clean' : ''}</span>${bar(pct, 'linear-gradient(#ffd56a,#e0903a)')}</div><button class="mini" data-a="${acts.length - 1}">${on ? 'Unpin' : 'Pin'}</button></div>`;
  });
  if (!T.length) html += '<p>You own everything there is to pin.</p>';
  openModal(
    'Pin a goal',
    html,
    [{ l: 'Back to journal', f: () => journal('skills', 'prog') }, closeBtn],
    acts,
  );
}
function goalHtml() {
  const g = goalCur();
  return `<div class="item"><div style="flex:1"><b>Pinned goal</b> <span class="k">· ${g ? `${g.name}, ${fmt(Math.min(goalMoney(g), g.cost))} of ${fmt(g.cost)}${g.clean ? ' clean' : ''}` : 'nothing pinned'}</span></div><button class="mini" id="goalPick">${g ? 'Change' : 'Pin a goal'}</button></div>`;
}
// Every frame, from navFrame(): keep the chip current.
function goalFrame(hide) {
  let el = $('goalPin');
  if (!el) {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<button id="goalPin" type="button"><small>GOAL</small><b id="goalN"></b><span id="goalV"></span><i><u id="goalB"></u></i></button>',
    );
    el = $('goalPin');
    el.onclick = goalMenu;
  }
  const g = S.pin && goalCur();
  if (S.pin && (!g || goalOwned(S.pin))) {
    if (g)
      celebrate({
        kind: 'goal',
        kicker: 'GOAL REACHED',
        title: g.name,
        col: '#7cf0a0',
        list: ['Yours now. Pin the next thing in Journal → Skills.'],
        listHead: 'PINNED GOAL',
        sound: 'rare',
      });
    S.pin = null;
  }
  if (!S.pin || hide) return (el.style.display = 'none');
  const have = goalMoney(g),
    ok = have >= g.cost;
  if (ok && !S.pin.ready) {
    S.pin.ready = true;
    toast(`You can afford the ${g.name} now. Go get it.`, 'lvl');
    sfx('rare');
  } else if (!ok) S.pin.ready = false;
  el.style.display = 'flex';
  el.classList.toggle('ok', ok);
  $('goalN').textContent = g.name;
  $('goalV').textContent = ok ? 'Ready to buy!' : `${fmt(g.cost - have)}${g.clean ? ' clean' : ''} to go`;
  $('goalB').style.width = Math.min(100, (have / g.cost) * 100) + '%';
}
