-- Add structured recipe quantities and ingredient-level provenance.
-- Existing ingredient rows intentionally remain quantity/unit NULL until exact
-- amounts can be transcribed from their cited recipe variant.

alter table public.food_ingredients
  add column if not exists quantity numeric(10,3),
  add column if not exists unit text,
  add column if not exists source_url text;

alter table public.food_ingredients
  add constraint food_ingredients_quantity_positive
    check (quantity is null or quantity > 0),
  add constraint food_ingredients_quantity_unit_pair
    check (
      (quantity is null and unit is null)
      or (quantity is not null and unit is not null and length(btrim(unit)) > 0)
    ),
  add constraint food_ingredients_source_https
    check (source_url is null or source_url ~ '^https://');

comment on column public.food_ingredients.quantity is
  'Exact quantity transcribed from the cited recipe variant; NULL means not yet sourced.';
comment on column public.food_ingredients.unit is
  'Original recipe unit (for example g, ml, tbsp, tsp, or item); NULL until quantity is sourced.';
comment on column public.food_ingredients.source_url is
  'Ingredient-specific source URL when it differs from foods.source_url.';
