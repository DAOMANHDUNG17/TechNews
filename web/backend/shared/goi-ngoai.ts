import "server-only";
import { traVeLoi } from "@/backend/shared/phan-hoi";

// Gọi dịch vụ bên ngoài (Open-Meteo, ExchangeRate-API) từ máy chủ. App không gọi thẳng các dịch vụ này.
// Không cần key. Chờ tối đa 8 giây; không lưu cache của Next (mỗi module tự giữ kết quả trong bộ nhớ).
// Lỗi mạng / quá 8 giây / HTTP khác 200 / không phải JSON / JSON sai dạng → LoiDichVuNgoai.
// Lỗi gốc chỉ in ra terminal, không trả ra ngoài; API trả 502 UPSTREAM_ERROR (hoặc dữ liệu cũ nếu còn).

const THOI_GIAN_CHO_MS = 8000;

/** Dịch vụ bên ngoài không trả được dữ liệu dùng được. */
export class LoiDichVuNgoai extends Error {
  constructor(thongBao: string, options?: { cause?: unknown }) {
    super(thongBao, options);
    this.name = "LoiDichVuNgoai";
  }
}

/** In lỗi gốc ra terminal rồi ném LoiDichVuNgoai. Dùng cả khi JSON nhận về sai dạng (kiểm tra ở module). */
export function nemLoiDichVuNgoai(thongBao: string, loiGoc?: unknown): never {
  console.error(`[Dịch vụ ngoài] ${thongBao}`, loiGoc ?? "");
  throw new LoiDichVuNgoai(thongBao, { cause: loiGoc });
}

/** GET url, trả JSON đã đọc (chưa kiểm tra dạng — module tự kiểm tra). Lỗi → ném LoiDichVuNgoai. */
export async function layJsonNgoai(url: string): Promise<unknown> {
  let phanHoi: Response;
  try {
    phanHoi = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(THOI_GIAN_CHO_MS) });
  } catch (loi) {
    // Lỗi mạng, hoặc TimeoutError khi quá 8 giây
    return nemLoiDichVuNgoai(`Không gọi được ${url}`, loi);
  }
  if (phanHoi.status !== 200) {
    return nemLoiDichVuNgoai(`${url} trả HTTP ${phanHoi.status}`);
  }
  try {
    return await phanHoi.json();
  } catch (loi) {
    return nemLoiDichVuNgoai(`${url} không trả JSON hợp lệ`, loi);
  }
}

/** 502 UPSTREAM_ERROR — dùng khi dịch vụ ngoài lỗi và không còn dữ liệu cũ để trả thay. */
export function traVeLoiDichVuNgoai(): Response {
  return traVeLoi(502, "UPSTREAM_ERROR", "Không lấy được dữ liệu từ dịch vụ bên ngoài, vui lòng thử lại");
}
