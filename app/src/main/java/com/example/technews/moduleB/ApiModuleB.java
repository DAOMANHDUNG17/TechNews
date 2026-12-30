package com.example.technews.moduleB;

import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhanHoiDuLieu;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.DELETE;
import retrofit2.http.GET;
import retrofit2.http.Header;
import retrofit2.http.POST;
import retrofit2.http.Path;
import retrofit2.http.Query;

// Các API module B (Chi tiết bài, Báo link lỗi, Lưu / Đã lưu) gọi tới. Tạo bằng ApiClient.taoApi(ApiModuleB.class)
public interface ApiModuleB {

    // GET /api/articles/{id}: lấy chi tiết một bài viết công khai
    @GET("api/articles/{id}")
    Call<PhanHoiDuLieu<ArticleDetail>> layChiTietBai(@Path("id") long maBai);

    // GET /api/me/favorites/{id}: kiểm tra bài viết đã được lưu chưa (cần đăng nhập)
    @GET("api/me/favorites/{id}")
    Call<PhanHoiDuLieu<TrangThaiLuu>> kiemTraDaLuu(@Header("Authorization") String token,
                                                    @Path("id") long maBai);

    // POST /api/me/favorites: lưu bài viết vào danh sách của tôi (cần đăng nhập)
    @POST("api/me/favorites")
    Call<PhanHoiDuLieu<Object>> luuBai(@Header("Authorization") String token,
                                       @Body YeuCauLuuBai yeuCau);

    // DELETE /api/me/favorites/{id}: bỏ lưu bài viết (trả 204 không có nội dung, cần đăng nhập)
    @DELETE("api/me/favorites/{id}")
    Call<Void> boLuuBai(@Header("Authorization") String token,
                        @Path("id") long maBai);

    // GET /api/me/favorites?page&limit: danh sách bài đã lưu, mới nhất trước (cần đăng nhập)
    @GET("api/me/favorites")
    Call<PhanHoiDanhSach<SavedArticle>> layDanhSachDaLuu(@Header("Authorization") String token,
                                                          @Query("page") int trang,
                                                          @Query("limit") int soBai);

    // POST /api/me/feedback: gửi báo link lỗi cho bài viết (cần đăng nhập)
    @POST("api/me/feedback")
    Call<PhanHoiDuLieu<Object>> baoLinkLoi(@Header("Authorization") String token,
                                           @Body YeuCauBaoLoi yeuCau);

    // GET /api/utilities/exchange-rates: lấy tỷ giá tham khảo 8 ngoại tệ (công khai)
    @GET("api/utilities/exchange-rates")
    Call<PhanHoiDuLieu<TyGia>> layTyGia();

    // GET /api/articles/{id}/likes: lấy số lượt thích và trạng thái đã thích (token không bắt buộc)
    @GET("api/articles/{id}/likes")
    Call<PhanHoiDuLieu<LuotThich>> layLuotThich(@Header("Authorization") String token,
                                                @Path("id") long maBai);

    // POST /api/me/likes: thích bài viết (cần đăng nhập; đã thích -> 409)
    @POST("api/me/likes")
    Call<PhanHoiDuLieu<LuotThich>> thichBai(@Header("Authorization") String token,
                                            @Body YeuCauThichBai yeuCau);

    // DELETE /api/me/likes/{id}: bỏ thích bài viết (cần đăng nhập; chưa thích -> 404)
    @DELETE("api/me/likes/{id}")
    Call<PhanHoiDuLieu<LuotThich>> boThichBai(@Header("Authorization") String token,
                                              @Path("id") long maBai);

    // POST /api/me/ai-questions: hỏi AI về bài đang đọc (cần đăng nhập; hết lượt -> 429, AI bận -> 502)
    // AI trả lời chậm nên tạo bằng ApiClient.taoApi(ApiModuleB.class, số giây chờ)
    @POST("api/me/ai-questions")
    Call<PhanHoiDuLieu<TraLoiAi>> hoiAi(@Header("Authorization") String token,
                                        @Body YeuCauHoiAi yeuCau);
}
