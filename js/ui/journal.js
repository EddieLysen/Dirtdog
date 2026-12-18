'use strict';
// ---------- JOURNAL ----------
// Tabs in sidebar order, grouped. The sidebar is the modal's own button row, restyled (css/nav.css).
const JR_TABS = [
  ['story', 'Story', 'Goals'],
  ['side', 'Side', 'Goals'],
  ['jobs', 'Quests', 'Goals'],
  ['chal', 'Challenges', 'Goals'],
  ['prog', 'Progress', 'You'],
  ['skills', 'Skills', 'You'],
  ['unlk', 'Unlocks', 'You'],
  ['gear', 'Gear', 'You'],
  ['trink', 'Trinkets', 'You'],
  ['crates', 'Crates', 'Collect'],
  ['ach', 'Achievements', 'Collect'],
  ['coll', 'Collection', 'Collect'],
  ['case', 'Trophy case', 'Collect'],
  ['family', 'Family', 'Collect'],
  ['props', 'Property', 'Collect'],
  ['guide', 'Guide', 'Help'],
];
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
// Sets that are complete and not claimed yet (not every unclaimed set).
const collReady = () => COLL.filter((c) => !S.collect[c.id] && c.ids().every(seenId)).length;
// Little counts beside each tab: things to do or collect there.
function jrBadges() {
  const cr = cratesOpenable();
  return {
    story: { t: `Ch ${S.story.ch + 1}`, k: 'info' },
    unlk: celUnseen() ? { t: celUnseen(), k: 'hot' } : null,
    jobs: S.active.length ? { t: S.active.length, k: 'info' } : null,
    crates: cr ? { t: cr, k: 'hot' } : null,
    coll: collReady() ? { t: collReady(), k: 'hot' } : null,
  };
}
function jrSidebar(tab) {
  const M = $('modal'),
    f = $('foot');
  M.classList.add('jr');
  const bd = jrBadges();
  let grp = '';
  [...f.querySelectorAll('button')].forEach((b, i) => {
    const T = JR_TABS[i];
    b.textContent = b.textContent.replace(/^\d\. /, '');
    if (!T) {
      b.classList.add('jr-close');
      return;
    }
    if (T[2] !== grp) {
      grp = T[2];
      b.insertAdjacentHTML('beforebegin', `<div class="jr-g">${grp}</div>`);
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
function journal(tab) {
  if (S.tut) S.tut.j = true;
  const tabs = JR_TABS;
  let html = '';
  if (tab === 'story')
    html =
      karmaLine() +
      caseLine() +
      STORY.map((c, ci) => {
        const done = ci < S.story.ch,
          cur = ci === S.story.ch,
          locked = ci > S.story.ch;
        return `<div class="item" style="${locked ? 'opacity:.5' : ''}"><div><b style="color:${cur ? 'var(--amber)' : 'var(--wood2)'}">Chapter ${ci + 1} · ${c.t}</b>${c.prod && !locked ? ` <span class="k">· ${c.prod}</span>` : ''} ${done ? '<span class="up">DONE</span>' : ''}<br><span class="k">${locked ? 'Locked.' : c.intro}</span>${cur ? '<div style="margin-top:6px">' + c.steps.map((s, si) => `<div style="padding:2px 0;${si < S.story.st ? 'text-decoration:line-through;opacity:.6' : si === S.story.st ? 'font-weight:700' : ''}">${si < S.story.st ? '✓' : si === S.story.st ? '▶' : '·'} ${s.t}${si === S.story.st ? ` <span class="k" style="font-weight:400">· ${s.d}</span>` : ''}</div>`).join('') + '</div>' : ''}</div></div>`;
      }).join('');
  if (tab === 'family') {
    const F = S.family,
      H = S.home;
    html =
      promLine() +
      `<p><b>Jenn and Nathan</b> <span class="k">· ${S.flags.movedIn ? 'living with you in the Hillcrest Mansion' : 'home, at the south end of Fifth Street'}</span></p><div class="lbl">Family bond</div>${bar(H.love, 'linear-gradient(#ffd27a,#e0903a)')}<p>Family dinners: ${H.dinners || 0}<br><span class="k">Dinner 5pm-9pm, catch every day, fishing every other day, little league Saturdays, beach Sundays. Staying away lowers the bond a little each day, and getting busted hurts it. Keepsakes at 50, 75 and 95: ${KEEPSAKES.map(([th, id]) => `${ITEMS[id].name}${H.got[id] ? ' ✓' : ''}`).join(', ')}.</span></p><hr style="border:0;border-top:2px dotted #c9a070;margin:12px 0">` +
      `<p><b>Jess and Mia</b> <span class="k">· outside her building, northeast Fifth Street</span></p><div class="lbl">Jess trusts you</div>${bar(F.rel, 'linear-gradient(#ff9ad8,#c84a9a)')}<p>Support: ${F.owed > 0 ? `<b style="color:var(--red)">${fmt(F.owed)} due Day ${F.due}</b>` : '<b style="color:var(--green)">paid up</b>'} · ${fmt(supportAmt())} a week (grows with your rank)<br>Payments made: ${F.paid || 0} · Times reported to police: ${F.strikes}</p><p class="k">Miss the due date and Jess calls the police: heat +25, a 10% late fee, and heat can't drop below 30 for 2 days. Pay on time and spend afternoons with Mia to build trust. At high trust, Mia gives you something special.</p>`;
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
  if (tab === 'chal')
    html =
      `<p class="k">Every tier pays clean cash, XP and Cred. Some tiers unlock unique gear.</p>` +
      CHALS.map((ch) => {
        const t = S.chal[ch.id] || 0,
          v = ch.f(S),
          goal = ch.tiers[Math.min(t, ch.tiers.length - 1)];
        const nextItem = ch.items && ch.items[t];
        const it = nextItem ? (nextItem === 'ROD3' ? 'Kingfisher rod' : ITEMS[nextItem].name) : '';
        return `<div class="item"><div><b>${ch.name}</b> <span class="k">tier ${t}/${ch.tiers.length}</span>${it ? ` <span style="color:var(--pink);font-weight:600">· next reward: ${it}</span>` : ''}<br>${t >= ch.tiers.length ? 'Maxed out.' : `${ch.money ? fmt(v) : Math.floor(v)} / ${ch.money ? fmt(goal) : goal} ${ch.unit}`}${bar(t >= ch.tiers.length ? 100 : (v / goal) * 100, 'linear-gradient(#ff9ad8,#c84a9a)')}</div></div>`;
      }).join('');
  if (tab === 'skills') html = skillsTab();
  if (tab === 'unlk') html = unlocksTab();
  if (tab === 'gear') {
    const ids = [...new Set(GEAR.map((g) => g.id))];
    html =
      ids
        .map((id) => {
          const tiers = GEAR.filter((g) => g.id === id),
            cur = S.gear[id] || 0;
          return `<div class="item"><div>${tiers.map((g) => `<div style="${cur >= g.lv ? '' : 'opacity:.55'}"><b>${cur >= g.lv ? '✓' : '·'} ${g.name}</b> <span class="k">${g.d} ${fmt(g.cost)}${g.req ? ` · ${SKILLS[g.req[0]].name} Lv${g.req[1]}` : ''}</span></div>`).join('')}</div></div>`;
        })
        .join('') +
      `<div class="item"><div>${RODS.map((r, i) => `<div style="${(S.gear.rod || 0) >= i ? '' : 'opacity:.55'}"><b>${(S.gear.rod || 0) >= i ? '✓' : '·'} ${r.name}</b> <span class="k">${i === 0 ? 'From Sterling, $25' : r.src || `${fmt(r.cost)} from ${r.who} · Angler Lv${r.req}`}</span></div>`).join('')}</div></div><p class="k">Tool upgrades are at Logan's Pawn. Rods from Sterling and Captain Ines.</p>`;
  }
  if (tab === 'trink')
    html =
      `<p class="k">Wear up to 3 trinkets (wardrobe, C). Cred: <b style="color:var(--cyan)">${S.cred}</b></p>` +
      Object.keys(TRINKETS)
        .map((k) => {
          const t = TRINKETS[k],
            own = hasT(k) || countItem(k) > 0;
          return `<div class="item" style="${own ? '' : 'opacity:.6'}"><img class="ic" src="${icon(k)}" alt=""><div><b>${t.name}</b> ${hasT(k) ? '<span class="up">EQUIPPED</span>' : own ? '<span class="up">OWNED</span>' : ''}<br><span class="k">${t.d} · ${t.rar ? `<b style="color:${RAR[t.rar].c}">${t.src}</b>` : t.src}</span></div></div>`;
        })
        .join('');
  if (tab === 'props')
    html =
      Object.keys(PROPS)
        .map(
          (k) =>
            `<div class="item"><div><b>${PROPS[k].name}</b> ${S.props[k] ? '<span class="up">OWNED</span>' : `<span class="k">${fmt(PROPS[k].cost)} ${PROPS[k].dirtyShare ? 'clean, up to half dirty' : 'clean'}</span>`}<br><span class="k">${PROPS[k].d}</span></div></div>`,
        )
        .join('') +
      `<div class="item"><div><b>Seaview Motel room</b> ${S.room ? '<span class="up">RENTING</span>' : '<span class="k">$400 clean</span>'}<br><span class="k">Bed and a chest. ${fmt(motelRent())} rent each Monday (goes up with your rank).</span></div></div>`;
  if (tab === 'prog') html = progTab();
  if (tab === 'guide') html = guideHTML();
  if (tab === 'side') html = sideTab() + cstTab();
  if (tab === 'coll') html = collTab();
  if (tab === 'ach') html = achTab();
  if (tab === 'crates') html = cratesTab();
  if (tab === 'case') html = caseTab();
  openModal(
    'Journal',
    html,
    tabs.map(([k, l]) => ({ l, on: k === tab, f: () => journal(k) })).concat([{ l: 'Close', f: closeModal }]),
  );
  jrSidebar(tab);
  panelOpen = true;
  document.querySelectorAll('[data-claim]').forEach(
    (b) =>
      (b.onclick = () => {
        const c = COLL.find((x) => x.id === b.dataset.claim);
        if (!c || S.collect[c.id]) return;
        S.collect[c.id] = true;
        c.give();
        toast(`Collection complete: ${c.name}! ${c.rw}.`, 'lvl');
        journal('coll');
      }),
  );
}
