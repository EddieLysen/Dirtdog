"""The standalone pages (wiki and patch notes): they share one header and stylesheet, fit a phone
without sideways scrolling, the wiki's search and section nav work, and the wiki no longer talks
about features that were removed from the game."""
import asyncio,sys,os,re,html
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import ROOT
from playwright.async_api import async_playwright
WIKI=os.path.join(ROOT,'wiki','index.html'); NOTES=os.path.join(ROOT,'patch-notes','index.html')
wiki=open(WIKI).read(); notes=open(NOTES).read()
css=open(os.path.join(ROOT,'tools','pages','site.css')).read().strip()
head=open(os.path.join(ROOT,'tools','pages','header.html')).read().strip()
# both pages carry the shared stylesheet and header (regenerate both after editing tools/pages/)
for name,page,cur in [('wiki',wiki,'wiki'),('patch notes',notes,'patch-notes')]:
    assert css in page, f'{name}: tools/pages/site.css changed, regenerate the page'
    assert head.replace(f'data-page="{cur}"',f'data-page="{cur}" aria-current="page"') in page, f'{name}: header is stale'
    assert '{{' not in page, f'{name}: unfilled placeholder'
# the shared colors are still the game's noir theme
noir=open(os.path.join(ROOT,'tools','theme','noir-base.css')).read()
for var,val in [('ink','#efe8ff'),('dim','#a397c4'),('amber','#ffcf6a'),('pink','#ff4fae'),('cyan','#4ad6ff')]:
    assert f'--{var}: {val}' in noir and f'--{var}: {val}' in css, f'--{var} no longer matches tools/theme/noir-base.css'
# removed features stay out of the wiki's text
text=html.unescape(re.sub(r'<[^>]+>',' ',re.sub(r'<(style|script)[\s\S]*?</\1>','',wiki)))
for gone in ['Scrap','suspicion','Jess','Mia ','case file','short sell','Classic slots','tutorial','mastery','Challenges']:
    assert gone.lower() not in text.lower(), f'wiki still mentions "{gone}"'
for here in ['Tidewater Riches','Dirt Dog Link','Cred','family bond','Achievements']:
    assert here in text, f'wiki should mention "{here}"'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        for w,h in [(1280,800),(390,844),(750,342)]:
            pg=await b.new_page(viewport={'width':w,'height':h})
            pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.route('http**',lambda r:r.abort())  # fonts fall back; nothing else is fetched
            for url in [WIKI,NOTES]:
                await pg.goto('file://'+url); await pg.wait_for_timeout(200)
                over=await pg.evaluate("document.documentElement.scrollWidth-innerWidth")
                assert over<=0, f'{os.path.basename(os.path.dirname(url))} scrolls sideways by {over}px at {w}x{h}'
                links=await pg.eval_on_selector_all('.site nav a',"a=>a.map(x=>x.getAttribute('href'))")
                assert links==['../','../wiki/','../patch-notes/'], links
            # patch notes: newest version first
            vs=await pg.eval_on_selector_all('main section','s=>s.map(x=>x.id)')
            key=lambda v:[int(x) for x in v[1:].split('-')[0].split('.')]
            assert len(vs)>=1 and vs==sorted(vs,key=key,reverse=True), vs
            # wiki: search narrows the page and says how many matches
            await pg.goto('file://'+WIKI); await pg.wait_for_timeout(200)
            nsec=await pg.locator('[data-sec]').count()
            assert await pg.locator('.side nav a').count()==nsec==await pg.locator('#jump option').count()
            await pg.fill('#q','tuna'); await pg.wait_for_timeout(150)
            assert re.match(r'\d+ match',await pg.text_content('#qn'))
            shown=await pg.locator('[data-sec]:not(.hid)').count()
            assert 0<shown<nsec, shown
            assert await pg.locator('#fishing tbody tr:not(.hid)').count()>=1
            assert await pg.locator('#stocks').is_hidden()
            await pg.fill('#q','zzzqqq'); await pg.wait_for_timeout(150)
            assert await pg.locator('#empty').is_visible()
            await pg.fill('#q',''); await pg.wait_for_timeout(150)
            assert await pg.locator('[data-sec]:not(.hid)').count()==nsec
            # item type chips filter the item cards
            await pg.click('.chip[data-cat="Fish"]'); await pg.wait_for_timeout(100)
            cats=await pg.eval_on_selector_all('#items .card:not(.hid)','c=>[...new Set(c.map(x=>x.dataset.cat))]')
            assert cats==['Fish'], cats
            await pg.click('.chip[data-cat=""]')
            # section nav: the sidebar on a wide screen, the "jump to" select on a narrow one
            if w>900:
                await pg.click('.side nav a[href="#fishing"]')
            else:
                assert await pg.locator('.side nav').is_hidden()
                await pg.select_option('#jump','fishing')
            await pg.wait_for_timeout(300)
            top=await pg.evaluate("document.getElementById('fishing').getBoundingClientRect().top")
            assert 0<=top<160, top
            assert await pg.input_value('#jump')=='fishing'
            # story steps stay behind their spoiler toggles
            assert await pg.locator('details.spoil[open]').count()==0
            assert await pg.locator('#story details.spoil').count()>=10
            await pg.screenshot(path=f'tsite_wiki_{w}.png')
            await pg.close()
        print('errs',errs); assert not errs, errs
        await b.close()
asyncio.run(main())
