package com.example.technews.moduleA;

import com.example.technews.chung.ArticleCard;
import com.example.technews.chung.Category;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhanHoiDuLieu;

import java.util.List;

import retrofit2.Call;
import retrofit2.http.GET;
import retrofit2.http.Query;

// Các API module A (Trang chủ, Danh mục, Tìm kiếm) gọi tới. Tạo bằng ApiClient.taoApi(ApiModuleA.class)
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
}
