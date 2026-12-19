import json, base64, re
from PIL import Image

def mk(x): return round(float(x)*1.05, 2)
def it(n, p, d=None):
    o = {'n': n, 'p': mk(p)}
    if d: o['d'] = d
    return o
def cat(name, items): return {'name': name, 'items': items}

SODAS = ['Coca-Cola','Diet Coke','Coke Zero','Coca-Cola Cherry','Sprite','Dr Pepper','Dr Pepper Zero','Root Beer','Hi-C Fruit Punch','Fanta Orange','Sweet Tea','Unsweet Tea','Raspberry Tea','Peach Tea','Lemonade']

cats = []
cats.append(cat('Tender & Wing Meals', [
 it('Classic Meal',15.59,'4 tenders served with Texas toast, a side, a drink and 1 dipping sauce.'),
 it("Chick's Meal",13.39,'3 tenders served with Texas toast, a side of your choice, 1 dipping sauce and a drink.'),
 it("Slim's Meal",18.19,'5 tenders served with Texas toast, a side of your choice, 2 dipping sauces and a drink.'),
 it('Hungry Meal',21.59,'7 tenders served with Texas toast, a side, 2 dipping sauces and a drink.'),
 it('6 Wing Meal',16.89,'6 wings, your choice of wing flavor and 1 dipping sauce. Served with Texas toast, a side and a drink.'),
 it('8 Wing Meal',19.49,'8 wings, your choice of wing flavor and 2 dipping sauces. Served with Texas toast, a side and a drink.'),
 it('3 & 3 Meal',17.59,'Wings shaken in the flavor of your choice, with fried or grilled tenders, a side, 2 dipping sauces and a drink.'),
 it('5 & 5 Meal',22.09,'Wings shaken in the flavor of your choice, with fried or grilled tenders, a side, 2 dipping sauces and a drink.'),
 it('3 Tenders',8.59,'3 tenders with 1 dipping sauce.'),
 it('5 Tenders',13.39,'5 tenders with 2 dipping sauces.'),
 it('7 Tenders',18.49,'7 tenders with 2 dipping sauces.'),
 it('6 Wings',13.79,'6 wings with 1 dipping sauce.'),
 it('8 Wings',15.89,'8 wings with 2 dipping sauces.'),
]))
cats.append(cat('Tender Bites', [
 it("10 Piece Slim's Tender Bites Meal",16.79,'Ten Tender Bites served with Texas toast, a side, a medium drink and two House Dipping Sauces.'),
 it("6 Piece Slim's Tender Bites Meal",12.09,'Six Tender Bites served with Texas toast, a side, a medium drink and one House Dipping Sauce.'),
 it("10 Piece Slim's Tender Bites",12.89,'Ten Tender Bites served with two House Dipping Sauces.'),
 it("6 Piece Slim's Tender Bites",8.19,'Six Tender Bites served with one House Dipping Sauce.'),
]))
cats.append(cat('Craft Sandwiches and Wraps', [
 it('Crispy Chicken Sandwich Meal',12.99,'Fried chicken breast with fresh pickles and ranch mayo on a toasted brioche bun. Served with a side and a drink.'),
 it('Cayenne Ranch Chicken Sandwich Meal',15.49,'Fried chicken breast with crispy fried onions, lettuce, pickles and cayenne ranch mayo on a toasted brioche bun. Served with a side and a drink.'),
 it('Chicken Club Sandwich Meal',15.59,'Fried chicken breast with crispy bacon, Monterey Jack cheese, tomato, lettuce and ranch mayo on a toasted brioche bun. Served with a side and a drink.'),
 it("Slim's Wrap Meal",14.29,'Chopped tenders, green leaf lettuce, ranch sauce and shredded cheddar jack cheese in a grilled cheddar jalapeno tortilla, served with your choice of sauce on the side, a side and a drink.'),
 it('Crispy Chicken Sandwich',9.49,'Fried chicken breast with fresh pickles and ranch mayo on a toasted brioche bun.'),
 it('Cayenne Ranch Chicken Sandwich',12.09,'Fried chicken breast with crispy fried onions, lettuce, pickles and cayenne ranch mayo on a toasted brioche bun.'),
 it('Chicken Club Sandwich',12.49,'Fried chicken breast with crispy bacon, Monterey Jack cheese, tomato, lettuce and ranch mayo on a toasted brioche bun.'),
 it("Slim's Wrap",9.79,'Chopped tenders, green leaf lettuce, ranch sauce and shredded cheddar jack cheese in a grilled cheddar jalapeno tortilla, served with your choice of sauce on the side.'),
]))
cats.append(cat('Tender Mac Bowls', [
 it('Buffalo Mac & Cheese Bowl Meal',14.29,'Mac & cheese topped with chopped tenders, crispy fried onions, scallions, shredded cheese, Buffalo and Cayenne Ranch sauce. Served with Texas toast and a medium drink.'),
 it('Tender Mac & Cheese Bowl Meal',12.99,'Mac & cheese topped with chopped, hand-breaded tenders and shredded cheese. Served with Texas toast and a medium drink.'),
 it('Spicy Tender Mac & Cheese Bowl Meal',12.99,'Mac & cheese topped with chopped, hand-breaded spicy tenders and shredded cheese. Served with Texas toast and a medium drink.'),
 it('Spicy Buffalo Mac & Cheese Bowl Meal',14.29,'Mac & cheese topped with chopped, hand-breaded spicy tenders, crispy fried onions, scallions, shredded cheese, Buffalo and Cayenne Ranch sauce. Served with Texas toast and a medium drink.'),
]))
cats.append(cat('Chicken & Waffles', [
 it('Chicken & Waffles',13.69,'3 tenders over a waffle, served with syrup, butter and a drink.'),
 it('Waffle Only',7.79,'1 waffle with butter and syrup.'),
]))
cats.append(cat('Salads', [
 it("Slim's Salad",12.99,'Fresh greens, tenders, cheese, tomatoes, cucumbers, fried onions, carrots and croutons, served with a drink. Dressing served on the side.'),
]))
cats.append(cat("Slim's Sweets", [
 it("Reese's Peanut Butter Brownie Jar",9.79,"Brownie, chocolate pudding, Reese's peanut butter sauce, crushed Reese's Cups, and whipped topping."),
 it('Cherry Cheesecake Jar',9.79,'Layers of cherry pie filling, New York style cheesecake, and sweet whipped cream.'),
 it('Nilla Banana Pudding Jar',9.79,'Layers of banana pudding, Mini Nilla Wafers, and whipped topping.'),
 it('Chocolate Chip Brownie',2.89,'Fudgy chocolate chip brownie.'),
 it('Jar Dessert 4 Pack',31.29,'Choose 4 of our signature jar dessert flavors to build your own pack.'),
]))
cats.append(cat('Hand-Spun Milkshakes', [
 it('OREO Milkshake',5.89,'Vanilla milkshake with Oreo cookies.'),
 it('Chocolate Milkshake',5.89,'Chocolate milkshake.'),
 it('Strawberry Milkshake',5.89,'Milkshake with fresh strawberry flavor.'),
 it('Vanilla Milkshake',5.89,'Classic vanilla milkshake.'),
]))
cats.append(cat('Kids Meals', [
 it('Kids Tender Bite Meal',8.49,'4 Tender Bites with Texas toast, a side, 1 dipping sauce and a drink.'),
 it('Kids Tender Meal',8.49,'2 tenders served with Texas toast, a side, 1 dipping sauce and a drink.'),
 it('Kids Mac',6.49,"Kid's Mac & Cheese served with Texas Toast and a drink."),
]))
cats.append(cat('Family Meals', [
 it('Southern Style Family Meal',44.19,'12 Tenders or 24 Tender Bites, 4 House Sauces, 2 Large Sides, 4 Texas Toast Slices and a gallon of tea.'),
 it('Grab & Go Pack',33.79,'10 tenders or 20 Tender Bites, 2 Large Sides, 4 Texas Toast slices and 4 sauces.'),
 it('Tailgate Pack',51.99,'12 Tenders or 24 Tender Bites, 10 Wings, 2 Large Sides, 10 sauces and 6 Texas Toast slices.'),
]))
cats.append(cat('Party Trays', [
 it('25 Tenders',58.49,'Serves 8 and includes your choice of 10 2oz dipping sauces.'),
 it('20 Wings',45.49,'Serves 4 and includes your choice of 5 2oz dipping sauces.'),
 it('50 Tender Bites',58.49,'Fifty Tender Bite tray, served with 10 dipping sauces, choose two 5 packs.'),
 it('10 Tenders',24.69,'10 tenders, 4 sauces. Serves 2-3.'),
 it('10 Wings',23.39,'10 wings served with 2 dipping sauces. Serves 1-2.'),
 it('Texas Toast Tray',7.79,'Eight slices of Texas toast coated with garlic butter, cut in half for 16 half slices.'),
 it('Small Crowd Mac & Cheese',32.49,'Small crowd size, serves 8.'),
 it('Small Crowd Potato Salad',28.59,None),
 it('Brownie Tray',19.49,None),
 it('Wrap Tray',59.19,None),
 it('Okra Tray',29.49,None),
 it('Veggie Wrap Tray',51.99,None),
]))
cats.append(cat('Drinks', [it(s,3.89,'32 oz.') for s in SODAS] + [it(s,3.19,'20 oz.') for s in SODAS] + [
 it('Bottled Water',3.29),
 it('Gallon of Lemonade',14.29),
 it('Gallon of Sweet Tea',9.09),
 it('Gallon of Unsweet Tea',9.09),
 it('Gallon of Peach Tea',9.09),
 it('Gallon of Raspberry Tea',9.09),
]))
cats.append(cat('Sides & Add-ons', [
 it('Fries (Regular)',3.89),
 it('Fries (Large)',9.09),
 it('Mac & Cheese (Regular)',5.19),
 it('Mac & Cheese (Large)',7.79),
 it('Fried Pickles',7.79),
 it('Fried Mushrooms',7.79),
 it('Fried Okra',7.79),
 it('Potato Salad (Regular)',5.19),
 it('Potato Salad (Large)',7.79),
 it('Side Salad',5.19),
 it('Texas Toast',0.69),
 it('Side of Butter',0.49),
 it('Side of Syrup',0.49),
]))
cats.append(cat('House Sauces', [
 it('Ranch',0.59), it('Slim Sauce',0.59), it('Cayenne Ranch',0.59), it('Honey Mustard',0.59),
 it('Honey BBQ',0.59), it('Buffalo',0.59), it('Spicy BBQ',0.59), it('Gravy',0.59),
 it('Garlic Parmesan',0.59), it('Mango Habanero',0.59), it('Blue Cheese',0.59), it('Sweet Red Chili',0.59),
 it('Korean BBQ',0.59), it('Hot',0.59), it('Cranberry Ranch',0.69), it('Inferno',0.59),
 it('Lite Italian Dressing Packet',0.59), it('Balsamic Vinaigrette Packet',0.59),
 it('Pack of 5 Sauces',2.59,'Choose any of our 2oz sauces to mix and match your favorite flavors.'),
 it('Pack of 10 Sauces',5.19,'Choose any of our 2oz sauces to mix and match your favorite flavors.'),
 it('Pack of 20 Sauces',9.09,'Choose any of our 2oz sauces to mix and match your favorite flavors.'),
]))

