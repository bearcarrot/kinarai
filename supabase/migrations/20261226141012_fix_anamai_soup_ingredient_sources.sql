-- Ensure every ingredient link on the clear soup recipe has its source and two-person quantity.
update public.food_ingredients
set source_url = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202012/m_news/32219/194719/file_download/7c595fe5cc54ab55eb5604430b6c27d5.pdf#page=33'
where food_id = (select id from public.foods where name = 'แกงจืดเต้าหูหมูสับ'
  and source_url like 'https://nutrition2.anamai.moph.go.th/%32219/194719/%');

update public.food_ingredients fi
set quantity = case (select i.name from public.ingredients i where i.id = fi.ingredient_id)
  when 'หมูสับ' then 90
  when 'เต้าหู้ไข่' then 220
  when 'ผักกาดขาว' then 100
  when 'แครอท' then 100
  when 'ซีอิ๊วขาว' then 15
  when 'ต้นหอม' then 10
  when 'รากผักชี' then 2
  when 'กระเทียม' then 6
  else fi.quantity
end,
unit = case (select i.name from public.ingredients i where i.id = fi.ingredient_id)
  when 'หมูสับ' then 'กรัม'
  when 'เต้าหู้ไข่' then 'กรัม'
  when 'ผักกาดขาว' then 'กรัม'
  when 'แครอท' then 'กรัม'
  when 'ซีอิ๊วขาว' then 'กรัม'
  when 'ต้นหอม' then 'กรัม'
  when 'รากผักชี' then 'กรัม'
  when 'กระเทียม' then 'กรัม'
  else fi.unit
end
where fi.food_id = (select id from public.foods where name = 'แกงจืดเต้าหูหมูสับ'
  and source_url like 'https://nutrition2.anamai.moph.go.th/%32219/194719/%');
