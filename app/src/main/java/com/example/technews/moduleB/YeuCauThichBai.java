package com.example.technews.moduleB;

// Dữ liệu gửi lên khi thích bài (POST /api/me/likes). Tên trường giống JSON của API.
public class YeuCauThichBai {
    public long article_id;

    // Tạo yêu cầu thích theo mã bài viết
    public YeuCauThichBai(long maBai) {
        this.article_id = maBai;
    }
}
