-- Verify three recipes after reconciling every main ingredient with the published source.
-- Fried wontons: include coriander root from the three-aromatic paste and the frying oil.
insert into public.food_ingredients (food_id, ingredient_id, source_url, is_optional)
select f.id, i.id, 'https://cooking.kapook.com/view/212084', false
from public.foods f cross join public.ingredients i
where f.name = 'เกี๊ยวทอด' and f.source_url = 'https://cooking.kapook.com/view/212084'
  and i.name in ('รากผักชี','น้ำมันพืช')
on conflict (food_id, ingredient_id)
do update set source_url = excluded.source_url, is_optional = false;

update public.foods
set name_en = 'Crispy Fried Wontons',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'เกี๊ยวทอด' and source_url = 'https://cooking.kapook.com/view/212084';

update public.food_ingredients
set source_url = 'https://cooking.kapook.com/view/212084'
where food_id = (select id from public.foods where name = 'เกี๊ยวทอด' and source_url = 'https://cooking.kapook.com/view/212084');

-- Fried rice: add seasoning sauce, sugar, dark soy sauce, and scallion; dark soy is optional in the source.
insert into public.food_ingredients (food_id, ingredient_id, source_url, is_optional)
select f.id, i.id, 'https://cooking.kapook.com/view/266160', i.name = 'ซีอิ๊วดำ'
from public.foods f cross join public.ingredients i
where f.name = 'ข้าวผัด' and f.source_url = 'https://cooking.kapook.com/view/266160'
  and i.name in ('ซอสปรุงรส','น้ำตาลทราย','ซีอิ๊วดำ','ต้นหอม')
on conflict (food_id, ingredient_id)
do update set source_url = excluded.source_url, is_optional = excluded.is_optional;

update public.foods
set name_en = 'Thai Fried Rice',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ข้าวผัด' and source_url = 'https://cooking.kapook.com/view/266160';

update public.food_ingredients
set source_url = 'https://cooking.kapook.com/view/266160'
where food_id = (select id from public.foods where name = 'ข้าวผัด' and source_url = 'https://cooking.kapook.com/view/266160');

-- Pad see ew: all eleven main recipe ingredients already match the source.
update public.foods
set name_en = 'Pad See Ew',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ผัดซีอิ๊ว' and source_url = 'https://sgh.go.th/uploads/book-2564-03_2_compressed.pdf';

update public.food_ingredients
set source_url = 'https://sgh.go.th/uploads/book-2564-03_2_compressed.pdf'
where food_id = (select id from public.foods where name = 'ผัดซีอิ๊ว' and source_url = 'https://sgh.go.th/uploads/book-2564-03_2_compressed.pdf');
