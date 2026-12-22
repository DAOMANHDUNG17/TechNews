package com.example.technews.moduleC;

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

// Màn Đăng ký (C01 – Khánh). Đăng ký xong tự đăng nhập, lưu phiên rồi finish().
public class DangKyActivity extends AppCompatActivity {

    // Mật khẩu ngắn nhất API nhận
    private static final int MAT_KHAU_TOI_THIEU = 8;

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private EditText edtHoTen;
    private EditText edtEmail;
    private EditText edtMatKhau;
    private EditText edtNhapLaiMatKhau;
    private TextView txtLoi;
    private Button btnDangKy;
    private ProgressBar pbDangGui;
    private TextView txtMoDangNhap;

    private boolean dangGui = false; // đang có 1 lần gọi API chưa xong

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_dang_ky);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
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
        txtTieuDeMan.setText(R.string.c_tieu_de_dang_ky);
        edtHoTen = findViewById(R.id.edtHoTen);
        edtEmail = findViewById(R.id.edtEmail);
        edtMatKhau = findViewById(R.id.edtMatKhau);
        edtNhapLaiMatKhau = findViewById(R.id.edtNhapLaiMatKhau);
        txtLoi = findViewById(R.id.txtLoi);
        btnDangKy = findViewById(R.id.btnDangKy);
        pbDangGui = findViewById(R.id.pbDangGui);
        txtMoDangNhap = findViewById(R.id.txtMoDangNhap);
    }

    // Gắn sự kiện: nút Đăng ký, phím Xong trên bàn phím, dòng quay về Đăng nhập
    private void ganSuKien() {
        btnDangKy.setOnClickListener(v -> dangKy());
        edtNhapLaiMatKhau.setOnEditorActionListener((v, hanhDong, suKien) -> {
            if (hanhDong == EditorInfo.IME_ACTION_DONE) {
                dangKy();
                return true;
            }
            return false;
        });
        txtMoDangNhap.setOnClickListener(v -> finish());
    }

    // Kiểm tra trước khi gửi: ô trống, mật khẩu đủ dài, nhập lại khớp. Có lỗi → hiện câu lỗi, trả false
    private boolean kiemTraDuLieu(String hoTen, String email, String matKhau, String nhapLai) {
        int cauLoi = 0;
        if (hoTen.isEmpty()) cauLoi = R.string.c_hay_nhap_ho_ten;
        else if (email.isEmpty()) cauLoi = R.string.c_hay_nhap_email;
        else if (matKhau.isEmpty()) cauLoi = R.string.c_hay_nhap_mat_khau;
        else if (matKhau.length() < MAT_KHAU_TOI_THIEU) cauLoi = R.string.c_mat_khau_qua_ngan;
        else if (nhapLai.isEmpty()) cauLoi = R.string.c_hay_nhap_lai_mat_khau;
        else if (!matKhau.equals(nhapLai)) cauLoi = R.string.c_mat_khau_khong_khop;
        if (cauLoi == 0) return true;
        hienLoi(getString(cauLoi));
        return false;
    }

    // (3) Gọi API: POST /api/auth/register, xong thì đăng nhập luôn
    private void dangKy() {
        if (dangGui) return;
        String hoTen = edtHoTen.getText().toString().trim();
        String email = edtEmail.getText().toString().trim();
        String matKhau = edtMatKhau.getText().toString();
        String nhapLai = edtNhapLaiMatKhau.getText().toString();
        if (!kiemTraDuLieu(hoTen, email, matKhau, nhapLai)) return;

        hienDangGui();
        ApiClient.taoApi(ApiModuleC.class)
                .dangKy(new ApiModuleC.ThongTinDangKy(email, matKhau, hoTen))
                .enqueue(new Callback<PhanHoiDuLieu<ApiModuleC.KetQuaDangKy>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<ApiModuleC.KetQuaDangKy>> call,
                                           @NonNull Response<PhanHoiDuLieu<ApiModuleC.KetQuaDangKy>> phanHoi) {
                        if (phanHoi.isSuccessful()) {
                            tuDangNhap(email, matKhau);
                        } else {
                            hienLoi(XuLyLoi.layThongBao(phanHoi)); // 409 email trùng, 400: câu của API
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<ApiModuleC.KetQuaDangKy>> call,
                                          @NonNull Throwable loi) {
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // Gọi API: POST /api/auth/login bằng tài khoản vừa tạo (API đăng ký không trả token)
    private void tuDangNhap(String email, String matKhau) {
        ApiClient.taoApi(ApiModuleC.class)
                .dangNhap(new ApiModuleC.ThongTinDangNhap(email, matKhau))
                .enqueue(new Callback<PhanHoiDuLieu<KetQuaDangNhap>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<KetQuaDangNhap>> call,
                                           @NonNull Response<PhanHoiDuLieu<KetQuaDangNhap>> phanHoi) {
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            dangKyXong(phanHoi.body().data);
                        } else {
                            veManDangNhap();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<KetQuaDangNhap>> call, @NonNull Throwable loi) {
                        veManDangNhap();
                    }
                });
    }

    // Đăng ký + đăng nhập thành công: lưu phiên rồi đóng màn (màn Đăng nhập thấy có phiên sẽ tự đóng theo)
    private void dangKyXong(KetQuaDangNhap ketQua) {
        PhienDangNhap.luu(this, ketQua);
        Toast.makeText(this, R.string.c_dang_ky_thanh_cong, Toast.LENGTH_SHORT).show();
        finish();
    }

    // Tài khoản đã tạo nhưng tự đăng nhập không được → về màn Đăng nhập để người dùng tự đăng nhập
    private void veManDangNhap() {
        Toast.makeText(this, R.string.c_dang_ky_xong_hay_dang_nhap, Toast.LENGTH_LONG).show();
        finish();
    }

    // (4) Hiển thị: đang gửi (khóa nút, hiện vòng xoay)
    private void hienDangGui() {
        dangGui = true;
        txtLoi.setVisibility(View.GONE);
        btnDangKy.setEnabled(false);
        pbDangGui.setVisibility(View.VISIBLE);
    }

    // Hiển thị câu lỗi màu đỏ, mở lại nút để người dùng thử lại
    private void hienLoi(String thongBao) {
        dangGui = false;
        pbDangGui.setVisibility(View.GONE);
        btnDangKy.setEnabled(true);
        txtLoi.setText(thongBao);
        txtLoi.setVisibility(View.VISIBLE);
    }
}
