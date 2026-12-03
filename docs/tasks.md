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

## 1. Cấu trúc thư mục đề xuất

Website Admin và API nằm **chung 1 project Next.js** (Q7). Đề xuất đặt ở thư mục `web/` (xem Q9).

```
web/
├── .env.example                 # chỉ placeholder, được commit
├── .env.local                   # key thật, KHÔNG commit (đã có trong .gitignore)
├── scripts/goi-api.ps1          # hàm Goi-Api để thử API bằng PowerShell (K02)
└── src/
    ├── app/
    │   ├── layout.tsx                       # gốc, bọc Ant Design (K01)
    │   ├── login/page.tsx                   # Đăng nhập Admin (Khánh — C04)
    │   ├── admin/
    │   │   ├── layout.tsx                   # Khung Admin: menu trái + header (Dũng — K04)
    │   │   ├── page.tsx                     # Thống kê (Dũng — A04/A09)
    │   │   ├── danh-muc/page.tsx            # Quản lý danh mục (Dũng — A05)
    │   │   ├── bai-viet/page.tsx            # Bảng bài viết (Dũng — A06)
    │   │   ├── bai-viet/moi/page.tsx        # Soạn bài mới (Thịnh — B04/B05)
    │   │   ├── bai-viet/[id]/page.tsx       # Sửa bài + xuất bản/ẩn (Thịnh — B05/B06)
    │   │   ├── phan-hoi/page.tsx            # Quản lý phản hồi (Khánh — C05)
    │   │   └── tai-khoan/page.tsx           # Quản lý tài khoản (Khánh — C06)
    │   └── api/                             # Đường dẫn = đúng contract, tên thư mục tiếng Anh
    │       ├── categories/route.ts                      # Dũng — A08
    │       ├── articles/route.ts                        # Dũng — A08
    │       ├── articles/[id]/route.ts                   # Thịnh — B09
    │       ├── auth/{register,login,refresh,logout}/route.ts   # Khánh — C08
    │       ├── me/route.ts, me/favorites/..., me/feedback/...  # Khánh C08/C09, Thịnh B09
    │       └── admin/
    │           ├── stats/route.ts                       # Dũng — A09
    │           ├── categories/route.ts, [id]/route.ts   # Dũng — A05
    │           ├── articles/route.ts                    # GET: Dũng — A06 · POST: Thịnh — B08
    │           ├── articles/[id]/route.ts, [id]/status/route.ts  # Thịnh — B08/B06
    │           ├── feedback/...                         # Khánh — C09
    │           └── users/...                            # Khánh — C06
    └── lib/                                 # Code dùng chung — sửa phải báo cả nhóm
        ├── supabase-may-chu.ts      # tạo client Supabase phía máy chủ (K02)
        ├── phan-hoi.ts              # traVeDuLieu, traVeDanhSach, traVeLoi, doiLoiDatabase (K02)
        ├── phan-trang.ts            # docPhanTrang(?page&limit) (K02)
        ├── xac-thuc.ts              # layNguoiDung, yeuCauDangNhap, yeuCauAdmin (Khánh — K03)
        ├── goi-api.ts               # fetch phía Website: gắn token, đọc {data}/{error} (K02)
        └── kieu-du-lieu.ts          # type ArticleCard, Category, Profile... theo contract (K02)
```

Lý do chia `lib/`: mỗi API chỉ còn 10–30 dòng, đọc là hiểu; thầy hỏi "kiểm tra quyền ở đâu" thì chỉ đúng 1 file `xac-thuc.ts`.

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

