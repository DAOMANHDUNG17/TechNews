package com.example.technews.moduleA;

import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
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
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.XuLyLoi;

import java.util.ArrayList;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Lịch sử đọc (GĐ2 – Dũng, mở từ màn Tài khoản): khối chuỗi ngày đọc + các bài đã đọc, có nút Xóa lịch sử.
// API (cần đăng nhập): GET /api/me/reading-streak, GET và DELETE /api/me/history.
// Việc ghi lịch sử nằm ở GhiLichSuDoc.ghi(...)
public class LichSuDocActivity extends AppCompatActivity {

    // Số bài lấy mỗi trang
    private static final int SO_BAI = 20;

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private LinearLayout khungChuoiNgay;
    private TextView txtChuoiNgay;
    private TextView txtKyLuc;
    private TextView txtNhacDoc;
    private TextView btnXoaLichSu;
    private ProgressBar pbDangTai;
    private RecyclerView dsBaiDaDoc;
    private TextView txtThongBao;
    private Button btnDangNhap;
    private Button btnThuLai;
    private Button btnTaiThem;

    private BaiVietAdapter adapterBai;
    private int trangHienTai = 1;
    private Call<?> lanGoi; // lần gọi API đang chờ (tải lại thì bỏ lần cũ)

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_lich_su_doc);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Mỗi lần quay lại màn thì tải lại: bài vừa đọc lên đầu
    @Override
    protected void onResume() {
        super.onResume();
        taiDuLieu();
    }

    // Đóng màn thì bỏ lần gọi API chưa xong
    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (lanGoi != null) lanGoi.cancel();
    }

    // Không để thanh trạng thái / thanh điều hướng che nội dung
    private void tranhThanhHeThong() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets thanhHeThong = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(thanhHeThong.left, thanhHeThong.top, thanhHeThong.right, thanhHeThong.bottom);
            return insets;
        });
    }

    // Tìm các view trong XML, gắn danh sách với adapter
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.a_tieu_de_lich_su_doc);
        khungChuoiNgay = findViewById(R.id.khungChuoiNgay);
        txtChuoiNgay = findViewById(R.id.txtChuoiNgay);
        txtKyLuc = findViewById(R.id.txtKyLuc);
        txtNhacDoc = findViewById(R.id.txtNhacDoc);
        btnXoaLichSu = findViewById(R.id.btnXoaLichSu);
        pbDangTai = findViewById(R.id.pbDangTai);
        dsBaiDaDoc = findViewById(R.id.dsBaiDaDoc);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnDangNhap = findViewById(R.id.btnDangNhap);
        btnThuLai = findViewById(R.id.btnThuLai);
        btnTaiThem = findViewById(R.id.btnTaiThem);

        adapterBai = new BaiVietAdapter();
        dsBaiDaDoc.setLayoutManager(new LinearLayoutManager(this));
        dsBaiDaDoc.setAdapter(adapterBai);
    }

    // Gắn sự kiện: Đăng nhập, Thử lại, Tải thêm, Xóa lịch sử
    private void ganSuKien() {
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        btnTaiThem.setOnClickListener(v -> taiTrang(trangHienTai + 1));
        btnXoaLichSu.setOnClickListener(v -> hoiXoaLichSu());
    }

    // (3) Tải chuỗi ngày trước, xong thì tải trang 1 của danh sách
    private void taiDuLieu() {
        if (lanGoi != null) lanGoi.cancel();
        if (!PhienDangNhap.daDangNhap(this)) {
            hienMoiDangNhap(R.string.a_moi_dang_nhap_lich_su);
            return;
        }
        hienDangTai();
        Call<PhanHoiDuLieu<ChuoiNgayDoc>> goiChuoi =
                ApiClient.taoApi(ApiModuleA.class).layChuoiNgayDoc(PhienDangNhap.layToken(this));
        lanGoi = goiChuoi;
        goiChuoi.enqueue(new Callback<PhanHoiDuLieu<ChuoiNgayDoc>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<ChuoiNgayDoc>> call,
                                   @NonNull Response<PhanHoiDuLieu<ChuoiNgayDoc>> phanHoi) {
                if (call.isCanceled()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienChuoiNgay(phanHoi.body().data);
                    taiTrang(1);
                } else {
                    xuLyLoi(phanHoi, 1);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<ChuoiNgayDoc>> call, @NonNull Throwable loi) {
                if (!call.isCanceled()) hienLoi(XuLyLoi.thongBaoMatMang(), 1);
            }
        });
    }

    // Gọi API 1 trang bài đã đọc, mới nhất trước
    private void taiTrang(int trang) {
        btnTaiThem.setEnabled(false);
        Call<PhanHoiDanhSach<BaiDaDoc>> goiDanhSach = ApiClient.taoApi(ApiModuleA.class)
                .layLichSuDoc(PhienDangNhap.layToken(this), trang, SO_BAI);
        lanGoi = goiDanhSach;
        goiDanhSach.enqueue(new Callback<PhanHoiDanhSach<BaiDaDoc>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDanhSach<BaiDaDoc>> call,
                                   @NonNull Response<PhanHoiDanhSach<BaiDaDoc>> phanHoi) {
                if (call.isCanceled()) return;
                btnTaiThem.setEnabled(true);
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    trangHienTai = trang;
                    hienDanhSach(phanHoi.body(), trang);
                } else {
                    xuLyLoi(phanHoi, trang);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDanhSach<BaiDaDoc>> call, @NonNull Throwable loi) {
                if (call.isCanceled()) return;
                btnTaiThem.setEnabled(true);
                hienLoi(XuLyLoi.thongBaoMatMang(), trang);
            }
        });
    }

    // Hỏi trước khi xóa, ghi rõ chuỗi ngày và kỷ lục cũng về 0 (BR25)
    private void hoiXoaLichSu() {
        new AlertDialog.Builder(this)
                .setMessage(R.string.a_hoi_xoa_lich_su)
                .setPositiveButton(R.string.a_nut_xoa, (hopThoai, nut) -> xoaLichSu())
                .setNegativeButton(R.string.a_nut_huy, null)
                .show();
    }

    // Gọi API xóa toàn bộ lịch sử đọc của mình, xong thì tải lại cả 2 khối
    private void xoaLichSu() {
        btnXoaLichSu.setEnabled(false);
        ApiClient.taoApi(ApiModuleA.class).xoaLichSuDoc(PhienDangNhap.layToken(this))
                .enqueue(new Callback<Void>() {
                    @Override
                    public void onResponse(@NonNull Call<Void> call, @NonNull Response<Void> phanHoi) {
                        if (isFinishing() || isDestroyed()) return;
                        btnXoaLichSu.setEnabled(true);
                        if (phanHoi.isSuccessful()) {
                            hienToast(getString(R.string.a_da_xoa_lich_su));
                            taiDuLieu();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            xuLyLoi(phanHoi, 1);
                        } else {
                            hienToast(XuLyLoi.layThongBao(phanHoi));
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<Void> call, @NonNull Throwable loi) {
                        if (isFinishing() || isDestroyed()) return;
                        btnXoaLichSu.setEnabled(true);
                        hienToast(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // API trả lỗi: 401 = hết phiên thì xóa phiên và mời đăng nhập lại, còn lại hiện câu của API
    private void xuLyLoi(Response<?> phanHoi, int trang) {
        if (XuLyLoi.laHetPhien(phanHoi)) {
            PhienDangNhap.xoa(this);
            hienMoiDangNhap(R.string.a_het_phien);
        } else {
            hienLoi(XuLyLoi.layThongBao(phanHoi), trang);
        }
    }

    // (4) Hiển thị khối chuỗi ngày: số ngày liên tiếp, kỷ lục, câu nhắc đọc bài
    private void hienChuoiNgay(ChuoiNgayDoc chuoi) {
        txtChuoiNgay.setText(getString(R.string.a_chuoi_ngay, chuoi.current_streak));
        txtKyLuc.setText(getString(R.string.a_ky_luc, chuoi.longest_streak, chuoi.total_days));
        boolean chuaCoChuoi = chuoi.current_streak == 0;
        txtNhacDoc.setText(chuaCoChuoi ? R.string.a_nhac_bat_dau_chuoi : R.string.a_nhac_giu_chuoi);
        txtNhacDoc.setVisibility(chuaCoChuoi || !chuoi.read_today ? View.VISIBLE : View.GONE);
        khungChuoiNgay.setVisibility(View.VISIBLE);
    }

    // Hiển thị danh sách: trang 1 thì thay, trang sau thì nối thêm; không có bài nào thì hiện câu trống
    private void hienDanhSach(PhanHoiDanhSach<BaiDaDoc> ketQua, int trang) {
        if (trang == 1) {
            adapterBai.datDanhSach(ketQua.data);
        } else {
            adapterBai.themVao(ketQua.data);
        }
        if (adapterBai.getItemCount() == 0) {
            hienThongBao(getString(R.string.a_chua_doc_bai_nao), R.color.mau_chu_phu);
            return;
        }
        pbDangTai.setVisibility(View.GONE);
        dsBaiDaDoc.setVisibility(View.VISIBLE);
        btnXoaLichSu.setVisibility(View.VISIBLE);
        btnTaiThem.setVisibility(ketQua.conTrangSau() ? View.VISIBLE : View.GONE);
    }

    // Hiển thị vòng xoay; đang có danh sách thì giữ nguyên để không nháy khi quay lại màn
    private void hienDangTai() {
        txtThongBao.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        if (adapterBai.getItemCount() == 0) pbDangTai.setVisibility(View.VISIBLE);
    }

    // Chưa đăng nhập hoặc hết phiên: xóa dữ liệu cũ, hiện câu mời + nút Đăng nhập
    private void hienMoiDangNhap(int cau) {
        khungChuoiNgay.setVisibility(View.GONE);
        hienThongBao(getString(cau), R.color.mau_chu_phu);
        btnDangNhap.setVisibility(View.VISIBLE);
    }

    // Lỗi: trang 1 thì hiện câu lỗi + Thử lại; Tải thêm lỗi thì giữ danh sách, chỉ báo Toast
    private void hienLoi(String cauLoi, int trang) {
        if (trang > 1) {
            hienToast(cauLoi);
            return;
        }
        khungChuoiNgay.setVisibility(View.GONE);
        hienThongBao(cauLoi, R.color.mau_loi);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Hiện 1 câu thay cho danh sách (ẩn vòng xoay, danh sách và mọi nút)
    private void hienThongBao(String cau, int mauChu) {
        adapterBai.datDanhSach(new ArrayList<>());
        pbDangTai.setVisibility(View.GONE);
        dsBaiDaDoc.setVisibility(View.GONE);
        btnXoaLichSu.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        txtThongBao.setText(cau);
        txtThongBao.setTextColor(ContextCompat.getColor(this, mauChu));
        txtThongBao.setVisibility(View.VISIBLE);
    }

    // Hiện 1 câu Toast ngắn
    private void hienToast(String cau) {
        Toast.makeText(this, cau, Toast.LENGTH_SHORT).show();
    }
}
