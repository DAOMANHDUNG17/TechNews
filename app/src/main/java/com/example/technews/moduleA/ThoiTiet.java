package com.example.technews.moduleA;

import java.util.List;

// Thời tiết của 1 thành phố (GET /api/utilities/weather?city=). Tên trường giống JSON của API.
public class ThoiTiet {
    public String city_code;
    public String city_name;
    public String updated_at;     // lúc máy chủ lấy số liệu (ISO)
    public HienTai current;
    public List<DuBaoNgay> daily; // 7 ngày, [0] = hôm nay

    // Thời tiết hiện tại
    public static class HienTai {
        public double temperature;
        public double humidity;
        public double wind_speed;
        public int weather_code;
        public String description;
    }

    // Dự báo 1 ngày
    public static class DuBaoNgay {
        public String date;         // "2026-12-19"
        public double temp_max;
        public double temp_min;
        public Integer rain_chance; // có thể null
        public int weather_code;
        public String description;
    }

    // Đổi mã thời tiết (weather_code) thành emoji, dùng chung cho thẻ Tiện ích và màn Thời tiết
    public static String bieuTuong(int ma) {
        if (ma == 0) return "☀️";
        if (ma == 1 || ma == 2) return "🌤️";
        if (ma == 3) return "☁️";
        if (ma == 45 || ma == 48) return "🌫️";
        if (ma >= 51 && ma <= 57) return "🌦️";
        if ((ma >= 61 && ma <= 67) || (ma >= 80 && ma <= 82)) return "🌧️";
        if ((ma >= 71 && ma <= 77) || ma == 85 || ma == 86) return "❄️";
        if (ma >= 95 && ma <= 99) return "⛈️";
        return "🌡️";
    }

    // Làm tròn số đo để hiển thị (24.4 → 24)
    public static int lamTron(double so) {
        return (int) Math.round(so);
    }
}
