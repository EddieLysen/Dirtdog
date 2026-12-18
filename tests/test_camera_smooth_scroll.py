"""The camera scrolls in screen pixels, not whole world pixels: moving the
player half a world pixel on a phone (2 screen pixels per world pixel) shifts
the picture by exactly one screen pixel, the player stays centred, and
worldToScreen (speech bubbles) agrees with what is drawn. Also on desktop."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
GRAB="""(dx)=>{const S=window.__g.S;const x0=S.px;
  const row=()=>{render();const c=document.getElementById('c');const y=Math.round(c.height*0.3);
    return Array.from(c.getContext('2d').getImageData(0,y,c.width,1).data)};
  const a=row();const c0=camView().x;S.px=x0+dx;const b=row();const c1=camView().x;S.px=x0;
  const w=a.length/4;let best=-1,bs=1e18;
  for(let s=0;s<=4;s++){let d=0;for(let i=10;i<w-10;i++)for(let k=0;k<3;k++)d+=Math.abs(a[(i+s)*4+k]-b[i*4+k]);if(d<bs){bs=d;best=s}}
  return [best,bs,c1-c0]}"""
async def check(p,ctxargs,dx,want):
    b=await p.chromium.launch(); ctx=await b.new_context(**ctxargs); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await setup(pg); await pg.goto(GAME+('?touch=1' if ctxargs.get('has_touch') else '')); await pg.wait_for_timeout(900)
    ev=pg.evaluate; g='window.__g'
    await ev("document.getElementById('btnNew').click()"); await pg.wait_for_timeout(600)
    await ev(f'{g}.csEnd();{g}.closeModal()'); await pg.wait_for_timeout(400)
    # stand still in the middle of town so the camera isn't clamped at an edge
    await ev(f"{g}.S.px=Math.floor(WW/2);{g}.S.py=Math.floor(WH/2);{g}.pauseMenu()"); await pg.wait_for_timeout(200)
    shift,diff,frac=await ev(f"({GRAB})({dx})")
    assert shift==want,(ctxargs.get('viewport'),dx,shift,diff)
    assert abs(frac-dx)<1e-6, frac
    # player is drawn at the centre, and worldToScreen agrees
    sx,sy=await ev(f"worldToScreen({g}.S.px,{g}.S.py)")
    vw=await ev("innerWidth"); vh=await ev("innerHeight")
    assert abs(sx-vw/2)<=1 and abs(sy-vh/2)<=1,(sx,sy,vw,vh)
    assert errs==[],errs
    await b.close()
async def main():
    async with async_playwright() as p:
        await check(p,dict(p.devices['iPhone 13 landscape']),0.5,1)   # SCALE 2: half a world pixel = 1 screen pixel
        await check(p,dict(viewport={'width':1280,'height':720}),1/3,1)  # SCALE 3: a third = 1 screen pixel
    print('ok')
asyncio.run(main())
