import "server-only";
import type { NextRequest } from "next/server";
import { doiLoiDatabase, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { layBaiCongKhaiTheoId } from "@/backend/moduleB/chi-tiet-bai/truy-van";

// API chi tiết bài công khai (B09) — không cần đăng nhập, dùng cho App Android (màn chi tiết B02).
// GET /api/articles/:id. Danh sách bài (GET /api/articles) là W06 (moduleA).

/** Chuỗi chỉ gồm chữ số, > 0 và nằm trong giới hạn số nguyên an toàn của JavaScript → số; sai → null. */
function docMaBai(chuoi: string): number | null {
  if (!/^\d+$/.test(chuoi)) return null; // loại "abc", "-1", "1.5", "1e3", " 1"
  const so = Number(chuoi);
  if (!Number.isSafeInteger(so) || so <= 0) return null; // loại "0", "99999999999999999999"
  return so;
}

/**
 * GET /api/articles/:id → { data: ArticleDetail }.
 * Bài nháp/ẩn/thuộc danh mục ẩn/không tồn tại → cùng 1 câu 404, không để lộ là bài có tồn tại.
 */
export async function layChiTietBai(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const { id } = await params; // Next 16: params là Promise
    const maBai = docMaBai(id);
    if (maBai === null) return traVeLoi(400, "VALIDATION_ERROR", "Mã bài viết không hợp lệ");

    const ketQua = await layBaiCongKhaiTheoId(maBai);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.bai) return traVeLoi(404, "NOT_FOUND", "Không tìm thấy bài viết");

    return traVeDuLieu(ketQua.bai);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
