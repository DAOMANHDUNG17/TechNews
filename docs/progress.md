# Nhật ký tiến độ

| Ngày | Bước | Việc | Minh chứng | Trạng thái | Chưa xác minh | Bước tiếp theo |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |
| 03/12/2026 | Bước 1–2 | intent.md + spec.md | Dũng duyệt trong thread | PASS | Đề bài gốc của thầy chưa đối chiếu | Bước 3 |
| 03/12/2026 | Bước 3 | Schema DB + RLS + seed (database/) | 36/36 ca test local | PARTIAL | Chưa chạy trên Supabase cloud; chưa có API contract | Duyệt schema → chạy cloud → API contract |
| 03/12/2026 | Bước 3 | Chạy schema + seed lên Supabase chung | DB-CLOUD-01: 7·9·6·3·1 | PASS | Trigger/RLS chưa thử trên cloud (DB-CLOUD-02) | API contract |
| 03/12/2026 | Bước 4 | tasks.md Website Admin + API (W01–W23) | PR #6; Dũng duyệt trong thread | PASS | PR #4, #6 chưa merge; Thịnh, Khánh chưa xác nhận | Merge #4, #6 → giao W01 cho Claude Code |
| 03/12/2026 | Bước 5 | W01 khởi tạo project web | commit "W01: khởi tạo project web…" trên dev/dung (hash ở `git log`); test-report W01-1..9 | PASS | Chưa xem bằng mắt trên trình duyệt thật (mới chụp Edge headless); chưa chạy trên máy Thịnh, Khánh | W02, W04 |
| 03/12/2026 | Bước 5 | W01b chạy web ở cổng 8000 | commit "W01b: chạy web ở cổng 8000" trên dev/dung; test-report W01b-1..2 | PASS | `npm run start -p 8000` chưa chạy thử; `docs/tasks.md` (W01 acceptance) vẫn ghi 3000, chưa sửa vì là tài liệu đã duyệt | W02 |
| 03/12/2026 | Bước 5 | W02 nền backend dùng chung | commit "W02: nền backend dùng chung…" trên dev/dung; test-report W02-1..9 | PASS | `Lay-Token` chưa chạy thật (cần W03, sẽ nhận 404); `goi-api.ps1` chưa chạy trên PowerShell 7 (máy chưa cài); `doiLoiDatabase` mới thử qua code, chưa gặp lỗi DB thật | W02b (Swagger), W03 (Khánh), W06 |
| 11/12/2026 | Bước 5 | Tổng kết: xong Website Admin + API W01–W23 | PR #3, #8, #9, #10, #11 | PASS | — | App giai đoạn 1 |
| 12–15/12/2026 | Bước 5 | Tổng kết: xong App giai đoạn 1 (Module A, B, C) | PR #12, #13, #14, #15, #17 | PASS | — | Giai đoạn 2 |
| 18–21/12/2026 | Bước 2–5 | Tổng kết: giai đoạn 2 (`docs/giai-doan-2.md` duyệt 18/12; database 04–09; API, Web, App Tiện ích + Tương tác; các thay đổi sau khi duyệt) | PR #16, #18–#26 | PASS | — | Deploy |
| 22/12/2026 | Bước 5 | Tổng kết: deploy Web + API lên Vercel, App gọi API Vercel; đổi ô Game thành Cài đặt; dọn dữ liệu thử | PR #27, #28, #29, #30 | PASS | Còn 2 tài khoản thử cũ (`@technews.test`) trong database; link tải APK cần GitHub Release có file `TechNews.apk` | Nộp bài |
