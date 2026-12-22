// Kiểu dữ liệu riêng của trang Bình luận (GĐ2-BL-FE).
// Khớp API /api/admin/comments (backend/moduleC/quan-ly-binh-luan, Swagger Module C).

export type TrangThaiBinhLuan = "pending" | "approved" | "hidden";

export type BinhLuanAdmin = {
  id: number;
  article_id: number;
  /** Có cả khi bài đã ẩn. */
  article_title: string;
  content: string;
  status: TrangThaiBinhLuan;
  created_at: string;
  /** Lúc hệ thống lọc hoặc Admin đổi trạng thái gần nhất. */
  reviewed_at: string | null;
  user_email: string;
  /** Có thể là chuỗi rỗng. */
  user_full_name: string;
  /** Họ tên (không có thì email) Admin đổi trạng thái gần nhất; tự ẩn → "Tự động"; chưa ai đổi → null. */
  reviewed_by_name: string | null;
  /** true = hệ thống tự ẩn vì có từ cấm, Admin chưa đổi tay (GĐ2-LOC). */
  auto_hidden: boolean;
  /** Từ cấm đã khớp lúc gửi. */
  blocked_word: string | null;
};
