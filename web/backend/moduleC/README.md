# backend/moduleC — BACKEND, của Khánh
Code API của Khánh: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleC, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleA, moduleB, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.

## Chức năng
| Thư mục | Task | Làm gì |
|---|---|---|
| `tai-khoan/` | W03 (C08 phần 1) | `POST /api/auth/login` (`dangNhap`: đăng nhập bằng Supabase Auth, trả token + `Profile`, tài khoản khóa → 403 không trả token) và `GET /api/me` (`layToiLa`: trả `Profile` người đang đăng nhập). `truy-van.ts`: `layProfileTheoId`. W19 thêm register, refresh, logout, `PATCH /api/me`. |

## Tài liệu API (Swagger)
Thêm API mới → mô tả trong `backend/moduleC/openapi.ts` (cùng commit với code API), xem tại http://localhost:8000/api-docs.
Chỉ mô tả API đã có code; chưa có trên `/api-docs` thì task chưa PASS.