menu = {'brand':'slim-chickens','name':'Slim Chickens','cats':cats}
json.dump(menu, open('menu-slim-chickens.json','w'), indent=1, ensure_ascii=False)
n = sum(len(c['items']) for c in cats)
print('menu cats:', len(cats), 'items:', n)
for c in cats: print(' ', c['name'], len(c['items']))

# --- locations ---
LOCS = [
 {'brand':'slim-chickens','name':'Slim Chickens (Interquest & Voyager)','street':'1864 Democracy Point','city':'colorado-springs','state':'co','zip':'80908','phone':'+1 719-463-0044','hours':'10:00 AM-10:00 PM, every day','slug':'interquest-voyager','lat':38.9902923,'lng':-104.7952587,'cat':'food','tier':'standard'},
 {'brand':'slim-chickens','name':'Slim Chickens (Austin Bluffs & Beverly)','street':'4265 Austin Bluffs Pkwy','city':'colorado-springs','state':'co','zip':'80918','phone':'+1 719-888-2004','hours':'Mon-Thu 10:00 AM-10:00 PM, Fri-Sat 10:00 AM-11:00 PM, Sun 10:00 AM-10:00 PM','slug':'austin-bluffs-beverly','lat':38.8931286,'lng':-104.7518858,'cat':'food','tier':'standard'},
 {'brand':'slim-chickens','name':'Slim Chickens (Falcon Market Pl & Woodmen)','street':'7535 Falcon Mkt Pl','city':'falcon','state':'co','zip':'80831','phone':'+1 719-401-5720','hours':'10:00 AM-10:00 PM, every day','slug':'falcon-market-woodmen','lat':38.9414844,'lng':-104.6100572,'cat':'food','tier':'standard'},
]
d = json.load(open('locations.json'))
assert not any(e.get('brand')=='slim-chickens' for e in d)
d.extend(LOCS)
json.dump(d, open('locations.json','w'), indent=1, ensure_ascii=False)
print('locations:', len(d))

