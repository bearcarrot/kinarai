# Kinaraid Implementation Roadmap

The Product Definition and Design System remain the source of truth. This roadmap describes the current implementation branch and release blockers; a checked-in feature is not considered production-ready until its migration, automated checks, and manual acceptance tests pass.

## Implemented in the current feature branch

- Supabase email/password authentication, email confirmation callback, cookie session refresh, household creation, and secure two-member invite flow.
- Individual food preferences with LOVE / LIKE / NEUTRAL / DISLIKE / NEVER and household allergy/dietary restrictions.
- Smart Random with three matching modes (Both Must Like, Flexible, Weighted Score), category and cuisine filters, budget cap, explicit opt-in for foods without price references, recent-repeat avoidance, and persistent feedback signals.
- Ingredient-level food safety checks: recipe source and every ingredient link must be HTTPS-backed; unsupported restrictions stop recommendations; allergy and dietary restrictions require separately verified ingredient metadata.
- Persisted Decision Room votes and mutual confirmation: both household members must vote yes for the same option before the room can be finalized.
- Meal plans with manual meal insertion, status locking, automatic fill of empty breakfast/lunch/dinner slots for up to 31 days, and matching-mode selection. Existing meal slots are preserved during generation.
- Budget periods, expenses linked to a selected budget, expense-date validation against that period, and budget progress from linked expenses.
- Shopping lists generated from verified recipe ingredients; known inventory stock is subtracted only when ingredient and unit match.
- Shared household inventory with ingredient linking, quantity, unit, and best-before tracking.
- Restaurant Finder opens a Google Maps text search without a Maps API key; it does not fabricate provider results.
- Household dashboard uses live Supabase records instead of sample demo data.
- Gemini Live text-chat integration uses short-lived server-minted tokens. The API key remains server-side; the feature stays unavailable until `GEMINI_API_KEY` is configured.

## Food catalog verification status

- The catalog currently contains 37 active menu records.
- Twenty-six recipes have source-matched ingredient lists and are now marked verified in Supabase: fish-ball Pad Kra Pao, cabbage with oyster sauce, stir-fried glass noodles with minced pork, pork skin salad, Thai suki soup, crispy pork belly, creamy seafood tom yum, fish paste fritters, bamboo shoot Pad Kra Pao with minced pork, Thai papaya salad, and fried meatballs with dipping sauce.
- Current prices remain null for these eleven recipes; Smart Random asks users to opt in before including foods without a price reference.
- The other 26 records remain unverified. Known ingredient mismatches are documented in [Food-Verification.md](Food-Verification.md).
- Recipe verification is not allergen certification. Ingredient-level allergen and dietary verification fields default to false. Households with allergies or dietary restrictions fail closed until all relevant ingredient metadata is verified from appropriate sources.

## Remaining work before production release

1. Verify the seven applied Supabase migrations, their RLS policies, and database constraints in the intended environment.
2. Complete source-by-source reconciliation for the remaining 26 foods. Do not bulk-mark records verified.
3. Verify allergen codes and dietary tags from ingredient/product labels; populate the new verification metadata with source links.
4. Add dated, attributable price references where available. Do not reuse old product prices as meal costs.
5. Configure `GEMINI_API_KEY` in Vercel Preview and Production, test Gemini Live text sessions, and decide whether voice input/output is part of the first release.
6. Complete two-account manual QA for invite, preferences, matching modes, Decision Room, plans, budget, shopping list, and inventory.
7. Complete iOS/Android responsive and accessibility QA, review Supabase Security Advisor findings, and validate the production environment configuration.
8. Merge the stacked PRs and deploy only after the release checks and manual acceptance are complete.

## Explicit non-goals until supported by data

- Do not invent preparation times, nutrition, spice levels, serving sizes, market prices, restaurant hours, or ratings.
- Do not infer that a food is allergen-free from an empty allergen list.
- Do not let AI override deterministic restrictions or write household data directly.
