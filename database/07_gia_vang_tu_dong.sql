-- =====================================================================
-- TechNews 2 — 07_gia_vang_tu_dong.sql
-- Giá vàng tự cập nhật: mỗi loại vàng có thể gắn 1 MÃ NGUỒN của vang.today.
-- Chạy SAU 04, 05 (và 06). Chỉ thêm mới, không xóa, không sửa giá đang có. Chạy lại nhiều lần được.
--
--   - source_code có mã   -> máy chủ tự lấy giá và ghi vào gold_prices (updated_by = null, nghĩa là "Tự động").
--   - source_code là null -> Admin nhập tay như cũ.
-- Lịch sử giá và mũi tên tăng/giảm vẫn do trigger trg_gold_price_history (file 04) lo, không phải sửa.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Cột mã nguồn: chữ hoa + số, 2–20 ký tự; mỗi mã chỉ gắn cho 1 loại vàng
-- ---------------------------------------------------------------------
alter table public.gold_prices add column if not exists source_code text;

alter table public.gold_prices drop constraint if exists gold_prices_source_code_check;
alter table public.gold_prices add constraint gold_prices_source_code_check
  check (source_code is null or source_code ~ '^[A-Z0-9]{2,20}$');

create unique index if not exists gold_prices_source_code_uq
  on public.gold_prices (source_code) where source_code is not null;

-- ---------------------------------------------------------------------
-- 2. Gắn mã cho 2 loại vàng mẫu (chỉ khi loại đó chưa có mã và mã chưa ai dùng).
--    "Vàng nữ trang 18K" để null: ví dụ loại nhập tay.
-- ---------------------------------------------------------------------
update public.gold_prices g
set source_code = v.source_code
from (values
  ('Vàng miếng SJC 1 lượng', 'SJL1L10'),
  ('Nhẫn tròn 9999',         'SJ9999')
) as v(name, source_code)
where lower(btrim(g.name)) = lower(btrim(v.name))
  and g.source_code is null
  and not exists (select 1 from public.gold_prices x where x.source_code = v.source_code);

-- ---------------------------------------------------------------------
-- 3. Thêm 2 loại tự động. Giá ban đầu tạm lấy bằng giá SJC đang có; lần đồng bộ đầu sẽ sửa thành giá thật
-- ---------------------------------------------------------------------
insert into public.gold_prices (name, unit, buy_price, sell_price, sort_order, source_code)
select v.name, 'luong',
       coalesce(sjc.buy_price, 131500000), coalesce(sjc.sell_price, 135500000),
       (select coalesce(max(sort_order), 0) from public.gold_prices) + v.thu_tu,
       v.source_code
from (values
  ('Vàng DOJI Hà Nội', 'DOHNL',  1),
  ('Vàng PNJ Hà Nội',  'PQHNVM', 2)
) as v(name, source_code, thu_tu)
left join public.gold_prices sjc on sjc.source_code = 'SJL1L10' and sjc.unit = 'luong'
where not exists (select 1 from public.gold_prices g
                  where lower(btrim(g.name)) = lower(btrim(v.name)) or g.source_code = v.source_code);

commit;

-- Báo Supabase API nạp lại cấu trúc để thấy cột mới ngay
notify pgrst, 'reload schema';

-- Kết quả mong đợi với dữ liệu mẫu: so_loai_tu_dong = 4, so_loai_nhap_tay = 1
select count(source_code)            as so_loai_tu_dong,
       count(*) - count(source_code) as so_loai_nhap_tay
from public.gold_prices;
