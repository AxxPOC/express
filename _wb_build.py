import json, math, re

ld = json.load(open('/workspace/wb_menu_ld.json'))
SRC = {}
for sec in ld['hasMenuSection']:
    for it in sec.get('hasMenuItem', []):
        nm = it['name']
        pr = it.get('offers', {}).get('price', '')
        m = re.match(r'(?:2 for \$)?\$?([\d.]+)', pr)
        if not m:
            m = re.search(r'\$([\d.]+)', pr)
        price = float(m.group(1)) if m else None
        desc = re.sub(r'\s*What.s On It:?\s*', '', it.get('description','') or '')
        desc = re.sub(r'\s*\n\s*', ' ', desc).strip().rstrip('.')
        if nm not in SRC or (SRC[nm][0] is None and price):
            SRC[nm] = (price, desc)

def clean(n): return n.strip()

def ceil9(x):
    base = math.floor(x)
    for c in range(0, 100):
        p = base + c/100.0
        if p >= x - 1e-9 and round(c) % 10 == 9:
            return round(p, 2)
    return round(x, 2)

def sell(dd):
    acq = round(dd * 1.05, 2)   # DoorDash fallback route, never labeled
    return ceil9(acq * 1.2)

# image map (DoorDash CDN, observed this session)
CDN='https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=90/media/photosV2/'
IMG={
 '10 Whataburger® Box':'90492a4e-10f1-4ad0-99a7-7170121ca879-1b5b43c1-8aea-4e18-a9ac-55b597a55214-retina-large.JPG',
 'Sweet & Spicy Bacon Burger Whatameal®':'7f1888fb-00b5-4f23-980a-67da8d1b54cd-2d2c72bb-f3b9-472c-9ff8-6f2ce6be1db7-retina-large.JPG',
 'Whataburger® Patty Melt Whatameal®':'7b45524f-24e5-46cf-80b2-9a43212367e8-906b41aa-0932-424d-aad2-3bf12725eb32-retina-large.JPG',
 'Honey BBQ Chicken Strip Sandwich Whatameal®':'96aee299-20ad-46a4-b512-47a083b0af78-bd7f152d-4729-4135-8c0d-22f13411307f-retina-large.JPG',
 'Whataburger® Patty Melt':'b0bfb1f5-c5b7-41c6-bf17-9b4cca853f81-64614ba3-e7ae-4154-b70d-6e6574fdf2bd-retina-large.JPG',
 'Sweet & Spicy Bacon Burger':'185acfe2-a50f-4d91-bf95-96e2d827fcbc-f218db52-058a-4658-b3e4-a76f3362ad39-retina-large.JPG',
 'Bacon Blaze Whatachick\'n Whatameal®':'a77e3d90-aaf9-4b9d-b0a6-819e80d25b35-retina-large.png',
 'Bacon Blaze Whatachick\'n':'192ee848-f510-46fb-8ceb-fa4a7c2cc920-retina-large.png',
 'Honey BBQ Chicken Strip Sandwich':'a373b3e9-8959-497e-a498-05884329f7d4-da4ab39c-3923-4188-b0a8-c6219d2e94c8-retina-large.JPG',
}

