---
title: "TechNews – Giai đoạn 2: Đặc tả và Thiết kế"
subtitle: "Bổ sung cho spec.md và design.md · Dũng duyệt 18/12/2026 · Bản 2 (Tiện ích dạng thẻ, tỷ giá có mũi tên)"
---

# 0. Phạm vi và những gì đã chốt

- **Làm:** đổi bố cục App; **Tiện ích** (Lịch Việt, Thời tiết, Tỷ giá ngoại tệ, Giá vàng); **Tương tác** (Lịch sử đọc + chuỗi ngày đọc, Thích bài + nghe đọc bài, Bình luận).
- **Không làm:** Giải trí (game) — nhóm chốt bỏ 22/12/2026.
- **Cách làm (Dũng chốt 18/12):** Dũng làm Database + API + Web Admin cho cả hai phần trước, rồi giao App cho từng người. Mỗi người làm App Tiện ích xong mới sang App Tương tác.
- **Giữ nguyên mọi quy ước cũ:** khuôn JSON `{ data }` / `{ error }`, phân trang `page`/`limit`, mã lỗi, BR01–BR18, không SQLite, mỗi màn = 1 Activity + 1 XML trong package của người làm.
- **Không sửa bảng cũ, không sửa API cũ.** Chỉ thêm bảng mới và API mới.

| Chức năng | Người làm App | Module (code BE/FE/App) | Có Web Admin |
|---|---|---|---|
| Đổi bố cục | Dũng | chung | — |
| Thời tiết | Dũng | A | — |
| Lịch Việt | Dũng | A | — |
| Tỷ giá ngoại tệ | Thịnh | B | — |
| Giá vàng | Khánh | C | Trang "Giá vàng" |
| Lịch sử đọc + chuỗi ngày | Dũng | A | Khối "Đọc nhiều 7 ngày" ở Thống kê |
| Thích + nghe đọc | Thịnh | B | Khối "Thích nhiều nhất" ở Thống kê |
| Bình luận | Khánh | C | Trang "Bình luận" + chuông |

**Lưu ý so với bản phân tích:** đường dẫn API và tên trường đổi sang **tiếng Anh snake_case** cho khớp API cũ (ví dụ `/api/utilities/weather` thay cho `/api/tien-ich/thoi-tiet`).

# PHẦN I – ĐẶC TẢ (Spec)

# 1. Thực thể dữ liệu mới

| Thực thể | Ý nghĩa | Thông tin cần lưu | Module |
|---|---|---|---|
| Giá vàng | Một loại vàng Admin theo dõi (SJC 1 lượng, Nhẫn 9999…) | Tên loại, đơn vị (lượng/chỉ), giá mua, giá bán, thứ tự, đang hiện/ẩn, người sửa cuối, thời điểm cập nhật | C |
| Lịch sử giá vàng | Mỗi lần giá thay đổi | Loại vàng, giá mua, giá bán, thời điểm, người nhập | C |
| Lượt đọc | Người dùng mở 1 bài trong 1 ngày | Người dùng, bài, ngày đọc (giờ Việt Nam), thời điểm đọc gần nhất | A |
| Lượt thích | Người dùng thích 1 bài | Người dùng, bài, thời điểm | B |
| Bình luận | Ý kiến công khai dưới bài | Bài, người viết, nội dung, trạng thái, Admin duyệt, thời điểm duyệt | C |

**Thời tiết không lưu database** (máy chủ giữ tạm trong bộ nhớ). **Tỷ giá** lưu giá lần gần nhất + lần trước vào bảng `exchange_rates` để hiện tăng/giảm.

# 2. Yêu cầu chức năng

