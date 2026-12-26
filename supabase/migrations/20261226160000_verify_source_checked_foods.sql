-- Verify two recipe records against their exact published ingredient lists.
-- Ajinomoto Foundation PDF lists quantities for 50 servings; quantities below are normalized to one serving.
update public.foods
set name = 'ผัดกะเพราลูกชิ้นปลา',
    name_en = 'Fish Ball Pad Kra Pao',
    data_status = 'verified',
    verified_at = now(),
    ingredients_verified = true,
    ingredients_verified_at = now()
where id = 'b0e5c218-62e7-4b7c-b207-4a6f886577f6';

update public.food_ingredients fi
set quantity = v.quantity,
    unit = 'กรัม',
    source_url = 'https://nutrition.ajinomotofoundation.or.th/static/media/recipe/2021/03/22/10/bd6a/ลูกชิ้นปลาผัดกะเพรา.pdf'
from (values
 ('995c7e19-9cdc-486d-9fc7-117e89a6e494'::uuid, 2.0::numeric),
 ('b1275629-136c-451d-a90e-44950b345500'::uuid, 20.0::numeric),
 ('285732ea-78f0-4563-9915-3c8d65e14785'::uuid, 20.0::numeric),
 ('25cb802e-8de2-4fce-9088-ad87ae419757'::uuid, 0.4::numeric),
 ('cc053272-29da-4cde-862f-47b3bb937f44'::uuid, 20.0::numeric),
 ('b4646369-0fe0-45d8-8cf5-affe1bb269cc'::uuid, 1.0::numeric),
 ('c52f0240-eecd-4e48-acab-e4f981ae4778'::uuid, 3.0::numeric),
 ('51e8c4b3-ebfd-4da6-973f-98fcfa7dfe7a'::uuid, 2.4::numeric),
 ('df1c7879-7256-4f20-b6ea-b29710994bcb'::uuid, 4.8::numeric),
 ('28126512-5928-4c4a-8f23-ab2787dd138c'::uuid, 10.0::numeric),
 ('254cd692-302c-4e61-9ff3-62fd5ae5e0ff'::uuid, 4.0::numeric),
 ('4b0b3791-7f12-4df3-a042-5aaa6731afe9'::uuid, 0.8::numeric),
 ('944743a2-f6d2-48dc-bb21-5b5a80ff2cc1'::uuid, 40.0::numeric)
) as v(ingredient_id, quantity)
where fi.food_id = 'b0e5c218-62e7-4b7c-b207-4a6f886577f6'
  and fi.ingredient_id = v.ingredient_id;

update public.foods
set name = 'กะหล่ำปลีผัดน้ำมันหอย',
    name_en = 'Cabbage Stir-Fried with Oyster Sauce',
    data_status = 'verified',
    verified_at = now(),
    ingredients_verified = true,
    ingredients_verified_at = now()
where id = 'cecf5e12-17a1-4453-a7f1-7ea2e8d7c3e3';

update public.food_ingredients
set source_url = 'https://food.trueid.net/detail/V7GXZN59MeZj'
where food_id = 'cecf5e12-17a1-4453-a7f1-7ea2e8d7c3e3';