# curated catalog: (category, display name, DD lookup name, desc override)
SPEC=[
('Burgers','Whataburger®','#1 Whataburger®',None),
('Burgers','Double Meat Whataburger®','#2 Double Meat Whataburger®',None),
('Burgers','Triple Meat Whataburger®','#3 Triple Meat Whataburger®',None),
('Burgers','Jalapeño & Cheese Whataburger®','#4 Jalapeño & Cheese Whataburger®',None),
('Burgers','Bacon & Cheese Whataburger®','#5 Bacon & Cheese Whataburger®',None),
('Burgers','Avocado Bacon Burger','#6 Avocado Bacon Burger',None),
('Burgers','Whataburger Jr.®','#7 Whataburger Jr.®',None),
('Burgers','Double Meat Whataburger Jr.®','#8 Double Meat Whataburger Jr.®',None),
('Burgers','Whataburger® Patty Melt','Whataburger® Patty Melt',None),
('Burgers','Sweet & Spicy Bacon Burger','Sweet & Spicy Bacon Burger',None),
('Burgers','Honey BBQ Chicken Strip Sandwich','Honey BBQ Chicken Strip Sandwich',None),
('Burgers','Bacon Blaze Jalapeño Double','Bacon Blaze Jalapeño Double',None),
('Chicken','Spicy Chicken Sandwich','#12 Spicy Chicken Sandwich',None),
('Chicken','Grilled Chicken Sandwich','#11 Grilled Chicken Sandwich',None),
('Chicken','Whatachick’n® Strips 3 Piece','#13 Whatachick’n® Strips 3 piece',None),
('Chicken','Whatawings® 9 Piece','#14 Whatawings® 9 Piece',None),
('Chicken','Signature Whatachick\'n Sandwich','Signature Whatachick\'n Sandwich',None),
('Chicken','Premium Whatachick\'n Sandwich','Premium Whatachick\'n Sandwich',None),
('Chicken','Bacon Blaze Whatachick\'n','Bacon Blaze Whatachick\'n',None),
('Whatameals','Whataburger® Whatameal® (#1)','#1 Whataburger® Whatameal®',None),
('Whatameals','Double Meat Whataburger® Whatameal® (#2)','#2 Double Meat Whataburger® Whatameal®',None),
('Whatameals','Triple Meat Whataburger® Whatameal® (#3)','#3 Triple Meat Whataburger® Whatameal®',None),
('Whatameals','Jalapeño & Cheese Whataburger® Whatameal® (#4)','#4 Jalapeño & Cheese Whataburger® Whatameal®',None),
('Whatameals','Bacon & Cheese Whataburger® Whatameal® (#5)','#5 Bacon & Cheese Whataburger® Whatameal®',None),
('Whatameals','Avocado Bacon Burger Whatameal® (#6)','#6 Avocado Bacon Burger Whatameal®',None),
('Whatameals','Whataburger Jr.® Whatameal® (#7)','#7 Whataburger Jr.® Whatameal®',None),
('Whatameals','Double Meat Whataburger Jr.® Whatameal® (#8)','#8 Double Meat Whataburger Jr.® Whatameal®',None),
('Whatameals','Whataburger® Patty Melt Whatameal®','Whataburger® Patty Melt Whatameal®',None),
('Whatameals','Sweet & Spicy Bacon Burger Whatameal®','Sweet & Spicy Bacon Burger Whatameal®',None),
('Whatameals','Honey BBQ Chicken Strip Sandwich Whatameal®','Honey BBQ Chicken Strip Sandwich Whatameal®',None),
('Whatameals','Bacon Blaze Whatachick\'n Whatameal®','Bacon Blaze Whatachick\'n Whatameal®',None),
('Whatameals','Bacon Blaze Jalapeño Double Whatameal®','Bacon Blaze Jalapeño Double Whatameal®',None),
('Whatameals','Spicy Chicken Sandwich Whatameal® (#12)','#12 Spicy Chicken Sandwich Whatameal®',None),
('Whatameals','Grilled Chicken Sandwich Whatameal® (#11)','#11 Grilled Chicken Sandwich Whatameal®',None),
('Whatameals','Whatachick’n® Strips 3 Piece Whatameal® (#13)','#13 Whatachick’n® Strips 3 piece Whatameal®',None),
('Whatameals','Whatawings® 9 Piece Whatameal® (#14)','#14 Whatawings® 9 Piece Whatameal®',None),
('Whatameals','Signature Whatachick\'n Whatameal','Signature Whatachick\'n Whatameal',None),
('Whatameals','Premium Whatachick\'n Whatameal','Premium Whatachick\'n Whatameal',None),
('Kids','Grilled Cheese Kids Whatameal®','Grilled Cheese Kids Whatameal®','Grilled cheese with fries and a drink.'),
('Kids','Justaburger® Kid\'s Whatameal®','Justaburger® Kid\'s Whatameal®','Kid-sized Whataburger with fries and a drink.'),
('Kids','Whatachick\'n® Strips 2 Piece Kid\'s Whatameal®','Whatachick\'n® Strips 2 Piece Kid\'s Whatameal®','Two crispy chicken strips with fries and a drink.'),
('Sides','French Fries','French Fries',None),
('Sides','Onion Rings','Onion Rings',None),
('Sides','Family Fry Box','Family Fry Box','A big box of fries made to share.'),
('Salads','Garden Salad','Garden Salad',None),
('Salads','Cobb Salad','Cobb Salad',None),
('Drinks & Shakes','Medium Drink','Medium Drink',None),
('Drinks & Shakes','Large Drink','Large Drink',None),
('Drinks & Shakes','Family-Size Drink','Family-Size Drink','A family-size drink to share.'),
('Drinks & Shakes','Craft Lemonade','Craft Lemonade',None),
('Drinks & Shakes','Sleigh Berry Whatafresher®','Sleigh Berry Whatafresher®','Limited-time berry refresher.'),
('Drinks & Shakes','Prickly Pear Raspberry Whatafresher®','Prickly Pear Raspberry','Limited-time prickly pear raspberry refresher.'),
('Drinks & Shakes','Iced Coffee','Iced Coffee',None),
('Drinks & Shakes','Shake','Shakes','Creamy hand-spun shake.'),
('Drinks & Shakes','Malt','Malts','Hand-spun malt with malted milk powder.'),
('Drinks & Shakes','White Chocolate Raspberry Shake','White Chocolate Raspberry Shake','Limited-time white chocolate raspberry shake.'),
('Desserts & Snacks','Cookie','Cookie','Fresh-baked cookie.'),
('Desserts & Snacks','Hot Apple Pie','Hot Apple Pies','Fried apple pie served hot.'),
('Desserts & Snacks','Brownie','Brownie','Fudgy chocolate brownie.'),
('Desserts & Snacks','Cinnamon Roll','Cinnamon Roll','Warm cinnamon roll with icing.'),
('Boxes & Party Packs','10 Whataburger® Box','10 Whataburger® Box','Ten original Whataburgers in one box.'),
('Boxes & Party Packs','10 Double Meat Whataburger® Box','10 Double Meat Whataburger® Box','Ten double meat Whataburgers in one box.'),
('Boxes & Party Packs','72 Whatawings® Party Pack','72 Wings Party Pack','Seventy-two wings with dipping sauces.'),
]

cats=[]
missing=[]
for cat, disp, lookup, over in SPEC:
    if lookup not in SRC or SRC[lookup][0] is None:
        missing.append(lookup); continue
    dd, desc = SRC[lookup]
    if over: desc = over
    item = {'n': disp, 'p': sell(dd)}
    if desc: item['d'] = desc
    key = lookup
    if key in IMG: item['img'] = CDN + IMG[key]
    for c in cats:
        if c['name'] == cat:
            c['items'].append(item); break
    else:
        cats.append({'name': cat, 'items': [item]})

menu = {'brand':'whataburger','name':'Whataburger','cats':cats}
json.dump(menu, open('menu-whataburger.json','w'), indent=1, ensure_ascii=False)
n = sum(len(c['items']) for c in cats)
print('cats:', [c['name'] for c in cats])
print('items:', n)
print('missing:', missing)
for c in cats[:3]:
    for i in c['items'][:4]: print(c['name'], '|', i['n'], i['p'])
