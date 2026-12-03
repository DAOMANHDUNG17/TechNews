# Bước 1 — Ý định (Intent) — TechNews 2

> Trạng thái tài liệu: **ĐÃ DUYỆT** bởi Dũng (03/12/2026). Viết ở mức đủ để thiết kế database dùng chung.
> Nguồn: Bảng phân công V2.0 (01/12/2026, tên cũ "IT Pulse") + các quyết định Dũng chốt ngày 03/12/2026.

## Vấn đề cần giải quyết
- Sinh viên CNTT cần một nơi đọc tin công nghệ đã được chọn lọc, phân theo danh mục, tìm được theo từ khóa, có dẫn link nguồn gốc rõ ràng.
- Nhóm cần một hệ thống có **tương tác hai chiều**: Admin soạn/xuất bản tin trên Website → sinh viên đọc trên App Android; sinh viên gửi phản hồi trên App → Admin trả lời trên Website → sinh viên xem lại trên App.
- Về mặt làm nhóm: cả 3 thành viên phải dùng **một database chung, đồng nhất**, không ai tự cài database riêng.

## Người dùng / bên liên quan
| Vai trò | Dùng gì | Mô tả |
|---|---|---|
| Sinh viên (Student) | App Android | Đọc tin, lọc theo danh mục, tìm kiếm, lưu bài, gửi phản hồi, xem trả lời |
| Khách (chưa đăng nhập) | App Android | Đọc tin công khai; muốn lưu bài/gửi phản hồi thì phải đăng nhập |
| Quản trị viên (Admin) | Website Admin | Quản lý danh mục, soạn/xuất bản/ẩn bài, trả lời phản hồi, xem thống kê, xem/khóa tài khoản |
| Nhóm 3 thành viên + giảng viên | Repo, báo cáo | Dũng (TV1, Module A), Thịnh (TV2, Module B), Khánh (TV3, Module C); thầy chấm, có thể yêu cầu sửa code Java/XML trực tiếp |

## Phạm vi
| Làm | Không làm |
|---|---|
| App Android (Java + XML): Trang chủ, danh mục, tìm kiếm, chi tiết bài, mở link gốc, lưu bài, đăng ký/đăng nhập, hồ sơ, phản hồi | Lấy tin tự động (RSS/crawl), gợi ý bằng AI |
| Website Admin (TypeScript + Ant Design): thống kê, danh mục, danh sách bài, soạn bài, phản hồi, tài khoản | Bình luận công khai dưới bài, chat thời gian thực |
| Backend Next.js (API cho App và Web) | Thông báo đẩy (push notification) |
| Database Supabase cloud dùng chung, có file SQL tạo bảng + dữ liệu mẫu chạy lại được | Thanh toán, quảng cáo, đa ngôn ngữ |
| Phân quyền Student / Admin, kiểm tra ở máy chủ | Nhiều cấp Admin (biên tập viên, super admin…) |

## Tiêu chí thành công (đo được)
- [ ] Toàn bộ bảng được tạo bằng 1 bộ file SQL; chạy lại trên Supabase trống ra đúng cấu trúc, không lỗi.
- [ ] Có dữ liệu mẫu: ≥ 5 danh mục, ≥ 20 bài (giai đoạn cuối), 1 Admin + 2 Student thử nghiệm (không dùng dữ liệu cá nhân thật).
- [ ] Bài Draft/Hidden, hoặc bài thuộc danh mục bị ẩn, **không** xuất hiện ở App (TC01, TC03).
- [ ] Admin xuất bản bài → App thấy sau khi tải lại (TC02).
- [ ] Một tài khoản không lưu trùng cùng 1 bài (TC04); không thấy bài đã lưu / phản hồi của người khác.
- [ ] Phản hồi đi hai chiều App → Web → App (TC05, TC06).
- [ ] Student gọi API Admin bị từ chối 403; chưa đăng nhập gọi API riêng tư bị 401 (TC07).
- [ ] Code Android chia theo module, mỗi màn hình 1 Activity/Fragment + 1 file XML rõ tên, để sửa nhanh khi thầy yêu cầu.

## Ràng buộc
- Thời hạn: chưa có hạn nộp chính thức; mục tiêu hoàn thành sớm. Thứ tự làm: **Database → Website Admin → App Android**.
- Công nghệ (đã chốt 03/12): Android Java + XML; Backend Next.js; Database Supabase (cloud, 1 project chung); Website Admin TypeScript + Ant Design. Nguồn tin: Admin tự soạn.
- Yêu cầu nộp bài: báo cáo Word Times New Roman 13; minh chứng ảnh/video theo từng đầu việc A/B/C. Đề bài chính thức của thầy: **chưa có bản gốc để đối chiếu**.
- Bảo mật: không đưa key Supabase, mật khẩu, nội dung `.env` lên repo hoặc chat.

## Cổng duyệt
- [x] Dũng đồng ý phạm vi Làm / Không làm ở trên
- [x] Dũng đồng ý tiêu chí thành công
- [ ] Nhóm (Thịnh, Khánh) được thông báo phạm vi — chưa xác minh
