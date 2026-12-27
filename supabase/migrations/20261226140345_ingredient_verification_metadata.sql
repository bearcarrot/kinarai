alter table public.ingredients
  add column if not exists allergen_verified boolean not null default false,
  add column if not exists allergen_verified_at timestamptz,
  add column if not exists allergen_source_url text,
  add column if not exists dietary_verified boolean not null default false,
  add column if not exists dietary_verified_at timestamptz,
  add column if not exists dietary_source_url text;

alter table public.ingredients
  add constraint ingredients_allergen_verification_check
    check (not allergen_verified or (allergen_verified_at is not null and allergen_source_url ~ '^https://')),
  add constraint ingredients_dietary_verification_check
    check (not dietary_verified or (dietary_verified_at is not null and dietary_source_url ~ '^https://'));
