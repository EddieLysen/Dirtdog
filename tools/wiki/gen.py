"""Builds wiki/index.html from tools/wiki/data.json (written by export_data.py from the running game).

Numbers and names come from the game's data. Rules are explained with the game's own Guide text
(js/ui/guide.js) wherever the Guide covers a topic, so the wiki cannot drift from the game. The few
sentences written here are extras the Guide leaves out; check them when the rules change.

The page shell is tpl.html. The header and base styles are shared with the patch notes page:
see tools/pages/README.md.
"""
import json, html, re, os

HERE = os.path.dirname(os.path.abspath(__file__))
PAGES = os.path.join(HERE, '..', 'pages')
D = json.load(open(os.path.join(HERE, 'data.json')))


# ---------- small helpers
def E(x):
    return html.escape(str(x if x is not None else ''))


def money(n):
    return '${:,.0f}'.format(n) if isinstance(n, (int, float)) else ''


SKILL_NAMES = {k: v['name'] for k, v in D['skills'].items()}
GUIDE = {e[0]: e[1] for e in D['guide']}  # topic -> html, straight from the in-game Guide (the keyboard text)
used_topics = set()


def req_txt(r):
    """A skill requirement: ['grow', 3] or {'grow': 3, 'hustle': 2}."""
    if not r:
        return 'None'
    if isinstance(r, list):
        return f'{SKILL_NAMES.get(r[0], r[0])} {r[1]}'
    return ', '.join(f'{SKILL_NAMES.get(k, k)} {v}' for k, v in r.items())


def icon(id_, cls='ic'):
    u = D['icons'].get(id_)
    return f'<img class="{cls}" src="{u}" alt="">' if u else ''


def chap(u):
    return f'Chapter {u[0] + 1}' if u else 'Start'


def tag(text, color='#a397c4'):
    """A small label with a colored dot. The color comes from the game (item type, car class...)."""
    return f'<span class="tag" style="--c:{color}">{E(text)}</span>'


def card(title, body, img='', tags='', cat=None):
    c = f' data-cat="{E(cat)}"' if cat is not None else ''
    return f'<div class="card" data-u{c}>{img}<div class="cb"><h3>{E(title)}</h3>{tags}{body}</div></div>'


def table(head, rows):
    """A table that scrolls inside its own box, and stacks into one block per row on a phone
    (each cell carries its column name in data-l for that)."""
    h = ''.join(f'<th>{x}</th>' for x in head)
    r = ''.join(
        '<tr data-u>' + ''.join(f'<td data-l="{E(head[i])}">{c}</td>' for i, c in enumerate(row)) + '</tr>'
        for row in rows
    )
    return f'<div class="tw"><table><thead><tr>{h}</tr></thead><tbody>{r}</tbody></table></div>'


def guide(*topics):
    """The in-game Guide's text for these topics, as the rules of a section."""
    used_topics.update(topics)
    return ''.join(f'<div class="guide" data-u>{GUIDE[t]}</div>' for t in topics)


def spoiler(steps, label='Show the steps (spoilers)'):
    lis = ''.join(f'<li><b>{E(s["t"])}</b> · {E(s["d"])}</li>' for s in steps)
    return f'<details class="spoil"><summary>{label}</summary><ol>{lis}</ol></details>'


sections = []  # (id, title, group, html)


def sec(id_, title, group, body, intro=''):
    lead = f'<p class="lead">{intro}</p>' if intro else ''
    sections.append((id_, title, group, f'<section id="{id_}" data-sec><h2>{E(title)}</h2>{lead}{body}</section>'))


# ---------- Basics
sec(
    'start',
    'Getting started',
    'Basics',
    ''.join(f'<div class="card guide" data-u><div class="cb"><h3>{E(t)}</h3>{GUIDE[t]}</div></div>' for t in ['Controls', 'Your first week', 'Tips']),
    'What a new player needs for the first few days in Port Paloma.',
)
used_topics.update(['Controls', 'Your first week', 'Tips'])
# "How to play" is built last, from the Guide topics no other section used.

