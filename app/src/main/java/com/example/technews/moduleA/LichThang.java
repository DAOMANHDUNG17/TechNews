package com.example.technews.moduleA;

import java.util.List;

// Lịch của 1 tháng (GET /api/utilities/calendar/month). Tên trường giống JSON của API.
public class LichThang {
    public int year;
    public int month;
    public List<NgayTrongThang> days;

    // 1 ngày trong lưới lịch tháng
    public static class NgayTrongThang {
        public String date;        // "2026-12-18"
        public int day;
        public int weekday;        // 1 = Thứ Hai … 7 = Chủ nhật
        public int lunar_day;
        public int lunar_month;
        public boolean is_leap_month;
        public boolean is_today;   // hôm nay theo giờ Việt Nam
        public List<String> events;
    }
}
