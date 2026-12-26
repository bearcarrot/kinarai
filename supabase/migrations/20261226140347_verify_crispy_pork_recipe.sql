-- Verify the simple crispy-pork recipe against the published four-item ingredient list.
update public.foods
set name_en = 'Crispy Pork Belly',
    data_status = 'verified',
    verified_at = now(),
    ingredients_verified = true,
    ingredients_verified_at = now()
where source_url = 'https://cooking.kapook.com/view243869.html';

update public.food_ingredients fi
set source_url = 'https://cooking.kapook.com/view243869.html'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://cooking.kapook.com/view243869.html';
