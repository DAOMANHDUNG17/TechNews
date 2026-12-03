# Nhật ký tiến độ

| Ngày | Bước | Việc | Minh chứng | Trạng thái | Chưa xác minh | Bước tiếp theo |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |
| 03/12/2026 | Bước 1–2 | intent.md + spec.md | Dũng duyệt trong thread | PASS | Đề bài gốc của thầy chưa đối chiếu | Bước 3 |
| 03/12/2026 | Bước 3 | Schema DB + RLS + seed (database/) | 36/36 ca test local | PARTIAL | Chưa chạy trên Supabase cloud; chưa có API contract | Duyệt schema → chạy cloud → API contract |
| 03/12/2026 | Bước 3 | Chạy schema + seed lên Supabase chung | DB-CLOUD-01: 7·9·6·3·1 | PASS | Trigger/RLS chưa thử trên cloud (DB-CLOUD-02) | API contract |
| 03/12/2026 | Bước 4 | tasks.md Website Admin + API (W01–W23) | PR #6; Dũng duyệt trong thread | PASS | PR #4, #6 chưa merge; Thịnh, Khánh chưa xác nhận | Merge #4, #6 → giao W01 cho Claude Code |
