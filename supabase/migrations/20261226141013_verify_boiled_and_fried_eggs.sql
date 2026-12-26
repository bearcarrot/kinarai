-- Verify simple egg recipes from the Department of Health recipe book.
update public.foods
set name_en = 'Boiled Egg',
    source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=15',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ไข่ต้ม' and source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf';

update public.food_ingredients
set source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=15',
    quantity = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'ไข่ไก่' then 2
      when 'น้ำ' then 4
      else quantity
    end,
    unit = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'ไข่ไก่' then 'ฟอง'
      when 'น้ำ' then 'ถ้วยตวง'
      else unit
    end
where food_id = (select id from public.foods where name = 'ไข่ต้ม' and source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=15');

update public.foods
set name_en = 'Fried Egg',
    source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=17',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ไข่ดาว' and source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf';

update public.food_ingredients
set source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=17',
    quantity = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'ไข่ไก่' then 2
      when 'น้ำมันพืช' then 4
      else quantity
    end,
    unit = case (select i.name from public.ingredients i where i.id = food_ingredients.ingredient_id)
      when 'ไข่ไก่' then 'ฟอง'
      when 'น้ำมันพืช' then 'ช้อนโต๊ะ'
      else unit
    end
where food_id = (select id from public.foods where name = 'ไข่ดาว' and source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=17');
