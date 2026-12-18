import json, re

def mk(x): return round(x * 1.20, 2)

src = json.load(open('_foxs_prices.json'))
cats_out = []

# toppings for Build Your Own (standard Fox's pizza toppings; chicken/steak double)
TOPPINGS = ["Extra Cheese","Pepperoni","Sausage","Ground Beef","Ham","Bacon",
            "Grilled Chicken","Seasoned Steak","Mushrooms","Onions","Green Peppers",
            "Black Olives","Jalapenos","Pineapple","Diced Tomatoes","Banana Peppers"]

BYO_SIZES = [
    ("Small 9in (4 slices)", 8.99, 0.99),
    ("Medium 12in (8 slices)", 11.99, 1.79),
    ("Large 14in (10 slices)", 13.99, 1.99),
    ("Big Daddy 12x24in (21 slices)", 21.99, 2.99),
]

def topping_opts(tp):
    opts = []
    for t in TOPPINGS:
        p = mk(tp * 2) if t in ("Grilled Chicken", "Seasoned Steak") else mk(tp)
        opts.append({"n": t, "p": p})
    return opts

# Build Your Own: one item per size, toppings priced at that size
byo_items = []
for label, base, tp in BYO_SIZES:
    byo_items.append({
        "n": f"Build Your Own Pizza {label}",
        "p": mk(base),
        "d": "Your pizza, your way. Choose your toppings below.",
        "mods": [
            {"name": "Toppings", "max": 10, "opts": topping_opts(tp)},
            {"name": "Crust Upgrade", "max": 1, "opts": [{"n": "Cauliflower Crust", "p": mk(3.00)}]},
        ],
    })
cats_out.append({"name": "Build Your Own Pizza", "items": byo_items})

# Gourmet Pizza: base = small price, larger sizes as difference
gp = src_cats = next(c for c in src["cats"] if c["cat"] == "Gourmet Pizza")["items"]
gp_items = []
for it in gp:
    s = it["sizes"]
    small, med, large, bd = mk(s["small"]), mk(s["medium"]), mk(s["large"]), mk(s["big daddy"])
    gp_items.append({
        "n": it["name"],
        "p": small,
        "mods": [{"name": "Choose Size", "req": True, "min": 1, "max": 1, "opts": [
            {"n": "Small 9in (4 slices)", "p": 0.0},
            {"n": "Medium 12in (8 slices)", "p": round(med - small, 2)},
            {"n": "Large 14in (10 slices)", "p": round(large - small, 2)},
            {"n": "Big Daddy 12x24in (21 slices)", "p": round(bd - small, 2)},
        ]}],
    })
cats_out.append({"name": "Gourmet Pizza", "items": gp_items})

# Stromboli: one listing, sizes as differences, variety choice
st = next(c for c in src["cats"] if c["cat"] == "Stromboli")["items"]
sizes = {i["name"]: mk(i["price"]) for i in st if "price" in i}
small = sizes["Stromboli Small 9in"]; med = sizes["Stromboli Medium 12in"]; large = sizes["Stromboli Large 14in"]
cats_out.append({"name": "Stromboli", "items": [{
    "n": "Stromboli",
    "p": small,
    "d": "Folded pizza turnover. Varieties: Deluxe (pepperoni, sausage, mushrooms, green peppers, onions), Steak, Italian (ham, salami, pepperoni and onions), or Custom (any 5 toppings).",
    "mods": [
        {"name": "Choose Size", "req": True, "min": 1, "max": 1, "opts": [
            {"n": "Small 9in", "p": 0.0},
            {"n": "Medium 12in", "p": round(med - small, 2)},
            {"n": "Large 14in", "p": round(large - small, 2)},
        ]},
        {"name": "Choose Variety", "req": True, "min": 1, "max": 1, "opts": [
            {"n": "Deluxe", "p": 0.0}, {"n": "Steak", "p": 0.0},
            {"n": "Italian", "p": 0.0}, {"n": "Custom (any 5 toppings)", "p": 0.0},
        ]},
    ],
}]})

