import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { taoBoLocTimKiem } from "@/backend/shared/tim-kiem";
import type { ArticleCard, Category } from "@/shared/kieu-du-lieu";

// Truy vấn database cho tin tức công khai (A08). Không có logic HTTP ở đây.
// BR05: chỉ đọc view public_articles (đã lọc bài published + danh mục đang hiện) và
// categories có is_visible = true. KHÔNG đọc thẳng bảng articles.

/** Lỗi database trả về cho api.ts tự đổi sang mã HTTP (doiLoiDatabase). */
type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Đúng 9 trường ArticleCard — không lấy content, student_note, source_*. */
const COT_ARTICLE_CARD = "id, title, image_url, summary, category_id, category_code, category_name, categories, published_at";

/** Cột tìm kiếm ?q= (contract: title hoặc summary). */
const COT_TIM_KIEM = ["title", "summary"];

/** PostgREST: .range() bắt đầu sau dòng cuối → 416 "Requested range not satisfiable". */
const MA_TRANG_VUOT_QUA = "PGRST103";

export type BoLocBaiCongKhai = {
  /** Mã danh mục — khớp cả danh mục chính lẫn phụ của bài; null = mọi danh mục. */
  maDanhMuc: string | null;
  /** Từ khóa đã chuẩn hóa (chuanHoaTuKhoa); null = không tìm. */
  tuKhoa: string | null;
  /** Vị trí dòng đầu / cuối (đã gồm), tính từ 0 — lấy từ docPhanTrang. */
  tu: number;
  den: number;
};

/** Danh mục đang hiển thị, sắp sort_order tăng rồi name tăng. */
export async function layDanhMucCongKhai(): Promise<KetQua<{ danhSach: Category[] }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("categories")
    .select("id, code, name, description, sort_order")
    .eq("is_visible", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) return { loi: error };
  return { loi: null, danhSach: (data ?? []) as Category[] };
}

/**
 * Bài công khai theo bộ lọc, mới nhất trước (published_at giảm, rồi id giảm để thứ tự ổn định
 * khi nhiều bài cùng giờ đăng → các trang không trùng/sót bài). tong = đếm chính xác theo bộ lọc.
 */
export async function layBaiCongKhai(boLoc: BoLocBaiCongKhai): Promise<KetQua<{ danhSach: ArticleCard[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();
  const boLocTimKiem = boLoc.tuKhoa ? taoBoLocTimKiem(boLoc.tuKhoa, COT_TIM_KIEM) : null;

  // Đặt mã trong ngoặc kép để dấu phẩy, ngoặc nhọn người dùng gửi lên không bị hiểu thành nhiều mã
  const locDanhMuc = boLoc.maDanhMuc ? [JSON.stringify(boLoc.maDanhMuc)] : null;

  let truyVan = supabase.from("public_articles").select(COT_ARTICLE_CARD, { count: "exact" });
  if (locDanhMuc) truyVan = truyVan.contains("category_codes", locDanhMuc);
  if (boLocTimKiem) truyVan = truyVan.or(boLocTimKiem);
  const { data, error, count } = await truyVan
    .order("published_at", { ascending: false })
    .order("id", { ascending: false })
    .range(boLoc.tu, boLoc.den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá số trang: contract trả data: [] (không lỗi). PostgREST không kèm count trong
    // lỗi 416 → đếm lại bằng head: true (chỉ đếm, không tải dòng nào) với CÙNG bộ lọc như trên.
    let truyVanDem = supabase.from("public_articles").select("id", { count: "exact", head: true });
    if (locDanhMuc) truyVanDem = truyVanDem.contains("category_codes", locDanhMuc);
    if (boLocTimKiem) truyVanDem = truyVanDem.or(boLocTimKiem);
    const dem = await truyVanDem;
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  return { loi: null, danhSach: (data ?? []) as unknown as ArticleCard[], tong: count ?? 0 };
}
