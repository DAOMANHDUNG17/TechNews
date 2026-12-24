package com.example.technews.moduleA;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.example.technews.R;

import java.util.ArrayList;
import java.util.List;

// Danh sách trang của tab Video (ViewPager2 dọc, item_video.xml): mỗi trang 1 video, phát bằng trình phát nhúng của YouTube.
// Quay vòng: có từ 2 video trở lên thì số trang là Integer.MAX_VALUE, trang viTri là video (viTri % số video).
// Quy định YouTube: KHÔNG đặt gì đè lên trình phát (webVideo); ảnh chờ nằm PHÍA SAU và chỉ thấy khi webVideo ẩn.
// VIDEO-APP2: cột phải có tim + số tim, bình luận + số bình luận; bấm thì báo lên màn qua XuLyNut (màn gọi API).
public class VideoAdapter extends RecyclerView.Adapter<VideoAdapter.KhungVideo> {

    // Tên gói App làm địa chỉ gốc: YouTube đòi biết App nào nhúng, thiếu sẽ báo lỗi 153
    private static final String DIA_CHI_GOC = "https://com.example.technews";
    private static final String MAU_MA_VIDEO = "[A-Za-z0-9_-]{11}";

    // Màn Video xử lý bấm tim / bình luận (gọi API, mở màn khác)
    public interface XuLyNut {
        void bamTim(KhungVideo khung, VideoNgan video);

        void bamBinhLuan(VideoNgan video);
    }

    private final List<VideoNgan> danhSach = new ArrayList<>();
    // Mọi WebView đã tạo, để màn hủy hết trong onDestroy()
    private final List<WebView> cacWebView = new ArrayList<>();
    private final XuLyNut xuLyNut;

    public VideoAdapter(XuLyNut xuLyNut) {
        this.xuLyNut = xuLyNut;
    }

    // Thay cả danh sách (đã đảo thứ tự ở màn) rồi vẽ lại
    public void datDanhSach(List<VideoNgan> moi) {
        danhSach.clear();
        danhSach.addAll(moi);
        notifyDataSetChanged();
    }

    public boolean rong() {
        return danhSach.isEmpty();
    }

    // Video có mã này trong danh sách (null nếu không có) — dùng khi có tín hiệu thời gian thực
    public VideoNgan timTheoMa(long ma) {
        for (VideoNgan video : danhSach) {
            if (video.id == ma) return video;
        }
        return null;
    }

    // Video ở trang viTri (quay vòng). Danh sách rỗng → null
    public VideoNgan layVideo(int viTri) {
        if (danhSach.isEmpty() || viTri < 0) return null;
        return danhSach.get(viTri % danhSach.size());
    }

    @Override
    public int getItemCount() {
        if (danhSach.isEmpty()) return 0;
        if (danhSach.size() == 1) return 1;
        return Integer.MAX_VALUE;
    }

    @NonNull
    @Override
    public KhungVideo onCreateViewHolder(@NonNull ViewGroup cha, int loai) {
        View trang = LayoutInflater.from(cha.getContext()).inflate(R.layout.item_video, cha, false);
        KhungVideo khung = new KhungVideo(trang, xuLyNut);
        cacWebView.add(khung.webVideo);
        return khung;
    }

    @Override
    public void onBindViewHolder(@NonNull KhungVideo khung, int viTri) {
        khung.ganDuLieu(layVideo(viTri));
    }

    // Trang bị cuộn khuất rồi đem dùng lại → tắt hẳn tiếng và hình
    @Override
    public void onViewRecycled(@NonNull KhungVideo khung) {
        khung.dung();
    }

    // Gọi trong onDestroy() của màn: hủy mọi WebView đã tạo
    public void huyWebView() {
        for (WebView web : cacWebView) {
            web.stopLoading();
            web.loadUrl("about:blank");
            ViewGroup cha = (ViewGroup) web.getParent();
            if (cha != null) cha.removeView(web);
            web.destroy();
        }
        cacWebView.clear();
    }

