package com.example.technews.moduleA;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.recyclerview.widget.RecyclerView;
import androidx.viewpager2.widget.ViewPager2;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.ThanhTabDuoi;
import com.example.technews.chung.XuLyLoi;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Tab Video (VIDEO-APP1 – Dũng): vuốt dọc xem video ngắn, mỗi video 1 trang, video đang xem tự phát.
// API: GET /api/videos (đủ danh sách 1 lần). Mỗi lần bấm vào tab (onNewIntent) thì tải lại và đảo thứ tự.
// Xem quá video cuối thì quay vòng (VideoAdapter). Mỗi lúc chỉ 1 video phát, và chỉ phát khi trang đã dừng hẳn.
public class VideoActivity extends AppCompatActivity {

    // (1) Khai báo view
    private ImageView btnThoat;
    private ImageView btnTiengVideo;
    private ViewPager2 dsVideo;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;

    private final VideoAdapter adapter = new VideoAdapter();
    // Trang đang hiện trên màn / trang đang phát (-1 = không phát trang nào)
    private int viTriDangXem = 0;
    private int viTriDangPhat = -1;
    // Trang đang phát: giữ thẳng tham chiếu, vì khi vuốt xong trang cũ đã khuất và bị RecyclerView tách ra,
    // findViewHolderForAdapterPosition không còn tìm thấy (onViewRecycled cũng chưa chạy) → video cũ vẫn kêu
    private VideoAdapter.KhungVideo khungDangPhat;
    private boolean dangTatTieng = false;   // mặc định bật tiếng; video sau giữ nguyên lựa chọn
    private boolean dangTai = false;
    private boolean dangHien = false;       // màn đang ở trạng thái resumed

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_video);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        taiDuLieu();
    }

    // Bấm tab Video khi màn đã có sẵn (REORDER_TO_FRONT) → tải lại, đảo thứ tự, về trang đầu
    @Override
    protected void onNewIntent(@NonNull Intent yDinh) {
        super.onNewIntent(yDinh);
        setIntent(yDinh);
        taiDuLieu();
    }

    // Quay lại màn: KHÔNG tải lại (phải thấy đúng video đang xem), chỉ phát tiếp
    @Override
    protected void onResume() {
        super.onResume();
        dangHien = true;
        // TechNewsApp đặt màu chữ thanh trạng thái ở onActivityStarted; màn này nền đen nên chữ phải trắng
        new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(false);
        if (!dangTai && !adapter.rong()) phatTrang(viTriDangXem);
    }

    // Sang màn khác, bấm Home, tắt màn hình → tắt tiếng ngay
    @Override
    protected void onPause() {
        dangHien = false;
        dungVideoDangPhat();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        adapter.huyWebView();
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
        btnThoat = findViewById(R.id.btnThoat);
        btnTiengVideo = findViewById(R.id.btnTiengVideo);
        dsVideo = findViewById(R.id.dsVideo);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);
        dsVideo.setAdapter(adapter);
    }

    // Gắn sự kiện: thanh tab dưới, thoát, loa, Thử lại, Back, đổi trang
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.VIDEO);
        btnThoat.setOnClickListener(v -> finish());
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                finish();
            }
        });
        btnTiengVideo.setOnClickListener(v -> doiTieng());
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        dsVideo.registerOnPageChangeCallback(new ViewPager2.OnPageChangeCallback() {
            @Override
            public void onPageSelected(int viTri) {
                viTriDangXem = viTri;
                // Đổi trang không qua vuốt (vd. setCurrentItem) thì trang đã dừng sẵn
                if (dsVideo.getScrollState() == ViewPager2.SCROLL_STATE_IDLE) doiVideoDangPhat();
            }

            @Override
            public void onPageScrollStateChanged(int trangThai) {
                if (trangThai == ViewPager2.SCROLL_STATE_IDLE) doiVideoDangPhat();
            }
        });
    }

    // (3) Gọi API danh sách video (1 lần, đủ cả danh sách) rồi đảo thứ tự
    private void taiDuLieu() {
        dangTai = true;
        dungVideoDangPhat();
        hienDangTai();
        ApiClient.taoApi(ApiModuleA.class).layVideo(PhienDangNhap.layToken(this))
                .enqueue(new Callback<PhanHoiDuLieu<List<VideoNgan>>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<List<VideoNgan>>> call,
                                           @NonNull Response<PhanHoiDuLieu<List<VideoNgan>>> phanHoi) {
                        if (isFinishing() || isDestroyed()) return;
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            hienDanhSach(phanHoi.body().data);
                        } else {
                            hienLoi(XuLyLoi.layThongBao(phanHoi), true);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<List<VideoNgan>>> call, @NonNull Throwable loi) {
                        if (isFinishing() || isDestroyed()) return;
                        hienLoi(XuLyLoi.thongBaoMatMang(), true);
                    }
                });
    }

    // (4) Hiển thị: đang tải
    private void hienDangTai() {
        dsVideo.setVisibility(View.INVISIBLE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị câu thông báo; coThuLai = lỗi (kèm nút Thử lại), không thì là "Chưa có video nào"
    private void hienLoi(String cau, boolean coThuLai) {
        adapter.datDanhSach(new ArrayList<>());
        dangTai = false;
        pbDangTai.setVisibility(View.GONE);
        dsVideo.setVisibility(View.INVISIBLE);
        txtThongBao.setText(cau);
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(coThuLai ? View.VISIBLE : View.GONE);
    }

    // Đảo thứ tự, đưa vào ViewPager2, về trang đầu rồi phát trang đầu khi trang đã vẽ xong
    private void hienDanhSach(List<VideoNgan> danhSach) {
        if (danhSach.isEmpty()) {
            hienLoi(getString(R.string.a_chua_co_video), false);
            return;
        }
        List<VideoNgan> daDao = new ArrayList<>(danhSach);
        Collections.shuffle(daDao);
        adapter.datDanhSach(daDao);
        dsVideo.setCurrentItem(0, false);
        viTriDangXem = 0;
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        dsVideo.setVisibility(View.VISIBLE);
        dangTai = false;
        dsVideo.post(() -> {
            if (dangHien && !dangTai && viTriDangPhat != viTriDangXem) phatTrang(viTriDangXem);
        });
    }

    // Trang đã dừng hẳn mà khác trang đang phát → tắt trang cũ, phát trang mới
    private void doiVideoDangPhat() {
        if (!dangHien || dangTai || viTriDangXem == viTriDangPhat) return;
        dungVideoDangPhat();
        phatTrang(viTriDangXem);
    }

    // Trang đang hiện trên ViewPager2 (null nếu trang chưa được vẽ hoặc đã cuộn khuất)
    private VideoAdapter.KhungVideo layKhung(int viTri) {
        if (viTri < 0) return null;
        RecyclerView ds = (RecyclerView) dsVideo.getChildAt(0);
        if (ds == null) return null;
        return (VideoAdapter.KhungVideo) ds.findViewHolderForAdapterPosition(viTri);
    }

    private void phatTrang(int viTri) {
        VideoAdapter.KhungVideo khung = layKhung(viTri);
        if (khung == null) return;
        khung.phat(adapter.layVideo(viTri), dangTatTieng);
        khungDangPhat = khung;
        viTriDangPhat = viTri;
    }

    // Dừng trang đang phát (dù trang đó còn trên màn hay đã cuộn khuất)
    private void dungVideoDangPhat() {
        if (khungDangPhat != null) khungDangPhat.dung();
        khungDangPhat = null;
        viTriDangPhat = -1;
    }

    // Nút loa: đổi tiếng video đang phát; video sau giữ nguyên lựa chọn
    private void doiTieng() {
        dangTatTieng = !dangTatTieng;
        btnTiengVideo.setImageResource(dangTatTieng ? R.drawable.ic_loa_tat : R.drawable.ic_loa_bat);
        btnTiengVideo.setContentDescription(getString(dangTatTieng ? R.string.a_bat_tieng : R.string.a_tat_tieng));
        if (khungDangPhat != null) khungDangPhat.datTieng(dangTatTieng);
    }
}
