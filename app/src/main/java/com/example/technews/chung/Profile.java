package com.example.technews.chung;

// Thông tin tài khoản (GET /api/me). role: student | admin; status: active | locked.
public class Profile {
    public String id;
    public String email;
    public String full_name;
    public String role;
    public String status;
    public String created_at;
}
