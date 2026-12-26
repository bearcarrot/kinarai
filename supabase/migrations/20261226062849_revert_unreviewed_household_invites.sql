drop function if exists public.create_household_invite(uuid);
drop function if exists public.redeem_household_invite(text);
drop table if exists public.household_invites cascade;
