package com.example.technews.moduleC;

import com.example.technews.chung.KetQuaDangNhap;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.Profile;

import java.util.List;
import java.util.Map;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.Header;
import retrofit2.http.PATCH;
import retrofit2.http.POST;
import retrofit2.http.Path;
import retrofit2.http.Query;

// Các API module C (Tài khoản, Phản hồi, Giá vàng, Bình luận) gọi tới. Tạo bằng ApiClient.taoApi(ApiModuleC.class)
public interface ApiModuleC {

    // POST /api/auth/login: đăng nhập. Sai email/mật khẩu → 401; tài khoản bị khóa → 403
    @POST("api/auth/login")
    Call<PhanHoiDuLieu<KetQuaDangNhap>> dangNhap(@Body ThongTinDangNhap thongTin);

    // POST /api/auth/register: đăng ký tài khoản sinh viên → 201 { data: { user } }, KHÔNG trả token.
    // Email trùng → 409; mật khẩu 8–72 ký tự
    @POST("api/auth/register")
    Call<PhanHoiDuLieu<KetQuaDangKy>> dangKy(@Body ThongTinDangKy thongTin);

    // POST /api/auth/logout: hủy phiên trên máy chủ → 204, không có nội dung trả về
    @POST("api/auth/logout")
    Call<Void> dangXuat(@Header("Authorization") String token);

    // GET /api/me: hồ sơ của người đang đăng nhập. Hết phiên → 401; tài khoản bị khóa → 403
    @GET("api/me")
    Call<PhanHoiDuLieu<Profile>> layHoSo(@Header("Authorization") String token);

    // PATCH /api/me: sửa 1 hoặc nhiều trường full_name, phone, gender, location → hồ sơ sau khi sửa.
    // Chỉ cho vào Map trường cần sửa; phone/gender/location gửi "" = xóa. Sai → 400 kèm câu lỗi
    @PATCH("api/me")
    Call<PhanHoiDuLieu<Profile>> suaHoSo(@Header("Authorization") String token, @Body Map<String, Object> thayDoi);

    // POST /api/me/password: đổi mật khẩu → 200 { ok: true }. Mật khẩu hiện tại sai → 400 (không phải 401).
    // Đổi xong máy chủ hủy mọi phiên → phải đăng nhập lại bằng mật khẩu mới để lấy token mới
    @POST("api/me/password")
    Call<PhanHoiDuLieu<KetQuaDoiMatKhau>> doiMatKhau(@Header("Authorization") String token,
                                                     @Body ThongTinDoiMatKhau thongTin);

    // POST /api/me/feedback: gửi phản hồi → 201. Gửi trùng nội dung trong 1 phút → 409
    @POST("api/me/feedback")
    Call<PhanHoiDuLieu<Feedback>> guiPhanHoi(@Header("Authorization") String token, @Body ThongTinPhanHoi thongTin);

    // GET /api/me/feedback: các phản hồi mình đã gửi, mới nhất trước
    @GET("api/me/feedback")
    Call<PhanHoiDanhSach<Feedback>> layDanhSachPhanHoi(@Header("Authorization") String token,
                                                       @Query("page") int trang, @Query("limit") int soDong);

    // GET /api/me/feedback/{id}: 1 phản hồi của mình. Của người khác hoặc không có → 404
    @GET("api/me/feedback/{id}")
    Call<PhanHoiDuLieu<Feedback>> layChiTietPhanHoi(@Header("Authorization") String token, @Path("id") long maPhanHoi);

    // GET /api/utilities/gold-prices: các loại vàng đang hiện theo thứ tự Admin xếp, không cần đăng nhập.
    // Chưa có loại nào → data rỗng
    @GET("api/utilities/gold-prices")
    Call<PhanHoiDuLieu<List<GoldPrice>>> layGiaVang();

    // GET /api/articles/{id}/comments: bình luận đã duyệt của 1 bài, mới nhất trước, không cần đăng nhập.
    // meta.total = số bình luận đã duyệt. Bài không có hoặc đang ẩn → 404
    @GET("api/articles/{id}/comments")
    Call<PhanHoiDanhSach<Comment>> layBinhLuanCuaBai(@Path("id") long maBai,
                                                     @Query("page") int trang, @Query("limit") int soDong);

