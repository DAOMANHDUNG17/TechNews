package com.example.technews.moduleC;

// 1 bình luận. Bình luận của bài (GET /api/articles/{id}/comments) có author_name;
// bình luận của tôi (GET /api/me/comments) có article_id, article_title, status, reviewed_at.
// status: pending | approved | hidden
public class Comment {
    public long id;
    public String content;
    public String author_name;
    public long article_id;
    public String article_title;
    public String status;
    public String created_at;
    public String reviewed_at; // null nếu Admin chưa duyệt / ẩn
}