| Mã | Yêu cầu | Acceptance criteria (kiểm thử được) |
|---|---|---|
| R14 | Bố cục mới | Thanh dưới có đúng 4 tab Trang chủ · Danh mục · Tiện ích · Tài khoản; kính lúp trên thanh tiêu đề mở màn Tìm kiếm; tab Danh mục liệt kê mọi danh mục đang hiển thị, bấm 1 danh mục ra danh sách bài của nó; Đã lưu mở được từ màn Tài khoản; mọi chức năng cũ (A01–C03) vẫn chạy |
| R15 | Xem thời tiết | Chọn 1 trong các thành phố có sẵn → thấy nhiệt độ hiện tại, độ ẩm, gió, mô tả tiếng Việt và dự báo 7 ngày; mở lại App vẫn nhớ thành phố đã chọn; tắt mạng hoặc dịch vụ ngoài lỗi → báo lỗi + nút Thử lại, không văng App |
| R16 | Xem tỷ giá và đổi tiền | Thấy 8 ngoại tệ với giá quy ra VND, ▲/▼ % so với lần trước và thời điểm cập nhật; nhập số tiền hợp lệ → ra kết quả đổi đúng (sai số ≤ 1 đồng so với tính tay); nhập trống/chữ/số ≤ 0/quá lớn → báo lỗi dưới ô, không gọi API |
| R17 | Xem giá vàng | Thấy các loại vàng đang hiện, giá mua/bán định dạng VND, mũi tên tăng/giảm so với lần trước; Admin sửa giá trên Web → mở lại màn trên App thấy giá mới |
| R26 | Lịch Việt | Thẻ Lịch hiện thứ, ngày dương, ngày âm, năm can chi, sự kiện của hôm nay; 18/12/2026 phải ra "10/11 năm Bính Ngọ", 06/02/2027 ra "1/1 năm Đinh Mùi (Tết)"; Đổi ngày chọn ngày khác → hiện đúng âm lịch ngày đó; Lịch tháng hiện lưới 7 cột, mỗi ô có ngày dương + ngày âm nhỏ, tô hôm nay |
| R18 | Admin quản lý giá vàng | Thêm/sửa/ẩn/hiện/xóa loại vàng; giá mua > giá bán hoặc giá ≤ 0 bị từ chối; tên trùng bị từ chối; mỗi lần đổi giá tự ghi lịch sử |
| R19 | Lịch sử đọc | Đã đăng nhập mở 1 bài → bài đó lên đầu Lịch sử đọc; mở lại cùng bài trong ngày không tạo dòng trùng; khách mở bài không ghi gì; Xóa lịch sử → danh sách rỗng |
| R20 | Chuỗi ngày đọc | Hiện chuỗi hiện tại và kỷ lục; đúng với dữ liệu thử ở mục 3 (BR23); đọc lúc 6 giờ sáng giờ Việt Nam vẫn tính là hôm nay |
| R21 | Thích bài | Thấy số lượt thích (kể cả khách); đã đăng nhập bấm ♡ → ♥ và số tăng 1, bấm lại → bỏ thích và số giảm 1; khách bấm → mở Đăng nhập; không thích trùng được |
| R22 | Nghe đọc bài | Bấm Nghe → máy đọc tiêu đề, mô tả, nội dung bằng tiếng Việt; bấm Dừng hoặc rời màn → ngừng đọc; máy không có giọng tiếng Việt → báo rõ, không văng |
| R23 | Bình luận | Khách xem được bình luận đã duyệt; đã đăng nhập gửi được bình luận, thấy "Đang chờ duyệt"; bình luận chỉ hiện công khai sau khi Admin duyệt; "Bình luận của tôi" thấy cả trạng thái |
| R24 | Admin duyệt bình luận | Lọc theo trạng thái; Duyệt/Ẩn được; ẩn xong App không còn thấy; chuông Thông báo đếm số bình luận chờ duyệt |
| R25 | Thống kê tương tác | Web Admin thấy top 5 bài đọc nhiều 7 ngày và top 5 bài được thích nhiều nhất; số liệu khớp truy vấn đếm trực tiếp |

# 3. Business rules mới (BR19–BR35)

**Tiện ích**

| Mã | Quy tắc |
|---|---|
| BR19 | Thời tiết chỉ cho chọn trong danh sách thành phố cố định do máy chủ cung cấp (Hà Nội, Hải Phòng, Huế, Đà Nẵng, TP. Hồ Chí Minh, Cần Thơ). Mặc định Hà Nội. Ngày tháng tính theo giờ Việt Nam. |
| BR20 | Tỷ giá là **tỷ giá tham khảo** (giá giữa thị trường), không phải giá mua/bán của ngân hàng (Dũng chọn 18/12). Màn hình phải ghi "Tỷ giá tham khảo" và ghi nguồn. Danh sách cố định 8 ngoại tệ: USD, EUR, JPY, CNY, KRW, GBP, AUD, SGD. Máy chủ lưu giá lần gần nhất và lần trước vào database; App hiện ▲/▼ kèm % thay đổi so với lần trước, chưa có lần trước thì không hiện. |
| BR21 | Đổi tiền tính ngay trên App từ tỷ giá đã tải: số tiền > 0, tối đa 1.000.000.000, tối đa 2 chữ số thập phân. Đổi được hai chiều: ngoại tệ → VND và VND → ngoại tệ. Kết quả làm tròn: VND tới đơn vị đồng, ngoại tệ tới 2 chữ số. |
| BR22 | Giá vàng: giá mua > 0, giá bán ≥ giá mua, cả hai ≤ 1.000.000.000 đồng; đơn vị là lượng hoặc chỉ; tên loại vàng duy nhất (không phân biệt hoa/thường). Chỉ Admin được ghi. Loại vàng bị ẩn không hiện trên App. Mỗi lần thêm mới hoặc **đổi giá** thì database tự ghi 1 dòng lịch sử. Chênh lệch trên App = giá hiện tại − giá ở lần ghi lịch sử ngay trước; chưa có lần trước thì không hiện mũi tên. |

| BR35 | Âm lịch tính ở **máy chủ** theo thuật toán Hồ Ngọc Đức, múi giờ +7. Sự kiện là danh sách cố định ở máy chủ: dương lịch 1/1, 14/2, 8/3, 30/4, 1/5, 2/9, 20/10, 20/11, 24/12, 25/12; âm lịch 1/1 (Tết), 15/1, 10/3 (Giỗ Tổ), 15/4, 5/5, 15/7, 15/8 (Trung thu), 23/12 (ông Công ông Táo). Không có sự kiện → "Không có sự kiện". Chỉ hỗ trợ năm 1900–2100. |

