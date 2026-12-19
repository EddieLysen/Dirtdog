"""Taller Stardew-style characters and the wardrobe mirror.
Every person sprite is 18x34 in every direction and walk frame, with the soles on the same row;
the wardrobe draws a big turnable model, shows a hovered piece on it with the drip change, and still equips."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

LOOKS = """[
 playerLook(),
 randLook(true),
 randLook(false),
 {id:'t_coat',skin:'#8a5a3a',hair:'#1a1210',style:'afro',top:'#f6f0e0',ts:'jacket',inner:'#c8902a',coat:true,pants:'#f0ece4',shoes:'#b8f0ff',hat:'cap',hatc:'#ffb020',crown:true,acc:'chain',beard:'full'},
 {id:'t_tee',skin:'#f0c8a0',hair:'#d8b060',style:'ponytail',top:'#f08a3a',ts:'tee',pants:'#8a8a96',shoes:'#7ad84a',hat:'bucket',hatc:'#e8c040',acc:'shades'},
 {id:'t_hood',skin:'#e0a982',hair:'#e86aa8',style:'mohawk',top:'#2a2a32',ts:'hoodie',hat:'hood',pants:'#3d4a6b',shoes:'#e8e0d0'},
 {id:'t_bow',skin:'#d8a880',hair:'#2a1a10',style:'long',top:'#1a1418',ts:'jacket',inner:'#f3ead8',tie:true,pants:'#1a1418',shoes:'#140c14',acc:'bow',hat:'beanie',hatc:'#4a8a5a'},
]"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME)
        await pg.wait_for_timeout(800)
        await pg.click('#btnNew')
        await pg.wait_for_timeout(500)
        await pg.keyboard.press('2')
        await pg.wait_for_timeout(300)
        ev = pg.evaluate
        await ev("document.getElementById('toasts').style.display='none';closeModal()")
        # every look, direction and frame: 18x34, soles on row 32, outline on row 33, nothing cut at the edges
        bad = await ev("""(()=>{const out=[];
          for(const L of %s) for(const d of ['down','side','up']) for(const f of [0,1,2]){
            const c=charSprite(L,d,f), g=c.getContext('2d'), D=g.getImageData(0,0,c.width,c.height).data;
            if(c.width!==18||c.height!==34){out.push(L.id+d+f+' size '+c.width+'x'+c.height);continue;}
            const row=(y)=>{for(let x=0;x<18;x++) if(D[(y*18+x)*4+3]) return true; return false};
            const col=(x)=>{for(let y=0;y<34;y++) if(D[(y*18+x)*4+3]) return true; return false};
            let last=-1; for(let y=0;y<34;y++) if(row(y)) last=y;
            if(last!==33) out.push(L.id+d+f+' bottom row '+last);
            if(row(0)){ // only the outline may touch row 0
              for(let x=0;x<18;x++){const i=x*4; if(D[i+3]&&(D[i]!==0x1a||D[i+1]!==0x12||D[i+2]!==0x20)) {out.push(L.id+d+f+' clipped top');break;}}}
            if(col(0)||col(17)) for(let y=0;y<34;y++){const i=(y*18)*4,j=(y*18+17)*4;
              if((D[i+3]&&D[i]!==0x1a)||(D[j+3]&&D[j]!==0x1a)){out.push(L.id+d+f+' clipped side');break;}}
          } return out;})()""" % LOOKS)
        assert not bad, bad
        print('sprites ok')
        assert await ev('CHAR_H') == 34 and await ev('CHAR_TOP') == 27
        # the Kingpin cap draws its crown, the Dogfather coat is long
        assert await ev("(()=>{S.wear.hat='hat_crown_cap';S.wear.top='top_dogfather';const L=playerLook();return !!(L.crown&&L.coat)})()")
        await ev("S.wear.hat=null;S.wear.top='top_red_hoodie';S.hood=true")
        # wardrobe: big mirror, try-on by hover, turn with arrow keys and buttons, equip still works
        await ev("""(()=>{for(const id of ['top_dogfather','hat_crown_cap','shoes_gold']) S.inv[S.inv.findIndex(x=>!x)]={id,n:1};act('wardrobe')})()""")
        await pg.wait_for_timeout(300)
        assert await ev("!!document.getElementById('wdCv')"), 'no mirror'
        blank = await ev("(()=>{const c=document.getElementById('wdCv');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4) if(d[i]) n++;return n})()")
        assert blank > 200, 'mirror is empty'
        await pg.mouse.move(5, 5)
        await pg.wait_for_timeout(100)
        before = await ev("document.getElementById('wdCv').toDataURL()")
        await pg.hover('.wd-it[data-try="top_dogfather"]')
        await pg.wait_for_timeout(150)
        txt = await pg.inner_text('#wdTry')
        print('try', txt.replace('\n', ' | '))
        assert 'Dogfather' in txt and 'Drip' in txt and '\u2192' in txt and 'wages' in txt, txt
        assert await ev("document.getElementById('wdCv').toDataURL()") != before, 'model did not change on hover'
        assert await ev("S.wear.top") == 'top_red_hoodie', 'hover must not equip'
        await pg.keyboard.press('ArrowRight')
        await pg.wait_for_timeout(100)
        assert await pg.inner_text('#wdDir') == 'Right'
        assert 'Dogfather' in await pg.inner_text('#wdTry'), 'turning dropped the try-on'
        await ev("document.querySelectorAll('.wd-rot button')[0].click()")
        await ev("document.querySelectorAll('.wd-rot button')[0].click()")
        assert await pg.inner_text('#wdDir') == 'Left'
        await pg.screenshot(path='look_wardrobe.png')
        await pg.mouse.move(5, 5)
        await pg.wait_for_timeout(100)
        assert 'Trying on' not in await pg.inner_text('#wdTry')
        await ev("""document.querySelector('.wd-it[data-try="hat_crown_cap"] button').click()""")
        await pg.wait_for_timeout(200)
        assert await ev("S.wear.hat") == 'hat_crown_cap'
        assert await ev("!!document.getElementById('wdCv')")
        # hood button still works (disabled once a hat is on), and the Mirror opens the creator
        assert await ev("[...document.querySelectorAll('#foot button')][0].disabled")
        await ev("[...document.querySelectorAll('#foot button')][1].click()")
        await pg.wait_for_timeout(200)
        assert await ev("!!document.querySelector('.cre-prev img')")
        await ev('closeModal()')
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='look_world.png')
        print('errs', errs)
        await b.close()


asyncio.run(main())
