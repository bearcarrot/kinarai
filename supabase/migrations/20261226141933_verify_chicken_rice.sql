-- The Kapook chicken rice recipe specifies sweet dark soy sauce for its dipping sauce.
insert into public.ingredients (name, name_en)
values ('ซีอิ๊วดำหวาน', 'Sweet Dark Soy Sauce')
on conflict (name) do nothing;

update public.food_ingredients
set ingredient_id = (select id from public.ingredients where name = 'ซีอิ๊วดำหวาน'),
    source_url = 'https://cooking.kapook.com/view245054.html'
where food_id = (select id from public.foods where name = 'ข้าวมันไก่' and source_url = 'https://cooking.kapook.com/view245054.html')
  and ingredient_id = (select id from public.ingredients where name = 'ซีอิ๊วดำ');

update public.food_ingredients
set source_url = 'https://cooking.kapook.com/view245054.html'
where food_id = (select id from public.foods where name = 'ข้าวมันไก่' and source_url = 'https://cooking.kapook.com/view245054.html');

update public.foods
set name_en = 'Hainanese Chicken Rice',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ข้าวมันไก่' and source_url = 'https://cooking.kapook.com/view245054.html';
