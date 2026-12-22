package com.example.technews.chung;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Đổi ngày giờ ISO của API (vd. 2026-12-03T07:50:05.413561+00:00) sang "dd/MM/yyyy HH:mm" giờ Việt Nam
public class NgayGio {

    // Tách: ngày giờ đến giây | phần lẻ giây (bỏ qua) | múi giờ (Z hoặc +hh:mm)
    private static final Pattern MAU_ISO =
            Pattern.compile("^(\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2})(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})$");

    // Trả chuỗi hiển thị; null hoặc sai định dạng → ""
    public static String hienThi(String iso) {
        if (iso == null) return "";
        Matcher khop = MAU_ISO.matcher(iso.trim());
        if (!khop.matches()) return "";
        try {
            String muiGio = khop.group(3).equals("Z") ? "+0000" : khop.group(3).replace(":", "");
            SimpleDateFormat docVao = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssZ", Locale.US);
            docVao.setLenient(false);
            Date thoiDiem = docVao.parse(khop.group(1) + muiGio);
            SimpleDateFormat hienRa = new SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.US);
            hienRa.setTimeZone(TimeZone.getTimeZone("Asia/Ho_Chi_Minh"));
            return hienRa.format(thoiDiem);
        } catch (Exception e) {
            return "";
        }
    }
}
