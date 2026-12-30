import "server-only";

// Kiểm tra 3 ý chính. Không có logic HTTP, không gọi database.
// Dùng chung cho ý Admin gửi lên (PUT) và ý AI viết nháp (generate).

const SO_Y = 3;
const DO_DAI_Y_TOI_DA = 200;

export const LOI_BA_Y = `Cần đúng ${SO_Y} ý, mỗi ý từ 1 đến ${DO_DAI_Y_TOI_DA} ký tự`;

/** Đúng 3 chuỗi, mỗi chuỗi 1–200 ký tự sau khi chuẩn hóa NFC và trim → mảng đã chuẩn hóa; sai → null. */
export function kiemTraBaY(giaTri: unknown): string[] | null {
  if (!Array.isArray(giaTri) || giaTri.length !== SO_Y) return null;
  const cacY: string[] = [];
  for (const y of giaTri) {
    if (typeof y !== "string") return null;
    const chuan = y.normalize("NFC").trim();
    const doDai = Array.from(chuan).length;
    if (doDai < 1 || doDai > DO_DAI_Y_TOI_DA) return null;
    cacY.push(chuan);
  }
  return cacY;
}

/** Đọc câu trả lời của AI: bỏ hàng rào ```json, đọc JSON { points }, bỏ dấu đầu dòng, rồi kiểm tra. Sai → null. */
export function docBaYTuAI(chu: string): string[] | null {
  const chuoiJson = chu.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let points: unknown;
  try {
    points = JSON.parse(chuoiJson)?.points;
  } catch {
    return null;
  }
  if (!Array.isArray(points)) return null;
  // Phải có dấu cách phía sau, để không cắt nhầm "3.5 triệu" hay "-5 độ"
  return kiemTraBaY(points.map((y) => (typeof y === "string" ? y.replace(/^\s*(?:[-*•–]|\d[.)])\s+/, "") : y)));
}
