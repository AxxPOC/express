import json

def mk(x): return round(float(x)*1.20 + 1e-9, 2)
def opt(n,p): return {'n':n,'p':mk(p)}
def free(n): return {'n':n,'p':0.0}

IMG = {
 'the-classic':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/1613a502-6523-4662-a566-5948a80003a0-retina-large.jpg',
 '20-wings':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/e1cd2387-60d7-4db2-8d79-7e373cfd0992-retina-large.jpg',
 '15-wings':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/3ba83547-6167-4092-b268-105be77dc3f3-retina-large.jpg',
 '9-boneless':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/e077bad2-d31f-4ca2-b7f4-042270e6b07d-retina-large.jpg',
 '10-wings':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/a17aeb96-efd7-471a-940b-16bd56e3c4d0-retina-large.jpg',
 'fat-shack':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/619a49bd-c33b-4b44-9957-f5a65806dcf4-retina-large.png',
 'fat-jersey':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/51ea53e7-4f84-445c-a39d-68697c3215a2-retina-large.png',
 'munchie-madness':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/34b7a1fe-d7ba-4774-91c9-b95f9399de32-retina-large.jpg',
 'fat-doobie':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/70556b05-79f6-4cab-9c3e-04e1979e05a7-retina-large.png',
 '5-cheesecake':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/7d5584a2-d962-4ce2-a68d-d20df95a03b8-retina-large.jpg',
 'burger-lunch':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/30d56657-4b23-4d50-a488-fb9beec53c9f-retina-large.jpg',
 'wing-lunch':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/0065ee99-6f45-4200-a708-b7f13b4bfb74-8f31f8c5-9f02-4ad0-aa31-856704c15ba9-retina-large.jpg',
 'jala-stack':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/0f3af936-29ac-416e-a331-2f07debdfbd5-retina-large.png',
 'mozzy-stack':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/c214bfa7-9330-4e9c-8f4c-6dbaf8491da1-retina-large.png',
 'fries':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/8a1abeb6-16e8-499b-bae4-b415499457ca-retina-large.jpg',
 'cheese-fries':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/86d45c85-cd50-458c-b296-32ccff44cd1a-retina-large.jpg',
 'onion-rings':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/a4a4d651-86b3-4803-9d05-0110eec6a14f-retina-large.jpg',
 'mac-bites':'https://img.cdn4dd.com/p/fit=cover,width=150,height=150,format=auto,quality=70/media/photosV2/26c22e84-8c55-4d9d-b25d-0e967df67f9f-retina-large.jpg',
}

SAUCES = ['BBQ','Buffalo','Garlic Parmesan','Golden BBQ','Lemon Pepper Dry Rub','Mango Habanero','Plain']

def wing_mods(count, label):
    return [
      {'name':'Sauce Choice - '+label,'req':True,'min':1,'max':1,'opts':[free(s+' - '+label) for s in SAUCES]},
      {'name':'Side Sauces','req':True,'min':1,'max':1,'opts':[free('1 Ranch'),opt('2 Ranch',0.50),opt('3 Ranch',1.00),free('1 Bleu Cheese'),opt('2 Bleu Cheese',0.50),opt('3 Bleu Cheese',1.00),free('No Dressing')]},
      {'name':'Side Option','req':False,'min':0,'max':1,'opts':[opt('Side Fries',3.79),opt('Side Cheese Fries',4.79),opt('Side Onion Rings',5.99),free('No Side')]},
      {'name':'Recommended Sides And Apps','req':False,'min':0,'max':5,'opts':[opt('French Fries',3.79),opt('Mozzarella Sticks',8.69),opt('Mac N\' Cheese Bites',8.39),opt('Jalapeno Poppers',8.99),opt('Cheese Fries',4.79)]},
      {'name':'Recommended Desserts','req':False,'min':0,'max':5,'opts':[opt('5 Deep-Fried OREO',6.49),opt('5 Deep-Fried Cheesecake Bites',7.79),opt('3 Deep-Fried OREO',4.99),opt('3 Deep-Fried Cheesecake Bites',5.49),opt('Funnel Cake Bites',3.99)]},
      {'name':'Recommended Beverages','req':False,'min':0,'max':2,'opts':[opt('Bottled Soda',3.79),opt('Bottled Water',2.79),opt('Peace Tea',2.99),opt('Monster Energy',3.99)]},
    ]

def side_opt_mod():
    return {'name':'Side Option','req':False,'min':0,'max':1,'opts':[opt('Side Fries',3.79),opt('Side Cheese Fries',4.79)]}

def item(n,p,d=None,mods=None,img=None):
    it={'n':n,'p':mk(p)}
    if d: it['d']=d
    if mods: it['mods']=mods
    if img: it['img']=IMG[img]
    return it

CATS=[]

