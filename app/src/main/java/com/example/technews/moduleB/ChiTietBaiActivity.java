package com.example.technews.moduleB;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.bumptech.glide.Glide;
import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.NgayGio;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.XuLyLoi;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Chi tiết bài viết (B01 – Thịnh)
public class ChiTietBaiActivity extends AppCompatActivity {

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private LinearLayout vungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;

    private ScrollView vungNoiDung;
    private ImageView imgAnhBai;
    private TextView txtDanhMuc;
    private TextView txtTieuDe;
    private TextView txtNgayDang;
    private TextView txtTomTat;
    private TextView txtNoiDung;
    private LinearLayout khungGhiChuSv;
    private TextView txtGhiChuSv;
    private TextView txtNguon;
    private Button btnDocBaiGoc;
    private Button btnLuuBai;
    private Button btnBaoLinkLoi;

    private long maBai;
    private ArticleDetail baiHienTai;
    private boolean dangTai = false; // tránh gọi API trùng khi đang tải
    private boolean dangGuiBaoLoi = false; // khóa nút Báo link lỗi trong lúc gửi

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        maBai = getIntent().getLongExtra(ChuyenMan.MA_BAI, -1);
        if (maBai <= 0) {
            // Thiếu mã bài -> báo rồi đóng màn
            Toast.makeText(this, R.string.b_thieu_ma_bai, Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_chi_tiet_bai);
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
        txtTieuDeMan.setText(R.string.b_tieu_de_chi_tiet);

        vungTrangThai = findViewById(R.id.vungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);

        vungNoiDung = findViewById(R.id.vungNoiDung);
        imgAnhBai = findViewById(R.id.imgAnhBai);
        txtDanhMuc = findViewById(R.id.txtDanhMuc);
        txtTieuDe = findViewById(R.id.txtTieuDe);
        txtNgayDang = findViewById(R.id.txtNgayDang);
        txtTomTat = findViewById(R.id.txtTomTat);
        txtNoiDung = findViewById(R.id.txtNoiDung);
        khungGhiChuSv = findViewById(R.id.khungGhiChuSv);
        txtGhiChuSv = findViewById(R.id.txtGhiChuSv);
        txtNguon = findViewById(R.id.txtNguon);
        btnDocBaiGoc = findViewById(R.id.btnDocBaiGoc);
        btnLuuBai = findViewById(R.id.btnLuuBai);
        btnBaoLinkLoi = findViewById(R.id.btnBaoLinkLoi);
    }

    // Gắn sự kiện cho các nút
    private void ganSuKien() {
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        btnDocBaiGoc.setOnClickListener(v -> moBaiGoc());
        btnBaoLinkLoi.setOnClickListener(v -> xuLyBaoLinkLoi());
    }

