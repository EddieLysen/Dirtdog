'use strict';
const T = 16,
  MW = 240,
  MH = 96,
  WW = MW * T,
  WH = MH * T;
const cv = document.getElementById('c'),
  ctx = cv.getContext('2d');
const view = document.createElement('canvas'),
  vx = view.getContext('2d');
let SCALE = 3,
  VW = 0,
  VH = 0;
function resize() {
  const w = innerWidth,
    h = innerHeight;
  SCALE = w < 900 ? 2 : 3;
  VW = Math.ceil(w / SCALE);
  VH = Math.ceil(h / SCALE);
  view.width = VW;
  view.height = VH;
  cv.width = w;
  cv.height = h;
  ctx.imageSmoothingEnabled = false;
  vx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);
resize();
