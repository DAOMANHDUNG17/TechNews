# frontend/moduleB — FRONTEND, của Thịnh
Giao diện Website Admin của Thịnh: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleB, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleA, moduleC, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.

## Chức năng

| Thư mục | Task | Trang | API dùng | Ghi chú |
|---|---|---|---|---|
| `soan-bai/` | W16 (B04, B05) | `/admin/bai-viet/moi`, `/admin/bai-viet/[id]` | `POST /api/admin/articles`, `GET/PATCH /api/admin/articles/:id` (W15), `GET /api/admin/categories` (W07) | `TrangSoanBai.tsx` (trang Viết bài mới / Sửa bài, Lưu nháp, Quay lại, cảnh báo rời trang chưa lưu), `FormBaiViet.tsx` (8 ô, kiểm tra giống W15, ảnh xem thử), `XemTruocBai.tsx` (Drawer xem trước, hiện chữ thường — không dùng HTML). Nút đổi trạng thái `NutTrangThai.tsx` là W17-FE (chỗ trống có chú thích trong `TrangSoanBai.tsx`). |
