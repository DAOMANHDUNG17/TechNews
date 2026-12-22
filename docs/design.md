# Bước 3 — Thiết kế (Design) — TechNews

> Trạng thái: phần **Database** đã merge (PR #2) và đã chạy trên Supabase chung (DB-CLOUD-01 PASS, 03/12/2026).
> Phần **API / data contract**: **ĐÃ DUYỆT** (Dũng, 03/12/2026).
> Dựa trên: docs/intent.md, docs/spec.md (đã duyệt 03/12/2026).

## Kiến trúc
- App Android (Java + XML) ──HTTP/JSON──▶ **API Next.js** ──▶ **Supabase (Postgres + Auth)**
- Website Admin (TypeScript + Ant Design) ──HTTP/JSON──▶ cùng API Next.js
- Đăng nhập: **Supabase Auth** (email + mật khẩu). App/Web nhận access token, gửi kèm header `Authorization: Bearer <token>` cho API.
- API Next.js: xác minh token với Supabase → đọc `profiles.role`, `profiles.status` → trả 401/403 nếu sai quyền → truy vấn database bằng **service_role key (chỉ ở máy chủ)**.
- RLS bật trên mọi bảng như **lớp bảo vệ thứ 2**: nếu ai đó cầm anon key gọi thẳng Supabase cũng chỉ đọc được bài công khai.
- Triển khai: Supabase cloud, **1 project chung** cho cả nhóm. API + Website Admin (Next.js) deploy trên **Vercel** (`https://tech-news-inky.vercel.app`), tự deploy từ nhánh `main`.

## Sơ đồ quan hệ (ERD)
```
auth.users 1──1 profiles 1──n articles (created_by)
                   │  └──n favorites n──1 articles n──1 categories
                   └──n feedback n──0..1 articles (báo link lỗi)
```

## Database schema
| Bảng | Cột chính | Khóa / ràng buộc |
|---|---|---|
| `profiles` (TV3) | `id` uuid, `email`, `full_name`, `role`, `status`, `created_at`, `updated_at` | PK `id` = FK `auth.users.id` (xóa user → xóa hồ sơ); `role` ∈ {student, admin}, mặc định student; `status` ∈ {active, locked}; email duy nhất (không phân biệt hoa/thường). Tự tạo khi có user mới (trigger) |
| `categories` (TV1) | `id` bigint, `code`, `name`, `description`, `sort_order`, `is_visible`, `created_at`, `updated_at` | `code` dạng `lap-trinh` (chữ thường, số, gạch nối, ≤50); `code`, `name` duy nhất không phân biệt hoa/thường; `name` 1–50 ký tự |
| `articles` (TV2) | `id` bigint, `title`, `category_id`, `image_url`, `summary`, `content`, `student_note`, `source_name`, `source_url`, `status`, `published_at`, `created_by`, `updated_by`, `created_at`, `updated_at` | FK `category_id` → categories (**RESTRICT**: không xóa danh mục có bài); FK `created_by` → profiles; `status` ∈ {draft, published, hidden}; link ảnh/nguồn phải `https://`; bài khác draft phải đủ summary, content, source_name, source_url |
| `favorites` (TV2) | `user_id`, `article_id`, `created_at` | **PK (user_id, article_id)** → chặn lưu trùng; xóa user/bài → xóa bản lưu |
| `feedback` (TV3) | `id` bigint, `user_id`, `type`, `title`, `content`, `article_id`, `status`, `admin_reply`, `replied_by`, `replied_at`, `created_at`, `updated_at` | `type` ∈ {suggestion, app_bug, topic_request, broken_link}; broken_link bắt buộc `article_id`; `status` ∈ {new, in_progress, resolved}; title 1–150, content 10–2000 ký tự |

> Ghi chú (21/12): từ ngày này 1 bài có thể thuộc nhiều danh mục qua bảng `article_categories`; `articles.category_id` là danh mục chính. Xem `docs/giai-doan-2.md`, mục "Thay đổi sau khi duyệt".

**View**
| View | Dùng cho | Nội dung |
|---|---|---|
| `public_articles` | API công khai (A08, B09), danh sách đã lưu | Bài `published` + danh mục `is_visible`, kèm `category_code`, `category_name`. API công khai **chỉ đọc view này** |
| `admin_stats` | Dashboard (A04, A09) | Tổng bài, số published/draft/hidden, số danh mục, số phản hồi chưa xử lý. Chỉ service_role đọc được |

**Trigger nghiệp vụ (database tự chặn, API không cần viết lại)**
| Trigger | Quy tắc |
|---|---|
| `trg_articles_status` | BR01 bài mới phải draft; BR02 chỉ cho Draft→Published, Published→Hidden, Hidden→Published, Hidden→Draft; BR03 không xuất bản vào danh mục ẩn; BR04 giữ `published_at` lần đầu |
| `trg_feedback_check` | BR14 luồng trạng thái; BR15 không sửa nội dung đã gửi, trả lời phải có `replied_by`, tự ghi `replied_at`; BR16 chặn gửi trùng nội dung trong 1 phút |
| `trg_auth_user_created` | BR11 user mới đăng ký → tự tạo `profiles` với role student |
| `trg_*_updated_at` | Tự cập nhật `updated_at` |

**Quy tắc để ở API (database không biết ai đang thao tác khi dùng service_role)**
- BR12: tài khoản `locked` → API trả 403 cho mọi API riêng tư.
- BR17/BR18: kiểm tra role admin; lấy `user_id` từ token, không lấy từ body.
- R13: Admin không tự khóa chính mình; không có API đổi `role`.
- BR10: danh sách đã lưu = `favorites` JOIN `public_articles`.

## RLS (lớp bảo vệ thứ 2)
| Bảng | Khách (anon) | Student (authenticated) | Admin |
|---|---|---|---|
| profiles | — | Đọc hồ sơ của mình | Toàn quyền |
| categories | Đọc danh mục hiển thị | Như khách | Toàn quyền |
| articles | Đọc bài công khai (BR05) | Như khách | Toàn quyền |
| favorites | — | Đọc/thêm/xóa của mình (tài khoản active) | — |
| feedback | — | Đọc/gửi của mình (tài khoản active) | Toàn quyền |
| admin_stats | — | — (bị thu quyền) | qua API (service_role) |

## File SQL (thư mục `database/`)
| File | Chạy khi nào | Ghi chú |
|---|---|---|
| `00_reset.sql` | Chỉ khi cả nhóm đồng ý làm lại từ đầu | **Xóa sạch** bảng TechNews (không xóa tài khoản Auth) |
| `01_schema.sql` | Lần đầu và mỗi khi có thay đổi schema đã duyệt | Chạy lại được |
| `02_rls.sql` | Sau 01 | Chạy lại được |
| `03_seed.sql` | Sau khi tạo 3 tài khoản thử trong Dashboard | 7 danh mục (1 ẩn), 9 bài (6 công khai, 1 nháp, 1 ẩn, 1 thuộc danh mục ẩn), 1 phản hồi. Chạy lại không nhân đôi |
| `test-local/` | Chỉ trên Postgres local | Mô phỏng Supabase + 36 ca kiểm thử BR/RLS |

## API / data contract

> Trạng thái: **ĐÃ DUYỆT** (Dũng, 03/12/2026). Database đã chạy trên Supabase chung (DB-CLOUD-01 PASS).

### Quy ước chung (cả 3 người dùng giống nhau)
- Đường dẫn gốc: `/api`. Dữ liệu gửi/nhận: JSON, UTF-8.
- Tên trường JSON **giống tên cột database** (snake_case): `category_id`, `published_at`… Java dùng `@SerializedName("published_at")` nếu muốn đặt tên biến tiếng Việt.
- Ngày giờ: chuỗi ISO 8601 UTC, ví dụ `"2026-12-03T07:50:27Z"`. App/Web tự đổi sang giờ Việt Nam khi hiển thị.
- Đăng nhập: header `Authorization: Bearer <access_token>`.
- Thành công: `{ "data": ... }`. Danh sách có phân trang: `{ "data": [...], "meta": { "page": 1, "limit": 20, "total": 57 } }`.
- Lỗi: `{ "error": { "code": "VALIDATION_ERROR", "message": "Câu tiếng Việt hiển thị được cho người dùng" } }`.
- Phân trang: `?page=1&limit=20`. `page` ≥ 1, mặc định 1. `limit` 1–50, mặc định 20. Trang vượt quá → `data: []`, không lỗi.
- Mã `id` của bài, danh mục, phản hồi là số nguyên (`long` trong Java). Mã người dùng là chuỗi UUID.

### Mã lỗi
| HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Thiếu trường, sai định dạng, sai độ dài, link không phải `https://` |
| 401 | `UNAUTHENTICATED` | Không có token, token sai hoặc hết hạn → App chuyển màn Đăng nhập |
| 403 | `FORBIDDEN` | Đã đăng nhập nhưng không phải Admin |
| 403 | `ACCOUNT_LOCKED` | Tài khoản bị khóa (BR12) |
| 404 | `NOT_FOUND` | Không có, hoặc không được phép thấy (bài nháp/ẩn, phản hồi của người khác) |
| 409 | `DUPLICATE` | Trùng: email, tên/mã danh mục, bài đã lưu, phản hồi gửi lặp (BR16) |
| 409 | `INVALID_STATE` | Đổi trạng thái sai luồng (BR02, BR14), xóa danh mục đang có bài (BR07), Admin tự khóa mình |
| 500 | `INTERNAL_ERROR` | Lỗi không lường trước; không trả chi tiết kỹ thuật ra ngoài |

Ghép lỗi database → API: SQLSTATE `23505` → 409 `DUPLICATE`; `23503` → 409 `INVALID_STATE`; `23514` → 400 `VALIDATION_ERROR`; `P0001` (trigger) → 409 `INVALID_STATE` hoặc `DUPLICATE` (BR16), dùng luôn câu thông báo tiếng Việt của trigger.

### Mẫu dữ liệu dùng chung
`ArticleCard` (danh sách): `id, title, image_url, summary, category_id, category_code, category_name, published_at`
`ArticleDetail` (chi tiết): `ArticleCard` + `content, student_note, source_name, source_url`
`AdminArticle`: mọi cột của bảng `articles` + `category_name`
`Category`: `id, code, name, description, sort_order` (+ `is_visible, article_count` ở API Admin)
`Profile`: `id, email, full_name, role, status, created_at`
`Feedback`: `id, type, title, content, article_id, article_title, status, admin_reply, replied_at, created_at, updated_at` (+ `user_email, user_full_name` ở API Admin)

### 1. Công khai — không cần đăng nhập
| Method | Đường dẫn | Input | Output | Lỗi | Người làm |
|---|---|---|---|---|---|
| GET | `/api/categories` | — | `Category[]` đang hiển thị, theo `sort_order` | — | TV1 (A08) |
| GET | `/api/articles` | `?category=<code>&q=<từ khóa>&page&limit` | `ArticleCard[]` + `meta`, mới nhất trước (`published_at` giảm, rồi `id` giảm) | 400 `limit` sai | TV1 (A08) |
| GET | `/api/articles/:id` | — | `ArticleDetail` | 404 nếu không công khai | TV2 (B09) |

Ghi chú: chỉ đọc view `public_articles` (BR05). `q` bỏ khoảng trắng 2 đầu, rỗng = không lọc, tìm `ILIKE` trong `title` và `summary`, tối đa 100 ký tự. `category` không tồn tại hoặc đang ẩn → `data: []`.

### 2. Tài khoản — TV3 (C08)
| Method | Đường dẫn | Input | Output | Lỗi |
|---|---|---|---|---|
| POST | `/api/auth/register` | `{ email, password, full_name }` | 201 `{ user: Profile }` | 400 (email sai, mật khẩu < 8 ký tự, tên rỗng/> 100), 409 email trùng |
| POST | `/api/auth/login` | `{ email, password }` | `{ access_token, refresh_token, expires_at, user: Profile }` | 400, 401 sai email/mật khẩu, 403 `ACCOUNT_LOCKED` |
| POST | `/api/auth/refresh` | `{ refresh_token }` | như login | 401 |
| POST | `/api/auth/logout` | (token) | 204 | 401 |
| GET | `/api/me` | (token) | `Profile` | 401, 403 locked |
| PATCH | `/api/me` | `{ full_name }` | `Profile` | 400, 401, 403 |

Website Admin dùng chung `/api/auth/login`; nếu `user.role != "admin"` thì Web báo "Tài khoản không có quyền quản trị" và không lưu token. API Admin vẫn tự kiểm tra (BR17).

### 3. Bài đã lưu — TV2 (B09), cần đăng nhập
| Method | Đường dẫn | Input | Output | Lỗi |
|---|---|---|---|---|
| GET | `/api/me/favorites` | `?page&limit` | `ArticleCard[]` + `saved_at`, lưu mới nhất trước; chỉ bài còn công khai (BR10) | 401, 403 |
| GET | `/api/me/favorites/:articleId` | — | `{ saved: true/false }` (để tô biểu tượng lưu ở màn chi tiết) | 401, 403 |
| POST | `/api/me/favorites` | `{ article_id }` | 201 `{ article_id, saved_at }` | 400, 401, 403, 404 bài không công khai, 409 đã lưu |
| DELETE | `/api/me/favorites/:articleId` | — | 204 | 401, 403, 404 chưa lưu |

### 4. Phản hồi của tôi — TV3 (C09), cần đăng nhập
| Method | Đường dẫn | Input | Output | Lỗi |
|---|---|---|---|---|
| POST | `/api/me/feedback` | `{ type, title, content, article_id? }` | 201 `Feedback` | 400 (type sai, title 1–150, content 10–2000, broken_link thiếu article_id), 401, 403, 404 bài không tồn tại, 409 gửi lặp (BR16) |
| GET | `/api/me/feedback` | `?status&page&limit` | `Feedback[]` + `meta`, mới nhất trước | 401, 403 |
| GET | `/api/me/feedback/:id` | — | `Feedback` | 401, 403, 404 (kể cả khi là phản hồi của người khác) |

`type`: `suggestion` (Góp ý), `app_bug` (Báo lỗi ứng dụng), `topic_request` (Đề xuất chủ đề), `broken_link` (Báo link lỗi — TV2 gọi từ màn chi tiết bài).
`status`: `new` (Mới), `in_progress` (Đang xử lý), `resolved` (Đã xử lý).

### 5. Quản trị — chỉ Admin (401 nếu chưa đăng nhập, 403 nếu không phải Admin hoặc bị khóa)
| Method | Đường dẫn | Input | Output | Lỗi riêng | Người làm |
|---|---|---|---|---|---|
| GET | `/api/admin/stats` | — | `{ total_articles, published_articles, draft_articles, hidden_articles, total_categories, open_feedback, articles_by_category: [{category_id, category_name, count}] }` | — | TV1 (A09) |
| GET | `/api/admin/categories` | — | `Category[]` gồm cả danh mục ẩn + `article_count` | — | TV1 (A05) |
| POST | `/api/admin/categories` | `{ code, name, description?, sort_order? }` | 201 `Category` | 400, 409 trùng | TV1 (A05) |
| PATCH | `/api/admin/categories/:id` | `{ name?, description?, sort_order?, is_visible? }` (không đổi `code`) | `Category` | 400, 404, 409 trùng tên | TV1 (A05) |
| DELETE | `/api/admin/categories/:id` | — | 204 | 404, 409 đang có bài (BR07) | TV1 (A05) |
| GET | `/api/admin/articles` | `?status&category_id&q&page&limit` | `AdminArticle[]` (không kèm `content`) + `meta`, sửa gần nhất trước | 400 | TV1 (A06) |
| GET | `/api/admin/articles/:id` | — | `AdminArticle` | 404 | TV2 (B08) |
| POST | `/api/admin/articles` | `{ title, category_id, image_url?, summary?, content?, student_note?, source_name?, source_url? }` | 201 `AdminArticle` (luôn `draft`) | 400, 404 danh mục | TV2 (B08) |
| PATCH | `/api/admin/articles/:id` | như POST, các trường tùy chọn; **không** nhận `status` | `AdminArticle` | 400, 404 | TV2 (B08) |
| POST | `/api/admin/articles/:id/status` | `{ status: "published" \| "hidden" \| "draft" }` | `AdminArticle` | 400 thiếu trường để xuất bản (BR03, trả danh sách trường thiếu), 404, 409 sai luồng / danh mục ẩn | TV2 (B06) |
| GET | `/api/admin/feedback` | `?status&type&page&limit` | `Feedback[]` + `meta`, mới nhất trước | 400 | TV3 (C05) |
| GET | `/api/admin/feedback/:id` | — | `Feedback` | 404 | TV3 (C05) |
| PATCH | `/api/admin/feedback/:id` | `{ status?, admin_reply? }` | `Feedback` | 400 trả lời rỗng, 404, 409 sai luồng (BR14) | TV3 (C09) |
| GET | `/api/admin/users` | `?q&role&status&page&limit` | `Profile[]` + `meta` | 400 | TV3 (C06) |
| PATCH | `/api/admin/users/:id/status` | `{ status: "active" \| "locked" }` | `Profile` | 400, 404, 409 tự khóa mình | TV3 (C06) |

Ghi chú: `updated_by` (bài) và `replied_by` (phản hồi) do máy chủ điền từ token, không nhận từ body (BR18). Không có API xóa bài (BR02) và không có API đổi `role` (BR11).

### Ví dụ
`GET /api/articles?category=ai&page=1&limit=2`
```json
{
  "data": [
    { "id": 1, "title": "Mô hình ngôn ngữ lớn là gì? Giải thích cho sinh viên năm nhất",
      "image_url": null, "summary": "Tổng quan về LLM và cách chúng được huấn luyện.",
      "category_id": 1, "category_code": "ai", "category_name": "Trí tuệ nhân tạo",
      "published_at": "2026-12-03T07:45:00Z" }
  ],
  "meta": { "page": 1, "limit": 2, "total": 1 }
}
```
`POST /api/me/favorites` khi đã lưu rồi → `409`
```json
{ "error": { "code": "DUPLICATE", "message": "Bạn đã lưu bài viết này rồi" } }
```

### Câu hỏi còn mở
| # | Câu hỏi | Đề xuất của Claude |
|---|---|---|
| Q7 | Website Admin nằm chung project Next.js với API (trang `/admin/...`) hay là project riêng? | **ĐÃ CHỐT 03/12 (Dũng):** chung 1 project Next.js với API, dùng chung DB, không cấu hình CORS |
| Q8 | App Android gọi API bằng thư viện nào? | **ĐÃ CHỐT 03/12 (Dũng):** Retrofit + Gson |

## Xử lý lỗi và validate
- Lỗi do trigger trả SQLSTATE `P0001` kèm câu tiếng Việt có mã BR → API trả theo bảng "Mã lỗi" ở mục API (thường là 409).
- Vi phạm UNIQUE (`23505`): danh mục trùng, lưu bài trùng → API trả **409**.
- Vi phạm CHECK (`23514`) / FK (`23503`) → API trả **400** (hoặc 409 khi xóa danh mục đang có bài).
- API vẫn validate trước ở phía Next.js để báo lỗi thân thiện; database là chốt chặn cuối.

## Quyết định thiết kế (ghi lý do)
| Ngày | Quyết định | Lý do | Phương án đã loại |
|---|---|---|---|
| 03/12/2026 | Supabase Auth + bảng `profiles` (Dũng chốt Q1) | Có sẵn băm mật khẩu, token, an toàn | Tự viết bảng users + bcrypt + JWT |
| 03/12/2026 | Mọi truy cập qua API Next.js, RLS là lớp 2 (Q2) | Mỗi thành viên có phần Backend như bảng phân công | App gọi thẳng Supabase |
| 03/12/2026 | Tên bảng/cột tiếng Anh (Q3) | Khớp bảng phân công, quen với Supabase | Tên tiếng Việt không dấu |
| 03/12/2026 | Trạng thái lưu dạng text + CHECK, không dùng ENUM | Dễ đọc, dễ sửa, dễ giải thích khi chấm | Postgres ENUM |
| 03/12/2026 | Khóa chính bigint tự tăng cho bài/danh mục/phản hồi | Mã bài ngắn, dễ truyền giữa màn hình Android (`id` kiểu `long`) | UUID |
| 03/12/2026 | Luật trạng thái đặt trong trigger | Ai viết API cũng không lọt được bài sai trạng thái | Chỉ kiểm tra ở API |
| 03/12/2026 | Website Admin chung project Next.js với API (Q7) | 1 lần cài đặt, dùng chung DB, không cần CORS | Project web riêng |
| 03/12/2026 | Android gọi API bằng Retrofit + Gson (Q8) | Phổ biến, code ngắn, dễ giải thích khi chấm | HttpURLConnection thuần |
| 03/12/2026 | Tên trường JSON = tên cột (snake_case) | Next.js trả thẳng dữ liệu, không phải đổi tên; 3 người không lệch tên | camelCase |
| 03/12/2026 | Bài không công khai / phản hồi người khác trả 404, không trả 403 | Không để lộ là dữ liệu có tồn tại | 403 |
| 03/12/2026 | Đổi trạng thái bài bằng API riêng `/status` | Tách việc sửa nội dung và xuất bản, dễ kiểm thử B06 | Gửi `status` trong PATCH |
| 03/12/2026 | Ảnh bài viết chỉ lưu link `https://` (Q6) | Đơn giản; Storage làm sau | Upload Supabase Storage |

## Cổng duyệt
- [x] Dũng đồng ý 5 bảng, cột và ràng buộc (PR #2 đã merge 03/12/2026)
- [x] Đã chạy SQL lên Supabase chung (DB-CLOUD-01 PASS)
- [x] Đồng ý quy ước chung và mã lỗi của API
- [x] Đồng ý danh sách API và người làm từng API
- [x] Q7: Website Admin chung project Next.js (Dũng chốt 03/12/2026)
- [x] Q8: Retrofit + Gson (Dũng chốt 03/12/2026)
- [ ] Thông báo Thịnh, Khánh trước khi bắt đầu code
