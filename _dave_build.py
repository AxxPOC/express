import json, re

def mk(x): return round(float(x)*1.20, 2)
def opt(n,p): return {'n':n,'p':mk(p)}
def free(n): return {'n':n,'p':0.0}

details=json.load(open('_dave_details.json'))
menu=json.load(open('_dave_menu_273760.json'))

HEAT_DEFAULT=['No Spice / Not Hot','Lite Mild','Mild','Medium','Hot','Extra Hot','Reaper']

def clean(s):
    s=re.sub(r'[\r\n]+',' ',s or '')
    s=re.sub(r'\s+',' ',s).strip()
    return s

def clean_name(s):
    s=clean(s)
    s=s.replace('\u2019',"'")
    s=re.sub(r'\*+NEW\*+\s*','',s,flags=re.I).strip()
    s=re.sub(r'^NEW\s+','',s).strip()
    s=re.sub(r'\*+','',s).strip()
    s=s.replace('!!','').strip()
    return s

def piece_of(gname):
    n=gname.lower().replace('\u2019',"'")
    for key,label in [('first tender','First Tender'),('second tender','Second Tender'),
                      ('first slider','First Slider'),('second slider','Second Slider'),
                      ('first half','First Half'),('second half','Second Half'),
                      ('first 5','First 5'),('second 5','Second 5'),
                      ('xl slider','XL Slider')]:
        if key in n: return label
    return None

def heat_group_name(g):
    p=piece_of(g['name'])
    return (p+' Spice Level') if p else 'Spice Level'

def is_heat(g): return ('heat' in g['name'].lower() or 'spice' in g['name'].lower())

def norm_mods(g, item_size=None):
    gname=g['name'].replace('\u2019',"'")
    n=gname.lower()
    opts=[]
    for o in g['options']:
        on=clean(o['name']).rstrip(':').strip()
        on=on.replace('Lite MIld','Lite Mild')
        if is_heat(g):
            opts.append(free(on)); continue
        if 'to go extras' in n:
            opts.append(free(on)); continue
        if n.startswith('choose your flavor'):
            if item_size and not on.lower().startswith(item_size.lower()): continue
            opts.append(free(on)); continue
        if 'topped shake' in n and 'extra' in n:
            opts.append(opt(on, o['cost'])); continue
        opts.append(opt(on, o['cost']))
    # group naming
    if 'to go extras' in n: name='Extras'
    elif 'dipper sauces' in n: name='Extra Dipper Sauces'
    elif 'substitutions' in n: name='Swap the Fries'
    elif 'trio' in n: name='Choose Your Trio'
    elif 'three dipper' in n: name='3 Dipper Sauces'
    elif 'choose your drinks' in n or n=='choose your drinks': name='Drink'
    elif 'pickles sauce' in n: name='Pickle Sauce'
    elif 'fried pickle options' in n or 'pickle options' in n: name='Pickle Options'
    elif 'bites options' in n: name='Bites Options'
    elif 'choose your size' in n or (n=='size'): name='Size'
    elif 'flavor' in n: name='Flavor'
    elif 'topped shake' in n and 'extra' in n: name='Shake Extras'
    elif 'add cheese' in n: name='Add Cheese'
    elif is_heat(g):
        p=piece_of(gname)
        name=(p+' Spice Level') if p else 'Spice Level'
    else:
        p=piece_of(gname)
        name=(p+' Mods') if p else 'Mods'
    sel=g.get('selects') or {}
    req=bool(sel.get('mandatory'))
    if is_heat(g): req=True
    mn=sel.get('min') or 0
    mx=sel.get('max') or len(opts)
    if name=='Swap the Fries': req,mn,mx=False,0,1
    if is_heat(g) and ('Spice Level' in name): mn,mx=1,1
    if name=='Add Cheese': req,mn,mx=False,0,1
    if name=='Flavor': req,mn,mx=False,0,1
    if name=='Pickle Options': req,mn,mx=False,0,1
    if name=='Bites Options': req,mn,mx=False,0,1
    m={'name':name,'req':req,'min':int(mn) if mn else 0,'max':int(mx) if mx else len(opts),'opts':opts}
    return m

CATS_SKIP={'Single Use Items'}
cats_out=[]
seen={}
for c in menu['categories']:
    cname=clean_name(c['name'])
    if cname in CATS_SKIP: continue
    items=[]
    for p in c['products']:
        det=details.get(str(p['id']))
        if not det or 'ERR' in det: continue
        nm=clean_name(det['name'])
        if nm in seen: continue
        seen[nm]=1
        price=float(det['cost'] or 0)
        size=None
        if price==0:
            # shake with size pricing
            sels=None
            for g in det.get('mods') or []:
                gl=g['name'].lower()
                if gl.startswith('choose your size') or gl=='size':
                    sels=g
            if sels:
                by={clean(o['name']).rstrip(':').lower(): float(o['cost']) for o in sels['options']}
                base=by.get('small', min(by.values()))
                pbase=mk(base)
                opts=[]
                for o in sels['options']:
                    on=clean(o['name']).rstrip(':')
                    opts.append({'n':on,'p':round(mk(float(o['cost']))-pbase,2)})
                mods=[{'name':'Size','req':True,'min':1,'max':1,'opts':opts}]
                extra=[norm_mods(g, None) for g in det.get('mods') or []]
                for e in extra:
                    if e['name'] not in ('Size',) and e['opts']: mods.append(e)
                item={'n':nm,'p':pbase,'d':clean(det.get('description')),'mods':mods}
                img=(det.get('images') or {}).get('default',{}).get('url')
                if img: item['img']=img
                items.append(item); continue
            else:
                continue  # zero-price product without size selector: skip (Cutlery-like)
        mods=[]
        for g in det.get('mods') or []:
            nm2=None
            if 'choose your flavor' in g['name'].lower(): nm2='Small' if 'small' in nm.lower() else ('Regular' if 'regular' in nm.lower() else ('Large' if 'large' in nm.lower() else None))
            m=norm_mods(g, nm2)
            if m['opts']: mods.append(m)
        item={'n':nm,'p':mk(price),'d':clean(det.get('description'))}
        if mods: item['mods']=mods
        img=(det.get('images') or {}).get('default',{}).get('url')
        if img: item['img']=img
        items.append(item)
    if items: cats_out.append({'name':cname,'items':items})

# order: New At first
newat=[c for c in cats_out if c['name'].startswith('New At')]
rest=[c for c in cats_out if not c['name'].startswith('New At')]
cats_out=newat+rest
out={'brand':'daves','name':"Dave's Hot Chicken",'cats':cats_out}
json.dump(out, open('menu-daves.json','w'), indent=1)
print('cats:', len(cats_out), 'items:', sum(len(c['items']) for c in cats_out))
for c in cats_out: print(' ', c['name'], len(c['items']))
