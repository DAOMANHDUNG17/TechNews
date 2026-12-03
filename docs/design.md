# Bước 3 — Thiết kế (Design) — TechNews 2

> Trạng thái: **BẢN NHÁP phần Database, chờ Dũng duyệt** (03/12/2026).
> Phần API / data contract sẽ viết ở lượt tiếp theo của Bước 3, sau khi schema được duyệt.
> Dựa trên: docs/intent.md, docs/spec.md (đã duyệt 03/12/2026).

## Kiến trúc
- App Android (Java + XML) ──HTTP/JSON──▶ **API Next.js** ──▶ **Supabase (Postgres + Auth)**
- Website Admin (TypeScript + Ant Design) ──HTTP/JSON──▶ cùng API Next.js
- Đăng nhập: **Supabase Auth** (email + mật khẩu). App/Web nhận access token, gửi kèm header `Authorization: Bearer <token>` cho API.
- API Next.js: xác minh token với Supabase → đọc `profiles.role`, `profiles.status` → trả 401/403 nếu sai quyền → truy vấn database bằng **service_role key (chỉ ở máy chủ)**.
- RLS bật trên mọi bảng như **lớp bảo vệ thứ 2**: nếu ai đó cầm anon key gọi thẳng Supabase cũng chỉ đọc được bài công khai.
- Triển khai: Supabase cloud, **1 project chung** cho cả nhóm. API Next.js: chạy local trước, nơi deploy sẽ chốt sau.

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

## Xử lý lỗi và validate
- Lỗi do trigger trả SQLSTATE `P0001` kèm câu tiếng Việt có mã BR → API bắt và trả **400/409** với thông báo đó.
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
| 03/12/2026 | Ảnh bài viết chỉ lưu link `https://` (Q6) | Đơn giản; Storage làm sau | Upload Supabase Storage |

## Cổng duyệt
- [ ] Dũng đồng ý 5 bảng, cột và ràng buộc
- [ ] Đồng ý chia quy tắc: phần trigger trong database / phần ở API
- [ ] Đồng ý cách chạy file SQL và dữ liệu mẫu
- [ ] Thông báo Thịnh, Khánh trước khi chạy trên project Supabase chung
