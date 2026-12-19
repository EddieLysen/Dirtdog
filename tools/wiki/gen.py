import json, html, re, os
HERE=os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE,'data.json')))
E = lambda x: html.escape(str(x if x is not None else ''))
money = lambda n: '${:,.0f}'.format(n) if isinstance(n, (int, float)) else ''
SK = {k: v['name'] for k, v in D['skills'].items()}
def req_txt(r):
    if not r: return 'None'
    if isinstance(r, list): return f"{SK.get(r[0], r[0])} {r[1]}"
    return ', '.join(f"{SK.get(k, k)} {v}" for k, v in r.items())
def icon(id_, cls='ic'):
    u = D['icons'].get(id_)
    return f'<img class="{cls}" src="{u}" alt="">' if u else ''
def chap(u): return f"Chapter {u[0]+1}" if u else 'Start'

sections = []  # (id, title, group, html)
def sec(id_, title, group, body, intro=''):
    sections.append((id_, title, group, f'<section id="{id_}" data-sec><h2>{E(title)}</h2>{f"<p class=lead>{intro}</p>" if intro else ""}{body}</section>'))
def card(title, body, img='', tags='', search=''):
    s = E((title + ' ' + re.sub('<[^>]+>', ' ', body) + ' ' + search).lower())
    return f'<div class="card" data-s="{s}">{img}<div class="cb"><h3>{E(title)}</h3>{tags}{body}</div></div>'
def table(head, rows):
    h = ''.join(f'<th>{x}</th>' for x in head)
    r = ''.join('<tr data-s="{}">{}</tr>'.format(E(re.sub('<[^>]+>', ' ', ' '.join(map(str, row))).lower()), ''.join(f'<td>{c}</td>' for c in row)) for row in rows)
    return f'<div class="tw"><table><thead><tr>{h}</tr></thead><tbody>{r}</tbody></table></div>'
def tag(t, c='#7a5a3a'): return f'<span class="tag" style="--c:{c}">{E(t)}</span>'

# ---------- Getting started (from in-game guide)
g = D['guide']
start_keys = ['Controls', 'Your first week']
body = ''.join(f'<div class="guide"><h3>{E(t)}</h3>{h}</div>' for t, h in g if t in start_keys)
sec('start', 'Getting started', 'Basics', body, 'Everything a new player needs for the first few days in Port Paloma.')
body = ''.join(f'<details class="guide" data-s="{E(re.sub("<[^>]+>"," ",h).lower()+" "+t.lower())}"><summary>{E(t)}</summary>{h}</details>' for t, h in g if t not in start_keys)
sec('guide', 'How everything works', 'Basics', body, 'The full in-game guide (pause menu → Help, or the Guide app on the phone). Tap a topic to open it.')

# ---------- Skills
rows = ''
for k, s in D['skills'].items():
    perks = ''.join(f'<li><b>Lv {l}</b> {E(t)}</li>' for l, t in D['perks'].get(k, []))
    rows += card(s['name'], f'<ul class="perks">{perks}</ul>', tags=tag('Skill', '#5a7ac0'))
caps = ''.join(f'<li>Going past <b>Lv {L-1}</b> needs every other skill at <b>Lv {o}</b> and <b>Chapter {c+1}</b>.</li>' for L, o, c in D['caps'])
xpl = table(['Level'] + [str(i) for i in range(1, 11)], [['XP needed'] + [f"{x:,}" for x in D['xpl'][1:11]]])
ranks = table(['Rank', 'Rep needed'], [[E(n), f"{r:,}"] for r, n in D['ranks']])
sec('skills', 'Skills and perks', 'Basics', f'<div class="grid2">{rows}</div><h3>Skill caps (no one-trick builds)</h3><ul>{caps}</ul><p class="k">XP keeps banking while a skill is capped, so nothing is wasted. Chemist is exempt until White Line unlocks.</p><h3>XP per level</h3>{xpl}<h3>Street ranks</h3>{ranks}<p class="k">Rank raises your sale prices (+8% each), crew size and unlocks.</p>')

