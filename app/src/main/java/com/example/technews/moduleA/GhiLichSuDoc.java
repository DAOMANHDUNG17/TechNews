package com.example.technews.moduleA;

import android.content.Context;

// Móc nối ghi Lịch sử đọc, gọi từ ChiTietBaiActivity.hienBaiViet(...) sau khi tải bài thành công.
public class GhiLichSuDoc {

    // Dũng làm ở task Lịch sử đọc: đã đăng nhập thì gọi POST /api/me/history, lỗi thì bỏ qua
    // (không báo gì, không làm hỏng màn Chi tiết bài). Hiện tại chưa làm gì.
    public static void ghi(Context context, long maBai) {
    }
}
