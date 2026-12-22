import "server-only";
import { nemLoiDichVuNgoai } from "@/backend/shared/goi-ngoai";

// Đọc link YouTube và hỏi tiêu đề, tên kênh qua oEmbed (không cần key). Máy chủ KHÔNG tải, KHÔNG lưu file video.
// Tự fetch ở đây (không dùng layJsonNgoai) vì cần phân biệt 400/401/403/404 (video không dùng được → 400)
// với lỗi khác của YouTube (→ 502).

/** Chỉ nhận các host này (so đúng cả chuỗi, nên "youtube.com.evil.com" bị từ chối). */
const HOST_HOP_LE = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"]);
/** Mã video YouTube: 11 ký tự chữ, số, "_", "-" (khớp CHECK short_videos_youtube_id_format). */
const MAU_MA_VIDEO = /^[A-Za-z0-9_-]{11}$/;
/** Mã HTTP oEmbed trả khi video không tồn tại, riêng tư hoặc không cho nhúng. */
const MA_VIDEO_KHONG_DUNG_DUOC = new Set([400, 401, 403, 404]);
const THOI_GIAN_CHO_MS = 8000;

/**
 * Hàm thuần: lấy mã video từ link YouTube, sai → null. Chỉ https và 4 host trên. Nhận các dạng:
 *   https://www.youtube.com/shorts/<mã>   https://www.youtube.com/watch?v=<mã>
 *   https://www.youtube.com/embed/<mã>    https://youtu.be/<mã>
 * Bỏ qua tham số thừa (?si=..., &t=...) và dấu "/" cuối.
 */
export function docMaVideo(url: unknown): string | null {
  if (typeof url !== "string") return null;
  let link: URL;
  try {
    link = new URL(url.trim());
  } catch {
    return null;
  }
  if (link.protocol !== "https:" || link.port !== "" || link.username !== "" || link.password !== "") return null;
  const host = link.hostname.toLowerCase();
  if (!HOST_HOP_LE.has(host)) return null;

  const cacPhan = link.pathname.split("/").filter((phan) => phan !== "");
  let ma: string | null = null;
  if (host === "youtu.be") {
    if (cacPhan.length === 1) ma = cacPhan[0];
  } else if (cacPhan.length === 2 && (cacPhan[0] === "shorts" || cacPhan[0] === "embed")) {
    ma = cacPhan[1];
  } else if (cacPhan.length === 1 && cacPhan[0] === "watch") {
    ma = link.searchParams.get("v");
  }
  return ma !== null && MAU_MA_VIDEO.test(ma) ? ma : null;
}

/** Thông tin oEmbed đã kiểm tra: chuỗi NFC, bỏ khoảng trắng hai đầu, khác rỗng. */
export type ThongTinVideo = { tieuDe: string; tenKenh: string };

/** dungDuoc: false = YouTube trả 400/401/403/404 (video không tồn tại, riêng tư hoặc không cho nhúng). */
export type KetQuaOEmbed = { dungDuoc: true; thongTin: ThongTinVideo } | { dungDuoc: false };

function docChuoi(giaTri: unknown): string {
  return typeof giaTri === "string" ? giaTri.normalize("NFC").trim() : "";
}

/**
 * Hỏi oEmbed của YouTube cho 1 mã video ĐÃ kiểm tra bằng docMaVideo. URL tự ghép từ mã,
 * không gọi thẳng link Admin gửi. Lỗi mạng, quá 8 giây, HTTP khác, JSON sai dạng → ném LoiDichVuNgoai (502).
 */
export async function hoiOEmbed(maVideo: string): Promise<KetQuaOEmbed> {
  const url =
    "https://www.youtube.com/oembed?format=json&url=" +
    encodeURIComponent(`https://www.youtube.com/watch?v=${maVideo}`);

  let phanHoi: Response;
  try {
    phanHoi = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(THOI_GIAN_CHO_MS) });
  } catch (loi) {
    return nemLoiDichVuNgoai(`Không gọi được YouTube oEmbed (video ${maVideo})`, loi);
  }
  if (MA_VIDEO_KHONG_DUNG_DUOC.has(phanHoi.status)) return { dungDuoc: false };
  if (phanHoi.status !== 200) return nemLoiDichVuNgoai(`YouTube oEmbed trả HTTP ${phanHoi.status} (video ${maVideo})`);

  let json: unknown;
  try {
    json = await phanHoi.json();
  } catch (loi) {
    return nemLoiDichVuNgoai(`YouTube oEmbed không trả JSON hợp lệ (video ${maVideo})`, loi);
  }
  const duLieu = typeof json === "object" && json !== null ? (json as Record<string, unknown>) : {};
  const tieuDe = docChuoi(duLieu.title);
  const tenKenh = docChuoi(duLieu.author_name);
  if (!tieuDe || !tenKenh) return nemLoiDichVuNgoai(`YouTube oEmbed thiếu title / author_name (video ${maVideo})`);
  return { dungDuoc: true, thongTin: { tieuDe, tenKenh } };
}
