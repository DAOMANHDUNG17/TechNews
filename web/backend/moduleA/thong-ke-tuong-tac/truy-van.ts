import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Truy vấn database cho Thống kê tương tác (GĐ2-BL, R25). Không có logic HTTP ở đây.
// Database không có view cho việc này → đọc các dòng cần thiết rồi đếm bằng Map.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Số lượt đếm được của từng bài: article_id → số. */
export type SoTheoBai = Map<number, number>;

/** Supabase trả tối đa 1000 dòng cho mỗi lần gọi. */
const SO_DONG_MOI_LAN = 1000;

/** Đọc hết các dòng, mỗi lần 1000 dòng. docDot phải sắp theo khóa chính để các lần đọc không trùng / sót. */
async function docHetDong<T>(
  docDot: (tu: number, den: number) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>,
): Promise<KetQua<{ cacDong: T[] }>> {
  const cacDong: T[] = [];
  for (let tu = 0; ; tu += SO_DONG_MOI_LAN) {
    const { data, error } = await docDot(tu, tu + SO_DONG_MOI_LAN - 1);
    if (error) return { loi: error };
    for (const dong of data ?? []) cacDong.push(dong);
    if ((data ?? []).length < SO_DONG_MOI_LAN) return { loi: null, cacDong };
  }
}

/** Số NGƯỜI đọc khác nhau của từng bài, read_on trong [tuNgay, denNgay]: 1 người đọc nhiều ngày chỉ tính 1. */
export async function demNguoiDocTheoBai(tuNgay: string, denNgay: string): Promise<KetQua<{ soTheoBai: SoTheoBai }>> {
  const supabase = taoSupabaseQuanTri();
  const ketQua = await docHetDong<{ article_id: number; user_id: string }>((tu, den) =>
    supabase
      .from("reading_history")
      .select("article_id, user_id")
      .gte("read_on", tuNgay)
      .lte("read_on", denNgay)
      .order("read_on")
      .order("article_id")
      .order("user_id")
      .range(tu, den),
  );
  if (ketQua.loi) return ketQua;

  const nguoiDoc = new Map<number, Set<string>>();
  for (const { article_id, user_id } of ketQua.cacDong) {
    const maBai = Number(article_id);
    const tapNguoi = nguoiDoc.get(maBai) ?? new Set<string>();
    nguoiDoc.set(maBai, tapNguoi.add(user_id));
  }
  return { loi: null, soTheoBai: new Map([...nguoiDoc].map(([maBai, tapNguoi]) => [maBai, tapNguoi.size])) };
}

/** Số lượt thích của từng bài, mọi thời gian (mỗi người thích 1 bài tối đa 1 dòng — BR26). */
export async function demLuotThichTheoBai(): Promise<KetQua<{ soTheoBai: SoTheoBai }>> {
  const supabase = taoSupabaseQuanTri();
  const ketQua = await docHetDong<{ article_id: number }>((tu, den) =>
    supabase.from("article_likes").select("article_id").order("article_id").order("user_id").range(tu, den),
  );
  if (ketQua.loi) return ketQua;

  const soTheoBai: SoTheoBai = new Map();
  for (const { article_id } of ketQua.cacDong) {
    const maBai = Number(article_id);
    soTheoBai.set(maBai, (soTheoBai.get(maBai) ?? 0) + 1);
  }
  return { loi: null, soTheoBai };
}

/** Số bình luận đang chờ duyệt (chỉ đếm, không tải dòng nào). */
export async function demBinhLuanChoDuyet(): Promise<KetQua<{ so: number }>> {
  const { count, error } = await taoSupabaseQuanTri()
    .from("comments")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) return { loi: error };
  return { loi: null, so: count ?? 0 };
}

/** Tên của các bài, đọc thẳng bảng articles: gồm cả bài đã ẩn vì Admin vẫn cần biết. */
export async function layTenBai(cacMaBai: number[]): Promise<KetQua<{ tenTheoBai: Map<number, string> }>> {
  if (cacMaBai.length === 0) return { loi: null, tenTheoBai: new Map() };
  const { data, error } = await taoSupabaseQuanTri().from("articles").select("id, title").in("id", cacMaBai);
  if (error) return { loi: error };
  return { loi: null, tenTheoBai: new Map(data.map((bai) => [Number(bai.id), bai.title as string])) };
}
