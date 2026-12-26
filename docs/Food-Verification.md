# Food source verification ledger

This ledger is intentionally conservative. A food is eligible for Smart Random only after both the recipe source and every ingredient link have been checked. A source URL alone does not make a food verified. Current menu prices are not inferred from recipe pages.

## Verified recipe records

| Menu | Source | Verification |
|---|---|---|
| ผัดกะเพราลูกชิ้นปลา | [Ajinomoto Foundation recipe PDF](https://nutrition.ajinomotofoundation.or.th/static/media/recipe/2021/03/22/10/bd6a/ลูกชิ้นปลาผัดกะเพรา.pdf) | Ingredient set matched. Source quantities were for 50 portions and normalized to a two-person household portion. |
| กะหล่ำปลีผัดน้ำมันหอย | [TrueID Food](https://food.trueid.net/detail/V7GXZN59MeZj) | Ingredient names matched the recipe list and preparation steps. |
| ผัดวุ้นเส้นหมูสับ | [TrueID Food](https://food.trueid.net/detail/Xo7zJ82k4mVl) | Ingredient names matched the recipe list and preparation steps, including cooking oil used in the method. |
| ยำหนังหมู | [เด็กสมบูรณ์](https://www.deksomboon.com/recipe-detail/detail-337.html) | Ingredient set matched. Basil and mint are serving garnish and are marked optional. Quantities are recorded only where the source states them for two servings. |
| สุกี้น้ำ | [เรือไทย](https://rruethai.com/food-menu/suki-water) | Ingredient set matched the published soup recipe. |
| หมูกรอบ | [Kapook](https://cooking.kapook.com/view243869.html) | All four ingredients (pork belly, salt, vinegar, and frying oil) matched the recipe. |
| ต้มยำทะเลน้ำข้น | [TrueID Food](https://food.trueid.net/detail/ZveRxejYw9On) | Added lime juice, chili oil, and bird's-eye chili links missing from the initial database set; all source ingredients are now represented. |
| ทอดมันปลากราย | [กรมประชาสัมพันธ์](https://www.prd.go.th/th/content/category/detail/id/31/iid/213104) | All five ingredients matched the published recipe. |
| หน่อไม้ผัดกะเพราใส่หมูสับ | [Kapook](https://cooking.kapook.com/view/303674) | All eight ingredients matched the published recipe. |
| ส้มตำไทย | [Kapook](https://cooking.kapook.com/view275689) | All 12 ingredients matched; carrot and MSG are marked optional as stated in the source. |
| ลูกชิ้นทอด | [TRR Food Product](https://www.trrfoodproduct.co.th/th/menu/recipe/127) | All three ingredients matched; the dipping sauce ingredient identifies the brand named by the source. |
| ยำปลากระป๋อง | [TrueID Food](https://food.trueid.net/detail/VPA13xKOGWOP) | All ten ingredients matched the direct recipe page; the previous broad roundup URL was replaced with this specific recipe URL.

| ผัดกะเพราทะเล | [SHARP WEE CLUB](https://sharp-weeclub.com/%E0%B8%9C%E0%B8%B1%E0%B8%94%E0%B8%81%E0%B8%B0%E0%B9%80%E0%B8%9E%E0%B8%A3%E0%B8%B2%E0%B8%97%E0%B8%B0%E0%B9%80%E0%B8%A5/) | Replaced generic dried chili with the source's dried bird's-eye chili and recorded the listed quantities. |
| ข้าวมันไก่ | [Kapook](https://cooking.kapook.com/view245054.html) | Replaced generic dark soy with the source-specified sweet dark soy sauce; remaining ingredient links match.

Prices for all twenty-six records remain unknown and are stored as null. Smart Random requires the user to explicitly include foods without price references; the UI warns that the budget cannot be guaranteed for those foods.

**Important safety distinction:** recipe and ingredient-list verification is not the same as allergen or dietary verification. Ingredient-level allergen/dietary verification flags currently default to false. Until every ingredient has label-backed allergen metadata (and verified dietary tags where relevant), households with allergies or dietary restrictions will receive no eligible recommendations. These twenty-six recipes are source-verified, not allergy-certified.

## Not verified

The other 26 active menu records remain unverified until the source ingredient list, preparation steps, and database ingredient links are reconciled. Do not set `data_status='verified'` or `ingredients_verified=true` to increase the number of available recommendations.

Examples of mismatches identified during review:

- เกี๊ยวน้ำ: the CMRU source includes egg and sesame oil, which were not represented in the current ingredient links.
- ผัดกะเพราหมูสับ: the Unilever Food Solutions recipe contains long beans, concentrated stir-fry sauce, seasoning powder, and stock; the current database ingredient set does not match that recipe.
- หมี่ไก่ฉีก: the Chuahahseng source says shredded chicken without specifying breast meat; the current record specifies chicken breast.
- ผัดกะเพราทะเล: the SHARP source and current database ingredient set require reconciliation.
- ข้าวมันไก่: the source specifies sweet dark soy sauce; the current ingredient record is generic dark soy sauce.
- ลาบหมู: the source lists water and Chinese cabbage where the current ingredient links do not match exactly.

## Verification rules

1. Use a direct recipe page or original recipe PDF, not a search snippet or unrelated roundup.
2. Compare every required ingredient, including ingredients mentioned only in preparation steps.
3. Record optional garnish as optional; do not treat optional ingredients as guaranteed present.
4. Verify allergen codes against the actual ingredient/product label. A blank allergen list is not proof of absence; each ingredient must have allergen verification metadata before it can pass a household allergy filter.
5. Verify dietary tags independently. A blank dietary tag list is not proof that a food meets a diet.
6. Preserve source links for both metadata sets. Unknown allergen or dietary metadata remains a blocker when those restrictions are configured.
7. Do not invent recipe quantities, serving counts, prices, calories, or nutritional values.
8. Keep current price null unless a dated, attributable price source is available.
9. A recipe may be source-verified while remaining unusable for a budget cap if its price is unknown.
