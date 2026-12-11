# frontend/moduleB — FRONTEND, của Thịnh
Giao diện Website Admin của Thịnh: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleB, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleA, moduleC, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.

## Chức năng

| Thư mục | Task | Trang | API dùng | Ghi chú |
|---|---|---|---|---|
| `soan-bai/` | W16 (B04, B05), W17-FE (B06) | `/admin/bai-viet/moi`, `/admin/bai-viet/[id]` | `POST /api/admin/articles`, `GET/PATCH /api/admin/articles/:id` (W15), `POST /api/admin/articles/:id/status` (W17-BE), `GET /api/admin/categories` (W07) | `TrangSoanBai.tsx` (trang Viết bài mới / Sửa bài, Lưu nháp, Quay lại, cảnh báo rời trang chưa lưu), `FormBaiViet.tsx` (8 ô, kiểm tra giống W15, ảnh xem thử), `XemTruocBai.tsx` (Drawer xem trước, hiện chữ thường — không dùng HTML), `NutTrangThai.tsx` (W17-FE, B06: Xuất bản / Ẩn bài / Hiện lại / Đưa về nháp qua `POST /api/admin/articles/:id/status` của W17-BE; chỉ hiện nút hợp lệ BR02, khóa khi còn thay đổi chưa lưu, thiếu trường thì tô đỏ ô thiếu). |