skill_cards = ''
for k, s in D['skills'].items():
    perks = ''.join(f'<li><b>Lv {l}</b> {E(t)}</li>' for l, t in D['perks'].get(k, []))
    skill_cards += card(s['name'], f'<ul class="perks">{perks}</ul>')
caps = ''.join(
    f'<li>Going past <b>Lv {L - 1}</b> needs every other skill at <b>Lv {o}</b> and <b>Chapter {c + 1}</b>.</li>'
    for L, o, c in D['caps']
)
xp = table(['Level', 'XP needed'], [[i, f'{x:,}'] for i, x in list(enumerate(D['xpl']))[1:11]])
ranks = table(['Rank', 'Rep needed'], [[E(n), f'{r:,}'] for r, n in D['ranks']])
sec(
    'skills',
    'Skills and perks',
    'Basics',
    f'<div class="grid">{skill_cards}</div>'
    f'<h3>Skill caps</h3><ul>{caps}</ul>'
    '<p class="k">XP keeps banking while a skill is capped, so nothing is wasted. Chemist is exempt until White Line unlocks.</p>'
    f'<div class="cols"><div><h3>XP per level</h3>{xp}</div><div><h3>Street ranks</h3>{ranks}'
    '<p class="k">Rank raises your sale prices (+8% each), crew size and unlocks.</p></div></div>',
)

# ---------- Story
body = ''
for i, c in enumerate(D['story']):
    prod = f'<p>{tag("New product: " + c["prod"], "#7cf0a0")}</p>' if c['prod'] else ''
    body += card(f'Chapter {i + 1} · {c["t"]}', f'<p>{E(c["intro"])}</p>{prod}{spoiler(c["steps"])}')
cutscenes = ''.join(f'<li>{E(n)}</li>' for _, n in D['cs'])
body += (
    '<h3>Cutscenes</h3><p>Big moments play as short cutscenes (Space to continue, Esc to skip). '
    'Replay the ones you have unlocked in the Memories app on your phone.</p>'
    f'<details class="spoil"><summary>Show all {len(D["cs"])} cutscene names (spoilers)</summary><ol class="two">{cutscenes}</ol></details>'
)
sec(
    'story',
    'Story chapters',
    'Story',
    f'<div class="stack">{body}</div>',
    f'{len(D["story"])} chapters, from the alley to the top of Port Paloma. Chapters unlock new products, districts and gear.',
)

body = ''
for q in D['side']:
    tags = tag('Unlocks: ' + str(q.get('need') or 'Start'), '#ffcf6a') + tag('Reward: ' + str(q.get('rw') or ''), '#7cf0a0')
    body += card(q['t'], spoiler(q['steps']), tags=f'<p>{tags}</p>')
sec('side', 'Side stories', 'Story', f'<div class="stack">{body}</div>', 'Optional stories. They count toward your Completion %.')

plans = ''.join(
    card(m['t'], f'<p>{E(m["d"])}</p>', tags=tag('With ' + ' and '.join(w.title() for w in m['who']), '#ff4fae'))
    for m in D['famM']
)
keeps = table(
    ['Keepsake', 'Family bond needed'],
    [[icon(i) + ' <b>' + E(D['items'][i]['name']) + '</b>', t] for t, i in D['keepsakes']],
)
sec(
    'family',
    'Family',
    'Story',
    guide('Family', 'Family outings') + f'<h3>Keepsakes</h3>{keeps}<h3>Family plans</h3><div class="grid">{plans}</div>',
    'One meter, your family bond, tracks how things are at home.',
)

# ---------- World
WHO = {
    'Jenn': 'Your partner. Keeps the porch light on.',
    'Nathan': 'Your son. Science fair champion in the making.',
    'Nicky Snorlax': 'Owns Golden Coast Resorts on paper and half the county off paper. Never gets up. Never needs to.',
    'Candy': 'Works the corner by the Seaview Motel at night.',
    'Rex': 'Candy\'s "manager". Harbor at night.',
    'Kane': 'Boss of the Vipers in the Flats.',
    'Dez': 'Street racer. Flats loop, 9pm to 2am.',
    'Valentina': 'Runs the Midnight Run in Hillcrest, 10pm to 3am.',
}
por = lambda u: f'<img class="por" src="{u}" alt="">'
people = ''.join(card(c['name'], f'<p>{E(c.get("spot") or "")}</p>', img=por(c['por'])) for c in D['contacts'])
people += ''.join(card(n, f'<p>{E(WHO[n])}</p>', img=por(u)) for n, u in D['fam'].items())
sec('people', 'People of Port Paloma', 'World', f'<div class="grid small">{people}</div>')

