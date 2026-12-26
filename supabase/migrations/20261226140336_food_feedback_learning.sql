-- Persist lightweight preference signals without turning a temporary skip into a permanent dislike.
create table public.food_feedback_events (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  user_id uuid not null,
  food_id uuid not null references public.foods(id) on delete cascade,
  event_type text not null check (event_type in ('liked','skipped','rerolled','confirmed','cooked','ordered','not_now')),
  context text not null default 'smart_random' check (context in ('smart_random','decision_room','meal_plan')),
  created_at timestamptz not null default now(),
  foreign key (household_id, user_id)
    references public.household_members(household_id, user_id) on delete cascade
);

create index food_feedback_household_created_idx
  on public.food_feedback_events(household_id, created_at desc);
create index food_feedback_household_food_created_idx
  on public.food_feedback_events(household_id, food_id, created_at desc);

alter table public.food_feedback_events enable row level security;
grant select, insert on public.food_feedback_events to authenticated;

create policy food_feedback_select_member
  on public.food_feedback_events for select to authenticated
  using (
    exists (
      select 1 from public.household_members hm
      where hm.household_id = food_feedback_events.household_id
        and hm.user_id = (select auth.uid())
    )
  );

create policy food_feedback_insert_self
  on public.food_feedback_events for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.household_members hm
      where hm.household_id = food_feedback_events.household_id
        and hm.user_id = (select auth.uid())
    )
  );
