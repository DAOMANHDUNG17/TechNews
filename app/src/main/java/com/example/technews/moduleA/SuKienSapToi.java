package com.example.technews.moduleA;

import android.content.Context;

import com.example.technews.R;

import java.util.List;

// Các ngày đặc biệt sắp tới (GET /api/utilities/calendar/upcoming, GD2-SUKIEN). Tên trường giống JSON của API.
public class SuKienSapToi {
    public String from;      // hôm nay (giờ Việt Nam), "2026-12-21"
    public String to;        // ngày cuối được xét
    public List<Muc> items;  // ngày tăng dần; rỗng = không có sự kiện

    // 1 mục: 1 sự kiện của 1 ngày
    public static class Muc {
        public String date;        // "2026-12-24"
        public String weekday;     // "Thứ Năm"
        public int days_left;      // 0 = hôm nay
        public String title;       // "Đêm Giáng sinh", "Rằm tháng Một"...
        public String type;        // "holiday" (ngày lễ) | "lunar_day" (mùng 1, rằm)
        public boolean is_day_off; // ngày nghỉ lễ chính thức
        public AmLich lunar;

        // Mùng 1 / rằm âm lịch (để tô màu phụ, khác ngày lễ)
        public boolean laNgayAm() {
            return "lunar_day".equals(type);
        }

        // "24/12"
        public String chuNgayNgan() {
            String[] phan = date.split("-");
            return Integer.parseInt(phan[2]) + "/" + Integer.parseInt(phan[1]);
        }

        // "3/11 âm", tháng nhuận "3/4 nhuận âm"
        public String chuAmLich(Context context) {
            int mau = lunar.is_leap_month ? R.string.a_am_ngan_nhuan : R.string.a_am_ngan;
            return context.getString(mau, lunar.day, lunar.month);
        }

        // Cột phải ở màn Lịch: "Hôm nay" / "Ngày mai" / "Còn N ngày"
        public String chuConLai(Context context) {
            if (days_left <= 0) return context.getString(R.string.a_hom_nay);
            if (days_left == 1) return context.getString(R.string.a_ngay_mai);
            return context.getString(R.string.a_con_n_ngay, days_left);
        }

        // Cuối dòng "Sắp tới" ở thẻ Lịch: "ngày mai" / "còn N ngày"
        public String chuConLaiThuong(Context context) {
            if (days_left == 1) return context.getString(R.string.a_ngay_mai_thuong);
            return context.getString(R.string.a_con_n_ngay_thuong, days_left);
        }
    }

    // Phần âm lịch của mục
    public static class AmLich {
        public int day;
        public int month;
        public boolean is_leap_month; // tháng nhuận
    }
}
