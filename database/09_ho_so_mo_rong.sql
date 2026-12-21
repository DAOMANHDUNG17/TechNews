-- =====================================================================
-- TechNews 2 — 09_ho_so_mo_rong.sql
-- Hồ sơ mở rộng (GD2-SUATK): thêm số điện thoại, giới tính, địa điểm vào profiles.
-- Chạy SAU 08. Chỉ thêm cột (đều cho phép null), không sửa / xóa dữ liệu cũ. Chạy lại nhiều lần được.
--
--   - phone    : null hoặc số di động Việt Nam 10 số, bắt đầu bằng 0 (vd. 0901234567).
--   - gender   : null hoặc 'male' (Nam), 'female' (Nữ), 'other' (Khác).
--   - location : null hoặc 1–100 ký tự.
-- RLS giữ nguyên: Student không có policy UPDATE trên profiles, chỉ sửa qua PATCH /api/me —
-- API chỉ ghi full_name, phone, gender, location (không bao giờ ghi role, status, email).
-- =====================================================================
begin;

alter table public.profiles add column if not exists phone    text;
alter table public.profiles add column if not exists gender   text;
alter table public.profiles add column if not exists location text;

alter table public.profiles drop constraint if exists profiles_phone_check;
alter table public.profiles add  constraint profiles_phone_check
  check (phone is null or phone ~ '^0[0-9]{9}$');

alter table public.profiles drop constraint if exists profiles_gender_check;
alter table public.profiles add  constraint profiles_gender_check
  check (gender is null or gender in ('male', 'female', 'other'));

alter table public.profiles drop constraint if exists profiles_location_len;
alter table public.profiles add  constraint profiles_location_len
  check (location is null or char_length(location) between 1 and 100);

commit;

-- Báo Supabase API nạp lại cấu trúc để thấy cột mới ngay
notify pgrst, 'reload schema';

-- Kết quả mong đợi: so_cot_moi = 3
select count(*) as so_cot_moi
from information_schema.columns
where table_schema = 'public'
  and table_name   = 'profiles'
  and column_name in ('phone', 'gender', 'location');
