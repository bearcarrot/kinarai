-- Fail closed for safety-critical food recommendations.
-- A food is eligible only after both its identity/source and its full ingredient/allergen
-- composition have been reviewed. Existing/sample foods remain ineligible by default.
alter table public.foods
  add column if not exists ingredients_verified boolean not null default false,
  add column if not exists ingredients_verified_at timestamptz;

alter table public.foods
  drop constraint if exists foods_ingredients_verification_check;
alter table public.foods
  add constraint foods_ingredients_verification_check
  check (
    not ingredients_verified
    or (
      data_status = 'verified'
      and source_url is not null
      and verified_at is not null
      and ingredients_verified_at is not null
    )
  );

create index if not exists foods_safe_recommendation_idx
  on public.foods(is_active, data_status, ingredients_verified)
  where is_active and data_status = 'verified' and ingredients_verified = true;
