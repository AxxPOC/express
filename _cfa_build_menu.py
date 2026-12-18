import json
cap=json.load(open('_cfa_capture.json'))
def mk(x): return round(x*1.20,2)
def it(n,p,d,mods=None,img=None,cal=None):
    o={'n':n,'p':round(p,2),'d':d}
    if mods: o['mods']=mods
    if img: o['img']=img
    return o
def mod(name,opts,req=False,min_=0,max_=None):
    if max_ is None: max_=len(opts)
    return {'name':name,'req':req,'min':min_,'max':max_,'opts':opts}
def opt(n,p): return {'n':n,'p':round(p,2)}
def size_mod(pairs,base):
    # pairs: list of (label, price); base = default label price
    return mod('Size',[opt(l, round(mk(pr)-mk(base),2)) for l,pr in pairs],req=True,min_=1,max_=1)

cats=[]
# ---------- BREAKFAST ----------
S_FREE=[opt('Chick-fil-A Sauce',0),opt('Spicy Chick-fil-A Sauce',0),opt('Polynesian Sauce',0),opt('Garden Herb Ranch Sauce',0),opt('Barbeque Sauce',0),opt('Honey Mustard Sauce',0),opt('Ketchup',0),opt('No Sauce',0)]
addex=[opt('American Cheese',0.36),opt('Colby Jack Cheese',0.36),opt('Pepper Jack Cheese',0.36),opt('Folded Egg',0.84)]
bf_meals=[
 ('Chick-fil-A Chicken Biscuit Meal',7.65,'Chick-fil-A Chicken Biscuit with a side and a drink.'),
 ('Spicy Chicken Biscuit Meal',7.89,'Spicy Chicken Biscuit with a side and a drink.'),
 ('Chick-fil-A Chick-n-Minis 4 Ct Meal',8.75,'Four bite-sized Chick-n-Minis with a side and a drink.'),
 ('Chick-fil-A Chick-n-Minis 10 Ct Meal',16.29,'Ten bite-sized Chick-n-Minis with a side and a drink.'),
 ('Egg White Grill Meal',8.99,'Grilled chicken, egg whites and American cheese on an English muffin, with a side and a drink.'),
 ('Hash Brown Scramble Burrito Meal (w/ Nuggets)',8.99,'Hash browns, grilled nuggets, scrambled egg and cheese in a flour tortilla, with a side and a drink.'),
 ('Hash Brown Scramble Bowl Meal (w/ Nuggets)',8.99,'Hash browns, grilled nuggets, scrambled egg and shredded cheese in a bowl, with a side and a drink.'),
 ('Chicken, Egg & Cheese Biscuit Meal',8.65,'Boneless chicken with folded egg and American cheese on a buttermilk biscuit, with a side and a drink.'),
 ('Bacon, Egg & Cheese Biscuit Meal',7.89,'Smoked applewood bacon with folded egg and American cheese on a buttermilk biscuit, with a side and a drink.'),
 ('Sausage, Egg & Cheese Biscuit Meal',7.89,'Savory sausage with folded egg and American cheese on a buttermilk biscuit, with a side and a drink.'),
 ('Chicken, Egg & Cheese Muffin Meal',8.85,'Boneless chicken with folded egg and American cheese on a toasted English muffin, with a side and a drink.'),
 ('Bacon, Egg & Cheese Muffin Meal',8.09,'Smoked applewood bacon with folded egg and American cheese on a toasted English muffin, with a side and a drink.'),
 ('Sausage, Egg & Cheese Muffin Meal',8.09,'Savory sausage with folded egg and American cheese on a toasted English muffin, with a side and a drink.'),
]
bf_ind=[
 ('Chick-fil-A Chick-n-Minis 4 Ct',5.19,'Four bite-sized Chick-n-Minis.'),
 ('Chick-fil-A Chick-n-Minis 10 Ct',12.95,'Ten bite-sized Chick-n-Minis.'),
 ('Egg White Grill',5.49,'Grilled chicken, egg whites and American cheese on a toasted English muffin.'),
 ('Chicken Biscuit',4.09,'Boneless chicken on a warm buttermilk biscuit.'),
 ('Spicy Chicken Biscuit',4.35,'Spicy boneless chicken on a warm buttermilk biscuit.'),
 ('Hash Brown Scramble Burrito (w/ Nuggets)',5.49,'Hash browns, grilled nuggets, scrambled egg and cheese in a flour tortilla.'),
 ('Hash Brown Scramble Bowl (w/ Nuggets)',5.49,'Hash browns, grilled nuggets, scrambled egg and shredded cheese in a bowl.'),
 ('Chicken, Egg & Cheese Biscuit',5.09,'Boneless chicken with folded egg and American cheese on a buttermilk biscuit.'),
 ('Bacon, Egg & Cheese Biscuit',4.35,'Smoked applewood bacon with folded egg and American cheese on a buttermilk biscuit.'),
 ('Sausage, Egg & Cheese Biscuit',4.35,'Savory sausage with folded egg and American cheese on a buttermilk biscuit.'),
 ('Chicken, Egg & Cheese Muffin',5.29,'Boneless chicken with folded egg and American cheese on a toasted English muffin.'),
 ('Bacon, Egg & Cheese Muffin',4.55,'Smoked applewood bacon with folded egg and American cheese on a toasted English muffin.'),
]
bf_items=[it(n,mk(p),d,[mod('Add Extras',addex)]) for n,p,d in bf_meals]
bf_items+= [it(n,mk(p),d,[mod('Add Extras',addex)]) for n,p,d in bf_ind]
bf_items[4]['mods'].append(mod('Bread Choice',[opt('Buttery Biscuit',2.03)],req=False,min_=0,max_=1))  # EWG buttery biscuit swap
cats.append({'name':'Breakfast','items':bf_items})

