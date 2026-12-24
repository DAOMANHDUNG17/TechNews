package com.example.technews.moduleC;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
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
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.KenhTinHieu;
import com.example.technews.chung.NgayGio;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.XuLyLoi;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Chi tiết phản hồi (C03 – Khánh): nội dung đã gửi, trạng thái, trả lời của Admin, bài liên quan.
public class ChiTietPhanHoiActivity extends AppCompatActivity {

    // Tên khóa gửi mã phản hồi sang màn này
    private static final String MA_PHAN_HOI = "feedback_id";

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private ScrollView khungNoiDung;
    private TextView txtLoai;
    private TextView txtTieuDe;
    private TextView txtNgayGui;
    private TextView txtTrangThai;
    private TextView txtNoiDung;
    private TextView txtBaiLienQuan;
    private TextView txtTraLoi;
    private TextView txtNgayTraLoi;
    private LinearLayout khungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnDangNhap;
    private Button btnThuLai;

    private long maPhanHoi;

    // Thời gian thực: Admin vừa trả lời / đổi trạng thái đúng phản hồi này, hoặc vừa nối lại mạng → tải NGẦM
    // (đang hiện nội dung thì lỗi mạng / lỗi máy chủ giữ nguyên nội dung; chưa có nội dung thì tải bình thường)
    private final KenhTinHieu.NguoiNghe nguoiNgheTinHieu = (suKien, loai, ma) -> {
        if ((KenhTinHieu.PHAN_HOI.equals(suKien) && ma == maPhanHoi) || KenhTinHieu.KET_NOI_LAI.equals(suKien)) {
            taiDuLieu(khungNoiDung.getVisibility() == View.VISIBLE);
        }
    };
    // Lần gọi API gần nhất, giữ lại để hủy khi tải lại hoặc đóng màn
    private Call<PhanHoiDuLieu<Feedback>> lanGoi;

