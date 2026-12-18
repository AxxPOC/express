import json, re

cap = json.load(open('_chip_capture.json'))
def T(k):
    s = k.replace('_',' ')
    if s.startswith('beef barbacoa'): return 'Beef Barbacoa'
    return ' '.join(w.capitalize() for w in s.split())

def mk(x): return round(x * 1.20, 2)
def it(n, p, d, mods=None):
    o = {'n': n, 'p': round(p, 2), 'd': d}
    if mods: o['mods'] = mods
    return o
def mod(name, opts, req=False, min_=0, max_=None):
    if max_ is None: max_ = len(opts)
    return {'name': name, 'req': req, 'min': min_, 'max': max_, 'opts': [{'n': n, 'p': round(p, 2)} for n, p in opts]}

# ---------- shared option groups ----------
RICE = mod('Rice', [('White Rice', 0), ('Brown Rice', 0), ('No Rice', 0)], req=True, min_=1, max_=1)
BEANS = mod('Beans', [('Black Beans', 0), ('Pinto Beans', 0), ('No Beans', 0)], req=True, min_=1, max_=1)
TOPS = mod('Toppings', [('Fresh Tomato Salsa', 0), ('Roasted Chili-Corn Salsa', 0), ('Tomatillo-Green Chili Salsa', 0),
                        ('Tomatillo-Red Chili Salsa', 0), ('Sour Cream', 0), ('Fajita Veggies', 0),
                        ('Shredded Cheese', 0), ('Shredded Romaine Lettuce', 0)], min_=0, max_=8)
def addons(queso):
    o = [('Double Wrap with Tortilla', mk(0.50)), ('Guacamole', mk(2.95))]
    if queso: o.append(('Queso Blanco', mk(1.70)))
    return mod('Add-Ons', o, min_=0, max_=3)

PB = {T(k): v for k, v in cap['store_prices']['proteins_burrito_bowl_salad_tacos'].items()}
PQ = {T(k): v for k, v in cap['store_prices']['proteins_quesadilla'].items()}
KB = {T(k): v for k, v in cap['store_prices']['kids_build_your_own'].items()}
KQ = {T(k): v for k, v in cap['store_prices']['kids_quesadilla'].items()}
FM = {T(k): v for k, v in cap['store_prices']['family_meals'].items()}
HP = {T(k): v for k, v in cap['store_prices']['high_protein_menu'].items()}
CD = {T(k): v for k, v in cap['store_prices']['chips_dips'].items()}
DR = {k: v for k, v in cap['store_prices']['drinks'].items()}

cats = []

# ---------- BURRITOS ----------
bur = []
burd = {
 'Chicken': 'Adobo chicken with rice, beans and your choice of free toppings in a warm flour tortilla.',
 'Steak': 'Grilled steak with rice, beans and your choice of free toppings in a warm flour tortilla.',
 'Beef Barbacoa': 'Slow-braised barbacoa with rice, beans and your choice of free toppings in a warm flour tortilla.',
 'Carnitas': 'Slow-braised pork carnitas with rice, beans and your choice of free toppings in a warm flour tortilla.',
 'Sofritas': 'Braised plant-based sofritas with rice, beans and your choice of free toppings in a warm flour tortilla.',
 'Veggie': 'Guacamole, beans, rice and your choice of free toppings in a warm flour tortilla.',
 'Smoked Brisket': 'Smoked brisket with rice, beans and your choice of free toppings in a warm flour tortilla.',
}
for k in ['Chicken','Steak','Beef Barbacoa','Carnitas','Sofritas','Veggie','Smoked Brisket']:
    lbl = 'Smoked Brisket' if k == 'Smoked Brisket' else k
    bur.append(it(lbl + ' Burrito', mk(PB[k]), burd[k], [RICE, BEANS, TOPS, addons(True)]))
cats.append({'name': 'Burritos', 'items': bur})

