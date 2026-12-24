# TechNews

TechNews là ứng dụng Android đọc tin tức công nghệ dành cho sinh viên CNTT, đi kèm một Website quản trị để đăng bài và chăm sóc người dùng.
Dự án là bài tập lớn môn Lập trình ứng dụng di động, làm theo quy trình AI SDLC (tài liệu trong thư mục `docs/`).

## Dùng thử

**[⬇ Tải App Android (APK)](https://github.com/DAOMANHDUNG17/TechNews/releases/latest/download/TechNews.apk)**

Phiên bản hiện tại: **1.2**. Có thêm tab Video ngắn; bình luận, lượt tim và phản hồi tự cập nhật (realtime).

- **App Android:** cần Android 7.0 trở lên; khi cài, cho phép "cài từ nguồn không xác định". Mở App rồi đăng ký tài khoản sinh viên ngay trong App.
- **Website quản trị + API:** https://tech-news-inky.vercel.app
  - `/admin`: trang quản trị
  - `/api-docs`: tài liệu API
- **Tài khoản quản trị:** liên hệ nhóm trưởng.

## Tính năng chính

**Đọc tin (App)**
- Trang chủ tin mới nhất, xem theo danh mục, tìm kiếm.
- Chi tiết bài, mở link bài gốc, lưu bài, thích bài, nghe đọc bài (giọng đọc của máy).
- Bình luận dưới bài, tự lọc từ cấm: bình luận sạch hiện ngay, có từ cấm thì tự ẩn.

**Tiện ích (App)**
- Lịch Việt: âm lịch, lịch tháng, sự kiện sắp tới.
- Thời tiết 7 ngày, Giá xăng dầu, Tỷ giá ngoại tệ (có đổi tiền), Giá vàng.

**Cá nhân (App)**
- Đăng ký, đăng nhập, sửa tài khoản, đổi mật khẩu.
- Lịch sử đọc và chuỗi ngày đọc.
- Gửi phản hồi tới Admin và xem câu trả lời.
- Chế độ tối và cỡ chữ.

**Website quản trị**
- Thống kê (bài, phản hồi, đọc nhiều, thích nhiều).
- Quản lý danh mục; soạn, xuất bản, ẩn bài viết.
- Trả lời phản hồi; quản lý tài khoản (khóa / mở, phân quyền).
- Quản lý giá vàng, bình luận, danh sách từ cấm.

## Nhóm

| Thành viên | Phần phụ trách chính |
|---|---|
| Đào Mạnh Dũng (nhóm trưởng) | Module A: Trang chủ, danh mục, tìm kiếm, Lịch Việt, Thời tiết, Giá xăng, lịch sử đọc; Web: thống kê, danh mục; database, API nền, deploy |
| Nguyễn Đức Thịnh | Module B: chi tiết bài, mở link gốc, lưu bài, thích, nghe đọc, tỷ giá ngoại tệ; Web: soạn và xuất bản bài |
| Nguyễn Viết Khánh | Module C: đăng ký / đăng nhập, tài khoản, phản hồi, bình luận, giá vàng; Web: phản hồi, tài khoản, bình luận, từ cấm, giá vàng |

## Công nghệ

Android Java + XML (Retrofit, Gson, Glide) · Next.js + TypeScript + Ant Design · Supabase (PostgreSQL, Auth, Storage) · Vercel.
