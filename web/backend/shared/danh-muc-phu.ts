import "server-only";

// Đọc danh mục của bài ở trang Admin (bảng bài của Module A, quản lý bài của Module B).
// Bảng article_categories giữ MỌI danh mục của bài; danh mục phụ = khác articles.category_id.

/** Phần nhúng thêm vào .select() của bảng articles. Nêu rõ khóa ngoại để Supabase biết đây là danh mục chính. */
export const COT_DANH_MUC_BAI =
  "categories!articles_category_id_fkey(name), article_categories(categories(id, name, sort_order))";

export type DanhMucNhung = {
  categories: { name: string } | null;
  article_categories: { categories: { id: number; name: string; sort_order: number } | null }[] | null;
};

/** Đổi phần nhúng thành category_name + extra_categories (sắp theo sort_order rồi id). */
export function tachDanhMucBai<T extends { category_id: number }>({
  categories,
  article_categories,
  ...bai
}: T & DanhMucNhung) {
  const extra_categories = (article_categories ?? [])
    .flatMap((dong) => (dong.categories && dong.categories.id !== bai.category_id ? [dong.categories] : []))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map(({ id, name }) => ({ id, name }));
  return { ...bai, category_name: categories?.name ?? "", extra_categories };
}
