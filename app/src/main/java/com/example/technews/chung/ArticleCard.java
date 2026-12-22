package com.example.technews.chung;

import java.util.List;

// Bài trong danh sách công khai (GET /api/articles). Tên trường giống JSON của API.
public class ArticleCard {
    public long id;
    public String title;
    public String image_url;
    public String summary;
    // category_* = danh mục chính
    public long category_id;
    public String category_code;
    public String category_name;
    // Mọi danh mục đang hiện của bài, danh mục chính đứng đầu (mỗi mục chỉ có id, code, name)
    public List<Category> categories;
    public String published_at;
}