most=['The Classic',11.99,None,None,'the-classic',
'20 Wings',30.99,None,None,'20-wings',
'15 Wings',23.99,None,None,'15-wings',
'9 Boneless Fingers',19.99,None,None,'9-boneless',
'10 Wings',16.99,None,None,'10-wings',
'Fat Shack',17.99,None,None,'fat-shack',
'Fat Jersey',16.99,None,None,'fat-jersey',
'Munchie Madness Platter',17.99,None,None,'munchie-madness',
'Mac N\' Cheese Bites',8.39,'Served with Buffalo Ranch',None,'mac-bites',
'Fat Doobie',14.99,'Chicken fingers, french fries, onion rings, mozzarella sticks & honey mustard',None,'fat-doobie',
'5 Deep-Fried Cheesecake Bites',7.79,None,None,'5-cheesecake']
c=[item(most[i],most[i+1],most[i+2],None,most[i+4]) for i in range(0,len(most),5)]
CATS.append({'name':'Most Ordered','items':c})

CATS.append({'name':'Lunch Specials','items':[
 item('Burger Lunch Special',10.99,None,None,'burger-lunch'),
 item('Wing Lunch Special',12.49,None,None,'wing-lunch')]})

CATS.append({'name':'Fat Stacks','items':[
 item('Jalapeno Chicken Stack',5.99,'Chicken Fingers + Jalapenos + Ranch served on a brioche bun, stacked with value fries on the side',None,'jala-stack'),
 item('Mozzy Stack',5.99,'Mozzarella Sticks + Marinara served on a brioche bun, stacked with value fries on the side',None,'mozzy-stack')]})

CATS.append({'name':'Munchies','items':[
 item('French Fries',3.79,'Served with Ketchup',None,'fries'),
 item('Cheese Fries',4.79,'Served with Ranch',None,'cheese-fries'),
 item('Onion Rings',5.99,'Served with Ketchup',None,'onion-rings'),
 item('Mozzarella Sticks',8.69,'Served with Marinara'),
 item('Jalapeno Poppers',8.99,'Served with Ranch'),
 item('Fried Pickles',9.69,'Served with Ranch'),
 item('Chicken Fingers',7.99,'Served with Honey Mustard'),
 item('Chicken & Fries',9.99,'Served with Honey Mustard & Ketchup'),
 item('Mac N\' Cheese Bites',8.39,'Served with Buffalo Ranch',None,'mac-bites')]})

SANDS=[
 ('Fat Andy','Fried pickles, mozzarella sticks, onion rings, fries & ranch',13.99),
 ('Fat Bronco','Chicken fingers, mozzarella sticks, fries & marinara',13.99),
 ('Fat Chance','Jalapeno poppers, cheesesteak, chicken fingers, fries & buffalo ranch',16.99),
 ('Fat Cow','Mac n\' cheese, bacon, fries, mozzarella sticks & buffalo ranch',14.99),
 ('Fat Doobie','Chicken fingers, french fries, onion rings, mozzarella sticks & honey mustard',14.99),
 ('Fat Jersey',None,16.99),
 ('Fat Maverick','Mac n\' cheese, chicken fingers, fries & bbq sauce',14.49),
 ('Fat Shack',None,17.99),
]
fs_mods=[{'name':'Modifications','req':False,'min':0,'max':4,'opts':[free('No Chicken Fingers'),free('No Cheesesteak'),free('No Jalapeno Poppers'),free('No Mozzarella Sticks')]}]
CATS.append({'name':'Fat Sandwiches','items':[
 item(n,p,d,fs_mods if n=='Fat Shack' else None, ('fat-shack' if n=='Fat Shack' else ('fat-jersey' if n=='Fat Jersey' else ('fat-doobie' if n=='Fat Doobie' else None)) ))
 for (n,d,p) in SANDS]})

CATS.append({'name':'Half Fat Sandwiches','items':[
 item('Fat Andy (Half)',8.49,'Fried pickles, mozzarella sticks, onion rings, fries & ranch'),
 item('Fat Bronco (Half)',8.49,'Chicken fingers, mozzarella sticks, fries & marinara'),
 item('Fat Chance (Half)',9.99,'Jalapeno poppers, cheesesteak, chicken fingers, fries & buffalo ranch'),
 item('Fat Cow (Half)',8.99,'Mac n\' cheese, bacon, fries, mozzarella sticks & buffalo ranch'),
 item('Fat Doobie (Half)',8.99,'Chicken fingers, french fries, onion rings, mozzarella sticks & honey mustard'),
 item('Fat Jersey (Half)',9.99),
 item('Fat Maverick (Half)',8.69,'Mac n\' cheese, chicken fingers, fries & bbq sauce'),
 item('Fat Shack (Half)',10.99,None,None,'fat-shack')]})

CATS.append({'name':'Burgers','items':[
 item('The Single',8.99,None,[side_opt_mod()]),
 item('The Classic',11.99,None,[side_opt_mod()],'the-classic'),
 item('The Supreme',14.99,'Triple Cheese Burger served with American Cheese, Burger Sauce, Lettuce, Tomato, Onion and Pickles',[side_opt_mod()])]})

