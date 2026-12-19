"""Conversation scenes: subtitle bars (story and street talks, with a face that changes mood) and phone chat render, keys pick choices, and closing resets."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        # story scene with portrait, chips and meter
        await ev(f"window.__picked=0;talk({{style:'scene',look:JENN,name:'Jenn',tag:'AT HOME',title:'Test',text:'<p>Hello there.</p>',meter:{{label:'Bond',v:40}},choices:[{{l:'One',fx:[['Bond +1','up']],f:()=>{{window.__picked=1;closeModal()}}}},{{l:'Two',f:()=>{{window.__picked=2;closeModal()}}}}]}})")
        assert await ev("document.getElementById('modal').className")=='scn scn-subs'
        assert await pg.locator('.scn-bar-t').count()==1 and await pg.locator('.scn-bar-b').count()==1
        assert await pg.locator('.scn-por canvas').count()==1 and await pg.locator('.scn-meter').count()==1
        assert 'Bond +1' in await pg.inner_text('#foot')
        assert await ev("document.body.classList.contains('scn-on')")
        await pg.keyboard.press('2'); await pg.wait_for_timeout(100)
        assert await ev("window.__picked")==2
        assert await ev("document.getElementById('modal').className")=='' and not await ev("document.body.classList.contains('scn-on')")
        # a normal menu right after has no scene styling left over
        await ev(f"{g}.cookMenu()"); assert await ev("document.getElementById('modal').className")==''
        await ev(f"{g}.closeModal()")
        # the face follows the line's mood tag; the tag itself isn't shown
        await ev("talk({style:'scene',look:JENN,name:'Jenn',text:'<p>[angry] Where were you.</p>',choices:[{l:'Sorry',f:closeModal}]})")
        assert await ev("SCN.face.mood")=='angry' and '[angry]' not in await pg.inner_text('#body')
        await ev("closeModal()")
        # a street talk uses the bars too and keeps choices on screen
        await ev(f"talk({{style:'bubble',name:'Buyer',at:{{x:{S}.px+30,y:{S}.py}},text:'<p>Yo.</p>',choices:[{{l:'A',f:closeModal}},{{l:'B',f:closeModal}},{{l:'C',f:closeModal}}]}})")
        assert await ev("document.getElementById('modal').className")=='scn scn-subs scn-noface'
        for i in range(3):
            bx=await pg.locator('#foot button').nth(i).bounding_box(); assert 0<bx['x']<1280 and 0<bx['y']<800,bx
        await pg.keyboard.press('1'); await pg.wait_for_timeout(100)
        assert await ev("document.getElementById('c').style.transform")==''
        # phone chat
        await ev(f"talk({{style:'chat',look:NATHAN,name:'Nathan',msgs:[{{time:'Morning'}},{{t:'hi dad'}}],text:'<p>Tonight.</p>',choices:[{{l:'Reply',f:closeModal}}]}})")
        assert await ev("document.getElementById('modal').className")=='scn scn-chat'
        assert await pg.locator('.scn-m').count()==2 and await pg.locator('.scn-av canvas').count()==1
        await pg.screenshot(path='scene_chat.png')
        await pg.keyboard.press('1')
        # story dialog uses the scene with the right portrait
        await ev(f"dialog('Judge Holloway',['\"Order.\"','\"Sit down.\"'],0,()=>{{window.__done=1}})")
        assert await pg.locator('.scn-por canvas').count()==1 and 'Judge Holloway' in await pg.inner_text('.scn-nm')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(50); await pg.keyboard.press('1'); await pg.wait_for_timeout(50)
        assert await ev("window.__done")==1
        # a line with one way forward is a continue prompt: Space, Enter, E or a click on the words moves on
        await ev(f"window.__done=0;dialog('Rosa',['a','b','c','d'],0,()=>{{window.__done=1}})")
        assert await ev("document.getElementById('modal').dataset.cont")=='1'
        assert 'SPACE' in (await pg.inner_text('#foot')).upper()
        await pg.wait_for_timeout(200); await pg.keyboard.press(' ')
        assert await pg.inner_text('.scn-tag')=='2 / 4'
        await pg.wait_for_timeout(200); await pg.keyboard.press('Enter')
        assert await pg.inner_text('.scn-tag')=='3 / 4'
        await pg.wait_for_timeout(200); await pg.click('#body')
        assert await pg.inner_text('.scn-tag')=='4 / 4'
        await pg.screenshot(path='scene_continue.png')
        await pg.wait_for_timeout(200); await pg.keyboard.press('e'); await pg.wait_for_timeout(50)
        assert await ev("window.__done")==1
        # real choices: arrows move between them, Space picks the one you're on; Space alone picks nothing
        await ev("window.__picked=0;talk({style:'scene',name:'Lil Dee',text:'<p>Well?</p>',choices:[{l:'One',f:()=>{window.__picked=1;closeModal()}},{l:'Two',f:()=>{window.__picked=2;closeModal()}}]})")
        assert await ev("document.getElementById('modal').dataset.cont") is None
        await pg.wait_for_timeout(200); await pg.keyboard.press(' '); assert await ev("window.__picked")==0
        await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('ArrowDown'); await pg.keyboard.press(' ')
        await pg.wait_for_timeout(50); assert await ev("window.__picked")==2
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
