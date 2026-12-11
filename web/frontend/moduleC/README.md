# frontend/moduleC — FRONTEND, của Khánh
Giao diện Website Admin của Khánh: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleC, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleA, moduleB, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.

## Chức năng
| Thư mục | Task | Làm gì |
|---|---|---|
| `dang-nhap/` | W05 (C04) | `TrangDangNhap.tsx` — trang `/login`: gọi `POST /api/auth/login`; chỉ tài khoản `admin` mới được lưu token (`luuToken`) và vào `/admin`, tài khoản khác báo "Tài khoản không có quyền quản trị". Đã đăng nhập Admin mà mở `/login` → tự chuyển `/admin`. |
| `phan-hoi/` | W21-FE (C05) | `TrangPhanHoi.tsx` — trang `/admin/phan-hoi`: bảng phản hồi (`GET /api/admin/feedback`), bộ lọc Trạng thái / Loại + phân trang giữ trên URL (`?status&type&page&limit`; mở thẳng `?status=new` từ trang Thống kê). `BoLocPhanHoi.tsx` — thanh lọc. `ChiTietPhanHoi.tsx` — Drawer chi tiết: nội dung sinh viên gửi (chỉ đọc), trả lời + đổi trạng thái chỉ theo bước BR14, gửi trường đã đổi trong 1 lần `PATCH /api/admin/feedback/:id`; lỗi 404/409 → tải lại chi tiết + bảng; đóng khi chưa lưu → hỏi xác nhận. |
