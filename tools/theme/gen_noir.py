"""Builds css/theme-noir.css: every parchment-colored rule in the game's CSS, re-colored for the neon noir theme
and scoped to body.noir. Run after changing colors in css/*.css:  python tools/theme/gen_noir.py"""
import re, colorsys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
# tables.css (the casino tables) keeps its own colors in both themes, like casino.css and the quest board
FILES = ['base', 'controls', 'hud', 'modal', 'panels', 'overlays', 'touch']
HEX = re.compile(r'#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b')
RGBA = re.compile(r'rgba?\(([^)]*)\)')
# Minigame parts whose colors are the mechanic (gold zone, marker, hit/miss lights). The recolor would turn
# them dark and unreadable, so they are left out here and styled by hand in noir-base.css.
KEEP = {'.lockbar.good', '.lockbar.bad', '.lkzone', '.lkmark', '.pin', '.pin.on', '.cgbeats i.ok', '.cgbeats i.no'}

def parse(h):
    h = h.lstrip('#')
    if len(h) in (3, 4): h = ''.join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    a = int(h[6:8], 16) / 255 if len(h) == 8 else None
    return r, g, b, a

def lum(r, g, b): return 0.2126 * r + 0.7152 * g + 0.0722 * b

def warm(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    return (h < 0.17 or h > 0.95) and s > 0.12

def fmt(r, g, b, a):
    x = '#%02x%02x%02x' % tuple(round(max(0, min(1, c)) * 255) for c in (r, g, b))
    return x + ('%02x' % round(a * 255) if a is not None else '')

def remap(r, g, b, a, prop):
    L = lum(r, g, b)
    w = warm(r, g, b)
    if prop == 'color':
        if L < 0.3: return (0.937, 0.91, 1.0, a)          # ink -> light text
        if w and L < 0.6: return (0.64, 0.59, 0.77, a)    # brown dim -> lavender dim
        return None
    if prop.startswith('background') or prop in ('fill',):
        if L > 0.72: return (0.09, 0.063, 0.149, a)        # paper -> panel
        if w and L > 0.35: return (0.141, 0.102, 0.227, a)   # orange buttons, tan -> raised dark
        if w and L > 0.18: return (0.2, 0.15, 0.31, a)       # wood bars -> border-ish
        if w: return (0.043, 0.031, 0.071, a)                # dark wood -> near black
        return None
    if 'border' in prop or 'outline' in prop or prop == 'box-shadow' or prop == 'text-shadow':
        if w or L > 0.6:
            if prop == 'text-shadow': return (0, 0, 0, 0 if a is None else 0)
            return (0.204, 0.157, 0.31, a)                 # -> #34284f
        return None
    return None

def recolor(val, prop):
    changed = False
    def hx(m):
        nonlocal changed
        r, g, b, a = parse(m.group(0))
        n = remap(r, g, b, a, prop)
        if n is None: return m.group(0)
        changed = True
        return fmt(*n)
    def rg(m):
        nonlocal changed
        parts = [p.strip() for p in m.group(1).split(',')]
        if len(parts) < 3 or not all(re.match(r'^[\d.]+$', p) for p in parts[:3]): return m.group(0)
        r, g, b = (float(p) / 255 for p in parts[:3])
        a = float(parts[3]) if len(parts) > 3 else None
        n = remap(r, g, b, a, prop)
        if n is None: return m.group(0)
        changed = True
        c = tuple(round(x * 255) for x in n[:3])
        return f'rgba({c[0]}, {c[1]}, {c[2]}, {n[3] if n[3] is not None else 1})'
    out = HEX.sub(hx, val)
    out = RGBA.sub(rg, out)
    return out, changed

def notphone(s):
    # the phone keeps its own light look, and conversation scenes (css/scene.css) have their own
    # dark design: nothing here applies inside either
    x = ':not(#phone *):not(.scn, .scn *)'
    m = re.search(r'(::?(before|after|placeholder|selection)\b.*)$', s)
    return s[:m.start()] + x + m.group(1) if m else s + x

def scope(sel):
    s = sel.strip()
    if s.startswith(':root') or s.startswith('@'): return None
    if s.startswith('html'): return None
    if s.startswith('body'): return 'body.noir' + s[4:]
    return 'body.noir ' + notphone(s)

def blocks(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    i, n, out = 0, len(css), []
    while i < n:
        j = css.find('{', i)
        if j < 0: break
        sel = css[i:j].strip()
        if sel.startswith('@media') or sel.startswith('@supports'):
            depth, k = 1, j + 1
            while depth and k < n:
                depth += css[k] == '{'
                depth -= css[k] == '}'
                k += 1
            out.append(('@', sel, css[j + 1:k - 1]))
            i = k
            continue
        k = css.find('}', j)
        out.append(('r', sel, css[j + 1:k]))
        i = k + 1
    return out

def convert(css):
    res = []
    for kind, sel, body in blocks(css):
        if kind == '@':
            if sel.startswith('@keyframes'): continue
            inner = convert(body)
            if inner.strip(): res.append(f'{sel} {{\n{inner}}}\n')
            continue
        if sel.startswith('@') or sel in KEEP: continue
        decls = []
        for d in body.split(';'):
            if ':' not in d: continue
            p, v = d.split(':', 1)
            p = p.strip().lower()
            nv, ch = recolor(v.strip(), p)
            if ch: decls.append(f'  {p}: {nv};')
        if not decls: continue
        sels = [scope(s) for s in sel.split(',')]
        sels = [s for s in sels if s]
        if sels: res.append(',\n'.join(sels) + ' {\n' + '\n'.join(decls) + '\n}\n')
    return ''.join(res)

head = (ROOT / 'tools/theme/noir-base.css').read_text()
body = ''.join(f'/* from css/{f}.css */\n' + convert((ROOT / f'css/{f}.css').read_text()) for f in FILES)
(ROOT / 'css/theme-noir.css').write_text(
    '/* GENERATED by tools/theme/gen_noir.py from the parchment CSS, plus tools/theme/noir-base.css. Do not edit by hand. */\n'
    + body + head)
print('wrote css/theme-noir.css')
