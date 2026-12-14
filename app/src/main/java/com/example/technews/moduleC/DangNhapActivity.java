package com.example.technews.moduleC;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.KetQuaDangNhap;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.XuLyLoi;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Đăng nhập (C01 – Khánh). Đăng nhập xong lưu phiên rồi finish() để về màn trước.
public class DangNhapActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private EditText edtEmail;
    private EditText edtMatKhau;
    private TextView txtLoi;
    private Button btnDangNhap;
    private ProgressBar pbDangGui;
    private TextView txtMoDangKy;

    private boolean dangGui = false; // đang có 1 lần gọi API chưa xong

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_dang_nhap);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Quay lại từ màn Đăng ký mà đã có phiên (đăng ký xong tự đăng nhập) → đóng luôn để về màn trước
    @Override
    protected void onResume() {
        super.onResume();
        if (PhienDangNhap.daDangNhap(this)) finish();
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
        txtTieuDeMan.setText(R.string.c_tieu_de_dang_nhap);
        edtEmail = findViewById(R.id.edtEmail);
        edtMatKhau = findViewById(R.id.edtMatKhau);
        txtLoi = findViewById(R.id.txtLoi);
        btnDangNhap = findViewById(R.id.btnDangNhap);
        pbDangGui = findViewById(R.id.pbDangGui);
        txtMoDangKy = findViewById(R.id.txtMoDangKy);
    }

    // Gắn sự kiện: nút Đăng nhập, phím Xong trên bàn phím, dòng mở màn Đăng ký
    private void ganSuKien() {
        btnDangNhap.setOnClickListener(v -> dangNhap());
        edtMatKhau.setOnEditorActionListener((v, hanhDong, suKien) -> {
            if (hanhDong == EditorInfo.IME_ACTION_DONE) {
                dangNhap();
                return true;
            }
            return false;
        });
        txtMoDangKy.setOnClickListener(v -> startActivity(new Intent(this, DangKyActivity.class)));
    }

    // Kiểm tra ô trống trước khi gửi; có lỗi thì hiện câu lỗi và trả false
    private boolean kiemTraDuLieu(String email, String matKhau) {
        if (email.isEmpty()) {
            hienLoi(getString(R.string.c_hay_nhap_email));
            return false;
        }
        if (matKhau.isEmpty()) {
            hienLoi(getString(R.string.c_hay_nhap_mat_khau));
            return false;
        }
        return true;
    }

    // (3) Gọi API: POST /api/auth/login
    private void dangNhap() {
        if (dangGui) return;
        String email = edtEmail.getText().toString().trim();
        String matKhau = edtMatKhau.getText().toString();
        if (!kiemTraDuLieu(email, matKhau)) return;

        hienDangGui();
        ApiClient.taoApi(ApiModuleC.class)
                .dangNhap(new ApiModuleC.ThongTinDangNhap(email, matKhau))
                .enqueue(new Callback<PhanHoiDuLieu<KetQuaDangNhap>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<KetQuaDangNhap>> call,
                                           @NonNull Response<PhanHoiDuLieu<KetQuaDangNhap>> phanHoi) {
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            dangNhapXong(phanHoi.body().data);
                        } else {
                            hienLoi(XuLyLoi.layThongBao(phanHoi)); // 401 sai mật khẩu, 403 bị khóa: câu của API
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<KetQuaDangNhap>> call, @NonNull Throwable loi) {
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // Đăng nhập thành công: lưu phiên (không lưu mật khẩu) rồi đóng màn để về màn trước
    private void dangNhapXong(KetQuaDangNhap ketQua) {
        PhienDangNhap.luu(this, ketQua);
        Toast.makeText(this, R.string.c_dang_nhap_thanh_cong, Toast.LENGTH_SHORT).show();
        finish();
    }

    // (4) Hiển thị: đang gửi (khóa nút, hiện vòng xoay)
    private void hienDangGui() {
        dangGui = true;
        txtLoi.setVisibility(View.GONE);
        btnDangNhap.setEnabled(false);
        pbDangGui.setVisibility(View.VISIBLE);
    }

    // Hiển thị câu lỗi màu đỏ, mở lại nút để người dùng thử lại
    private void hienLoi(String thongBao) {
        dangGui = false;
        pbDangGui.setVisibility(View.GONE);
        btnDangNhap.setEnabled(true);
        txtLoi.setText(thongBao);
        txtLoi.setVisibility(View.VISIBLE);
    }
}
