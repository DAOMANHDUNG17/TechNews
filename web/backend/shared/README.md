# backend/shared — BACKEND, dùng chung cả nhóm
Hàm dùng chung cho API (kết nối Supabase, trả JSON, phân trang, xác thực). Sửa file ở đây phải báo cả nhóm trước.
Mọi file có dòng `import "server-only";`. Được import: `@/backend/shared/*`, `@/shared/*`, `@supabase/*`. Cấm: `antd`, `@ant-design/*`, `@/frontend/**`.

## Các hàm (W02)

| File | Hàm | Làm gì | Ví dụ |
|---|---|---|---|
| `supabase-may-chu.ts` | `taoSupabaseQuanTri()` | Kết nối bằng service_role (bỏ qua RLS). Chỉ dùng **sau khi** đã kiểm tra quyền | `const supabase = taoSupabaseQuanTri();` |
| | `taoSupabaseCongKhai()` | Kết nối bằng anon key, dùng cho đăng nhập/đăng ký (W03) | `taoSupabaseCongKhai().auth.signInWithPassword(...)` |
| `phan-hoi.ts` | `traVeDuLieu(duLieu, maHttp = 200)` | Trả `{ data }`; mã 204 trả rỗng | `return traVeDuLieu(danhMuc, 201);` |
| | `traVeDanhSach(danhSach, meta)` | Trả `{ data, meta: { page, limit, total } }` | `return traVeDanhSach(bai, { page, limit, total: count ?? 0 });` |
| | `traVeLoi(maHttp, maLoi, thongBao)` | Trả `{ error: { code, message } }` | `return traVeLoi(400, "VALIDATION_ERROR", "Tên danh mục không được để trống");` |
| | `doiLoiDatabase(loi)` | Đổi lỗi Supabase sang mã API: 23505→409 DUPLICATE, 23503→409 INVALID_STATE, 23514/22P02→400, P0001→409 (giữ câu tiếng Việt của trigger), PGRST116→404, khác→500 | `if (error) return doiLoiDatabase(error);` |
| | `xuLyLoiKhongLuongTruoc(loi)` | Lỗi bất ngờ → 500 `INTERNAL_ERROR`, chi tiết chỉ in ra terminal | `catch (loi) { return xuLyLoiKhongLuongTruoc(loi); }` |
| `phan-trang.ts` | `docPhanTrang(searchParams)` | Đọc `?page&limit` (page ≥ 1 mặc định 1; limit 1–50 mặc định 20) → `{ page, limit, tu, den }`, sai → `{ loi }` (400) | xem khuôn mẫu bên dưới |
| `danh-muc-phu.ts` | `COT_DANH_MUC_BAI`, `tachDanhMucBai(dong)` | Đọc danh mục chính + phụ của bài ở API Admin (Module A, B) | `.select("id, category_id, " + COT_DANH_MUC_BAI)` |
| `health.ts` | `GET` | `GET /api/health` → `{ data: { ok: true, database: true } }` | `Goi-Api GET "/api/health"` |
| `tin-hieu.ts` | `guiTinHieu(suKien, duLieu)` | Báo "có thay đổi" qua Supabase Realtime Broadcast (kênh công khai `technews`), gọi **sau khi** ghi database thành công. Gửi chạy sau khi đã trả kết quả (`after`), lỗi thì bỏ qua. Tín hiệu chỉ có mã số: `binh_luan { loai: "bai" \| "video", ma }`, `tim { loai, ma }`, `phan_hoi { ma }` | `guiTinHieu("tim", { loai: "bai", ma: maBai });` |
| | `GET` | `GET /api/realtime` → `{ data: { websocket_url, api_key, channel } }` cho Web / App nối kênh; `api_key` là khóa công khai (anon / publishable), không phải khóa bí mật | `Goi-Api GET "/api/realtime"` |

Kiểu dữ liệu trả về (`ArticleCard`, `Category`, `MaLoi`…) nằm ở `@/shared/kieu-du-lieu`.

## Đọc mã số trên đường dẫn — `doc-ma-so.ts` (W07)

`docMaSo(chuoi)`: đọc `:id` trên đường dẫn (bài, danh mục, phản hồi). Trả số nguyên dương an toàn, sai → `null` (`abc`, `0`, `-1`, `1.5`, số quá lớn). Dùng cho mọi API có `:id` từ W07.

