import "server-only";
import { traVeDuLieu, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import {
  layJsonNgoai,
  LoiDichVuNgoai,
  nemLoiDichVuNgoai,
  traVeLoiDichVuNgoai,
} from "@/backend/shared/goi-ngoai";

// API Giá xăng (GĐ2 – Tiện ích) — công khai, không cần đăng nhập, cho App Android.
//   GET /api/utilities/fuel-prices   giá xăng dầu bán lẻ vùng 1, vùng 2
// Nguồn: VietFuel API — dịch vụ CỘNG ĐỒNG miễn phí (không cần key), tổng hợp từ Petrolimex, PVOil...
// Không phải nguồn chính thức: giá CHỈ MANG TÍNH THAM KHẢO.
// Kết quả giữ trong bộ nhớ 30 phút; nguồn lỗi mà còn bản cũ (kể cả hết hạn) → trả bản cũ; không có → 502.
// Bộ nhớ mất khi tắt npm run dev — lần gọi sau tự lấy lại.

const URL_NGUON = "https://vietfuel-api.tranqui.workers.dev/api/fuel-prices";
const THOI_GIAN_GIU_MS = 30 * 60 * 1000;

type GiaXang = {
  source: string;
  /** Ngày áp dụng giá (YYYY-MM-DD). */
  price_date: string | null;
  /** Lúc nguồn thu thập giá (ISO 8601 UTC). */
  updated_at: string;
  items: { name: string; unit: string; region1: number; region2: number | null }[];
};

let banGiu: { duLieu: GiaXang; layLuc: number } | null = null;

const laSo = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const laChu = (x: unknown): x is string => typeof x === "string" && x.trim() !== "";

/** Gọi VietFuel, kiểm tra dạng JSON rồi đổi sang khuôn API. Sai dạng → LoiDichVuNgoai. */
async function layGiaXangMoi(): Promise<GiaXang> {
  const json = (await layJsonNgoai(URL_NGUON)) as {
    success?: unknown;
    meta?: Record<string, unknown> | null;
    data?: unknown;
  } | null;
  if (json?.success !== true || !Array.isArray(json.data) || json.data.length === 0) {
    return nemLoiDichVuNgoai("VietFuel trả JSON sai dạng");
  }

  const items = (json.data as (Record<string, unknown> | null)[]).map((dong) => {
    if (!laChu(dong?.name) || !laSo(dong.region1) || dong.region1 <= 0) {
      return nemLoiDichVuNgoai("VietFuel trả mặt hàng thiếu tên hoặc giá vùng 1");
    }
    return {
      name: dong.name.trim(),
      unit: laChu(dong.unit) ? dong.unit : "VND/lít",
      region1: dong.region1,
      region2: laSo(dong.region2) ? dong.region2 : null,
    };
  });

  const { primarySource, priceDate, scrapedAt } = json.meta ?? {};
  return {
    source: laChu(primarySource) ? primarySource : "VietFuel",
    price_date: laChu(priceDate) && /^\d{4}-\d{2}-\d{2}$/.test(priceDate) ? priceDate : null,
    updated_at: laChu(scrapedAt) && !Number.isNaN(Date.parse(scrapedAt)) ? scrapedAt : new Date().toISOString(),
    items,
  };
}

/** GET /api/utilities/fuel-prices → { data: GiaXang }, mặt hàng giữ đúng thứ tự của nguồn. */
export async function layGiaXang(): Promise<Response> {
  try {
    if (banGiu && Date.now() - banGiu.layLuc < THOI_GIAN_GIU_MS) {
      return traVeDuLieu(banGiu.duLieu); // còn hạn → không gọi lại nguồn
    }
    try {
      const moi = await layGiaXangMoi();
      banGiu = { duLieu: moi, layLuc: Date.now() };
      return traVeDuLieu(moi);
    } catch (loi) {
      if (!(loi instanceof LoiDichVuNgoai)) throw loi;
      // Nguồn lỗi: còn bản cũ (dù hết hạn) thì trả bản cũ, updated_at giữ nguyên
      if (banGiu) return traVeDuLieu(banGiu.duLieu);
      return traVeLoiDichVuNgoai();
    }
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
