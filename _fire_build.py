import json, re

def mk(x): return round(x * 1.20, 2)

TOP = [{'n':'Lettuce','p':0},{'n':'Tomato','p':0},{'n':'Onion','p':0},{'n':'Mayonnaise','p':0},{'n':'Deli Mustard','p':0},{'n':'Provolone','p':0}]
SIDES = {'name':'Recommended Sides & Apps','max':4,'opts':[{'n':'Chips','p':mk(2.05)},{'n':'Side Salad','p':mk(4.80)},{'n':'Med White Garlic Bread','p':mk(2.40)},{'n':'Med Wheat Garlic Bread','p':mk(2.40)}]}
DESS = {'name':'Recommended Desserts','max':5,'opts':[{'n':'Chocolate Chip Cookie','p':mk(1.80)},{'n':'Oatmeal Raisin Cookie','p':mk(1.80)},{'n':'Cookies & Cream Cookie','p':mk(1.80)},{'n':'Brownie','p':mk(2.40)},{'n':'Pecan Pie Bar','p':mk(3.95)},{'n':'3 Dessert Bundle','p':mk(4.80)}]}
BEV = {'name':'Recommended Beverage','max':1,'opts':[{'n':'Bottled Drinks','p':mk(3.10)}]}

def submods(large_delta=None):
    m = [{'name':'Toppings','max':6,'opts':[dict(o) for o in TOP]}, SIDES, DESS, BEV]
    if large_delta:
        m.insert(0, {'name':'Size','max':1,'opts':[{'n':'Medium','p':0},{'n':'Large','p':mk(large_delta)}]})
    return m

HOT = [
 ('Italian',13.45,None,''),
 ('Hook & Ladder',13.20,None,'Smoked turkey breast, Virginia honey ham and Monterey Jack cheese.'),
 ('New York Steamer',13.80,None,''),
 ('Smokehouse Beef & Cheddar Brisket',15.25,None,''),
 ('Jamaican Jerk Turkey',13.45,None,''),
 ('Pepperoni Pizza Meatball Sub',15.00,4.45,''),
 ('Firehouse Meatball',13.45,None,''),
 ('Firehouse Hero',14.65,None,'USDA Choice roast beef and Virginia honey ham.'),
 ('Engineer',13.45,3.70,''),
 ('Club On A Sub',14.05,None,''),
 ('Steak & Cheese Melt',15.25,None,'USDA Select steak with melted cheese.'),
 ('Turkey Bacon Ranch',13.80,None,'With peppercorn ranch.'),
 ('Smoked Turkey Breast',13.20,None,''),
 ('Captains Club Sub',14.85,7.55,'Roasted chicken, pepper jack cheese and crushed red pepper flakes with Captain Sorensen\u2019s hot sauce and Firehouse Hero sauce.'),
 ('Chicken n\u2019 Cheddar Rancher',13.20,None,'Grilled chicken, cheddar cheese, bacon and Ranch.'),
 ('Smokin\u2019 Honey Chicken Melt',13.05,None,'With Chipotle Honey sauce.'),
 ('Smokin\u2019 Honey Steak & Cheese Melt',13.30,None,'Prime rib with Chipotle Honey sauce.'),
 ('Sweet & Spicy Meatball',13.45,None,''),
 ('Spicy Cajun Chicken',14.05,None,''),
]
hot_items = [{'n':n,'p':mk(p),'d':d,'mods':submods(ld)} for n,p,ld,d in HOT]

BYO_INCL = 'Comes with provolone, lettuce, tomato, onion, mayo, deli mustard and a pickle spear. Build it your way.'
BYO = [('Corned Beef',12.45),('Grilled Chicken Breast',13.20),('Honey Ham',13.20),('Pastrami',13.80),('Roast Beef',13.80),('Smoked Turkey Breast',13.20),('Tuna',12.45),('Veggie',12.45)]
byo_items = [{'n':n,'p':mk(p),'d':BYO_INCL if n!='Veggie' else 'Saut\u00e9ed mushrooms, caramelized onions and peppers with cheddar, provolone and Monterey Jack. Build it your way.',
 'mods':[{'name':'Bread Choice','req':True,'max':1,'opts':[{'n':'White Bread','p':0},{'n':'Wheat Bread','p':0}]},{'name':'Toppings','max':6,'opts':[dict(o) for o in TOP]}, SIDES, DESS, BEV]} for n,p in BYO]