districts = table(
    ['District', 'Vibe', 'Buyer prices', 'Cop presence'],
    [[tag(d['name'], d['col']), E(d['sub']), f'×{d["buy"]}', f'×{d["cop"]}'] for d in D['districts']],
)
gates = table(['Locked area', 'How it opens'], [[f'<b>{E(v["name"])}</b>', E(v['need'])] for v in D['gates'].values()])
sec('map', 'Districts and gates', 'World', guide('Getting around') + districts + gates)

SEASONS = ['Spring', 'Summer', 'Fall', 'Winter']
fest = table(
    ['Festival', 'When', 'What happens'],
    [[f'<b>{E(f["n"])}</b>', f'{SEASONS[f["s"]]} {f["d"]}', E(f['t'])] for f in D['fest']],
)
season_fish = table(
    ['Season', 'Fish that bite far more often'],
    [
        ['Spring', 'Perch, bass, trout'],
        ['Summer', 'Tuna, mackerel, sardine, anchovy, marlin, swordfish, shark'],
        ['Fall', 'Salmon, trout, sturgeon, catfish'],
        ['Winter', 'Herring, halibut, eel, squid'],
    ],
)
sec(
    'seasons',
    'Seasons and festivals',
    'World',
    guide('Seasons')
    + '<p class="k">Rain waters outdoor plants for free. Pickpocketing pays 15% more in summer and 15% less in winter.</p>'
    + fest
    + season_fish,
)

# ---------- Items
cats = {}
for id_ in D['items']:
    cats.setdefault(D['info'].get(id_, {}).get('cat', 'Item'), []).append(id_)
chips = '<div class="chips"><button class="chip on" data-cat="">All</button>'
chips += ''.join(f'<button class="chip" data-cat="{E(c)}">{E(c)} <small>{len(v)}</small></button>' for c, v in sorted(cats.items()))
chips += '</div>'
body = ''
for id_, it in D['items'].items():
    inf = D['info'].get(id_, {})
    cat = inf.get('cat', 'Item')
    val = inf.get('value') or (money(it.get('p')) if it.get('p') else '')
    b = f'<p>{E(inf.get("what") or it.get("desc", ""))}</p>'
    if inf.get('help'):
        b += f'<p><b>Why it helps:</b> {E(inf["help"])}</p>'
    if inf.get('where'):
        b += f'<p><b>Where / how:</b> {E(inf["where"])}</p>'
    if val:
        b += f'<p><b>Value:</b> {E(val)}</p>'
    body += card(it['name'], b, img=icon(id_, 'ic big'), tags=tag(cat, inf.get('col', '#a397c4')), cat=cat)
sec(
    'items',
    'Every item',
    'Items',
    chips + f'<div class="grid">{body}</div>',
    f'All {len(D["items"])} items in the game. Filter by type, or use the search box.',
)

strains = table(
    ['Strain', 'Seed cost', 'Street price', 'Grow days', 'Unlocks'],
    [
        [
            icon('seed_' + k) + ' <b>' + E(s['name']) + '</b>',
            money(s['seed']),
            'Raw (process it)' if s.get('hard') else money(s['base']),
            s['days'],
            chap(D['unl'].get(k)),
        ]
        for k, s in D['strains'].items()
    ],
)
recipe = lambda r: ', '.join(f'{n}× {D["items"].get(i, {}).get("name", i)}' for i, n in r)
hard = table(
    ['Product', 'Street price', 'Recipe (per batch)', 'Makes', 'Overdose risk', 'Unlocks'],
    [
        [
            icon('hd_' + k) + ' <b>' + E(h['name']) + '</b>',
            money(h['base']),
            E(recipe(h['recipe'])),
            h['make'],
            f'{h["od"] * 100:.1f}% per sale',
            chap(D['unl'].get(k)),
        ]
        for k, h in D['hard'].items()
    ],
)
sec(
    'grow',
    'Growing and products',
    'Items',
    guide('Growing')
    + strains
    + '<h3>Hard product</h3><p>Hard product is made on a lab bench: Sly\'s back room, or your own lab at the Trap House or Warehouse. '
    'Each one needs a Chemist level. Carry Narcan and test strips.</p>'
    + hard,
)