| Mã | Task | Người | Mã V2.0 | Phụ thuộc | Ước lượng | Trạng thái |
|---|---|---|---|---|---|---|
| **Giai đoạn 0 — Khung chung (làm trước, chặn các task khác)** |||||||
| W01 | Khởi tạo project Next.js + TypeScript + Ant Design | Dũng | (chung) | P1 | 0,5 buổi | Chưa làm |
| W02 | Kết nối Supabase + thư viện dùng chung (`phan-hoi`, `phan-trang`, `goi-api`, kiểu dữ liệu, `goi-api.ps1`) | Dũng | (chung) | W01 | 1 buổi | Chưa làm |
| W03 | Xác thực dùng chung `xac-thuc.ts` + `POST /api/auth/login`, `GET /api/me` | Khánh | C08 (phần 1) | W02 | 1 buổi | Chưa làm |
| W04 | Khung trang Admin: menu trái, header, nút Đăng xuất | Dũng | (chung) | W01 | 0,5 buổi | Chưa làm |
| W05 | Trang Đăng nhập Admin + bảo vệ trang `/admin/*` | Khánh | C04 + C08 | W03, W04 | 1 buổi | Chưa làm |
| **Giai đoạn 1 — Dũng (Module A)** |||||||
| W06 | API công khai `GET /api/categories`, `GET /api/articles` (lọc, tìm, phân trang) | Dũng | A08 | W02 | 1,5 buổi | Chưa làm |
| W07 | API quản lý danh mục `/api/admin/categories` (GET, POST, PATCH, DELETE) | Dũng | A05 (API) | W03 | 1 buổi | Chưa làm |
| W08 | Trang quản lý Danh mục | Dũng | A05 (Web) | W05, W07 | 1 buổi | Chưa làm |
| W09 | API bảng bài Admin `GET /api/admin/articles` | Dũng | A06 (API) | W03 | 0,5 buổi | Chưa làm |
| W10 | Trang bảng bài viết (lọc, tìm, nút Sửa → form của Thịnh) | Dũng | A06 (Web) | W05, W09 | 1 buổi | Chưa làm |
| W11 | API thống kê `GET /api/admin/stats` | Dũng | A09 (API) | W03 | 0,5 buổi | Chưa làm |
| W12 | Trang Thống kê: thẻ số liệu + bảng theo danh mục, nối API | Dũng | A04 + A09 | W05, W11 | 1 buổi | Chưa làm |
| W13 | Kiểm thử đồng bộ Web → API công khai (TC01–TC03, phần Web/API) | Dũng + Thịnh | A09, A10 | W06, W12, W17 | 0,5 buổi | Chưa làm |
| **Giai đoạn 1 — Thịnh (Module B)** |||||||
| W14 | API chi tiết bài công khai `GET /api/articles/:id` | Thịnh | B09 | W02 | 0,5 buổi | Chưa làm |
| W15 | API quản lý bài: GET/POST/PATCH `/api/admin/articles...` | Thịnh | B08 | W03 | 1,5 buổi | Chưa làm |
| W16 | Form soạn/sửa bài + Xem trước + Lưu nháp | Thịnh | B04 + B05 | W05, W15 (+ W10 để mở từ bảng) | 1,5 buổi | Chưa làm |
| W17 | API + nút đổi trạng thái Xuất bản / Ẩn / Về nháp | Thịnh | B06 | W15, W16 | 1,5 buổi | Chưa làm |
| W18 | API bài đã lưu `/api/me/favorites...` | Thịnh | B09 | W03 | 1 buổi | Chưa làm |
| **Giai đoạn 1 — Khánh (Module C)** |||||||
| W19 | API tài khoản còn lại: register, refresh, logout, `PATCH /api/me` | Khánh | C08 (phần 2) | W03 | 1 buổi | Chưa làm |
| W20 | API phản hồi của tôi `/api/me/feedback...` | Khánh | C09 | W03 | 1 buổi | Chưa làm |
| W21 | API + trang quản lý phản hồi (lọc, xem, trả lời, đổi trạng thái) | Khánh | C05 + C09 | W05, W20 | 1,5 buổi | Chưa làm |
| W22 | API + trang quản lý tài khoản (xem, khóa/mở) | Khánh | C06 | W05 | 1 buổi | Chưa làm |
| W23 | Kiểm thử phân quyền toàn bộ API Admin (TC07) | Khánh (Thịnh hỗ trợ) | C10 | W07–W22 | 0,5 buổi | Chưa làm |

Tổng ước lượng: Dũng ≈ 9 buổi (gồm 2 buổi khung chung), Thịnh ≈ 6,5 buổi, Khánh ≈ 7 buổi. Dũng nặng hơn vì làm khung chung với vai trò nhóm trưởng; phần Android có thể bù lại (xem mục 10).

## 4. Thứ tự làm và phụ thuộc

