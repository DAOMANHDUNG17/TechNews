import "server-only";
import { randomUUID } from "node:crypto";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Lưu ảnh bài viết vào Supabase Storage. Kho công khai (chỉ đọc) để App và Web hiện ảnh bằng link;
// ghi chỉ qua service_role ở máy chủ, sau khi đã kiểm tra quyền Admin.

const KHO_ANH = "anh-bai-viet";
export const DUNG_LUONG_TOI_DA = 4 * 1024 * 1024;

export type LoaiAnh = { duoi: "jpg" | "png" | "webp"; mime: "image/jpeg" | "image/png" | "image/webp" };

/** Tải ảnh lên kho với tên ngẫu nhiên → link https công khai. Lỗi Storage → ném ra (API trả 500). */
export async function luuAnhBai(noiDung: Uint8Array, loai: LoaiAnh): Promise<string> {
  const storage = taoSupabaseQuanTri().storage;
  const ten = `${randomUUID()}.${loai.duoi}`;
  const taiLen = () =>
    storage.from(KHO_ANH).upload(ten, noiDung, { contentType: loai.mime, cacheControl: "31536000" });

  let { error } = await taiLen();
  if (error && /bucket not found/i.test(error.message)) {
    // Lần đầu dùng trên project Supabase này: tạo kho rồi tải lại.
    const { error: loiTaoKho } = await storage.createBucket(KHO_ANH, {
      public: true,
      fileSizeLimit: DUNG_LUONG_TOI_DA,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    });
    // Người khác vừa tạo cùng lúc → kho đã có, cứ tải lại.
    if (loiTaoKho && !/already exists/i.test(loiTaoKho.message)) throw loiTaoKho;
    ({ error } = await taiLen());
  }
  if (error) throw error;

  return storage.from(KHO_ANH).getPublicUrl(ten).data.publicUrl;
}
