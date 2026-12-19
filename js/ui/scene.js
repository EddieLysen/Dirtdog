'use strict';
// ---------- CONVERSATION SCENES ----------
// talk() shows a conversation in one of three styles, reusing the modal's #mt / #body / #foot so the keyboard,
// touch and tests work the same as any menu:
//   'scene'  big moments: portrait, name plate, typed text, choice cards with what each one costs
//   'bubble' quick talks in the world: camera leans in, speech bubble over the speaker, choices around you
//   'chat'   anything that starts as a text: a phone chat with reply bubbles
// o = { style, look, name, tag, title, text, msgs, meter: {label, v}, at: {x, y} (world px), choices: [{l, fx, f, dis}] }
// fx is a list of [text, 'up'|'dn'|'wa'] chips shown under a choice.
let SCN = null;
const TYPE_ON = typeof navigator === 'undefined' || !navigator.webdriver;
function talk(o) {
  // swap he/she, Dad/Mom and the like before anything is typed out
  for (const k of ['text', 'title', 'name']) if (typeof o[k] === 'string') o[k] = gx(o[k]);
  for (const c of o.choices || []) if (typeof c.l === 'string') c.l = gx(c.l);
  for (const m of o.msgs || []) if (typeof m.t === 'string') m.t = gx(m.t);
  const style = o.style === 'bubble' && (innerWidth < 760 || TOUCH) ? 'scene' : o.style || 'scene';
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
  // a speech bubble over the street leaves the HUD alone; full scenes and chats hide it
  document.body.classList.toggle('scn-on', style !== 'bubble');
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
  if (style === 'scene') {
    if (o.tag) box.insertBefore(add('scn-tag', o.tag, box), $('mt'));
    if (o.look) {
      const p = add('scn-por', '');
      p.appendChild(portraitCanvas(o.look));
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
  if (style === 'bubble') {
    if (o.name) $('body').insertAdjacentHTML('afterbegin', `<span class="scn-x scn-who">${o.name}</span>`);
    sceneBubble(o);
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
  if (cont && style === 'bubble') sceneContBubble(bs[0]);
  if (TYPE_ON && style !== 'chat') sceneType();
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
// In a speech bubble the continue prompt sits on the bubble's corner instead of beside you.
function sceneContBubble(b) {
  requestAnimationFrame(() => {
    const r = $('box').getBoundingClientRect();
    b.style.transform = 'translate(-100%, -50%)';
    b.style.left = clamp(r.right - 6, 120, innerWidth - 12) + 'px';
    b.style.top = clamp(r.bottom + 2, 30, innerHeight - 30) + 'px';
  });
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
function sceneBubble(o) {
  const at = o.at || { x: S.px, y: S.py - 20 };
  let [sx, sy] = worldToScreen(at.x, at.y - 36);
  let [px, py] = worldToScreen(S.px, S.py);
  const z = 1.35,
    cx = (sx + px) / 2,
    cy = (sy + py) / 2;
  const cv = $('c');
  cv.style.transformOrigin = `${cx}px ${cy}px`;
  cv.style.transform = `scale(${z})`;
  cv.classList.add('scn-zoom');
  const t = (x, y) => [cx + (x - cx) * z, cy + (y - cy) * z];
  [sx, sy] = t(sx, sy);
  [px, py] = t(px, py);
  const M = $('modal');
  M.style.setProperty('--fx', cx + 'px');
  M.style.setProperty('--fy', cy + 'px');
  const box = $('box');
  const bw = Math.min(380, innerWidth - 40);
  box.style.left = clamp(sx - 60, 20, innerWidth - bw - 20) + 'px';
  box.style.top = '';
  box.style.width = bw + 'px';
  requestAnimationFrame(() => {
    const h = box.getBoundingClientRect().height;
    box.style.top = clamp(sy - h - 26, 16, innerHeight - h - 16) + 'px';
    box.style.setProperty('--tail', clamp(sx - box.getBoundingClientRect().left, 24, bw - 24) + 'px');
  });
  // choices fan out around the player: left, below, right, then above-left / above-right
  const spots = [
    [-210, 6],
    [0, 110],
    [210, 6],
    [-170, -90],
    [170, -90],
    [0, 190],
  ];
  const bs = $('foot').querySelectorAll('button');
  const n = bs.length;
  // up to four fan out around you; more stack in a column beside you, on the side away from the speaker
  const side = sx > px ? -1 : 1;
  bs.forEach((b, i) => {
    let s;
    if (n <= 4) s = n === 1 ? [0, 110] : n === 2 ? [i ? 170 : -170, 40] : spots[i];
    else {
      s = [side * 90, (i - (n - 1) / 2) * 52];
      b.style.transform = side > 0 ? 'translate(0,-50%)' : 'translate(-100%,-50%)';
    }
    b.style.left = clamp(px + s[0], 120, innerWidth - 120) + 'px';
    b.style.top = clamp(py + s[1], 40, innerHeight - 40) + 'px';
  });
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
  SCN = null;
}
