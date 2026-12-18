'use strict';
// ---------- COMPLETION ----------
function progressParts() {
  const totSteps = STORY.reduce((a, c) => a + c.steps.length, 0);
  let done = 0;
  for (let i = 0; i < Math.min(S.story.ch, STORY.length); i++) done += STORY[i].steps.length;
  if (S.story.ch < STORY.length) done += S.story.st;
  const chT = CHALS.reduce((a, c) => a + c.tiers.length, 0),
    chD = CHALS.reduce((a, c) => a + Math.min(S.chal[c.id] || 0, c.tiers.length), 0);
  const collT = COLL.reduce((a, c) => a + c.ids().length, 0);
  const pk = Object.keys(PROPS),
    gT = GEAR.length + RODS.length - 1,
    gD = GEAR.filter((g) => (S.gear[g.id] || 0) >= g.lv).length + (S.gear.rod || 0);
  const sk = Object.keys(SKILLS);
  return [
    {
      k: 'Story',
      w: 25,
      d: done,
      t: totSteps,
      note: `steps · Chapter ${Math.min(S.story.ch + 1, STORY.length)} of ${STORY.length}`,
    },
    { k: 'Side stories', w: 10, d: sideDone(), t: SKEYS2.length },
    { k: 'Challenges', w: 20, d: chD, t: chT, note: 'tiers' },
    { k: 'Collection', w: 15, d: collCount(), t: collT, note: 'items found' },
    { k: 'Properties', w: 10, d: pk.filter((k) => S.props[k]).length, t: pk.length },
    {
      k: 'Skills',
      w: 10,
      d: sk.reduce((a, k) => a + Math.min(10, lvl(k)), 0),
      t: sk.length * 10,
      note: 'levels',
    },
    { k: 'Gear', w: 5, d: Math.min(gD, gT), t: gT, note: 'upgrades' },
    {
      k: 'Exploration',
      w: 5,
      d: DISTRICTS.filter((d) => S.visited[d.id]).length,
      t: DISTRICTS.length,
      note: 'districts',
    },
  ];
}
function completion() {
  return progressParts().reduce((a, p) => a + p.w * Math.min(1, p.d / p.t), 0);
}
function progTab() {
  const pc = completion();
  setTimeout(() => $('goalPick') && ($('goalPick').onclick = goalMenu), 0);
  return (
    adviceHtml() +
    goalHtml() +
    `<div style="text-align:center;margin:4px 0 14px"><div class="lbl">Overall completion</div><div style="font-size:44px;font-weight:900;color:var(--wood2);line-height:1.1">${pc.toFixed(1)}%</div>
   <div class="bar big">${`<i style="width:${pc}%;background:linear-gradient(90deg,#e8a040,#ff6fd8,#5ac8d8)"></i>`}</div></div>` +
    progressParts()
      .map((p) => {
        const f = Math.min(1, p.d / p.t);
        return `<div class="item" style="display:block"><div style="display:flex;justify-content:space-between;align-items:baseline"><b>${p.k}</b><span><b>${Math.round(f * 100)}%</b> <span class="k">· ${p.d}/${p.t}${p.note ? ' ' + p.note : ''} · worth ${p.w}%</span></span></div>${bar(f * 100, f >= 1 ? 'linear-gradient(#9ae86a,#4fa832)' : 'linear-gradient(#ffd27a,#e0902a)')}</div>`;
      })
      .join('') +
    `<p class="k" style="margin-top:8px">100% means every chapter and side story, every challenge tier, one of everything collected, every property, every skill maxed, all gear and every district.</p>`
  );
}
