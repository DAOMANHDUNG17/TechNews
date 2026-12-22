package com.example.technews.moduleC;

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

// Màn Phản hồi của tôi (C03 – Khánh): danh sách phản hồi đã gửi, mới nhất trước. Bấm 1 dòng để xem chi tiết.
public class PhanHoiCuaToiActivity extends AppCompatActivity {

    // Số phản hồi lấy mỗi trang
    private static final int SO_PHAN_HOI = 20;

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private RecyclerView dsPhanHoi;
    private Button btnTaiThem;
    private LinearLayout khungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnDangNhap;
    private Button btnThuLai;

    private PhanHoiAdapter adapterPhanHoi;
    private int trangHienTai = 1;
    // Lần gọi API gần nhất, giữ lại để hủy khi tải lại hoặc đóng màn
    private Call<PhanHoiDanhSach<Feedback>> lanGoi;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_phan_hoi_cua_toi);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Tải lại mỗi lần màn hiện lại để thấy trạng thái mới nhất
    @Override
    protected void onResume() {
        super.onResume();
        taiTrang(1);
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
        txtTieuDeMan.setText(R.string.c_phan_hoi_cua_toi);
        dsPhanHoi = findViewById(R.id.dsPhanHoi);
        btnTaiThem = findViewById(R.id.btnTaiThem);
        khungTrangThai = findViewById(R.id.khungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnDangNhap = findViewById(R.id.btnDangNhap);
        btnThuLai = findViewById(R.id.btnThuLai);

        adapterPhanHoi = new PhanHoiAdapter();
        dsPhanHoi.setLayoutManager(new LinearLayoutManager(this));
        dsPhanHoi.setAdapter(adapterPhanHoi);
    }

    // Gắn sự kiện: Đăng nhập, Thử lại, Tải thêm
    private void ganSuKien() {
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
        btnThuLai.setOnClickListener(v -> taiTrang(1));
        btnTaiThem.setOnClickListener(v -> taiTrang(trangHienTai + 1));
    }

    // (3) Gọi GET /api/me/feedback theo số trang; trang 1 thay danh sách, trang sau nối thêm
    private void taiTrang(int trang) {
        if (lanGoi != null) lanGoi.cancel();
        if (!PhienDangNhap.daDangNhap(this)) {
            hienMoiDangNhap(R.string.c_moi_dang_nhap);
            return;
        }
        if (trang == 1) hienDangTai();
        btnTaiThem.setEnabled(false);

        lanGoi = ApiClient.taoApi(ApiModuleC.class)
                .layDanhSachPhanHoi(PhienDangNhap.layToken(this), trang, SO_PHAN_HOI);
        lanGoi.enqueue(new Callback<PhanHoiDanhSach<Feedback>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDanhSach<Feedback>> call,
                                   @NonNull Response<PhanHoiDanhSach<Feedback>> phanHoi) {
                if (call.isCanceled()) return;
                btnTaiThem.setEnabled(true);
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    trangHienTai = trang;
                    hienDanhSach(phanHoi.body(), trang);
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    PhienDangNhap.xoa(PhanHoiCuaToiActivity.this);
                    hienMoiDangNhap(R.string.c_het_phien);
                } else {
                    hienLoi(XuLyLoi.layThongBao(phanHoi), trang);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDanhSach<Feedback>> call, @NonNull Throwable loi) {
                if (call.isCanceled()) return;
                btnTaiThem.setEnabled(true);
                hienLoi(XuLyLoi.thongBaoMatMang(), trang);
            }
        });
    }

    // (4) Hiển thị: ẩn danh sách, mở vùng trạng thái (mọi view bên trong đang ẩn)
    private void moKhungTrangThai() {
        dsPhanHoi.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: đang tải (đã có danh sách thì giữ nguyên cho đỡ nháy)
    private void hienDangTai() {
        if (dsPhanHoi.getVisibility() == View.VISIBLE) return;
        moKhungTrangThai();
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: danh sách, hoặc câu "chưa gửi phản hồi nào" khi trống
    private void hienDanhSach(PhanHoiDanhSach<Feedback> ketQua, int trang) {
        if (trang > 1) {
            adapterPhanHoi.themVao(ketQua.data);
        } else {
            adapterPhanHoi.datDanhSach(ketQua.data);
        }
        if (adapterPhanHoi.getItemCount() == 0) {
            moKhungTrangThai();
            hienThongBao(getString(R.string.c_chua_co_phan_hoi), R.color.mau_chu_phu);
            return;
        }
        khungTrangThai.setVisibility(View.GONE);
        dsPhanHoi.setVisibility(View.VISIBLE);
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
