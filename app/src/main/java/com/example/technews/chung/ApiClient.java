package com.example.technews.chung;

import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

// Chỗ DUY NHẤT ghi địa chỉ API. Mỗi module tự viết interface API của mình rồi gọi taoApi(...).
public class ApiClient {

    // Máy ảo Android gọi máy tính qua 10.0.2.2. Điện thoại thật: đổi thành IP máy tính (vd. http://192.168.1.5:8000/)
    // và thêm IP đó vào res/xml/network_security_config.xml
    public static final String DIA_CHI_API = "http://10.0.2.2:8000/";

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
}