```
W01 ─┬─ W02 ─┬─ W06 (Dũng, không cần đăng nhập — làm được ngay)
     │       ├─ W14 (Thịnh, không cần đăng nhập)
     │       └─ W03 (Khánh) ──┬─ W07, W09, W11 (Dũng)
     │                        ├─ W15, W18 (Thịnh)
     │                        └─ W19, W20, W22 (Khánh)
     └─ W04 ──── W05 (Khánh, cần W03) ── mọi trang Admin (W08, W10, W12, W16, W21, W22)
W09 + W10 + W16 ── nút "Sửa" mở đúng form (phối hợp Dũng ↔ Thịnh)
W12 + W17 ── W13 kiểm thử đồng bộ        W07–W22 ── W23 kiểm thử phân quyền
```

**Đường găng:** W01 → W02 → W03 → W05. Ba task này phải xong trong 2–3 ngày đầu; nếu W03 chậm, Dũng vẫn làm W06 (API công khai) và phần giao diện bằng dữ liệu mẫu, không đứng chờ.

Đợt đề xuất (chưa có hạn nộp, làm xong sớm càng tốt):
- **Đợt 1:** W01, W02, W04 (Dũng) · W03 (Khánh) · W14 (Thịnh) · W06 (Dũng).
- **Đợt 2:** W05 (Khánh) · W07, W09, W11 (Dũng) · W15, W18 (Thịnh) · W19, W20 (Khánh).
- **Đợt 3:** mọi trang Admin W08, W10, W12, W16, W17, W21, W22.
- **Đợt 4:** W13, W23, sửa lỗi, cập nhật `test-report.md`, merge `develop`.

## 5. Chi tiết Giai đoạn 0 — Khung chung

### W01 — Khởi tạo project Next.js + Ant Design (Dũng)
- **Phạm vi:** tạo project Next.js (App Router, TypeScript, ESLint, thư mục `src/`) trong `web/`; cài Ant Design + gói tích hợp Next.js của Ant Design + `@ant-design/icons`; cấu hình giao diện tiếng Việt (`locale` vi_VN) ở `src/app/layout.tsx`; trang chủ `/` chuyển hướng sang `/admin`.
- **File được sửa/tạo:** `web/**` (mới), `.gitignore` (thêm `web/node_modules`, `web/.next`, `web/.env*.local` nếu chưa có), `README.md` (mục "Chạy Website/API").
- **Trước:** P1. Máy có Node.js LTS.
- **Sau:** `web/package.json` ghi **phiên bản chính xác** đã cài (không để `latest`), cả nhóm cài giống nhau bằng `npm ci`.
- **Acceptance criteria:**
  1. `npm ci && npm run dev` chạy được trên máy mới clone.
  2. Mở `http://localhost:3000` → tự sang `/admin`, thấy 1 nút Ant Design hiển thị đúng kiểu (không bị "nháy" mất style khi tải lại).
  3. `npm run lint` và `npm run build` không lỗi.
- **Kiểm tra:** 2 lệnh chung ở mục 2 + ảnh chụp trang.

### W02 — Kết nối Supabase + thư viện dùng chung (Dũng)
- **Phạm vi:**
  - `web/.env.example` với 3 biến placeholder: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. **Không** có tiền tố `NEXT_PUBLIC_` → key không bao giờ lọt sang trình duyệt.
  - `lib/supabase-may-chu.ts`: hàm `taoSupabaseQuanTri()` (service_role, chỉ dùng trong `app/api`) và `taoSupabaseCongKhai()` (anon key, dùng cho đăng nhập). Thêm `import "server-only"` để lỡ import vào trang Web thì build báo lỗi.
  - `lib/phan-hoi.ts`: `traVeDuLieu(data, status?)`, `traVeDanhSach(data, meta)`, `traVeLoi(status, code, message)`, `doiLoiDatabase(loi)` theo bảng "Mã lỗi" và "Ghép lỗi database → API" trong design.md; bọc lỗi không lường trước thành 500 `INTERNAL_ERROR` (log chi tiết ra terminal, không trả ra ngoài).
  - `lib/phan-trang.ts`: `docPhanTrang(searchParams)` → `{ page, limit, tu, den }`; `limit` ngoài 1–50 hoặc không phải số → 400.
  - `lib/kieu-du-lieu.ts`: type theo "Mẫu dữ liệu dùng chung" của contract.
  - `lib/goi-api.ts` (phía Website): `goiApi(method, duongDan, body?)` tự gắn `Authorization: Bearer` từ `localStorage` khóa `technews_token`; nhận 401 → xóa token, chuyển `/login`; nhận `{error}` → ném lỗi có `code`, `message` để trang hiện `message.error`.
  - `scripts/goi-api.ps1`: hàm `Goi-Api` (in mã HTTP + JSON, gửi tiếng Việt đúng UTF-8, chạy trên PowerShell 5.1 và 7) và `Lay-Token` (gọi `/api/auth/login`, mật khẩu nhập bằng `Read-Host -AsSecureString`).
  - API thử `GET /api/health` → `{ "data": { "ok": true, "database": true } }` (đếm `categories` để chứng minh kết nối) — giữ lại để kiểm tra nhanh khi triển khai.
