'use strict';
// ---------- MAP ----------
// 0 grass 1 sidewalk 2 road 3 building 4 alley 5 plaza 6 boardwalk 7 water 8 dry dirt 9 concrete 10 forest 11 river 12 wall 13 lawn 14 trail 15 rail track 16 sand
const map = new Uint8Array(MW * MH);
const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? 3 : map[y * MW + x]);
const set = (x, y, v) => {
  if (x >= 0 && y >= 0 && x < MW && y < MH) map[y * MW + x] = v;
};
const fill = (x, y, w, h, v) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, v);
};
const SOLID_T = new Set([3, 7, 11, 12]);
const DISTRICTS = [
  {
    id: 'down',
    name: 'Fifth Street',
    sub: 'Downtown',
    x: 0,
    y: 0,
    w: 60,
    h: 64,
    buy: 1,
    cop: 1,
    col: '#f5c66a',
  },
  {
    id: 'flats',
    name: 'The Flats',
    sub: 'Eastside',
    x: 60,
    y: 0,
    w: 30,
    h: 39,
    buy: 0.9,
    cop: 0.5,
    col: '#ff9a5a',
  },
  {
    id: 'hill',
    name: 'Hillcrest',
    sub: 'Old money',
    x: 90,
    y: 0,
    w: 40,
    h: 39,
    buy: 1.5,
    cop: 1.8,
    col: '#9af07a',
  },
  {
    id: 'harbor',
    name: 'The Harbor',
    sub: 'Port district',
    x: 60,
    y: 39,
    w: 70,
    h: 25,
    buy: 1.15,
    cop: 1,
    col: '#5ff2ff',
  },
  {
    id: 'canyon',
    name: 'Pinewood Canyon',
    sub: 'The wilds',
    x: 130,
    y: 0,
    w: 30,
    h: 64,
    buy: 1.25,
    cop: 0.25,
    col: '#d8f080',
  },
  {
    id: 'rail',
    name: 'Rail Yards',
    sub: 'Rust and iron',
    x: 160,
    y: 0,
    w: 40,
    h: 41,
    buy: 1.05,
    cop: 0.4,
    col: '#e8a060',
  },
  {
    id: 'board',
    name: 'The Boardwalk',
    sub: 'Neon by the sea',
    x: 160,
    y: 41,
    w: 40,
    h: 55,
    buy: 1.2,
    cop: 0.9,
    col: '#ff6fd8',
  },
  {
    id: 'mesa',
    name: 'Mesa Airfield',
    sub: 'Desert strip',
    x: 200,
    y: 0,
    w: 40,
    h: 96,
    buy: 1.3,
    cop: 0.3,
    col: '#f0c060',
  },
  {
    id: 'bay',
    name: 'Bayside Island',
    sub: 'Yachts and money',
    x: 60,
    y: 64,
    w: 100,
    h: 32,
    buy: 1.7,
    cop: 1.2,
    col: '#7ae0d0',
  },
];
const DIST = {};
for (const d of DISTRICTS) DIST[d.id] = d;
function districtAt(px, py) {
  const tx = px / T,
    ty = py / T;
  for (let i = DISTRICTS.length - 1; i >= 1; i--) {
    const d = DISTRICTS[i];
    if (tx >= d.x && tx < d.x + d.w && ty >= d.y && ty < d.y + d.h) return d;
  }
  return DISTRICTS[0];
}
fill(0, 0, MW, MH, 0);
fill(0, 42, 60, 22, 7);
const roadsH = [12, 28],
  roadsV = [18, 42, 74, 110];
const RV = { 18: [0, 40], 42: [0, 40], 74: [0, 52], 110: [0, 38] };
for (const r of roadsH) {
  fill(0, r - 1, 129, 4, 1);
  fill(0, r, 129, 2, 2);
}
for (const c of roadsV) {
  const [a, b] = RV[c];
  fill(c - 1, a, 4, b - a, 1);
  fill(c, a, 2, b - a, 2);
}
for (const r of roadsH) for (const c of roadsV) fill(c, r, 2, 2, 2);
fill(0, 4, 17, 7, 4);
fill(27, 18, 8, 5, 5);
// centre of the park fountain, in world pixels
const FOUNT = { x: 31 * 16, y: 20.5 * 16 };
fill(0, 40, 60, 2, 6);
fill(28, 42, 3, 7, 6);
// The Flats: dry lots
for (let y = 0; y < 39; y++)
  for (let x = 60; x < 90; x++) if (at(x, y) === 0 && hash(x, y, 77) > 0.22) set(x, y, 8);
