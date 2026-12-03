# Database TechNews 2 (Supabase)

Thiết kế chi tiết: `docs/design.md`. Quy tắc nghiệp vụ: `docs/spec.md` (BR01–BR18).

## Cài lên project Supabase chung (chỉ 1 người làm, sau khi nhóm duyệt)
1. Supabase Dashboard → **SQL Editor** → New query → dán nội dung `01_schema.sql` → Run.
   Kết quả mong đợi: `Success. No rows returned`.
2. Làm tương tự với `02_rls.sql`.
3. **Authentication → Users → Add user** (tick *Auto Confirm User*), tạo 3 tài khoản:
   `admin@technews.test`, `sv1@technews.test`, `sv2@technews.test`. Mật khẩu nhóm tự giữ, **không ghi vào repo/chat**.
4. Chạy `03_seed.sql`. Kết quả mong đợi ở bảng cuối:
   categories 7 · articles 9 · public_articles 6 · profiles 3 · feedback 1.
5. Chạy lại bất kỳ file 01/02/03 nào cũng không lỗi và không nhân đôi dữ liệu.

`00_reset.sql` **xóa sạch** dữ liệu TechNews — chỉ chạy khi cả nhóm đồng ý.

## Lấy key cho Backend
Project Settings → API: `Project URL`, `anon key`, `service_role key`.
Chỉ đặt trong `.env.local` của Next.js (đã gitignore). `service_role key` **không bao giờ** được đưa vào App Android hay Website.

## Thử trên Postgres local (không cần Supabase)
```bash
createdb tn
psql -d tn -f test-local/supabase_stub.sql      # mô phỏng auth.users, auth.uid(), role anon/authenticated
psql -d tn -c "insert into auth.users(email) values ('admin@technews.test'),('sv1@technews.test'),('sv2@technews.test')"
psql -d tn -f 01_schema.sql -f 02_rls.sql -f 03_seed.sql
psql -d tn -f test-local/kiem_thu.sql           # mong đợi: so_pass = tong = 36
```
