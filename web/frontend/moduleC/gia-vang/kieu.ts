// Kiểu dữ liệu + định dạng riêng của trang Giá vàng (GĐ2-GV-FE).
// Khớp API /api/admin/gold-prices (backend/moduleC/gia-vang/quan-tri.ts, Swagger Module C).

export type DonViVang = "luong" | "chi";

/** Loại vàng ở API quản trị (cả đang ẩn). */
export type GoldPriceAdmin = {
  id: number;
  name: string;
  unit: DonViVang;
  /** Số nguyên đồng. */
  buy_price: number;
  sell_price: number;
  sort_order: number;
  is_visible: boolean;
  updated_at: string;
  /** Họ tên (không có thì email) người sửa gần nhất; null nếu không rõ. */
  updated_by_name: string | null;
};

/** 1 lần ghi giá (database tự ghi khi thêm mới hoặc đổi giá). */
export type GoldPriceHistory = {
  id: number;
  buy_price: number;
  sell_price: number;
  recorded_at: string;
  recorded_by_name: string | null;
};

export const NHAN_DON_VI: Record<DonViVang, string> = { luong: "Lượng", chi: "Chỉ" };

/** Giới hạn theo BR22 (giống API). */
export const GIA_TOI_DA = 1_000_000_000;
export const TEN_TOI_DA = 100;

const dinhDangSo = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

/** 150500000 → "150.500.000" (dấu chấm ngăn cách hàng nghìn). */
export function hienSo(so: number): string {
  return dinhDangSo.format(so);
}

/** 150500000 → "150.500.000 ₫". */
export function hienTien(so: number): string {
  return `${hienSo(so)} ₫`;
}

/** Chênh lệch có dấu: 500000 → "+500.000", -300000 → "−300.000" (dấu trừ dài), 0 → "0". */
export function hienChenhLech(so: number): string {
  if (so > 0) return `+${hienSo(so)}`;
  if (so < 0) return `−${hienSo(-so)}`;
  return "0";
}
