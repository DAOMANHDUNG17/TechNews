# Hướng dẫn triển khai dự án TechNews (dành cho thành viên nhóm)

> Người viết: Dũng (TV1, nhóm trưởng) · Ngày: 03/12/2026
> Người đọc: Thịnh (TV2), Khánh (TV3)
> Mục đích: giúp cả nhóm hiểu **hệ thống gồm những phần nào, chúng nói chuyện với nhau ra sao, ai làm phần nào và làm theo thứ tự nào**.
> Tài liệu chi tiết (đọc khi cần): `docs/intent.md`, `docs/spec.md`, `docs/design.md`.

## 1. TechNews là gì?

Một hệ thống tin tức công nghệ cho sinh viên CNTT, gồm 2 phía:

- **App Android** (cho sinh viên): đọc tin, lọc theo danh mục, tìm kiếm, lưu bài, gửi phản hồi. Giai đoạn 2 thêm: tab Tiện ích (Lịch Việt, Thời tiết, Giá xăng, Tỷ giá, Giá vàng), thích bài, nghe đọc bài, bình luận, lịch sử đọc + chuỗi ngày đọc, sửa tài khoản, chế độ tối + cỡ chữ (xem `docs/giai-doan-2.md`).
- **Website Admin** (cho quản trị viên): quản lý danh mục, soạn và xuất bản bài, trả lời phản hồi, xem thống kê, khóa tài khoản.

Hai phía **tương tác hai chiều**: Admin đăng bài trên Web → sinh viên đọc trên App; sinh viên gửi phản hồi trên App → Admin trả lời trên Web → sinh viên xem lại trên App.

## 2. Công nghệ đã chốt

| Phần | Công nghệ | Ghi chú |
|---|---|---|
| App Android | Java + XML, gọi API bằng **Retrofit + Gson** | Mỗi người làm màn hình của module mình |
| Website Admin | TypeScript + Ant Design | Nằm **chung project Next.js** với API |
| Backend (API) | Next.js | Một backend duy nhất cho cả App và Web |
| Database | Supabase (PostgreSQL trên cloud) | **1 project chung** cho cả nhóm, không ai tự cài DB riêng |
| Đăng nhập | Supabase Auth + bảng `profiles` | `profiles.role` là `student` hoặc `admin` |

## 3. Sơ đồ kiến trúc

```
 ┌──────────────────┐
 │   App Android    │──┐
 │  (Java + XML)    │  │   HTTP / JSON      ┌────────────────────┐        ┌──────────────────────┐
 └──────────────────┘  ├──────────────────▶ │   Backend Next.js  │ ─────▶ │  Supabase (cloud)    │
 ┌──────────────────┐  │  + token đăng nhập │ (API + Web Admin)  │        │  PostgreSQL + Auth   │
 │  Website Admin   │──┘                    │  giữ key bí mật    │        │  5 bảng dữ liệu      │
 │ (TS + Ant Design)│                       └────────────────────┘        └──────────────────────┘
 └──────────────────┘
```

**Quy tắc quan trọng nhất: App không bao giờ kết nối thẳng vào database.**
Lý do: muốn nối thẳng thì phải nhét key Supabase vào APK. Ai tải APK về cũng giải nén lấy được key và đọc/sửa toàn bộ dữ liệu. Vì vậy key chỉ nằm ở máy chủ Next.js.

Mỗi phần làm việc gì:

| Phần | Làm gì | Không làm gì |
|---|---|---|
| **App (Java + XML)** | Vẽ màn hình, kiểm tra dữ liệu nhập (ô trống, email sai), gọi API, hiện trạng thái "đang tải", "không có dữ liệu", "lỗi mạng" | Không giữ key, không tự quyết ai được làm gì |
| **Next.js (API)** | Giữ key, kiểm tra token, kiểm tra quyền (student hay admin, tài khoản có bị khóa không), kiểm tra quy tắc, truy vấn Supabase, trả JSON | Không vẽ giao diện App |
| **Supabase** | Lưu dữ liệu, tự chặn dữ liệu sai bằng ràng buộc và trigger (ví dụ: không lưu trùng 1 bài, bài nháp không hiện ra App) | — |

