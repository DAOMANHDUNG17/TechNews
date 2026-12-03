# TechNews

## Đề tài
Bài tập lớn Lập trình ứng dụng di động — ứng dụng Android tin tức công nghệ.

## Trạng thái
Khởi tạo dự án. Đề tài mới (thay cho StudyFlow); phạm vi, công nghệ và phân công CHƯA chốt.

## Quy trình
Dự án áp dụng AI SDLC 6 bước, tài liệu trong thư mục `docs/`:
intent → spec → design → tasks → code + kiểm thử → test-report / progress.

## Nhóm
<!-- Cập nhật sau khi chốt phân công -->

## Chạy Website + API
Yêu cầu Node.js ≥ 20. Chạy trong PowerShell:

```powershell
cd web
npm ci                                  # cài đúng phiên bản trong package-lock.json
Copy-Item .env.example .env.local       # rồi điền key thật (Dũng gửi qua kênh riêng); KHÔNG commit .env.local
npm run dev                             # mở http://localhost:3000
```

Kiểm tra trước khi mở PR: `npm run lint` và `npm run build`.
