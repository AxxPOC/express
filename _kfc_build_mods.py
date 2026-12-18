import json
m=json.load(open('menu-kfc.json'))
def o(n,p=0): return {'n':n,'p':round(p,2)}
def mod(name,opts,req=True,min_=1,max_=1): return {'name':name,'req':req,'min':min_,'max':max_ if max_ is not None else len(opts),'opts':opts}
SIDE=['Secret Recipe Fries','Secret Recipe Wedges','Mashed Potatoes & Gravy','Cole Slaw','Mac & Cheese','Whole Kernel Corn','Green Beans','Potato Salad']
def side(first=None,cnt=1):
    lst=[o(x) for x in SIDE]
    if first: lst.sort(key=lambda x:0 if x['n']==first else 1)
    return mod('Side',lst,min_=cnt,max_=cnt)
FW=mod('Side',[o('Secret Recipe Fries'),o('Secret Recipe Wedges')])
DR=mod('Drink',[o(x) for x in ['Pepsi','Pepsi Zero Sugar','Mountain Dew','Mountain Dew Sweet Lightning','Dr Pepper','Starry','Sweet Iced Tea','Unsweetened Iced Tea','Lemonade','Capri Sun Fruit Punch']])
SZ=mod('Size',[o('Medium'),o('Large',0.60)])
SAU=mod('Sauce',[o(x) for x in ['KFC Sauce','Ranch','Honey BBQ','Honey Mustard','Buffalo','Nashville Hot']],req=True,min_=1)
SAU2=mod('Sauce',[o(x) for x in ['KFC Sauce','Ranch','Honey BBQ','Honey Mustard','Buffalo','Nashville Hot']],req=True,min_=2,max_=2)
STY=mod('Style',[o('Original Recipe'),o('Extra Crispy')])
TYP=mod('Type',[o('Drum & Thigh'),o('Breast & Wing')])
PIECE=mod('Pieces',[o('2 pc'),o('3 pc',2.76),o('4 pc',4.68)])
TCOUNT=mod('Pieces',[o('3 pc'),o('4 pc',2.16),o('5 pc',3.36)])
MHH=mod('Type of Combo',[o('2 Thighs & 1 Drum'),o('2 Breast & 1 Wing')])
BTW=mod('Type',[o('Breast, Thigh & Wing'),o('Drum & Thigh')])
WFL=mod('Wing Flavor',[o('Double Crispy Hot'),o('Nashville Hot'),o('Buffalo'),o('Honey BBQ')])
def SANDW(first='Classic'): return mod('Sandwich',[o(first),o('Spicy' if first=='Classic' else 'Classic')])
BIGBOX=mod('Make it a Big Box',[o('Add 5 pc Nuggets',2.40)],req=False,min_=0,max_=1)
M={
 'KFC Snacker Combo':[side('Secret Recipe Fries'),DR,SZ],
 '$7 Box Feast':[SAU,FW,DR,SZ],
 '$9 Box Feast':[SAU,FW,DR,SZ],
 '$11 Box Feast':[SANDW(),SAU2,FW,DR,SZ],
 'Wings & Wedges Combo':[WFL,side('Secret Recipe Wedges'),SAU,DR],
 "3 pc Mike's Hot Honey Chicken Combo":[MHH,STY,side('Mac & Cheese'),DR],
 "4 pc Mike's Hot Honey Tenders Combo":[side('Secret Recipe Fries'),DR],
 'Chicken Combo (2/3/4 pc, starting)':[PIECE,STY,TYP,side('Mashed Potatoes & Gravy'),DR],
 '3 pc Chicken Big Box Meal':[BTW,STY,side('Mashed Potatoes & Gravy',2),DR],
 'Tenders Combos (3/4/5 pc, starting)':[TCOUNT,side('Secret Recipe Fries'),DR,SAU2],
 '5 pc Tenders Big Box Meal':[side('Secret Recipe Fries',2),DR,SAU2],
 'Classic Chicken Sandwich Combo':[SANDW(),side('Secret Recipe Fries'),DR,BIGBOX],
 'Spicy Chicken Sandwich Combo':[SANDW('Spicy'),side('Secret Recipe Fries'),DR,BIGBOX],
 'Classic Chicken Sandwich + Nuggets Big Box Meal':[SANDW(),SAU,FW,DR],
 'Spicy Chicken Sandwich + Nuggets Big Box Meal':[SANDW('Spicy'),SAU,FW,DR],
 'Famous Bowl Combo':[DR],
}
names={it['n'] for c in m['cats'] if c['name']=='Combos' for it in c['items']}
missing=[k for k in M if k not in names]
print('unmatched:',missing)
n=0
for c in m['cats']:
    if c['name']=='Combos':
        for it in c['items']:
            if it['n'] in M:
                it['mods']=M[it['n']]; n+=1
print('modded',n,'combos')
json.dump(m,open('menu-kfc.json','w'),indent=1)
print('bytes',len(open('menu-kfc.json','rb').read()))
