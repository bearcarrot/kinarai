-- Verify two Anamai recipes against the official two-person recipe pages.
-- Clear soup: water is included because the preparation method explicitly uses it.
insert into public.food_ingredients (food_id, ingredient_id, source_url, is_optional)
select f.id, i.id, 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/32219/194719/file_download/7c595fe5cc54ab55eb5604430b6c27d5.pdf#page=33', false
from public.foods f
cross join public.ingredients i
where f.name = 'แกงจืดเต้าหูหมูสับ'
  and f.source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/32219/194719/file_download/7c595fe5cc54ab55eb5604430b6c27d5.pdf'
  and i.name = 'น้ำ'
on conflict (food_id, ingredient_id)
do update set source_url = excluded.source_url, is_optional = false;

update public.foods
set name_en = 'Clear Soup with Minced Pork and Egg Tofu',
    source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/32219/194719/file_download/7c595fe5cc54ab55eb5604430b6c27d5.pdf#page=33',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'แกงจืดเต้าหูหมูสับ'
  and source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/32219/194719/file_download/7c595fe5cc54ab55eb5604430b6c27d5.pdf';

update public.food_ingredients fi
set source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/32219/194719/file_download/7c595fe5cc54ab55eb5604430b6c27d5.pdf#page=33',
    quantity = case
      when i.name = 'หมูสับ' then 90
      when i.name = 'เต้าหู้ไข่' then 220
      when i.name = 'ผักกาดขาว' then 100
      when i.name = 'แครอท' then 100
      when i.name = 'ซีอิ๊วขาว' then 15
      when i.name = 'ต้นหอม' then 10
      when i.name = 'รากผักชี' then 2
      when i.name = 'กระเทียม' then 6
      else fi.quantity
    end,
    unit = case
      when i.name in ('หมูสับ','เต้าหู้ไข่','ผักกาดขาว','แครอท','ซีอิ๊วขาว','ต้นหอม','รากผักชี','กระเทียม') then 'กรัม'
      else fi.unit
    end
from public.foods f, public.ingredients i
where fi.food_id = f.id and fi.ingredient_id = i.id
  and f.name = 'แกงจืดเต้าหู้หมูสับ'
  and f.source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/32219/194719/file_download/7c595fe5cc54ab55eb5604430b6c27d5.pdf#page=33';

update public.foods
set name_en = 'Steamed Egg Custard with Vegetables',
    source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=23',
    data_status = 'verified', verified_at = now(),
    ingredients_verified = true, ingredients_verified_at = now()
where name = 'ไข่ตุ๋นทรงเครื่อง'
  and source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf';

update public.food_ingredients fi
set source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=23',
    quantity = case
      when i.name = 'ไข่ไก่' then 2
      when i.name = 'แครอท' then 2
      when i.name = 'ฟักทอง' then 2
      when i.name = 'มะเขือเทศ' then 2
      when i.name = 'เห็ดหอม' then 1
      when i.name = 'ต้นหอม' then 1
      when i.name = 'น้ำ' then 2
      else fi.quantity
    end,
    unit = case
      when i.name = 'ไข่ไก่' then 'ฟอง'
      when i.name in ('แครอท','ฟักทอง','มะเขือเทศ','เห็ดหอม') then 'ช้อนชา'
      when i.name = 'ต้นหอม' then 'ต้น'
      when i.name = 'น้ำ' then 'ช้อนโต๊ะ'
      else fi.unit
    end
from public.foods f, public.ingredients i
where fi.food_id = f.id and fi.ingredient_id = i.id
  and f.name = 'ไข่ตุ๋นทรงเครื่อง'
  and f.source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/9419/194519/file_download/a7030e407e74664054ab01f09ced363c.pdf#page=23';
