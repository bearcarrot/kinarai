-- Kinrai initial schema — apply only after the intended Supabase project is confirmed.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our table',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text,
  category text not null,
  cuisine text not null default 'thai',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.food_preferences (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  user_id uuid not null,
  food_id uuid not null references public.foods(id) on delete cascade,
  preference text not null check (preference in ('love', 'like', 'neutral', 'dislike', 'never')),
  updated_at timestamptz not null default now(),
  unique (user_id, food_id),
  foreign key (household_id, user_id) references public.household_members(household_id, user_id) on delete cascade
);

create table if not exists public.food_restrictions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  user_id uuid not null,
  restriction_type text not null check (restriction_type in ('allergy', 'dietary')),
  value text not null,
  severity text,
  created_at timestamptz not null default now(),
  foreign key (household_id, user_id) references public.household_members(household_id, user_id) on delete cascade
);

create index if not exists food_preferences_household_idx on public.food_preferences(household_id, user_id);
create index if not exists food_restrictions_household_idx on public.food_restrictions(household_id, user_id);

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.foods enable row level security;
alter table public.food_preferences enable row level security;
alter table public.food_restrictions enable row level security;

create policy "profiles_select_self" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_self" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_self" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "households_select_member" on public.households for select to authenticated using (
  exists (select 1 from public.household_members hm where hm.household_id = id and hm.user_id = (select auth.uid()))
);
create policy "households_insert_creator" on public.households for insert to authenticated with check (created_by = (select auth.uid()));
create policy "households_update_owner" on public.households for update to authenticated using (
  exists (select 1 from public.household_members hm where hm.household_id = id and hm.user_id = (select auth.uid()) and hm.role = 'owner')
) with check (
  exists (select 1 from public.household_members hm where hm.household_id = id and hm.user_id = (select auth.uid()) and hm.role = 'owner')
);

create policy "members_select_household" on public.household_members for select to authenticated using (
  exists (select 1 from public.household_members mine where mine.household_id = household_id and mine.user_id = (select auth.uid()))
);
create policy "members_insert_self" on public.household_members for insert to authenticated with check (user_id = (select auth.uid()));
create policy "members_delete_self_or_owner" on public.household_members for delete to authenticated using (
  user_id = (select auth.uid()) or exists (select 1 from public.household_members mine where mine.household_id = household_id and mine.user_id = (select auth.uid()) and mine.role = 'owner')
);

create policy "foods_read_active" on public.foods for select to authenticated using (is_active);

create policy "preferences_select_member" on public.food_preferences for select to authenticated using (
  exists (select 1 from public.household_members mine where mine.household_id = food_preferences.household_id and mine.user_id = (select auth.uid()))
);
create policy "preferences_insert_member" on public.food_preferences for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.household_members mine where mine.household_id = food_preferences.household_id and mine.user_id = (select auth.uid()))
);
create policy "preferences_update_member" on public.food_preferences for update to authenticated using (
  user_id = (select auth.uid()) and exists (select 1 from public.household_members mine where mine.household_id = food_preferences.household_id and mine.user_id = (select auth.uid()))
) with check (
  user_id = (select auth.uid()) and exists (select 1 from public.household_members mine where mine.household_id = food_preferences.household_id and mine.user_id = (select auth.uid()))
);
create policy "preferences_delete_member" on public.food_preferences for delete to authenticated using (user_id = (select auth.uid()));

create policy "restrictions_select_member" on public.food_restrictions for select to authenticated using (
  exists (select 1 from public.household_members mine where mine.household_id = food_restrictions.household_id and mine.user_id = (select auth.uid()))
);
create policy "restrictions_insert_member" on public.food_restrictions for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.household_members mine where mine.household_id = food_restrictions.household_id and mine.user_id = (select auth.uid()))
);
create policy "restrictions_update_member" on public.food_restrictions for update to authenticated using (
  user_id = (select auth.uid()) and exists (select 1 from public.household_members mine where mine.household_id = food_restrictions.household_id and mine.user_id = (select auth.uid()))
) with check (
  user_id = (select auth.uid()) and exists (select 1 from public.household_members mine where mine.household_id = household_id and mine.user_id = (select auth.uid()))
);
create policy "restrictions_delete_member" on public.food_restrictions for delete to authenticated using (user_id = (select auth.uid()));
