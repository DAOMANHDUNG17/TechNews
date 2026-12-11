# backend/moduleA — BACKEND, của Dũng
Code API của Dũng: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleA, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleB, moduleC, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.

## Tài liệu API (Swagger)
Thêm API mới → mô tả trong `backend/moduleA/openapi.ts` (cùng commit với code API), xem tại http://localhost:8000/api-docs.
Chỉ mô tả API đã có code; chưa có trên `/api-docs` thì task chưa PASS.

## Chức năng

| Thư mục | Task | API | Ghi chú |
|---|---|---|---|
| `tin-cong-khai/` | W06 (A08) | `GET /api/categories`, `GET /api/articles?category&q&page&limit` | Không cần đăng nhập, cho App Android. Chỉ đọc view `public_articles` và danh mục `is_visible` (BR05); trang vượt quá (PGRST103) → `data: []`, `total` đếm lại đúng. |
| `danh-muc/` | W07 (A05) | `GET`, `POST /api/admin/categories`; `PATCH`, `DELETE /api/admin/categories/:id` | Chỉ Admin (`yeuCauAdmin`). GET gồm cả danh mục ẩn + `article_count` (truy vấn nhúng `articles(count)`, đếm mọi trạng thái bài). Không đổi `code`; trùng mã/tên → 409 (BR08); ẩn danh mục không đụng tới bài (BR06); còn bài → không xóa, 409 (BR07). |
| `bang-bai/` | W09 (A06) | `GET /api/admin/articles?status&category_id&q&page&limit` | Chỉ Admin. Đọc bảng `articles` (cả nháp/ẩn) + `categories(name)` → `category_name`; không trả `content`. `q` chỉ tìm trong `title`; sắp `updated_at` giảm rồi `id` giảm; trang vượt quá → `data: []`, `total` đếm lại. POST/chi tiết/đổi trạng thái bài là moduleB (W15, W17). |
| `thong-ke/` | W11 (A09) | `GET /api/admin/stats` | Chỉ Admin. 6 số tổng đọc 1 lần từ view `admin_stats` (client quản trị; `open_feedback` = `new` + `in_progress`), `articles_by_category` dùng lại `layTatCaDanhMuc()` của `danh-muc/` (mọi danh mục kể cả ẩn / 0 bài, cùng thứ tự trang Danh mục). 2 lần đọc chạy song song; mọi số đổi sang `number`. |
