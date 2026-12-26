-- Secure single-use household invitations without an exposed SECURITY DEFINER RPC.
-- Privileged work is confined to trigger functions in the non-exposed private schema.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.household_invite_claims (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  claimed_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index household_members_user_id_unique on public.household_members(user_id);

create index household_invites_household_active_idx
  on public.household_invites(household_id, expires_at)
  where used_at is null;

alter table public.household_invites enable row level security;
alter table public.household_invite_claims enable row level security;

revoke all on table public.household_invites from anon, authenticated;
revoke all on table public.household_invite_claims from anon, authenticated;
grant insert on table public.household_invites to authenticated;
grant insert on table public.household_invite_claims to authenticated;

create policy household_invites_insert_owner
on public.household_invites
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.household_members hm
    where hm.household_id = household_invites.household_id
      and hm.user_id = (select auth.uid())
      and hm.role = 'owner'
  )
);

create policy household_invite_claims_insert_self
on public.household_invite_claims
for insert to authenticated
with check (
  claimed_by = (select auth.uid())
  and token_hash ~ '^[a-f0-9]{64}$'
);

create or replace function private.guard_household_member_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_count integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.household_id::text, 0)
  );

  select count(*) into v_member_count
  from public.household_members
  where household_id = new.household_id;

  if v_member_count >= 2 then
    raise exception 'household_full' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger household_members_guard_before_insert
before insert on public.household_members
for each row execute function private.guard_household_member_insert();

create or replace function private.guard_household_invite_create()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_count integer;
begin
  if auth.uid() is null or new.created_by is distinct from auth.uid() then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.household_id::text, 0)
  );

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = new.household_id
      and hm.user_id = auth.uid()
      and hm.role = 'owner'
  ) then
    raise exception 'household_owner_required' using errcode = '42501';
  end if;

  select count(*) into v_member_count
  from public.household_members
  where household_id = new.household_id;

  if v_member_count >= 2 then
    raise exception 'household_full' using errcode = '23514';
  end if;

  if new.expires_at <= pg_catalog.now()
     or new.expires_at > pg_catalog.now() + interval '24 hours' then
    raise exception 'invalid_invite_expiry' using errcode = '22023';
  end if;

  return new;
end;
$$;

create or replace function private.consume_household_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_invite public.household_invites%rowtype;
  v_member_count integer;
begin
  if v_user_id is null or new.claimed_by is distinct from v_user_id then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  select * into v_invite
  from public.household_invites
  where token_hash = new.token_hash
  for update;

  if not found or v_invite.used_at is not null or v_invite.expires_at <= pg_catalog.now() then
    raise exception 'invite_invalid_or_expired' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_invite.household_id::text, 0)
  );

  if exists (
    select 1 from public.household_members
    where household_id = v_invite.household_id and user_id = v_user_id
  ) then
    raise exception 'already_member' using errcode = '23505';
  end if;

  if exists (
    select 1 from public.household_members
    where user_id = v_user_id
  ) then
    raise exception 'already_in_household' using errcode = '23505';
  end if;

  select count(*) into v_member_count
  from public.household_members
  where household_id = v_invite.household_id;

  if v_member_count >= 2 then
    raise exception 'household_full' using errcode = '23514';
  end if;

  insert into public.household_members (household_id, user_id, role)
  values (v_invite.household_id, v_user_id, 'member');

  update public.household_invites
  set used_at = pg_catalog.now()
  where id = v_invite.id and used_at is null;

  if not found then
    raise exception 'invite_invalid_or_expired' using errcode = '22023';
  end if;

  return new;
end;
$$;

revoke all on function private.guard_household_member_insert() from public, anon, authenticated;
revoke all on function private.guard_household_invite_create() from public, anon, authenticated;
revoke all on function private.consume_household_invite() from public, anon, authenticated;

create trigger household_invites_guard_before_insert
before insert on public.household_invites
for each row execute function private.guard_household_invite_create();

create trigger household_invite_claims_consume_after_insert
after insert on public.household_invite_claims
for each row execute function private.consume_household_invite();
