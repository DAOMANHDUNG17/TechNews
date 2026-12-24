import "server-only";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { doiLoiDatabase, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { layNguoiDung, yeuCauDangNhap } from "@/backend/shared/xac-thuc";
import { guiTinHieu } from "@/backend/shared/tin-hieu";
import { baiCongKhaiTonTai } from "@/backend/moduleB/bai-da-luu/truy-van";
import { daThichBai, demLuotThich, themLuotThich, xoaLuotThich } from "@/backend/moduleB/thich-bai/truy-van";

// API Thích bài (GĐ2-LK, R21) — cho App Android.
//   GET    /api/articles/:id/likes       { like_count, liked } — ai cũng xem được, token không bắt buộc (BR27)
//   POST   /api/me/likes                 { article_id } → 201; đã thích → 409 (BR26)
//   DELETE /api/me/likes/:articleId      bỏ thích, được cả khi bài đang bị ẩn
// user_id luôn lấy từ token, không nhận từ body/query (BR34).

const LOI_MA_SAI = "Mã bài viết không hợp lệ";
const LOI_KHONG_THAY_BAI = "Không tìm thấy bài viết";
const LOI_DA_THICH = "Bạn đã thích bài này";
const LOI_CHUA_THICH = "Bạn chưa thích bài này";

/** Đếm lại sau khi ghi để App luôn nhận số mới nhất. */
async function traVeLuotThich(maBai: number, daThich: boolean, maHttp = 200): Promise<Response> {
  const dem = await demLuotThich(maBai);
  if (dem.loi) return doiLoiDatabase(dem.loi);
  return traVeDuLieu({ like_count: dem.soLuot, liked: daThich }, maHttp);
}

/** GET /api/articles/:id/likes → { like_count, liked }. Không có token / token sai → coi như khách, liked = false. */
export async function layLuotThich(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const maBai = docMaSo((await params).id);
    if (maBai === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    // layNguoiDung trả null khi không có token / token sai / hết hạn (không trả 401 như yeuCauDangNhap)
    const [nguoiDung, congKhai] = await Promise.all([layNguoiDung(request), baiCongKhaiTonTai(maBai)]);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);
    if (!nguoiDung) return await traVeLuotThich(maBai, false);

    const ketQua = await daThichBai(nguoiDung.id, maBai);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return await traVeLuotThich(maBai, ketQua.daThich);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** POST /api/me/likes — body { article_id } → 201 { like_count, liked: true }. */
export async function thichBai(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    // article_id: số nguyên dương kiểu number trong JSON (không nhận chuỗi "1")
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);
    }
    const maBai =
      typeof body === "object" && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).article_id
        : undefined;
    if (typeof maBai !== "number" || !Number.isSafeInteger(maBai) || maBai <= 0) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);
    }

    // Chỉ thích bài đang công khai. Nháp / ẩn / không tồn tại → cùng 1 câu (không lộ bài có tồn tại)
    const congKhai = await baiCongKhaiTonTai(maBai);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);

    const { loi } = await themLuotThich(kiemTra.nguoiDung.id, maBai);
    if (loi) {
      if (loi.code === "23505") return traVeLoi(409, "DUPLICATE", LOI_DA_THICH); // BR26
      if (loi.code === "23503") return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI); // bài vừa bị xóa
      return doiLoiDatabase(loi);
    }
    guiTinHieu("tim", { loai: "bai", ma: maBai });
    return await traVeLuotThich(maBai, true, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** DELETE /api/me/likes/:articleId → 200 { like_count, liked: false }. Không cần bài còn công khai (BR26). */
export async function boThichBai(
  request: Request,
  { params }: { params: Promise<{ articleId: string }> },
): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maBai = docMaSo((await params).articleId);
    if (maBai === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const ketQua = await xoaLuotThich(kiemTra.nguoiDung.id, maBai);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.daXoa) return traVeLoi(404, "NOT_FOUND", LOI_CHUA_THICH);
    guiTinHieu("tim", { loai: "bai", ma: maBai });
    return await traVeLuotThich(maBai, false);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
