-- Verify exact ingredient lists against the published recipes. No current price is inferred.
update public.foods
set name = 'ผัดวุ้นเส้นหมูสับ',
    name_en = 'Stir-Fried Glass Noodles with Minced Pork',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where source_url = 'https://food.trueid.net/detail/Xo7zJ82k4mVl';

update public.food_ingredients fi
set source_url = 'https://food.trueid.net/detail/Xo7zJ82k4mVl'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://food.trueid.net/detail/Xo7zJ82k4mVl';

update public.foods
set name = 'ยำหนังหมู',
    name_en = 'Spicy Pork Skin Salad',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where source_url = 'https://www.deksomboon.com/recipe-detail/detail-337.html';

update public.food_ingredients fi
set source_url = 'https://www.deksomboon.com/recipe-detail/detail-337.html',
    is_optional = case when i.name in ('ใบสะระแหน่', 'โหระพา') then true else fi.is_optional end,
    quantity = case
      when i.name = 'หนังหมู' then 500
      when i.name = 'มะม่วงดิบ' then 20
      when i.name = 'ขิง' then 10
      when i.name = 'น้ำปลา' then 2
      when i.name = 'น้ำมะนาว' then 2
      else fi.quantity
    end,
    unit = case
      when i.name in ('หนังหมู', 'มะม่วงดิบ', 'ขิง') then 'กรัม'
      when i.name in ('น้ำปลา', 'น้ำมะนาว') then 'ช้อนโต๊ะ'
      else fi.unit
    end
from public.foods f
join public.ingredients i on i.id = fi.ingredient_id
where fi.food_id = f.id
  and f.source_url = 'https://www.deksomboon.com/recipe-detail/detail-337.html';

update public.foods
set name = 'สุกี้น้ำ',
    name_en = 'Thai Suki Soup',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where source_url = 'https://rruethai.com/food-menu/suki-water';

update public.food_ingredients fi
set source_url = 'https://rruethai.com/food-menu/suki-water'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://rruethai.com/food-menu/suki-water';