    // (3) Gọi API GET /api/articles/{id} lấy chi tiết bài viết
    private void taiDuLieu() {
        if (dangTai) return;
        dangTai = true;
        hienDangTai();
        ApiClient.taoApi(ApiModuleB.class)
                .layChiTietBai(maBai)
                .enqueue(new Callback<PhanHoiDuLieu<ArticleDetail>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<ArticleDetail>> call,
                                           @NonNull Response<PhanHoiDuLieu<ArticleDetail>> phanHoi) {
                        dangTai = false;
                        if (isFinishing() || isDestroyed()) return;
                        if (!phanHoi.isSuccessful() || phanHoi.body() == null) {
                            // Lỗi từ API (kể cả 404 bài nháp/ẩn/không tồn tại) -> hiện câu tiếng Việt của API
                            hienLoi(XuLyLoi.layThongBao(phanHoi));
                        } else if (phanHoi.body().data == null) {
                            hienTrong(getString(R.string.b_thieu_ma_bai));
                        } else {
                            baiHienTai = phanHoi.body().data;
                            hienBaiViet(baiHienTai);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<ArticleDetail>> call,
                                          @NonNull Throwable loi) {
                        dangTai = false;
                        if (isFinishing() || isDestroyed()) return;
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // (4) Đổ dữ liệu bài viết lên màn hình
    private void hienBaiViet(ArticleDetail bai) {
        hienAnh(bai.image_url);

        if (coNoiDung(bai.category_name)) {
            txtDanhMuc.setText(bai.category_name.trim());
            txtDanhMuc.setVisibility(View.VISIBLE);
        } else {
            txtDanhMuc.setVisibility(View.GONE);
        }

        txtTieuDe.setText(coNoiDung(bai.title) ? bai.title.trim() : "");

        String ngayDang = NgayGio.hienThi(bai.published_at);
        if (coNoiDung(ngayDang)) {
            txtNgayDang.setText(ngayDang);
            txtNgayDang.setVisibility(View.VISIBLE);
        } else {
            txtNgayDang.setVisibility(View.GONE);
        }

        if (coNoiDung(bai.summary)) {
            txtTomTat.setText(bai.summary.trim());
            txtTomTat.setVisibility(View.VISIBLE);
        } else {
            txtTomTat.setVisibility(View.GONE);
        }

        if (coNoiDung(bai.content)) {
            txtNoiDung.setText(bai.content.trim());
        } else {
            txtNoiDung.setText(R.string.b_khong_co_noi_dung);
        }

        // Khung "Dành cho sinh viên CNTT" chỉ hiện khi student_note có nội dung
        if (coNoiDung(bai.student_note)) {
            txtGhiChuSv.setText(bai.student_note.trim());
            khungGhiChuSv.setVisibility(View.VISIBLE);
        } else {
            khungGhiChuSv.setVisibility(View.GONE);
        }

        if (coNoiDung(bai.source_name)) {
            txtNguon.setText(getString(R.string.b_nguon_bai, bai.source_name.trim()));
            txtNguon.setVisibility(View.VISIBLE);
        } else {
            txtNguon.setVisibility(View.GONE);
        }

        hienNoiDung();
    }

    // Tải ảnh bài viết bằng Glide; không có ảnh hoặc lỗi -> ảnh mặc định
    private void hienAnh(String duongDanAnh) {
        if (!coNoiDung(duongDanAnh)) {
            Glide.with(this).clear(imgAnhBai);
            imgAnhBai.setImageResource(R.drawable.anh_mac_dinh);
            return;
        }
        Glide.with(this)
                .load(duongDanAnh.trim())
                .placeholder(R.drawable.anh_mac_dinh)
                .error(R.drawable.anh_mac_dinh)
                .into(imgAnhBai);
    }

    // Mở trang nguồn bài viết; chỉ cho phép đường dẫn bắt đầu bằng https://
    private void moBaiGoc() {
        if (baiHienTai == null || !coNoiDung(baiHienTai.source_url)) {
            Toast.makeText(this, R.string.b_link_goc_khong_hop_le, Toast.LENGTH_SHORT).show();
            return;
        }
        String duongDan = baiHienTai.source_url.trim();
        Uri uri = Uri.parse(duongDan);
        if (!duongDan.startsWith("https://") || !coNoiDung(uri.getHost())) {
            Toast.makeText(this, R.string.b_link_goc_khong_hop_le, Toast.LENGTH_SHORT).show();
            return;
        }
        try {
            Intent yDinh = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(yDinh);
        } catch (ActivityNotFoundException loi) {
            Toast.makeText(this, R.string.b_khong_mo_duoc_link, Toast.LENGTH_SHORT).show();
        }
    }

    // Xử lý bấm nút Báo link lỗi: chưa đăng nhập -> mở Đăng nhập; đã đăng nhập -> hỏi xác nhận
    private void xuLyBaoLinkLoi() {
        if (baiHienTai == null || dangGuiBaoLoi) return;
        if (!PhienDangNhap.daDangNhap(this)) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle(R.string.b_xac_nhan_bao_loi_tieu_de)
                .setMessage(R.string.b_xac_nhan_bao_loi_noi_dung)
                .setNegativeButton(R.string.b_nut_huy, null)
                .setPositiveButton(R.string.b_nut_gui_bao_loi, (hopThoai, nut) -> guiBaoLinkLoi())
                .show();
    }

    // Gọi API POST /api/me/feedback gửi báo link lỗi, khóa nút trong lúc gửi
    private void guiBaoLinkLoi() {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        String tieuDeBai = coNoiDung(baiHienTai.title) ? baiHienTai.title.trim() : String.valueOf(maBai);
        String tieuDeGui = catChuoi(getString(R.string.b_tieu_de_bao_loi, tieuDeBai), 150);
        String noiDungGui;
        if (coNoiDung(baiHienTai.source_url)) {
            noiDungGui = catChuoi(getString(R.string.b_noi_dung_bao_loi, baiHienTai.source_url.trim()), 2000);
        } else {
            noiDungGui = getString(R.string.b_noi_dung_bao_loi_khong_link);
        }

        dangGuiBaoLoi = true;
        btnBaoLinkLoi.setEnabled(false);

        YeuCauBaoLoi yeuCau = new YeuCauBaoLoi(tieuDeGui, noiDungGui, maBai);
        ApiClient.taoApi(ApiModuleB.class)
                .baoLinkLoi(token, yeuCau)
                .enqueue(new Callback<PhanHoiDuLieu<Object>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<Object>> call,
                                           @NonNull Response<PhanHoiDuLieu<Object>> phanHoi) {
                        dangGuiBaoLoi = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnBaoLinkLoi.setEnabled(true);
                        if (phanHoi.isSuccessful()) {
                            Toast.makeText(ChiTietBaiActivity.this, R.string.b_da_gui_bao_loi, Toast.LENGTH_SHORT).show();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            PhienDangNhap.xoa(ChiTietBaiActivity.this);
                            Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                            ChuyenMan.moDangNhap(ChiTietBaiActivity.this);
                        } else {
                            Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<Object>> call,
                                          @NonNull Throwable loi) {
                        dangGuiBaoLoi = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnBaoLinkLoi.setEnabled(true);
                        Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
                    }
                });
    }

    // Cắt chuỗi không vượt quá số ký tự Unicode tối đa (khớp char_length của máy chủ)
    private String catChuoi(String chuoi, int toiDa) {
        if (chuoi == null) return "";
        String daTrim = chuoi.trim();
        if (daTrim.codePointCount(0, daTrim.length()) <= toiDa) return daTrim;
        int viTri = daTrim.offsetByCodePoints(0, toiDa);
        return daTrim.substring(0, viTri).trim();
    }

    // Kiểm tra chuỗi có chữ thật (không null và không toàn khoảng trắng)
    private boolean coNoiDung(String chuoi) {
        return chuoi != null && !chuoi.trim().isEmpty();
    }

    // Hiện trạng thái đang tải
    private void hienDangTai() {
        vungNoiDung.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.VISIBLE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
    }

    // Hiện trạng thái trống (chữ xám)
    private void hienTrong(String thongBao) {
        vungNoiDung.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.VISIBLE);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_chu_phu));
        txtThongBao.setText(thongBao);
        btnThuLai.setVisibility(View.GONE);
    }

    // Hiện trạng thái lỗi (chữ đỏ kèm nút Thử lại)
    private void hienLoi(String thongBao) {
        vungNoiDung.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.VISIBLE);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_loi));
        txtThongBao.setText(thongBao);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Hiện vùng nội dung chi tiết bài viết
    private void hienNoiDung() {
        vungTrangThai.setVisibility(View.GONE);
        vungNoiDung.setVisibility(View.VISIBLE);
    }
}