# ---------- BURRITO BOWLS ----------
def bowldesc(k):
    return 'Adobo chicken bowl with rice, beans and your choice of free toppings.' if k == 'Chicken' else None
names = ['Chicken','Steak','Beef Barbacoa','Carnitas','Sofritas','Veggie','Smoked Brisket']
bows = []
for k in names:
    d = bowldesc(k) or f'{k} bowl with rice, beans and your choice of free toppings.'
    if k == 'Sofritas': d = 'Plant-based sofritas bowl with rice, beans and your choice of free toppings.'
    if k == 'Veggie': d = 'Guacamole, rice, beans and your choice of free toppings in a bowl.'
    if k == 'Smoked Brisket': d = 'Smoked brisket bowl with rice, beans and your choice of free toppings.'
    bows.append(it(f'{k} Burrito Bowl' if k != 'Beef Barbacoa' else 'Beef Barbacoa Burrito Bowl', mk(PB[k]), d, [RICE, BEANS, TOPS, addons(True)]))
cats.append({'name': 'Burrito Bowls', 'items': bows})

# ---------- SALADS ----------
sals = []
for k in names:
    d = f'{k} on a bed of supergreens and romaine with your choice of free toppings and chipotle-honey vinaigrette.'
    if k == 'Veggie': d = 'Guacamole on a bed of supergreens and romaine with free toppings and chipotle-honey vinaigrette.'
    sals.append(it(f'{k} Salad' if k != 'Beef Barbacoa' else 'Beef Barbacoa Salad', mk(PB[k]), d, [TOPS, addons(True)]))
cats.append({'name': 'Salads', 'items': sals})

# ---------- QUESADILLAS ----------
qs = []
qnames = ['Chicken','Steak','Beef Barbacoa','Carnitas','Sofritas','Cheese Only','Smoked Brisket']
qd = {'Chicken':'Melty cheese and chicken folded in a warm flour tortilla. Includes 3 sides.',
 'Steak':'Melty cheese and steak folded in a warm flour tortilla. Includes 3 sides.',
 'Beef Barbacoa':'Melty cheese and barbacoa folded in a warm flour tortilla. Includes 3 sides.',
 'Carnitas':'Melty cheese and carnitas folded in a warm flour tortilla. Includes 3 sides.',
 'Sofritas':'Melty cheese and plant-based sofritas folded in a warm flour tortilla. Includes 3 sides.',
 'Cheese Only':'Melty cheese folded in a warm flour tortilla. Includes guacamole and 3 sides.',
 'Smoked Brisket':'Melty cheese and smoked brisket folded in a warm flour tortilla. Includes 3 sides.'}
SIDES = mod('Included Sides', [('Sour Cream',0),('Fajita Veggies',0),('White Rice',0),('Black Beans',0),
    ('Fresh Tomato Salsa',0),('Tomatillo-Red Chili Salsa',0),('Tomatillo-Green Chili Salsa',0),
    ('Roasted Chili-Corn Salsa',0)], req=True, min_=1, max_=3)
QADD = mod('Add-Ons', [('Guacamole', mk(2.95)), ('Queso Blanco', mk(2.95))], min_=0, max_=2)
for k in qnames:
    qs.append(it(f'{k} Quesadilla' if k != 'Cheese Only' else 'Cheese Only Quesadilla', mk(PQ[k]), qd[k], [SIDES, QADD]))
cats.append({'name': 'Quesadillas', 'items': qs})

# ---------- TACOS ----------
ts = []
for k in names:
    d = f'Warm tortillas with {k.lower() if k not in ("Chicken","Steak") else k.lower()} and your choice of up to 5 free toppings.'
    if k == 'Smoked Brisket': d = 'Warm tortillas with smoked brisket and your choice of up to 5 free toppings.'
    if k == 'Sofritas': d = 'Warm tortillas with plant-based sofritas and your choice of up to 5 free toppings.'
    if k == 'Veggie': d = 'Warm tortillas with guacamole and your choice of up to 5 free toppings.'
    ts.append(it(f'{k} Tacos', mk(PB[k]), d, [
        mod('Taco Count', [('Three Tacos', 0), ('One Taco', 0)], req=True, min_=1, max_=1),
        mod('Tortilla', [('Crispy Corn Tortilla', 0), ('Soft Flour Tortilla', 0)], req=True, min_=1, max_=1),
        TOPS, addons(True)]))