**Tương tác**

| Mã | Quy tắc |
|---|---|
| BR23 | **Một ngày đọc** = một ngày theo giờ Việt Nam mà người dùng mở thành công ít nhất 1 bài công khai khi đang đăng nhập. Không đo thời gian đọc. **Chuỗi hiện tại** = số ngày đọc liên tiếp kết thúc ở hôm nay, hoặc ở hôm qua nếu hôm nay chưa đọc (chuỗi chưa đứt). Hôm qua và hôm nay đều không đọc → chuỗi = 0. **Kỷ lục** = chuỗi dài nhất từng có. Ví dụ: đọc 15, 16, 17/12, hôm nay 18/12 chưa đọc → chuỗi 3; đọc tiếp hôm nay → 4; nếu 19/12 không đọc thì 20/12 chuỗi = 0. |
| BR24 | Lịch sử đọc: mỗi (người dùng, bài, ngày) tối đa 1 dòng; mở lại trong ngày chỉ cập nhật thời điểm đọc. Danh sách hiện mỗi bài 1 lần theo lần đọc gần nhất, mới nhất trước, chỉ bài còn công khai (giống BR10). Khách không được ghi. |
| BR25 | Xóa lịch sử đọc là xóa toàn bộ lượt đọc của mình, nên chuỗi ngày và kỷ lục cũng về 0. App phải hỏi xác nhận và ghi rõ điều này. |
| BR26 | Mỗi (người dùng, bài) tối đa 1 lượt thích; database tự chặn trùng. Chỉ thích được bài đang công khai. Bài bị ẩn vẫn giữ lượt thích, hiện lại khi bài công khai lại. Bỏ thích = xóa lượt thích. |
| BR27 | Số lượt thích ai cũng xem được. Trường "đã thích" chỉ đúng khi có token hợp lệ; không có token thì luôn `false`. |
| BR28 | Nghe đọc chạy hoàn toàn trên máy (Android TextToSpeech), không gọi API, không cần đăng nhập. Đọc lần lượt: tiêu đề → mô tả ngắn → nội dung. Rời màn chi tiết thì dừng đọc. |
| BR29 | Bình luận: nội dung 1–500 ký tự sau khi bỏ khoảng trắng hai đầu; chỉ bình luận được bài đang công khai; phải đăng nhập và tài khoản không bị khóa (BR12). |
| BR30 | Bình luận có 3 trạng thái: **Chờ duyệt** (mới gửi luôn là trạng thái này) → **Đã duyệt** hoặc **Đã ẩn**; Đã duyệt ⇄ Đã ẩn. Không quay lại Chờ duyệt. Chỉ bình luận Đã duyệt mới hiện công khai. |
| BR31 | Sau khi gửi, người viết **không sửa, không xóa** bình luận (giống phản hồi BR15). Admin không sửa nội dung, chỉ đổi trạng thái; database lưu người duyệt và thời điểm duyệt. |
| BR32 | Chống gửi trùng: cùng người, cùng bài, cùng nội dung trong vòng 1 phút → từ chối (giống BR16). |
| BR33 | Bình luận công khai chỉ hiện **họ tên** người viết (trống thì "Người dùng"), không bao giờ hiện email. Số bình luận trên nút = số bình luận Đã duyệt. |
| BR34 | Mọi API ghi của Tương tác lấy người dùng từ token (BR18). Admin quản lý giá vàng và duyệt bình luận chỉ qua API quản trị có kiểm tra quyền ở máy chủ (BR17). |

# 4. Phân quyền bổ sung

| Vai trò | Được làm thêm | Không được |
|---|---|---|
| Khách | Xem thời tiết, tỷ giá, giá vàng; xem số lượt thích; xem bình luận đã duyệt; nghe đọc bài | Thích, bình luận, lịch sử đọc (→ 401, App mở Đăng nhập) |
| Student | Như khách + thích/bỏ thích, gửi bình luận, xem bình luận của mình, lịch sử đọc, chuỗi ngày, xóa lịch sử của mình | Xem lịch sử/bình luận chờ duyệt của người khác; sửa/xóa bình luận; ghi giá vàng |
| Admin | Như trên + quản lý giá vàng, duyệt/ẩn bình luận, xem thống kê tương tác | Sửa nội dung bình luận của người khác |

# 5. Trường hợp biên

