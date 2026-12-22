import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { COT_DANH_MUC_BAI, tachDanhMucBai, type DanhMucNhung } from "@/backend/shared/danh-muc-phu";
import type { AdminArticle } from "@/shared/kieu-du-lieu";
import type { DuLieuBai } from "@/backend/moduleB/quan-ly-bai/kiem-tra";

// Truy vấn database cho quản lý bài Admin (B08). Không có logic HTTP ở đây.
// Đọc/ghi thẳng bảng articles (Admin thấy cả draft, hidden) — KHÔNG dùng view public_articles.

/** Lỗi database trả về cho api.ts tự đổi sang mã HTTP. */
type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Mọi cột articles (kể cả content) + danh mục chính, phụ. */
const COT_BAI_ADMIN =
  "id, title, category_id, image_url, summary, content, student_note, source_name, source_url, status, " +
  "published_at, created_by, updated_by, created_at, updated_at, " + COT_DANH_MUC_BAI;

/** Dòng Supabase trả về: danh mục nằm trong các object nhúng. */
type DongBai = Omit<AdminArticle, "category_name" | "extra_categories"> & DanhMucNhung;

/** 1 bài theo id, mọi trạng thái. Không có → { bai: null }. */
export async function layBaiAdminTheoId(id: number): Promise<KetQua<{ bai: AdminArticle | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("articles")
    .select(COT_BAI_ADMIN)
    .eq("id", id)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, bai: data ? tachDanhMucBai(data as unknown as DongBai) : null };
}

/** Mọi danh mục có tồn tại không (danh mục ẩn vẫn hợp lệ — BR06: Admin vẫn soạn/sửa bài trong đó). */
export async function cacDanhMucTonTai(cacId: number[]): Promise<KetQua<{ tonTai: boolean }>> {
  const khongTrung = [...new Set(cacId)];
  const { data, error } = await taoSupabaseQuanTri().from("categories").select("id").in("id", khongTrung);
  if (error) return { loi: error };
  return { loi: null, tonTai: data.length === khongTrung.length };
}

/** Thay toàn bộ danh mục phụ của bài (hàm SQL set_extra_categories — 06_nhieu_danh_muc.sql). */
async function datDanhMucPhu(maBai: number, cacId: number[]): Promise<PostgrestError | null> {
  const { error } = await taoSupabaseQuanTri().rpc("set_extra_categories", {
    p_article_id: maBai,
    p_category_ids: cacId,
  });
  return error;
}

/**
 * Thêm bài: created_by = updated_by = người gọi (BR18). Không gửi status → database mặc định draft (BR01),
 * trigger check_article_status đặt published_at = null. Gắn danh mục phụ lỗi → bỏ luôn bài vừa thêm,
 * để Admin bấm lưu lại không thành 2 bài.
 */
export async function themBai(
  { extra_category_ids = [], ...duLieu }: DuLieuBai & { title: string; category_id: number },
  maNguoiDung: string,
): Promise<KetQua<{ bai: AdminArticle }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("articles")
    .insert({ ...duLieu, created_by: maNguoiDung, updated_by: maNguoiDung })
    .select("id")
    .single();
  if (error) return { loi: error };

  if (extra_category_ids.length > 0) {
    const loiDanhMuc = await datDanhMucPhu(data.id, extra_category_ids);
    if (loiDanhMuc) {
      await taoSupabaseQuanTri().from("articles").delete().eq("id", data.id);
      return { loi: loiDanhMuc };
    }
  }
  const ketQua = await layBaiAdminTheoId(data.id);
  if (ketQua.loi) return ketQua;
  if (!ketQua.bai) throw new Error("Không đọc lại được bài vừa thêm");
  return { loi: null, bai: ketQua.bai };
}

/** Sửa các ô được gửi + updated_by = người gọi (BR18). Bài không có → { bai: null }. */
export async function suaBai(
  id: number,
  { extra_category_ids, ...thayDoi }: DuLieuBai,
  maNguoiDung: string,
): Promise<KetQua<{ bai: AdminArticle | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("articles")
    .update({ ...thayDoi, updated_by: maNguoiDung })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { loi: error };
  if (!data) return { loi: null, bai: null };

  if (extra_category_ids) {
    const loiDanhMuc = await datDanhMucPhu(id, extra_category_ids);
    if (loiDanhMuc) return { loi: loiDanhMuc };
  }
  return layBaiAdminTheoId(id);
}
