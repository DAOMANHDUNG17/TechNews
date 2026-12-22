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
  /** Mã của vang.today: giá tự cập nhật. null = nhập tay. */
  source_code: string | null;
  updated_at: string;
  /** Họ tên (không có thì email) người sửa gần nhất; "Tự động" nếu lấy từ vang.today; null nếu không rõ. */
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

/** Kết quả POST /api/admin/gold-prices/sync. */
export type KetQuaDongBo = {
  so_cap_nhat: number;
  so_khong_doi: number;
  ma_khong_thay: string[];
  dong_bo_luc: string;
};

/** Các mã của vang.today chọn được trong form (thêm/bớt mã thì sửa ở đây). */
export const MA_NGUON: { ma: string; ten: string }[] = [
  { ma: "SJL1L10", ten: "SJC 9999" },
  { ma: "SJ9999", ten: "Nhẫn SJC" },
  { ma: "DOHNL", ten: "DOJI Hà Nội" },
  { ma: "DOHCML", ten: "DOJI TP.HCM" },
  { ma: "DOJINHTV", ten: "DOJI nữ trang" },
  { ma: "PQHNVM", ten: "PNJ Hà Nội" },
  { ma: "PQHN24NTT", ten: "PNJ 24K" },
  { ma: "BTSJC", ten: "Bảo Tín SJC" },
  { ma: "BT9999NTT", ten: "Bảo Tín 9999" },
  { ma: "VNGSJC", ten: "VN Gold SJC" },
];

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
