'use strict';
// ---------- names + character creator ----------
const NM_DEF = { partner: 'Jenn', kid: 'Nathan' };
// ---- who you are and who is at home ----
// S.sex: 'm' or 'f' (you). S.mate: { sex: 'f' wife or 'm' husband, look: which husband design }.
// Story text is written for a man with a wife. Words that depend on either are tagged in the source with an
// invisible character right after the word, and swapped here when the text is shown:
//   \u2063 partner word (she, her = possessive, Mom...)   \u2062 partner "her" as an object (him)
//   \u2061 player word (Dad, husband...)
const MATE_DEF = { f: 'Jenn', m: 'Eddie' };
const HUSBANDS = [
  {
    n: 'Flannel dad',
    skin: '#e0a982',
    hair: '#3a2a22',
    style: 'short',
    beard: 'stubble',
    top: '#4a6a8a',
    ts: 'jacket',
    inner: '#f3ead8',
    pants: '#3d4a6b',
    shoes: '#3a2a22',
  },
  {
    n: 'Clean-cut',
    skin: '#c98a6a',
    hair: '#1a1210',
    style: 'slick',
    beard: null,
    top: '#e8e0d0',
    ts: 'tee',
    pants: '#2a2a3a',
    shoes: '#3a2a22',
  },
  {
    n: 'Big beard',
    skin: '#8a5a3a',
    hair: '#1a1210',
    style: 'buzz',
    beard: 'full',
    top: '#5a7a4a',
    ts: 'tee',
    pants: '#4a3a2a',
    shoes: '#3a2a22',
  },
];
const youF = () => typeof S !== 'undefined' && !!S && S.sex === 'f';
const mateM = () => typeof S !== 'undefined' && !!S && !!S.mate && S.mate.sex === 'm';
// What Nathan calls each of you. Two dads: Dad and Pop. Two moms: Mom and Mama.
const kidCalls = () => {
  const you = youF() ? 'Mom' : 'Dad';
  const mate = mateM() ? (youF() ? 'Dad' : 'Pop') : youF() ? 'Mama' : 'Mom';
  return { you, mate };
};
const GX_P = { she: 'he', her: 'his', hers: 'his', herself: 'himself', wife: 'husband' };
const GX_G = { husband: 'wife', guy: 'woman', man: 'woman', he: 'she', his: 'her', him: 'her' };
const gxCase = (from, to) =>
  from === from.toUpperCase() && from.length > 1
    ? to.toUpperCase()
    : from[0] === from[0].toUpperCase()
      ? to[0].toUpperCase() + to.slice(1)
      : to;
const GX_RX = /([A-Za-z]+)([\u2061-\u2063])/g,
  GX_ANY = /[\u2061-\u2063]/;
// Swap the tagged words for this player's household and drop the tags.
function gx(t) {
  if (typeof t !== 'string' || !GX_ANY.test(t)) return t;
  const pm = mateM(),
    yf = youF(),
    kc = kidCalls();
  return t.replace(GX_RX, (m, w, k) => {
    const lw = w.toLowerCase();
    if (k === '\u2062') return pm ? gxCase(w, 'him') : w;
    if (k === '\u2063') {
      if (lw === 'mom' || lw === 'moms') return gxCase(w, kc.mate + (lw === 'moms' ? 's' : ''));
      return pm && GX_P[lw] ? gxCase(w, GX_P[lw]) : w;
    }
    if (lw === 'dad') return gxCase(w, kc.you);
    if (lw === 'daddy') return gxCase(w, yf ? 'Mommy' : 'Daddy');
    return yf && GX_G[lw] ? gxCase(w, GX_G[lw]) : w;
  });
}
// The partner's sprite: Jenn's look, or the husband design you picked.
const JENN_BASE = {};
function mateSync() {
  if (typeof JENN === 'undefined') return;
  if (!JENN_BASE.id) Object.assign(JENN_BASE, JENN);
  const want = mateM() ? 'mate_h' + (S.mate.look || 0) : 'jenn';
  if (JENN.id === want) return;
  for (const k in JENN) delete JENN[k];
  Object.assign(JENN, mateM() ? HUSBANDS[S.mate.look || 0] || HUSBANDS[0] : JENN_BASE, { id: want });
  delete JENN.n;
}
let nmOn = false,
  nmMap = null;