# ---------- ENTREES ----------
gf=mod('Bun Choice',[opt('Classic Bun',0),opt('Gluten Free Bun',2.04)],req=True,min_=1,max_=1)
def sandwich(n,p,d,sauce=True,gfb=False):
    ms=[mod('Sauce',S_FREE)] if sauce else []
    if gfb: ms.append(gfb)
    return it(n,mk(p),d,ms)
ent=[
 sandwich('Chick-fil-A Chicken Sandwich',5.69,'Boneless breast of chicken, hand-breaded, with pickles on a toasted buttered bun.',gfb=True),
 sandwich('Chick-fil-A Deluxe Sandwich',6.49,'Boneless breast of chicken, hand-breaded, with green leaf lettuce, tomato, and American cheese on a toasted buttered bun.',gfb=True),
 sandwich('Spicy Chicken Sandwich',6.09,'Boneless breast of chicken seasoned in a spicy marinade, hand-breaded, with pickles on a toasted buttered bun.',gfb=True),
 sandwich('Spicy Deluxe Sandwich',6.89,'Spicy hand-breaded chicken with green leaf lettuce, tomato, and Pepper Jack cheese on a toasted buttered bun.',gfb=True),
 sandwich('Grilled Chicken Sandwich',7.09,'Grilled boneless breast of chicken with lettuce and tomato on a toasted multigrain bun.',gfb=True),
 sandwich('Grilled Chicken Club Sandwich',9.05,'Grilled chicken with Colby Jack cheese, bacon, lettuce and tomato on a toasted multigrain bun.',gfb=True),
]
def nug(n,p,cal,grilled=False):
    d='Bite-sized pieces of boneless chicken breast, '+('grilled' if grilled else 'seasoned and hand-breaded')+'.'+(' Fully cooked, 80 cal per serving.' if grilled else '')
    return it(n,mk(p),d,[mod('Sauce',S_FREE)])
