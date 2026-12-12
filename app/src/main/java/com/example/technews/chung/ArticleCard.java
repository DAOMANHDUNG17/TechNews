package com.example.technews.chung;

// Bài trong danh sách công khai (GET /api/articles). Tên trường giống JSON của API.
public class ArticleCard {
    public long id;
    public String title;
    public String image_url;
    public String summary;
    public long category_id;
    public String category_code;
    public String category_name;
    public String published_at;
}
