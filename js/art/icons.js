'use strict';
// ---------- ICONS ----------
const iconURL = {},
  iconCv = {};
function icon(id) {
  if (iconURL[id]) return iconURL[id];
  const [c, g] = mk(16, 16),
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  const it = ITEMS[id];
  if (it && it.type === 'furn') {
    const F = FURN[id],
      sc = 16 / (Math.max(F.w, F.h) * 16 + 4);
    g.save();
    g.translate(2, F.h > 1 ? 1 : 4);
    g.scale(sc, sc);
    drawDecor(g, id, 0, F.h > 1 ? 8 : 6, 0.3);
    g.restore();
    iconCv[id] = c;
    iconURL[id] = c.toDataURL();
    return iconURL[id];
  }
  if (id === 'can') {
    // galvanized watering can: rivets, long spout with a sprinkler rose, a few drops
    const L = (x0, y0, x1, y1, col) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++)
        R(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1, 1, col);
    };
    R(2, 6, 9, 8, '#140c14');
    R(3, 6, 8, 7, '#9aa8b6');
    R(3, 6, 2, 7, '#d4e0ea');
    R(9, 6, 2, 7, '#6a7886');
    R(3, 9, 8, 1, '#6a7886');
    R(4, 9, 1, 1, '#b8c6d2');
    R(3, 5, 8, 1, '#7a8896');
    L(4, 5, 5, 2, '#6a7886');
    R(5, 2, 4, 1, '#6a7886');
    L(9, 2, 10, 5, '#6a7886');
    L(11, 11, 14, 5, '#9aa8b6');
    L(11, 10, 13, 6, '#d4e0ea');
    R(13, 3, 2, 3, '#6a7886');
    R(14, 3, 1, 1, '#d4e0ea');
    R(15, 4, 1, 1, '#6fd6ff');
    R(15, 6, 1, 1, '#6fd6ff');
    R(3, 13, 8, 1, '#5a6672');
  } else if (id === 'rod') {
    for (let i = 0; i < 12; i++) R(2 + i, 13 - i, 1, 2, i < 5 ? '#5a3a2a' : '#c09060');
    R(4, 10, 3, 3, '#8a8a96');
    R(5, 11, 1, 1, '#2a2a32');
    for (let y = 3; y < 13; y++) R(14, y, 1, 1, '#d8e8f0');
    R(13, 12, 2, 1, '#a0a0aa');
    R(13, 13, 1, 1, '#a0a0aa');
  } else if (it.type === 'seed') {
    const s = STRAINS[it.strain];
    R(3, 2, 10, 13, '#2a2228');
    R(4, 3, 8, 11, '#e8dcc0');
    R(4, 3, 8, 2, '#c9b890');
    R(4, 6, 8, 1, s.bud);
    R(7, 8, 2, 4, s.leaf);
    R(5, 9, 2, 1, s.leaf);
    R(9, 9, 2, 1, s.leaf);
    R(6, 8, 1, 1, shade(s.leaf, 0.3));
    R(4, 13, 8, 1, s.bud);
  } else if (it.type === 'product' && !it.hard) {
    const s = STRAINS[it.strain];
    R(2, 3, 12, 12, '#2a2228');
    R(3, 4, 10, 10, '#d8e4ea');
    R(3, 4, 10, 2, '#c03a3a');
    R(3, 6, 10, 1, '#a8b4ba');
    R(5, 8, 3, 3, s.bud);
    R(8, 9, 3, 3, shade(s.bud, -0.2));
    R(6, 11, 3, 2, s.bud);
    R(6, 8, 1, 1, '#e8903a');
    R(9, 10, 1, 1, '#fffbe8');
    R(12, 6, 1, 7, '#ffffff');
  } else if (id === 'fert') {
    R(3, 3, 10, 12, '#2a2228');
    R(4, 4, 8, 10, '#9a7a4a');
    R(4, 4, 8, 2, '#7a5a3a');
    R(5, 7, 6, 4, '#5aa848');
    R(7, 8, 2, 2, '#e8e0d0');
    R(6, 3, 4, 1, '#c9a070');
  } else if (id === 'drink') {
    R(5, 2, 6, 13, '#2a2228');
    R(6, 3, 4, 11, '#3ac0e8');
    R(6, 3, 4, 1, '#c0c8d0');
    R(6, 7, 4, 3, '#ff4fd8');
    R(7, 8, 2, 1, '#fff');
    R(6, 4, 1, 9, '#8ae8ff');
  } else if (id === 'bait') {
    R(4, 4, 8, 11, '#2a2228');
    R(5, 5, 6, 9, '#c8d8d0');
    R(4, 3, 8, 2, '#5a3a2a');
    R(6, 8, 4, 1, '#e88aa0');
    R(7, 9, 1, 3, '#e88aa0');
    R(8, 11, 2, 1, '#e88aa0');
    R(6, 6, 1, 1, '#fff');
  } else if (id === 'bait_shrimp' || id === 'bait_squid') {
    // the bait tub, with a shrimp or a squid inside
    R(4, 4, 8, 11, '#2a2228');
    R(5, 5, 6, 9, '#c8d8d0');
    R(4, 3, 8, 2, id === 'bait_shrimp' ? '#2a5a7a' : '#4a2a6a');
    if (id === 'bait_shrimp') {
      R(6, 7, 4, 2, '#ff8a6a');
      R(9, 9, 1, 3, '#ff8a6a');
      R(6, 11, 3, 1, '#ff8a6a');
      R(6, 7, 1, 1, '#2a2228');
    } else {
      R(6, 6, 4, 4, '#c88ae0');
      R(6, 10, 1, 3, '#c88ae0');
      R(8, 10, 1, 3, '#c88ae0');
      R(9, 10, 1, 2, '#c88ae0');
      R(7, 7, 1, 1, '#2a2228');
    }
  } else if (id === 'crabpot') {
    // a wire cage on a rope
    R(7, 1, 1, 3, '#c8a868');
    R(2, 4, 12, 10, '#3a4a58');
    for (let x = 3; x < 13; x += 2) R(x, 5, 1, 8, '#8aa0b0');
    for (let y = 6; y < 13; y += 3) R(3, y, 10, 1, '#8aa0b0');
    R(2, 13, 12, 1, '#2a3440');
    R(6, 9, 4, 2, '#e05a3a');
  } else if (id === 'trash_can') {
    R(5, 4, 6, 10, '#2a2228');
    R(6, 5, 4, 8, '#c03a3a');
    R(6, 8, 4, 2, '#e8e0d0');
    R(7, 5, 1, 8, '#e06a6a');
    R(9, 10, 2, 2, '#2a2228');
  } else if (id === 'trash_boot') {
    R(4, 3, 6, 9, '#2a1a14');
    R(5, 4, 4, 8, '#6a4a2a');
    R(4, 11, 10, 4, '#2a1a14');
    R(5, 12, 8, 2, '#6a4a2a');
    R(6, 5, 2, 1, '#c9a070');
    R(6, 7, 2, 1, '#c9a070');
  } else if (id === 'driftwood') {
    for (let i = 0; i < 11; i++) {
      R(2 + i, 9 - Math.floor(i / 3), 2, 3, '#2a2228');
    }
    for (let i = 0; i < 11; i++) R(3 + i, 10 - Math.floor(i / 3), 1, 1, '#d8c8a8');
    R(5, 8, 4, 1, '#b8a888');
  } else if (it.type === 'trinket') {
    const ic = {
      t_coin: ['#e8c040', 'coin'],
      t_lure: ['#e05a3a', 'lure'],
      t_gloves: ['#5aa848', 'glove'],
      t_grill: ['#d8dce0', 'grill'],
      t_vest: ['#3a4a3a', 'vest'],
      t_foot: ['#e8e0d0', 'foot'],
      t_fakeid: ['#3a7ab8', 'card'],
      t_scanner: ['#2a2a32', 'radio'],
      t_ghost: ['#8a8aa8', 'hood'],
      t_compass: ['#c9a54a', 'coin'],
      t_watch: ['#e8c040', 'watch'],
      t_rollie: ['#c0e8ff', 'watch'],
      t_ring: ['#e8c040', 'ring'],
      t_hook: ['#c0c8d0', 'hook'],
      t_photo: ['#f8f4ec', 'photo'],
      t_locket: ['#e8c040', 'locket'],
      t_pager: ['#2a2a32', 'radio'],
      t_hat: ['#2a3a5a', 'hat'],
      t_ribbon: ['#3a6ac8', 'ribbon'],
      t_nribbon: ['#e8c040', 'ribbon'],
      t_fang: ['#5aa848', 'fang'],
      t_chip: ['#c03a4a', 'coin'],
      t_masterkey: ['#c9a54a', 'key'],
      t_trophy: ['#e8c040', 'trophy'],
      t_style: ['#ff6fd8', 'coin'],
      t_signet: ['#c0c8d8', 'ring'],
      t_shears: ['#f0c040', 'glove'],
      t_clip: ['#9af0ff', 'coin'],
      t_brass: ['#d8a040', 'fang'],
      t_mlure: ['#5ad0c8', 'lure'],
      t_dice: ['#f2ece0', 'card'],
      t_skel: ['#c8c8d0', 'key'],
      t_beaker: ['#8fe07a', 'vest'],
      t_halo: ['#fff4b0', 'ring'],
      t_crown: ['#ffd24a', 'trophy'],
      t_paw: ['#ffb0c8', 'locket'],
      t_wings: ['#c0c8d8', 'watch'],
      drawing: ['#fffaf0', 'drawing'],
    }[id] || ['#f5c66a', 'coin'];
    const c = ic[0],
      k = ic[1];
    if (k === 'coin') {
      R(3, 3, 10, 10, '#2a2228');
      R(4, 4, 8, 8, c);
      R(5, 5, 4, 1, shade(c, 0.4));
      R(6, 7, 4, 2, shade(c, -0.3));
      if (id === 't_compass') {
        R(7, 5, 2, 6, '#c03a3a');
        R(5, 7, 6, 2, '#2a2228');
      }
    } else if (k === 'lure') {
      R(4, 5, 8, 5, '#2a2228');
      R(5, 6, 6, 3, c);
      R(5, 6, 2, 1, '#fff');
      R(12, 7, 3, 1, '#a0a0aa');
      R(3, 9, 2, 3, '#a0a0aa');
      R(9, 10, 2, 3, '#a0a0aa');
    } else if (k === 'glove') {
      R(3, 5, 10, 9, '#2a2228');
      R(4, 6, 8, 7, c);
      R(4, 2, 2, 5, c);
      R(7, 1, 2, 5, c);
      R(10, 2, 2, 5, c);
      R(4, 10, 8, 2, shade(c, -0.3));
    } else if (k === 'grill') {
      R(2, 5, 12, 6, '#2a2228');
      for (let i = 0; i < 5; i++) R(3 + i * 2, 6, 2, 4, i % 2 ? shade(c, -0.2) : c);
      R(3, 6, 10, 1, '#fff');
    } else if (k === 'vest') {
      R(3, 2, 10, 13, '#2a2228');
      R(4, 3, 8, 11, c);
      R(6, 3, 4, 3, '#2a2228');
      R(5, 7, 6, 1, shade(c, 0.3));
      R(5, 10, 6, 1, shade(c, 0.3));
    } else if (k === 'foot') {
      R(5, 3, 6, 10, '#2a2228');
      R(6, 4, 4, 8, c);
      R(6, 12, 4, 2, '#c9a54a');
      R(7, 2, 2, 2, '#c9a54a');
    } else if (k === 'card') {
      R(2, 4, 12, 9, '#2a2228');
      R(3, 5, 10, 7, '#e8e0d0');
      R(4, 6, 3, 4, c);
      R(8, 6, 4, 1, '#5a5a62');
      R(8, 8, 4, 1, '#5a5a62');
      R(8, 10, 3, 1, '#5a5a62');
    } else if (k === 'radio') {
      R(4, 4, 8, 11, '#140c14');
      R(5, 5, 6, 9, c);
      R(6, 6, 4, 3, '#5ad05a');
      R(6, 10, 1, 1, '#c03a3a');
      R(9, 10, 1, 1, '#e8c040');
      R(10, 1, 1, 4, '#5a5a62');
    } else if (k === 'hood') {
      R(3, 2, 10, 12, '#2a2228');
      R(4, 3, 8, 10, c);
      R(5, 5, 6, 6, '#1a1418');
      R(6, 7, 1, 1, '#ff4fd8');
      R(9, 7, 1, 1, '#ff4fd8');
    } else if (k === 'watch') {
      R(6, 1, 4, 14, '#2a2228');
      R(7, 2, 2, 12, '#8a6a2a');
      R(4, 4, 8, 8, '#2a2228');
      R(5, 5, 6, 6, c);
      R(6, 6, 4, 4, '#f8f4ec');
      R(7, 7, 1, 2, '#2a2228');
      R(8, 8, 1, 1, '#2a2228');
    } else if (k === 'ribbon') {
      R(4, 2, 8, 8, '#2a2228');
      R(5, 3, 6, 6, c);
      R(7, 5, 2, 2, '#f3ead8');
      R(4, 10, 3, 5, '#2a2228');
      R(9, 10, 3, 5, '#2a2228');
      R(5, 10, 1, 4, c);
      R(10, 10, 1, 4, c);
    } else if (k === 'hat') {
      R(2, 7, 12, 5, '#2a2228');
      R(4, 3, 8, 6, '#2a2228');
      R(5, 4, 6, 5, c);
      R(3, 8, 10, 3, c);
      R(5, 7, 6, 1, '#e8c040');
      R(7, 5, 2, 1, '#e8c040');
    } else if (k === 'fang') {
      R(6, 2, 4, 12, '#2a2228');
      R(7, 3, 2, 9, '#f3ead8');
      R(7, 12, 1, 2, '#f3ead8');
      R(5, 2, 6, 3, c);
    } else if (k === 'key') {
      R(2, 4, 6, 6, '#2a2228');
      R(3, 5, 4, 4, c);
      R(4, 6, 2, 2, '#2a2228');
      R(8, 6, 7, 2, '#2a2228');
      R(8, 6, 6, 1, c);
      R(12, 8, 2, 3, c);
      R(10, 8, 1, 2, c);
    } else if (k === 'trophy') {
      R(4, 2, 8, 7, '#2a2228');
      R(5, 3, 6, 5, c);
      R(2, 3, 2, 3, c);
      R(12, 3, 2, 3, c);
      R(7, 9, 2, 3, c);
      R(5, 12, 6, 2, '#6a4a2a');
    } else if (k === 'hook') {
      R(7, 1, 2, 9, '#2a2228');
      R(7, 2, 1, 7, c);
      R(4, 9, 8, 5, '#2a2228');
      R(5, 10, 2, 3, c);
      R(9, 8, 2, 3, c);
      R(6, 12, 4, 1, c);
      R(3, 2, 3, 3, '#e83a3a');
    } else if (k === 'photo') {
      R(1, 2, 14, 12, '#6a4a2a');
      R(2, 3, 12, 10, '#c8e0f0');
      R(2, 9, 12, 4, '#8ac060');
      R(4, 6, 2, 5, '#6a3a22');
      R(8, 7, 2, 4, '#3a6ac0');
      R(11, 5, 2, 6, '#3a9a8a');
      R(4, 5, 2, 1, '#e8b890');
      R(8, 6, 2, 1, '#e8b890');
      R(11, 4, 2, 1, '#e8b890');
    } else if (k === 'locket') {
      for (let i = 0; i < 8; i++) R(3 + i, (2 + Math.abs(i - 3.5)) | 0, 1, 1, c);
      R(5, 7, 6, 7, '#2a2228');
      R(6, 8, 4, 5, c);
      R(7, 9, 2, 2, '#e86a8a');
    } else if (k === 'drawing') {
      R(2, 3, 12, 11, '#2a2228');
      R(3, 4, 10, 9, '#fffaf0');
      R(5, 6, 2, 2, '#e0703a');
      R(5, 8, 2, 3, '#3a6ac0');
      R(9, 7, 2, 2, '#e8c040');
      R(9, 9, 2, 2, '#e86aa8');
      R(3, 12, 10, 1, '#5aa848');
      R(11, 4, 2, 2, '#f0c040');
    } else {
      R(4, 5, 8, 8, '#2a2228');
      R(5, 6, 6, 6, c);
      R(6, 7, 4, 4, '#2a2228');
      R(6, 3, 4, 3, '#2a2228');
      R(7, 3, 2, 2, '#e83a5a');
    }
  } else if (it.type === 'product' && it.hard) {
    const h = HARD[it.hard];
    R(2, 3, 12, 12, '#2a2228');
    R(3, 4, 10, 10, '#d8e4ea');
    R(3, 4, 10, 2, '#1a1418');
    R(3, 6, 10, 1, '#a8b4ba');
    if (it.hard === 'tar') {
      R(5, 8, 6, 4, '#2a1a12');
      R(6, 8, 3, 1, '#5a3a22');
    } else if (it.hard === 'blue') {
      for (const [a, b] of [
        [5, 8],
        [8, 9],
        [6, 11],
        [9, 11],
        [7, 8],
      ])
        R(a, b, 2, 2, h.col);
      R(5, 8, 1, 1, '#fff');
    } else {
      R(5, 8, 6, 4, h.col);
      R(6, 8, 2, 1, '#fff');
    }
    R(12, 6, 1, 7, '#ffffff');
  } else if (id === 'raw_leaf') {
    for (const [a, b, c] of [
      [3, 6, '#2f7a3a'],
      [7, 3, '#3f8a4a'],
      [9, 8, '#2f7a3a'],
      [5, 10, '#4f9a5a'],
    ]) {
      R(a, b, 4, 3, '#1a3a1a');
      R(a + 1, b, 2, 3, c);
    }
    R(6, 6, 1, 7, '#6a4a2a');
  } else if (id === 'raw_pod') {
    for (const [a, b] of [
      [3, 6],
      [8, 4],
      [6, 9],
    ]) {
      R(a, b, 5, 5, '#2a3a1a');
      R(a + 1, b + 1, 3, 3, '#8ab06a');
      R(a + 2, b, 1, 1, '#4a6a3a');
    }
    R(5, 12, 1, 3, '#5a8a4a');
    R(10, 9, 1, 5, '#5a8a4a');
  } else if (id === 'labkit') {
    R(2, 6, 12, 9, '#2a2228');
    R(3, 7, 10, 7, '#c8a070');
    R(5, 2, 3, 6, '#2a2228');
    R(6, 3, 1, 5, '#a8d8f0');
    R(9, 3, 3, 5, '#2a2228');
    R(10, 4, 1, 4, '#f0a0c8');
    R(3, 10, 10, 1, '#8a6a4a');
  } else if (id === 'strips') {
    R(3, 2, 10, 13, '#2a2228');
    R(4, 3, 8, 11, '#f8f4ec');
    for (let k = 0; k < 4; k++) {
      R(5 + k * 2, 5, 1, 7, '#d8d0c4');
      R(5 + k * 2, 6, 1, 1, k % 2 ? '#c03a3a' : '#3a8ac0');
    }
  } else if (id === 'narcan') {
    R(4, 2, 8, 13, '#2a2228');
    R(5, 3, 6, 11, '#f8f4ec');
    R(5, 6, 6, 3, '#e0703a');
    R(7, 1, 2, 2, '#c8ccd4');
    R(6, 10, 4, 1, '#3a6ac0');
  } else if (it.type === 'weapon') {
    if (id === 'w_knucks') {
      R(2, 5, 12, 7, '#2a2228');
      for (let i = 0; i < 4; i++) R(3 + i * 3, 6, 2, 3, '#c9a54a');
      R(3, 9, 10, 2, '#c9a54a');
    } else if (id === 'w_bat') {
      for (let i = 0; i < 12; i++)
        R(2 + i, 13 - i, i < 4 ? 2 : 3, i < 4 ? 2 : 3, i < 4 ? '#3a2418' : '#c89a60');
      R(2, 12, 3, 3, '#2a2228');
    } else if (id === 'w_taser') {
      R(3, 4, 10, 8, '#2a2228');
      R(4, 5, 8, 6, '#e8c040');
      R(5, 6, 4, 2, '#2a2228');
      R(12, 6, 3, 1, '#5ff2ff');
      R(12, 8, 3, 1, '#5ff2ff');
      R(6, 11, 3, 4, '#2a2228');
    } else if (id === 'w_knife') {
      R(3, 10, 6, 4, '#2a2228');
      R(4, 11, 4, 2, '#5a3a2a');
      for (let i = 0; i < 7; i++) R(8 + i, 10 - i, 2, 2, '#c8ccd4');
      R(9, 9, 1, 1, '#fff');
    } else {
      R(2, 4, 12, 5, '#2a2228');
      R(3, 5, 10, 3, '#4a4a52');
      R(9, 8, 4, 6, '#2a2228');
      R(10, 8, 2, 5, '#3a3a42');
      R(7, 8, 2, 2, '#2a2228');
      R(3, 5, 10, 1, '#7a7a82');
    }
  } else if (id === 'lockpick') {
    R(3, 3, 10, 10, '#2a2228');
    R(4, 4, 8, 8, '#7a3a2a');
    for (let i = 0; i < 3; i++) R(5 + i * 2, 5, 1, 6, '#c8ccd4');
    R(5, 5, 1, 1, '#fff');
  } else if (id === 'spray') {
    R(5, 4, 6, 11, '#2a2228');
    R(6, 5, 4, 9, '#4fa832');
    R(6, 8, 4, 2, '#f3ead8');
    R(6, 2, 3, 3, '#2a2228');
    R(9, 2, 3, 1, '#2a2228');
  } else if (id === 'parts') {
    R(3, 4, 10, 9, '#2a2228');
    R(4, 5, 8, 7, '#8a8e94');
    R(6, 7, 4, 3, '#2a2228');
    R(7, 8, 2, 1, '#c9a54a');
    R(12, 6, 3, 2, '#c03a3a');
  } else if (id === 'poster') {
    R(2, 3, 12, 10, '#2a2228');
    R(3, 4, 10, 8, '#f6eedc');
    R(6, 4, 1, 8, '#c9b08a');
    R(10, 4, 1, 8, '#c9b08a');
    R(7, 6, 3, 2, '#3a8ac0');
  } else if (id === 'uniform') {
    R(3, 2, 10, 12, '#2a2228');
    R(4, 3, 8, 10, '#6a123a');
    R(7, 3, 2, 4, '#f3ead8');
    R(4, 3, 8, 1, '#c9a54a');
    R(7, 8, 2, 1, '#c9a54a');
  } else if (id === 'crowbar') {
    for (let i = 0; i < 11; i++) R(3 + i, 13 - i, 2, 2, '#c03a3a');
    R(12, 2, 3, 2, '#c03a3a');
    R(2, 12, 2, 3, '#c03a3a');
  } else if (it.type === 'loot') {
    const lc = {
      l_phone: '#2a2a32',
      l_laptop: '#8a8e94',
      l_console: '#1a1a22',
      l_ball: '#f8f4ec',
      l_watch: '#e8c040',
      l_ring: '#c0e8ff',
      l_guitar: '#a85a2a',
      l_coin: '#c9a54a',
      l_painting: '#6a8ac0',
      l_statue: '#3aa86a',
    }[id];
    if (id === 'l_ring') {
      R(4, 6, 8, 8, '#2a2228');
      R(5, 7, 6, 6, '#e8c040');
      R(6, 8, 4, 4, '#2a2228');
      R(6, 3, 4, 4, '#2a2228');
      R(7, 4, 2, 2, lc);
    } else if (id === 'l_ball') {
      R(3, 3, 10, 10, '#2a2228');
      R(4, 4, 8, 8, lc);
      R(5, 6, 1, 4, '#c03a3a');
      R(10, 6, 1, 4, '#c03a3a');
      R(6, 9, 4, 1, '#3a3a8a');
    } else if (id === 'l_painting') {
      R(2, 3, 12, 10, '#c9a54a');
      R(3, 4, 10, 8, lc);
      R(3, 9, 10, 3, '#5aa848');
      R(9, 5, 2, 2, '#f5d04a');
    } else if (id === 'l_guitar') {
      R(5, 7, 6, 7, '#2a2228');
      R(6, 8, 4, 5, lc);
      R(7, 2, 2, 6, '#3a2418');
      R(7, 10, 2, 2, '#1a1418');
    } else if (id === 'l_statue') {
      R(5, 3, 6, 11, '#2a2228');
      R(6, 4, 4, 9, lc);
      R(7, 5, 2, 2, shade(lc, 0.3));
      R(4, 13, 8, 2, '#6a4a2a');
    } else {
      R(3, 3, 10, 10, '#2a2228');
      R(4, 4, 8, 8, lc);
      R(5, 5, 3, 2, shade(lc, 0.4));
      if (id === 'l_laptop') {
        R(3, 11, 10, 2, '#5a5a62');
      }
    }
  } else if (id === 'crate') {
    R(2, 3, 12, 11, '#2a2228');
    R(3, 4, 10, 9, '#a87a48');
    R(3, 8, 10, 1, '#7a5a30');
    R(8, 4, 1, 9, '#7a5a30');
    R(3, 4, 10, 1, '#c89a60');
  } else if (it.type === 'wear') {
    const w = WEAR[id];
    if (w.slot === 'top') {
      const c = w.top,
        d = shade(c, -0.3);
      R(2, 3, 12, 11, '#2a2228');
      R(3, 4, 10, 9, c);
      R(1, 4, 2, 6, '#2a2228');
      R(13, 4, 2, 6, '#2a2228');
      R(1, 5, 2, 4, c);
      R(13, 5, 2, 4, c);
      R(10, 4, 3, 9, d);
      if (w.ts === 'hoodie') {
        R(5, 3, 6, 2, d);
        R(6, 5, 1, 3, '#e8e0d0');
        R(9, 5, 1, 3, '#e8e0d0');
        R(5, 10, 6, 2, d);
      }
      if (w.ts === 'tee') R(6, 4, 4, 1, '#e0a982');
      if (w.ts === 'jacket') {
        R(7, 4, 2, 9, w.inner);
        if (w.tie) R(7, 5, 2, 5, '#c03a3a');
      }
    } else if (w.slot === 'pants') {
      const c = w.pants;
      R(3, 2, 10, 13, '#2a2228');
      R(4, 3, 8, 4, c);
      R(4, 7, 3, 7, c);
      R(9, 7, 3, 7, c);
      R(4, 3, 8, 1, shade(c, 0.2));
      R(7, 7, 2, 8, '#2a2228');
      R(10, 7, 2, 7, shade(c, -0.3));
    } else if (w.slot === 'shoes') {
      const c = w.shoes;
      R(1, 7, 14, 7, '#2a2228');
      R(2, 8, 5, 5, c);
      R(9, 8, 5, 5, c);
      R(2, 12, 5, 1, '#e8e0d0');
      R(9, 12, 5, 1, '#e8e0d0');
      R(3, 9, 2, 1, shade(c, 0.3));
      R(10, 9, 2, 1, shade(c, 0.3));
    } else if (w.slot === 'hat') {
      const c = w.hatc;
      if (w.hat === 'cap') {
        R(3, 4, 10, 7, '#2a2228');
        R(4, 5, 8, 5, c);
        R(2, 9, 13, 3, '#2a2228');
        R(9, 10, 6, 1, shade(c, -0.3));
        R(5, 6, 3, 1, shade(c, 0.3));
      } else if (w.hat === 'beanie') {
        R(3, 3, 10, 10, '#2a2228');
        R(4, 4, 8, 8, c);
        R(4, 10, 8, 2, shade(c, -0.3));
        R(7, 2, 2, 2, shade(c, 0.3));
      } else {
        R(4, 4, 8, 6, '#2a2228');
        R(5, 5, 6, 4, c);
        R(1, 9, 14, 3, '#2a2228');
        R(2, 9, 12, 2, shade(c, -0.2));
      }
    } else if (w.acc === 'shades') {
      R(1, 6, 14, 5, '#2a2228');
      R(2, 7, 5, 3, '#1a1418');
      R(9, 7, 5, 3, '#1a1418');
      R(3, 7, 2, 1, '#6a8ab8');
      R(10, 7, 2, 1, '#6a8ab8');
      R(7, 7, 2, 1, '#5a5a62');
    } else {
      for (let k = 0; k < 12; k++) {
        const a = (k / 11) * Math.PI;
        R(
          Math.round(8 + Math.cos(a) * 5),
          Math.round(4 + Math.sin(a) * 7),
          2,
          2,
          k % 2 ? '#f0d060' : '#c9a040',
        );
      }
      R(7, 11, 3, 3, '#f0d060');
    }
  } else if (id === 'crab' || id === 'lobster' || id === 'crayfish') {
    const c = id === 'crab' ? '#d0603a' : id === 'lobster' ? '#c03a2a' : '#a8402a';
    if (id === 'crab') {
      R(3, 6, 10, 7, '#2a2228');
      R(4, 7, 8, 5, c);
      R(5, 7, 6, 1, '#f0905a');
      R(1, 4, 3, 3, '#2a2228');
      R(12, 4, 3, 3, '#2a2228');
      R(2, 5, 1, 1, c);
      R(13, 5, 1, 1, c);
      for (let k = 0; k < 3; k++) {
        R(2, 9 + k * 2, 2, 1, '#2a2228');
        R(12, 9 + k * 2, 2, 1, '#2a2228');
      }
      R(6, 7, 1, 1, '#fff');
      R(9, 7, 1, 1, '#fff');
    } else {
      R(6, 2, 4, 12, '#2a2228');
      R(7, 3, 2, 10, c);
      R(7, 3, 2, 1, '#f0905a');
      R(3, 1, 3, 4, '#2a2228');
      R(10, 1, 3, 4, '#2a2228');
      R(4, 2, 1, 2, c);
      R(11, 2, 1, 2, c);
      R(5, 13, 6, 2, '#2a2228');
      R(6, 13, 4, 1, c);
    }
  } else if (it.type === 'fish' && it.fish) {
    const f = it.fish,
      [b, bl, d] = f.c;
    if (f.ray) {
      R(2, 4, 12, 8, '#2a2228');
      R(3, 5, 10, 6, b);
      R(5, 6, 6, 4, bl);
      R(7, 12, 1, 3, d);
      R(5, 5, 1, 1, '#fff');
      R(10, 5, 1, 1, '#fff');
    } else if (f.puff) {
      R(3, 3, 10, 10, '#2a2228');
      R(4, 4, 8, 8, b);
      R(5, 8, 6, 3, bl);
      for (const [a, c2] of [
        [2, 6],
        [13, 6],
        [7, 2],
        [7, 13],
        [3, 3],
        [12, 12],
      ])
        R(a, c2, 1, 1, '#2a2228');
      R(9, 6, 1, 1, '#fff');
      R(1, 7, 2, 2, d);
    } else if (f.squid) {
      R(5, 2, 6, 8, '#2a2228');
      R(6, 3, 4, 6, b);
      R(6, 3, 1, 6, bl);
      for (let k = 0; k < 4; k++) R(5 + k * 2, 10, 1, 5 - (k % 2), b);
      R(7, 6, 1, 1, '#2a2228');
      R(9, 6, 1, 1, '#2a2228');
    } else if (f.octo) {
      R(3, 2, 10, 8, '#2a2228');
      R(4, 3, 8, 6, b);
      R(5, 3, 3, 2, bl);
      for (let k = 0; k < 5; k++) {
        R(3 + k * 2, 9, 1, 5, b);
        R(3 + k * 2, 13, 2, 1, d);
      }
      R(6, 6, 1, 1, '#fff');
      R(9, 6, 1, 1, '#fff');
    } else {
      const L = f.len,
        x0 = Math.floor((16 - L - 3) / 2) + 3,
        h = f.eel ? 3 : f.len > 12 ? 6 : 5,
        y0 = 8 - Math.floor(h / 2);
      R(x0 - 1, y0 - 1, L + 2, h + 2, '#2a2228');
      R(x0, y0, L, h, b);
      R(x0 + 1, y0 + Math.ceil(h / 2), L - 2, Math.floor(h / 2), bl);
      R(x0 + 2, y0, L - 4, 1, shade(b, 0.25));
      if (f.stripe) for (let k = 2; k < L - 2; k += 2) R(x0 + k, y0, 1, 2, d);
      R(x0 - 3, y0 - 1, 3, h + 2, '#2a2228');
      R(x0 - 2, y0, 2, h, d);
      R(x0 + 3, y0 - 2, 3, 1, d);
      R(x0 + L - 3, y0 + 1, 1, 1, '#fff');
      R(x0 + L - 2, y0 + 1, 1, 1, '#1a1418');
      if (f.id === 'kingfish') {
        R(x0 + 4, y0 + 1, 1, 1, '#fff');
        R(x0 + 7, y0 + 2, 1, 1, '#fff');
      }
    }
  }
  if (id === 'groceries') {
    R(3, 4, 10, 11, '#2a2228');
    R(4, 5, 8, 9, '#c9a070');
    R(4, 5, 8, 1, '#a8804a');
    R(5, 2, 2, 4, '#5aa848');
    R(8, 1, 2, 5, '#e8c040');
    R(10, 3, 1, 3, '#c03a3a');
  } else if (id.startsWith('meal_')) {
    const gold = id.endsWith('_gold'),
      base = id.replace('_gold', '');
    const mc = {
      meal_grill: '#c88a4a',
      meal_tacos: '#e8c070',
      meal_boil: '#e0603a',
      meal_stew: '#a86a3a',
      meal_bar: '#8a5a3a',
    }[base];
    if (base === 'meal_bar') {
      R(2, 5, 12, 6, '#2a2228');
      R(3, 6, 10, 4, mc);
      R(3, 6, 10, 1, '#c9a070');
      R(6, 6, 1, 4, '#e8e0d0');
    } else {
      R(1, 8, 14, 6, '#2a2228');
      R(2, 9, 12, 4, gold ? '#ffd56a' : '#e8e8f0');
      R(4, 6, 8, 5, '#2a2228');
      R(5, 7, 6, 3, mc);
      R(6, 7, 2, 1, '#fff8');
    }
    if (gold) {
      R(12, 1, 1, 3, '#fff3a0');
      R(11, 2, 3, 1, '#fff3a0');
      R(2, 3, 1, 1, '#ffe070');
    }
  }
  iconCv[id] = c;
  iconURL[id] = c.toDataURL();
  return iconURL[id];
}
// Slot icons: the 16px icon cropped to its pixels, outlined, and scaled by a whole number to fill a 40px slot.
const slotIconURL = {};
function slotIcon(id) {
  if (slotIconURL[id]) return slotIconURL[id];
  const src = icon(id),
    c0 = iconCv[id];
  if (!c0) return src;
  const W0 = c0.width,
    H0 = c0.height,
    d = c0.getContext('2d').getImageData(0, 0, W0, H0).data;
  let x0 = W0,
    y0 = H0,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < H0; y++)
    for (let x = 0; x < W0; x++)
      if (d[(y * W0 + x) * 4 + 3] > 20) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) return (slotIconURL[id] = src);
  const w = x1 - x0 + 3,
    h = y1 - y0 + 3,
    [cr, cg] = mk(w, h);
  cg.drawImage(c0, x0, y0, w - 2, h - 2, 1, 1, w - 2, h - 2);
  const o = artOutline(cr),
    sc = Math.max(1, Math.min(4, Math.floor(38 / Math.max(w, h)))),
    [c, g] = mk(40, 40);
  g.imageSmoothingEnabled = false;
  const ox = Math.round((40 - w * sc) / 2),
    oy = Math.round((40 - h * sc) / 2) - 1;
  g.fillStyle = 'rgba(20,10,20,.28)';
  g.fillRect(ox + sc, oy + h * sc - sc, Math.max(sc, w * sc - sc * 2), sc + 1);
  g.drawImage(o, ox, oy, w * sc, h * sc);
  return (slotIconURL[id] = c.toDataURL());
}
// Rarity of an item for slot frames: crate-only clothes and loot trinkets ('' for everything else).
const itemRar = (id) => {
  const r =
    typeof WEAR !== 'undefined' && WEAR[id]
      ? WEAR[id].crate
      : typeof NEWT !== 'undefined' && NEWT[id] && NEWT[id].rar;
  return r && r !== 'common' && typeof RAR !== 'undefined' && RAR[r] ? RAR[r].c : '';
};
const rarStyle = (id) => {
  const c = itemRar(id);
  return c ? ` style="border-color:${c};box-shadow:inset 0 0 12px ${c}66, 0 0 0 1px ${c}88"` : '';
};
const slotInner = (s) =>
  s
    ? `<img class="ic big" src="${slotIcon(s.id)}" alt="${ITEMS[s.id].name}">${s.n > 1 ? `<span class="n">${s.n}</span>` : ''}`
    : '';
