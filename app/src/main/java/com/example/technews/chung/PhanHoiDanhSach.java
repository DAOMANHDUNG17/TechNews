package com.example.technews.chung;

import java.util.List;

// Khuôn JSON danh sách của API: { "data": [...], "meta": { "page", "limit", "total" } }
public class PhanHoiDanhSach<T> {
    public List<T> data;
    public Meta meta;

    // Thông tin phân trang
    public static class Meta {
        public int page;
        public int limit;
        public int total;
    }

    // Còn trang sau không: đã lấy page × limit bài mà vẫn chưa hết total
    public boolean conTrangSau() {
        if (meta == null) return false;
        return (long) meta.page * meta.limit < meta.total;
    }
}