LEGENDS = ('kingfish', 'marlin', 'sturgeon', 'coelacanth')


def fish_row(f):
    kind = tag('Legend', '#ffcf6a') if f['id'] in LEGENDS else tag('Exotic', '#c08aff') if f.get('exotic') else ''
    when = [
        'Night only' if f.get('night') else '',
        'Day only' if f.get('day') else '',
        'Rain only' if f.get('rain') else '',
        f'Angler {f["minLv"]}+' if f.get('minLv') else '',
    ]
    return [
        icon('fish_' + f['id']) + ' <b>' + E(f['name']) + '</b> ' + kind,
        money(f['p']),
        '★' * f['diff'],
        ', '.join(p.title() for p in f.get('pool', [])),
        ' · '.join(x for x in when if x) or 'Any time',
    ]


fish = table(['Fish', 'Sells for', 'Difficulty', 'Where', 'When'], [fish_row(f) for f in sorted(D['fish'], key=lambda f: f['p'])])
rods = table(
    ['Rod', 'Biggest fish', 'Line strength', 'Catch bar', 'Rare fish luck', 'Price', 'Needs'],
    [
        [
            f'<b>{E(r["name"])}</b>',
            '★' * r['tier'],
            f'×{r["line"]}',
            f'+{r["bar"]}',
            f'×{r["luck"]}',
            money(r['cost']) if r.get('cost') else E(r.get('src', 'Starting rod')),
            (f'Angler {r["req"]}' if r.get('req') else '—') + (', ' + req_txt(r['cross']) if r.get('cross') else ''),
        ]
        for r in D['rods']
    ],
)
bait = table(
    ['Bait', 'Good for'],
    [['<b>Worms</b>', 'Small and river fish'], ['<b>Shrimp</b>', 'Mid-size fish'], ['<b>Squid</b>', 'Big fish and legends']],
)
sec(
    'fishing',
    'Fishing',
    'Items',
    guide('Fishing')
    + '<p class="k">Fish are clean money at Sterling\'s, and he pays triple for his daily pick. Hot spots (sparkles) double rare bites. '
    'Crab pots catch crabs, lobsters and crayfish overnight.</p>'
    + fish
    + f'<div class="cols"><div><h3>Rods</h3>{rods}</div><div><h3>Bait</h3>{bait}</div></div>',
)


def ingredients(m):
    n = m['need']
    parts = [
        'any fish' if n.get('fish') else '',
        'crab, lobster or crayfish' if n.get('shell') else '',
        f'{n["groceries"]} groceries' if n.get('groceries') else '',
    ]
    return ', '.join(x for x in parts if x)


meals = table(
    ['Meal', 'Energy', 'Bonus', 'Ingredients'],
    [[icon(k) + ' <b>' + E(m['name']) + '</b>', f'+{m["energy"]}', E(m['desc']), ingredients(m)] for k, m in D['meals'].items()],
)
groceries = money(dict(D['deliv']).get('groceries'))
sec(
    'cooking',
    'Cooking',
    'Items',
    guide('Cooking')
    + f'<p class="k">Groceries are {groceries} at Boone\'s. Family dinner (3 groceries and any fish, cooked at the family house from 5pm to 9pm) '
    'raises your family bond more than eating out. Every dish is a short heat game.</p>'
    + meals,
)

