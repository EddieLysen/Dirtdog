'use strict';
// ---------- INVENTORY & CHEST UI ----------
let pickSlot = null;
function invMenu() {
  const n = invSize();
  let html = `<p class="k">Click one slot, then another to swap. The top row is your hotbar. ${n}/36 slots unlocked (bigger bags at Logan's).</p><div class="grid">`;
  for (let i = 0; i < 36; i++)
    html +=
      i < n
        ? slotHTML(
            S.inv[i],
            (pickSlot === i ? 'pick ' : '') + (i === S.hot ? 'sel' : ''),
            i,
            i < 12 ? KB[i] : '',
          )
        : '<div class="slot" style="opacity:.25;cursor:default"></div>';
  html += '</div>';
  const s = pickSlot != null ? S.inv[pickSlot] : null;
  html += s
    ? `<p><b style="color:var(--amber)">${ITEMS[s.id].name}</b> ×${s.n}<br><span class="k">${ITEMS[s.id].desc}</span>${stashWhereText(s.id) ? `<br><span class="k"><b>Also stashed:</b> ${stashWhereText(s.id)}</span>` : ''}</p>`
    : '<p class="k">Select an item to see what it does.</p>';
  openModal('Backpack', html, [
    {
      l: 'Trash selected',
      dis: !s || ITEMS[s.id].type === 'tool',
      f: () => {
        S.inv[pickSlot] = null;
        pickSlot = null;
        invMenu();
      },
    },
    {
      l: 'Stashes',
      f: () => {
        pickSlot = null;
        stashesMenu();
      },
    },
    {
      l: 'Close',
      f: () => {
        pickSlot = null;
        closeModal();
      },
    },
  ]);
  panelOpen = true;
  $('body')
    .querySelectorAll('.slot[data-s]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const i = +el.dataset.s;
          if (pickSlot == null || pickSlot === i) {
            pickSlot = pickSlot === i ? null : i;
          } else {
            const a = S.inv[pickSlot];
            S.inv[pickSlot] = S.inv[i];
            S.inv[i] = a;
            pickSlot = null;
          }
          invMenu();
        }),
    );
}
function chestMenu(loc, title) {
  const ch = S.chests[loc],
    n = invSize();
  let html = `<p class="k">Click an item to move the whole stack across.</p><p>Backpack</p><div class="grid">`;
  for (let i = 0; i < 36; i++)
    html += i < n ? slotHTML(S.inv[i], '', i) : '<div class="slot" style="opacity:.25"></div>';
  html += `</div><p>${title}</p><div class="grid">`;
  for (let i = 0; i < 36; i++)
    html += `<div class="slot" data-c="${i}" ${ch[i] ? `data-id="${ch[i].id}" data-n="${ch[i].n}"` : ''}>${ch[i] ? `<img class="ic" src="${icon(ch[i].id)}" alt="${ITEMS[ch[i].id].name}">${ch[i].n > 1 ? `<span class="n">${ch[i].n}</span>` : ''}` : ''}</div>`;
  html += '</div>';
  if (loc === 'alley') html += `<p class="k">Cash hidden behind the brick: ${fmt(S.stashCash)}</p>`;
  const btns = [
    {
      l: 'Stash all product',
      f: () => {
        for (const id of PRODUCT_IDS.concat(['raw_leaf', 'raw_pod'])) {
          const c = countItem(id);
          if (c) {
            const left = addItem(id, c, ch, 36);
            removeItem(id, c - left);
          }
        }
        chestMenu(loc, title);
      },
    },
  ];
  if (loc === 'alley')
    btns.push(
      {
        l: 'Hide dirty cash',
        f: () => {
          S.stashCash += S.dirty;
          S.dirty = 0;
          chestMenu(loc, title);
        },
      },
      {
        l: 'Take cash',
        f: () => {
          S.dirty += S.stashCash;
          S.stashCash = 0;
          chestMenu(loc, title);
        },
      },
    );
  btns.push({ l: 'Pack for a run', f: packMenu });
  btns.push({ l: 'Close', f: closeModal });
  openModal(title, html, btns);
  $('body')
    .querySelectorAll('.slot[data-s]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const i = +el.dataset.s,
            s = S.inv[i];
          if (!s) return;
          const left = addItem(s.id, s.n, ch, 36);
          if (left === s.n) return toast('Chest is full.', 'bad');
          if (left) s.n = left;
          else S.inv[i] = null;
          chestMenu(loc, title);
        }),
    );
  $('body')
    .querySelectorAll('.slot[data-c]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const i = +el.dataset.c,
            s = ch[i];
          if (!s) return;
          const left = addItem(s.id, s.n);
          if (left === s.n) return toast('Backpack is full.', 'bad');
          if (left) s.n = left;
          else ch[i] = null;
          chestMenu(loc, title);
        }),
    );
}
