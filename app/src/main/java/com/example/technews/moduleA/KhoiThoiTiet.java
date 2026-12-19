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

import java.util.Calendar;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Móc nối thẻ Thời tiết ở tab Tiện ích (layout/khoi_thoi_tiet.xml), gọi từ TienIchActivity.onResume().
// Số liệu từ GET /api/utilities/weather?city=<mã đã lưu ở CaiDatThoiTiet>, 4 ô = 4 ngày tới.
public class KhoiThoiTiet {

    // Số ô ngày hiện trong thẻ
    private static final int SO_NGAY = 4;

    private final Activity manHinh;
    private final View the;

    // (1) Khai báo view
    private TextView txtThanhPho;
    private TextView txtNhietDo;
    private TextView txtMoTaThoiTiet;
    private TextView txtChiTietThoiTiet;
    private LinearLayout khungCacNgay;

    // (2) Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới vào khung rồi tải số liệu
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        KhoiThoiTiet khoi = new KhoiThoiTiet(manHinh, khung);
        khung.addView(khoi.the);
        khoi.anhXa();
        khoi.ganSuKien();
        khoi.taiDuLieu();
    }

    private KhoiThoiTiet(Activity manHinh, LinearLayout khung) {
        this.manHinh = manHinh;
        this.the = LayoutInflater.from(manHinh).inflate(R.layout.khoi_thoi_tiet, khung, false);
    }

    // Tìm các view trong thẻ
    private void anhXa() {
        txtThanhPho = the.findViewById(R.id.txtThanhPho);
        txtNhietDo = the.findViewById(R.id.txtNhietDo);
        txtMoTaThoiTiet = the.findViewById(R.id.txtMoTaThoiTiet);
        txtChiTietThoiTiet = the.findViewById(R.id.txtChiTietThoiTiet);
        khungCacNgay = the.findViewById(R.id.khungCacNgay);
    }

    // Bấm thẻ → màn Thời tiết (kể cả khi thẻ đang lỗi)
    private void ganSuKien() {
        the.setOnClickListener(v -> manHinh.startActivity(new Intent(manHinh, ThoiTietActivity.class)));
    }

    // (3) Gọi API thời tiết của thành phố đã lưu
    private void taiDuLieu() {
        hienChuaCo(R.string.dang_tai);
        ApiClient.taoApi(ApiModuleA.class)
                .layThoiTiet(CaiDatThoiTiet.layMa(manHinh))
                .enqueue(new Callback<PhanHoiDuLieu<ThoiTiet>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<ThoiTiet>> call,
                                           @NonNull Response<PhanHoiDuLieu<ThoiTiet>> phanHoi) {
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            hienThoiTiet(phanHoi.body().data);
                        } else {
                            hienChuaCo(R.string.a_loi_thoi_tiet);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<ThoiTiet>> call, @NonNull Throwable loi) {
                        hienChuaCo(R.string.a_loi_thoi_tiet);
                    }
                });
    }

    // (4) Điền số liệu vào thẻ
    private void hienThoiTiet(ThoiTiet thoiTiet) {
        txtThanhPho.setText(manHinh.getString(R.string.a_thanh_pho, thoiTiet.city_name));
        txtNhietDo.setText(manHinh.getString(R.string.a_nhiet_do, ThoiTiet.lamTron(thoiTiet.current.temperature)));
        txtMoTaThoiTiet.setText(thoiTiet.current.description);
        txtChiTietThoiTiet.setText(manHinh.getString(R.string.a_do_am_gio,
                ThoiTiet.lamTron(thoiTiet.current.humidity), ThoiTiet.lamTron(thoiTiet.current.wind_speed)));

        // 4 ngày tới: daily[1] … daily[4] (daily[0] là hôm nay)
        khungCacNgay.removeAllViews();
        for (int i = 1; i <= SO_NGAY && i < thoiTiet.daily.size(); i++) {
            themONgay(thoiTiet.daily.get(i));
        }
        khungCacNgay.setVisibility(View.VISIBLE);
    }

    // Thêm 1 ô ngày (item_ngay_thoi_tiet.xml): thứ, emoji, cao / thấp
    private void themONgay(ThoiTiet.DuBaoNgay ngay) {
        View o = LayoutInflater.from(manHinh).inflate(R.layout.item_ngay_thoi_tiet, khungCacNgay, false);
        String[] thuNgan = manHinh.getResources().getStringArray(R.array.a_thu_ngan); // [0] = CN
        int thu = NgayLich.docNgay(ngay.date).get(Calendar.DAY_OF_WEEK) - Calendar.SUNDAY;
        ((TextView) o.findViewById(R.id.txtThu)).setText(thuNgan[thu]);
        ((TextView) o.findViewById(R.id.txtBieuTuong)).setText(ThoiTiet.bieuTuong(ngay.weather_code));
        ((TextView) o.findViewById(R.id.txtCaoThap)).setText(manHinh.getString(R.string.a_cao_thap,
                ThoiTiet.lamTron(ngay.temp_max), ThoiTiet.lamTron(ngay.temp_min)));
        khungCacNgay.addView(o);
    }

    // Chưa có số liệu (đang tải / lỗi): số để "—", ẩn 4 ô ngày, ghi 1 câu ở dòng mô tả
    private void hienChuaCo(int cau) {
        txtThanhPho.setText(manHinh.getString(R.string.a_thanh_pho, CaiDatThoiTiet.layTen(manHinh)));
        txtNhietDo.setText(R.string.a_nhiet_do_chua_co);
        txtMoTaThoiTiet.setText(cau);
        txtChiTietThoiTiet.setText(R.string.a_chi_tiet_thoi_tiet_chua_co);
        khungCacNgay.setVisibility(View.GONE);
    }
}