sec(
    'gear',
    'Gear upgrades',
    'Items',
    table(
        ['Upgrade', 'Tier', 'What it does', 'Price', 'Needs'],
        [[f'<b>{E(x["name"])}</b>', x['lv'], E(x['d']), money(x['cost']), req_txt(x.get('req'))] for x in D['gear']],
    ),
)
sec(
    'props',
    'Properties',
    'Items',
    table(
        ['Property', 'Price', 'What you get'],
        [[f'<b>{E(p["name"])}</b>', money(p['cost']), E(p['d'])] for p in D['props'].values()],
    ),
    'Bought with clean money. Each one is a safe place to sleep and store things, and most have room to grow.',
)
sec(
    'weapons',
    'Weapons',
    'Items',
    table(
        ['Weapon', 'Fight power', 'Notes'],
        [[icon(k) + ' <b>' + E(w['name']) + '</b>', w['power'], E(w['d'])] for k, w in D['weapons'].items()],
    ),
)
marks = ', '.join(f'{m["name"]}s at Thief {m["lv"]}' for m in D['marks'].values())
sec(
    'loot',
    'Stolen goods',
    'Items',
    table(['Item', 'Street value'], [[icon(k) + ' <b>' + E(v[0]) + '</b>', money(v[1])] for k, v in D['loot'].items()]),
    f'From pickpocketing ({marks}), car break-ins (Thief 3 and a lockpick, at night) and Hillcrest burglary '
    '(Thief 5 and a crowbar, 10pm to 2am). Sly pays 70% in dirty cash. Logan pays 40% in clean.',
)
sec(
    'trinkets',
    'Trinkets',
    'Items',
    table(
        ['Trinket', 'Effect', 'How to get it'],
        [[icon(k) + ' <b>' + E(t['name']) + '</b>', E(t['d']), E(t.get('src', ''))] for k, t in D['trinkets'].items()],
    ),
    'Equip up to 3 at a time in the wardrobe (C).',
)

PERK_TXT = {
    'price': '+{}% sale prices',
    'wage': 'Crew wages cost {}% less',
    'run': 'Running drains {}% less energy',
    'heat': 'Heat cools {}% faster',
}


def wear_row(k, w):
    perk = ', '.join(PERK_TXT[p].format(round(v * 100)) for p, v in (w.get('perk') or {}).items())
    price = money(w['p']) if w.get('p') else (w['crate'].title() + ' crate' if w.get('crate') else 'Starter')
    return [icon(k) + ' <b>' + E(w['name']) + '</b>', E(w['slot']).title(), w.get('style', 0), price, perk or '—']


sec(
    'wear',
    'Clothing and drip',
    'Items',
    table(['Piece', 'Slot', 'Drip', 'Price', 'While worn'], [wear_row(k, w) for k, w in D['wear'].items()]),
    'Drip is the style score of everything you wear, plus your trinkets and your car. 6 drip or more gets you through the Hillcrest gate, '
    'and drip adds up to 15% to sale prices. Clothes from crates do more the rarer they are: each Epic piece adds 2% to sale prices while worn, '
    'and each Legendary piece has its own perk.',
)
sec(
    'furn',
    'Furniture and comfort',
    'Items',
    guide('Decorating')
    + '<p class="k">Sleeping in a place of your own with 10 or more comfort leaves you Rested the next day: +10% XP and 15% lower energy costs.</p>'
    + table(
        ['Piece', 'Comfort', 'Price', 'Notes'],
        [[icon(k) + ' <b>' + E(f['name']) + '</b>', f'+{f["cf"]}', money(f['c']), E(f['d'])] for k, f in D['furn'].items()],
    ),
)

# ---------- Life
CAR_COLORS = {'Street': '#a397c4', 'Sport': '#f15b64', 'Exotic': '#ffcf6a', 'Collector': '#c08aff', 'Hypercar': '#4ad6ff'}


def car_card(c):
    facts = f'<b>{money(c["cost"])}</b> clean · speed ×{c["spd"]}'
    if c['drip']:
        facts += f' · +{c["drip"]} drip'
    if c.get('armor'):
        facts += ' · armored'
    body = f'<p>{E(c["d"])}</p><p>{facts}</p><p class="k">Needs: {E(c["reqTxt"])}</p>'
    return card(c['name'], body, img=f'<img class="car" src="{c["pic"]}" alt="">', tags=tag(c['cls'], CAR_COLORS[c['cls']]))