# ---------- Story & side stories
def prod_tag(c): return f'<p>{tag("New product: "+c["prod"],"#5aa848")}</p>' if c['prod'] else ''
body = ''
for i, c in enumerate(D['story']):
    steps = ''.join(f'<li><b>{E(s["t"])}</b> · {E(s["d"])}</li>' for s in c['steps'])
    body += f'<div class="card wide" data-s="{E((c["t"]+" "+c["intro"]).lower())}"><div class="cb"><h3>Chapter {i+1} · {E(c["t"])}</h3><p>{E(c["intro"])}</p>{prod_tag(c)}<details class="spoil"><summary>Show the steps (spoilers)</summary><ol>{steps}</ol></details></div></div>'
sec('story', 'Story chapters', 'Story', body, 'Seven chapters, from the alley to the house at the end of Fifth Street. Each chapter unlocks new products, districts and gear.')
body = ''
for q in D['side']:
    steps = ''.join(f'<li><b>{E(s["t"])}</b> · {E(s["d"])}</li>' for s in q['steps'])
    body += f'<div class="card wide" data-s="{E((q["t"]+" "+str(q.get("need",""))+" "+str(q.get("rw",""))).lower())}"><div class="cb"><h3>{E(q["t"])}</h3><p>{tag("Unlocks: "+str(q.get("need") or "Start"),"#8a6a3a")} {tag("Reward: "+str(q.get("rw") or ""),"#3a8a5a")}</p><details class="spoil"><summary>Show the steps (spoilers)</summary><ol>{steps}</ol></details></div></div>'
sec('side', 'Side stories', 'Story', body)
fam = ''.join(card(m['t'], f'<p>{E(m["d"])}</p>', tags=tag('With ' + ' & '.join(w.title() for w in m['who']), '#c0507a')) for m in D['famM'])
keeps = ', '.join(f"{D['items'][i]['name']} at {t} bond" for t, i in D['keepsakes'])
sec('family', 'Family: Jenn and Nathan', 'Story', f'<p>Visit the house at the south end of Fifth Street. Dinner at 7 raises your family bond; missing days lowers it. Take them out on outings from the family menu (they follow you around town until 9pm). Keepsakes: {E(keeps)}.</p><div class="grid2">{fam}</div>')

# ---------- People
ppl = ''.join(card(c['name'], f'<p>{E(c.get("spot") or "")}</p>', img=f'<img class="por" src="{c["por"]}" alt="">') for c in D['contacts'])
ppl += ''.join(card(n, '<p>' + {'Jenn': 'Your wife. Keeps the porch light on.', 'Nathan': 'Your son. Science fair champion in the making.', 'Nicky Snorlax': 'Owns Golden Coast Resorts on paper and half the county off paper. Never gets up. Never needs to.', 'Candy': 'Works the corner by the Seaview Motel at night.', 'Rex': 'Candy\'s "manager". Harbor at night.', 'Kane': 'Boss of the Vipers in the Flats.', 'Dez': 'Street racer. Flats loop, 9pm to 2am.', 'Valentina': 'Runs the Midnight Run in Hillcrest, 10pm to 3am.'}[n] + '</p>', img=f'<img class="por" src="{u}" alt="">') for n, u in D['fam'].items())
sec('people', 'People of Port Paloma', 'World', f'<div class="grid3">{ppl}</div>')
dist = table(['District', 'Vibe', 'Buyer prices', 'Cop presence'], [[f'<b style="color:{d["col"]}">{E(d["name"])}</b>', E(d['sub']), f"×{d['buy']}", f"×{d['cop']}"] for d in D['districts']])
gates = ''.join(f'<li><b>{E(v["name"])}</b>: {E(v["need"])}</li>' for v in D['gates'].values())
sec('map', 'Districts and gates', 'World', dist + f'<h3>Locked areas</h3><ul>{gates}</ul>')
fest = table(['Festival', 'When', 'What happens'], [[f'<b>{E(f["n"])}</b>', f"{['Spring','Summer','Fall','Winter'][f['s']]} {f['d']}", E(f['t'])] for f in D['fest']])
sec('seasons', 'Seasons and festivals', 'World', '<p>Each season is 20 days. Spring is rainy (free watering outdoors). Summer brings tourists: pickpocketing pays 15% more. Winter: outdoor plants grow on only about half their watered days, and pickpocketing pays 15% less. Each season has favourite fish that bite far more often (spring: perch, bass, trout; summer: tuna, mackerel, sardine, anchovy, marlin, swordfish, shark; fall: salmon, trout, sturgeon, catfish; winter: herring, halibut, eel, squid).</p>' + fest)

