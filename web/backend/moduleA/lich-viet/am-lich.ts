import "server-only";

// Đổi dương lịch → âm lịch Việt Nam theo thuật toán của Hồ Ngọc Đức (BR35), múi giờ +7.
// Nguồn: "Âm lịch Việt Nam" — https://www.informatik.uni-leipzig.de/~duc/amlich/
// Giữ nguyên công thức thiên văn gốc, chỉ đổi tên hàm/biến sang tiếng Việt không dấu:
//   jdFromDate → soNgayJulius, NewMoon → thoiDiemSoc, getNewMoonDay → ngaySoc,
//   SunLongitude / getSunLongitude → kinhDoMatTroi / cungMatTroi, getLunarMonth11 → ngayDauThang11,
//   getLeapMonthOffset → viTriThangNhuan, convertSolar2Lunar → doiDuongSangAm.
// Chỉ dùng cho năm 1900–2100 (api.ts kiểm tra trước khi gọi).

/** Múi giờ Việt Nam (giờ so với UTC). */
const MUI_GIO = 7;
/** Độ dài trung bình 1 tháng âm (ngày). */
const THANG_AM = 29.530588853;
/** Số ngày Julius của lần sóc (trăng mới) gốc 1/1/1900, dùng để đếm số tháng âm đã trôi qua. */
const SOC_GOC = 2415021.076998695;

const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];

/** Làm tròn xuống (INT trong bài gốc). */
const nguyen = Math.floor;

/** Bước 1: số ngày Julius của 1 ngày dương lịch (lịch Gregory; trước 15/10/1582 dùng lịch Julius). */
export function soNgayJulius(ngay: number, thang: number, nam: number): number {
  const a = nguyen((14 - thang) / 12);
  const y = nam + 4800 - a;
  const m = thang + 12 * a - 3;
  let jd = ngay + nguyen((153 * m + 2) / 5) + 365 * y + nguyen(y / 4) - nguyen(y / 100) + nguyen(y / 400) - 32045;
  if (jd < 2299161) {
    jd = ngay + nguyen((153 * m + 2) / 5) + 365 * y + nguyen(y / 4) - 32083;
  }
  return jd;
}

