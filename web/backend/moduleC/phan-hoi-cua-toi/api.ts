import "server-only";
import type { NextRequest } from "next/server";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { yeuCauDangNhap } from "@/backend/shared/xac-thuc";
import { guiTinHieu } from "@/backend/shared/tin-hieu";
import {
  baiCongKhaiTonTai,
  layPhanHoiCuaToi,
  layPhanHoiCuaToiTheoId,
  themPhanHoi,
  type PhanHoiGuiLen,
} from "@/backend/moduleC/phan-hoi-cua-toi/truy-van";
import type { LoaiPhanHoi, TrangThaiPhanHoi } from "@/shared/kieu-du-lieu";

// API "Phản hồi của tôi" (C09) — cho App Android. Cần đăng nhập (student hoặc admin); tài khoản khóa → 403 (BR12).
//   POST /api/me/feedback                     { type, title, content, article_id? } → 201 Feedback (status luôn new)
//   GET  /api/me/feedback?status&page&limit   phản hồi của chính mình, mới nhất trước
//   GET  /api/me/feedback/:id                 1 phản hồi của chính mình (kèm admin_reply nếu Admin đã trả lời)
// user_id luôn lấy từ token (BR18). Student không sửa/xóa phản hồi (BR15) → không có PATCH/DELETE.

const LOAI_HOP_LE: readonly LoaiPhanHoi[] = ["suggestion", "app_bug", "topic_request", "broken_link"];
const TRANG_THAI_HOP_LE: readonly TrangThaiPhanHoi[] = ["new", "in_progress", "resolved"];

const LOI_BODY = "Dữ liệu gửi lên không hợp lệ";
const LOI_LOAI = "Loại phản hồi chỉ nhận suggestion, app_bug, topic_request hoặc broken_link";
const LOI_TIEU_DE = "Tiêu đề phải từ 1 đến 150 ký tự";
const LOI_NOI_DUNG = "Nội dung phải từ 10 đến 2000 ký tự";
const LOI_MA_BAI = "Mã bài viết không hợp lệ";
const LOI_THIEU_BAI = "Báo link lỗi phải gắn với một bài viết";
const LOI_KHONG_THAY_BAI = "Không tìm thấy bài viết";
const LOI_TRANG_THAI = "Trạng thái chỉ nhận new, in_progress hoặc resolved";
const LOI_MA_PHAN_HOI = "Mã phản hồi không hợp lệ";
const LOI_KHONG_THAY_PHAN_HOI = "Không tìm thấy phản hồi";

type ThamSoDuongDan = { params: Promise<{ id: string }> };

/** Đếm theo ký tự Unicode (khớp char_length của Postgres), không theo đơn vị UTF-16. */
function doDai(chuoi: string): number {
  return [...chuoi].length;
}

/**
 * Kiểm tra body POST theo thứ tự, trả lỗi đầu tiên gặp. Chỉ đọc type, title, content, article_id;
 * trường khác (status, admin_reply, user_id…) bỏ qua. title/content trả về đã trim.
 */
function kiemTraBody(body: unknown): { duLieu: PhanHoiGuiLen } | { loi: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { loi: LOI_BODY };
  const { type, title, content, article_id } = body as Record<string, unknown>;

  if (typeof type !== "string" || !LOAI_HOP_LE.includes(type as LoaiPhanHoi)) return { loi: LOI_LOAI };

  if (typeof title !== "string") return { loi: LOI_TIEU_DE };
  const tieuDe = title.trim();
  if (doDai(tieuDe) < 1 || doDai(tieuDe) > 150) return { loi: LOI_TIEU_DE };

  if (typeof content !== "string") return { loi: LOI_NOI_DUNG };
  const noiDung = content.trim();
  if (doDai(noiDung) < 10 || doDai(noiDung) > 2000) return { loi: LOI_NOI_DUNG };

  let maBai: number | null = null;
  if (article_id !== undefined && article_id !== null) {
    // Số nguyên dương kiểu number trong JSON (không nhận chuỗi "1")
    if (typeof article_id !== "number" || !Number.isSafeInteger(article_id) || article_id <= 0) {
      return { loi: LOI_MA_BAI };
    }
    maBai = article_id;
  }
  if (type === "broken_link" && maBai === null) return { loi: LOI_THIEU_BAI }; // BR13

  return { duLieu: { type: type as LoaiPhanHoi, title: tieuDe, content: noiDung, article_id: maBai } };
}

// ---------------------------------------------------------------- /api/me/feedback

/** POST /api/me/feedback → 201 { data: Feedback }. Gửi trùng content trong 1 phút → 409 (BR16, câu của trigger). */
export async function guiPhanHoi(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    const ketQuaKiemTra = kiemTraBody(body);
    if ("loi" in ketQuaKiemTra) return traVeLoi(400, "VALIDATION_ERROR", ketQuaKiemTra.loi);
    const duLieu = ketQuaKiemTra.duLieu;

    // Có gắn bài (mọi type) → bài phải đang công khai; nháp / ẩn / không tồn tại → cùng 1 câu (không lộ bài)
    if (duLieu.article_id !== null) {
      const congKhai = await baiCongKhaiTonTai(duLieu.article_id);
      if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
      if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);
    }

    const ketQua = await themPhanHoi(kiemTra.nguoiDung.id, duLieu);
    if (ketQua.loi) {
      // Bài vừa bị xóa giữa 2 bước (hiếm) → như không tồn tại
      if (ketQua.loi.code === "23503") return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);
      return doiLoiDatabase(ketQua.loi); // P0001 BR16 → 409 giữ câu của trigger
    }
    guiTinHieu("phan_hoi", { ma: ketQua.phanHoi.id });
    return traVeDuLieu(ketQua.phanHoi, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** GET /api/me/feedback?status&page&limit → { data: Feedback[], meta }. Chỉ phản hồi của người gọi. */
export async function layDanhSachPhanHoiCuaToi(request: NextRequest): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const thamSo = request.nextUrl.searchParams;
    const status = thamSo.get("status");
    let trangThai: TrangThaiPhanHoi | null = null;
    if (status !== null && status !== "") {
      if (!TRANG_THAI_HOP_LE.includes(status as TrangThaiPhanHoi)) {
        return traVeLoi(400, "VALIDATION_ERROR", LOI_TRANG_THAI);
      }
      trangThai = status as TrangThaiPhanHoi;
    }

    const phanTrang = docPhanTrang(thamSo);
    if ("loi" in phanTrang) return phanTrang.loi;

    const ketQua = await layPhanHoiCuaToi(kiemTra.nguoiDung.id, trangThai, phanTrang.tu, phanTrang.den);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/me/feedback/[id]

/** GET /api/me/feedback/:id → { data: Feedback }. Của người khác → 404 cùng câu như không tồn tại (BR18). */
export async function layPhanHoiCuaToiChiTiet(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maPhanHoi = docMaSo((await params).id);
    if (maPhanHoi === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_PHAN_HOI);

    const ketQua = await layPhanHoiCuaToiTheoId(kiemTra.nguoiDung.id, maPhanHoi);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.phanHoi) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_PHAN_HOI);
    return traVeDuLieu(ketQua.phanHoi);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
