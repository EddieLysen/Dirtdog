'use strict';
// ---------- names + character creator ----------
const NM_DEF = { partner: 'Jenn', kid: 'Nathan' };
let nmOn = false,
  nmMap = null;
function nmSync() {
  const n = (typeof S !== 'undefined' && S && S.names) || NM_DEF;
  const p = n.partner || 'Jenn',
    k = n.kid || 'Nathan';
  nmOn = p !== 'Jenn' || k !== 'Nathan';
  nmMap = { Jenn: p, Nathan: k };
}
const NM_RX = /\b(Jenn|Nathan)\b/g;
function nmFix(t) {
  if (!nmOn || typeof t !== 'string' || (t.indexOf('Jenn') < 0 && t.indexOf('Nathan') < 0)) return t;
  return t.replace(NM_RX, (m) => nmMap[m]);
}
{
  const P = CanvasRenderingContext2D.prototype,
    fT = P.fillText,
    sT = P.strokeText;
  P.fillText = function (t, ...a) {
    return fT.call(this, nmOn ? nmFix(String(t)) : t, ...a);
  };
  P.strokeText = function (t, ...a) {
    return sT.call(this, nmOn ? nmFix(String(t)) : t, ...a);
  };
}
function nmWalk(root) {
  if (!nmOn) return;
  const skip = (n) => {
    const p = n.parentNode;
    return !p || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName);
  };
  if (root.nodeType === 3) {
    if (!skip(root)) {
      const v = nmFix(root.nodeValue);
      if (v !== root.nodeValue) root.nodeValue = v;
    }
    return;
  }
  if (root.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(root.nodeName)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (skip(n)) continue;
    const v = nmFix(n.nodeValue);
    if (v !== n.nodeValue) n.nodeValue = v;
  }
}
const nmObs = new MutationObserver((ms) => {
  if (!nmOn) return;
  for (const m of ms) {
    if (m.type === 'characterData') nmWalk(m.target);
    else m.addedNodes.forEach(nmWalk);
  }
  nmObs.takeRecords();
});
nmObs.observe(document.body, { childList: true, subtree: true, characterData: true });
setInterval(nmSync, 500);
function nmClean(v, d) {
  v = String(v || '')
    .replace(/[^A-Za-z\u00C0-\u024F' -]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);
  return v || d;
}
function setNames(p, k) {
  S.names = { partner: nmClean(p, 'Jenn'), kid: nmClean(k, 'Nathan') };
  nmSync();
  nmWalk(document.body);
}
const LOOK_PRESETS = [
  { n: 'The Original', skin: '#e0a982', style: 'short', color: '#3a2a22', beard: null },
  { n: 'Corner Kid', skin: '#8a5a3a', style: 'buzz', color: '#1a1210', beard: 'stubble' },
  { n: 'Locs & Gold', skin: '#5e3a24', style: 'dreads', color: '#1a1210', beard: 'goatee' },
  { n: 'Mountain Man', skin: '#e8b890', style: 'short', color: '#6a3a1a', beard: 'full' },
  { n: 'Old School', skin: '#c98a6a', style: 'slick', color: '#1a1210', beard: 'mustache' },
  { n: 'Fade & Beard', skin: '#8a5a3a', style: 'buzz', color: '#1a1210', beard: 'full' },
  { n: 'Silver Fox', skin: '#e0a982', style: 'slick', color: '#8a8a8a', beard: 'full' },
  { n: 'Afro', skin: '#5e3a24', style: 'afro', color: '#1a1210', beard: 'mustache' },
  { n: 'Punk', skin: '#f0c8a0', style: 'mohawk', color: '#e86aa8', beard: null },
  { n: 'Beach Bum', skin: '#f0c8a0', style: 'long', color: '#d8b060', beard: 'stubble' },
];
const BEARDS = [
  [null, 'Clean'],
  ['stubble', 'Stubble'],
  ['mustache', 'Mustache'],
  ['goatee', 'Goatee'],
  ['full', 'Full beard'],
];
function creator(isNew, back) {
  const D = {
    skin: S.skin || '#e0a982',
    style: S.hair.style,
    color: S.hair.color,
    beard: S.beard || null,
    p: (S.names || NM_DEF).partner,
    k: (S.names || NM_DEF).kid,
  };
  const draw = () => {
    const L = {
      ...playerLook(),
      id: 'cre' + JSON.stringify(D),
      skin: D.skin,
      hair: D.color,
      style: D.style,
      beard: D.beard,
      hat: null,
    };
    const por = charSprite(L, 'down', 0).toDataURL(),
      side = charSprite(L, 'side', 0).toDataURL();
    const acts = [];
    const B = (lbl, on, f, st = '') => {
      acts.push(() => {
        f();
        draw();
      });
      return `<button class="mini ${on ? 'on' : ''}" data-a="${acts.length - 1}" style="${st}">${lbl}</button>`;
    };
    const hairFree = isNew;
    const presets = LOOK_PRESETS.map((pr) => {
      const PL = { ...L, id: 'pr' + pr.n, skin: pr.skin, hair: pr.color, style: pr.style, beard: pr.beard };
      acts.push(() => {
        D.skin = pr.skin;
        D.beard = pr.beard;
        if (hairFree) {
          D.style = pr.style;
          D.color = pr.color;
        }
        draw();
      });
      return `<button class="cre-pre" data-a="${acts.length - 1}" title="${pr.n}"><img alt="" src="${charSprite(PL, 'down', 0).toDataURL()}"><span>${pr.n}</span></button>`;
    }).join('');
    const skins = SKINS.map((c) =>
      B(
        '',
        D.skin === c,
        () => {
          D.skin = c;
        },
        `background:${c};width:34px;height:28px`,
      ),
    ).join(' ');
    const styles = hairFree
      ? HAIR_STYLES.map((h) =>
          B(h, D.style === h, () => {
            D.style = h;
          }),
        ).join(' ')
      : `<span class="k">Haircuts and color are at the barber chair in Megan's.</span>`;
    const cols = hairFree
      ? HAIR_COLORS.map((c) =>
          B(
            '',
            D.color === c,
            () => {
              D.color = c;
            },
            `background:${c};width:34px;height:28px`,
          ),
        ).join(' ')
      : '';
    const beards = BEARDS.map(([v, l]) =>
      B(l, D.beard === v, () => {
        D.beard = v;
      }),
    ).join(' ');
    openModal(
      isNew ? 'Who are you?' : 'Mirror',
      `<div class="cre">
      <div class="cre-prev"><img alt="Your character" src="${por}"><img alt="" src="${side}"></div>
      <div class="cre-opts">
        <div class="lbl">Quick looks</div><div class="cre-pres">${presets}</div>
        <div class="lbl">Skin tone</div><p>${skins}</p>
        <div class="lbl">Hair</div><p>${styles}</p>${cols ? `<p>${cols}</p>` : ''}
        <div class="lbl">Facial hair</div><p>${beards}</p>
        <div class="lbl">Your family</div>
        <div class="cre-names"><label>Partner <input id="nmP" maxlength="14" value="${esc(D.p)}" autocomplete="off"></label><label>Kid <input id="nmK" maxlength="14" value="${esc(D.k)}" autocomplete="off"></label></div>
        ${isNew ? '' : '<p class="k">Changes are free. Your partner and kid keep everything they had, just with the new names.</p>'}
      </div></div>`,
      [
        {
          l: isNew ? 'Start your story' : 'Done',
          f: () => {
            S.skin = D.skin;
            S.beard = D.beard;
            S.hair.style = D.style;
            S.hair.color = D.color;
            setNames(D.p, D.k);
            plCache.sig = '';
            sprCache.clear();
            if (back) back();
            else closeModal();
          },
        },
        ...(isNew ? [] : [{ l: 'Cancel', f: () => (back ? back() : closeModal()) }]),
      ],
      acts,
    );
    const ip = $('nmP'),
      ik = $('nmK');
    for (const el of [ip, ik]) {
      el.addEventListener('keydown', (e) => e.stopPropagation());
      el.addEventListener('keyup', (e) => e.stopPropagation());
    }
    ip.oninput = () => {
      D.p = ip.value;
    };
    ik.oninput = () => {
      D.k = ik.value;
    };
    panelOpen = !isNew;
  };
  draw();
}
const esc = (t) =>
  String(t).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
