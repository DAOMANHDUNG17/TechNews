package com.example.technews.moduleB;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.List;
import java.util.Locale;

// Tỷ giá tham khảo 8 ngoại tệ (GET /api/utilities/exchange-rates). Tên trường giống JSON của API.
public class TyGia {
    public String updated_at;
    public String source_name;
    public String source_url;
    public List<NgoaiTe> rates;

    // 1 ngoại tệ trong danh sách tỷ giá
    public static class NgoaiTe {
        public String code;
        public String name;
        public String flag;
        public double vnd;
        public Double change_percent;
    }

    // Ký hiệu định dạng số kiểu Việt Nam: dấu chấm ngăn nghìn, dấu phẩy thập phân
    private static DecimalFormatSymbols kyHieuVietNam() {
        DecimalFormatSymbols kyHieu = new DecimalFormatSymbols(new Locale("vi", "VN"));
        kyHieu.setGroupingSeparator('.');
        kyHieu.setDecimalSeparator(',');
        return kyHieu;
    }

    // Định dạng VND làm tròn tới đồng, có dấu chấm ngăn nghìn (vd. 26.072)
    public static String dinhDangVnd(double soTien) {
        DecimalFormat dinhDang = new DecimalFormat("#,##0", kyHieuVietNam());
        return dinhDang.format(Math.round(soTien));
    }

    // Định dạng ngoại tệ làm tròn 2 chữ số thập phân, có dấu chấm ngăn nghìn (vd. 38,36)
    public static String dinhDangNgoaiTe(double soTien) {
        DecimalFormat dinhDang = new DecimalFormat("#,##0.00", kyHieuVietNam());
        return dinhDang.format(soTien);
    }

    // Định dạng phần trăm thay đổi 2 chữ số thập phân không dấu (vd. 0,12)
    public static String dinhDangPhanTram(double phanTram) {
        DecimalFormat dinhDang = new DecimalFormat("0.00", kyHieuVietNam());
        return dinhDang.format(Math.abs(phanTram));
    }
}
