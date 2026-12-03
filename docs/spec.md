# Bước 2 — Đặc tả (Spec) — TechNews 2

> Trạng thái tài liệu: **BẢN NHÁP chờ Dũng duyệt** (03/12/2026). Tập trung vào phần quyết định cấu trúc database.
> Chưa có tên bảng/cột cụ thể: đó là việc của Bước 3 (design.md).

## 1. Thực thể dữ liệu (mức nghiệp vụ)
| Thực thể | Ý nghĩa | Thông tin cần lưu | Module chịu trách nhiệm |
|---|---|---|---|
| Người dùng | Tài khoản Student hoặc Admin | Họ tên, email, vai trò, trạng thái (hoạt động/bị khóa), ngày tạo. Mật khẩu chỉ lưu dạng băm | C (Khánh) |
| Danh mục | Nhóm tin: AI, Lập trình, Bảo mật… | Mã danh mục (duy nhất), tên (duy nhất), mô tả ngắn, thứ tự hiển thị, đang hiển thị/ẩn | A (Dũng) |
| Bài viết | Tin do Admin soạn | Tiêu đề, danh mục, ảnh, mô tả ngắn, nội dung giới thiệu, "Dành cho sinh viên CNTT", tên nguồn, link nguồn, trạng thái, người tạo, ngày tạo/sửa/xuất bản | B (Thịnh) |
| Bài đã lưu | Quan hệ Người dùng – Bài viết | Người dùng, bài viết, thời điểm lưu | B (Thịnh) |
| Phản hồi | Ý kiến sinh viên gửi Admin | Người gửi, loại, tiêu đề, nội dung, bài liên quan (nếu báo link lỗi), trạng thái, lời trả lời, Admin trả lời, thời điểm trả lời | C (Khánh) |

Quan hệ: 1 Danh mục – n Bài viết; 1 Admin – n Bài viết (người tạo); n Người dùng – n Bài viết qua Bài đã lưu; 1 Người dùng – n Phản hồi; 1 Bài viết – n Phản hồi (tùy chọn).

## 2. Yêu cầu chức năng liên quan dữ liệu
| Mã | Yêu cầu | Ưu tiên | Acceptance criteria (kiểm thử được) |
|---|---|---|---|
| R01 | Liệt kê bài công khai, mới nhất trước, có phân trang | Cao | Chỉ trả bài Published thuộc danh mục đang hiển thị; mỗi trang tối đa 20 bài; trang vượt quá trả danh sách rỗng, không lỗi |
| R02 | Lọc bài theo danh mục | Cao | Chọn danh mục X chỉ ra bài của X; danh mục bị ẩn trả rỗng/không tìm thấy |
| R03 | Tìm bài theo từ khóa | Cao | Tìm không phân biệt hoa/thường trong tiêu đề và mô tả ngắn; không ra bài Draft/Hidden; kết quả không lặp giữa các trang |
| R04 | Xem chi tiết bài theo mã | Cao | Bài Published + danh mục hiển thị → trả đủ trường; ngược lại → 404 với người không phải Admin |
| R05 | Admin quản lý danh mục: thêm, sửa, ẩn/hiện | Cao | Tên rỗng hoặc trùng bị từ chối; không xóa cứng danh mục đang có bài |
| R06 | Admin tạo/sửa bài, lưu nháp | Cao | Bản nháp chỉ cần tiêu đề + danh mục; lưu xong đọc lại đúng dữ liệu |
| R07 | Admin xuất bản / ẩn / hiện lại bài | Cao | Chỉ xuất bản khi đủ trường bắt buộc (BR03); đổi trạng thái sai luồng bị từ chối |
| R08 | Student lưu / bỏ lưu / xem bài đã lưu | Cao | Lưu trùng bị chặn ở database; chỉ thấy bài đã lưu của chính mình |
| R09 | Đăng ký, đăng nhập, đăng xuất | Cao | Email trùng bị từ chối; sai mật khẩu không vào được; tài khoản bị khóa không đăng nhập được |
| R10 | Student gửi phản hồi, xem lịch sử và lời trả lời | Cao | Chỉ thấy phản hồi của mình; thấy trạng thái + lời trả lời mới nhất |
| R11 | Admin xem, trả lời, đổi trạng thái phản hồi | Cao | Lọc theo trạng thái; trả lời xong App đọc được |
| R12 | Thống kê cho Admin | Trung bình | Tổng bài, số Published/Draft/Hidden, số danh mục, số phản hồi chưa xử lý; khớp với truy vấn đếm trực tiếp trên database |
| R13 | Admin xem danh sách tài khoản, khóa/mở | Trung bình | Không đổi được vai trò từ giao diện công khai; Admin không tự khóa chính mình |

