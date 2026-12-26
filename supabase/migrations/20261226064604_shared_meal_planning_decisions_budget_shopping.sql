-- Core shared workflows: meal planning, decision rooms, household budgets and shopping lists.
-- RLS is enabled on every new public table. Access is scoped to the caller's household membership.
create table public.meal_plans (
 id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
 created_by uuid not null references auth.users(id), title text not null default 'Meal plan',
 start_date date not null, end_date date not null, status text not null default 'draft'
 check(status in ('draft','active','completed','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(end_date>=start_date), unique(id,household_id)
);
create table public.planned_meals (
 id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
 plan_id uuid not null, food_id uuid references public.foods(id) on delete set null,
 meal_date date not null, meal_type text not null check(meal_type in ('breakfast','lunch','dinner','snack')),
 status text not null default 'proposed' check(status in ('proposed','locked','cooked','skipped')),
 estimated_cost numeric(10,2) check(estimated_cost is null or estimated_cost>=0),
 currency text not null default 'THB' check(currency='THB'),
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 unique(plan_id,meal_date,meal_type),
 foreign key(plan_id,household_id) references public.meal_plans(id,household_id) on delete cascade
);
create table public.decision_rooms (
 id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
 created_by uuid not null references auth.users(id), title text not null default 'What shall we eat?',
 mode text not null default 'both_must_like' check(mode in ('both_must_like','flexible','weighted_score')),
 status text not null default 'open' check(status in ('open','decided','cancelled','expired')),
 closes_at timestamptz, decided_food_id uuid references public.foods(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.decision_room_options (
 room_id uuid not null references public.decision_rooms(id) on delete cascade,
 food_id uuid not null references public.foods(id) on delete cascade,
 proposed_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 primary key(room_id,food_id)
);
create table public.decision_votes (
 room_id uuid not null, food_id uuid not null, user_id uuid not null references auth.users(id) on delete cascade,
 vote text not null check(vote in ('yes','no','maybe')), updated_at timestamptz not null default now(),
 primary key(room_id,food_id,user_id),
 foreign key(room_id,food_id) references public.decision_room_options(room_id,food_id) on delete cascade
);
create table public.household_budgets (
 id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
 created_by uuid not null references auth.users(id), period_type text not null check(period_type in ('meal','day','week','month')),
 amount numeric(10,2) not null check(amount>0), currency text not null default 'THB' check(currency='THB'),
 starts_on date not null, ends_on date not null, created_at timestamptz not null default now(), check(ends_on>=starts_on)
);
create table public.food_expenses (
 id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
 budget_id uuid references public.household_budgets(id) on delete set null,
 food_id uuid references public.foods(id) on delete set null, amount numeric(10,2) not null check(amount>=0),
 currency text not null default 'THB' check(currency='THB'), description text,
 spent_at timestamptz not null default now(), recorded_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table public.shopping_lists (
 id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
 created_by uuid not null references auth.users(id), title text not null default 'Shopping list',
 status text not null default 'active' check(status in ('active','completed','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.shopping_items (
 id uuid primary key default gen_random_uuid(), list_id uuid not null references public.shopping_lists(id) on delete cascade,
 ingredient_id uuid references public.ingredients(id) on delete set null, label text not null,
 quantity numeric(10,2) check(quantity is null or quantity>0), unit text,
 is_checked boolean not null default false, added_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);

create index meal_plans_household_dates_idx on public.meal_plans(household_id,start_date,end_date);
create index planned_meals_household_date_idx on public.planned_meals(household_id,meal_date);
create index decision_rooms_household_status_idx on public.decision_rooms(household_id,status,created_at desc);
create index decision_votes_user_idx on public.decision_votes(user_id,updated_at desc);
create index budgets_household_period_idx on public.household_budgets(household_id,starts_on,ends_on);
create index expenses_household_spent_idx on public.food_expenses(household_id,spent_at desc);
create index shopping_lists_household_status_idx on public.shopping_lists(household_id,status);
create index shopping_items_list_checked_idx on public.shopping_items(list_id,is_checked);

alter table public.meal_plans enable row level security;
create policy meal_plans_select_member on public.meal_plans for select to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=meal_plans.household_id and hm.user_id=(select auth.uid())));
create policy meal_plans_insert_member on public.meal_plans for insert to authenticated
 with check(created_by=(select auth.uid()) and exists(select 1 from public.household_members hm where hm.household_id=meal_plans.household_id and hm.user_id=(select auth.uid())));
create policy meal_plans_update_member on public.meal_plans for update to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=meal_plans.household_id and hm.user_id=(select auth.uid())))
 with check(exists(select 1 from public.household_members hm where hm.household_id=meal_plans.household_id and hm.user_id=(select auth.uid())));

alter table public.planned_meals enable row level security;
create policy planned_meals_select_member on public.planned_meals for select to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=planned_meals.household_id and hm.user_id=(select auth.uid())));
create policy planned_meals_insert_member on public.planned_meals for insert to authenticated
 with check(created_by=(select auth.uid()) and exists(select 1 from public.household_members hm where hm.household_id=planned_meals.household_id and hm.user_id=(select auth.uid()))
 and exists(select 1 from public.meal_plans p where p.id=plan_id and p.household_id=planned_meals.household_id));
create policy planned_meals_update_member on public.planned_meals for update to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=planned_meals.household_id and hm.user_id=(select auth.uid())))
 with check(exists(select 1 from public.household_members hm where hm.household_id=planned_meals.household_id and hm.user_id=(select auth.uid())));

