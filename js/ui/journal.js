'use strict';
// ---------- JOURNAL ----------
// Tabs in sidebar order. The sidebar is the modal's own button row, restyled (css/nav.css).
const JR_TABS = [
  ['story', 'Story'],
  ['jobs', 'Jobs'],
  ['skills', 'Skills'],
  ['props', 'Property'],
  ['family', 'Family'],
  ['rewards', 'Rewards'],
];
// A page made of sections: a row of jump buttons, then each section under its heading.
// journal(tab, sec) opens the page scrolled to one of them.
function jrSecs(secs) {
  return (
    `<div class="jr-jump">${secs.map(([id, t]) => `<button class="mini" data-jr="${id}">${t}</button>`).join('')}</div>` +
    secs.map(([id, t, h]) => `<h3 class="jr-sec" id="jr-${id}">${t}</h3>${h}`).join('')
  );
}
function jrGo(sec) {
  const el = $('jr-' + sec),
    box = $('body');
  if (el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 46;
}
// Every level-up and medal, newest first, so nothing you unlocked gets lost.
function unlocksTab() {
  const L = S.celLog || [];
  const html = L.length
    ? L.map(
        (e) =>
          `<div class="item unl${e.seen ? '' : ' new'}" style="--cc:${e.col || '#ffd56a'}"><div><span class="unl-k">${e.kicker}</span> <span class="k">· Day ${e.d}</span>${e.seen ? '' : ' <span class="up">NEW</span>'}<br><b class="unl-t">${e.title}</b>${e.sub ? ` <span class="k">· ${e.sub}</span>` : ''}${e.list.length ? `<ul>${e.list.map((t) => `<li>${t}</li>`).join('')}</ul>` : e.k === 'lvl' ? '<div class="k">No new perk at this level.</div>' : ''}${e.next ? `<div class="unl-n">${e.next}</div>` : ''}</div></div>`,
      ).join('')
    : '<p>Nothing yet. Level up a skill or earn a medal and it shows up here.</p>';
  L.forEach((e) => (e.seen = true));
  return `<p class="k">Your last ${CEL_LOG_MAX} level-ups, medals and chapter payouts, newest first. Full perk lists are in Skills.</p>${html}`;
}
// Little counts beside each tab: things to do or collect there.
function jrBadges() {
  const cr = cratesOpenable();
  return {
    story: { t: S.story.ch >= STORY.length ? 'Done' : `Ch ${S.story.ch + 1}`, k: 'info' },
    skills: celUnseen() ? { t: celUnseen(), k: 'hot' } : null,
    jobs: S.active.length ? { t: S.active.length, k: 'info' } : null,
    rewards: cr ? { t: cr, k: 'hot' } : null,
  };
}
function jrSidebar() {
  const M = $('modal'),
    f = $('foot');
  M.classList.add('jr');
  const bd = jrBadges();
  [...f.querySelectorAll('button')].forEach((b, i) => {
    const T = JR_TABS[i];
    b.textContent = b.textContent.replace(/^\d\. /, '');
    if (!T) {
      b.classList.add('jr-close');
      return;
    }
    const x = bd[T[0]];
    if (x) b.insertAdjacentHTML('beforeend', `<span class="jr-b ${x.k}">${x.t}</span>`);
  });
  // Keep the open tab in view when the tab list scrolls (phones show it as a short column)
  const on = f.querySelector('button.on');
  if (on) {
    const t = on.offsetTop - f.offsetTop,
      h = f.clientHeight;
    if (t < f.scrollTop || t + on.offsetHeight > f.scrollTop + h) f.scrollTop = t - (h - on.offsetHeight) / 2;
  }
}
function journal(tab, sec) {
  if (!JR_TABS.some((t) => t[0] === tab)) tab = 'story';
  const tabs = JR_TABS;
  let html = '';
  if (tab === 'story') {
    const main =
      karmaLine() +
      STORY.map((c, ci) => {
        const done = ci < S.story.ch,
          cur = ci === S.story.ch,
          locked = ci > S.story.ch;
        return `<div class="item" style="${locked ? 'opacity:.5' : ''}"><div><b style="color:${cur ? 'var(--amber)' : 'var(--wood2)'}">Chapter ${ci + 1} · ${c.t}</b>${c.prod && !locked ? ` <span class="k">· ${c.prod}</span>` : ''} ${done ? '<span class="up">DONE</span>' : ''}<br><span class="k">${locked ? 'Locked.' : c.intro}</span>${cur ? '<div style="margin-top:6px">' + c.steps.map((s, si) => `<div style="padding:2px 0;${si < S.story.st ? 'text-decoration:line-through;opacity:.6' : si === S.story.st ? 'font-weight:700' : ''}">${si < S.story.st ? '✓' : si === S.story.st ? '▶' : '·'} ${s.t}${si === S.story.st ? ` <span class="k" style="font-weight:400">· ${s.d}</span>` : ''}</div>`).join('') + '</div>' : ''}</div></div>`;
      }).join('');
    html = jrSecs([
      ['main', 'Main story', main],
      ['side', 'Side stories', sideTab()],
      ['cst', 'Contact stories', cstTab()],
    ]);
  }
  if (tab === 'family') {
    const H = S.home;
    html = `<p><b>Jenn and Nathan</b> <span class="k">· ${S.flags.movedIn ? 'living with you in the Hillcrest Mansion' : 'home, at the south end of Fifth Street'}</span></p><div class="lbl">Family bond</div>${bar(H.love, 'linear-gradient(#ffd27a,#e0903a)')}<p>Family dinners: ${H.dinners || 0}<br><span class="k">Dinner 5pm-9pm, catch every day, fishing every other day, little league Saturdays, beach Sundays. Staying away lowers the bond a little each day, and getting busted hurts it. Let it run low and Jenn warns you three times, days apart, before she\u2063 takes Nathan to her\u2063 mom's. Keepsakes at 50, 75 and 95: ${KEEPSAKES.map(([th, id]) => `${ITEMS[id].name}${H.got[id] ? ' ✓' : ''}`).join(', ')}.</span></p>${restLine() ? `<p>${restLine()}</p>` : ''}`;
  }
  if (tab === 'jobs')
    html =
      `<p class="k">Active quests (${S.active.length}/3)</p>` +
      (S.active
        .map((q) => {
          const [p, g] = qProg(q);
          return `<div class="item"><div><b>${q.title}</b> ${g > 1 ? `(${Math.min(p, g)}/${g})` : ''}<br>${q.short}<br><span class="k">${rewardStr(q.rw)}</span></div></div>`;
        })
        .join('') || '<p>None. Visit the quest board by the fountain.</p>');
  if (tab === 'skills') {
    const ids = [...new Set(GEAR.map((g) => g.id))];
    const gear =
      ids
        .map((id) => {
          const tiers = GEAR.filter((g) => g.id === id),
            cur = S.gear[id] || 0;
          return `<div class="item"><div>${tiers.map((g) => `<div style="${cur >= g.lv ? '' : 'opacity:.55'}"><b>${cur >= g.lv ? '✓' : '·'} ${g.name}</b> <span class="k">${g.d} ${fmt(g.cost)}${g.req ? ` · ${SKILLS[g.req[0]].name} Lv${g.req[1]}` : ''}</span></div>`).join('')}</div></div>`;
        })
        .join('') +
      `<div class="item"><div>${RODS.map((r, i) => `<div style="${(S.gear.rod || 0) >= i ? '' : 'opacity:.55'}"><b>${(S.gear.rod || 0) >= i ? '✓' : '·'} ${r.name}</b> <span class="k">${i === 0 ? 'From Sterling, $25' : r.src || `${fmt(r.cost)} from ${r.who} · Angler Lv${r.req}`}</span></div>`).join('')}</div></div><p class="k">Tool upgrades are at Logan's Pawn. Rods from Sterling and Captain Ines.</p>`;
    const trink =
      `<p class="k">Wear up to 3 trinkets (wardrobe, C). Cred: <b style="color:var(--cyan)">${S.cred}</b></p>` +
      Object.keys(TRINKETS)
        .map((k) => {
          const t = TRINKETS[k],
            own = hasT(k) || countItem(k) > 0;
          return `<div class="item" style="${own ? '' : 'opacity:.6'}"><img class="ic" src="${icon(k)}" alt=""><div><b>${t.name}</b> ${hasT(k) ? '<span class="up">EQUIPPED</span>' : own ? '<span class="up">OWNED</span>' : ''}<br><span class="k">${t.d} · ${t.rar ? `<b style="color:${rarText(t.rar)}">${t.src}</b>` : t.src}</span></div></div>`;
        })
        .join('');
    html = jrSecs([
      ['prog', 'Progress', progTab()],
      ['skills', 'Skills', skillsTab()],
      ['unlk', 'Unlocks', unlocksTab()],
      ['gear', 'Gear', gear],
      ['trink', 'Trinkets', trink],
    ]);
  }
  if (tab === 'props')
    html =
      Object.keys(PROPS)
        .map(
          (k) =>
            `<div class="item"><div><b>${PROPS[k].name}</b> ${S.props[k] ? '<span class="up">OWNED</span>' : `<span class="k">${fmt(PROPS[k].cost)} ${PROPS[k].dirtyShare ? 'clean, up to half dirty' : 'clean'}</span>`}<br><span class="k">${PROPS[k].d}</span></div></div>`,
        )
        .join('') +
      `<div class="item"><div><b>Seaview Motel room</b> ${S.room ? '<span class="up">RENTING</span>' : '<span class="k">$400 clean</span>'}<br><span class="k">Bed and a chest. ${fmt(motelRent())} rent each Monday (goes up with your rank).</span></div></div>`;
  if (tab === 'rewards') html = cratesHtml() + achList() + lootList();
  openModal(
    'Journal',
    html,
    tabs.map(([k, l]) => ({ l, on: k === tab, f: () => journal(k) })).concat([{ l: 'Close', f: closeModal }]),
  );
  jrSidebar();
  $('body')
    .querySelectorAll('[data-jr]')
    .forEach((b) => (b.onclick = () => jrGo(b.dataset.jr)));
  if (sec) jrGo(sec);
  panelOpen = true;
}
