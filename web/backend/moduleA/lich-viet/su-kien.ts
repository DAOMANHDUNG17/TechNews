import "server-only";
import type { NgayAm } from "@/backend/moduleA/lich-viet/am-lich";

// Danh sách sự kiện cố định của Lịch Việt (BR35). Thêm/bớt sự kiện chỉ cần sửa 2 bảng dưới.
// Khóa là "ngày/tháng" (không có số 0 đứng trước).

/** Sự kiện theo ngày dương lịch. */
const SU_KIEN_DUONG: Record<string, string> = {
  "1/1": "Tết Dương lịch",
  "14/2": "Lễ Tình nhân",
  "8/3": "Quốc tế Phụ nữ",
  "30/4": "Ngày Giải phóng miền Nam",
  "1/5": "Quốc tế Lao động",
  "2/9": "Quốc khánh",
  "20/10": "Ngày Phụ nữ Việt Nam",
  "20/11": "Ngày Nhà giáo Việt Nam",
  "24/12": "Đêm Giáng sinh",
  "25/12": "Lễ Giáng sinh",
};

/** Sự kiện theo ngày âm lịch — chỉ tính ở tháng KHÔNG nhuận (tháng nhuận không lặp lại lễ). */
const SU_KIEN_AM: Record<string, string> = {
  "1/1": "Tết Nguyên đán",
  "15/1": "Rằm tháng Giêng",
  "10/3": "Giỗ Tổ Hùng Vương",
  "15/4": "Lễ Phật đản",
  "5/5": "Tết Đoan ngọ",
  "15/7": "Lễ Vu Lan",
  "15/8": "Tết Trung thu",
  "23/12": "Ông Công ông Táo",
};

/** Sự kiện của 1 ngày: dương lịch trước, âm lịch sau. Không có → []. */
export function laySuKien(ngay: number, thang: number, am: NgayAm): string[] {
  const suKien: string[] = [];
  const duong = SU_KIEN_DUONG[`${ngay}/${thang}`];
  if (duong) suKien.push(duong);
  if (!am.thangNhuan) {
    const amLich = SU_KIEN_AM[`${am.ngay}/${am.thang}`];
    if (amLich) suKien.push(amLich);
  }
  return suKien;
}