    // POST /api/me/comments: gửi bình luận → 201, status "approved" (hiện ngay) hoặc "hidden" (có từ cấm, tự ẩn).
    // Gửi trùng nội dung trong 1 phút → 409; tài khoản bị khóa → 403; bài không có → 404
    @POST("api/me/comments")
    Call<PhanHoiDuLieu<Comment>> guiBinhLuan(@Header("Authorization") String token, @Body ThongTinBinhLuan thongTin);

    // GET /api/videos/{id}/comments: bình luận đang hiện của 1 video ngắn (VIDEO-BE2), cùng khuôn Comment với bài viết.
    // meta.total = số bình luận đang hiện. Video ẩn / không có → 404
    @GET("api/videos/{id}/comments")
    Call<PhanHoiDanhSach<Comment>> layBinhLuanCuaVideo(@Path("id") long maVideo,
                                                       @Query("page") int trang, @Query("limit") int soDong);

    // POST /api/me/video-comments: gửi bình luận video → 201, status "approved" hoặc "hidden" (có từ cấm, tự ẩn).
    // Gửi trùng trong 1 phút → 409; video ẩn / không có → 404
    @POST("api/me/video-comments")
    Call<PhanHoiDuLieu<Comment>> guiBinhLuanVideo(@Header("Authorization") String token,
                                                  @Body ThongTinBinhLuanVideo thongTin);

    // GET /api/me/comments: bình luận của chính mình, mới nhất trước (cần đăng nhập).
    // trangThai = null → tất cả; hoặc "approved" | "hidden" | "pending"
    @GET("api/me/comments")
    Call<PhanHoiDanhSach<Comment>> layBinhLuanCuaToi(@Header("Authorization") String token,
                                                     @Query("status") String trangThai,
                                                     @Query("page") int trang, @Query("limit") int soDong);

    // Body gửi lên khi đăng nhập: { email, password }
    class ThongTinDangNhap {
        public String email;
        public String password;

        public ThongTinDangNhap(String email, String password) {
            this.email = email;
            this.password = password;
        }
    }

    // Body gửi lên khi đăng ký: { email, password, full_name }
    class ThongTinDangKy {
        public String email;
        public String password;
        public String full_name;

        public ThongTinDangKy(String email, String password, String hoTen) {
            this.email = email;
            this.password = password;
            this.full_name = hoTen;
        }
    }

    // Body gửi lên khi đổi mật khẩu: { current_password, new_password }
    class ThongTinDoiMatKhau {
        public String current_password;
        public String new_password;

        public ThongTinDoiMatKhau(String matKhauCu, String matKhauMoi) {
            this.current_password = matKhauCu;
            this.new_password = matKhauMoi;
        }
    }

    // Kết quả đổi mật khẩu: { ok: true }
    class KetQuaDoiMatKhau {
        public boolean ok;
    }

    // Body gửi lên khi gửi phản hồi: { type, title, content }
    class ThongTinPhanHoi {
        public String type;
        public String title;
        public String content;

        public ThongTinPhanHoi(String loai, String tieuDe, String noiDung) {
            this.type = loai;
            this.title = tieuDe;
            this.content = noiDung;
        }
    }

    // Body gửi lên khi gửi bình luận: { article_id, content }
    class ThongTinBinhLuan {
        public long article_id;
        public String content;

        public ThongTinBinhLuan(long maBai, String noiDung) {
            this.article_id = maBai;
            this.content = noiDung;
        }
    }

    // Body gửi lên khi gửi bình luận video: { video_id, content }
    class ThongTinBinhLuanVideo {
        public long video_id;
        public String content;

        public ThongTinBinhLuanVideo(long maVideo, String noiDung) {
            this.video_id = maVideo;
            this.content = noiDung;
        }
    }

    // Kết quả đăng ký: { user: Profile }
    class KetQuaDangKy {
        public Profile user;
    }
}