cats.append({'name': 'Tacos', 'items': ts})

# ---------- KID'S MEALS ----------
KM = mod('Tortillas', [('2 Soft Flour Tortillas', 0), ('2 Crispy Corn Tortillas', 0)], req=True, min_=1, max_=1)
KS = mod("Kid's Side", [("Kid's Chips", 0), ("Kid's Fruit", 0)], req=True, min_=1, max_=1)
KD = mod("Kid's Drink", [('Organic Chocolate Milk', 0), ('Organic Milk', 0), ('16 fl oz Soda / Iced Tea', 0), ('Organic Apple Juice', 0)], req=True, min_=1, max_=1)
kids = []
kbnames = ['Chicken','Steak','Beef Barbacoa','Carnitas','Sofritas','Queso Blanco','Guacamole','Smoked Brisket']
for k in kbnames:
    kids.append(it(f"Kid's Build Your Own ({k})", mk(KB[k]), "Two tortillas, two toppings, a side and a drink.", [KM, KS, KD]))
kids[5]['d'] = "Two tortillas with warm queso blanco, two toppings, a side and a drink."
kids[6]['d'] = "Two tortillas with guacamole, two toppings, a side and a drink."
kids[7]['d'] = "Two tortillas with smoked brisket, two toppings, a side and a drink."
kqnames = ['Smoked Brisket','Chicken','Steak','Beef Barbacoa','Carnitas','Guacamole','Sofritas','Cheese Only']
for k in kqnames:
    d = f"Kid's quesadilla with {k.lower()}, served with rice and beans, a side and a drink."
    kids.append(it(f"Kid's Quesadilla ({k})", mk(KQ[k]), d, [KS, KD]))
cats.append({'name': "Kid's Meals", 'items': kids})

# ---------- FAMILY MEALS ----------
fam = []
fd = {'Smoked Brisket':'Smoked brisket with white rice, black beans, cheese, lettuce, salsas, sour cream, guacamole and chips. Serves 4-6. Limit one per bag.',
 'Chicken':'Adobo chicken with white rice, black beans, cheese, lettuce, salsas, sour cream, guacamole and chips. Serves 4-6. Limit one per bag.',
 'Steak':'Grilled steak with white rice, black beans, cheese, lettuce, salsas, sour cream, guacamole and chips. Serves 4-6. Limit one per bag.',
 'Sofritas':'Plant-based sofritas with white rice, black beans, cheese, lettuce, salsas, sour cream and chips. Serves 4-6. Limit one per bag.',
 '2 Large Chips & 3 Large Sides':'Two large chips with large queso blanco, large guacamole and large fresh tomato salsa. Serves 4-6. Limit one per bag.'}
for k, p in FM.items():
    fam.append(it(f'Family Meal - {k}' if k != '2_large_chips_3_large_sides' else '2 Large Chips & 3 Large Sides', mk(p), fd.get(k, '')))
cats.append({'name': 'Family Meals', 'items': fam})

# ---------- HIGH PROTEIN MENU ----------
hp = []
hpd = {
 'Double High Protein Bowl':'Double adobo chicken, light white rice, black beans, fajita veggies, fresh tomato salsa, Monterey Jack cheese and shredded lettuce. 81g protein.',
 'High Protein-High Fiber Bowl':'Adobo chicken, light brown rice, black beans, fajita veggies, corn salsa, fresh tomato salsa and lettuce. 46g protein.',
 'High Protein Taco':'Soft flour tortilla with adobo chicken, fajita veggies, fresh tomato salsa, Monterey Jack cheese and lettuce. 15g protein.',
 'High Protein Cup - Chicken':'A side of freshly grilled adobo chicken. 32g protein.',
 'High Protein Cup - Steak':'A side of freshly grilled steak. 21g protein.',
 'High Protein - Low Calorie Salad':'Adobo chicken, supergreens mix, fajita veggies, fresh tomato salsa and guacamole. 36g protein.',
 'Double High Protein Burrito':'Double adobo chicken, fajita veggies, fresh tomato salsa, Monterey Jack cheese and lettuce. 79g protein.'}
