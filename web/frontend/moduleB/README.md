# frontend/moduleB — FRONTEND, của Thịnh
Giao diện Website Admin của Thịnh: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleB, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleA, moduleC, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.

## Chức năng

| Thư mục | Task | Trang | API dùng | Ghi chú |
|---|---|---|---|---|
| `soan-bai/` | W16 (B04, B05), W17-FE (B06) | `/admin/bai-viet/moi`, `/admin/bai-viet/[id]` | `POST /api/admin/articles`, `GET/PATCH /api/admin/articles/:id` (W15), `POST /api/admin/articles/:id/status` (W17-BE), `GET /api/admin/categories` (W07), `POST /api/admin/article-images`, `GET/PUT/DELETE /api/admin/articles/:id/quick-points`, `POST .../quick-points/generate` | `TrangSoanBai.tsx` (trang Viết bài mới / Sửa bài, Lưu nháp, Quay lại, cảnh báo rời trang chưa lưu), `FormBaiViet.tsx` (9 ô, gồm 1 danh mục chính + nhiều danh mục phụ, kiểm tra giống W15), `OTaiAnh.tsx` + `nen-anh.ts` (chọn/kéo thả ảnh, thu nhỏ còn tối đa 1600px dạng WebP rồi tải lên), `XemTruocBai.tsx` (Drawer xem trước, hiện chữ thường — không dùng HTML), `NutTrangThai.tsx` (W17-FE, B06: Xuất bản / Ẩn bài / Hiện lại / Đưa về nháp qua `POST /api/admin/articles/:id/status` của W17-BE; chỉ hiện nút hợp lệ BR02, khóa khi còn thay đổi chưa lưu, thiếu trường thì tô đỏ ô thiếu), `KhoiHieuNhanh.tsx` (chỉ ở trang Sửa: AI viết nháp 3 ý chính, Admin sửa rồi Duyệt và lưu thì App mới hiện; 3 ô nằm ngoài dữ liệu form, khóa khi bài còn thay đổi chưa lưu, sửa bài sau khi duyệt thì phải duyệt lại). |
