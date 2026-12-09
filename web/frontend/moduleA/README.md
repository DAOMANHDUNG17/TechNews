# frontend/moduleA — FRONTEND, của Dũng
Giao diện Website Admin của Dũng: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleA, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleB, moduleC, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.

## Chức năng

| Thư mục | Task | File | API dùng |
|---|---|---|---|
| `danh-muc/` | W08 (A05) | `TrangDanhMuc.tsx` (trang `/admin/danh-muc`: bảng, Switch Hiện/Ẩn, Xóa có Popconfirm — mờ khi còn bài, BR07), `FormDanhMuc.tsx` (Modal Thêm/Sửa, ô Mã khóa khi Sửa) | `GET`, `POST /api/admin/categories`; `PATCH`, `DELETE /api/admin/categories/:id` (W07) |
