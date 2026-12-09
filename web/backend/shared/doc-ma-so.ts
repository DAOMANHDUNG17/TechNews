import "server-only";

// Đọc mã số (id bài, danh mục, phản hồi) từ đường dẫn, vd. /api/admin/categories/[id].
// Contract: id là số nguyên dương (bigint trong database, long trong Java).

/**
 * Chuỗi chỉ gồm chữ số, > 0 và trong giới hạn số nguyên an toàn của JavaScript → số; sai → null.
 * Loại: "abc", "-1", "1.5", "1e3", " 1", "0", "99999999999999999999".
 * Dùng:
 *   const id = docMaSo((await params).id);
 *   if (id === null) return traVeLoi(400, "VALIDATION_ERROR", "Mã danh mục không hợp lệ");
 */
export function docMaSo(chuoi: string): number | null {
  if (!/^\d+$/.test(chuoi)) return null;
  const so = Number(chuoi);
  if (!Number.isSafeInteger(so) || so <= 0) return null;
  return so;
}
