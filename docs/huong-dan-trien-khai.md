# Hướng dẫn triển khai dự án TechNews 2 (dành cho thành viên nhóm)

> Người viết: Dũng (TV1, nhóm trưởng) · Ngày: 03/12/2026
> Người đọc: Thịnh (TV2), Khánh (TV3)
> Mục đích: giúp cả nhóm hiểu **hệ thống gồm những phần nào, chúng nói chuyện với nhau ra sao, ai làm phần nào và làm theo thứ tự nào**.
> Tài liệu chi tiết (đọc khi cần): `docs/intent.md`, `docs/spec.md`, `docs/design.md`.

## 1. TechNews 2 là gì?

Một hệ thống tin tức công nghệ cho sinh viên CNTT, gồm 2 phía:

- **App Android** (cho sinh viên): đọc tin, lọc theo danh mục, tìm kiếm, lưu bài, gửi phản hồi.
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

## 5. Cách tổ chức code App Android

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

## 6. Ai làm phần nào

Mỗi người làm **trọn một module**, gồm cả màn hình App, trang Web Admin và API của phần đó.

| Thành viên | Module | App Android | Website Admin | Bảng dữ liệu chính |
|---|---|---|---|---|
| **Dũng (TV1)** | A – Khám phá tin | Trang chủ, danh mục, tìm kiếm | Thống kê, quản lý danh mục, bảng danh sách bài | `categories` |
| **Thịnh (TV2)** | B – Bài viết | Chi tiết bài, mở link gốc, lưu bài, danh sách đã lưu | Soạn bài, xuất bản / ẩn bài | `articles`, `favorites` |
| **Khánh (TV3)** | C – Tài khoản & phản hồi | Đăng ký, đăng nhập, hồ sơ, gửi và xem phản hồi | Trả lời phản hồi, xem / khóa tài khoản, phân quyền Admin | `profiles`, `feedback` |

Danh sách API của từng người nằm trong `docs/design.md`, mục API contract (đang chờ duyệt qua Pull Request #4). **Không tự đổi tên bảng, cột hay API đã chốt**; cần đổi thì báo nhóm trước.

## 7. Làm việc với Git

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

## 8. Thứ tự làm và việc cần làm ngay

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 1. Database | 5 bảng, phân quyền, dữ liệu mẫu (7 danh mục, 9 bài, 3 tài khoản thử) trên Supabase cloud | **Xong** (đã kiểm tra trên cloud 03/12) |
| 2. API contract | Danh sách API, dữ liệu gửi/nhận, mã lỗi | Đang chờ duyệt (PR #4) |
| 3. Website Admin + API | Mỗi người làm trang Web và API của module mình | Chưa bắt đầu |
| 4. App Android | Mỗi người làm màn hình App của module mình | Chưa bắt đầu |

**Thịnh và Khánh cần làm ngay:**

1. Nhận lời mời tham gia **project Supabase** của nhóm (kiểm tra email).
2. Nhận lời mời làm cộng tác viên **repo GitHub** (kiểm tra email hoặc thông báo GitHub).
3. Clone repo, chuyển sang nhánh của mình, đọc `docs/spec.md` và phần module của mình trong `docs/design.md`.

## 9. Quy tắc bảo mật

- **Không gửi key Supabase, mật khẩu, nội dung file .env qua Zalo, Messenger hay bất kỳ chat nào.** Mỗi người tự lấy key trong trang quản lý Supabase sau khi được mời.
- File `.env` (chứa giá trị thật) **không bao giờ** được commit. Repo chỉ chứa `.env.example` với giá trị mẫu.
- Key `service_role` chỉ dùng ở máy chủ Next.js, **tuyệt đối không** đưa vào code Android.
