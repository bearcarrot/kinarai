-- Match the SHARP seafood basil recipe exactly, including dried bird's-eye chili.
insert into public.ingredients (name, name_en)
values ('พริกขี้หนูแห้ง', 'Dried Bird''s Eye Chili')
on conflict (name) do nothing;

delete from public.food_ingredients
where food_id = (select id from public.foods where name = 'ผัดกระเพราทะเล')
  and ingredient_id = (select id from public.ingredients where name = 'พริกขี้หนู');

update public.food_ingredients
set ingredient_id = (select id from public.ingredients where name = 'พริกขี้หนูแห้ง'),
    source_url = 'https://sharp-weeclub.com/%E0%B8%9C%E0%B8%B1%E0%B8%94%E0%B8%81%E0%B8%B0%E0%B9%80%E0%B8%9E%E0%B8%A3%E0%B8%B2%E0%B8%97%E0%B8%B0%E0%B9%80%E0%B8%A5/',
    quantity = 5,
    unit = 'เม็ด'
where food_id = (select id from public.foods where name = 'ผัดกระเพราทะเล')
  and ingredient_id = (select id from public.ingredients where name = 'พริกแห้ง');

update public.food_ingredients
set source_url = 'https://sharp-weeclub.com/%E0%B8%9C%E0%B8%B1%E0%B8%94%E0%B8%81%E0%B8%B0%E0%B9%80%E0%B8%9E%E0%B8%A3%E0%B8%B2%E0%B8%97%E0%B8%B0%E0%B9%80%E0%B8%A5/',
    quantity = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'หมูสับ' then 300
      when 'กุ้ง' then 6
      when 'ปลาหมึก' then 2
      when 'กระเทียม' then 3
      when 'น้ำตาลทราย' then 1
      when 'น้ำปลา' then 1
      when 'น้ำมันหอย' then 0.25
      when 'ซีอิ๊วดำ' then 1
      else quantity
    end,
    unit = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'หมูสับ' then 'กรัม'
      when 'กุ้ง' then 'ตัว'
      when 'ปลาหมึก' then 'ตัว'
      when 'กระเทียม' then 'กลีบ'
      when 'น้ำตาลทราย' then 'ช้อนโต๊ะ'
      when 'น้ำปลา' then 'ช้อนโต๊ะ'
      when 'น้ำมันหอย' then 'ถ้วยตวง'
      when 'ซีอิ๊วดำ' then 'ช้อนโต๊ะ'
      else unit
    end
where food_id = (select id from public.foods where name = 'ผัดกระเพราทะเล');

update public.foods
set source_url = 'https://sharp-weeclub.com/%E0%B8%9C%E0%B8%B1%E0%B8%94%E0%B8%81%E0%B8%B0%E0%B9%80%E0%B8%9E%E0%B8%A3%E0%B8%B2%E0%B8%97%E0%B8%B0%E0%B9%80%E0%B8%A5/',
    name_en = 'Seafood Pad Kra Pao',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ผัดกระเพราทะเล';
