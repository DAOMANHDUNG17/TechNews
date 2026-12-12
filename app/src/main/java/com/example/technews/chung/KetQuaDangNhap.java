package com.example.technews.chung;

// Kết quả POST /api/auth/login
public class KetQuaDangNhap {
    public String access_token;
    public String refresh_token;
    public String expires_at;
    public Profile user;
}
