"""Title screen buttons (no export/import) and the pause menu's Save and quit:
it saves the current game, then goes back to the title screen with Continue.
Runs once with the fake Cloud from test_save_cloud and once with local saves."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from test_save_cloud import FAKE
from playwright.async_api import async_playwright
BTNS="[...document.querySelectorAll('#title button[id]')].filter(b=>getComputedStyle(b).display!=='none').map(b=>b.id).join(',')"
async def run(b,cloud):
    pg=await b.new_page(viewport={'width':1280,'height':800})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script("window.claude={use:async n=>null}")
    if cloud: await pg.add_init_script(FAKE)
    await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(600)
    assert await pg.evaluate("!document.getElementById('btnExp')&&!document.getElementById('btnImp')&&!document.getElementById('impFile')")
    if cloud: await pg.click('#btnSignIn'); await pg.mouse.move(5,5); await pg.wait_for_timeout(400)
    v=await pg.evaluate(BTNS); print('fresh title',v); assert v=='btnNew,btnHow',v
    await pg.click('#btnNew'); await pg.wait_for_timeout(500)
    await pg.evaluate("window.__g.closeModal();window.__g.S.dirty=4242;window.__g.S.day=5")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    print('menu',await pg.inner_text('#mt'))
    await pg.click("#foot button:has-text('Save & quit')"); await pg.wait_for_timeout(150)
    labels=await pg.inner_text('#foot')+await pg.inner_text('#body'); assert 'Save and quit' in labels and 'Export save' not in labels, labels
    async with pg.expect_navigation():
        await pg.evaluate("[...document.querySelectorAll('#body button')].find(b=>/Save and quit/.test(b.textContent)).click()")
    await pg.wait_for_timeout(700)
    assert await pg.evaluate("getComputedStyle(document.getElementById('title')).display!=='none'"), 'title not shown'
    v=await pg.evaluate(BTNS); print('after quit',v); assert v=='btnNew,btnLoad,btnHow',v
    if cloud:
        d=await pg.evaluate("JSON.parse(JSON.parse(localStorage.getItem('__fake')).main.data)")
    else:
        d=await pg.evaluate("JSON.parse(localStorage.getItem('g2g_save'))")
    print('saved',d['day'],d['dirty']); assert d['day']==5 and d['dirty']==4242
    await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
    s=await pg.evaluate("[window.__g.S.day,window.__g.S.dirty]"); print('continued',s); assert s==[5,4242]
    print('errs',errs); assert not errs, errs
    await pg.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        await run(b,True); await run(b,False)
        await b.close()
asyncio.run(main())
