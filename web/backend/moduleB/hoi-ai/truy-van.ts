import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Truy vấn database cho Hỏi AI (bảng ai_question_usage — 13_hieu_nhanh.sql). Không có logic HTTP ở đây.
// Chỉ đếm số lượt hỏi mỗi người mỗi ngày; câu hỏi và câu trả lời KHÔNG được lưu.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

export type BaiDeHoi = { title: string; summary: string; content: string };

/** Bài đang công khai (BR05: chỉ đọc view public_articles). Nháp / ẩn / không tồn tại → { bai: null }. */
export async function layBaiDeHoi(maBai: number): Promise<KetQua<{ bai: BaiDeHoi | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("public_articles")
    .select("title, summary, content")
    .eq("id", maBai)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, bai: data };
}

/**
 * Giữ 1 lượt hỏi của hôm nay. Kiểm tra và cộng lượt nằm trong 1 hàm SQL nên gửi cùng lúc cũng không vượt hạn mức.
 * conLai ≥ 0: số lượt còn lại · -1: người này hết lượt · -2: cả App hết lượt.
 */
export async function giuLuotHoi(
  maNguoiDung: string,
  hanMucNguoi: number,
  hanMucApp: number,
): Promise<KetQua<{ conLai: number }>> {
  const { data, error } = await taoSupabaseQuanTri().rpc("use_ai_question", {
    p_user_id: maNguoiDung,
    p_user_limit: hanMucNguoi,
    p_app_limit: hanMucApp,
  });
  if (error) return { loi: error };
  if (typeof data !== "number") throw new Error("use_ai_question không trả về số");
  return { loi: null, conLai: data };
}

/** Trả lại lượt vừa giữ khi AI không trả lời được. */
export async function traLaiLuotHoi(maNguoiDung: string): Promise<PostgrestError | null> {
  const { error } = await taoSupabaseQuanTri().rpc("refund_ai_question", { p_user_id: maNguoiDung });
  return error;
}
