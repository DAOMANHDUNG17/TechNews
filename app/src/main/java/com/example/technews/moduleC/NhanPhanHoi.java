package com.example.technews.moduleC;

import com.example.technews.R;

// Đổi mã loại và mã trạng thái phản hồi của API sang chữ tiếng Việt và màu (dùng chung cho danh sách và chi tiết)
public class NhanPhanHoi {

    // Tên loại phản hồi
    public static int tenLoai(String loai) {
        if ("suggestion".equals(loai)) return R.string.c_loai_gop_y;
        if ("app_bug".equals(loai)) return R.string.c_loai_loi_app;
        if ("topic_request".equals(loai)) return R.string.c_loai_de_xuat;
        if ("broken_link".equals(loai)) return R.string.c_loai_link_loi;
        return R.string.c_loai_khac;
    }

    // Tên trạng thái xử lý
    public static int tenTrangThai(String trangThai) {
        if ("in_progress".equals(trangThai)) return R.string.c_trang_thai_dang_xu_ly;
        if ("resolved".equals(trangThai)) return R.string.c_trang_thai_da_xu_ly;
        return R.string.c_trang_thai_moi;
    }

    // Màu chữ trạng thái: Mới = xám, Đang xử lý = màu chính, Đã xử lý = đen
    public static int mauTrangThai(String trangThai) {
        if ("in_progress".equals(trangThai)) return R.color.mau_chinh;
        if ("resolved".equals(trangThai)) return R.color.mau_chu;
        return R.color.mau_chu_phu;
    }
}
