-- Replace the broad roundup reference with the direct recipe source and verify its exact ten-item ingredient list.
update public.foods
set source_url = 'https://food.trueid.net/detail/VPA13xKOGWOP',
    name_en = 'Spicy Canned Fish Salad',
    data_status = 'verified',
    verified_at = now(),
    ingredients_verified = true,
    ingredients_verified_at = now()
where source_url = 'https://food.trueid.net/detail/lWYVVkEd5lvn/';

update public.food_ingredients fi
set source_url = 'https://food.trueid.net/detail/VPA13xKOGWOP'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://food.trueid.net/detail/VPA13xKOGWOP';
