import "server-only";
import type { NextRequest } from "next/server";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { yeuCauAdmin, yeuCauDangNhap } from "@/backend/shared/xac-thuc";
import { guiTinHieu } from "@/backend/shared/tin-hieu";
import {
  demTim,
  layBinhLuanAdmin,
  layBinhLuanCongKhai,
  layTrangThaiBinhLuanVideo,
  suaTrangThaiBinhLuanVideo,
  themBinhLuanVideo,
  themTim,
  videoCongKhaiTonTai,
  videoTonTai,
  xoaTim,
  type TrangThaiBinhLuanVideo,
} from "@/backend/moduleA/tuong-tac-video/truy-van";

// API Tim và Bình luận video ngắn (VIDEO-BE2). Viết theo khuôn moduleB/thich-bai và moduleC/binh-luan.
//   POST   /api/me/video-likes                     { video_id } → 201 { like_count, liked: true }; đã tim → 409
//   DELETE /api/me/video-likes/:videoId            200 { like_count, liked: false }; chưa tim → 404 (được cả khi video đang ẩn)
//   GET    /api/videos/:id/comments?page&limit     công khai, chỉ bình luận đang hiện, không có email
//   POST   /api/me/video-comments                  { video_id, content } → 201; có từ cấm thì database tự ẩn
//   GET    /api/admin/videos/:id/comments          Admin — mọi trạng thái + người viết + từ cấm đã khớp
//   PATCH  /api/admin/video-comments/:id/status    Admin — { status: "approved" | "hidden" }
// user_id luôn lấy từ token, không nhận từ body/query. Video ẩn / không tồn tại → 404 (trừ bỏ tim và API Admin).

const DO_DAI_TOI_DA = 500;

const LOI_BODY = "Dữ liệu gửi lên không hợp lệ";
const LOI_MA_VIDEO = "Mã video không hợp lệ";
const LOI_MA_BINH_LUAN = "Mã bình luận không hợp lệ";
const LOI_KHONG_THAY_VIDEO = "Không tìm thấy video";
const LOI_KHONG_THAY_BINH_LUAN = "Không tìm thấy bình luận";
const LOI_DA_TIM = "Bạn đã thích video này";
const LOI_CHUA_TIM = "Bạn chưa thích video này";
const LOI_NOI_DUNG_TRONG = "Vui lòng nhập nội dung bình luận";
const LOI_NOI_DUNG_DAI = `Bình luận tối đa ${DO_DAI_TOI_DA} ký tự`;
const LOI_TRANG_THAI_MOI = "Trạng thái chỉ nhận approved hoặc hidden";

const NHAN_TRANG_THAI: Record<TrangThaiBinhLuanVideo, string> = { approved: "Đang hiện", hidden: "Đã ẩn" };

/** Đọc body JSON dạng object. Sai → null. */
async function docBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Số nguyên dương kiểu number trong JSON (không nhận chuỗi "1"). */
function docMaVideoTrongBody(giaTri: unknown): number | null {
  return typeof giaTri === "number" && Number.isSafeInteger(giaTri) && giaTri > 0 ? giaTri : null;
}

/** Đếm lại sau khi ghi để App luôn nhận số mới nhất. */
async function traVeTim(maVideo: number, daTim: boolean, maHttp = 200): Promise<Response> {
  const dem = await demTim(maVideo);
  if (dem.loi) return doiLoiDatabase(dem.loi);
  return traVeDuLieu({ like_count: dem.soTim, liked: daTim }, maHttp);
}

// ---------------------------------------------------------------- /api/me/video-likes

/** POST /api/me/video-likes — body { video_id } → 201 { like_count, liked: true }. */
export async function timVideo(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const body = await docBody(request);
    const maVideo = docMaVideoTrongBody(body?.video_id);
    if (maVideo === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_VIDEO);

    const congKhai = await videoCongKhaiTonTai(maVideo);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_VIDEO);

    const { loi } = await themTim(kiemTra.nguoiDung.id, maVideo);
    if (loi) {
      if (loi.code === "23505") return traVeLoi(409, "DUPLICATE", LOI_DA_TIM);
      if (loi.code === "23503") return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_VIDEO); // video vừa bị xóa
      return doiLoiDatabase(loi);
    }
    guiTinHieu("tim", { loai: "video", ma: maVideo });
    return await traVeTim(maVideo, true, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** DELETE /api/me/video-likes/:videoId → 200 { like_count, liked: false }. Không cần video còn hiện. */
export async function boTimVideo(
  request: Request,
  { params }: { params: Promise<{ videoId: string }> },
): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maVideo = docMaSo((await params).videoId);
    if (maVideo === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_VIDEO);

    const ketQua = await xoaTim(kiemTra.nguoiDung.id, maVideo);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.daXoa) return traVeLoi(404, "NOT_FOUND", LOI_CHUA_TIM);
    guiTinHieu("tim", { loai: "video", ma: maVideo });
    return await traVeTim(maVideo, false);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/videos/[id]/comments