## 4. Ví dụ một luồng chạy: tìm kiếm bài viết

Sinh viên gõ "AI" vào ô tìm kiếm trên App:

1. **Activity** đọc chữ trong ô tìm kiếm, bỏ khoảng trắng thừa, hiện vòng xoay "đang tải".
2. **ApiService** (Retrofit) gửi yêu cầu: `GET /api/articles?q=AI&page=1`.
3. **Next.js** kiểm tra tham số, rồi hỏi Supabase: chỉ lấy bài **đã xuất bản** thuộc **danh mục đang hiển thị** có chứa "AI".
4. **Supabase** trả danh sách bài cho Next.js.
5. **Next.js** đóng gói thành JSON (danh sách bài + thông tin trang) và trả về App.
6. **Gson** đổi JSON thành danh sách đối tượng Java, **Adapter** đổ vào **RecyclerView**. Nếu danh sách rỗng thì hiện "Không tìm thấy bài viết"; nếu lỗi mạng thì hiện thông báo và nút "Thử lại".

Mọi chức năng khác (lưu bài, gửi phản hồi, đăng nhập…) đều chạy theo đúng khuôn này, chỉ khác đường dẫn API. Các chức năng cần đăng nhập thì App gửi kèm header `Authorization: Bearer <token>`.

## 5. Cách xử lý dữ liệu

### 5.1. Vòng chung của mọi dữ liệu

Mọi thao tác, dù là đọc hay ghi, đều đi theo một vòng duy nhất:

**App / Web → API Next.js → Supabase → Next.js trả JSON → App / Web hiển thị**

Dữ liệu thành công trả về dạng `{ "data": ... }`. Danh sách có phân trang thì kèm `meta` (trang, số bài mỗi trang, tổng số). Tên trường JSON giống tên cột database, ví dụ `published_at`. Ngày giờ là chuỗi giờ UTC, App/Web tự đổi sang giờ Việt Nam khi hiển thị.

### 5.2. Luồng ghi dữ liệu (thêm, sửa, xóa)

Ví dụ sinh viên bấm nút "Lưu bài" (`POST /api/me/favorites`) hoặc Admin bấm "Xuất bản" (`POST /api/admin/articles/:id/status`):

1. **App / Web kiểm tra trước**: đã đăng nhập chưa, dữ liệu nhập có đủ không. Sau đó gửi yêu cầu kèm token.
2. **Next.js kiểm tra đăng nhập**: không có token hoặc token hết hạn thì trả **401**, App chuyển sang màn Đăng nhập.
3. **Next.js kiểm tra quyền**: tài khoản bị khóa, hoặc sinh viên gọi API của Admin, thì trả **403**. Mã người dùng lấy từ token, không lấy từ dữ liệu App gửi lên.
4. **Next.js kiểm tra dữ liệu hợp lệ**: thiếu trường, sai định dạng thì trả **400**. Bài không tồn tại hoặc không công khai thì trả **404**.
5. **Supabase ghi dữ liệu** và tự chặn lần cuối, ví dụ lưu trùng một bài hoặc xuất bản bài vào danh mục đang ẩn. Khi đó Next.js trả **409**.
6. **Thành công**: Next.js trả JSON, App/Web cập nhật giao diện (đổi biểu tượng đã lưu, hiện thông báo "Đã xuất bản").

### 5.3. Ba lớp bảo vệ dữ liệu

| Lớp | Ở đâu | Kiểm tra gì | Vì sao cần |
|---|---|---|---|
| 1 | App / Web | Ô trống, email sai, mật khẩu ngắn | Báo lỗi nhanh cho người dùng, đỡ gọi mạng thừa |
| 2 | Next.js | Đăng nhập, quyền (student/admin, bị khóa), quy tắc nghiệp vụ | App có thể bị sửa, nên máy chủ phải tự kiểm tra lại |
| 3 | Supabase | Ràng buộc và trigger: không lưu trùng, đúng luồng trạng thái bài | Chốt chặn cuối, dù API viết sót cũng không lọt dữ liệu sai |

