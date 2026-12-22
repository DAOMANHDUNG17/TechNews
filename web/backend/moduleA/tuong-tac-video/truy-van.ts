import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { AdminShortVideoComment, ShortVideoComment } from "@/shared/kieu-du-lieu";

// Truy vấn database cho Tim và Bình luận video ngắn (database/12_video_ngan.sql). Không có logic HTTP ở đây.
// Client quản trị bỏ qua RLS → đọc / ghi tim, bình luận của 1 người luôn gắn user_id của người gọi;
// truy vấn công khai luôn lọc status = 'approved'. Viết theo khuôn moduleB/thich-bai, moduleC/binh-luan (không import).

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** PostgREST báo trang vượt quá số dòng (HTTP 416). */
const MA_TRANG_VUOT_QUA = "PGRST103";

export type TrangThaiBinhLuanVideo = "approved" | "hidden";

/** Kết quả POST /api/me/video-comments. Không có blocked_word (không cho người viết biết từ đã khớp). */
export type BinhLuanVideoVuaGui = {
  id: number;
  video_id: number;
  content: string;
  status: TrangThaiBinhLuanVideo;
  created_at: string;
};

// ---------------------------------------------------------------- video

/** Video có tồn tại và đang hiện không (App chỉ tim / bình luận / xem bình luận của video đang hiện). */
export async function videoCongKhaiTonTai(maVideo: number): Promise<KetQua<{ tonTai: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_videos")
    .select("id")
    .eq("id", maVideo)
    .eq("is_visible", true)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, tonTai: data !== null };
}

/** Video có tồn tại không, kể cả đang ẩn (API Admin). */
export async function videoTonTai(maVideo: number): Promise<KetQua<{ tonTai: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri().from("short_videos").select("id").eq("id", maVideo).maybeSingle();
  if (error) return { loi: error };
  return { loi: null, tonTai: data !== null };
}

// ---------------------------------------------------------------- tim

/** Số tim của video = số dòng short_video_likes (chỉ đếm, không tải dòng nào). */
export async function demTim(maVideo: number): Promise<KetQua<{ soTim: number }>> {
  const { count, error } = await taoSupabaseQuanTri()
    .from("short_video_likes")
    .select("video_id", { count: "exact", head: true })
    .eq("video_id", maVideo);
  if (error) return { loi: error };
  return { loi: null, soTim: count ?? 0 };
}

/** Trong các video cacMaVideo, người này đã tim những video nào (1 câu truy vấn cho cả danh sách). */
export async function layVideoDaTim(maNguoiDung: string, cacMaVideo: number[]): Promise<KetQua<{ cacMa: Set<number> }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_video_likes")
    .select("video_id")
    .eq("user_id", maNguoiDung)
    .in("video_id", cacMaVideo);
  if (error) return { loi: error };
  return { loi: null, cacMa: new Set((data ?? []).map((dong) => Number(dong.video_id))) };
}

/** Thêm tim. Đã tim rồi → lỗi 23505 (khóa chính (user_id, video_id)); api.ts dựa vào lỗi này, không đọc trước. */
export async function themTim(maNguoiDung: string, maVideo: number): Promise<{ loi: PostgrestError | null }> {
  const { error } = await taoSupabaseQuanTri().from("short_video_likes").insert({ user_id: maNguoiDung, video_id: maVideo });
  return { loi: error };
}

/** Bỏ tim của chính người gọi. daXoa = false khi chưa tim. */
export async function xoaTim(maNguoiDung: string, maVideo: number): Promise<KetQua<{ daXoa: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_video_likes")
    .delete()
    .eq("user_id", maNguoiDung)
    .eq("video_id", maVideo)
    .select("video_id");
  if (error) return { loi: error };
  return { loi: null, daXoa: (data ?? []).length > 0 };
}

// ---------------------------------------------------------------- bình luận công khai

