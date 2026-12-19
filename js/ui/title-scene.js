'use strict';
// ---------- TITLE SCENE ----------
// The title screen shows Port Paloma instead of describing it: your alley at night in the rain,
// you and the stray in the dumpster, a porch light down the block, traffic and the odd patrol
// car washing the walls red and blue. Drawn from the same world art as the game, at 320x180.
const TS = { t: 0, last: 0, on: false };
const TS_LOOK = {
  id: 'titleme',
  skin: '#e0a982',
  hair: '#3a2a22',
  style: 'short',
  top: '#c8504a',
  ts: 'hoodie',
  pants: '#3a3a4a',
  shoes: '#2a2a2a',
};
function titleScene() {
  const c = $('titleBg');
  if (!c || TS.on) return;
  TS.on = true;
  c.width = 320;
  c.height = 180;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const frame = (now) => {
    if ($('title').style.display === 'none') {
      TS.on = false;
      return;
    }
    const dt = Math.min(0.05, (now - (TS.last || now)) / 1000);
    TS.last = now;
    TS.t += dt;
    const t = TS.t;
    // slow drift across the alley and back
    const cx = (7.5 + Math.sin(t * 0.07) * 2.2) * T,
      cy = 9.6 * T;
    const ox = Math.round(clamp(cx - 160, 0, WW - 320)),
      oy = Math.round(clamp(cy - 90, 0, WH - 180));
    g.drawImage(base, ox, oy, 320, 180, 0, 0, 320, 180);
    // you, sitting against the wall, and the dog
    const me = charSprite(TS_LOOK, 'down', 0);
    g.fillStyle = 'rgba(10,5,15,.35)';
    g.beginPath();
    g.ellipse(3.2 * T - ox, 8.6 * T - oy + 5, 7, 2, 0, 0, 7);
    g.fill();
    g.drawImage(me, Math.round(3.2 * T - ox - 9), Math.round(8.6 * T - oy - CHAR_TOP));
    const dog = petSprite(STRAY_P, Math.floor(t * 0.8) % 6 === 0 ? 1 : 0);
    g.drawImage(dog, Math.round(4.3 * T - ox - 8), Math.round(8.8 * T - oy - 8));
    g.drawImage(canopy, ox, oy, 320, 180, 0, 0, 320, 180);
    // night
    g.fillStyle = 'rgba(14,10,44,.62)';
    g.fillRect(0, 0, 320, 180);
    // a warm light where you sleep, and a porch light off to the south
    const glow = (x, y, r, col, a) => {
      const rg = g.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, col.replace('A', a));
      rg.addColorStop(1, col.replace('A', 0));
      g.fillStyle = rg;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    glow(3.8 * T - ox, 8.4 * T - oy, 46, 'rgba(255,190,110,A)', 0.3 + 0.04 * Math.sin(t * 7));
    glow(13 * T - ox, 12.5 * T - oy, 60, 'rgba(255,80,190,A)', 0.16 + 0.05 * Math.sin(t * 1.3));
    glow(1 * T - ox, 12 * T - oy, 50, 'rgba(80,210,255,A)', 0.12 + 0.04 * Math.sin(t * 0.9 + 2));
    // headlights sweeping past the alley mouth every so often
    const car = (t % 11) / 11;
    if (car < 0.25) {
      const x = -60 + (car / 0.25) * 440;
      const lg = g.createLinearGradient(x - 70, 0, x + 30, 0);
      lg.addColorStop(0, 'rgba(255,240,200,0)');
      lg.addColorStop(0.8, 'rgba(255,240,200,.16)');
      lg.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = lg;
      g.fillRect(0, 0, 320, 180);
    }
    // a patrol car somewhere close: red, then blue, on the walls
    const cop = (t + 5) % 23;
    if (cop < 2.4) {
      g.fillStyle = Math.floor(cop * 5) % 2 ? 'rgba(255,40,60,.1)' : 'rgba(60,90,255,.12)';
      g.fillRect(0, 0, 320, 180);
    }
    // rain
    g.strokeStyle = 'rgba(190,200,255,.28)';
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = (i * 47 + t * 60) % 340,
        y = (i * 83 + t * 300) % 200;
      g.moveTo(x, y);
      g.lineTo(x - 2, y + 6);
    }
    g.stroke();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
