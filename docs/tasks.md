# Bước 4 — Kế hoạch task: Website Admin + API — TechNews 2

> Trạng thái: **BẢN NHÁP chờ Dũng duyệt** (03/12/2026).
> Dựa trên: `docs/spec.md` (BR01–BR18, đã duyệt), `docs/design.md` (DB đã chạy cloud — DB-CLOUD-01 PASS; API contract ở PR #4), bảng phân công V2.0.
> Phạm vi giai đoạn này: **Website Admin + API Next.js**. App Android lập kế hoạch ở giai đoạn sau.
> Chưa có dòng code nào; mọi kết quả trong file này là **đề xuất**.

## 0. Điều kiện trước khi bắt đầu code

| # | Điều kiện | Trạng thái |
|---|---|---|
| P1 | PR #4 (API contract) được merge vào `dev/dung` | **Chưa** — PR #4 còn mở; task bên dưới viết theo nội dung PR #4 |
| P2 | Thịnh, Khánh đã đọc `docs/design.md` phần API và nhận task của mình | Chưa |
| P3 | Mỗi người có `.env.local` riêng (Dũng gửi key qua kênh riêng, **không** qua GitHub/chat nhóm công khai) | Chưa |
| P4 | Chốt Q9–Q11 ở mục 9 | Chưa |

## 1. Tách Backend / Frontend trong Web

Website Admin và API vẫn nằm **chung 1 project Next.js** (Q7, chạy chung 1 lệnh `npm run dev`), nhưng code chia thành **2 phần tách biệt**, nhìn tên thư mục là biết phần nào:

| | **Backend (BE)** — API | **Frontend (FE)** — Website Admin |
|---|---|---|
| Làm gì | Nhận yêu cầu HTTP, kiểm tra quyền, kiểm tra dữ liệu, truy vấn Supabase, trả JSON | Vẽ trang bằng Ant Design, gọi API, hiện kết quả/lỗi |
| Chạy ở đâu | Máy chủ Next.js | Trình duyệt của Admin |
| Thư mục route | `src/app/(backend)/api/**/route.ts` | `src/app/(frontend)/**/page.tsx` |
| Thư mục code riêng | `src/backend/` | `src/frontend/` |
| Được dùng | `@supabase/supabase-js`, key trong `.env.local`, `src/shared/` | `antd`, `@ant-design/icons`, `src/shared/` |
| **Không được dùng** | `antd`, bất cứ gì trong `src/frontend/` | `@supabase/*`, bất cứ gì trong `src/backend/`, biến môi trường chứa key |
| Ai dùng kết quả | Website Admin **và** App Android (cùng 1 API) | Chỉ Admin |

**Quy tắc vàng:** Frontend **chỉ nói chuyện với Backend qua HTTP** (`fetch` tới `/api/...` bằng hàm `goiApi`), giống hệt App Android. Không import thẳng hàm backend, không gọi Supabase từ trang Web. Nhờ vậy: API mà Web dùng được thì Android cũng dùng được, và key Supabase không bao giờ tới trình duyệt.

Cách ép quy tắc (làm trong W01/W02, không phụ thuộc trí nhớ):
- Mọi file trong `src/backend/` có dòng `import "server-only";` → lỡ import vào trang Web là `npm run build` báo lỗi.
- ESLint `no-restricted-imports`: trong `src/app/(frontend)/**` và `src/frontend/**` cấm import `@/backend/*` và `@supabase/*`; trong `src/app/(backend)/**` và `src/backend/**` cấm import `antd` và `@/frontend/*` → `npm run lint` báo lỗi.
- `(backend)` và `(frontend)` là *route group* của Next.js: dấu ngoặc **không** xuất hiện trong URL, nên đường dẫn vẫn đúng contract (`/api/articles`, `/admin/danh-muc`).

```
web/
├── .env.example                 # chỉ placeholder, được commit
├── .env.local                   # key thật, KHÔNG commit
├── eslint.config.mjs            # có luật cấm import chéo BE ↔ FE (W01)
├── scripts/goi-api.ps1          # Goi-Api, Lay-Token: thử API bằng PowerShell (W02)
└── src/
    ├── app/
    │   ├── layout.tsx                         # gốc: html/body + bọc Ant Design (W01)
    │   │
    │   ├── (backend)/api/                     # ══════ BACKEND: chỉ route.ts ══════
    │   │   ├── health/route.ts                          # W02 — Dũng
    │   │   ├── categories/route.ts                      # W06 — Dũng (A08)
    │   │   ├── articles/route.ts                        # W06 — Dũng (A08)
    │   │   ├── articles/[id]/route.ts                   # W14 — Thịnh (B09)
    │   │   ├── auth/{login,register,refresh,logout}/route.ts  # W03, W19 — Khánh (C08)
    │   │   ├── me/route.ts                              # W03, W19 — Khánh
    │   │   ├── me/favorites/**                          # W18 — Thịnh (B09)
    │   │   ├── me/feedback/**                           # W20 — Khánh (C09)
    │   │   └── admin/
    │   │       ├── stats/route.ts                       # W11 — Dũng (A09)
    │   │       ├── categories/**                        # W07 — Dũng (A05)
    │   │       ├── articles/route.ts                    # GET: W09 Dũng (A06) · POST: W15 Thịnh (B08)
    │   │       ├── articles/[id]/route.ts               # W15 — Thịnh (B08)
    │   │       ├── articles/[id]/status/route.ts        # W17-BE — Thịnh (B06)
    │   │       ├── feedback/**                          # W21-BE — Khánh (C09)
    │   │       └── users/**                             # W22-BE — Khánh (C06)
    │   │
    │   └── (frontend)/                        # ══════ FRONTEND: chỉ page.tsx/layout.tsx ══════
    │       ├── page.tsx                                 # "/" → chuyển sang /admin (W01)
    │       ├── login/page.tsx                           # W05 — Khánh (C04)
    │       └── admin/
    │           ├── layout.tsx                           # W04 — Dũng (khung menu + header)
    │           ├── page.tsx                             # W12 — Dũng (A04/A09 Thống kê)
    │           ├── danh-muc/page.tsx                    # W08 — Dũng (A05)
    │           ├── bai-viet/page.tsx                    # W10 — Dũng (A06)
    │           ├── bai-viet/moi/page.tsx                # W16 — Thịnh (B04/B05)
    │           ├── bai-viet/[id]/page.tsx               # W16, W17-FE — Thịnh (B05/B06)
    │           ├── phan-hoi/page.tsx                    # W21-FE — Khánh (C05)
    │           └── tai-khoan/page.tsx                   # W22-FE — Khánh (C06)
    │
    ├── backend/                               # ══════ BACKEND: code dùng lại ══════
    │   ├── supabase-may-chu.ts      # W02 — taoSupabaseQuanTri(), taoSupabaseCongKhai()
    │   ├── phan-hoi.ts              # W02 — traVeDuLieu, traVeDanhSach, traVeLoi, doiLoiDatabase
    │   ├── phan-trang.ts            # W02 — docPhanTrang
    │   ├── tim-kiem.ts              # W06 — thoatKyTuTimKiem
    │   ├── xac-thuc.ts              # W03 — Khánh: layNguoiDung, yeuCauDangNhap, yeuCauAdmin
    │   └── truy-van/                # Mỗi người 1 file truy vấn Supabase của mình
    │       ├── tin-cong-khai.ts     # Dũng (W06)
    │       ├── danh-muc.ts          # Dũng (W07)
    │       ├── bang-bai.ts          # Dũng (W09)
    │       ├── thong-ke.ts          # Dũng (W11)
    │       ├── bai-viet.ts          # Thịnh (W14, W15, W17-BE)
    │       ├── bai-da-luu.ts        # Thịnh (W18)
    │       ├── tai-khoan.ts         # Khánh (W03, W19, W22-BE)
    │       └── phan-hoi-sv.ts       # Khánh (W20, W21-BE)
    │
    ├── frontend/                              # ══════ FRONTEND: code dùng lại ══════
    │   ├── goi-api.ts               # W04 — goiApi(): fetch + gắn token + xử lý {data}/{error}/401
    │   ├── dinh-dang.ts             # W04 — hienNgayGio (UTC → giờ VN), nhãn trạng thái tiếng Việt
    │   └── components/
    │       ├── KhungAdmin.tsx       # W04 — Dũng
    │       ├── BaoVeAdmin.tsx       # W05 — Khánh
    │       ├── danh-muc/…, thong-ke/…            # Dũng
    │       ├── bai-viet/FormBaiViet.tsx          # Thịnh
    │       └── phan-hoi/…, tai-khoan/…           # Khánh
    │
    └── shared/
        └── kieu-du-lieu.ts          # W02 — chỉ khai báo type theo contract (ArticleCard, Category…); BE và FE cùng dùng
```

**Một API backend gồm 2 lớp** (giúp trả lời khi thầy hỏi "dữ liệu đi qua đâu"):
1. `route.ts` — "người gác cổng": gọi `yeuCauAdmin`/`yeuCauDangNhap` → đọc và kiểm tra input (400) → gọi hàm trong `truy-van/` → trả JSON bằng `traVeDuLieu` / `traVeLoi`. Không viết câu truy vấn ở đây.
2. `backend/truy-van/<module>.ts` — "người làm việc với database": chỉ chứa hàm như `layDanhSachDanhMuc()`, `themDanhMuc(duLieu)`; ném lỗi Supabase lên để `doiLoiDatabase` đổi thành 404/409.

**Một trang frontend** chỉ có: gọi `goiApi(...)` → giữ dữ liệu trong `useState` → vẽ bằng Ant Design → lỗi thì `message.error(loi.message)`. Trang không tự kiểm tra quyền; quyền do backend quyết định.

**Mỗi chức năng = 1 cặp task BE + FE** ở bảng mục 3. Làm BE trước, thử bằng `Goi-Api` cho PASS, rồi mới làm FE. FE có thể vẽ trước bằng dữ liệu giả trong lúc chờ BE.

## 2. Quy ước chung cho mọi task

- **Nhánh:** mỗi người làm trên nhánh của mình (`dev/dung`, `dev/thinh`, `dev/khanh`), xong task thì mở PR vào `develop`, 1 người khác xem trước khi merge (xem Q11).
- **Mỗi PR = 1 task** (hoặc 1 phần task), tên PR có mã task, ví dụ `W05 A05: API quản lý danh mục`.
- **Không commit** `.env.local`, mật khẩu, token. Trong ví dụ thử API, mật khẩu nhập bằng `Read-Host`, không ghi vào file.
- **Tên biến/hàm** tiếng Việt không dấu (`layDanhSachBai`, `kiemTraQuyen`); **chữ trên giao diện** tiếng Việt có dấu. Riêng đường dẫn API và tên trường JSON theo contract (tiếng Anh, snake_case).
- **Lệnh kiểm tra chung** (chạy trong `web/`), áp dụng cho mọi task:
  ```powershell
  npm run lint     # mong đợi: không có error
  npm run build    # mong đợi: "Compiled successfully", không lỗi TypeScript
  ```
- **Thử API:** chạy `npm run dev`, mở cửa sổ PowerShell khác:
  ```powershell
  . .\scripts\goi-api.ps1                     # nạp hàm Goi-Api (dấu chấm + cách ở đầu)
  Goi-Api GET "/api/categories"               # in mã HTTP + JSON
  $token = Lay-Token "admin@technews.test"    # hỏi mật khẩu, trả access_token (cần W03)
  Goi-Api GET "/api/admin/stats" -Token $token
  ```
- **Dữ liệu cloud dùng chung:** mọi người cùng ghi vào 1 database. Dữ liệu thử phải có tiền tố `TEST-` (ví dụ danh mục `TEST-Danh mục`), thử xong thì xóa (danh mục) hoặc chuyển Hidden (bài — không có API xóa bài). Không chạy `00_reset.sql`.
- **Ghi kết quả:** mỗi task xong ghi 1 dòng vào `docs/test-report.md` (mã ca thử, kết quả thật, ảnh/link) và 1 dòng vào `docs/progress.md`. Chỉ ghi PASS khi đã chạy và có minh chứng.
- **Số liệu mẫu** (sau `03_seed.sql`, nếu chưa ai sửa): 7 danh mục (6 hiện, `blockchain` ẩn); 9 bài = 7 published (6 công khai + 1 thuộc danh mục ẩn), 1 draft, 1 hidden; 1 phản hồi `new`.

## 3. Bảng tổng hợp

Ước lượng: 1 buổi ≈ 3–4 giờ. Trạng thái: Chưa làm / Đang làm / PASS / PARTIAL / FAIL / BLOCKED.

| Mã | Phần | Task | Người | Mã V2.0 | Phụ thuộc | Ước lượng | Trạng thái |
|---|---|---|---|---|---|---|---|
| **Giai đoạn 0 — Khung chung (làm trước, chặn các task khác)** ||||||||
| W01 | Chung | Khởi tạo project Next.js + TypeScript + Ant Design; tạo 2 nhánh thư mục `(backend)`/`(frontend)`, `backend/`, `frontend/`, `shared/`; luật ESLint cấm import chéo | Dũng | (chung) | P1 | 0,5 buổi | Chưa làm |
| W02 | **BE** | Nền backend: kết nối Supabase, `phan-hoi`, `phan-trang`, `shared/kieu-du-lieu`, `/api/health`, `goi-api.ps1` | Dũng | (chung) | W01 | 1 buổi | Chưa làm |
| W03 | **BE** | Xác thực dùng chung `backend/xac-thuc.ts` + `POST /api/auth/login`, `GET /api/me` | Khánh | C08 (phần 1) | W02 | 1 buổi | Chưa làm |
| W04 | **FE** | Nền frontend: `goiApi`, `dinh-dang`, khung trang Admin (menu trái, header, Đăng xuất) | Dũng | (chung) | W01 | 0,5 buổi | Chưa làm |
| W05 | **FE** | Trang Đăng nhập Admin + `BaoVeAdmin` chặn trang `/admin/*` | Khánh | C04 | W03, W04 | 1 buổi | Chưa làm |
| **Giai đoạn 1 — Dũng (Module A)** ||||||||
| W06 | **BE** | API công khai `GET /api/categories`, `GET /api/articles` (lọc, tìm, phân trang) — cho App Android | Dũng | A08 | W02 | 1,5 buổi | Chưa làm |
| W07 | **BE** | API quản lý danh mục `/api/admin/categories` (GET, POST, PATCH, DELETE) | Dũng | A05 | W03 | 1 buổi | Chưa làm |
| W08 | **FE** | Trang quản lý Danh mục | Dũng | A05 | W05, W07 | 1 buổi | Chưa làm |
| W09 | **BE** | API bảng bài Admin `GET /api/admin/articles` | Dũng | A06 | W03 | 0,5 buổi | Chưa làm |
| W10 | **FE** | Trang bảng bài viết (lọc, tìm, nút Sửa → form của Thịnh) | Dũng | A06 | W05, W09 | 1 buổi | Chưa làm |
| W11 | **BE** | API thống kê `GET /api/admin/stats` | Dũng | A09 | W03 | 0,5 buổi | Chưa làm |
| W12 | **FE** | Trang Thống kê: thẻ số liệu + bảng theo danh mục | Dũng | A04 + A09 | W05, W11 | 1 buổi | Chưa làm |
| W13 | Kiểm thử | Đồng bộ Web → API công khai (TC01–TC03) | Dũng + Thịnh | A09, A10 | W06, W12, W17-FE | 0,5 buổi | Chưa làm |
| **Giai đoạn 1 — Thịnh (Module B)** ||||||||
| W14 | **BE** | API chi tiết bài công khai `GET /api/articles/:id` — cho App Android | Thịnh | B09 | W02 | 0,5 buổi | Chưa làm |
| W15 | **BE** | API quản lý bài: `GET/PATCH /api/admin/articles/:id`, `POST /api/admin/articles` | Thịnh | B08 | W03 | 1,5 buổi | Chưa làm |
| W16 | **FE** | Form soạn/sửa bài + Xem trước + Lưu nháp | Thịnh | B04 + B05 | W05, W15 (+ W10 để mở từ bảng) | 1,5 buổi | Chưa làm |
| W17-BE | **BE** | API đổi trạng thái `POST /api/admin/articles/:id/status` | Thịnh | B06 | W15 | 0,5 buổi | Chưa làm |
| W17-FE | **FE** | Nút Xuất bản / Ẩn / Đưa về nháp trên trang sửa bài | Thịnh | B06 | W16, W17-BE | 1 buổi | Chưa làm |
| W18 | **BE** | API bài đã lưu `/api/me/favorites...` — cho App Android | Thịnh | B09 | W03 | 1 buổi | Chưa làm |
| **Giai đoạn 1 — Khánh (Module C)** ||||||||
| W19 | **BE** | API tài khoản còn lại: register, refresh, logout, `PATCH /api/me` — cho App Android | Khánh | C08 (phần 2) | W03 | 1 buổi | Chưa làm |
| W20 | **BE** | API phản hồi của tôi `/api/me/feedback...` — cho App Android | Khánh | C09 | W03 | 1 buổi | Chưa làm |
| W21-BE | **BE** | API Admin phản hồi `/api/admin/feedback...` (xem, trả lời, đổi trạng thái) | Khánh | C09 | W20 | 0,5 buổi | Chưa làm |
| W21-FE | **FE** | Trang quản lý phản hồi | Khánh | C05 | W05, W21-BE | 1 buổi | Chưa làm |
| W22-BE | **BE** | API Admin tài khoản `/api/admin/users...` (xem, khóa/mở) | Khánh | C06 | W03 | 0,5 buổi | Chưa làm |
| W22-FE | **FE** | Trang quản lý tài khoản | Khánh | C06 | W05, W22-BE | 0,5 buổi | Chưa làm |
| W23 | Kiểm thử | Phân quyền toàn bộ API Admin (TC07) | Khánh (Thịnh hỗ trợ) | C10 | W07–W22 | 0,5 buổi | Chưa làm |

**Tổng theo phần (buổi):**

| Người | BE | FE | Chung + kiểm thử | Tổng |
|---|---|---|---|---|
| Dũng | 4,5 (W02, W06, W07, W09, W11) | 3,5 (W04, W08, W10, W12) | 1 (W01, W13) | 9 |
| Thịnh | 4 (W14, W15, W17-BE, W18) | 2,5 (W16, W17-FE) | — (hỗ trợ W13) | 6,5 |
| Khánh | 4 (W03, W19, W20, W21-BE, W22-BE) | 2,5 (W05, W21-FE, W22-FE) | 0,5 (W23) | 7 |

Ai cũng có cả BE và FE (đúng tinh thần bảng V2.0). Dũng nặng hơn vì làm khung chung với vai trò nhóm trưởng; phần Android có thể bù lại (xem mục 10).

## 4. Thứ tự làm và phụ thuộc

```
W01 ─┬─ W02 ─┬─ W06 (Dũng, không cần đăng nhập — làm được ngay)
     │       ├─ W14 (Thịnh, không cần đăng nhập)
     │       └─ W03 (Khánh) ──┬─ W07, W09, W11 (Dũng)
     │                        ├─ W15, W18 (Thịnh)
     │                        └─ W19, W20, W21-BE, W22-BE (Khánh)
     └─ W04 ──── W05 (Khánh, cần W03) ── mọi trang FE (W08, W10, W12, W16, W17-FE, W21-FE, W22-FE)

Mỗi cặp: BE xong (PASS bằng Goi-Api) ──▶ FE nối API thật
  W07→W08 · W09→W10 · W11→W12 · W15→W16 · W17-BE→W17-FE · W21-BE→W21-FE · W22-BE→W22-FE
W10 + W16 ── nút "Sửa" mở đúng form (phối hợp Dũng ↔ Thịnh)
W12 + W17-FE ── W13 kiểm thử đồng bộ        mọi task BE Admin ── W23 kiểm thử phân quyền
```

**Đường găng:** W01 → W02 → W03 → W05. Bốn task này phải xong trong 2–3 ngày đầu; nếu W03 chậm, Dũng vẫn làm W06 (API công khai, không cần đăng nhập) và vẽ trước các trang FE bằng dữ liệu giả, không đứng chờ.

Đợt đề xuất (chưa có hạn nộp, làm xong sớm càng tốt):
- **Đợt 1:** W01, W02, W04 (Dũng) · W03 (Khánh) · W14 (Thịnh) · W06 (Dũng).
- **Đợt 2 (chủ yếu BE):** W05 (Khánh) · W07, W09, W11 (Dũng) · W15, W17-BE, W18 (Thịnh) · W19, W20, W21-BE, W22-BE (Khánh).
- **Đợt 3 (chủ yếu FE):** W08, W10, W12 (Dũng) · W16, W17-FE (Thịnh) · W21-FE, W22-FE (Khánh).
- **Đợt 4:** W13, W23, sửa lỗi, cập nhật `test-report.md`, merge `develop`.

## 5. Chi tiết Giai đoạn 0 — Khung chung

### W01 — Khởi tạo project Next.js + Ant Design (Dũng)
- **Phạm vi:** tạo project Next.js (App Router, TypeScript, ESLint, thư mục `src/`) trong `web/`; cài Ant Design + gói tích hợp Next.js của Ant Design + `@ant-design/icons`; cấu hình giao diện tiếng Việt (`locale` vi_VN) ở `src/app/layout.tsx`; trang `/` chuyển hướng sang `/admin`. Tạo sẵn khung thư mục BE/FE như mục 1 (mỗi thư mục 1 file `README.md` 2–3 dòng nói thư mục này của phần nào, ai được sửa). Thêm luật ESLint `no-restricted-imports` cấm import chéo BE ↔ FE; cài `server-only`.
- **File được sửa/tạo:** `web/**` (mới), `.gitignore` (thêm `web/node_modules`, `web/.next`, `web/.env*.local` nếu chưa có), `README.md` (mục "Chạy Website/API").
- **Trước:** P1. Máy có Node.js LTS.
- **Sau:** `web/package.json` ghi **phiên bản chính xác** đã cài (không để `latest`), cả nhóm cài giống nhau bằng `npm ci`.
- **Acceptance criteria:**
  1. `npm ci && npm run dev` chạy được trên máy mới clone.
  2. Mở `http://localhost:3000` → tự sang `/admin`, thấy 1 nút Ant Design hiển thị đúng kiểu (không bị "nháy" mất style khi tải lại).
  3. `npm run lint` và `npm run build` không lỗi.
  4. Thử cố ý thêm `import { createClient } from "@supabase/supabase-js"` vào 1 file trong `(frontend)` → `npm run lint` **báo lỗi**; xóa dòng đó → hết lỗi (chụp ảnh làm minh chứng tách BE/FE).
- **Kiểm tra:** 2 lệnh chung ở mục 2 + ảnh chụp trang.

### W02 — BE: Nền backend — kết nối Supabase + hàm dùng chung (Dũng)
- **Phạm vi:**
  - `web/.env.example` với 3 biến placeholder: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. **Không** có tiền tố `NEXT_PUBLIC_` → key không bao giờ lọt sang trình duyệt.
  - `backend/supabase-may-chu.ts`: hàm `taoSupabaseQuanTri()` (service_role, chỉ dùng trong backend) và `taoSupabaseCongKhai()` (anon key, dùng cho đăng nhập). Mọi file `backend/*` có `import "server-only"`.
  - `backend/phan-hoi.ts`: `traVeDuLieu(data, status?)`, `traVeDanhSach(data, meta)`, `traVeLoi(status, code, message)`, `doiLoiDatabase(loi)` theo bảng "Mã lỗi" và "Ghép lỗi database → API" trong design.md; bọc lỗi không lường trước thành 500 `INTERNAL_ERROR` (log chi tiết ra terminal, không trả ra ngoài).
  - `backend/phan-trang.ts`: `docPhanTrang(searchParams)` → `{ page, limit, tu, den }`; `limit` ngoài 1–50 hoặc không phải số → 400.
  - `shared/kieu-du-lieu.ts`: chỉ khai báo type theo "Mẫu dữ liệu dùng chung" của contract (không có code chạy) — BE trả đúng kiểu này, FE nhận đúng kiểu này.
  - `frontend/goi-api.ts`: `goiApi(method, duongDan, body?)` tự gắn `Authorization: Bearer` từ `localStorage` khóa `technews_token`; nhận 401 → xóa token, chuyển `/login`; nhận `{error}` → ném lỗi có `code`, `message` để trang hiện `message.error`.
  - `scripts/goi-api.ps1`: hàm `Goi-Api` (in mã HTTP + JSON, gửi tiếng Việt đúng UTF-8, chạy trên PowerShell 5.1 và 7) và `Lay-Token` (gọi `/api/auth/login`, mật khẩu nhập bằng `Read-Host -AsSecureString`).
  - API thử `GET /api/health` → `{ "data": { "ok": true, "database": true } }` (đếm `categories` để chứng minh kết nối) — giữ lại để kiểm tra nhanh khi triển khai.
- **File:** `web/.env.example`, `web/src/backend/{supabase-may-chu,phan-hoi,phan-trang}.ts`, `web/src/shared/kieu-du-lieu.ts`, `web/src/app/(backend)/api/health/route.ts`, `web/scripts/goi-api.ps1`.
- **Trước:** W01; Dũng có key trong Supabase Dashboard → Project Settings → API.
- **Sau:** mọi API sau này chỉ dùng các hàm trên, không tự viết `NextResponse.json` lỗi theo kiểu riêng.
- **Acceptance criteria:**
  1. `Goi-Api GET "/api/health"` → `200`, `database: true`.
  2. Đổi `SUPABASE_URL` sai trong `.env.local` → `/api/health` trả `500 INTERNAL_ERROR`, không lộ URL/key trong JSON.
  3. `git status` không thấy `.env.local`; `grep -r "service_role\|eyJ" web/src` không ra key thật.
  4. `npm run build` không lỗi.

### W03 — BE: Xác thực dùng chung + đăng nhập (Khánh, C08 phần 1)
- **Phạm vi:**
  - `backend/xac-thuc.ts`:
    - `layNguoiDung(request)`: đọc `Authorization: Bearer`, xác minh token với Supabase Auth, đọc `profiles` → trả `Profile` hoặc `null`.
    - `yeuCauDangNhap(request)`: thiếu/sai token → 401 `UNAUTHENTICATED`; `status = locked` → 403 `ACCOUNT_LOCKED` (BR12).
    - `yeuCauAdmin(request)`: như trên + `role != admin` → 403 `FORBIDDEN` (BR17).
    - Cách dùng thống nhất (để Dũng, Thịnh chép y nguyên):
      ```ts
      const kiemTra = await yeuCauAdmin(request);
      if (kiemTra.loi) return kiemTra.loi;     // đã là Response 401/403
      const nguoiDung = kiemTra.nguoiDung;     // dùng nguoiDung.id cho updated_by (BR18)
      ```
  - `POST /api/auth/login`, `GET /api/me` đúng contract.
- **File:** `web/src/backend/xac-thuc.ts`, `web/src/app/(backend)/api/auth/login/route.ts`, `web/src/app/(backend)/api/me/route.ts`.
- **Trước:** W02; 3 tài khoản thử đã có trên Supabase.
- **Sau:** Dũng và Thịnh bắt đầu API Admin. Khánh gửi nhóm 1 đoạn hướng dẫn ngắn (3–5 dòng) cách dùng `yeuCauAdmin`.
- **Acceptance criteria:** đăng nhập admin → 200 có `access_token`; sai mật khẩu → 401; `GET /api/me` không token → 401, token sv1 → 200 role student; tài khoản bị khóa (khóa thử trong Dashboard rồi mở lại) → 403 `ACCOUNT_LOCKED`.

### W04 — FE: Nền frontend + khung trang Admin (Dũng)
- **Phạm vi:**
  - `frontend/goi-api.ts`: `goiApi(method, duongDan, body?)` — **cửa duy nhất** để FE nói chuyện với BE. Tự gắn `Authorization: Bearer` từ `localStorage` khóa `technews_token`; nhận 401 → xóa token, chuyển `/login`; nhận `{error}` → ném lỗi có `code`, `message` để trang hiện `message.error`.
  - `frontend/dinh-dang.ts`: `hienNgayGio(chuoiUTC)` → "03/12/2026 15:50" giờ Việt Nam; nhãn tiếng Việt cho trạng thái bài/phản hồi.
  - `(frontend)/admin/layout.tsx` dùng Ant Design `Layout` + `Menu`: menu trái gồm Thống kê, Danh mục, Bài viết, Phản hồi, Tài khoản (đúng đường dẫn ở mục 1); header hiện tên Admin (lấy từ `/api/me`) và nút Đăng xuất; mỗi trang con tạm là "Đang xây dựng". Menu tô đúng mục đang mở.
- **File:** `web/src/frontend/goi-api.ts`, `web/src/frontend/dinh-dang.ts`, `web/src/app/(frontend)/admin/layout.tsx`, `web/src/app/(frontend)/admin/**/page.tsx` (trang trống), `web/src/frontend/components/KhungAdmin.tsx`.
- **Trước:** W01. **Sau:** mỗi người chỉ sửa `page.tsx` của mình, không sửa layout (muốn thêm mục menu thì báo Dũng).
- **Acceptance criteria:** bấm từng mục menu → đổi trang, URL đúng, không tải lại toàn trang; thu nhỏ cửa sổ 1024px vẫn dùng được; header hiện tên Admin lấy qua `goiApi("GET", "/api/me")` (cần W03; trước đó hiện "Admin").

### W05 — FE: Trang Đăng nhập Admin + bảo vệ trang (Khánh, C04)
- **Phạm vi:** `/login` (email, mật khẩu, nút Đăng nhập, thông báo lỗi tiếng Việt); gọi `/api/auth/login`; `role != admin` → báo "Tài khoản không có quyền quản trị", không lưu token; thành công → lưu `technews_token`, chuyển `/admin`. Component `BaoVeAdmin` bọc trong layout Admin: chưa có token hoặc `/api/me` trả 401/403/không phải admin → chuyển `/login`. Đăng xuất: gọi `/api/auth/logout` (khi có W19), xóa token.
- **Ghi chú bảo mật:** chặn ở trang Web chỉ để tiện dùng; chốt chặn thật là `yeuCauAdmin` ở API (BR17).
- **File:** `web/src/app/(frontend)/login/page.tsx`, `web/src/frontend/components/BaoVeAdmin.tsx`, 1 dòng bọc trong `web/src/app/(frontend)/admin/layout.tsx` (báo Dũng).
- **Acceptance criteria:** chưa đăng nhập gõ thẳng `/admin/danh-muc` → về `/login`; sv1 đăng nhập → báo không có quyền; admin → vào Thống kê; Đăng xuất → về `/login`, nút Back không vào lại được.

## 6. Chi tiết phần của Dũng (Module A)

### W06 — BE · A08: API tin tức công khai (KHÓ)
- **Phạm vi:** `GET /api/categories`, `GET /api/articles` đúng contract mục 1.
  - Chỉ đọc view `public_articles` và `categories` có `is_visible = true` (BR05). Không bao giờ đọc thẳng bảng `articles`.
  - `/api/categories`: sắp `sort_order` tăng, rồi `name`. Trả `id, code, name, description, sort_order`.
  - `/api/articles`: `?category=<code>&q=<từ khóa>&page&limit`.
    - `q`: bỏ khoảng trắng 2 đầu; rỗng = không lọc; > 100 ký tự → 400; tìm không phân biệt hoa/thường trong `title` **hoặc** `summary`.
    - **Phải thoát ký tự đặc biệt** trong `q` (`%`, `_`, `,`, `(`, `)`, `\`) trước khi đưa vào bộ lọc, để gõ `50%` hay `a,b` không làm sai/lỗi truy vấn.
    - `category` không tồn tại/đang ẩn → `data: []`, `total: 0`, không lỗi.
    - Sắp `published_at` giảm, rồi `id` giảm. Trả `ArticleCard` (không kèm `content`).
    - `meta.total` lấy bằng đếm chính xác của Supabase.
- **File:** `web/src/app/(backend)/api/categories/route.ts`, `web/src/app/(backend)/api/articles/route.ts`, `web/src/backend/tim-kiem.ts` (`thoatKyTuTimKiem`), `web/src/backend/truy-van/tin-cong-khai.ts`.
- **Trước:** W02. **Không** cần W03.
- **Sau:** Android Module A (A01–A03) và Thịnh (W13) dùng 2 API này.
- **Acceptance criteria (ca thử A08-01 → A08-10):**

  | Ca | Lệnh | Mong đợi |
  |---|---|---|
  | A08-01 | `Goi-Api GET "/api/categories"` | 200, 6 danh mục, **không** có `blockchain`, thứ tự ai → phan-cung |
  | A08-02 | `Goi-Api GET "/api/articles"` | 200, 6 bài, `meta.total = 6`, không có bài nháp/ẩn/blockchain |
  | A08-03 | `Goi-Api GET "/api/articles?category=ai"` | 1 bài "Mô hình ngôn ngữ lớn..." |
  | A08-04 | `Goi-Api GET "/api/articles?category=blockchain"` | 200, `data: []` (danh mục ẩn, BR05) |
  | A08-05 | `Goi-Api GET "/api/articles?category=khong-ton-tai"` | 200, `data: []` |
  | A08-06 | `Goi-Api GET "/api/articles?q=android"` | 200, có bài "RecyclerView..." (không phân biệt hoa/thường) |
  | A08-07 | `Goi-Api GET "/api/articles?q=Xu hướng AI"` | 200, `data: []` (bài này là nháp) |
  | A08-08 | `Goi-Api GET "/api/articles?q=50%25"` và `?q=a,b` | 200, không lỗi 500 |
  | A08-09 | `Goi-Api GET "/api/articles?page=1&limit=2"` rồi `page=3`, `page=4` | 2 bài, 2 bài, `[]`; `total` luôn 6 |
  | A08-10 | `limit=0`, `limit=51`, `limit=abc`, `page=0`, `q` 101 ký tự | 400 `VALIDATION_ERROR`, câu tiếng Việt |

- **Minh chứng:** ảnh/đoạn output của 10 ca, link PR.

### W07 — BE · A05: API quản lý danh mục (TRUNG BÌNH)
- **Phạm vi:** `/api/admin/categories` (GET, POST) và `/api/admin/categories/:id` (PATCH, DELETE) đúng contract mục 5. Mọi hàm gọi `yeuCauAdmin` đầu tiên.
  - GET: mọi danh mục (cả ẩn) + `article_count` (đếm mọi trạng thái bài). Đếm bằng truy vấn nhúng `articles(count)` của Supabase → **không cần sửa schema**.
  - POST: `code` theo mẫu `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 50; `name` bỏ khoảng trắng 2 đầu, 1–50 ký tự; `sort_order` số nguyên ≥ 0 (mặc định 0). Trùng mã/tên (không phân biệt hoa/thường) → 409 `DUPLICATE` (database báo `23505`, qua `doiLoiDatabase`).
  - PATCH: không nhận `code` (gửi `code` → 400). Ẩn/hiện bằng `is_visible`. Bài trong danh mục **không** đổi trạng thái (BR06).
  - DELETE: danh mục còn bài (kể cả nháp/ẩn) → 409 `INVALID_STATE` "Danh mục đang có bài viết, hãy ẩn thay vì xóa" (BR07); không có bài → 204.
  - Id không phải số → 400; không tồn tại → 404.
- **File:** `web/src/app/(backend)/api/admin/categories/route.ts`, `web/src/app/(backend)/api/admin/categories/[id]/route.ts`, `web/src/backend/truy-van/danh-muc.ts`.
- **Trước:** W03. **Sau:** W08 dùng; Thịnh dùng GET để đổ ô chọn danh mục trong form bài.
- **Acceptance criteria:**

  | Ca | Thử | Mong đợi |
  |---|---|---|
  | A05-01 | GET không token / token sv1 | 401 / 403 `FORBIDDEN` |
  | A05-02 | GET token admin | 7 danh mục, có `blockchain` + `article_count` |
  | A05-03 | POST `{code:"test-dm", name:"TEST-Danh mục"}` | 201 |
  | A05-04 | POST lại cùng `code`, hoặc `name:"test-danh mục"` | 409 `DUPLICATE` |
  | A05-05 | POST `code:"Test DM"`, `name:"   "`, `name` 51 ký tự | 400 |
  | A05-06 | PATCH `is_visible:false` cho `test-dm` → `GET /api/categories` | Không còn `test-dm` ở API công khai |
  | A05-07 | PATCH `{code:"khac"}` | 400 |
  | A05-08 | DELETE `ai` (có bài) | 409 `INVALID_STATE`, bài vẫn còn |
  | A05-09 | DELETE `test-dm` (không có bài) | 204; GET lại không còn |
  | A05-10 | DELETE `/99999`, `/abc` | 404, 400 |

### W08 — FE · A05: Trang quản lý Danh mục (TRUNG BÌNH)
- **Phạm vi:** `/admin/danh-muc`: bảng Ant Design `Table` (Mã, Tên, Mô tả, Thứ tự, Số bài, Trạng thái Hiện/Ẩn); nút "Thêm danh mục" mở `Modal` + `Form`; nút "Sửa" mở cùng form (ô Mã bị khóa); công tắc `Switch` Hiện/Ẩn đổi ngay; nút "Xóa" chỉ bật khi `article_count = 0`, có hộp xác nhận `Popconfirm`. Kiểm tra form phía Web giống W07 (tên không rỗng, mã đúng mẫu) để báo sớm; lỗi API hiện bằng `message.error(error.message)`.
- **File:** `web/src/app/(frontend)/admin/danh-muc/page.tsx`, có thể tách `web/src/frontend/components/danh-muc/FormDanhMuc.tsx`.
- **Trước:** W05, W07. **Sau:** Android A02 thấy danh mục mới sau khi tải lại.
- **Acceptance criteria:** thêm/sửa/ẩn/hiện/xóa đều cập nhật bảng không cần F5; nhập tên trùng → thông báo "Tên danh mục đã tồn tại" (lấy từ API); nút Xóa của `ai` bị mờ; ẩn danh mục → `Goi-Api GET "/api/categories"` không còn danh mục đó.
- **Minh chứng:** video thao tác + ảnh bảng `categories` trong Supabase.

### W09 — BE · A06: API bảng bài Admin (TRUNG BÌNH)
- **Phạm vi:** `GET /api/admin/articles?status&category_id&q&page&limit` → `AdminArticle[]` (không kèm `content`) + `meta`, sắp `updated_at` giảm, rồi `id` giảm. Đọc bảng `articles` (thấy cả draft/hidden) kèm `categories(name)` → `category_name`. `status` ngoài 3 giá trị → 400. `q` xử lý giống W06 (dùng chung `thoatKyTuTimKiem`), chỉ tìm trong `title`.
- **File:** `web/src/app/(backend)/api/admin/articles/route.ts` — **chỉ hàm `GET`**, truy vấn ở `web/src/backend/truy-van/bang-bai.ts`. Hàm `POST` cùng file do Thịnh viết (W15): ai làm trước tạo file, người sau thêm hàm, không sửa hàm của nhau.
- **Trước:** W03. **Acceptance criteria:** token admin không lọc → 9 bài; `status=draft` → 1; `status=hidden` → 1; `category_id` của bao-mat → 2 bài (1 published, 1 hidden); `status=abc` → 400; token sv1 → 403.

### W10 — FE · A06: Trang bảng bài viết (TRUNG BÌNH)
- **Phạm vi:** `/admin/bai-viet`: thanh lọc (ô tìm tiêu đề, chọn danh mục — lấy từ W07, chọn trạng thái); bảng (Tiêu đề, Danh mục, Trạng thái dạng `Tag` màu: Nháp xám / Đã xuất bản xanh / Đã ẩn cam, Ngày xuất bản, Cập nhật lúc — giờ Việt Nam), phân trang phía máy chủ; nút "Viết bài mới" → `/admin/bai-viet/moi`; nút "Sửa" → `/admin/bai-viet/<id>` (trang của Thịnh). Bộ lọc giữ trên URL (`?status=draft&page=2`) để F5 hoặc quay lại từ form vẫn đúng chỗ.
- **Chỉ làm bảng và bộ lọc**, không làm form soạn bài (B04–B06 của Thịnh).
- **File:** `web/src/app/(frontend)/admin/bai-viet/page.tsx`.
- **Trước:** W05, W09. **Phối hợp:** Thịnh tạo `/admin/bai-viet/[id]` (tạm trang trống hiện id cũng được) để nút Sửa test được.
- **Acceptance criteria:** lọc từng trạng thái ra đúng số ở W09; đổi trang không mất bộ lọc; bấm Sửa bài id=3 → URL `/admin/bai-viet/3` và form hiện đúng bài 3 (khi W16 xong).

### W11 — BE · A09: API thống kê (KHÓ)
- **Phạm vi:** `GET /api/admin/stats` đúng contract: đọc view `admin_stats` (1 dòng) + `articles_by_category` = mọi danh mục kèm số bài (dùng lại cách đếm của W07, gồm danh mục 0 bài), sắp `sort_order`. Số đếm trả dạng **số**, không phải chuỗi.
- **File:** `web/src/app/(backend)/api/admin/stats/route.ts`, `web/src/backend/truy-van/thong-ke.ts` (dùng lại hàm đếm bài theo danh mục ở `truy-van/danh-muc.ts`).
- **Trước:** W03. **Acceptance criteria:** với dữ liệu mẫu: `total_articles 9, published 7, draft 1, hidden 1, total_categories 7, open_feedback 1`; tổng `articles_by_category[].count` = `total_articles`; đếm lại bằng SQL Editor khớp từng số (chụp ảnh); token sv1 → 403.

### W12 — FE · A04 + A09: Trang Thống kê (DỄ + phần nối)
- **Phạm vi:** `/admin` (trang đầu sau đăng nhập): hàng thẻ `Card` + `Statistic`: Tổng bài, Đã xuất bản, Bản nháp, Đã ẩn, Danh mục, Phản hồi chưa xử lý (thẻ này bấm được → `/admin/phan-hoi?status=new`); bảng nhỏ "Số bài theo danh mục". Có trạng thái đang tải (`Skeleton`), lỗi (`Alert` + nút Thử lại), nút "Làm mới". Ban đầu có thể vẽ bằng số giả, **bản nộp phải là số thật từ API**.
- **File:** `web/src/app/(frontend)/admin/page.tsx`, có thể tách `web/src/frontend/components/thong-ke/TheThongKe.tsx`.
- **Trước:** W05, W11. **Acceptance criteria:** số trên trang = output W11; tắt mạng/đổi URL API sai → hiện thông báo lỗi tiếng Việt, không trắng trang; tạo 1 bài nháp (W16) rồi bấm Làm mới → Bản nháp +1.

### W13 — Kiểm thử · A09: Kiểm thử đồng bộ Web → API công khai (KHÓ, phối hợp Thịnh)
- **Phạm vi:** chạy TC01–TC03 ở phía Web/API (App Android kiểm lại ở giai đoạn sau):
  | TC | Bước | Mong đợi |
  |---|---|---|
  | TC01 | Thịnh tạo bài `TEST-Đồng bộ` (nháp) trên Web | `GET /api/articles?q=TEST-Đồng bộ` → `[]`; Thống kê: Bản nháp +1 |
  | TC02 | Xuất bản bài đó | API công khai có bài; Thống kê: Đã xuất bản +1, Bản nháp −1 |
  | TC03 | Ẩn bài đó | API công khai mất bài; Thống kê: Đã ẩn +1 |
  | TC03b | Ẩn danh mục chứa bài (W08) | Bài mất khỏi API công khai nhưng vẫn Published trong bảng Admin (BR06); hiện lại danh mục → bài quay lại |
- **File:** chỉ `docs/test-report.md`. **Trước:** W06, W12, W17-FE. **Kết thúc:** bài `TEST-Đồng bộ` để ở trạng thái Hidden.

## 7. Phần của Thịnh (Module B) — tóm tắt

Đường dẫn file: BE nằm dưới `web/src/app/(backend)/api/` + `web/src/backend/truy-van/`; FE nằm dưới `web/src/app/(frontend)/admin/` + `web/src/frontend/components/`.

**Backend (Thịnh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W14 (B09) | `GET /api/articles/:id` → `ArticleDetail`, chỉ đọc `public_articles` | `api/articles/[id]/route.ts`, `truy-van/bai-viet.ts` | id bài công khai → 200; bài nháp/ẩn/thuộc danh mục ẩn → **404** (không 403); id `abc` → 400 |
| W15 (B08) | `GET/PATCH /api/admin/articles/:id`, `POST /api/admin/articles` (luôn tạo `draft`, BR01); `PATCH` **không** nhận `status`; `created_by`/`updated_by` lấy từ token (BR18); link ảnh/nguồn phải `https://` | `api/admin/articles/route.ts` (chỉ hàm `POST`), `api/admin/articles/[id]/route.ts`, `truy-van/bai-viet.ts` | sv1 → 403; gửi `status` hoặc `created_by` trong body → bị bỏ qua hoặc 400; `source_url: "http://..."` → 400; `category_id` không tồn tại → 404 |
| W17-BE (B06) | `POST /api/admin/articles/:id/status`: thiếu trường khi xuất bản → 400 kèm danh sách trường thiếu; sai luồng/danh mục ẩn → 409 (trigger BR02/BR03) | `api/admin/articles/[id]/status/route.ts`, `truy-van/bai-viet.ts` | Draft→Published OK, `published_at` giữ nguyên khi ẩn rồi hiện lại (BR04); Draft→Hidden → 409; thiếu link nguồn → 400 nêu tên trường; sv1 → 403 |
| W18 (B09) | `/api/me/favorites` GET/POST, `/api/me/favorites/:articleId` GET/DELETE; `user_id` từ token | `api/me/favorites/**`, `truy-van/bai-da-luu.ts` | lưu 2 lần → 409 (TC04); sv1 không thấy bài sv2 lưu; bài bị ẩn biến khỏi danh sách nhưng hiện lại khi xuất bản lại (BR10) |

**Frontend (Thịnh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W16 (B04, B05) | Form soạn/sửa: Tiêu đề, Danh mục (gọi `GET /api/admin/categories` của Dũng), Link ảnh + ảnh xem thử, Mô tả ngắn, Nội dung giới thiệu, Dành cho sinh viên CNTT, Tên nguồn, Link nguồn; nút Lưu nháp, Xem trước (`Drawer` giống màn chi tiết); cảnh báo khi rời trang chưa lưu | `admin/bai-viet/moi/page.tsx`, `admin/bai-viet/[id]/page.tsx`, `components/bai-viet/FormBaiViet.tsx` | tạo nháp rồi sửa, F5 vẫn đúng dữ liệu; mở từ bảng của Dũng đúng id; lỗi hiện ngay dưới ô |
| W17-FE (B06) | Nút Xuất bản / Ẩn / Đưa về nháp trên trang sửa bài, chỉ hiện nút hợp lệ với trạng thái hiện tại; lỗi 400 thì tô đỏ đúng các ô còn thiếu | `admin/bai-viet/[id]/page.tsx` | đổi trạng thái xong `Tag` trạng thái đổi ngay không cần F5; bấm Xuất bản khi thiếu nguồn → hiện tên ô thiếu |

## 8. Phần của Khánh (Module C) — tóm tắt

**Backend (Khánh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W03 (C08) | Xem mục 5 | | |
| W19 (C08) | `POST /api/auth/register` (luôn student, BR11), `/refresh`, `/logout`, `PATCH /api/me` (chỉ `full_name`) | `api/auth/*/route.ts`, `api/me/route.ts`, `truy-van/tai-khoan.ts` | email trùng → 409; mật khẩu < 8 → 400; gửi `role:"admin"` khi đăng ký → vẫn là student; refresh token sai → 401 |
| W20 (C09) | `/api/me/feedback` POST/GET, `/api/me/feedback/:id` GET; `broken_link` bắt buộc `article_id`; `user_id` từ token | `api/me/feedback/**`, `truy-van/phan-hoi-sv.ts` | gửi trùng trong 1 phút → 409 (BR16); sv1 đọc phản hồi của sv2 → **404**; content 9 ký tự → 400 |
| W21-BE (C09) | `/api/admin/feedback` GET (lọc `status`, `type`), `/:id` GET/PATCH (`replied_by` từ token) | `api/admin/feedback/**`, `truy-van/phan-hoi-sv.ts` | resolved → new → 409 (BR14); trả lời rỗng → 400; sau khi trả lời, `GET /api/me/feedback/:id` của sv1 thấy `admin_reply` (TC05, TC06) |
| W22-BE (C06) | `/api/admin/users` GET, `/:id/status` PATCH; **không** có API đổi vai trò | `api/admin/users/**`, `truy-van/tai-khoan.ts` | Admin tự khóa mình → 409; khóa sv2 → sv2 đăng nhập bị 403 `ACCOUNT_LOCKED`, mở lại thì vào được |

**Frontend (Khánh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W05 (C04) | Xem mục 5 | | |
| W21-FE (C05) | Trang `/admin/phan-hoi`: lọc theo trạng thái/loại (đọc được `?status=new` từ thẻ Thống kê của Dũng), xem chi tiết, ô trả lời, đổi trạng thái | `admin/phan-hoi/page.tsx`, `components/phan-hoi/*` | trả lời + đổi trạng thái cập nhật bảng không cần F5; đổi sai luồng → hiện câu lỗi từ API |
| W22-FE (C06) | Trang `/admin/tai-khoan`: bảng tên/email/vai trò/trạng thái, nút Khóa/Mở (có xác nhận), không có nút đổi vai trò | `admin/tai-khoan/page.tsx` | khóa/mở đổi `Tag` ngay; nút Khóa ở dòng của chính Admin bị mờ |

**Kiểm thử (Khánh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W23 (C10) | Gọi **mọi** API `/api/admin/*` bằng: không token, token sv1, token sv1 bị khóa, token admin | `docs/test-report.md` | 401 / 403 / 403 / 2xx cho từng API (TC07) — bảng kết quả đầy đủ |

## 9. Câu hỏi cần Dũng chốt

| # | Câu hỏi | Đề xuất của Claude |
|---|---|---|
| Q9 | Tên thư mục project Next.js trong repo? (Bảng V2.0 ghi `admin-web` + `backend` riêng, nhưng Q7 đã gộp làm 1) | `web/` — ngắn, đúng với "Website + API chung" |
| Q10 | Website giữ token đăng nhập ở đâu? | `localStorage` + gửi header `Bearer` giống App Android → API chỉ có 1 cách xác thực, dễ giải thích. Đổi lại: kém an toàn hơn cookie `httpOnly`; chấp nhận được cho BTL vì API vẫn kiểm tra quyền |
| Q11 | Quy ước nhánh: `dev/<tên>` (đang dùng) hay `feature/<chức-năng>` (AGENTS.md đang ghi)? | Giữ `dev/<tên>` → PR vào `develop`; sửa AGENTS.md cho khớp trong PR của W01 |

## 10. Người phản biện — lỗi, chỗ mơ hồ, rủi ro

1. **Đường găng phụ thuộc Khánh (W03, W05).** Nếu chậm, Dũng và Thịnh bị chặn mọi API Admin. Giảm rủi ro: W03 nhỏ (1 buổi) và được xếp đợt 1; trong lúc chờ, Dũng làm W06 và giao diện bằng số giả. Nếu quá 3 ngày, cần nhóm quyết định ai làm thay (Dũng không tự làm thay khi chưa hỏi Khánh).
2. **Database cloud dùng chung.** Ai thử ghi cũng làm đổi số liệu của người khác (W11/W12 so số sẽ lệch). Đã có quy ước tiền tố `TEST-` và dọn dữ liệu; acceptance criteria của W11 so với **đếm lại bằng SQL lúc thử**, không so cứng với số mẫu. Bài thử không xóa được (không có API xóa) → sẽ tồn đọng bài `TEST-` ở trạng thái Hidden; trước khi nộp có thể dọn bằng SQL (cần nhóm đồng ý).
3. **File dùng chung dễ xung đột:** `api/admin/articles/route.ts` (Dũng GET + Thịnh POST), `admin/layout.tsx` (Dũng + 1 dòng của Khánh), `backend/*.ts`, `frontend/goi-api.ts`, `shared/kieu-du-lieu.ts`. Đã giảm bằng cách mỗi người có file `truy-van/` riêng. Quy tắc: sửa file dùng chung hay file của người khác phải nói trước trong nhóm, mỗi PR nhỏ.
4. **Khối lượng chưa cân hoàn toàn:** Dũng ≈ 9 buổi, Thịnh ≈ 6,5, Khánh ≈ 7 ở giai đoạn Web. Lý do là khung chung (W01, W02, W04). Có thể bù: Thịnh hoặc Khánh nhận việc dựng khung project Android ở giai đoạn sau.
5. **Contract chưa merge (PR #4).** Nếu Dũng muốn sửa API khi duyệt PR #4, các bảng acceptance criteria ở đây phải sửa theo.
6. **Tìm kiếm có ký tự đặc biệt** (`%`, `,`, `(`) có thể làm lỗi bộ lọc của Supabase → đã đưa vào W06 (ca A08-08) và W09.
7. **Giờ hiển thị:** API trả UTC; Website phải đổi sang giờ Việt Nam (+07:00) — ghi ở W10, các trang khác cũng áp dụng.
8. **Chưa có test tự động.** Kế hoạch dùng ca thử thủ công bằng `Goi-Api` + ghi `test-report.md`. Đủ cho BTL; nếu thầy yêu cầu test tự động thì bổ sung sau.
9. **Phiên bản Next.js/Ant Design:** chọn phiên bản ổn định mới nhất **tại lúc làm W01** và ghi cứng trong `package.json`; Ant Design có hướng dẫn riêng cho Next.js App Router, làm theo đó để tránh lỗi mất style.
10. **Chưa có nơi deploy** cho API → App Android trên điện thoại thật chưa gọi được `localhost`. Ngoài phạm vi kế hoạch này; cần chốt trước giai đoạn Android.
11. **Tách BE/FE nhưng vẫn 1 project:** BE và FE cùng chạy 1 lệnh, cùng deploy 1 chỗ; ranh giới chỉ do thư mục + luật ESLint + `server-only` giữ. Nếu ai tắt luật ESLint để "cho nhanh" thì ranh giới mất → reviewer PR phải kiểm tra phần import. Muốn tách hẳn thành 2 project (frontend riêng, backend riêng) thì phải đổi Q7 và thêm cấu hình CORS.

## Cổng duyệt Bước 4

- [ ] PR #4 (API contract) đã merge vào `dev/dung`
- [ ] Đồng ý cách tách Backend / Frontend và cấu trúc thư mục ở mục 1
- [ ] Đồng ý danh sách task W01–W23 (mỗi task ghi rõ BE/FE), người làm và phụ thuộc
- [ ] Đồng ý acceptance criteria chi tiết phần của Dũng (W06–W13)
- [ ] Chốt Q9 (thư mục), Q10 (lưu token), Q11 (nhánh)
- [ ] Đã gửi phần việc cho Thịnh, Khánh và họ xác nhận
