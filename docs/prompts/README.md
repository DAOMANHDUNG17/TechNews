# Prompt giao việc cho Claude Code (VS Code)

Mỗi file là **1 task** trong `docs/tasks.md`. Dán **toàn bộ nội dung** một file vào Claude Code, làm xong, kiểm tra, rồi mới sang file tiếp theo.

| Thứ tự | File | Task | Người | Phụ thuộc |
|---|---|---|---|---|
| 1 | `W01.md` | Khởi tạo project Next.js + Ant Design + cây thư mục module | Dũng | PR #4, #6 đã merge |
| 2 | `W02.md` | BE: nền backend (Supabase, hàm trả JSON, phân trang, `/api/health`, `goi-api.ps1`) | Dũng | W01 PASS |
| 3 | `W04.md` | FE: nền frontend (`goiApi`, định dạng, khung trang Admin) | Dũng | W01 PASS (làm song song W02 được) |

W03 (Khánh) và W05 (Khánh) chưa có prompt: viết khi Khánh sẵn sàng.

## Trước khi dán prompt đầu tiên (Dũng làm tay, 1 lần)
```powershell
cd D:\TechNews
git checkout dev/dung
git pull origin dev/dung        # mong đợi: có docs/tasks.md mới và docs/prompts/
git status                      # mong đợi: "nothing to commit, working tree clean"
node -v                         # mong đợi: v20 trở lên (khuyên dùng bản LTS mới nhất)
```

## Sau mỗi task
1. Đọc báo cáo của Claude Code, tự chạy lại các lệnh kiểm tra trong prompt.
2. Gửi báo cáo + ảnh/log vào thread dự án để Reviewer (Bước 5) kiểm tra.
3. Chỉ ghi PASS vào `docs/test-report.md` khi đã tự chạy và thấy đúng kết quả.
