import json, re

def mk(x): return round(x * 1.20, 2)

TOP_PAID = ['Bacon','Banana Peppers','Black Olives','Cheddar Cheese','Extra Cheese','Feta Cheese',
 'Green Olives','Green Peppers','Grilled Chicken','Ground Beef','Ham','Italian Sausage',
 'Jalapenos','Meatballs','Mushroom','Onions','Old World Pepperoni','Old World Sausage',
 'Pepperoni','Pineapple','Red Onions','Salami','Shaved Parmesan','Shredded Pep','Spinach','Steak','Tomatoes']
TOPS = {'name':'Toppings','max':8,'opts':[{'n':t,'p':mk(2.29)} for t in TOP_PAID]}
CRUSTF = {'name':'Crust Flavor','max':1,'opts':[{'n':c,'p':0} for c in ['Garlic Sauce Crust','Parm Cheese Crust','Roma Crust','Romesan Crust']]}
CRUST = {'name':'Crust','max':1,'opts':[{'n':'Original Crust','p':0},{'n':'Lite Crust','p':0},{'n':'Thick Crust','p':0},{'n':'Thin Crust','p':0},{'n':'Cauliflower Crust','p':mk(3.63)}]}
DIPS = ['Ranch Dipping Cup','Garlic Butter Dipping Cup','Pizza Sauce Dipping Cup','Buffalo Dipping Cup','Tangy BBQ Dipping Cup',"Mike's Hot Honey Dip Cup",'Jalapeno Ranch Dipping Cup','Blue Cheese Cup','Caesar Dressing','Greek Vinaigrette Dressing','Jalapeno Side Cup','Banana Pepper Side Cup']
SIDEDIPS = {'name':'Side Dips','max':3,'opts':[{'n':d,'p':mk(1.20)} for d in DIPS]}
BEVS = {'name':'Recommended Beverages','max':5,'opts':[{'n':'Pepsi','p':mk(3.62)},{'n':'Mountain Dew','p':mk(3.62)},{'n':'Dr Pepper','p':mk(2.50)},{'n':'Starry','p':mk(3.62)},{'n':'Mug Root Beer','p':mk(3.62)}]}

def size_mod(deltas):
    return {'name':'Size','req':True,'max':1,'opts':[{'n':'Small','p':0},{'n':'Medium','p':mk(deltas['M']-deltas['S'])},{'n':'Large','p':mk(deltas['L']-deltas['S'])},{'n':'XLarge','p':mk(deltas['XL']-deltas['S'])}]}

SPEC = {'S':19.95,'M':23.58,'L':27.21,'XL':30.84}
BYO  = {'S':13.90,'M':17.53,'L':19.95,'XL':22.37}
MARG = {'S':14.69,'M':18.32,'L':21.95,'XL':25.58}

PD = 'Choose your size, crust and toppings. Made with Marco\'s signature cheese blend.'
spec_names = ['All Meat','Deluxe','Pepperoni Magnifico\xae','Ultimate Magnifico','The Big Cheese','Hot Honey Magnifico',
 'The Works','Triple Pepperoni Magnifico','Garden','Hawaiian Chicken','The Philly','Pepperoni Melt',
 'Grilled Chicken Florentine','BarBQ Chicken','Sausage Magnifico','White Cheezy']
pizza_items = [{'n':n,'p':mk(SPEC['S']),'d':PD,'mods':[size_mod(SPEC),dict(CRUST),dict(CRUSTF),dict(TOPS),dict(SIDEDIPS),dict(BEVS)]} for n in spec_names]
pizza_items.append({'n':'Margherita Magnifico','p':mk(MARG['S']),'d':'Fresh mozzarella, tomatoes and basil on Marco\'s signature crust.','mods':[size_mod(MARG),dict(CRUST),dict(CRUSTF),dict(TOPS),dict(SIDEDIPS),dict(BEVS)]})
pizza_items.append({'n':'Build Your Own','p':mk(BYO['S']),'d':PD,'mods':[size_mod(BYO),dict(CRUST),dict(CRUSTF),dict(TOPS),dict(SIDEDIPS),dict(BEVS)]})

def simple(cat_items):
    return [{'n':n,'p':mk(p),'d':d} for n,p,d in cat_items]