- Dịch vụ thời tiết/tỷ giá chậm hoặc lỗi → máy chủ trả 502 `UPSTREAM_ERROR`; nếu còn dữ liệu cũ trong bộ nhớ thì trả dữ liệu cũ kèm thời điểm cập nhật cũ.
- Tỷ giá cập nhật 1 lần/ngày, nên "Cập nhật lúc" có thể là hôm qua: đây là bình thường.
- Admin sửa giá vàng mà không đổi giá (chỉ đổi tên/thứ tự) → không ghi lịch sử, mũi tên giữ nguyên.
- Admin xóa 1 loại vàng → xóa luôn lịch sử của loại đó.
- Bài bị ẩn khi đang trong Lịch sử đọc → biến mất khỏi danh sách, nhưng ngày đọc vẫn tính vào chuỗi.
- Đọc lúc 23:59 và 00:01 (giờ Việt Nam) → tính 2 ngày khác nhau.
- Mở chi tiết bài lỗi (404, mất mạng) → không ghi lịch sử. Ghi lịch sử lỗi → bỏ qua, không làm hỏng màn chi tiết.
- Bấm Thích liên tục 2 lần nhanh → lần sau nhận 409, App coi như đã thích và tải lại số lượt.
- Tài khoản bị khóa: không thích, không bình luận, không ghi lịch sử (403); bình luận cũ đã duyệt vẫn hiện.
- Bình luận đã duyệt sau đó Admin ẩn → biến mất khỏi App; người viết thấy "Đã ẩn" trong Bình luận của tôi.

# PHẦN II – THIẾT KẾ (Design)

# 6. Bố cục App và chỗ gắn của từng người

**Thanh dưới 4 tab:** Trang chủ (`moduleA.TrangChuActivity`) · Danh mục (`moduleA.DanhSachDanhMucActivity`, màn mới) · Tiện ích (`chung.TienIchActivity`, màn mới) · Tài khoản (`moduleC.TaiKhoanActivity`). Bỏ `tabTimKiem`, `tabDaLuu`; `TimKiemActivity` và `DaLuuActivity` giữ nguyên, chỉ đổi đường vào.

**Thanh tiêu đề:** thêm nút kính lúp `btnTimKiem` bên phải, mở `moduleA.TimKiemActivity`.

**Màn Tiện ích (đổi 18/12 theo ý Dũng, ảnh mẫu `mau-tien-ich.png`):** bảng tổng hợp nền xám nhạt, 3 phần Giá vàng · Ngoại tệ · Thời tiết. Mỗi phần có tiêu đề + chữ bấm ("Xem tất cả ›", "Đổi tiền ›", "7 ngày ›") và 1 **thẻ tóm tắt**: Giá vàng (loại đầu tiên, 2 cột Mua/Bán, chênh lệch, cập nhật lúc), Ngoại tệ (các ô vuốt ngang: cờ + mã, giá VND, ▲/▼ %), Thời tiết (nền xanh, thành phố, nhiệt độ, mô tả, 4 ô ngày tới). Bấm thẻ hoặc chữ bấm → màn chi tiết của người làm. Mỗi thẻ là 1 XML + 1 lớp móc nối trong package người làm: `moduleC.KhoiGiaVang`, `moduleB.KhoiNgoaiTe`, `moduleA.KhoiThoiTiet`, gọi trong `TienIchActivity.onResume()`.

**Màn Tài khoản (thêm dòng):** Đã lưu → `moduleB.DaLuuActivity`; Lịch sử đọc → `moduleA.LichSuDocActivity`; Bình luận của tôi → `moduleC.BinhLuanCuaToiActivity` (giữ các dòng phản hồi cũ). Chưa đăng nhập bấm 3 dòng này → mở Đăng nhập.

**Màn Chi tiết bài (của Thịnh):** thêm hàng `hangTuongTac` gồm `btnThich` + `txtSoLuotThich`, `btnNghe`, `btnBinhLuan`.

**Quy tắc chống sửa chồng:** task đổi bố cục tạo sẵn **mọi màn đích ở dạng giữ chỗ** và **mọi dòng/nút ở trên**, đồng thời tạo sẵn các lớp móc nối rỗng. Mỗi người chỉ viết code trong lớp của mình:

| Lớp móc nối | Gọi từ đâu | Ai viết ruột |
|---|---|---|
| `moduleA.GhiLichSuDoc.ghi(Context, long maBai)` | `ChiTietBaiActivity` sau khi tải bài thành công | Dũng |
| `moduleB.ChiTietBaiActivity` (nút Thích, Nghe) | chính màn này | Thịnh |
| `moduleC.NutBinhLuan.gan(Activity, Button, long maBai)` | `ChiTietBaiActivity` khi tải bài xong | Khánh (hiện "Bình luận (n)", bấm mở `moduleC.BinhLuanActivity`) |

# 7. Database (file mới `database/04_giai_doan_2.sql` + `05_seed_giai_doan_2.sql`, chạy lại được)

