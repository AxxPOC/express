import json, re, shutil

mk = lambda x: round(float(x)*1.05 + 1e-9, 2)

menu = {"brand":"smashburger","name":"Smashburger","cats":[]}
def cat(name, items):
    menu['cats'].append({"name":name,"items":[{"n":n,"p":mk(p),"d":d} for n,p,d in items]})

cat("Smashburgers", [
 ("Create Your Own", 8.99, "Build it your way: start with your protein, then stack the toppings, sauces, and bun."),
 ("Classic Smash", 8.99, "Certified Angus Beef burger, American cheese, lettuce, tomatoes, red onions, pickles, Smash Sauce, ketchup, butter-toasted bun."),
 ("New York Pastrami Smash", 14.99, "Certified Angus Beef, smoked black pastrami, Swiss cheese, grilled onions, dill pickles, mustard, and mayo on a butter-toasted Parker House roll."),
 ("Bacon Stack Smash", 11.99, "Certified Angus Beef burger, layers of stacked applewood smoked bacon, American cheese, lettuce, tomatoes, mayo, butter-toasted bun."),
 ("Avocado Bacon Ranch Stack", 11.99, "Certified Angus Beef, American cheese, layers of stacked applewood smoked bacon, lettuce, tomato, fresh-sliced avocado, ranch dressing, butter-toasted bun."),
 ("Colorado Smash", 11.99, "Certified Angus Beef burger, pepper jack cheese, grilled green chiles, cheddar cheese, lettuce, tomatoes, mayo, butter-toasted spicy chipotle bun."),
 ("BBQ Bacon Smash", 11.75, "Certified Angus Beef burger, aged cheddar cheese, applewood smoked bacon, crispy fried onions, bbq sauce, butter-toasted bun."),
 ("Truffle Mushroom Smash", 11.99, "Certified Angus Beef burger, sauteed Crimini mushrooms, aged Swiss cheese, truffle mayo, butter-toasted bun."),
 ("Black Bean Smash", 11.39, "Southwest seasoned black bean vegetarian burger, lettuce, tomatoes, mayo, butter-toasted bun."),
 ("Pickle Stack Smash", 5.99, "Certified Angus Beef, American cheese, layers of dill pickles, mustard, and mayo on a butter-toasted bun."),
 ("All-American Smash", 5.99, "Certified Angus Beef burger, American cheese, red onions, pickles, mustard, ketchup, butter-toasted bun."),
 ("Deluxe Smash", 5.99, "Certified Angus Beef burger, American cheese, lettuce, tomatoes, mayo, butter-toasted bun."),
])
cat("All-Angus Big Dogs", [
 ("New York Pastrami Big Dog", 13.19, "100% angus beef 1/4 lb hot dog, smoked black pastrami, Swiss cheese, grilled onions, dill pickles, and mustard on a toasted Big Dog roll."),
 ("Colorado Big Dog", 8.39, "100% Angus Beef 1/4 lb hot dog, cheese sauce, grilled green chiles, chipotle mayo, on a toasted Big Dog roll."),
 ("Americana Big Dog", 5.99, "100% Angus Beef 1/4 lb hot dog, ketchup, mustard, sweet relish, freshly diced red onions on a toasted Big Dog roll."),
 ("Bacon Cheese Big Dog", 8.39, "100% Angus Beef 1/4 lb hot dog, applewood smoked bacon, creamy cheese sauce topped with aged shredded cheddar on a toasted Big Dog roll."),
 ("Chili Cheese Big Dog", 8.39, "100% Angus Beef 1/4 lb hot dog, creamy cheese sauce, all-beef homestyle chili, topped with aged shredded cheddar on a toasted Big Dog roll."),
])
cat("Chicken", [
 ("Deluxe Crispy Chicken Sandwich", 10.79, "Crispy chicken tenders, lettuce, tomatoes, and mayo on a butter-toasted bun."),
 ("Scorchin' Hot Crispy Chicken Sandwich", 11.39, "Nashville hot crispy chicken tenders, pickles, and mayo on a butter-toasted bun."),
 ("Grilled Chicken Avocado Club", 13.79, "All-natural, seasoned, marinated chicken filet, American cheese, layers of applewood-smoked bacon, fresh-sliced avocado, lettuce, tomato, and ranch dressing on a butter-toasted bun."),
 ("Deluxe Grilled Chicken Sandwich", 8.99, "All-natural, seasoned, marinated chicken filet, lettuce, tomato, and mayo on a butter-toasted bun."),
 ("Hand-Dipped BBQ Chicken Sandwich", 10.79, "Crispy fried chicken tenders hand-dipped in sweet, smoky BBQ sauce with dill pickles and crispy fried onions on a butter-toasted bun."),
 ("Chicken Tenders", 10.79, "Crispy tenders served with your choice of dipping sauce."),
 ("Hand-Dipped BBQ Tenders", 10.79, "Crispy fried chicken tenders hand-dipped in sweet, smoky, kettle-cooked BBQ sauce. Served with your choice of ranch or blue cheese dressing."),
 ("Hand-Dipped Buffalo Tenders", 10.79, "Crispy fried chicken tenders hand-dipped in buttery, mild heat Buffalo sauce. Served with your choice of ranch or blue cheese dressing."),
 ("Scorchin' Hot Tenders", 10.79, "Nashville hot crispy tenders served with your choice of dipping sauce."),
])
cat("Salads", [
 ("Crispy Chicken Bacon Ranch Salad", 10.79, "Chopped leaf lettuce topped with crispy chicken tenders, applewood smoked bacon, aged cheddar cheese, red onions, tomatoes and creamy ranch dressing."),
 ("Grilled Chicken Bacon Ranch Salad", 10.79, "Chopped leaf lettuce topped with all-natural, seasoned, marinated chicken filet, applewood smoked bacon, aged cheddar cheese, red onions, tomatoes, and creamy ranch dressing."),
])
cat("Sides", [
 ("Loaded Sides", 5.15, "Upgrade any regular-size side and make it loaded with your choice of topping combination."),
 ("SmashFries", 5.15, "Crispy french fries tossed in rosemary, garlic, olive oil."),
 ("Smash Tots", 5.15, "Crispy golden brown tots tossed in rosemary, garlic, olive oil."),
 ("French Fries", 5.15, "Crispy french fries."),
 ("Tots", 5.15, "Crispy golden brown tots."),
 ("Sweet Potato Waffle Fries", 5.39, "Crispy waffle cut sweet potato fries."),
 ("Scorchin' Hot Fries", 5.15, "Crispy french fries tossed in Nashville Hot seasoning, served with ranch."),
 ("Scorchin' Hot Tots", 5.15, "Crispy golden brown tots tossed in Nashville Hot seasoning, served with ranch."),
 ("Crispy Brussels Sprouts", 5.75, "Lightly fried brussels sprouts, seasoned with steak butter."),
 ("Cup of Homestyle Chili", 5.99, "Homestyle chili (all-beef, no beans) topped with aged shredded cheddar."),
 ("Cup of Cheddar Cheese Sauce", 2.99, "8oz cup of real cheddar cheese sauce."),
])
cat("Kids Meals", [
 ("Kids Hamburger", 10.55, "Certified Angus Beef, toasted bun, served with fries, drink."),
 ("Kids Cheeseburger", 10.55, "Certified Angus Beef, American cheese, toasted bun, served with fries, drink."),
 ("Kids Chicken Tenders", 10.55, "Two crispy tenders served with fries, drink, and choice of dipping sauce."),
])
cat("Hand-Spun Shakes", [
 ("Eggnog Shake", 8.99, "Hand-spun milkshake with Haagen-Dazs ice cream, nutmeg, and vanilla sweet cream."),
 ("Apple Pie Shake", 8.99, "Hand-spun milkshake with Haagen-Dazs ice cream, cinnamon-spiced apples, nutmeg, allspice, and vanilla."),
 ("Pumpkin Spice Shake", 8.99, "Hand-spun milkshake with Haagen-Dazs ice cream, fall-spiced pumpkin, and sweet cream."),
 ("Oreo Cookies & Cream Shake", 8.39, "Hand-spun cookies & cream milkshake with Haagen-Dazs ice cream and Oreo cookie crumbles."),
 ("Chocolate Shake", 8.15, "Hand-spun chocolate milkshake with Haagen-Dazs ice cream."),
 ("Vanilla Shake", 8.15, "Hand-spun vanilla milkshake with Haagen-Dazs ice cream."),
 ("Strawberry Shake", 8.15, "Hand-spun strawberry milkshake with Haagen-Dazs ice cream."),
])
cat("Beverages", [
 ("Fountain Drink", 4.19, ""),
 ("Craft Refreshers", 4.19, "Refreshers made with organic ingredients and sweetened with all-natural sugarcane."),
 ("Bottled Soda", 3.95, ""),
 ("Kids Honest Organic Apple Juice", 3.47, ""),
 ("Kids Horizon Organic Milk", 3.47, ""),
 ("Kids Horizon Organic Chocolate Milk", 3.47, ""),
])
cat("Dipping Sauces", [
 ("Side of Ranch", 0.60, ""),
 ("Side of BBQ", 0.60, ""),
 ("Side of Buffalo", 0.60, ""),
 ("Side of Smash Sauce", 0.60, ""),
 ("Side of Blue Cheese Dressing", 0.60, ""),
 ("Side of Mayo", 0.60, ""),
 ("Side of Chipotle Mayo", 1.20, ""),
 ("Side of Truffle Mayo", 1.80, ""),
 ("Ketchup Packets", 0.00, "All orders come with ketchup packets. Need more? Add extra packets here."),
])

