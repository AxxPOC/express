# KFC mods capture (session ff558d94, Fri Dec 18 2026 3:15-4:00 AM MST)
Source: kfc.com menu pages, store 2835 New Center Point, Colorado Springs CO 80922 (pickup shown on every page).
Markup already applied to menu-kfc.json is x1.20 (commit 46db725). Option prices below are KFC's RAW prices; apply x1.20 on build ($0.50->0.60, $2.00->2.40, $2.30->2.76, $3.90->4.68, $4.80->5.76).
Key source: kfc_menu_full.json = https://www.kfc.com/_next/data/q2hR2vvIbDex69AxKmLNb/menu.json downloaded as artifact dbcca8ea-afb7-42cc-b9fb-425320aa58f2 (stage via input_files artifact_id). Likely holds full option-group trees for ALL items - parse it FIRST before trusting manual notes below. Also kfc_prod_snacker.html (20KB, has __NEXT_DATA__).
GraphQL ops observed (fetched live in browser, not saved): getMenuItemBySlug, getMultipleMenuItemsByCodes on /api/kfc_us/storefront/graphql.

## Captured combo structures (price = raw KFC combo price)
1. KFC Snacker Combo $9.29: 2 KFC Snackers (each Customize: Pickles [removeable], Mayo [removeable]); Side (default Secret Recipe Fries, full side group); Drink (12 options incl Pepsi 250, Cherry Sprite?/Dr Pepper, Sweet Lightning 160, tea/lemonade/Capri Sun; Large +$0.50).
2. $7 Box Feast $7.00: 1 KFC Snacker (Customize pickles/mayo) + 5 Nuggets (Sauce: 0 of 1 required, sauces 120 cal) + Side (default Secret Recipe Fries; Secret Recipe Fries/Wedges pair) + Drink (12, Large +$0.50).
3. $9 Box Feast $9.00: 2 KFC Snackers (each Customize) + 5 Nuggets + Side (fries/wedges) + Drink (12, Large +$0.50). (Nugget sauce likely 0-of-1 like $7 - verify on build.)
4. $11 Box Feast $11.00: KFC Sandwich (group "Select KFC Chicken Sandwich", default Classic; Customize on sandwich) + 2 Tenders (Sauce: 0 of 2 required) + Side (4oz Fries/Wedges) + Drink (12, Large +$0.50).
5. Wings & Wedges Combo $12.99: 6 Wings (Wing Flavor group, default Double Crispy Hot) + Side (LARGE; default Secret Recipe Wedges cal 760; group cal range 760) + Sauce x1 (0 of 1 required) + Drink.
6. 3pc Mike's Hot Honey Chicken Combo $12.19: Type of Combo (2 Thighs 1 Drum default cal 760 / 2 Breast 1 Wing) + Style (Original 760 / Extra Crispy 1030) + Side (default Mac & Cheese; full side group incl Slaw 130, MP&G 130, Fries 320, Potato Salad 230, Wedges 420, M&C 130, Whole Kernel Corn 130, Green Beans 40) + Buttery Biscuit + Drink (12).
7. 4pc Mike's Hot Honey Tenders Combo $13.29: 4 Tenders + Side (default Secret Recipe Fries; full side group) + Buttery Biscuit + Drink (12).
8. 2pc Chicken Combo $9.89: Piece Count (2pc $9.89 / 3pc $12.19 / 4pc $13.79; cal 480-1490/630-2020/760-1990) + Style (Original Recipe 410 / Extra Crispy 500) + Type (Drum & Thigh 410 / Breast & Wing 500; no upcharge observed) + Side (default Mashed Potatoes and Gravy; full side group) + Biscuit + Drink. No sauce select.
9. 3pc Chicken Big Box Meal $13.29: Type (3pc Chicken - Breast Thigh Wing visible; description also lists Drum & Thigh Box) + Style (Original 800 / Extra Crispy 1030) + Side x2 out of 2 (Mashed Potatoes and Gravy + Cole Slaw defaults) + Biscuit + Drink. No sauce select visible.
10. 3pc Original Recipe Tenders Combo $11.79: Piece Count (3pc $11.79 / 4pc $13.59 / 5pc $14.59) + Side (default Secret Recipe Fries) + Biscuit + Drink + Sauce x2 (0 of 2 required). Page listbox glitch "$13. 9 5" is site-side, ignore.
11. 5pc Original Recipe Tenders Big Box Meal $16.79: 5 Tenders + Side x2 of 2 (Secret Recipe Fries + Cole Slaw) + Biscuit + Drink + Sauce x2 (0 of 2 required).
12. Classic Chicken Sandwich Combo $9.79: Sandwich (group "KFC Sandwich", default Classic cal 650, Customize) + Side (default Secret Recipe Fries) + Drink (Pepsi default) + Make it a Big Box upsell: "+$2.00 add extra 5pc nuggets".
13. Classic Sandwich + Nuggets Big Box Meal $11.79: Sandwich (group "Select Sandwich", default Classic, Customize) + 5 Nuggets + Side (default Secret Recipe Fries) + Drink (Sweet Lightning default) + Sauce x1 (0 of 1 required).

## NOT captured (build from GraphQL json when it loads; if it lacks them, leave these WITHOUT mods rather than guessing):
kfc-spicy-sandwich-combo + kfc-spicy-sandwich-box (mirror classic with Spicy sandwich option), kfc-mac-and-cheese-bowl-combo, kfc-pot-pie-combo, meal-for-two-sandwiches-and-nuggets, meal-for-two-sandwiches-and-tenders, meal-for-two-5-piece-chicken.
Extrapolation risk noted: spicy mirrors are safe; bowls/pot-pie likely Bowl/Pie + Drink only; meal-for-twos likely 2 entrees + sides + 2 drinks - DO NOT GUESS, verify via kfc_menu_full.json.
