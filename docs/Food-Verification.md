# Food source verification ledger

This ledger is intentionally conservative. A food is eligible for Smart Random only after both the recipe source and ingredient list have been checked. A source URL alone does not make a food verified. Current menu prices are not inferred from recipe pages.

## Verified recipe records

| Menu | Source | Verification |
|---|---|---|
| ผัดกะเพราลูกชิ้นปลา | [Ajinomoto Foundation recipe PDF](https://nutrition.ajinomotofoundation.or.th/static/media/recipe/2021/03/22/10/bd6a/ลูกชิ้นปลาผัดกะเพรา.pdf) | Ingredient set matched. Source quantities were for 50 portions and normalized to a two-person household portion. |
| กะหล่ำปลีผัดน้ำมันหอย | [TrueID Food](https://food.trueid.net/detail/V7GXZN59MeZj) | Ingredient names matched the recipe list and preparation steps. |
| ผัดวุ้นเส้นหมูสับ | [TrueID Food](https://food.trueid.net/detail/Xo7zJ82k4mVl) | Ingredient names matched the recipe list and preparation steps, including cooking oil used in the method. |
| ยำหนังหมู | [เด็กสมบูรณ์](https://www.deksomboon.com/recipe-detail/detail-337.html) | Ingredient set matched. Source marks basil and mint as serving garnish; those links are optional. |
| สุกี้น้ำ | [เรือไทย](https://rruethai.com/food-menu/suki-water) | Ingredient set matched the published soup recipe. |
| หมูกรอบ | [Kapook](https://cooking.kapook.com/view243869.html) | All four ingredients (pork belly, salt, vinegar, and frying oil) matched the recipe.

Prices for these records remain unknown and are stored as null. Smart Random requires the user to explicitly include foods without price references; the UI warns that the budget cannot be guaranteed for those foods.

**Important safety distinction:** recipe and ingredient-list verification is not the same as allergen or dietary verification. Ingredient-level allergen/dietary verification flags currently default to false. Until every ingredient has label-backed allergen metadata (and verified dietary tags where relevant), households with allergies or dietary restrictions will receive no eligible recommendations. These five recipes are source-verified, not allergy-certified.

## Not verified

All other active menu records remain unverified until the source ingredient list, preparation steps, and database ingredient links are reconciled. Do not set `data_status='verified'` or `ingredients_verified=true` to increase the number of available recommendations.

Examples of mismatches identified during review:

- เกี๊ยวน้ำ: the CMRU source includes egg and sesame oil, which were not represented in the current ingredient links.
- ผัดกะเพราหมูสับ: the Unilever Food Solutions recipe contains long beans, concentrated stir-fry sauce, seasoning powder, and stock; the current database ingredient set does not match that recipe.
- หมี่ไก่ฉีก: the Chuahahseng source says shredded chicken without specifying breast meat; the current record specifies chicken breast.
- ผัดกะเพราทะเล: the SHARP source and current database ingredient set require reconciliation before verification.

## Verification rules

1. Use a direct recipe page or original recipe PDF, not a search snippet or unrelated roundup.
2. Compare every required ingredient, including ingredients mentioned only in preparation steps.
3. Record optional garnish as optional; do not treat optional ingredients as guaranteed present.
4. Verify allergen codes against the actual ingredient/product label. A blank allergen list is not proof of absence; each ingredient must have allergen verification metadata before it can pass a household allergy filter.
5. Verify dietary tags independently. A blank dietary tag list is not proof that a food meets a diet.
6. Preserve source links for both metadata sets. Unknown allergen or dietary metadata remains a blocker when those restrictions are configured.
5. Do not invent recipe quantities, serving counts, prices, calories, or nutritional values.
6. Keep current price null unless a dated, attributable price source is available.
7. A recipe may be source-verified while remaining unusable for a budget cap if its price is unknown.
