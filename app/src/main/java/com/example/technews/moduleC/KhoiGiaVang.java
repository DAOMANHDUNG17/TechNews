package com.example.technews.moduleC;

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

import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Thẻ Giá vàng ở tab Tiện ích (C11 – Khánh, layout/khoi_gia_vang.xml), gọi từ TienIchActivity.onResume().
// Gọi GET /api/utilities/gold-prices, hiện loại đầu tiên. Trống → "Chưa có giá vàng"; lỗi → giữ "—", không báo.
public class KhoiGiaVang {

    // Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới (đang "—") rồi tải giá
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        View the = LayoutInflater.from(manHinh).inflate(R.layout.khoi_gia_vang, khung, false);
        the.setOnClickListener(v -> manHinh.startActivity(new Intent(manHinh, GiaVangActivity.class)));
        khung.addView(the);
        taiGia(manHinh, the);
    }

    // Gọi API; màn đã đóng thì bỏ qua kết quả
    private static void taiGia(Activity manHinh, View the) {
        ApiClient.taoApi(ApiModuleC.class).layGiaVang().enqueue(new Callback<PhanHoiDuLieu<List<GoldPrice>>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<List<GoldPrice>>> call,
                                   @NonNull Response<PhanHoiDuLieu<List<GoldPrice>>> phanHoi) {
                if (manHinh.isFinishing() || manHinh.isDestroyed()) return;
                if (!phanHoi.isSuccessful() || phanHoi.body() == null || phanHoi.body().data == null) return;
                List<GoldPrice> danhSach = phanHoi.body().data;
                if (danhSach.isEmpty()) {
                    hienTrong(the);
                } else {
                    hienGia(the, danhSach.get(0));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<List<GoldPrice>>> call, @NonNull Throwable loi) {
                // Lỗi mạng: giữ nguyên "—"
            }
        });
    }

    // Hiển thị: chưa có loại vàng nào
    private static void hienTrong(View the) {
        TextView txtTenVang = the.findViewById(R.id.txtTenVang);
        txtTenVang.setText(R.string.c_chua_co_gia_vang);
        the.findViewById(R.id.txtDoiMua).setVisibility(View.GONE);
        the.findViewById(R.id.txtDoiBan).setVisibility(View.GONE);
    }

    // Hiển thị: tên, giá Mua/Bán kèm ▲/▼, giờ cập nhật của loại đầu tiên
    private static void hienGia(View the, GoldPrice vang) {
        TextView txtTenVang = the.findViewById(R.id.txtTenVang);
        TextView txtGiaMua = the.findViewById(R.id.txtGiaMua);
        TextView txtDoiMua = the.findViewById(R.id.txtDoiMua);
        TextView txtGiaBan = the.findViewById(R.id.txtGiaBan);
        TextView txtDoiBan = the.findViewById(R.id.txtDoiBan);
        TextView txtCapNhatVang = the.findViewById(R.id.txtCapNhatVang);

        txtTenVang.setText(vang.name);
        txtGiaMua.setText(DinhDangGia.giaDep(vang.buy_price));
        txtGiaBan.setText(DinhDangGia.giaDep(vang.sell_price));
        DinhDangGia.ganChenhLech(txtDoiMua, vang.buy_change);
        DinhDangGia.ganChenhLech(txtDoiBan, vang.sell_change);
        String gio = DinhDangGia.gioCapNhat(vang.updated_at);
        if (!gio.isEmpty()) {
            txtCapNhatVang.setText(the.getContext().getString(R.string.c_cap_nhat_vang, gio));
        }
    }
}
