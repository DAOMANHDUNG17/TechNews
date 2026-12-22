# frontend/moduleA — FRONTEND, của Dũng
Giao diện Website Admin của Dũng: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleA, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleB, moduleC, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.

## Chức năng

| Thư mục | Task | File | API dùng |
|---|---|---|---|
| `danh-muc/` | W08 (A05) | `TrangDanhMuc.tsx` (trang `/admin/danh-muc`: bảng, Switch Hiện/Ẩn, Xóa có Popconfirm — mờ khi còn bài, BR07), `FormDanhMuc.tsx` (Modal Thêm/Sửa, ô Mã khóa khi Sửa) | `GET`, `POST /api/admin/categories`; `PATCH`, `DELETE /api/admin/categories/:id` (W07) |
| `bang-bai/` | W10 (A06) | `TrangBangBai.tsx` (trang `/admin/bai-viet`: bảng bài, phân trang phía máy chủ, bộ lọc + trang giữ trên URL `?q&category_id&status&page&limit`), `BoLocBai.tsx` (ô tìm tiêu đề, chọn danh mục — có danh mục ẩn, chọn trạng thái, Xóa bộ lọc) | `GET /api/admin/articles` (W09), `GET /api/admin/categories` (W07) |
| `thong-ke/` | W12 (A04, A09) | `TrangThongKe.tsx` (trang `/admin` — Bảng điều khiển: chào Admin, 6 thẻ số liệu bấm sang trang đã lọc sẵn, Card số bài theo danh mục có tỉ lệ + dòng Tổng; Skeleton lúc tải đầu, Alert + Thử lại khi lỗi, Làm mới giữ số cũ), `TheThongKe.tsx` (1 thẻ: icon trong ô tròn, số lớn, dòng phụ; cả thẻ là Link), `KhoiTuongTac.tsx` (GĐ2-BL-FE, R25: 2 thẻ "Đọc nhiều 7 ngày qua" và "Được thích nhiều nhất", top 5; tự tải, lỗi chỉ hiện trong thẻ, bấm Làm mới thì tải lại) | `GET /api/admin/stats` (W11), `GET /api/admin/stats/interactions` |
| `video-ngan/` | VIDEO-FE | `TrangVideo.tsx` (trang `/admin/video`: form dán link YouTube + tiêu đề tùy chọn, lỗi 400/409 hiện dưới ô link; bảng có ảnh bìa YouTube bấm mở video, sửa tiêu đề tại chỗ, Switch Hiện/Ẩn, Xóa có Popconfirm; bảng tự chia 20 dòng/trang). `BinhLuanVideo.tsx` (VIDEO-FE2): bấm số ở cột Bình luận → Drawer bình luận của video, 20 dòng/trang phía máy chủ, Tag Đang hiện / Đã ẩn / Tự ẩn · <từ>, nút Ẩn / Hiện lại; đóng Drawer thì tải lại bảng | `GET`, `POST /api/admin/videos`; `PATCH`, `DELETE /api/admin/videos/:id` (VIDEO-BE1); `GET /api/admin/videos/:id/comments`, `PATCH /api/admin/video-comments/:id/status` (VIDEO-BE2) |