CATS.append({'name':'Phillys','items':[
 item('Philly Cheesesteak',13.99,'Traditional Philly style cheesesteak with grilled onions and American cheese',
   [{'name':'Toppings','req':False,'min':0,'max':4,'opts':[free('No Onions'),free('No American Cheese'),free('Add Ketchup'),free('Add Mayo')]}])]})

CATS.append({'name':'Wings & Fingers','items':[
 item('6 Wings',10.49,'6 traditional bone-in wings tossed in your choice of wing sauce',wing_mods(6,'6 Wings'),'10-wings'),
 item('10 Wings',16.99,'10 traditional bone-in wings tossed in your choice of wing sauce',wing_mods(10,'10 Wings'),'10-wings'),
 item('15 Wings',23.99,'15 traditional bone-in wings tossed in your choice of wing sauce',wing_mods(15,'15 Wings'),'15-wings'),
 item('20 Wings',30.99,'20 traditional bone-in wings tossed in your choice of wing sauce',wing_mods(20,'20 Wings'),'20-wings'),
 item('3 Boneless Fingers',8.99,'3 boneless fingers tossed in your choice of wing sauce',wing_mods(3,'3 Fingers')),
 item('6 Boneless Fingers',14.99,'6 boneless fingers tossed in your choice of wing sauce',wing_mods(6,'6 Fingers')),
 item('9 Boneless Fingers',19.99,'9 boneless fingers tossed in your choice of wing sauce',wing_mods(9,'9 Fingers'),'9-boneless'),
 item('12 Boneless Fingers',24.99,'12 boneless fingers tossed in your choice of wing sauce',wing_mods(12,'12 Fingers'))]})

CATS.append({'name':'Deep-Fried Desserts','items':[
 item('3 Deep-Fried OREO',4.99),
 item('5 Deep-Fried OREO',6.49),
 item('3 Deep-Fried Cheesecake Bites',5.49),
 item('5 Deep-Fried Cheesecake Bites',7.79,None,None,'5-cheesecake'),
 item('Funnel Cake Bites',3.99)]})

CATS.append({'name':'Drinks','items':[
 item('Bottled Soda',3.79),
 item('Peace Tea',2.99,'140-160 Cal'),
 item('Monster Energy',3.99),
 item('Bottled Water',2.79)]})

CATS.append({'name':'Specials','items':[
 item('Burger Bundle',12.99,'Burger of your choice with side fries and Coca-Cola product of your choice')]})

CATS.append({'name':'Extras','items':[
 item('Side Sauce',0.50)]})

menu={'brand':'fat-shack','name':'Fat Shack','cats':CATS}
json.dump(menu,open('menu-fat-shack.json','w'),indent=1,ensure_ascii=False)
n=sum(len(c['items']) for c in CATS)
print('menu written, items:',n)

# locations.json entry
locs=json.load(open('locations.json'))
loc={'brand':'fat-shack','name':'Fat Shack (Woodmen Plaza)','street':'3578 Hartsel Dr','city':'colorado-springs','state':'co','zip':'80920','phone':'+1 719-598-9333','hours':'11:00 AM-1:00 AM Mon-Thu, 11:00 AM-3:00 AM Fri-Sat, 11:00 AM-1:00 AM Sun','slug':'hartsel','lat':38.9399145,'lng':-104.7592247,'cat':'food','tier':'standard'}
dup=[l for l in locs if l.get('brand')=='fat-shack' and l.get('slug')==loc['slug']]
if not dup:
    locs.append(loc)
    json.dump(locs,open('locations.json','w'),indent=1,ensure_ascii=False)
    print('location appended, total',len(locs))
else:
    print('already present')

# index.html LOCS entry
s=open('index.html').read()
if 'fat-shack' not in s:
    entry='\n{"brand": "fat-shack", "name": "Fat Shack (Woodmen Plaza)", "street": "3578 Hartsel Dr", "city": "colorado-springs", "state": "co", "zip": "80920", "phone": "+1 719-598-9333", "hours": "11:00 AM-1:00 AM Mon-Thu, 11:00 AM-3:00 AM Fri-Sat, 11:00 AM-1:00 AM Sun", "slug": "hartsel", "lat": 38.9399145, "lng": -104.7592247, "cat": "food", "tier": "standard"}'
    s=s.replace('\n{"brand": "crumbl-cookie", "name": "Crumbl Cookie (E Cheyenne Rd)"','\n'+entry+'\n{"brand": "crumbl-cookie", "name": "Crumbl Cookie (E Cheyenne Rd)"')
    # TAGS
    tpos=s.find('"taco-star":{"c"')
    tpos=s.find('{"c":["mexican"]}',tpos)
    end=s.find('}',tpos)+1
    tags=',"fat-shack":{"c":["american"],"i":["sandwich","wings","fries","cheesesteak","burger","dessert"]}'
    s=s[:end]+tags+s[end:]
    open('index.html','w').write(s)
    print('index.html updated')
else:
    print('index already has fat-shack')
