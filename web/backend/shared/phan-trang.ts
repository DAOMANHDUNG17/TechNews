import "server-only";
import { traVeLoi } from "@/backend/shared/phan-hoi";

// Đọc ?page=&limit= theo contract: page ≥ 1 (mặc định 1), limit 1–50 (mặc định 20).

export type PhanTrang = {
  page: number;
  limit: number;
  /** Vị trí dòng đầu (tính từ 0) — dùng cho .range(tu, den) của Supabase. */
  tu: number;
  /** Vị trí dòng cuối (đã gồm). */
  den: number;
};

/** Không có hoặc rỗng → giá trị mặc định; không phải số nguyên dương hợp lệ → null. */
function docSoNguyen(giaTri: string | null, macDinh: number): number | null {
  if (giaTri === null || giaTri.trim() === "") return macDinh;
  if (!/^\d+$/.test(giaTri.trim())) return null;
  const so = Number(giaTri);
  return Number.isSafeInteger(so) ? so : null;
}

/**
 * Dùng:
 *   const phanTrang = docPhanTrang(request.nextUrl.searchParams);
 *   if ("loi" in phanTrang) return phanTrang.loi;
 *   ... .range(phanTrang.tu, phanTrang.den)
 */
export function docPhanTrang(searchParams: URLSearchParams): PhanTrang | { loi: Response } {
  const page = docSoNguyen(searchParams.get("page"), 1);
  if (page === null || page < 1) {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", "Tham số page phải là số nguyên từ 1 trở lên") };
  }
  const limit = docSoNguyen(searchParams.get("limit"), 20);
  if (limit === null || limit < 1 || limit > 50) {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", "Tham số limit phải là số nguyên từ 1 đến 50") };
  }
  const tu = (page - 1) * limit;
  return { page, limit, tu, den: tu + limit - 1 };
}
