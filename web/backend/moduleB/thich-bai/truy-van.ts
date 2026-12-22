import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Truy vấn database cho Thích bài (GĐ2-LK). Không có logic HTTP ở đây.
// Client quản trị bỏ qua RLS → mọi câu đọc / ghi lượt thích của 1 người đều gắn user_id của người gọi (BR34).
// Riêng demLuotThich đếm của mọi người, vì số lượt thích ai cũng xem được (BR27).

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Số lượt thích của bài = số dòng article_likes (chỉ đếm, không tải dòng nào). */
export async function demLuotThich(maBai: number): Promise<KetQua<{ soLuot: number }>> {
  const { count, error } = await taoSupabaseQuanTri()
    .from("article_likes")
    .select("article_id", { count: "exact", head: true })
    .eq("article_id", maBai);
  if (error) return { loi: error };
  return { loi: null, soLuot: count ?? 0 };
}

/** Người này đã thích bài chưa. */
export async function daThichBai(maNguoiDung: string, maBai: number): Promise<KetQua<{ daThich: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("article_likes")
    .select("article_id")
    .eq("user_id", maNguoiDung)
    .eq("article_id", maBai)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, daThich: data !== null };
}

/**
 * Thêm lượt thích. Đã thích rồi → lỗi 23505 (khóa chính (user_id, article_id) — BR26);
 * api.ts dựa vào lỗi này thay vì đọc trước (bấm 2 lần cùng lúc vẫn chỉ 1 dòng).
 */
export async function themLuotThich(maNguoiDung: string, maBai: number): Promise<{ loi: PostgrestError | null }> {
  const { error } = await taoSupabaseQuanTri()
    .from("article_likes")
    .insert({ user_id: maNguoiDung, article_id: maBai });
  return { loi: error };
}

/** Xóa lượt thích của chính người gọi. daXoa = false khi chưa thích. */
export async function xoaLuotThich(maNguoiDung: string, maBai: number): Promise<KetQua<{ daXoa: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("article_likes")
    .delete()
    .eq("user_id", maNguoiDung)
    .eq("article_id", maBai)
    .select("article_id");
  if (error) return { loi: error };
  return { loi: null, daXoa: (data ?? []).length > 0 };
}
