import "server-only";
import type { NextRequest } from "next/server";
import { traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import {
  layJsonNgoai,
  LoiDichVuNgoai,
  nemLoiDichVuNgoai,
  traVeLoiDichVuNgoai,
} from "@/backend/shared/goi-ngoai";
import {
  MA_THANH_PHO_MAC_DINH,
  moTaThoiTiet,
  THANH_PHO,
  type ThanhPho,
} from "@/backend/moduleA/thoi-tiet/du-lieu";

// API Thời tiết (GĐ2 – Tiện ích, BR19) — công khai, không cần đăng nhập, cho App Android.
//   GET /api/utilities/weather/cities       6 thành phố được chọn
//   GET /api/utilities/weather?city=ha-noi  thời tiết hiện tại + 7 ngày (ngày đầu = hôm nay giờ VN)
// Nguồn: Open-Meteo (không cần key), gọi ở máy chủ. Kết quả giữ trong bộ nhớ 10 phút cho mỗi thành phố;
// Open-Meteo lỗi mà còn bản cũ (kể cả hết hạn) → trả bản cũ kèm updated_at cũ; không có → 502.
// Bộ nhớ mất khi tắt npm run dev — lần gọi sau tự lấy lại.

const THOI_GIAN_GIU_MS = 10 * 60 * 1000;
const SO_NGAY = 7;

type ThoiTiet = {
  city_code: string;
  city_name: string;
  updated_at: string;
  current: { temperature: number; humidity: number; wind_speed: number; weather_code: number; description: string };
  daily: {
    date: string;
    temp_max: number;
    temp_min: number;
    rain_chance: number | null;
    weather_code: number;
    description: string;
  }[];
};

/** Bản đang giữ của từng thành phố: city_code → { dữ liệu, lúc lấy (ms) }. */
const boNho = new Map<string, { duLieu: ThoiTiet; layLuc: number }>();

/** 1 chữ số thập phân, vd. 23.46 → 23.5. */
const lam1So = (x: number) => Math.round(x * 10) / 10;
const laSo = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const laMangSo = (x: unknown, coTheNull = false): x is (number | null)[] =>
  Array.isArray(x) && x.length >= SO_NGAY && x.every((o) => laSo(o) || (coTheNull && o === null));

function taoUrl(tp: ThanhPho): string {
  return (
    "https://api.open-meteo.com/v1/forecast" +
    `?latitude=${tp.viDo}&longitude=${tp.kinhDo}` +
    "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&timezone=Asia%2FHo_Chi_Minh&forecast_days=7"
  );
}

/** Gọi Open-Meteo, kiểm tra dạng JSON rồi đổi sang khuôn API. Sai dạng → LoiDichVuNgoai. */
async function layThoiTietMoi(tp: ThanhPho): Promise<ThoiTiet> {
  const json = (await layJsonNgoai(taoUrl(tp))) as {
    current?: Record<string, unknown>;
    daily?: Record<string, unknown>;
  } | null;
  const hienTai = json?.current;
  const ngay = json?.daily;
  if (
    !hienTai || !ngay ||
    !laSo(hienTai.temperature_2m) || !laSo(hienTai.relative_humidity_2m) ||
    !laSo(hienTai.wind_speed_10m) || !laSo(hienTai.weather_code) ||
    !Array.isArray(ngay.time) || ngay.time.length < SO_NGAY ||
    !ngay.time.every((t) => typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t)) ||
    !laMangSo(ngay.weather_code) || !laMangSo(ngay.temperature_2m_max) || !laMangSo(ngay.temperature_2m_min) ||
    !laMangSo(ngay.precipitation_probability_max, true)
  ) {
    return nemLoiDichVuNgoai(`Open-Meteo trả JSON sai dạng (${tp.code})`);
  }
  const ngayTrongTuan = (ngay.time as string[]).slice(0, SO_NGAY);
  const maNgay = ngay.weather_code as number[];
  const caoNhat = ngay.temperature_2m_max as number[];
  const thapNhat = ngay.temperature_2m_min as number[];
  const khaNangMua = ngay.precipitation_probability_max as (number | null)[];

  return {
    city_code: tp.code,
    city_name: tp.name,
    updated_at: new Date().toISOString(),
    current: {
      temperature: lam1So(hienTai.temperature_2m),
      humidity: Math.round(hienTai.relative_humidity_2m),
      wind_speed: lam1So(hienTai.wind_speed_10m), // Open-Meteo mặc định km/h
      weather_code: hienTai.weather_code,
      description: moTaThoiTiet(hienTai.weather_code),
    },
    daily: ngayTrongTuan.map((date, i) => ({
      date,
      temp_max: lam1So(caoNhat[i]),
      temp_min: lam1So(thapNhat[i]),
      rain_chance: khaNangMua[i] === null ? null : Math.round(khaNangMua[i] as number),
      weather_code: maNgay[i],
      description: moTaThoiTiet(maNgay[i]),
    })),
  };
}

/** GET /api/utilities/weather/cities → { data: [{ code, name }] }. */
export async function layDanhSachThanhPho(): Promise<Response> {
  try {
    return traVeDuLieu(THANH_PHO.map(({ code, name }) => ({ code, name })));
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** GET /api/utilities/weather?city=ha-noi (trống = Hà Nội) → { data: ThoiTiet }. */
export async function layThoiTiet(request: NextRequest): Promise<Response> {
  try {
    // Kiểm tra thành phố TRƯỚC khi gọi dịch vụ ngoài
    const ma = request.nextUrl.searchParams.get("city")?.trim() || MA_THANH_PHO_MAC_DINH;
    const tp = THANH_PHO.find((t) => t.code === ma);
    if (!tp) return traVeLoi(400, "VALIDATION_ERROR", "Thành phố không hợp lệ");

    const banGiu = boNho.get(tp.code);
    if (banGiu && Date.now() - banGiu.layLuc < THOI_GIAN_GIU_MS) {
      return traVeDuLieu(banGiu.duLieu); // còn hạn → không gọi lại Open-Meteo
    }

    try {
      const moi = await layThoiTietMoi(tp);
      boNho.set(tp.code, { duLieu: moi, layLuc: Date.now() });
      return traVeDuLieu(moi);
    } catch (loi) {
      if (!(loi instanceof LoiDichVuNgoai)) throw loi;
      // Open-Meteo lỗi: còn bản cũ (dù hết hạn) thì trả bản cũ, updated_at giữ nguyên lúc lấy cũ
      if (banGiu) return traVeDuLieu(banGiu.duLieu);
      return traVeLoiDichVuNgoai();
    }
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
