package com.example.technews.moduleC;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.XuLyLoi;

import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Giá vàng (C11 – Khánh): mọi loại vàng đang hiện, theo thứ tự Admin xếp.
// Mỗi loại: tên, đơn vị, giá Mua/Bán kèm ▲/▼ so với lần trước, giờ cập nhật.
public class GiaVangActivity extends AppCompatActivity {

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private ScrollView khungCuon;
    private LinearLayout dsGiaVang;
    private LinearLayout khungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;

    // Lần gọi API gần nhất, giữ lại để hủy khi tải lại hoặc đóng màn
    private Call<PhanHoiDuLieu<List<GoldPrice>>> lanGoi;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_gia_vang);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        taiGia();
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

    // Tìm các view trong XML
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.c_tieu_de_gia_vang);
        khungCuon = findViewById(R.id.khungCuon);
        dsGiaVang = findViewById(R.id.dsGiaVang);
        khungTrangThai = findViewById(R.id.khungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);
    }

    // Gắn sự kiện: Thử lại
    private void ganSuKien() {
        btnThuLai.setOnClickListener(v -> taiGia());
    }

    // (3) Gọi GET /api/utilities/gold-prices
    private void taiGia() {
        if (lanGoi != null) lanGoi.cancel();
        hienDangTai();

        lanGoi = ApiClient.taoApi(ApiModuleC.class).layGiaVang();
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<List<GoldPrice>>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<List<GoldPrice>>> call,
                                   @NonNull Response<PhanHoiDuLieu<List<GoldPrice>>> phanHoi) {
                if (call.isCanceled()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienDanhSach(phanHoi.body().data);
                } else {
                    hienLoi(XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<List<GoldPrice>>> call, @NonNull Throwable loi) {
                if (call.isCanceled()) return;
                hienLoi(XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // (4) Hiển thị: ẩn danh sách, mở vùng trạng thái (mọi view bên trong đang ẩn)
    private void moKhungTrangThai() {
        khungCuon.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: đang tải
    private void hienDangTai() {
        moKhungTrangThai();
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: mỗi loại vàng 1 dòng, hoặc "Chưa có giá vàng" khi trống
    private void hienDanhSach(List<GoldPrice> danhSach) {
        if (danhSach.isEmpty()) {
            moKhungTrangThai();
            hienThongBao(getString(R.string.c_chua_co_gia_vang), R.color.mau_chu_phu);
            return;
        }
        dsGiaVang.removeAllViews();
        LayoutInflater boTaoView = LayoutInflater.from(this);
        for (GoldPrice vang : danhSach) {
            View dong = boTaoView.inflate(R.layout.item_gia_vang, dsGiaVang, false);
            dienDong(dong, vang);
            dsGiaVang.addView(dong);
        }
        khungTrangThai.setVisibility(View.GONE);
        khungCuon.setVisibility(View.VISIBLE);
    }

    // Điền 1 dòng: tên, đơn vị, giá Mua/Bán kèm ▲/▼, giờ cập nhật
    private void dienDong(View dong, GoldPrice vang) {
        TextView txtTenVang = dong.findViewById(R.id.txtTenVang);
        TextView txtDonVi = dong.findViewById(R.id.txtDonVi);
        TextView txtGiaMua = dong.findViewById(R.id.txtGiaMua);
        TextView txtDoiMua = dong.findViewById(R.id.txtDoiMua);
        TextView txtGiaBan = dong.findViewById(R.id.txtGiaBan);
        TextView txtDoiBan = dong.findViewById(R.id.txtDoiBan);
        TextView txtCapNhatVang = dong.findViewById(R.id.txtCapNhatVang);

        txtTenVang.setText(vang.name);
        txtDonVi.setText(DinhDangGia.donVi(this, vang.unit));
        txtGiaMua.setText(DinhDangGia.giaDep(vang.buy_price));
        txtGiaBan.setText(DinhDangGia.giaDep(vang.sell_price));
        DinhDangGia.ganChenhLech(txtDoiMua, vang.buy_change);
        DinhDangGia.ganChenhLech(txtDoiBan, vang.sell_change);
        String gio = DinhDangGia.gioCapNhat(vang.updated_at);
        txtCapNhatVang.setText(gio.isEmpty() ? getString(R.string.c_cap_nhat_chua_co) : getString(R.string.c_cap_nhat_vang, gio));
    }

    // Hiển thị: lỗi → câu đỏ + Thử lại
    private void hienLoi(String cauLoi) {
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