function nmSync() {
  const n = (typeof S !== 'undefined' && S && S.names) || NM_DEF;
  const p = n.partner || 'Jenn',
    k = n.kid || 'Nathan';
  nmOn = p !== 'Jenn' || k !== 'Nathan' || youF() || mateM();
  nmMap = { Jenn: p, Nathan: k };
  mateSync();
}
const NM_RX = /\b(Jenn|Nathan)\b/g;
function nmFix(t) {
  if (typeof t !== 'string') return t;
  if (GX_ANY.test(t)) t = gx(t);
  if (!nmOn || (t.indexOf('Jenn') < 0 && t.indexOf('Nathan') < 0)) return t;
  return t.replace(NM_RX, (m) => nmMap[m]);
}
{
  const P = CanvasRenderingContext2D.prototype,
    fT = P.fillText,
    sT = P.strokeText;
  P.fillText = function (t, ...a) {
    return fT.call(this, nmOn || GX_ANY.test(t) ? nmFix(String(t)) : t, ...a);
  };
  P.strokeText = function (t, ...a) {
    return sT.call(this, nmOn || GX_ANY.test(t) ? nmFix(String(t)) : t, ...a);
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
  S.names = { partner: nmClean(p, MATE_DEF[mateM() ? 'm' : 'f']), kid: nmClean(k, 'Nathan') };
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
const LOOK_PRESETS_F = [
  { n: 'High Ponytail', skin: '#f0c8a0', style: 'ponytail', color: '#d8b060', beard: null },
  { n: 'Top Bun', skin: '#c98a6a', style: 'bun', color: '#1a1210', beard: null },
  { n: 'Silver Bun', skin: '#e0a982', style: 'bun', color: '#8a8a8a', beard: null },
  { n: 'Red Long', skin: '#f0c8a0', style: 'long', color: '#a83a2a', beard: null },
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
    sex: S.sex === 'f' ? 'f' : 'm',
    ms: S.mate && S.mate.sex === 'm' ? 'm' : 'f',
    ml: (S.mate && S.mate.look) || 0,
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
    const presets = (D.sex === 'f' ? LOOK_PRESETS_F : LOOK_PRESETS)
      .map((pr) => {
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
      })
      .join('');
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
    const sexes = [
      ['m', 'Man'],
      ['f', 'Woman'],
    ]
      .map(([v, l]) =>
        B(l, D.sex === v, () => {
          if (D.sex === v) return;
          D.sex = v;
          if (v === 'f') D.beard = null;
          // flip the partner to the opposite sex by default (a woman gets a husband, a man a wife);
          // "At home" can still be changed afterwards for any combination
          const ms = v === 'f' ? 'm' : 'f';
          if (D.ms !== ms) {
            if (!D.p.trim() || D.p.trim() === MATE_DEF[D.ms]) D.p = MATE_DEF[ms];
            D.ms = ms;
          }
          // a new game starts from the first look for that choice
          if (hairFree) {
            const pr = (v === 'f' ? LOOK_PRESETS_F : LOOK_PRESETS)[0];
            D.skin = pr.skin;
            D.style = pr.style;
            D.color = pr.color;
            D.beard = pr.beard;
          }
        }),
      )
      .join(' ');
    const mates = [
      ['f', 'Wife'],
      ['m', 'Husband'],
    ]
      .map(([v, l]) =>
        B(l, D.ms === v, () => {
          if (D.ms === v) return;
          // keep a name the player typed; swap only the stock one
          if (!D.p.trim() || D.p.trim() === MATE_DEF[D.ms]) D.p = MATE_DEF[v];
          D.ms = v;
        }),
      )
      .join(' ');
    const hubs =
      D.ms === 'm'
        ? HUSBANDS.map((h, i) => {
            acts.push(() => {
              D.ml = i;
              draw();
            });
            return `<button class="cre-pre ${D.ml === i ? 'on' : ''}" data-a="${acts.length - 1}"><img alt="" src="${charSprite({ ...h, id: 'hub' + i }, 'down', 0).toDataURL()}"><span>${h.n}</span></button>`;
          }).join('')
        : '';
    openModal(
      isNew ? 'Who are you?' : 'Mirror',
      `<div class="cre">
      <div class="cre-prev"><img alt="Your character" src="${por}"><img alt="" src="${side}"></div>
      <div class="cre-opts">
        <div class="lbl">You are</div><p>${sexes}</p>
        <div class="lbl">Quick looks</div><div class="cre-pres">${presets}</div>
        <div class="lbl">Skin tone</div><p>${skins}</p>
        <div class="lbl">Hair</div><p>${styles}</p>${cols ? `<p>${cols}</p>` : ''}
        ${D.sex === 'f' ? '' : `<div class="lbl">Facial hair</div><p>${beards}</p>`}
        <div class="lbl">At home</div><p>${mates}</p>${hubs ? `<div class="cre-pres">${hubs}</div>` : ''}
        <div class="lbl">Your family</div>
        <div class="cre-names"><label>${D.ms === 'm' ? 'Husband' : 'Wife'} <input id="nmP" maxlength="14" value="${esc(D.p)}" autocomplete="off"></label><label>Kid <input id="nmK" maxlength="14" value="${esc(D.k)}" autocomplete="off"></label></div>
        ${isNew ? '' : '<p class="k">Changes are free. Your partner and kid keep everything they had, just with the new names.</p>'}
      </div></div>`,
      [
        {
          l: isNew ? 'Start your story' : 'Done',
          f: () => {
            S.skin = D.skin;
            S.sex = D.sex;
            S.mate = { sex: D.ms, look: D.ml };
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
