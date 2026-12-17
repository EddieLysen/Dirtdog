"""Shared test helper.

GAME      file:// URL of the game (index.html at the repo root)
OLD_BUILD file:// URL of an older build, for save-migration tests
setup(pg) call on every new page before goto():
  - serves the game's Google Fonts from a local @fontsource install if one exists
    (set FONTS_DIR, or leave it: fonts just fall back to system fonts)
  - skips the intro cutscene so tests start straight in the game
Importing it also changes into tests/shots/, so screenshots never land in the repo.
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
GAME = 'file://' + os.path.join(ROOT, 'index.html')
OLD_BUILD = 'file://' + os.path.join(HERE, 'fixtures', 'old_build.html')
# Screenshots and downloads land in tests/shots/ (git-ignored), wherever a test is run from.
SHOTS = os.path.join(HERE, 'shots')
os.makedirs(SHOTS, exist_ok=True)
os.chdir(SHOTS)
F = os.environ.get('FONTS_DIR', os.path.join(ROOT, 'node_modules', '@fontsource'))
css = ''
for w in [500, 600, 700]:
    css += f"@font-face{{font-family:'Pixelify Sans';font-weight:{w};src:url(https://fonts.gstatic.com/pix{w}.woff2) format('woff2');}}\n"
for w in [500, 600, 700, 800, 900]:
    css += f"@font-face{{font-family:'Nunito';font-weight:{w};src:url(https://fonts.gstatic.com/nun{w}.woff2) format('woff2');}}\n"
SKIP_INTRO = "setInterval(()=>{try{const g=window.__g;if(g&&g.CS&&g.CS.id==='intro')g.csEnd();}catch(e){}},40);"
async def setup(pg):
    await pg.add_init_script(SKIP_INTRO)
    if not os.path.isdir(F):
        return
    async def handle(route):
        u = route.request.url
        if 'googleapis' in u:
            return await route.fulfill(status=200, content_type='text/css', body=css)
        n = u.rsplit('/', 1)[1]
        fam = 'pixelify-sans' if n.startswith('pix') else 'nunito'
        path = f"{F}/{fam}/files/{fam}-latin-{n[3:6]}-normal.woff2"
        if not os.path.exists(path):
            return await route.abort()
        await route.fulfill(status=200, content_type='font/woff2', body=open(path, 'rb').read())
    await pg.route('**/fonts.googleapis.com/**', handle)
    await pg.route('**/fonts.gstatic.com/**', handle)
