package com.example.technews.moduleB;

import android.app.Activity;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhanHoiDuLieu;

import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Móc nối thẻ Ngoại tệ ở tab Tiện ích (layout/khoi_ngoai_te.xml), gọi từ TienIchActivity.onResume().
// Gọi GET /api/utilities/exchange-rates, đổ 8 ô ngoại tệ vuốt ngang; lỗi thì giữ ô mẫu "—", không Toast.
public class KhoiNgoaiTe {

    // Mã các ô mẫu khi đang tải hoặc khi gọi API lỗi
    private static final int[] O_MAU = {R.string.b_ngoai_te_usd, R.string.b_ngoai_te_eur, R.string.b_ngoai_te_jpy};

    private final Activity manHinh;
    private final View the;
    private LinearLayout khungDanhSachNgoaiTe;
    private TextView txtNguonTyGia;

    // Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới rồi gọi API lấy tỷ giá thật
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        KhoiNgoaiTe khoi = new KhoiNgoaiTe(manHinh, khung);
        khung.addView(khoi.the);
        khoi.anhXa();
        khoi.ganSuKien();
        khoi.hienOMau();
        khoi.taiDuLieu();
    }

    private KhoiNgoaiTe(Activity manHinh, LinearLayout khung) {
        this.manHinh = manHinh;
        this.the = LayoutInflater.from(manHinh).inflate(R.layout.khoi_ngoai_te, khung, false);
    }

    // Tìm các view trong thẻ
    private void anhXa() {
        khungDanhSachNgoaiTe = the.findViewById(R.id.khungDanhSachNgoaiTe);
        txtNguonTyGia = the.findViewById(R.id.txtNguonTyGia);
    }

    // Bấm thẻ -> mở màn Tỷ giá ngoại tệ
    private void ganSuKien() {
        the.setOnClickListener(v -> moTyGia(manHinh));
    }

    // Gọi API GET /api/utilities/exchange-rates; lỗi thì giữ nguyên ô mẫu, không Toast
    private void taiDuLieu() {
        ApiClient.taoApi(ApiModuleB.class)
                .layTyGia()
                .enqueue(new Callback<PhanHoiDuLieu<TyGia>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<TyGia>> call,
                                           @NonNull Response<PhanHoiDuLieu<TyGia>> phanHoi) {
                        if (manHinh.isFinishing() || manHinh.isDestroyed()) return;
                        if (phanHoi.isSuccessful() && phanHoi.body() != null
                                && phanHoi.body().data != null
                                && phanHoi.body().data.rates != null
                                && !phanHoi.body().data.rates.isEmpty()) {
                            hienDuLieu(phanHoi.body().data);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<TyGia>> call, @NonNull Throwable loi) {
                        // Mất mạng hoặc lỗi máy chủ -> giữ ô mẫu "—", không Toast
                    }
                });
    }

    // Hiện 3 ô mẫu USD, EUR, JPY với giá "—"
    private void hienOMau() {
        khungDanhSachNgoaiTe.removeAllViews();
        LayoutInflater boTaoView = LayoutInflater.from(manHinh);
        for (int i = 0; i < O_MAU.length; i++) {
            View o = boTaoView.inflate(R.layout.item_ngoai_te, khungDanhSachNgoaiTe, false);
            TextView txtMaNgoaiTe = o.findViewById(R.id.txtMaNgoaiTe);
            txtMaNgoaiTe.setText(O_MAU[i]);
            if (i == O_MAU.length - 1) {
                o.findViewById(R.id.vachNgoaiTe).setVisibility(View.GONE);
            }
            o.setOnClickListener(v -> moTyGia(manHinh));
            khungDanhSachNgoaiTe.addView(o);
        }
    }

    // Đổ 8 ô ngoại tệ thật theo đúng thứ tự API trả về
    private void hienDuLieu(TyGia tyGia) {
        khungDanhSachNgoaiTe.removeAllViews();
        LayoutInflater boTaoView = LayoutInflater.from(manHinh);
        List<TyGia.NgoaiTe> danhSach = tyGia.rates;

        for (int i = 0; i < danhSach.size(); i++) {
            TyGia.NgoaiTe muc = danhSach.get(i);
            View o = boTaoView.inflate(R.layout.item_ngoai_te, khungDanhSachNgoaiTe, false);
            TextView txtMaNgoaiTe = o.findViewById(R.id.txtMaNgoaiTe);
            TextView txtGiaNgoaiTe = o.findViewById(R.id.txtGiaNgoaiTe);
            TextView txtDoiNgoaiTe = o.findViewById(R.id.txtDoiNgoaiTe);

            String co = muc.flag != null ? muc.flag : "";
            String ma = muc.code != null ? muc.code : "";
            txtMaNgoaiTe.setText(manHinh.getString(R.string.b_co_va_ma, co, ma).trim());
            txtGiaNgoaiTe.setText(TyGia.dinhDangVnd(muc.vnd));

            // Hiển thị % thay đổi: > 0 màu xanh (mau_tang), < 0 màu đỏ (mau_giam), null/0 thì ẩn
            if (muc.change_percent != null && muc.change_percent > 0) {
                txtDoiNgoaiTe.setText(manHinh.getString(R.string.b_ty_gia_tang,
                        TyGia.dinhDangPhanTram(muc.change_percent)));
                txtDoiNgoaiTe.setTextColor(ContextCompat.getColor(manHinh, R.color.mau_tang));
                txtDoiNgoaiTe.setVisibility(View.VISIBLE);
            } else if (muc.change_percent != null && muc.change_percent < 0) {
                txtDoiNgoaiTe.setText(manHinh.getString(R.string.b_ty_gia_giam,
                        TyGia.dinhDangPhanTram(muc.change_percent)));
                txtDoiNgoaiTe.setTextColor(ContextCompat.getColor(manHinh, R.color.mau_giam));
                txtDoiNgoaiTe.setVisibility(View.VISIBLE);
            } else {
                txtDoiNgoaiTe.setVisibility(View.GONE);
            }

            if (i == danhSach.size() - 1) {
                o.findViewById(R.id.vachNgoaiTe).setVisibility(View.GONE);
            }
            o.setOnClickListener(v -> moTyGia(manHinh));
            khungDanhSachNgoaiTe.addView(o);
        }

        if (tyGia.source_name != null && !tyGia.source_name.trim().isEmpty()) {
            txtNguonTyGia.setText(manHinh.getString(R.string.b_nguon_ty_gia_the, tyGia.source_name.trim()));
        }
    }

    // Mở màn Tỷ giá ngoại tệ
    private static void moTyGia(Activity manHinh) {
        manHinh.startActivity(new Intent(manHinh, TyGiaActivity.class));
    }
}
