package com.example.technews.moduleB;

// Dữ liệu gửi lên khi báo link lỗi (POST /api/me/feedback). Tên trường giống JSON của API.
public class YeuCauBaoLoi {
    public String type;
    public String title;
    public String content;
    public long article_id;

    // Tạo yêu cầu báo link lỗi gắn với mã bài viết
    public YeuCauBaoLoi(String tieuDe, String noiDung, long maBai) {
        this.type = "broken_link";
        this.title = tieuDe;
        this.content = noiDung;
        this.article_id = maBai;
    }
}