const slotHTML = (s, extra = '', idx = -1, kb = '') =>
  `<div class="slot ${extra}" ${idx >= 0 ? `data-s="${idx}"` : ''} ${s ? `data-id="${s.id}" data-n="${s.n}"` : ''}${s && !extra.includes('sel') ? rarStyle(s.id) : ''}>${kb ? `<span class="kb">${kb}</span>` : ''}${slotInner(s)}</div>`;
const KB = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
let hotSig = '';
function drawHotbar() {
  const sig =
    S.hot +
    '|' +
    S.inv
      .slice(0, 12)
      .map((s) => (s ? s.id + s.n : ''))
      .join(',');
  if (sig === hotSig) return;
  hotSig = sig;
  $('hotbar').innerHTML = S.inv
    .slice(0, 12)
    .map((s, i) => slotHTML(s, i === S.hot ? 'sel' : '', i, KB[i]))
    .join('');
  $('hotbar')
    .querySelectorAll('.slot')
    .forEach(
      (el) =>
        (el.onclick = (e) => {
          e.stopPropagation();
          S.hot = +el.dataset.s;
          hotSig = '';
        }),
    );
}
// Casino floor pictures (16x16), one per game, for the casino menu's table cards
function casinoIcon(id) {
  const key = '_cas_' + id;
  if (iconURL[key]) return iconURL[key];
  const [c, g] = mk(16, 16),
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  if (id === 'bj') {
    // two cards fanned: a red heart and a black spade
    R(1, 4, 8, 11, '#3a2a2a');
    R(2, 3, 8, 11, '#f4efe4');
    R(3, 6, 2, 2, '#d8303a');
    R(6, 6, 2, 2, '#d8303a');
    R(3, 8, 5, 1, '#d8303a');
    R(4, 9, 3, 1, '#d8303a');
    R(5, 10, 1, 1, '#d8303a');
    R(6, 1, 9, 12, '#3a2a2a');
    R(7, 1, 8, 11, '#ffffff');
    R(10, 3, 2, 1, '#1a1626');
    R(9, 4, 4, 2, '#1a1626');
    R(8, 6, 6, 1, '#1a1626');
    R(10, 7, 2, 2, '#1a1626');
    R(9, 9, 4, 1, '#1a1626');
  } else if (id === 'rl') {
    // wheel from above: red/black pockets, wood rim, green hub, the ball
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const dx = x - 7.5,
          dy = y - 7.5,
          d = Math.hypot(dx, dy),
          a = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 12);
        if (d > 7.6) continue;
        let col = '#7a4a22';
        if (d < 6.4) col = a % 2 ? '#d8303a' : '#1a1626';
        if (d < 3.6) col = '#c8a040';
        if (d < 2.2) col = '#2a8a4a';
        if (d > 6.9) col = '#4a2a12';
        R(x, y, 1, 1, col);
      }
    R(3, 4, 2, 2, '#ffffff');
  } else if (id === 'cr') {
    // a pair of red dice
    R(1, 5, 8, 8, '#8a1a24');
    R(1, 4, 8, 8, '#e0404a');
    R(2, 5, 2, 2, '#fff');
    R(4, 7, 2, 2, '#fff');
    R(6, 9, 2, 2, '#fff');
    R(8, 2, 7, 7, '#8a1a24');
    R(8, 1, 7, 7, '#f05a64');
    R(9, 2, 2, 2, '#fff');
    R(12, 2, 2, 2, '#fff');
    R(9, 5, 2, 2, '#fff');
    R(12, 5, 2, 2, '#fff');
  } else if (id === 'sl') {
    // the Riches crown
    R(2, 5, 2, 6, '#e8b830');
    R(7, 3, 2, 8, '#e8b830');
    R(12, 5, 2, 6, '#e8b830');
    R(4, 7, 3, 4, '#e8b830');
    R(9, 7, 3, 4, '#e8b830');
    R(2, 11, 12, 3, '#c89020');
    R(2, 11, 12, 1, '#ffe27a');
    R(2, 4, 2, 1, '#ff4fae');
    R(7, 2, 2, 1, '#4ad6ff');
    R(12, 4, 2, 1, '#7cf0a0');
    R(7, 12, 2, 1, '#d8303a');
  } else if (id === 'cs') {
    // two cherries on a stem
    R(7, 1, 3, 1, '#3f8a2c');
    R(9, 2, 1, 3, '#3f8a2c');
    R(6, 2, 1, 3, '#3f8a2c');
    R(5, 5, 1, 3, '#3f8a2c');
    R(10, 5, 1, 4, '#3f8a2c');
    R(1, 8, 6, 6, '#b01a2a');
    R(2, 7, 4, 1, '#b01a2a');
    R(2, 14, 4, 1, '#b01a2a');
    R(2, 8, 2, 2, '#ff8a8a');
    R(8, 9, 6, 6, '#d8303a');
    R(9, 8, 4, 1, '#d8303a');
    R(9, 10, 2, 2, '#ffb0b0');
  } else if (id === 'dl') {
    // a golden paw coin
    R(4, 1, 8, 14, '#a8701a');
    R(1, 4, 14, 8, '#a8701a');
    R(2, 2, 12, 12, '#a8701a');
    R(3, 3, 10, 10, '#e8b830');
    R(4, 2, 8, 1, '#ffd860');
    R(6, 8, 4, 4, '#5a3410');
    R(4, 6, 2, 2, '#5a3410');
    R(7, 5, 2, 2, '#5a3410');
    R(10, 6, 2, 2, '#5a3410');
  } else if (id === 'cage') {
    // chip stacks behind the cashier's brass bars
    const chip = (x, y, col) => {
      R(x, y, 6, 2, col);
      R(x + 1, y, 1, 2, '#fff');
      R(x + 4, y, 1, 2, '#fff');
    };
    for (let i = 0; i < 5; i++) chip(1, 13 - i * 2, i % 2 ? '#2a7ae0' : '#d8303a');
    for (let i = 0; i < 3; i++) chip(9, 13 - i * 2, i % 2 ? '#2a8a4a' : '#1a1626');
    for (let x = 0; x < 16; x += 4) R(x, 0, 1, 16, '#c8a040');
    R(0, 0, 16, 1, '#e8c860');
  } else if (id === 'pg') {
    // two dominoes, covered up
    R(1, 2, 6, 12, '#f4efe4');
    R(1, 7, 6, 1, '#8a7a68');
    R(3, 4, 2, 2, '#d8303a');
    R(2, 9, 1, 1, '#1a1626');
    R(5, 12, 1, 1, '#1a1626');
    R(3, 10, 2, 2, '#1a1626');
    R(9, 2, 6, 12, '#f4efe4');
    R(9, 7, 6, 1, '#8a7a68');
    R(10, 3, 1, 1, '#1a1626');
    R(13, 5, 1, 1, '#1a1626');
    R(10, 10, 1, 1, '#d8303a');
    R(13, 10, 1, 1, '#d8303a');
    R(10, 12, 1, 1, '#d8303a');
    R(13, 12, 1, 1, '#d8303a');
  }
  iconURL[key] = c.toDataURL();
  return iconURL[key];
}
