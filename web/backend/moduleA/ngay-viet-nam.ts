import "server-only";

// Ngày theo giờ Việt Nam, dùng chung trong moduleA (Lịch Việt, Lịch sử đọc).
// Không dùng giờ máy chủ: máy chủ có thể chạy giờ UTC, lúc 6 giờ sáng Việt Nam vẫn còn là hôm trước.

/** Ngày YYYY-MM-DD theo giờ Asia/Ho_Chi_Minh của 1 thời điểm (bỏ trống = bây giờ). */
export function ngayVietNam(thoiDiem: Date = new Date()): string {
  // en-CA cho ra dạng 2026-12-18
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(thoiDiem);
}