```ts
const id = docMaSo((await params).id);
if (id === null) return traVeLoi(400, "VALIDATION_ERROR", "Mã danh mục không hợp lệ");
```

## Tìm kiếm — `tim-kiem.ts` (W06)

Dùng cho mọi API có `?q=` (W06 bài công khai, W09 bảng bài Admin…). **Không** tự ghép `q` vào `.or(...)`.
- `chuanHoaTuKhoa(searchParams.get("q"))`: bỏ khoảng trắng 2 đầu; rỗng → `{ tuKhoa: null }` (không lọc); quá 100 ký tự → `{ loi }` (400).
- `taoBoLocTimKiem(tuKhoa, ["title", "summary"])`: trả chuỗi cho `.or(...)`, tìm ILIKE (không phân biệt hoa/thường) trong bất kỳ cột nào. Hàm đã thoát `%` `_` `\` và bọc nháy kép, nên gõ `50%`, `a,b`, `(test)` không làm sai hay vỡ bộ lọc. `thoatKyTuTimKiem(tuKhoa)` chỉ trả phần giá trị.
- Hạn chế: PostgREST luôn coi `*` là ký tự đại diện trong ILIKE. Không gây lỗi, chỉ ra nhiều kết quả hơn.

```ts
const timKiem = chuanHoaTuKhoa(searchParams.get("q"));
if ("loi" in timKiem) return timKiem.loi;                                    // 400
if (timKiem.tuKhoa) truyVan = truyVan.or(taoBoLocTimKiem(timKiem.tuKhoa, ["title"]));
```

## Tài liệu API (Swagger) — `openapi/` (W02b)

Thêm API mới → mô tả trong `openapi.ts` **của module chủ sở hữu** (`backend/moduleX/openapi.ts`), xem tại http://localhost:8000/api-docs. Chưa có trên `/api-docs` thì task chưa PASS.
`openapi/chung.ts`: thông tin chung, 9 schema, lỗi chung, `/api/health` · `tong-hop.ts`: gộp chung + A, B, C (trùng path + method → lỗi) · `bat-tat.ts`: chỉ bật khi dev hoặc `BAT_API_DOCS=true` · `api.ts`: `GET /api/openapi.json`.

## Xác thực — `xac-thuc.ts` (W03)

Chốt chặn quyền cho mọi API. **Không** tự đọc header `Authorization`; luôn gọi 1 trong 2 hàm:
- `yeuCauDangNhap(request)` — API "của tôi" (`/api/me/...`): thiếu/sai/hết hạn token → 401 `UNAUTHENTICATED`; tài khoản `locked` → 403 `ACCOUNT_LOCKED` (BR12).
- `yeuCauAdmin(request)` — mọi API `/api/admin/...`: như trên + không phải admin → 403 `FORBIDDEN` (BR17).
- `layNguoiDung(request)` — hàm nền, trả `Profile | null`. Supabase sập → 500 (không biến thành 401).

```ts
const kiemTra = await yeuCauAdmin(request);
if (kiemTra.loi) return kiemTra.loi;     // Response 401/403 có sẵn
const nguoiDung = kiemTra.nguoiDung;     // dùng nguoiDung.id cho created_by/updated_by (BR18)
```

## Khuôn mẫu 1 API (copy rồi sửa)

```ts
// backend/moduleA/tin-cong-khai/api.ts
import "server-only";
import type { NextRequest } from "next/server";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { doiLoiDatabase, traVeDanhSach, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";

export async function GET(request: NextRequest) {
  try {
    const phanTrang = docPhanTrang(request.nextUrl.searchParams);
    if ("loi" in phanTrang) return phanTrang.loi;               // 400

    const { data, error, count } = await taoSupabaseQuanTri()
      .from("public_articles")
      .select("*", { count: "exact" })
      .range(phanTrang.tu, phanTrang.den);
    if (error) return doiLoiDatabase(error);                    // 409/400/404/500

    return traVeDanhSach(data, { page: phanTrang.page, limit: phanTrang.limit, total: count ?? 0 });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);                         // 500
  }
}
```

Lưu ý: không tự viết `NextResponse.json(...)` cho lỗi; luôn dùng các hàm trên để cả nhóm có cùng 1 khuôn JSON.
