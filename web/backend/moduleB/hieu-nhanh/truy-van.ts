import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { QuickPoints } from "@/shared/kieu-du-lieu";

// Truy vấn database cho Hiểu nhanh (bảng article_quick_points — 13_hieu_nhanh.sql). Không có logic HTTP ở đây.
// Có dòng = Admin đã duyệt. Sửa bài sau khi duyệt → trigger mark_quick_points_outdated đặt is_outdated = true.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

const COT_QUICK_POINTS = "points, is_outdated, updated_at";

/** Phần của bài gửi cho AI. */
export type NoiDungBai = { title: string; summary: string | null; content: string | null };

/** Tiêu đề, mô tả, nội dung của bài ở mọi trạng thái. Không có → { bai: null }. */
export async function layNoiDungBai(maBai: number): Promise<KetQua<{ bai: NoiDungBai | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("articles")
    .select("title, summary, content")
    .eq("id", maBai)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, bai: data };
}

/** Bài có tồn tại không (mọi trạng thái). */
export async function baiTonTai(maBai: number): Promise<KetQua<{ tonTai: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri().from("articles").select("id").eq("id", maBai).maybeSingle();
  if (error) return { loi: error };
  return { loi: null, tonTai: data !== null };
}

/** 3 ý đã duyệt, kể cả bản đã cũ. Chưa có → { quickPoints: null }. */
export async function layQuickPoints(maBai: number): Promise<KetQua<{ quickPoints: QuickPoints | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("article_quick_points")
    .select(COT_QUICK_POINTS)
    .eq("article_id", maBai)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, quickPoints: data };
}

/** Lưu = duyệt: ghi đè bản cũ (nếu có) và bỏ dấu "đã cũ". Bài không tồn tại → lỗi 23503. */
export async function luuQuickPoints(
  maBai: number,
  points: string[],
  maNguoiDuyet: string,
): Promise<KetQua<{ quickPoints: QuickPoints }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("article_quick_points")
    .upsert({ article_id: maBai, points, is_outdated: false, approved_by: maNguoiDuyet }, { onConflict: "article_id" })
    .select(COT_QUICK_POINTS)
    .single();
  if (error) return { loi: error };
  return { loi: null, quickPoints: data };
}

/** Xóa 3 ý của bài. daXoa = false khi bài chưa có. */
export async function xoaQuickPoints(maBai: number): Promise<KetQua<{ daXoa: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("article_quick_points")
    .delete()
    .eq("article_id", maBai)
    .select("article_id");
  if (error) return { loi: error };
  return { loi: null, daXoa: data.length > 0 };
}