/** Bình luận đang hiện của 1 video, mới nhất trước. tong = số bình luận đang hiện. Chỉ đọc họ tên, không đọc email. */
export async function layBinhLuanCongKhai(
  maVideo: number,
  tu: number,
  den: number,
): Promise<KetQua<{ danhSach: ShortVideoComment[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();
  const { data, error, count } = await supabase
    .from("short_video_comments")
    .select("id, content, created_at, profiles!short_video_comments_user_id_fkey(full_name)", { count: "exact" })
    .eq("video_id", maVideo)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(tu, den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá → data: [] với total đúng. Lỗi 416 không kèm count → đếm lại cùng bộ lọc.
    const dem = await supabase
      .from("short_video_comments")
      .select("id", { count: "exact", head: true })
      .eq("video_id", maVideo)
      .eq("status", "approved");
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  const cacDong = data as unknown as {
    id: number;
    content: string;
    created_at: string;
    profiles: { full_name: string | null } | null;
  }[];
  const danhSach = cacDong.map((dong) => ({
    id: Number(dong.id),
    content: dong.content,
    author_name: dong.profiles?.full_name?.trim() || "Người dùng",
    created_at: dong.created_at,
  }));
  return { loi: null, danhSach, tong: count ?? 0 };
}

/**
 * Thêm bình luận với user_id của người gọi. Trigger check_video_comment so từ cấm rồi tự đặt status
 * ('approved' / 'hidden') → đọc lại status sau khi thêm, không tự đoán.
 * Gửi trùng nội dung trong 1 phút → P0001 có "BR32"; api.ts dựa vào lỗi này.
 */
export async function themBinhLuanVideo(
  maNguoiDung: string,
  maVideo: number,
  noiDung: string,
): Promise<KetQua<{ binhLuan: BinhLuanVideoVuaGui }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_video_comments")
    .insert({ user_id: maNguoiDung, video_id: maVideo, content: noiDung })
    .select("id, video_id, content, status, created_at")
    .single();
  if (error) return { loi: error };
  const dong = data as BinhLuanVideoVuaGui;
  return { loi: null, binhLuan: { ...dong, id: Number(dong.id), video_id: Number(dong.video_id) } };
}

// ---------------------------------------------------------------- bình luận ở trang Admin

const COT_ADMIN =
  "id, video_id, content, status, created_at, auto_hidden, blocked_word, " +
  "nguoi_viet:profiles!short_video_comments_user_id_fkey(email, full_name)";

type DongAdmin = Omit<AdminShortVideoComment, "user_email" | "user_full_name"> & {
  nguoi_viet: { email: string; full_name: string | null } | null;
};

function doiDongAdmin(dong: DongAdmin): AdminShortVideoComment {
  return {
    id: Number(dong.id),
    video_id: Number(dong.video_id),
    content: dong.content,
    status: dong.status,
    created_at: dong.created_at,
    user_email: dong.nguoi_viet?.email ?? "",
    user_full_name: dong.nguoi_viet?.full_name ?? "",
    auto_hidden: dong.auto_hidden,
    blocked_word: dong.blocked_word,
  };
}

/** Mọi bình luận (cả đã ẩn) của 1 video, mới nhất trước. */
export async function layBinhLuanAdmin(
  maVideo: number,
  tu: number,
  den: number,
): Promise<KetQua<{ danhSach: AdminShortVideoComment[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();
  const { data, error, count } = await supabase
    .from("short_video_comments")
    .select(COT_ADMIN, { count: "exact" })
    .eq("video_id", maVideo)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(tu, den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    const dem = await supabase
      .from("short_video_comments")
      .select("id", { count: "exact", head: true })
      .eq("video_id", maVideo);
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }
  return { loi: null, danhSach: (data as unknown as DongAdmin[]).map(doiDongAdmin), tong: count ?? 0 };
}

/** Trạng thái hiện tại của 1 bình luận video. Không có → trangThai: null. */
export async function layTrangThaiBinhLuanVideo(
  maBinhLuan: number,
): Promise<KetQua<{ trangThai: TrangThaiBinhLuanVideo | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_video_comments")
    .select("status")
    .eq("id", maBinhLuan)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, trangThai: (data?.status as TrangThaiBinhLuanVideo | undefined) ?? null };
}

/**
 * Đổi trạng thái, chỉ khi bình luận vẫn đang ở trangThaiCu (Admin khác vừa đổi → binhLuan: null).
 * Trigger tự đặt auto_hidden = false khi trạng thái đổi.
 */
export async function suaTrangThaiBinhLuanVideo(
  maBinhLuan: number,
  trangThaiCu: TrangThaiBinhLuanVideo,
  trangThaiMoi: TrangThaiBinhLuanVideo,
): Promise<KetQua<{ binhLuan: AdminShortVideoComment | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_video_comments")
    .update({ status: trangThaiMoi })
    .eq("id", maBinhLuan)
    .eq("status", trangThaiCu)
    .select(COT_ADMIN);
  if (error) return { loi: error };
  const cacDong = (data ?? []) as unknown as DongAdmin[];
  return { loi: null, binhLuan: cacDong.length > 0 ? doiDongAdmin(cacDong[0]) : null };
}