HP_RAW = cap['store_prices']['high_protein_menu']
hp.append(it('Double High Protein Bowl', mk(HP_RAW['double_high_protein_bowl']), hpd['Double High Protein Bowl']))
hp.append(it('High Protein-High Fiber Bowl', mk(HP_RAW['high_protein_high_fiber_bowl']), hpd['High Protein-High Fiber Bowl']))
hp.append(it('High Protein Taco', mk(HP_RAW['high_protein_taco']), hpd['High Protein Taco']))
hp.append(it('High Protein Cup - Chicken', mk(HP_RAW['high_protein_cup_chicken']), hpd['High Protein Cup - Chicken']))
hp.append(it('High Protein Cup - Steak', mk(HP_RAW['high_protein_cup_steak']), hpd['High Protein Cup - Steak']))
hp.append(it('High Protein - Low Calorie Salad', mk(HP_RAW['high_protein_low_calorie_salad']), hpd['High Protein - Low Calorie Salad']))
hp.append(it('Double High Protein Burrito', mk(HP_RAW['double_high_protein_burrito']), hpd['Double High Protein Burrito']))

cats.append({'name': 'High Protein Menu', 'items': hp})

# ---------- CHIPS & DIPS ----------
cdnames = {'Chips':'chips','Chili Lime Chips':'chili_lime_chips','Chips & Guacamole':'chips_guacamole',
 'Chili Lime Chips & Guacamole':'chili_lime_chips_guacamole','Large Chips':'large_chips','Large Chili Lime Chips':'large_chili_lime_chips',
 'Large Chips & Large Guacamole':'large_chips_large_guacamole','Large Chili Lime Chips & Large Guacamole':'large_chili_lime_chips_large_guacamole',
 'Chips & Fresh Tomato Salsa':'chips_fresh_tomato_salsa','Chili Lime Chips & Fresh Tomato Salsa':'chili_lime_chips_fresh_tomato_salsa',
 'Chips & Tomatillo-Red Chili Salsa':'chips_tomatillo_red','Chili Lime Chips & Tomatillo-Red Chili Salsa':'chili_lime_chips_tomatillo_red',
 'Chips & Tomatillo-Green Chili Salsa':'chips_tomatillo_green','Chili Lime Chips & Tomatillo-Green Chili Salsa':'chili_lime_chips_tomatillo_green',
 'Chips & Roasted Chili-Corn Salsa':'chips_roasted_chili_corn','Chili Lime Chips & Roasted Chili-Corn Salsa':'chili_lime_chips_roasted_chili_corn',
 'Chips & Queso Blanco':'chips_queso_blanco','Chili Lime Chips & Queso Blanco':'chili_lime_chips_queso_blanco',
 'Large Chips & Large Queso Blanco':'large_chips_large_queso_blanco','Large Chili Lime Chips & Large Queso Blanco':'large_chili_lime_chips_large_queso_blanco'}
CD_RAW = cap['store_prices']['chips_dips']
cds = [it(n, mk(CD_RAW[k]), n) for n, k in cdnames.items()]
cats.append({'name': 'Chips & Dips', 'items': cds})

