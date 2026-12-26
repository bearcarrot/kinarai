-- Verify two recipes against their published ingredient lists. Prices remain unknown.
update public.foods
set name = 'ผัดกะเพราลูกชิ้นปลา',
    name_en = 'Fish Ball Pad Kra Pao',
    data_status = 'verified',
    verified_at = now(),
    ingredients_verified = true,
    ingredients_verified_at = now()
where source_url = 'https://nutrition.ajinomotofoundation.or.th/static/media/recipe/2021/03/22/10/bd6a/ลูกชิ้นปลาผัดกะเพรา.pdf';

-- The Ajinomoto source quantities are for 50 servings. Store a two-person household portion.
update public.food_ingredients fi
set quantity = v.quantity,
    unit = 'กรัม',
    source_url = 'https://nutrition.ajinomotofoundation.or.th/static/media/recipe/2021/03/22/10/bd6a/ลูกชิ้นปลาผัดกะเพรา.pdf'
from public.foods f,
     public.ingredients i,
     (values
 ('กระเทียม', 4.0::numeric),
 ('ข้าวโพดอ่อน', 40.0::numeric),
 ('แครอท', 40.0::numeric),
 ('ซีอิ๊วดำ', 0.8::numeric),
 ('ถั่วฝักยาว', 40.0::numeric),
 ('น้ำตาลทราย', 2.0::numeric),
 ('น้ำปลา', 6.0::numeric),
 ('น้ำมันพืช', 4.8::numeric),
 ('น้ำมันหอย', 9.6::numeric),
 ('น้ำสต็อก', 20.0::numeric),
 ('ใบกะเพรา', 8.0::numeric),
 ('พริกขี้หนู', 1.6::numeric),
 ('ลูกชิ้นปลา', 80.0::numeric)
) as v(ingredient_name, quantity)
where fi.food_id = f.id
  and fi.ingredient_id = i.id
  and i.name = v.ingredient_name
  and f.source_url = 'https://nutrition.ajinomotofoundation.or.th/static/media/recipe/2021/03/22/10/bd6a/ลูกชิ้นปลาผัดกะเพรา.pdf';

update public.foods
set name = 'กะหล่ำปลีผัดน้ำมันหอย',
    name_en = 'Cabbage Stir-Fried with Oyster Sauce',
    data_status = 'verified',
    verified_at = now(),
    ingredients_verified = true,
    ingredients_verified_at = now()
where source_url = 'https://food.trueid.net/detail/V7GXZN59MeZj';

update public.food_ingredients fi
set source_url = 'https://food.trueid.net/detail/V7GXZN59MeZj'
from public.foods f
where fi.food_id = f.id
  and f.source_url = 'https://food.trueid.net/detail/V7GXZN59MeZj';
