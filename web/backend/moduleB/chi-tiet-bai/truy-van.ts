import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { ArticleDetail } from "@/shared/kieu-du-lieu";

// Truy vấn database cho chi tiết bài công khai (B09). Không có logic HTTP ở đây.
// BR05: chỉ đọc view public_articles (đã lọc bài published + danh mục đang hiện).
// KHÔNG đọc thẳng bảng articles — nếu không, bài nháp/ẩn sẽ lộ ra App.

/** Đúng 13 trường ArticleDetail = 9 trường ArticleCard + content, student_note, source_name, source_url. */
const COT_ARTICLE_DETAIL =
  "id, title, image_url, summary, category_id, category_code, category_name, categories, published_at, " +
  "content, student_note, source_name, source_url";

/**
 * 1 bài công khai theo id. Bài nháp/ẩn/thuộc danh mục ẩn/không tồn tại đều không có trong view
 * → { bai: null } (api.ts trả 404, không phân biệt các trường hợp này).
 */
export async function layBaiCongKhaiTheoId(
  id: number,
): Promise<{ loi: null; bai: ArticleDetail | null } | { loi: PostgrestError }> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("public_articles")
    .select(COT_ARTICLE_DETAIL)
    .eq("id", id)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, bai: (data as unknown as ArticleDetail | null) ?? null };
}