ent+= [nug('Chick-fil-A Nuggets 5 Ct',3.65,130),nug('Chick-fil-A Nuggets 8 Ct',5.79,130),nug('Chick-fil-A Nuggets 12 Ct',7.79,130),nug('Chick-fil-A Nuggets 30 Ct',19.45,130)]
ent+= [nug('Grilled Nuggets 5 Ct',4.10,80,True),nug('Grilled Nuggets 8 Ct',6.49,80,True),nug('Grilled Nuggets 12 Ct',9.29,80,True),nug('Grilled Nuggets 30 Ct',23.19,80,True)]
ent+= [it('Chick-fil-A Chick-n-Strips 2 Ct',mk(4.09),'Two marinated and hand-breaded chicken tenders.',[mod('Sauce',S_FREE)]),
 it('Chick-fil-A Chick-n-Strips 3 Ct',mk(5.89),'Three marinated and hand-breaded chicken tenders.',[mod('Sauce',S_FREE)]),
 it('Chick-fil-A Chick-n-Strips 4 Ct',mk(7.59),'Four marinated and hand-breaded chicken tenders.',[mod('Sauce',S_FREE)]),
 it('Chick-fil-A Chick-n-Strips 10 Ct',mk(18.99),'Ten marinated and hand-breaded chicken tenders.',[mod('Sauce',S_FREE)]),
 it('Chick-fil-A Cool Wrap',mk(8.79),'Sliced grilled chicken with green leaf lettuce, shredded carrots and red cabbage, tossed with shaved Monterey Jack and Cheddar, wrapped in a flaxseed flour flat bread.',[mod('Protein',[opt('Grilled Chicken (sliced)',0),opt('Grilled Nuggets',0)],req=True,min_=1,max_=1),mod('Sauce',S_FREE)]),
 it('Spicy Cool Wrap',mk(8.79),'Spicy sliced chicken with green leaf lettuce, shredded carrots and red cabbage, tossed with shaved Monterey Jack and Cheddar, wrapped in a flaxseed flour flat bread.',[mod('Protein',[opt('Spicy Chicken (sliced)',0),opt('Spicy Nuggets',0)],req=True,min_=1,max_=1),mod('Sauce',S_FREE)]),
 it('Southwest Veggie Wrap',mk(8.29),'A mix of shredded Monterey Jack and Cheddar, crunchy bell peppers, black beans and corn tossed in a chili lime vinaigrette, wrapped in a flaxseed flour flat bread.'),
 it('Chick-fil-A Filet (a la carte)',mk(5.44),'One hand-breaded boneless breast of chicken, a la carte.'),
 it('Grilled Filet (a la carte)',mk(6.04),'One marinated grilled boneless breast of chicken, a la carte.'),
 it('Spicy Filet (a la carte)',mk(5.84),'One spicy hand-breaded boneless breast of chicken, a la carte.'),
]
cats.append({'name':'Entrees','items':ent})

# ---------- SALADS ----------
prot=[opt('w/ Nuggets',0),opt('w/ Grilled Nuggets',0),opt('w/ Grilled Filet',0),opt('w/ Grilled Filet (Cold)',0)]
cats.append({'name':'Salads','items':[
 it('Cobb Salad',mk(9.99),'Chopped grilled nuggets, roasted corn, shredded Monterey Jack and Cheddar, crumbled bacon, sliced hard boiled egg and grape tomatoes on a fresh blend of romaine lettuce and baby greens, served with Avocado Lime Ranch Dressing.',[mod('Protein',prot,req=True,min_=1,max_=1)]),
 it('Spicy Southwest Salad',mk(10.19),'Spicy grilled chicken, roasted corn and bell peppers, black beans and pepita seeds on a fresh blend of romaine lettuce and baby greens, served with Creamy Salsa Dressing.',[mod('Protein',prot,req=True,min_=1,max_=1)]),
 it('Market Salad',mk(10.19),'Sliced grilled chicken, strawberries, blueberries, shredded red cabbage and carrots, sliced apples and harvested romaine and mixed baby greens, served with Fresh Fruit Balsamic Dressing.',[mod('Protein',prot,req=True,min_=1,max_=1)]),
]})

