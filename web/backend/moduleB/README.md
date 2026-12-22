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
| `quan-ly-bai/` | W15 (B08) | `POST /api/admin/articles`, `GET/PATCH /api/admin/articles/:id` | Chỉ Admin. Bài mới luôn `draft` (BR01); không nhận `status` (đổi trạng thái là W17-BE); `created_by`/`updated_by` lấy từ token (BR18). Link ảnh/nguồn phải `https://`; `extra_category_ids` = danh mục phụ (gửi = thay toàn bộ, lưu ở bảng `article_categories`); danh mục không tồn tại → 404; bài published/hidden phải giữ đủ ô bắt buộc (BR03). `kiem-tra.ts` (`kiemTraDuLieuBai`, `layTruongConThieu`) dùng lại ở W17-BE. |
| `anh-bai/` | Q6 | `POST /api/admin/article-images` | Chỉ Admin. `multipart/form-data`, ô `file`: JPG/PNG/WebP (nhận dạng theo byte đầu), tối đa 4 MB → 201 `{ url }`. Lưu vào kho công khai `anh-bai-viet` của Supabase Storage (tự tạo ở lần tải đầu tiên), tên ngẫu nhiên. Link gắn vào bài qua `image_url`; ảnh đã đổi/xóa khỏi bài vẫn còn trong kho. |
| `trang-thai-bai/` | W17-BE (B06) | `POST /api/admin/articles/:id/status` | Chỉ Admin. Body `{ status }`. Luồng BR02 (Nháp → Đã xuất bản → Đã ẩn → Đã xuất bản / Nháp); trùng hoặc sai luồng → 409 `INVALID_STATE`; xuất bản thiếu trường → 400 "Chưa đủ thông tin để xuất bản: <nhãn>, ..." (dùng `layTruongConThieu` của `quan-ly-bai/`); danh mục ẩn → 409 câu của trigger (BR03). `published_at` do trigger giữ (BR04), `updated_by` từ token (BR18). |
| `bai-da-luu/` | W18 (B09) | `GET/POST /api/me/favorites`, `GET/DELETE /api/me/favorites/:articleId` | Cho App Android, cần đăng nhập (student/admin; khóa → 403). `user_id` từ token, mọi truy vấn `favorites` có `.eq("user_id", ...)` (BR18). Danh sách chỉ gồm bài còn trong `public_articles`, lưu mới nhất trước; bài bị ẩn không hiện nhưng bản lưu vẫn giữ (BR10). Lưu bài không công khai → 404; lưu trùng → 409 `DUPLICATE` (khóa chính, BR09); bỏ lưu bài chưa lưu → 404. |
| `ty-gia/` | GĐ2-TI (BR20) | `GET /api/utilities/exchange-rates` | Công khai, cho App. Tỷ giá tham khảo 8 ngoại tệ từ ExchangeRate-API (`layJsonNgoai`, shared), lấy lại tối đa 1 lần/giờ hoặc khi database thiếu dòng; upsert vào `exchange_rates` (trigger `keep_prev_rate` giữ giá trước, không gửi `prev_rate_vnd`) rồi đọc lại database. `change_percent` so với giá trước, null nếu chưa có. Nguồn lỗi: database còn tỷ giá → trả tỷ giá cũ; trống → 502. |
| `thich-bai/` | GĐ2-LK (R21, BR26, BR27, BR34) | `GET /api/articles/:id/likes`, `POST /api/me/likes`, `DELETE /api/me/likes/:articleId` | Cho App. GET không bắt buộc token (`layNguoiDung`): khách hoặc token sai → `liked: false`, không 401. POST/DELETE cần đăng nhập, `user_id` từ token. Chỉ thích bài công khai; thích trùng → 409 (khóa chính). Bỏ thích được cả bài đã ẩn; chưa thích → 404. `like_count` đếm lại sau mỗi lần ghi. |