# ---------- Items
cats = {}
for id_, it in D['items'].items():
    inf = D['info'].get(id_, {})
    cats.setdefault(inf.get('cat', 'Item'), []).append(id_)
chips = '<div class="chips"><button class="chip on" data-cat="">All</button>' + ''.join(f'<button class="chip" data-cat="{E(c)}">{E(c)} <small>{len(v)}</small></button>' for c, v in sorted(cats.items())) + '</div>'
body = ''
for id_, it in D['items'].items():
    inf = D['info'].get(id_, {})
    val = inf.get('value') or (money(it.get('p')) if it.get('p') else '')
    b = f'<p>{E(inf.get("what") or it.get("desc",""))}</p>'
    if inf.get('help'): b += f'<p><b>Why it helps:</b> {E(inf["help"])}</p>'
    if inf.get('where'): b += f'<p><b>Where / how:</b> {E(inf["where"])}</p>'
    if val: b += f'<p><b>Value:</b> {E(val)}</p>'
    body += f'<div class="card item" data-cat="{E(inf.get("cat","Item"))}" data-s="{E((it["name"]+" "+inf.get("cat","")+" "+re.sub("<[^>]+>"," ",b)).lower())}">{icon(id_,"ic big")}<div class="cb"><h3>{E(it["name"])}</h3>{tag(inf.get("cat","Item"),inf.get("col","#7a5a3a"))}{b}</div></div>'
sec('items', 'Every item', 'Items', chips + f'<div class="grid2" id="itemgrid">{body}</div>', f'All {len(D["items"])} items in the game. Filter by type or use the search box.')

# ---------- Growing & products
st = table(['Strain', 'Seed cost', 'Street price', 'Grow days', 'Unlocks'], [[icon('seed_'+k)+' <b>'+E(s['name'])+'</b>', money(s['seed']), money(s['base']) if not s.get('hard') else 'Raw (process it)', s['days'], chap(D['unl'].get(k))] for k, s in D['strains'].items()])
def recipe(r): return ', '.join(f"{n}× {D['items'].get(i,{}).get('name',i)}" for i, n in r)
hd = table(['Product', 'Street price', 'Recipe (per batch)', 'Makes', 'Overdose risk', 'Unlocks'], [[icon('hd_'+k)+' <b>'+E(h['name'])+'</b>', money(h['base']), E(recipe(h['recipe'])), h['make'], f"{h['od']*100:.1f}% per sale", chap(D['unl'].get(k))] for k, h in D['hard'].items()])
sec('grow', 'Growing and products', 'Items', '<p>Plants only grow on days they are watered. Rain waters outdoor spots. Indoor grows (apartments, properties) never get rained on but never get raided either.</p>' + st + '<h3>Hard product</h3><p>Hard product is made on a lab bench (Sly\'s back room, or your own lab at the Trap House or Warehouse). Each needs a Chemist level. Carry Narcan and test strips.</p>' + hd)