| Bảng | Cột chính | Khóa / ràng buộc |
|---|---|---|
| `gold_prices` (C) | `id` bigint, `name`, `unit`, `buy_price` bigint, `sell_price` bigint, `sort_order` int, `is_visible` bool, `updated_by` uuid, `created_at`, `updated_at` | `name` 1–100 ký tự, duy nhất không phân biệt hoa/thường; `unit` ∈ {luong, chi}; `0 < buy_price ≤ sell_price ≤ 1e9` (BR22) |
| `gold_price_history` (C) | `id` bigint, `gold_price_id`, `buy_price`, `sell_price`, `recorded_by` uuid, `recorded_at` | FK → gold_prices **ON DELETE CASCADE**; index (`gold_price_id`, `recorded_at` desc) |
| `reading_history` (A) | `user_id`, `article_id`, `read_on` date, `read_at` timestamptz | **PK (user_id, article_id, read_on)** (BR24); FK cascade; index (`user_id`, `read_at` desc), (`read_on`) |
| `exchange_rates` (B) | `code` (PK, 3 chữ in hoa), `rate_vnd` numeric, `prev_rate_vnd`, `source_updated_at`, `fetched_at` | `rate_vnd > 0`; trigger giữ giá lần trước khi giá đổi (BR20). Khách đọc được, chỉ API ghi |
| `article_likes` (B) | `user_id`, `article_id`, `created_at` | **PK (user_id, article_id)** (BR26); FK cascade; index (`article_id`) |
| `comments` (C) | `id` bigint, `article_id`, `user_id`, `content`, `status`, `reviewed_by`, `reviewed_at`, `created_at`, `updated_at` | `content` 1–500 sau trim; `status` ∈ {pending, approved, hidden}, mặc định pending; FK cascade; index (`article_id`, `status`, `created_at` desc), (`user_id`, `created_at` desc), (`status`, `created_at` desc) |

**Trigger**

| Trigger | Quy tắc |
|---|---|
| `trg_gold_price_history` | Sau khi thêm loại vàng, hoặc sửa mà `buy_price`/`sell_price` đổi → thêm 1 dòng `gold_price_history` (BR22) |
| `trg_comments_check` | Bình luận mới phải `pending`; luồng trạng thái BR30; không sửa `content`, `article_id`, `user_id` (BR31); đổi trạng thái phải có `reviewed_by`, tự ghi `reviewed_at`; chặn trùng 1 phút (BR32) |
| `trg_*_updated_at` | Như cũ, cho `gold_prices`, `comments` |

`read_on` do **API** tính bằng giờ Asia/Ho_Chi_Minh rồi ghi vào (upsert theo khóa chính, cập nhật `read_at`). Chuỗi ngày (BR23) tính ở API từ danh sách `read_on` khác nhau.

**RLS (lớp bảo vệ thứ 2):** `gold_prices` khách đọc dòng `is_visible`; `gold_price_history` chỉ service_role; `reading_history`, `article_likes` student đọc/ghi/xóa của mình; `comments` khách đọc dòng `approved` của bài công khai, student đọc của mình + gửi mới. Admin thao tác qua API (service_role).

# 8. API mới

Quy ước, mã lỗi, khuôn JSON giữ nguyên như design.md. **Thêm 1 mã lỗi:** 502 `UPSTREAM_ERROR` – "Không lấy được dữ liệu từ dịch vụ bên ngoài, vui lòng thử lại".

## 8.1 Tiện ích – công khai, không cần đăng nhập

| Method | Đường dẫn | Output (`data`) | Lỗi | Module |
|---|---|---|---|---|
| GET | `/api/utilities/weather/cities` | `[{ code, name }]` | — | A |
| GET | `/api/utilities/weather?city=ha-noi` | `{ city_code, city_name, updated_at, current: { temperature, humidity, wind_speed, description }, daily: [{ date, temp_max, temp_min, rain_chance, description }] }` (7 phần tử) | 400 thành phố sai, 502 | A |
| GET | `/api/utilities/exchange-rates` | `{ updated_at, source_name, source_url, rates: [{ code, name, flag, vnd, change_percent }] }`; `vnd` = số đồng cho 1 đơn vị ngoại tệ; `change_percent` so với lần trước (null nếu chưa có) | 502 (nếu database còn tỷ giá cũ thì trả tỷ giá cũ thay cho 502) | B |
| GET | `/api/utilities/gold-prices` | `[{ id, name, unit, buy_price, sell_price, buy_change, sell_change, updated_at }]` đang hiện, theo `sort_order`; `*_change` null nếu chưa có lần trước | — | C |

Nguồn ngoài (gọi ở máy chủ, giữ tạm trong bộ nhớ): Open-Meteo `api.open-meteo.com/v1/forecast` (timezone Asia/Ho_Chi_Minh), giữ 10 phút cho mỗi thành phố; ExchangeRate-API bản mở `open.er-api.com/v6/latest/USD`, giữ 1 giờ, `vnd = rates.VND / rates.X`, ghi (upsert) 8 dòng vào `exchange_rates` mỗi lần lấy mới. Mã thời tiết WMO đổi sang câu tiếng Việt ở máy chủ. Hết thời gian chờ 8 giây → 502.

| GET | `/api/utilities/calendar?date=2026-12-18` (trống = hôm nay giờ VN) | `{ date, weekday, lunar: { day, month, year, is_leap_month, year_name }, events: [string] }` | 400 ngày sai/ngoài 1900–2100 | A |
| GET | `/api/utilities/calendar/month?year=2026&month=12` | `{ year, month, days: [{ date, day, weekday, lunar_day, lunar_month, is_today, events }] }` | 400 | A |

