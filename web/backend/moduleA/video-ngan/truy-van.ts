import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { AdminShortVideo, ShortVideo } from "@/shared/kieu-du-lieu";

// Truy vấn database cho Video ngắn (database/12_video_ngan.sql). Không có logic HTTP ở đây.
// Đọc qua view short_video_list (kèm like_count, comment_count); ghi vào bảng short_videos.
// View chỉ cấp quyền cho service_role nên luôn dùng client quản trị.

/** Lỗi database trả về cho api.ts tự đổi sang mã HTTP. */
type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** App nhận đủ danh sách 1 lần (tự đảo thứ tự), Admin xem tối đa 1000 video. */
const SO_VIDEO_CONG_KHAI = 200;
const SO_VIDEO_ADMIN = 1000;

const COT_CONG_KHAI = "id, youtube_id, title, channel_name, created_at, like_count, comment_count";
const COT_ADMIN = `${COT_CONG_KHAI}, is_visible, updated_at`;
/** Cột đọc lại sau khi thêm vào bảng short_videos (bảng không có like_count, comment_count). */
const COT_BANG = "id, youtube_id, title, channel_name, created_at, is_visible, updated_at";

export type VideoMoi = { youtube_id: string; title: string; channel_name: string; created_by: string };

/** Các cột được đổi bằng PATCH (không có youtube_id, channel_name). */
export type ThayDoiVideo = Partial<{ title: string; is_visible: boolean }>;

/** Video đang hiện, mới nhất trước (created_at giảm rồi id giảm), tối đa 200. Chưa có liked: api.ts gắn sau. */
export async function layVideoCongKhai(): Promise<KetQua<{ danhSach: Omit<ShortVideo, "liked">[] }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_video_list")
    .select(COT_CONG_KHAI)
    .eq("is_visible", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(SO_VIDEO_CONG_KHAI);
  if (error) return { loi: error };
  return { loi: null, danhSach: (data ?? []) as Omit<ShortVideo, "liked">[] };
}

/** Mọi video (cả đang ẩn), cùng thứ tự, tối đa 1000. */
export async function layTatCaVideo(): Promise<KetQua<{ danhSach: AdminShortVideo[] }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_video_list")
    .select(COT_ADMIN)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(SO_VIDEO_ADMIN);
  if (error) return { loi: error };
  return { loi: null, danhSach: (data ?? []) as AdminShortVideo[] };
}

/** 1 video theo id (cả đang ẩn) + like_count, comment_count. Không có → video: null. */
export async function layVideoTheoId(id: number): Promise<KetQua<{ video: AdminShortVideo | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("short_video_list")
    .select(COT_ADMIN)
    .eq("id", id)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, video: (data as AdminShortVideo | null) ?? null };
}

/** Thêm video. Video mới chưa có tim, bình luận nên like_count, comment_count = 0. Trùng youtube_id → lỗi 23505. */
export async function themVideo(moi: VideoMoi): Promise<KetQua<{ video: AdminShortVideo }>> {
  const { data, error } = await taoSupabaseQuanTri().from("short_videos").insert(moi).select(COT_BANG).single();
  if (error) return { loi: error };
  return { loi: null, video: { ...(data as Omit<AdminShortVideo, "like_count" | "comment_count">), like_count: 0, comment_count: 0 } };
}

/** Sửa tiêu đề / ẩn, hiện. Không có id → daSua: false. */
export async function suaVideo(id: number, thayDoi: ThayDoiVideo): Promise<KetQua<{ daSua: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri().from("short_videos").update(thayDoi).eq("id", id).select("id");
  if (error) return { loi: error };
  return { loi: null, daSua: (data ?? []).length > 0 };
}

/** Xóa video (tim, bình luận của video tự xóa theo, on delete cascade). Không có id → daXoa: false. */
export async function xoaVideo(id: number): Promise<KetQua<{ daXoa: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri().from("short_videos").delete().eq("id", id).select("id");
  if (error) return { loi: error };
  return { loi: null, daXoa: (data ?? []).length > 0 };
}
