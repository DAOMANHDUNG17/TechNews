package com.example.technews.moduleA;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.XuLyLoi;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Bảng giá xăng dầu (GĐ2 – Dũng): giá Vùng 1, Vùng 2 của mọi mặt hàng.
// API: GET /api/utilities/fuel-prices
public class GiaXangActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;
    private LinearLayout khungNoiDung;
    private LinearLayout khungBangGia;
    private TextView txtNguonXang;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_gia_xang);
        tranhThanhHeThong();
        anhXa();
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        taiDuLieu();
    }

    // Không để thanh trạng thái / thanh điều hướng che nội dung
    private void tranhThanhHeThong() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets thanhHeThong = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(thanhHeThong.left, thanhHeThong.top, thanhHeThong.right, thanhHeThong.bottom);
            return insets;
        });
    }

    // Tìm các view trong XML
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.a_tieu_de_gia_xang);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);
        khungNoiDung = findViewById(R.id.khungNoiDung);
        khungBangGia = findViewById(R.id.khungBangGia);
        txtNguonXang = findViewById(R.id.txtNguonXang);
    }

    // (3) Gọi API giá xăng
    private void taiDuLieu() {
        hienDangTai();
        ApiClient.taoApi(ApiModuleA.class).layGiaXang()
                .enqueue(new Callback<PhanHoiDuLieu<BangGiaXang>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<BangGiaXang>> call,
                                           @NonNull Response<PhanHoiDuLieu<BangGiaXang>> phanHoi) {
                        if (isFinishing() || isDestroyed()) return;
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            hienBangGia(phanHoi.body().data);
                        } else {
                            hienLoi(XuLyLoi.layThongBao(phanHoi));
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<BangGiaXang>> call, @NonNull Throwable loi) {
                        if (isFinishing() || isDestroyed()) return;
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // (4) Hiển thị: đang tải
    private void hienDangTai() {
        khungNoiDung.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị câu lỗi màu đỏ kèm nút Thử lại
    private void hienLoi(String cauLoi) {
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setText(cauLoi);
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Hiển thị mọi mặt hàng và dòng nguồn
    private void hienBangGia(BangGiaXang bang) {
        khungBangGia.removeAllViews();
        for (GiaXang matHang : bang.items) {
            themDongGia(matHang);
        }

        String ngay = bang.ngayDieuChinh();
        txtNguonXang.setText(ngay.isEmpty()
                ? getString(R.string.a_nguon_gia_xang_khong_ky, bang.source)
                : getString(R.string.a_nguon_gia_xang, bang.source, ngay));

        pbDangTai.setVisibility(View.GONE);
        khungNoiDung.setVisibility(View.VISIBLE);
    }

    // Thêm 1 dòng của bảng (item_dong_gia_xang.xml)
    private void themDongGia(GiaXang matHang) {
        View dong = LayoutInflater.from(this).inflate(R.layout.item_dong_gia_xang, khungBangGia, false);
        ((TextView) dong.findViewById(R.id.txtTenXang)).setText(matHang.name);
        ((TextView) dong.findViewById(R.id.txtDonVi)).setText(matHang.donVi());
        ((TextView) dong.findViewById(R.id.txtVung1)).setText(GiaXang.dinhDangGia(matHang.region1));
        ((TextView) dong.findViewById(R.id.txtVung2)).setText(GiaXang.dinhDangGia(matHang.region2));
        khungBangGia.addView(dong);
    }
}
