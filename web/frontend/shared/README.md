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
| `TrangDangXayDung.tsx` | `TrangDangXayDung` | Trang tạm `"Trang <tieuDe> đang xây dựng"` |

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
