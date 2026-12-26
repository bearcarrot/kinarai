-- Verify the first Kapook pork larb recipe. Add water and the specified Chinese cabbage; mint is garnish.
insert into public.food_ingredients (food_id, ingredient_id, source_url, is_optional)
select f.id, i.id, 'https://cooking.kapook.com/view212564.html', false
from public.foods f cross join public.ingredients i
where f.name = 'ลาบหมู' and f.source_url = 'https://cooking.kapook.com/view212564.html'
  and i.name in ('น้ำ','ผักกาดขาว')
on conflict (food_id, ingredient_id)
do update set source_url = excluded.source_url, is_optional = false;

delete from public.food_ingredients fi
using public.foods f, public.ingredients i
where fi.food_id = f.id and fi.ingredient_id = i.id
  and f.name = 'ลาบหมู' and f.source_url = 'https://cooking.kapook.com/view212564.html'
  and i.name = 'ผักกาดหอม';

update public.food_ingredients fi
set source_url = 'https://cooking.kapook.com/view212564.html',
    is_optional = case when i.name = 'ใบสะระแหน่' then true else fi.is_optional end,
    quantity = case i.name
      when 'หมูสับ' then 100
      when 'ตับหมู' then 50
      when 'หอมแดง' then 3
      when 'ผักชีฝรั่ง' then 3
      when 'น้ำปลา' then 8
      when 'น้ำมะนาว' then 2
      when 'น้ำตาลทราย' then 0.5
      when 'ข้าวคั่ว' then 2
      when 'ใบมะกรูด' then 1
      when 'ผักกาดขาว' then 1
      when 'น้ำ' then 7
      else fi.quantity
    end,
    unit = case i.name
      when 'หมูสับ' then 'กรัม'
      when 'ตับหมู' then 'กรัม'
      when 'หอมแดง' then 'ช้อนโต๊ะ'
      when 'ผักชีฝรั่ง' then 'ช้อนโต๊ะ'
      when 'น้ำปลา' then 'ช้อนชา'
      when 'น้ำมะนาว' then 'ช้อนโต๊ะ'
      when 'น้ำตาลทราย' then 'ช้อนชา'
      when 'ข้าวคั่ว' then 'ช้อนโต๊ะ'
      when 'ใบมะกรูด' then 'ช้อนโต๊ะ'
      when 'ผักกาดขาว' then 'ก้าน'
      when 'น้ำ' then 'ช้อนโต๊ะ'
      else fi.unit
    end
from public.foods f, public.ingredients i
where fi.food_id = f.id and fi.ingredient_id = i.id
  and f.name = 'ลาบหมู' and f.source_url = 'https://cooking.kapook.com/view212564.html';

update public.foods
set name_en = 'Thai Minced Pork Larb',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ลาบหมู' and source_url = 'https://cooking.kapook.com/view212564.html';

-- Crispy pork basil: remove rice and dark soy not present in recipe 2; add pepper used in the source.
delete from public.food_ingredients fi
using public.foods f, public.ingredients i
where fi.food_id = f.id and fi.ingredient_id = i.id
  and f.name = 'ผัดกระเพราหมูกรอบ' and f.source_url = 'https://tecnogasthai.com/stir-fried-basil-recipe/'
  and i.name in ('ข้าวสวย','ซีอิ๊วดำ');

insert into public.food_ingredients (food_id, ingredient_id, source_url, is_optional)
select f.id, i.id, 'https://tecnogasthai.com/stir-fried-basil-recipe/', false
from public.foods f cross join public.ingredients i
where f.name = 'ผัดกระเพราหมูกรอบ' and f.source_url = 'https://tecnogasthai.com/stir-fried-basil-recipe/'
  and i.name = 'พริกไทย'
on conflict (food_id, ingredient_id)
do update set source_url = excluded.source_url, is_optional = false;

