// Kiểu dữ liệu dùng chung cho Backend và Frontend — theo "Mẫu dữ liệu dùng chung"
// trong docs/design.md (API / data contract). Chỉ khai báo type, không có code chạy.
// Tên trường giống tên cột database (snake_case). Ngày giờ: chuỗi ISO 8601 UTC.

// ===== Giá trị cố định =====
export type TrangThaiBai = "draft" | "published" | "hidden";
export type VaiTro = "student" | "admin";
export type TrangThaiTaiKhoan = "active" | "locked";
export type LoaiPhanHoi = "suggestion" | "app_bug" | "topic_request" | "broken_link";
export type TrangThaiPhanHoi = "new" | "in_progress" | "resolved";

/** Mã lỗi API (bảng "Mã lỗi" trong design.md). */
export type MaLoi =
  | "VALIDATION_ERROR" // 400
  | "UNAUTHENTICATED" // 401
  | "FORBIDDEN" // 403
  | "ACCOUNT_LOCKED" // 403
  | "NOT_FOUND" // 404
  | "DUPLICATE" // 409
  | "INVALID_STATE" // 409
  | "LIMIT_REACHED" // 429 — hết lượt dùng (AI)
  | "INTERNAL_ERROR" // 500
  | "UPSTREAM_ERROR"; // 502 — dịch vụ bên ngoài lỗi (thời tiết, tỷ giá, AI)

// ===== Dữ liệu =====
/** 1 danh mục của bài trong API công khai. */
export type DanhMucCuaBai = { id: number; code: string; name: string };

/** Bài trong danh sách công khai (đọc từ view public_articles). */
export type ArticleCard = {
  id: number;
  title: string;
  image_url: string | null;
  summary: string;
  /** category_* = danh mục chính. */
  category_id: number;
  category_code: string;
  category_name: string;
  /** Mọi danh mục đang hiển thị của bài, danh mục chính đứng đầu. */
  categories: DanhMucCuaBai[];
  published_at: string;
};

/** Chi tiết bài công khai = ArticleCard + nội dung đầy đủ. */
export type ArticleDetail = ArticleCard & {
  content: string;
  student_note: string | null;
  source_name: string;
  source_url: string;
  /** Hiểu nhanh: 3 ý chính Admin đã duyệt; null = chưa có, hoặc bài đã sửa sau khi duyệt. */
  quick_points: string[] | null;
};

/** 3 ý chính đã được Admin duyệt (trang Admin). is_outdated = true: bài đã sửa sau khi duyệt, App không hiện. */
export type QuickPoints = { points: string[]; is_outdated: boolean; updated_at: string };

/** Câu trả lời của AI trong khung chat (POST /api/me/ai-questions). remaining = số câu người này còn được hỏi hôm nay. */
export type AiAnswer = { answer: string; remaining: number };

/** Bài đã lưu (GET /api/me/favorites) = ArticleCard + saved_at (thời điểm lưu, ISO 8601 UTC). */
export type SavedArticle = ArticleCard & { saved_at: string };

/** GET /api/me/favorites/:articleId — bài này đã được người gọi lưu chưa. */
export type TrangThaiLuu = { saved: boolean };

/** POST /api/me/favorites — kết quả lưu bài. */
export type KetQuaLuuBai = { article_id: number; saved_at: string };

/** Bài ở trang Admin: mọi cột của bảng articles + category_name + extra_categories. */
export type AdminArticle = {
  id: number;
  title: string;
  /** category_* = danh mục chính. */
  category_id: number;
  category_name: string;
  /** Danh mục phụ (gồm cả danh mục đang ẩn), theo thứ tự trang Danh mục. */
  extra_categories: { id: number; name: string }[];
  image_url: string | null;
  summary: string | null;
  /** Danh sách Admin không trả content; chỉ có ở API chi tiết. */
  content?: string | null;
  student_note: string | null;
  source_name: string | null;
  source_url: string | null;
  status: TrangThaiBai;
  published_at: string | null;
  created_by: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: number;
  code: string;
  name: string;
  description: string | null;
  sort_order: number;
  /** Chỉ có ở API Admin. */
  is_visible?: boolean;
  /** Chỉ có ở API Admin. */
  article_count?: number;
};

export type Profile = {
  id: string; // UUID
  email: string;
  full_name: string;
  role: VaiTro;
  status: TrangThaiTaiKhoan;
  created_at: string;
};

/** Kết quả POST /api/auth/login. expires_at: chuỗi ISO 8601 UTC (lúc access_token hết hạn). */
export type KetQuaDangNhap = {
  access_token: string;
  refresh_token: string;
  expires_at: string;
  user: Profile;
};

