package com.example.technews.moduleA;

// Dữ liệu gửi lên khi ghi lịch sử đọc (POST /api/me/history). Tên trường giống JSON của API.
public class YeuCauGhiDoc {
    public long article_id;

    // Tạo yêu cầu ghi theo mã bài viết
    public YeuCauGhiDoc(long maBai) {
        this.article_id = maBai;
    }
}
