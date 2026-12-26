-- Verify the DLTV clear egg soup recipe, including ingredients mentioned in the preparation steps.
insert into public.food_ingredients (food_id, ingredient_id, source_url, is_optional)
select f.id, i.id, 'https://dltv.ac.th/utils/files/download/220100#page=50', case when i.name in ('น้ำปลา','น้ำตาลทราย') then true else false end
from public.foods f
cross join public.ingredients i
where f.name = 'ต้มไข่น้ำ'
  and f.source_url = 'https://dltv.ac.th/utils/files/download/220100'
  and i.name in ('ผักชี','น้ำปลา','น้ำตาลทราย')
on conflict (food_id, ingredient_id)
do update set source_url = excluded.source_url, is_optional = excluded.is_optional;

update public.foods
set source_url = 'https://dltv.ac.th/utils/files/download/220100#page=50',
    name_en = 'Thai Clear Soup with Egg and Minced Pork',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ต้มไข่น้ำ' and source_url = 'https://dltv.ac.th/utils/files/download/220100';

update public.food_ingredients
set source_url = 'https://dltv.ac.th/utils/files/download/220100#page=50',
    quantity = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'น้ำ' then 5
      else quantity
    end,
    unit = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'น้ำ' then 'ถ้วยตวง'
      else unit
    end
where food_id = (select id from public.foods where name = 'ต้มไข่น้ำ' and source_url = 'https://dltv.ac.th/utils/files/download/220100#page=50');