update public.food_ingredients fi
set source_url = 'https://tecnogasthai.com/stir-fried-basil-recipe/',
    quantity = case i.name
      when 'ใบกะเพรา' then 20
      when 'หมูกรอบ' then 150
      when 'กระเทียม' then 20
      when 'น้ำมันหอย' then 1.5
      when 'พริกแดงจินดา' then 30
      when 'ซอสปรุงรส' then 1
      when 'น้ำตาลทราย' then 0.5
      when 'น้ำปลา' then 0.6667
      when 'พริกไทย' then 0.5
      when 'น้ำ' then 5
      else fi.quantity
    end,
    unit = case i.name
      when 'ใบกะเพรา' then 'กรัม'
      when 'หมูกรอบ' then 'กรัม'
      when 'กระเทียม' then 'กรัม'
      when 'น้ำมันหอย' then 'ช้อนโต๊ะ'
      when 'พริกแดงจินดา' then 'กรัม'
      when 'ซอสปรุงรส' then 'ช้อนชา'
      when 'น้ำตาลทราย' then 'ช้อนโต๊ะ'
      when 'น้ำปลา' then 'ช้อนโต๊ะ'
      when 'พริกไทย' then 'ช้อนชา'
      when 'น้ำ' then 'ช้อนโต๊ะ'
      else fi.unit
    end
from public.foods f, public.ingredients i
where fi.food_id = f.id and fi.ingredient_id = i.id
  and f.name = 'ผัดกระเพราหมูกรอบ' and f.source_url = 'https://tecnogasthai.com/stir-fried-basil-recipe/';

update public.foods
set name_en = 'Crispy Pork Pad Kra Pao',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ผัดกระเพราหมูกรอบ' and source_url = 'https://tecnogasthai.com/stir-fried-basil-recipe/';

-- The Chuahahseng recipe specifies shredded chicken but not a cut; replace the over-specific breast entry.
update public.food_ingredients fi
set ingredient_id = (select id from public.ingredients where name = 'ไก่'),
    source_url = 'https://www.chuahahseng.com/%E0%B9%80%E0%B8%AA%E0%B9%89%E0%B8%99%E0%B8%AB%E0%B8%A1%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%B3%E0%B9%84%E0%B8%81%E0%B9%88%E0%B8%89%E0%B8%B5%E0%B8%81/'
where fi.food_id = (select id from public.foods where name = 'หมี่ไก่ฉีก')
  and fi.ingredient_id = (select id from public.ingredients where name = 'อกไก่');

update public.food_ingredients
set source_url = 'https://www.chuahahseng.com/%E0%B9%80%E0%B8%AA%E0%B9%89%E0%B8%99%E0%B8%AB%E0%B8%A1%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%B3%E0%B9%84%E0%B8%81%E0%B9%88%E0%B8%89%E0%B8%B5%E0%B8%81/',
    quantity = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'เส้นหมี่' then 200
      when 'น้ำมันพริกเผา' then 4
      when 'น้ำพริกเผา' then 3
      when 'น้ำตาลปี๊บ' then 1
      when 'น้ำมะนาว' then 3
      else quantity
    end,
    unit = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'เส้นหมี่' then 'กรัม'
      when 'น้ำมันพริกเผา' then 'ช้อนโต๊ะ'
      when 'น้ำพริกเผา' then 'ช้อนโต๊ะ'
      when 'น้ำตาลปี๊บ' then 'ช้อนโต๊ะ'
      when 'น้ำมะนาว' then 'ช้อนโต๊ะ'
      else unit
    end
where food_id = (select id from public.foods where name = 'หมี่ไก่ฉีก');

update public.foods
set source_url = 'https://www.chuahahseng.com/%E0%B9%80%E0%B8%AA%E0%B9%89%E0%B8%99%E0%B8%AB%E0%B8%A1%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%B3%E0%B9%84%E0%B8%81%E0%B9%88%E0%B8%89%E0%B8%B5%E0%B8%81/',
    name_en = 'Spicy Shredded Chicken Vermicelli Salad',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'หมี่ไก่ฉีก';
