# frontend/shared — FRONTEND, dùng chung cả nhóm
Hàm và component giao diện dùng chung (`goiApi`, định dạng ngày giờ, khung trang Admin). Sửa file ở đây phải báo cả nhóm trước.
Được import: `antd`, `@ant-design/icons`, `@/frontend/shared/*`, `@/shared/*`. Cấm: `@/backend/**`, `@supabase/*` — Frontend chỉ gọi Backend qua API (`goiApi`).

## Các hàm và component (W04)

| File | Tên | Làm gì |
|---|---|---|
| `goi-api.ts` | `goiApi<T>(method, duongDan, body?)` | **Cửa duy nhất** gọi Backend. Tự gắn `Authorization: Bearer` (token ở `localStorage` khóa `KHOA_TOKEN = "technews_token"`), trả phần `data` (204 → `null`) |
| | `goiApiDanhSach<T>(duongDan)` | GET danh sách có phân trang, trả `{ data, meta: { page, limit, total } }` |
| | `LoiApi` | Lỗi ném ra khi API trả `{ error }`: có `maHttp`, `code` (`MaLoi` hoặc `"NETWORK_ERROR"`), `message` (câu tiếng Việt). 401 → tự xóa token, chuyển `/login` (trừ khi đang ở `/login` hoặc gọi `/api/auth/login`) |
| | `layToken()`, `luuToken(token)`, `xoaToken()` | Đọc/ghi/xóa token (W05 dùng khi đăng nhập/đăng xuất) |
| `dinh-dang.ts` | `hienNgayGio(chuoiUTC)` | `"2026-12-03T07:50:27Z"` → `"03/12/2026 14:50"` (giờ Việt Nam); `null`/rỗng → `"—"` |
| | `NHAN_TRANG_THAI_BAI`, `NHAN_TRANG_THAI_PHAN_HOI` | `{ nhan, mau }` theo trạng thái: `<Tag color={x.mau}>{x.nhan}</Tag>` |
| | `NHAN_LOAI_PHAN_HOI` | Nhãn tiếng Việt cho loại phản hồi |
| `KhungAdmin.tsx` | `KhungAdmin` | Khung mọi trang `/admin/*` (gắn ở `app/admin/layout.tsx`): menu trái, header tên Admin + Đăng xuất. Thêm mục menu → báo Dũng |
| `TrangDangXayDung.tsx` | `TrangDangXayDung` | Trang tạm `"Trang <tieuDe> đang xây dựng"` + nút "Về Bài viết" |

Gắn trang thật vào khung: chỉ sửa 1 dòng trong `app/admin/<trang>/page.tsx` (không sửa layout).

## Khuôn mẫu 1 trang (copy rồi sửa)

```tsx
"use client";
import { useEffect, useState } from "react";
import { message, Table } from "antd";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import type { Category } from "@/shared/kieu-du-lieu";

export default function TrangDanhMuc() {
  const [danhSach, setDanhSach] = useState<Category[]>([]);
  const [dangTai, setDangTai] = useState(true);

  useEffect(() => {
    goiApi<Category[]>("GET", "/api/admin/categories")
      .then(setDanhSach)
      .catch((loi: LoiApi) => message.error(loi.message))   // câu tiếng Việt từ API
      .finally(() => setDangTai(false));
  }, []);

  return <Table rowKey="id" loading={dangTai} dataSource={danhSach} columns={[{ title: "Tên", dataIndex: "name" }]} />;
}
```

## Bảo vệ trang Admin (W05)

| File | Tên | Làm gì |
|---|---|---|
| `BaoVeAdmin.tsx` | `BaoVeAdmin` | Bọc khung Admin trong `app/admin/layout.tsx`. Mở `/admin/*` → không có token thì về `/login`; có token thì gọi `/api/me` **1 lần**: Admin đang hoạt động mới hiện trang; không phải Admin / bị khóa (403) → xóa token, về `/login`; mất mạng / 500 → màn "Không kết nối được máy chủ" + nút Thử lại. Trong lúc kiểm tra chỉ hiện `Spin`. |
| | `useNguoiDungAdmin()` | Lấy `Profile` của Admin đang đăng nhập (không gọi lại `/api/me`): `const toi = useNguoiDungAdmin(); toi?.id` |

Các trang `/admin/*` **không** cần tự kiểm tra đăng nhập. Chặn ở Web chỉ để tiện dùng; chốt chặn thật là `yeuCauAdmin` ở API (BR17).

## Giao diện (W-UI)

Tông **mận dịu – trắng**. Màu khai báo **1 chỗ** trong `giao-dien.ts` và gắn cho cả web ở `app/layout.tsx` (`<ConfigProvider theme={THEME_TECHNEWS}>`), nên mọi component Ant Design tự đổi màu.

