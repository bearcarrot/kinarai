-- Enforce verified ingredients and household allergy exclusions at the database boundary.
-- This complements server-side checks so direct Data API writes cannot bypass them.

create or replace function public.canonical_allergen_code(p_value text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case normalized.value
    when 'peanut' then 'peanut'
    when 'peanuts' then 'peanut'
    when 'ถั่วลิสง' then 'peanut'
    when 'shellfish' then 'shellfish'
    when 'crustacean' then 'shellfish'
    when 'shrimp' then 'shellfish'
    when 'prawn' then 'shellfish'
    when 'crab' then 'shellfish'
    when 'lobster' then 'shellfish'
    when 'กุ้ง' then 'shellfish'
    when 'ปู' then 'shellfish'
    when 'หอย' then 'shellfish'
    when 'milk' then 'milk'
    when 'dairy' then 'milk'
    when 'นม' then 'milk'
    when 'egg' then 'egg'
    when 'eggs' then 'egg'
    when 'ไข่' then 'egg'
    when 'fish' then 'fish'
    when 'ปลา' then 'fish'
    when 'soy' then 'soy'
    when 'soya' then 'soy'
    when 'ถั่วเหลือง' then 'soy'
    when 'wheat' then 'wheat'
    when 'gluten' then 'wheat'
    when 'แป้งสาลี' then 'wheat'
    when 'กลูเตน' then 'wheat'
    when 'sesame' then 'sesame'
    when 'งา' then 'sesame'
    when 'tree_nut' then 'tree_nut'
    when 'tree nut' then 'tree_nut'
    when 'almond' then 'tree_nut'
    when 'cashew' then 'tree_nut'
    when 'walnut' then 'tree_nut'
    when 'อัลมอนด์' then 'tree_nut'
    when 'เม็ดมะม่วงหิมพานต์' then 'tree_nut'
    else null
  end
  from (
    select regexp_replace(
      lower(btrim(p_value)),
      '^(แพ้|allergy to|allergic to)[[:space:]]*',
      ''
    ) as value
  ) as normalized;
$$;

revoke all on function public.canonical_allergen_code(text) from public, anon;
grant execute on function public.canonical_allergen_code(text) to authenticated;

drop policy if exists decision_options_insert_member on public.decision_room_options;

create policy decision_options_insert_verified_member
on public.decision_room_options
for insert
to authenticated
with check (
  proposed_by = (select auth.uid())
  and exists (
    select 1
    from public.decision_rooms r
    join public.household_members hm on hm.household_id = r.household_id
    where r.id = decision_room_options.room_id
      and hm.user_id = (select auth.uid())
      and r.status = 'open'
  )
  and exists (
    select 1
    from public.foods f
    where f.id = decision_room_options.food_id
      and f.is_active
      and f.data_status = 'verified'
      and f.ingredients_verified
      and f.source_url ~* '^https?://'
      and f.verified_at is not null
      and f.ingredients_verified_at is not null
  )
  and exists (
    select 1
    from public.food_ingredients fi
    join public.ingredients i on i.id = fi.ingredient_id and i.is_active
    where fi.food_id = decision_room_options.food_id
  )
  and not exists (
    select 1
    from public.food_ingredients fi
    left join public.ingredients i on i.id = fi.ingredient_id and i.is_active
    where fi.food_id = decision_room_options.food_id
      and i.id is null
  )
  and not exists (
    select 1
    from public.decision_rooms r
    join public.food_restrictions fr on fr.household_id = r.household_id
    where r.id = decision_room_options.room_id
      and (
        fr.restriction_type <> 'allergy'
        or public.canonical_allergen_code(fr.value) is null
        or exists (
          select 1
          from public.food_ingredients fi
          join public.ingredients i on i.id = fi.ingredient_id and i.is_active
          cross join lateral unnest(i.allergen_codes) as allergen_codes(code)
          where fi.food_id = decision_room_options.food_id
            and public.canonical_allergen_code(allergen_codes.code) is null
        )
        or exists (
          select 1
          from public.food_ingredients fi
          join public.ingredients i on i.id = fi.ingredient_id and i.is_active
          cross join lateral unnest(i.allergen_codes) as allergen_codes(code)
          where fi.food_id = decision_room_options.food_id
            and public.canonical_allergen_code(allergen_codes.code)
              = public.canonical_allergen_code(fr.value)
        )
      )
  )
);