# --- svg (embed official logo png, 124x124) ---
b64 = base64.b64encode(open('/tmp/slim_logo.png','rb').read()).decode()
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 124 124">'
       '<image x="0" y="0" width="124" height="124" href="data:image/png;base64,' + b64 + '"/></svg>')
open('slim-chickens.svg','w').write(svg)
print('svg bytes:', len(svg))

# --- locator page from mod template ---
t = open('mod-pizza-locations.html').read()
t = t.replace('<title>MOD Pizza | Axx Express</title>','<title>Slim Chickens | Axx Express</title>')
t = t.replace('theme-color" content="#c4122f"','theme-color" content="#00843e"')
t = t.replace('--accent:#c4122f','--accent:#00843e')
t = t.replace('og:title" content="MOD Pizza | Axx Express"','og:title" content="Slim Chickens | Axx Express"')
t = t.replace('og:description" content="Order MOD Pizza signature pizzas, build-your-own pies, salads, cheesy garlic bread and desserts for delivery across Colorado Springs with Axx Express."','og:description" content="Order Slim Chickens hand-breaded tenders, wings, chicken sandwiches, mac bowls, milkshakes and desserts for delivery across Colorado Springs with Axx Express."')
t = t.replace('og:url" content="https://express.axxpoc.com/mod-pizza-locations.html"','og:url" content="https://express.axxpoc.com/slim-chickens-locations.html"')
t = t.replace('<h1>MOD Pizza</h1><p>All locations across Colorado Springs. Signature pizzas, build-your-own from 30+ toppings at one price, salads, cheesy garlic bread and desserts.</p>','<h1>Slim Chickens</h1><p>All locations across Colorado Springs. Hand-breaded tenders, wings, chicken sandwiches, mac bowls, milkshakes and desserts.</p>')
cards = []
for L in LOCS:
    city_disp = 'Colorado Springs' if L['city']=='colorado-springs' else 'Falcon'
    cards.append('<a class="card" href="https://express.axxpoc.com/co/%s/slim-chickens/%s"><div class="logo"><img src="/slim-chickens.svg" alt=""></div><div class="b"><h2>%s</h2><div class="addr">%s, %s, CO %s</div><div class="sub">%s &middot; Delivered by Axx Express</div><div class="sub">Hours: %s</div><span class="order">Order now &rarr;</span></div></a>' % (L['city'], L['slug'], L['name'], L['street'], city_disp, L['zip'], L['phone'], L['hours']))
start = t.find('<a class="card"')
end = t.rfind('</a>') + 4
t = t[:start] + ''.join(cards) + t[end:]
t = t.replace('/mod-pizza.svg','/slim-chickens.svg')
open('slim-chickens-locations.html','w').write(t)
print('locator cards:', t.count('class="card"'), 'mod remnants:', t.count('MOD Pizza'))

# --- index.html: LOCS splice + TAGS ---
h = open('index.html').read()
anchor = h.find('{"brand":"mod-pizza","name":"MOD Pizza (Bass Pro Dr)"')
assert anchor > 0
close = h.find('}]', anchor)
assert close > 0
new_entries = ','.join(json.dumps(L, separators=(',',':'), ensure_ascii=False) for L in LOCS)
h = h[:close+1] + ',' + new_entries + h[close+1:]
wt = '"wingstop":{"c":["chicken"],"i":["wings","chicken"]}'
assert wt in h
h = h.replace(wt, wt + ',"slim-chickens":{"c":["chicken"],"i":["chicken tenders","wings","chicken sandwiches","milkshakes"]}', 1)
open('index.html','w').write(h)
print('index LOCS slim entries:', h.count('"brand":"slim-chickens"'), 'tags:', '"slim-chickens":{"c"' in h)