dez, val = D['racers']['dez'], D['racers']['val']
pots = lambda r: ', '.join(money(b) for b in r['bets'])
races = table(
    ['Racer', 'Where and when', 'Pots', 'Race'],
    [
        [f'<b>{E(dez["name"])}</b>', f'{E(dez["where"])} in the Flats, 9pm to 2am', pots(dez), '4 shifts'],
        [f'<b>{E(val["name"])}</b>', f'{E(val["where"])} in Hillcrest, 10pm to 3am', pots(val), '5 shifts. Needs a car with speed ×2.5 or more'],
    ],
)
sec(
    'cars',
    'Cars and racing',
    'Life',
    guide('Cars and racing')
    + f'<div class="grid">{"".join(car_card(c) for c in D["cars"])}</div>'
    + f'<h3>Racing</h3>{races}<p class="k">Faster cars get a wider shift window. Wins count toward unlocking exotics.</p>',
)
crew = table(
    ['Role', 'Base wage', 'Needs', 'What they do'],
    [[f'<b>{E(r["name"])}</b>', money(r['wage']) + ' a day', req_txt(r['req']), E(r['d'])] for r in D['crew'].values()],
)
sec(
    'crew',
    'Crew',
    'Life',
    guide('Crew')
    + '<p class="k">Crew size is 1 plus your rank. Wages go up 50% with each rank and come out of dirty cash. A $200 bonus raises loyalty.</p>'
    + crew,
)

APP_TXT = {
    'Messages': 'Your texts and alerts.',
    'Map': 'The town map, with your current goal marked.',
    'Calendar': 'Seasons, festivals, court dates and earnings days.',
    'Bank': 'Clean savings: 0.1% interest a day, safe from busts. The offshore account opens here later in the story.',
    'Crew': 'Hire and manage your workers.',
    'Garage': 'Buy cars and pick the one you drive.',
    'Lawyer': 'Your open case, your trial odds and what each choice costs.',
    'DropBox': 'Supplies delivered the next morning for a 25% fee.',
    'Stocks': 'Prices from anywhere. Trading from the phone needs the Encrypted phone and Player Lv 3; otherwise trade at Adel\'s Exchange.',
    'Memories': 'Replay the cutscenes you have unlocked.',
    'Paws': 'Pets you can adopt today.',
    'Errands': 'Delivery, bills, your regulars, rideshare and big orders.',
    'Guide': 'How everything works: the same Guide as the pause menu\'s Help.',
}
PHONES = ['Any phone', 'Burner phone', 'Encrypted phone']
apps = table(
    ['App', 'Needs', 'What it does'],
    [[f'<b>{E(a["name"])}</b>', PHONES[a['need']], E(APP_TXT.get(a['name'], ''))] for a in D['apps']],
)
sec('phone', 'Phone apps', 'Life', guide('Phone') + apps, f'{len(D["apps"])} apps. Better phones from Logan\'s add more.')

B = D['bal']
severity = table(
    ['What adds to severity', 'Adds'],
    [
        ['Base charge', '+1'],
        ['Carrying hard product', '+2'],
        ['Weapon confiscated', '+1'],
        [f'Each prior conviction (up to +{B["priorsCap"]})', '+1'],
        ['Open warrant', '+2'],
        ['On probation', '+2'],
        ['Unpaid court debt', '+1'],
        ['Busted again before court', 'Stacks on the open case'],
    ],
)
fine, law = B['finePerSev'], B['lawyerPerSev']
costs = table(
    ['Severity', 'Marisol (clean cash)', 'Marisol (on credit)', 'Fine if you plead', 'Fine if you lose at trial', 'Losing at trial also means'],
    [
        [n, money(law * n), money(law * 1.25 * n), money(fine * n), money(fine * 2 * n), '2 days in county' if n >= 4 else 'Community service']
        for n in range(1, 8)
    ],
)
sec(
    'court',
    'Heat, busts and court',
    'Life',
    guide('Heat and cops')
    + '<h3>Busts and court</h3>'
    + guide('Busts and court')
    + f'<div class="cols"><div><h3>Severity (1 to 7)</h3>{severity}</div><div><h3>Costs</h3>{costs}</div></div>'
    '<p class="k">Priors only go up when you are found guilty. Savings in the bank are safe from busts but can be taken to pay fines. '
    'The lucky ring adds 5% to trial odds.</p>',
    'Heat is the one law meter. Your record sets how low it can drop.',
)