# ---------- SIDES ----------
sides = [
 it('Side of Guacamole', mk(2.95), 'Side of fresh guacamole.'),
 it('Large Side of Guacamole', mk(5.90), 'Large side of fresh guacamole.'),
 it('Side of Queso Blanco', mk(2.95), 'Side of warm queso blanco.'),
 it('Large Side of Queso Blanco', mk(5.90), 'Large side of warm queso blanco.'),
 it('Large Fresh Tomato Salsa', mk(2.35), 'Large side of fresh tomato salsa.'),
 it('Large Roasted Chili-Corn Salsa', mk(2.35), 'Large side of roasted chili-corn salsa.'),
 it('Large Tomatillo-Green Chili Salsa', mk(2.35), 'Large side of tomatillo-green chili salsa.'),
 it('Large Tomatillo-Red Chili Salsa', mk(2.35), 'Large side of tomatillo-red chili salsa.'),
 it('Tortilla on the Side', mk(0.50), 'One warm flour tortilla on the side.'),
]
cats.append({'name': 'Sides', 'items': sides})

# ---------- DRINKS ----------
dr = []
drmap = [('Organic Watermelon Limeade','organic_watermelon_limeade','Fresh-squeezed style organic limeade.'),
 ('Organic Lemonade','organic_lemonade','Organic lemonade, brewed in house.'),
 ('Organic Mandarin Agua Fresca','organic_mandarin_agua_fresca','Organic agua fresca with mandarin.'),
 ('Organic Berry Agua Fresca','organic_berry_agua_fresca','Organic agua fresca with blackberry and raspberry.'),
 ('Fountain Drink','fountain_drink','Fountain soda or iced tea.'),
 ('Mexican Coca-Cola','mexican_coca_cola','Mexican Coca-Cola with cane sugar.'),
 ('Mexican Sprite','mexican_sprite','Mexican Sprite with cane sugar.'),
 ('Coke Zero','coke_zero','Coke Zero.'),
 ('San Pellegrino Sparkling Water','san_pellegrino_sparkling','Sparkling mineral water.'),
 ('Poppi Strawberry Lemon','poppi_strawberry_lemon','Prebiotic soda, strawberry lemon.'),
 ('Poppi Orange','poppi_orange','Prebiotic soda, orange.'),
 ('Jarritos Mango','jarritos_mango','Mexican fruit soda, mango.'),
 ('Jarritos Guava','jarritos_guava','Mexican fruit soda, guava.'),
 ('Tractor Organic Lemonade','tractor_organic_lemonade','Organic lemonade by Tractor.'),
 ('Apple Juice','apple_juice','Organic apple juice box.'),
 ('Open Water Still','open_water_still','Still bottled water.')]
for n, k, d in drmap:
    v = DR[k]
    p = mk(float(str(v).split('-')[-1]))  # drink ranges priced at the high end
    dr.append(it(n, p, d))
cats.append({'name': 'Drinks', 'items': dr})

menu = {'brand': 'chipotle', 'name': 'Chipotle', 'cats': cats}
json.dump(menu, open('menu-chipotle.json', 'w'), ensure_ascii=False)
total = sum(len(c['items']) for c in cats)
print('menu-chipotle.json written:', total, 'items,', len(cats), 'cats')