    // Mở màn này với mã phản hồi cần xem
    public static void mo(Context context, long maPhanHoi) {
        Intent yDinh = new Intent(context, ChiTietPhanHoiActivity.class);
        yDinh.putExtra(MA_PHAN_HOI, maPhanHoi);
        context.startActivity(yDinh);
    }

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_chi_tiet_phan_hoi);
        tranhThanhHeThong();
        maPhanHoi = getIntent().getLongExtra(MA_PHAN_HOI, -1);
        anhXa();
        ganSuKien();
    }

    // Tải lại mỗi lần màn hiện lại để thấy trả lời mới nhất
    @Override
    protected void onResume() {
        super.onResume();
        taiDuLieu();
        KenhTinHieu.dangKy(nguoiNgheTinHieu);
    }

    // Rời màn thì thôi nghe tín hiệu
    @Override
    protected void onPause() {
        KenhTinHieu.huyDangKy(nguoiNgheTinHieu);
        super.onPause();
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
        txtTieuDeMan.setText(R.string.c_tieu_de_chi_tiet_phan_hoi);
        khungNoiDung = findViewById(R.id.khungNoiDung);
        txtLoai = findViewById(R.id.txtLoai);
        txtTieuDe = findViewById(R.id.txtTieuDe);
        txtNgayGui = findViewById(R.id.txtNgayGui);
        txtTrangThai = findViewById(R.id.txtTrangThai);
        txtNoiDung = findViewById(R.id.txtNoiDung);
        txtBaiLienQuan = findViewById(R.id.txtBaiLienQuan);
        txtTraLoi = findViewById(R.id.txtTraLoi);
        txtNgayTraLoi = findViewById(R.id.txtNgayTraLoi);
        khungTrangThai = findViewById(R.id.khungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnDangNhap = findViewById(R.id.btnDangNhap);
        btnThuLai = findViewById(R.id.btnThuLai);
    }

    // Gắn sự kiện: Đăng nhập, Thử lại
    private void ganSuKien() {
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
        btnThuLai.setOnClickListener(v -> taiDuLieu());
    }

    // (3) Gọi GET /api/me/feedback/{id}
    private void taiDuLieu() {
        taiDuLieu(false);
    }

    // ngam = true: tải ngầm do tín hiệu thời gian thực → lỗi mạng / lỗi máy chủ thì giữ nội dung đang hiện,
    // không báo lỗi. Hết phiên vẫn xử lý như tải thường (xóa phiên, mời đăng nhập).
    private void taiDuLieu(boolean ngam) {
        if (lanGoi != null) lanGoi.cancel();
        if (!PhienDangNhap.daDangNhap(this)) {
            hienMoiDangNhap(R.string.c_moi_dang_nhap);
            return;
        }
        hienDangTai();
        lanGoi = ApiClient.taoApi(ApiModuleC.class).layChiTietPhanHoi(PhienDangNhap.layToken(this), maPhanHoi);
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<Feedback>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<Feedback>> call,
                                   @NonNull Response<PhanHoiDuLieu<Feedback>> phanHoi) {
                if (call.isCanceled()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienChiTiet(phanHoi.body().data);
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    PhienDangNhap.xoa(ChiTietPhanHoiActivity.this);
                    hienMoiDangNhap(R.string.c_het_phien);
                } else if (!ngam) {
                    hienLoi(XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<Feedback>> call, @NonNull Throwable loi) {
                if (call.isCanceled() || ngam) return;
                hienLoi(XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // (4) Hiển thị: ẩn nội dung, mở vùng trạng thái (mọi view bên trong đang ẩn)
    private void moKhungTrangThai() {
        khungNoiDung.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: đang tải (đã có nội dung thì giữ nguyên cho đỡ nháy)
    private void hienDangTai() {
        if (khungNoiDung.getVisibility() == View.VISIBLE) return;
        moKhungTrangThai();
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: nội dung phản hồi
    private void hienChiTiet(Feedback phanHoi) {
        txtLoai.setText(NhanPhanHoi.tenLoai(phanHoi.type));
        txtTieuDe.setText(phanHoi.title);
        txtNgayGui.setText(getString(R.string.c_ngay_gui, NgayGio.hienThi(phanHoi.created_at)));
        txtTrangThai.setText(getString(R.string.c_trang_thai, getString(NhanPhanHoi.tenTrangThai(phanHoi.status))));
        txtTrangThai.setTextColor(ContextCompat.getColor(this, NhanPhanHoi.mauTrangThai(phanHoi.status)));
        txtNoiDung.setText(phanHoi.content);
        hienBaiLienQuan(phanHoi);
        hienTraLoi(phanHoi);
        khungTrangThai.setVisibility(View.GONE);
        khungNoiDung.setVisibility(View.VISIBLE);
    }

    // Hiển thị: bài liên quan (phản hồi báo link lỗi), bấm để mở bài
    private void hienBaiLienQuan(Feedback phanHoi) {
        if (phanHoi.article_id == null) {
            txtBaiLienQuan.setVisibility(View.GONE);
            return;
        }
        String tenBai = phanHoi.article_title == null ? "#" + phanHoi.article_id : phanHoi.article_title;
        txtBaiLienQuan.setText(getString(R.string.c_bai_lien_quan, tenBai));
        txtBaiLienQuan.setOnClickListener(v -> ChuyenMan.moChiTietBai(this, phanHoi.article_id));
        txtBaiLienQuan.setVisibility(View.VISIBLE);
    }

    // Hiển thị: trả lời của Admin, chưa có thì ghi "Chưa có trả lời"
    private void hienTraLoi(Feedback phanHoi) {
        boolean daTraLoi = phanHoi.admin_reply != null && !phanHoi.admin_reply.trim().isEmpty();
        txtTraLoi.setText(daTraLoi ? phanHoi.admin_reply : getString(R.string.c_chua_co_tra_loi));
        txtTraLoi.setTextColor(ContextCompat.getColor(this, daTraLoi ? R.color.mau_chu : R.color.mau_chu_phu));
        txtNgayTraLoi.setText(NgayGio.hienThi(phanHoi.replied_at));
        txtNgayTraLoi.setVisibility(daTraLoi ? View.VISIBLE : View.GONE);
    }

    // Hiển thị: chưa đăng nhập hoặc hết phiên → câu nhắc + nút Đăng nhập
    private void hienMoiDangNhap(int cauNhac) {
        moKhungTrangThai();
        hienThongBao(getString(cauNhac), R.color.mau_chu_phu);
        btnDangNhap.setVisibility(View.VISIBLE);
    }

    // Hiển thị: câu lỗi màu đỏ + nút Thử lại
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
