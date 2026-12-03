# Bước 5–6 — Báo cáo kiểm thử

| Mã test | Yêu cầu (R..) | Môi trường (mock/local/QA/cloud) | Các bước | Kết quả mong đợi | Kết quả thực tế | Minh chứng (ảnh/log) | Trạng thái |
|---|---|---|---|---|---|---|---|
| TC01 | R01 | local |  |  |  | [chèn ảnh] |  |
| DB-LOCAL-01 | BR01–BR16, RLS | local (Postgres 16 mô phỏng Supabase, KHÔNG phải Supabase cloud) | Chạy 00→01→02→03 hai lần, rồi `database/test-local/kiem_thu.sql` | 36/36 ca PASS, seed không nhân đôi | 36/36 PASS (03/12/2026) | Log trong mô tả PR | PASS (local) |
| DB-CLOUD-01 | Cài đặt DB + seed | cloud (Supabase chung) | Chạy 01 → 02 → tạo 3 user Auth → 03 trong SQL Editor | categories 7 · articles 9 · public_articles 6 · profiles 3 · feedback 1 | 7 · 9 · 6 · 3 · 1 (Dũng chạy 03/12/2026) | Bảng kết quả Dũng gửi trong thread dự án 03/12/2026; [chèn ảnh SQL Editor khi làm báo cáo] | PASS |
| DB-CLOUD-02 | BR01–BR16, RLS | cloud (Supabase chung) | Thử lại các ca của kiem_thu.sql trên cloud (hoặc qua API ở Bước 5) | Như DB-LOCAL-01 | Chưa chạy | — | Chưa chạy |
| W01-1 | W01 khởi tạo | local (Windows, Node 24.15.0) | Xóa `web/node_modules`, `npm ci`, `npm run dev` | Chạy được, không lỗi | `added 411 packages`, không `ERR!`; dev `✓ Ready in 378ms` | Log terminal (Claude Code, 03/12/2026) | PASS |
| W01-2 | W01 khởi tạo | local | Mở `http://localhost:3000`, tải lại `/admin` | Sang `/admin`, Card + Button đúng kiểu Ant Design; F5 không mất style | `/` → HTTP 307 → `/admin`; `/admin` 200, title "TechNews Admin", `<html lang="vi">`; HTML SSR có sẵn CSS Ant Design kể cả biến `--ant-color-primary` (bản đầu thiếu → nháy style, đã sửa); ảnh Edge headless có JS và HTML SSR bỏ script đều thấy Card viền + Button primary xanh | Ảnh chụp Edge headless (máy Claude Code, chưa đưa vào repo); [Dũng chụp lại trên trình duyệt khi làm báo cáo] | PASS |
| W01-3 | W01 khởi tạo | local | `npm run lint` | Không có error | `eslint .` exit 0, không in lỗi | Log terminal | PASS |
| W01-4 | W01 khởi tạo | local | `npm run build` | Thành công, không lỗi TypeScript | `✓ Compiled successfully`, `Finished TypeScript`, 3 route tĩnh `/`, `/_not-found`, `/admin`; exit 0 | Log terminal | PASS |
| W01-5 | W01 luật import | local | Thêm `import { createClient } from "@supabase/supabase-js";` vào `frontend/moduleA/thu.ts`, lint | Báo lỗi tiếng Việt; xóa file thì hết | `error … Frontend không được dùng Supabase trực tiếp; key Supabase chỉ nằm ở máy chủ…` (no-restricted-imports); xóa file → lint exit 0 | Log terminal | PASS |
| W01-6 | W01 luật import | local | `frontend/moduleA/thu.ts`: `import "@/frontend/moduleB/x";`, lint | Báo lỗi; xóa file thì hết | `error … frontend/moduleA không được import code của frontend/moduleB…`; xóa file → lint exit 0 | Log terminal | PASS |
| W01-7 | W01 luật import | local | `backend/moduleA/thu.ts`: `import { Button } from "antd";`, lint | Báo lỗi; xóa file thì hết | `error … Backend không được dùng Ant Design; giao diện chỉ nằm trong frontend/`; xóa file → lint exit 0. Thử thêm: frontend→`@/backend/shared`, backend→`@/frontend/shared`, `backend/moduleB`→`../moduleC` đều báo lỗi | Log terminal | PASS |
| W01-8 | W01 bảo mật | local | Tạo `web/.env.local`, `git status` | `.env.local` không xuất hiện; xóa sau đó | 0 dòng chứa `env.local` trong `git status --short --untracked-files=all`; đã xóa file | Log terminal | PASS |
| W01-9 | W01 phiên bản | local | `Select-String package.json -Pattern '"\^\|"~\|"latest"'` | Không có `^`, `~`, `latest` | 0 dòng | Log terminal | PASS |
| W01b-1 | W01b cổng 8000 | local (Windows, Node 24.15.0) | `npm run dev`, gọi `http://localhost:8000/`, `/admin` và `http://localhost:3000/` | Chạy ở 8000; `/` → `/admin`; 3000 không còn | Log `next dev -p 8000`, `Local: http://localhost:8000`, `✓ Ready in 465ms`; `/` HTTP 307; `/admin` 200 có chữ "đang xây dựng"; 3000 không phản hồi | Log terminal (Claude Code, 03/12/2026) | PASS |
| W01b-2 | W01b cổng 8000 | local | `npm run lint`, `npm run build` | Không lỗi | lint exit 0 không in lỗi; build `✓ Generating static pages (5/5)`, route `/`, `/_not-found`, `/admin` | Log terminal | PASS |

> Chỉ ghi PASS khi có minh chứng. Thiếu ảnh thì ghi rõ vị trí cần bổ sung.
