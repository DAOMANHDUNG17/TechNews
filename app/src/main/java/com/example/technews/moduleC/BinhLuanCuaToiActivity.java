package com.example.technews.moduleC;

import android.content.res.ColorStateList;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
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
import com.example.technews.chung.XuLyLoi;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Bình luận của tôi (C13 – Khánh), mở từ dòng "Bình luận của tôi" ở màn Tài khoản.
// Danh sách bình luận mình đã gửi, mới nhất trước, lọc Tất cả · Đã hiện · Bị ẩn.
// Chỉ xem: người viết không sửa, không xóa bình luận (BR31). Bấm 1 dòng → mở bài viết.
public class BinhLuanCuaToiActivity extends AppCompatActivity {

    // Số bình luận lấy mỗi trang
    private static final int SO_BINH_LUAN = 20;
    // Khóa lưu bộ lọc khi xoay màn hình
    private static final String KHOA_LOC = "trang_thai_loc";

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private Button btnLocTatCa;
    private Button btnLocDaHien;
    private Button btnLocBiAn;
    private RecyclerView dsBinhLuan;
    private Button btnTaiThem;
    private LinearLayout khungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnDangNhap;
    private Button btnThuLai;

    private BinhLuanCuaToiAdapter adapterBinhLuan;
    private int trangHienTai = 1;
    // Trạng thái đang lọc: null = tất cả, "approved" hoặc "hidden"
    private String trangThaiLoc = null;
    // Lần gọi API gần nhất, giữ lại để hủy khi tải lại hoặc đóng màn
    private Call<PhanHoiDanhSach<Comment>> lanGoi;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_binh_luan_cua_toi);
        if (savedInstanceState != null) trangThaiLoc = savedInstanceState.getString(KHOA_LOC);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        hienNutLoc();
    }

    // Tải lại mỗi lần màn hiện lại để thấy trạng thái mới nhất (Admin vừa Ẩn / Hiện lại)
    @Override
    protected void onResume() {
        super.onResume();
        taiTrang(1);
    }

    // Xoay màn hình: giữ bộ lọc đang chọn
    @Override
    protected void onSaveInstanceState(@NonNull Bundle trangThai) {
        super.onSaveInstanceState(trangThai);
        trangThai.putString(KHOA_LOC, trangThaiLoc);
    }

    // Đóng màn thì hủy lần gọi còn dở
    @Override
    protected void onDestroy() {
        if (lanGoi != null) lanGoi.cancel();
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

    // Tìm các view trong XML và gắn adapter cho danh sách
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.c_binh_luan_cua_toi);
        btnLocTatCa = findViewById(R.id.btnLocTatCa);
        btnLocDaHien = findViewById(R.id.btnLocDaHien);
        btnLocBiAn = findViewById(R.id.btnLocBiAn);
        dsBinhLuan = findViewById(R.id.dsBinhLuan);
        btnTaiThem = findViewById(R.id.btnTaiThem);
        khungTrangThai = findViewById(R.id.khungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnDangNhap = findViewById(R.id.btnDangNhap);
        btnThuLai = findViewById(R.id.btnThuLai);

        adapterBinhLuan = new BinhLuanCuaToiAdapter();
        dsBinhLuan.setLayoutManager(new LinearLayoutManager(this));
        dsBinhLuan.setAdapter(adapterBinhLuan);
    }

    // Gắn sự kiện: 3 nút lọc, Đăng nhập, Thử lại, Tải thêm
    private void ganSuKien() {
        btnLocTatCa.setOnClickListener(v -> doiLoc(null));
        btnLocDaHien.setOnClickListener(v -> doiLoc("approved"));
        btnLocBiAn.setOnClickListener(v -> doiLoc("hidden"));
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
        btnThuLai.setOnClickListener(v -> taiTrang(1));
        btnTaiThem.setOnClickListener(v -> taiTrang(trangHienTai + 1));
    }

    // Đổi bộ lọc → tô lại nút, xóa danh sách cũ rồi tải từ trang 1
    private void doiLoc(String trangThaiMoi) {
        trangThaiLoc = trangThaiMoi;
        hienNutLoc();
        dsBinhLuan.setVisibility(View.GONE);
        taiTrang(1);
    }

    // (3) Gọi GET /api/me/comments theo bộ lọc và số trang; trang 1 thay danh sách, trang sau nối thêm
    private void taiTrang(int trang) {
        if (lanGoi != null) lanGoi.cancel();
        if (!PhienDangNhap.daDangNhap(this)) {
            hienMoiDangNhap(R.string.c_moi_dang_nhap_binh_luan);
            return;
        }
        if (trang == 1) hienDangTai();
        btnTaiThem.setEnabled(false);

        lanGoi = ApiClient.taoApi(ApiModuleC.class)
                .layBinhLuanCuaToi(PhienDangNhap.layToken(this), trangThaiLoc, trang, SO_BINH_LUAN);
        lanGoi.enqueue(new Callback<PhanHoiDanhSach<Comment>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDanhSach<Comment>> call,
                                   @NonNull Response<PhanHoiDanhSach<Comment>> phanHoi) {
                if (call.isCanceled()) return;
                btnTaiThem.setEnabled(true);
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    trangHienTai = trang;
                    hienDanhSach(phanHoi.body(), trang);
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    PhienDangNhap.xoa(BinhLuanCuaToiActivity.this);
                    hienMoiDangNhap(R.string.c_het_phien);
                } else {
                    hienLoi(XuLyLoi.layThongBao(phanHoi), trang);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDanhSach<Comment>> call, @NonNull Throwable loi) {
                if (call.isCanceled()) return;
                btnTaiThem.setEnabled(true);
                hienLoi(XuLyLoi.thongBaoMatMang(), trang);
            }
        });
    }

    // (4) Hiển thị: nút lọc đang chọn tô màu chính, 2 nút còn lại nền xám
    private void hienNutLoc() {
        toNutLoc(btnLocTatCa, trangThaiLoc == null);
        toNutLoc(btnLocDaHien, "approved".equals(trangThaiLoc));
        toNutLoc(btnLocBiAn, "hidden".equals(trangThaiLoc));
    }

    // Tô 1 nút lọc theo đang chọn hay không
    private void toNutLoc(Button nut, boolean dangChon) {
        int mauNen = dangChon ? R.color.mau_chinh : R.color.mau_nen_o;
        int mauChu = dangChon ? R.color.white : R.color.mau_chu;
        nut.setBackgroundTintList(ColorStateList.valueOf(ContextCompat.getColor(this, mauNen)));
        nut.setTextColor(ContextCompat.getColor(this, mauChu));
    }

    // Hiển thị: ẩn danh sách, mở vùng trạng thái (mọi view bên trong đang ẩn)
    private void moKhungTrangThai() {
        dsBinhLuan.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: đang tải (đã có danh sách thì giữ nguyên cho đỡ nháy)
    private void hienDangTai() {
        if (dsBinhLuan.getVisibility() == View.VISIBLE) return;
        moKhungTrangThai();
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: danh sách, hoặc "Bạn chưa có bình luận nào" khi trống
    private void hienDanhSach(PhanHoiDanhSach<Comment> ketQua, int trang) {
        if (trang > 1) {
            adapterBinhLuan.themVao(ketQua.data);
        } else {
            adapterBinhLuan.datDanhSach(ketQua.data);
        }
        if (adapterBinhLuan.getItemCount() == 0) {
            moKhungTrangThai();
            hienThongBao(getString(R.string.c_chua_co_binh_luan_cua_toi), R.color.mau_chu_phu);
            return;
        }
        khungTrangThai.setVisibility(View.GONE);
        dsBinhLuan.setVisibility(View.VISIBLE);
        btnTaiThem.setVisibility(ketQua.conTrangSau() ? View.VISIBLE : View.GONE);
    }

    // Hiển thị: chưa đăng nhập hoặc hết phiên → câu nhắc + nút Đăng nhập
    private void hienMoiDangNhap(int cauNhac) {
        moKhungTrangThai();
        hienThongBao(getString(cauNhac), R.color.mau_chu_phu);
        btnDangNhap.setVisibility(View.VISIBLE);
    }

    // Hiển thị: lỗi trang đầu → câu đỏ + Thử lại; lỗi khi tải thêm → chỉ báo, giữ danh sách đang có
    private void hienLoi(String cauLoi, int trang) {
        if (trang > 1) {
            Toast.makeText(this, cauLoi, Toast.LENGTH_SHORT).show();
            return;
        }
        moKhungTrangThai();
        hienThongBao(cauLoi, R.color.mau_loi);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Đặt chữ và màu cho câu thông báo
    private void hienThongBao(String cau, int mau) {
        txtThongBao.setText(cau);
        txtThongBao.setTextColor(ContextCompat.getColor(this, mau));
        txtThongBao.setVisibility(View.VISIBLE);
    }
}
