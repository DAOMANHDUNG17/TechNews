# Bước 5–6 — Báo cáo kiểm thử

| Mã test | Yêu cầu (R..) | Môi trường (mock/local/QA/cloud) | Các bước | Kết quả mong đợi | Kết quả thực tế | Minh chứng (ảnh/log) | Trạng thái |
|---|---|---|---|---|---|---|---|
| TC01 | R01 | local |  |  |  | [chèn ảnh] |  |
| DB-LOCAL-01 | BR01–BR16, RLS | local (Postgres 16 mô phỏng Supabase, KHÔNG phải Supabase cloud) | Chạy 00→01→02→03 hai lần, rồi `database/test-local/kiem_thu.sql` | 36/36 ca PASS, seed không nhân đôi | 36/36 PASS (03/12/2026) | Log trong mô tả PR | PASS (local) |
| DB-CLOUD-01 | Cài đặt DB + seed | cloud (Supabase chung) | Chạy 01 → 02 → tạo 3 user Auth → 03 trong SQL Editor | categories 7 · articles 9 · public_articles 6 · profiles 3 · feedback 1 | 7 · 9 · 6 · 3 · 1 (Dũng chạy 03/12/2026) | Bảng kết quả Dũng gửi trong thread dự án 03/12/2026; [chèn ảnh SQL Editor khi làm báo cáo] | PASS |
| DB-CLOUD-02 | BR01–BR16, RLS | cloud (Supabase chung) | Thử lại các ca của kiem_thu.sql trên cloud (hoặc qua API ở Bước 5) | Như DB-LOCAL-01 | Chưa chạy | — | Chưa chạy |

> Chỉ ghi PASS khi có minh chứng. Thiếu ảnh thì ghi rõ vị trí cần bổ sung.
