package com.example.technews.moduleC;

// 1 loại vàng đang hiện (GET /api/utilities/gold-prices). Giá tính bằng đồng.
// unit: luong | chi; buy_change/sell_change = chênh với lần đổi giá trước, null nếu chưa có lần trước
public class GoldPrice {
    public long id;
    public String name;
    public String unit;
    public long buy_price;
    public long sell_price;
    public Long buy_change;
    public Long sell_change;
    public String updated_at;
}