// Hillcrest: lawns + walls
for (let y = 0; y < 39; y++) for (let x = 91; x < 129; x++) if (at(x, y) === 0) set(x, y, 13);
for (let y = 0; y < 39; y++) if (!((y >= 11 && y <= 14) || (y >= 27 && y <= 30))) set(90, y, 12);
fill(129, 0, 1, 40, 12);
// Harbor
for (let x = 60; x < 130; x++) if (!(x >= 73 && x <= 76)) set(x, 39, 12);
fill(60, 40, 70, 12, 9);
fill(73, 40, 4, 12, 1);
fill(74, 40, 2, 12, 2);
fill(60, 52, 70, 12, 7);
fill(68, 52, 3, 7, 6);
fill(98, 52, 3, 7, 6);
fill(118, 52, 3, 5, 6);
fill(129, 40, 1, 12, 12);
set(129, 44, 9);
set(129, 45, 9);
// Pinewood Canyon
fill(130, 0, 30, 64, 10);
const riverX = (y) => 146 + Math.round(2 * Math.sin(y / 5));
for (let y = 0; y < 64; y++) fill(riverX(y) - 1, y, 3, 1, 11);
for (const by of [10, 40]) for (let k = 0; k < 2; k++) fill(riverX(by + k) - 2, by + k, 5, 1, 6);
fill(130, 44, 12, 2, 14);
fill(137, 10, 2, 36, 14);
fill(139, 10, 6, 2, 14);
fill(150, 40, 2, 16, 14);
fill(144, 40, 6, 2, 14);
fill(131, 40, 10, 8, 14);
fill(149, 4, 10, 11, 8);
// ---- expansion: ocean to the south, Rail Yards, Boardwalk, Mesa Airfield, Bayside Island ----
fill(0, 64, MW, 32, 7);
// Rail Yards
fill(160, 0, 40, 41, 8);
fill(162, 2, 14, 10, 9);
fill(184, 24, 14, 12, 9);
for (let y = 0; y < 41; y++)
  for (let x = 160; x < 200; x++) if (at(x, y) === 8 && hash(x >> 2, y >> 2, 41) < 0.3) set(x, y, 9);
fill(160, 15, 40, 2, 15);
fill(160, 29, 40, 2, 15);
fill(177, 0, 4, 41, 1);
fill(178, 0, 2, 41, 2);
fill(160, 0, 1, 41, 12);
fill(160, 40, 40, 1, 12);
// Mesa Airfield
fill(200, 0, 40, 64, 16);
for (let y = 0; y < 64; y++)
  for (let x = 200; x < 240; x++) if (hash(x >> 2, y >> 2, 43) < 0.22) set(x, y, 8);
