import "server-only";

// Tính chuỗi ngày đọc (BR23). Hàm thuần: không đọc database, không tự lấy giờ → dễ đọc, dễ thử.
// Ngày là chuỗi YYYY-MM-DD theo giờ Việt Nam.

export type ChuoiNgayDoc = {
  /** Số ngày liên tiếp kết thúc ở hôm nay, hoặc hôm qua nếu hôm nay chưa đọc. */
  current_streak: number;
  /** Chuỗi dài nhất từng có. */
  longest_streak: number;
  read_today: boolean;
  /** Số ngày khác nhau có đọc. */
  total_days: number;
};

/** Cộng (hoặc trừ) số ngày, tự qua tháng / năm. Tính bằng lịch UTC nên không lệch theo múi giờ của máy. */
function congNgay(ngay: string, soNgay: number): string {
  const [nam, thang, ngayTrongThang] = ngay.split("-").map(Number);
  return new Date(Date.UTC(nam, thang - 1, ngayTrongThang + soNgay)).toISOString().slice(0, 10);
}

/** cacNgay: các ngày đã đọc, thứ tự nào cũng được, trùng thì chỉ tính 1 lần. */
export function tinhChuoiNgay(cacNgay: string[], homNay: string): ChuoiNgayDoc {
  const tapNgay = new Set(cacNgay);
  const docHomNay = tapNgay.has(homNay);

  // Chuỗi hiện tại: đếm lùi từ hôm nay; hôm nay chưa đọc thì đếm lùi từ hôm qua (chuỗi chưa đứt)
  let hienTai = 0;
  let ngayDangXet = docHomNay ? homNay : congNgay(homNay, -1);
  while (tapNgay.has(ngayDangXet)) {
    hienTai++;
    ngayDangXet = congNgay(ngayDangXet, -1);
  }

  // Kỷ lục: đi từ ngày cũ nhất, ngày nào ngay sau ngày trước thì chuỗi dài thêm, không thì đếm lại từ 1
  let kyLuc = 0;
  let dangDem = 0;
  let ngayTruoc = "";
  for (const ngay of [...tapNgay].sort()) {
    dangDem = ngayTruoc !== "" && ngay === congNgay(ngayTruoc, 1) ? dangDem + 1 : 1;
    kyLuc = Math.max(kyLuc, dangDem);
    ngayTruoc = ngay;
  }

  return { current_streak: hienTai, longest_streak: kyLuc, read_today: docHomNay, total_days: tapNgay.size };
}
