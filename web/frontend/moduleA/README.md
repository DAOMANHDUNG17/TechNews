# frontend/moduleA — FRONTEND, của Dũng
Giao diện Website Admin của Dũng: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleA, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleB, moduleC, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.

## Chức năng

| Thư mục | Task | File | API dùng |
|---|---|---|---|
| `danh-muc/` | W08 (A05) | `TrangDanhMuc.tsx` (trang `/admin/danh-muc`: bảng, Switch Hiện/Ẩn, Xóa có Popconfirm — mờ khi còn bài, BR07), `FormDanhMuc.tsx` (Modal Thêm/Sửa, ô Mã khóa khi Sửa) | `GET`, `POST /api/admin/categories`; `PATCH`, `DELETE /api/admin/categories/:id` (W07) |
| `bang-bai/` | W10 (A06) | `TrangBangBai.tsx` (trang `/admin/bai-viet`: bảng bài, phân trang phía máy chủ, bộ lọc + trang giữ trên URL `?q&category_id&status&page&limit`), `BoLocBai.tsx` (ô tìm tiêu đề, chọn danh mục — có danh mục ẩn, chọn trạng thái, Xóa bộ lọc) | `GET /api/admin/articles` (W09), `GET /api/admin/categories` (W07) |
