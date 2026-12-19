import json, re

S = {  # store prices x1.20 computed here; J = judgment-high selling price for unpriced items
 'j': lambda v: v,
}
def m(p): return round(p*1.2, 2)

MENU = [
 ("New Featured Items", [
  ("Shredded Beef Birria Street Tacos Meal", 'j', 13.49, "Two Shredded Beef Birria Street Tacos, plus our famous crinkle cut fries and a refreshing beverage."),
  ("Shredded Beef Birria Grilled Combo Burrito Meal", 'j', 11.49, "Our Shredded Beef Birria Grilled Combo Burrito, plus our famous crinkle cut fries and a refreshing beverage."),
  ("Shredded Beef Birria Quesadilla Meal", 'j', 11.49, "Our Shredded Beef Birria Quesadilla, plus our famous crinkle cut fries and a refreshing beverage."),
  ("Shredded Beef Birria Ramen Meal", 's', 9.59, "Our Shredded Beef Birria Ramen and a refreshing beverage."),
  ("Shredded Beef Birria Street Tacos + Consomé", 's', 9.99, "These tacos start with fresh house-grated cheddar cheese, melted between two corn tortillas, filled with tender shredded beef birria, topped with onions and cilantro, served with consomé."),
  ("Shredded Beef Birria Grilled Combo Burrito + Consomé", 's', 6.99, "Tender and savory shredded beef birria, slow-cooked beans made from scratch, and fresh house-grated cheddar cheese, served with consomé."),
  ("Shredded Beef Birria Quesadilla + Consomé", 's', 7.99, "Savory shredded beef birria, fresh house-grated cheddar cheese and tangy green sauce folded in a flour tortilla, served with consomé."),
  ("Shredded Beef Birria Loaded Fries + Consomé", 's', 7.59, "Our famous crinkle cut fries topped with tender and savory shredded beef birria, queso and more, served with consomé."),
  ("Shredded Beef Birria Ramen", 's', 6.79, "A hearty serving of our signature beef broth consomé with fresh wavy ramen noodles, tender shredded beef birria and more."),
  ("Gansito Shake", 'j', 5.99, "A creamy vanilla shake hand-blended with a chocolatey Gansito snack cake."),
  ("New Flamin' Hot Roller Deal", 's', 8.99, "A FLAMIN' HOT Beef Roller, Snack Taco, a bag of FLAMIN' HOT CHEETOS Crunchy Cheese Flavored Snacks and a refreshing beverage."),
  ("New Epic Flamin' Hot Queso Grilled Chicken Burrito Meal", 'j', 11.99, "Our new Epic FLAMIN' HOT Queso Grilled Chicken Burrito plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("New Flamin' Hot Queso Crispy Chicken Burrito Meal", 'j', 10.49, "Our new FLAMIN' HOT Queso Crispy Chicken Burrito plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("New Flamin' Hot Queso Beef Roller", 's', 2.49, "Seasoned beef, new FLAMIN' HOT Queso, and fresh house-grated cheddar cheese rolled in a warm flour tortilla."),
  ("New Epic Flamin' Hot Queso Grilled Chicken Burrito", 'j', 9.59, "Loaded with freshly grilled, marinated chicken, Crinkle Cut Fries, new FLAMIN' HOT Queso, fresh house-grated cheddar cheese and more."),
  ("New Flamin' Hot Queso Crispy Chicken Burrito", 's', 4.99, "Crispy chicken strips, our famous Crinkle Cut fries, new FLAMIN' HOT Queso, fresh house-grated cheddar cheese and creamy chipotle sauce in a warm flour tortilla."),
  ("New Flamin' Hot Queso Loaded Nachos", 'j', 7.19, "Loaded with choice of seasoned beef, freshly grilled, marinated chicken or slow-cooked beans made from scratch, new FLAMIN' HOT Queso, fresh house-grated cheddar cheese and more."),
  ("New Flamin' Hot Queso Loaded Fries", 's', 7.49, "Crinkle Cut Fries topped with seasoned beef, new FLAMIN' HOT Queso, fresh house-grated cheddar cheese and more."),
  ("New Flamin' Hot Queso & Chips", 's', 4.69, "Our signature creamy queso blanco seasoned with FLAMIN' HOT flavor served with a single serving bag of fresh, house-made tortilla chips."),
  ("New Flamin' Hot Cheetos Crunchy Cheese Flavored Snacks", 's', 2.99, "A 2 oz bag of FLAMIN' HOT CHEETOS Crunchy Cheese Flavored Snacks."),
  ("All-American Burgertaco Meal", 'j', 10.99, "Our New All-American Burgertaco, plus our famous crinkle cut fries and a refreshing beverage."),
  ("All-American Burgertaco", 's', 5.79, "The All-American Burgertaco! Two 100% beef patties grilled to order, topped with American cheese, ketchup, mustard, pickles and diced onions in two warm corn tortillas."),
  ("Caramel Cheesecake Bites", 's', 3.99, "Piping hot bundles of sweet cheesecake and gooey caramel, enveloped in a crispy golden shell."),
  ("Dirty Del", 'j', 4.79, "Treat yourself to this sweet and creamy beverage featuring your choice of Dr Pepper, Coke or Coca-Cola Zero Sugar blended with vanilla soft serve."),
  ("2 Crispy Chicken Big Fat Tacos", 's', 6.00, "2 Crispy Chicken Big Fat Tacos for a great price. Available for a limited time."),
 ]),
 ("Big Fat Tacos", [
  ("Seasoned Beef Big Fat Taco", 's', 3.29, "Seasoned beef topped with signature tangy Salsa Casera, fresh house-grated cheddar cheese, crisp shredded lettuce and mild sauce in a bigger, bigger-chewed flour tortilla."),
  ("Grilled Chicken Big Fat Taco", 's', 3.19, "Freshly grilled marinated chicken topped with creamy chipotle sauce, fresh house-grated cheddar cheese, crisp shredded lettuce and pico de gallo in a bigger, warm flour tortilla."),
  ("Carne Asada Steak Big Fat Taco", 's', 4.69, "Freshly grilled carne asada steak topped with savory secret sauce, fresh house-grated cheddar cheese, crisp shredded lettuce, pico de gallo and shaved onions in a bigger, warm flour tortilla."),
  ("Crispy Chicken Big Fat Taco", 's', 3.19, "A crispy chicken strip topped with creamy chipotle sauce, fresh house-grated cheddar cheese, crisp shredded lettuce and pico de gallo in a bigger, warm flour tortilla."),
  ("Seasoned Beef Big Fat Tacos Meal", 'j', 10.49, "Two Seasoned Beef Big Fat Tacos, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Grilled Chicken Big Fat Tacos Meal", 'j', 10.49, "Two Grilled Chicken Big Fat Tacos, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Carne Asada Steak Big Fat Tacos Meal", 'j', 10.99, "Two Carne Asada Steak Big Fat Tacos, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Crispy Chicken Big Fat Tacos Meal", 'j', 10.49, "Two Crispy Chicken Big Fat Tacos, plus our famous Crinkle Cut Fries and a refreshing beverage."),
 ]),
 ("Get A Lot Value Menu", [
  ("Get A Lot Pack", 's', 8.99, "2 Grilled Chicken Snackers, 2 Snack Tacos, 2 Value-sized Bean & Cheese Burritos and 2 Mini Churros."),
  ("Value Bean & Cheese Red Burrito", 's', 1.29, "Snack-sized! Slow-cooked beans made from scratch, fresh house-grated cheddar cheese and tangy red sauce rolled in a warm flour tortilla."),
  ("Value Bean & Cheese Green Burrito", 's', 1.29, "Snack-sized! Slow-cooked beans made from scratch, fresh house-grated cheddar cheese and tangy green sauce rolled in a warm flour tortilla."),
  ("Grilled Chicken Snacker", 's', 1.99, "Snack-sized! Freshly grilled, marinated chicken and freshly grated cheddar cheese rolled in a warm flour tortilla."),
  ("Mini Chocolate Shake", 's', 2.00, "Rich and creamy hand-blended chocolate mini shake."),
  ("Mini Vanilla Shake", 's', 2.00, "Rich and creamy hand-blended vanilla mini shake."),
  ("Mini Real Strawberry Shake", 's', 2.00, "Rich and creamy hand-blended strawberry mini shake."),
  ("Original Chicken Cheddar Roller", 's', 2.19, "Freshly grilled, marinated chicken, fresh house-grated cheddar cheese, and creamy ranch sauce rolled in a warm flour tortilla."),
  ("Ranch Chicken Cheddar Roller", 's', 2.19, "Freshly grilled, marinated chicken, fresh house-grated cheddar cheese, and creamy ranch sauce rolled in a warm flour tortilla."),
  ("Chipotle Chicken Cheddar Roller", 's', 2.19, "Freshly grilled, marinated chicken, fresh house-grated cheddar cheese, and creamy chipotle sauce rolled in a warm flour tortilla."),
  ("Snack Taco", 's', 1.29, "Seasoned beef, crisp shredded lettuce, fresh house-grated cheddar cheese in a crunchy corn shell."),
  ("Snack Taco (soft)", 's', 1.29, "Seasoned beef, crisp shredded lettuce, fresh house-grated cheddar cheese in a warm flour tortilla."),
  ("Ranch Crispy Chicken Taco", 's', 2.19, "Crispy chicken strip, crisp shredded lettuce, fresh house-grated cheddar cheese and creamy ranch sauce in a warm flour tortilla."),
  ("Chipotle Crispy Chicken Taco", 's', 2.19, "Crispy chicken strip, crisp shredded lettuce, fresh house-grated cheddar cheese and creamy chipotle sauce in a warm flour tortilla."),
  ("Grilled Chicken Street Taco", 's', 2.29, "Freshly grilled, marinated chicken, topped with fresh diced onions, chopped cilantro and salsa roja in two mini corn tortillas."),
  ("3 Layer Queso Nachos", 's', 2.99, "Fresh house-made tortilla chips topped with slow-cooked beans made from scratch, creamy queso blanco and fresh house-grated cheddar cheese."),
  ("Mini Cheddar Quesadilla", 's', 1.49, "Fresh house-grated cheddar cheese folded in a flour tortilla and flat-grilled to order."),
  ("Bean & Cheese Cup", 's', 1.99, "A side of slow-cooked beans made from scratch, topped with house-grated cheddar cheese."),
  ("Mini Cinnamon Churros", 's', 1.99, "2 pieces of this crispy traditional Mexican donut are sprinkled with cinnamon sugar."),
 ]),
 ("Meals", [
  ("The Del Tacos Meal", 'j', 10.49, "Two of our delicious The Del Tacos, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Grilled Chicken Tacos Meal", 'j', 9.99, "Two Grilled Chicken Tacos, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Beer Battered Fish Tacos Meal", 'j', 11.49, "Two of our Beer Battered Fish Tacos, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Carne Asada Steak Street Tacos Meal", 'j', 9.99, "Two of our Carne Asada Steak Street Tacos plus Del Taco's famous Crinkle Cut Fries and a refreshing beverage."),
  ("Crispy Chicken Tacos Meal", 'j', 10.49, "Two Crispy Chicken Tacos (Ranch), plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Epic Grilled Chicken Fresh Guacamole Burrito Meal", 'j', 11.99, "Our Epic Fresh Guacamole Burrito with choice of Grilled Chicken or Carne Asada Steak, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Epic Carne Asada Steak Cali Bacon Burrito Meal", 'j', 12.99, "Our Epic Cali Bacon Burrito with choice of Grilled Chicken or Carne Asada Steak, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Epic Grilled Chicken Loaded Queso Burrito Meal", 'j', 11.99, "Our Epic Loaded Queso Burrito with choice of Grilled Chicken or Carne Asada Steak, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Epic Combo Beef & Bean Burrito Meal", 'j', 10.99, "Our Epic Combo Beef & Bean Burrito (formerly known as the Macho Combo Burrito), plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Del Combo Burrito Meal", 'j', 9.99, "Our Del Combo Burrito, plus our famous Crinkle Cut Fries, and a refreshing beverage."),
  ("Del Classic Chicken Burrito Meal", 'j', 10.49, "Our Del Classic Chicken Burrito, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Del Beef Burrito Meal", 'j', 9.99, "Our Del Beef Burrito, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("8 Layer Veggie Burrito Meal", 'j', 9.99, "Our 8 Layer Veggie Burrito, plus our famous Crinkle Cut Fries, and a refreshing beverage."),
  ("Double Del Cheeseburger Meal", 'j', 10.49, "Our mouthwatering Double Del Cheeseburger, plus our famous Crinkle Cut Fries and a refreshing beverage."),
  ("Chicken Cheddar Quesadilla Meal", 'j', 10.49, "Our Chicken Cheddar Quesadilla, plus our famous Crinkle Cut Fries, and a refreshing beverage."),
  ("3 Pc. Crispy Chicken & Fries Meal", 's', 8.49, "Our 3 Pc. Crispy Chicken & Fries and a refreshing beverage."),
 ]),
 ("Tacos", [
  ("The Del Taco", 's', 2.29, "The Del Taco is inspired by the original and loaded with more of everything: seasoned beef, crisp shredded lettuce, fresh house-grated cheddar cheese, tomatoes and mild sauce in a crunchy corn shell."),
  ("The Del Taco (soft)", 's', 2.29, "The Del Taco is inspired by the original and loaded with more of everything: seasoned beef, crisp shredded lettuce, fresh house-grated cheddar cheese, tomatoes and mild sauce in a warm flour tortilla."),
  ("Grilled Chicken Taco", 's', 2.29, "Freshly grilled, marinated chicken, savory secret sauce, crisp shredded lettuce, fresh house-grated cheddar cheese and tomatoes in a warm flour tortilla."),
  ("Beer Battered Fish Taco", 's', 3.29, "A crispy, beer-battered wild-caught Alaska Pollock fillet topped with creamy Baja sauce, crisp shredded lettuce, fresh house-grated cheddar cheese and pico de gallo in two warm corn tortillas."),
  ("Carne Asada Steak Street Taco", 's', 3.29, "Freshly grilled carne asada steak, topped with diced onions, fresh cilantro and salsa verde in two mini corn tortillas."),
 ]),
 ("Epic Burritos", [
  ("Epic Grilled Chicken Fresh Guacamole Burrito", 's', 7.49, "Loaded with freshly grilled, marinated chicken, slow-cooked beans made from scratch, fresh house-made guacamole, sour cream, pico de gallo, crisp shredded lettuce and fresh house-grated cheddar cheese."),
  ("Epic Carne Asada Steak Fresh Guacamole Burrito", 's', 8.99, "Loaded with freshly grilled carne asada steak, slow-cooked beans made from scratch, fresh house-made guacamole, sour cream, pico de gallo, crisp shredded lettuce and fresh house-grated cheddar cheese."),
  ("Epic Grilled Chicken Cali Bacon Burrito", 's', 7.49, "Loaded with freshly grilled, marinated chicken, crinkle cut fries, fresh house-made guacamole, sour cream, crispy bacon, crisp shredded lettuce, pico de gallo and fresh house-grated cheddar cheese."),
  ("Epic Carne Asada Steak Cali Bacon Burrito", 's', 8.99, "Loaded with freshly grilled carne asada steak, crinkle cut fries, fresh house-made guacamole, sour cream, crispy bacon, crisp shredded lettuce, pico de gallo and fresh house-grated cheddar cheese."),
  ("Epic Grilled Chicken Loaded Queso Burrito", 's', 7.29, "Loaded with freshly grilled, marinated chicken, crinkle cut fries, signature creamy Queso Blanco, fresh house-grated cheddar cheese, crisp shredded lettuce, pico de gallo and creamy chipotle sauce."),
  ("Epic Carne Asada Steak Loaded Queso Burrito", 's', 8.79, "Loaded with freshly grilled carne asada steak, crinkle cut fries, signature creamy Queso Blanco, fresh house-grated cheddar cheese, crisp shredded lettuce, pico de gallo and creamy chipotle sauce."),
  ("Epic Combo Beef & Bean Burrito", 's', 6.89, "Formerly known as the Macho Combo Burrito, this classic fave burrito is loaded with seasoned beef, slow-cooked beans made from scratch, crisp shredded lettuce, fresh house-grated cheddar cheese, tomatoes, onions and mild sauce."),
 ]),
 ("Classic Burritos", [
  ("Spicy Jack Bean, Rice, & Cheese Burrito", 's', 2.59, "Slow-cooked beans made from scratch, layered with cilantro lime rice, shredded Spicy Jack cheese and tangy green sauce in a warm flour tortilla."),
  ("Del Classic Chicken Burrito", 's', 4.89, "Now over 1/2lb, this burrito is loaded with freshly grilled, marinated chicken, slow-cooked beans made from scratch, fresh house-grated cheddar cheese, crisp shredded lettuce, tomatoes, sour cream, onions and mild sauce."),
  ("Del Beef Burrito", 's', 4.69, "Now over 1/2lb, this burrito is loaded with seasoned beef, fresh house-grated cheddar cheese, crisp shredded lettuce, tomatoes, onions and mild sauce."),
  ("Del Combo Burrito", 's', 4.69, "Now over 1/2lb, this burrito is loaded with seasoned beef, slow-cooked beans made from scratch, fresh house-grated cheddar cheese, crisp shredded lettuce, tomatoes and mild red or green sauce."),
  ("8 Layer Veggie Burrito", 's', 4.59, "Now over 1/2lb, this burrito is loaded with slow-cooked beans made from scratch, cilantro lime rice, fresh house-made guacamole, sour cream, pico de gallo, crisp shredded lettuce, fresh house-grated cheddar cheese and tangy green sauce."),
  ("2 For Classic Burritos - Mix & Match", 's', 7.00, "Your choice of 2 items: Del Classic Chicken Burrito, Del Beef Burrito, Del Combo Burrito or 8 Layer Veggie Burrito."),
  ("Half lb Bean & Cheese Red Burrito", 's', 2.59, "Now over half a pound, this burrito is loaded with slow-cooked beans made from scratch, fresh house-grated cheddar cheese and tangy red sauce."),
  ("Half lb Bean & Cheese Green Burrito", 's', 2.59, "Now over half a pound, this burrito is loaded with slow-cooked beans made from scratch, fresh house-grated cheddar cheese and tangy green sauce."),
 ]),
 ("Quesadillas, Nachos, & Salads", [
  ("Spicy Jack Chicken Quesadilla", 's', 5.69, "Freshly grilled, marinated chicken, shredded Spicy Jack cheese, and tangy green sauce folded in a flour tortilla and flat-grilled to order."),
  ("Spicy Jack Quesadilla", 's', 4.69, "Shredded Spicy Jack cheese and tangy green sauce folded in a flour tortilla and flat-grilled to order."),
  ("Cheddar Quesadilla", 's', 4.69, "Fresh house-grated cheddar cheese, and tangy green sauce folded in a flour tortilla and flat-grilled to order."),
  ("Chicken Cheddar Quesadilla", 's', 5.69, "Freshly grilled, marinated chicken, fresh house-grated cheddar cheese, and tangy green sauce folded in a flour tortilla and flat-grilled to order."),
  ("Crunchtada Tostada", 's', 2.19, "The original Crunchtada! A thick, crunchy corn shell layered with slow-cooked beans made from scratch, crisp shredded lettuce, fresh house-grated cheddar cheese, tomatoes and tangy green sauce."),
  ("Taco Salad With Fresh Guac", 'j', 8.99, "Choice of seasoned beef, freshly grilled marinated chicken, or freshly grilled carne asada steak with beans, fresh house-made guacamole, sour cream, pico de gallo, crisp shredded lettuce and fresh house-grated cheddar cheese in a crispy flour shell."),
 ]),
 ("Burgers, Chicken, & Fries", [
  ("Bacon Double Del Cheeseburger", 's', 6.29, "Two 100% beef patties grilled to order, crispy bacon, two slices of American cheese, fresh tomato, lettuce, pickles, onions and condiments on a toasted bun."),
  ("Double Del Cheeseburger", 's', 5.79, "Two 100% beef patties grilled to order, two slices of American cheese, fresh tomato, lettuce, pickles, onions and condiments on a toasted bun."),
  ("Del Cheeseburger", 's', 3.29, "A 100% beef patty grilled to order, American cheese, two fresh tomato slices, lettuce, pickles, onions and condiments on a toasted bun."),
  ("Chili Cheddar Fries", 's', 5.39, "Crinkle Cut Fries topped with beefy chili and fresh house-grated cheddar cheese."),
  ("Deluxe Chili Cheddar Fries", 's', 5.99, "A classic favorite! Crinkle Cut Fries topped with beefy chili, freshly grilled, marinated chicken or carne asada steak option available, sour cream, pico de gallo, crisp shredded lettuce and more."),
  ("Carne Asada Steak Fries", 's', 6.59, "Crinkle Cut Fries topped with freshly grilled carne asada, fresh house-grated cheddar cheese, guacamole, sour cream and pico de gallo."),
  ("Queso Loaded Fries", 's', 5.69, "Crinkle Cut Fries topped with seasoned beef, signature creamy Queso Blanco, fresh house-grated cheddar cheese and more."),
  ("3 Pc. Crispy Chicken & Fries", 's', 5.99, "Three pieces of crispy chicken strips layered over Crinkle Cut Fries with your choice of dipping sauce."),
  ("Crinkle Cut Fries", 'j', 3.59, "They're famous for a reason! With all those golden, crispy curves they hold up to our famous chili, queso and more."),
  ("Chips & Queso", 's', 2.99, "Creamy Queso Blanco served with a single serving bag of fresh, house-made tortilla chips."),
  ("Chips & Fresh House-made Guac", 's', 3.29, "Fresh house-made guacamole made fresh daily with whole avocados, fresh onions, cilantro and lime, served with a single serving bag of fresh, house-made tortilla chips."),
 ]),
 ("Drinks", [
  ("Coca-Cola", 'j', 2.99, "Coca-Cola fountain drink, your choice of size."),
  ("Diet Coke", 'j', 2.99, "Diet Coke fountain drink, your choice of size."),
  ("Cherry Coke", 'j', 2.99, "Cherry Coke fountain drink, your choice of size."),
  ("Coca-Cola Zero Sugar", 'j', 2.99, "Coca-Cola Zero Sugar fountain drink, your choice of size."),
  ("Sprite", 'j', 2.99, "Sprite fountain drink, your choice of size."),
  ("Dr Pepper", 'j', 2.99, "Dr Pepper fountain drink, your choice of size."),
  ("Barq's Root Beer", 'j', 2.99, "Barq's Root Beer fountain drink, your choice of size."),
  ("Minute Maid Zero Sugar Lemonade", 'j', 2.99, "Minute Maid Zero Sugar Lemonade fountain drink, your choice of size."),
  ("Hi-C Flashin' Fruit Punch", 'j', 2.99, "Hi-C Flashin' Fruit Punch fountain drink, your choice of size."),
  ("Fanta Orange", 'j', 2.99, "Fanta Orange fountain drink, your choice of size."),
  ("POWERADE Mountain Berry Blast", 'j', 2.99, "POWERADE Mountain Berry Blast fountain drink, your choice of size."),
  ("FUZE Raspberry Iced Tea", 'j', 2.99, "FUZE Raspberry Iced Tea fountain drink, your choice of size."),
  ("Gold Peak Real Brewed Tea (Unsweetened)", 'j', 2.99, "Gold Peak Real Brewed Tea (Unsweetened) fountain drink, your choice of size."),
  ("Iced Coffee", 'j', 3.29, "A sweet and creamy iced coffee drink, with freshly brewed coffee made from 100% single origin sustainable Arabica beans."),
  ("Hot Coffee", 's', 2.39, "Made with 100% single origin sustainable Arabica beans, this medium roast coffee is freshly brewed."),
  ("Real Strawberry Lemonade", 'j', 3.29, "Enjoy a refreshing Strawberry Lemonade, made with Minute Maid Zero Sugar Lemonade and real strawberries."),
  ("Real Strawberry Sprite", 'j', 3.29, "Enjoy a refreshing Strawberry Sprite, made with Sprite and real strawberries."),
  ("Simply Orange", 's', 2.99, "Enjoy a refreshing Simply Orange with every meal of the day."),
  ("Bottled Water", 's', 2.29, "Enjoy a cold bottle of water. Bottled water brands may vary by location."),
  ("Vanilla Shake", 'j', 4.99, "Rich and creamy hand-blended vanilla shake."),
  ("Chocolate Shake", 'j', 4.99, "Rich and creamy hand-blended shake with sweet chocolate."),
  ("Real Strawberry Shake", 'j', 4.99, "Rich and creamy hand-blended shake with real strawberry."),
  ("Orange Cream Shake", 's', 4.49, "Treat yourself to a thick, hand blended Orange & Cream shake made with vanilla soft serve and orange flavoring."),
 ]),
 ("Desserts & Shakes", [
  ("Donut Bites", 's', 1.99, "4 crispy donut bites sprinkled with cinnamon sugar. Perfect for breakfast or dessert!"),
 ]),
 ("Digital Exclusives", [
  ("Fresh Deal", 's', 6.99, "Value Bean & Cheese Burrito with your choice of red or green sauce, a Grilled Chicken Snacker and a Mini Churro."),
 ]),
]

cats = []
for name, items in MENU:
    arr = []
    for (n, kind, p, d) in items:
        price = round(p*1.2, 2) if kind == 's' else round(p, 2)
        arr.append({"n": n, "p": price, "d": d})
    cats.append({"name": name, "items": arr})
menu = {"brand": "del-taco", "name": "Del Taco", "cats": cats}
json.dump(menu, open('menu-del-taco.json', 'w'), ensure_ascii=False, indent=1)
print('menu-del-taco.json:', len(cats), 'cats,', sum(len(c['items']) for c in cats), 'items')

# --- locations.json ---
locs = json.load(open('locations.json'))
have = {l['slug'] for l in locs if l.get('brand') == 'del-taco'}
new = []
for e in [
 {"brand":"del-taco","name":"Del Taco (Academy & Kelly Johnson)","street":"8020 N Academy Blvd","city":"colorado-springs","state":"co","zip":"80920","phone":"+1 719-476-0476","hours":"8:00 AM-12:00 AM, every day","slug":"academy-kelly-johnson","lat":38.9475488,"lng":-104.8032872,"cat":"food","tier":"standard"},
 {"brand":"del-taco","name":"Del Taco (Palmer Park & Space Center)","street":"1645 Space Center Dr","city":"colorado-springs","state":"co","zip":"80915","phone":"+1 719-476-0429","hours":"8:00 AM-2:00 AM, every day","slug":"palmer-park-space-center","lat":38.856563,"lng":-104.722609,"cat":"food","tier":"standard"},
]:
    if e['slug'] not in have:
        locs.append(e); new.append(e['slug'])
json.dump(locs, open('locations.json','w'), ensure_ascii=False, indent=1)
print('locations.json now', len(locs), 'added:', new)

# --- index.html LOCS ---
html = open('index.html').read()
i = html.find('var LOCS=[')
assert i != -1
j = html.find('];', i)
assert j != -1
add = ''
for e in new:
    src = [l for l in locs if l['slug'] == e]
    slim = {k: v for k, v in src[0].items() if k in ('brand','name','street','city','state','zip','phone','hours','slug','lat','lng','cat','noloc','tier')}
    add += json.dumps(slim, ensure_ascii=False, separators=(',', ':')) + ','
html2 = html[:j] + add + html[j:]
# validate
mm = re.search(r'var LOCS=(\[.*?\]);', html2, re.S)
parsed = json.loads(mm.group(1))
assert isinstance(parsed, list) and len(parsed) >= len(locs), len(parsed)
open('index.html', 'w').write(html2)
print('index.html LOCS entries:', len(parsed))
