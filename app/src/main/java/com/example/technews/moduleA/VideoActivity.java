package com.example.technews.moduleA;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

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
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.KenhTinHieu;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.ThanhTabDuoi;
import com.example.technews.chung.XuLyLoi;
import com.example.technews.moduleC.ApiModuleC;
import com.example.technews.moduleC.BinhLuanActivity;
import com.example.technews.moduleC.Comment;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Tab Video (VIDEO-APP1 – Dũng): vuốt dọc xem video ngắn, mỗi video 1 trang, video đang xem tự phát.
// API: GET /api/videos (đủ danh sách 1 lần). Mỗi lần bấm vào tab (onNewIntent) thì tải lại và đảo thứ tự.
// Xem quá video cuối thì quay vòng (VideoAdapter). Mỗi lúc chỉ 1 video phát, và chỉ phát khi trang đã dừng hẳn.
// VIDEO-APP2: tim (POST / DELETE /api/me/video-likes) và bình luận (mở BinhLuanActivity kèm MA_VIDEO).
// Kết quả API cập nhật thẳng object VideoNgan + view của trang, KHÔNG notifyItemChanged (video sẽ bị tải lại).
// Thời gian thực (KenhTinHieu): có người tim / bình luận video đang có trong danh sách → cập nhật số tim, số bình luận
// (không đảo lại thứ tự, không tải lại video đang phát).
public class VideoActivity extends AppCompatActivity {

    // (1) Khai báo view
    private ImageView btnThoat;
    private ImageView btnTiengVideo;
    private ViewPager2 dsVideo;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;

    private final VideoAdapter adapter = new VideoAdapter(new VideoAdapter.XuLyNut() {
        @Override
        public void bamTim(VideoAdapter.KhungVideo khung, VideoNgan video) {
            xuLyBamTim(khung, video);
        }

        @Override
        public void bamBinhLuan(VideoNgan video) {
            moBinhLuan(video);
        }
    });
    // Mã các video đang gửi tim / bỏ tim (chặn bấm trùng khi chưa có kết quả)
    private final Set<Long> dangGuiTim = new HashSet<>();
    // Video vừa mở màn Bình luận: quay về thì đếm lại số bình luận của đúng video này
    private VideoNgan videoVuaXemBinhLuan;
    // Trang đang hiện trên màn / trang đang phát (-1 = không phát trang nào)
    private int viTriDangXem = 0;
    private int viTriDangPhat = -1;
    // Trang đang phát: giữ thẳng tham chiếu, vì khi vuốt xong trang cũ đã khuất và bị RecyclerView tách ra,
    // findViewHolderForAdapterPosition không còn tìm thấy (onViewRecycled cũng chưa chạy) → video cũ vẫn kêu
    private VideoAdapter.KhungVideo khungDangPhat;
    private boolean dangTatTieng = false;   // mặc định bật tiếng; video sau giữ nguyên lựa chọn
    private boolean dangTai = false;
    private boolean dangHien = false;       // màn đang ở trạng thái resumed