fill(204, 7, 32, 5, 9);
fill(208, 21, 4, 20, 9);
fill(200, 0, 1, 41, 12);
fill(200, 45, 1, 19, 12);
// Boardwalk
fill(160, 45, 40, 9, 5);
fill(160, 54, 40, 3, 6);
fill(160, 57, 40, 7, 16);
fill(185, 57, 3, 17, 6);
// coast highway (canyon trail -> Boardwalk -> Mesa)
fill(150, 41, 90, 4, 1);
fill(150, 42, 90, 2, 2);
// Bayside Island
fill(84, 70, 52, 23, 16);
fill(88, 73, 44, 17, 13);
fill(88, 81, 44, 2, 5);
fill(98, 66, 3, 4, 6);
fill(124, 90, 3, 4, 6);
const buildings = [
  { x: 0, y: 0, w: 7, h: 4, wall: '#7a4f4a', roof: '#4a3340', fe: true },
  {
    x: 9,
    y: 0,
    w: 8,
    h: 4,
    wall: '#6a5a7a',
    roof: '#45384a',
    name: "MICHAEL'S APTS",
    door: { x: 12, y: 3 },
    kind: 'prop',
    prop: 'apt',
    sign: '#b8a0e8',
    neon: '#b48ae8',
  },
  {
    x: 21,
    y: 1,
    w: 9,
    h: 8,
    wall: '#8a5a4a',
    roof: '#4a3340',
    name: "BOONE'S",
    door: { x: 25, y: 8 },
    kind: 'rico',
    sign: '#f08a4b',
    neon: '#5ff2ff',
    awn: ['#e06a3a', '#f3ead8'],
    shop: true,
  },
  {
    x: 31,
    y: 1,
    w: 9,
    h: 8,
    wall: '#c9a07a',
    roof: '#6a4a3a',
    name: 'SEAVIEW MOTEL',
    door: { x: 35, y: 8 },
    kind: 'motel',
    sign: '#d9707a',
    neon: '#ff6fd8',
    awn: ['#3a8a9a', '#f3ead8'],
  },
  {
    x: 45,
    y: 1,
    w: 6,
    h: 8,
    wall: '#5a8a9a',
    roof: '#2f4a58',
    name: "JERET'S LAUNDRY",
    door: { x: 47, y: 8 },
    kind: 'prop',
    prop: 'laundry',
    sign: '#9ad8f0',
    neon: '#5ff2ff',
    awn: ['#3a7ac0', '#f3ead8'],
    shop: true,
  },
  { x: 52, y: 2, w: 8, h: 7, wall: '#8a6a52', roof: '#4f3a2f', tower: true },
  {
    x: 1,
    y: 15,
    w: 7,
    h: 9,
    wall: '#4f6a7a',
    roof: '#2f3a48',
    name: "ADEL'S EXCHANGE",
    door: { x: 4, y: 23 },
    kind: 'net',
    sign: '#8fe07a',
    neon: '#5ff2ff',
    awn: ['#3a7a4a', '#f3ead8'],
    shop: true,
  },
  {
    x: 9,
    y: 16,
    w: 7,
    h: 8,
    wall: '#7a6a4a',
    roof: '#4a3a2a',
    name: "LOGAN'S PAWN",
    door: { x: 12, y: 23 },
    kind: 'pawn',
    sign: '#e8c860',
    neon: '#f5c66a',
    awn: ['#6a4a8a', '#f3ead8'],
    shop: true,
  },
  {
    x: 45,
    y: 15,
    w: 15,
    h: 10,
    wall: '#6a2a4a',
    roof: '#3a1530',
    name: 'TIDEWATER CASINO',
    label: 'CASINO',
    door: { x: 52, y: 24 },
    kind: 'casino',
    sign: '#f5c66a',
    neon: '#ff4fd8',
    big: true,
  },
  { x: 1, y: 32, w: 8, h: 6, wall: '#7a6a7a', roof: '#45384a', fe: true },
  { x: 10, y: 32, w: 7, h: 7, wall: '#9a7a5a', roof: '#4f4538' },
  {
    x: 21,
    y: 32,
    w: 10,
    h: 6,
    wall: '#d8d0c0',
    roof: '#5a5a62',
    name: 'COURTHOUSE',
    door: { x: 25, y: 37 },
    kind: 'court',
    sign: '#e8d8a0',
    neon: '#ffe08a',
    style: 'court',
  },
  {
    x: 32,
    y: 32,
    w: 9,
    h: 7,
    wall: '#6a7078',
    roof: '#3a4048',
    name: 'DOCK WAREHOUSE',
    door: { x: 36, y: 38 },
    kind: 'prop',
    prop: 'wh',
    sign: '#c0c8d0',
    neon: '#ffd27a',
  },
  {
    x: 45,
    y: 32,
    w: 7,
    h: 7,
    wall: '#3a3448',
    roof: '#22202c',
    name: "MEGAN'S",
    door: { x: 48, y: 38 },
    kind: 'threads',
    sign: '#ff9ad8',
    neon: '#ff6fd8',
    awn: ['#1a1a22', '#ff6fd8'],
    shop: true,
  },
  {
    x: 53,
    y: 32,
    w: 7,
    h: 6,
    wall: '#d8b07a',
    roof: '#6a4a3a',
    name: 'HOME',
    door: { x: 56, y: 37 },
    kind: 'home',
    sign: '#ffd27a',
    neon: '#ffd27a',
    style: 'cabin',
  },
  // The Flats
  { x: 61, y: 1, w: 10, h: 7, wall: '#7a6a5a', roof: '#3a3430', style: 'boarded' },
  {
    x: 78,
    y: 1,
    w: 10,
    h: 8,
    wall: '#5a4a5a',
    roof: '#2a2430',
    name: "SLY'S",
    door: { x: 82, y: 8 },
    kind: 'fence',
    sign: '#c0a0ff',
    neon: '#b48ae8',
    awn: ['#2a2a2a', '#c0a0ff'],
    style: 'boarded',
    shop: true,
  },
  {
    x: 61,
    y: 16,
    w: 9,
    h: 8,
    wall: '#8a7a62',
    roof: '#4a3a2a',
    name: 'TRAP HOUSE',
    door: { x: 65, y: 23 },
    kind: 'prop',
    prop: 'trap',
    sign: '#d8c8a0',
    neon: '#ff9a6a',
    style: 'boarded',
  },
  { x: 61, y: 32, w: 11, h: 6, wall: '#6a5a4a', roof: '#3a3028', style: 'boarded' },
  { x: 78, y: 32, w: 10, h: 6, wall: '#5a5a5a', roof: '#2a2a2a', style: 'boarded', fe: true },
  // Hillcrest
  { x: 93, y: 1, w: 12, h: 8, wall: '#f0e8d8', roof: '#3a5a8a', style: 'mansion' },
  { x: 93, y: 16, w: 12, h: 9, wall: '#f0e0d0', roof: '#8a3a3a', style: 'mansion' },
  { x: 93, y: 32, w: 12, h: 6, wall: '#e8e8e0', roof: '#3a6a5a', style: 'mansion' },
  {
    x: 114,
    y: 1,
    w: 14,
    h: 9,
    wall: '#f6eedc',
    roof: '#2a3a5a',
    name: 'HILLCREST MANSION',
    door: { x: 120, y: 9 },
    kind: 'prop',
    prop: 'mansion',
    sign: '#e8d8a0',
    neon: '#ffe08a',
    style: 'mansion',
  },
  {
    x: 114,
    y: 16,
    w: 12,
    h: 8,
    wall: '#ece2c8',
    roof: '#2a5a3a',
    name: 'BOUTIQUE',
    door: { x: 119, y: 23 },
    kind: 'boutique',
    sign: '#f0e0a0',
    neon: '#ffe08a',
    awn: ['#1a3a2a', '#f3ead8'],
    style: 'mansion',
    shop: true,
  },
  // Harbor
  {
    x: 62,
    y: 41,
    w: 9,
    h: 6,
    wall: '#5a6a7a',
    roof: '#2a3440',
    name: 'PORT OFFICE',
    door: { x: 66, y: 46 },
    kind: 'port',
    sign: '#ffd27a',
    neon: '#ffd27a',
    style: 'industrial',
  },
  { x: 80, y: 41, w: 12, h: 6, wall: '#6a7a6a', roof: '#3a4a3a', style: 'industrial' },
  { x: 113, y: 41, w: 14, h: 6, wall: '#7a5a4a', roof: '#4a3028', style: 'industrial' },
  // Canyon
  {
    x: 132,
    y: 17,
    w: 7,
    h: 6,
    wall: '#8a5a32',
    roof: '#3a5a2a',
    name: 'RANGER STATION',
    door: { x: 135, y: 22 },
    kind: 'ranger',
    sign: '#c0a060',
    neon: '#ffd27a',
    style: 'cabin',
  },
  {
    x: 151,
    y: 49,
    w: 8,
    h: 6,
    wall: '#9a6a3a',
    roof: '#4a3a2a',
    name: 'RIVERSIDE CABIN',
    door: { x: 154, y: 54 },
    kind: 'prop',
    prop: 'cabin',
    sign: '#c0a060',
    neon: '#ffd27a',
    style: 'cabin',
  },
  // Rail Yards
  {
    x: 162,
    y: 2,
    w: 12,
    h: 8,
    wall: '#6a5a4a',
    roof: '#3a2a20',
    name: 'CHOP SHOP',
    door: { x: 167, y: 9 },
    kind: 'chop',
    sign: '#ff9a5a',
    neon: '#ff9a5a',
    style: 'industrial',
  },
  {
    x: 184,
    y: 2,
    w: 13,
    h: 9,
    wall: '#5a4a4a',
    roof: '#2a2020',
    name: 'THE PIT',
    door: { x: 190, y: 10 },
    kind: 'pit',
    sign: '#ff4a3a',
    neon: '#ff4a3a',
    style: 'boarded',
  },
  { x: 163, y: 18, w: 7, h: 3, wall: '#8a3a2a', roof: '#5a2a1a', style: 'industrial' },
  { x: 186, y: 18, w: 7, h: 3, wall: '#3a5a7a', roof: '#2a3a4a', style: 'industrial' },
  { x: 165, y: 32, w: 7, h: 3, wall: '#5a6a3a', roof: '#3a4a2a', style: 'industrial' },
  { x: 189, y: 32, w: 7, h: 3, wall: '#7a6a3a', roof: '#4a3a20', style: 'industrial' },
  // Boardwalk
  {
    x: 171,
    y: 45,
    w: 10,
    h: 7,
    wall: '#3a6a6a',
    roof: '#1a3a3a',
    name: "TEAL'S TAVERN",
    door: { x: 175, y: 51 },
    kind: 'tavern',
    sign: '#5ad0c8',
    neon: '#5ff2ff',
    awn: ['#1a4a4a', '#f3ead8'],
    shop: true,
  },
  {
    x: 183,
    y: 45,
    w: 9,
    h: 7,
    wall: '#3a2a5a',
    roof: '#1a1430',
    name: 'NEON ALLEY ARCADE',
    label: 'ARCADE',
    door: { x: 187, y: 51 },
    kind: 'arcade',
    sign: '#ff6fd8',
    neon: '#ff4fd8',
    awn: ['#2a1a4a', '#ff6fd8'],
    shop: true,
  },
  {
    x: 193,
    y: 46,
    w: 6,
    h: 5,
    wall: '#c8a070',
    roof: '#8a3a2a',
    name: 'BAIT & BURGERS',
    door: { x: 195, y: 50 },
    kind: 'diner',
    sign: '#f5c66a',
    neon: '#f5c66a',
    style: 'cabin',
  },
  // Mesa Airfield
  {
    x: 204,
    y: 14,
    w: 10,
    h: 7,
    wall: '#8a8a7a',
    roof: '#5a5a4a',
    name: 'HANGAR 3',
    door: { x: 209, y: 20 },
    kind: 'hangar',
    sign: '#f5c66a',
    neon: '#f5c66a',
    style: 'industrial',
  },
  {
    x: 226,
    y: 30,
    w: 9,
    h: 6,
    wall: '#d8c8a8',
    roof: '#a84a3a',
    name: 'ROUTE 9 DINER',
    door: { x: 230, y: 35 },
    kind: 'diner',
    sign: '#ff9a5a',
    neon: '#ff6fd8',
    style: 'cabin',
  },
  // Bayside Island
  {
    x: 90,
    y: 73,
    w: 12,
    h: 7,
    wall: '#f4f0e8',
    roof: '#2a5a8a',
    name: 'YACHT CLUB',
    door: { x: 95, y: 79 },
    kind: 'yacht',
    sign: '#e8d8a0',
    neon: '#7ae0d0',
    style: 'mansion',
  },
  {
    x: 110,
    y: 72,
    w: 18,
    h: 9,
    wall: '#f6e8d0',
    roof: '#c86a4a',
    name: 'PALOMA RESORT',
    label: 'RESORT',
    door: { x: 118, y: 80 },
    kind: 'resort',
    sign: '#ffe08a',
    neon: '#7ae0d0',
    style: 'mansion',
    big: true,
  },
];
for (const b of buildings) fill(b.x, b.y, b.w, b.h, 3);
const trees = [
  [22, 16],
  [25, 15.6],
  [38, 16],
  [39, 23],
  [23, 24],
  [34, 24.4],
  [36, 18],
  [21.6, 21],
  [26.5, 23.8],
  [106, 3],
  [106, 20],
  [107, 34],
  [107, 8],
  [127, 20],
  [124, 31],
  [96, 26],
  [84, 26],
  [67, 9.3],
];
const pines = [];
for (let y = 1; y < 63; y += 2)
  for (let x = 131; x < 159; x += 2) {
    const jx = x + Math.floor(hash(x, y, 5) * 2),
      jy = y + Math.floor(hash(x, y, 6) * 2);
    if (
      hash(x, y, 9) < 0.42 &&
      at(jx, jy) === 10 &&
      at(jx, jy + 1) === 10 &&
      Math.abs(jx - riverX(jy)) > 3 &&
      !(jx >= 130 && jx <= 142 && jy >= 38 && jy <= 48) &&
      !(jx >= 136 && jx <= 139) &&
      !(jx >= 131 && jx <= 140 && jy >= 15 && jy <= 25) &&
      !(jx >= 148 && jy >= 3 && jy <= 15) &&
      !(jx >= 149 && jy >= 47 && jy <= 57)
    )
      pines.push([jx, jy]);
  }
