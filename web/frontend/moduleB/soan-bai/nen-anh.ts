// Đổi ảnh bất kỳ mà trình duyệt đọc được (JPG, PNG, WebP, GIF, BMP, AVIF, SVG...) thành 1 ảnh WebP gọn
// trước khi tải lên: ảnh chụp điện thoại 5–10 MB còn vài trăm KB, và bỏ luôn vị trí GPS kèm trong ảnh.

const CANH_DAI_TOI_DA = 1600;
const CHAT_LUONG = 0.85;

/** Ảnh không mở được (file hỏng, HEIC trên Chrome/Edge, không phải ảnh) → ném lỗi có câu tiếng Việt. */
export async function nenAnh(file: File): Promise<Blob> {
  const linkTam = URL.createObjectURL(file);
  try {
    const anh = new Image();
    anh.src = linkTam;
    try {
      await anh.decode();
    } catch {
      throw new Error("Không mở được file này. Hãy chọn ảnh khác (JPG, PNG, WebP, GIF...)");
    }

    // SVG không ghi kích thước có thể cho 0 → vẽ ở cỡ tối đa
    const rong = anh.naturalWidth || CANH_DAI_TOI_DA;
    const cao = anh.naturalHeight || CANH_DAI_TOI_DA;
    const tiLe = Math.min(1, CANH_DAI_TOI_DA / Math.max(rong, cao));

    const khung = document.createElement("canvas");
    khung.width = Math.max(1, Math.round(rong * tiLe));
    khung.height = Math.max(1, Math.round(cao * tiLe));
    khung.getContext("2d")?.drawImage(anh, 0, 0, khung.width, khung.height);

    // Trình duyệt không ghi được WebP (Safari cũ) tự trả PNG — máy chủ nhận cả hai
    const ketQua = await new Promise<Blob | null>((xong) => khung.toBlob(xong, "image/webp", CHAT_LUONG));
    if (!ketQua) throw new Error("Không xử lý được ảnh này, vui lòng chọn ảnh khác");
    return ketQua;
  } finally {
    URL.revokeObjectURL(linkTam);
  }
}
