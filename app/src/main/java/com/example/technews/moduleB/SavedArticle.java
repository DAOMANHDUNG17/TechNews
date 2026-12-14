package com.example.technews.moduleB;

import com.example.technews.chung.ArticleCard;

// Bài viết trong danh sách đã lưu (GET /api/me/favorites). Tên trường giống JSON của API.
public class SavedArticle extends ArticleCard {
    public String saved_at;
}
