import "server-only";
import type { NextRequest } from "next/server";
import { traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { doiDuongSangAm, tenNamCanChi } from "@/backend/moduleA/lich-viet/am-lich";
import { laySuKien, laySuKienChiTiet } from "@/backend/moduleA/lich-viet/su-kien";
import { ngayVietNam } from "@/backend/moduleA/ngay-viet-nam";

// API Lịch Việt (GĐ2 – Tiện ích, BR35) — công khai, không cần đăng nhập, cho App Android.
//   GET /api/utilities/calendar?date=YYYY-MM-DD      1 ngày: thứ, âm lịch, can chi, sự kiện
//   GET /api/utilities/calendar/month?year&month     cả tháng, để App xếp lưới 7 cột
//   GET /api/utilities/calendar/upcoming?days&limit&include_lunar_days   các ngày đặc biệt sắp tới (GD2-SUKIEN)
// Tính hoàn toàn ở máy chủ (am-lich.ts), không gọi dịch vụ ngoài, không đọc database.
// "Hôm nay" luôn tính theo giờ Việt Nam (Asia/Ho_Chi_Minh), không theo giờ máy chủ.

const NAM_NHO_NHAT = 1900;
const NAM_LON_NHAT = 2100;

const LOI_NGAY = "Ngày không hợp lệ, dùng dạng YYYY-MM-DD";
const LOI_NAM = "Chỉ hỗ trợ năm 1900–2100";
const LOI_THANG_NAM = "Tháng hoặc năm không hợp lệ";

/** GD2-SUKIEN: giới hạn tham số của API sự kiện sắp tới. */
const SO_NGAY_MAC_DINH = 60;
const SO_NGAY_TOI_DA = 366;
const SO_MUC_MAC_DINH = 10;
const SO_MUC_TOI_DA = 50;
const LOI_SO_NGAY = `Số ngày (days) phải là số nguyên từ 1 đến ${SO_NGAY_TOI_DA}`;
const LOI_SO_MUC = `Số mục (limit) phải là số nguyên từ 1 đến ${SO_MUC_TOI_DA}`;
const LOI_NGAY_AM = "include_lunar_days chỉ nhận true hoặc false";

/** Tên tháng âm để ghép "Mùng 1 tháng …" / "Rằm tháng …" (chỉ số 1–12, vị trí 0 bỏ trống). */
const TEN_THANG_AM = ["", "Giêng", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Một", "Chạp"];

/** Tên thứ theo getUTCDay() (0 = Chủ nhật). */
const TEN_THU = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

type NgayDuong = { nam: number; thang: number; ngay: number };

/** Hôm nay theo giờ Việt Nam. */
function homNayVietNam(): NgayDuong {
  const [nam, thang, ngay] = ngayVietNam().split("-").map(Number);
  return { nam, thang, ngay };
}

function laNamNhuan(nam: number): boolean {
  return (nam % 4 === 0 && nam % 100 !== 0) || nam % 400 === 0;
}

function soNgayTrongThang(nam: number, thang: number): number {
  if (thang === 2) return laNamNhuan(nam) ? 29 : 28;
  return [4, 6, 9, 11].includes(thang) ? 30 : 31;
}

/** 1–7 theo kiểu Việt Nam: 1 = Thứ Hai … 7 = Chủ nhật. */
function thuTrongTuan(d: NgayDuong): number {
  const thu = new Date(Date.UTC(d.nam, d.thang - 1, d.ngay)).getUTCDay(); // năm ≥ 1900 nên Date.UTC đúng năm
  return thu === 0 ? 7 : thu;
}

function dinhDang(d: NgayDuong): string {
  return `${d.nam}-${String(d.thang).padStart(2, "0")}-${String(d.ngay).padStart(2, "0")}`;
}

function cungNgay(a: NgayDuong, b: NgayDuong): boolean {
  return a.nam === b.nam && a.thang === b.thang && a.ngay === b.ngay;
}

/** Đọc ?date=YYYY-MM-DD. Trống → hôm nay. Sai dạng / không có thật / ngoài 1900–2100 → câu lỗi. */
function docNgay(giaTri: string | null): NgayDuong | { loi: string } {
  const chuoi = giaTri?.trim() ?? "";
  if (chuoi === "") return homNayVietNam();
  const khop = /^(\d{4})-(\d{2})-(\d{2})$/.exec(chuoi);
  if (!khop) return { loi: LOI_NGAY };
  const [nam, thang, ngay] = [Number(khop[1]), Number(khop[2]), Number(khop[3])];
  if (thang < 1 || thang > 12 || ngay < 1 || ngay > soNgayTrongThang(nam, thang)) return { loi: LOI_NGAY };
  if (nam < NAM_NHO_NHAT || nam > NAM_LON_NHAT) return { loi: LOI_NAM };
  return { nam, thang, ngay };
}

/** Đọc 1 số nguyên dương trong query. Trống → macDinh; không phải số nguyên → null. */
function docSoNguyen(giaTri: string | null, macDinh: number): number | null {
  const chuoi = giaTri?.trim() ?? "";
  if (chuoi === "") return macDinh;
  if (!/^\d{1,6}$/.test(chuoi)) return null;
  return Number(chuoi);
}

/** Đọc tham số đúng/sai trong query. Trống → macDinh; "true"/"1" → true; "false"/"0" → false; khác → null. */
function docDungSai(giaTri: string | null, macDinh: boolean): boolean | null {
  const chuoi = giaTri?.trim().toLowerCase() ?? "";
  if (chuoi === "") return macDinh;
  if (chuoi === "true" || chuoi === "1") return true;
  if (chuoi === "false" || chuoi === "0") return false;
  return null;
}

/** Cộng soNgay vào 1 ngày dương (tự qua tháng / năm). */
function congNgay(d: NgayDuong, soNgay: number): NgayDuong {
  const ngayUtc = new Date(Date.UTC(d.nam, d.thang - 1, d.ngay + soNgay));
  return { nam: ngayUtc.getUTCFullYear(), thang: ngayUtc.getUTCMonth() + 1, ngay: ngayUtc.getUTCDate() };
}

/** "tháng Chạp", "tháng 4 nhuận"... */
function tenThangAm(thang: number, thangNhuan: boolean): string {
  return `tháng ${TEN_THANG_AM[thang]}${thangNhuan ? " nhuận" : ""}`;
}

/** 1 mục của GET /api/utilities/calendar/upcoming. */
type MucSapToi = {
  date: string;
  weekday: string;
  days_left: number;
  title: string;
  type: "holiday" | "lunar_day";
  is_day_off: boolean;
  lunar: { day: number; month: number; is_leap_month: boolean };
};

/**
 * GET /api/utilities/calendar/upcoming?days=60&limit=10&include_lunar_days=true
 * → { from, to, items }: các ngày đặc biệt từ HÔM NAY (giờ Việt Nam) tới hôm nay + days − 1, ngày tăng dần.
 * Mỗi ngày: sự kiện dương + âm (holiday), rồi mùng 1 / rằm âm lịch (lunar_day) nếu ngày đó chưa có sự kiện âm.
 */
export async function layLichSapToi(request: NextRequest): Promise<Response> {
  try {
    const thamSo = request.nextUrl.searchParams;
    const soNgay = docSoNguyen(thamSo.get("days"), SO_NGAY_MAC_DINH);
    if (soNgay === null || soNgay < 1 || soNgay > SO_NGAY_TOI_DA) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_SO_NGAY);
    }
    const soMuc = docSoNguyen(thamSo.get("limit"), SO_MUC_MAC_DINH);
    if (soMuc === null || soMuc < 1 || soMuc > SO_MUC_TOI_DA) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_SO_MUC);
    }
    const coNgayAm = docDungSai(thamSo.get("include_lunar_days"), true);
    if (coNgayAm === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_NGAY_AM);

    const homNay = homNayVietNam();
    const items: MucSapToi[] = [];
    // Đủ số mục thì dừng sớm, không cần duyệt hết các ngày còn lại
    for (let conLai = 0; conLai < soNgay && items.length < soMuc; conLai++) {
      const d = congNgay(homNay, conLai);
      const am = doiDuongSangAm(d.ngay, d.thang, d.nam);
      const chung = {
        date: dinhDang(d),
        weekday: TEN_THU[thuTrongTuan(d) % 7],
        days_left: conLai,
        lunar: { day: am.ngay, month: am.thang, is_leap_month: am.thangNhuan },
      };
      const suKien = laySuKienChiTiet(d.ngay, d.thang, d.nam, am);
      for (const { ten, ngayNghi } of suKien) {
        items.push({ ...chung, title: ten, type: "holiday", is_day_off: ngayNghi });
      }
      // Mùng 1 / rằm: bỏ qua nếu ngày đó đã có sự kiện âm (Tết Nguyên đán, Rằm tháng Giêng, Phật đản...)
      if (coNgayAm && (am.ngay === 1 || am.ngay === 15) && !suKien.some((s) => s.amLich)) {
        const ten = `${am.ngay === 1 ? "Mùng 1" : "Rằm"} ${tenThangAm(am.thang, am.thangNhuan)}`;
        items.push({ ...chung, title: ten, type: "lunar_day", is_day_off: false });
      }
    }

    return traVeDuLieu({
      from: dinhDang(homNay),
      to: dinhDang(congNgay(homNay, soNgay - 1)),
      items: items.slice(0, soMuc),
    });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** GET /api/utilities/calendar?date=YYYY-MM-DD → { date, weekday, lunar, events }. */
