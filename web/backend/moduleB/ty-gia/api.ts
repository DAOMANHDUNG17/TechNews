import "server-only";
import { doiLoiDatabase, traVeDuLieu, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import {
  layJsonNgoai,
  LoiDichVuNgoai,
  nemLoiDichVuNgoai,
  traVeLoiDichVuNgoai,
} from "@/backend/shared/goi-ngoai";
import { docTyGia, ghiTyGia, type DongTyGia, type TyGiaMoi } from "@/backend/moduleB/ty-gia/truy-van";

// API Tỷ giá tham khảo (GĐ2 – Tiện ích, BR20) — công khai, không cần đăng nhập, cho App Android.
//   GET /api/utilities/exchange-rates → { updated_at, source_name, source_url, rates: [...] }
// Nguồn: ExchangeRate-API bản mở (open.er-api.com, không cần key), gọi ở máy chủ, tối đa 1 lần/giờ.
// Mỗi lần lấy mới → upsert 8 dòng vào exchange_rates; trigger giữ giá lần trước để tính change_percent.
// Nguồn chỉ cập nhật 1 lần/ngày, nên phần lớn lần lấy trong ngày ra đúng giá cũ → trigger không đổi
// prev_rate_vnd → change_percent thường giữ nguyên cả ngày (so với ngày trước), không nhảy theo giờ.
// Nguồn lỗi: database còn tỷ giá → trả tỷ giá cũ (200); database trống → 502.

const URL_NGUON = "https://open.er-api.com/v6/latest/USD";
const THOI_GIAN_GIU_MS = 60 * 60 * 1000;

/** 8 ngoại tệ cố định (BR20), đúng thứ tự hiển thị trên App. */
const NGOAI_TE = [
  { code: "USD", name: "Đô la Mỹ", flag: "🇺🇸" },
  { code: "EUR", name: "Euro", flag: "🇪🇺" },
  { code: "JPY", name: "Yên Nhật", flag: "🇯🇵" },
  { code: "CNY", name: "Nhân dân tệ", flag: "🇨🇳" },
  { code: "KRW", name: "Won Hàn Quốc", flag: "🇰🇷" },
  { code: "GBP", name: "Bảng Anh", flag: "🇬🇧" },
  { code: "AUD", name: "Đô la Úc", flag: "🇦🇺" },
  { code: "SGD", name: "Đô la Singapore", flag: "🇸🇬" },
];
const CAC_MA = NGOAI_TE.map((n) => n.code);

/** Lúc lấy thành công gần nhất (ms). Mất khi tắt npm run dev → lần gọi đầu sau đó lấy lại. */
let lanLayCuoi: number | null = null;

const lamTron = (x: number, soChuSo: number) => Math.round(x * 10 ** soChuSo) / 10 ** soChuSo;
const laSoDuong = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x > 0;

/** Gọi nguồn, kiểm tra dạng JSON, tính số đồng cho 1 đơn vị mỗi ngoại tệ. Sai dạng → LoiDichVuNgoai. */
async function layTyGiaMoi(): Promise<TyGiaMoi[]> {
  const json = (await layJsonNgoai(URL_NGUON)) as {
    result?: unknown;
    time_last_update_unix?: unknown;
    rates?: Record<string, unknown>;
  } | null;
  const rates = json?.rates;
  if (
    json?.result !== "success" ||
    !laSoDuong(json.time_last_update_unix) ||
    !rates ||
    !laSoDuong(rates.VND) ||
    !CAC_MA.every((ma) => laSoDuong(rates[ma]))
  ) {
    return nemLoiDichVuNgoai("ExchangeRate-API trả JSON sai dạng hoặc thiếu ngoại tệ");
  }
  const vnd = rates.VND as number;
  const capNhatLuc = new Date((json.time_last_update_unix as number) * 1000).toISOString();
  // Gốc là USD: 1 X = VND / X đồng (USD: X = 1 → đúng rates.VND)
  return CAC_MA.map((ma) => ({
    code: ma,
    rate_vnd: lamTron(vnd / (rates[ma] as number), 4),
    source_updated_at: capNhatLuc,
  }));
}

/** % thay đổi so với lần trước; chưa có lần trước → null. */
function tinhPhanTram(dong: DongTyGia): number | null {
  if (dong.prev_rate_vnd === null || dong.prev_rate_vnd <= 0) return null;
  return lamTron(((dong.rate_vnd - dong.prev_rate_vnd) / dong.prev_rate_vnd) * 100, 2);
}

/** GET /api/utilities/exchange-rates. */
export async function layTyGia(): Promise<Response> {
  try {
    const truoc = await docTyGia(CAC_MA);
    if (truoc.loi) return doiLoiDatabase(truoc.loi);
    let danhSach = truoc.danhSach;

    const canLayMoi =
      lanLayCuoi === null || Date.now() - lanLayCuoi > THOI_GIAN_GIU_MS || danhSach.length < CAC_MA.length;
    if (canLayMoi) {
      try {
        const moi = await layTyGiaMoi();
        const ghi = await ghiTyGia(moi);
        if (ghi.loi) return doiLoiDatabase(ghi.loi);
        lanLayCuoi = Date.now();
        // Đọc lại từ database để có prev_rate_vnd do trigger vừa tính
        const sau = await docTyGia(CAC_MA);
        if (sau.loi) return doiLoiDatabase(sau.loi);
        danhSach = sau.danhSach;
      } catch (loi) {
        if (!(loi instanceof LoiDichVuNgoai)) throw loi;
        // Nguồn lỗi: dùng tỷ giá cũ trong database nếu còn
      }
    }
    if (danhSach.length === 0) return traVeLoiDichVuNgoai();

    const theoMa = new Map(danhSach.map((d) => [d.code, d]));
    const rates = NGOAI_TE.flatMap((n) => {
      const dong = theoMa.get(n.code);
      if (!dong) return []; // chỉ xảy ra khi nguồn lỗi lúc database còn thiếu mã
      return [{ code: n.code, name: n.name, flag: n.flag, vnd: lamTron(dong.rate_vnd, 2), change_percent: tinhPhanTram(dong) }];
    });
    // updated_at = lúc nguồn cập nhật gần nhất trong các dòng
    const moiNhat = danhSach.reduce((a, b) =>
      new Date(b.source_updated_at).getTime() > new Date(a.source_updated_at).getTime() ? b : a,
    );

    return traVeDuLieu({
      updated_at: moiNhat.source_updated_at,
      source_name: "ExchangeRate-API",
      source_url: "https://www.exchangerate-api.com",
      rates,
    });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
