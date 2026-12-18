# backend/moduleC — BACKEND, của Khánh
Code API của Khánh: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleC, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleA, moduleB, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.

## Chức năng
| Thư mục | Task | Làm gì |
|---|---|---|
| `tai-khoan/` | W03, W19 (C08) | 6 API: `POST /api/auth/login` (`dangNhap`), `POST /api/auth/register` (`dangKy`: luôn student — BR11, không trả token), `POST /api/auth/refresh` (`lamMoiPhien`), `POST /api/auth/logout` (`dangXuat`: hủy phiên hiện tại, tài khoản khóa vẫn đăng xuất được), `GET /api/me` (`layToiLa`), `PATCH /api/me` (`suaToiLa`: chỉ đổi `full_name`). Tài khoản khóa → 403 khi login/refresh/me (BR12). `truy-van.ts`: `layProfileTheoId`, `capNhatHoTen`. |
| `phan-hoi-cua-toi/` | W20 (C09) | 3 API cho App: `POST /api/me/feedback` (`guiPhanHoi`: kiểm tra type/title/content/article_id, `broken_link` phải gắn bài công khai — BR13, gửi trùng nội dung trong 1 phút → 409 — BR16), `GET /api/me/feedback?status&page&limit` (`layDanhSachPhanHoiCuaToi`: mới nhất trước), `GET /api/me/feedback/:id` (`layPhanHoiCuaToiChiTiet`: của người khác → 404). Chỉ phản hồi của người gọi (BR18), không sửa/xóa (BR15). `truy-van.ts`: `themPhanHoi`, `layPhanHoiCuaToi`, `layPhanHoiCuaToiTheoId`, `baiCongKhaiTonTai`. |
| `quan-ly-phan-hoi/` | W21-BE (C05, C09) | 3 API chỉ Admin (BR17): `GET /api/admin/feedback?status&type&page&limit` (`layDanhSachPhanHoiAdmin`: mọi người, mới nhất trước, kèm `user_email`, `user_full_name`), `GET /api/admin/feedback/:id` (`layPhanHoiAdmin`), `PATCH /api/admin/feedback/:id` (`suaPhanHoiAdmin`: `{ status?, admin_reply? }` trong 1 lần update; `replied_by` từ token — BR18; luồng BR14 kiểm tra trước → 409; `status` trùng = không đổi; trả lời lại = sửa lời cũ). `truy-van.ts`: `layBangPhanHoiAdmin`, `layPhanHoiAdminTheoId`, `suaPhanHoi` (dùng lại `COT_PHAN_HOI`, `doiDong` của `phan-hoi-cua-toi/`). |
| `quan-ly-tai-khoan/` | W22-BE (C06) | 2 API chỉ Admin (BR17): `GET /api/admin/users?q&role&status&page&limit` (`layDanhSachTaiKhoan`: mới tạo trước, `q` tìm email hoặc họ tên), `PATCH /api/admin/users/:id/status` (`doiTrangThaiTaiKhoanAdmin`: `{ status: active | locked }`; chỉ đọc `status`, không đổi role — BR11; không tự khóa chính mình → 409; trùng trạng thái → 200 không ghi). Khóa không xóa dữ liệu cũ (BR12); tài khoản khóa bị chặn ngay ở request kế tiếp. `truy-van.ts`: `layBangTaiKhoan`, `layTaiKhoanTheoId`, `doiTrangThaiTaiKhoan`. |
| `gia-vang/` | GĐ2-TI (BR22) | `GET /api/utilities/gold-prices` (`layGiaVang`): công khai, chỉ loại `is_visible`, sắp `sort_order` rồi `id`; `buy_change`/`sell_change` = giá hiện tại − dòng lịch sử thứ 2 gần nhất (null nếu chưa có), `updated_at` = dòng lịch sử mới nhất. Chỉ đọc. `truy-van.ts`: `layGiaVangDangHien` (API quản trị giá vàng thêm ở task sau). |

## Tài liệu API (Swagger)
Thêm API mới → mô tả trong `backend/moduleC/openapi.ts` (cùng commit với code API), xem tại http://localhost:8000/api-docs.
Chỉ mô tả API đã có code; chưa có trên `/api-docs` thì task chưa PASS.
