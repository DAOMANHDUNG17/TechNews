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
- Làm trên nhánh `feature/<tên-chức-năng>`, merge vào `develop` sau khi review và test.

## Chất lượng
- Mỗi task phải có cách kiểm tra rõ ràng.
- Ghi kết quả kiểm thử thật vào `docs/test-report.md`; không ghi PASS khi chưa chạy.