export async function layLichNgay(request: NextRequest): Promise<Response> {
  try {
    const ngay = docNgay(request.nextUrl.searchParams.get("date"));
    if ("loi" in ngay) return traVeLoi(400, "VALIDATION_ERROR", ngay.loi);

    const am = doiDuongSangAm(ngay.ngay, ngay.thang, ngay.nam);
    return traVeDuLieu({
      date: dinhDang(ngay),
      weekday: TEN_THU[thuTrongTuan(ngay) % 7],
      lunar: {
        day: am.ngay,
        month: am.thang,
        year: am.nam,
        is_leap_month: am.thangNhuan,
        year_name: tenNamCanChi(am.nam),
      },
      events: laySuKien(ngay.ngay, ngay.thang, ngay.nam, am),
    });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** GET /api/utilities/calendar/month?year=2026&month=12 → { year, month, days: [...] } đủ mọi ngày của tháng. */
export async function layLichThang(request: NextRequest): Promise<Response> {
  try {
    const thamSo = request.nextUrl.searchParams;
    const homNay = homNayVietNam();
    const nam = docSoNguyen(thamSo.get("year"), homNay.nam);
    const thang = docSoNguyen(thamSo.get("month"), homNay.thang);
    if (nam === null || thang === null || thang < 1 || thang > 12) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_THANG_NAM);
    }
    if (nam < NAM_NHO_NHAT || nam > NAM_LON_NHAT) return traVeLoi(400, "VALIDATION_ERROR", LOI_NAM);

    const days = [];
    for (let ngay = 1; ngay <= soNgayTrongThang(nam, thang); ngay++) {
      const d = { nam, thang, ngay };
      const am = doiDuongSangAm(ngay, thang, nam);
      days.push({
        date: dinhDang(d),
        day: ngay,
        weekday: thuTrongTuan(d), // số 1–7 (1 = Thứ Hai) để App xếp lưới
        lunar_day: am.ngay,
        lunar_month: am.thang,
        is_leap_month: am.thangNhuan,
        is_today: cungNgay(d, homNay),
        events: laySuKien(ngay, thang, nam, am),
      });
    }
    return traVeDuLieu({ year: nam, month: thang, days });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