## 3. Business rules
| Mã | Quy tắc |
|---|---|
| BR01 | Bài viết có đúng 3 trạng thái: **Draft** (nháp), **Published** (đã xuất bản), **Hidden** (đã ẩn). Bài mới tạo luôn là Draft. |
| BR02 | Chuyển trạng thái hợp lệ: Draft → Published; Published → Hidden; Hidden → Published; Hidden → Draft (để sửa lại). **Không** xóa cứng bài; "xóa" = chuyển Hidden. |
| BR03 | Chỉ được xuất bản khi đủ: tiêu đề, danh mục đang hiển thị, mô tả ngắn, nội dung giới thiệu, tên nguồn, link nguồn bắt đầu bằng `https://`. Ảnh và mục "Dành cho sinh viên CNTT" không bắt buộc. |
| BR04 | Ngày xuất bản được ghi ở lần xuất bản **đầu tiên** và giữ nguyên khi ẩn rồi hiện lại (để thứ tự "mới nhất" không nhảy). |
| BR05 | Bài chỉ hiện với người dùng App khi **bài Published VÀ danh mục đang hiển thị**. |
| BR06 | Ẩn danh mục **không** đổi trạng thái các bài bên trong; bài chỉ tạm biến mất khỏi App. Hiện lại danh mục → bài Published xuất hiện lại. Admin vẫn thấy và sửa được các bài đó. |
| BR07 | Không xóa cứng danh mục đang có bài (kể cả bài Draft/Hidden). Danh mục chưa có bài nào được phép xóa. |
| BR08 | Tên danh mục và mã danh mục là duy nhất (không phân biệt hoa/thường). |
| BR09 | Mỗi cặp (người dùng, bài viết) chỉ có tối đa 1 bản lưu; database tự chặn trùng. |
| BR10 | Danh sách "Bài đã lưu" chỉ hiển thị bài còn công khai (BR05). Bài bị ẩn vẫn giữ bản lưu, hiện lại khi bài công khai lại. |
| BR11 | Vai trò chỉ có **student** và **admin**. Đăng ký từ App luôn là student. Admin chỉ được tạo/cấp bởi nhóm phát triển trực tiếp trong database. |
| BR12 | Tài khoản bị khóa không đăng nhập và không gọi được API riêng tư; dữ liệu cũ (bài đã lưu, phản hồi) được giữ nguyên. |
| BR13 | Phản hồi có 4 loại: Góp ý, Báo lỗi ứng dụng, Đề xuất chủ đề, Báo link lỗi (loại này bắt buộc gắn bài viết). |
| BR14 | Phản hồi có 3 trạng thái: **Mới** → **Đang xử lý** → **Đã xử lý**. Cho phép Admin chuyển thẳng Mới → Đã xử lý. Không quay ngược từ Đã xử lý. |
| BR15 | Mỗi phản hồi có **tối đa 1 lời trả lời** của Admin (sửa được, lưu người trả lời và thời điểm sửa gần nhất). Student không sửa/xóa phản hồi sau khi gửi. |
| BR16 | Chống gửi trùng: cùng một người dùng không gửi 2 phản hồi giống hệt nội dung trong vòng 1 phút. |
| BR17 | Mọi thao tác ghi (tạo/sửa bài, danh mục, trả lời phản hồi, khóa tài khoản) chỉ Admin làm được và được kiểm tra **ở máy chủ**, không chỉ ẩn nút trên giao diện. |
| BR18 | Máy chủ lấy mã người dùng từ phiên đăng nhập, không tin mã người dùng do App gửi lên. |

