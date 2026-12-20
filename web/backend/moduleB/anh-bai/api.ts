import "server-only";
import { traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { DUNG_LUONG_TOI_DA, luuAnhBai, type LoaiAnh } from "@/backend/moduleB/anh-bai/truy-van";

// POST /api/admin/article-images — tải 1 ảnh bài viết lên, chỉ Admin.
// Chỉ trả link ảnh; gắn vào bài bằng ô image_url của POST/PATCH /api/admin/articles.

const LOI_QUA_LON = "Ảnh quá lớn, tối đa 4 MB";
/** Phần bọc multipart (ranh giới, tên file) cộng thêm vào dung lượng ảnh. */
const PHAN_BOC_TOI_DA = 64 * 1024;

/** Nhận dạng ảnh theo các byte đầu file — không tin đuôi file hay Content-Type người gửi khai. */
function nhanDangAnh(b: Uint8Array): LoaiAnh | null {
  const khop = (viTri: number, ...mau: number[]) => mau.every((giaTri, i) => b[viTri + i] === giaTri);
  if (khop(0, 0xff, 0xd8, 0xff)) return { duoi: "jpg", mime: "image/jpeg" };
  if (khop(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { duoi: "png", mime: "image/png" };
  // "RIFF" .... "WEBP"
  if (khop(0, 0x52, 0x49, 0x46, 0x46) && khop(8, 0x57, 0x45, 0x42, 0x50)) return { duoi: "webp", mime: "image/webp" };
  return null;
}

/** POST /api/admin/article-images — multipart/form-data, ô `file` → 201 { url }. */
export async function taiAnhBaiAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    // Chặn sớm, khỏi đọc cả file lớn vào bộ nhớ
    if (Number(request.headers.get("content-length")) > DUNG_LUONG_TOI_DA + PHAN_BOC_TOI_DA) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_QUA_LON);
    }

    let file: FormDataEntryValue | null;
    try {
      file = (await request.formData()).get("file");
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là multipart/form-data");
    }
    if (!(file instanceof File) || file.size === 0) {
      return traVeLoi(400, "VALIDATION_ERROR", "Vui lòng chọn ảnh để tải lên");
    }
    if (file.size > DUNG_LUONG_TOI_DA) return traVeLoi(400, "VALIDATION_ERROR", LOI_QUA_LON);

    const noiDung = new Uint8Array(await file.arrayBuffer());
    const loai = nhanDangAnh(noiDung);
    if (!loai) return traVeLoi(400, "VALIDATION_ERROR", "File không phải ảnh JPG, PNG hoặc WebP");

    const url = await luuAnhBai(noiDung, loai);
    return traVeDuLieu({ url }, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
