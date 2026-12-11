package com.example.technews.moduleA;

import android.os.Bundle;
import android.widget.Button;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ApiChung;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.ThanhTabDuoi;
import com.example.technews.chung.XuLyLoi;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Trang chủ (A01 – Dũng). Lúc này chỉ kiểm tra kết nối API.
public class TrangChuActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private TextView txtKetNoi;
    private Button btnThuChiTiet; // TẠM – Dũng xóa khi làm A01

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_trang_chu);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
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
        txtTieuDeMan.setText(R.string.a_tieu_de_trang_chu);
        txtKetNoi = findViewById(R.id.txtKetNoi);
        btnThuChiTiet = findViewById(R.id.btnThuChiTiet);
    }

    // Gắn sự kiện: thanh tab dưới, nút thử
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.TRANG_CHU);
        // TẠM – Dũng xóa khi làm A01
        btnThuChiTiet.setOnClickListener(v -> ChuyenMan.moChiTietBai(this, 1));
    }

    // (3) Gọi API: kiểm tra kết nối máy chủ
    private void taiDuLieu() {
        txtKetNoi.setText(R.string.a_dang_kiem_tra);
        ApiClient.taoApi(ApiChung.class).kiemTraKetNoi().enqueue(new Callback<PhanHoiDuLieu<ApiChung.TrangThaiMayChu>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<ApiChung.TrangThaiMayChu>> call,
                                   @NonNull Response<PhanHoiDuLieu<ApiChung.TrangThaiMayChu>> phanHoi) {
                if (phanHoi.isSuccessful()) {
                    hienKetNoiOk();
                } else {
                    hienLoi(XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<ApiChung.TrangThaiMayChu>> call, @NonNull Throwable loi) {
                hienLoi(XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // (4) Hiển thị: kết nối được
    private void hienKetNoiOk() {
        txtKetNoi.setText(R.string.a_ket_noi_ok);
        txtKetNoi.setTextColor(ContextCompat.getColor(this, R.color.mau_chu));
    }

    // Hiển thị câu lỗi màu đỏ
    private void hienLoi(String thongBao) {
        txtKetNoi.setText(thongBao);
        txtKetNoi.setTextColor(ContextCompat.getColor(this, R.color.mau_loi));
    }
}