export type Feedback = {
  id: number;
  type: LoaiPhanHoi;
  title: string;
  content: string;
  article_id: number | null;
  article_title: string | null;
  status: TrangThaiPhanHoi;
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
  /** Chỉ có ở API Admin. */
  user_email?: string;
  /** Chỉ có ở API Admin. */
  user_full_name?: string;
};

/** Video ngắn công khai (GET /api/videos). youtube_id: mã 11 ký tự; channel_name: tên kênh, để ghi nguồn. */
export type ShortVideo = {
  id: number;
  youtube_id: string;
  title: string;
  channel_name: string;
  created_at: string;
  like_count: number;
  comment_count: number;
  /** Người gọi đã tim video này chưa; không có token / token sai → false. */
  liked: boolean;
};

/** Video ở trang Admin (GET/POST /api/admin/videos, PATCH /api/admin/videos/:id). Không có liked. */
export type AdminShortVideo = Omit<ShortVideo, "liked"> & { is_visible: boolean; updated_at: string };

/** Bình luận video công khai (GET /api/videos/:id/comments). Không có email. */
export type ShortVideoComment = { id: number; content: string; author_name: string; created_at: string };

/** Bình luận video ở trang Admin (GET /api/admin/videos/:id/comments, PATCH /api/admin/video-comments/:id/status). */
export type AdminShortVideoComment = {
  id: number;
  video_id: number;
  content: string;
  status: "approved" | "hidden";
  created_at: string;
  user_email: string;
  user_full_name: string;
  /** true = hệ thống tự ẩn vì có từ cấm, Admin chưa xem lại. Admin đổi trạng thái → false. */
  auto_hidden: boolean;
  /** Từ cấm đã khớp lúc gửi (giữ cả khi Admin đã bỏ ẩn); không có → null. */
  blocked_word: string | null;
};

/** Số liệu trang Thống kê của Website Admin (GET /api/admin/stats). Mọi số đếm là number. */
export type AdminStats = {
  total_articles: number;
  published_articles: number;
  draft_articles: number;
  hidden_articles: number;
  total_categories: number;
  /** Phản hồi chưa xử lý xong: new + in_progress. */
  open_feedback: number;
  /**
   * Mọi danh mục (cả ẩn, cả 0 bài), thứ tự sort_order rồi name; count đếm mọi trạng thái bài, kể cả bài có
   * danh mục này làm danh mục phụ → 1 bài được đếm ở nhiều danh mục, tổng count có thể lớn hơn total_articles.
   */
  articles_by_category: { category_id: number; category_name: string; count: number }[];
};

// ===== Tín hiệu thời gian thực (Supabase Realtime Broadcast) =====
/**
 * Tên tín hiệu máy chủ gửi sau khi ghi xong. Tín hiệu chỉ báo "có thay đổi", không mang dữ liệu:
 * Web / App nhận xong tự gọi lại API cũ để lấy số liệu thật.
 *   binh_luan: có bình luận mới hoặc Admin đổi trạng thái bình luận
 *   tim:       có người thích / bỏ thích
 *   phan_hoi:  sinh viên gửi phản hồi hoặc Admin trả lời / đổi trạng thái
 */
export type SuKienTinHieu = "binh_luan" | "tim" | "phan_hoi";

/** Dữ liệu kèm tín hiệu: chỉ có mã số, không có nội dung, email hay tên. */
export type DuLieuTinHieu = {
  /** Bình luận / tim thuộc bài viết hay video ngắn (tín hiệu phan_hoi không có). */
  loai?: "bai" | "video";
  /** Mã bài, mã video hoặc mã phản hồi. */
  ma: number;
};

/** Cách nối kênh tín hiệu (GET /api/realtime). api_key là khóa công khai của Supabase, không phải khóa bí mật. */
export type CauHinhTinHieu = {
  websocket_url: string;
  api_key: string;
  channel: string;
};

// ===== Khung phản hồi của API =====
export type PhanTrangMeta = { page: number; limit: number; total: number };

/** Thành công: { "data": ... } */
export type PhanHoiThanhCong<T> = { data: T };

/** Danh sách có phân trang: { "data": [...], "meta": { page, limit, total } } */
export type PhanHoiDanhSach<T> = { data: T[]; meta: PhanTrangMeta };

/** Lỗi: { "error": { "code": "...", "message": "Câu tiếng Việt" } } */
export type PhanHoiLoi = { error: { code: MaLoi; message: string } };
