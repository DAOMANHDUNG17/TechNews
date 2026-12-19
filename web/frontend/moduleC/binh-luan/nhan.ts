// Nhãn tiếng Việt cho trạng thái bình luận (GĐ2-BL-FE, BR30). Khai báo trong moduleC,
// không sửa frontend/shared/dinh-dang.ts. mau = màu có sẵn của Tag Ant Design (không ghi mã màu).

import type { TrangThaiBinhLuan } from "@/frontend/moduleC/binh-luan/kieu";

export const NHAN_TRANG_THAI_BINH_LUAN: Record<TrangThaiBinhLuan, { nhan: string; mau: string }> = {
  pending: { nhan: "Chờ duyệt", mau: "warning" },
  approved: { nhan: "Đã duyệt", mau: "success" },
  hidden: { nhan: "Đã ẩn", mau: "default" },
};
