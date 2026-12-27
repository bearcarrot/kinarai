# Kinaraid — Database Plan

The first migration is intentionally additive and tenant-aware. Every household-owned row is scoped through `household_id`; membership policies must verify the authenticated user is an active member of that household.

## Core tables (planned)
- `profiles`: user display name and onboarding state.
- `households`: shared space and settings.
- `household_members`: user-to-household membership and role.
- `foods`: normalized dishes and food metadata.
- `food_preferences`: member-specific taste signals.
- `food_restrictions`: allergies and dietary hard exclusions.
- `ingredients`: separate source-backed allergen and dietary verification flags; empty metadata is never treated as proof of absence.
- `decision_sessions`, `decision_options`, `decision_votes`: shared Decision Room.
- `meal_plans`, `meal_plan_items`: schedule and locked meals.
- `food_feedback_events`: member-level saved, skipped, re-rolled, confirmed, cooked, ordered, and not-now signals.
- `household_inventory`: shared stock, quantity, unit, and best-before tracking.
- `meal_events`: skipped, re-rolled, cooked, ordered, and eaten feedback.
- `budgets`, `expenses`: estimates and actual spending.

## Security rules
RLS must be enabled on all public tables. Household access must use membership checks, not a client-supplied household ID alone. Never trust user-editable JWT metadata for authorization. Use `TO authenticated` plus explicit ownership or membership predicates. UPDATE policies require both `USING` and `WITH CHECK`.

## Migration policy
Do not apply a migration to the connected project until the project ID and target environment have been verified. Review SQL, run advisors, and test with two distinct household users before production use.