# ---------- Fishing
def where(f): return ', '.join(p.title() for p in f.get('pool', []))
def when(f): return ' · '.join(x for x in ['Night only' if f.get('night') else '', 'Day only' if f.get('day') else '', 'Rain only' if f.get('rain') else '', f"Angler {f['minLv']}+" if f.get('minLv') else ''] if x) or 'Any time'
fishrows = [[icon('fish_'+f['id'])+' <b>'+E(f['name'])+'</b>'+(' '+tag('Legend','#c040e0') if f['id'] in ('kingfish','marlin','sturgeon','coelacanth') else ' '+tag('Exotic','#7a5ad0') if f.get('exotic') else ''), money(f['p']), '★'*f['diff'], where(f), when(f)] for f in sorted(D['fish'], key=lambda f: f['p'])]
rods = table(['Rod', 'Biggest fish', 'Line strength', 'Catch bar', 'Rare fish luck', 'Price', 'Needs'], [[E(r['name']), '★'*r['tier'], f"×{r['line']}", f"+{r['bar']}", f"×{r['luck']}", money(r.get('cost')) if r.get('cost') else E(r.get('src', 'Starting rod')), (f"Angler {r['req']}" if r.get('req') else '—') + (', ' + req_txt(r.get('cross')) if r.get('cross') else '')] for r in D['rods']])
sec('fishing', 'Fishing', 'Items', '<p>Hold the rod near water and press E. When it bites, keep the fish inside the green catch bar. Fish are rated ★1–★7: the nicer the fish, the smaller your bar, the faster it runs and the faster your progress drains. Your rod decides the biggest fish you can hook. From ★4 up, watch the line-tension meter under the bar and let go when it flashes red, or the line snaps. Fish are clean money at Sterling\'s, and he pays triple for his daily pick. Hot spots (sparkles) double rare bites. Crab pots catch crabs, lobsters and crayfish overnight.</p>' + table(['Fish', 'Sells for', 'Difficulty', 'Where', 'When'], fishrows) + '<h3>Rods</h3>' + rods + '<h3>Bait</h3><ul><li><b>Worms</b> · small and river fish</li><li><b>Shrimp</b> · mid-size fish</li><li><b>Squid</b> · big fish and legends</li></ul>')

# ---------- Gear, props, weapons, wear, furniture, trinkets, loot
PERK_TXT = {'price': '+{}% sale prices', 'wage': 'Crew wages cost {}% less', 'run': 'Running drains {}% less energy', 'heat': 'Heat cools {}% faster'}
def wear_perk(w):
    return ', '.join(PERK_TXT[k].format(round(v * 100)) for k, v in (w.get('perk') or {}).items())
