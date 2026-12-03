# Bước 4 — Kế hoạch task: Website Admin + API — TechNews 2

> Trạng thái: **ĐÃ DUYỆT** (Dũng, 03/12/2026). Prompt giao việc cho Claude Code trong VS Code: `docs/prompts/`.
> Dựa trên: `docs/spec.md` (BR01–BR18, đã duyệt), `docs/design.md` (DB đã chạy cloud — DB-CLOUD-01 PASS; API contract ở PR #4), bảng phân công V2.0.
> Phạm vi giai đoạn này: **Website Admin + API Next.js**. App Android lập kế hoạch ở giai đoạn sau.
> Chưa có dòng code nào; mọi kết quả trong file này là **đề xuất**.

## 0. Điều kiện trước khi bắt đầu code

| # | Điều kiện | Trạng thái |
|---|---|---|
| P1 | PR #4 (API contract) được merge vào `dev/dung` | **Chưa** — PR #4 còn mở; task bên dưới viết theo nội dung PR #4 |
| P2 | Thịnh, Khánh đã đọc `docs/design.md` phần API và nhận task của mình | Chưa |
| P3 | Mỗi người có `.env.local` riêng (Dũng gửi key qua kênh riêng, **không** qua GitHub/chat nhóm công khai) | Chưa |
| P4 | Chốt Q9–Q11 ở mục 9 | Xong (03/12/2026) |

## 1. Cấu trúc thư mục: Backend / Frontend, chia theo Module A · B · C

Website Admin và API vẫn nằm **chung 1 project Next.js** trong thư mục `web/` (Q7, Q9). Bên trong chia 2 tầng:
1. **Backend / Frontend** — phần API và phần giao diện Admin tách riêng.
2. **moduleA / moduleB / moduleC** — mỗi người 1 thư mục: **moduleA = Dũng**, **moduleB = Thịnh**, **moduleC = Khánh**. Code dùng chung để trong `shared/`.

Muốn tìm code của ai, chỉ cần mở `backend/moduleX` hoặc `frontend/moduleX`.

### Vì sao vẫn phải có thư mục `app/`
Next.js (App Router) **tạo URL theo đường dẫn thư mục trong `app/`**: file `app/api/admin/categories/route.ts` mới thành API `/api/admin/categories`, file `app/admin/danh-muc/page.tsx` mới thành trang `/admin/danh-muc`. Đặt `route.ts`/`page.tsx` ở chỗ khác thì Next.js không nhìn thấy. Và URL phải đúng contract đã chốt, nên không thể đổi thành `/moduleA/...`.

→ Giải pháp: `app/` chỉ là **"mục lục URL"**, mỗi file 1–3 dòng, chuyển tiếp sang code thật trong `backend/moduleX` hoặc `frontend/moduleX`. **Không viết logic trong `app/`.**

```ts
// web/app/api/admin/categories/route.ts — lớp mỏng, URL /api/admin/categories
export { GET, POST } from "@/backend/moduleA/danh-muc/api";
```
```tsx
// web/app/admin/danh-muc/page.tsx — lớp mỏng, trang /admin/danh-muc
import TrangDanhMuc from "@/frontend/moduleA/danh-muc/TrangDanhMuc";
export default function Page() { return <TrangDanhMuc />; }
```
```ts
// web/app/api/admin/articles/route.ts — 1 URL, 2 người: mỗi người 1 dòng, không đụng code của nhau
export { GET } from "@/backend/moduleA/bang-bai/api";      // Dũng — A06
export { POST } from "@/backend/moduleB/quan-ly-bai/api";  // Thịnh — B08
```

### Cây thư mục

```
web/
├── .env.example                 # chỉ placeholder, được commit
├── .env.local                   # key thật, KHÔNG commit
├── eslint.config.mjs            # luật cấm import sai chỗ (W01)
├── scripts/goi-api.ps1          # Goi-Api, Lay-Token: thử API bằng PowerShell (W02)
│
├── app/                         # ══ LỚP MỎNG: chỉ khai báo URL ══
│   ├── layout.tsx                              # gốc: html/body + Ant Design (W01)
│   ├── page.tsx                                # "/" → chuyển /admin (W01)
│   ├── login/page.tsx                          → frontend/moduleC/dang-nhap
│   ├── admin/
│   │   ├── layout.tsx                          → frontend/shared/KhungAdmin
│   │   ├── page.tsx                            → frontend/moduleA/thong-ke
│   │   ├── danh-muc/page.tsx                   → frontend/moduleA/danh-muc
│   │   ├── bai-viet/page.tsx                   → frontend/moduleA/bang-bai
│   │   ├── bai-viet/moi/page.tsx               → frontend/moduleB/soan-bai
│   │   ├── bai-viet/[id]/page.tsx              → frontend/moduleB/soan-bai
│   │   ├── phan-hoi/page.tsx                   → frontend/moduleC/phan-hoi
│   │   └── tai-khoan/page.tsx                  → frontend/moduleC/tai-khoan
│   └── api/
│       ├── health/route.ts                     → backend/shared/health
│       ├── categories/route.ts                 → backend/moduleA/tin-cong-khai
│       ├── articles/route.ts                   → backend/moduleA/tin-cong-khai
│       ├── articles/[id]/route.ts              → backend/moduleB/chi-tiet-bai
│       ├── auth/{login,register,refresh,logout}/route.ts → backend/moduleC/tai-khoan
│       ├── me/route.ts                         → backend/moduleC/tai-khoan
│       ├── me/favorites/route.ts, [articleId]/route.ts   → backend/moduleB/bai-da-luu
│       ├── me/feedback/route.ts, [id]/route.ts           → backend/moduleC/phan-hoi-cua-toi
│       └── admin/
│           ├── stats/route.ts                  → backend/moduleA/thong-ke
│           ├── categories/route.ts, [id]/route.ts        → backend/moduleA/danh-muc
│           ├── articles/route.ts               → GET: moduleA/bang-bai · POST: moduleB/quan-ly-bai
│           ├── articles/[id]/route.ts          → backend/moduleB/quan-ly-bai
│           ├── articles/[id]/status/route.ts   → backend/moduleB/trang-thai-bai
│           ├── feedback/route.ts, [id]/route.ts          → backend/moduleC/quan-ly-phan-hoi
│           └── users/route.ts, [id]/status/route.ts      → backend/moduleC/quan-ly-tai-khoan
│
├── backend/                     # ══ BACKEND: API, chạy trên máy chủ ══
│   ├── shared/                  # dùng chung — sửa phải báo cả nhóm
│   │   ├── supabase-may-chu.ts  #   W02 Dũng: taoSupabaseQuanTri(), taoSupabaseCongKhai()
│   │   ├── phan-hoi.ts          #   W02 Dũng: traVeDuLieu, traVeDanhSach, traVeLoi, doiLoiDatabase
│   │   ├── phan-trang.ts        #   W02 Dũng: docPhanTrang
│   │   ├── tim-kiem.ts          #   W06 Dũng: thoatKyTuTimKiem
│   │   ├── health.ts            #   W02 Dũng: GET /api/health
│   │   └── xac-thuc.ts          #   W03 Khánh: layNguoiDung, yeuCauDangNhap, yeuCauAdmin
│   ├── moduleA/                 # ── DŨNG ──
│   │   ├── tin-cong-khai/       #   W06 (A08)  api.ts + truy-van.ts
│   │   ├── danh-muc/            #   W07 (A05)  api.ts + truy-van.ts
│   │   ├── bang-bai/            #   W09 (A06)  api.ts + truy-van.ts
│   │   └── thong-ke/            #   W11 (A09)  api.ts + truy-van.ts
│   ├── moduleB/                 # ── THỊNH ──
│   │   ├── chi-tiet-bai/        #   W14 (B09)
│   │   ├── quan-ly-bai/         #   W15 (B08)
│   │   ├── trang-thai-bai/      #   W17-BE (B06)
│   │   └── bai-da-luu/          #   W18 (B09)
│   └── moduleC/                 # ── KHÁNH ──
│       ├── tai-khoan/           #   W03, W19 (C08)
│       ├── phan-hoi-cua-toi/    #   W20 (C09)
│       ├── quan-ly-phan-hoi/    #   W21-BE (C09)
│       └── quan-ly-tai-khoan/   #   W22-BE (C06)
│
├── frontend/                    # ══ FRONTEND: Website Admin, chạy trên trình duyệt ══
│   ├── shared/                  # dùng chung — sửa phải báo cả nhóm
│   │   ├── goi-api.ts           #   W04 Dũng: goiApi() — cửa duy nhất để FE gọi BE
│   │   ├── dinh-dang.ts         #   W04 Dũng: hienNgayGio (UTC → giờ VN), nhãn trạng thái
│   │   ├── KhungAdmin.tsx       #   W04 Dũng: menu trái + header
│   │   └── BaoVeAdmin.tsx       #   W05 Khánh: chặn trang khi chưa đăng nhập Admin
│   ├── moduleA/                 # ── DŨNG ──
│   │   ├── thong-ke/            #   W12 (A04, A09) TrangThongKe.tsx, TheThongKe.tsx
│   │   ├── danh-muc/            #   W08 (A05)      TrangDanhMuc.tsx, FormDanhMuc.tsx
│   │   └── bang-bai/            #   W10 (A06)      TrangBangBai.tsx, BoLocBai.tsx
│   ├── moduleB/                 # ── THỊNH ──
│   │   └── soan-bai/            #   W16, W17-FE (B04–B06) TrangSoanBai.tsx, FormBaiViet.tsx, XemTruocBai.tsx, NutTrangThai.tsx
│   └── moduleC/                 # ── KHÁNH ──
│       ├── dang-nhap/           #   W05 (C04)      TrangDangNhap.tsx
│       ├── phan-hoi/            #   W21-FE (C05)   TrangPhanHoi.tsx
│       └── tai-khoan/           #   W22-FE (C06)   TrangTaiKhoan.tsx
│
└── shared/                      # ══ DÙNG CHUNG CẢ BACKEND VÀ FRONTEND ══
    └── kieu-du-lieu.ts          #   W02 Dũng: chỉ khai báo type theo contract (ArticleCard, Category…)
```

### Bên trong 1 chức năng backend (ví dụ `backend/moduleA/danh-muc/`)
| File | Vai trò | Ví dụ |
|---|---|---|
| `api.ts` | "Người gác cổng": export hàm `GET`, `POST`, `PATCH`, `DELETE`. Gọi `yeuCauAdmin` → đọc, kiểm tra input (400) → gọi `truy-van.ts` → trả JSON bằng `traVeDuLieu`/`traVeLoi` | `export async function POST(request) {...}` |
| `truy-van.ts` | "Người làm việc với database": chỉ chứa câu truy vấn Supabase, không biết gì về HTTP | `themDanhMuc(duLieu)`, `layDanhSachDanhMuc()` |

Bên trong 1 chức năng frontend: `TrangXxx.tsx` (cả trang: gọi `goiApi`, giữ dữ liệu bằng `useState`, vẽ bằng Ant Design) + các component nhỏ (`FormXxx.tsx`…). Trang không tự kiểm tra quyền; quyền do backend quyết định.

### Quy tắc import (ESLint `no-restricted-imports` chặn, `npm run lint` báo lỗi nếu vi phạm)
| Code nằm ở | Được import | **Cấm** import |
|---|---|---|
| `frontend/**` | `antd`, `@ant-design/icons`, `@/frontend/shared/*`, `@/shared/*` | `@/backend/**`, `@supabase/*` |
| `backend/**` | `@supabase/supabase-js`, `@/backend/shared/*`, `@/shared/*` | `antd`, `@/frontend/**` |
| `frontend/moduleA/**` (tương tự B, C) | module của mình + `shared` | `@/frontend/moduleB/**`, `@/frontend/moduleC/**` |
| `backend/moduleA/**` (tương tự B, C) | module của mình + `shared` | `@/backend/moduleB/**`, `@/backend/moduleC/**` |
| `app/**` | chỉ chuyển tiếp: `page.tsx`/`layout.tsx` → `@/frontend/**`; `route.ts` → `@/backend/**` | viết logic tại chỗ |

Thêm: mọi file trong `backend/` có dòng `import "server-only";` → lỡ import vào frontend thì `npm run build` báo lỗi. Hai lớp chặn này giúp key Supabase không bao giờ tới trình duyệt.

**Frontend chỉ nói chuyện với Backend qua HTTP** (`goiApi("GET", "/api/...")`), giống hệt App Android. Module này cần dữ liệu của module khác thì **gọi API của người đó**, không import code. Ví dụ: form soạn bài của Thịnh cần danh sách danh mục thì gọi `GET /api/admin/categories` của Dũng.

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
| W01 | Chung | Khởi tạo project Next.js + TypeScript + Ant Design; tạo khung `app/`, `backend/`, `frontend/` (mỗi bên `shared/`, `moduleA/B/C`), `shared/`; luật ESLint cấm import sai chỗ | Dũng | (chung) | P1 | 0,5 buổi | Chưa làm |
| W02 | **BE** | Nền backend: kết nối Supabase, `backend/shared/*`, `shared/kieu-du-lieu`, `/api/health`, `goi-api.ps1` | Dũng | (chung) | W01 | 1 buổi | Chưa làm |
| W03 | **BE** | Xác thực dùng chung `backend/shared/xac-thuc.ts` + `POST /api/auth/login`, `GET /api/me` | Khánh | C08 (phần 1) | W02 | 1 buổi | Chưa làm |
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
- **Phạm vi:** tạo project Next.js (App Router, TypeScript, ESLint, **không** dùng thư mục `src/`, alias `@/*` trỏ về `web/`) trong `web/`; cài Ant Design + gói tích hợp Next.js của Ant Design + `@ant-design/icons`; cấu hình giao diện tiếng Việt (`locale` vi_VN) ở `app/layout.tsx`; trang `/` chuyển hướng sang `/admin`. Tạo sẵn cây thư mục như mục 1 (`backend/moduleA|B|C`, `frontend/moduleA|B|C`, các `shared/`; mỗi thư mục module 1 file `README.md` 2–3 dòng ghi chủ sở hữu). Thêm luật ESLint `no-restricted-imports` theo bảng "Quy tắc import" ở mục 1; cài `server-only`.
- **File được sửa/tạo:** `web/**` (mới), `.gitignore` (thêm `web/node_modules`, `web/.next`, `web/.env*.local` nếu chưa có), `README.md` (mục "Chạy Website/API").
- **Trước:** P1. Máy có Node.js LTS.
- **Sau:** `web/package.json` ghi **phiên bản chính xác** đã cài (không để `latest`), cả nhóm cài giống nhau bằng `npm ci`.
- **Acceptance criteria:**
  1. `npm ci && npm run dev` chạy được trên máy mới clone.
  2. Mở `http://localhost:3000` → tự sang `/admin`, thấy 1 nút Ant Design hiển thị đúng kiểu (không bị "nháy" mất style khi tải lại).
  3. `npm run lint` và `npm run build` không lỗi.
  4. Thử cố ý thêm `import { createClient } from "@supabase/supabase-js"` vào 1 file trong `frontend/moduleA` → `npm run lint` **báo lỗi**; tương tự import `@/frontend/moduleB/...` từ `frontend/moduleA` → báo lỗi; xóa dòng đó → hết lỗi (chụp ảnh làm minh chứng).
- **Kiểm tra:** 2 lệnh chung ở mục 2 + ảnh chụp trang.

### W02 — BE: Nền backend — kết nối Supabase + hàm dùng chung (Dũng)
- **Phạm vi:**
  - `web/.env.example` với 3 biến placeholder: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. **Không** có tiền tố `NEXT_PUBLIC_` → key không bao giờ lọt sang trình duyệt.
  - `backend/shared/supabase-may-chu.ts`: hàm `taoSupabaseQuanTri()` (service_role, chỉ dùng trong backend) và `taoSupabaseCongKhai()` (anon key, dùng cho đăng nhập). Mọi file trong `backend/` có `import "server-only"`.
  - `backend/shared/phan-hoi.ts`: `traVeDuLieu(data, status?)`, `traVeDanhSach(data, meta)`, `traVeLoi(status, code, message)`, `doiLoiDatabase(loi)` theo bảng "Mã lỗi" và "Ghép lỗi database → API" trong design.md; bọc lỗi không lường trước thành 500 `INTERNAL_ERROR` (log chi tiết ra terminal, không trả ra ngoài).
  - `backend/shared/phan-trang.ts`: `docPhanTrang(searchParams)` → `{ page, limit, tu, den }`; `limit` ngoài 1–50 hoặc không phải số → 400.
  - `shared/kieu-du-lieu.ts`: chỉ khai báo type theo "Mẫu dữ liệu dùng chung" của contract (không có code chạy) — BE trả đúng kiểu này, FE nhận đúng kiểu này.
  - `frontend/goi-api.ts`: `goiApi(method, duongDan, body?)` tự gắn `Authorization: Bearer` từ `localStorage` khóa `technews_token`; nhận 401 → xóa token, chuyển `/login`; nhận `{error}` → ném lỗi có `code`, `message` để trang hiện `message.error`.
  - `scripts/goi-api.ps1`: hàm `Goi-Api` (in mã HTTP + JSON, gửi tiếng Việt đúng UTF-8, chạy trên PowerShell 5.1 và 7) và `Lay-Token` (gọi `/api/auth/login`, mật khẩu nhập bằng `Read-Host -AsSecureString`).
  - API thử `GET /api/health` → `{ "data": { "ok": true, "database": true } }` (đếm `categories` để chứng minh kết nối) — giữ lại để kiểm tra nhanh khi triển khai.
- **File:** `web/.env.example`, `web/backend/shared/{supabase-may-chu,phan-hoi,phan-trang,health}.ts`, `web/shared/kieu-du-lieu.ts`, `web/app/api/health/route.ts` (lớp mỏng), `web/scripts/goi-api.ps1`.
- **Trước:** W01; Dũng có key trong Supabase Dashboard → Project Settings → API.
- **Sau:** mọi API sau này chỉ dùng các hàm trên, không tự viết `NextResponse.json` lỗi theo kiểu riêng.
- **Acceptance criteria:**
  1. `Goi-Api GET "/api/health"` → `200`, `database: true`.
  2. Đổi `SUPABASE_URL` sai trong `.env.local` → `/api/health` trả `500 INTERNAL_ERROR`, không lộ URL/key trong JSON.
  3. `git status` không thấy `.env.local`; `grep -r "service_role\|eyJ" web/src` không ra key thật.
  4. `npm run build` không lỗi.

### W03 — BE: Xác thực dùng chung + đăng nhập (Khánh, C08 phần 1)
- **Phạm vi:**
  - `backend/shared/xac-thuc.ts`:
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
- **File:** `web/backend/shared/xac-thuc.ts`, `web/backend/moduleC/tai-khoan/{api,truy-van}.ts`, lớp mỏng `web/app/api/auth/login/route.ts`, `web/app/api/me/route.ts`.
- **Trước:** W02; 3 tài khoản thử đã có trên Supabase.
- **Sau:** Dũng và Thịnh bắt đầu API Admin. Khánh gửi nhóm 1 đoạn hướng dẫn ngắn (3–5 dòng) cách dùng `yeuCauAdmin`.
- **Acceptance criteria:** đăng nhập admin → 200 có `access_token`; sai mật khẩu → 401; `GET /api/me` không token → 401, token sv1 → 200 role student; tài khoản bị khóa (khóa thử trong Dashboard rồi mở lại) → 403 `ACCOUNT_LOCKED`.

### W04 — FE: Nền frontend + khung trang Admin (Dũng)
- **Phạm vi:**
  - `frontend/shared/goi-api.ts`: `goiApi(method, duongDan, body?)` — **cửa duy nhất** để FE nói chuyện với BE. Tự gắn `Authorization: Bearer` từ `localStorage` khóa `technews_token`; nhận 401 → xóa token, chuyển `/login`; nhận `{error}` → ném lỗi có `code`, `message` để trang hiện `message.error`.
  - `frontend/shared/dinh-dang.ts`: `hienNgayGio(chuoiUTC)` → "03/12/2026 15:50" giờ Việt Nam; nhãn tiếng Việt cho trạng thái bài/phản hồi.
  - `frontend/shared/KhungAdmin.tsx` (gắn vào `app/admin/layout.tsx`) dùng Ant Design `Layout` + `Menu`: menu trái gồm Thống kê, Danh mục, Bài viết, Phản hồi, Tài khoản (đúng đường dẫn ở mục 1); header hiện tên Admin (lấy từ `/api/me`) và nút Đăng xuất; mỗi trang con tạm là "Đang xây dựng". Menu tô đúng mục đang mở.
- **File:** `web/frontend/shared/{goi-api,dinh-dang}.ts`, `web/frontend/shared/KhungAdmin.tsx`, lớp mỏng `web/app/admin/layout.tsx` và `web/app/admin/**/page.tsx` (tạm trỏ tới 1 trang "Đang xây dựng").
- **Trước:** W01. **Sau:** mỗi người chỉ sửa `page.tsx` của mình, không sửa layout (muốn thêm mục menu thì báo Dũng).
- **Acceptance criteria:** bấm từng mục menu → đổi trang, URL đúng, không tải lại toàn trang; thu nhỏ cửa sổ 1024px vẫn dùng được; header hiện tên Admin lấy qua `goiApi("GET", "/api/me")` (cần W03; trước đó hiện "Admin").

### W05 — FE: Trang Đăng nhập Admin + bảo vệ trang (Khánh, C04)
- **Phạm vi:** `/login` (email, mật khẩu, nút Đăng nhập, thông báo lỗi tiếng Việt); gọi `/api/auth/login`; `role != admin` → báo "Tài khoản không có quyền quản trị", không lưu token; thành công → lưu `technews_token`, chuyển `/admin`. Component `BaoVeAdmin` bọc trong layout Admin: chưa có token hoặc `/api/me` trả 401/403/không phải admin → chuyển `/login`. Đăng xuất: gọi `/api/auth/logout` (khi có W19), xóa token.
- **Ghi chú bảo mật:** chặn ở trang Web chỉ để tiện dùng; chốt chặn thật là `yeuCauAdmin` ở API (BR17).
- **File:** `web/frontend/moduleC/dang-nhap/TrangDangNhap.tsx`, `web/frontend/shared/BaoVeAdmin.tsx`, lớp mỏng `web/app/login/page.tsx`, 1 dòng bọc `BaoVeAdmin` trong `web/app/admin/layout.tsx` (báo Dũng).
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
- **File:** `web/backend/moduleA/tin-cong-khai/{api,truy-van}.ts`, `web/backend/shared/tim-kiem.ts` (`thoatKyTuTimKiem`), lớp mỏng `web/app/api/categories/route.ts`, `web/app/api/articles/route.ts`.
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
- **File:** `web/backend/moduleA/danh-muc/{api,truy-van}.ts` (`api.ts` có 2 nhóm hàm: cho `/categories` và cho `/categories/[id]`), lớp mỏng `web/app/api/admin/categories/route.ts`, `web/app/api/admin/categories/[id]/route.ts`.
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
- **File:** `web/frontend/moduleA/danh-muc/TrangDanhMuc.tsx`, `web/frontend/moduleA/danh-muc/FormDanhMuc.tsx`, lớp mỏng `web/app/admin/danh-muc/page.tsx`.
- **Trước:** W05, W07. **Sau:** Android A02 thấy danh mục mới sau khi tải lại.
- **Acceptance criteria:** thêm/sửa/ẩn/hiện/xóa đều cập nhật bảng không cần F5; nhập tên trùng → thông báo "Tên danh mục đã tồn tại" (lấy từ API); nút Xóa của `ai` bị mờ; ẩn danh mục → `Goi-Api GET "/api/categories"` không còn danh mục đó.
- **Minh chứng:** video thao tác + ảnh bảng `categories` trong Supabase.

### W09 — BE · A06: API bảng bài Admin (TRUNG BÌNH)
- **Phạm vi:** `GET /api/admin/articles?status&category_id&q&page&limit` → `AdminArticle[]` (không kèm `content`) + `meta`, sắp `updated_at` giảm, rồi `id` giảm. Đọc bảng `articles` (thấy cả draft/hidden) kèm `categories(name)` → `category_name`. `status` ngoài 3 giá trị → 400. `q` xử lý giống W06 (dùng chung `thoatKyTuTimKiem`), chỉ tìm trong `title`.
- **File:** `web/backend/moduleA/bang-bai/{api,truy-van}.ts` (chỉ hàm `GET`), 1 dòng `export { GET } ...` trong lớp mỏng `web/app/api/admin/articles/route.ts`. Dòng `export { POST } ...` của Thịnh (W15) nằm cùng file đó; ai làm trước tạo file, người sau thêm 1 dòng.
- **Trước:** W03. **Acceptance criteria:** token admin không lọc → 9 bài; `status=draft` → 1; `status=hidden` → 1; `category_id` của bao-mat → 2 bài (1 published, 1 hidden); `status=abc` → 400; token sv1 → 403.

### W10 — FE · A06: Trang bảng bài viết (TRUNG BÌNH)
- **Phạm vi:** `/admin/bai-viet`: thanh lọc (ô tìm tiêu đề, chọn danh mục — lấy từ W07, chọn trạng thái); bảng (Tiêu đề, Danh mục, Trạng thái dạng `Tag` màu: Nháp xám / Đã xuất bản xanh / Đã ẩn cam, Ngày xuất bản, Cập nhật lúc — giờ Việt Nam), phân trang phía máy chủ; nút "Viết bài mới" → `/admin/bai-viet/moi`; nút "Sửa" → `/admin/bai-viet/<id>` (trang của Thịnh). Bộ lọc giữ trên URL (`?status=draft&page=2`) để F5 hoặc quay lại từ form vẫn đúng chỗ.
- **Chỉ làm bảng và bộ lọc**, không làm form soạn bài (B04–B06 của Thịnh).
- **File:** `web/frontend/moduleA/bang-bai/TrangBangBai.tsx`, `BoLocBai.tsx`, lớp mỏng `web/app/admin/bai-viet/page.tsx`.
- **Trước:** W05, W09. **Phối hợp:** Thịnh tạo `/admin/bai-viet/[id]` (tạm trang trống hiện id cũng được) để nút Sửa test được.
- **Acceptance criteria:** lọc từng trạng thái ra đúng số ở W09; đổi trang không mất bộ lọc; bấm Sửa bài id=3 → URL `/admin/bai-viet/3` và form hiện đúng bài 3 (khi W16 xong).

### W11 — BE · A09: API thống kê (KHÓ)
- **Phạm vi:** `GET /api/admin/stats` đúng contract: đọc view `admin_stats` (1 dòng) + `articles_by_category` = mọi danh mục kèm số bài (dùng lại cách đếm của W07, gồm danh mục 0 bài), sắp `sort_order`. Số đếm trả dạng **số**, không phải chuỗi.
- **File:** `web/backend/moduleA/thong-ke/{api,truy-van}.ts` (được dùng lại hàm đếm bài theo danh mục ở `backend/moduleA/danh-muc/truy-van.ts` vì cùng module A), lớp mỏng `web/app/api/admin/stats/route.ts`.
- **Trước:** W03. **Acceptance criteria:** với dữ liệu mẫu: `total_articles 9, published 7, draft 1, hidden 1, total_categories 7, open_feedback 1`; tổng `articles_by_category[].count` = `total_articles`; đếm lại bằng SQL Editor khớp từng số (chụp ảnh); token sv1 → 403.

### W12 — FE · A04 + A09: Trang Thống kê (DỄ + phần nối)
- **Phạm vi:** `/admin` (trang đầu sau đăng nhập): hàng thẻ `Card` + `Statistic`: Tổng bài, Đã xuất bản, Bản nháp, Đã ẩn, Danh mục, Phản hồi chưa xử lý (thẻ này bấm được → `/admin/phan-hoi?status=new`); bảng nhỏ "Số bài theo danh mục". Có trạng thái đang tải (`Skeleton`), lỗi (`Alert` + nút Thử lại), nút "Làm mới". Ban đầu có thể vẽ bằng số giả, **bản nộp phải là số thật từ API**.
- **File:** `web/frontend/moduleA/thong-ke/TrangThongKe.tsx`, `TheThongKe.tsx`, lớp mỏng `web/app/admin/page.tsx`.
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

Code của Thịnh nằm trong `web/backend/moduleB/` và `web/frontend/moduleB/`. Đường dẫn trong cột File tính từ 2 thư mục đó; file lớp mỏng trong `web/app/` ghi kèm.

**Backend (Thịnh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W14 (B09) | `GET /api/articles/:id` → `ArticleDetail`, chỉ đọc `public_articles` | `chi-tiet-bai/{api,truy-van}.ts` + `app/api/articles/[id]/route.ts` | id bài công khai → 200; bài nháp/ẩn/thuộc danh mục ẩn → **404** (không 403); id `abc` → 400 |
| W15 (B08) | `GET/PATCH /api/admin/articles/:id`, `POST /api/admin/articles` (luôn tạo `draft`, BR01); `PATCH` **không** nhận `status`; `created_by`/`updated_by` lấy từ token (BR18); link ảnh/nguồn phải `https://` | `quan-ly-bai/{api,truy-van}.ts` + 1 dòng `export { POST }` trong `app/api/admin/articles/route.ts`, `app/api/admin/articles/[id]/route.ts` | sv1 → 403; gửi `status` hoặc `created_by` trong body → bị bỏ qua hoặc 400; `source_url: "http://..."` → 400; `category_id` không tồn tại → 404 |
| W17-BE (B06) | `POST /api/admin/articles/:id/status`: thiếu trường khi xuất bản → 400 kèm danh sách trường thiếu; sai luồng/danh mục ẩn → 409 (trigger BR02/BR03) | `trang-thai-bai/{api,truy-van}.ts` + `app/api/admin/articles/[id]/status/route.ts` | Draft→Published OK, `published_at` giữ nguyên khi ẩn rồi hiện lại (BR04); Draft→Hidden → 409; thiếu link nguồn → 400 nêu tên trường; sv1 → 403 |
| W18 (B09) | `/api/me/favorites` GET/POST, `/api/me/favorites/:articleId` GET/DELETE; `user_id` từ token | `bai-da-luu/{api,truy-van}.ts` + `app/api/me/favorites/**` | lưu 2 lần → 409 (TC04); sv1 không thấy bài sv2 lưu; bài bị ẩn biến khỏi danh sách nhưng hiện lại khi xuất bản lại (BR10) |

**Frontend (Thịnh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W16 (B04, B05) | Form soạn/sửa: Tiêu đề, Danh mục (gọi `GET /api/admin/categories` của Dũng), Link ảnh + ảnh xem thử, Mô tả ngắn, Nội dung giới thiệu, Dành cho sinh viên CNTT, Tên nguồn, Link nguồn; nút Lưu nháp, Xem trước (`Drawer` giống màn chi tiết); cảnh báo khi rời trang chưa lưu | `soan-bai/TrangSoanBai.tsx`, `FormBaiViet.tsx`, `XemTruocBai.tsx` + `app/admin/bai-viet/moi/page.tsx`, `app/admin/bai-viet/[id]/page.tsx` | tạo nháp rồi sửa, F5 vẫn đúng dữ liệu; mở từ bảng của Dũng đúng id; lỗi hiện ngay dưới ô |
| W17-FE (B06) | Nút Xuất bản / Ẩn / Đưa về nháp trên trang sửa bài, chỉ hiện nút hợp lệ với trạng thái hiện tại; lỗi 400 thì tô đỏ đúng các ô còn thiếu | `soan-bai/NutTrangThai.tsx` | đổi trạng thái xong `Tag` trạng thái đổi ngay không cần F5; bấm Xuất bản khi thiếu nguồn → hiện tên ô thiếu |

## 8. Phần của Khánh (Module C) — tóm tắt

Code của Khánh nằm trong `web/backend/moduleC/` và `web/frontend/moduleC/` (riêng `xac-thuc.ts`, `BaoVeAdmin.tsx` ở `shared/` vì cả nhóm dùng). Đường dẫn trong cột File tính từ 2 thư mục đó.

**Backend (Khánh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W03 (C08) | Xem mục 5 | | |
| W19 (C08) | `POST /api/auth/register` (luôn student, BR11), `/refresh`, `/logout`, `PATCH /api/me` (chỉ `full_name`) | `tai-khoan/{api,truy-van}.ts` + `app/api/auth/*/route.ts`, `app/api/me/route.ts` | email trùng → 409; mật khẩu < 8 → 400; gửi `role:"admin"` khi đăng ký → vẫn là student; refresh token sai → 401 |
| W20 (C09) | `/api/me/feedback` POST/GET, `/api/me/feedback/:id` GET; `broken_link` bắt buộc `article_id`; `user_id` từ token | `phan-hoi-cua-toi/{api,truy-van}.ts` + `app/api/me/feedback/**` | gửi trùng trong 1 phút → 409 (BR16); sv1 đọc phản hồi của sv2 → **404**; content 9 ký tự → 400 |
| W21-BE (C09) | `/api/admin/feedback` GET (lọc `status`, `type`), `/:id` GET/PATCH (`replied_by` từ token) | `quan-ly-phan-hoi/{api,truy-van}.ts` + `app/api/admin/feedback/**` | resolved → new → 409 (BR14); trả lời rỗng → 400; sau khi trả lời, `GET /api/me/feedback/:id` của sv1 thấy `admin_reply` (TC05, TC06) |
| W22-BE (C06) | `/api/admin/users` GET, `/:id/status` PATCH; **không** có API đổi vai trò | `quan-ly-tai-khoan/{api,truy-van}.ts` + `app/api/admin/users/**` | Admin tự khóa mình → 409; khóa sv2 → sv2 đăng nhập bị 403 `ACCOUNT_LOCKED`, mở lại thì vào được |

**Frontend (Khánh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W05 (C04) | Xem mục 5 | | |
| W21-FE (C05) | Trang `/admin/phan-hoi`: lọc theo trạng thái/loại (đọc được `?status=new` từ thẻ Thống kê của Dũng), xem chi tiết, ô trả lời, đổi trạng thái | `phan-hoi/TrangPhanHoi.tsx` + `app/admin/phan-hoi/page.tsx` | trả lời + đổi trạng thái cập nhật bảng không cần F5; đổi sai luồng → hiện câu lỗi từ API |
| W22-FE (C06) | Trang `/admin/tai-khoan`: bảng tên/email/vai trò/trạng thái, nút Khóa/Mở (có xác nhận), không có nút đổi vai trò | `tai-khoan/TrangTaiKhoan.tsx` + `app/admin/tai-khoan/page.tsx` | khóa/mở đổi `Tag` ngay; nút Khóa ở dòng của chính Admin bị mờ |

**Kiểm thử (Khánh)**

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W23 (C10) | Gọi **mọi** API `/api/admin/*` bằng: không token, token sv1, token sv1 bị khóa, token admin | `docs/test-report.md` | 401 / 403 / 403 / 2xx cho từng API (TC07) — bảng kết quả đầy đủ |

## 9. Câu hỏi cần Dũng chốt

| # | Câu hỏi | Đề xuất của Claude |
|---|---|---|
| Q9 | Tên thư mục project Next.js trong repo? | **ĐÃ CHỐT 03/12 (Dũng):** `web/`, bên trong chia `backend/` · `frontend/` theo `moduleA/B/C` + `shared/` |
| Q10 | Website giữ token đăng nhập ở đâu? | **ĐÃ CHỐT 03/12 (Dũng duyệt kế hoạch):** `localStorage` + gửi header `Bearer` giống App Android → API chỉ có 1 cách xác thực, dễ giải thích. Đổi lại: kém an toàn hơn cookie `httpOnly`; chấp nhận được cho BTL vì API vẫn kiểm tra quyền |
| Q11 | Quy ước nhánh: `dev/<tên>` (đang dùng) hay `feature/<chức-năng>` (AGENTS.md đang ghi)? | **ĐÃ CHỐT 03/12 (Dũng duyệt kế hoạch):** giữ `dev/<tên>` → PR vào `develop`; sửa AGENTS.md cho khớp trong PR của W01 |

## 10. Người phản biện — lỗi, chỗ mơ hồ, rủi ro

1. **Đường găng phụ thuộc Khánh (W03, W05).** Nếu chậm, Dũng và Thịnh bị chặn mọi API Admin. Giảm rủi ro: W03 nhỏ (1 buổi) và được xếp đợt 1; trong lúc chờ, Dũng làm W06 và giao diện bằng số giả. Nếu quá 3 ngày, cần nhóm quyết định ai làm thay (Dũng không tự làm thay khi chưa hỏi Khánh).
2. **Database cloud dùng chung.** Ai thử ghi cũng làm đổi số liệu của người khác (W11/W12 so số sẽ lệch). Đã có quy ước tiền tố `TEST-` và dọn dữ liệu; acceptance criteria của W11 so với **đếm lại bằng SQL lúc thử**, không so cứng với số mẫu. Bài thử không xóa được (không có API xóa) → sẽ tồn đọng bài `TEST-` ở trạng thái Hidden; trước khi nộp có thể dọn bằng SQL (cần nhóm đồng ý).
3. **File dùng chung dễ xung đột:** các thư mục `shared/` và 2 file lớp mỏng `app/api/admin/articles/route.ts` (Dũng + Thịnh, mỗi người 1 dòng), `app/admin/layout.tsx` (Dũng + 1 dòng của Khánh). Phần còn lại mỗi người 1 thư mục module riêng nên gần như không đụng nhau. Quy tắc: sửa file dùng chung hay file của người khác phải nói trước trong nhóm, mỗi PR nhỏ.
4. **Khối lượng chưa cân hoàn toàn:** Dũng ≈ 9 buổi, Thịnh ≈ 6,5, Khánh ≈ 7 ở giai đoạn Web. Lý do là khung chung (W01, W02, W04). Có thể bù: Thịnh hoặc Khánh nhận việc dựng khung project Android ở giai đoạn sau.
5. **Contract chưa merge (PR #4).** Nếu Dũng muốn sửa API khi duyệt PR #4, các bảng acceptance criteria ở đây phải sửa theo.
6. **Tìm kiếm có ký tự đặc biệt** (`%`, `,`, `(`) có thể làm lỗi bộ lọc của Supabase → đã đưa vào W06 (ca A08-08) và W09.
7. **Giờ hiển thị:** API trả UTC; Website phải đổi sang giờ Việt Nam (+07:00) — ghi ở W10, các trang khác cũng áp dụng.
8. **Chưa có test tự động.** Kế hoạch dùng ca thử thủ công bằng `Goi-Api` + ghi `test-report.md`. Đủ cho BTL; nếu thầy yêu cầu test tự động thì bổ sung sau.
9. **Phiên bản Next.js/Ant Design:** chọn phiên bản ổn định mới nhất **tại lúc làm W01** và ghi cứng trong `package.json`; Ant Design có hướng dẫn riêng cho Next.js App Router, làm theo đó để tránh lỗi mất style.
10. **Chưa có nơi deploy** cho API → App Android trên điện thoại thật chưa gọi được `localhost`. Ngoài phạm vi kế hoạch này; cần chốt trước giai đoạn Android.
11. **Tách BE/FE và module A/B/C nhưng vẫn 1 project:** cùng chạy 1 lệnh, cùng deploy 1 chỗ; ranh giới chỉ do thư mục + luật ESLint + `server-only` giữ. Người mới dễ quên rằng URL nằm ở `app/` còn code nằm ở `backend/`/`frontend/` → mỗi thư mục module có `README.md` ghi rõ, và mục 1 có bảng URL → thư mục. Nếu ai tắt luật ESLint để "cho nhanh" thì ranh giới mất → reviewer PR phải kiểm tra phần import. Muốn tách hẳn thành 2 project (frontend riêng, backend riêng) thì phải đổi Q7 và thêm cấu hình CORS.

## Cổng duyệt Bước 4

- [ ] PR #4 (API contract) đã merge vào `dev/dung`
- [x] Đồng ý cách tách Backend / Frontend và cấu trúc thư mục ở mục 1
- [x] Đồng ý danh sách task W01–W23 (mỗi task ghi rõ BE/FE), người làm và phụ thuộc
- [x] Đồng ý acceptance criteria chi tiết phần của Dũng (W06–W13)
- [x] Q9: thư mục `web/` chia backend · frontend theo moduleA/B/C (Dũng chốt 03/12)
- [x] Q10 `localStorage`, Q11 nhánh `dev/<tên>` (theo đề xuất, Dũng duyệt 03/12)
- [ ] Đã gửi phần việc cho Thịnh, Khánh và họ xác nhận
