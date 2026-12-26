-- Normalized food composition and provenance.
-- No ingredient catalog is seeded until each record has a reviewed source.
alter table public.foods
  add column if not exists data_status text not null default 'unverified'
    check (data_status in ('unverified','sample','verified')),
  add column if not exists source_name text,
  add column if not exists source_url text,
  add column if not exists verified_at timestamptz,
  add column if not exists estimated_price numeric(10,2),
  add column if not exists price_currency text not null default 'THB'
    check (price_currency = 'THB');

create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  name_en text,
  allergen_codes text[] not null default '{}',
  dietary_tags text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.food_ingredients (
  food_id uuid not null references public.foods(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id) on delete restrict,
  is_optional boolean not null default false,
  notes text,
  primary key (food_id, ingredient_id)
);

create index ingredients_active_idx on public.ingredients(is_active) where is_active;
create index food_ingredients_ingredient_idx on public.food_ingredients(ingredient_id);
create index foods_data_status_idx on public.foods(data_status, is_active);

alter table public.ingredients enable row level security;
alter table public.food_ingredients enable row level security;

create policy ingredients_read_active on public.ingredients
  for select to authenticated using (is_active);

create policy food_ingredients_read_active on public.food_ingredients
  for select to authenticated using (
    exists (
      select 1 from public.foods f
      where f.id = food_ingredients.food_id and f.is_active
    )
  );

revoke insert, update, delete on public.ingredients from anon, authenticated;
revoke insert, update, delete on public.food_ingredients from anon, authenticated;
