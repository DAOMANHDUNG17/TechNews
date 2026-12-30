package com.example.technews.chung;

import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

// Chỗ DUY NHẤT ghi địa chỉ API. Mỗi module tự viết interface API của mình rồi gọi taoApi(...).
public class ApiClient {

    // API đã deploy trên Vercel (HTTPS, dùng được cả máy ảo lẫn điện thoại thật)
    // Chạy API trên máy (npm run dev) với máy ảo: đổi thành "http://10.0.2.2:8000/"
    public static final String DIA_CHI_API = "https://tech-news-inky.vercel.app/";

    // Thời gian chờ tối đa mỗi lần gọi API (giây)
    private static final int THOI_GIAN_CHO = 15;

    private static Retrofit retrofit;

    // Tạo Retrofit 1 lần, dùng chung cho cả app
    private static Retrofit layRetrofit() {
        if (retrofit == null) {
            OkHttpClient mayKhach = new OkHttpClient.Builder()
                    .connectTimeout(THOI_GIAN_CHO, TimeUnit.SECONDS)
                    .readTimeout(THOI_GIAN_CHO, TimeUnit.SECONDS)
                    .writeTimeout(THOI_GIAN_CHO, TimeUnit.SECONDS)
                    .build();
            retrofit = new Retrofit.Builder()
                    .baseUrl(DIA_CHI_API)
                    .client(mayKhach)
                    .addConverterFactory(GsonConverterFactory.create())
                    .build();
        }
        return retrofit;
    }

    // Tạo đối tượng gọi API từ interface, vd. ApiClient.taoApi(ApiModuleA.class)
    public static <T> T taoApi(Class<T> loaiApi) {
        return layRetrofit().create(loaiApi);
    }

    // Như trên nhưng chờ máy chủ trả lời tối đa soGiayCho giây, dành cho API chậm (vd. hỏi AI).
    // Dùng lại client cũ, chỉ đổi thời gian chờ; các API khác vẫn chờ 15 giây.
    public static <T> T taoApi(Class<T> loaiApi, int soGiayCho) {
        OkHttpClient mayKhachCu = (OkHttpClient) layRetrofit().callFactory();
        OkHttpClient mayKhachCho = mayKhachCu.newBuilder()
                .readTimeout(soGiayCho, TimeUnit.SECONDS)
                .build();
        return layRetrofit().newBuilder().client(mayKhachCho).build().create(loaiApi);
    }
}
