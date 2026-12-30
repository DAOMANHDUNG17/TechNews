# Database TechNews 2 (Supabase)

Thiết kế chi tiết: `docs/design.md`. Quy tắc nghiệp vụ: `docs/spec.md` (BR01–BR18). Giai đoạn 2: `docs/giai-doan-2.md` (BR19–BR34).

## Cài lên project Supabase chung (chỉ 1 người làm, sau khi nhóm duyệt)
1. Supabase Dashboard → **SQL Editor** → New query → dán nội dung `01_schema.sql` → Run.
   Kết quả mong đợi: `Success. No rows returned`.
2. Làm tương tự với `02_rls.sql`.
3. **Authentication → Users → Add user** (tick *Auto Confirm User*), tạo 3 tài khoản:
   `admin@technews.test`, `sv1@technews.test`, `sv2@technews.test`. Mật khẩu nhóm tự giữ, **không ghi vào repo/chat**.
4. Chạy `03_seed.sql`. Kết quả mong đợi ở bảng cuối:
   categories 7 · articles 9 · public_articles 6 · profiles 3 · feedback 1.
5. Chạy lại bất kỳ file 01/02/03 nào cũng không lỗi và không nhân đôi dữ liệu.

## Giai đoạn 2 (Tiện ích + Tương tác) – chạy thêm, không đụng bảng cũ
6. Chạy `04_giai_doan_2.sql` → `Success. No rows returned`. Thêm 6 bảng: `gold_prices`, `gold_price_history`, `exchange_rates`, `reading_history`, `article_likes`, `comments`.
7. Chạy `05_seed_giai_doan_2.sql` → bảng cuối: gold_prices 3 · gold_price_history 4 · exchange_rates 0 · reading_history 0 · article_likes 0 · comments 0.
   Giá vàng trong file seed là **số mẫu**, Admin sửa lại trên Web khi demo.
8. Chạy lại 04/05 không lỗi, không nhân đôi.

## 1 bài nhiều danh mục – chạy thêm, không xóa và không sửa dữ liệu cũ
9. Chạy `06_nhieu_danh_muc.sql` → bảng cuối: `so_bai` = `so_bai_co_danh_muc_chinh`.
   Thêm bảng `article_categories`, hàm `set_extra_categories`, 2 cột `categories`, `category_codes` ở cuối view `public_articles`.
   `articles.category_id` giữ nguyên, là danh mục **chính**; dòng còn lại trong `article_categories` là danh mục **phụ**.
10. Chạy lại 06 không lỗi. Sau 06 **không chạy lại 01** (báo `cannot drop columns from view`, không mất dữ liệu).

## Giá vàng tự cập nhật – chạy thêm, không sửa giá đang có
11. Chạy `07_gia_vang_tu_dong.sql` → bảng cuối: `so_loai_tu_dong` 4 · `so_loai_nhap_tay` 1 (với dữ liệu mẫu). Thêm cột `gold_prices.source_code` và 2 loại vàng DOJI, PNJ. Chạy lại không lỗi, không nhân đôi.

## Tự lọc bình luận bằng từ cấm – chạy thêm, không xóa bình luận nào
12. Chạy `08_loc_tu_cam.sql` → bảng cuối: `so_tu_cam` 17 (lần đầu) · `cho_duyet` 0. Thêm bảng `banned_words`, 2 cột `comments.auto_hidden`, `comments.blocked_word`, hàm `chuan_hoa_binh_luan`, `tim_tu_cam`.
    Bình luận mới không còn chờ duyệt: sạch → `approved`, có từ cấm → `hidden`. Bình luận cũ đang `pending` được lọc 1 lần khi chạy file này.
13. Chạy lại 08 không lỗi (từ mẫu đã xóa sẽ được thêm lại). Nếu chạy lại **04** thì phải chạy lại **08** ngay sau đó, vì 04 đưa trigger bình luận về bản chờ duyệt.

## Hồ sơ mở rộng – chạy thêm sau 08, không sửa dữ liệu cũ
14. Chạy `09_ho_so_mo_rong.sql` → bảng cuối: `so_cot_moi` 3. Thêm 3 cột (cho phép null) vào `profiles`: `phone` (10 số, bắt đầu bằng 0), `gender` (`male`/`female`/`other`), `location` (1–100 ký tự). Chạy lại không lỗi.

## Video ngắn – chạy thêm sau 09, không sửa bảng cũ
15. Chạy `12_video_ngan.sql` → bảng cuối: `so_bang` 3 · `rls_bat` 3 · `so_video` 0 (lần đầu). Thêm bảng `short_videos` (mã video YouTube 11 ký tự, tiêu đề, tên kênh; không chứa file video), `short_video_likes`, `short_video_comments` (tự lọc từ cấm bằng `tim_tu_cam` của 08), view `short_video_list` (kèm `like_count`, `comment_count`). Chạy lại không lỗi. Số 10, 11 là file dọn dữ liệu, không nằm trong repo.

## Hiểu nhanh và hỏi AI – chạy thêm sau 12, không sửa dữ liệu cũ
16. Chạy `13_hieu_nhanh.sql`. Thêm bảng `article_quick_points` (3 ý chính Admin đã duyệt của mỗi bài; sửa bài thì hàm `mark_quick_points_outdated` tự đặt `is_outdated = true`), bảng `ai_question_usage` (số câu hỏi AI mỗi người mỗi ngày) và 2 hàm `use_ai_question`, `refund_ai_question`.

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
psql -d tn -f 04_giai_doan_2.sql -f 05_seed_giai_doan_2.sql
psql -d tn -f test-local/kiem_thu_gd2.sql       # mong đợi: so_pass = tong = 44
psql -d tn -f 06_nhieu_danh_muc.sql
psql -d tn -f test-local/kiem_thu_nhieu_danh_muc.sql   # mong đợi: so_pass = tong = 23
psql -d tn -f 07_gia_vang_tu_dong.sql           # mong đợi: 4 tự động, 1 nhập tay
psql -d tn -f 08_loc_tu_cam.sql                 # mong đợi: 17 từ cấm, 0 chờ duyệt
psql -d tn -f test-local/kiem_thu_loc_tu_cam.sql       # mong đợi: so_pass = tong = 30
psql -d tn -f 09_ho_so_mo_rong.sql              # mong đợi: so_cot_moi = 3
```