const lamps = [];
for (const r of roadsH) for (let x = 3; x < 128; x += 8) if (x !== 91 && x !== 89) lamps.push([x, r - 1]);
for (const c of roadsV) {
  const [a, b] = RV[c];
  for (let y = a + 4; y < Math.min(b, 40); y += 9)
    if (!roadsH.some((r) => Math.abs(r - y) < 3)) lamps.push([c - 1, y]);
}
for (let x = 5; x < MW; x += 10) if (x < 27 || x > 31) if (x < 60) lamps.push([x, 40]);
for (let x = 64; x < 128; x += 12) lamps.push([x, 51]);
lamps.push([15, 5]);
lamps.push([28, 46]);
lamps.push([136, 41]);
for (let x = 154; x < 238; x += 10) if (x !== 174 && x !== 204) lamps.push([x, 41]);
for (let x = 162; x < 199; x += 9) lamps.push([x, 54]);
lamps.push([210, 40]);
lamps.push([92, 81]);
lamps.push([108, 81]);
lamps.push([128, 81]);
const HOME = {
  shelter: { x: 1, y: 6 },
  pots: [
    [8, 6],
    [9, 6],
    [10, 6],
    [11, 6],
    [8, 8],
    [9, 8],
    [10, 8],
    [11, 8],
  ],
  chest: { x: 5, y: 7 },
};
const LOT_POTS = [
  [79, 18],
  [81, 18],
  [83, 18],
  [79, 21],
  [81, 21],
  [83, 21],
];
const CLEAR_POTS = [
  [150, 6],
  [152, 6],
  [154, 6],
  [156, 6],
  [150, 9],
  [152, 9],
  [154, 9],
  [156, 9],
];
const BOARD = { x: 28, y: 17 };
const BUS = [
  { d: 'down', x: 16, y: 27 },
  { d: 'flats', x: 70, y: 27 },
  { d: 'hill', x: 101, y: 27 },
  { d: 'harbor', x: 79, y: 40 },
  { d: 'canyon', x: 133, y: 46 },
  { d: 'rail', x: 176, y: 38 },
  { d: 'board', x: 168, y: 44 },
  { d: 'mesa', x: 204, y: 44 },
];
const FERRY = [
  { at: 'harbor', x: 99, y: 57, to: 1 },
  { at: 'bay', x: 99, y: 67, to: 0 },
];
const GATES = [
  { id: 'harbor', x: 73, y: 39, w: 4, h: 1 },
  { id: 'harbor', x: 60, y: 40, w: 1, h: 2 },
  { id: 'hill', x: 90, y: 11, w: 1, h: 4 },
  { id: 'hill', x: 90, y: 27, w: 1, h: 4 },
  { id: 'canyon', x: 129, y: 44, w: 1, h: 2 },
  { id: 'rail', x: 177, y: 40, w: 4, h: 1 },
  { id: 'mesa', x: 200, y: 41, w: 1, h: 4 },
];
const GATE_INFO = {
  harbor: { name: 'Harbor gate', need: 'Get a dock pass from Dre in the Flats (Chapter 3).' },
  hill: { name: 'Hillcrest gate', need: 'An invitation (Chapter 5) and at least 6 drip. Dress the part.' },
  canyon: { name: 'Canyon trail', need: 'Captain Ines has to clear the trail (Chapter 4).' },
  rail: { name: 'Rail Yards gate', need: 'The yard crew lets you in once you reach Chapter 6.' },
  mesa: { name: 'Airfield gate', need: 'The airfield opens to you in Chapter 7.' },
};
const gateOpen = (id) => (id === 'hill' ? S.unlock.hill && drip() >= 6 : !!S.unlock[id]);
const solids = [];
const addSolid = (x, y, w, h) => solids.push({ x, y, w, h });

// Mesa farm plots (sold behind the Route 9 Diner)
const FARM_SIGN = { x: 212, y: 48 };
const FARM_POTS = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) FARM_POTS.push([214 + c * 2, 50 + r * 2]);