# ---------- SIDES ----------
side_items=[
 it('Chick-fil-A Waffle Potato Fries',mk(2.79),'Waffle-shaped potatoes, cooked in canola oil until crispy outside and tender inside.',[size_mod([('Small',2.79),('Medium',2.79),('Large',2.79)],2.79)]),
 it('Fruit Cup',mk(4.45),'Diced strawberries, mandarin orange segments, red and green apple chunks and blueberries, served chilled.',[size_mod([('Small',4.45),('Medium',4.45),('Large',4.45)],4.45)]),
 it('Side Salad',mk(4.49),'A blend of romaine lettuce and baby greens topped with grape tomatoes and shredded Monterey Jack and Cheddar, served with Avocado Lime Ranch Dressing.',[mod('Add Toppings',[opt('Grape Tomatoes',0.96),opt('Bacon Crumbles',0.96),opt('Sliced Egg',0.96),opt('Shredded Monterey Jack and Cheddar',0.36)])]),
 it('Chicken Noodle Soup',mk(4.35),'Chopped chicken, egg noodles, celery and carrots in a savory broth.',[size_mod([('Cup',4.35),('Bowl',4.35)],4.35)]),
 it('Chicken Tortilla Soup',mk(5.95),'Shredded chicken, navy and black beans, corn, tomatoes and mild spices in a tomato-based broth, topped with seasoned tortilla strips.',[size_mod([('Cup',5.95),('Bowl',5.95)],5.95)]),
 it('Kale Crunch Side',mk(4.45),'Chopped kale and cabbage tossed in an apple cider and Dijon mustard vinaigrette, topped with roasted almonds.'),
 it('Berry Parfait',mk(4.99),'Vanilla Greek yogurt layered with strawberries, blueberries and a side of Harvest Nut Granola.',[mod('Granola',[opt('With Granola',0),opt('Without Granola',0)],req=True,min_=1,max_=1)]),
 it('Original Flavor Waffle Potato Chips',mk(2.39),'Waffle-shaped potato chips with sea salt.',[size_mod([('Small',2.39),('Medium',2.39),('Large',2.39)],2.39)]),
 it('Chick-fil-A Sauce Flavored Waffle Potato Chips',mk(2.39),'Waffle-shaped potato chips seasoned with Chick-fil-A Sauce flavor.',[size_mod([('Small',2.39),('Medium',2.39),('Large',2.39)],2.39)]),
 it('Buddy Fruits Apple Sauce',mk(2.59),'3.2 oz squeezable apple sauce pouch.'),
]
cats.append({'name':'Sides','items':side_items})

# ---------- KIDS ----------
kid_side=[opt('Small Chick-fil-A Waffle Potato Fries',0),opt('Small Fruit Cup',0),opt('Buddy Fruits Apple Sauce',0),opt('Original Flavor Waffle Potato Chips',0),opt('Chick-fil-A Sauce Flavored Waffle Potato Chips',0)]
kid_drink=[opt("1% Milk",0),opt("1% Chocolate Milk",0),opt('Honest Kids Apple Juice',0),opt('DASANI Bottled Water',0),opt('Simply Orange',0),opt('Small Coca-Cola',0),opt('Small Sprite',0),opt('Small Dr Pepper',0),opt('Small Diet Dr Pepper',0),opt('Small Coke Zero Sugar',0),opt('Small Coca-Cola Cherry',0),opt('Small Fanta Orange',0),opt('Small Hi-C Fruit Punch',0),opt("Small Barq's Root Beer",0),opt('Small Chick-fil-A Lemonade',0),opt('Small Chick-fil-A Diet Lemonade',0),opt('Small Sunjoy',0),opt('Small Sweetened Iced Tea',0),opt('Small Unsweetened Iced Tea',0)]
kid=[mod("Kid's Side",kid_side,req=True,min_=1,max_=1),mod("Kid's Drink",kid_drink,req=True,min_=1,max_=1),mod('Sauce',S_FREE)]
cats.append({'name':"Kid's Meals",'items':[
 it("Chick-fil-A Nuggets Kid's Meal (5 Ct)",mk(6.85),"5-count Nuggets with a kid's side, a kid's drink and a surprise.",kid),
 it("Chick-n-Strips Kid's Meal (2 Ct)",mk(6.85),"2-count Chick-n-Strips with a kid's side, a kid's drink and a surprise.",kid),
 it("Grilled Nuggets Kid's Meal (5 Ct)",mk(6.85),"5-count Grilled Nuggets with a kid's side, a kid's drink and a surprise.",kid),
]})

