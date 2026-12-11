import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { AdminArticle } from "@/shared/kieu-du-lieu";
import type { DuLieuBai } from "@/backend/moduleB/quan-ly-bai/kiem-tra";

// Truy vấn database cho quản lý bài Admin (B08). Không có logic HTTP ở đây.
// Đọc/ghi thẳng bảng articles (Admin thấy cả draft, hidden) — KHÔNG dùng view public_articles.

/** Lỗi database trả về cho api.ts tự đổi sang mã HTTP. */
type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Mọi cột articles (kể cả content) + tên danh mục qua khóa ngoại. */
const COT_BAI_ADMIN =
  "id, title, category_id, image_url, summary, content, student_note, source_name, source_url, status, " +
  "published_at, created_by, updated_by, created_at, updated_at, categories(name)";

/** Dòng Supabase trả về: tên danh mục nằm trong object categories: { name }. */
type DongBai = Omit<AdminArticle, "category_name"> & { categories: { name: string } | null };

/** categories: { name } → category_name (không để lại object categories). */
function doiDong(dong: unknown): AdminArticle {
  const { categories, ...bai } = dong as DongBai;
  return { ...bai, category_name: categories?.name ?? "" };
}

/** 1 bài theo id, mọi trạng thái. Không có → { bai: null }. */
export async function layBaiAdminTheoId(id: number): Promise<KetQua<{ bai: AdminArticle | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("articles")
    .select(COT_BAI_ADMIN)
    .eq("id", id)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, bai: data ? doiDong(data) : null };
}

/** Danh mục có tồn tại không (danh mục ẩn vẫn hợp lệ — BR06: Admin vẫn soạn/sửa bài trong đó). */
export async function danhMucTonTai(id: number): Promise<KetQua<{ tonTai: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("categories")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, tonTai: data !== null };
}

/**
 * Thêm bài: created_by = updated_by = người gọi (BR18). Không gửi status → database mặc định draft (BR01),
 * trigger check_article_status đặt published_at = null.
 */
export async function themBai(
  duLieu: DuLieuBai & { title: string; category_id: number },
  maNguoiDung: string,
): Promise<KetQua<{ bai: AdminArticle }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("articles")
    .insert({ ...duLieu, created_by: maNguoiDung, updated_by: maNguoiDung })
    .select(COT_BAI_ADMIN)
    .single();
  if (error) return { loi: error };
  return { loi: null, bai: doiDong(data) };
}

/** Sửa các ô được gửi + updated_by = người gọi (BR18). Bài không có → { bai: null }. */
export async function suaBai(
  id: number,
  thayDoi: DuLieuBai,
  maNguoiDung: string,
): Promise<KetQua<{ bai: AdminArticle | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("articles")
    .update({ ...thayDoi, updated_by: maNguoiDung })
    .eq("id", id)
    .select(COT_BAI_ADMIN)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, bai: data ? doiDong(data) : null };
}
