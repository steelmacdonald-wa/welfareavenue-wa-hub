# wave448: Plan first, Messages, Wrap up, Recipes, Inventory, Settings (19/12/26)
Built and tested on a copy at 1366 and 390 wide. LIVE 19/12/26. It used migration wa448_plan_recipes_inventory (recipes columns, wa448_rounds, wa448_meals,
volunteer_inventory_orders, wa448_stock, wa448_restock, wa448_receive), the recipe data in rec.json and the page block.


## Release, 19/12/26
- Live page md5 ad5b4536c1727378f19d1e49672e27da (before: f3ef98677a56cc0647dfce8c92389407).
- wave448b: wave259 wraps waVolRender inside startApp, after wave448, so Settings showed its old page after sign-in. wave259 now calls w448.setup().
- Tests must call startApp() in the test page to catch late wrappers like this one.
- Database: grace_days for applicants is 28 (was 7), so people emailed on 19/12 have until January 15. It applies to every applicant.
- Open: no storage item counted yet (21); Toronto event pages still use the older message box.
