import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { doiLoiDatabase, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { kiemTraDuLieuBai, layTruongConThieu, type DuLieuBai } from "@/backend/moduleB/quan-ly-bai/kiem-tra";
import { cacDanhMucTonTai, layBaiAdminTheoId, suaBai, themBai } from "@/backend/moduleB/quan-ly-bai/truy-van";

// API quản lý bài (B08) — chỉ Admin. Mọi hàm gọi yeuCauAdmin ĐẦU TIÊN (401 / 403), trước khi đọc body/tham số.
//   POST  /api/admin/articles        thêm bài (luôn draft — BR01)
//   GET   /api/admin/articles/[id]   chi tiết 1 bài, mọi trạng thái, kèm content
//   PATCH /api/admin/articles/[id]   sửa nội dung (không đổi status — W17-BE)
// created_by / updated_by lấy từ token, không bao giờ từ body (BR18). Không có API xóa bài (BR02).
// (GET /api/admin/articles — bảng bài — là W09 của Module A.)

const LOI_MA_SAI = "Mã bài viết không hợp lệ";
const LOI_KHONG_THAY_BAI = "Không tìm thấy bài viết";
const LOI_KHONG_THAY_DANH_MUC = "Không tìm thấy danh mục";

type ThamSoDuongDan = { params: Promise<{ id: string }> };

/** Đọc body JSON dạng object. Sai → { loi } (400). */
async function docBodyObject(request: Request): Promise<{ body: Record<string, unknown> } | { loi: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON hợp lệ") };
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON dạng object") };
  }
  return { body: body as Record<string, unknown> };
}

/** 23503 khi ghi bài = category_id không còn tồn tại (bị xóa giữa lúc kiểm tra và lúc ghi). */
function doiLoiGhi(loi: PostgrestError): Response {
  if (loi.code === "23503") return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_DANH_MUC);
  return doiLoiDatabase(loi);
}

/** Có danh mục (chính hoặc phụ) không tồn tại → Response 404; đủ cả → null. */
async function kiemTraDanhMuc(cacId: number[]): Promise<Response | null> {
  if (cacId.length === 0) return null;
  const ketQua = await cacDanhMucTonTai(cacId);
  if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
  return ketQua.tonTai ? null : traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_DANH_MUC);
}

// ---------------------------------------------------------------- /api/admin/articles

/**
 * POST /api/admin/articles — body { title, category_id, extra_category_ids?, image_url?, summary?, content?, student_note?,
 * source_name?, source_url? } → 201 AdminArticle (status draft, published_at null).
 */
export async function themBaiAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const doc = await docBodyObject(request);
    if ("loi" in doc) return doc.loi;

    const hopLe = kiemTraDuLieuBai(doc.body, "them");
    if ("loi" in hopLe) return traVeLoi(400, "VALIDATION_ERROR", hopLe.loi);
    // Chế độ "them" không lỗi ⇒ đã có title và category_id
    const baiMoi = hopLe.duLieu as DuLieuBai & { title: string; category_id: number };

    const loiDanhMuc = await kiemTraDanhMuc([baiMoi.category_id, ...(baiMoi.extra_category_ids ?? [])]);
    if (loiDanhMuc) return loiDanhMuc;

    const ketQua = await themBai(baiMoi, kiemTra.nguoiDung.id);
    if (ketQua.loi) return doiLoiGhi(ketQua.loi);
    return traVeDuLieu(ketQua.bai, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/articles/[id]

/** GET /api/admin/articles/[id] → AdminArticle đủ cột (kể cả content), mọi trạng thái. */
export async function layBaiAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const ketQua = await layBaiAdminTheoId(id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.bai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);
    return traVeDuLieu(ketQua.bai);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * PATCH /api/admin/articles/[id] — các ô như POST, đều tùy chọn; null = xóa ô không bắt buộc → AdminArticle.
 * Bài published/hidden phải giữ đủ ô bắt buộc (BR03) — kiểm tra trước để trả câu nêu rõ ô thiếu.
 */
export async function suaBaiAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const doc = await docBodyObject(request);
    if ("loi" in doc) return doc.loi;

    const hopLe = kiemTraDuLieuBai(doc.body, "sua");
    if ("loi" in hopLe) return traVeLoi(400, "VALIDATION_ERROR", hopLe.loi);
    const thayDoi = hopLe.duLieu;
    if (Object.keys(thayDoi).length === 0) {
      return traVeLoi(400, "VALIDATION_ERROR", "Không có thông tin nào để cập nhật");
    }

    const hienTai = await layBaiAdminTheoId(id);
    if (hienTai.loi) return doiLoiDatabase(hienTai.loi);
    if (!hienTai.bai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);

    const doiDanhMucChinh = thayDoi.category_id !== undefined && thayDoi.category_id !== hienTai.bai.category_id;
    const loiDanhMuc = await kiemTraDanhMuc([
      ...(doiDanhMucChinh ? [thayDoi.category_id as number] : []),
      ...(thayDoi.extra_category_ids ?? []),
    ]);
    if (loiDanhMuc) return loiDanhMuc;

    if (hienTai.bai.status !== "draft") {
      const conThieu = layTruongConThieu({ ...hienTai.bai, ...thayDoi });
      if (conThieu.length > 0) {
        return traVeLoi(400, "VALIDATION_ERROR", `Bài đã xuất bản/ẩn phải giữ đủ: ${conThieu.join(", ")}`);
      }
    }

    const ketQua = await suaBai(id, thayDoi, kiemTra.nguoiDung.id);
    if (ketQua.loi) return doiLoiGhi(ketQua.loi);
    if (!ketQua.bai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI); // vừa bị xóa giữa chừng
    return traVeDuLieu(ketQua.bai);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