/** GET /api/videos/:id/comments?page&limit → { data: [{ id, content, author_name, created_at }], meta }. */
export async function layBinhLuanVideo(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const maVideo = docMaSo((await params).id);
    if (maVideo === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_VIDEO);

    const phanTrang = docPhanTrang(request.nextUrl.searchParams);
    if ("loi" in phanTrang) return phanTrang.loi;

    const congKhai = await videoCongKhaiTonTai(maVideo);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_VIDEO);

    const ketQua = await layBinhLuanCongKhai(maVideo, phanTrang.tu, phanTrang.den);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/me/video-comments

/**
 * POST /api/me/video-comments — body { video_id, content } → 201 { id, video_id, content, status, created_at }.
 * status do database quyết định: "approved" hoặc "hidden" (có từ cấm). Không trả từ đã khớp cho người viết.
 */
export async function guiBinhLuanVideo(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const body = await docBody(request);
    if (body === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);

    // Chỉ đọc video_id, content; trường khác (status, user_id…) bỏ qua. Nhiều ô sai → nối câu bằng ". ".
    const cacLoi: string[] = [];
    const maVideo = docMaVideoTrongBody(body.video_id);
    if (maVideo === null) cacLoi.push(LOI_MA_VIDEO);
    const noiDung = typeof body.content === "string" ? body.content.normalize("NFC").trim() : "";
    if (noiDung === "") cacLoi.push(LOI_NOI_DUNG_TRONG);
    // Đếm theo ký tự Unicode cho khớp char_length của Postgres (emoji không bị tính 2)
    else if ([...noiDung].length > DO_DAI_TOI_DA) cacLoi.push(LOI_NOI_DUNG_DAI);
    if (maVideo === null || cacLoi.length > 0) return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));

    const congKhai = await videoCongKhaiTonTai(maVideo);
    if (congKhai.loi) return doiLoiDatabase(congKhai.loi);
    if (!congKhai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_VIDEO);

    const ketQua = await themBinhLuanVideo(kiemTra.nguoiDung.id, maVideo, noiDung);
    if (ketQua.loi) {
      const { code, message } = ketQua.loi;
      // Gửi trùng trong 1 phút: giữ câu của trigger. doiLoiDatabase không biết BR32 nên phải tự đổi ở đây.
      if (code === "P0001" && message.includes("BR32")) return traVeLoi(409, "DUPLICATE", message);
      if (code === "23503") return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_VIDEO); // video vừa bị xóa
      return doiLoiDatabase(ketQua.loi);
    }
    guiTinHieu("binh_luan", { loai: "video", ma: ketQua.binhLuan.video_id });
    return traVeDuLieu(ketQua.binhLuan, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/videos/[id]/comments

/** GET /api/admin/videos/:id/comments?page&limit → { data: AdminShortVideoComment[], meta }. Cả video đang ẩn. */
export async function layBinhLuanVideoAdmin(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maVideo = docMaSo((await params).id);
    if (maVideo === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_VIDEO);

    const phanTrang = docPhanTrang(request.nextUrl.searchParams);
    if ("loi" in phanTrang) return phanTrang.loi;

    const tonTai = await videoTonTai(maVideo);
    if (tonTai.loi) return doiLoiDatabase(tonTai.loi);
    if (!tonTai.tonTai) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_VIDEO);

    const ketQua = await layBinhLuanAdmin(maVideo, phanTrang.tu, phanTrang.den);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/video-comments/[id]/status

/** PATCH /api/admin/video-comments/:id/status — body { status } → 200 bình luận sau khi đổi. */
export async function doiTrangThaiBinhLuanVideoAdmin(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maBinhLuan = docMaSo((await params).id);
    if (maBinhLuan === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_BINH_LUAN);

    const body = await docBody(request);
    if (body === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    const trangThaiMoi = body.status;
    if (trangThaiMoi !== "approved" && trangThaiMoi !== "hidden") {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_TRANG_THAI_MOI);
    }

    const hienTai = await layTrangThaiBinhLuanVideo(maBinhLuan);
    if (hienTai.loi) return doiLoiDatabase(hienTai.loi);
    if (hienTai.trangThai === null) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BINH_LUAN);
    if (hienTai.trangThai === trangThaiMoi) return traVeTrungTrangThai(hienTai.trangThai);

    const ketQua = await suaTrangThaiBinhLuanVideo(maBinhLuan, hienTai.trangThai, trangThaiMoi);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (ketQua.binhLuan) {
      guiTinHieu("binh_luan", { loai: "video", ma: ketQua.binhLuan.video_id });
      return traVeDuLieu(ketQua.binhLuan);
    }

    // Admin khác vừa đổi trạng thái (hoặc bình luận vừa bị xóa theo video / tài khoản) → báo trạng thái mới nhất
    const moiNhat = await layTrangThaiBinhLuanVideo(maBinhLuan);
    if (moiNhat.loi) return doiLoiDatabase(moiNhat.loi);
    if (moiNhat.trangThai === null) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY_BINH_LUAN);
    return traVeTrungTrangThai(moiNhat.trangThai);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

function traVeTrungTrangThai(trangThai: TrangThaiBinhLuanVideo): Response {
  return traVeLoi(409, "INVALID_STATE", `Bình luận đã ở trạng thái ${NHAN_TRANG_THAI[trangThai]}`);
}
