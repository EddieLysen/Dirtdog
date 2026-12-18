"""Every main story, side story and contact story step declares a `need` for the playtest bot, using the shared vocabulary, with real item, crop, product, property and skill ids."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
CHECK = r"""(() => {
  const bad = [];
  const num = (v) => typeof v === 'number' && v > 0;
  const str = (v) => typeof v === 'string' && v.length > 0;
  const pair = (v, ok) => Array.isArray(v) && v.length === 2 && ok(v[0]) && num(v[1]);
  const pairs = (v, ok) => pair(v, ok) || (Array.isArray(v) && v.length > 0 && v.every((p) => pair(p, ok)));
  const crop = (k) => k === 'any' || k === 'fish' || k in STRAINS;
  const item = (k) => k in ITEMS;
  const sellable = (k) => k === 'any' || k in STRAINS || k in ITEMS;
  const V = {
    talk: str, choose: str, visit: str, in: str,
    harvest: (v) => pair(v, crop),
    make: (v) => pair(v, (k) => k in HARD),
    carry: (v) => pairs(v, item),
    sell: (v) => pairs(v, sellable),
    cash: num, clean: num, drip: num,
    own: (v) => v === 'gear' || v === 'room' || v in PROPS,
    win: (v) => pair(v, (k) => ['pit', 'fight', 'vipers', 'darts', 'trim'].includes(k)),
    level: (v) => pair(v, (k) => k === 'any' || k in SKILLS),
  };
  let n = 0;
  const check = (where, s) => {
    n++;
    const need = s.need;
    if (need === 'manual') return;
    if (!need || typeof need !== 'object' || Array.isArray(need)) return bad.push(`${where} "${s.t}": no need`);
    const keys = Object.keys(need);
    if (!keys.length || (keys.length === 1 && keys[0] === 'in')) bad.push(`${where} "${s.t}": empty need`);
    for (const k of keys) {
      if (!V[k]) bad.push(`${where} "${s.t}": unknown need "${k}"`);
      else if (!V[k](need[k])) bad.push(`${where} "${s.t}": bad ${k} ${JSON.stringify(need[k])}`);
    }
  };
  STORY.forEach((c, i) => c.steps.forEach((s) => check(`Chapter ${i + 1}`, s)));
  for (const k in SIDE) SIDE[k].steps.forEach((s) => check(`side story ${k}`, s));
  for (const k in CST) CST[k].steps.forEach((s) => check(`contact story ${k}`, s));
  return { n, bad };
})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        r=await pg.evaluate(CHECK)
        assert r['n']>=100, r['n']
        assert not r['bad'], '\n'.join(r['bad'])
        # the vocabulary check itself catches a missing or misspelled need
        await pg.evaluate("STORY[0].steps[0].need={harvest:['kush_typo',1]};SIDE.pete.steps[0].need=undefined")
        r=await pg.evaluate(CHECK)
        assert len(r['bad'])==2, r['bad']
        assert not errs, errs
        await b.close()
    print('PASS step needs:', r['n'], 'steps')
asyncio.run(main())