# ---------- TREATS ----------
shake=[mod('Extras',[opt('Whipped Cream',0),opt('Cherry',0)],req=False,min_=0,max_=2)]
cookie=[size_mod([('1 Ct',1.85),('6 Ct',10.45)],1.85)]
treats=[
 it('Chocolate Chunk Cookie',mk(1.85),'Baked daily with semi-sweet dark and milk chocolate chunks and oats.',cookie),
 it('Chocolate Fudge Brownie',mk(2.35),'Rich chocolate brownie with dark and semi-sweet chocolate chunks.'),
 it('Vanilla Milkshake',mk(5.09),'Hand-spun Icedream with vanilla flavor.',shake),
 it('Cookies & Cream Milkshake',mk(5.09),'Hand-spun Icedream with chocolate sandwich cookie pieces.',shake),
 it('Strawberry Milkshake',mk(5.09),'Hand-spun Icedream with strawberry flavor.',shake),
 it('Chocolate Milkshake',mk(5.09),'Hand-spun Icedream with chocolate flavor.',shake),
 it('Peppermint Chip Milkshake',mk(5.49),'Hand-spun Icedream with peppermint flavor and chocolate chips. Seasonal.',shake),
 it('Frosted Lemonade',mk(4.89),'Icedream hand-spun with Chick-fil-A Lemonade.',[mod('Lemonade',[opt('Lemonade',0),opt('Diet Lemonade',0)],req=True,min_=1,max_=1),mod('Extras',[opt('Strawberry Syrup',0.48)])]),
 it('Pineapple Dragonfruit Frosted Lemonade',mk(5.29),'Icedream hand-spun with Pineapple Dragonfruit Lemonade. Limited time.',[mod('Lemonade',[opt('Lemonade',0),opt('Diet Lemonade',0)],req=True,min_=1,max_=1)]),
 it('Icedream Cone',mk(1.99),'Vanilla Icedream in a cone.',[mod('Extras',[opt('Chocolate Syrup',0.48),opt('Strawberry Syrup',0.48),opt('Cookie Crumbles',0.48)])]),
 it('Icedream Cup',mk(1.69),'Vanilla Icedream in a cup.',[mod('Extras',[opt('Chocolate Syrup',0.48),opt('Strawberry Syrup',0.48),opt('Cookie Crumbles',0.48)])]),
]
treats+= [it(n,mk(4.49),'Fountain beverage hand-spun with a swirl of Icedream dessert.') for n in [i['name'] for i in cap['treats']['frosted_sodas']['items']]]
cats.append({'name':'Treats','items':treats})

# ---------- FLOATS ----------
cats.append({'name':'Floats','items':[it(i['name'],mk(4.49),i.get('desc','Fountain beverage with a swirl of Icedream dessert.')) for i in cap['floats']['items']]})

# ---------- DRINKS ----------
SZ=[('Small',0),('Medium',0),('Large',0)]
def sized(name,s,m,l,d=None,mods=None):
    base=sized2(name,s,m,l,d)
    return base
def sized2(name,s,m,l,d):
    return it(name,mk(m),d,[size_mod([('Small',s),('Medium',m),('Large',l)],m)])
