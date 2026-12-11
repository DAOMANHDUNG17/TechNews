// Định dạng dữ liệu để hiển thị: ngày giờ theo giờ Việt Nam, nhãn tiếng Việt cho trạng thái/loại.

import type { LoaiPhanHoi, TrangThaiBai, TrangThaiPhanHoi } from "@/shared/kieu-du-lieu";

const dinhDangGioVietNam = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * Chuỗi ISO 8601 UTC từ API → "dd/MM/yyyy HH:mm" giờ Việt Nam.
 * hienNgayGio("2026-12-03T07:50:27Z") → "03/12/2026 14:50". null/rỗng/sai → "—".
 */
export function hienNgayGio(chuoiUTC: string | null | undefined): string {
  if (!chuoiUTC) return "—";
  const ngay = new Date(chuoiUTC);
  if (Number.isNaN(ngay.getTime())) return "—";
  // Ghép từng phần để không phụ thuộc cách trình duyệt sắp xếp ngày/giờ
  const phan = Object.fromEntries(dinhDangGioVietNam.formatToParts(ngay).map((p) => [p.type, p.value]));
  return `${phan.day}/${phan.month}/${phan.year} ${phan.hour}:${phan.minute}`;
}

/** Nhãn + màu Tag (Ant Design) cho trạng thái bài. Dùng: <Tag color={x.mau}>{x.nhan}</Tag> */
export const NHAN_TRANG_THAI_BAI: Record<TrangThaiBai, { nhan: string; mau: string }> = {
  draft: { nhan: "Nháp", mau: "default" },
  published: { nhan: "Đã xuất bản", mau: "green" },
  hidden: { nhan: "Đã ẩn", mau: "orange" },
};

/** Nhãn + màu Tag cho trạng thái phản hồi. */
export const NHAN_TRANG_THAI_PHAN_HOI: Record<TrangThaiPhanHoi, { nhan: string; mau: string }> = {
  new: { nhan: "Mới", mau: "blue" },
  in_progress: { nhan: "Đang xử lý", mau: "orange" },
  resolved: { nhan: "Đã xử lý", mau: "green" },
};

/** Nhãn cho loại phản hồi. */
export const NHAN_LOAI_PHAN_HOI: Record<LoaiPhanHoi, string> = {
  suggestion: "Góp ý",
  app_bug: "Báo lỗi ứng dụng",
  topic_request: "Đề xuất chủ đề",
  broken_link: "Báo link lỗi",
};
