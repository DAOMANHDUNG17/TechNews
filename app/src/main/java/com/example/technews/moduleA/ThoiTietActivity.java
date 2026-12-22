package com.example.technews.moduleA;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.Spinner;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.NgayGio;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.XuLyLoi;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Thời tiết (GĐ2 – Dũng): chọn thành phố, xem thời tiết hiện tại và dự báo 7 ngày.
// API: GET /api/utilities/weather/cities (danh sách chọn), GET /api/utilities/weather?city= (số liệu)
public class ThoiTietActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private LinearLayout khungChonThanhPho;
    private Spinner spnThanhPho;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;
    private LinearLayout khungNoiDung;
    private TextView txtBieuTuong;
    private TextView txtNhietDo;
    private TextView txtMoTaThoiTiet;
    private TextView txtChiTietThoiTiet;
    private LinearLayout khungCacNgay;
    private TextView txtCapNhat;

    private final List<ThanhPho> cacThanhPho = new ArrayList<>(); // rỗng = chưa tải được
    private Call<PhanHoiDuLieu<ThoiTiet>> lanGoiThoiTiet;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_thoi_tiet);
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
        txtTieuDeMan.setText(R.string.a_tieu_de_thoi_tiet);
        khungChonThanhPho = findViewById(R.id.khungChonThanhPho);
        spnThanhPho = findViewById(R.id.spnThanhPho);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);
        khungNoiDung = findViewById(R.id.khungNoiDung);
        txtBieuTuong = findViewById(R.id.txtBieuTuong);
        txtNhietDo = findViewById(R.id.txtNhietDo);
        txtMoTaThoiTiet = findViewById(R.id.txtMoTaThoiTiet);
        txtChiTietThoiTiet = findViewById(R.id.txtChiTietThoiTiet);
        khungCacNgay = findViewById(R.id.khungCacNgay);
        txtCapNhat = findViewById(R.id.txtCapNhat);
    }

    // Gắn sự kiện: đổi thành phố, Thử lại
    private void ganSuKien() {
        spnThanhPho.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> cha, View dong, int viTri, long id) {
                doiThanhPho(cacThanhPho.get(viTri));
            }

            @Override
            public void onNothingSelected(AdapterView<?> cha) {
                // Không có gì để làm
            }
        });
        btnThuLai.setOnClickListener(v -> taiDuLieu());
    }

    // Chọn thành phố khác: lưu lại (thẻ ở tab Tiện ích dùng theo) rồi tải số liệu.
    // Spinner cũng tự gọi hàm này khi vừa chọn sẵn thành phố đã lưu → trùng thì bỏ qua
    private void doiThanhPho(ThanhPho thanhPho) {
        if (thanhPho.code.equals(CaiDatThoiTiet.layMa(this))) return;
        CaiDatThoiTiet.luu(this, thanhPho);
        taiThoiTiet();
    }

    // (3) Tải danh sách thành phố (1 lần), xong thì tải thời tiết
    private void taiDuLieu() {
        if (!cacThanhPho.isEmpty()) {
            taiThoiTiet();
            return;
        }
        hienDangTai();
        ApiClient.taoApi(ApiModuleA.class).layCacThanhPho()
                .enqueue(new Callback<PhanHoiDuLieu<List<ThanhPho>>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<List<ThanhPho>>> call,
                                           @NonNull Response<PhanHoiDuLieu<List<ThanhPho>>> phanHoi) {
                        if (isFinishing() || isDestroyed()) return;
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            hienCacThanhPho(phanHoi.body().data);
                            taiThoiTiet();
                        } else {
                            hienLoi(XuLyLoi.layThongBao(phanHoi));
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<List<ThanhPho>>> call, @NonNull Throwable loi) {
                        if (isFinishing() || isDestroyed()) return;
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // Gọi API thời tiết của thành phố đã lưu
    private void taiThoiTiet() {
        hienDangTai();
        if (lanGoiThoiTiet != null) lanGoiThoiTiet.cancel(); // đổi nhanh: chỉ nhận thành phố sau cùng
        lanGoiThoiTiet = ApiClient.taoApi(ApiModuleA.class).layThoiTiet(CaiDatThoiTiet.layMa(this));
        lanGoiThoiTiet.enqueue(new Callback<PhanHoiDuLieu<ThoiTiet>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<ThoiTiet>> call,
                                   @NonNull Response<PhanHoiDuLieu<ThoiTiet>> phanHoi) {
                if (call.isCanceled() || isFinishing() || isDestroyed()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienThoiTiet(phanHoi.body().data);
                } else {
                    hienLoi(XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<ThoiTiet>> call, @NonNull Throwable loi) {
                if (call.isCanceled() || isFinishing() || isDestroyed()) return;
                hienLoi(XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // (4) Đổ danh sách vào Spinner, chọn sẵn thành phố đã lưu
    private void hienCacThanhPho(List<ThanhPho> danhSach) {
        cacThanhPho.addAll(danhSach);
        ArrayAdapter<ThanhPho> adapterThanhPho =
                new ArrayAdapter<>(this, android.R.layout.simple_spinner_item, cacThanhPho);
        adapterThanhPho.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spnThanhPho.setAdapter(adapterThanhPho);
        String maDaLuu = CaiDatThoiTiet.layMa(this);
        for (int i = 0; i < cacThanhPho.size(); i++) {
            if (cacThanhPho.get(i).code.equals(maDaLuu)) spnThanhPho.setSelection(i);
        }
        khungChonThanhPho.setVisibility(View.VISIBLE);
    }

    // Hiển thị: đang tải
    private void hienDangTai() {
        khungNoiDung.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị câu lỗi màu đỏ kèm nút Thử lại (vẫn chọn được thành phố khác)
    private void hienLoi(String cauLoi) {
        pbDangTai.setVisibility(View.GONE);
        khungNoiDung.setVisibility(View.GONE);
        txtThongBao.setText(cauLoi);
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Hiển thị khối hiện tại, 7 ngày dự báo và dòng cập nhật
    private void hienThoiTiet(ThoiTiet thoiTiet) {
        txtBieuTuong.setText(ThoiTiet.bieuTuong(thoiTiet.current.weather_code));
        txtNhietDo.setText(getString(R.string.a_nhiet_do, ThoiTiet.lamTron(thoiTiet.current.temperature)));
        txtMoTaThoiTiet.setText(thoiTiet.current.description);
        txtChiTietThoiTiet.setText(getString(R.string.a_do_am_gio,
                ThoiTiet.lamTron(thoiTiet.current.humidity), ThoiTiet.lamTron(thoiTiet.current.wind_speed)));

        khungCacNgay.removeAllViews();
        for (int i = 0; i < thoiTiet.daily.size(); i++) {
            themDongNgay(thoiTiet.daily.get(i), i == 0);
        }
        txtCapNhat.setText(getString(R.string.a_cap_nhat_thoi_tiet, chuGioCapNhat(thoiTiet.updated_at)));

        pbDangTai.setVisibility(View.GONE);
        khungNoiDung.setVisibility(View.VISIBLE);
    }

    // Thêm 1 dòng dự báo (item_du_bao_ngay.xml)
    private void themDongNgay(ThoiTiet.DuBaoNgay duBao, boolean laHomNay) {
        View dong = LayoutInflater.from(this).inflate(R.layout.item_du_bao_ngay, khungCacNgay, false);
        TextView txtNgay = dong.findViewById(R.id.txtNgay);
        TextView txtMoTa = dong.findViewById(R.id.txtMoTa);
        TextView txtKhaNangMua = dong.findViewById(R.id.txtKhaNangMua);
        TextView txtBieuTuongNgay = dong.findViewById(R.id.txtBieuTuong);
        TextView txtCaoThap = dong.findViewById(R.id.txtCaoThap);

        txtNgay.setText(laHomNay ? getString(R.string.a_hom_nay) : chuNgay(duBao.date));
        txtMoTa.setText(duBao.description);
        if (duBao.rain_chance == null) {
            txtKhaNangMua.setVisibility(View.GONE);
        } else {
            txtKhaNangMua.setText(getString(R.string.a_kha_nang_mua, duBao.rain_chance));
        }
        txtBieuTuongNgay.setText(ThoiTiet.bieuTuong(duBao.weather_code));
        txtCaoThap.setText(getString(R.string.a_cao_thap,
                ThoiTiet.lamTron(duBao.temp_max), ThoiTiet.lamTron(duBao.temp_min)));
        khungCacNgay.addView(dong);
    }

    // "2026-12-19" → "Thứ Bảy 19/12"
    private String chuNgay(String ngay) {
        Calendar lich = NgayLich.docNgay(ngay);
        String[] tenThu = getResources().getStringArray(R.array.a_ten_thu); // [0] = Chủ nhật
        return getString(R.string.a_thu_ngay_thang, tenThu[lich.get(Calendar.DAY_OF_WEEK) - Calendar.SUNDAY],
                lich.get(Calendar.DAY_OF_MONTH), lich.get(Calendar.MONTH) + 1);
    }

    // Giờ cập nhật: NgayGio trả "19/12/2026 11:36" → đổi thành "11:36 19/12"
    private String chuGioCapNhat(String iso) {
        String ngayGio = NgayGio.hienThi(iso);
        if (ngayGio.isEmpty()) return getString(R.string.chua_co_so_lieu);
        return ngayGio.substring(11) + " " + ngayGio.substring(0, 5);
    }
}