sec('gear', 'Gear upgrades', 'Items', table(['Upgrade', 'Tier', 'What it does', 'Price', 'Needs'], [[f'<b>{E(x["name"])}</b>', x['lv'], E(x['d']), money(x['cost']), req_txt(x.get('req'))] for x in D['gear']]))
sec('props', 'Properties', 'Items', '<p>Bought with clean money. Each one is a safe place to sleep, store stuff and (most of them) grow.</p>' + table(['Property', 'Price', 'What you get'], [[f'<b>{E(p["name"])}</b>', money(p['cost']), E(p['d'])] for p in D['props'].values()]))
sec('weapons', 'Weapons', 'Items', table(['Weapon', 'Fight power', 'Notes'], [[icon(k)+' <b>'+E(w['name'])+'</b>', w['power'], E(w['d'])] for k, w in D['weapons'].items()]))
sec('loot', 'Stolen goods', 'Items', '<p>From pickpocketing (Thief Lv 0/2/4 for locals, tourists, businessmen), car break-ins (Thief 3 + lockpick, at night) and Hillcrest burglary (Thief 5 + crowbar, 10pm–2am). Sly pays 70% dirty; Logan pays 40% clean.</p>' + table(['Item', 'Street value'], [[icon(k)+' '+E(v[0]), money(v[1])] for k, v in D['loot'].items()]))
sec('trinkets', 'Trinkets', 'Items', '<p>You can equip 3 at a time from the wardrobe (C).</p>' + table(['Trinket', 'Effect', 'How to get it'], [[icon(k)+' <b>'+E(t['name'])+'</b>', E(t['d']), E(t.get('src', ''))] for k, t in D['trinkets'].items()]))
sec('wear', 'Clothing and drip', 'Items', '<p>Drip is the style score of everything you wear (plus trinkets and your car). 6+ drip gets you through the Hillcrest gate, and drip adds up to +15% to sale prices. Clothes from crates do more the rarer they are: Epic pieces add +2% to sale prices each while worn (on top of the drip bonus), and each Legendary piece has its own perk.</p>' + table(['Piece', 'Slot', 'Drip', 'Price', 'While worn'], [[icon(k)+' '+E(w['name']), E(w['slot']).title(), w.get('style', 0), money(w['p']) if w.get('p') else (w['crate'].title()+' crate' if w.get('crate') else 'Starter'), wear_perk(w)] for k, w in D['wear'].items()]))
sec('furn', 'Furniture and comfort', 'Items', '<p>Buy on Logan\'s Furniture floor. Place inside places you sleep. Comfort at home raises family bond on days you come home. Sleep in a place of your own that has 10+ comfort, or with a family bond of 60+, and you wake up Rested: +10% XP and 15% lower energy costs for the day.</p>' + table(['Piece', 'Comfort', 'Price', 'Notes'], [[icon(k)+' <b>'+E(f['name'])+'</b>', f"+{f['cf']}", money(f['c']), E(f['d'])] for k, f in D['furn'].items()]))
meals = table(['Meal', 'Energy', 'Bonus', 'Ingredients'], [[icon(k)+' <b>'+E(m['name'])+'</b>', f"+{m['energy']}", E(m['desc']), ', '.join(x for x in [('any fish' if m['need'].get('fish') else ''), ('crab, lobster or crayfish' if m['need'].get('shell') else ''), (f"{m['need']['groceries']} groceries" if m['need'].get('groceries') else '')] if x)] for k, m in D['meals'].items()])
sec('cooking', 'Cooking', 'Items', '<p>Groceries are $8 at Boone\'s. Cook at a Kitchen stove (furniture) or at the family house, where you can also cook family dinner (3 groceries + any fish, 5pm–9pm) for a bigger bond boost than eating out. Every dish is a short heat game; a perfect cook makes an extra portion.</p>' + meals)

