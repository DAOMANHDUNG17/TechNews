# frontend/moduleC — FRONTEND, của Khánh
Giao diện Website Admin của Khánh: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleC, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleA, moduleB, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.

## Chức năng
| Thư mục | Task | Làm gì |
|---|---|---|
| `dang-nhap/` | W05 (C04) | `TrangDangNhap.tsx` — trang `/login`: gọi `POST /api/auth/login`; chỉ tài khoản `admin` mới được lưu token (`luuToken`) và vào `/admin`, tài khoản khác báo "Tài khoản không có quyền quản trị". Đã đăng nhập Admin mà mở `/login` → tự chuyển `/admin`. |
