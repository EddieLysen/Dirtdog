'use strict';
// ---------- WORLD PRERENDER ----------
const [base, bg] = mk(WW, WH),
  [canopy, cg] = mk(WW, WH);
const windows = [],
  puddles = [],
  signs = [],
  saleSigns = [];
function buildWorld() {
  const img = bg.createImageData(WW, WH),
    u = new Uint32Array(img.data.buffer);
  const C = (h) => {
    const n = parseInt(h.slice(1), 16);
    return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
  };
  const G = ['#5b8842', '#66944a', '#71a052', '#4d7a38'].map(C),
    SW = ['#b5a08c', '#ae9885', '#c9b4a0', '#8c7868', '#9c8676'].map(C);
  const RD = ['#403a46', '#3a3440', '#46404c', '#56505c'].map(C),
    AL = ['#8a7a6c', '#837365', '#7c6c5f', '#6a5c52'].map(C),
    PL = ['#c49a80', '#b88f76', '#8c7060'].map(C);
  const BW = ['#a8784a', '#9a6a40', '#b8885a', '#6a4628'].map(C),
    WT = ['#2a5a8a', '#2f6496', '#24507c', '#3a74a8', '#1e4670'].map(C);
  const DT = ['#9a8060', '#8f7656', '#a68a68', '#7a6448'].map(C),
    CN = ['#8a8e94', '#84888e', '#90949a', '#6a6e74', '#5a5a60'].map(C),
    FO = ['#3f5a30', '#4a6636', '#36502a', '#6a5a3a'].map(C);
  const RW = ['#3a7aa8', '#4588b4', '#326e98', '#7ab8e0'].map(C),
    ST = ['#8a8680', '#7a7670', '#5a5650', '#9a968e'].map(C),
    LW = ['#72b44c', '#66a644', '#5a9a3c'].map(C),
    TR = ['#a08458', '#94784e', '#ac9064', '#7a6440'].map(C);
  for (let py = 0; py < WH; py++)
    for (let px = 0; px < WW; px++) {
      const t = at(px >> 4, py >> 4),
        lx = px & 15,
        ly = py & 15,
        n = hash(px, py),
        n2 = hash(px >> 1, py >> 1, 1),
        n3 = hash(px >> 3, py >> 3, 2);
      let c;
      if (t === 0) c = n < 0.03 ? G[3] : n3 < 0.35 ? G[0] : n2 < 0.5 ? G[1] : G[2];
      else if (t === 1)
        c =
          lx === 15 || ly === 15
            ? SW[3]
            : lx === 0 || ly === 0
              ? SW[2]
              : n < 0.02
                ? SW[4]
                : n2 < 0.5
                  ? SW[0]
                  : SW[1];
      else if (t === 2) c = n < 0.012 ? RD[3] : n2 < 0.33 ? RD[0] : n2 < 0.66 ? RD[1] : RD[2];
      else if (t === 4)
        c =
          px % 32 === 0 || py % 32 === 0
            ? AL[3]
            : n < 0.02
              ? AL[3]
              : n2 < 0.4
                ? AL[0]
                : n2 < 0.75
                  ? AL[1]
                  : AL[2];
      else if (t === 5) {
        const row = py >> 2,
          off = (row % 2) * 4;
        c = (px + off) % 8 === 0 || py % 4 === 0 ? PL[2] : n2 < 0.5 ? PL[0] : PL[1];
      } else if (t === 6) {
        const vert = py >> 4 >= 42 || px >> 4 >= 130;
        const a = vert ? px : py,
          b2 = vert ? py : px;
        const plank = Math.floor(a / 5),
          seam = a % 5 === 0;
        const end = (b2 + plank * 7) % 32 === 0;
        c = seam || end ? BW[3] : hash(plank, b2 >> 2, 5) < 0.5 ? BW[0] : n < 0.3 ? BW[2] : BW[1];
      } else if (t === 7) {
        const dep = Math.min(1, ((py >> 4) - 42) / 9);
        const w = Math.sin(px * 0.15 + py * 0.5) + Math.sin(px * 0.05 - py * 0.3);
        c = w > 1.4 ? WT[3] : dep > 0.6 && n2 < 0.5 ? WT[4] : n3 < 0.4 ? WT[1] : n2 < 0.5 ? WT[0] : WT[2];
      } else if (t === 8) c = n < 0.04 ? DT[3] : n3 < 0.3 ? DT[0] : n2 < 0.5 ? DT[1] : DT[2];
      else if (t === 9)
        c =
          px % 32 === 0 || py % 32 === 0
            ? CN[3]
            : n < 0.015
              ? CN[4]
              : n2 < 0.4
                ? CN[0]
                : n2 < 0.75
                  ? CN[1]
                  : CN[2];
      else if (t === 10) c = n < 0.05 ? FO[3] : n3 < 0.3 ? FO[2] : n2 < 0.5 ? FO[0] : FO[1];
      else if (t === 11) {
        const w = Math.sin(py * 0.4 + px * 0.2 + Math.sin(px * 0.1) * 2);
        c = w > 0.85 ? RW[3] : n2 < 0.33 ? RW[0] : n2 < 0.66 ? RW[1] : RW[2];
      } else if (t === 12) {
        if (py >> 4 >= 39) {
          c = px % 32 === 0 || py % 32 === 0 ? CN[3] : n2 < 0.5 ? CN[0] : CN[1];
        } else {
          const row = py >> 2,
            off = (row % 2) * 4;
          c = (px + off) % 8 === 0 || py % 4 === 0 ? ST[2] : n2 < 0.4 ? ST[0] : n < 0.1 ? ST[3] : ST[1];
        }
      } else if (t === 13) c = n < 0.03 ? LW[2] : ((px >> 3) + (py >> 4)) % 2 ? LW[0] : LW[1];
      else if (t === 14) c = n < 0.04 ? TR[3] : n2 < 0.4 ? TR[0] : n2 < 0.75 ? TR[1] : TR[2];
      else if (t === 15) {
        const tie = px % 8 < 3;
        c =
          ly === 6 || ly === 9
            ? C(n < 0.5 ? '#a8acb0' : '#c8ccd0')
            : ly === 5 || ly === 10
              ? C('#4a4a50')
              : tie && ly > 2 && ly < 13
                ? C(n < 0.4 ? '#5a3a22' : '#4a3020')
                : C(n2 < 0.5 ? '#6a5a4a' : n < 0.3 ? '#7a6a58' : '#5e4e40');
      } else if (t === 16) {
        const wv = Math.sin(px * 0.09 + py * 0.13) + Math.sin(px * 0.02 - py * 0.05);
        c = C(
          n < 0.03
            ? '#c8b080'
            : wv > 1.3
              ? '#f2e2b8'
              : n3 < 0.4
                ? '#e8d4a0'
                : n2 < 0.5
                  ? '#e0cc96'
                  : '#d8c48c',
        );
      } else c = C('#2a2430');
      u[py * WW + px] = c;
    }
  bg.putImageData(img, 0, 0);
  const R = (x, y, w, h, col) => {
    bg.fillStyle = col;
    bg.fillRect(x, y, w, h);
  };
  for (let ty = 0; ty < MH; ty++)
    for (let tx = 0; tx < MW; tx++) {
      const t = at(tx, ty),
        x = tx * T,
        y = ty * T,
        h = hash(tx, ty, 7);
      if (t === 0) {
        for (let k = 0; k < 3; k++) {
          const a = Math.floor(hash(tx, ty, k + 20) * 13),
            b = Math.floor(hash(tx, ty, k + 30) * 13) + 2;
          R(x + a, y + b, 1, 2, '#3f6a2e');
          R(x + a + 2, y + b, 1, 2, '#3f6a2e');
          R(x + a + 1, y + b - 1, 1, 3, '#82b05e');
        }
        if (h < 0.09) {
          const fc = pick2(['#f3ead8', '#f5d04a', '#e86aa8', '#9ac0ff'], h * 50);
          const a = 4 + Math.floor(hash(tx, ty, 3) * 8),
            b = 4 + Math.floor(hash(tx, ty, 4) * 8);
          R(x + a, y + b - 1, 1, 1, fc);
          R(x + a - 1, y + b, 3, 1, fc);
          R(x + a, y + b + 1, 1, 1, fc);
          R(x + a, y + b, 1, 1, '#f5c66a');
        }
        if (at(tx, ty + 1) === 1) R(x, y + 15, 16, 1, '#3f6a2e');
        if (at(tx, ty - 1) === 1) R(x, y, 16, 1, '#4a7a38');
      }
      if (t === 1) {
        if (h < 0.12) {
          R(x + 3 + (Math.floor(h * 60) % 9), y + 5, 1, 1, '#5a4a42');
          R(x + 4 + (Math.floor(h * 60) % 9), y + 6, 3, 1, '#5a4a42');
        }
        if (h > 0.93) R(x + 6, y + 8, 2, 2, '#7a6a6a');
        if (at(tx, ty + 1) === 2) {
          R(x, y + 13, 16, 2, '#d8c6b2');
          R(x, y + 15, 16, 1, '#5a4a42');
        }
        if (at(tx, ty - 1) === 2) {
          R(x, y, 16, 1, '#5a4a42');
          R(x, y + 1, 16, 2, '#d8c6b2');
        }
        if (at(tx + 1, ty) === 2) {
          R(x + 13, y, 2, 16, '#d8c6b2');
          R(x + 15, y, 1, 16, '#5a4a42');
        }
        if (at(tx - 1, ty) === 2) {
          R(x, y, 1, 16, '#5a4a42');
          R(x + 1, y, 2, 16, '#d8c6b2');
        }
      }
      if (t === 2) {
        const inX = roadsV.some((c) => tx === c || tx === c + 1),
          inY = roadsH.some((r) => ty === r || ty === r + 1);
        if (roadsH.includes(ty) && !inX && tx % 2 === 0) R(x + 2, y + 15, 10, 2, '#e8c060');
        if (roadsV.includes(tx) && !inY && ty % 2 === 0 && ty < 39) R(x + 15, y + 2, 2, 10, '#e8c060');
        const nearX = roadsV.find((c) => tx === c || tx === c + 1),
          nearY = roadsH.find((r) => ty === r || ty === r + 1);
        if (nearY !== undefined && !inX && roadsV.some((c) => tx === c - 2 || tx === c + 3))
          for (let k = 1; k < 16; k += 4) R(x + 3, y + k, 10, 2, '#e8e0d0');
        if (nearX !== undefined && !inY && roadsH.some((r) => ty === r - 2 || ty === r + 3))
          for (let k = 1; k < 16; k += 4) R(x + k, y + 3, 2, 10, '#e8e0d0');
        if (h < 0.035 && !inX && !inY) {
          R(x + 3, y + 3, 10, 10, '#2a2630');
          R(x + 4, y + 4, 8, 8, '#4a4450');
          for (let k = 5; k < 12; k += 2) R(x + k, y + 5, 1, 6, '#2a2630');
        } else if (h < 0.08) {
          bg.fillStyle = 'rgba(20,15,30,.35)';
          bg.beginPath();
          bg.ellipse(x + 8, y + 9, 5, 3, 0, 0, 7);
          bg.fill();
        }
      }
      if (t === 4) {
        if (h < 0.08) puddles.push([x + 3, y + 6, 10, 5]);
        else if (h < 0.18) {
          R(x + 5, y + 8, 4, 3, '#d8d0c0');
          R(x + 6, y + 9, 2, 1, '#a8a090');
        } else if (h < 0.26) {
          R(x + 7, y + 10, 1, 3, '#4a7a38');
          R(x + 6, y + 11, 1, 1, '#6a9a4a');
          R(x + 8, y + 11, 1, 1, '#6a9a4a');
        } else if (h < 0.33) {
          R(x + 2, y + 4, 6, 1, '#5a4a40');
          R(x + 7, y + 5, 4, 1, '#5a4a40');
        }
      }
      if (t === 6) {
        if (at(tx, ty + 1) === 7) {
          R(x, y + 13, 16, 1, '#3a2418');
          R(x, y + 14, 16, 2, 'rgba(0,0,0,.35)');
          R(x, y + 10, 16, 2, '#6a4628');
          for (let k = 1; k < 16; k += 8) R(x + k, y + 6, 2, 6, '#5a3a20');
        }
        if (at(tx - 1, ty) === 7 || at(tx + 1, ty) === 7) {
          const lx = at(tx - 1, ty) === 7 ? 0 : 14;
          R(x + lx, y, 2, 16, '#5a3a20');
          if (ty % 2 === 0) R(x + lx, y + 4, 2, 3, '#3a2418');
        }
        if (ty === 40 && at(tx, ty - 1) === 0) R(x, y, 16, 2, '#4a3a28');
      }
      if (t === 8) {
        if (h < 0.12) {
          R(x + 4, y + 9, 1, 3, '#7a6a3a');
          R(x + 5, y + 8, 1, 4, '#9a8a4a');
          R(x + 6, y + 10, 1, 2, '#7a6a3a');
        } else if (h < 0.17) {
          R(x + 6, y + 7, 3, 2, '#c0d8e0');
          R(x + 7, y + 7, 1, 1, '#fff');
        } else if (h < 0.2) {
          R(x + 3, y + 6, 6, 4, '#2a2a2a');
          R(x + 5, y + 7, 2, 2, '#4a4a4a');
        } else if (h < 0.26) {
          R(x + 3, y + 5, 5, 4, '#d0c8b8');
          R(x + 4, y + 6, 3, 1, '#c03a3a');
        }
      }
      if (t === 9) {
        if (h < 0.05) {
          bg.fillStyle = 'rgba(20,15,30,.25)';
          bg.beginPath();
          bg.ellipse(x + 8, y + 9, 5, 3, 0, 0, 7);
          bg.fill();
        }
        if (at(tx, ty + 1) === 7) {
          R(x, y + 12, 16, 4, '#e8c040');
          for (let k = 0; k < 16; k += 6) R(x + k, y + 12, 3, 4, '#2a2a2a');
        }
      }
      if (t === 10) {
        for (let k = 0; k < 4; k++) {
          const a = Math.floor(hash(tx, ty, k + 40) * 14),
            b = Math.floor(hash(tx, ty, k + 50) * 14);
          R(x + a, y + b, 2, 1, k % 2 ? '#6a5a3a' : '#2a4a22');
        }
        if (h < 0.05) {
          R(x + 5, y + 9, 4, 2, '#e8e0d0');
          R(x + 4, y + 8, 6, 1, '#c03a3a');
          R(x + 5, y + 7, 4, 1, '#c03a3a');
          R(x + 6, y + 8, 1, 1, '#fff');
        } else if (h < 0.12) {
          R(x + 4, y + 8, 7, 5, '#6a6a62');
          R(x + 5, y + 8, 5, 1, '#8a8a80');
        } else if (h < 0.2) {
          R(x + 7, y + 6, 1, 7, '#3f7a35');
          R(x + 4, y + 8, 3, 1, '#5a9a44');
          R(x + 8, y + 8, 3, 1, '#5a9a44');
          R(x + 5, y + 10, 2, 1, '#5a9a44');
          R(x + 8, y + 10, 2, 1, '#5a9a44');
        }
      }
      if (t === 11) {
        if (at(tx - 1, ty) !== 11 && at(tx - 1, ty) !== 6) R(x, y, 2, 16, '#c8b888');
        if (at(tx + 1, ty) !== 11 && at(tx + 1, ty) !== 6) R(x + 14, y, 2, 16, '#c8b888');
        if (h < 0.2) R(x + 4 + Math.floor(h * 40), y + 3, 1, 4, '#a8d8f0');
        if (h > 0.9) {
          R(x + 6, y + 7, 4, 3, '#6a6a62');
          R(x + 6, y + 7, 4, 1, '#8a8a80');
        }
      }
      if (t === 12) {
        if (ty >= 39) {
          R(x, y + 6, 16, 1, '#5a5e64');
          R(x, y + 12, 16, 1, '#5a5e64');
          for (let k = 0; k < 16; k += 4) {
            R(x + k, y + 2, 1, 12, '#9aa0a8');
          }
          R(x + 7, y, 2, 16, '#4a4e54');
          R(x, y + 1, 16, 1, '#b8bcc2');
        } else {
          R(x, y, 16, 3, '#a8a49c');
          R(x, y + 3, 16, 1, '#5a5650');
          R(x, y + 14, 16, 2, 'rgba(0,0,0,.3)');
          if (h < 0.4) {
            R(x + 2, y - 3, 12, 4, '#3f7a35');
            R(x + 4, y - 4, 6, 2, '#5a9a44');
          }
        }
      }
      if (t === 13) {
        if (at(tx, ty + 1) === 1) R(x, y + 15, 16, 1, '#3f6a2e');
        if (h < 0.04) {
          R(x + 6, y + 6, 1, 1, '#f3ead8');
          R(x + 5, y + 7, 3, 1, '#f3ead8');
          R(x + 6, y + 8, 1, 1, '#f3ead8');
        }
      }
      if (t === 14) {
        if (h < 0.3) {
          R(x + Math.floor(h * 40), y + (Math.floor(h * 90) % 14), 2, 1, '#c8b088');
          R(x + (Math.floor(h * 70) % 14), y + 9, 1, 1, '#6a5438');
        }
      }
      if (t === 7) {
        if (at(tx, ty - 1) === 6 && !(tx >= 28 && tx <= 30)) R(x, y, 16, 3, 'rgba(10,20,40,.4)');
        if (at(tx, ty - 1) === 9) R(x, y, 16, 3, 'rgba(10,20,40,.45)');
        if (h < 0.15) R(x + (Math.floor(h * 90) % 12), y + 6 + (Math.floor(h * 200) % 6), 4, 1, '#5a8ac0');
      }
    }
  // pier posts
  for (const py of [43, 45, 47])
    for (const px of [28, 31]) {
      const x = px * T - (px === 31 ? 3 : 1),
        y = py * T + 10;
      R(x, y, 4, 8, '#3a2418');
      R(x + 1, y, 1, 8, '#5a3a20');
    }
  for (const [x, y, w, h] of puddles) {
    bg.fillStyle = '#4a5a7a';
    bg.beginPath();
    bg.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7);
    bg.fill();
    R(x + 2, y + 1, 3, 1, '#8aa0c8');
  }
  sceneryGround();
  sceneryShadows();
  for (const b of buildings) drawBuilding(b);
  drawProps();
}
function drawBuilding(b) {
  const g = bg,
    x = b.x * T,
    y = b.y * T,
    w = b.w * T,
    h = b.h * T;
  const R = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const wl = b.wall,
    wd = shade(wl, -0.2),
    wm = shade(wl, -0.35),
    whl = shade(wl, 0.12);
  R(x, y, w, h, wl);
  const sty = b.style || 'brick',
    wFrom = windows.length,
    sFrom = signs.length;
  if (sty === 'court') {
    R(x, y + 11, w, 6, shade(wl, 0.1));
    R(x, y + 16, w, 1, wd);
    for (let i = 6; i < w - 6; i += 13) {
      R(x + i, y + 18, 7, h - 24, '#f2ece0');
      R(x + i, y + 18, 2, h - 24, '#ffffff');
      R(x + i + 5, y + 18, 2, h - 24, '#c8c0b0');
      R(x + i - 1, y + 17, 9, 2, '#e8e0d0');
      R(x + i - 1, y + h - 7, 9, 2, '#e8e0d0');
    }
    R(x - 3, y + h - 5, w + 6, 5, '#c8c0b0');
    R(x - 3, y + h - 5, w + 6, 1, '#e8e0d0');
    R(x - 2, y + h - 3, w + 4, 1, '#a8a090');
    const cx = x + w / 2;
    R(cx - 1, y + 2, 2, 8, '#e8c040');
    R(cx - 7, y + 3, 14, 1, '#e8c040');
    R(cx - 8, y + 4, 4, 3, '#e8c040');
    R(cx + 4, y + 4, 4, 3, '#e8c040');
  } else if (sty === 'mansion') {
    for (let j = 13; j < h; j += 3) R(x, y + j, w, 1, wd);
  } else if (sty === 'industrial') {
    for (let i = 0; i < w; i += 3) R(x + i, y + 12, 1, h - 12, wd);
    for (let i = 1; i < w; i += 3) R(x + i, y + 12, 1, h - 12, whl);
  } else if (sty === 'cabin') {
    for (let j = 12; j < h; j += 5) {
      R(x, y + j, w, 1, wm);
      R(x, y + j + 1, w, 1, whl);
      R(x - 1, y + j + 1, 2, 3, shade(wl, -0.1));
      R(x + w - 1, y + j + 1, 2, 3, shade(wl, -0.1));
    }
  } else
    for (let j = 12; j < h; j += 4) {
      R(x, y + j, w, 1, wd);
      const off = (j / 4) % 2 ? 4 : 0;
      for (let i = off; i < w; i += 8) R(x + i, y + j + 1, 1, 3, wd);
    }
  if (sty !== 'mansion' && sty !== 'court')
    for (let k = 0; k < (w * h) / 60; k++) {
      const px = Math.floor(hash(b.x, k, 3) * w),
        py = 12 + Math.floor(hash(b.y, k, 4) * (h - 12));
      R(x + px, y + py, 2, 1, hash(k, b.x, 5) < 0.5 ? whl : wm);
    }
  facadeBase(b, x, y, w, h, wl);
  R(x, y, w, 11, b.roof);
  R(x, y, w, 1, shade(b.roof, 0.3));
  R(x, y + 10, w, 1, shade(b.roof, -0.4));
  R(x, y + 11, w, 2, 'rgba(0,0,0,.25)');
  for (let k = 0; k < w / 3; k++)
    R(
      x + Math.floor(hash(k, b.x, 8) * w),
      y + 2 + Math.floor(hash(k, b.y, 9) * 7),
      1,
      1,
      shade(b.roof, hash(k, 1, 1) < 0.5 ? 0.15 : -0.2),
    );
  if (w >= 96 && !b.big) {
    const ax = x + w - 22;
    R(ax, y + 2, 14, 7, '#8a8a96');
    R(ax, y + 2, 14, 1, '#b8b8c4');
    for (let k = 2; k < 13; k += 2) R(ax + k, y + 4, 1, 4, '#5a5a66');
  }
  if (b.tower) {
    const tx = x + 10;
    R(tx, y - 10, 14, 14, '#7a5a3a');
    R(tx, y - 12, 14, 3, '#5a3a2a');
    for (let k = 0; k < 14; k += 3) R(tx + k, y - 10, 1, 14, '#6a4a2a');
    R(tx + 2, y + 4, 2, 6, '#3a2a2a');
    R(tx + 10, y + 4, 2, 6, '#3a2a2a');
  }
  const shopRow = b.shop || b.big;
  for (let j = 0; ; j++) {
    const wy = y + 16 + j * 16;
    if (wy > y + h - (shopRow ? 30 : 20)) break;
    for (let i = 0; ; i++) {
      const wx = x + 6 + i * 12;
      if (wx > x + w - 12) break;
      if (b.door && Math.abs(wx + 3 - (b.door.x * T + 8)) < 12 && wy > y + h - 34) continue;
      if (b.big && wy < y + 50 && wx > x + w / 2 - 70 && wx < x + w / 2 + 62) continue;
      if (sty === 'court') continue;
      if (sty === 'boarded') {
        const br = hash(wx, wy, 15);
        R(wx - 1, wy - 1, 9, 12, wm);
        R(wx, wy, 7, 10, br < 0.3 ? '#1a1418' : '#2a2428');
        if (br >= 0.3) {
          R(wx, wy + 1, 7, 2, '#a8804a');
          R(wx, wy + 5, 7, 2, '#9a7040');
          R(wx + 1, wy + 1, 1, 1, '#5a4a3a');
          R(wx + 5, wy + 5, 1, 1, '#5a4a3a');
        } else {
          R(wx + 2, wy + 2, 2, 3, '#5a6a88');
        }
        windows.push({ x: wx, y: wy, w: 7, h: 10, lit: br < 0.3 && hash(wx, wy, 13) < 0.4, col: '#ff9a5a' });
        continue;
      }
      if (sty === 'industrial') {
        if (j > 0) continue;
        R(wx - 1, wy - 1, 9, 6, wm);
        R(wx, wy, 7, 4, '#3a4a68');
        R(wx + 1, wy, 1, 2, '#8aa8c8');
        windows.push({ x: wx, y: wy, w: 7, h: 4, lit: hash(wx, wy, 13) < 0.3, col: '#ffe0a0' });
        continue;
      }
      if (sty === 'cabin') {
        if (i % 2) continue;
        R(wx - 2, wy - 1, 10, 11, '#4a3020');
        R(wx - 1, wy, 8, 9, '#3a4a68');
        R(wx - 1, wy, 8, 4, '#5a6a88');
        R(wx + 2, wy, 1, 9, '#4a3020');
        R(wx - 1, wy + 4, 8, 1, '#4a3020');
        windows.push({ x: wx - 1, y: wy, w: 8, h: 9, lit: hash(wx, wy, 13) < 0.6, col: '#ffc070' });
        continue;
      }
      if (sty === 'mansion') {
        R(wx - 2, wy - 1, 11, 12, '#f8f4ec');
        R(wx - 1, wy, 9, 10, '#3a4a68');
        R(wx - 1, wy, 9, 4, '#5a6a90');
        R(wx + 3, wy, 1, 10, '#f8f4ec');
        R(wx - 1, wy + 5, 9, 1, '#f8f4ec');
        R(wx - 4, wy - 1, 2, 12, b.roof);
        R(wx + 9, wy - 1, 2, 12, b.roof);
        windows.push({ x: wx - 1, y: wy, w: 9, h: 10, lit: hash(wx, wy, 13) < 0.55, col: '#ffcf90' });
        continue;
      }
      R(wx - 1, wy - 1, 9, 12, wm);
      R(wx, wy, 7, 10, '#2a3448');
      R(wx, wy, 7, 5, '#3a4a68');
      R(wx + 1, wy + 1, 1, 3, '#8aa8c8');
      R(wx + 3, wy, 1, 10, wm);
      R(wx, wy + 5, 7, 1, wm);
      const cur = hash(wx, wy, 11);
      if (cur < 0.3) R(wx, wy, 3, 4, pick2(['#c04a4a', '#e8c860', '#4a8a6a', '#e8e0d0'], cur * 40));
      R(wx - 2, wy + 10, 11, 2, whl);
      R(wx - 2, wy + 12, 11, 1, wm);
      if (hash(wx, wy, 12) < 0.15) {
        R(wx - 1, wy + 8, 9, 2, '#6a3a2a');
        R(wx, wy + 6, 2, 2, '#5a9a4a');
        R(wx + 4, wy + 6, 2, 2, '#e86aa8');
      }
      windows.push({
        x: wx,
        y: wy,
        w: 7,
        h: 10,
        lit: hash(wx, wy, 13) < 0.55,
        col: pick2(
          ['#ffd9a0', '#ffd27a', '#ffc890', '#ffe6b8', '#ffd27a', '#9ad0f0', '#f0a8d0'],
          hash(wx, wy, 14) * 50,
        ),
      });
    }
  }
  facadeWindows(b, wFrom);
  if (b.fe && h > 60) {
    const fx = x + w - 30;
    for (let j = y + 26; j < y + h - 14; j += 16) {
      R(fx, j, 24, 1, '#1a1418');
      R(fx, j + 3, 24, 1, '#1a1418');
      for (let k = 0; k < 24; k += 3) R(fx + k, j, 1, 4, '#1a1418');
      R(fx + 4, j + 4, 1, 12, '#2a2428');
      R(fx + 8, j + 4, 1, 12, '#2a2428');
      for (let k = j + 6; k < j + 16; k += 3) R(fx + 4, k, 5, 1, '#2a2428');
    }
  }
  if (sty === 'boarded') {
    const gx = x + 8 + Math.floor(hash(b.x, 2, 2) * (w - 44));
    const c1 = pick2(['#e86aa8', '#5ff2ff', '#f5d04a', '#8fe07a'], b.x),
      c2 = pick2(['#5ff2ff', '#ff6a5a', '#b48ae8'], b.y);
    R(gx, y + h - 14, 30, 9, '#1a1418');
    R(gx + 1, y + h - 13, 28, 7, c1);
    R(gx + 3, y + h - 12, 6, 5, c2);
    R(gx + 12, y + h - 13, 5, 7, '#fff');
    R(gx + 19, y + h - 12, 8, 4, c2);
  }
  if (sty === 'mansion') {
    for (let k = 16; k < w - 8; k += 28) {
      R(x + k, y + 14, 4, h - 16, '#fffaf0');
      R(x + k + 3, y + 14, 1, h - 16, '#d8d0c0');
    }
    R(x + w - 20, y - 8, 8, 12, shade(b.roof, -0.2));
    R(x + w - 21, y - 9, 10, 2, '#5a5a5a');
  }
  if (b.y === 0 && b.x === 0) {
    const gx = x + 10;
    R(gx, y + h - 14, 26, 8, '#e86aa8');
    R(gx + 2, y + h - 12, 6, 4, '#5ff2ff');
    R(gx + 10, y + h - 13, 4, 6, '#f5d04a');
    R(gx + 16, y + h - 12, 8, 3, '#1a1418');
    R(gx + 1, y + h - 15, 24, 1, '#1a1418');
  }
  if (b.door) {
    const dx = b.door.x * T,
      dy = b.door.y * T;
    if (shopRow) {
      for (const sx of [dx - 28, dx + 20]) {
        if (sx < x + 2 || sx + 24 > x + w - 2) continue;
        R(sx, dy + 1, 24, 14, wm);
        R(sx + 1, dy + 2, 22, 12, '#3a4a68');
        R(sx + 2, dy + 3, 6, 2, '#8aa8c8');
        R(sx + 1, dy + 9, 22, 5, shade(b.sign, -0.3));
        for (let k = 3; k < 21; k += 5)
          R(sx + 1 + k, dy + 8, 3, 3, pick2(['#f5c66a', '#8fe07a', '#ff6fd8', '#5ff2ff'], k));
        windows.push({ x: sx + 1, y: dy + 2, w: 22, h: 12, lit: true, col: '#a8783a', shop: true });
      }
    }
    if (b.prop === 'wh') {
      R(dx - 12, dy - 8, 40, 24, '#4a5058');
      for (let k = 0; k < 24; k += 3) R(dx - 12, dy - 8 + k, 40, 1, '#3a4048');
      R(dx - 12, dy - 8, 40, 1, '#8a9098');
    } else {
      R(dx + 1, dy, 14, 16, '#1a1418');
      R(dx + 2, dy + 1, 12, 15, '#5a3a2a');
      R(dx + 3, dy + 2, 4, 6, '#6a4a3a');
      R(dx + 9, dy + 2, 4, 6, '#6a4a3a');
      R(dx + 3, dy + 10, 4, 5, '#6a4a3a');
      R(dx + 9, dy + 10, 4, 5, '#6a4a3a');
      R(dx + 11, dy + 8, 2, 2, '#f5c66a');
    }
    R(dx - 2, dy + 16, 20, 2, '#a89888');
    if (b.awn) {
      const [a1, a2] = b.awn;
      const ax = dx - 10,
        aw = 36;
      for (let k = 0; k < aw; k += 4) R(ax + k, dy - 6, 4, 6, (k / 4) % 2 ? a2 : a1);
      for (let k = 0; k < aw; k += 4) R(ax + k + 1, dy, 2, 1, (k / 4) % 2 ? a2 : a1);
      R(ax, dy - 7, aw, 1, shade(a1, -0.4));
    }
    const lab = b.label || b.name;
    const tw = pfWidth(lab);
    const sw = Math.max(26, tw + 10);
    const sx = Math.round(dx + 8 - sw / 2),
      sy = dy - (b.awn ? 19 : 13);
    R(sx - 1, sy - 1, sw + 2, 11, '#2a160c');
    R(sx, sy, sw, 9, b.sign);
    R(sx, sy, sw, 1, shade(b.sign, 0.4));
    R(sx, sy + 8, sw, 1, shade(b.sign, -0.3));
    R(sx + 1, sy + 1, 1, 1, '#fff8');
    R(sx + sw - 2, sy + 1, 1, 1, '#fff8');
    R(sx + 1, sy + 7, 1, 1, '#0004');
    R(sx + sw - 2, sy + 7, 1, 1, '#0004');
    R(sx + 3, sy + 9, 1, 3, '#2a160c');
    R(sx + sw - 4, sy + 9, 1, 3, '#2a160c');
    const tr = pfRects(lab, sx + Math.round((sw - tw) / 2), sy + 2);
    for (const [a, b2, c, d] of tr) {
      R(a + 1, b2 + 1, c, d, shade(b.sign, -0.25));
    }
    for (const [a, b2, c, d] of tr) R(a, b2, c, d, '#2a160c');
    signs.push({ x: sx, y: sy, w: sw, h: 9, col: b.neon, txt: tr });
    if (b.prop) saleSigns.push({ x: dx + 20, y: dy + 4, prop: b.prop });
    if (b.big) {
      const mw = 120,
        mh = 30,
        mx = Math.round(x + w / 2 - mw / 2),
        my = y + 14;
      R(mx - 2, my - 2, mw + 4, mh + 4, '#2a0a1a');
      R(mx, my, mw, mh, '#6a123a');
      R(mx + 3, my + 3, mw - 6, mh - 6, '#8a1a4a');
      R(mx + 3, my + 3, mw - 6, 1, '#b83a6a');
      for (let k = 1; k < mw; k += 5) {
        R(mx + k, my, 2, 2, '#ffe9a6');
        R(mx + k, my + mh - 2, 2, 2, '#ffe9a6');
      }
      for (let k = 4; k < mh - 3; k += 5) {
        R(mx, my + k, 2, 2, '#ffe9a6');
        R(mx + mw - 2, my + k, 2, 2, '#ffe9a6');
      }
      const t1 = 'TIDEWATER',
        w1 = pfWidth(t1, 2),
        r1 = pfRects(t1, mx + Math.round((mw - w1) / 2), my + 5, 2);
      for (const [a, b2, c, d] of r1) R(a + 1, b2 + 1, c, d, '#3a0a20');
      for (const [a, b2, c, d] of r1) R(a, b2, c, d, '#ffd77a');
      const t2 = 'RESORT & CASINO',
        w2 = pfWidth(t2),
        r2 = pfRects(t2, mx + Math.round((mw - w2) / 2), my + 19);
      for (const [a, b2, c, d] of r2) R(a, b2, c, d, '#ffe9f4');
      signs.push({
        x: mx,
        y: my,
        w: mw,
        h: mh,
        col: '#ff4fd8',
        big: true,
        txt: r1.concat(r2),
        n1: r1.length,
      });
      R(dx - 6, dy + 16, 28, 16, '#8a1a2a');
      R(dx - 6, dy + 16, 28, 1, '#c03a4a');
      R(dx - 8, dy + 2, 2, 14, '#e8c860');
      R(dx + 22, dy + 2, 2, 14, '#e8c860');
    }
    if (shopRow || b.kind) sceneSignPool(b);
  }
  facadeProps(b, wFrom, sFrom);
}
function drawCar(g, x, y, col, vert) {
  g.save();
  g.translate(x, y);
  if (vert) {
    g.translate(14, 0);
    g.rotate(Math.PI / 2);
  }
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  R(3, 12, 28, 3, 'rgba(14,8,24,.3)');
  R(28, 4, 3, 9, 'rgba(14,8,24,.25)');
  R(3, 0, 4, 2, '#111');
  R(21, 0, 4, 2, '#111');
  R(3, 12, 4, 2, '#111');
  R(21, 12, 4, 2, '#111');
  R(0, 1, 28, 12, '#1a1418');
  R(1, 2, 26, 10, col);
  R(1, 2, 26, 1, shade(col, 0.3));
  R(1, 11, 26, 1, shade(col, -0.35));
  R(7, 3, 14, 8, shade(col, -0.15));
  R(8, 4, 12, 6, shade(col, 0.05));
  R(5, 3, 3, 8, '#7a9ac0');
  R(5, 3, 1, 3, '#c0d8f0');
  R(20, 3, 2, 8, '#5a7aa0');
  R(0, 3, 1, 2, '#fff2b0');
  R(0, 9, 1, 2, '#fff2b0');
  R(27, 3, 1, 2, '#c03030');
  R(27, 9, 1, 2, '#c03030');
  g.restore();
}
const PARKED_H = [
  [3, 12, '#c0503a'],
  [36, 12.05, '#3a6aa8'],
  [50, 12, '#e8c860'],
  [8, 29.05, '#6a8a5a'],
  [25, 29.05, '#e8e0d0'],
  [54, 29.05, '#8a3a8a'],
];
const PARKED_V = [
  [18, 20, '#4a4a5a'],
  [19, 35, '#c07a3a'],
  [43, 6, '#5a9a9a'],
  [42, 34, '#a83a3a'],
];
function drawProps() {
  const g = bg,
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  const cars = PARKED_H;
  for (const [tx, ty, c] of cars) {
    drawCar(g, tx * T, ty * T + 1, c, false);
    addSolid(tx * T, ty * T + 1, 28, 14);
  }
  const vcars = PARKED_V;
  for (const [tx, ty, c] of vcars) {
    drawCar(g, tx * T + 1, ty * T, c, true);
    addSolid(tx * T + 1, ty * T, 14, 28);
  }
  for (const [tx, ty] of trees) {
    const x = tx * T,
      y = ty * T;
    g.fillStyle = 'rgba(15,25,10,.22)';
    g.beginPath();
    g.ellipse(x + 14, y + 14, 15, 5, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(15,25,10,.25)';
    g.beginPath();
    g.ellipse(x + 11, y + 14, 9, 3, 0, 0, 7);
    g.fill();
    R(x + 7, y + 2, 4, 13, '#5a3a2a');
    R(x + 7, y + 2, 1, 13, '#7a5038');
    R(x + 10, y + 2, 1, 13, '#3a2418');
    R(x + 5, y + 13, 8, 2, '#4a3020');
    addSolid(x + 6, y + 9, 6, 6);
    const blob = (bx, by, r, col) => {
      cg.fillStyle = col;
      cg.beginPath();
      cg.arc(bx, by, r, 0, 7);
      cg.fill();
    };
    blob(x + 10, y - 2, 12, '#1f3f1c');
    blob(x + 9, y - 4, 12, '#2f5a2a');
    blob(x + 3, y - 1, 8, '#2f5a2a');
    blob(x + 15, y - 1, 8, '#2f5a2a');
    blob(x + 9, y - 6, 11, '#3f7a35');
    blob(x + 4, y - 3, 7, '#3f7a35');
    blob(x + 14, y - 3, 7, '#3f7a35');
    blob(x + 7, y - 9, 6, '#5a9a44');
    blob(x + 12, y - 7, 4, '#5a9a44');
    blob(x + 5, y - 10, 2, '#7ab85a');
    // darker underside, sunlit clusters on the top left
    cg.fillStyle = '#244a20';
    cg.fillRect(x + 1, y + 3, 5, 1);
    cg.fillRect(x + 12, y + 3, 6, 1);
    cg.fillRect(x + 5, y + 6, 9, 1);
    for (const [a, c] of [
      [x + 2, y - 6],
      [x + 9, y - 13],
      [x + 13, y - 11],
      [x + 1, y - 3],
    ]) {
      cg.fillStyle = '#7ab85a';
      cg.fillRect(a, c, 2, 2);
      cg.fillStyle = '#9ad070';
      cg.fillRect(a, c, 1, 1);
    }
    for (let k = 0; k < 14; k++) {
      const a = hash(tx * 9, k, 1) * 6.28,
        r = hash(ty * 9, k, 2) * 10;
      cg.fillStyle = k % 2 ? '#2a4a22' : '#6aa850';
      cg.fillRect(Math.round(x + 9 + Math.cos(a) * r), Math.round(y - 5 + Math.sin(a) * r), 1, 1);
    }
  }
  for (let x = 21; x < 41; x += 3) {
    if (x >= 27 && x <= 34) continue;
    const bx = x * T + 4,
      by = 15 * T - 6;
    R(bx, by + 6, 12, 3, 'rgba(0,0,0,.25)');
    g.fillStyle = '#3f7a35';
    g.beginPath();
    g.arc(bx + 6, by + 3, 6, 0, 7);
    g.fill();
    g.fillStyle = '#5a9a44';
    g.beginPath();
    g.arc(bx + 4, by + 1, 3, 0, 7);
    g.fill();
  }
  {
    // the park fountain: a round two-tier stone fountain in the middle of the plaza
    const cx = FOUNT.x,
      cy = FOUNT.y;
    const E = (x, y, rx, ry, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, 7);
      g.fill();
    };
    E(cx, cy + 6, 25, 15, 'rgba(0,0,0,.22)'); // shadow
    E(cx, cy + 4, 23, 14, '#4a4a58'); // basin wall
    E(cx, cy + 3, 23, 14, '#6e6e7e');
    E(cx, cy, 23, 14, '#9a9aaa'); // rim top
    E(cx, cy - 1, 22, 13, '#c4c4d0');
    E(cx, cy, 19, 11, '#8a8a9a'); // inner lip
    E(cx, cy + 1, 18, 10, '#245a8e'); // deep water
    E(cx, cy + 2, 16, 8, '#2f72ae');
    E(cx, cy + 3, 12, 5, '#3f8ac8');
    // light on the water
    R(cx - 12, cy - 3, 6, 1, '#7fb8e8');
    R(cx + 6, cy - 4, 5, 1, '#7fb8e8');
    R(cx - 5, cy + 7, 9, 1, '#5aa0d8');
    // pedestal
    E(cx, cy + 2, 5, 2, '#1c4a78');
    R(cx - 2, cy - 12, 4, 14, '#8a8a9a');
    R(cx - 2, cy - 12, 1, 14, '#c4c4d0');
    R(cx + 1, cy - 12, 1, 14, '#5a5a6a');
    R(cx - 3, cy - 1, 6, 2, '#9a9aaa');
    // upper bowl
    E(cx, cy - 12, 9, 4, '#5a5a6a');
    E(cx, cy - 13, 9, 3.5, '#b4b4c2');
    E(cx, cy - 13, 7, 2.2, '#4f93cc');
    R(cx - 3, cy - 14, 3, 1, '#a8d4f4');
    // spout
    R(cx - 1, cy - 19, 2, 6, '#9a9aaa');
    R(cx - 1, cy - 19, 1, 6, '#d0d0dc');
    R(cx - 2, cy - 20, 4, 2, '#c4c4d0');
    addSolid(cx - 22, cy - 10, 44, 26);
  }
  for (const [bx, by] of [
    [23.5, 20.6],
    [37, 21],
    [30, 23.6],
  ]) {
    const x = bx * T,
      y = by * T;
    R(x + 2, y + 8, 18, 3, 'rgba(14,8,24,.25)');
    R(x + 1, y, 16, 3, '#8a5a3a');
    R(x + 1, y, 16, 1, '#b07a4a');
    R(x + 1, y + 4, 16, 3, '#7a4a2a');
    R(x + 2, y + 7, 2, 3, '#2a2a2a');
    R(x + 14, y + 7, 2, 3, '#2a2a2a');
  }
  {
    const x = BOARD.x * T,
      y = BOARD.y * T;
    R(x, y + 14, 22, 3, 'rgba(0,0,0,.3)');
    R(x + 2, y + 2, 3, 14, '#4a2a18');
    R(x + 17, y + 2, 3, 14, '#4a2a18');
    R(x + 3, y + 2, 1, 14, '#6a4028');
    R(x + 18, y + 2, 1, 14, '#6a4028');
    R(x - 2, y - 15, 26, 4, '#3a2014');
    R(x - 1, y - 15, 24, 1, '#6a4028');
    R(x - 3, y - 12, 28, 1, '#2a160c');
    R(x - 1, y - 11, 24, 15, '#4a2a18');
    R(x, y - 10, 22, 13, '#b07a44');
    for (let k = 0; k < 26; k++) R(x + 1 + ((k * 7) % 20), y - 9 + ((k * 5) % 11), 1, 1, '#94602e');
    for (const [px, py, c, pc] of [
      [2, -9, '#fff8dc', '#d8302a'],
      [8, -8, '#d8f0ff', '#2a7ae0'],
      [14, -9, '#ffe0e8', '#e0a020'],
      [3, -3, '#e8ffd8', '#d8302a'],
      [11, -2, '#fff8dc', '#2a7ae0'],
    ]) {
      R(x + px, y + py, 6, 5, c);
      R(x + px, y + py + 4, 6, 1, shade(c, -0.12));
      R(x + px + 1, y + py + 2, 4, 1, '#8a7a6a');
      R(x + px + 2, y + py, 1, 1, pc);
    }
    R(x + 17, y - 3, 4, 4, '#f5c66a');
    R(x + 18, y - 2, 2, 2, '#c8641e');
    addSolid(x, y, 22, 12);
  }
  for (const [tx, ty] of [
    [17, 10.3],
    [33, 11],
    [44, 14],
    [20, 27],
    [41, 30],
    [7, 27],
  ]) {
    const x = tx * T + 4,
      y = ty * T;
    R(x + 2, y + 9, 9, 2, 'rgba(14,8,24,.3)');
    R(x + 8, y + 3, 2, 7, 'rgba(14,8,24,.22)');
    R(x, y, 8, 10, '#3a5a4a');
    R(x, y, 8, 2, '#5a7a6a');
    R(x + 2, y + 3, 1, 6, '#2a4a3a');
    R(x + 5, y + 3, 1, 6, '#2a4a3a');
    addSolid(x, y + 4, 8, 6);
  }
  for (const [tx, ty] of [
    [16, 14],
    [44, 10.6],
    [40, 27],
    [20, 30.4],
  ]) {
    const x = tx * T + 6,
      y = ty * T + 2;
    R(x + 1, y + 8, 7, 2, 'rgba(14,8,24,.3)');
    R(x + 6, y + 3, 2, 6, 'rgba(14,8,24,.22)');
    R(x, y, 5, 9, '#c03030');
    R(x - 1, y + 3, 7, 2, '#a02020');
    R(x + 1, y, 3, 1, '#e86060');
  }
  {
    const x = 6 * T,
      y = 4 * T + 6;
    R(x + 1, y + 14, 24, 3, 'rgba(0,0,0,.35)');
    R(x, y, 24, 15, '#1a1418');
    R(x + 1, y + 1, 22, 13, '#3f6a4a');
    R(x + 1, y + 1, 22, 2, '#5a8a64');
    R(x + 1, y + 6, 22, 1, '#2f5038');
    for (let k = 4; k < 22; k += 5) R(x + k, y + 8, 1, 5, '#2f5038');
    R(x + 2, y + 3, 8, 1, '#8a6a3a');
    addSolid(x, y, 24, 15);
    sceneTrashBags();
  }
  for (const [bx, by] of [
    [14, 4.6],
    [15, 4.4],
    [4.3, 4.4],
  ]) {
    const x = bx * T,
      y = by * T;
    g.fillStyle = '#1a1418';
    g.beginPath();
    g.arc(x + 5, y + 6, 6, 0, 7);
    g.fill();
    g.fillStyle = '#2a2a32';
    g.beginPath();
    g.arc(x + 5, y + 6, 5, 0, 7);
    g.fill();
    R(x + 3, y + 3, 2, 1, '#5a5a6a');
    R(x + 4, y, 2, 2, '#1a1418');
  }
  {
    const x = 4 * T - 2,
      y = 8 * T + 6;
    R(x, y, 12, 7, '#8a8a96');
    for (let k = 1; k < 12; k += 2) R(x + k, y + 1, 1, 5, '#5a5a66');
    R(x, y + 7, 12, 1, '#5a5a66');
    R(x + 1, y + 8, 2, 2, '#222');
    R(x + 9, y + 8, 2, 2, '#222');
    R(x + 11, y - 2, 1, 3, '#8a8a96');
    R(x + 2, y + 2, 5, 3, '#c04a4a');
  }
  // boardwalk benches & rail
  for (const bx of [8, 20, 38, 52]) {
    const x = bx * T,
      y = 40 * T + 3;
    R(x + 2, y + 8, 18, 3, 'rgba(14,8,24,.25)');
    R(x + 1, y, 16, 3, '#6a4a3a');
    R(x + 1, y + 4, 16, 3, '#5a3a2a');
    R(x + 2, y + 7, 2, 3, '#2a2a2a');
    R(x + 14, y + 7, 2, 3, '#2a2a2a');
  }
  // Sterling's bait cart
  {
    const x = 30 * T + 2,
      y = 46 * T;
    R(x, y + 12, 14, 3, 'rgba(0,0,0,.3)');
    R(x, y, 14, 12, '#1a1418');
    R(x + 1, y + 1, 12, 10, '#3a7ab8');
    R(x + 1, y + 1, 12, 3, '#e8e0d0');
    for (let k = 1; k < 13; k += 4) R(x + k, y + 1, 2, 3, '#c03a3a');
    R(x + 3, y + 6, 8, 4, '#5a3a2a');
    R(x + 4, y + 7, 2, 2, '#8aa8c8');
    R(x + 7, y + 7, 2, 2, '#e88aa0');
    addSolid(x, y + 4, 14, 8);
  }
  // ===== The Flats =====
  {
    const fx0 = 77 * T + 8,
      fy0 = 16 * T + 2,
      fw = 10 * T,
      fh = 9 * T,
      gx = fx0 + fw / 2 - 16;
    const hz = (x1, x2, y) => {
      R(x1, y, x2 - x1, 1, '#b8bcc2');
      R(x1, y + 5, x2 - x1, 1, '#8a8e94');
      for (let k = x1; k < x2; k += 2) R(k, y + 1 + ((k >> 1) % 4), 1, 1, '#9aa0a8');
      for (let k = x1; k <= x2; k += 16) R(k, y - 2, 2, 10, '#5a5e64');
    };
    const vt = (x, y1, y2) => {
      R(x, y1, 1, y2 - y1, '#b8bcc2');
      for (let k = y1; k <= y2; k += 16) R(x - 1, k, 3, 3, '#5a5e64');
      for (let k = y1; k < y2; k += 2) R(x + ((k >> 1) % 2), k, 1, 1, '#9aa0a8');
    };
    hz(fx0, fx0 + fw, fy0);
    vt(fx0, fy0, fy0 + fh);
    vt(fx0 + fw, fy0, fy0 + fh);
    hz(fx0, gx, fy0 + fh);
    hz(gx + 32, fx0 + fw, fy0 + fh);
    addSolid(fx0, fy0 - 1, fw, 4);
    addSolid(fx0 - 1, fy0, 3, fh);
    addSolid(fx0 + fw - 1, fy0, 3, fh);
    addSolid(fx0, fy0 + fh - 1, gx - fx0, 4);
    addSolid(gx + 32, fy0 + fh - 1, fx0 + fw - gx - 32, 4);
    R(fx0 + 6, fy0 + 4, 30, 8, '#e8e0d0');
    R(fx0 + 7, fy0 + 5, 28, 6, '#2a6a3a');
    const t = pfRects('GARDEN', fx0 + 9, fy0 + 5);
    for (const [a, b2, c, d] of t) R(a, b2, c, d, '#f3ead8');
  }
  drawCar(bg, 64 * T, 25.2 * T, '#3a2a22', false);
  bg.fillStyle = 'rgba(20,10,5,.5)';
  bg.fillRect(64 * T + 4, 25.2 * T + 3, 20, 8);
  addSolid(64 * T, 25.2 * T + 1, 28, 14);
  for (const [tx, ty] of [
    [86, 28.5],
    [62, 10],
    [88, 10.2],
  ]) {
    const x = tx * T,
      y = ty * T;
    for (let k = 0; k < 3; k++) {
      bg.fillStyle = '#1a1418';
      bg.beginPath();
      bg.arc(x + 6 + k * 3, y + 8 - k * 2, 5, 0, 7);
      bg.fill();
      bg.fillStyle = '#3a3a3a';
      bg.beginPath();
      bg.arc(x + 6 + k * 3, y + 8 - k * 2, 3, 0, 7);
      bg.fill();
      bg.fillStyle = '#1a1418';
      bg.beginPath();
      bg.arc(x + 6 + k * 3, y + 8 - k * 2, 1.5, 0, 7);
      bg.fill();
    }
    addSolid(x + 1, y + 3, 14, 9);
  }
  {
    const x = 69 * T,
      y = 9 * T;
    R(x, y, 20, 10, '#c8b8a0');
    R(x + 1, y + 1, 18, 8, '#e0d0b8');
    R(x + 4, y + 3, 4, 3, '#a88a6a');
    R(x + 12, y + 5, 5, 2, '#a88a6a');
  }
  // ===== Hillcrest =====
  for (const [px, py, pw, ph] of [
    [95, 9.1, 6, 1.7],
    [96, 25.1, 5, 1.6],
  ]) {
    const x = px * T,
      y = py * T,
      w = pw * T,
      h = ph * T;
    R(x - 2, y - 2, w + 4, h + 4, '#e8e4dc');
    R(x, y, w, h, '#3a9ad0');
    R(x + 2, y + 2, w - 4, 3, '#7ac8f0');
    for (let k = 6; k < w - 4; k += 10) R(x + k, y + h / 2, 4, 1, '#a8e0f8');
    addSolid(x - 2, y - 2, w + 4, h + 4);
  }
  {
    const cx = 120 * T,
      cy = 34.5 * T;
    bg.fillStyle = '#8ad060';
    bg.beginPath();
    bg.ellipse(cx, cy, 64, 34, 0, 0, 7);
    bg.fill();
    bg.fillStyle = '#9ae070';
    bg.beginPath();
    bg.ellipse(cx - 6, cy - 4, 44, 22, 0, 0, 7);
    bg.fill();
    bg.fillStyle = '#e8d8a0';
    bg.beginPath();
    bg.ellipse(cx + 58, cy + 18, 16, 8, 0, 0, 7);
    bg.fill();
    R(cx - 1, cy - 2, 3, 2, '#1a1418');
    R(cx, cy - 22, 1, 20, '#e8e0d0');
    R(cx + 1, cy - 22, 9, 6, '#e03a3a');
  }
  for (const [bx, by] of [
    [106.5, 12.5],
    [106.5, 26.5],
    [113, 31],
    [113, 37],
    [127.5, 31],
    [127.5, 37],
    [104.5, 30.5],
    [92, 30.5],
  ]) {
    const x = bx * T,
      y = by * T;
    R(x - 2, y + 6, 16, 3, 'rgba(0,0,0,.25)');
    bg.fillStyle = '#2f6a2a';
    bg.beginPath();
    bg.arc(x + 6, y + 3, 7, 0, 7);
    bg.fill();
    bg.fillStyle = '#4a8a3a';
    bg.beginPath();
    bg.arc(x + 4, y + 1, 4, 0, 7);
    bg.fill();
    bg.fillStyle = '#e86aa8';
    bg.fillRect(x + 8, y + 2, 2, 2);
    bg.fillRect(x + 3, y + 5, 2, 2);
    addSolid(x, y, 12, 8);
  }
  // ===== Harbor =====
  const CC = ['#c03a2a', '#2a6ac0', '#e0a020', '#3a8a4a', '#8a3a8a', '#e06a2a', '#4a5a6a'];
  for (let cx = 94; cx <= 106; cx += 4)
    for (const cy of [43.2, 45.6, 48.0]) {
      if (hash(cx, Math.floor(cy * 10), 3) < 0.18) continue;
      const x = cx * T,
        y = cy * T,
        col = pick2(CC, hash(cx, Math.floor(cy * 10), 4) * 70);
      R(x + 2, y + 20, 40, 3, 'rgba(0,0,0,.35)');
      R(x, y, 42, 22, '#1a1418');
      R(x + 1, y + 1, 40, 20, col);
      for (let k = 3; k < 40; k += 3) R(x + 1 + k, y + 1, 1, 20, shade(col, -0.25));
      R(x + 1, y + 1, 40, 2, shade(col, 0.3));
      R(x + 34, y + 4, 5, 14, shade(col, -0.4));
      const lab = pfRects(
        pick2(['BAYLINE', 'PACIFIC', 'MARLO', 'OCEANIC', 'KESTREL'], hash(cx, Math.floor(cy * 10), 6) * 30),
        x + 4,
        y + 8,
      );
      for (const [a, b2, c, d] of lab) R(a, b2, c, d, '#f3ead8');
      addSolid(x, y + 2, 42, 20);
    }
  for (let x = 61; x < 129; x += 3)
    if (at(x, 52) === 7) {
      const px = x * T + 6,
        py = 51 * T + 6;
      R(px, py, 4, 6, '#2a2a2a');
      R(px, py, 4, 1, '#5a5a5a');
    }
  for (const cx0 of [66, 96]) {
    const x = cx0 * T,
      y = 48 * T;
    R(x, y, 5, 58, '#1a1418');
    R(x + 1, y, 3, 58, '#e0a020');
    R(x + 70, y, 5, 58, '#1a1418');
    R(x + 71, y, 3, 58, '#e0a020');
    for (let k = 4; k < 58; k += 8) {
      R(x + 4, y + k, 67, 1, '#7a5a10');
    }
    addSolid(x, y + 40, 6, 10);
    addSolid(x + 70, y + 40, 6, 10);
    const C2 = (a, b2, w, h, c) => {
      cg.fillStyle = c;
      cg.fillRect(a, b2, w, h);
    };
    C2(x - 4, y - 36, 84, 10, '#1a1418');
    C2(x - 3, y - 35, 82, 8, '#f0b020');
    for (let k = 0; k < 82; k += 6) C2(x - 3 + k, y - 35, 1, 8, '#a87810');
    C2(x + 30, y - 34, 14, 16, '#1a1418');
    C2(x + 31, y - 33, 12, 14, '#f0b020');
    C2(x + 33, y - 31, 8, 5, '#8ac0e0');
    C2(x, y - 30, 5, 30, '#e0a020');
    C2(x + 70, y - 30, 5, 30, '#e0a020');
    C2(x + 36, y - 18, 1, 60, '#2a2a2a');
    C2(x + 33, y + 40, 7, 5, '#4a4a4a');
  }
  // ===== Canyon =====
  const tri = (cx, by, hw, h, col) => {
    cg.fillStyle = col;
    cg.beginPath();
    cg.moveTo(cx - hw, by);
    cg.lineTo(cx + hw, by);
    cg.lineTo(cx, by - h);
    cg.closePath();
    cg.fill();
  };
  for (const [tx, ty] of pines) {
    const x = tx * T,
      y = ty * T,
      cx = x + 8,
      v = hash(tx, ty, 3);
    bg.fillStyle = 'rgba(10,20,8,.22)';
    bg.beginPath();
    bg.ellipse(cx + 7, y + 15, 13, 4, 0, 0, 7);
    bg.fill();
    bg.fillStyle = 'rgba(10,20,8,.25)';
    bg.beginPath();
    bg.ellipse(cx + 3, y + 15, 8, 3, 0, 0, 7);
    bg.fill();
    R(x + 6, y + 8, 4, 8, '#3a2418');
    R(x + 6, y + 8, 1, 8, '#5a3a24');
    addSolid(x + 5, y + 11, 6, 5);
    const d =
      v < 0.5 ? ['#1a3320', '#24442a', '#30583a', '#4a7a44'] : ['#1f3a24', '#2a4a2c', '#355a34', '#4f8040'];
    tri(cx, y + 11, 12, 13, d[0]);
    tri(cx, y + 4, 10, 12, d[1]);
    tri(cx, y - 3, 8, 11, d[2]);
    tri(cx, y - 9, 5, 9, d[3]);
    // dark shelf under each tier, light catching the left edges
    cg.fillStyle = 'rgba(8,16,8,.45)';
    cg.fillRect(cx - 10, y + 10, 20, 1);
    cg.fillRect(cx - 8, y + 3, 16, 1);
    cg.fillRect(cx - 6, y - 4, 12, 1);
    cg.fillStyle = 'rgba(160,220,120,.25)';
    cg.fillRect(cx - 8, y + 8, 3, 1);
    cg.fillRect(cx - 6, y + 1, 3, 1);
    cg.fillRect(cx - 4, y - 6, 2, 1);
    cg.fillStyle = d[3];
    cg.fillRect(cx - 6, y + 1, 3, 1);
    cg.fillRect(cx + 3, y - 6, 3, 1);
    cg.fillRect(cx - 4, y - 12, 2, 1);
  }
  for (const [tx, ty, c] of [
    [133, 41.5, '#c03a3a'],
    [138.5, 41.5, '#3a7ab8'],
  ]) {
    const x = tx * T,
      y = ty * T;
    R(x + 1, y + 16, 26, 3, 'rgba(0,0,0,.3)');
    bg.fillStyle = '#1a1418';
    bg.beginPath();
    bg.moveTo(x - 1, y + 17);
    bg.lineTo(x + 14, y - 2);
    bg.lineTo(x + 29, y + 17);
    bg.fill();
    bg.fillStyle = c;
    bg.beginPath();
    bg.moveTo(x + 1, y + 16);
    bg.lineTo(x + 14, y);
    bg.lineTo(x + 27, y + 16);
    bg.fill();
    bg.fillStyle = shade(c, -0.3);
    bg.beginPath();
    bg.moveTo(x + 11, y + 16);
    bg.lineTo(x + 14, y + 5);
    bg.lineTo(x + 17, y + 16);
    bg.fill();
    addSolid(x + 2, y + 6, 24, 11);
  }
  {
    const x = 135.5 * T,
      y = 45 * T;
    bg.fillStyle = '#5a5a52';
    bg.beginPath();
    bg.arc(x + 8, y + 8, 8, 0, 7);
    bg.fill();
    bg.fillStyle = '#2a1a12';
    bg.beginPath();
    bg.arc(x + 8, y + 8, 5, 0, 7);
    bg.fill();
    R(x + 4, y + 7, 8, 2, '#6a4a2a');
    R(x + 7, y + 4, 2, 8, '#5a3a20');
    addSolid(x + 1, y + 2, 14, 12);
  }
  {
    const x = 139 * T,
      y = 46.4 * T;
    R(x, y, 28, 10, '#3a2418');
    R(x + 1, y + 1, 26, 4, '#9a6a3a');
    R(x + 1, y + 6, 26, 2, '#7a5028');
    addSolid(x, y + 2, 28, 8);
  }
  {
    const x = 137 * T + 4,
      y = 8 * T;
    R(x + 6, y + 4, 2, 12, '#3a2418');
    R(x - 2, y, 22, 8, '#3a2418');
    R(x - 1, y + 1, 20, 6, '#b8884a');
    const t = pfRects('NORTH', x + 1, y + 2);
    for (const [a, b2, c, d] of t) R(a, b2, c, d, '#3a2418');
  }
  // ===== Bus stops =====
  for (const b of BUS) {
    const x = b.x * T,
      y = b.y * T;
    R(x + 10, y - 14, 2, 26, '#3a3a42');
    R(x + 5, y - 20, 14, 10, '#1a1418');
    R(x + 6, y - 19, 12, 8, '#2a6ac0');
    const t = pfRects('BUS', x + 7, y - 18);
    for (const [a, b2, c, d] of t) R(a, b2, c, d, '#fff');
    R(x - 10, y + 4, 18, 3, '#6a4a3a');
    R(x - 9, y + 7, 2, 4, '#2a2a2a');
    R(x + 5, y + 7, 2, 4, '#2a2a2a');
    R(x - 12, y - 12, 2, 22, '#6a6e74');
    R(x - 12, y - 13, 24, 2, '#6a6e74');
    addSolid(x + 9, y + 4, 4, 8);
  }
}
