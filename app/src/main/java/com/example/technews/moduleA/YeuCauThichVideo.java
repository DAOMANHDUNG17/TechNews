package com.example.technews.moduleA;

// Dữ liệu gửi lên khi tim video (POST /api/me/video-likes). Tên trường giống JSON của API.
public class YeuCauThichVideo {
    public long video_id;

    // Tạo yêu cầu tim theo mã video (mã trong database, không phải mã YouTube)
    public YeuCauThichVideo(long maVideo) {
        this.video_id = maVideo;
    }
}
