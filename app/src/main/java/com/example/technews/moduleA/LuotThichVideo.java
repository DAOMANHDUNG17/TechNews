package com.example.technews.moduleA;

// Số tim và trạng thái đã tim của người dùng hiện tại sau khi tim / bỏ tim video
// (POST /api/me/video-likes, DELETE /api/me/video-likes/{id}). Tên trường giống JSON của API.
public class LuotThichVideo {
    public int like_count;
    public boolean liked;
}
