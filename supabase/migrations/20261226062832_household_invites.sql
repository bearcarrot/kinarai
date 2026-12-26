-- Household invitation experiment. Reverted immediately after the Security Advisor
-- identified exposed SECURITY DEFINER RPCs; see the following rollback migration.
create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  token_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index household_invites_household_idx on public.household_invites(household_id);
alter table public.household_invites enable row level security;
revoke all on public.household_invites from anon, authenticated;

create or replace function public.create_household_invite(p_household_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_code text;
  v_member_count integer;
begin
  if v_user_id is null then raise exception 'authentication_required' using errcode = '28000'; end if;
  if not exists (select 1 from public.household_members where household_id = p_household_id and user_id = v_user_id and role = 'owner') then
    raise exception 'household_owner_required' using errcode = '42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_household_id::text, 0));
  select count(*) into v_member_count from public.household_members where household_id = p_household_id;
  if v_member_count >= 2 then raise exception 'household_full' using errcode = '23514'; end if;
  v_code := pg_catalog.encode(extensions.gen_random_bytes(16), 'hex');
  insert into public.household_invites (household_id, token_hash, created_by)
  values (p_household_id, pg_catalog.encode(extensions.digest(v_code, 'sha256'), 'hex'), v_user_id);
  return v_code;
end;
$$;

create or replace function public.redeem_household_invite(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_invite public.household_invites%rowtype;
  v_member_count integer;
begin
  if v_user_id is null then raise exception 'authentication_required' using errcode = '28000'; end if;
  if p_code is null or length(p_code) <> 32 or p_code !~ '^[a-f0-9]{32}$' then
    raise exception 'invalid_invite_code' using errcode = '22023';
  end if;
  select * into v_invite from public.household_invites
  where token_hash = pg_catalog.encode(extensions.digest(p_code, 'sha256'), 'hex') for update;
  if not found or v_invite.used_at is not null or v_invite.expires_at <= now() then
    raise exception 'invite_invalid_or_expired' using errcode = '22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_invite.household_id::text, 0));
  if exists (select 1 from public.household_members where household_id = v_invite.household_id and user_id = v_user_id) then
    return v_invite.household_id;
  end if;
  select count(*) into v_member_count from public.household_members where household_id = v_invite.household_id;
  if v_member_count >= 2 then raise exception 'household_full' using errcode = '23514'; end if;
  insert into public.household_members (household_id, user_id, role) values (v_invite.household_id, v_user_id, 'member');
  update public.household_invites set used_at = now() where id = v_invite.id;
  return v_invite.household_id;
end;
$$;
revoke all on function public.create_household_invite(uuid) from public, anon;
revoke all on function public.redeem_household_invite(text) from public, anon;
grant execute on function public.create_household_invite(uuid) to authenticated;
grant execute on function public.redeem_household_invite(text) to authenticated;
