# backend/moduleA — BACKEND, của Dũng
Code API của Dũng: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleA, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleB, moduleC, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.

## Tài liệu API (Swagger)
Thêm API mới → mô tả trong `backend/moduleA/openapi.ts` (cùng commit với code API), xem tại http://localhost:8000/api-docs.
Chỉ mô tả API đã có code; chưa có trên `/api-docs` thì task chưa PASS.

## Chức năng

| Thư mục | Task | API | Ghi chú |
|---|---|---|---|
| `tin-cong-khai/` | W06 (A08) | `GET /api/categories`, `GET /api/articles?category&q&page&limit` | Không cần đăng nhập, cho App Android. Chỉ đọc view `public_articles` và danh mục `is_visible` (BR05); `category` khớp cả danh mục chính lẫn phụ (cột `category_codes`); mỗi bài có thêm `categories`. Trang vượt quá (PGRST103) → `data: []`, `total` đếm lại đúng. |
| `danh-muc/` | W07 (A05) | `GET`, `POST /api/admin/categories`; `PATCH`, `DELETE /api/admin/categories/:id` | Chỉ Admin (`yeuCauAdmin`). GET gồm cả danh mục ẩn + `article_count` (truy vấn nhúng `article_categories(count)`, đếm mọi trạng thái bài, cả danh mục chính lẫn phụ). Không đổi `code`; trùng mã/tên → 409 (BR08); ẩn danh mục không đụng tới bài (BR06); còn bài → không xóa, 409 (BR07). |
| `bang-bai/` | W09 (A06) | `GET /api/admin/articles?status&category_id&q&page&limit` | Chỉ Admin. Đọc bảng `articles` (cả nháp/ẩn) + danh mục chính `category_name`, danh mục phụ `extra_categories` (`shared/danh-muc-phu.ts`); lọc `category_id` khớp cả hai; không trả `content`. `q` chỉ tìm trong `title`; sắp `updated_at` giảm rồi `id` giảm; trang vượt quá → `data: []`, `total` đếm lại. POST/chi tiết/đổi trạng thái bài là moduleB (W15, W17). |
| `thong-ke/` | W11 (A09) | `GET /api/admin/stats` | Chỉ Admin. 6 số tổng đọc 1 lần từ view `admin_stats` (client quản trị; `open_feedback` = `new` + `in_progress`), `articles_by_category` dùng lại `layTatCaDanhMuc()` của `danh-muc/` (mọi danh mục kể cả ẩn / 0 bài, cùng thứ tự trang Danh mục). 2 lần đọc chạy song song; mọi số đổi sang `number`. |
| `lich-viet/` | GĐ2-TI (BR35), GD2-SUKIEN | `GET /api/utilities/calendar?date`, `GET /api/utilities/calendar/month?year&month`, `GET /api/utilities/calendar/upcoming?days&limit&include_lunar_days` (`layLichSapToi`: ngày đặc biệt từ hôm nay, kèm `days_left`, `is_day_off`; mùng 1 / rằm là `lunar_day`) | Công khai, cho App. `am-lich.ts`: đổi dương → âm theo thuật toán Hồ Ngọc Đức, múi giờ +7, can chi; `su-kien.ts`: sự kiện cố định (dương trước, âm sau; âm chỉ ở tháng không nhuận), Giao thừa (ngày liền trước mùng 1 tháng Giêng), tập `NGAY_NGHI_LE` (ngày nghỉ lễ chính thức, không có nghỉ bù). Chỉ năm 1900–2100; trống = hôm nay/tháng này giờ VN. Không gọi dịch vụ ngoài, không đọc database. |
| `thoi-tiet/` | GĐ2-TI (BR19) | `GET /api/utilities/weather/cities`, `GET /api/utilities/weather?city` | Công khai, cho App. `du-lieu.ts`: 6 thành phố + câu mô tả mã WMO. Gọi Open-Meteo qua `layJsonNgoai` (shared), giữ trong bộ nhớ 10 phút mỗi thành phố; lỗi mà còn bản cũ → trả bản cũ, không có → 502 `UPSTREAM_ERROR`. Thành phố sai → 400 trước khi gọi ngoài. |
| `gia-xang/` | GĐ2-XANG | `GET /api/utilities/fuel-prices` | Công khai, cho App. Gọi VietFuel API (nguồn cộng đồng, giá chỉ để tham khảo) qua `layJsonNgoai` (shared), giữ trong bộ nhớ 30 phút; lỗi hoặc sai dạng mà còn bản cũ → trả bản cũ, không có → 502 `UPSTREAM_ERROR`. |
| `lich-su-doc/` | GĐ2-LS (R19, R20, BR23–BR25, BR34) | `GET`, `POST`, `DELETE /api/me/history`; `GET /api/me/reading-streak` | Cần đăng nhập, cho App. POST upsert theo (người dùng, bài, ngày giờ VN): mở lại trong ngày chỉ đổi `read_at`. GET mỗi bài 1 lần, chỉ bài còn công khai, xét 1000 lượt đọc gần nhất. `chuoi-ngay.ts`: hàm thuần `tinhChuoiNgay` (hôm nay chưa đọc thì chuỗi tính tới hôm qua). DELETE xóa hết nên chuỗi cũng về 0. |
| `thong-ke-tuong-tac/` | GĐ2-BL (R25) | `GET /api/admin/stats/interactions` | Chỉ Admin. Top 5 bài nhiều người đọc khác nhau nhất trong 7 ngày (giờ VN, gồm hôm nay), top 5 bài nhiều lượt thích nhất, số bình luận chờ duyệt. Đọc theo đợt 1000 dòng rồi đếm bằng Map (database không có view); tên bài lấy từ `articles` nên có cả bài đã ẩn. Không đổi `/api/admin/stats`. |

`ngay-viet-nam.ts`: ngày hôm nay theo giờ Việt Nam, dùng chung cho `lich-viet/`, `lich-su-doc/` và `thong-ke-tuong-tac/`.