Lịch Việt bổ sung 18/12 23:06 theo ảnh Dũng gửi; Dũng làm (module A). Thứ tự thẻ trên tab Tiện ích: Lịch Việt · Giá vàng · Ngoại tệ · Thời tiết. Không làm Xổ số/Vietlott.

## 8.2 Giá vàng – quản trị (chỉ Admin)

| Method | Đường dẫn | Input | Output | Lỗi |
|---|---|---|---|---|
| GET | `/api/admin/gold-prices` | — | mọi loại (cả ẩn) + `updated_by_name` | — |
| POST | `/api/admin/gold-prices` | `{ name, unit, buy_price, sell_price, sort_order?, is_visible? }` | 201 loại vàng | 400 (BR22), 409 trùng tên |
| PATCH | `/api/admin/gold-prices/:id` | các trường trên, tùy chọn | loại vàng | 400, 404, 409 |
| DELETE | `/api/admin/gold-prices/:id` | — | 204 | 404 |
| GET | `/api/admin/gold-prices/:id/history` | `?page&limit` | `[{ buy_price, sell_price, recorded_at, recorded_by_name }]` + meta | 404 |

## 8.3 Lịch sử đọc – cần đăng nhập (Module A)

| Method | Đường dẫn | Input | Output | Lỗi |
|---|---|---|---|---|
| POST | `/api/me/history` | `{ article_id }` | `{ article_id, read_on, read_at }` | 400, 401, 403, 404 bài không công khai |
| GET | `/api/me/history` | `?page&limit` | `ArticleCard` + `last_read_at`, mới nhất trước (BR24) + meta | 401, 403 |
| DELETE | `/api/me/history` | — | 204 (BR25) | 401, 403 |
| GET | `/api/me/reading-streak` | — | `{ current_streak, longest_streak, read_today, total_days }` | 401, 403 |

## 8.4 Thích bài – Module B

| Method | Đường dẫn | Input | Output | Lỗi |
|---|---|---|---|---|
| GET | `/api/articles/:id/likes` | token **không bắt buộc** | `{ like_count, liked }` (BR27) | 404 bài không công khai |
| POST | `/api/me/likes` | `{ article_id }` | 201 `{ like_count, liked: true }` | 400, 401, 403, 404, 409 đã thích |
| DELETE | `/api/me/likes/:articleId` | — | `{ like_count, liked: false }` | 401, 403, 404 chưa thích |

Token sai hoặc hết hạn ở `GET .../likes` → coi như khách (`liked: false`), không trả 401.

## 8.5 Bình luận – Module C

| Method | Đường dẫn | Input | Output | Lỗi |
|---|---|---|---|---|
| GET | `/api/articles/:id/comments` | `?page&limit` | `[{ id, content, author_name, created_at }]` chỉ approved, mới nhất trước + meta (`total` = số bình luận đã duyệt) | 404 bài không công khai |
| POST | `/api/me/comments` | `{ article_id, content }` | 201 `{ id, article_id, content, status: "pending", created_at }` | 400 (BR29), 401, 403, 404, 409 trùng (BR32) |
| GET | `/api/me/comments` | `?status&page&limit` | `[{ id, article_id, article_title, content, status, created_at, reviewed_at }]` + meta | 401, 403 |
| GET | `/api/admin/comments` | `?status&article_id&q&page&limit` | như trên + `user_email, user_full_name` | 400 |
| PATCH | `/api/admin/comments/:id/status` | `{ status: "approved" \| "hidden" }` | bình luận | 400, 404, 409 sai luồng (BR30) |

## 8.6 Thống kê tương tác – Admin (Module A)

| Method | Đường dẫn | Output |
|---|---|---|
| GET | `/api/admin/stats/interactions` | `{ top_read_7d: [{ article_id, title, reader_count }], top_liked: [{ article_id, title, like_count }], pending_comments }` (top 5) |

API thống kê cũ `/api/admin/stats` giữ nguyên. Chuông Thông báo (W-UI2) đọc thêm `pending_comments`.

**Tổng API mới:** 8 công khai, 8 `/api/me`, 8 `/api/admin` = **24 thao tác**. Mỗi module tự cập nhật `openapi.ts` của mình.

# 9. Web Admin

| Trang | Module | Nội dung |
|---|---|---|
| Giá vàng (mới, menu) | C | Bảng: tên, đơn vị, giá mua, giá bán, hiện/ẩn, cập nhật lúc; nút Thêm, Sửa (hộp thoại), Ẩn/Hiện, Xóa (hỏi xác nhận), Xem lịch sử giá |
| Bình luận (mới, menu) | C | Lọc trạng thái (mặc định Chờ duyệt), tìm theo nội dung; cột: nội dung, người viết, bài, thời gian, trạng thái; nút Duyệt / Ẩn / Hiện lại; bấm tên bài mở bài |
| Thống kê (thêm khối) | A | "Đọc nhiều 7 ngày qua" và "Được thích nhiều nhất" (top 5) |
| Chuông Thông báo | chung | Thêm dòng "n bình luận chờ duyệt" → trang Bình luận |

