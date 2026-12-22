import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Truy vấn database cho thống kê (A09). Không có logic HTTP ở đây.
// View admin_stats (1 dòng, 6 số đếm) chỉ máy chủ đọc được (02_rls.sql đã revoke khỏi anon/authenticated)
// → dùng client quản trị. Số liệu theo danh mục lấy ở danh-muc/truy-van.ts (layTatCaDanhMuc).

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** 6 số tổng; count(*) của Postgres là bigint → đổi sang number. */
export type SoLieuTong = {
  total_articles: number;
  published_articles: number;
  draft_articles: number;
  hidden_articles: number;
  total_categories: number;
  open_feedback: number;
};

const COT_TONG = [
  "total_articles",
  "published_articles",
  "draft_articles",
  "hidden_articles",
  "total_categories",
  "open_feedback",
] as const;

/** Đọc view admin_stats (1 câu truy vấn). */
export async function laySoLieuTong(): Promise<KetQua<{ soLieu: SoLieuTong }>> {
  const { data, error } = await taoSupabaseQuanTri().from("admin_stats").select(COT_TONG.join(", ")).single();
  if (error) return { loi: error };
  const dong = data as unknown as Record<(typeof COT_TONG)[number], number | string>;
  const soLieu = Object.fromEntries(COT_TONG.map((cot) => [cot, Number(dong[cot])])) as SoLieuTong;
  return { loi: null, soLieu };
}
