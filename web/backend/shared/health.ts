import "server-only";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { traVeDuLieu, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";

// GET /api/health — kiểm tra nhanh API còn sống và kết nối được database.
// Chỉ trả ok/database, không trả số đếm, URL hay cấu hình.

export async function GET(): Promise<Response> {
  try {
    const supabase = taoSupabaseQuanTri();
    // head: true → không tải dòng nào, chỉ hỏi database để chứng minh kết nối
    const { error } = await supabase.from("categories").select("id", { head: true, count: "exact" });
    if (error) throw error;
    return traVeDuLieu({ ok: true, database: true });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