# ---------- Cars, crew, phone
cars = ''.join(card(c['name'], f'<p>{E(c["d"])}</p><p><b>{money(c["cost"])}</b> clean · speed ×{c["spd"]}' + (f' · +{c["drip"]} drip' if c['drip'] else '') + (' · armored' if c.get('armor') else '') + f'</p><p class="k">Needs: {E(c["reqTxt"])}</p>', img=f'<img class="car" src="{c["pic"]}" alt="">', tags=tag(c['cls'], {'Street': '#7a6a5a', 'Sport': '#c0402a', 'Exotic': '#d08a1a', 'Collector': '#7a7ac0', 'Hypercar': '#2a8a9a'}[c['cls']])) for c in D['cars'])
rc = D['racers']
races = f'<h3>Racing</h3><ul><li><b>{E(rc["dez"]["name"])}</b> · {E(rc["dez"]["where"])} in the Flats, 9pm–2am. Pots: ' + ', '.join(money(b) for b in rc['dez']['bets']) + f'. 4 shifts.</li><li><b>{E(rc["val"]["name"])}</b> · {E(rc["val"]["where"])} in Hillcrest, 10pm–3am. Pots: ' + ', '.join(money(b) for b in rc['val']['bets']) + '. 5 shifts, needs a car with speed ×2.5 or more.</li></ul><p class="k">Faster cars get a wider shift window. Wins count toward unlocking exotics.</p>'
sec('cars', 'Cars and racing', 'Life', '<p>Open the Garage app on your phone (P). Buy with clean money, press V on the street to drive. You can\'t deal, steal or fish from behind the wheel, and you can swap between owned cars any time.</p>' + f'<div class="grid2">{cars}</div>' + races)
crew = table(['Role', 'Base wage (+50% per rank)', 'Needs', 'What they do'], [[f'<b>{E(r["name"])}</b>', money(r['wage']) + '/day', req_txt(r['req']), E(r['d'])] for r in D['crew'].values()])
sec('crew', 'Crew', 'Life', '<p>Hire from the phone. Crew size is 1 + your rank. Wages come out of dirty cash each morning. Unpaid or low-loyalty crew skim, quit, or talk to the cops. A $200 bonus raises loyalty.</p>' + crew)
sec('phone', 'Phone apps', 'Life', '<ul><li><b>Messages, Map, Calendar, Garage, Lawyer, Memories, Guide, Journal</b> · any phone.</li><li><b>Bank</b> (Burner phone) · clean savings, 0.1% interest a day, safe from busts.</li><li><b>Crew</b> (Burner phone) · hire and manage workers.</li><li><b>DropBox</b> (Encrypted phone) · supplies delivered next morning, 25% fee.</li><li><b>Stocks</b> · prices anywhere; trading anywhere needs the Encrypted phone and Player Lv 3 (otherwise trade at Adel\'s Exchange).</li><li><b>Memories</b> · replay cutscenes you\'ve unlocked.</li></ul>')
sec('court', 'Busts, court and lawyers', 'Life', '<p>A bust takes your product, a chunk of dirty cash, stolen goods and illegal weapons, then sets a court date 4 days later. The <b>Lawyer</b> app on your phone shows your full breakdown, odds and options.</p><h3>Severity (1 to 7)</h3>' + table(['Factor', 'Adds'], [['Base charge', '+1'], ['Carrying hard product', '+2'], ['Weapon confiscated', '+1'], ['Each prior conviction (max +3)', '+1'], ['Open warrant', '+2'], ['On probation', '+2'], ['Unpaid court debt', '+1'], ['Busted again before court', 'stacks on the open case']]) + '<p class=k>Severity never goes above 7. Priors only go up when you are found guilty.</p><h3>Costs</h3>' + table(['Severity', 'Marisol (cash)', 'Marisol (credit)', 'Plead fine', 'Lost-trial fine', 'Lost trial also'], [[n, money(400*n), money(500*n), money(300*n), money(600*n), '2 days in county' if n >= 4 else 'Community service'] for n in range(1, 8)]) + '<h3>Trial odds</h3><p>Start at 25%. Marisol adds +40%. Each severity point above 1 takes off 7%, each prior takes off 4%, the lucky ring adds 5%. Odds always land between 5% and 85%.</p><h3>Court debt</h3><p>Fines come out of clean cash, then dirty, then savings. Anything left becomes <b>court debt</b>, and hiring Marisol on credit adds to it (she carries up to $6,000). Debt grows 2% a day, the court takes a quarter of your cash every morning until it is paid, and any bust while you owe gets +1 severity. Pay it down early from the Lawyer app.</p><h3>Court day choices</h3><ul><li><b>Plead guilty</b>: fine, 7 days probation (heat stays at 20+), +1 prior.</li><li><b>Trial</b>: walk free, or pay double plus +1 prior and community service (2 days in county at severity 4+).</li><li><b>Skip</b>: 7-day warrant, heat stays at 45+.</li></ul><p class=k>Savings in the bank are safe from busts but can be taken to pay fines. The Bulwark Armored SUV makes you un-bustable while driving.</p>')

