import "server-only";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { doiLoiDatabase, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { layTatCaTuCam, themTuCam, xoaTuCam } from "@/backend/moduleC/tu-cam/truy-van";

// API Admin quản lý danh sách từ cấm dùng để tự ẩn bình luận (GĐ2-LOC). Chỉ Admin (BR17).
//   GET    /api/admin/banned-words       mọi từ, mới nhất trước
//   POST   /api/admin/banned-words       { word } → 201; trùng (không phân biệt hoa thường, dấu) → 409
//   DELETE /api/admin/banned-words/:id   → 204
// Thêm / xóa từ KHÔNG lọc lại bình luận đã có: chỉ bình luận gửi sau đó mới so với danh sách mới.
// Việc so khớp nằm trong database (trigger check_comment, file 08) nên ở đây chỉ thêm/xóa từ.

const DO_DAI_TOI_DA = 50;

const LOI_BODY = "Dữ liệu gửi lên không hợp lệ";
const LOI_TRONG = "Vui lòng nhập từ cấm";
const LOI_DAI = `Từ cấm tối đa ${DO_DAI_TOI_DA} ký tự`;
const LOI_KHONG_CO_CHU = "Từ cấm phải có ít nhất 1 chữ cái hoặc chữ số";
const LOI_TRUNG = "Từ này đã có trong danh sách";
const LOI_MA_SAI = "Mã từ cấm không hợp lệ";
const LOI_KHONG_THAY = "Không tìm thấy từ cấm";

/** GET /api/admin/banned-words → { data: TuCam[] }. */
export async function layDanhSachTuCam(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const ketQua = await layTatCaTuCam();
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDuLieu(ketQua.danhSach);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** POST /api/admin/banned-words — body { word } → 201 TuCam. Người thêm lấy từ token. */
export async function themTuCamAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    const { word } = body as Record<string, unknown>;
    const tu = typeof word === "string" ? word.normalize("NFC").trim() : "";
    if (tu === "") return traVeLoi(400, "VALIDATION_ERROR", LOI_TRONG);
    // Đếm theo ký tự Unicode cho khớp char_length của Postgres
    if ([...tu].length > DO_DAI_TOI_DA) return traVeLoi(400, "VALIDATION_ERROR", LOI_DAI);

    const ketQua = await themTuCam(tu, kiemTra.nguoiDung.id);
    if (ketQua.loi) {
      const { code, message } = ketQua.loi;
      if (code === "23505") return traVeLoi(409, "DUPLICATE", LOI_TRUNG);
      // Chỉ có dấu câu / emoji: chuẩn hóa ra rỗng, database chặn
      if (code === "23514" && message.includes("banned_words_co_chu")) {
        return traVeLoi(400, "VALIDATION_ERROR", LOI_KHONG_CO_CHU);
      }
      return doiLoiDatabase(ketQua.loi);
    }
    return traVeDuLieu(ketQua.tuCam, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** DELETE /api/admin/banned-words/:id → 204. Bình luận đã bị từ này ẩn vẫn giữ nguyên trạng thái. */
export async function xoaTuCamAdmin(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const ketQua = await xoaTuCam(id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.daXoa) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    return traVeDuLieu(null, 204);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
