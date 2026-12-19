package com.example.technews.moduleA;

import android.content.Context;
import android.text.TextUtils;

import com.example.technews.R;

import java.util.Calendar;
import java.util.GregorianCalendar;
import java.util.List;
import java.util.Locale;

// Lịch của 1 ngày (GET /api/utilities/calendar). Tên trường giống JSON của API.
public class NgayLich {
    public String date;          // "2026-12-18"
    public String weekday;       // "Thứ Sáu"
    public AmLich lunar;
    public List<String> events;  // rỗng = không có sự kiện

    // Phần âm lịch của ngày
    public static class AmLich {
        public int day;
        public int month;
        public int year;
        public boolean is_leap_month; // tháng nhuận
        public String year_name;      // can chi, vd. "Bính Ngọ"
    }

    // Ngày âm để hiển thị: "10/11", tháng nhuận thì "1/6 (nhuận)"
    public String chuNgayAm(Context context) {
        int mau = lunar.is_leap_month ? R.string.a_ngay_am_nhuan : R.string.a_ngay_am;
        return context.getString(mau, lunar.day, lunar.month);
    }

    // Các sự kiện nối bằng " · ", không có thì "Không có sự kiện"
    public String chuSuKien(Context context) {
        if (events == null || events.isEmpty()) return context.getString(R.string.a_khong_co_su_kien);
        return TextUtils.join(" · ", events);
    }

    // Đổi "2026-12-18" của API thành Calendar (tháng của Calendar đếm từ 0)
    public static Calendar docNgay(String ngay) {
        String[] phan = ngay.split("-");
        return new GregorianCalendar(Integer.parseInt(phan[0]),
                Integer.parseInt(phan[1]) - 1, Integer.parseInt(phan[2]));
    }

    // Ghép năm, tháng (1–12), ngày thành "2026-12-18" để gửi API
    public static String ghiNgay(int nam, int thang, int ngay) {
        return String.format(Locale.US, "%04d-%02d-%02d", nam, thang, ngay);
    }
}
