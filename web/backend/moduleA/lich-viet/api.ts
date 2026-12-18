import "server-only";
import type { NextRequest } from "next/server";
import { traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { doiDuongSangAm, tenNamCanChi } from "@/backend/moduleA/lich-viet/am-lich";
import { laySuKien } from "@/backend/moduleA/lich-viet/su-kien";

// API Lịch Việt (GĐ2 – Tiện ích, BR35) — công khai, không cần đăng nhập, cho App Android.
//   GET /api/utilities/calendar?date=YYYY-MM-DD      1 ngày: thứ, âm lịch, can chi, sự kiện
//   GET /api/utilities/calendar/month?year&month     cả tháng, để App xếp lưới 7 cột
// Tính hoàn toàn ở máy chủ (am-lich.ts), không gọi dịch vụ ngoài, không đọc database.
// "Hôm nay" luôn tính theo giờ Việt Nam (Asia/Ho_Chi_Minh), không theo giờ máy chủ.

const NAM_NHO_NHAT = 1900;
const NAM_LON_NHAT = 2100;

const LOI_NGAY = "Ngày không hợp lệ, dùng dạng YYYY-MM-DD";
const LOI_NAM = "Chỉ hỗ trợ năm 1900–2100";
const LOI_THANG_NAM = "Tháng hoặc năm không hợp lệ";

/** Tên thứ theo getUTCDay() (0 = Chủ nhật). */
const TEN_THU = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

type NgayDuong = { nam: number; thang: number; ngay: number };

/** Hôm nay theo giờ Việt Nam. */
function homNayVietNam(): NgayDuong {
  // en-CA cho ra dạng 2026-12-18
  const chuoi = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const [nam, thang, ngay] = chuoi.split("-").map(Number);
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
      events: laySuKien(ngay.ngay, ngay.thang, am),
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
        events: laySuKien(ngay, thang, am),
      });
    }
    return traVeDuLieu({ year: nam, month: thang, days });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
