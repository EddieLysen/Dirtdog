'use strict';
// ---------- CONVERSATION SCENES ----------
// talk() shows a conversation, reusing the modal's #mt / #body / #foot so the keyboard,
// touch and tests work the same as any menu. Two looks:
//   subtitle bars ('scene' and 'bubble'): black bars top and bottom, the speaker's face at the left of the
//     bottom bar (mouth moves while the line types, eyes blink), name, typed text; choices in a centered row above the bar
//   'chat'   anything that starts as a text: a phone chat with reply bubbles
// A line can set the face with o.mood or a tag at the start of its text, e.g. "[angry] You're late."
// Moods: angry, sad, happy, surprised. No tag means a plain face.
// o = { style, look, name, tag, title, text, msgs, meter: {label, v}, at: {x, y} (world px), choices: [{l, fx, f, dis}] }
// fx is a list of [text, 'up'|'dn'|'wa'] chips shown under a choice.
let SCN = null;
const TYPE_ON = typeof navigator === 'undefined' || !navigator.webdriver;
function talk(o) {
  // swap he/she, Dad/Mom and the like before anything is typed out
  for (const k of ['text', 'title', 'name']) if (typeof o[k] === 'string') o[k] = gx(o[k]);
  for (const c of o.choices || []) if (typeof c.l === 'string') c.l = gx(c.l);
  for (const m of o.msgs || []) if (typeof m.t === 'string') m.t = gx(m.t);
  if (typeof o.text === 'string')
    o.text = o.text.replace(MOOD_TAG, (m, k) => {
      o.mood = k.toLowerCase();
      return '';
    });
  const style = o.style === 'chat' ? 'chat' : 'subs';
  const btns = (o.choices || []).map((c) => ({ l: c.l, f: c.f, dis: c.dis, fx: c.fx }));
  const body =
    style === 'chat'
      ? (o.msgs || [])
          .map((m) =>
            m.time
              ? `<div class="scn-tm">${m.time}</div>`
              : `<div class="scn-m ${m.me ? 'me' : m.alt ? 'alt' : ''}">${m.t}</div>`,
          )
          .join('') + (o.text ? `<div class="scn-m sys">${o.text}</div>` : '')
      : o.text;
  openModal(o.title || o.name || '', body, btns, o.acts || [], { style, o });
}
function sceneDecorate(style, o) {
  const M = $('modal'),
    box = $('box');
  M.className = 'scn scn-' + style;
  // conversations hide the HUD so the bars and the scene have the screen
  document.body.classList.add('scn-on');
  if (SCN && SCN.face) clearInterval(SCN.face.tick);
  SCN = { style, o };
  for (const el of M.querySelectorAll('.scn-x')) el.remove();
  const add = (cls, html, where) => {
    const d = document.createElement('div');
    d.className = 'scn-x ' + cls;
    d.innerHTML = html;
    (where || M).appendChild(d);
    return d;
  };
  if (o.meter)
    add(
      'scn-meter',
      `<small>${o.meter.label}</small><div class="scn-bar"><i style="width:${clamp(o.meter.v, 0, 100)}%"></i></div>`,
    );
  if (style === 'subs') {
    add('scn-bar-t', '');
    add('scn-bar-b', '');
    if (o.tag) box.insertBefore(add('scn-tag', o.tag, box), $('mt'));
    if (o.look) {
      const p = add('scn-por', '');
      SCN.face = { cv: sceneFaceCanvas(), look: o.look, mood: o.mood || 'neutral', blink: 0, n: 0 };
      p.appendChild(SCN.face.cv);
      sceneFaceDraw();
      SCN.face.tick = setInterval(sceneFaceTick, 110);
    }
    if (o.name) $('body').insertAdjacentHTML('afterbegin', `<span class="scn-x scn-nm">${o.name}</span>`);
    M.classList.toggle('scn-noface', !o.look);
  }
  if (style === 'chat') {
    const h = add('scn-ch', '', box);
    box.insertBefore(h, box.firstChild);
    if (o.look) {
      const a = document.createElement('div');
      a.className = 'scn-av';
      a.appendChild(portraitCanvas(o.look));
      h.appendChild(a);
    }
    h.insertAdjacentHTML('beforeend', `<b>${o.name || ''}</b><small>${o.sub || ''}</small>`);
    const ms = $('body').querySelectorAll('.scn-m,.scn-tm');
    if (TYPE_ON) ms.forEach((m, i) => (m.style.animationDelay = i * 0.28 + 's'));
  }
  // A line with one way forward (Next, Got it, Leave) is a continue prompt: Space, Enter, E or a click
  // on the text moves on, like any story game. Real choices keep their number keys and cards.
  const bs = [...$('foot').querySelectorAll('button')];
  const c0 = (o.choices || [])[0] || {};
  const cont = bs.length === 1 && !bs[0].disabled && !(c0.fx && c0.fx.length);
  SCN.cont = cont;
  SCN.t0 = performance.now();
  if (cont) M.dataset.cont = '1';
  else delete M.dataset.cont;
  bs.forEach((b, i) => {
    const c = (o.choices || [])[i];
    const lab = b.textContent.replace(/^\d\. /, '');
    if (cont) {
      b.innerHTML = `<span class="scn-l">${lab}</span><span class="scn-k">${TOUCH ? 'Tap' : 'Space'}</span>`;
      return;
    }
    b.innerHTML = `<span class="scn-k">${i + 1}</span><span class="scn-l">${lab}</span>${c && c.fx && c.fx.length ? `<span class="scn-fx">${c.fx.map(([t, k]) => `<i class="${k || ''}">${t}</i>`).join('')}</span>` : ''}`;
  });
  // with a continue prompt, clicking or tapping the words moves on too (unless the text has its own buttons)
  const body = $('body');
  SCN.contClick =
    cont && !body.querySelector('button, [data-a], a, input')
      ? () => {
          if (SCN && !SCN.typing && performance.now() - SCN.t0 > 150) bs[0].click();
        }
      : null;
  body.onclick = SCN.contClick;
  if (TYPE_ON && style !== 'chat') sceneType();
  else if (SCN.face) sceneFaceDraw();
}
// Keys in a conversation, called from the keyboard handler while a scene is open. Returns true when used.
//   Space / Enter / E: finish the line or pick the one way forward, or press the choice you've moved to
//   arrows or W/S: move between choices (number keys still pick straight away)
function sceneKey(e, k) {
  if (!SCN || SCN.typing) return false;
  const bs = [...$('foot').querySelectorAll('button')].filter((b) => !b.disabled);
  if (!bs.length) return false;
  if (k === ' ' || k === 'enter' || k === 'e') {
    // holding the key down must not race through a whole conversation
    if (e.repeat || performance.now() - SCN.t0 < 150) return true;
    const f = bs.indexOf(document.activeElement);
    if (f >= 0) bs[f].click();
    else if (bs.length === 1) bs[0].click();
    return true;
  }
  const d = { arrowdown: 1, arrowright: 1, s: 1, d: 1, arrowup: -1, arrowleft: -1, w: -1, a: -1 }[k];
  if (!d || bs.length < 2) return false;
  const f = bs.indexOf(document.activeElement);
  const n = f < 0 ? (d > 0 ? 0 : bs.length - 1) : (f + d + bs.length) % bs.length;
  bs[n].focus();
  return true;
}
function portraitCanvas(look) {
  const c = charSprite(look, 'down', 0),
    o = document.createElement('canvas');
  o.width = c.width;
  o.height = c.height;
  o.getContext('2d').drawImage(c, 0, 0);
  return o;
}
// Type the body text out; any key or click finishes it. Choices fade in when it's done.
function sceneType() {
  const body = $('body'),
    foot = $('foot');
  const nodes = [];
  const walk = (n) => {
    for (const ch of n.childNodes) {
      if (ch.nodeType === 3) nodes.push([ch, ch.nodeValue]);
      else if (!(ch.classList && ch.classList.contains('scn-x'))) walk(ch);
    }
  };
  walk(body);
  const total = nodes.reduce((a, n) => a + n[1].length, 0);
  if (total < 4) return;
  for (const n of nodes) n[0].nodeValue = '';
  foot.classList.add('scn-wait');
  $('modal').dataset.typing = '1';
  let shown = 0;
  const finish = () => {
    for (const n of nodes) n[0].nodeValue = n[1];
    foot.classList.remove('scn-wait');
    SCN && (SCN.typing = null);
    delete $('modal').dataset.typing;
    removeEventListener('keydown', skip, true);
    // the next click moves on (continue prompt) instead of finishing the line again
    body.onclick = SCN ? SCN.contClick : null;
    if (SCN) SCN.t0 = performance.now();
  };
  const skip = (e) => {
    if (!SCN || !SCN.typing) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e') {
      e.preventDefault();
      e.stopPropagation();
      finish();
    }
  };
  addEventListener('keydown', skip, true);
  body.onclick = finish;
  const step = () => {
    if (!SCN || SCN.typing !== step) return;
    shown += 2;
    let left = shown;
    for (const n of nodes) {
      const k = Math.min(n[1].length, Math.max(0, left));
      n[0].nodeValue = n[1].slice(0, k);
      left -= n[1].length;
    }
    if (shown >= total) return finish();
    setTimeout(step, 22);
  };
  SCN.typing = step;
  setTimeout(step, 120);
}
// Where something in the world is on screen, in CSS pixels.
function worldToScreen(x, y) {
  const cam = camView(),
    r = $('c').getBoundingClientRect(),
    k = r.width / cv.width;
  return [r.left + (x - cam.x) * SCALE * k, r.top + (y - cam.y) * SCALE * k];
}
const MOOD_TAG = /\[(neutral|angry|sad|happy|surprised)\]\s*/i;
// The face is the character's own sprite cropped to head and shoulders, with the brows and mouth redrawn
// for the mood. The mouth moves while the line types out, and the eyes blink now and then.
const FACE_W = 20,
  FACE_H = 19;
