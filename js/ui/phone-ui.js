'use strict';
// =================== PHONE UI ===================
let phoneOn = false;
const SV = (inner, extra = '') => `<svg viewBox="0 0 24 24" ${extra}>${inner}</svg>`;
const APPS = {
  Texts: {
    bg: 'linear-gradient(#5be07a,#22a24a)',
    svg: () =>
      SV(
        '<path fill="#fff" d="M5 5h14a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 19 17h-7l-5 3.5V17H5a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 5 5z"/>',
      ),
    f: () => textsApp(),
  },
  Alerts: {
    bg: 'linear-gradient(#ffb04a,#e8602a)',
    svg: () =>
      SV(
        '<path fill="#fff" d="M12 3.2a1.4 1.4 0 0 1 1.4 1.4v.6a5.6 5.6 0 0 1 4.2 5.4v3.8l1.8 2.4v1H4.6v-1l1.8-2.4v-3.8a5.6 5.6 0 0 1 4.2-5.4v-.6A1.4 1.4 0 0 1 12 3.2z"/><path fill="#fff" d="M9.8 18.6h4.4a2.2 2.2 0 0 1-4.4 0z"/>',
      ),
    f: () => alertsApp(),
  },
  Map: {
    bg: 'linear-gradient(#6ad8e8,#2a8aa8)',
    svg: () =>
      SV(
        '<path d="M3 6.5l6-2.2 6 2.2 6-2.2v13.4l-6 2.2-6-2.2-6 2.2z" fill="#e8f8e0" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 4.3v13.4M15 6.5v13.4" stroke="#7ab0c0" stroke-width="1.4"/><circle cx="12" cy="10" r="2.6" fill="#e0403a"/><path d="M12 15.5l-2.2-4h4.4z" fill="#e0403a"/>',
      ),
    f: () => {
      phoneExit();
      worldMap();
    },
  },
  Calendar: {
    bg: '#fff',
    svg: () =>
      SV(
        `<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="#fff" stroke="#ddd"/><path d="M6 5h12a2.5 2.5 0 0 1 2.5 2.5V10h-17V7.5A2.5 2.5 0 0 1 6 5z" fill="#e8483a"/><text x="12" y="18.6" text-anchor="middle" font-size="8.2" font-weight="900" font-family="Nunito,sans-serif" fill="#222">${seasonDay()}</text>`,
      ),
    f: () => calendarApp(),
  },
  Bank: {
    bg: 'linear-gradient(#2a4a8a,#14244a)',
    svg: () =>
      SV(
        '<path fill="#f5c66a" d="M12 3l9 4.8H3z"/><g fill="#f5c66a"><rect x="5" y="9.5" width="2.6" height="7.5"/><rect x="10.7" y="9.5" width="2.6" height="7.5"/><rect x="16.4" y="9.5" width="2.6" height="7.5"/><rect x="3" y="18" width="18" height="2.6" rx=".6"/></g>',
      ),
    f: () => bankMenu(),
    need: 1,
  },
  Crew: {
    bg: 'linear-gradient(#b07ae8,#6a3ab0)',
    svg: () =>
      SV(
        '<g fill="#fff"><circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c0-4.2 3-6.6 6.5-6.6s6.5 2.4 6.5 6.6z"/><circle cx="16.8" cy="9" r="2.6" opacity=".8"/><path d="M15 14c3.6-.4 6.5 1.6 6.5 5.4h-4.6c0-2.2-.7-4-1.9-5.4z" opacity=".8"/></g>',
      ),
    f: () => crewMenu(),
    need: 1,
  },
  Garage: {
    bg: 'linear-gradient(#ff6a4a,#b8241a)',
    svg: () =>
      SV(
        '<path fill="#fff" d="M3 15.5l1.6-4.8c.3-.9 1.1-1.5 2-1.5h10.8c.9 0 1.7.6 2 1.5l1.6 4.8V19h-2.6v-1.6H5.6V19H3z"/><path fill="#b8241a" d="M6.4 10.8h11.2l1 3H5.4z" opacity=".55"/><circle cx="7" cy="15.6" r="1.4" fill="#b8241a"/><circle cx="17" cy="15.6" r="1.4" fill="#b8241a"/>',
      ),
    f: () => carMenu(),
  },
  Lawyer: {
    bg: 'linear-gradient(#a8865a,#6a4a2a)',
    svg: () =>
      SV(
        '<g fill="#fff"><rect x="11.1" y="3.5" width="1.8" height="15"/><rect x="7" y="18.2" width="10" height="2.3" rx=".6"/><rect x="4" y="6.2" width="16" height="1.6" rx=".6"/><path d="M6.5 8l-3 6.2h6zM17.5 8l-3 6.2h6z"/><path d="M3.5 14.2h6a3 2 0 0 1-6 0zM14.5 14.2h6a3 2 0 0 1-6 0z"/></g>',
      ),
    f: () => lawyerMenu(),
  },
  DropBox: {
    bg: 'linear-gradient(#ffb04a,#d8701a)',
    svg: () =>
      SV(
        '<path fill="#fff" d="M3 7.8l9-4 9 4v10.4l-9 4-9-4z"/><path d="M3 7.8l9 4 9-4M12 11.8v10.4" stroke="#d8701a" stroke-width="1.5" fill="none"/><path d="M7.5 5.8l9 4" stroke="#d8701a" stroke-width="1.2"/>',
      ),
    f: () => deliveryMenu(),
    need: 2,
  },
  Stocks: {
    bg: 'linear-gradient(#2a2a3a,#0e0e16)',
    svg: () =>
      SV(
        '<path d="M3 18l5-6.2 4 3 7.5-9" fill="none" stroke="#5be07a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.2 5.6h4.6v4.6" fill="none" stroke="#5be07a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
      ),
    f: () => {
      const ok = lvl('player') >= 3 && (S.gear.phone || 0) >= 2;
      phoneExit();
      netMenu();
      stkView = !ok;
    },
  },
  Offshore: {
    bg: 'linear-gradient(#2ac8b0,#0a5a6a)',
    svg: () =>
      SV(
        '<circle cx="12" cy="12" r="8.5" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M3.5 12h17M12 3.5c-3 3.2-3 13.8 0 17M12 3.5c3 3.2 3 13.8 0 17" fill="none" stroke="#fff" stroke-width="1.4"/><text x="12" y="15.4" text-anchor="middle" font-size="9" font-weight="900" font-family="Nunito,sans-serif" fill="#f5c66a">$</text>',
      ),
    f: () => {
      phoneExit();
      offMenu();
    },
    show: () => offOpen(),
  },
  Memories: {
    bg: 'linear-gradient(135deg,#ffcf5a,#ff5a8a 55%,#7a5aff)',
    svg: () =>
      SV(
        '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="9" cy="10" r="2" fill="#fff"/><path fill="#fff" d="M4.5 17.5l4.6-4.8 3 3 3.4-4.2 4 6z"/>',
      ),
    f: () => memoriesApp(),
  },
  Paws: {
    bg: 'linear-gradient(#ffb0c8,#e05a8a)',
    svg: () =>
      SV(
        '<g fill="#fff"><ellipse cx="12" cy="15.5" rx="4.6" ry="3.8"/><circle cx="6.6" cy="10.4" r="2"/><circle cx="17.4" cy="10.4" r="2"/><circle cx="9.4" cy="6.6" r="2"/><circle cx="14.6" cy="6.6" r="2"/></g>',
      ),
    f: pawsApp,
  },
  Journal: {
    bg: 'linear-gradient(#e8c070,#a8743a)',
    svg: () =>
      SV(
        '<rect x="5" y="3" width="14" height="18" rx="2" fill="#fff"/><rect x="5" y="3" width="3" height="18" fill="#7a4a2a"/><path d="M10.5 8h6M10.5 11h6M10.5 14h4" stroke="#a8743a" stroke-width="1.5"/>',
      ),
    f: () => {
      phoneExit();
      journal('story');
    },
  },
  Errands: {
    bg: 'linear-gradient(#ffb84a,#e0602a)',
    svg: () =>
      SV(
        '<path fill="#fff" d="M6 7h12l-1.2 12.2a1.5 1.5 0 0 1-1.5 1.3H8.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 7V5.5a3 3 0 0 1 6 0V7" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M9.5 13.5l2 2 3.5-4" fill="none" stroke="#e0602a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
      ),
    f: () => errandsApp(),
  },
  Guide: {
    bg: 'linear-gradient(#5aa8ff,#2a5ad8)',
    svg: () =>
      SV(
        '<circle cx="12" cy="12" r="8.5" fill="none" stroke="#fff" stroke-width="2"/><text x="12" y="16.4" text-anchor="middle" font-size="12" font-weight="900" font-family="Nunito,sans-serif" fill="#fff">?</text>',
      ),
    f: () => {
      phoneExit();
      guideModal();
    },
  },
};
const PH_GRID = [
    'Alerts',
    'Calendar',
    'Bank',
    'Crew',
    'Garage',
    'Lawyer',
    'DropBox',
    'Offshore',
    'Paws',
    'Memories',
    'Errands',
    'Guide',
  ],
  PH_DOCK = ['Texts', 'Map', 'Stocks', 'Journal'];