# 10. Màn App (mỗi màn 1 Activity + 1 XML)

| Màn | Package | Người làm | Dữ liệu |
|---|---|---|---|
| DanhSachDanhMucActivity | moduleA | Dũng (bố cục) | `/api/categories` |
| TienIchActivity | chung | Dũng (bố cục) | — |
| LichActivity + thẻ KhoiLich | moduleA | Dũng | calendar, calendar/month; Đổi ngày bằng DatePickerDialog |
| ThoiTietActivity | moduleA | Dũng | weather, weather/cities; nhớ thành phố bằng SharedPreferences |
| TyGiaActivity | moduleB | Thịnh | exchange-rates |
| GiaVangActivity | moduleC | Khánh | gold-prices, tải trong onResume |
| LichSuDocActivity | moduleA | Dũng | history, reading-streak |
| ChiTietBaiActivity (thêm Thích, Nghe) | moduleB | Thịnh | likes; TextToSpeech |
| BinhLuanActivity | moduleC | Khánh | comments (xem + gửi) |
| BinhLuanCuaToiActivity | moduleC | Khánh | me/comments |

# 11. Tự phản biện (lỗi, chỗ mơ hồ, trường hợp bị bỏ sót)

1. **Đổi tên đường dẫn so với bản phân tích:** bản phân tích ghi tiếng Việt (`/api/tien-ich/...`). Bản này đổi sang tiếng Anh cho khớp API cũ. Nếu Thịnh/Khánh đã đọc bản phân tích thì cần báo lại.
2. **Xóa lịch sử làm mất chuỗi (BR25)** có thể gây khó chịu. Cách khác là tách bảng "ngày đọc" riêng, nhưng phải thêm 1 bảng. Mình chọn đơn giản và ghi rõ trên App.
3. **Thống kê "đọc nhiều"** đếm số người đọc khác nhau trong 7 ngày, không phải số lần mở. Mở 10 lần trong 1 ngày vẫn tính 1.
4. **Tỷ giá không có giá mua/bán** như ngân hàng; thầy có thể hỏi. Câu trả lời: đây là tỷ giá tham khảo, có ghi rõ (BR20).
5. **Giọng đọc tiếng Việt trên máy ảo** chưa kiểm chứng. Nếu không có thì R22 chỉ đạt khi máy ảo cài thêm giọng, hoặc demo bằng điện thoại thật.
6. **Bộ nhớ tạm trên máy chủ** mất khi tắt `npm run dev`: không sao, lần gọi sau lấy lại.
7. **Dịch vụ ngoài** có thể đổi định dạng hoặc giới hạn số lần gọi. Vì App chỉ gọi API của nhóm, nếu cần chỉ sửa máy chủ.
8. **Chưa có:** thông báo đẩy khi bình luận được duyệt, trả lời bình luận, báo cáo bình luận xấu. Cố ý bỏ để kịp hạn.
9. **Token không bắt buộc** ở `GET /api/articles/:id/likes` là kiểu xác thực mới (các API cũ hoặc bắt buộc hoặc không có). Cần thêm hàm dùng chung "xác thực tùy chọn" ở `backend/shared`.

# 12. Câu hỏi cần Dũng quyết

| # | Câu hỏi | Đề xuất của Claude |
|---|---|---|
| Q12 | Danh sách thành phố thời tiết (6 thành phố ở BR19) có cần thêm không? | Giữ 6, thêm sau chỉ là sửa 1 hằng ở máy chủ |
| Q13 | Danh sách 8 ngoại tệ (BR20) có cần đổi không? | Giữ 8 |
| Q14 | Người viết có được tự xóa bình luận của mình không? | Không (BR31), giống phản hồi, bớt 1 API |
| Q15 | Xóa lịch sử đọc có làm mất chuỗi ngày không? | Có (BR25), đơn giản hơn |
| Q16 | Đường dẫn API tiếng Anh như mục 8? | Có, khớp API cũ |

# Cổng duyệt

- [ ] Dũng đồng ý bố cục mục 6 (4 tab, chỗ gắn từng người)
- [ ] Dũng đồng ý BR19–BR34
- [x] Dũng duyệt 18/12 (Q12–Q16 theo đề xuất). Bổ sung 18/12 23:00: Tiện ích dạng thẻ tổng hợp, tỷ giá có ▲/▼ → thêm bảng `exchange_rates` (tổng 6 bảng mới)
- [ ] Đã trả lời Q12–Q16
- [ ] Sau khi duyệt: đưa nội dung vào `docs/spec.md`, `docs/design.md` (Dũng tự commit), rồi soạn prompt bước "Đổi bố cục App"

# Thay đổi sau khi duyệt (19–22/12/2026)

