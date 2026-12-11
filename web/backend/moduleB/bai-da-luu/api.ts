import "server-only";
import type { NextRequest } from "next/server";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { yeuCauDangNhap } from "@/backend/shared/xac-thuc";
import {
  baiCongKhaiTonTai,
  daLuuBai,
  layBaiDaLuuCongKhai,
  themBanLuu,
  xoaBanLuu,
} from "@/backend/moduleB/bai-da-luu/truy-van";
import type { TrangThaiLuu } from "@/shared/kieu-du-lieu";

// API bài đã lưu (B09) — cho App Android. Cần đăng nhập (student hoặc admin); tài khoản khóa → 403 (BR12).
//   GET    /api/me/favorites?page&limit     danh sách bài đã lưu còn công khai (BR10), lưu mới nhất trước
//   POST   /api/me/favorites                { article_id } → 201; đã lưu → 409 (BR09, TC04)
//   GET    /api/me/favorites/:articleId     { saved } — App tô biểu tượng lưu ở màn chi tiết
//   DELETE /api/me/favorites/:articleId     204
// user_id luôn lấy từ token, không nhận từ body/query (BR18).

const LOI_MA_SAI = "Mã bài viết không hợp lệ";
const LOI_KHONG_THAY_BAI = "Không tìm thấy bài viết";
const LOI_DA_LUU = "Bài viết đã có trong danh sách đã lưu";
const LOI_CHUA_LUU = "Bài viết chưa có trong danh sách đã lưu";

type ThamSoDuongDan = { params: Promise<{ articleId: string }> };

// ---------------------------------------------------------------- /api/me/favorites

/** GET /api/me/favorites?page&limit → { data: SavedArticle[], meta }. total chỉ đếm bài còn công khai. */
export async function layDanhSachBaiDaLuu(request: NextRequest): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const phanTrang = docPhanTrang(request.nextUrl.searchParams);
    if ("loi" in phanTrang) return phanTrang.loi;

    const ketQua = await layBaiDaLuuCongKhai(kiemTra.nguoiDung.id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);

    // page quá số trang → slice trả [] (total vẫn đúng)
    return traVeDanhSach(ketQua.danhSach.slice(phanTrang.tu, phanTrang.den + 1), {
      page: phanTrang.page,
      limit: phanTrang.limit,
      total: ketQua.danhSach.length,
    });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** POST /api/me/favorites — body { article_id } → 201 { article_id, saved_at }. */
export async function luuBai(request: Request): Promise<Response> {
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

    // Chỉ lưu bài còn công khai. Nháp / ẩn / danh mục ẩn / không tồn tại → cùng 1 câu (không lộ bài có tồn tại)
    const congKhai = await baiCongKhaiTonTai(maBai);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);

    const ketQua = await themBanLuu(kiemTra.nguoiDung.id, maBai);
    if (ketQua.loi) {
      if (ketQua.loi.code === "23505") return traVeLoi(409, "DUPLICATE", LOI_DA_LUU); // BR09
      if (ketQua.loi.code === "23503") return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);
      return doiLoiDatabase(ketQua.loi);
    }
    return traVeDuLieu(ketQua.ketQua, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/me/favorites/[articleId]

/** GET /api/me/favorites/:articleId → { saved: true | false }. Không cần bài còn công khai. */
export async function layTrangThaiLuu(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maBai = docMaSo((await params).articleId);
    if (maBai === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const ketQua = await daLuuBai(kiemTra.nguoiDung.id, maBai);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    const duLieu: TrangThaiLuu = { saved: ketQua.daLuu };
    return traVeDuLieu(duLieu);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** DELETE /api/me/favorites/:articleId → 204. Bỏ lưu được cả khi bài đang bị ẩn. */
export async function boLuuBai(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maBai = docMaSo((await params).articleId);
    if (maBai === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const ketQua = await xoaBanLuu(kiemTra.nguoiDung.id, maBai);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.daXoa) return traVeLoi(404, "NOT_FOUND", LOI_CHUA_LUU);
    return traVeDuLieu(null, 204);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
