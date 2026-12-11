import "server-only";
import { traVeLoi } from "@/backend/shared/phan-hoi";

// Tìm kiếm theo từ khóa ?q= (contract: bỏ khoảng trắng 2 đầu, rỗng = không lọc, tối đa 100 ký tự,
// tìm ILIKE — không phân biệt hoa/thường). Dùng chung: W06 (bài công khai), W09 (bảng bài Admin)...
//
// Vì sao phải thoát ký tự: bộ lọc .or("title.ilike.X,summary.ilike.X") của Supabase là 1 CHUỖI
// gửi cho PostgREST. Nếu đưa thẳng từ khóa người dùng vào:
//   - "50%" → % là ký tự đại diện của LIKE → khớp mọi bài có "50" (sai nghĩa);
//   - "a,b" → dấu phẩy tách điều kiện → PostgREST báo lỗi cú pháp (500);
//   - "(", ")", "." , ":" cũng là ký tự cú pháp của PostgREST.
//
// Hạn chế còn lại: PostgREST luôn đổi "*" thành "%" trong ilike (kể cả trong nháy kép) và LIKE
// không có cách viết "*" nghĩa đen → gõ "*" khớp như ký tự đại diện. Không gây lỗi, chỉ ra nhiều bài hơn.

const DO_DAI_TOI_DA = 100;

/**
 * Chuẩn hóa ?q=. Trả { tuKhoa: null } khi không lọc; quá 100 ký tự → { loi } (400).
 * Dùng:
 *   const timKiem = chuanHoaTuKhoa(searchParams.get("q"));
 *   if ("loi" in timKiem) return timKiem.loi;
 */
export function chuanHoaTuKhoa(q: string | null): { tuKhoa: string | null } | { loi: Response } {
  // NFC: gõ tiếng Việt kiểu tổ hợp (o + dấu mũ + dấu sắc) vẫn khớp chữ dựng sẵn lưu trong database
  const tuKhoa = (q ?? "").normalize("NFC").trim();
  if (tuKhoa === "") return { tuKhoa: null };
  // Đếm theo ký tự (Array.from), không theo đơn vị UTF-16, để emoji không bị tính 2
  if (Array.from(tuKhoa).length > DO_DAI_TOI_DA) {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", `Từ khóa tìm kiếm tối đa ${DO_DAI_TOI_DA} ký tự`) };
  }
  return { tuKhoa };
}

/**
 * Biến từ khóa thành 1 giá trị ILIKE an toàn để đặt trong bộ lọc PostgREST, đã bọc nháy kép.
 * Ví dụ: 50%  →  "%50\\%%"  → PostgREST bỏ nháy còn %50\%%  → LIKE tìm đúng chuỗi "50%"
 *        a,b  →  "%a,b%"    → dấu phẩy nằm trong nháy nên không tách điều kiện
 */
export function thoatKyTuTimKiem(tuKhoa: string): string {
  // Bước 1 — thoát ký tự đặc biệt của LIKE (ký tự thoát mặc định của Postgres là \):
  //   \ → \\ (làm trước, để không thoát lại dấu \ vừa thêm), % → \%, _ → \_
  const giaTriLike = tuKhoa.replace(/[\\%_]/g, (kyTu) => "\\" + kyTu);
  // Bước 2 — thêm % 2 đầu: tìm từ khóa ở bất kỳ vị trí nào trong cột
  const mauTim = `%${giaTriLike}%`;
  // Bước 3 — bọc trong nháy kép của PostgREST: bên trong nháy, , ( ) . : là chữ thường, không còn là
  //   cú pháp. Trong nháy chỉ còn 2 ký tự đặc biệt cần thoát: \ → \\ và " → \"
  return `"${mauTim.replace(/[\\"]/g, (kyTu) => "\\" + kyTu)}"`;
}

/**
 * Tạo chuỗi cho .or(...): tìm ILIKE từ khóa trong BẤT KỲ cột nào của cacCot.
 * Ví dụ: taoBoLocTimKiem("android", ["title", "summary"])
 *        → title.ilike."%android%",summary.ilike."%android%"
 * Dùng:  if (tuKhoa) truyVan = truyVan.or(taoBoLocTimKiem(tuKhoa, ["title", "summary"]));
 * cacCot là tên cột do code viết sẵn, KHÔNG lấy từ người dùng.
 */
export function taoBoLocTimKiem(tuKhoa: string, cacCot: string[]): string {
  const giaTri = thoatKyTuTimKiem(tuKhoa);
  return cacCot.map((cot) => `${cot}.ilike.${giaTri}`).join(",");
}