n_items = sum(len(c['items']) for c in menu['cats'])
json.dump(menu, open('menu-smashburger.json','w'), indent=1)
print('menu cats:', len(menu['cats']), 'items:', n_items)

locs = json.load(open('locations.json'))
existing = {(l.get('brand'), l.get('slug')) for l in locs}
new = [
 {"brand":"smashburger","name":"Smashburger (Nevada & Ramona)","street":"1634 S Nevada Ave","city":"colorado-springs","state":"co","zip":"80905","phone":"+1 719-434-8320","hours":"10:30 AM-10:00 PM, every day","slug":"nevada-ramona","lat":38.8101741,"lng":-104.8232581,"cat":"food","tier":"standard"},
 {"brand":"smashburger","name":"Smashburger (Nevada & Austin Bluffs)","street":"5320 N Nevada Ave Ste 100","city":"colorado-springs","state":"co","zip":"80918","phone":"+1 719-219-0500","hours":"10:30 AM-9:30 PM Sun-Thu, 10:30 AM-10:00 PM Fri-Sat","slug":"austin-bluffs-nevada","lat":38.9043324,"lng":-104.8180639,"cat":"food","tier":"standard"},
 {"brand":"smashburger","name":"Smashburger (Highlands Ridge & Powers)","street":"9290 Highlands Rdg Hts #100","city":"colorado-springs","state":"co","zip":"80920","phone":"+1 719-308-5657","hours":"10:30 AM-9:00 PM, every day","slug":"highlands-ridge-powers","lat":38.9651463,"lng":-104.7890522,"cat":"food","tier":"standard"},
]
added = 0
for nl in new:
    if (nl['brand'], nl['slug']) not in existing:
        locs.append(nl); added += 1
