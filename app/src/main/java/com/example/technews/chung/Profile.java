package com.example.technews.chung;

// Thông tin tài khoản (GET /api/me). role: student | admin; status: active | locked.
public class Profile {
    public String id;
    public String email;
    public String full_name;
    public String role;
    public String status;
    public String created_at;
    // Chỉ GET/PATCH /api/me trả 3 trường dưới; chưa có → null
    public String phone;     // 10 chữ số, bắt đầu bằng 0
    public String gender;    // male | female | other
    public String location;  // tối đa 100 ký tự
}