    // Mở link https bằng App khác (trình duyệt / YouTube)
    static void moLinkNgoai(Context context, String link) {
        try {
            context.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(link)));
        } catch (ActivityNotFoundException loi) {
            Toast.makeText(context, R.string.a_khong_mo_duoc_link, Toast.LENGTH_SHORT).show();
        }
    }

    // 1 trang video
    public static class KhungVideo extends RecyclerView.ViewHolder {
        final ImageView imgAnhCho;
        final WebView webVideo;
        final ImageView btnTim;
        final TextView txtSoTim;
        final ImageView btnBinhLuanVideo;
        final TextView txtSoBinhLuan;
        final TextView btnNguon;
        final TextView txtTieuDeVideo;
        final TextView txtKenh;
        private VideoNgan video;
        // WebView đang có trình phát (đã gọi phat, chưa dung). Trang mới tạo / đã dừng thì false:
        // KHÔNG tải about:blank lần nữa, vì lệnh đó trên WebView vừa tạo có thể đè lên lệnh phat ngay sau
        private boolean daTaiTrinhPhat = false;

        KhungVideo(@NonNull View trang, XuLyNut xuLyNut) {
            super(trang);
            imgAnhCho = trang.findViewById(R.id.imgAnhCho);
            webVideo = trang.findViewById(R.id.webVideo);
            btnTim = trang.findViewById(R.id.btnTim);
            txtSoTim = trang.findViewById(R.id.txtSoTim);
            btnBinhLuanVideo = trang.findViewById(R.id.btnBinhLuanVideo);
            txtSoBinhLuan = trang.findViewById(R.id.txtSoBinhLuan);
            btnNguon = trang.findViewById(R.id.btnNguon);
            txtTieuDeVideo = trang.findViewById(R.id.txtTieuDeVideo);
            txtKenh = trang.findViewById(R.id.txtKenh);
            caiDatWebView();
            btnTim.setOnClickListener(v -> {
                if (video != null) xuLyNut.bamTim(this, video);
            });
            btnBinhLuanVideo.setOnClickListener(v -> {
                if (video != null) xuLyNut.bamBinhLuan(video);
            });
            btnNguon.setOnClickListener(v -> {
                if (video != null && video.youtube_id != null && video.youtube_id.matches(MAU_MA_VIDEO)) {
                    moLinkNgoai(v.getContext(), "https://www.youtube.com/shorts/" + video.youtube_id);
                }
            });
        }

        // Cấu hình 1 lần khi tạo trang
        private void caiDatWebView() {
            WebSettings caiDat = webVideo.getSettings();
            caiDat.setJavaScriptEnabled(true);                  // trình phát YouTube cần JavaScript
            caiDat.setDomStorageEnabled(true);
            caiDat.setMediaPlaybackRequiresUserGesture(false);  // cho video tự phát
            webVideo.setBackgroundColor(Color.BLACK);
            webVideo.setWebViewClient(new WebViewClient() {
                // Bấm logo / tiêu đề trong trình phát: mở bằng App ngoài, KHÔNG mở trong khung phát.
                // Chỉ xử lý khung chính; khung con (iframe của YouTube) để WebView tự tải.
                @Override
                public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest yeuCau) {
                    if (!yeuCau.isForMainFrame()) return false;
                    Uri link = yeuCau.getUrl();
                    if ("https".equals(link.getScheme())) moLinkNgoai(web.getContext(), link.toString());
                    return true;
                }
            });
        }

        // Video đang gắn với trang này (trang được dùng lại cho video khác thì đổi theo)
        VideoNgan layVideo() {
            return video;
        }

        // Tim (đỏ / viền trắng) + số tim + số bình luận theo object VideoNgan đang gắn.
        // Danh sách quay vòng nên 1 VideoNgan có thể ở nhiều trang đã vẽ sẵn → màn gọi lại hàm này mỗi lần phát trang
        void hienTimVaSoBinhLuan() {
            if (video == null) return;
            btnTim.setImageResource(video.liked ? R.drawable.ic_tim_day : R.drawable.ic_tim);
            btnTim.setContentDescription(itemView.getContext().getString(video.liked ? R.string.a_bo_tim_video : R.string.a_tim_video));
            txtSoTim.setText(String.valueOf(Math.max(0, video.like_count)));
            txtSoBinhLuan.setText(String.valueOf(Math.max(0, video.comment_count)));
        }

        // Đổ chữ + ảnh chờ; trang mới vẽ thì chưa phát
        void ganDuLieu(VideoNgan moi) {
            dung();
            video = moi;
            if (moi == null) return;
            btnTim.setEnabled(true); // trang dùng lại từ video đang gửi tim → mở khóa (màn vẫn chặn bấm trùng theo mã video)
            hienTimVaSoBinhLuan();
            txtTieuDeVideo.setText(moi.title);
            txtKenh.setText(itemView.getContext().getString(R.string.a_nguon_kenh_video, moi.channel_name));
            if (moi.youtube_id != null && moi.youtube_id.matches(MAU_MA_VIDEO)) {
                Glide.with(imgAnhCho)
                        .load("https://i.ytimg.com/vi/" + moi.youtube_id + "/hqdefault.jpg")
                        .fitCenter()
                        .into(imgAnhCho);
            } else {
                Glide.with(imgAnhCho).clear(imgAnhCho);
            }
        }

        // Phát video bằng YouTube IFrame Player API (để tắt / bật tiếng và phát lặp)
        void phat(VideoNgan video, boolean tatTieng) {
            if (video == null || video.youtube_id == null || !video.youtube_id.matches(MAU_MA_VIDEO)) return;
            String trang = "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'>"
                    + "<meta name='referrer' content='strict-origin-when-cross-origin'>"
                    + "<style>html,body{margin:0;height:100%;background:#000}#o{width:100%;height:100%}</style></head><body><div id='o'></div>"
                    // Khai báo onYouTubeIframeAPIReady TRƯỚC khi tải iframe_api: script con của YouTube (đã có trong bộ nhớ đệm)
                    // có thể chạy xong và gọi hàm này trước khi đoạn khai báo đặt sau kịp chạy → không tạo trình phát (màn đen)
                    + "<script>"
                    + "var may;function onYouTubeIframeAPIReady(){if(may)return;may=new YT.Player('o',{width:'100%',height:'100%',"
                    + "videoId:'" + video.youtube_id + "',"
                    + "playerVars:{playsinline:1,rel:0,fs:0,origin:'" + DIA_CHI_GOC + "'},"
                    + "events:{onReady:function(){datTieng(" + tatTieng + ");may.playVideo();},onStateChange:function(e){if(e.data===YT.PlayerState.ENDED){may.seekTo(0,true);may.playVideo();}}}});}"
                    + "function datTieng(tat){if(may&&may.mute){if(tat)may.mute();else may.unMute();}}"
                    + "</script><script src='https://www.youtube.com/iframe_api'></script>"
                    // Dự phòng: API đã sẵn sàng mà chưa gọi hàm trên thì tự gọi (if(may)return chặn tạo 2 lần)
                    + "<script>if(window.YT&&YT.loaded)onYouTubeIframeAPIReady();</script></body></html>";
            webVideo.stopLoading();
            webVideo.setVisibility(View.VISIBLE);
            webVideo.loadDataWithBaseURL(DIA_CHI_GOC, trang, "text/html", "utf-8", null);
            daTaiTrinhPhat = true;
        }

        // Nút loa: đổi tiếng của video đang phát, không tải lại
        void datTieng(boolean tat) {
            if (!daTaiTrinhPhat) return;
            webVideo.evaluateJavascript("datTieng(" + tat + ")", null);
        }

        void dung() {
            if (daTaiTrinhPhat) webVideo.loadUrl("about:blank"); // tắt hẳn tiếng và hình
            daTaiTrinhPhat = false;
            webVideo.setVisibility(View.INVISIBLE); // hiện lại ảnh chờ phía sau
        }
    }
}
