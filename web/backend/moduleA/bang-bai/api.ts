import "server-only";
import type { NextRequest } from "next/server";
import { doiLoiDatabase, traVeDanhSach, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { chuanHoaTuKhoa } from "@/backend/shared/tim-kiem";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { layBangBaiAdmin } from "@/backend/moduleA/bang-bai/truy-van";
import type { TrangThaiBai } from "@/shared/kieu-du-lieu";

// API bảng bài viết Admin (A06) — chỉ Admin. Chỉ GET danh sách.
// Chi tiết / thêm / sửa / đổi trạng thái bài là của moduleB (W15, W17), cùng đường dẫn /api/admin/articles.

const CAC_TRANG_THAI: readonly TrangThaiBai[] = ["draft", "published", "hidden"];

function laTrangThai(giaTri: string): giaTri is TrangThaiBai {
  return (CAC_TRANG_THAI as readonly string[]).includes(giaTri);
}

/**
 * GET /api/admin/articles?status&category_id&q&page&limit → { data: AdminArticle[], meta }.
 * Không trả content. category_id không tồn tại → data: [], total: 0 (không 404).
 */
export async function layBangBaiAdminApi(request: NextRequest): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi; // 401, 403 FORBIDDEN, 403 ACCOUNT_LOCKED

    const thamSo = request.nextUrl.searchParams;

    const trangThaiGoc = thamSo.get("status")?.trim() || null; // không có / rỗng = mọi trạng thái
    if (trangThaiGoc !== null && !laTrangThai(trangThaiGoc)) {
      return traVeLoi(400, "VALIDATION_ERROR", "Trạng thái chỉ nhận draft, published hoặc hidden");
    }

    const danhMucGoc = thamSo.get("category_id")?.trim() || null; // không có / rỗng = mọi danh mục
    const maDanhMuc = danhMucGoc === null ? null : docMaSo(danhMucGoc);
    if (danhMucGoc !== null && maDanhMuc === null) {
      return traVeLoi(400, "VALIDATION_ERROR", "Mã danh mục không hợp lệ");
    }

    const timKiem = chuanHoaTuKhoa(thamSo.get("q"));
    if ("loi" in timKiem) return timKiem.loi; // 400

    const phanTrang = docPhanTrang(thamSo);
    if ("loi" in phanTrang) return phanTrang.loi; // 400

    const ketQua = await layBangBaiAdmin({
      trangThai: trangThaiGoc,
      maDanhMuc,
      tuKhoa: timKiem.tuKhoa,
      tu: phanTrang.tu,
      den: phanTrang.den,
    });
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);

    return traVeDanhSach(ketQua.danhSach, {
      page: phanTrang.page,
      limit: phanTrang.limit,
      total: ketQua.tong,
    });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
