package com.example.technews.moduleC;

import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.ThanhTabDuoi;

// Màn Tài khoản (C02 – Khánh). Hiện mới có: mời đăng nhập / tên tài khoản đang đăng nhập (lấy từ phiên lưu trong máy).
public class TaiKhoanActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private TextView txtTrangThai;
    private Button btnDangNhap;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_tai_khoan);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Bấm tab chỉ đưa màn cũ lên trước, nên cập nhật mỗi lần màn hiện lại (vd. vừa đăng nhập xong)
    @Override
    protected void onResume() {
        super.onResume();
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
        txtTieuDeMan.setText(R.string.c_tieu_de_tai_khoan);
        txtTrangThai = findViewById(R.id.txtTrangThai);
        btnDangNhap = findViewById(R.id.btnDangNhap);
    }

    // Gắn sự kiện: thanh tab dưới, nút Đăng nhập
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.TAI_KHOAN);
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
    }

    // (3) Tải dữ liệu: hiện đọc phiên lưu trong máy; C02 sẽ gọi GET /api/me
    private void taiDuLieu() {
        if (PhienDangNhap.daDangNhap(this)) {
            hienDaDangNhap();
        } else {
            hienChuaDangNhap();
        }
    }

    // (4) Hiển thị: chưa đăng nhập → câu mời + nút Đăng nhập
    private void hienChuaDangNhap() {
        txtTrangThai.setText(R.string.c_moi_dang_nhap);
        btnDangNhap.setVisibility(View.VISIBLE);
    }

    // Hiển thị: đã đăng nhập → họ tên và email của phiên đang lưu
    private void hienDaDangNhap() {
        String hoTen = PhienDangNhap.layHoTen(this);
        String email = PhienDangNhap.layEmail(this);
        txtTrangThai.setText(getString(R.string.c_dang_dang_nhap, hoTen, email));
        btnDangNhap.setVisibility(View.GONE);
    }
}