drinks=[
 sized2('Sweetened Iced Tea',2.09,2.55,2.95,'Freshly-brewed sweetened iced tea.'),
 sized2('Unsweetened Iced Tea',2.09,2.55,2.95,'Freshly-brewed unsweetened iced tea.'),
 sized2('Half & Half Iced Tea',2.09,2.55,2.95,'Half sweetened tea, half unsweetened tea.'),
 sized2('Chick-fil-A Lemonade',2.49,2.95,3.35,'Freshly squeezed lemonade.'),
 sized2('Chick-fil-A Diet Lemonade',2.49,2.95,3.35,'Freshly squeezed diet lemonade, sweetened with Splenda.'),
 sized2('Half & Half Lemonade',2.49,2.95,3.35,'Half lemonade, half diet lemonade.'),
 sized2('Sunjoy (1/2 Sweet Tea, 1/2 Lemonade)',2.49,2.95,3.35,'Half sweet tea, half lemonade.'),
 sized2('Sunjoy (1/2 Unsweet Tea, 1/2 Lemonade)',2.49,2.95,3.35,'Half unsweet tea, half lemonade.'),
 sized2('Sunjoy (1/2 Sweet Tea, 1/2 Diet Lemonade)',2.49,2.95,3.35,'Half sweet tea, half diet lemonade.'),
 sized2('Sunjoy (1/2 Unsweet Tea, 1/2 Diet Lemonade)',2.49,2.95,3.35,'Half unsweet tea, half diet lemonade.'),
 it('Pineapple Dragonfruit Frosted Iced Tea',mk(3.25),'Iced tea with pineapple dragonfruit flavor. Limited time.',[mod('Tea',[opt('Sweet Tea',0),opt('Unsweetened Tea',0)],req=True,min_=1,max_=1)]),
 it('Pineapple Dragonfruit Lemonade',mk(3.65),'Lemonade with pineapple dragonfruit flavor. Limited time.',[mod('Lemonade',[opt('Lemonade',0),opt('Diet Lemonade',0)],req=True,min_=1,max_=1)]),
 it('Pineapple Dragonfruit & Sprite',mk(3.25),'Sprite with pineapple dragonfruit flavor. Limited time.'),
]
for n in ['Coca-Cola','Diet Coke','Sprite','Dr Pepper','Diet Dr Pepper','Coke Zero Sugar','Coca-Cola Cherry','Hi-C Fruit Punch',"Barq's Root Beer",'Fanta Orange']:
    drinks.append(sized2(n,2.09,2.55,2.95,n+' served ice cold.'))
cats.append({'name':'Drinks','items':drinks})

# ---------- GALLONS ----------
gal=[
 it('Chick-fil-A Lemonade Gallon',mk(12.25),'One gallon of freshly squeezed lemonade. Serves about 5.',[mod('Lemonade',[opt('Lemonade',0),opt('Diet Lemonade',0),opt('Half Lemonade, Half Diet Lemonade',0)],req=True,min_=1,max_=1)]),
 it('Iced Tea Gallon',mk(6.50),'One gallon of freshly brewed iced tea.',[mod('Tea',[opt('Sweetened',0),opt('Unsweetened',0),opt('Half Sweet, Half Unsweet',0)],req=True,min_=1,max_=1)]),
 it('Sunjoy Gallon',mk(10.50),'One gallon of half tea, half lemonade.',[mod('Blend',[opt('1/2 Sweet Tea, 1/2 Lemonade',0),opt('1/2 Unsweet Tea, 1/2 Lemonade',0),opt('1/2 Unsweet Tea, 1/2 Diet Lemonade',0),opt('1/2 Sweet Tea, 1/2 Diet Lemonade',0)],req=True,min_=1,max_=1)]),
 it('Pineapple Dragonfruit Lemonade Gallon',mk(15.25),'One gallon of lemonade with pineapple dragonfruit flavor. Limited time.',[mod('Lemonade',[opt('Lemonade',0),opt('Diet Lemonade',0)],req=True,min_=1,max_=1)]),
 it('Pineapple Dragonfruit Iced Tea Gallon',mk(9.50),'One gallon of iced tea with pineapple dragonfruit flavor. Limited time.',[mod('Tea',[opt('Sweet Tea',0),opt('Unsweetened Tea',0)],req=True,min_=1,max_=1)]),
 it('Pineapple Dragonfruit Sunjoy Gallon',mk(13.50),'One gallon of half tea, half lemonade with pineapple dragonfruit flavor. Limited time.',[mod('Blend',[opt('1/2 Sweet Tea, 1/2 Lemonade',0),opt('1/2 Unsweet Tea, 1/2 Lemonade',0),opt('1/2 Unsweet Tea, 1/2 Diet Lemonade',0),opt('1/2 Sweet Tea, 1/2 Diet Lemonade',0)],req=True,min_=1,max_=1)]),
]
cats.append({'name':'Gallons','items':gal})

# ---------- MILK/JUICE/WATER ----------
mjw=[
 it('1% Milk',mk(2.05),'White 1% milk.'),
 it('1% Chocolate Milk',mk(2.05),'Chocolate 1% milk.'),
 it('Honest Kids Apple Juice',mk(2.05),'Organic apple juice box with a straw.'),
 it('Simply Orange Juice',mk(3.29),'100% pure-squeezed, pasteurized orange juice.'),
 it('DASANI Bottled Water',mk(2.39),'20 oz bottle of water.'),
 it('Bag of Ice',mk(2.59),'5 lb bag of ice cubes.'),
 it('Cup of Ice',0.0,'A cup of ice.'),
 it('Cup of Water',0.0,'A cup of water.'),
]
cats.append({'name':'Milk, Juice & Water','items':mjw})