json.dump(locs, open('locations.json','w'), indent=1)
print('locations added:', added, 'total:', len(locs))

tpl = open('mod-pizza-locations.html').read()
OGD = "Order Smashburger smashed-to-order Certified Angus burgers, hand-spun shakes, loaded fries and Big Dogs for delivery across Colorado Springs with Axx Express."
body = tpl
body = body.replace('MOD Pizza | Axx Express', 'Smashburger | Axx Express')
body = body.replace('Order MOD Pizza signature pizzas, build-your-own pies, salads, cheesy garlic bread and desserts for delivery across Colorado Springs with Axx Express.', OGD)
body = body.replace('https://express.axxpoc.com/mod-pizza-locations.html', 'https://express.axxpoc.com/smashburger-locations.html')
body = body.replace('--accent:#c4122f', '--accent:#d2232a').replace('content="#c4122f"', 'content="#d2232a"')
body = body.replace('<h1>MOD Pizza</h1><p>All locations across Colorado Springs. Signature pizzas, build-your-own from 30+ toppings at one price, salads, cheesy garlic bread and desserts.</p>', '<h1>Smashburger</h1><p>All locations across Colorado Springs. Certified Angus smash burgers, hand-spun shakes, loaded fries and Big Dogs.</p>')
cards = []
for l in new:
    addr = l['street'] + ', Colorado Springs, CO ' + l['zip']
    cards.append('<a class="card" href="https://express.axxpoc.com/co/colorado-springs/smashburger/%s"><div class="logo"><img src="/smashburger.svg" alt=""></div><div class="b"><h2>%s</h2><div class="addr">%s</div><div class="sub">%s &middot; Delivered by Axx Express</div><div class="sub">Hours: %s</div><span class="order">Order now &rarr;</span></div></a>' % (l['slug'], l['name'], addr, l['phone'], l['hours']))
# replace the mod card block between the hero div end and </footer>
mstart = body.index('<a class="card"')
mend = body.index('</footer>')
body = body[:mstart] + ''.join(cards) + '\n' + body[mend:]
open('smashburger-locations.html','w').write(body)
print('locations html written, cards:', len(cards))

# rebuild index.html var LOCS from locations.json
html = open('index.html').read()
start = html.index('var LOCS=[')
end = html.index('];', start) + 2
loclist = json.load(open('locations.json'))
html = html[:start] + 'var LOCS=' + json.dumps(loclist, separators=(',',':')) + html[end:]
open('index.html','w').write(html)
# guard: parse it back
m2 = re.search(r'var LOCS=(\[.*?\]);', html, re.S)
parsed = json.loads(m2.group(1))
print('LOCS guard ok:', len(parsed))
