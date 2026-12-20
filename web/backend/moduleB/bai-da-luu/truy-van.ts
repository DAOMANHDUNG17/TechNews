import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { ArticleCard, KetQuaLuuBai, SavedArticle } from "@/shared/kieu-du-lieu";

// Truy vấn database cho bài đã lưu (B09). Không có logic HTTP ở đây.
// Client quản trị bỏ qua RLS → MỌI câu truy vấn bảng favorites đều có .eq("user_id", maNguoiDung) (BR18).
// "Bài còn công khai" = có trong view public_articles (bài published + danh mục đang hiện — BR05);
// không tự viết lại điều kiện status / is_visible.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Đúng 9 trường ArticleCard — không lấy content, student_note, source_*. */
const COT_ARTICLE_CARD = "id, title, image_url, summary, category_id, category_code, category_name, categories, published_at";

/**
 * Toàn bộ bài đã lưu CÒN CÔNG KHAI của 1 người, lưu mới nhất trước (saved_at giảm, trùng thì article_id giảm).
 * BR10: bài bị ẩn / về nháp / danh mục ẩn thì không trả về nhưng dòng favorites vẫn giữ — công khai lại thì hiện lại.
 * Đọc hết rồi api.ts cắt trang: số bài 1 sinh viên lưu nhỏ nên chấp nhận được, và total chỉ đếm bài còn công khai.
 */
export async function layBaiDaLuuCongKhai(maNguoiDung: string): Promise<KetQua<{ danhSach: SavedArticle[] }>> {
  const supabase = taoSupabaseQuanTri();

  // (1) Các bản lưu của người gọi, đúng thứ tự
  const { data: banLuu, error: loiLuu } = await supabase
    .from("favorites")
    .select("article_id, created_at")
    .eq("user_id", maNguoiDung)
    .order("created_at", { ascending: false })
    .order("article_id", { ascending: false });
  if (loiLuu) return { loi: loiLuu };
  if (!banLuu || banLuu.length === 0) return { loi: null, danhSach: [] };

  // (2) Bài nào trong số đó còn công khai
  const { data: baiCongKhai, error: loiBai } = await supabase
    .from("public_articles")
    .select(COT_ARTICLE_CARD)
    .in(
      "id",
      banLuu.map((b) => b.article_id),
    );
  if (loiBai) return { loi: loiBai };

  // (3) Ghép giữ thứ tự bản lưu, bỏ bài không còn công khai
  const theoId = new Map((baiCongKhai as unknown as ArticleCard[]).map((bai) => [Number(bai.id), bai]));
  const danhSach: SavedArticle[] = [];
  for (const { article_id, created_at } of banLuu) {
    const bai = theoId.get(Number(article_id));
    if (bai) danhSach.push({ ...bai, saved_at: created_at as string });
  }
  return { loi: null, danhSach };
}

/** Người gọi đã lưu bài này chưa (không cần bài còn công khai). */
export async function daLuuBai(maNguoiDung: string, maBai: number): Promise<KetQua<{ daLuu: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("favorites")
    .select("article_id")
    .eq("user_id", maNguoiDung)
    .eq("article_id", maBai)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, daLuu: data !== null };
}

/** Bài có trong public_articles không (nháp / ẩn / danh mục ẩn / không tồn tại → false). */
export async function baiCongKhaiTonTai(maBai: number): Promise<KetQua<{ tonTai: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("public_articles")
    .select("id")
    .eq("id", maBai)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, tonTai: data !== null };
}

/**
 * Thêm bản lưu. Đã lưu rồi → lỗi 23505 (khóa chính (user_id, article_id) — BR09);
 * api.ts dựa vào lỗi này thay vì đọc trước (2 lần bấm cùng lúc vẫn chỉ 1 dòng).
 */
export async function themBanLuu(maNguoiDung: string, maBai: number): Promise<KetQua<{ ketQua: KetQuaLuuBai }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("favorites")
    .insert({ user_id: maNguoiDung, article_id: maBai })
    .select("article_id, created_at")
    .single();
  if (error) return { loi: error };
  return { loi: null, ketQua: { article_id: Number(data.article_id), saved_at: data.created_at as string } };
}

/** Xóa bản lưu của chính người gọi. daXoa = false khi chưa lưu (hoặc là bản lưu của người khác). */
export async function xoaBanLuu(maNguoiDung: string, maBai: number): Promise<KetQua<{ daXoa: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("favorites")
    .delete()
    .eq("user_id", maNguoiDung)
    .eq("article_id", maBai)
    .select("article_id");
  if (error) return { loi: error };
  return { loi: null, daXoa: (data ?? []).length > 0 };
}
