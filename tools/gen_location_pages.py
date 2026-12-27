#!/usr/bin/env python3
"""Generate real index.html pages for every Axx Express location so the
/co/<state>/<city>/<brand>/<slug>/ URLs answer HTTP 200 (app.js renders them;
previously only the 404.html fallback shell did). Run from the repo root:
  python3 tools/gen_location_pages.py
Writes pages + sitemap.xml and prints the new file paths to stdout for git add."""
import json, os, re, sys

BASE = 'https://express.axxpoc.com'
locs = json.load(open('locations.json', encoding='utf-8'))
shell = open('404.html', encoding='utf-8').read()

def esc(s):
    return (s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')

def city_pretty(c):
    return ' '.join(w.capitalize() for w in c.split('-'))

paths = []
for L in locs:
    state, city, brand, slug = L['state'].lower(), L['city'].lower(), L['brand'].lower(), L['slug'].lower()
    name = L['name']; street = (L.get('street') or '').strip(); zc = L.get('zip') or ''
    url = f"{BASE}/{state}/{city}/{brand}/{slug}/"
    title = f"Axx Express | {name} — {street}" if street else f"Axx Express | {name}"
    if street:
        desc = f"Order {name} from {street}, {city_pretty(city)}, CO {zc} and get it delivered by Axx Express in Colorado Springs."
    else:
        desc = f"Order from {name} and get it delivered by Axx Express in Colorado Springs."
    page = shell
    page = page.replace('<title>Axx Express</title>', f'<title>{esc(title)}</title>\n<meta name="description" content="{esc(desc)}">', 1)
    page = page.replace('<meta property="og:title" content="Axx Express">', f'<meta property="og:title" content="{esc(title)}">', 1)
    page = page.replace('<meta property="og:description" content="Order food, snacks and essentials for delivery across Colorado Springs with Axx Express.">',
                        f'<meta property="og:description" content="{esc(desc)}">', 1)
    page = page.replace('<meta property="og:url" content="https://express.axxpoc.com/404.html">',
                        f'<meta property="og:url" content="{url}">\n<link rel="canonical" href="{url}">', 1)
    d = f"{state}/{city}/{brand}/{slug}"
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    paths.append(f"{d}/index.html")

with open('sitemap.xml', 'w', encoding='utf-8') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    f.write(f'  <url><loc>{BASE}/</loc><changefreq>daily</changefreq></url>\n')
    for L in locs:
        f.write(f'  <url><loc>{BASE}/{L["state"].lower()}/{L["city"].lower()}/{L["brand"].lower()}/{L["slug"].lower()}/</loc></url>\n')
    f.write('</urlset>\n')

for p in paths:
    print(p)
