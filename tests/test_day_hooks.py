"""Day hooks (onNight / onMorning / onHour / onTick in js/core/helpers.js): every system's night, morning,
hourly and twice-a-second call is registered, and they run in one fixed order. The order is part of the
game: hooks share the seeded random streams, so a change here changes every seeded run. If you add a hook,
add it to the list below."""
import asyncio,sys,os,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
ORDER={
 'night':['flNight','petNight','tavNight','paydayQueue','dayLogStart'],
 'morning':['overnightStocks','genBoard','bulkDay','openingDay','promDay','restNight','slowDayNote','festNight','bizDay','offNight',
            'homeDay','pestNight','demandDay','potsOvernight','bankDay','debtDay','deliveryDay','crewDay','dukeNight','courtDay',
            'flMorning','dropsMorning','seasonMorning','crateCheck'],
 'hour':['maybeMugger','bedtimeWarn'],
 'tick':['checkQuests','storyCheck','sideCheck','syncSide','expSync','heatWatch','drawingGive','courtTick','serviceTick','flTick',
         'beatTick','openingTick','lessonTick','promTick','festTick','hookTick'],
}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        ev=pg.evaluate
        hooks=await ev("Object.fromEntries(Object.entries(DAY_HOOKS).map(([k,L])=>[k,L.map(h=>[h.order,String(h.fn)])]))")
        for k,want in ORDER.items():
            nums=[o for o,_ in hooks[k]]
            assert nums==sorted(nums) and len(set(nums))==len(nums), f'{k} hooks need distinct order numbers: {nums}'
            # the function each hook calls: the last name followed by "(" in its source
            got=[re.findall(r'([A-Za-z_]\w*)\(',src)[-1] for _,src in hooks[k]]
            assert got==want, f'{k} hooks run in a different order:\n got  {got}\n want {want}'
        # hooks run lowest number first whatever order they were added in, and get the arguments
        r=await ev("""(()=>{const keep=DAY_HOOKS.night.slice(), log=[];DAY_HOOKS.night.length=0;
          onNight((w)=>log.push('c'+w),30);onNight((w)=>log.push('a'+w),10);onNight((w)=>log.push('b'+w),20);onNight((w)=>log.push('b2'+w),20);
          runNight('X');DAY_HOOKS.night.length=0;DAY_HOOKS.night.push(...keep);return log})()""")
        assert r==['aX','bX','b2X','cX'], r
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await ev('window.__g.csEnd()'); await pg.wait_for_timeout(400); await ev('window.__g.closeModal()')
        # A night in bed runs the night hooks, then the day changes, then the morning hooks; update() runs the
        # hour hooks when the clock passes an hour and the tick hooks about twice a second.
        r=await ev("""(()=>{const log=[];const wrap=(k)=>DAY_HOOKS[k].forEach((h,i)=>{const f=h.fn;h.fn=(...a)=>{log.push(k+i+'@'+S.day);return f(...a)}});
          ['night','morning','hour','tick'].forEach(wrap);const d=S.day;
          S.min=10*60+59.9;update(0.05);const hour=log.filter(x=>x.startsWith('hour')).length;
          update(0.3);update(0.3);const tick=log.filter(x=>x.startsWith('tick')).length;
          log.length=0;endDay('alley');closeModal();
          return {hour,tick,day:[d,S.day],log}})()""")
        assert r['hour']==len(ORDER['hour']), r
        assert r['tick']==len(ORDER['tick']), r
        d0,d1=r['day']; assert d1==d0+1
        want=[f'night{i}@{d0}' for i in range(len(ORDER['night']))]+[f'morning{i}@{d1}' for i in range(len(ORDER['morning']))]
        assert [x for x in r['log'] if x.startswith(('night','morning'))]==want, r['log']
        assert not errs, errs
        print('PASS test_day_hooks:',sum(len(v) for v in ORDER.values()),'hooks')
        await b.close()
asyncio.run(main())
