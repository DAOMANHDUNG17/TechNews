import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { layBaiAdminTheoId } from "@/backend/moduleB/quan-ly-bai/truy-van";
import type { AdminArticle, TrangThaiBai } from "@/shared/kieu-du-lieu";

// Truy vấn database cho đổi trạng thái bài (B06). Không có logic HTTP ở đây.
// Chỉ ghi status + updated_by. published_at do trigger check_article_status đặt/giữ (BR04);
// luồng BR02 và "danh mục phải đang hiện khi xuất bản" (BR03) cũng do trigger chặn lần cuối.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/**
 * Đổi trạng thái bài + updated_by = người gọi (BR18). Trả AdminArticle đủ cột (đọc lại bằng
 * layBaiAdminTheoId của W15 để cùng khuôn với GET /api/admin/articles/:id). Không có dòng → { bai: null }.
 */
export async function doiTrangThaiBai(
  id: number,
  trangThaiMoi: TrangThaiBai,
  maNguoiDung: string,
): Promise<KetQua<{ bai: AdminArticle | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("articles")
    .update({ status: trangThaiMoi, updated_by: maNguoiDung })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { loi: error };
  if (!data) return { loi: null, bai: null };
  return layBaiAdminTheoId(id);
}