const PH_WALL = [
  'linear-gradient(180deg,#2a1a4a 0%,#8a3a7a 38%,#ff8a5a 62%,#ffd27a 70%,#2a6a8a 71%,#123048 100%)',
  'linear-gradient(180deg,#7ac8f0 0%,#bfe8ff 55%,#f5e0a0 66%,#2a8aa8 67%,#145a7a 100%)',
  'linear-gradient(180deg,#3a2a4a 0%,#c8602a 45%,#f0a040 62%,#5a3a2a 63%,#2a1a14 100%)',
  'linear-gradient(180deg,#0a1028 0%,#2a3a6a 50%,#8aa0c8 70%,#e8f0ff 71%,#c8d8f0 100%)',
];
function phoneAppOK(n) {
  const A = APPS[n];
  return !A.need || (S.gear.phone || 0) >= A.need;
}
function phoneStatus() {
  const b = Math.max(8, 100 - Math.floor((S.min - 390) / 12));
  return `<div class="ph-status"><span>${clockStr()}</span><span class="ph-ind"><i class="sig"><b></b><b></b><b></b><b></b></i>5G<i class="bat"><b style="width:${b}%"></b></i></span></div>`;
}
function phoneIcon(n, dock) {
  const ok = phoneAppOK(n),
    A = APPS[n];
  const cnt = n === 'Texts' ? S.unread : n === 'Alerts' ? notesUnseen : 0;
  const badge = cnt ? `<em>${cnt}</em>` : '';
  return `<button class="ph-ic${ok ? '' : ' lock'}" data-app="${n}"><span class="ph-sq" style="background:${A.bg}">${A.svg()}${ok ? '' : '<i class="ph-lk">🔒</i>'}${badge}</span>${dock ? '' : `<small>${n}</small>`}</button>`;
}
function phoneMenu() {
  phoneOn = true;
  modalOpen = true;
  panelOpen = false;
  for (const k in keys) keys[k] = false;
  $('modal').style.display = 'none';
  $('phone').style.display = 'flex';
  const f = festToday(),
    c = S.case;
  const widget = f
    ? `<div class="ph-wid"><b>Today: ${f.n}</b><span>${f.t}</span></div>`
    : c
      ? `<div class="ph-wid"><b>Court date · Day ${c.day} · severity ${c.sev}/7</b><span>${c.lawyer ? 'Marisol Vega is on your case.' : 'No lawyer yet. Open Lawyer.'}</span></div>`
      : S.courtDebt > 0
        ? `<div class="ph-wid"><b>Court debt · ${fmt(Math.round(S.courtDebt))}</b><span>Grows 2% a day. Pay it in the Lawyer app.</span></div>`
        : `<div class="ph-wid"><b>${fmt(Math.floor(S.dirty))} dirty · ${fmt(Math.floor(S.clean))} clean</b><span>${S.bank && S.bank.bal >= 1 ? 'Savings ' + fmt(Math.floor(S.bank.bal)) + ' · ' : ''}Heat ${Math.round(S.heat)}%</span></div>`;
  $('phScreen').innerHTML = `<div class="ph-home" style="background:${PH_WALL[seasonI()]}">${phoneStatus()}
    <div class="ph-clock">${clockStr().replace(/(am|pm)/, '<small>$1</small>')}</div><div class="ph-date">${DAYS[(S.day - 1) % 7]} · ${seasonName()} ${seasonDay()}</div>${widget}
    <div class="ph-grid">${PH_GRID.filter((n) => !APPS[n].show || APPS[n].show())
      .map((n) => phoneIcon(n))
      .join('')}</div>
    <div class="ph-dock">${PH_DOCK.map((n) => phoneIcon(n, true)).join('')}</div></div>`;
  $('phScreen')
    .querySelectorAll('[data-app]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const n = el.dataset.app;
          if (!phoneAppOK(n))
            return toast(
              APPS[n].need === 2
                ? `${n} needs the Encrypted phone (Logan's).`
                : `${n} needs a Burner phone (Logan's).`,
              'bad',
            );
          APPS[n].f();
        }),
    );
}
function phoneExit() {
  phoneOn = false;
  $('phone').style.display = 'none';
  modalOpen = false;
}
function phoneApp(title, html, btns, acts) {
  modalOpen = true;
  panelOpen = false;
  for (const k in keys) keys[k] = false;
  const back = btns.find((b) => b.l === 'Back');
  const rest = btns.filter((b) => b !== back && b !== closeBtn && !/^(Leave|Close)$/.test(b.l));
  const sc = $('phScreen');
  sc.innerHTML = `<div class="ph-app">${phoneStatus()}<div class="ph-bar"><button class="ph-back" aria-label="Back"><svg viewBox="0 0 12 20" width="13" height="22"><path d="M10 2L2 10l8 8" stroke="#2a7af0" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button><b>${title}</b><span></span></div><div class="ph-cnt">${tw(html)}${rest.length ? `<div class="ph-btns">${rest.map((b, i) => `<button data-b="${i}" ${b.dis ? 'disabled' : ''}>${b.l}${b.have ? haveTag(b.have) : ''}</button>`).join('')}</div>` : ''}</div></div>`;
  sc.querySelector('.ph-back').onclick = () => (back ? back.f() : phoneMenu());
  sc.querySelectorAll('[data-b]').forEach((el) => (el.onclick = () => rest[+el.dataset.b].f()));
  sc.querySelectorAll('[data-a]').forEach((el) => (el.onclick = () => acts[+el.dataset.a]()));
}
// The last 40 notifications of this session, newest first. Tap a text to open its thread.
function alertsApp() {
  notesUnseen = 0;
  $('toasts').innerHTML = ''; // everything on screen is in this list now
  noteBadge();
  const acts = [];
  const ic = { bad: '!', good: '✓', lvl: '★' };
  const rows =
    NOTES.map((m) => {
      const go = m.from && (S.texts || []).some((x) => x.from === m.from);
      if (go) acts.push(() => textThread(m.from));
      const esc = String(m.msg).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
      return `<${go ? `button data-a="${acts.length - 1}"` : 'div'} class="ph-note ${m.cls}"><span class="tic">${ic[m.cls] || '•'}</span><span>${esc}${m.n > 1 ? ` <b>×${m.n}</b>` : ''}</span><em>Day ${m.day} · ${clockStr(m.t)}</em></${go ? 'button' : 'div'}>`;
    }).join('') ||
    '<p class="k" style="text-align:center;margin-top:40px">Nothing yet. Notifications show up here.</p>';
  openModal('Alerts', rows, [{ l: 'Back', f: phoneMenu }], acts);
}
function textsApp() {
  S.unread = 0;
  noteBadge();
  const th = {};
  for (const t of S.texts || []) (th[t.from] = th[t.from] || []).push(t);
  const acts = [];
  const rows =
    Object.keys(th)
      .map((k) => {
        acts.push(() => textThread(k));
        const m = th[k][0];
        return `<button class="ph-thr" data-a="${acts.length - 1}"><span class="ph-av" style="background:hsl(${([...k].reduce((a, c) => a + c.charCodeAt(0), 0) * 37) % 360},55%,55%)">${k[0]}</span><span><b>${k}</b><small>${m.msg}</small></span><em>Day ${m.day}</em></button>`;
      })
      .join('') || '<p class="k" style="text-align:center;margin-top:40px">No messages yet.</p>';
  openModal('Messages', rows, [{ l: 'Back', f: phoneMenu }], acts);
}
function textThread(k) {
  const ms = (S.texts || [])
    .filter((t) => t.from === k)
    .slice()
    .reverse();
  openModal(
    k,
    `<div class="ph-chat">${ms.map((t) => `<div class="ph-msg"><span>${t.msg}</span><small>Day ${t.day} · ${clockStr(t.t)}</small></div>`).join('')}</div>`,
    [{ l: 'Back', f: textsApp }],
  );
}
function memoriesApp() {
  const acts = [];
  const ok = (id) =>
    (S.cs && S.cs[id]) || (/^ch(\d)$/.test(id) && +id.slice(2) <= S.story.ch) || id === 'intro';
  const tiles = CS_LIST.map(([id, n]) => {
    const has = ok(id);
    if (has)
      acts.push(() => {
        phoneExit();
        csPlay(id, () => phoneMenu(), true);
      });
    return `<button class="ph-mem${has ? '' : ' off'}" ${has ? `data-a="${acts.length - 1}"` : ''}><span>${has ? '▶' : '?'}</span><b>${has ? n : 'Not yet'}</b></button>`;
  }).join('');
  openModal(
    'Memories',
    `<p class="k">Replay the big moments. More unlock as your story moves on.</p><div class="ph-mems">${tiles}</div>`,
    [{ l: 'Back', f: phoneMenu }],
    acts,
  );
}
