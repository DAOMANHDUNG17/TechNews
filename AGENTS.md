# Project Development Rules — TechNews

## Chung
- Làm theo tài liệu đã duyệt trong `docs/` (intent, spec, design, tasks).
- Không thay đổi database schema hoặc API contract đã chốt khi nhóm chưa đồng ý.
- Không thêm chức năng ngoài phạm vi task được giao.
- Không commit mật khẩu, token, API key; `.env` chứa giá trị thật, `.env.example` chỉ chứa placeholder.
- Dùng dữ liệu mẫu/giả lập, không dùng dữ liệu cá nhân thật.

## Quy ước code
- Tên biến, hàm: tiếng Việt không dấu.
- Nội dung hiển thị trên giao diện: tiếng Việt có dấu.

## Git
- Không push thẳng lên `main` trong quá trình phát triển.
- Mỗi thành viên làm trên nhánh `dev/<tên>` (dev/dung, dev/thinh, dev/khanh), trước khi làm thì `git pull origin develop`.
- Push lên `dev/<tên>` là GitHub tự mở PR vào `develop` (nếu chưa có) và nhờ Dũng duyệt; không cần tự mở PR.
- PR tự merge vào `develop` khi check `kiem-tra-web` (npm ci, lint, build) PASS và Dũng Approve. Check đỏ thì sửa trên nhánh của mình rồi push lại.
- `main` là bản nộp: không đụng tới cho đến cuối dự án, khi đó gộp từ `develop`.

## Cấu trúc thư mục web
- `web/` là 1 project Next.js (App Router) chứa cả Website Admin và API.
- `web/app/` chỉ khai báo URL: mỗi file 1–3 dòng chuyển tiếp, không viết logic.
- Code thật ở `web/backend/` (API) và `web/frontend/` (giao diện), mỗi bên chia `shared/` + `moduleA` (Dũng) · `moduleB` (Thịnh) · `moduleC` (Khánh); `web/shared/` chỉ chứa kiểu dữ liệu dùng chung.
- Ranh giới import do ESLint (`npm run lint`) chặn; không tắt luật để "cho nhanh". Sửa thư mục `shared/` phải báo cả nhóm.

## Chất lượng
- Mỗi task phải có cách kiểm tra rõ ràng.
- Ghi kết quả kiểm thử thật vào `docs/test-report.md`; không ghi PASS khi chưa chạy.
