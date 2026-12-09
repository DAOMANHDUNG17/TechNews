# backend/moduleB — BACKEND, của Thịnh
Code API của Thịnh: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleB, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleA, moduleC, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.

## Tài liệu API (Swagger)
Thêm API mới → mô tả trong `backend/moduleB/openapi.ts` (cùng commit với code API), xem tại http://localhost:8000/api-docs.
Chỉ mô tả API đã có code; chưa có trên `/api-docs` thì task chưa PASS.

## Chức năng

| Thư mục | Task | API | Ghi chú |
|---|---|---|---|
| `chi-tiet-bai/` | W14 (B09) | `GET /api/articles/:id` | Không cần đăng nhập, cho App Android (màn chi tiết). Chỉ đọc view `public_articles` (BR05); bài nháp/ẩn/thuộc danh mục ẩn/không tồn tại → 404 `NOT_FOUND`; `id` không phải số nguyên dương → 400. |