### 5.4. Đồng bộ giữa Website và App

Cả nhóm chỉ dùng **một database chung trên Supabase**. Khi Admin xuất bản hoặc ẩn bài trên Web, dữ liệu đổi ngay trong database. Sinh viên tải lại danh sách trên App (kéo xuống để làm mới, hoặc mở lại màn hình) là thấy thay đổi. Không cần bước đồng bộ riêng.

**Nhóm đã chốt không dùng SQLite** (database trong điện thoại). Lý do: dữ liệu lưu trong máy sẽ không đồng bộ với Website, và mỗi máy một bản thì dễ lệch nhau. Mọi dữ liệu, kể cả danh sách bài đã lưu, đều đi qua API lên Supabase.

### 5.5. Dạng lỗi chung

Mọi lỗi đều trả cùng một dạng, để App và Web xử lý giống nhau:

```
{ "error": { "code": "DUPLICATE", "message": "Bạn đã lưu bài viết này rồi" } }
```

App chỉ cần hiện `message` cho người dùng. Riêng mã **401** thì chuyển sang màn Đăng nhập.

| Mã HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Thiếu trường, sai định dạng, sai độ dài |
| 401 | `UNAUTHENTICATED` | Chưa đăng nhập, token sai hoặc hết hạn |
| 403 | `FORBIDDEN` / `ACCOUNT_LOCKED` | Không phải Admin, hoặc tài khoản bị khóa |
| 404 | `NOT_FOUND` | Không có, hoặc không được phép thấy (bài nháp, phản hồi của người khác) |
| 409 | `DUPLICATE` / `INVALID_STATE` | Dữ liệu trùng, hoặc đổi trạng thái sai luồng |
| 500 | `INTERNAL_ERROR` | Lỗi bất ngờ ở máy chủ, không trả chi tiết kỹ thuật ra ngoài |

Bảng mã lỗi đầy đủ nằm trong `docs/design.md` (đã duyệt 03/12/2026).

## 6. Cách tổ chức code App Android

Code mỗi chức năng tách thành 4 lớp, để khi thầy bắt sửa một chi tiết nhỏ thì biết ngay sửa ở file nào:

| Lớp | Vai trò | Ví dụ |
|---|---|---|
| **Model** | Lớp Java mô tả dữ liệu, khớp với JSON | `BaiViet.java`, `DanhMuc.java` |
| **ApiService** | Interface khai báo các API (đường dẫn, tham số) | `@GET("api/articles") Call<...> timKiemBaiViet(...)` |
| **ApiClient** | Tạo Retrofit một lần, gắn địa chỉ máy chủ và token | `ApiClient.layApiService()` |
| **Activity / Adapter** | Màn hình (Java + 1 file XML) và cách hiện từng dòng danh sách | `TimKiemActivity` + `activity_tim_kiem.xml`, `BaiVietAdapter` |

Quy ước (theo `AGENTS.md`):

- Tên biến, hàm: **tiếng Việt không dấu** (`danhSachBaiViet`, `taiDanhMuc()`).
- Chữ hiển thị trên giao diện: **tiếng Việt có dấu**.
- Mỗi màn hình = 1 Activity/Fragment + 1 file XML đặt tên rõ ràng. Không dồn nhiều màn hình vào một file.
- Chỉ dùng dữ liệu mẫu, không dùng thông tin cá nhân thật.

## 7. Ai làm phần nào

Mỗi người làm **trọn một module**, gồm cả màn hình App, trang Web Admin và API của phần đó.

