package com.example.technews.moduleA;

// 1 video ngắn trong GET /api/videos (VIDEO-BE1). Máy chủ chỉ giữ mã video YouTube, App phát bằng trình phát YouTube.
// liked: để sẵn cho VIDEO-APP2 (tim), API hiện chưa trả nên luôn false.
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
