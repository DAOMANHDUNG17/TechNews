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
| `quan-ly-bai/` | W15 (B08) | `POST /api/admin/articles`, `GET/PATCH /api/admin/articles/:id` | Chỉ Admin. Bài mới luôn `draft` (BR01); không nhận `status` (đổi trạng thái là W17-BE); `created_by`/`updated_by` lấy từ token (BR18). Link ảnh/nguồn phải `https://`; `category_id` không tồn tại → 404; bài published/hidden phải giữ đủ ô bắt buộc (BR03). `kiem-tra.ts` (`kiemTraDuLieuBai`, `layTruongConThieu`) dùng lại ở W17-BE. |
| `trang-thai-bai/` | W17-BE (B06) | `POST /api/admin/articles/:id/status` | Chỉ Admin. Body `{ status }`. Luồng BR02 (Nháp → Đã xuất bản → Đã ẩn → Đã xuất bản / Nháp); trùng hoặc sai luồng → 409 `INVALID_STATE`; xuất bản thiếu trường → 400 "Chưa đủ thông tin để xuất bản: <nhãn>, ..." (dùng `layTruongConThieu` của `quan-ly-bai/`); danh mục ẩn → 409 câu của trigger (BR03). `published_at` do trigger giữ (BR04), `updated_by` từ token (BR18). |
