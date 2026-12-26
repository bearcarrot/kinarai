-- Create a profile for each new auth user and index foreign-key lookup columns.
create or replace function private.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user_profile() from public, anon, authenticated;

create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function private.handle_new_user_profile();

create index households_created_by_idx on public.households(created_by);
create index household_members_user_id_idx on public.household_members(user_id);
create index food_preferences_food_id_idx on public.food_preferences(food_id);