    // Tín hiệu tim / bình luận của 1 video đang có trong danh sách, hoặc vừa nối lại mạng → hẹn cập nhật số
    private final KenhTinHieu.NguoiNghe nguoiNgheTinHieu = (suKien, loai, ma) -> {
        if (KenhTinHieu.KET_NOI_LAI.equals(suKien)) {
            henCapNhatSo();
            return;
        }
        boolean timHoacBinhLuan = KenhTinHieu.TIM.equals(suKien) || KenhTinHieu.BINH_LUAN.equals(suKien);
        if (timHoacBinhLuan && KenhTinHieu.LOAI_VIDEO.equals(loai) && adapter.timTheoMa(ma) != null) henCapNhatSo();
    };
    private final Runnable capNhatSo = this::capNhatSoTuMayChu;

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
        // Vừa ở màn Bình luận về (có thể đã gửi bình luận) → đếm lại số bình luận
        if (videoVuaXemBinhLuan != null) {
            capNhatSoBinhLuan(videoVuaXemBinhLuan);
            videoVuaXemBinhLuan = null;
        }
        KenhTinHieu.dangKy(nguoiNgheTinHieu);
    }

    // Sang màn khác, bấm Home, tắt màn hình → tắt tiếng ngay
    @Override
    protected void onPause() {
        dangHien = false;
        dungVideoDangPhat();
        KenhTinHieu.huyDangKy(nguoiNgheTinHieu);
        dsVideo.removeCallbacks(capNhatSo);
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
        khung.hienTimVaSoBinhLuan(); // trang vẽ sẵn từ trước có thể đang hiện số cũ (cùng video ở trang khác vừa đổi)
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

    // (5) Tim: chưa đăng nhập → màn Đăng nhập; đang gửi cho video này → bỏ qua; đã tim → bỏ tim, chưa → tim
    private void xuLyBamTim(VideoAdapter.KhungVideo khung, VideoNgan video) {
        String token = PhienDangNhap.layToken(this);
        if (!PhienDangNhap.daDangNhap(this) || token == null) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        if (dangGuiTim.contains(video.id)) return;
        dangGuiTim.add(video.id);
        khung.btnTim.setEnabled(false);
        boolean boTim = video.liked;

        ApiModuleA api = ApiClient.taoApi(ApiModuleA.class);
        Call<PhanHoiDuLieu<LuotThichVideo>> lanGoi = boTim
                ? api.boTimVideo(token, video.id)
                : api.timVideo(token, new YeuCauThichVideo(video.id));
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<LuotThichVideo>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<LuotThichVideo>> call,
                                   @NonNull Response<PhanHoiDuLieu<LuotThichVideo>> phanHoi) {
                dangGuiTim.remove(video.id);
                if (isFinishing() || isDestroyed()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    LuotThichVideo ketQua = phanHoi.body().data;
                    video.like_count = Math.max(0, ketQua.like_count);
                    video.liked = ketQua.liked;
                } else if (!boTim && phanHoi.code() == 409) {
                    video.liked = true;   // đã tim từ trước (vd. ở máy khác): số tim máy chủ đã tính rồi
                } else if (boTim && phanHoi.code() == 404) {
                    video.liked = false;  // đã bỏ tim từ trước
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    PhienDangNhap.xoa(VideoActivity.this);
                    Toast.makeText(VideoActivity.this, R.string.a_het_phien_video, Toast.LENGTH_SHORT).show();
                    ChuyenMan.moDangNhap(VideoActivity.this);
                } else {
                    Toast.makeText(VideoActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                }
                xongTim(khung, video);
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<LuotThichVideo>> call, @NonNull Throwable loi) {
                dangGuiTim.remove(video.id);
                if (isFinishing() || isDestroyed()) return;
                Toast.makeText(VideoActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
                xongTim(khung, video); // số và tim giữ nguyên
            }
        });
    }

    // Gửi tim xong: mở khóa nút nếu trang vẫn đang gắn video này (trang đã dùng cho video khác thì để yên),
    // rồi vẽ lại tim + số ở mọi trang đang gắn video này
    private void xongTim(VideoAdapter.KhungVideo khung, VideoNgan video) {
        if (khung.layVideo() == video) khung.btnTim.setEnabled(true);
        veLaiCacTrangCua(video);
    }

    // Vẽ lại tim + số ở các trang ĐANG gắn đúng object này. Trang đã dùng cho video khác thì không đổi view
    private void veLaiCacTrangCua(VideoNgan video) {
        RecyclerView ds = (RecyclerView) dsVideo.getChildAt(0);
        if (ds == null) return;
        for (int i = 0; i < ds.getChildCount(); i++) {
            RecyclerView.ViewHolder khung = ds.getChildViewHolder(ds.getChildAt(i));
            if (khung instanceof VideoAdapter.KhungVideo && ((VideoAdapter.KhungVideo) khung).layVideo() == video) {
                ((VideoAdapter.KhungVideo) khung).hienTimVaSoBinhLuan();
            }
        }
    }

    // (6) Bình luận: mở màn Bình luận của video (chưa đăng nhập vẫn xem được, màn đó tự hiện nút Đăng nhập)
    private void moBinhLuan(VideoNgan video) {
        videoVuaXemBinhLuan = video;
        Intent yDinh = new Intent(this, BinhLuanActivity.class);
        yDinh.putExtra(BinhLuanActivity.MA_VIDEO, video.id);
        startActivity(yDinh);
    }

    // (7) Thời gian thực: chờ 0,8 giây rồi mới gọi API (nhiều tín hiệu liền nhau chỉ gọi 1 lần)
    private void henCapNhatSo() {
        dsVideo.removeCallbacks(capNhatSo);
        dsVideo.postDelayed(capNhatSo, 800);
    }

    // GET /api/videos (cùng API lúc mở tab) nhưng chỉ lấy số tim, số bình luận, đã tim của từng video theo mã;
    // giữ nguyên thứ tự và video đang phát. Video đang gửi tim của chính mình thì bỏ qua (kết quả gửi sẽ cập nhật).
    private void capNhatSoTuMayChu() {
        if (dangTai || adapter.rong()) return;
        ApiClient.taoApi(ApiModuleA.class).layVideo(PhienDangNhap.layToken(this))
                .enqueue(new Callback<PhanHoiDuLieu<List<VideoNgan>>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<List<VideoNgan>>> call,
                                           @NonNull Response<PhanHoiDuLieu<List<VideoNgan>>> phanHoi) {
                        if (isFinishing() || isDestroyed() || dangTai) return;
                        if (!phanHoi.isSuccessful() || phanHoi.body() == null || phanHoi.body().data == null) return;
                        for (VideoNgan moi : phanHoi.body().data) {
                            VideoNgan cu = adapter.timTheoMa(moi.id);
                            if (cu == null || dangGuiTim.contains(cu.id)) continue;
                            boolean coDoi = cu.like_count != moi.like_count || cu.comment_count != moi.comment_count
                                    || cu.liked != moi.liked;
                            if (!coDoi) continue;
                            cu.like_count = Math.max(0, moi.like_count);
                            cu.comment_count = Math.max(0, moi.comment_count);
                            cu.liked = moi.liked;
                            veLaiCacTrangCua(cu);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<List<VideoNgan>>> call, @NonNull Throwable loi) {
                        // Mất mạng: giữ số cũ, không báo (không phải thao tác người dùng vừa bấm)
                    }
                });
    }

    // Quay về từ màn Bình luận: GET /api/videos/{id}/comments?page=1&limit=1 → meta.total = số bình luận đang hiện
    private void capNhatSoBinhLuan(VideoNgan video) {
        ApiClient.taoApi(ApiModuleC.class).layBinhLuanCuaVideo(video.id, 1, 1)
                .enqueue(new Callback<PhanHoiDanhSach<Comment>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDanhSach<Comment>> call,
                                           @NonNull Response<PhanHoiDanhSach<Comment>> phanHoi) {
                        if (isFinishing() || isDestroyed()) return;
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().meta != null) {
                            video.comment_count = Math.max(0, phanHoi.body().meta.total);
                            veLaiCacTrangCua(video);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDanhSach<Comment>> call, @NonNull Throwable loi) {
                        // Mất mạng: giữ số cũ, không báo (không phải thao tác người dùng vừa bấm)
                    }
                });
    }
}
