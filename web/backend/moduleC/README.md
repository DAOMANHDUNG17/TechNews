# backend/moduleC — BACKEND, của Khánh
Code API của Khánh: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleC, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleA, moduleB, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.

## Chức năng
| Thư mục | Task | Làm gì |
|---|---|---|
| `tai-khoan/` | W03, W19 (C08) | 6 API: `POST /api/auth/login` (`dangNhap`), `POST /api/auth/register` (`dangKy`: luôn student — BR11, không trả token), `POST /api/auth/refresh` (`lamMoiPhien`), `POST /api/auth/logout` (`dangXuat`: hủy phiên hiện tại, tài khoản khóa vẫn đăng xuất được), `GET /api/me` (`layToiLa`), `PATCH /api/me` (`suaToiLa`: chỉ đổi `full_name`). Tài khoản khóa → 403 khi login/refresh/me (BR12). `truy-van.ts`: `layProfileTheoId`, `capNhatHoTen`. |
| `phan-hoi-cua-toi/` | W20 (C09) | 3 API cho App: `POST /api/me/feedback` (`guiPhanHoi`: kiểm tra type/title/content/article_id, `broken_link` phải gắn bài công khai — BR13, gửi trùng nội dung trong 1 phút → 409 — BR16), `GET /api/me/feedback?status&page&limit` (`layDanhSachPhanHoiCuaToi`: mới nhất trước), `GET /api/me/feedback/:id` (`layPhanHoiCuaToiChiTiet`: của người khác → 404). Chỉ phản hồi của người gọi (BR18), không sửa/xóa (BR15). `truy-van.ts`: `themPhanHoi`, `layPhanHoiCuaToi`, `layPhanHoiCuaToiTheoId`, `baiCongKhaiTonTai`. |

## Tài liệu API (Swagger)
Thêm API mới → mô tả trong `backend/moduleC/openapi.ts` (cùng commit với code API), xem tại http://localhost:8000/api-docs.
Chỉ mô tả API đã có code; chưa có trên `/api-docs` thì task chưa PASS.
