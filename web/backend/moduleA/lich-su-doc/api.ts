import "server-only";
import type { NextRequest } from "next/server";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { yeuCauDangNhap } from "@/backend/shared/xac-thuc";
import { tinhChuoiNgay } from "@/backend/moduleA/lich-su-doc/chuoi-ngay";
import {
  baiCongKhaiTonTai,
  ghiLuotDoc,
  layBaiDaDocCongKhai,
  layCacNgayDoc,
  xoaLichSuDoc,
} from "@/backend/moduleA/lich-su-doc/truy-van";
import { ngayVietNam } from "@/backend/moduleA/ngay-viet-nam";

// API Lịch sử đọc + Chuỗi ngày đọc (GĐ2-LS, R19, R20) — cho App Android. Cần đăng nhập; tài khoản khóa → 403 (BR12).
//   POST   /api/me/history               { article_id } → ghi 1 lượt đọc, mỗi bài mỗi ngày 1 dòng (BR24)
//   GET    /api/me/history?page&limit    bài đã đọc còn công khai, mỗi bài 1 lần, đọc gần nhất trước
//   DELETE /api/me/history               xóa hết lịch sử của mình → chuỗi ngày cũng về 0 (BR25)
//   GET    /api/me/reading-streak        chuỗi hiện tại, kỷ lục, hôm nay đã đọc chưa, tổng số ngày (BR23)
// user_id luôn lấy từ token, không nhận từ body/query (BR34). Ngày đọc tính theo giờ Việt Nam.

const LOI_MA_SAI = "Mã bài viết không hợp lệ";
const LOI_KHONG_THAY_BAI = "Không tìm thấy bài viết";

/** POST /api/me/history — body { article_id } → 200 { article_id, read_on, read_at } (lần đầu và lần sau như nhau). */
export async function ghiLichSuDoc(request: Request): Promise<Response> {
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

    // Nháp / ẩn / danh mục ẩn / không tồn tại → cùng 1 câu (không lộ bài có tồn tại)
    const congKhai = await baiCongKhaiTonTai(maBai);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);

    // read_on và read_at lấy từ cùng 1 thời điểm để không lệch nhau lúc nửa đêm
    const bayGio = new Date();
    const ketQua = await ghiLuotDoc(kiemTra.nguoiDung.id, maBai, ngayVietNam(bayGio), bayGio);
    if (ketQua.loi) {
      // 23503: bài vừa bị xóa ngay sau bước kiểm tra ở trên
      if (ketQua.loi.code === "23503") return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BAI);
      return doiLoiDatabase(ketQua.loi);
    }
    return traVeDuLieu(ketQua.luotDoc);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** GET /api/me/history?page&limit → { data: (ArticleCard + last_read_at)[], meta }. */
export async function layLichSuDoc(request: NextRequest): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const phanTrang = docPhanTrang(request.nextUrl.searchParams);
    if ("loi" in phanTrang) return phanTrang.loi;

    const ketQua = await layBaiDaDocCongKhai(kiemTra.nguoiDung.id);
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

/** DELETE /api/me/history → 204, kể cả khi đang trống. */
export async function xoaToanBoLichSuDoc(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const ketQua = await xoaLichSuDoc(kiemTra.nguoiDung.id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDuLieu(null, 204);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** GET /api/me/reading-streak → { current_streak, longest_streak, read_today, total_days }. */
export async function layChuoiNgayDoc(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const ketQua = await layCacNgayDoc(kiemTra.nguoiDung.id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDuLieu(tinhChuoiNgay(ketQua.cacNgay, ngayVietNam()));
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