function sceneFaceCanvas() {
  const c = document.createElement('canvas');
  c.width = FACE_W;
  c.height = FACE_H;
  return c;
}
function sceneFaceTick() {
  const f = SCN && SCN.face;
  if (!f) return;
  f.n++;
  if (f.blink > 0) f.blink--;
  else if (rnd() < 0.04) f.blink = 2;
  sceneFaceDraw();
}
function sceneFaceDraw() {
  const f = SCN && SCN.face;
  if (!f) return;
  const g = f.cv.getContext('2d');
  g.clearRect(0, 0, FACE_W, FACE_H);
  g.drawImage(charSprite(f.look, 'down', 0), 0, 0);
  if (f.look.acc === 'shades') return;
  const K = charCols(f.look);
  const P = (x, y, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  };
  // wipe the drawn eyes, brows and mouth back to skin (sprite pixels sit 2 right, 3 down of drawChar's grid)
  for (const [x, y] of [
    [7, 8],
    [8, 8],
    [11, 8],
    [12, 8],
    [7, 9],
    [7, 10],
    [12, 9],
    [12, 10],
    [9, 12],
    [10, 12],
  ])
    P(x, y, K.sk);
  const m = f.mood;
  const talking = SCN.typing && f.n % 2;
  // brows
  const brow = {
    angry: [
      [7, 7],
      [8, 8],
      [12, 7],
      [11, 8],
    ],
    sad: [
      [7, 8],
      [8, 7],
      [12, 8],
      [11, 7],
    ],
    surprised: [
      [7, 7],
      [8, 7],
      [11, 7],
      [12, 7],
    ],
  }[m] || [
    [7, 8],
    [8, 8],
    [11, 8],
    [12, 8],
  ];
  for (const [x, y] of brow) P(x, y, K.brow);
  // eyes
  if (f.blink > 0) {
    P(7, 10, K.skd);
    P(12, 10, K.skd);
  } else {
    for (const x of [7, 12]) {
      P(x, 9, DARK);
      P(x, 10, DARK);
    }
    P(7, 9, CH_SHINE);
    P(12, 9, CH_SHINE);
  }
  // mouth
  if (talking || m === 'surprised') {
    g.fillStyle = '#3a1418';
    g.fillRect(9, 12, 2, talking && m !== 'surprised' ? 1 : 2);
    if (!talking || m === 'surprised') (P(9, 13, '#3a1418'), P(10, 13, '#3a1418'));
    return;
  }
  const mouth = {
    happy: [
      [8, 11, K.skd],
      [9, 12, K.skd],
      [10, 12, K.skd],
      [11, 11, K.skd],
    ],
    sad: [
      [8, 13, K.skd],
      [9, 12, K.skd],
      [10, 12, K.skd],
      [11, 13, K.skd],
    ],
    angry: [
      [8, 12, '#3a1418'],
      [9, 12, '#3a1418'],
      [10, 12, '#3a1418'],
      [11, 12, '#3a1418'],
    ],
  }[m] || [
    [9, 12, K.skd],
    [10, 12, K.skd],
  ];
  for (const [x, y, c] of mouth) P(x, y, c);
}
// openModal and closeModal call this to clear scene styling.
function sceneReset() {
  const M = $('modal');
  // always give the HUD back, even when the menu's own class was already cleared (the pause menu)
  document.body.classList.remove('scn-on');
  delete M.dataset.cont;
  if (!M.className) return;
  M.className = '';
  for (const el of M.querySelectorAll('.scn-x')) el.remove();
  const box = $('box');
  box.style.left = box.style.top = box.style.width = '';
  const cv = $('c');
  cv.style.transform = '';
  cv.classList.remove('scn-zoom');
  $('foot').classList.remove('scn-wait');
  delete M.dataset.typing;
  if (SCN && SCN.face) clearInterval(SCN.face.tick);
  SCN = null;
}
