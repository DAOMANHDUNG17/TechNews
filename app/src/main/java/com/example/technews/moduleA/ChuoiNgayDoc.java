package com.example.technews.moduleA;

// Chuỗi ngày đọc (GET /api/me/reading-streak). Tên trường giống JSON của API.
public class ChuoiNgayDoc {
    public int current_streak;  // số ngày liên tiếp hiện tại
    public int longest_streak;  // kỷ lục
    public boolean read_today;  // hôm nay đã đọc chưa
    public int total_days;      // tổng số ngày có đọc
}
