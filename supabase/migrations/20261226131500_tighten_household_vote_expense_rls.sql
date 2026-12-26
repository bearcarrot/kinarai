-- Tighten household-scoped updates for votes and expenses.
-- These policies protect against changing a row into another household's scope.

drop policy if exists decision_votes_update_self on public.decision_votes;
create policy decision_votes_update_self on public.decision_votes
for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.decision_rooms r
    join public.household_members hm on hm.household_id = r.household_id
    where r.id = decision_votes.room_id
      and hm.user_id = (select auth.uid())
      and r.status = 'open'
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.decision_rooms r
    join public.household_members hm on hm.household_id = r.household_id
    where r.id = decision_votes.room_id
      and hm.user_id = (select auth.uid())
      and r.status = 'open'
  )
  and exists (
    select 1
    from public.decision_room_options o
    where o.room_id = decision_votes.room_id
      and o.food_id = decision_votes.food_id
  )
);

drop policy if exists expenses_insert_member on public.food_expenses;
create policy expenses_insert_member on public.food_expenses
for insert to authenticated
with check (
  recorded_by = (select auth.uid())
  and exists (
    select 1 from public.household_members hm
    where hm.household_id = food_expenses.household_id
      and hm.user_id = (select auth.uid())
  )
  and (
    budget_id is null
    or exists (
      select 1 from public.household_budgets b
      where b.id = food_expenses.budget_id
        and b.household_id = food_expenses.household_id
    )
  )
);

drop policy if exists expenses_update_self on public.food_expenses;
create policy expenses_update_self on public.food_expenses
for update to authenticated
using (
  recorded_by = (select auth.uid())
  and exists (
    select 1 from public.household_members hm
    where hm.household_id = food_expenses.household_id
      and hm.user_id = (select auth.uid())
  )
)
with check (
  recorded_by = (select auth.uid())
  and exists (
    select 1 from public.household_members hm
    where hm.household_id = food_expenses.household_id
      and hm.user_id = (select auth.uid())
  )
  and (
    budget_id is null
    or exists (
      select 1 from public.household_budgets b
      where b.id = food_expenses.budget_id
        and b.household_id = food_expenses.household_id
    )
  )
);
