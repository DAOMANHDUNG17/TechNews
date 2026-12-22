package com.example.technews.moduleA;

// 1 video ngắn trong GET /api/videos (VIDEO-BE1). Máy chủ chỉ giữ mã video YouTube, App phát bằng trình phát YouTube.
// liked: người đang đăng nhập đã tim video chưa (VIDEO-BE2); chưa đăng nhập thì luôn false.
// App đổi thẳng like_count, liked, comment_count sau khi tim / bình luận (VIDEO-APP2).
public class VideoNgan {
    public long id;
    public String youtube_id;
    public String title;
    public String channel_name;
    public String created_at;
    public int like_count;
    public int comment_count;
    public boolean liked;
}
