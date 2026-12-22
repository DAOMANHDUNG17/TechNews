package com.example.technews.moduleA;

import java.util.ArrayList;
import java.util.List;

// Bảng giá xăng dầu (GET /api/utilities/fuel-prices). Tên trường giống JSON của API.
public class BangGiaXang {

    // Mặt hàng hay dùng hiện ở thẻ tab Tiện ích, tìm theo tên có chứa
    private static final String[] HAY_DUNG = {"E5 RON 92", "RON 95-III", "0,05S"};

    public String source; // "Petrolimex"
    public String price_date; // "2026-12-17", có thể null
    public String updated_at;
    public List<GiaXang> items;

    // Kỳ điều chỉnh "2026-12-17" → "17/12/2026"; không có → ""
    public String ngayDieuChinh() {
        if (price_date == null) return "";
        String[] phan = price_date.split("-");
        return phan.length == 3 ? phan[2] + "/" + phan[1] + "/" + phan[0] : "";
    }

    // 3 mặt hàng hay dùng; thiếu loại nào (nguồn đổi tên) thì lấy 3 mặt hàng đầu
    public List<GiaXang> layHayDung() {
        List<GiaXang> ketQua = new ArrayList<>();
        for (String tuKhoa : HAY_DUNG) {
            for (GiaXang matHang : items) {
                if (matHang.name.contains(tuKhoa)) {
                    ketQua.add(matHang);
                    break;
                }
            }
        }
        if (ketQua.size() == HAY_DUNG.length) return ketQua;
        return items.subList(0, Math.min(HAY_DUNG.length, items.size()));
    }
}
