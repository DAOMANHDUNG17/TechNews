package com.example.technews.moduleC;

// 1 phản hồi của người đang đăng nhập (GET /api/me/feedback).
// type: suggestion | app_bug | topic_request | broken_link; status: new | in_progress | resolved
public class Feedback {
    public long id;
    public String type;
    public String title;
    public String content;
    public Long article_id;      // null nếu không gắn bài
    public String article_title; // null nếu không gắn bài
    public String status;
    public String admin_reply;   // null nếu Admin chưa trả lời
    public String replied_at;
    public String created_at;
    public String updated_at;
}
