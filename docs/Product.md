# Kinaraid — Product Definition

## Vision
Make everyday food decisions easier for people who share a household. Kinaraid remembers what each member enjoys, finds meals both can accept, and turns a vague “what should we eat?” into a clear decision.

## Product pillars
1. **Understand** — individual and shared preferences, allergies, dietary restrictions, dislikes, and temporary cravings.
2. **Recommend** — deterministic filters and explainable ranking before AI-generated assistance.
3. **Decide together** — a shared Decision Room with suggest, accept, pass, alternative, and mutual confirmation.
4. **Plan** — meal plans for configurable horizons, rotation, budget estimates, actual spending, and shopping lists.
5. **Discover** — map and restaurant search through verified providers; never invent opening hours, prices, or menus.

## Preference model
Use LOVE, LIKE, NEUTRAL, DISLIKE, and NEVER. Store allergies and dietary restrictions separately from taste. NEVER, allergy, and dietary exclusions are hard constraints and cannot be overridden by AI or a flexible matching mode.

## Matching modes
- **Both must like:** recommend only items each member has marked LOVE or LIKE.
- **Flexible:** allow neutral items, but never hard exclusions.
- **Weighted:** rank by household preference score while preserving hard exclusions.

## Context
Support cook at home vs eating out, meal type, time available, budget, mood, cuisine, spice level, and optional location/weather context.

## Learning
Learn from saved, skipped, re-rolled, and confirmed meals. Distinguish “not now” from “I never eat this”; never convert a temporary skip into a permanent dislike automatically.

## MVP acceptance
- Two separate accounts can join one household.
- Each member can edit private taste preferences; shared household settings are visible to both.
- Recommendations obey all hard exclusions.
- Both members can confirm a meal in the Decision Room.
- Meal plans preserve locked meals when regenerated.
- Budget estimates and actual spending are separate.
- Restaurant data is attributed to a provider and its freshness is visible.