# ---------- Money
STOCK_UNLOCK = ['Start', 'Player 1', 'Player 2', 'Player 3', 'Player 5']
stocks = table(
    ['Ticker', 'Company', 'Sector', 'Dividend', 'Unlocks'],
    [
        [
            f'<b>{E(s["s"])}</b>',
            E(s['n']),
            E(s['sec']),
            f'{s["div"] * 100:.1f}% a year' if s.get('div') else '—',
            STOCK_UNLOCK[min(4, s.get('tier', 0))],
        ]
        for s in D['stocks']
    ],
)
sec(
    'stocks',
    'Stock market',
    'Money',
    stocks,
    f'{len(D["stocks"])} tickers, buy and sell only. Trade at Adel\'s Exchange on weekdays from 9:30am to 4pm, with clean cash. '
    'Prices move through the day, with overnight news, sector swings, crashes, rallies and scheduled earnings (check the Calendar). '
    'Dividends pay every Monday. Your Player level unlocks the riskier tickers.',
)

CASINO = [
    (
        'Blackjack',
        'Two-deck shoe, dealer stands on all 17s, blackjack pays 3:2. Play up to 3 hands at once. Double after split, split up to 4 hands, '
        'insurance. Player Lv 3 shows the Hi-Lo count. The pit boss notices wild bet spreads.',
    ),
    (
        'Roulette',
        'American wheel (0 and 00). Straight ups, splits, streets, corners, six lines, dozens, columns and even-money bets. Table max $5,000.',
    ),
    (
        'Crapless craps',
        'A 7 on the come-out wins and no number loses. Pass and come bets with up to 5× odds, place bets on every number, field, hardways, props. '
        'The Fire Bet pays 24×, 249× or 999× for making 4, 5 or 6 different points.',
    ),
    (
        'Tidewater Riches slots',
        '5 reels, 20 lines, $1 to $25 a line. Wilds on reels 2 to 4. Three or more stars: 10 free spins at 3×. Crowns pay anywhere: '
        '3, 4 or 5 crowns pay 10×, 100× or 2,000× your line bet. Five crowns at max bet win the progressive jackpot '
        '(starts at $25,000 and grows with every spin).',
    ),
    (
        'Dirt Dog Link slots',
        '5 reels, 243 ways, $25 to $500 a spin. Six or more golden paw coins start Hold &amp; Spin: coins lock, you get 3 respins and every '
        'new coin resets them to 3. Coins carry cash or the MINI (10× bet) and MINOR (25× bet) jackpots, and rarely the MAJOR. Fill all 15 '
        'spots for the GRAND. MAJOR and GRAND are progressives (they start at $50,000 and $250,000 at max bet; smaller bets win their share). '
        'Three bowls on reels 2 to 4: 6 free games on richer reels.',
    ),
]
used_topics.add('Casino')  # the cards below say the same and more
sec(
    'casino',
    'Tidewater Casino',
    'Money',
    f'<div class="grid">{"".join(card(t, f"<p>{d}</p>") for t, d in CASINO)}</div>'
    '<p class="k">Play takes time: every hand, spin and roll moves the clock (a couple of minutes a blackjack hand, less for a slot spin), and so does cashing out. '
    'The floor closes at 2am, and a player still at the tables passes out like anywhere else. Player levels earn comps every morning.</p>',
    'Three tables and two slot machines. Buy chips at the cashier cage. Every game runs on real odds and a true random shuffle or spin. '
    'Chips bought with dirty cash cash out clean at the cage, up to a daily limit.',
)

