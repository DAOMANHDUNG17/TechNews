package com.example.technews.moduleC;

import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.RadioGroup;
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
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.XuLyLoi;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Gửi phản hồi (C03 – Khánh): chọn loại, nhập tiêu đề và nội dung. Gửi xong thì đóng màn.
public class GuiPhanHoiActivity extends AppCompatActivity {

    private static final int NOI_DUNG_TOI_THIEU = 10;

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private RadioGroup nhomLoai;
    private EditText edtTieuDe;
    private EditText edtNoiDung;
    private TextView txtLoi;
    private Button btnGui;
    private ProgressBar pbDangGui;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_gui_phan_hoi);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Không để thanh hệ thống và bàn phím che nội dung
    private void tranhThanhHeThong() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets le = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime());
            v.setPadding(le.left, le.top, le.right, le.bottom);
            return insets;
        });
    }

    // Tìm các view trong XML
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.c_gui_phan_hoi);
        nhomLoai = findViewById(R.id.nhomLoai);
        edtTieuDe = findViewById(R.id.edtTieuDe);
        edtNoiDung = findViewById(R.id.edtNoiDung);
        txtLoi = findViewById(R.id.txtLoi);
        btnGui = findViewById(R.id.btnGui);
        pbDangGui = findViewById(R.id.pbDangGui);
    }

    // Gắn sự kiện: nút Gửi
    private void ganSuKien() {
        btnGui.setOnClickListener(v -> guiPhanHoi());
    }

    // (3) Kiểm tra các ô rồi gọi POST /api/me/feedback
    private void guiPhanHoi() {
        String tieuDe = edtTieuDe.getText().toString().trim();
        String noiDung = edtNoiDung.getText().toString().trim();
        if (!kiemTraDuLieu(tieuDe, noiDung)) return;
        if (!PhienDangNhap.daDangNhap(this)) {
            hetPhien();
            return;
        }

        hienDangGui(true);
        ApiModuleC.ThongTinPhanHoi thongTin = new ApiModuleC.ThongTinPhanHoi(layLoai(), tieuDe, noiDung);
        ApiClient.taoApi(ApiModuleC.class).guiPhanHoi(PhienDangNhap.layToken(this), thongTin)
                .enqueue(new Callback<PhanHoiDuLieu<Feedback>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<Feedback>> call,
                                           @NonNull Response<PhanHoiDuLieu<Feedback>> phanHoi) {
                        if (isFinishing() || isDestroyed()) return;
                        hienDangGui(false);
                        if (phanHoi.isSuccessful()) {
                            guiXong();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            hetPhien();
                        } else {
                            hienLoi(XuLyLoi.layThongBao(phanHoi));
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<Feedback>> call, @NonNull Throwable loi) {
                        if (isFinishing() || isDestroyed()) return;
                        hienDangGui(false);
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // Kiểm tra tiêu đề và nội dung; sai thì hiện câu lỗi và trả false
    private boolean kiemTraDuLieu(String tieuDe, String noiDung) {
        if (tieuDe.isEmpty()) {
            hienLoi(getString(R.string.c_hay_nhap_tieu_de));
            return false;
        }
        if (noiDung.codePointCount(0, noiDung.length()) < NOI_DUNG_TOI_THIEU) {
            hienLoi(getString(R.string.c_noi_dung_qua_ngan));
            return false;
        }
        return true;
    }

    // Đổi ô đang chọn sang mã loại của API
    private String layLoai() {
        int oDangChon = nhomLoai.getCheckedRadioButtonId();
        if (oDangChon == R.id.rdoLoiApp) return "app_bug";
        if (oDangChon == R.id.rdoDeXuat) return "topic_request";
        return "suggestion";
    }

    // Gửi thành công: báo rồi về màn trước
    private void guiXong() {
        Toast.makeText(this, R.string.c_gui_phan_hoi_thanh_cong, Toast.LENGTH_SHORT).show();
        finish();
    }

    // Hết phiên: mở màn Đăng nhập, giữ nguyên chữ đã nhập để đăng nhập xong gửi lại
    private void hetPhien() {
        PhienDangNhap.xoa(this);
        hienLoi(getString(R.string.c_het_phien));
        ChuyenMan.moDangNhap(this);
    }

    // (4) Hiển thị: đang gửi thì khóa nút để không gửi 2 lần
    private void hienDangGui(boolean dangGui) {
        btnGui.setEnabled(!dangGui);
        pbDangGui.setVisibility(dangGui ? View.VISIBLE : View.GONE);
        if (dangGui) txtLoi.setVisibility(View.GONE);
    }

    // Hiển thị: câu lỗi màu đỏ trên nút Gửi
    private void hienLoi(String cauLoi) {
        txtLoi.setText(cauLoi);
        txtLoi.setVisibility(View.VISIBLE);
    }
}