# ---------- COFFEE ----------
def cof(n,p,d,mods=None): return it(n,mk(p),d,mods)
iv=[opt('Vanilla',0),opt('Caramel',0),opt('Mocha',0),opt('Original Unsweetened',0)]
cv=[opt('Caramel',0),opt('Vanilla',0),opt('Mocha',0),opt('Original',0)]
coffee=[
 cof('Iced Coffee',4.25,'Iced coffee with milk and cane sugar.',[mod('Flavor',iv,req=True,min_=1,max_=1)]),
 cof('Peppermint Iced Coffee',4.65,'Iced coffee with peppermint flavor and chocolate. Refreshed recipe.'),
 cof('Cream Cold Brew',4.85,'Cold brew blended with cream.',[mod('Flavor',cv,req=True,min_=1,max_=1)]),
 cof('Peppermint Cream Cold Brew',5.25,'Cold brew blended with cream and peppermint flavor. New.'),
 cof('Hot Coffee',2.35,'Freshly brewed hot coffee.'),
 cof('Peppermint Hot Coffee',2.75,'Hot coffee with peppermint flavor and chocolate.'),
 cof('Frosted Coffee',4.89,'Cold-brewed coffee hand-spun with Icedream.',[mod('Extras',[opt('Cookie Crumbles',0.48)])]),
 cof('Peppermint Chip Frosted Coffee',5.29,'Frosted coffee with peppermint flavor and chocolate chips. Limited time.',[mod('Extras',[opt('Chocolate Syrup',0.48),opt('Cookie Crumbles',0.48)])]),
]
cats.append({'name':'Coffee','items':coffee})

# ---------- FAMILY STYLE ----------
cats.append({'name':'Family Style','items':[
 it('Chick-fil-A Nuggets Family Style Meal',mk(40.63),'30-count Nuggets with your choice of 4 sides, 4 treats and sauces. Serves 4.'),
 it('Chick-n-Strips Family Style Meal',mk(40.63),'10-count Chick-n-Strips with your choice of 4 sides, 4 treats and sauces. Serves 4.'),
 it('Grilled Nuggets Family Style Meal',mk(43.63),'30-count Grilled Nuggets with your choice of 4 sides, 4 treats and sauces. Serves 4.'),
]})

# ---------- SAUCES ----------
img='https://www.cfacdn.com/img/order/menu/Mobile/Modifiers/Sauces/8ozBottledSauce/Apr2020_8ozBottle_'
S=[('8oz Chick-fil-A Sauce','CFA','An 8-ounce, squeezable bottle of our signature Chick-fil-A Sauce.'),
 ('8oz Polynesian Sauce','Poly','An 8-ounce, squeezable bottle of this sweet and sour sauce with a strong, tangy flavor.'),
 ('8oz Garden Herb Ranch Sauce','Ranch','An 8-ounce, squeezable bottle of this creamy buttermilk ranch sauce with savory garlic, onion, and herb flavors.'),
 ('8oz Barbeque Sauce','BBQ','An 8-ounce, squeezable bottle of our classic barbeque sauce, seasoned with spices, onion and garlic for a rich and bold flavor.'),
 ('8oz Honey Mustard Sauce','HoneyMust','An 8-ounce, squeezable bottle of this savory sauce with the robust flavor of mustard and spices combined with the sweetness of honey.')]
cats.append({'name':'Sauces','items':[it(n,mk(3.00),d,img=img+t+'_mobile.webp') for n,t,d in S]})

menu={'brand':'chick-fil-a','name':'Chick-fil-A','cats':cats}
n_items=sum(len(c['items']) for c in cats)
print('cats:',[(c['name'],len(c['items'])) for c in cats])
print('total items:',n_items)
json.dump(menu,open('menu-chick-fil-a.json','w'),indent=1,ensure_ascii=False)
print('written menu-chick-fil-a.json')
