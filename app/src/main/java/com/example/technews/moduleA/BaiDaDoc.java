package com.example.technews.moduleA;

import com.example.technews.chung.ArticleCard;

// Bài trong Lịch sử đọc (GET /api/me/history) = bài như danh sách + lần đọc gần nhất. Tên trường giống JSON của API.
public class BaiDaDoc extends ArticleCard {
    public String last_read_at;
}
