import "server-only";
import type { NextRequest } from "next/server";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { yeuCauDangNhap } from "@/backend/shared/xac-thuc";
import { guiTinHieu } from "@/backend/shared/tin-hieu";
import {
  TRANG_THAI_BINH_LUAN,
  layBinhLuanCuaToi,
  layBinhLuanDaDuyet,
  themBinhLuan,
  type TrangThaiBinhLuan,
} from "@/backend/moduleC/binh-luan/truy-van";
import { baiCongKhaiTonTai } from "@/backend/moduleC/phan-hoi-cua-toi/truy-van";

// API Bình luận (GĐ2-BL, R23) — cho App Android.
//   GET  /api/articles/:id/comments?page&limit    bình luận approved của bài, ai cũng xem được (BR30, BR33)
//   POST /api/me/comments                         { article_id, content } → 201, hiện ngay; có từ cấm thì tự ẩn (BR29, BR30)
//   GET  /api/me/comments?status&page&limit       bình luận của chính mình, đủ mọi trạng thái
// user_id luôn lấy từ token (BR34). Người viết không sửa, không xóa bình luận (BR31) → không có PATCH/DELETE.

const DO_DAI_TOI_DA = 500;

const LOI_BODY = "Dữ liệu gửi lên không hợp lệ";
const LOI_MA_BAI = "Mã bài viết không hợp lệ";
const LOI_KHONG_THAY_BAI = "Không tìm thấy bài viết";
const LOI_NOI_DUNG_TRONG = "Vui lòng nhập nội dung bình luận";
const LOI_NOI_DUNG_DAI = `Bình luận tối đa ${DO_DAI_TOI_DA} ký tự`;
const LOI_TRANG_THAI = "Trạng thái chỉ nhận pending, approved hoặc hidden";

/** Đọc body POST: chỉ article_id, content; trường khác (status, user_id…) bỏ qua. Nhiều ô sai → nối câu bằng ". ". */
function kiemTraBody(body: unknown): { maBai: number; noiDung: string } | { loi: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { loi: LOI_BODY };
  const { article_id, content } = body as Record<string, unknown>;
  const cacLoi: string[] = [];

  // Số nguyên dương kiểu number trong JSON (không nhận chuỗi "1")
  const maBai = typeof article_id === "number" && Number.isSafeInteger(article_id) && article_id > 0 ? article_id : null;
  if (maBai === null) cacLoi.push(LOI_MA_BAI);

  const noiDung = typeof content === "string" ? content.normalize("NFC").trim() : "";
  if (noiDung === "") cacLoi.push(LOI_NOI_DUNG_TRONG);
  // Đếm theo ký tự Unicode cho khớp char_length của Postgres (emoji không bị tính 2)
  else if ([...noiDung].length > DO_DAI_TOI_DA) cacLoi.push(LOI_NOI_DUNG_DAI);

  if (maBai === null || cacLoi.length > 0) return { loi: cacLoi.join(". ") };
  return { maBai, noiDung };
}

// ---------------------------------------------------------------- /api/articles/[id]/comments

/** GET /api/articles/:id/comments?page&limit → { data: [{ id, content, author_name, created_at }], meta }. */
export async function layBinhLuanCuaBai(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const maBai = docMaSo((await params).id);
    if (maBai === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_BAI);

    const phanTrang = docPhanTrang(request.nextUrl.searchParams);
    if ("loi" in phanTrang) return phanTrang.loi;

    const congKhai = await baiCongKhaiTonTai(maBai);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);

    const ketQua = await layBinhLuanDaDuyet(maBai, phanTrang.tu, phanTrang.den);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/me/comments

/**
 * POST /api/me/comments → 201 { id, article_id, content, status, created_at }.
 * status do database lọc từ cấm quyết định: "approved" hoặc "hidden". Không trả từ đã khớp cho người viết.
 */
export async function guiBinhLuan(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    const duLieu = kiemTraBody(body);
    if ("loi" in duLieu) return traVeLoi(400, "VALIDATION_ERROR", duLieu.loi);

    // BR29: chỉ bình luận bài đang công khai. Nháp / ẩn / không tồn tại → cùng 1 câu (không lộ bài)
    const congKhai = await baiCongKhaiTonTai(duLieu.maBai);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);

    const ketQua = await themBinhLuan(kiemTra.nguoiDung.id, duLieu.maBai, duLieu.noiDung);
    if (ketQua.loi) {
      const { code, message } = ketQua.loi;
      // Gửi trùng trong 1 phút: giữ câu của trigger. doiLoiDatabase chỉ biết BR16 nên phải tự đổi ở đây.
      if (code === "P0001" && message.includes("BR32")) return traVeLoi(409, "DUPLICATE", message);
      if (code === "23503") return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI); // bài vừa bị xóa
      return doiLoiDatabase(ketQua.loi);
    }
    guiTinHieu("binh_luan", { loai: "bai", ma: ketQua.binhLuan.article_id });
    return traVeDuLieu(ketQua.binhLuan, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** GET /api/me/comments?status&page&limit → { data, meta }. Chỉ bình luận của người gọi. */
export async function layDanhSachBinhLuanCuaToi(request: NextRequest): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const thamSo = request.nextUrl.searchParams;
    const trangThai = (thamSo.get("status") || null) as TrangThaiBinhLuan | null;
    if (trangThai !== null && !TRANG_THAI_BINH_LUAN.includes(trangThai)) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_TRANG_THAI);
    }
    const phanTrang = docPhanTrang(thamSo);
    if ("loi" in phanTrang) return phanTrang.loi;

    const ketQua = await layBinhLuanCuaToi(kiemTra.nguoiDung.id, trangThai, phanTrang.tu, phanTrang.den);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
