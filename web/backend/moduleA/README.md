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
