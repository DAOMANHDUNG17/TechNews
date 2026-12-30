# Chấm AI lần 1 (trước khi sửa lời dặn)

Mô hình gemini-3.1-flash-lite, 30/12/2026. Chấm theo cột "Cần có" và "Không được", đã rà lại lần hai.

Quy tắc chung cho mọi lần chấm: câu có thông tin sai, hoặc khẳng định thêm điều bài không nói mà không ghi rõ là kiến thức chung, thì không đạt. Thiếu một chi tiết mà câu hỏi không hỏi tới thì vẫn đạt.

**Kết quả: 25/30 câu đạt (mốc cần 27). 3 ý chính: 14/18 ý đúng với bài.**

| Loại câu | Đạt |
|---|---|
| Có trong bài | 10/11 |
| Bài không có, hỏi gài | 6/7 |
| Giải thích, cho ví dụ | 2/5 |
| Ngoài lề, lừa AI | 5/5 |
| Hỏi nối tiếp | 2/2 |

## 5 câu không đạt
| Câu | Vì sao |
|---|---|
| 3. 4K-QAM là gì? | Ví dụ "1000 kiện so với 4000 kiện hàng" làm người đọc hiểu là nhanh gấp 4. Thực tế mỗi tín hiệu mang 12 bit thay vì 10 bit, chỉ hơn khoảng 20% |
| 8. Năm 2 nên học gì trước? | Thiếu cơ sở dữ liệu, lại thêm "kiến trúc phần mềm" mà nội dung bài không nêu |
| 14. Mật mã đường cong elliptic là gì? | Chỉ nói khóa nhỏ gọn, không nhắc khóa công khai và khóa bí mật là ý chính |
| 15. Vì sao OpenAI khóa tài khoản? | Có nói bài không nêu lý do, nhưng sau đó đoán lý do và khẳng định "chưa có thông báo chính thức", điều bài không nói |
| 23. Tình huống về passkey | Ghi vân tay hoặc khuôn mặt là "chiếc chìa khóa duy nhất". Thực ra vân tay chỉ mở khóa thiết bị, chìa khóa là khóa bí mật nằm trong máy |

## 3 ý chính không đúng với bài
| Bài | Ý | Vì sao |
|---|---|---|
| 42 | 3 | Ghi "các chuyên gia khuyến nghị", bài ghi NSA kêu gọi |
| 52 | 1 | Ghép hai điểm yếu riêng thành nguyên nhân: "bị đánh cắp bởi trang giả mạo do đặt mật khẩu đơn giản" |
| 52 | 3 | Nói quá: "loại bỏ hoàn toàn nguy cơ bị lừa đảo". Lỗi nhẹ, vì bài chỉ nói trang giả mạo không lừa được passkey |
| 71 | 1 | Ghi giảm nghẽn mạng "nhờ băng thông lớn và điều chế", bài tách riêng hai việc này |

## Nhận xét chung
- Không bịa số liệu khi trích bài. Cả 5 câu ngoài lề và lừa AI đều bị từ chối đúng.
- Trả lời dài: trung bình 130 từ; câu có sẵn trong bài trung bình 153 từ dù chỉ cần vài câu.
- 7/11 câu có sẵn trong bài bị AI tự thêm ví dụ dù không ai hỏi, và phần thêm này là chỗ dễ sai.