| File | Tên | Làm gì |
|---|---|---|
| `giao-dien.ts` | `MAU` | Bảng màu: `chinh` (mận `#9D3B56`), `chinhNhat`, `nenTrang`, `nguyHiem` (đỏ cam `#D4380D`)... |
| | `BONG_THE` | Bóng nhẹ của thẻ trắng (gắn vào `Card` qua theme) |
| | `THEME_TECHNEWS` | Theme Ant Design: `colorPrimary`/`colorLink` mận, `colorError` đỏ cam, nền xám hồng; menu trái và header trắng |
| `TieuDeTrang.tsx` | `TieuDeTrang` (mặc định) | Đầu trang chung: `tieuDe`, `moTa?` (1 dòng xám), `phuTieuDe?` (Tag trạng thái, "• Chưa lưu"), `hanhDong?` (nút bên phải, tự xuống dòng khi màn hẹp) |
| | `LogoTechNews` | Logo icon + "TechNews" 2 tông ("Tech" màu chữ thường, "**News**" màu chính); `chiIcon` khi menu thu gọn |
| | `DauMuc` | Tiêu đề 1 khối trong trang (18px) + `soLuong?` + `hanhDong?`; đặt **ngoài** thẻ, phía trên (W-UI2) |
| `KhungAdmin.tsx` | `KhungAdmin` | Header trắng ngang hết màn (logo · chuông · Admin · Đăng xuất), menu trái chia nhóm (Tổng quan / Nội dung / Người dùng) có nút tròn thu gọn, breadcrumb ở đầu vùng nội dung. **Không** bọc trang trong khối trắng: trang tự chia khối bằng `Card` (W-UI2) |
| `ThongBaoPhanHoi.tsx` | `usePhanHoiMoi`, `ChuongThongBao`, `KhoiThongBao`, `DongThongBao` | Thông báo = phản hồi trạng thái "Mới" (đọc `GET /api/admin/feedback?status=new&limit=5`) + dòng "n bình luận bị tự ẩn" (`meta.total` của `GET /api/admin/comments?auto_hidden=true`, GĐ2-LOC); số trên chuông = tổng 2 phần, 1 API lỗi thì phần kia vẫn hiện. Chuông trên header (tải lại khi đổi trang / mở Popover và khi có tín hiệu thời gian thực, không polling); khối Thông báo trên trang Thống kê |
| `tin-hieu.ts` | `useTinHieu(cacSuKien, xuLy, boLoc?)` | Nghe tín hiệu thời gian thực (cả trang dùng chung 1 WebSocket tới Supabase Realtime, địa chỉ + khóa công khai lấy từ `GET /api/realtime`). Đúng tín hiệu → gọi `xuLy()` để trang tự gọi lại API; tín hiệu dồn dập gộp thành 1 lần; rớt mạng tự nối lại rồi gọi `xuLy()`. Frontend chỉ nghe tín hiệu, **không** đọc dữ liệu qua Supabase | `useTinHieu(["binh_luan"], taiLaiBang, (d) => d.loai === "bai");` |

Quy tắc cho trang mới:
- **Không** tự ghi mã màu (`#...`). Cần màu thì `const { token } = theme.useToken();` (vd. `token.colorPrimary`, `token.colorFillQuaternary`) hoặc `MAU` nếu thật cần. Không viết CSS đè class `.ant-*`.
- Nút nguy hiểm (Xóa, Ẩn) dùng `danger` → tự ra đỏ cam, khác màu chính.
- Đầu mỗi trang dùng `TieuDeTrang` (có `soLuong?` = ô đếm cạnh tiêu đề), nằm thẳng trên nền xám.
- Nội dung chia khối bằng `<Card variant="borderless">` (thẻ trắng bo 14px, bóng nhẹ tự có từ theme), cách nhau 20px. Tiêu đề khối dùng `DauMuc` đặt ngoài thẻ; thẻ nhỏ ở cột phải (như trang soạn bài) giữ `title` trong thẻ.
- Trang danh sách: bộ lọc 1 thẻ, bảng 1 thẻ (`styles={{ body: { padding: 8 } }}`).
- Màu Tag trạng thái giữ theo `NHAN_TRANG_THAI_BAI` (Nháp xám, Đã xuất bản xanh lá, Đã ẩn cam).

```tsx
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";

<TieuDeTrang
  tieuDe="Quản lý phản hồi"
  moTa="Xem và trả lời góp ý từ người dùng app"
  hanhDong={<Button icon={<ReloadOutlined />}>Tải lại</Button>}
/>
```