# ---------- Money
stocks = table(['Ticker', 'Company', 'Sector', 'Dividend', 'Unlocks'], [[f'<b>{E(s["s"])}</b>', E(s['n']), E(s['sec']), f"{s.get('div',0)*100:.1f}%/yr" if s.get('div') else '—', ['Start', 'Player 1', 'Player 2', 'Player 3', 'Player 5'][min(4, s.get('tier', 0))]] for s in D['stocks']])
sec('stocks', 'Stock market', 'Money', '<p>Trade at Adel\'s Exchange on weekdays, 9:30am–4pm. Prices move during the day, with overnight news, sector swings, crashes, rallies and scheduled earnings (check the Calendar). Dividends pay every Monday. You buy and sell with clean cash; your Player level unlocks the riskier tickers.</p>' + stocks)
sec('casino', 'Tidewater Casino', 'Money', '''<div class="grid2">
<div class="card"><div class="cb"><h3>Blackjack</h3><p>Two-deck shoe, dealer stands on all 17s, blackjack pays 3:2. Play up to 3 hands at once. Double after split, split up to 4 hands, insurance. Player Lv 3 shows the Hi-Lo count. The pit boss notices wild bet spreads.</p></div></div>
<div class="card"><div class="cb"><h3>Roulette</h3><p>American wheel (0 and 00). Straight ups, splits, streets, corners, six lines, dozens, columns and even-money bets. Table max $5,000.</p></div></div>
<div class="card"><div class="cb"><h3>Crapless craps</h3><p>No craps on the come-out except 7 wins. Pass and come bets with up to 5× odds, place bets on every number, field, hardways, props. Fire Bet pays 24× / 249× / 999× for making 4 / 5 / 6 different points.</p></div></div>
<div class="card"><div class="cb"><h3>Tidewater Riches slots</h3><p>5 reels, 20 lines, $1–$25 a line. Wilds on reels 2–4. 3+ stars: 10 free spins at 3×. Crowns pay anywhere: 3/4/5 crowns pay 10×/100×/2,000× your line bet. Five crowns at max bet win the progressive jackpot (starts at $25,000 and grows with every spin).</p></div></div>
<div class="card"><div class="cb"><h3>Dirt Dog Link slots</h3><p>5 reels, 243 ways, $25–$500 a spin. Six or more golden paw coins start Hold &amp; Spin: coins lock, you get 3 respins and every new coin resets them to 3. Coins carry cash or the MINI (10× bet) and MINOR (25× bet) jackpots, and rarely the MAJOR. Fill all 15 spots for the GRAND. MAJOR and GRAND are progressives (start at $50,000 and $250,000 at max bet; smaller bets win their share). Three bowls on reels 2–4: 6 free games on richer reels.</p></div></div>
</div><p class="k">Dirty chips wash into clean money at the cage (up to a limit). Player levels earn comps every morning.</p>''')

# ---------- Achievements
ach = table(['Achievement', 'Tracks', 'Tiers', 'Rewards, tier by tier'], [[f'<b>{E(a["name"])}</b>', E(a['d']), ' / '.join(a['tiers']), '<br>'.join(E(r) for r in a['rw'])] for a in D['ach']])
sec('challenges', 'Achievements', 'Money', '<p>One list of long-term goals, in the Journal under Rewards. Every tier pays out the moment you reach it. Crates give an item or cash; an item you already have pays Cred instead, and Sly sells the crate items you are missing for Cred.</p>' + ach)
cs = ', '.join(n for _, n in D['cs'])
sec('cutscenes', 'Cutscenes', 'Story', f'<p>Big moments play as short cutscenes (Space to continue, Esc to skip) and can be replayed from the Memories app: {E(cs)}.</p>')

# ---------- build page
groups = []
for id_, t, gname, _ in sections:
    if not groups or groups[-1][0] != gname: groups.append((gname, []))
    groups[-1][1].append((id_, t))
nav = ''.join(f'<div class="ng"><p>{E(gname)}</p>' + ''.join(f'<a href="#{i}" data-nav="{i}">{E(t)}</a>' for i, t in items) + '</div>' for gname, items in groups)
main = ''.join(h for *_, h in sections)
page = open(os.path.join(HERE,'tpl.html')).read().replace('{{NAV}}', nav).replace('{{MAIN}}', main).replace('{{NITEMS}}', str(len(D['items'])))
open(os.path.join(HERE,'..','..','wiki','index.html'), 'w').write(page)
print('ok', len(page))
