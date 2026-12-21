import "server-only";
import { doiDuongSangAm, type NgayAm } from "@/backend/moduleA/lich-viet/am-lich";

// Danh sách sự kiện cố định của Lịch Việt (BR35). Thêm/bớt sự kiện chỉ cần sửa các bảng dưới.
// Khóa là "ngày/tháng" (không có số 0 đứng trước).

/** Sự kiện theo ngày dương lịch. */
const SU_KIEN_DUONG: Record<string, string> = {
  "1/1": "Tết Dương lịch",
  "9/1": "Ngày Học sinh – Sinh viên Việt Nam",
  "3/2": "Ngày thành lập Đảng Cộng sản Việt Nam",
  "14/2": "Lễ Tình nhân",
  "27/2": "Ngày Thầy thuốc Việt Nam",
  "8/3": "Quốc tế Phụ nữ",
  "26/3": "Ngày thành lập Đoàn TNCS Hồ Chí Minh",
  "30/4": "Ngày Giải phóng miền Nam",
  "1/5": "Quốc tế Lao động",
  "19/5": "Ngày sinh Chủ tịch Hồ Chí Minh",
  "1/6": "Quốc tế Thiếu nhi",
  "21/6": "Ngày Báo chí Cách mạng Việt Nam",
  "28/6": "Ngày Gia đình Việt Nam",
  "27/7": "Ngày Thương binh – Liệt sĩ",
  "19/8": "Ngày Cách mạng Tháng Tám",
  "2/9": "Quốc khánh",
  "10/10": "Ngày Giải phóng Thủ đô",
  "20/10": "Ngày Phụ nữ Việt Nam",
  "31/10": "Lễ hội Halloween",
  "20/11": "Ngày Nhà giáo Việt Nam",
  "22/12": "Ngày thành lập Quân đội Nhân dân Việt Nam",
  "24/12": "Đêm Giáng sinh",
  "25/12": "Lễ Giáng sinh",
};

/** Sự kiện theo ngày âm lịch — chỉ tính ở tháng KHÔNG nhuận (tháng nhuận không lặp lại lễ). */
const SU_KIEN_AM: Record<string, string> = {
  "1/1": "Tết Nguyên đán",
  "2/1": "Mùng 2 Tết",
  "3/1": "Mùng 3 Tết",
  "15/1": "Rằm tháng Giêng",
  "10/3": "Giỗ Tổ Hùng Vương",
  "15/4": "Lễ Phật đản",
  "5/5": "Tết Đoan ngọ",
  "15/7": "Lễ Vu Lan",
  "15/8": "Tết Trung thu",
  "23/12": "Ông Công ông Táo",
};

/** Ngày cuối cùng của năm âm (29 hoặc 30 tháng Chạp) — ngày liền trước Tết Nguyên đán. */
const GIAO_THUA = "Giao thừa";

/**
 * Ngày nghỉ lễ chính thức theo Bộ luật Lao động. Khóa: "duong:ngày/tháng", "am:ngày/tháng" hoặc "giao_thua".
 * KHÔNG có ngày nghỉ bù: lịch nghỉ bù đổi theo từng năm do Chính phủ công bố.
 */
const NGAY_NGHI_LE = new Set([
  "duong:1/1", // Tết Dương lịch
  "duong:30/4", // Ngày Giải phóng miền Nam
  "duong:1/5", // Quốc tế Lao động
  "duong:2/9", // Quốc khánh
  "am:10/3", // Giỗ Tổ Hùng Vương
  "giao_thua", // Tết Nguyên đán: Giao thừa, mùng 1, 2, 3
  "am:1/1",
  "am:2/1",
  "am:3/1",
]);

/** 1 sự kiện của 1 ngày. amLich: sự kiện tính theo âm lịch (để không lặp với "Mùng 1"/"Rằm"). */
export type SuKien = { ten: string; ngayNghi: boolean; amLich: boolean };

/** Ngày dương kế tiếp có phải mùng 1 tháng Giêng (không nhuận) không → hôm nay là Giao thừa. */
function laGiaoThua(ngay: number, thang: number, nam: number, am: NgayAm): boolean {
  if (am.thang !== 12 || am.thangNhuan || am.ngay < 29) return false;
  const maiUtc = new Date(Date.UTC(nam, thang - 1, ngay + 1));
  const mai = doiDuongSangAm(maiUtc.getUTCDate(), maiUtc.getUTCMonth() + 1, maiUtc.getUTCFullYear());
  return mai.ngay === 1 && mai.thang === 1 && !mai.thangNhuan;
}

/** Sự kiện của 1 ngày kèm ngày nghỉ lễ: dương lịch trước, âm lịch sau. Không có → []. */
export function laySuKienChiTiet(ngay: number, thang: number, nam: number, am: NgayAm): SuKien[] {
  const suKien: SuKien[] = [];
  const khoaDuong = `${ngay}/${thang}`;
  const duong = SU_KIEN_DUONG[khoaDuong];
  if (duong) suKien.push({ ten: duong, ngayNghi: NGAY_NGHI_LE.has(`duong:${khoaDuong}`), amLich: false });
  if (!am.thangNhuan) {
    const khoaAm = `${am.ngay}/${am.thang}`;
    const amLich = SU_KIEN_AM[khoaAm];
    if (amLich) suKien.push({ ten: amLich, ngayNghi: NGAY_NGHI_LE.has(`am:${khoaAm}`), amLich: true });
  }
  if (laGiaoThua(ngay, thang, nam, am)) {
    suKien.push({ ten: GIAO_THUA, ngayNghi: NGAY_NGHI_LE.has("giao_thua"), amLich: true });
  }
  return suKien;
}

/** Tên các sự kiện của 1 ngày (cho API ngày / tháng). Không có → []. */
export function laySuKien(ngay: number, thang: number, nam: number, am: NgayAm): string[] {
  return laySuKienChiTiet(ngay, thang, nam, am).map((suKien) => suKien.ten);
}
