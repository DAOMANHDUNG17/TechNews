# Bước 5–6 — Báo cáo kiểm thử

| Mã test | Yêu cầu (R..) | Môi trường (mock/local/QA/cloud) | Các bước | Kết quả mong đợi | Kết quả thực tế | Minh chứng (ảnh/log) | Trạng thái |
|---|---|---|---|---|---|---|---|
| TC01 | R01 | local |  |  |  | [chèn ảnh] |  |
| DB-LOCAL-01 | BR01–BR16, RLS | local (Postgres 16 mô phỏng Supabase, KHÔNG phải Supabase cloud) | Chạy 00→01→02→03 hai lần, rồi `database/test-local/kiem_thu.sql` | 36/36 ca PASS, seed không nhân đôi | 36/36 PASS (03/12/2026) | Log trong mô tả PR | PASS (local) |
| DB-CLOUD-01 | BR01–BR16, RLS | cloud (Supabase chung) | Chạy 01→02→tạo 3 user→03 trên Supabase | Bảng kiểm tra cuối đúng số lượng | Chưa chạy | [chèn ảnh SQL Editor] | BLOCKED (chờ duyệt) |

> Chỉ ghi PASS khi có minh chứng. Thiếu ảnh thì ghi rõ vị trí cần bổ sung.
