package com.example.technews.moduleC;

import android.content.Intent;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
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
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.Profile;
import com.example.technews.chung.ThanhTabDuoi;
import com.example.technews.chung.XuLyLoi;
import com.example.technews.moduleA.LichSuDocActivity;
import com.example.technews.moduleA.NhanChuoiDoc;
import com.example.technews.moduleB.DaLuuActivity;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Tài khoản (C02 – Khánh): xem hồ sơ, mở Bài đã lưu / Lịch sử đọc / Bình luận của tôi, phần phản hồi,
// mở Sửa tài khoản (bấm thẻ hồ sơ), đăng xuất. Chưa đăng nhập thì mời đăng nhập.
public class TaiKhoanActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private LinearLayout khungNoiDung;
    private ProgressBar pbDangTai;
    private ImageView imgChuaDangNhap;
    private TextView txtTrangThai;
    private TextView txtLoi;
    private TextView txtChuCaiTen;
    private TextView txtHoTen;
    private TextView txtEmail;
    private Button btnDangNhap;
    private Button btnThuLai;
    private TextView btnDaLuu;
    private TextView btnLichSuDoc;
    private TextView btnBinhLuanCuaToi;
    private TextView btnGuiPhanHoi;
    private TextView btnPhanHoiCuaToi;
    private TextView btnGame;
    private TextView btnDangXuat;
    private View theVipTaiKhoan;
    private ImageView imgMuiTenHoSo;
    private View txtTieuDeKhach;
    private TextView txtHuyHieuVip;
    private TextView txtChuoiDoc;
    private View khungLoiTaiKhoan;
    private View khungDichVuCrystal;
    private View khungTienIchKhach;

    private ApiModuleC api;
    // Lần gọi GET /api/me gần nhất, giữ lại để hủy khi tải lại, đăng xuất hoặc rời màn
    private Call<PhanHoiDuLieu<Profile>> lanGoiHoSo;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_tai_khoan);
        tranhThanhHeThong();
        api = ApiClient.taoApi(ApiModuleC.class);
        anhXa();
        ganSuKien();
    }

    // Bấm tab chỉ đưa màn cũ lên trước, nên tải lại mỗi lần màn hiện lại (vd. vừa đăng nhập xong)
    @Override
    protected void onResume() {
        super.onResume();
        taiDuLieu();
    }

    // Đóng màn thì hủy lần gọi còn dở
    @Override
    protected void onDestroy() {
        huyTaiHoSo();
        super.onDestroy();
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
        khungNoiDung = findViewById(R.id.khungNoiDung);
        pbDangTai = findViewById(R.id.pbDangTai);
        imgChuaDangNhap = findViewById(R.id.imgChuaDangNhap);
        txtTrangThai = findViewById(R.id.txtTrangThai);
        txtLoi = findViewById(R.id.txtLoi);
        txtChuCaiTen = findViewById(R.id.txtChuCaiTen);
        txtHoTen = findViewById(R.id.txtHoTen);
        txtEmail = findViewById(R.id.txtEmail);
        btnDangNhap = findViewById(R.id.btnDangNhap);
        btnThuLai = findViewById(R.id.btnThuLai);
        btnDaLuu = findViewById(R.id.btnDaLuu);
        btnLichSuDoc = findViewById(R.id.btnLichSuDoc);
        btnBinhLuanCuaToi = findViewById(R.id.btnBinhLuanCuaToi);
        btnGuiPhanHoi = findViewById(R.id.btnGuiPhanHoi);
        btnPhanHoiCuaToi = findViewById(R.id.btnPhanHoiCuaToi);
        btnGame = findViewById(R.id.btnGame);
        btnDangXuat = findViewById(R.id.btnDangXuat);
        theVipTaiKhoan = findViewById(R.id.theVipTaiKhoan);
        imgMuiTenHoSo = findViewById(R.id.imgMuiTenHoSo);
        txtTieuDeKhach = findViewById(R.id.txtTieuDeKhach);
        txtHuyHieuVip = findViewById(R.id.txtHuyHieuVip);
        txtChuoiDoc = findViewById(R.id.txtChuoiDoc);
        khungLoiTaiKhoan = findViewById(R.id.khungLoiTaiKhoan);
        khungDichVuCrystal = findViewById(R.id.khungDichVuCrystal);
        khungTienIchKhach = findViewById(R.id.khungTienIchKhach);
    }

    // Gắn sự kiện: thanh tab dưới và các nút
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.TAI_KHOAN);
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        btnDaLuu.setOnClickListener(v -> startActivity(new Intent(this, DaLuuActivity.class)));
        btnLichSuDoc.setOnClickListener(v -> startActivity(new Intent(this, LichSuDocActivity.class)));
        btnBinhLuanCuaToi.setOnClickListener(v -> startActivity(new Intent(this, BinhLuanCuaToiActivity.class)));
        btnGuiPhanHoi.setOnClickListener(v -> startActivity(new Intent(this, GuiPhanHoiActivity.class)));
        btnPhanHoiCuaToi.setOnClickListener(v -> startActivity(new Intent(this, PhanHoiCuaToiActivity.class)));
        btnGame.setOnClickListener(v ->
                Toast.makeText(this, R.string.c_game_dang_phat_trien, Toast.LENGTH_SHORT).show());
        theVipTaiKhoan.setOnClickListener(v -> moSuaTaiKhoan());
        btnDangXuat.setOnClickListener(v -> dangXuat());
        findViewById(R.id.bannerTyGiaCrystal).setOnClickListener(v ->
                startActivity(new Intent(this, com.example.technews.moduleB.TyGiaActivity.class)));
        findViewById(R.id.btnMoTienIchTk).setOnClickListener(v ->
                startActivity(new Intent(this, com.example.technews.chung.TienIchActivity.class)));
        findViewById(R.id.khachLich).setOnClickListener(v ->
                startActivity(new Intent(this, com.example.technews.moduleA.LichActivity.class)));
        findViewById(R.id.khachThoiTiet).setOnClickListener(v ->
                startActivity(new Intent(this, com.example.technews.moduleA.ThoiTietActivity.class)));
        findViewById(R.id.khachGiaVang).setOnClickListener(v ->
                startActivity(new Intent(this, GiaVangActivity.class)));
        findViewById(R.id.khachTyGia).setOnClickListener(v ->
                startActivity(new Intent(this, com.example.technews.moduleB.TyGiaActivity.class)));
        findViewById(R.id.dongCaiDatHienThi).setOnClickListener(v ->
                startActivity(new Intent(this, com.example.technews.chung.CaiDatHienThiActivity.class)));
    }

    // (3) Tải dữ liệu: có phiên thì gọi GET /api/me, chưa có thì mời đăng nhập
    private void taiDuLieu() {
        huyTaiHoSo();
        if (!PhienDangNhap.daDangNhap(this)) {
            hienChuaDangNhap(R.string.c_moi_dang_nhap);
            return;
        }
        hienDangTai();
        lanGoiHoSo = api.layHoSo(PhienDangNhap.layToken(this));
        lanGoiHoSo.enqueue(new Callback<PhanHoiDuLieu<Profile>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<Profile>> call,
                                   @NonNull Response<PhanHoiDuLieu<Profile>> phanHoi) {
                if (call.isCanceled()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienHoSo(phanHoi.body().data);
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    hetPhien();
                } else {
                    hienLoi(XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<Profile>> call, @NonNull Throwable loi) {
                if (call.isCanceled()) return;
                hienLoi(XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // Hủy lần tải hồ sơ đang chạy (nếu có) để kết quả cũ không đè lên màn
    private void huyTaiHoSo() {
        if (lanGoiHoSo != null) lanGoiHoSo.cancel();
    }

    // Đăng xuất: báo máy chủ hủy phiên, còn trong máy thì xóa luôn dù API có lỗi
    private void dangXuat() {
        huyTaiHoSo();
        api.dangXuat(PhienDangNhap.layToken(this)).enqueue(new Callback<Void>() {
            @Override
            public void onResponse(@NonNull Call<Void> call, @NonNull Response<Void> phanHoi) {
                // Phiên trong máy đã xóa rồi, không cần làm gì thêm
            }

            @Override
            public void onFailure(@NonNull Call<Void> call, @NonNull Throwable loi) {
                // Mất mạng vẫn coi như đã đăng xuất trên máy này
            }
        });
        PhienDangNhap.xoa(this);
        Toast.makeText(this, R.string.c_da_dang_xuat, Toast.LENGTH_SHORT).show();
        hienChuaDangNhap(R.string.c_moi_dang_nhap);
    }

    // API trả 401: xóa phiên cũ và mời đăng nhập lại
    private void hetPhien() {
        PhienDangNhap.xoa(this);
        hienChuaDangNhap(R.string.c_het_phien);
    }

    // Bấm thẻ hồ sơ: đã đăng nhập → Sửa tài khoản (quay lại thì onResume tải lại tên mới), khách → Đăng nhập
    private void moSuaTaiKhoan() {
        if (PhienDangNhap.daDangNhap(this)) {
            startActivity(new Intent(this, SuaTaiKhoanActivity.class));
        } else {
            ChuyenMan.moDangNhap(this);
        }
    }

    // (4) Hiển thị: ẩn hết các view, mỗi trạng thái tự bật phần của mình
    private void anTatCa() {
        khungNoiDung.setGravity(Gravity.TOP);
        View[] cacView = {pbDangTai, imgChuaDangNhap, txtTieuDeKhach, txtTrangThai, txtLoi, txtChuCaiTen, txtHoTen,
                txtEmail, btnDangNhap, btnThuLai, btnDaLuu, btnLichSuDoc, btnBinhLuanCuaToi, btnGuiPhanHoi,
                btnPhanHoiCuaToi, btnGame, btnDangXuat, khungLoiTaiKhoan, khungDichVuCrystal, khungTienIchKhach,
                txtChuoiDoc, imgMuiTenHoSo};
        for (View v : cacView) v.setVisibility(View.GONE);
    }

    // Hiển thị: đang tải hồ sơ
    private void hienDangTai() {
        anTatCa();
        theVipTaiKhoan.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: chưa đăng nhập → Thẻ VIP khách + nút Đăng nhập + dải tiện ích
    private void hienChuaDangNhap(int cauNhac) {
        anTatCa();
        theVipTaiKhoan.setVisibility(View.VISIBLE);
        txtHuyHieuVip.setText("Khách");
        txtTrangThai.setText(cauNhac);
        imgChuaDangNhap.setVisibility(View.VISIBLE);
        txtTieuDeKhach.setVisibility(View.VISIBLE);
        txtTrangThai.setVisibility(View.VISIBLE);
        btnDangNhap.setVisibility(View.VISIBLE);
        khungTienIchKhach.setVisibility(View.VISIBLE);
    }

    // Hiển thị: hồ sơ lấy từ API trong thẻ VIP Crystal + Lưới dịch vụ 4×2
    private void hienHoSo(Profile hoSo) {
        anTatCa();
        theVipTaiKhoan.setVisibility(View.VISIBLE);
        txtHuyHieuVip.setText("Thành viên");
        txtChuCaiTen.setText(layChuCaiTen(hoSo.full_name));
        txtChuCaiTen.setVisibility(View.VISIBLE);
        txtHoTen.setText(hoSo.full_name);
        txtEmail.setText(hoSo.email);
        txtHoTen.setVisibility(View.VISIBLE);
        txtEmail.setVisibility(View.VISIBLE);
        imgMuiTenHoSo.setVisibility(View.VISIBLE);
        NhanChuoiDoc.hien(this, txtChuoiDoc);
        khungDichVuCrystal.setVisibility(View.VISIBLE);
        btnDaLuu.setVisibility(View.VISIBLE);
        btnLichSuDoc.setVisibility(View.VISIBLE);
        btnBinhLuanCuaToi.setVisibility(View.VISIBLE);
        btnGuiPhanHoi.setVisibility(View.VISIBLE);
        btnPhanHoiCuaToi.setVisibility(View.VISIBLE);
        btnGame.setVisibility(View.VISIBLE);
        btnDangXuat.setVisibility(View.VISIBLE);
    }

    // Chữ cái đầu của tên (từ cuối trong họ tên), vd. "Nguyễn Viết Khánh" → "K"
    private String layChuCaiTen(String hoTen) {
        if (hoTen == null || hoTen.trim().isEmpty()) return "?";
        String[] cacTu = hoTen.trim().split("\\s+");
        String ten = cacTu[cacTu.length - 1];
        return ten.substring(0, ten.offsetByCodePoints(0, 1)).toUpperCase();
    }

    // Hiển thị: lỗi tải hồ sơ → câu lỗi + Thử lại, vẫn cho đăng xuất
    private void hienLoi(String cauLoi) {
        anTatCa();
        theVipTaiKhoan.setVisibility(View.GONE);
        khungLoiTaiKhoan.setVisibility(View.VISIBLE);
        txtLoi.setText(cauLoi);
        txtLoi.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(View.VISIBLE);
        khungDichVuCrystal.setVisibility(View.VISIBLE);
        btnDangXuat.setVisibility(View.VISIBLE);
    }
}
