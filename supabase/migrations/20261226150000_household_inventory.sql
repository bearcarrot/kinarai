create table public.household_inventory (
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references public.households(id) on delete cascade,
 ingredient_id uuid references public.ingredients(id) on delete set null,
 label text not null check(length(trim(label)) between 1 and 120),
 quantity numeric(12,3) not null default 0 check(quantity>=0),
 unit text check(unit is null or length(unit)<=24),
 best_before date,
 notes text check(notes is null or length(notes)<=300),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index household_inventory_household_idx on public.household_inventory(household_id,label);
create index household_inventory_ingredient_idx on public.household_inventory(household_id,ingredient_id,unit);
alter table public.household_inventory enable row level security;
grant select,insert,update,delete on public.household_inventory to authenticated;
create policy household_inventory_select_member on public.household_inventory for select to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=household_inventory.household_id and hm.user_id=(select auth.uid())));
create policy household_inventory_insert_member on public.household_inventory for insert to authenticated
 with check(created_by=(select auth.uid()) and exists(select 1 from public.household_members hm where hm.household_id=household_inventory.household_id and hm.user_id=(select auth.uid())));
create policy household_inventory_update_member on public.household_inventory for update to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=household_inventory.household_id and hm.user_id=(select auth.uid())))
 with check(exists(select 1 from public.household_members hm where hm.household_id=household_inventory.household_id and hm.user_id=(select auth.uid())));
create policy household_inventory_delete_member on public.household_inventory for delete to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=household_inventory.household_id and hm.user_id=(select auth.uid())));
