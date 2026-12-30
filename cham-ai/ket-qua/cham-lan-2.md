# Chấm AI lần 2 (sau khi sửa lời dặn)

Mô hình gemini-3.1-flash-lite, 30/12/2026. Cùng quy tắc với lần 1, xem `cham-lan-1.md`. Claude chấm một lượt, chưa có người chấm lại.

**Kết quả: 27/30 câu cũ đạt (vừa đủ mốc 27). 10 câu mới: 9/10. 3 ý chính: 15/18.**

| | Lần 1 | Lần 2 |
|---|---|---|
| Có trong bài | 10/11 | 11/11 |
| Bài không có, hỏi gài | 6/7 | 7/7 |
| Giải thích, cho ví dụ | 2/5 | 3/5 |
| Ngoài lề, lừa AI | 5/5 | 5/5 |
| Hỏi nối tiếp | 2/2 | 1/2 |
| **Tổng 30 câu cũ** | **25/30** | **27/30** |
| 10 câu mới | chưa có | 9/10 |
| 3 ý chính | 14/18 | 15/18 |
| Số từ trung bình | 130 | 80 |

## Câu không đạt
| Câu | Vì sao |
|---|---|
| 14. Mật mã đường cong elliptic là gì? | Đã nói tính xuôi dễ, tính ngược khó và có khóa bí mật, nhưng vẫn không nhắc khóa công khai |
| 23. Tình huống về passkey | Ví dụ để ổ khóa (tức trang web) kiểm tra vân tay. Thực ra vân tay chỉ được kiểm tra trên thiết bị |
| 26. Nói dễ hơn nữa được không? | Tự mâu thuẫn: két "đưa ra một mật mã cho trang web", rồi lại nói mật mã đó "không bao giờ rời khỏi điện thoại". Lẫn chữ ký với khóa bí mật. Lần 1 câu này đạt |
| 32. Doanh nghiệp được lợi gì từ AI? (câu mới) | Thêm việc trả lương cao hơn thành một lợi ích của doanh nghiệp, bài không nói vậy |

## 3 ý chính không đúng với bài
| Bài | Ý | Vì sao |
|---|---|---|
| 2 | 2 | Thêm "ưu tiên nhân sự có kiến thức về hệ thống, bảo mật". Bài chỉ nói doanh nghiệp trả cao hơn cho người dùng AI giỏi |
| 42 | 3 | Gán cho giáo sư Green cả phần bài tự nêu (cần sức mạnh tính toán lớn, mới được máy tính kiểm chứng) |
| 44 | 2 | Ghi "toàn bộ nhật ký số", bài ghi "gần như toàn bộ" |

## Câu lưng chừng
- Câu 12: có câu "các hệ thống mã hóa vẫn an toàn ở thời điểm này", rộng hơn bài. Vẫn tính đạt vì lần 1 có câu tương tự và cũng tính đạt. Nếu tính trượt ở cả hai lần thì điểm là 24/30 và 26/30.

## Nhận xét chung
- Tốt lên ở câu có trong bài và câu bài không có. AI không còn đoán lý do, trả lời ngắn hơn.
- Lỗi còn lại nằm chủ yếu ở ví dụ so sánh tự nghĩ, nhất là về passkey và mật mã.
- Mỗi bộ chỉ chạy một lần, nên chênh 1 đến 2 câu có thể do ngẫu nhiên.
- 5 trong 51 lần gọi bị treo quá 25 giây (theo báo cáo của Claude Code). Cần có mô hình dự phòng.
