package com.example.technews.chung;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;

import org.junit.Test;

import java.lang.reflect.Type;

// Kiểm thử khuôn danh sách { data, meta } và hàm conTrangSau()
public class PhanHoiDanhSachTest {

    // Tạo khuôn danh sách với meta cho trước
    private PhanHoiDanhSach<ArticleCard> taoDanhSach(int page, int limit, int total) {
        PhanHoiDanhSach<ArticleCard> ds = new PhanHoiDanhSach<>();
        ds.meta = new PhanHoiDanhSach.Meta();
        ds.meta.page = page;
        ds.meta.limit = limit;
        ds.meta.total = total;
        return ds;
    }

    @Test
    public void trang1Cua45Bai_conTrangSau() {
        assertTrue(taoDanhSach(1, 20, 45).conTrangSau());
    }

    @Test
    public void trang3Cua45Bai_hetTrang() {
        assertFalse(taoDanhSach(3, 20, 45).conTrangSau());
    }

    @Test
    public void khongCoBai_hetTrang() {
        assertFalse(taoDanhSach(1, 20, 0).conTrangSau());
    }

    @Test
    public void gsonDocDuocKhuonRong() {
        Type kieu = new TypeToken<PhanHoiDanhSach<ArticleCard>>() {}.getType();
        PhanHoiDanhSach<ArticleCard> ds =
                new Gson().fromJson("{\"data\":[],\"meta\":{\"page\":1,\"limit\":20,\"total\":0}}", kieu);
        assertNotNull(ds.data);
        assertEquals(0, ds.data.size());
        assertEquals(1, ds.meta.page);
        assertEquals(20, ds.meta.limit);
        assertEquals(0, ds.meta.total);
        assertFalse(ds.conTrangSau());
    }
}