alter table public.decision_rooms enable row level security;
create policy decision_rooms_select_member on public.decision_rooms for select to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=decision_rooms.household_id and hm.user_id=(select auth.uid())));
create policy decision_rooms_insert_member on public.decision_rooms for insert to authenticated
 with check(created_by=(select auth.uid()) and exists(select 1 from public.household_members hm where hm.household_id=decision_rooms.household_id and hm.user_id=(select auth.uid())));
create policy decision_rooms_update_member on public.decision_rooms for update to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=decision_rooms.household_id and hm.user_id=(select auth.uid())))
 with check(exists(select 1 from public.household_members hm where hm.household_id=decision_rooms.household_id and hm.user_id=(select auth.uid())));

alter table public.decision_room_options enable row level security;
create policy decision_options_select_member on public.decision_room_options for select to authenticated
 using(exists(select 1 from public.decision_rooms r join public.household_members hm on hm.household_id=r.household_id where r.id=decision_room_options.room_id and hm.user_id=(select auth.uid())));
create policy decision_options_insert_member on public.decision_room_options for insert to authenticated
 with check(proposed_by=(select auth.uid()) and exists(select 1 from public.decision_rooms r join public.household_members hm on hm.household_id=r.household_id where r.id=decision_room_options.room_id and hm.user_id=(select auth.uid()) and r.status='open'));

alter table public.decision_votes enable row level security;
create policy decision_votes_select_member on public.decision_votes for select to authenticated
 using(exists(select 1 from public.decision_rooms r join public.household_members hm on hm.household_id=r.household_id where r.id=decision_votes.room_id and hm.user_id=(select auth.uid())));
create policy decision_votes_insert_self on public.decision_votes for insert to authenticated
 with check(user_id=(select auth.uid()) and exists(select 1 from public.decision_rooms r join public.household_members hm on hm.household_id=r.household_id where r.id=decision_votes.room_id and hm.user_id=(select auth.uid()) and r.status='open')
 and exists(select 1 from public.decision_room_options o where o.room_id=decision_votes.room_id and o.food_id=decision_votes.food_id));
create policy decision_votes_update_self on public.decision_votes for update to authenticated
 using(user_id=(select auth.uid()) and exists(
   select 1 from public.decision_rooms r
   join public.household_members hm on hm.household_id=r.household_id
   where r.id=decision_votes.room_id and hm.user_id=(select auth.uid()) and r.status='open'
 ))
 with check(user_id=(select auth.uid()) and exists(
   select 1 from public.decision_rooms r
   join public.household_members hm on hm.household_id=r.household_id
   where r.id=decision_votes.room_id and hm.user_id=(select auth.uid()) and r.status='open'
 ) and exists(
   select 1 from public.decision_room_options o
   where o.room_id=decision_votes.room_id and o.food_id=decision_votes.food_id
 ));