sal_items = [
 {'n':'Firehouse Salad','p':mk(12.00)},
 {'n':'Firehouse Salad with Ham, Turkey, or Grilled Chicken','p':mk(15.60),'d':'Your choice of ham, smoked turkey or grilled chicken.','mods':[{'name':'Protein','req':True,'max':1,'opts':[{'n':'Ham','p':0},{'n':'Smoked Turkey','p':0},{'n':'Grilled Chicken','p':0}]}]},
 {'n':'Italian Salad with Grilled Chicken','p':mk(15.60),'d':'With grilled chicken.'},
 {'n':'Hook & Ladder Salad','p':mk(15.60),'d':'Smoked turkey breast, Virginia honey ham and Monterey Jack over salad greens.'},
]

side_items = [
 {'n':'Cup Potato Soup','p':mk(4.80)},{'n':'Bowl Potato Soup','p':mk(5.75)},
 {'n':'Cup Firehouse Chili','p':mk(4.80)},{'n':'Bowl Firehouse Chili','p':mk(5.75)},
 {'n':'Chips','p':mk(2.05)},{'n':'Side Salad','p':mk(4.80)},
 {'n':'Extra Cheesy Mac and Cheese','p':mk(6.25)},
 {'n':'Med White Garlic Bread','p':mk(2.40)},{'n':'Med Wheat Garlic Bread','p':mk(2.40)},
 {'n':'3 Dessert Bundle','p':mk(4.80)},
 {'n':'Chocolate Chip Cookie','p':mk(1.80)},{'n':'Oatmeal Raisin Cookie','p':mk(1.80)},
 {'n':'Cookies & Cream Cookie','p':mk(1.80)},{'n':'Brownie','p':mk(2.40)},{'n':'Pecan Pie Bar','p':mk(3.95)},
]

kids_side = {'name':'Kids Side','req':True,'max':1,'opts':[{'n':'Kids Chips','p':0},{'n':'Brownie','p':mk(1.20)},{'n':'Oatmeal Raisin Cookie','p':0},{'n':'Chocolate Chip Cookie','p':0},{'n':'Cookies & Cream Cookie','p':0},{'n':'Pecan Pie Bar','p':mk(1.20)}]}
kids_bread = {'name':'Bread Choice','req':True,'max':1,'opts':[{'n':'White Bread','p':0},{'n':'Wheat Bread','p':0},{'n':'No Bread','p':0}]}
kids_drink = {'name':'Kids Drink','req':True,'max':1,'opts':[{'n':'Kids Fountain Coke','p':0},{'n':'Kids Fountain Diet Coke','p':0},{'n':'Kids Fountain Sprite','p':0},{'n':'Kids Fountain Fanta Orange','p':0},{'n':'Kids Fountain Barq\u2019s Rootbeer','p':0}]}
kid_item = {'n':'Kids Smoked Turkey Combo','p':mk(7.55),'d':'Smoked turkey and provolone combo. Make 3 required selections: kids side, bread choice and kids drink.',
 'mods':[kids_side,kids_bread,kids_drink,{'name':'Kids Smoked Turkey Comes With','max':2,'opts':[{'n':'Turkey','p':0},{'n':'Provolone','p':0}]},SIDES,BEV]}

menu = {'brand':'firehouse','name':'Firehouse Subs','cats':[
 {'name':'Hot Specialty Subs','items':hot_items},
 {'name':'Build Your Own Sub','items':byo_items},
 {'name':'Salads','items':sal_items},
 {'name':'Sides & Dessert','items':side_items},
 {'name':'Beverages','items':[{'n':'Bottled Drinks','p':mk(3.10),'d':'Assorted bottled drinks.'}]},
 {'name':'Kid\u2019s Combos','items':[kid_item]},
 {'name':'Limited Time Offer','items':[{'n':'Thanksgiving Turkey Sub','p':mk(15.00)},{'n':'Maple Bourbon Brisket','p':mk(14.75)}]},
]}
json.dump(menu, open('menu-firehouse.json','w'), ensure_ascii=False)
print('menu items:', sum(len(c['items']) for c in menu['cats']))

svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#c8102e"/><path d="M32 12l14 7v10c0 9-6 15-14 19-8-4-14-10-14-19V19z" fill="#fff"/><path d="M26 34l6-12 6 12-6 10z" fill="#c8102e"/><text x="32" y="58" font-family="Arial, sans-serif" font-size="7" font-weight="bold" letter-spacing="1" fill="#fff" text-anchor="middle">SUBS</text></svg>'
open('firehouse.svg','w').write(svg)

LOCS = [
 {'brand':'firehouse','name':'Firehouse Subs (N Academy Blvd)','street':'7543 N Academy Blvd','city':'colorado-springs','state':'co','zip':'80920','phone':'+1 719-500-8998','hours':'10:00 AM-9:00 PM, every day','slug':'n-academy','lat':38.94002,'lng':-104.79812,'cat':'food'},
 {'brand':'firehouse','name':'Firehouse Subs (Silicon Heights)','street':'7875 Silicon Heights Ste 130','city':'colorado-springs','state':'co','zip':'80922','phone':'+1 719-500-8999','hours':'10:00 AM-9:00 PM, every day','slug':'silicon-heights','lat':38.8689208,'lng':-104.6820137,'cat':'food'},
 {'brand':'firehouse','name':'Firehouse Subs (Bent Grass Commons)','street':'11694 Bent Grass Market View Ste 100','city':'peyton','state':'co','zip':'80831','phone':'+1 719-358-5187','hours':'Fri-Sat 10:00 AM-10:30 PM, other days 10:00 AM-9:00 PM','slug':'bent-grass','lat':38.9494391,'lng':-104.6099791,'cat':'food'},
]
BASE='https://express.axxpoc.com'
tpl=open('subway-locations.html').read()
# locator page
tpl2=re.sub(r'<title>[^<]*</title>','<title>Firehouse Subs | Axx Express</title>',tpl)
tpl2=re.sub(r'<h1>Subway</h1>','<h1>Firehouse Subs</h1>',tpl2)
tpl2=re.sub(r'<p>All 24[^<]*</p>','<p>All 3 locations across Colorado Springs and Peyton. Hot specialty subs, build-your-own subs, salads, soups and desserts, delivered by Axx Express.</p>',tpl2)
cards=[]
for L in LOCS:
    city='Colorado Springs' if L['city']=='colorado-springs' else 'Peyton'
    cards.append('<a class="card" href="%s/co/%s/firehouse/%s"><div class="logo"><img src="/firehouse.svg" alt=""></div><div class="b"><h2>%s</h2><div class="addr">%s, %s, CO %s</div><div class="sub">%s &middot; Delivered by Axx Express</div><div class="sub">Hours: %s</div><span class="order">Order now &rarr;</span></div></a>' % (BASE,L['city'],L['slug'],L['name'],L['street'],city,L['zip'],L['phone'],L['hours']))
body=re.search(r'<div class="hero">.*?<footer',tpl2,re.S).group(0)
newbody='<div class="hero"><h1>Firehouse Subs</h1><p>All 3 locations across Colorado Springs and Peyton. Hot specialty subs, build-your-own subs, salads, soups and desserts, delivered by Axx Express.</p></div>'+''.join(cards)+'\n<footer'
tpl2=tpl2[:tpl2.find('<div class="hero">')]+newbody+tpl2[tpl2.find('</html>'):]

# rebuild full page cleanly instead of regex surgery
head=tpl[:tpl.find('<body>')]
page=head+'<body>\n<div class="bar"><div class="brand"><a href="/">AXX<span>EXPRESS</span></a></div><div><a style="color:var(--accent);text-decoration:none;font-size:13px" href="/">All locations</a></div></div>\n<div class="hero"><h1>Firehouse Subs</h1><p>All 3 locations across Colorado Springs and Peyton. Hot specialty subs, build-your-own subs, salads, soups and desserts, delivered by Axx Express.</p></div>\n'+'\n'.join(cards)+'\n<footer>Delivered by Axx Express, an Axx Public Operations Center partner &middot; <a href="https://www.axxpoc.com">axxpoc.com</a></footer>\n</body>\n</html>\n'
open('firehouse-locations.html','w').write(page)

# index.html LOCS insert
h=open('index.html').read()
i=h.find('var LOCS=')
j=h.find('}];',i)
insert=','.join(json.dumps(L,ensure_ascii=False) for L in LOCS)
h=h[:j+1]+','+insert+h[j+1:]
open('index.html','w').write(h)
print('LOCS count:', h.count('"brand":"firehouse"'))
print('locator cards:', page.count('class="card"'))
