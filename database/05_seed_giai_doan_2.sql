-- =====================================================================
-- TechNews 2 — 05_seed_giai_doan_2.sql
-- Dữ liệu MẪU cho Giai đoạn 2 (để làm App khi trang Web Giá vàng chưa có).
-- Giá vàng ở đây là SỐ MẪU, không phải giá thật: Admin sửa lại trên Web khi demo.
-- Chạy sau 04. Chạy lại không nhân đôi.
-- =====================================================================

-- 3 loại vàng mẫu (người nhập = Admin đầu tiên)
insert into public.gold_prices (name, unit, buy_price, sell_price, sort_order, updated_by)
select v.name, v.unit, v.buy_price, v.sell_price, v.sort_order,
       (select id from public.profiles where role = 'admin' order by created_at limit 1)
from (values
  ('Vàng miếng SJC 1 lượng', 'luong', 150000000, 152000000, 1),
  ('Nhẫn tròn 9999',         'chi',    14800000,  15100000, 2),
  ('Vàng nữ trang 18K',      'chi',    10900000,  11300000, 3)
) as v(name, unit, buy_price, sell_price, sort_order)
where not exists (select 1 from public.gold_prices g where lower(btrim(g.name)) = lower(btrim(v.name)));

-- Đổi giá SJC 1 lần (chỉ khi mới có 1 dòng lịch sử) để App thấy mũi tên tăng/giảm
update public.gold_prices
set buy_price = buy_price + 500000, sell_price = sell_price + 300000
where name = 'Vàng miếng SJC 1 lượng'
  and (select count(*) from public.gold_price_history h where h.gold_price_id = gold_prices.id) = 1;

-- Kiểm tra nhanh
select 'gold_prices' as bang, count(*) as so_dong from public.gold_prices
union all select 'gold_price_history', count(*) from public.gold_price_history
union all select 'exchange_rates', count(*) from public.exchange_rates
union all select 'reading_history', count(*) from public.reading_history
union all select 'article_likes', count(*) from public.article_likes
union all select 'comments', count(*) from public.comments;
