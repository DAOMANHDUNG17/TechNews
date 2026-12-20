import "server-only";
import { traVeLoi } from "@/backend/shared/phan-hoi";

// Kiểm tra dữ liệu gửi lên API quản trị giá vàng (BR22). Câu lỗi cố định theo đề GD2-GV-BE.
// Database còn chặn lần cuối bằng CHECK gold_prices_* và unique index gold_prices_name_uq, gold_prices_source_code_uq.

const TEN_TOI_DA = 100;
const GIA_TOI_DA = 1_000_000_000;
/** Cột sort_order kiểu integer của Postgres. */
const THU_TU_TOI_DA = 2147483647;

export const DON_VI_HOP_LE = ["luong", "chi"] as const;

export const LOI_GIA_BAN_NHO_HON = "Giá bán phải lớn hơn hoặc bằng giá mua";

/** Kết quả kiểm tra 1 ô: giá trị đã chuẩn hóa, hoặc câu lỗi. */
export type KiemTra<T> = { giaTri: T } | { loi: string };

/** Đọc body JSON dạng object. Sai → { loi } (400). */
export async function docBodyObject(
  request: Request,
  moTa: string,
): Promise<{ body: Record<string, unknown> } | { loi: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON hợp lệ") };
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", `Dữ liệu gửi lên phải là JSON dạng ${moTa}`) };
  }
  return { body: body as Record<string, unknown> };
}

/** Tên: NFC + trim, 1–100 ký tự (đếm theo ký tự, không theo byte). */
export function kiemTraTen(giaTri: unknown): KiemTra<string> {
  const ten = typeof giaTri === "string" ? giaTri.normalize("NFC").trim() : "";
  if (!ten) return { loi: "Vui lòng nhập tên loại vàng" };
  if (Array.from(ten).length > TEN_TOI_DA) return { loi: `Tên loại vàng tối đa ${TEN_TOI_DA} ký tự` };
  return { giaTri: ten };
}

export function kiemTraDonVi(giaTri: unknown): KiemTra<string> {
  if (typeof giaTri !== "string" || !(DON_VI_HOP_LE as readonly string[]).includes(giaTri)) {
    return { loi: "Đơn vị chỉ nhận luong hoặc chi" };
  }
  return { giaTri };
}

/**
 * Giá: số nguyên kiểu number trong JSON (không nhận chuỗi "150000000", không nhận số lẻ), > 0, ≤ 1 tỷ.
 * nhan = "Giá mua" | "Giá bán".
 */
export function kiemTraGia(giaTri: unknown, nhan: string): KiemTra<number> {
  if (typeof giaTri !== "number" || !Number.isInteger(giaTri) || giaTri <= 0) {
    return { loi: `${nhan} phải là số nguyên lớn hơn 0` };
  }
  if (giaTri > GIA_TOI_DA) return { loi: `${nhan} tối đa 1.000.000.000 đồng` };
  return { giaTri };
}

/** Thứ tự: số nguyên 0 … 2147483647 (kiểu number, không nhận chuỗi). */
export function kiemTraThuTu(giaTri: unknown): KiemTra<number> {
  if (typeof giaTri !== "number" || !Number.isInteger(giaTri) || giaTri < 0 || giaTri > THU_TU_TOI_DA) {
    return { loi: "Thứ tự hiển thị phải là số nguyên từ 0 trở lên" };
  }
  return { giaTri };
}

/** Mã nguồn vang.today: chuỗi rỗng hoặc null → null (nhập tay); còn lại viết hoa, 2–20 chữ cái/số không dấu. */
export function kiemTraMaNguon(giaTri: unknown): KiemTra<string | null> {
  if (giaTri === null) return { giaTri: null };
  const ma = typeof giaTri === "string" ? giaTri.trim().toUpperCase() : null;
  if (ma === "") return { giaTri: null };
  if (ma === null || !/^[A-Z0-9]{2,20}$/.test(ma)) return { loi: "Mã nguồn không hợp lệ" };
  return { giaTri: ma };
}

/** Ẩn/hiện: chỉ true/false (chuỗi "false" là truthy, dễ hiểu nhầm nên không nhận). */
export function kiemTraHienThi(giaTri: unknown): KiemTra<boolean> {
  if (typeof giaTri !== "boolean") return { loi: "Trạng thái hiển thị (is_visible) chỉ nhận true hoặc false" };
  return { giaTri };
}
