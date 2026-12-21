'use strict';
// ---------- inventory ----------
const invSize = () => [12, 24, 36][S.gear.bag];
function countItem(id, arr = S.inv, n = invSize()) {
  let c = 0;
  for (let i = 0; i < n; i++) if (arr[i] && arr[i].id === id) c += arr[i].n;
  return c;
}
// Shop menus show how many of an item you already carry, so you don't have to open the backpack
function haveTag(id) {
  const n = countItem(id);
  return `<span class="have${n ? '' : ' none'}">${n} in bag</span>`;
}
function addItem(id, n, arr = S.inv, size = invSize()) {
  const n0 = n;
  const tool = ITEMS[id].type === 'tool';
  if (!tool)
    for (let i = 0; i < size && n > 0; i++) {
      const s = arr[i];
      if (s && s.id === id && s.n < 99) {
        const t = Math.min(99 - s.n, n);
        s.n += t;
        n -= t;
      }
    }
  for (let i = 0; i < size && n > 0; i++)
    if (!arr[i]) {
      const t = tool ? 1 : Math.min(99, n);
      arr[i] = { id, n: t };
      n -= t;
    }
  if (S && S.seen && n < n0) {
    if (!S.seen[id] && running) newItemCard(id);
    S.seen[id] = 1;
  }
  return n;
}
function removeItem(id, n, arr = S.inv, size = invSize()) {
  for (let i = size - 1; i >= 0 && n > 0; i--) {
    const s = arr[i];
    if (s && s.id === id) {
      const t = Math.min(s.n, n);
      s.n -= t;
      n -= t;
      if (s.n <= 0) arr[i] = null;
    }
  }
  return n === 0;
}
// Put items in the backpack, or the nearby chest when it's full. Returns how many didn't fit (and were lost).
function giveItem(id, n, where) {
  const left = addItem(id, n);
  if (left > 0) {
    const loc = where && S.chests[where] ? where : curChestLoc();
    const l2 = addItem(id, left, S.chests[loc], 36);
    if (l2 > 0) toast(`No room for ${l2} ${ITEMS[id].name}.`, 'bad');
    else
      toast(
        `Backpack full. ${left} ${ITEMS[id].name} went to the ${loc === 'alley' ? 'alley stash' : 'chest'}.`,
      );
    return l2;
  }
  return 0;
}
// Would giveItem fit n of id (backpack, then the nearby chest)? With no id: is there an empty slot at all?
function roomFor(id, n = 1, where) {
  const tool = !id || ITEMS[id].type === 'tool';
  const fit = (arr, size) => {
    let f = 0;
    for (let i = 0; i < size; i++) {
      const s = arr[i];
      if (!s) f += tool ? 1 : 99;
      else if (!tool && s.id === id) f += Math.max(0, 99 - s.n);
    }
    return f;
  };
  const loc = where && S.chests[where] ? where : curChestLoc();
  return fit(S.inv, invSize()) + fit(S.chests[loc] || [], 36) >= n;
}
// how many you have in the backpack and every chest
function countOwned(id) {
  let n = countItem(id);
  for (const k in S.chests) n += countItem(id, S.chests[k], 36);
  return n;
}
const held = () => S.inv[S.hot];
const heldDef = () => (held() ? ITEMS[held().id] : null);
const productTotal = () => PRODUCT_IDS.reduce((a, id) => a + countItem(id), 0);
const hardTotal = () => HKEYS.reduce((a, k) => a + countItem('hd_' + k), 0);
const bestWeapon = () => {
  let b = 0.5,
    n = 'bare fists';
  for (const k in WEAPONS)
    if (countItem(k) > 0 && WEAPONS[k].power > b) {
      b = WEAPONS[k].power;
      n = WEAPONS[k].name;
    }
  return { p: b, n };
};
const BED_E = { shelter: 70, motel: 100, apt: 100, wh: 85, trap: 90, cabin: 100, mansion: 100, home: 85 };
// where to stand to sleep on the couch at the family home (the couch is at tile 1, 2.6 and 3 tiles wide)
const HOME_COUCH = { x: 2.5 * T, y: 4.3 * T };
function curChestLoc() {
  return S.scene === 'town' ? 'alley' : S.chests[S.scene] ? S.scene : 'alley';
}