# ---------- LOCATIONS ----------
locs = json.load(open('locations.json'))
new_locs = [
 {'name':'Chipotle (First & Main)','street':'3026 N New Center Point','city':'colorado-springs','zip':'80922','phone':'+1 719-572-6699','hours':'10:45 AM-11:00 PM, every day','slug':'new-center-point','lat':38.8770915,'lng':-104.7187715},
 {'name':'Chipotle (Academy & Uintah)','street':'895 N Academy Blvd','city':'colorado-springs','zip':'80909','phone':'+1 719-572-1727','hours':'10:45 AM-11:00 PM, every day','slug':'academy-uintah','lat':38.845449,'lng':-104.7565731},
 {'name':'Chipotle (Southgate)','street':'2130 Southgate Rd','city':'colorado-springs','zip':'80906','phone':'+1 719-634-7199','hours':'10:45 AM-11:00 PM, every day','slug':'southgate','lat':38.801807,'lng':-104.8191448},
 {'name':'Chipotle (University Village)','street':'5102 N Nevada Ave','city':'colorado-springs','zip':'80918','phone':'+1 719-219-0509','hours':'10:45 AM-10:00 PM, every day','slug':'nevada-austin-bluffs','lat':38.9025335,'lng':-104.8181072},
 {'name':'Chipotle (Central Rail Point)','street':'7351 Central Rail Pt','city':'colorado-springs','zip':'80915','phone':'+1 719-357-4574','hours':'10:45 AM-10:00 PM, every day','slug':'central-rail-point','lat':38.8427917,'lng':-104.6931484},
 {'name':'Chipotle (Academy & Flintridge)','street':'5079 N Academy Blvd','city':'colorado-springs','zip':'80918','phone':'+1 719-532-0900','hours':'10:45 AM-11:00 PM, every day','slug':'academy-flintridge','lat':38.904332,'lng':-104.774169},
 {'name':'Chipotle (Monument)','street':'99 Spectrum Lp','city':'colorado-springs','zip':'80921','phone':'+1 719-402-0539','hours':'10:45 AM-10:00 PM, every day','slug':'monument','lat':39.0213607,'lng':-104.8179365},
 {'name':'Chipotle (Northgate)','street':'1846 Democracy Point','city':'colorado-springs','zip':'80908','phone':'+1 719-249-1407','hours':'10:45 AM-11:00 PM, every day','slug':'northgate','lat':38.9900461,'lng':-104.7960657},
 {'name':'Chipotle (Briargate)','street':'7818 N Academy Blvd','city':'colorado-springs','zip':'80920','phone':'+1 719-531-6800','hours':'10:45 AM-11:00 PM, every day','slug':'briargate','lat':38.9463637,'lng':-104.8022977},
 {'name':'Chipotle (Academy & Airport)','street':'2760 S Academy Blvd','city':'colorado-springs','zip':'80916','phone':'+1 983-226-7181','hours':'Hours vary, call ahead','slug':'academy-airport','lat':38.792167,'lng':-104.758207},
 {'name':'Chipotle (Tutt & Dublin)','street':'6530 Tutt Blvd','city':'colorado-springs','zip':'80923','phone':'+1 719-895-3968','hours':'10:45 AM-11:00 PM, every day','slug':'tutt-dublin','lat':38.9267899,'lng':-104.715689},
 {'name':'Chipotle (Garden of the Gods & I-25)','street':'1370 Garden of the Gods Rd','city':'colorado-springs','zip':'80907','phone':'+1 719-264-9749','hours':'10:45 AM-10:00 PM, every day','slug':'garden-gods-i-25','lat':38.8970569,'lng':-104.8526434},
 {'name':'Chipotle (Downtown)','street':'17 S Tejon St','city':'colorado-springs','zip':'80903','phone':'+1 719-632-4311','hours':'10:00 AM-9:00 PM, every day','slug':'downtown','lat':38.8331009,'lng':-104.8231009},
 {'name':'Chipotle (Fountain)','street':'6250 Timber Rail Point','city':'fountain','zip':'80817','phone':'+1 719-394-3043','hours':'10:45 AM-11:00 PM, every day','slug':'fountain','lat':38.720019,'lng':-104.711037},
]
added = 0
for l in new_locs:
    entry = {'brand': 'chipotle', **l, 'state': 'co', 'cat': 'food', 'tier': 'standard'}
    entry = {'brand': 'chipotle', 'name': l['name'], 'street': l['street'], 'city': l['city'], 'state': 'co',
             'zip': l['zip'], 'phone': l['phone'], 'hours': l['hours'], 'slug': l['slug'],
             'lat': l['lat'], 'lng': l['lng'], 'cat': 'food', 'tier': 'standard'}
    if any(x['brand'] == 'chipotle' and x['street'] == l['street'] for x in locs):
        continue
    locs.append(entry)
    added += 1
json.dump(locs, open('locations.json', 'w'), ensure_ascii=False, indent=1)
print('locations added', added, 'total', len(locs))
