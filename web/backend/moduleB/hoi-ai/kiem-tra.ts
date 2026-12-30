import "server-only";
import type { TinNhanAI } from "@/backend/moduleB/hieu-nhanh/goi-ai";

// Kiểm tra body của POST /api/me/ai-questions và làm sạch câu trả lời của AI.
// Không có logic HTTP, không gọi database.

const CAU_HOI_TOI_DA = 300;
/** Chỉ gửi cho AI vài tin gần nhất; tin quá dài thì cắt bớt, không báo lỗi. */
const SO_TIN_LICH_SU = 6;
const DO_DAI_TIN_LICH_SU = 1500;

const LOI_MA_SAI = "Mã bài viết không hợp lệ";
const LOI_CAU_HOI = `Câu hỏi cần từ 1 đến ${CAU_HOI_TOI_DA} ký tự`;
const LOI_LICH_SU = "Lịch sử hội thoại không hợp lệ";

export type CauHoiHopLe = { maBai: number; cauHoi: string; lichSu: TinNhanAI[] };

/** Cắt theo ký tự Unicode, không cắt đôi emoji. */
export function catChu(chu: string, toiDa: number): string {
  return chu.length <= toiDa ? chu : Array.from(chu).slice(0, toiDa).join("");
}

/** Mảng { role: "user" | "ai", text } → tin nhắn gửi AI. Kiểm tra mọi tin, chỉ giữ các tin cuối. Sai → null. */
function docLichSu(giaTri: unknown): TinNhanAI[] | null {
  if (giaTri === undefined) return [];
  if (!Array.isArray(giaTri)) return null;
  const hopLe = giaTri.every(
    (tin) =>
      typeof tin === "object" &&
      tin !== null &&
      (tin.role === "user" || tin.role === "ai") &&
      typeof tin.text === "string" &&
      tin.text.trim() !== "",
  );
  if (!hopLe) return null;
  return (giaTri as { role: "user" | "ai"; text: string }[]).slice(-SO_TIN_LICH_SU).map((tin) => ({
    vaiTro: tin.role === "ai" ? "ai" : "nguoi_dung",
    chu: catChu(tin.text, DO_DAI_TIN_LICH_SU),
  }));
}

/** Body { article_id, question, history? } → dữ liệu đã chuẩn hóa, hoặc câu lỗi (400). */
export function kiemTraCauHoi(body: unknown): { duLieu: CauHoiHopLe } | { loi: string } {
  const { article_id, question, history } = (body ?? {}) as Record<string, unknown>;

  if (typeof article_id !== "number" || !Number.isSafeInteger(article_id) || article_id <= 0) {
    return { loi: LOI_MA_SAI };
  }

  const cauHoi = typeof question === "string" ? question.normalize("NFC").trim() : "";
  if (cauHoi === "" || Array.from(cauHoi).length > CAU_HOI_TOI_DA) return { loi: LOI_CAU_HOI };

  const lichSu = docLichSu(history);
  if (!lichSu) return { loi: LOI_LICH_SU };

  return { duLieu: { maBai: article_id, cauHoi, lichSu } };
}

/**
 * App hiện chữ thuần → bỏ dấu markdown AI lỡ viết: **đậm**, "# " ở đầu dòng, dấu backtick và dòng ```ngôn-ngữ.
 * Giữ nguyên phần còn lại: C#, __init__, 2 * 3 và phép lũy thừa 2 ** 3, 2**3.
 */
export function boMarkdown(chu: string): string {
  return chu
    .replace(/^[ \t]*```[\w+#.-]*[ \t]*(?:\r?\n|$)/gm, "")
    .replaceAll("`", "")
    .replace(/^([ \t]*)#+[ \t]+/gm, "$1")
    .replace(/\*\*/g, (dau, viTri: number, ca: string) => {
      const truoc = ca[viTri - 1] ?? "";
      const sau = ca[viTri + 2] ?? "";
      const laLuyThua = (truoc === " " && sau === " ") || (/[\w)]/.test(truoc) && /[\w(]/.test(sau));
      return laLuyThua ? dau : "";
    })
    .trim();
}
