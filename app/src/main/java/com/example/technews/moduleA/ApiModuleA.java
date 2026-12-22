package com.example.technews.moduleA;

import com.example.technews.chung.ArticleCard;
import com.example.technews.chung.Category;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhanHoiDuLieu;

import java.util.List;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.DELETE;
import retrofit2.http.GET;
import retrofit2.http.Header;
import retrofit2.http.POST;
import retrofit2.http.Path;
import retrofit2.http.Query;

// Các API module A (Trang chủ, Danh mục, Tìm kiếm, Lịch Việt, Thời tiết, Giá xăng, Lịch sử đọc, Video ngắn) gọi tới. Tạo bằng ApiClient.taoApi(ApiModuleA.class)
public interface ApiModuleA {

    // GET /api/articles: danh sách bài đã xuất bản, mới nhất trước.
    // Tham số nào truyền null thì Retrofit tự bỏ khỏi URL:
    //   Trang chủ: layDanhSachBai(null, null, 1, 20)
    //   A02 lọc danh mục: truyền maDanhMuc (vd. "ai"); A03 tìm kiếm: truyền tuKhoa
    @GET("api/articles")
    Call<PhanHoiDanhSach<ArticleCard>> layDanhSachBai(@Query("category") String maDanhMuc,
                                                       @Query("q") String tuKhoa,
                                                       @Query("page") int trang,
                                                       @Query("limit") int soBai);

    // GET /api/categories: các danh mục đang hiện, sắp theo sort_order rồi tên. Trả { data: [...] }, không có meta
    @GET("api/categories")
    Call<PhanHoiDuLieu<List<Category>>> layDanhMuc();

    // GET /api/utilities/calendar?date=YYYY-MM-DD: âm lịch + sự kiện của 1 ngày; null = hôm nay (giờ Việt Nam)
    @GET("api/utilities/calendar")
    Call<PhanHoiDuLieu<NgayLich>> layLichNgay(@Query("date") String ngay);

    // GET /api/utilities/calendar/month?year&month: các ngày của 1 tháng (tháng 1–12)
    @GET("api/utilities/calendar/month")
    Call<PhanHoiDuLieu<LichThang>> layLichThang(@Query("year") int nam, @Query("month") int thang);

    // GET /api/utilities/calendar/upcoming?days&limit: ngày lễ + mùng 1 / rằm từ hôm nay (giờ Việt Nam),
    // ngày tăng dần. days 1–366, limit 1–50
    @GET("api/utilities/calendar/upcoming")
    Call<PhanHoiDuLieu<SuKienSapToi>> laySuKienSapToi(@Query("days") int soNgay, @Query("limit") int soMuc);

    // GET /api/utilities/weather/cities: các thành phố xem được thời tiết
    @GET("api/utilities/weather/cities")
    Call<PhanHoiDuLieu<List<ThanhPho>>> layCacThanhPho();

    // GET /api/utilities/weather?city=<mã>: thời tiết hiện tại + 7 ngày của 1 thành phố
    @GET("api/utilities/weather")
    Call<PhanHoiDuLieu<ThoiTiet>> layThoiTiet(@Query("city") String maThanhPho);

    // GET /api/videos: video ngắn đang hiện, mới nhất trước, tối đa 200, KHÔNG phân trang (App tự đảo thứ tự).
    // token: "Bearer ..." hoặc null (chưa đăng nhập vẫn xem được)
    @GET("api/videos")
    Call<PhanHoiDuLieu<List<VideoNgan>>> layVideo(@Header("Authorization") String token);

    // POST /api/me/video-likes: tim video (cần đăng nhập) → 201 { like_count, liked: true }.
    // Đã tim từ trước → 409; video ẩn / không có → 404
    @POST("api/me/video-likes")
    Call<PhanHoiDuLieu<LuotThichVideo>> timVideo(@Header("Authorization") String token,
                                                 @Body YeuCauThichVideo yeuCau);

    // DELETE /api/me/video-likes/{id}: bỏ tim (cần đăng nhập) → 200 { like_count, liked: false }. Chưa tim → 404
    @DELETE("api/me/video-likes/{id}")
    Call<PhanHoiDuLieu<LuotThichVideo>> boTimVideo(@Header("Authorization") String token,
                                                   @Path("id") long maVideo);

    // GET /api/utilities/fuel-prices: giá xăng dầu vùng 1, vùng 2 (giá tham khảo)
    @GET("api/utilities/fuel-prices")
    Call<PhanHoiDuLieu<BangGiaXang>> layGiaXang();

    // POST /api/me/history: ghi 1 lượt đọc (cần đăng nhập)
    @POST("api/me/history")
    Call<Void> ghiLichSuDoc(@Header("Authorization") String token, @Body YeuCauGhiDoc yeuCau);

    // GET /api/me/history?page&limit: bài đã đọc, đọc gần nhất trước (cần đăng nhập)
    @GET("api/me/history")
    Call<PhanHoiDanhSach<BaiDaDoc>> layLichSuDoc(@Header("Authorization") String token,
                                                 @Query("page") int trang,
                                                 @Query("limit") int soBai);

    // DELETE /api/me/history: xóa toàn bộ lịch sử đọc của mình (trả 204 không có nội dung, cần đăng nhập)
    @DELETE("api/me/history")
    Call<Void> xoaLichSuDoc(@Header("Authorization") String token);

    // GET /api/me/reading-streak: chuỗi ngày đọc, kỷ lục (cần đăng nhập)
    @GET("api/me/reading-streak")
    Call<PhanHoiDuLieu<ChuoiNgayDoc>> layChuoiNgayDoc(@Header("Authorization") String token);
}
