import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { ArticleCard } from "@/shared/kieu-du-lieu";

// Truy vấn database cho lịch sử đọc (GĐ2-LS). Không có logic HTTP ở đây.
// Client quản trị bỏ qua RLS → MỌI câu truy vấn reading_history đều gắn user_id của người gọi (BR34).
// "Bài còn công khai" = có trong view public_articles (BR05), không tự viết lại điều kiện.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Kết quả POST /api/me/history. */
export type LuotDoc = { article_id: number; read_on: string; read_at: string };

/** Bài trong lịch sử đọc = ArticleCard + lần đọc gần nhất. */
export type BaiDaDoc = ArticleCard & { last_read_at: string };

/** Đúng 9 trường ArticleCard (giống tin-cong-khai/truy-van.ts) — không lấy content, student_note, source_*. */
const COT_ARTICLE_CARD = "id, title, image_url, summary, category_id, category_code, category_name, categories, published_at";

/** Supabase trả tối đa 1000 dòng cho mỗi lần gọi. */
const SO_DONG_MOI_LAN = 1000;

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
 * Ghi 1 lượt đọc. Upsert theo khóa chính (user_id, article_id, read_on) — BR24:
 * lần đầu trong ngày thì thêm dòng, mở lại trong ngày thì chỉ đổi read_at.
 */
export async function ghiLuotDoc(
  maNguoiDung: string,
  maBai: number,
  ngayDoc: string,
  thoiDiem: Date,
): Promise<KetQua<{ luotDoc: LuotDoc }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("reading_history")
    .upsert(
      { user_id: maNguoiDung, article_id: maBai, read_on: ngayDoc, read_at: thoiDiem.toISOString() },
      { onConflict: "user_id,article_id,read_on" },
    )
    .select("article_id, read_on, read_at")
    .single();
  if (error) return { loi: error };
  return {
    loi: null,
    luotDoc: {
      article_id: Number(data.article_id),
      read_on: data.read_on as string,
      read_at: data.read_at as string,
    },
  };
}

/**
 * Các bài đã đọc CÒN CÔNG KHAI của 1 người, mỗi bài 1 lần, đọc gần nhất trước (BR24).
 * Giới hạn: chỉ xét 1000 lượt đọc gần nhất (1 lượt = 1 bài trong 1 ngày); bài chỉ có lượt đọc cũ hơn
 * thì không hiện trong danh sách. Đủ cho App sinh viên, và không phải thêm view vào database.
 * Đọc hết rồi api.ts cắt trang, để total chỉ đếm bài còn công khai.
 */
export async function layBaiDaDocCongKhai(maNguoiDung: string): Promise<KetQua<{ danhSach: BaiDaDoc[] }>> {
  const supabase = taoSupabaseQuanTri();

  // (1) Các lượt đọc của người gọi, mới nhất trước
  const { data: luotDoc, error: loiLuot } = await supabase
    .from("reading_history")
    .select("article_id, read_at")
    .eq("user_id", maNguoiDung)
    .order("read_at", { ascending: false })
    .order("article_id", { ascending: false })
    .limit(SO_DONG_MOI_LAN);
  if (loiLuot) return { loi: loiLuot };

  // (2) Bỏ trùng: dòng gặp đầu tiên của mỗi bài là lần đọc gần nhất (Map giữ thứ tự thêm vào)
  const lanDocCuoi = new Map<number, string>();
  for (const { article_id, read_at } of luotDoc ?? []) {
    const maBai = Number(article_id);
    if (!lanDocCuoi.has(maBai)) lanDocCuoi.set(maBai, read_at as string);
  }
  if (lanDocCuoi.size === 0) return { loi: null, danhSach: [] };

  // (3) Bài nào trong số đó còn công khai
  const { data: baiCongKhai, error: loiBai } = await supabase
    .from("public_articles")
    .select(COT_ARTICLE_CARD)
    .in("id", [...lanDocCuoi.keys()]);
  if (loiBai) return { loi: loiBai };

  // (4) Ghép giữ thứ tự đọc, bỏ bài không còn công khai
  const theoId = new Map((baiCongKhai as unknown as ArticleCard[]).map((bai) => [Number(bai.id), bai]));
  const danhSach: BaiDaDoc[] = [];
  for (const [maBai, last_read_at] of lanDocCuoi) {
    const bai = theoId.get(maBai);
    if (bai) danhSach.push({ ...bai, last_read_at });
  }
  return { loi: null, danhSach };
}

/** Xóa mọi lượt đọc của chính người gọi (BR25). Đang trống cũng không lỗi. */
export async function xoaLichSuDoc(maNguoiDung: string): Promise<{ loi: PostgrestError | null }> {
  const { error } = await taoSupabaseQuanTri().from("reading_history").delete().eq("user_id", maNguoiDung);
  return { loi: error };
}

/**
 * read_on của mọi lượt đọc (còn trùng ngày, tinhChuoiNgay tự bỏ trùng). Gồm cả bài nay đã bị ẩn.
 * Đọc nhiều lần, mỗi lần 1000 dòng, cho tới hết: thiếu ngày cũ thì kỷ lục và tổng số ngày sẽ sai.
 */
export async function layCacNgayDoc(maNguoiDung: string): Promise<KetQua<{ cacNgay: string[] }>> {
  const supabase = taoSupabaseQuanTri();
  const cacNgay: string[] = [];
  for (let tu = 0; ; tu += SO_DONG_MOI_LAN) {
    const { data, error } = await supabase
      .from("reading_history")
      .select("read_on")
      .eq("user_id", maNguoiDung)
      .order("read_on", { ascending: true })
      .order("article_id", { ascending: true }) // thứ tự cố định để các lần đọc không trùng / sót dòng
      .range(tu, tu + SO_DONG_MOI_LAN - 1);
    if (error) return { loi: error };
    for (const dong of data) cacNgay.push(dong.read_on as string);
    if (data.length < SO_DONG_MOI_LAN) return { loi: null, cacNgay };
  }
}