## 4. Phân quyền
| Vai trò | Được làm | Không được làm |
|---|---|---|
| Khách | Xem danh mục hiển thị, danh sách/tìm kiếm/chi tiết bài công khai | Lưu bài, gửi phản hồi, mọi API Admin (→ 401) |
| Student | Như Khách + lưu/bỏ lưu bài, xem bài đã lưu của mình, gửi/xem phản hồi của mình, xem/sửa hồ sơ (họ tên) | Xem dữ liệu của người khác, đổi vai trò, mọi API Admin (→ 403) |
| Admin | Toàn quyền danh mục, bài viết (mọi trạng thái), phản hồi, xem/khóa tài khoản, thống kê | Xem mật khẩu người dùng; tự khóa hoặc tự hạ quyền chính mình |

## 5. Trường hợp biên và ngoại lệ
- Danh mục bị ẩn khi sinh viên đang xem bài thuộc danh mục đó → lần tải lại tiếp theo trả 404 "Bài viết không còn khả dụng".
- Bài đã lưu bị ẩn → biến mất khỏi danh sách đã lưu nhưng bản lưu không bị xóa (BR10).
- Phản hồi "Báo link lỗi" gắn với bài sau đó bị ẩn → Admin vẫn xem được phản hồi và bài liên quan.
- Tài khoản bị khóa nhưng còn phiên đăng nhập cũ → API riêng tư trả 403.
- Admin đang sửa bài, Admin khác (nếu có) cũng sửa → lần lưu sau ghi đè (MVP chấp nhận, ghi chú trong báo cáo).
- Từ khóa tìm kiếm rỗng hoặc chỉ có khoảng trắng → coi như không lọc theo từ khóa.
- Link nguồn không phải `https://` hoặc rỗng → không cho xuất bản (nháp vẫn lưu được).
- Độ dài: tiêu đề ≤ 200 ký tự, mô tả ngắn ≤ 500, nội dung phản hồi 10–2000 ký tự, tên danh mục ≤ 50.

## 6. Câu hỏi còn mở (cần Dũng quyết)
| # | Câu hỏi | Đề xuất của Claude |
|---|---|---|
| Q1 | Đăng nhập: dùng **Supabase Auth** (có sẵn băm mật khẩu, phiên, token) hay tự viết bảng users + băm mật khẩu trong Next.js? | Supabase Auth + bảng hồ sơ riêng chứa vai trò. Khánh vẫn làm phần khó: kiểm tra phiên và phân quyền ở API (C08). Đang hỏi bằng thẻ quyết định. |
| Q2 | App/Web gọi database **qua API Next.js** hay gọi thẳng Supabase? | Mọi thứ qua API Next.js (đúng bảng phân công: mỗi người có phần Backend). Vẫn bật RLS trên mọi bảng để chặn truy cập thẳng bằng key công khai. |
| Q3 | Tên bảng/cột trong database: tiếng Anh (`articles`, `categories`… như bảng phân công) hay tiếng Việt không dấu (`bai_viet`, `danh_muc`)? | Tiếng Anh cho bảng/cột (khớp bảng phân công, quen thuộc với Supabase); biến/hàm Java/TS vẫn tiếng Việt không dấu theo AGENTS.md. |
| Q4 | Khóa/mở tài khoản (C06) có đưa vào MVP không? | Có, chỉ cần 1 cột trạng thái, chi phí nhỏ. |
| Q5 | Phản hồi: 1 lời trả lời (BR15) hay hội thoại nhiều lượt? | 1 lời trả lời, đủ cho "hai chiều" và dễ trình bày. |
| Q6 | Ảnh bài viết: chỉ nhập link ảnh, hay upload lên Supabase Storage? | Giai đoạn đầu chỉ nhập link ảnh `https://`; Storage để sau nếu còn thời gian. |

## Cổng duyệt
- [ ] Mỗi yêu cầu có acceptance criteria
- [ ] Dũng đồng ý BR01–BR18 (đặc biệt BR02 luồng trạng thái, BR06 ẩn danh mục, BR15 phản hồi)
- [ ] Đã trả lời Q1–Q6
