import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
HOLD="""window.__hs=setInterval(()=>{const m=document.getElementById('hgm'),z=document.getElementById('hgz');if(!m||!z)return;
const p=parseFloat(m.style.left),a=parseFloat(z.style.left),w=parseFloat(z.style.width);const c=a+w/2;
const want=p<c;if(want!==window.__h){window.__h=want;dispatchEvent(new KeyboardEvent(want?'keydown':'keyup',{key:' '}));}},16);"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        # finish the intro and dismiss the tutorial offer first, so it can't pop up mid-test
        await ev("window.__g.csEnd()"); await pg.wait_for_timeout(500); await ev("window.__g.closeModal()")
        await ev("document.getElementById('toasts').style.display='none'")
        await ev(f"{G}.story={{ch:1,st:0}}")
        print('glue before',await ev("window.__g.S.story.st"))
        await ev(f"{W}.sideTalk('zzz')")
        # Rosa story talk via contact: simulate contactMenu by walking to Rosa
        await ev(f"{G}.px=15*16+8;{G}.py=9*16+8+12"); await pg.wait_for_timeout(300); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(300); await pg.screenshot(path='q_rosa.png')
        for i in range(5): await pg.keyboard.press('1'); await pg.wait_for_timeout(120)
        print('story',await ev(f"JSON.stringify({G}.story)"))
        # pests
        await ev(f"{G}.plants.alley[0]={{strain:'kush',days:1,w:false,pest:true,pd:0}};{G}.px=8*16+8;{G}.py=6*16+20"); await pg.wait_for_timeout(300)
        print('pest prompt',await pg.inner_text('#prompt')); await pg.screenshot(path='q_pest.png')
        # lab via sly back room
        await ev(HOLD)
        await ev(f"{G}.story={{ch:2,st:4}};{W}.addItem('raw_leaf',5);{G}.energy=100;{W}.slyMenu()"); await pg.wait_for_timeout(300)
        await ev("[...document.querySelectorAll('#body button.mini')].find(b=>b.textContent==='Use bench').click()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='q_lab.png')
        await ev("[...document.querySelectorAll('#body button.mini')].find(b=>b.textContent==='Cook'&&!b.disabled).click()"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='q_hold.png'); await pg.wait_for_timeout(6000)
        print('lab',await ev(f"JSON.stringify([{G}.stats.madeBy,{G}.stats.perfectCooks,{G}.inv.filter(Boolean).map(s=>s.id+':'+s.n)])"))
        await ev("document.querySelector('#foot button').click()"); await pg.wait_for_timeout(700)
        print('story',await ev(f"JSON.stringify({G}.story)"))
        # haggle: buyer
        await ev(f"{W}.addItem('bag_kush',10);{W}.npcs.push({{type:'buyer',x:{G}.px+10,y:{G}.py,tx:{G}.px+10,ty:{G}.py,spd:0,want:'kush',price:40,dist:'down',look:{{skin:'#e0a982',hair:'#222',style:'short',top:'#4a8a5a',ts:'tee',pants:'#333',shoes:'#fff',id:'hb'}},face:1,dir:'down',life:999}})")
        await pg.wait_for_timeout(300); await pg.keyboard.press('e'); await pg.wait_for_timeout(300); await pg.screenshot(path='q_buyer.png')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(300); await pg.screenshot(path='q_haggle.png')
        await pg.keyboard.press('2'); await pg.wait_for_timeout(300)
        # cop stop
        await ev(f"const c={{type:'cop',x:{G}.px+12,y:{G}.py,look:{{skin:'#e0a982',hair:'#111',style:'short',hat:'cop',top:'#34558f',ts:'uniform',pants:'#1d2a4a',shoes:'#111',id:'cop0'}}}};window.__g.copStop(c)")
        await pg.wait_for_timeout(300); await pg.screenshot(path='q_stop.png')
        for i in range(3): await pg.keyboard.press('1'); await pg.wait_for_timeout(200)
        print('stops',await ev(f"JSON.stringify([{G}.stats.stops,{G}.stats.stopsPassed,{G}.heat])"))
        await ev("document.querySelectorAll('#foot button').length&&document.querySelector('#foot button').click()")
        await ev(f"{W}.journal('skills')"); await pg.wait_for_timeout(300); await pg.screenshot(path='q_skills.png')
        await ev(f"{W}.journal('side')"); await pg.wait_for_timeout(300); await pg.screenshot(path='q_side.png')
        # pete quest
        await ev("document.querySelector('#foot button:last-child').click()")
        # a chapter cutscene may have queued up from the story jumps above: finish it so keys reach the dialog
        await ev("window.__g.CS&&window.__g.csEnd()"); await pg.wait_for_timeout(300); await ev("window.__g.CS&&window.__g.csEnd()")
        await ev(f"{W}.sideTalk('pete')"); await pg.wait_for_timeout(200)
        for i in range(5): await pg.keyboard.press('1'); await pg.wait_for_timeout(100)
        print('pete',await ev(f"JSON.stringify({G}.side.pete)"))
        await ev(f"{G}.dirty+=1000;{W}.pawnMenu()"); await pg.wait_for_timeout(200)
        await ev("[...document.querySelectorAll('#body .item')].find(d=>d.textContent.includes('Outboard')).querySelector('button').click()"); await pg.wait_for_timeout(300);await ev("document.querySelector('#foot button').click()");await pg.wait_for_timeout(900)
        print('pete',await ev(f"JSON.stringify([{G}.side.pete,{G}.inv.filter(Boolean).map(s=>s.id),{G}.dirty,{G}.story])"),await pg.inner_text('#body'))
        print('errs',errs); await b.close()
asyncio.run(main())
