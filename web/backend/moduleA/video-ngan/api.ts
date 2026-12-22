import "server-only";
import { doiLoiDatabase, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { LoiDichVuNgoai, traVeLoiDichVuNgoai } from "@/backend/shared/goi-ngoai";
import { layNguoiDung, yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { docMaVideo, hoiOEmbed } from "@/backend/moduleA/video-ngan/youtube";
import {
  layTatCaVideo,
  layVideoCongKhai,
  layVideoTheoId,
  suaVideo,
  themVideo,
  xoaVideo,
  type ThayDoiVideo,
} from "@/backend/moduleA/video-ngan/truy-van";
import { layVideoDaTim } from "@/backend/moduleA/tuong-tac-video/truy-van";

// API Video ngắn (VIDEO-BE1). Admin dán link YouTube; máy chủ chỉ giữ mã video, tiêu đề, tên kênh.
//   GET    /api/videos              công khai, cho App
//   GET    /api/admin/videos        Admin — mọi video
//   POST   /api/admin/videos        Admin — thêm từ link
//   PATCH  /api/admin/videos/[id]   Admin — sửa tiêu đề, ẩn/hiện
//   DELETE /api/admin/videos/[id]   Admin
// API Admin gọi yeuCauAdmin ĐẦU TIÊN (401 / 403), trước khi đọc body. Tim và bình luận video: tuong-tac-video/.

/** Khớp CHECK short_videos_title_len / short_videos_channel_len. */
const TIEU_DE_TOI_DA = 200;
const TEN_KENH_TOI_DA = 100;

const LOI_LINK = "Link phải là video YouTube, vd. https://www.youtube.com/shorts/...";
const LOI_VIDEO_KHONG_DUNG_DUOC = "Video không tồn tại, ở chế độ riêng tư hoặc không cho nhúng";
const LOI_TRUNG = "Video này đã có trong danh sách";
const LOI_KHONG_THAY = "Không tìm thấy video";
const LOI_MA_SAI = "Mã video không hợp lệ";

type ThamSoDuongDan = { params: Promise<{ id: string }> };

// ---------------------------------------------------------------- kiểm tra dữ liệu gửi lên

/** Đọc body JSON dạng object. Sai → { loi } (400). */
async function docBodyObject(request: Request, moTa: string): Promise<{ body: Record<string, unknown> } | { loi: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON hợp lệ") };
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", `Dữ liệu gửi lên phải là JSON dạng ${moTa}`) };
  }
  return { body: body as Record<string, unknown> };
}

/** Kết quả kiểm tra 1 ô: giá trị đã chuẩn hóa, hoặc câu lỗi. */
type KiemTra<T> = { giaTri: T } | { loi: string };

/** Đếm theo ký tự (code point), không theo đơn vị UTF-16 — khớp char_length của Postgres. */
function doDai(chuoi: string): number {
  return Array.from(chuoi).length;
}

/** Cắt còn tối đa n ký tự rồi bỏ khoảng trắng cuối (dữ liệu từ YouTube có thể dài hơn giới hạn của bảng). */
function catChuoi(chuoi: string, n: number): string {
  return doDai(chuoi) <= n ? chuoi : Array.from(chuoi).slice(0, n).join("").trim();
}

/**
 * Tiêu đề Admin gửi: NFC, bỏ khoảng trắng hai đầu, tối đa 200 ký tự.
 * choPhepRong: POST cho gửi rỗng (→ null, dùng tiêu đề của YouTube); PATCH thì không.
 */
function kiemTraTieuDe(giaTri: unknown, choPhepRong: boolean): KiemTra<string | null> {
  if (giaTri === null && choPhepRong) return { giaTri: null };
  if (typeof giaTri !== "string") return { loi: "Tiêu đề phải là chuỗi ký tự" };
  const tieuDe = giaTri.normalize("NFC").trim();
  if (!tieuDe) return choPhepRong ? { giaTri: null } : { loi: "Vui lòng nhập tiêu đề" };
  if (doDai(tieuDe) > TIEU_DE_TOI_DA) return { loi: `Tiêu đề tối đa ${TIEU_DE_TOI_DA} ký tự` };
  return { giaTri: tieuDe };
}

/** Ẩn/hiện: chỉ true/false (không nhận chuỗi "false"). */
function kiemTraHienThi(giaTri: unknown): KiemTra<boolean> {
  if (typeof giaTri !== "boolean") return { loi: "Trạng thái hiển thị (is_visible) chỉ nhận true hoặc false" };
  return { giaTri };
}

// ---------------------------------------------------------------- /api/videos

/**
 * GET /api/videos → { data: ShortVideo[] } video đang hiện, mới nhất trước, tối đa 200, không phân trang.
 * Token không bắt buộc: token đúng → liked theo người gọi; không có / sai / hết hạn → coi như khách (liked = false).
 */
export async function layDanhSachVideo(request: Request): Promise<Response> {
  try {
    const [nguoiDung, ketQua] = await Promise.all([layNguoiDung(request), layVideoCongKhai()]);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);

    // Đọc 1 lần mọi tim của người gọi trong danh sách này (không đọc từng video)
    let daTim = new Set<number>();
    if (nguoiDung && ketQua.danhSach.length > 0) {
      const tim = await layVideoDaTim(nguoiDung.id, ketQua.danhSach.map((video) => Number(video.id)));
      if (tim.loi) return doiLoiDatabase(tim.loi);
      daTim = tim.cacMa;
    }
    return traVeDuLieu(ketQua.danhSach.map((video) => ({ ...video, liked: daTim.has(Number(video.id)) })));
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/videos

/** GET /api/admin/videos → { data: AdminShortVideo[] } mọi video (cả ẩn), cùng thứ tự, tối đa 1000. */
export async function layDanhSachVideoAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const ketQua = await layTatCaVideo();
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDuLieu(ketQua.danhSach);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * POST /api/admin/videos — body { url, title? } → 201 AdminShortVideo.
 * title trống → lấy tiêu đề của YouTube; channel_name luôn lấy từ YouTube (ghi nguồn, Admin không sửa).
 */
export async function themVideoAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const doc = await docBodyObject(request, "{ url, title? }");
    if ("loi" in doc) return doc.loi;
    const body = doc.body;

    // Kiểm tra trước khi gọi YouTube
    const tieuDe = body.title === undefined ? { giaTri: null } : kiemTraTieuDe(body.title, true);
    if ("loi" in tieuDe) return traVeLoi(400, "VALIDATION_ERROR", tieuDe.loi);
    const maVideo = docMaVideo(body.url);
    if (maVideo === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_LINK);

    let oEmbed: Awaited<ReturnType<typeof hoiOEmbed>>;
    try {
      oEmbed = await hoiOEmbed(maVideo);
    } catch (loi) {
      if (loi instanceof LoiDichVuNgoai) return traVeLoiDichVuNgoai();
      throw loi;
    }
    if (!oEmbed.dungDuoc) return traVeLoi(400, "VALIDATION_ERROR", LOI_VIDEO_KHONG_DUNG_DUOC);

    const ketQua = await themVideo({
      youtube_id: maVideo,
      title: tieuDe.giaTri ?? catChuoi(oEmbed.thongTin.tieuDe, TIEU_DE_TOI_DA),
      channel_name: catChuoi(oEmbed.thongTin.tenKenh, TEN_KENH_TOI_DA),
      created_by: kiemTra.nguoiDung.id,
    });
    if (ketQua.loi) {
      if (ketQua.loi.code === "23505") return traVeLoi(409, "DUPLICATE", LOI_TRUNG);
      return doiLoiDatabase(ketQua.loi);
    }
    return traVeDuLieu(ketQua.video, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/videos/[id]

/** PATCH /api/admin/videos/[id] — body { title?, is_visible? } → AdminShortVideo (đọc lại từ view). */
export async function suaVideoAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const doc = await docBodyObject(request, "{ title?, is_visible? }");
    if ("loi" in doc) return doc.loi;
    const body = doc.body;

    // Chỉ lấy 2 trường được phép; trường lạ khác bị bỏ qua
    const cacLoi: string[] = [];
    const thayDoi: ThayDoiVideo = {};
    if ("url" in body || "youtube_id" in body) cacLoi.push("Không được đổi video, hãy xóa rồi thêm link mới");
    if ("channel_name" in body) cacLoi.push("Không được đổi tên kênh (lấy từ YouTube để ghi nguồn)");
    if (body.title !== undefined) {
      const tieuDe = kiemTraTieuDe(body.title, false);
      if ("loi" in tieuDe) cacLoi.push(tieuDe.loi);
      else if (tieuDe.giaTri !== null) thayDoi.title = tieuDe.giaTri;
    }
    if (body.is_visible !== undefined) {
      const hien = kiemTraHienThi(body.is_visible);
      if ("loi" in hien) cacLoi.push(hien.loi);
      else thayDoi.is_visible = hien.giaTri;
    }
    if (cacLoi.length > 0) return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    if (Object.keys(thayDoi).length === 0) {
      return traVeLoi(400, "VALIDATION_ERROR", "Không có thông tin nào để cập nhật");
    }

    const ketQua = await suaVideo(id, thayDoi);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.daSua) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);

    const docLai = await layVideoTheoId(id);
    if (docLai.loi) return doiLoiDatabase(docLai.loi);
    if (!docLai.video) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY); // vừa bị người khác xóa
    return traVeDuLieu(docLai.video);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** DELETE /api/admin/videos/[id] → 204 (tim, bình luận của video xóa theo). Không có → 404. */
export async function xoaVideoAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const ketQua = await xoaVideo(id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.daXoa) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    return traVeDuLieu(null, 204);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