# straight-through categories
DESCR = {
    "Breadsticks (16 pc, marinara)": "Fresh-baked breadsticks served with marinara.",
    "Cheesy Breadsticks (16 pc)": "Breadsticks topped with cheese.",
    "Pepperoni Sticks": "Breadsticks rolled with pepperoni.",
    "Pickle Sticks (16 pc, ranch)": "Fried pickle sticks served with ranch.",
    "Wedge Fries (8 oz)": "Golden wedge-cut fries.",
    "Extra Sauce Cup": "Extra dipping sauce.",
    "Mozzarella Sticks (15)": "Fried mozzarella sticks, 15 count.",
    "Macaroni & Cheese Bites (8)": "Fried mac and cheese bites, 8 count.",
    "Chicken Tenders (4)": "Crispy chicken tenders, 4 count.",
    "Chicken Tenders & Fries (4)": "Chicken tenders with wedge fries.",
    "Traditional Wings (8)": "Classic bone-in wings, 8 count.",
    "Boneless Wings (1/2 lb)": "Boneless wings, half pound.",
    "Tossed Salad": "Fresh garden salad.",
    "Chef Salad": "Garden salad topped with meats and cheese.",
    "Steak Salad": "Garden salad topped with steak.",
    "Chicken Salad": "Garden salad topped with chicken.",
    "Extra Dressing": "Extra dressing on the side.",
    "Cookie Pizza (8-cut)": "Fresh-baked cookie pizza, 8 slices.",
    "Candy Cookie Pizza (8-cut)": "Cookie pizza topped with candy, 8 slices.",
    "Brownie Pizza (8-cut)": "Fresh-baked brownie pizza, 8 slices.",
    "Confetti Cookie Pizza (8-cut)": "Cookie pizza with confetti sprinkles, 8 slices.",
    "Cinnamon Sticks (16 pc)": "Cinnamon sugar sticks, 16 count.",
    "Pepsi Product 20 oz": "20 oz bottle.",
    "2 Liter Pepsi Product": "2 liter bottle.",
    "Bacon Cheddar Fries": "Wedge fries topped with bacon and cheddar.",
    "Loaded Fries": "Wedge fries loaded with toppings.",
    "Buffalo Fries": "Wedge fries tossed in buffalo sauce.",
    "Garlic Parm Fries": "Wedge fries with garlic and parmesan.",
    "Pizza Fries": "Wedge fries with pizza toppings.",
}
SKIP = {"Stromboli Small 9in","Stromboli Medium 12in","Stromboli Large 14in",
        "Build Your Own Small 9in (4 slices)","Build Your Own Medium 12in (8 slices)",
        "Build Your Own Large 14in (10 slices)","Big Daddy 12x24in (21 slices)"}
for c in src["cats"]:
    if c["cat"] in ("Gourmet Pizza", "Stromboli", "Build Your Own Pizza"):
        continue
    items = []
    for it in c["items"]:
        if it.get("name") in SKIP or "note" in it:
            continue
        items.append({"n": it["name"], "p": mk(it["price"]), "d": DESCR.get(it["name"], "")})
    cats_out.append({"name": c["cat"], "items": items})

# Hoagies and Wedgies from Oven Baked Sandwiches
obs = next(c for c in src["cats"] if c["cat"] == "Oven Baked Sandwiches")["items"]
hoagies = [i for i in obs if "Hoagie" in i.get("name","")]
wedgies = [i for i in obs if "Wedgie" in i.get("name","")]
h_items = [{"n": i["name"], "p": mk(i["price"]), "d": "Oven-baked hoagie."} for i in hoagies]
w_items = [{"n": i["name"], "p": mk(i["price"]), "d": "Pizza-dough pocket version of the hoagie."} for i in wedgies]
cats_out.append({"name": "Oven Baked Hoagies", "items": h_items})
cats_out.append({"name": "Oven Baked Wedgies", "items": w_items})

menu = {"brand": "foxs", "name": "Fox's Pizza Den", "cats": cats_out}
json.dump(menu, open("menu-foxs.json", "w"), indent=1, ensure_ascii=False)
n = sum(len(c["items"]) for c in cats_out)
print("menu-foxs.json:", n, "items,", len(cats_out), "cats")

# spot-check prices
chk = menu["cats"]
for c in chk:
    if c["name"] == "Gourmet Pizza":
        print(json.dumps(c["items"][0]))
    if c["name"] == "Build Your Own Pizza":
        print(json.dumps(c["items"][0])[:400])
