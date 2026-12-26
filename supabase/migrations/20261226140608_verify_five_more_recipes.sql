-- Verify five more source-matched recipes. Ingredient links are resolved by source URL and ingredient name.
-- Tom yum source lists lime juice, chili oil, and both red and bird's-eye chilies; add the missing links.
insert into public.food_ingredients (food_id, ingredient_id, source_url, is_optional)
select f.id, i.id, 'https://food.trueid.net/detail/ZveRxejYw9On', false
from public.foods f
cross join public.ingredients i
where f.source_url = 'https://food.trueid.net/detail/ZveRxejYw9On'
  and i.name in ('น้ำมันพริกเผา', 'น้ำมะนาว', 'พริกขี้หนู')
on conflict (food_id, ingredient_id)
do update set source_url = excluded.source_url, is_optional = false;

update public.food_ingredients fi
set source_url = 'https://food.trueid.net/detail/ZveRxejYw9On'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://food.trueid.net/detail/ZveRxejYw9On';

update public.foods
set name = 'ต้มยำทะเลน้ำข้น', name_en = 'Creamy Seafood Tom Yum',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where source_url = 'https://food.trueid.net/detail/ZveRxejYw9On';

update public.food_ingredients fi
set source_url = 'https://www.prd.go.th/th/content/category/detail/id/31/iid/213104'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://www.prd.go.th/th/content/category/detail/id/31/iid/213104';

update public.foods
set name = 'ทอดมันปลากราย', name_en = 'Thai Fish Paste Fritters',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where source_url = 'https://www.prd.go.th/th/content/category/detail/id/31/iid/213104';

update public.food_ingredients fi
set source_url = 'https://cooking.kapook.com/view/303674'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://cooking.kapook.com/view/303674';

update public.foods
set name = 'หน่อไม้ผัดกะเพราใส่หมูสับ', name_en = 'Bamboo Shoot Pad Kra Pao with Minced Pork',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where source_url = 'https://cooking.kapook.com/view/303674';

update public.food_ingredients fi
set source_url = 'https://cooking.kapook.com/view275689',
    is_optional = case when i.name in ('แครอท', 'ผงชูรส') then true else fi.is_optional end
from public.foods f, public.ingredients i
where fi.food_id = f.id
  and fi.ingredient_id = i.id
  and f.source_url = 'https://cooking.kapook.com/view275689';

update public.foods
set name = 'ส้มตำไทย', name_en = 'Thai Green Papaya Salad',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where source_url = 'https://cooking.kapook.com/view275689';

update public.ingredients i
set name = 'น้ำจิ้มลูกชิ้น ตราม้าบิน'
from public.food_ingredients fi, public.foods f
where fi.ingredient_id = i.id
  and fi.food_id = f.id
  and f.source_url = 'https://www.trrfoodproduct.co.th/th/menu/recipe/127'
  and i.name = 'น้ำจิ้มลูกชิ้น';

update public.food_ingredients fi
set source_url = 'https://www.trrfoodproduct.co.th/th/menu/recipe/127'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://www.trrfoodproduct.co.th/th/menu/recipe/127';

update public.foods
set name_en = 'Fried Meatballs with Dipping Sauce',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where source_url = 'https://www.trrfoodproduct.co.th/th/menu/recipe/127';
