package com.example.technews.moduleA;

import androidx.annotation.NonNull;

// Thành phố xem được thời tiết (GET /api/utilities/weather/cities). Tên trường giống JSON của API.
public class ThanhPho {
    public String code; // "ha-noi"
    public String name; // "Hà Nội"

    // Spinner hiện chữ bằng toString()
    @NonNull
    @Override
    public String toString() {
        return name;
    }
}
