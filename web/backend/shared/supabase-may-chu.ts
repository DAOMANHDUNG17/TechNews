import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Tạo kết nối Supabase phía máy chủ. Key đọc từ web/.env.local (không commit).
// Không bao giờ in giá trị key ra log.

type TenBien = "SUPABASE_URL" | "SUPABASE_ANON_KEY" | "SUPABASE_SERVICE_ROLE_KEY";

/** Đọc biến môi trường; thiếu hoặc rỗng → ném lỗi (chỉ nêu tên biến, không nêu giá trị). */
function docBienMoiTruong(ten: TenBien): string {
  const giaTri = process.env[ten]?.trim();
  if (!giaTri) {
    throw new Error(`Thiếu biến môi trường ${ten} (kiểm tra web/.env.local rồi khởi động lại npm run dev)`);
  }
  return giaTri;
}

// Máy chủ không có trình duyệt: không lưu phiên, không tự làm mới token.
const tuyChonMayChu = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

/**
 * Kết nối bằng service_role: bỏ qua RLS, đọc/ghi mọi bảng.
 * Chỉ dùng trong backend, SAU KHI đã kiểm tra quyền người gọi.
 */
export function taoSupabaseQuanTri(): SupabaseClient {
  return createClient(
    docBienMoiTruong("SUPABASE_URL"),
    docBienMoiTruong("SUPABASE_SERVICE_ROLE_KEY"),
    tuyChonMayChu,
  );
}

/**
 * Kết nối bằng anon key: bị RLS giới hạn như khách.
 * Dùng cho Supabase Auth (đăng nhập, đăng ký, làm mới token — W03).
 */
export function taoSupabaseCongKhai(): SupabaseClient {
  return createClient(
    docBienMoiTruong("SUPABASE_URL"),
    docBienMoiTruong("SUPABASE_ANON_KEY"),
    tuyChonMayChu,
  );
}
