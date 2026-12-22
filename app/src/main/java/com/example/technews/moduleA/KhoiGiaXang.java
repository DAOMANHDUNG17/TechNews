package com.example.technews.moduleA;

import android.app.Activity;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhanHoiDuLieu;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Móc nối thẻ Giá xăng ở tab Tiện ích (layout/khoi_gia_xang.xml), gọi từ TienIchActivity.onResume().
// Số liệu từ GET /api/utilities/fuel-prices: kỳ điều chỉnh + giá Vùng 1 của 3 mặt hàng hay dùng.
public class KhoiGiaXang {

    private final Activity manHinh;
    private final View the;

    // (1) Khai báo view
    private TextView txtKyDieuChinh;
    private TextView txtThongBaoXang;
    private LinearLayout khungGia;

    // (2) Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới vào khung rồi tải số liệu
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        KhoiGiaXang khoi = new KhoiGiaXang(manHinh, khung);
        khung.addView(khoi.the);
        khoi.anhXa();
        khoi.ganSuKien();
        khoi.taiDuLieu();
    }

    private KhoiGiaXang(Activity manHinh, LinearLayout khung) {
        this.manHinh = manHinh;
        this.the = LayoutInflater.from(manHinh).inflate(R.layout.khoi_gia_xang, khung, false);
    }

    // Tìm các view trong thẻ
    private void anhXa() {
        txtKyDieuChinh = the.findViewById(R.id.txtKyDieuChinh);
        txtThongBaoXang = the.findViewById(R.id.txtThongBaoXang);
        khungGia = the.findViewById(R.id.khungGia);
    }

    // Bấm thẻ → màn Bảng giá xăng dầu (kể cả khi thẻ đang lỗi)
    private void ganSuKien() {
        the.setOnClickListener(v -> manHinh.startActivity(new Intent(manHinh, GiaXangActivity.class)));
    }

    // (3) Gọi API giá xăng
    private void taiDuLieu() {
        hienChuaCo(R.string.a_dang_tai_gia_xang);
        ApiClient.taoApi(ApiModuleA.class).layGiaXang()
                .enqueue(new Callback<PhanHoiDuLieu<BangGiaXang>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<BangGiaXang>> call,
                                           @NonNull Response<PhanHoiDuLieu<BangGiaXang>> phanHoi) {
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            hienGiaXang(phanHoi.body().data);
                        } else {
                            hienChuaCo(R.string.a_loi_gia_xang);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<BangGiaXang>> call, @NonNull Throwable loi) {
                        hienChuaCo(R.string.a_loi_gia_xang);
                    }
                });
    }

    // (4) Điền kỳ điều chỉnh và 3 dòng giá
    private void hienGiaXang(BangGiaXang bang) {
        String ngay = bang.ngayDieuChinh();
        txtKyDieuChinh.setText(manHinh.getString(R.string.a_ky_dieu_chinh, ngay));
        txtKyDieuChinh.setVisibility(ngay.isEmpty() ? View.GONE : View.VISIBLE);

        khungGia.removeAllViews();
        for (GiaXang matHang : bang.layHayDung()) {
            themDongGia(matHang);
        }
        khungGia.setVisibility(View.VISIBLE);
        txtThongBaoXang.setVisibility(View.GONE);
    }

    // Thêm 1 dòng (item_gia_xang.xml): tên bên trái, giá Vùng 1 bên phải
    private void themDongGia(GiaXang matHang) {
        View dong = LayoutInflater.from(manHinh).inflate(R.layout.item_gia_xang, khungGia, false);
        ((TextView) dong.findViewById(R.id.txtTenXang)).setText(matHang.name);
        ((TextView) dong.findViewById(R.id.txtGiaXang)).setText(manHinh.getString(R.string.a_gia_xang_don_vi,
                GiaXang.dinhDangGia(matHang.region1), matHang.donVi()));
        khungGia.addView(dong);
    }

    // Chưa có số liệu (đang tải / lỗi): chỉ hiện 1 câu
    private void hienChuaCo(int cau) {
        txtKyDieuChinh.setVisibility(View.GONE);
        khungGia.setVisibility(View.GONE);
        txtThongBaoXang.setText(cau);
        txtThongBaoXang.setVisibility(View.VISIBLE);
    }
}
