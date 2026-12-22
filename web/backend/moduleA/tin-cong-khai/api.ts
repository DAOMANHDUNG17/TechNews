import "server-only";
import type { NextRequest } from "next/server";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { chuanHoaTuKhoa } from "@/backend/shared/tim-kiem";
import { layBaiCongKhai, layDanhMucCongKhai } from "@/backend/moduleA/tin-cong-khai/truy-van";

// API tin tức công khai (A08) — không cần đăng nhập, dùng cho App Android (A01–A03).
// GET /api/categories, GET /api/articles. Chi tiết bài (GET /api/articles/:id) là W14 (moduleB).

/** GET /api/categories → { data: Category[] } danh mục đang hiển thị. */
export async function layDanhSachDanhMuc(): Promise<Response> {
  try {
    const ketQua = await layDanhMucCongKhai();
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDuLieu(ketQua.danhSach);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * GET /api/articles?category=<code>&q=<từ khóa>&page&limit → { data: ArticleCard[], meta }.
 * category không tồn tại hoặc đang ẩn → view public_articles không có bài nào → data: [], total: 0.
 */
export async function layDanhSachBai(request: NextRequest): Promise<Response> {
  try {
    const thamSo = request.nextUrl.searchParams;

    const phanTrang = docPhanTrang(thamSo);
    if ("loi" in phanTrang) return phanTrang.loi; // 400

    const timKiem = chuanHoaTuKhoa(thamSo.get("q"));
    if ("loi" in timKiem) return timKiem.loi; // 400

    const maDanhMuc = thamSo.get("category")?.trim() || null; // rỗng = không lọc

    const ketQua = await layBaiCongKhai({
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