| Thành viên | Module | App Android | Website Admin | Bảng dữ liệu chính |
|---|---|---|---|---|
| **Dũng (TV1)** | A – Khám phá tin | Trang chủ, danh mục, tìm kiếm | Thống kê, quản lý danh mục, bảng danh sách bài | `categories` |
| **Thịnh (TV2)** | B – Bài viết | Chi tiết bài, mở link gốc, lưu bài, danh sách đã lưu | Soạn bài, xuất bản / ẩn bài | `articles`, `favorites` |
| **Khánh (TV3)** | C – Tài khoản & phản hồi | Đăng ký, đăng nhập, hồ sơ, gửi và xem phản hồi | Trả lời phản hồi, xem / khóa tài khoản, phân quyền Admin | `profiles`, `feedback` |

Danh sách API của từng người nằm trong `docs/design.md`, mục API contract (đã duyệt 03/12/2026, PR #4). **Không tự đổi tên bảng, cột hay API đã chốt**; cần đổi thì báo nhóm trước.

## 8. Làm việc với Git

Repo: `https://github.com/DAOMANHDUNG17/TechNews`

| Nhánh | Dùng để | Ai được đẩy code |
|---|---|---|
| `main` | Bản nộp cuối cùng | Chỉ qua Pull Request (đã khóa) |
| `develop` | Bản gộp chung của cả nhóm | Chỉ qua Pull Request (đã khóa) |
| `dev/dung`, `dev/thinh`, `dev/khanh` | Nhánh làm việc của từng người | Chủ nhánh |

Lần đầu (thay `thinh` bằng tên nhánh của bạn):

```powershell
git clone https://github.com/DAOMANHDUNG17/TechNews.git
cd TechNews
git switch dev/thinh
```

Mỗi lần làm xong một phần:

```powershell
git switch dev/thinh
git pull origin develop          # lấy code mới nhất của cả nhóm
git add .
git commit -m "feat(B): man hinh chi tiet bai viet"
git push origin dev/thinh
```

Sau đó vào GitHub mở **Pull Request** từ `dev/<tên bạn>` vào `develop`, nhờ một bạn khác xem rồi mới gộp. Không ai push thẳng lên `main` hay `develop` (GitHub sẽ chặn).

## 9. Thứ tự làm và việc cần làm ngay

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 1. Database | 5 bảng, phân quyền, dữ liệu mẫu trên Supabase cloud; giai đoạn 2 thêm bảng mới (`database/04`–`09`) | **Xong** (22/12/2026) |
| 2. API contract | Danh sách API, dữ liệu gửi/nhận, mã lỗi | **Đã duyệt** (03/12/2026) |
| 3. Website Admin + API | Mỗi người làm trang Web và API của module mình (W01–W23 + giai đoạn 2) | **Xong** (22/12/2026) |
| 4. App Android | Giai đoạn 1 (A/B/C) + giai đoạn 2 (Tiện ích, Tương tác, Sửa tài khoản) | **Xong** (22/12/2026) |
| 5. Deploy | Web Admin + API trên Vercel (`https://tech-news-inky.vercel.app`), App gọi API này | **Xong** (22/12/2026) |

**Thịnh và Khánh cần làm ngay:**

1. Nhận lời mời tham gia **project Supabase** của nhóm (kiểm tra email).
2. Nhận lời mời làm cộng tác viên **repo GitHub** (kiểm tra email hoặc thông báo GitHub).
3. Clone repo, chuyển sang nhánh của mình, đọc `docs/spec.md` và phần module của mình trong `docs/design.md`.

## 10. Quy tắc bảo mật

- **Không gửi key Supabase, mật khẩu, nội dung file .env qua Zalo, Messenger hay bất kỳ chat nào.** Mỗi người tự lấy key trong trang quản lý Supabase sau khi được mời.
- File `.env` (chứa giá trị thật) **không bao giờ** được commit. Repo chỉ chứa `.env.example` với giá trị mẫu.
- Key `service_role` chỉ dùng ở máy chủ Next.js, **tuyệt đối không** đưa vào code Android.
