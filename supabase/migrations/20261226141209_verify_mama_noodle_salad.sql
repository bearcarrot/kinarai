-- Verify the two-person Mama noodle salad recipe. Add the missing lime juice and sugar links.
insert into public.food_ingredients (food_id, ingredient_id, source_url, is_optional)
select f.id, i.id, 'https://www.thai-thaifood.com/th/%E0%B8%A2%E0%B8%B3%E0%B8%A1%E0%B8%B2%E0%B8%A1%E0%B9%88%E0%B8%B2/', false
from public.foods f
cross join public.ingredients i
where f.name = 'ยำมาม่า'
  and f.source_url = 'https://www.thai-thaifood.com/th/ยำมาม่า/'
  and i.name in ('น้ำมะนาว', 'น้ำตาลทราย')
on conflict (food_id, ingredient_id)
do update set source_url = excluded.source_url, is_optional = false;

update public.foods
set source_url = 'https://www.thai-thaifood.com/th/%E0%B8%A2%E0%B8%B3%E0%B8%A1%E0%B8%B2%E0%B8%A1%E0%B9%88%E0%B8%B2/',
    name_en = 'Spicy Instant Noodle Salad',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ยำมาม่า' and source_url = 'https://www.thai-thaifood.com/th/ยำมาม่า/';

update public.food_ingredients
set source_url = 'https://www.thai-thaifood.com/th/%E0%B8%A2%E0%B8%B3%E0%B8%A1%E0%B8%B2%E0%B8%A1%E0%B9%88%E0%B8%B2/',
    quantity = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'หมูสับ' then 100
      when 'บะหมี่กึ่งสำเร็จรูป' then 50
      when 'ขึ้นฉ่าย' then 1
      when 'มะเขือเทศ' then 2
      when 'หอมหัวใหญ่' then 0.5
      when 'พริกขี้หนู' then 1
      when 'กระเทียม' then 1
      when 'น้ำตาลทราย' then 2
      when 'น้ำมะนาว' then 2
      when 'น้ำปลา' then 2
      else quantity
    end,
    unit = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'หมูสับ' then 'กรัม'
      when 'บะหมี่กึ่งสำเร็จรูป' then 'กรัม'
      when 'ขึ้นฉ่าย' then 'ต้น'
      when 'มะเขือเทศ' then 'ลูก'
      when 'หอมหัวใหญ่' then 'หัว'
      when 'พริกขี้หนู' then 'ช้อนโต๊ะ'
      when 'กระเทียม' then 'ช้อนชา'
      when 'น้ำตาลทราย' then 'ช้อนชา'
      when 'น้ำมะนาว' then 'ช้อนโต๊ะ'
      when 'น้ำปลา' then 'ช้อนโต๊ะ'
      else unit
    end
where food_id = (select id from public.foods where name = 'ยำมาม่า' and source_url = 'https://www.thai-thaifood.com/th/%E0%B8%A2%E0%B8%B3%E0%B8%A1%E0%B8%B2%E0%B8%A1%E0%B9%88%E0%B8%B2/');
