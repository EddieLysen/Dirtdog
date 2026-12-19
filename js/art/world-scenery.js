'use strict';
// ---------- WORLD SCENERY: depth and lived-in detail ----------
// Drawn once into the prerendered world (base, and canopy for treetops), so it costs nothing per
// frame. Everything is placed with hash(), so it's identical on every load, and nothing here adds a
// solid: collisions stay exactly what the map and the props in world-prerender.js set.
// Light falls from the top left: shadows go down and to the right.

// How dirty each district is: the Flats are the worst, Hillcrest and the island are spotless.
const GRIME = {
  down: 0.5,
  flats: 1,
  hill: 0,
  harbor: 0.6,
  canyon: 0,
  rail: 0.8,
  board: 0.45,
  mesa: 0.25,
  bay: 0,
};
// Warm light pools under shop signs at night ({x, y} world pixels), stamped by drawLights.
const lightPools = [];
let sceneKeep = null;
// Tiles that stay clear of props: doors, stops, the board, the player's alley home, every pot and
// plot, the gates and the harbor crate drop.
function sceneKeepOut() {
  if (sceneKeep) return sceneKeep;
  const k = new Set(),
    add = (x0, y0, x1, y1) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) k.add(y * MW + x);
    };
  for (const b of buildings) if (b.door) add(b.door.x - 1, b.door.y, b.door.x + 1, b.door.y + 2);
  for (const s of BUS) add(s.x - 2, s.y - 2, s.x + 1, s.y + 1);
  for (const f of FERRY) add(f.x - 1, f.y - 2, f.x + 1, f.y + 1);
  add(BOARD.x - 1, BOARD.y - 2, BOARD.x + 2, BOARD.y + 1);
  add(0, 4, 12, 10);
  for (const [x, y] of LOT_POTS.concat(CLEAR_POTS, FARM_POTS)) add(x - 1, y - 1, x + 1, y + 1);
  add(FARM_SIGN.x - 1, FARM_SIGN.y - 1, FARM_SIGN.x + 1, FARM_SIGN.y + 1);
  for (const g of GATES) add(g.x - 1, g.y - 1, g.x + g.w, g.y + g.h);
  add(100, 41, 102, 43);
  return (sceneKeep = k);
}
const sceneFree = (tx, ty) => !sceneKeepOut().has(ty * MW + tx);
function sceneR(g) {
  return (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
}
function sceneOval(g, x, y, rx, ry, col) {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 7);
  g.fill();
}
// A hairline crack that wanders right from (x, y), sometimes with a weed at the end.
function sceneCrack(R, x, y, s, len, col, weed) {
  let cx = x,
    cy = y;
  for (let k = 0; k < len; k++) {
    R(cx, cy, 1, 1, col);
    const r = hash(s, k, 31);
    cx += r < 0.8 ? 1 : 0;
    cy += r < 0.3 ? -1 : r > 0.7 ? 1 : 0;
    if (k === 2 && hash(s, 3, 32) < 0.5) R(cx, cy + 1, 1, 2, col);
  }
  if (weed) {
    R(cx, cy - 1, 1, 2, '#4a7a34');
    R(cx - 1, cy - 2, 1, 1, '#6aa04a');
    R(cx + 1, cy - 2, 1, 1, '#6aa04a');
  }
}
function sceneLitter(R, x, y, v) {
  const k = Math.floor(v * 6);
  if (k === 0) {
    R(x, y, 3, 2, '#e8e4dc'); // paper
    R(x + 1, y + 1, 2, 1, '#b8b2a8');
  } else if (k === 1) {
    R(x, y, 3, 1, '#c8504a'); // crushed can
    R(x + 3, y, 1, 1, '#d8d8e0');
  } else if (k === 2) {
    R(x, y, 2, 3, '#f2ece0'); // cup
    R(x, y + 1, 2, 1, '#d84a4a');
  } else if (k === 3) {
    R(x, y, 2, 1, '#e8d8b0'); // cigarette butts
    R(x + 3, y + 1, 2, 1, '#e8d8b0');
    R(x + 2, y + 1, 1, 1, '#c87a3a');
  } else if (k === 4) {
    R(x, y, 4, 2, '#5a8ab0'); // wrapper
    R(x + 1, y, 2, 1, '#e8c040');
  } else {
    R(x, y, 1, 3, '#3a7a4a'); // bottle
    R(x, y, 1, 1, '#8ad0a0');
  }
}
function sceneOil(x, y, s) {
  sceneOval(bg, x, y, 5 + s * 3, 2 + s, 'rgba(14,10,22,.22)');
  sceneOval(bg, x - 1, y, 2 + s, 1, 'rgba(14,10,22,.18)');
  bg.fillStyle = 'rgba(120,90,170,.18)';
  bg.fillRect(Math.round(x + 1), Math.round(y - 1), 2, 1);
}
// Ground detail, drawn before buildings and props so nothing here covers them.
function sceneryGround() {
  const R = sceneR(bg);
  const nearCross = (tx, ty, horiz) =>
    horiz ? roadsV.some((c) => tx >= c - 3 && tx <= c + 4) : roadsH.some((r) => ty >= r - 3 && ty <= r + 4);
  for (let ty = 0; ty < MH; ty++)
    for (let tx = 0; tx < MW; tx++) {
      const t = at(tx, ty);
      if (t === 3 || t === 7 || t === 11 || t === 12 || t === 15) continue;
      const x = tx * T,
        y = ty * T,
        d = districtAt(x + 8, y + 8).id,
        gr = GRIME[d] || 0,
        h1 = hash(tx, ty, 101),
        h2 = hash(tx, ty, 102),
        h3 = hash(tx, ty, 103),
        free = sceneFree(tx, ty);
      if (t === 2) {
        // the curb drops a shadow onto the road
        if (at(tx, ty - 1) === 1) {
          R(x, y, 16, 1, 'rgba(12,6,22,.4)');
          R(x, y + 1, 16, 1, 'rgba(12,6,22,.18)');
        }
        if (at(tx - 1, ty) === 1) {
          R(x, y, 1, 16, 'rgba(12,6,22,.4)');
          R(x + 1, y, 1, 16, 'rgba(12,6,22,.18)');
        }
        // storm drains in the gutter, away from crosswalks
        if (h1 < 0.14 && at(tx, ty + 1) === 1 && !nearCross(tx, ty, true)) {
          R(x + 4, y + 12, 9, 3, '#1a1620');
          for (let k = 5; k < 13; k += 2) R(x + k, y + 13, 1, 1, '#4a4450');
          R(x + 4, y + 11, 9, 1, '#5a5460');
        } else if (h1 < 0.14 && at(tx + 1, ty) === 1 && !nearCross(tx, ty, false)) {
          R(x + 12, y + 4, 3, 9, '#1a1620');
          for (let k = 5; k < 13; k += 2) R(x + 13, y + k, 1, 1, '#4a4450');
          R(x + 11, y + 4, 1, 9, '#5a5460');
        }
        // round manhole covers in the lanes (the square grates are in buildWorld)
        const lane =
          at(tx, ty - 1) === 2 && at(tx, ty + 1) === 2 && at(tx - 1, ty) === 2 && at(tx + 1, ty) === 2;
        if (lane && h2 < 0.03 && hash(tx, ty, 7) >= 0.08) {
          sceneOval(bg, x + 8, y + 8, 5, 4, '#26222c');
          sceneOval(bg, x + 8, y + 8, 4, 3, '#4a4652');
          R(x + 5, y + 8, 7, 1, '#36323e');
          R(x + 8, y + 6, 1, 5, '#36323e');
          R(x + 6, y + 6, 2, 1, '#6a6672');
        }
        if (gr > 0.3 && h3 < 0.05 * gr) sceneOil(x + 4 + h1 * 8, y + 5 + h2 * 6, h3 * 10);
        if (d === 'flats' && h3 > 0.97) {
          // skid marks
          R(x + 1, y + 5, 12, 1, 'rgba(20,14,26,.35)');
          R(x + 2, y + 9, 12, 1, 'rgba(20,14,26,.35)');
        }
        continue;
      }
      if (!free) continue;
      if (t === 1 || t === 4 || t === 5) {
        const pc = t === 4 ? 0.3 : t === 5 ? 0.02 : 0.12;
        const col = t === 4 ? '#5e5048' : t === 5 ? '#8c7060' : '#7a6658';
        if (gr > 0 && h1 < pc + (t === 5 ? 0.08 : 0.3) * gr)
          sceneCrack(
            R,
            x + 1 + Math.floor(h2 * 7),
            y + 3 + Math.floor(h3 * 9),
            tx * 977 + ty,
            5 + Math.floor(h2 * 5),
            col,
            gr > 0.3 && h3 < gr * 0.6,
          );
        if (gr > 0 && h2 < 0.05 + 0.14 * gr) {
          const lx = x + 2 + Math.floor(hash(tx, ty, 104) * 10),
            ly = y + 3 + Math.floor(hash(tx, ty, 105) * 9);
          sceneLitter(R, lx, ly, hash(tx, ty, 106));
        }
        if (gr > 0 && h3 > 0.86) {
          // gum and old stains
          R(x + Math.floor(h1 * 14), y + Math.floor(h2 * 14), 1, 1, '#6a5a52');
          R(x + Math.floor(h2 * 14), y + Math.floor(h1 * 14), 2, 1, '#8a786c');
        }
        if (t === 4 && h3 < 0.12) sceneOil(x + 8, y + 8, h1 * 2);
        // weeds where the wall meets the ground
        if (at(tx, ty - 1) === 3 && gr > 0 && h3 < 0.25 + 0.4 * gr) {
          const wx = x + 2 + Math.floor(h1 * 11);
          R(wx, y, 1, 3, '#3f6a2e');
          R(wx - 1, y + 1, 1, 2, '#5a9a3c');
          R(wx + 1, y + 1, 1, 1, '#72b44c');
          if (gr > 0.6) R(wx + 4, y, 1, 2, '#5a9a3c');
        }
        continue;
      }
      if (t === 0) {
        if (at(tx, ty - 1) === 3 && gr > 0 && h3 < 0.5) {
          const wx = x + 2 + Math.floor(h1 * 10);
          R(wx, y, 1, 4, '#3a6a2a');
          R(wx + 1, y + 1, 2, 3, '#82b05e');
          R(wx + 4, y, 1, 3, '#3a6a2a');
        }
        if (gr > 0.3 && h2 < 0.04 * gr)
          sceneLitter(R, x + 3 + Math.floor(h1 * 9), y + 4 + Math.floor(h3 * 8), h3);
        continue;
      }
      if (t === 8) {
        if (gr >= 0.6 && h2 < 0.05 * gr)
          sceneLitter(R, x + 3 + Math.floor(h1 * 9), y + 3 + Math.floor(h3 * 9), h1);
        if (d === 'rail' && h1 < 0.1) {
          // rust bloom and loose bolts
          sceneOval(bg, x + 8, y + 9, 4, 2, 'rgba(150,70,30,.25)');
          R(x + 5 + Math.floor(h2 * 6), y + 7, 1, 1, '#4a4a52');
        }
        if (d === 'mesa' && h1 < 0.08) {
          R(x + 3 + Math.floor(h2 * 9), y + 6 + Math.floor(h3 * 6), 2, 1, '#8a7a6a');
          R(x + 9, y + 11, 1, 1, '#6a5a4a');
        }
        if (gr >= 0.6 && h3 < 0.05) sceneOil(x + 8, y + 9, 1);
        continue;
      }
      if (t === 9) {
        if (h3 < 0.03 + 0.04 * gr) sceneOil(x + 4 + h1 * 8, y + 5 + h2 * 6, h1 * 3);
        if (gr > 0 && h1 < 0.18 * gr)
          sceneCrack(
            R,
            x + 1 + Math.floor(h2 * 7),
            y + 4 + Math.floor(h3 * 8),
            tx * 911 + ty,
            6,
            '#6a6e74',
            false,
          );
        if (d === 'harbor') {
          const tile = (tx - 61) % 3 !== 0;
          if (at(tx, ty + 1) === 7 && tile && h2 < 0.35) {
            // a coil of mooring rope
            sceneOval(bg, x + 9, y + 9, 5, 3.5, '#8a6a3a');
            sceneOval(bg, x + 9, y + 9, 4, 2.6, '#c8a868');
            sceneOval(bg, x + 9, y + 9, 2.4, 1.4, '#8a6a3a');
            sceneOval(bg, x + 9, y + 9, 1.4, 0.8, '#5a4428');
            R(x + 13, y + 9, 3, 1, '#c8a868');
          }
          if (at(tx, ty - 1) === 12 && h2 < 0.2 && !(tx >= 64 && tx <= 72) && !(tx >= 94 && tx <= 102)) {
            // a pallet against the harbor wall
            R(x + 2, y + 2, 12, 8, '#6a4a2a');
            for (let k = 0; k < 8; k += 3) R(x + 2, y + 2 + k, 12, 2, '#b08a5a');
            R(x + 3, y + 10, 12, 1, 'rgba(10,6,20,.3)');
          }
          const coil = at(tx, ty + 1) === 7 && tile && h2 < 0.35;
          if (
            !coil &&
            h1 > 0.9 &&
            (at(tx, ty + 1) === 7 || at(tx, ty + 2) === 7) &&
            !(tx >= 64 && tx <= 72) &&
            !(tx >= 94 && tx <= 102)
          ) {
            // a fish crate
            R(x + 4, y + 5, 8, 6, '#3a2418');
            R(x + 5, y + 6, 6, 4, '#a87a48');
            R(x + 5, y + 8, 6, 1, '#7a5a30');
            R(x + 6, y + 6, 3, 1, '#c0d8e0');
            R(x + 12, y + 6, 1, 5, 'rgba(10,6,20,.3)');
          }
        }
        continue;
      }
      if (t === 10) {
        if (h1 < 0.3) {
          // pinecones
          const px = x + 2 + Math.floor(h2 * 11),
            py = y + 3 + Math.floor(h3 * 10);
          R(px, py, 2, 3, '#5a3a20');
          R(px, py, 1, 1, '#8a6a3a');
          if (h1 < 0.12) {
            R(px + 5, py + 2, 2, 2, '#5a3a20');
            R(px + 5, py + 2, 1, 1, '#8a6a3a');
          }
        }
        if (h2 > 0.9) {
          // a few stones
          R(x + 3, y + 10, 4, 2, '#6a6a62');
          R(x + 3, y + 10, 3, 1, '#8a8a80');
          R(x + 8, y + 12, 2, 1, '#7a7a70');
          R(x + 4, y + 12, 3, 1, 'rgba(10,14,8,.3)');
        }
        if (
          h3 < 0.035 &&
          at(tx + 1, ty) === 10 &&
          Math.abs(tx - riverX(ty)) > 3 &&
          !pines.some(([px, py]) => Math.abs(px - tx) <= 1 && Math.abs(py - ty) <= 1)
        ) {
          // a fallen log, mossy on top
          R(x + 3, y + 11, 24, 2, 'rgba(10,14,8,.35)');
          R(x + 2, y + 5, 22, 6, '#3a2418');
          R(x + 3, y + 6, 20, 4, '#6a4428');
          R(x + 3, y + 6, 20, 1, '#8a6038');
          for (let k = 5; k < 21; k += 4) R(x + k, y + 8, 2, 1, '#4a2e1a');
          R(x + 6, y + 5, 4, 1, '#5a8a3a');
          R(x + 14, y + 5, 3, 1, '#4a7a32');
          R(x + 22, y + 5, 3, 6, '#3a2418');
          R(x + 22, y + 6, 2, 4, '#c09a6a');
          R(x + 22, y + 7, 1, 2, '#8a6a42');
        }
        continue;
      }
      if (t === 13) {
        // hedges and flowerbeds where the lawn meets a path or a wall
        const run = hash(tx >> 2, ty, 107) < 0.6;
        if (run && (at(tx, ty + 1) === 1 || at(tx, ty + 1) === 5)) {
          R(x, y + 10, 16, 5, '#2f6a2a');
          R(x, y + 10, 16, 1, '#4a8a3a');
          for (let k = 1; k < 16; k += 3) R(x + k, y + 11, 1, 1, '#5aa044');
          R(x, y + 15, 16, 1, 'rgba(10,20,8,.35)');
        } else if (at(tx, ty - 1) === 3 || (run && at(tx, ty - 1) === 1)) {
          R(x, y, 16, 4, '#5a3a28');
          R(x, y + 4, 16, 1, '#3f6a2e');
          for (let k = 1; k < 16; k += 3) {
            R(x + k, y + 1, 1, 2, '#4a8a3a');
            R(x + k, y, 1, 1, pick2(['#e86aa8', '#f5d04a', '#f3ead8', '#b48ae8'], hash(tx, k, 108) * 40));
          }
        }
        continue;
      }
      if (t === 16) {
        if (h1 < 0.1) {
          R(x + Math.floor(h2 * 14), y + Math.floor(h3 * 14), 1, 1, h2 < 0.5 ? '#f8e8e0' : '#e8a8a0');
          R(x + Math.floor(h3 * 14), y + Math.floor(h2 * 14), 1, 1, '#c8b080');
        }
        if (at(tx, ty + 1) === 7 && h2 < 0.3) {
          R(x + 2 + Math.floor(h1 * 8), y + 13, 4, 1, '#3a6a3a');
          R(x + 3 + Math.floor(h1 * 8), y + 12, 2, 1, '#4a7a3a');
        }
        if (gr > 0.3 && h3 < 0.03) sceneLitter(R, x + 4, y + 6, h1);
      }
    }
}
// Soft shadows the buildings and street lamps cast down and to the right.
function sceneryShadows() {
  for (const b of buildings) {
    const x = b.x * T,
      y = b.y * T,
      w = b.w * T,
      h = b.h * T;
    bg.fillStyle = 'rgba(14,8,24,.13)';
    for (const o of [2, 4, 6, 8]) {
      bg.fillRect(x + w, y + o, Math.min(o + 1, 9), h);
      bg.fillRect(x + o + 2, y + h, w, Math.min(o >> 1, 4) + 1);
    }
  }
  bg.fillStyle = 'rgba(14,8,24,.2)';
  for (const [lx, ly] of lamps) {
    const x = lx * T + 11,
      y = ly * T + 10;
    for (let k = 0; k < 10; k++) bg.fillRect(x + k, y + (k >> 1), 2, 1);
  }
}
// The wall under the windows: a darker plinth, edge shading and a brick texture per building.
function facadeBase(b, x, y, w, h, wl) {
  const R = sceneR(bg),
    sty = b.style || 'brick';
  if (sty === 'court') return;
  if (sty === 'brick' || sty === 'boarded')
    for (let j = 12; j < h - 4; j += 4) {
      const off = (j / 4) % 2 ? 4 : 0;
      for (let i = off; i < w; i += 8) {
        const v = hash(b.x * 31 + i, b.y * 17 + j, 109);
        if (v < 0.22) R(x + i + 1, y + j + 1, 7, 3, shade(wl, v < 0.11 ? 0.08 : -0.08));
      }
    }
  if (sty === 'industrial')
    for (let i = 4; i < w; i += 13) {
      const v = hash(b.x, i, 110);
      if (v < 0.5) R(x + i, y + 14, 1, 6 + Math.floor(v * 30), 'rgba(140,70,30,.35)');
    }
  const plinth = sty === 'mansion' ? shade(wl, -0.12) : shade(wl, -0.32);
  R(x, y + h - 4, w, 1, shade(wl, 0.1));
  R(x, y + h - 3, w, 3, plinth);
  R(x, y + 11, 1, h - 11, shade(wl, 0.16));
  R(x + w - 2, y + 11, 2, h - 11, shade(wl, -0.22));
}
// Sills, glass glints and the shadow under each lintel for the windows one building just added.
function facadeWindows(b, from) {
  const R = sceneR(bg),
    sty = b.style || 'brick';
  for (let i = from; i < windows.length; i++) {
    const w = windows[i];
    if (sty === 'boarded' && !w.lit) continue;
    R(w.x, w.y, w.w, 1, 'rgba(10,8,24,.35)');
    if (hash(w.x, w.y, 127) < 0.5) R(w.x + w.w - 2, w.y + 1, 1, 1, '#c8dcf0');
    if (w.shop) continue;
    if (sty === 'mansion') {
      R(w.x - 2, w.y + w.h + 1, w.w + 4, 1, '#fffaf0');
      R(w.x - 2, w.y + w.h + 2, w.w + 4, 1, 'rgba(0,0,0,.2)');
    } else if (sty === 'industrial' || sty === 'cabin') {
      R(w.x - 1, w.y + w.h + (sty === 'cabin' ? 1 : 1), w.w + 2, 1, shade(b.wall, 0.25));
      R(w.x - 1, w.y + w.h + 2, w.w + 2, 1, 'rgba(0,0,0,.25)');
    }
    // grime streaks under the sills in rough parts of town
    const gr = GRIME[districtAt(w.x, w.y).id] || 0;
    if (gr >= 0.6 && hash(w.x, w.y, 111) < gr * 0.35)
      R(
        w.x + 1 + Math.floor(hash(w.x, w.y, 112) * (w.w - 2)),
        w.y + w.h + 3,
        1,
        3 + Math.floor(hash(w.y, w.x, 113) * 4),
        'rgba(30,20,20,.25)',
      );
  }
}
const TAGS = ['DOGZ', 'VYPR', 'ZOOT', 'KRUE', 'MOXI', 'TUFF', 'RAZE'];
// Posters, flyers, a tag or two and flower planters, placed only where they cover nothing:
// never a window, door, sign, awning or fire escape.
function facadeProps(b, from, signFrom) {
  const R = sceneR(bg),
    x = b.x * T,
    y = b.y * T,
    w = b.w * T,
    h = b.h * T,
    d = districtAt(x + w / 2, y + h - 4).id,
    gr = GRIME[d] || 0;
  if (b.style === 'court' || b.style === 'mansion' || gr === 0) return facadePlanters(b, d, gr);
  const busy = [];
  for (let i = from; i < windows.length; i++)
    busy.push([windows[i].x - 3, windows[i].y - 3, windows[i].w + 6, windows[i].h + 7]);
  for (let i = signFrom; i < signs.length; i++)
    busy.push([signs[i].x - 2, signs[i].y - 2, signs[i].w + 4, signs[i].h + 6]);
  if (b.door) busy.push([b.door.x * T - 12, b.door.y * T - 22, 40, 40]);
  if (b.fe) busy.push([x + w - 32, y, 30, h]);
  if (b.style === 'boarded' || (b.x === 0 && b.y === 0)) busy.push([x, y + h - 16, w, 12]);
  const fits = (a, c, pw, ph) =>
    a >= x + 2 &&
    a + pw <= x + w - 3 &&
    !busy.some(([bx, by, bw, bh]) => a < bx + bw && a + pw > bx && c < by + bh && c + ph > by);
  // a tag, low on the wall
  if (gr >= 0.45 && !(b.shop && gr < 0.8) && hash(b.x, b.y, 114) < gr * 0.75) {
    const word = pick2(TAGS, hash(b.x * 7 + b.y, b.w, 115) * TAGS.length * 9),
      tw = pfWidth(word) + 4,
      ty = y + h - 13;
    for (let a = x + 4 + Math.floor(hash(b.y, b.x, 116) * 20); a < x + w - tw; a += 7)
      if (fits(a, ty, tw, 9)) {
        const c1 = pick2(
          ['#e86aa8', '#5ff2ff', '#f5d04a', '#8fe07a', '#b48ae8', '#ff6a5a'],
          hash(b.x, 3, 117) * 60,
        );
        const rr = pfRects(word, a + 2, ty + 2);
        for (const [p, q, pw, ph] of rr) R(p + 1, q + 1, pw, ph, '#1a1418');
        for (const [p, q, pw, ph] of rr) R(p, q, pw, ph, c1);
        R(a + 1, ty + 8, tw - 3, 1, c1);
        R(a + 3, ty + 8, 1, 3, c1);
        R(a + tw - 4, ty + 8, 1, 2, c1);
        busy.push([a - 2, ty - 2, tw + 4, 13]);
        break;
      }
  }
  // posters and flyers at eye level
  const n = Math.round(gr * (w / 40) * (0.5 + hash(b.x, b.y, 118)));
  for (let k = 0, tries = 0; k < n && tries < 40; tries++) {
    const a = x + 3 + Math.floor(hash(b.x + tries, b.y, 119) * (w - 10)),
      c = y + h - 17 + Math.floor(hash(b.x, b.y + tries, 120) * 6),
      big = hash(tries, b.x, 121) < 0.5,
      pw = big ? 6 : 4,
      ph = big ? 7 : 5;
    if (!fits(a, c, pw, ph)) continue;
    const col = pick2(['#f2ece0', '#f5d04a', '#e8a0c0', '#a8d8f0', '#f2ece0'], hash(a, c, 122) * 50);
    R(a + 1, c + 1, pw, ph, 'rgba(10,6,20,.3)');
    R(a, c, pw, ph, col);
    R(a + 1, c + 1, pw - 2, 1, '#3a2a2a');
    if (big) {
      R(a + 1, c + 3, pw - 2, 2, pick2(['#c84a4a', '#3a6aa8', '#2a2a32'], hash(a, c, 123) * 30));
      R(a + 1, c + 6, 2, 1, '#6a5a5a');
    } else R(a + 1, c + 3, 2, 1, '#6a5a5a');
    if (gr >= 0.8 && hash(a, c, 124) < 0.5) R(a + pw - 1, c + ph - 2, 1, 2, shade(b.wall, -0.1)); // torn corner
    busy.push([a - 2, c - 1, pw + 4, ph + 2]);
    k++;
  }
  facadePlanters(b, d, gr);
}
// Planters either side of a shop door; the Flats only get a dead one.
function facadePlanters(b, d, gr) {
  if (!b.door || !(b.shop || b.kind) || b.prop === 'wh' || b.big) return;
  const R = sceneR(bg),
    dx = b.door.x * T,
    gy = (b.y + b.h) * T;
  if (at(b.door.x, b.door.y + 1) === 2) return;
  for (const [px, side] of [
    [dx - 12, -1],
    [dx + 20, 1],
  ]) {
    if (side > 0 && b.prop) continue;
    if (px < b.x * T + 2 || px + 9 > (b.x + b.w) * T - 2) continue;
    if (lamps.some(([lx, ly]) => Math.abs(lx * T + 9 - (px + 4)) < 12 && Math.abs(ly * T - gy) < 16))
      continue;
    if (hash(b.x, side, 125) < (d === 'hill' || d === 'bay' ? 0 : 0.25)) continue;
    R(px + 1, gy + 5, 10, 1, 'rgba(10,6,20,.3)');
    R(px, gy, 9, 5, '#3a2418');
    R(px + 1, gy + 1, 7, 3, d === 'hill' || d === 'bay' ? '#d8d0c0' : '#8a5a3a');
    R(px + 1, gy + 1, 7, 1, d === 'hill' || d === 'bay' ? '#f2ece0' : '#a8744a');
    if (gr >= 0.9) {
      R(px + 2, gy - 3, 1, 3, '#6a5a3a');
      R(px + 5, gy - 2, 1, 2, '#7a6a4a');
      R(px + 3, gy - 4, 1, 1, '#6a5a3a');
    } else {
      R(px + 1, gy - 3, 7, 3, '#3f7a35');
      R(px + 2, gy - 4, 5, 1, '#5a9a44');
      for (let k = 1; k < 8; k += 2)
        R(
          px + k,
          gy - 3 - (k & 2 ? 1 : 0),
          1,
          1,
          pick2(['#e86aa8', '#f5d04a', '#f3ead8', '#ff6a5a', '#b48ae8'], hash(b.x, k + side, 126) * 50),
        );
    }
  }
}
// A light pool on the ground in front of every lit storefront, for drawLights.
function sceneSignPool(b) {
  if (!b.door) return;
  lightPools.push({ x: b.door.x * T + 8, y: (b.door.y + 1) * T + 4, big: !!b.big });
}
// Trash bags heaped against the alley dumpster.
function sceneTrashBags() {
  const R = sceneR(bg);
  for (const [x, y, s] of [
    [6 * T + 25, 4 * T + 13, 1],
    [6 * T + 31, 4 * T + 16, 0.8],
    [6 * T - 6, 4 * T + 16, 0.9],
  ]) {
    sceneOval(bg, x + 2, y + 5, 6 * s, 2, 'rgba(10,6,20,.3)');
    sceneOval(bg, x, y, 5 * s, 4.5 * s, '#141218');
    sceneOval(bg, x, y, 4 * s, 3.6 * s, '#2a2830');
    R(x - 2, y - 2, 2, 1, '#5a5866');
    R(x - 1, y - 5 * s, 2, 2, '#141218');
  }
}