/** Bước 2: thời điểm sóc thứ k tính từ 1/1/1900 (số ngày Julius có phần lẻ, giờ UTC). */
function thoiDiemSoc(k: number): number {
  const T = k / 1236.85; // số thế kỷ Julius tính từ 1900
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = Math.PI / 180;
  let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  jd1 = jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  // Góc trung bình của Mặt Trời (M), Mặt Trăng (Mpr) và đối số vĩ độ Mặt Trăng (F)
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  // Các số hiệu chỉnh tuần hoàn
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  // Chênh lệch giữa giờ thiên văn và giờ đồng hồ (deltaT)
  let deltat: number;
  if (T < -11) {
    deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  return jd1 + C1 - deltat;
}

/** Bước 3: ngày (số Julius nguyên) chứa lần sóc thứ k, theo giờ Việt Nam. */
function ngaySoc(k: number): number {
  return nguyen(thoiDiemSoc(k) + 0.5 + MUI_GIO / 24);
}

/** Kinh độ Mặt Trời (radian, 0–2π) lúc jdn (số ngày Julius có phần lẻ). */
function kinhDoMatTroi(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525; // số thế kỷ Julius tính từ 1/1/2000 12:00
  const T2 = T * T;
  const dr = Math.PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2; // góc trung bình
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2; // kinh độ trung bình
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - Math.PI * 2 * nguyen(L / (Math.PI * 2)); // đưa về khoảng 0–2π
  return L;
}

/** Bước 4: Mặt Trời đang ở cung nào (0–11, mỗi cung 30°) lúc đầu ngày `soNgay` theo giờ Việt Nam. */
function cungMatTroi(soNgay: number): number {
  return nguyen((kinhDoMatTroi(soNgay - 0.5 - MUI_GIO / 24) / Math.PI) * 6);
}

/** Bước 5: ngày bắt đầu tháng 11 âm lịch (tháng chứa Đông chí) của năm dương `nam`. */
function ngayDauThang11(nam: number): number {
  const off = soNgayJulius(31, 12, nam) - 2415021;
  const k = nguyen(off / THANG_AM);
  let soc = ngaySoc(k);
  // Mặt Trời đã qua Đông chí (cung ≥ 9) lúc sóc → tháng 11 bắt đầu từ lần sóc trước đó
  if (cungMatTroi(soc) >= 9) {
    soc = ngaySoc(k - 1);
  }
  return soc;
}

/**
 * Bước 6: năm âm có 13 tháng → tìm tháng nhuận: tháng đầu tiên (sau tháng 11) mà Mặt Trời
 * không chuyển sang cung mới. Trả về số thứ tự của tháng đó tính từ tháng 11 (1, 2, ...).
 */
function viTriThangNhuan(dauThang11: number): number {
  const k = nguyen((dauThang11 - SOC_GOC) / THANG_AM + 0.5);
  let truoc: number;
  let i = 1;
  let cung = cungMatTroi(ngaySoc(k + i));
  do {
    truoc = cung;
    i++;
    cung = cungMatTroi(ngaySoc(k + i));
  } while (cung !== truoc && i < 14);
  return i - 1;
}

export type NgayAm = {
  ngay: number;
  thang: number;
  nam: number;
  /** true khi tháng âm đang là tháng nhuận. */
  thangNhuan: boolean;
};

/** Bước 7: đổi 1 ngày dương lịch sang ngày âm lịch. */
export function doiDuongSangAm(ngay: number, thang: number, nam: number): NgayAm {
  const soNgay = soNgayJulius(ngay, thang, nam);
  // Tháng âm chứa ngày cần đổi bắt đầu ở lần sóc gần nhất không sau ngày đó
  const k = nguyen((soNgay - SOC_GOC) / THANG_AM);
  let dauThang = ngaySoc(k + 1);
  if (dauThang > soNgay) {
    dauThang = ngaySoc(k);
  }
  // Tìm 2 tháng 11 âm lịch bao quanh ngày cần đổi: a11 ≤ ngày < b11
  let a11 = ngayDauThang11(nam);
  let b11 = a11;
  let namAm: number;
  if (a11 >= dauThang) {
    namAm = nam;
    a11 = ngayDauThang11(nam - 1);
  } else {
    namAm = nam + 1;
    b11 = ngayDauThang11(nam + 1);
  }
  const ngayAm = soNgay - dauThang + 1;
  // Số tháng âm từ tháng 11 tới tháng đang xét
  const khoangCach = nguyen((dauThang - a11) / 29);
  let thangNhuan = false;
  let thangAm = khoangCach + 11;
  // Giữa 2 tháng 11 có 13 tháng (hơn 365 ngày) → năm có tháng nhuận
  if (b11 - a11 > 365) {
    const viTriNhuan = viTriThangNhuan(a11);
    if (khoangCach >= viTriNhuan) {
      thangAm = khoangCach + 10;
      if (khoangCach === viTriNhuan) {
        thangNhuan = true;
      }
    }
  }
  if (thangAm > 12) {
    thangAm = thangAm - 12;
  }
  // Tháng 11, 12 âm nằm đầu năm dương → vẫn thuộc năm âm trước
  if (thangAm >= 11 && khoangCach < 4) {
    namAm -= 1;
  }
  return { ngay: ngayAm, thang: thangAm, nam: namAm, thangNhuan };
}

/** Tên năm âm theo can chi, vd. 2026 → "Bính Ngọ". */
export function tenNamCanChi(namAm: number): string {
  return `${CAN[(namAm + 6) % 10]} ${CHI[(namAm + 8) % 12]}`;
}
