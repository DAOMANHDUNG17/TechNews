import "server-only";
import type {
  MaLoi,
  PhanHoiDanhSach,
  PhanHoiLoi,
  PhanHoiThanhCong,
  PhanTrangMeta,
} from "@/shared/kieu-du-lieu";

// Mọi API trả JSON qua các hàm này để cả nhóm có cùng 1 khuôn (design.md):
//   thành công  { "data": ... }
//   danh sách   { "data": [...], "meta": { page, limit, total } }
//   lỗi         { "error": { "code": "...", "message": "Câu tiếng Việt" } }

export type { MaLoi };

const THONG_BAO_LOI_CHUNG = "Có lỗi xảy ra, vui lòng thử lại sau";

/** Trả { data }. Mã 204 (xóa xong) trả rỗng, không có body. */
export function traVeDuLieu<T>(duLieu: T, maHttp = 200): Response {
  if (maHttp === 204) return new Response(null, { status: 204 });
  const body: PhanHoiThanhCong<T> = { data: duLieu };
  return Response.json(body, { status: maHttp });
}

/** Trả { data, meta } cho danh sách có phân trang. */
export function traVeDanhSach<T>(danhSach: T[], meta: PhanTrangMeta): Response {
  const body: PhanHoiDanhSach<T> = { data: danhSach, meta };
  return Response.json(body);
}

/** Trả { error: { code, message } }. thongBao là câu tiếng Việt hiện được cho người dùng. */
export function traVeLoi(maHttp: number, maLoi: MaLoi, thongBao: string): Response {
  const body: PhanHoiLoi = { error: { code: maLoi, message: thongBao } };
  return Response.json(body, { status: maHttp });
}

/** Lỗi Supabase/Postgres: chỉ cần code (SQLSTATE hoặc mã PostgREST) và message. */
type LoiDatabase = { code?: string; message?: string };

/**
 * Đổi lỗi database thành phản hồi API (bảng "Ghép lỗi database → API").
 * Dùng: const { data, error } = await ...; if (error) return doiLoiDatabase(error);
 */
export function doiLoiDatabase(loi: LoiDatabase): Response {
  switch (loi.code) {
    case "23505": // vi phạm UNIQUE
      return traVeLoi(409, "DUPLICATE", "Dữ liệu bị trùng với dữ liệu đã có");
    case "23503": // vi phạm khóa ngoại (vd. xóa danh mục đang có bài — BR07)
      return traVeLoi(409, "INVALID_STATE", "Dữ liệu đang được sử dụng hoặc liên kết tới dữ liệu không tồn tại");
    case "23514": // vi phạm CHECK
    case "22P02": // sai kiểu dữ liệu (vd. chữ ở chỗ cần số)
      return traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên không hợp lệ");
    case "P0001": {
      // Trigger nghiệp vụ: giữ nguyên câu tiếng Việt, vd. "... (BR02)"
      const thongBao = loi.message || "Thao tác không hợp lệ ở trạng thái hiện tại";
      return traVeLoi(409, thongBao.includes("BR16") ? "DUPLICATE" : "INVALID_STATE", thongBao);
    }
    case "PGRST116": // .single() không tìm thấy dòng nào
      return traVeLoi(404, "NOT_FOUND", "Không tìm thấy dữ liệu");
    default:
      return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * Lỗi không lường trước → 500. Chi tiết chỉ in ra terminal, không trả ra ngoài.
 * Dùng trong catch của mọi API: try { ... } catch (loi) { return xuLyLoiKhongLuongTruoc(loi); }
 */
export function xuLyLoiKhongLuongTruoc(loi: unknown): Response {
  console.error("[API] Lỗi không lường trước:", loi);
  return traVeLoi(500, "INTERNAL_ERROR", THONG_BAO_LOI_CHUNG);
}
