import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { taoBoLocTimKiem } from "@/backend/shared/tim-kiem";
import type { AdminArticle, TrangThaiBai } from "@/shared/kieu-du-lieu";

// Truy vấn database cho bảng bài viết Admin (A06). Không có logic HTTP ở đây.
// Đọc thẳng bảng articles (Admin thấy cả draft, hidden) — KHÔNG dùng view public_articles.
// Chỉ đọc, không ghi.

/** Lỗi database trả về cho api.ts tự đổi sang mã HTTP (doiLoiDatabase). */
type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Mọi cột articles TRỪ content (danh sách không trả nội dung dài) + tên danh mục qua khóa ngoại. */
const COT_BANG_BAI =
  "id, title, category_id, image_url, summary, student_note, source_name, source_url, status, " +
  "published_at, created_by, updated_by, created_at, updated_at, categories(name)";

/** Cột tìm kiếm ?q= — chỉ tiêu đề (tasks.md W09). */
const COT_TIM_KIEM = ["title"];

/** PostgREST: .range() bắt đầu sau dòng cuối → 416 "Requested range not satisfiable". */
const MA_TRANG_VUOT_QUA = "PGRST103";

/** Dòng Supabase trả về: tên danh mục nằm trong object categories: { name }. */
type DongBai = Omit<AdminArticle, "category_name" | "content"> & { categories: { name: string } | null };

/** categories: { name } → category_name (không để lại object categories). */
function doiDong({ categories, ...bai }: DongBai): AdminArticle {
  return { ...bai, category_name: categories?.name ?? "" };
}

export type BoLocBangBai = {
  /** null = mọi trạng thái. */
  trangThai: TrangThaiBai | null;
  /** category_id; null = mọi danh mục. */
  maDanhMuc: number | null;
  /** Từ khóa đã chuẩn hóa (chuanHoaTuKhoa); null = không tìm. */
  tuKhoa: string | null;
  /** Vị trí dòng đầu / cuối (đã gồm), tính từ 0 — lấy từ docPhanTrang. */
  tu: number;
  den: number;
};

/**
 * Bảng bài Admin theo bộ lọc, sửa gần nhất trước (updated_at giảm, rồi id giảm để thứ tự ổn định
 * khi nhiều bài cùng giờ sửa → các trang không trùng/sót bài). tong = đếm chính xác theo bộ lọc.
 */
export async function layBangBaiAdmin(boLoc: BoLocBangBai): Promise<KetQua<{ danhSach: AdminArticle[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();
  const boLocTimKiem = boLoc.tuKhoa ? taoBoLocTimKiem(boLoc.tuKhoa, COT_TIM_KIEM) : null;

  let truyVan = supabase.from("articles").select(COT_BANG_BAI, { count: "exact" });
  if (boLoc.trangThai) truyVan = truyVan.eq("status", boLoc.trangThai);
  if (boLoc.maDanhMuc !== null) truyVan = truyVan.eq("category_id", boLoc.maDanhMuc);
  if (boLocTimKiem) truyVan = truyVan.or(boLocTimKiem);
  const { data, error, count } = await truyVan
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .range(boLoc.tu, boLoc.den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá số trang: contract trả data: [] (không lỗi). PostgREST không kèm count trong
    // lỗi 416 → đếm lại bằng head: true (chỉ đếm, không tải dòng nào) với CÙNG bộ lọc như trên.
    let truyVanDem = supabase.from("articles").select("id", { count: "exact", head: true });
    if (boLoc.trangThai) truyVanDem = truyVanDem.eq("status", boLoc.trangThai);
    if (boLoc.maDanhMuc !== null) truyVanDem = truyVanDem.eq("category_id", boLoc.maDanhMuc);
    if (boLocTimKiem) truyVanDem = truyVanDem.or(boLocTimKiem);
    const dem = await truyVanDem;
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  const danhSach = ((data ?? []) as unknown as DongBai[]).map(doiDong);
  return { loi: null, danhSach, tong: count ?? 0 };
}