- **File:** `web/.env.example`, `web/src/lib/*` (trừ `xac-thuc.ts`), `web/src/app/api/health/route.ts`, `web/scripts/goi-api.ps1`.
- **Trước:** W01; Dũng có key trong Supabase Dashboard → Project Settings → API.
- **Sau:** mọi API sau này chỉ dùng các hàm trên, không tự viết `NextResponse.json` lỗi theo kiểu riêng.
- **Acceptance criteria:**
  1. `Goi-Api GET "/api/health"` → `200`, `database: true`.
  2. Đổi `SUPABASE_URL` sai trong `.env.local` → `/api/health` trả `500 INTERNAL_ERROR`, không lộ URL/key trong JSON.
  3. `git status` không thấy `.env.local`; `grep -r "service_role\|eyJ" web/src` không ra key thật.
  4. `npm run build` không lỗi.

### W03 — Xác thực dùng chung + đăng nhập (Khánh, C08 phần 1)
- **Phạm vi:**
  - `lib/xac-thuc.ts`:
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
- **File:** `web/src/lib/xac-thuc.ts`, `web/src/app/api/auth/login/route.ts`, `web/src/app/api/me/route.ts`.
- **Trước:** W02; 3 tài khoản thử đã có trên Supabase.
- **Sau:** Dũng và Thịnh bắt đầu API Admin. Khánh gửi nhóm 1 đoạn hướng dẫn ngắn (3–5 dòng) cách dùng `yeuCauAdmin`.
- **Acceptance criteria:** đăng nhập admin → 200 có `access_token`; sai mật khẩu → 401; `GET /api/me` không token → 401, token sv1 → 200 role student; tài khoản bị khóa (khóa thử trong Dashboard rồi mở lại) → 403 `ACCOUNT_LOCKED`.

### W04 — Khung trang Admin (Dũng)
- **Phạm vi:** `app/admin/layout.tsx` dùng Ant Design `Layout` + `Menu`: menu trái gồm Thống kê, Danh mục, Bài viết, Phản hồi, Tài khoản (đúng đường dẫn ở mục 1); header hiện tên Admin (lấy từ `/api/me`) và nút Đăng xuất; mỗi trang con tạm là "Đang xây dựng". Menu tô đúng mục đang mở.
- **File:** `web/src/app/admin/layout.tsx`, `web/src/app/admin/**/page.tsx` (trang trống), `web/src/components/KhungAdmin.tsx` nếu cần tách.
- **Trước:** W01. **Sau:** mỗi người chỉ sửa `page.tsx` của mình, không sửa layout (muốn thêm mục menu thì báo Dũng).
- **Acceptance criteria:** bấm từng mục menu → đổi trang, URL đúng, không tải lại toàn trang; thu nhỏ cửa sổ 1024px vẫn dùng được.

### W05 — Trang Đăng nhập Admin + bảo vệ trang (Khánh, C04)
- **Phạm vi:** `/login` (email, mật khẩu, nút Đăng nhập, thông báo lỗi tiếng Việt); gọi `/api/auth/login`; `role != admin` → báo "Tài khoản không có quyền quản trị", không lưu token; thành công → lưu `technews_token`, chuyển `/admin`. Component `BaoVeAdmin` bọc trong layout Admin: chưa có token hoặc `/api/me` trả 401/403/không phải admin → chuyển `/login`. Đăng xuất: gọi `/api/auth/logout` (khi có W19), xóa token.
- **Ghi chú bảo mật:** chặn ở trang Web chỉ để tiện dùng; chốt chặn thật là `yeuCauAdmin` ở API (BR17).
- **File:** `web/src/app/login/page.tsx`, `web/src/components/BaoVeAdmin.tsx`, 1 dòng bọc trong `web/src/app/admin/layout.tsx` (báo Dũng).
- **Acceptance criteria:** chưa đăng nhập gõ thẳng `/admin/danh-muc` → về `/login`; sv1 đăng nhập → báo không có quyền; admin → vào Thống kê; Đăng xuất → về `/login`, nút Back không vào lại được.

