package com.example.technews.moduleB;

import com.example.technews.chung.ArticleCard;

import java.util.List;

// Chi tiết bài viết công khai (GET /api/articles/{id}). Tên trường giống JSON của API.
public class ArticleDetail extends ArticleCard {
    public String content;
    public String student_note;
    public String source_name;
    public String source_url;
    public List<String> quick_points; // 3 ý chính Admin đã duyệt, chưa có → null
}
