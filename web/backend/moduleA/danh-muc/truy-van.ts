import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { Category } from "@/shared/kieu-du-lieu";

// Truy vấn database cho quản lý danh mục (A05). Không có logic HTTP ở đây.
// Chỉ đọc/ghi bảng categories. KHÔNG đụng tới bài: ẩn/hiện danh mục không đổi trạng thái bài (BR06).

/** Lỗi database trả về cho api.ts tự đổi sang mã HTTP. */
type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/**
 * Cột Category ở API Admin + đếm bài bằng truy vấn nhúng article_categories(count) của Supabase:
 * MỌI trạng thái bài (draft, published, hidden), cả bài dùng làm danh mục chính lẫn danh mục phụ — dùng cho BR07.
 */
const COT_DANH_MUC = "id, code, name, description, sort_order, is_visible, article_categories(count)";

/** Dòng Supabase trả về: số bài nằm trong article_categories: [{ count }]. */
type DongDanhMuc = Omit<Category, "article_count"> & { article_categories: { count: number }[] | null };

/** article_categories: [{ count: 3 }] → article_count: 3. */
function doiDong(dong: DongDanhMuc): Category {
  const { article_categories, ...danhMuc } = dong;
  return { ...danhMuc, article_count: article_categories?.[0]?.count ?? 0 };
}

export type DanhMucMoi = {
  code: string;
  name: string;
  description: string | null;
  sort_order: number;
};

/** Các cột được đổi bằng PATCH (không có code — BR08 + contract). */
export type ThayDoiDanhMuc = Partial<{
  name: string;
  description: string | null;
  sort_order: number;
  is_visible: boolean;
}>;

/** Mọi danh mục (cả đang ẩn) + article_count, sắp sort_order tăng rồi name tăng. */
export async function layTatCaDanhMuc(): Promise<KetQua<{ danhSach: Category[] }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("categories")
    .select(COT_DANH_MUC)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) return { loi: error };
  return { loi: null, danhSach: ((data ?? []) as unknown as DongDanhMuc[]).map(doiDong) };
}

/** 1 danh mục theo id + article_count. Không có → danhMuc: null. */
export async function layDanhMucTheoId(id: number): Promise<KetQua<{ danhMuc: Category | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("categories")
    .select(COT_DANH_MUC)
    .eq("id", id)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, danhMuc: data ? doiDong(data as unknown as DongDanhMuc) : null };
}

/** Thêm danh mục (is_visible mặc định true theo database). Trùng mã/tên → lỗi 23505. */
export async function themDanhMuc(moi: DanhMucMoi): Promise<KetQua<{ danhMuc: Category }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("categories")
    .insert(moi)
    .select(COT_DANH_MUC)
    .single();
  if (error) return { loi: error };
  return { loi: null, danhMuc: doiDong(data as unknown as DongDanhMuc) };
}

/** Sửa danh mục. Không có id → danhMuc: null. Trùng tên → lỗi 23505. */
export async function suaDanhMuc(id: number, thayDoi: ThayDoiDanhMuc): Promise<KetQua<{ danhMuc: Category | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("categories")
    .update(thayDoi)
    .eq("id", id)
    .select(COT_DANH_MUC)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, danhMuc: data ? doiDong(data as unknown as DongDanhMuc) : null };
}

/**
 * Xóa danh mục. daXoa = false khi không có dòng nào (id không tồn tại).
 * Còn bài (kể cả chỉ làm danh mục phụ) → khóa ngoại "on delete restrict" chặn, lỗi 23503 (BR07).
 */
export async function xoaDanhMuc(id: number): Promise<KetQua<{ daXoa: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("categories")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return { loi: error };
  return { loi: null, daXoa: (data ?? []).length > 0 };
}
