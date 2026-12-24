import "server-only";
import type { NextRequest } from "next/server";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { chuanHoaTuKhoa } from "@/backend/shared/tim-kiem";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { guiTinHieu } from "@/backend/shared/tin-hieu";
import { TRANG_THAI_BINH_LUAN, type TrangThaiBinhLuan } from "@/backend/moduleC/binh-luan/truy-van";
import {
  layBangBinhLuan,
  layTrangThaiBinhLuan,
  suaTrangThaiBinhLuan,
} from "@/backend/moduleC/quan-ly-binh-luan/truy-van";

// API Admin quản lý bình luận (GĐ2-BL, R24). Chỉ Admin (BR17, BR34).
//   GET   /api/admin/comments?status&auto_hidden&article_id&q&page&limit   bình luận của mọi người, mới nhất trước
//   PATCH /api/admin/comments/:id/status                       { status: "approved" | "hidden" }
// Admin chỉ đổi trạng thái, không sửa nội dung, không xóa (BR31). Người duyệt lấy từ token.

/** Nhãn tiếng Việt (backend không import frontend). */
const NHAN_TRANG_THAI: Record<TrangThaiBinhLuan, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  hidden: "Đã ẩn",
};

const LOI_BODY = "Dữ liệu gửi lên không hợp lệ";
const LOI_LOC_TRANG_THAI = "Trạng thái chỉ nhận pending, approved hoặc hidden";
const LOI_LOC_TU_AN = "auto_hidden chỉ nhận true hoặc false";
const LOI_TRANG_THAI_MOI = "Trạng thái chỉ nhận approved hoặc hidden";
const LOI_MA_BAI = "Mã bài viết không hợp lệ";
const LOI_MA_BINH_LUAN = "Mã bình luận không hợp lệ";
const LOI_KHONG_THAY = "Không tìm thấy bình luận";

/** GET /api/admin/comments?status&auto_hidden&article_id&q&page&limit → { data: BinhLuanAdmin[], meta }. */
export async function layDanhSachBinhLuanAdmin(request: NextRequest): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const thamSo = request.nextUrl.searchParams;
    const trangThai = (thamSo.get("status") || null) as TrangThaiBinhLuan | null;
    if (trangThai !== null && !TRANG_THAI_BINH_LUAN.includes(trangThai)) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_LOC_TRANG_THAI);
    }
    const chuoiTuAn = thamSo.get("auto_hidden") || null;
    if (chuoiTuAn !== null && chuoiTuAn !== "true" && chuoiTuAn !== "false") {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_LOC_TU_AN);
    }
    const chuoiMaBai = thamSo.get("article_id") || null;
    const maBai = chuoiMaBai === null ? null : docMaSo(chuoiMaBai);
    if (chuoiMaBai !== null && maBai === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_BAI);

    const timKiem = chuanHoaTuKhoa(thamSo.get("q"));
    if ("loi" in timKiem) return timKiem.loi;
    const phanTrang = docPhanTrang(thamSo);
    if ("loi" in phanTrang) return phanTrang.loi;

    const ketQua = await layBangBinhLuan({
      trangThai,
      tuAn: chuoiTuAn === null ? null : chuoiTuAn === "true",
      maBai,
      tuKhoa: timKiem.tuKhoa,
      tu: phanTrang.tu,
      den: phanTrang.den,
    });
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** PATCH /api/admin/comments/:id/status — body { status } → 200 bình luận sau khi đổi. */
export async function doiTrangThaiBinhLuanAdmin(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maBinhLuan = docMaSo((await params).id);
    if (maBinhLuan === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_BINH_LUAN);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    const trangThaiMoi = (body as Record<string, unknown>).status;
    // Không quay lại Chờ duyệt (BR30) → pending cũng là sai
    if (trangThaiMoi !== "approved" && trangThaiMoi !== "hidden") {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_TRANG_THAI_MOI);
    }

    const hienTai = await layTrangThaiBinhLuan(maBinhLuan);
    if (hienTai.loi) return doiLoiDatabase(hienTai.loi);
    if (hienTai.trangThai === null) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    if (hienTai.trangThai === trangThaiMoi) return traVeTrungTrangThai(hienTai.trangThai);

    const ketQua = await suaTrangThaiBinhLuan(maBinhLuan, hienTai.trangThai, trangThaiMoi, kiemTra.nguoiDung.id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (ketQua.binhLuan) {
      guiTinHieu("binh_luan", { loai: "bai", ma: ketQua.binhLuan.article_id });
      return traVeDuLieu(ketQua.binhLuan);
    }

    // Admin khác vừa đổi trạng thái (hoặc bình luận vừa bị xóa theo bài / tài khoản) → báo trạng thái mới nhất
    const moiNhat = await layTrangThaiBinhLuan(maBinhLuan);
    if (moiNhat.loi) return doiLoiDatabase(moiNhat.loi);
    if (moiNhat.trangThai === null) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    return traVeTrungTrangThai(moiNhat.trangThai);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

function traVeTrungTrangThai(trangThai: TrangThaiBinhLuan): Response {
  return traVeLoi(409, "INVALID_STATE", `Bình luận đã ở trạng thái ${NHAN_TRANG_THAI[trangThai]}`);
}
