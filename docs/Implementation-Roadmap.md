# Kinrai Implementation Roadmap

## Product baseline
The Product Definition and Design System remain the source of truth. The supplied product mockup is a visual reference for the information architecture: Home, Smart Random, Meal Planner, Food Preferences, AI Assistant, and Restaurant Finder.

## Current experience milestone
- Responsive desktop sidebar and mobile bottom navigation.
- Smart Random controls for meal type, per-meal budget, matching mode, saved meals, and recent-repeat avoidance.
- Individual preference editing with LOVE / LIKE / NEUTRAL / DISLIKE / NEVER vocabulary.
- Separate restriction controls intended for hard exclusions.
- Meal planning horizon selector (7 / 14 / 30 days).
- Decision Room interaction prototype.
- Restaurant discovery placeholder that does not fabricate providers, hours, or ratings.

## Important implementation boundary
This milestone is a client-side interaction prototype persisted in the current browser's localStorage. It is not yet multi-account, synchronized, or authoritative. The current demo food catalog and prices are sample content and must not be presented as verified menus or market prices. Restrictions and preference matching require server-side validation and normalized ingredient/allergen data before real use.

## Next milestones
1. Authentication and household invitations, with two-account RLS verification.
2. Seeded Thai food catalog with normalized ingredients, allergen links, dish categories, realistic source attribution, and moderation.
3. Server-side deterministic recommendation engine with hard-exclusion enforcement and explicit matching modes.
4. Persisted Decision Room with independent votes and mutual confirmation.
5. Persistent meal plans, locked meals, budget estimates vs actual expenses, and shopping lists.
6. Provider-backed restaurant search with source and freshness metadata.
7. AI language assistance / voice only after deterministic workflows are dependable.