pizzoli = simple([
 ('Pepperoni Pizzoli',10.88,'Pizza dough rolled with pepperoni and cheese, baked and sliced.'),
 ('Pepperoni & Sausage Pizzoli',10.88,'Pizza dough rolled with pepperoni, Italian sausage and cheese.'),
 ('Buffalo Chicken Pizzoli',10.88,'Pizza dough rolled with buffalo chicken and cheese.'),
 ('Chicken Bacon & Ranch Pizzoli',10.88,'Pizza dough rolled with chicken, bacon and ranch.'),
])
bowls = simple([
 ('Build Your Own Pizza Bowl',12.09,'Crustless bowl with your choice of toppings.'),
 ('Deluxe Pizza Bowl',12.09,'Crustless bowl with pepperoni, Italian sausage, mushrooms, green peppers and onions.'),
 ('Philly Pizza Bowl',12.09,'Crustless bowl with steak, onions, green peppers and mushrooms.'),
 ('Meatball Bake Pizza Bowl',15.72,'Crustless bowl with meatballs, cheese and sauce, baked.'),
])
bowls[0]['mods'] = [dict(TOPS),dict(SIDEDIPS)]
calzones = simple([
 ('Build Your Own Calzone',12.09,'Folded pizza with your choice of fillings.'),
 ('Deluxe Calzone',12.09,'Folded pizza with pepperoni, Italian sausage, mushrooms, green peppers and onions.'),
 ('Pepperoni Calzone',12.09,'Folded pizza with pepperoni and cheese.'),
])
subs = simple([
 ('Italiano Sub',12.09,'Toasted sub with Italian meats and cheese.'),
 ('Meatball Sub',12.09,'Toasted sub with meatballs and cheese.'),
 ('Steak & Cheese Sub',12.09,'Toasted sub with steak and melted cheese.'),
 ('Veggie Sub',12.09,'Toasted sub with fresh vegetables and cheese.'),
])
breads = simple([
 ('CheezyBread (12 pcs)',9.06,'Fresh-baked bread topped with cheese, served with sauce for dipping.'),
 ('Pepperoni Bread (16 pcs)',9.06,'Fresh-baked bread rolled with pepperoni and cheese.'),
 ('Breadsticks (5 sticks)',8.46,'Fresh-baked breadsticks with dipping sauce.'),
])
wings = simple([
 ('Boneless Wings',12.09,'Boneless wings, plain.'),('Buffalo Wings',12.09,'Classic buffalo wings.'),
 ('Buffalo Boneless Wings',12.09,'Boneless wings tossed in buffalo sauce.'),('BBQ Wings',12.09,'Wings tossed in BBQ sauce.'),
 ('BBQ Boneless Wings',12.09,'Boneless wings tossed in BBQ sauce.'),('Garlic Parmesan Wings',12.09,'Wings tossed in garlic parmesan.'),
 ('Garlic Parmesan Boneless Wings',12.09,'Boneless wings tossed in garlic parmesan.'),('Plain Wings',12.09,'Classic wings, plain.'),
 ('Plain Boneless Wings',12.09,'Boneless wings, plain.'),
])
salads = simple([
 ('Chicken Caesar Salad',11.69,'Crisp greens with grilled chicken and Caesar dressing.'),
 ('Garden Salad',11.69,'Fresh garden greens and vegetables.'),
 ('Greek Salad',11.69,'Garden greens with feta and Greek dressing.'),
 ('Italian Chef Salad',11.69,'Garden greens with Italian meats and cheese.'),
])
desserts = simple([
 ('CinnaSquares (9 pcs)',8.82,'Sweet baked squares with cinnamon and icing.'),
 ('Chocolate CinnaSquares (16 pcs)',8.82,'CinnaSquares with chocolate drizzle and icing.'),
 ('Double Chocolate Brownie',10.88,'Ghirardelli\xae double chocolate brownie.'),
])
extras = [
 ('Banana Pepper Side Cup',1.20),('Blue Cheese Cup',1.20),('Buffalo Dipping Cup',1.20),('Caesar Dressing',1.20),
 ('Forks',0),('Garlic Butter Dipping Cup',1.20),('Greek Vinaigrette Dressing',1.20),('Jalapeno Ranch Dipping Cup',1.20),
 ('Jalapeno Side Cup',1.20),('Knives',0),("Mike's Hot Honey\xae Dip Cup",1.20),('Napkins',0),('Parmesan Packet',0),
 ('Pizza Sauce Dipping Cup',1.20),('Plates',0),('Ranch Dipping Cup',1.20),('Side Toppings',1.20),('Tangy BBQ Dipping',1.20),
]
extras_items = [{'n':n,'p':mk(p),'d':d} for n,p,d in [(n,p,'') for n,p in extras]]
bev_items = simple([
 ('Aquafina',3.62,'Bottled water.'),('Diet Pepsi',3.62,'Bottled Diet Pepsi.'),('Lipton Sweet Tea',3.62,'Bottled sweet tea.'),
 ('Mountain Dew',3.62,'Bottled Mountain Dew.'),('Mug Root Beer',3.62,'Bottled Mug Root Beer.'),
 ('Pepsi',3.62,'Bottled Pepsi.'),('Starry',3.62,'Bottled Starry lemon-lime soda.'),('Dr Pepper',2.50,'Bottled Dr Pepper.'),
])

menu = {'brand':'marcos','name':"Marco's Pizza",'cats':[
 {'name':'Pizza','items':pizza_items},
 {'name':'Pizzoli','items':pizzoli},
 {'name':'Pizza Bowls','items':bowls},
 {'name':'Calzones','items':calzones},
 {'name':'Subs','items':subs},
 {'name':'Breads','items':breads},
 {'name':'Wings','items':wings},
 {'name':'Salads','items':salads},
 {'name':'Desserts','items':desserts},
 {'name':'Extras','items':extras_items},
 {'name':'Beverages','items':bev_items},
]}
json.dump(menu, open('menu-marcos.json','w'), ensure_ascii=False, indent=1)
print('menu items:', sum(len(c['items']) for c in menu['cats']))

svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#d81e2c"/><path d="M32 14L50 46H14z" fill="#fff"/><circle cx="32" cy="22" r="2.6" fill="#d81e2c"/><circle cx="26" cy="34" r="2.6" fill="#d81e2c"/><circle cx="38" cy="34" r="2.6" fill="#d81e2c"/><circle cx="32" cy="41" r="2.6" fill="#d81e2c"/><text x="32" y="58" font-family="Arial, sans-serif" font-size="7.5" font-weight="bold" fill="#fff" text-anchor="middle">MARCO\'S</text></svg>'
open('marcos.svg','w').write(svg)

LOCS = [
 {'brand':'marcos','name':"Marco's Pizza (Space Center Dr)",'street':'1580 Space Center Dr Ste 109','city':'colorado-springs','state':'co','zip':'80915','phone':'+1 719-573-8842','hours':'10:30 AM-11:00 PM Sun-Thu, 10:30 AM-12:00 AM Fri-Sat','slug':'space-center','lat':38.8558021,'lng':-104.7239845,'cat':'food'},
 {'brand':'marcos','name':"Marco's Pizza (Briargate)",'street':'9420 Briar Village Point Ste 170','city':'colorado-springs','state':'co','zip':'80920','phone':'+1 719-434-3773','hours':'10:30 AM-11:00 PM Sun-Thu, 10:30 AM-12:00 AM Fri-Sat','slug':'briargate','lat':38.9675595,'lng':-104.7834489,'cat':'food'},
 {'brand':'marcos','name':"Marco's Pizza (Centennial Blvd)",'street':'4935 Centennial Blvd Ste D','city':'colorado-springs','state':'co','zip':'80919','phone':'+1 719-598-0464','hours':'10:30 AM-10:00 PM Sun-Thu, 10:30 AM-11:00 PM Fri-Sat','slug':'centennial','lat':38.9037379,'lng':-104.856946,'cat':'food'},
 {'brand':'marcos','name':"Marco's Pizza (Austin Bluffs Pkwy)",'street':'4492 Austin Bluffs Pkwy','city':'colorado-springs','state':'co','zip':'80918','phone':'+1 719-203-3599','hours':'11:00 AM-11:00 PM Sun-Thu, 11:00 AM-12:00 AM Fri-Sat','slug':'austin-bluffs','lat':38.896492,'lng':-104.749115,'cat':'food'},
]

# locations.json append
locs = json.load(open('locations.json'))
have = {e.get('brand')+e.get('slug','') for e in locs}
new = [L for L in LOCS if L['brand']+L['slug'] not in have]
locs.extend(new)
json.dump(locs, open('locations.json','w'), ensure_ascii=False, indent=1)
print('locations.json:', len(locs), 'added', len(new))

# locator page from foxs template
BASE='https://express.axxpoc.com'
tpl=open('foxs-locations.html').read()
page=tpl
page=re.sub(r'<title>[^<]*</title>',"<title>Marco's Pizza | Axx Express</title>",page)
page=page.replace("<h1>Fox's Pizza Den</h1>","<h1>Marco's Pizza</h1>")
page=page.replace("/foxs.svg","/marcos.svg")
page=re.sub(r'<p>All \d+ locations across [^<]*</p>','<p>All 4 locations across Colorado Springs. Authentic Italian-style pizza, pizzoli, pizza bowls, calzones, subs, wings and more, delivered by Axx Express.</p>',page)
cards=[]
for L in LOCS:
    cards.append('<a class="card" href="%s/co/%s/marcos/%s"><div class="logo"><img src="/marcos.svg" alt=""></div><div class="b"><h2>%s</h2><div class="addr">%s, Colorado Springs, CO %s</div><div class="sub">%s &middot; Delivered by Axx Express</div><div class="sub">Hours: %s</div><span class="order">Order now &rarr;</span></div></a>' % (BASE,L['city'],L['slug'],L['name'],L['street'],L['zip'],L['phone'],L['hours']))
head=tpl[:tpl.find('<body>')]
newbody='<div class="hero"><h1>Marco\'s Pizza</h1><p>All 4 locations across Colorado Springs. Authentic Italian-style pizza, pizzoli, pizza bowls, calzones, subs, wings and more, delivered by Axx Express.</p></div>\n'+'\n'.join(cards)+'\n<footer>Delivered by Axx Express, an Axx Public Operations Center partner &middot; <a href="https://www.axxpoc.com">axxpoc.com</a></footer>\n</body>\n</html>\n'
page=head+newbody
open('marcos-locations.html','w').write(page)
print('locator cards:', page.count('class="card"'))

# index.html LOCS insert
h=open('index.html').read()
i=h.find('var LOCS=')
j=h.find('}];',i)
insert=','.join(json.dumps(L,ensure_ascii=False) for L in new)
h=h[:j+1]+','+insert+h[j+1:]
open('index.html','w').write(h)
# validate
import re as _re
seg=h[i:h.find('function esc',i)]
open('/tmp/locs_seg.js','w').write(seg)
print('LOCS marcos count in index:', h.count('"brand": "marcos"'))
