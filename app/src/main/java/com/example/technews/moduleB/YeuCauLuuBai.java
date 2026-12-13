package com.example.technews.moduleB;

// Dữ liệu gửi lên khi lưu bài (POST /api/me/favorites). Tên trường giống JSON của API.
public class YeuCauLuuBai {
    public long article_id;

    // Tạo yêu cầu lưu theo mã bài viết
    public YeuCauLuuBai(long maBai) {
        this.article_id = maBai;
    }
}