alter table public.household_budgets enable row level security;
create policy budgets_select_member on public.household_budgets for select to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=household_budgets.household_id and hm.user_id=(select auth.uid())));
create policy budgets_insert_member on public.household_budgets for insert to authenticated
 with check(created_by=(select auth.uid()) and exists(select 1 from public.household_members hm where hm.household_id=household_budgets.household_id and hm.user_id=(select auth.uid())));
create policy budgets_update_member on public.household_budgets for update to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=household_budgets.household_id and hm.user_id=(select auth.uid())))
 with check(exists(select 1 from public.household_members hm where hm.household_id=household_budgets.household_id and hm.user_id=(select auth.uid())));

alter table public.food_expenses enable row level security;
create policy expenses_select_member on public.food_expenses for select to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=food_expenses.household_id and hm.user_id=(select auth.uid())));
create policy expenses_insert_member on public.food_expenses for insert to authenticated
 with check(recorded_by=(select auth.uid())
   and exists(select 1 from public.household_members hm where hm.household_id=food_expenses.household_id and hm.user_id=(select auth.uid()))
   and (budget_id is null or exists(select 1 from public.household_budgets b where b.id=food_expenses.budget_id and b.household_id=food_expenses.household_id)));
create policy expenses_update_self on public.food_expenses for update to authenticated
 using(recorded_by=(select auth.uid())
   and exists(select 1 from public.household_members hm where hm.household_id=food_expenses.household_id and hm.user_id=(select auth.uid())))
 with check(recorded_by=(select auth.uid())
   and exists(select 1 from public.household_members hm where hm.household_id=food_expenses.household_id and hm.user_id=(select auth.uid()))
   and (budget_id is null or exists(select 1 from public.household_budgets b where b.id=food_expenses.budget_id and b.household_id=food_expenses.household_id)));

alter table public.shopping_lists enable row level security;
create policy shopping_lists_select_member on public.shopping_lists for select to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=shopping_lists.household_id and hm.user_id=(select auth.uid())));
create policy shopping_lists_insert_member on public.shopping_lists for insert to authenticated
 with check(created_by=(select auth.uid()) and exists(select 1 from public.household_members hm where hm.household_id=shopping_lists.household_id and hm.user_id=(select auth.uid())));
create policy shopping_lists_update_member on public.shopping_lists for update to authenticated
 using(exists(select 1 from public.household_members hm where hm.household_id=shopping_lists.household_id and hm.user_id=(select auth.uid())))
 with check(exists(select 1 from public.household_members hm where hm.household_id=shopping_lists.household_id and hm.user_id=(select auth.uid())));

alter table public.shopping_items enable row level security;
create policy shopping_items_select_member on public.shopping_items for select to authenticated
 using(exists(select 1 from public.shopping_lists l join public.household_members hm on hm.household_id=l.household_id where l.id=shopping_items.list_id and hm.user_id=(select auth.uid())));
create policy shopping_items_insert_member on public.shopping_items for insert to authenticated
 with check(added_by=(select auth.uid()) and exists(select 1 from public.shopping_lists l join public.household_members hm on hm.household_id=l.household_id where l.id=shopping_items.list_id and hm.user_id=(select auth.uid())));
create policy shopping_items_update_member on public.shopping_items for update to authenticated
 using(exists(select 1 from public.shopping_lists l join public.household_members hm on hm.household_id=l.household_id where l.id=shopping_items.list_id and hm.user_id=(select auth.uid())))
 with check(exists(select 1 from public.shopping_lists l join public.household_members hm on hm.household_id=l.household_id where l.id=shopping_items.list_id and hm.user_id=(select auth.uid())));