## 6. Chi tiết phần của Dũng (Module A)

### W06 — A08: API tin tức công khai (KHÓ)
- **Phạm vi:** `GET /api/categories`, `GET /api/articles` đúng contract mục 1.
  - Chỉ đọc view `public_articles` và `categories` có `is_visible = true` (BR05). Không bao giờ đọc thẳng bảng `articles`.
  - `/api/categories`: sắp `sort_order` tăng, rồi `name`. Trả `id, code, name, description, sort_order`.
  - `/api/articles`: `?category=<code>&q=<từ khóa>&page&limit`.
    - `q`: bỏ khoảng trắng 2 đầu; rỗng = không lọc; > 100 ký tự → 400; tìm không phân biệt hoa/thường trong `title` **hoặc** `summary`.
    - **Phải thoát ký tự đặc biệt** trong `q` (`%`, `_`, `,`, `(`, `)`, `\`) trước khi đưa vào bộ lọc, để gõ `50%` hay `a,b` không làm sai/lỗi truy vấn.
    - `category` không tồn tại/đang ẩn → `data: []`, `total: 0`, không lỗi.
    - Sắp `published_at` giảm, rồi `id` giảm. Trả `ArticleCard` (không kèm `content`).
    - `meta.total` lấy bằng đếm chính xác của Supabase.
- **File:** `web/src/app/api/categories/route.ts`, `web/src/app/api/articles/route.ts`, có thể thêm `web/src/lib/tim-kiem.ts` (`thoatKyTuTimKiem`).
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

### W07 — A05: API quản lý danh mục (TRUNG BÌNH)
- **Phạm vi:** `/api/admin/categories` (GET, POST) và `/api/admin/categories/:id` (PATCH, DELETE) đúng contract mục 5. Mọi hàm gọi `yeuCauAdmin` đầu tiên.
  - GET: mọi danh mục (cả ẩn) + `article_count` (đếm mọi trạng thái bài). Đếm bằng truy vấn nhúng `articles(count)` của Supabase → **không cần sửa schema**.
  - POST: `code` theo mẫu `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 50; `name` bỏ khoảng trắng 2 đầu, 1–50 ký tự; `sort_order` số nguyên ≥ 0 (mặc định 0). Trùng mã/tên (không phân biệt hoa/thường) → 409 `DUPLICATE` (database báo `23505`, qua `doiLoiDatabase`).
  - PATCH: không nhận `code` (gửi `code` → 400). Ẩn/hiện bằng `is_visible`. Bài trong danh mục **không** đổi trạng thái (BR06).
  - DELETE: danh mục còn bài (kể cả nháp/ẩn) → 409 `INVALID_STATE` "Danh mục đang có bài viết, hãy ẩn thay vì xóa" (BR07); không có bài → 204.
  - Id không phải số → 400; không tồn tại → 404.
- **File:** `web/src/app/api/admin/categories/route.ts`, `web/src/app/api/admin/categories/[id]/route.ts`.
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

### W08 — A05: Trang quản lý Danh mục (TRUNG BÌNH)
- **Phạm vi:** `/admin/danh-muc`: bảng Ant Design `Table` (Mã, Tên, Mô tả, Thứ tự, Số bài, Trạng thái Hiện/Ẩn); nút "Thêm danh mục" mở `Modal` + `Form`; nút "Sửa" mở cùng form (ô Mã bị khóa); công tắc `Switch` Hiện/Ẩn đổi ngay; nút "Xóa" chỉ bật khi `article_count = 0`, có hộp xác nhận `Popconfirm`. Kiểm tra form phía Web giống W07 (tên không rỗng, mã đúng mẫu) để báo sớm; lỗi API hiện bằng `message.error(error.message)`.
- **File:** `web/src/app/admin/danh-muc/page.tsx`, có thể tách `web/src/components/danh-muc/FormDanhMuc.tsx`.
- **Trước:** W05, W07. **Sau:** Android A02 thấy danh mục mới sau khi tải lại.
- **Acceptance criteria:** thêm/sửa/ẩn/hiện/xóa đều cập nhật bảng không cần F5; nhập tên trùng → thông báo "Tên danh mục đã tồn tại" (lấy từ API); nút Xóa của `ai` bị mờ; ẩn danh mục → `Goi-Api GET "/api/categories"` không còn danh mục đó.
- **Minh chứng:** video thao tác + ảnh bảng `categories` trong Supabase.

### W09 — A06: API bảng bài Admin (TRUNG BÌNH, phần API)
- **Phạm vi:** `GET /api/admin/articles?status&category_id&q&page&limit` → `AdminArticle[]` (không kèm `content`) + `meta`, sắp `updated_at` giảm, rồi `id` giảm. Đọc bảng `articles` (thấy cả draft/hidden) kèm `categories(name)` → `category_name`. `status` ngoài 3 giá trị → 400. `q` xử lý giống W06 (dùng chung `thoatKyTuTimKiem`), chỉ tìm trong `title`.
- **File:** `web/src/app/api/admin/articles/route.ts` — **chỉ hàm `GET`**. Hàm `POST` cùng file do Thịnh viết (W15): ai làm trước tạo file, người sau thêm hàm, không sửa hàm của nhau.
- **Trước:** W03. **Acceptance criteria:** token admin không lọc → 9 bài; `status=draft` → 1; `status=hidden` → 1; `category_id` của bao-mat → 2 bài (1 published, 1 hidden); `status=abc` → 400; token sv1 → 403.

### W10 — A06: Trang bảng bài viết (TRUNG BÌNH, phần Web)
- **Phạm vi:** `/admin/bai-viet`: thanh lọc (ô tìm tiêu đề, chọn danh mục — lấy từ W07, chọn trạng thái); bảng (Tiêu đề, Danh mục, Trạng thái dạng `Tag` màu: Nháp xám / Đã xuất bản xanh / Đã ẩn cam, Ngày xuất bản, Cập nhật lúc — giờ Việt Nam), phân trang phía máy chủ; nút "Viết bài mới" → `/admin/bai-viet/moi`; nút "Sửa" → `/admin/bai-viet/<id>` (trang của Thịnh). Bộ lọc giữ trên URL (`?status=draft&page=2`) để F5 hoặc quay lại từ form vẫn đúng chỗ.
- **Chỉ làm bảng và bộ lọc**, không làm form soạn bài (B04–B06 của Thịnh).
- **File:** `web/src/app/admin/bai-viet/page.tsx`.
- **Trước:** W05, W09. **Phối hợp:** Thịnh tạo `/admin/bai-viet/[id]` (tạm trang trống hiện id cũng được) để nút Sửa test được.
- **Acceptance criteria:** lọc từng trạng thái ra đúng số ở W09; đổi trang không mất bộ lọc; bấm Sửa bài id=3 → URL `/admin/bai-viet/3` và form hiện đúng bài 3 (khi W16 xong).

### W11 — A09: API thống kê (KHÓ, phần API)
- **Phạm vi:** `GET /api/admin/stats` đúng contract: đọc view `admin_stats` (1 dòng) + `articles_by_category` = mọi danh mục kèm số bài (dùng lại cách đếm của W07, gồm danh mục 0 bài), sắp `sort_order`. Số đếm trả dạng **số**, không phải chuỗi.
- **File:** `web/src/app/api/admin/stats/route.ts`.
- **Trước:** W03. **Acceptance criteria:** với dữ liệu mẫu: `total_articles 9, published 7, draft 1, hidden 1, total_categories 7, open_feedback 1`; tổng `articles_by_category[].count` = `total_articles`; đếm lại bằng SQL Editor khớp từng số (chụp ảnh); token sv1 → 403.

### W12 — A04 + A09: Trang Thống kê (DỄ + phần nối)
- **Phạm vi:** `/admin` (trang đầu sau đăng nhập): hàng thẻ `Card` + `Statistic`: Tổng bài, Đã xuất bản, Bản nháp, Đã ẩn, Danh mục, Phản hồi chưa xử lý (thẻ này bấm được → `/admin/phan-hoi?status=new`); bảng nhỏ "Số bài theo danh mục". Có trạng thái đang tải (`Skeleton`), lỗi (`Alert` + nút Thử lại), nút "Làm mới". Ban đầu có thể vẽ bằng số giả, **bản nộp phải là số thật từ API**.
- **File:** `web/src/app/admin/page.tsx`, có thể tách `web/src/components/thong-ke/TheThongKe.tsx`.
- **Trước:** W05, W11. **Acceptance criteria:** số trên trang = output W11; tắt mạng/đổi URL API sai → hiện thông báo lỗi tiếng Việt, không trắng trang; tạo 1 bài nháp (W16) rồi bấm Làm mới → Bản nháp +1.

### W13 — A09: Kiểm thử đồng bộ Web → API công khai (KHÓ, phối hợp Thịnh)
- **Phạm vi:** chạy TC01–TC03 ở phía Web/API (App Android kiểm lại ở giai đoạn sau):
  | TC | Bước | Mong đợi |
  |---|---|---|
  | TC01 | Thịnh tạo bài `TEST-Đồng bộ` (nháp) trên Web | `GET /api/articles?q=TEST-Đồng bộ` → `[]`; Thống kê: Bản nháp +1 |
  | TC02 | Xuất bản bài đó | API công khai có bài; Thống kê: Đã xuất bản +1, Bản nháp −1 |
  | TC03 | Ẩn bài đó | API công khai mất bài; Thống kê: Đã ẩn +1 |
  | TC03b | Ẩn danh mục chứa bài (W08) | Bài mất khỏi API công khai nhưng vẫn Published trong bảng Admin (BR06); hiện lại danh mục → bài quay lại |
- **File:** chỉ `docs/test-report.md`. **Trước:** W06, W12, W17. **Kết thúc:** bài `TEST-Đồng bộ` để ở trạng thái Hidden.

## 7. Phần của Thịnh (Module B) — tóm tắt

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W14 (B09) | `GET /api/articles/:id` → `ArticleDetail`, chỉ đọc `public_articles` | `api/articles/[id]/route.ts` | id bài công khai → 200; bài nháp/ẩn/thuộc danh mục ẩn → **404** (không 403); id `abc` → 400 |
| W15 (B08) | `GET/PATCH /api/admin/articles/:id`, `POST /api/admin/articles` (luôn tạo `draft`, BR01); `PATCH` **không** nhận `status`; `created_by`/`updated_by` lấy từ token (BR18); link ảnh/nguồn phải `https://` | `api/admin/articles/route.ts` (chỉ hàm `POST`), `api/admin/articles/[id]/route.ts` | sv1 → 403; gửi `status` hoặc `created_by` trong body → bị bỏ qua hoặc 400; `source_url: "http://..."` → 400; `category_id` không tồn tại → 404 |
| W16 (B04, B05) | Form soạn/sửa: Tiêu đề, Danh mục (từ W07), Link ảnh + ảnh xem thử, Mô tả ngắn, Nội dung giới thiệu, Dành cho sinh viên CNTT, Tên nguồn, Link nguồn; nút Lưu nháp, Xem trước (`Drawer` giống màn chi tiết); cảnh báo khi rời trang chưa lưu | `admin/bai-viet/moi/page.tsx`, `admin/bai-viet/[id]/page.tsx`, `components/bai-viet/FormBaiViet.tsx` | tạo nháp rồi sửa, F5 vẫn đúng dữ liệu; mở từ bảng của Dũng đúng id; lỗi hiện ngay dưới ô |
| W17 (B06) | `POST /api/admin/articles/:id/status`: thiếu trường khi xuất bản → 400 kèm danh sách trường thiếu; sai luồng/danh mục ẩn → 409 (trigger BR02/BR03); nút Xuất bản / Ẩn / Đưa về nháp chỉ hiện đúng trạng thái hiện tại | `api/admin/articles/[id]/status/route.ts`, `admin/bai-viet/[id]/page.tsx` | Draft→Published OK, `published_at` giữ nguyên khi ẩn rồi hiện lại (BR04); Draft→Hidden → 409; thiếu link nguồn → 400 nêu tên trường; sv1 → 403 |
| W18 (B09) | `/api/me/favorites` GET/POST, `/api/me/favorites/:articleId` GET/DELETE; `user_id` từ token | `api/me/favorites/route.ts`, `api/me/favorites/[articleId]/route.ts` | lưu 2 lần → 409 (TC04); sv1 không thấy bài sv2 lưu; bài bị ẩn biến khỏi danh sách nhưng hiện lại khi xuất bản lại (BR10) |

## 8. Phần của Khánh (Module C) — tóm tắt

| Mã | Phạm vi chính | File | Acceptance criteria chính |
|---|---|---|---|
| W03, W05 | Xem mục 5 | | |
| W19 (C08) | `POST /api/auth/register` (luôn student, BR11), `/refresh`, `/logout`, `PATCH /api/me` (chỉ `full_name`) | `api/auth/*/route.ts`, `api/me/route.ts` | email trùng → 409; mật khẩu < 8 → 400; gửi `role:"admin"` khi đăng ký → vẫn là student; refresh token sai → 401 |
| W20 (C09) | `/api/me/feedback` POST/GET, `/api/me/feedback/:id` GET; `broken_link` bắt buộc `article_id`; `user_id` từ token | `api/me/feedback/route.ts`, `api/me/feedback/[id]/route.ts` | gửi trùng trong 1 phút → 409 (BR16); sv1 đọc phản hồi của sv2 → **404**; content 9 ký tự → 400 |
| W21 (C05, C09) | API `/api/admin/feedback` GET, `/:id` GET/PATCH (`replied_by` từ token); trang `/admin/phan-hoi`: lọc theo trạng thái/loại (đọc được `?status=new` từ thẻ Thống kê), xem chi tiết, ô trả lời, đổi trạng thái | `api/admin/feedback/**`, `admin/phan-hoi/page.tsx` | resolved → new → 409 (BR14); trả lời rỗng → 400; sau khi trả lời, `GET /api/me/feedback/:id` của sv1 thấy `admin_reply` (TC05, TC06) |
| W22 (C06) | API `/api/admin/users` GET, `/:id/status` PATCH; trang `/admin/tai-khoan`: bảng tên/email/vai trò/trạng thái, nút Khóa/Mở, **không** có nút đổi vai trò | `api/admin/users/**`, `admin/tai-khoan/page.tsx` | Admin tự khóa mình → 409; khóa sv2 → sv2 đăng nhập bị 403 `ACCOUNT_LOCKED`, mở lại thì vào được |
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
3. **File dùng chung dễ xung đột:** `api/admin/articles/route.ts` (Dũng GET + Thịnh POST), `admin/layout.tsx` (Dũng + 1 dòng của Khánh), `lib/*`. Quy tắc: sửa `lib/` hay file của người khác phải nói trước trong nhóm, mỗi PR nhỏ.
4. **Khối lượng chưa cân hoàn toàn:** Dũng ≈ 9 buổi, Thịnh ≈ 6,5, Khánh ≈ 7 ở giai đoạn Web. Lý do là khung chung (W01, W02, W04). Có thể bù: Thịnh hoặc Khánh nhận việc dựng khung project Android ở giai đoạn sau.
5. **Contract chưa merge (PR #4).** Nếu Dũng muốn sửa API khi duyệt PR #4, các bảng acceptance criteria ở đây phải sửa theo.
6. **Tìm kiếm có ký tự đặc biệt** (`%`, `,`, `(`) có thể làm lỗi bộ lọc của Supabase → đã đưa vào W06 (ca A08-08) và W09.
7. **Giờ hiển thị:** API trả UTC; Website phải đổi sang giờ Việt Nam (+07:00) — ghi ở W10, các trang khác cũng áp dụng.
8. **Chưa có test tự động.** Kế hoạch dùng ca thử thủ công bằng `Goi-Api` + ghi `test-report.md`. Đủ cho BTL; nếu thầy yêu cầu test tự động thì bổ sung sau.
9. **Phiên bản Next.js/Ant Design:** chọn phiên bản ổn định mới nhất **tại lúc làm W01** và ghi cứng trong `package.json`; Ant Design có hướng dẫn riêng cho Next.js App Router, làm theo đó để tránh lỗi mất style.
10. **Chưa có nơi deploy** cho API → App Android trên điện thoại thật chưa gọi được `localhost`. Ngoài phạm vi kế hoạch này; cần chốt trước giai đoạn Android.

## Cổng duyệt Bước 4

- [ ] PR #4 (API contract) đã merge vào `dev/dung`
- [ ] Đồng ý cấu trúc thư mục và file dùng chung ở mục 1
- [ ] Đồng ý danh sách task W01–W23, người làm và phụ thuộc
- [ ] Đồng ý acceptance criteria chi tiết phần của Dũng (W06–W13)
- [ ] Chốt Q9 (thư mục), Q10 (lưu token), Q11 (nhánh)
- [ ] Đã gửi phần việc cho Thịnh, Khánh và họ xác nhận