Phần trên là bản Dũng duyệt 18/12, giữ nguyên để đối chiếu. Bảng dưới ghi những gì đã đổi hoặc thêm khi làm thật; chỗ nào khác với phần trên thì **làm theo bảng này**. Các file SQL đều chỉ thêm mới, chạy lại được.

| Ngày | Thay đổi | Ảnh hưởng (bảng/API/màn hình) |
|---|---|---|
| 19/12 | **Nghe đọc bài** dùng giọng đọc có sẵn trên máy (Android TextToSpeech), không dùng dịch vụ ngoài, không gọi API (đúng BR28). | Màn Chi tiết bài (moduleB), nút Nghe |
| 21/12 | **Tab Tiện ích thêm Giá xăng** (moduleA). Thứ tự thẻ mới: Lịch Việt → Thời tiết → Giá xăng → Ngoại tệ → Giá vàng (thay cho thứ tự ở mục 8.1). | API `GET /api/utilities/fuel-prices`; thẻ `KhoiGiaXang` + màn Bảng giá xăng dầu |
| 21/12 | **1 bài thuộc nhiều danh mục**: 1 danh mục chính (`articles.category_id`, giữ nguyên) + các danh mục phụ. Ẩn danh mục chính thì bài không còn công khai; ẩn danh mục phụ thì bài chỉ mất nhãn đó. | `database/06_nhieu_danh_muc.sql`: bảng `article_categories`; API bài viết trả thêm mảng `categories`; Web Admin soạn bài chọn được nhiều danh mục |
| 21/12 | **Giá vàng tự cập nhật** từ nguồn ngoài (vang.today, giá tham khảo, tối đa 15 phút/lần, lỗi thì giữ giá đang lưu). Loại vàng có mã nguồn thì máy chủ tự ghi giá; loại không có mã thì Admin vẫn nhập tay như cũ (BR22 giữ nguyên). | `database/07_gia_vang_tu_dong.sql`: cột `gold_prices.source_code`; API `POST /api/admin/gold-prices/sync`; trang Web "Giá vàng" có nút "Cập nhật giá ngay" |
| 21/12 | **Bình luận tự lọc từ cấm**, thay cho Admin duyệt tay. Bình luận sạch → hiện ngay; có từ cấm → tự ẩn. So khớp nguyên từ / nguyên cụm, không phân biệt hoa thường và dấu. **R23:** gửi xong không còn "Đang chờ duyệt"; bình luận sạch hiện công khai ngay, bị ẩn thì App báo "Bình luận chứa từ không phù hợp nên đã bị ẩn"; "Bình luận của tôi" vẫn thấy trạng thái. **R24:** Admin không phải duyệt; trang Bình luận lọc được "Bị tự ẩn", Admin bỏ ẩn nếu lọc nhầm hoặc ẩn tay; chuông Thông báo đếm "n bình luận bị tự ẩn" thay cho "n bình luận chờ duyệt". **BR30:** bình luận mới do database đặt luôn **Đã duyệt** hoặc **Đã ẩn** (không còn Chờ duyệt); Đã duyệt ⇄ Đã ẩn như cũ; "Chờ duyệt" chỉ còn ở dữ liệu cũ. | `database/08_loc_tu_cam.sql`: bảng `banned_words`, cột `comments.auto_hidden`, `comments.blocked_word`, trigger lọc; API `/api/admin/banned-words`; trang Web "Từ cấm" (mới) |
| 21/12 | **Sửa tài khoản + đổi mật khẩu**: sửa họ tên, số điện thoại, giới tính, địa điểm; đổi mật khẩu phải nhập mật khẩu cũ, đổi xong các phiên cũ bị hủy (App tự đăng nhập lại). | `database/09_ho_so_mo_rong.sql`: cột `profiles.phone`, `gender`, `location`; `GET/PATCH /api/me`, `POST /api/me/password`; màn Sửa tài khoản (moduleC) |
| 21/12 | **Cài đặt hiển thị** trong App: chế độ sáng / tối / theo hệ thống và 4 cỡ chữ, lưu trên máy. | Màn Tài khoản, dòng "Cài đặt hiển thị"; không có API |
| 21/12 | **Lịch Việt: sự kiện sắp tới** (ngày lễ + mùng 1, rằm), có nhãn "Nghỉ lễ" cho ngày nghỉ chính thức; thêm một số ngày lễ và Giao thừa vào danh sách sự kiện (bổ sung BR35). | API `GET /api/utilities/calendar/upcoming`; dòng "Sắp tới" ở thẻ Lịch, mục "Sự kiện sắp tới" ở màn Lịch |
| 22/12 | **Bỏ Game / tab Giải trí** (nhóm chốt). Ô ở màn Tài khoản là "Cài đặt", mở màn Sửa tài khoản. | Màn Tài khoản (moduleC) |
| 22/12 | **Deploy** Web Admin + API lên Vercel; App gọi `https://tech-news-inky.vercel.app` thay cho máy chủ chạy trên máy (`http://10.0.2.2:8000` chỉ còn dùng khi chạy local). | `ApiClient.DIA_CHI_API` (App); database vẫn là Supabase chung |
