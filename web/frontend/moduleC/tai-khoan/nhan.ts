// Nhãn tiếng Việt cho vai trò / trạng thái tài khoản (C06, W22-FE). Khai báo trong moduleC,
// không sửa frontend/shared/dinh-dang.ts. mau = màu có sẵn của Tag Ant Design (không ghi mã màu).

import type { TrangThaiTaiKhoan, VaiTro } from "@/shared/kieu-du-lieu";

export const NHAN_VAI_TRO: Record<VaiTro, { nhan: string; mau: string }> = {
  student: { nhan: "Sinh viên", mau: "default" },
  admin: { nhan: "Quản trị viên", mau: "purple" },
};

export const NHAN_TRANG_THAI_TAI_KHOAN: Record<TrangThaiTaiKhoan, { nhan: string; mau: string }> = {
  active: { nhan: "Hoạt động", mau: "green" },
  locked: { nhan: "Đã khóa", mau: "error" },
};
