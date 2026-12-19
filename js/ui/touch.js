'use strict';
// ---------- TOUCH CONTROLS ----------
// Phones and tablets get on-screen controls that call the same actions as the
// keyboard (actions.js). Add ?touch=1 to the address to try them on a desktop.
//   left: joystick (push further to walk faster; drag past the ring to run)
//   right: Use (tap to interact, hold to reel), Menu, Phone, Bag, Car
//   top: a thin status strip; tap it to open the full HUD (the game pauses)
// Phones play in landscape only. In portrait a card asks to turn the phone, and
// the game pauses behind it.
let hudOpen = false;
const touchBlocked = () => hudOpen || (PHONE && innerHeight > innerWidth);

function touchInit() {
  const B = document.body;
  B.classList.add('touch');
  if (PHONE) B.classList.add('phone');
  const add = (html) => {
    const d = document.createElement('div');
    d.innerHTML = html;
    while (d.firstChild) B.appendChild(d.firstChild);
  };
  add(`<div id="tc">
  <div id="tStick"><i></i></div>
  <div id="tBtns"><button id="tUse" class="tkey big">Use</button><button id="tMenu" class="tkey">Menu</button><button id="tPhone" class="tkey">Phone</button><button id="tBag" class="tkey">Bag</button><button id="tCar" class="tkey">Car</button></div>
</div>
<button id="tStrip" class="pnl"></button>
<div id="tSheet"><button id="tSheetX" class="tkey">Close</button></div>
<button id="tClose" title="Close">×</button>
<div id="tRotate"><div class="pnl"><b>Turn your phone sideways</b><span>Dirtdogs plays in landscape.</span></div></div>`);

  $('csHint').textContent = 'Tap to continue · × to skip';

  // No zooming. iOS Safari ignores user-scalable=no, so stop its pinch
  // gesture and any two-finger move here (pointer events still fire, so the
  // stick and Use keep working). Double-tap zoom is off via touch-action in
  // css/touch.css, which leaves fast repeated taps alone.
  const noZoom = (e) => e.preventDefault();
  for (const t of ['gesturestart', 'gesturechange', 'gestureend'])
    document.addEventListener(t, noZoom, { passive: false });
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1 || (e.scale !== undefined && e.scale !== 1)) e.preventDefault();
    },
    { passive: false },
  );

  // joystick
  const st = $('tStick'),
    knob = st.firstElementChild;
  let sid = null;
  // How far the thumb is from the centre (1 = the ring's edge) sets the pace:
  // a small push walks slowly, most of the way walks at full speed, and
  // dragging past the ring runs (like holding Shift). Running then holds until
  // the thumb comes back inside the ring, so a thumb resting near the edge
  // doesn't flicker between walking and running.
  const STICK = { dead: 0.18, full: 0.65, slow: 0.4, runOn: 1.2, runOff: 0.95 };
  let ring = null; // the ring's centre and radius, measured once per touch
  const stickMove = (e) => {
    const { cx, cy, R } = ring;
    let x = (e.clientX - cx) / R,
      y = (e.clientY - cy) / R;
    const m = Math.hypot(x, y);
    if (m > 1) ((x /= m), (y /= m));
    const k = Math.min(1, m);
    const pace =
      m < STICK.dead
        ? 0
        : STICK.slow + (1 - STICK.slow) * Math.min(1, (m - STICK.dead) / (STICK.full - STICK.dead));
    PAD.x = pace ? (x / k) * pace : 0;
    PAD.y = pace ? (y / k) * pace : 0;
    const run = PAD.run ? m > STICK.runOff : m > STICK.runOn;
    if (run !== PAD.run) {
      PAD.run = run;
      st.classList.toggle('run', run);
    }
    knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`;
  };
  const stickEnd = (e) => {
    if (e.pointerId !== sid) return;
    sid = null;
    PAD.x = PAD.y = 0;
    PAD.run = false;
    st.classList.remove('run');
    knob.style.transform = '';
  };
  st.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sid = e.pointerId;
    const r = st.getBoundingClientRect();
    ring = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, R: r.width / 2 };
    try {
      st.setPointerCapture(sid);
    } catch (er) {}
    stickMove(e);
  });
  st.addEventListener('pointermove', (e) => {
    if (e.pointerId === sid) stickMove(e);
  });
  st.addEventListener('pointerup', stickEnd);
  st.addEventListener('pointercancel', stickEnd);

  // Use: tap to interact, hold to reel a fish in
  const use = $('tUse');
  use.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    PAD.hold = true;
    act('use');
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave'])
    use.addEventListener(ev, () => (PAD.hold = false));
  // These act on finger-down. Cancelling touchend stops the browser's follow-up click, which
  // would otherwise land on whatever just opened under the finger (a pause menu button, say).
  const noClick = (el) => el.addEventListener('touchend', (e) => e.cancelable && e.preventDefault());
  noClick(use);
  const tap = (id, f) => {
    $(id).addEventListener('pointerdown', (e) => {
      e.preventDefault();
      f();
    });
    noClick($(id));
  };
  tap('tMenu', () => act('back'));
  tap('tPhone', () => act('phone'));
  tap('tBag', () => act('backpack'));
  tap('tCar', () => act('drive'));
  tap('tStrip', () => {
    hudOpen = true;
    padClear();
  });
  tap('tSheetX', () => (hudOpen = false));
  $('tSheet').addEventListener('pointerdown', (e) => {
    if (e.target.id === 'tSheet') hudOpen = false;
  });
  tap('tClose', () => act('back'));

  // Casino tables: press and hold a bet to take a chip back (right-click on desktop).
  // The browser's own long-press menu is blocked so a hold counts once.
  const tc = $('tblc');
  let lpT = null,
    lpFired = false;
  tc.addEventListener(
    'contextmenu',
    (e) => {
      if (e.isTrusted) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  // Roulette and craps: a finger hides the spot it's on, so while it's down the bet under
  // it is named in big letters. Slide to change it; lifting after a slide places the bet there.
  const tPos = (t) => {
    const r = tc.getBoundingClientRect();
    return [((t.clientX - r.left) * TW) / r.width, ((t.clientY - r.top) * TH) / r.height];
  };
  const aims = () => TB && (TB.kind === 'rl' || TB.kind === 'cr');
  let t0 = null,
    slid = false;
  tc.addEventListener(
    'touchstart',
    (e) => {
      clearTimeout(lpT);
      lpFired = false;
      slid = false;
      if (e.touches.length > 1) return;
      const t = e.touches[0],
        x = t.clientX,
        y = t.clientY;
      t0 = [x, y];
      if (aims()) {
        TB.mouse = tPos(t);
        TB.aim = true;
      }
      lpT = setTimeout(() => {
        lpFired = true;
        tc.dispatchEvent(
          new MouseEvent('contextmenu', { clientX: x, clientY: y, bubbles: true, cancelable: true }),
        );
      }, 450);
    },
    { passive: true },
  );
  tc.addEventListener(
    'touchmove',
    (e) => {
      const t = e.touches[0];
      if (!t || !t0) return;
      if (Math.hypot(t.clientX - t0[0], t.clientY - t0[1]) > 10) {
        slid = true;
        clearTimeout(lpT);
      }
      if (aims() && TB.aim) TB.mouse = tPos(t);
    },
    { passive: true },
  );
  tc.addEventListener('touchend', (e) => {
    clearTimeout(lpT);
    const aimed = aims() && TB.aim;
    if (aimed && slid && !lpFired && TB.mouse) {
      const [X, Y] = TB.mouse;
      if (TB.kind === 'rl') rlPlace(X, Y, false);
      else crBet(X, Y, false);
      if (e.cancelable) e.preventDefault(); // placed here, so no click as well
    }
    if (lpFired && e.cancelable) e.preventDefault(); // no click after a hold
    if (TB) {
      TB.aim = false;
      TB.mouse = null;
      TB.touchT = performance.now();
    }
    t0 = null;
  });
  tc.addEventListener('touchcancel', () => {
    clearTimeout(lpT);
    if (TB) {
      TB.aim = false;
      TB.mouse = null;
    }
    t0 = null;
  });

  // Android: go full screen and lock landscape on the first tap. iPhone ignores both.
  if (PHONE)
    addEventListener(
      'pointerup',
      () => {
        const d = document.documentElement;
        if (d.requestFullscreen && !document.fullscreenElement)
          d.requestFullscreen({ navigationUI: 'hide' })
            .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
            .catch(() => {});
      },
      { once: true },
    );
}

// Runs every frame from main.js: shows the controls that fit the moment.
function touchTick() {
  if (!TOUCH) return;
  const B = document.body.classList;
  B.toggle('t-play', running && !modalOpen && !CS && !hudOpen);
  B.toggle('t-modal', running && ((modalOpen && !lockModal) || !!CS));
  B.toggle('t-hud', running && hudOpen);
  B.toggle('t-table', !!TB);
  B.toggle('t-fish', running && !!fishing && fishing.phase === 'game');
  if (!running) return;
  const s = `<b style="color:var(--dirty)">${fmt(S.dirty)}</b><b style="color:var(--green)">${fmt(S.clean)}</b><span>${clockStr()}</span><span>Energy ${Math.round(S.energy)}</span><span>Heat ${Math.round(S.heat)}</span><span class="more">▾</span>`;
  const strip = $('tStrip');
  if (strip.dataset.t !== s) {
    strip.dataset.t = s;
    strip.innerHTML = s;
  }
  const u = fishing ? 'Reel' : 'Use',
    use = $('tUse');
  if (use.textContent !== u) use.textContent = u;
  const car = $('tCar'),
    cd = S.car || S.driving ? '' : 'none';
  if (car.style.display !== cd) car.style.display = cd;
}

if (TOUCH) touchInit();
