-- Verify exact ingredient lists against the published recipes. No current price is inferred.
update public.foods
set name = 'ผัดวุ้นเส้นหมูสับ',
    name_en = 'Stir-Fried Glass Noodles with Minced Pork',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where id = '2b05a234-5d20-401f-a3e9-dc1d2775a0d6';

update public.food_ingredients
set source_url = 'https://food.trueid.net/detail/Xo7zJ82k4mVl'
where food_id = '2b05a234-5d20-401f-a3e9-dc1d2775a0d6';

update public.foods
set name = 'ยำหนังหมู',
    name_en = 'Spicy Pork Skin Salad',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where id = '92fe58a6-d5bb-4a28-89a0-89293a37c4e5';

update public.food_ingredients
set source_url = 'https://www.deksomboon.com/recipe-detail/detail-337.html',
    is_optional = case
      when ingredient_id in ('8c4a944e-2f88-45fd-b687-27a2991cf7b5'::uuid, '4c808f45-435a-41a7-a1d1-24df2b4658b1'::uuid) then true
      else is_optional
    end,
    quantity = case
      when ingredient_id = '88b67872-21f5-4c4d-b88c-2156425c98e5'::uuid then 500
      when ingredient_id = '3cceddb7-b52e-437c-9701-96d5853e5ac7'::uuid then 20
      when ingredient_id = 'c7de3b9a-5e16-4996-805d-c7fdebd42e1a'::uuid then 10
      when ingredient_id = 'c52f0240-eecd-4e48-acab-e4f981ae4778'::uuid then 2
      when ingredient_id = '0d310a9e-6810-4917-a1e8-eac2a715c472'::uuid then 2
      else quantity
    end,
    unit = case
      when ingredient_id in ('88b67872-21f5-4c4d-b88c-2156425c98e5'::uuid, '3cceddb7-b52e-437c-9701-96d5853e5ac7'::uuid, 'c7de3b9a-5e16-4996-805d-c7fdebd42e1a'::uuid) then 'กรัม'
      when ingredient_id in ('c52f0240-eecd-4e48-acab-e4f981ae4778'::uuid, '0d310a9e-6810-4917-a1e8-eac2a715c472'::uuid) then 'ช้อนโต๊ะ'
      else unit
    end
where food_id = '92fe58a6-d5bb-4a28-89a0-89293a37c4e5';

update public.foods
set name = 'สุกี้น้ำ',
    name_en = 'Thai Suki Soup',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where id = '88729c62-af40-45db-81cf-d64acccb2734';

update public.food_ingredients
set source_url = 'https://rruethai.com/food-menu/suki-water'
where food_id = '88729c62-af40-45db-81cf-d64acccb2734';
