import json

# --- SVG ---
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
 '<rect width="64" height="64" rx="12" fill="#f08a24"/>'
 '<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">'
 '<polyline points="14,20 21,46 27,28 32,44 37,28 43,46 50,20"/>'
 '</g></svg>')
open('whataburger.svg','w').write(svg)

LOCS = [
 dict(name='Whataburger (Interquest & Federal)', street='1310 Interquest Pkwy', zip='80921', phone='+1 719-359-4891', slug='interquest-federal', lat=38.9920407, lng=-104.803055),
 dict(name='Whataburger (Montebello)', street='2550 Montebello Dr W', zip='80918', phone='+1 719-867-6284', slug='montebello', lat=38.907687, lng=-104.7819764),
 dict(name='Whataburger (Garden of the Gods & Buckingham)', street='4455 Buckingham Dr', zip='80907', phone='+1 719-867-6283', slug='buckingham', lat=38.896039, lng=-104.847781),
 dict(name='Whataburger (Constitution)', street='5905 Constitution Ave', zip='80915', phone='+1 719-694-1530', slug='constitution', lat=38.8711574, lng=-104.7171745),
 dict(name='Whataburger (Dublin)', street='6140 Dublin Blvd', zip='80923', phone='+1 719-325-2032', slug='dublin', lat=38.9261047, lng=-104.7135144),
 dict(name='Whataburger (Fillmore)', street='706 E Fillmore St', zip='80907', phone='+1 719-867-6285', slug='fillmore', lat=38.8744367, lng=-104.8124571),
]
for L in LOCS:
    L.update(brand='whataburger', city='colorado-springs', state='co', hours='Open 24 Hours', cat='food', tier='standard')

# --- locations.json ---
data = json.load(open('locations.json'))
have = {(l['brand'], l['slug']) for l in data}
for L in LOCS:
    if (L['brand'], L['slug']) not in have:
        data.append(L)
json.dump(data, open('locations.json','w'), indent=1, ensure_ascii=False)
print('locations.json:', len(data), 'entries')

# --- whataburger-locations.html ---
cards = []
for L in LOCS:
    addr = f"{L['street']}, Colorado Springs, CO {L['zip']}"
    url = f"https://express.axxpoc.com/co/colorado-springs/whataburger/{L['slug']}"
    cards.append(f'<a class="card" href="{url}"><div class="logo"><img src="/whataburger.svg" alt=""></div><div class="b"><h2>{L["name"]}</h2><div class="addr">{addr}</div><div class="sub">{L["phone"]} &middot; Delivered by Axx Express</div><div class="sub">Hours: Open 24 Hours</div><span class="order">Order now &rarr;</span></div></a>')
mod = open('mod-pizza-locations.html').read()
html = mod.replace('#d6001c', '#f08a24')
html = html.replace('<title>MOD Pizza | Axx Express</title>', '<title>Whataburger | Axx Express</title>')
html = html.replace('<h1>MOD Pizza</h1>', '<h1>Whataburger</h1>')
html = html.replace('<p>MOD made pizzas fast. Build your own from 30+ toppings and 8 finishing sauces at one price, or grab a signature pizza, salads, cheesy garlic bread and desserts.</p>',
 '<p>Home of the made-to-order burger since 1950. Whataburgers, Whatameals, Whatachick\'n, Whatawings, shakes and malts, and 24-hour delivery at all six Colorado Springs spots.</p>')
import re
m = re.search(r'<a class="card".*?</a>', mod, re.S)
card_tmpl = m.group(0)
all_cards = '\n'.join(cards)
html = re.sub(r'<a class="card".*?</a>', all_cards, html, count=1, flags=re.S)
# remove any additional card anchors (mod had only 1; be safe)
html = re.sub(r'(<a class="card"[^>]*>\s*<div class="logo"><img src="/mod-pizza\.svg".*?</a>)', '', html, flags=re.S)
open('whataburger-locations.html','w').write(html)
print('locations html cards:', html.count('class="card"'))

# --- index.html: LOCS + TAGS ---
s = open('index.html').read()
loc_entries = ',\n' + ',\n'.join(json.dumps(L, ensure_ascii=False) for L in LOCS)
anchor = '"tier": "standard"}\n];'
# find the LOCS array close right after the mod-pizza entry
i = s.find('{\"brand\": \"mod-pizza\"')
assert i > 0, 'mod entry not found'
j = s.find('];', i)
s = s[:j] + ',\n' + ',\n'.join(json.dumps(L, ensure_ascii=False) for L in LOCS) + '\n' + s[j:]
assert 'var TAGS={' in s
s = s.replace('var TAGS={', 'var TAGS={"whataburger":{"c":["american"],"i":["burger","chicken","fries","shakes","milkshakes"]},', 1)
open('index.html','w').write(s)
import re as re2
print('LOCS count in index:', len(re2.findall(r'"brand": "whataburger"', s)))
print('TAGS ok:', '"whataburger":{"c":["american"]' in s)