def ach_row(a):
    """Each tier next to what it pays. Path achievements have one line of tiers and three rewards."""
    if len(a['tiers']) == len(a['rw']):
        steps = ''.join(f'<li><b>{E(t)}</b> {E(r)}</li>' for t, r in zip(a['tiers'], a['rw']))
    else:
        steps = f'<li>{E(" / ".join(a["tiers"]))}</li>' + ''.join(f'<li>{E(r)}</li>' for r in a['rw'])
    return [f'<b>{E(a["name"])}</b>', E(a['d']), f'<ul class="perks">{steps}</ul>']


ach = table(['Achievement', 'Tracks', 'Tiers and what each pays'], [ach_row(a) for a in D['ach']])
C = D['crates']
pct = lambda x: f'{x:g}%'
crates = table(
    ['Crate', 'Chance of an item', 'Item rarity (common / rare / epic / legendary)', 'A duplicate item pays', 'Sly sells a missing item for'],
    [
        [tag(r.title() + ' crate', col), pct(C['item'][r] * 100), ' / '.join(pct(x) for x in C['odds'][r]), f'{C["dupe"][r]} Cred', f'{C["buy"][r]} Cred']
        for r, col in [('common', '#a397c4'), ('rare', '#4ad6ff'), ('epic', '#c08aff'), ('legendary', '#ffcf6a')]
    ],
)
sec(
    'achievements',
    'Achievements and crates',
    'Money',
    ach
    + '<h3>Crates and Cred</h3><p>There is one crate per rarity. Opening one gives an item or dirty cash. The item can be rarer than '
    'its crate. The last two columns are for an item of that rarity.</p>'
    + crates,
    f'One list of {len(D["ach"])} long-term goals, in the Journal under Rewards. Every tier pays out the moment you reach it. '
    'Cred is the reward currency: spend it at Sly\'s on trinkets, tools and the crate items you are missing.',
)

# "How to play": every Guide topic that no section above used, so a new topic in the game shows up here by itself.
rest = [e[0] for e in D['guide'] if e[0] not in used_topics]
how = ''.join(f'<details class="guide" data-u><summary>{E(t)}</summary>{GUIDE[t]}</details>' for t in rest)
how_sec = ('how', 'How to play', 'Basics', f'<section id="how" data-sec><h2>How to play</h2><p class="lead">From the in-game Guide (pause menu → Help, or the Guide app on the phone). Tap a topic to open it.</p>{how}</section>')
sections.insert(1, how_sec)

# ---------- build the page
groups = []
for id_, t, gname, _ in sections:
    if not groups or groups[-1][0] != gname:
        groups.append((gname, []))
    groups[-1][1].append((id_, t))
nav = ''.join(
    f'<p>{E(g)}</p>' + ''.join(f'<a href="#{i}">{E(t)}</a>' for i, t in items) for g, items in groups
)
jump = ''.join(
    f'<optgroup label="{E(g)}">' + ''.join(f'<option value="{i}">{E(t)}</option>' for i, t in items) + '</optgroup>'
    for g, items in groups
)
counts = [
    (len(D['items']), 'items'),
    (len(D['fish']), 'fish'),
    (len(D['cars']), 'cars'),
    (len(D['story']), 'story chapters'),
    (len(D['side']), 'side stories'),
    (len(D['skills']), 'skills'),
    (len(D['ach']), 'achievements'),
]
read = lambda name: open(os.path.join(PAGES, name)).read().strip()
fill = {
    '{{SITE_CSS}}': read('site.css'),
    '{{HEADER}}': read('header.html').replace('data-page="wiki"', 'data-page="wiki" aria-current="page"'),
    '{{NAV}}': nav,
    '{{JUMP}}': jump,
    '{{MAIN}}': ''.join(h for *_, h in sections),
    '{{COUNTS}}': ' · '.join(f'{n} {what}' for n, what in counts),
}
page = open(os.path.join(HERE, 'tpl.html')).read()
for k, v in fill.items():
    page = page.replace(k, v)
open(os.path.join(HERE, '..', '..', 'wiki', 'index.html'), 'w').write(page)
print('ok', len(page), 'bytes,', len(sections), 'sections')
