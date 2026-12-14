package com.example.technews.moduleB;

import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.ThanhTabDuoi;
import com.example.technews.chung.XuLyLoi;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Bài đã lưu (B03 – Thịnh): tải lại trong onResume để luôn khớp trạng thái lưu và tài khoản hiện tại
public class DaLuuActivity extends AppCompatActivity {

    // Số bài lấy mỗi trang
    private static final int SO_BAI = 20;

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private ProgressBar pbDangTai;
    private RecyclerView dsBaiDaLuu;
    private TextView txtThongBao;
    private Button btnDangNhap;
    private Button btnThuLai;
    private Button btnTaiThem;

    private BaiDaLuuAdapter adapterBai;
    private int trangHienTai = 1;
    private boolean dangTai = false;
    private String tokenGanNhat = null; // phát hiện khi đổi tài khoản để xóa ngay danh sách cũ

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_da_luu);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Bấm tab chỉ đưa màn cũ lên trước, nên luôn tải lại trong onResume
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

    // Tìm các view trong XML và gắn RecyclerView với BaiDaLuuAdapter
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.b_tieu_de_da_luu);

        pbDangTai = findViewById(R.id.pbDangTai);
        dsBaiDaLuu = findViewById(R.id.dsBaiDaLuu);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnDangNhap = findViewById(R.id.btnDangNhap);
        btnThuLai = findViewById(R.id.btnThuLai);
        btnTaiThem = findViewById(R.id.btnTaiThem);

        adapterBai = new BaiDaLuuAdapter();
        dsBaiDaLuu.setLayoutManager(new LinearLayoutManager(this));
        dsBaiDaLuu.setAdapter(adapterBai);
    }

    // Gắn sự kiện: thanh tab dưới, nút Đăng nhập, Thử lại, Tải thêm
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.DA_LUU);
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        btnTaiThem.setOnClickListener(v -> taiTrang(trangHienTai + 1));
    }

    // (3) Tải danh sách bài đã lưu từ trang 1; chưa đăng nhập thì hiện lời mời Đăng nhập
    private void taiDuLieu() {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            tokenGanNhat = null;
            dangTai = false;
            hienChuaDangNhap();
            return;
        }
        // Đổi tài khoản khác -> xóa sạch danh sách cũ ngay để không lộ bài của người trước
        if (!token.equals(tokenGanNhat)) {
            tokenGanNhat = token;
            adapterBai.datDanhSach(new ArrayList<>());
            dangTai = false;
        }
        taiTrang(1);
    }

    // Gọi API GET /api/me/favorites?page&limit theo số trang
    private void taiTrang(int trang) {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            hienChuaDangNhap();
            return;
        }
        if (dangTai) return;
        dangTai = true;

        if (trang == 1) {
            hienDangTai();
        } else {
            btnTaiThem.setEnabled(false);
        }

        ApiClient.taoApi(ApiModuleB.class)
                .layDanhSachDaLuu(token, trang, SO_BAI)
                .enqueue(new Callback<PhanHoiDanhSach<SavedArticle>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDanhSach<SavedArticle>> call,
                                           @NonNull Response<PhanHoiDanhSach<SavedArticle>> phanHoi) {
                        dangTai = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnTaiThem.setEnabled(true);

                        if (XuLyLoi.laHetPhien(phanHoi)) {
                            PhienDangNhap.xoa(DaLuuActivity.this);
                            tokenGanNhat = null;
                            Toast.makeText(DaLuuActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                            hienChuaDangNhap();
                            return;
                        }

                        if (!phanHoi.isSuccessful() || phanHoi.body() == null) {
                            String cauLoi = XuLyLoi.layThongBao(phanHoi);
                            if (trang == 1) {
                                hienLoi(cauLoi);
                            } else {
                                Toast.makeText(DaLuuActivity.this, cauLoi, Toast.LENGTH_SHORT).show();
                            }
                            return;
                        }

                        List<SavedArticle> danhSach = phanHoi.body().data;
                        boolean conTrangSau = phanHoi.body().conTrangSau();
                        if (trang == 1) {
                            if (danhSach == null || danhSach.isEmpty()) {
                                hienTrong();
                            } else {
                                trangHienTai = 1;
                                hienDanhSach(danhSach, conTrangSau);
                            }
                        } else {
                            trangHienTai = trang;
                            if (danhSach != null && !danhSach.isEmpty()) {
                                adapterBai.themVao(danhSach);
                            }
                            btnTaiThem.setVisibility(conTrangSau ? View.VISIBLE : View.GONE);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDanhSach<SavedArticle>> call,
                                          @NonNull Throwable loi) {
                        dangTai = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnTaiThem.setEnabled(true);
                        if (trang == 1) {
                            hienLoi(XuLyLoi.thongBaoMatMang());
                        } else {
                            Toast.makeText(DaLuuActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
                        }
                    }
                });
    }

    // (4) Hiển thị khi chưa đăng nhập: câu mời + nút Đăng nhập
    private void hienChuaDangNhap() {
        adapterBai.datDanhSach(new ArrayList<>());
        pbDangTai.setVisibility(View.GONE);
        dsBaiDaLuu.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        txtThongBao.setText(R.string.b_moi_dang_nhap_da_luu);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_chu_phu));
        txtThongBao.setVisibility(View.VISIBLE);
        btnDangNhap.setVisibility(View.VISIBLE);
    }

    // Hiển thị vòng xoay đang tải (chỉ ẩn danh sách khi chưa có dòng nào)
    private void hienDangTai() {
        txtThongBao.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        if (adapterBai.getItemCount() == 0) {
            dsBaiDaLuu.setVisibility(View.GONE);
            pbDangTai.setVisibility(View.VISIBLE);
        }
    }

    // Hiển thị danh sách bài đã lưu và nút Tải thêm nếu còn trang sau
    private void hienDanhSach(List<SavedArticle> danhSach, boolean conTrangSau) {
        adapterBai.datDanhSach(danhSach);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        dsBaiDaLuu.setVisibility(View.VISIBLE);
        btnTaiThem.setVisibility(conTrangSau ? View.VISIBLE : View.GONE);
    }

    // Hiển thị khi chưa lưu bài nào (chữ xám)
    private void hienTrong() {
        adapterBai.datDanhSach(new ArrayList<>());
        pbDangTai.setVisibility(View.GONE);
        dsBaiDaLuu.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        txtThongBao.setText(R.string.b_chua_luu_bai_nao);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_chu_phu));
        txtThongBao.setVisibility(View.VISIBLE);
    }

    // Hiển thị câu lỗi màu đỏ kèm nút Thử lại
    private void hienLoi(String thongBao) {
        adapterBai.datDanhSach(new ArrayList<>());
        pbDangTai.setVisibility(View.GONE);
        dsBaiDaLuu.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        txtThongBao.setText(thongBao);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_loi));
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(View.VISIBLE);
    }
}
